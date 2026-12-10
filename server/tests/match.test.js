import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import dotenv from 'dotenv';
import express from 'express';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { errorHandler } from '../src/middleware/errorMiddleware.js';
import { createUserRateLimiter } from '../src/middleware/rateLimitMiddleware.js';
import { validateMatchBody } from '../src/middleware/validateMiddleware.js';
import { ImprovementReport } from '../src/models/ImprovementReport.js';
import { JobDescription } from '../src/models/JobDescription.js';
import { MatchReport } from '../src/models/MatchReport.js';
import { Resume } from '../src/models/Resume.js';
import { User } from '../src/models/User.js';
import {
  analyzeJobMatchWithGemini,
  improveResumeContentWithGemini,
  validateImprovementAiPayload,
  validateJobMatchAiPayload,
} from '../src/services/geminiService.js';
import {
  applyImprovementSections,
  generateResumeImprovements,
} from '../src/services/improveService.js';
import { createJobMatch, MATCH_SCORE_DISCLAIMER } from '../src/services/matchService.js';
import { runRuleBasedMatch } from '../src/services/matchingRuleService.js';

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-for-resumate-ai';
process.env.JWT_EXPIRES_IN = '1h';

const testMongoUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
const { createApp } = await import('../src/app.js');

const SAMPLE_CANDIDATE_RESUME = {
  rawText: `Alex Rivera
alex.rivera@example.com
Summary
Full-stack developer experienced in JS, TS, React.js, NodeJS, Postgres, GitHub Actions, and Unit Testing.
Experience
Software Engineer - Beacon Systems (2022 - Present)
- Built RESTful services with Express and MongoDB serving production traffic.
- Automated regression checks with Jest and Supertest in GitHub Actions.
Projects
LedgerFlow | Personal finance tracker using React and PostgreSQL.
Skills
JS, TS, React.js, Node.js, Postgres, MongoDB, GitHub Actions, Jest`,
  parsedData: {
    summary:
      'Full-stack developer experienced in JS, TS, React.js, NodeJS, Postgres, GitHub Actions, and Unit Testing.',
    experience: [
      {
        title: 'Software Engineer',
        company: 'Beacon Systems',
        bullets: [
          'Built RESTful services with Express and MongoDB serving production traffic.',
          'Automated regression checks with Jest and Supertest in GitHub Actions.',
        ],
      },
    ],
    projects: [
      {
        name: 'LedgerFlow',
        description: 'Personal finance tracker using React and PostgreSQL.',
      },
    ],
    skills: ['JS', 'TS', 'React.js', 'Node.js', 'Postgres', 'MongoDB', 'GitHub Actions', 'Jest'],
    technicalSkills: ['JS', 'TS', 'React.js', 'Node.js', 'Postgres', 'MongoDB', 'GitHub Actions', 'Jest'],
    softSkills: [],
  },
  targetRole: 'Full-Stack Software Engineer',
};

describe('Phase 3: Rule-Based Matching, AI Validation, Security & Rate Limiting', () => {
  it('matches equivalent skill terminology instead of marking differently worded skills missing', () => {
    const backendJd = `
Requirements:
- Strong proficiency in JavaScript, TypeScript, Node.js, and REST APIs
- Experience with PostgreSQL and CI/CD pipelines
- Experience writing Automated Testing suites
Preferred:
- Docker and Kubernetes
`;

    const result = runRuleBasedMatch(SAMPLE_CANDIDATE_RESUME, backendJd);

    assert.ok(result.matchingSkills.includes('JavaScript'));
    assert.ok(result.matchingSkills.includes('TypeScript'));
    assert.ok(result.matchingSkills.includes('Node.js'));
    assert.ok(result.matchingSkills.includes('REST APIs'));
    assert.ok(result.matchingSkills.includes('PostgreSQL'));
    assert.ok(result.matchingSkills.includes('CI/CD'));
    assert.ok(result.matchingSkills.includes('Automated Testing'));
    assert.equal(result.keywordCoverage.percentage, 100);
    assert.deepEqual(result.missingRequiredSkills, []);
    assert.ok(result.missingPreferredSkills.includes('Docker'));
    assert.ok(result.missingPreferredSkills.includes('Kubernetes'));
  });

  it('scores an unrelated job description with low skill overlap and missing skills', () => {
    const mlOpsJd = `
Requirements:
- Production experience with Python, PyTorch, Kubernetes, AWS, and Go
- Build distributed microservices and Machine Learning inference pipelines
`;

    const result = runRuleBasedMatch(SAMPLE_CANDIDATE_RESUME, mlOpsJd);
    assert.equal(result.matchingSkills.length, 0);
    assert.ok(result.missingRequiredSkills.includes('Python'));
    assert.ok(result.missingRequiredSkills.includes('Kubernetes'));
    assert.ok(result.missingRequiredSkills.includes('AWS'));
    assert.ok(result.ruleScore < 30);
  });

  it('validates Gemini job match output and rejects invalid AI match payloads', async () => {
    const validMatchJson = {
      aiMatchScore: 82,
      experienceRelevanceScore: 85,
      projectRelevanceScore: 78,
      suitabilitySummary:
        'Strong alignment with core Node.js, TypeScript, and PostgreSQL responsibilities; container orchestration experience is missing.',
      relevantExperience: [
        {
          role: 'Software Engineer at Beacon Systems',
          relevance: 'high',
          matchedResponsibilities: ['RESTful service development', 'CI/CD and automated testing'],
          explanation: 'Directly demonstrates production Node.js APIs and automated test workflows.',
        },
      ],
      projectRelevance: [
        {
          projectName: 'LedgerFlow',
          relevance: 'high',
          explanation: 'Uses React and PostgreSQL directly requested by the role.',
        },
      ],
      transferableSkills: [
        {
          skill: 'Automated Testing',
          howItApplies: 'Supports reliable service deployments in CI/CD pipelines.',
        },
      ],
      improvementSuggestions: ['Highlight PostgreSQL query optimization in LedgerFlow.'],
      partiallyDemonstratedSkills: [
        {
          skill: 'Express.js',
          evidence: 'Built RESTful services with Express.',
          gap: 'Middleware architecture and rate limiting details could be clearer.',
        },
      ],
      missingSkillsDetailed: [
        {
          skill: 'Docker',
          importance: 'preferred',
          whyItMatters: 'Used for consistent local and cloud container deployments.',
          whatToLearn: 'Multi-stage Dockerfiles and docker-compose service orchestration.',
          suggestedProject: 'Containerize LedgerFlow with Node.js and PostgreSQL services.',
          priority: 'medium',
        },
      ],
      recommendedSkills: ['Docker', 'Kubernetes'],
    };

    const mockClient = {
      models: {
        generateContent: async () => ({ text: JSON.stringify(validMatchJson) }),
      },
    };

    const ruleMatchSummary = runRuleBasedMatch(
      SAMPLE_CANDIDATE_RESUME,
      'Need JavaScript, TypeScript, Node.js, PostgreSQL, Docker.'
    );
    const aiResult = await analyzeJobMatchWithGemini(
      {
        resumeText: SAMPLE_CANDIDATE_RESUME.rawText,
        jobTitle: 'Backend Engineer',
        company: 'Acme',
        jobDescriptionText: 'Need JavaScript, TypeScript, Node.js, PostgreSQL, Docker.',
        ruleMatchSummary,
      },
      mockClient
    );

    assert.equal(aiResult.aiMatchScore, 82);
    assert.equal(aiResult.relevantExperience.length, 1);
    assert.equal(aiResult.missingSkillsDetailed[0].skill, 'Docker');

    assert.throws(
      () => validateJobMatchAiPayload({ ...validMatchJson, aiMatchScore: 999 }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });

  it('validates Gemini resume improvement output and rejects malformed responses', async () => {
    const validImproveJson = {
      summaryImprovement: {
        original: SAMPLE_CANDIDATE_RESUME.parsedData.summary,
        improved:
          'Full-stack software engineer specializing in TypeScript, React, Node.js, and PostgreSQL with automated testing experience in GitHub Actions.',
        rationale: 'Improves keyword clarity while keeping candidate facts intact.',
      },
      experienceImprovements: [
        {
          title: 'Software Engineer',
          subtitle: 'Beacon Systems',
          original: 'Built RESTful services with Express and MongoDB serving production traffic.',
          improved:
            'Engineered production RESTful APIs using Express and MongoDB, backed by Jest and Supertest regression suites in GitHub Actions.',
          rationale: 'Connects API delivery with automated quality verification.',
        },
      ],
      projectImprovements: [
        {
          title: 'LedgerFlow',
          subtitle: 'Personal Project',
          original: 'Personal finance tracker using React and PostgreSQL.',
          improved:
            'Built LedgerFlow, a full-stack personal finance tracker using React and PostgreSQL.',
          rationale: 'Uses stronger active phrasing without inventing metrics.',
        },
      ],
      skillsImprovement: {
        original: ['JS', 'TS', 'React.js'],
        improved: ['JavaScript', 'TypeScript', 'React', 'Node.js', 'PostgreSQL', 'MongoDB'],
        rationale: 'Normalizes abbreviations to standard recruiter terminology.',
      },
    };

    const mockClient = {
      models: {
        generateContent: async () => ({ text: JSON.stringify(validImproveJson) }),
      },
    };

    const result = await improveResumeContentWithGemini(
      { resume: SAMPLE_CANDIDATE_RESUME, targetRole: 'Full-Stack Software Engineer' },
      mockClient
    );

    assert.ok(result.summaryImprovement.improved.includes('TypeScript'));
    assert.equal(result.experienceImprovements.length, 1);
    assert.equal(result.projectImprovements.length, 1);

    assert.throws(
      () => validateImprovementAiPayload({ summaryImprovement: {} }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });

  it('rejects unauthenticated requests to all Phase 3 endpoints', async () => {
    const app = createApp();

    const r1 = await request(app).post('/api/match').send({});
    assert.equal(r1.status, 401);

    const r2 = await request(app).get('/api/match/history');
    assert.equal(r2.status, 401);

    const r3 = await request(app).get('/api/match/507f1f77bcf86cd799439011');
    assert.equal(r3.status, 401);

    const r4 = await request(app).delete('/api/match/507f1f77bcf86cd799439011');
    assert.equal(r4.status, 401);

    const r5 = await request(app).post('/api/improve/507f1f77bcf86cd799439011').send({});
    assert.equal(r5.status, 401);

    const r6 = await request(app).get('/api/improve/latest');
    assert.equal(r6.status, 401);
  });

  it('enforces input length limits and AI rate limiting', async () => {
    const testApp = express();
    testApp.use(express.json());
    const limiter = createUserRateLimiter({ windowMs: 60000, maxRequests: 2 });

    testApp.post('/match-check', limiter, validateMatchBody, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    testApp.use(errorHandler);

    const tooLargeJd = 'a'.repeat(15500);
    const largeRes = await request(testApp).post('/match-check').send({
      resumeId: '507f1f77bcf86cd799439011',
      jobDescriptionText: tooLargeJd,
    });
    assert.equal(largeRes.status, 400);
    assert.ok(largeRes.body.errors.jobDescriptionText);

    const validBody = {
      resumeId: '507f1f77bcf86cd799439011',
      jobDescriptionText: 'Looking for a software engineer with React, Node.js, and PostgreSQL experience.',
    };
    const ok1 = await request(testApp).post('/match-check').send(validBody);
    assert.equal(ok1.status, 200);

    const limited = await request(testApp).post('/match-check').send(validBody);
    assert.equal(limited.status, 429);
    assert.equal(limited.body.code, 'AI_RATE_LIMITED');
  });
});

describe('Phase 3: MongoDB Job Match History, Apply Improvements & User Isolation', { skip: !testMongoUri }, () => {
  let app;
  const createdUserIds = [];

  before(async () => {
    await connectDatabase(testMongoUri);
    app = createApp();
  });

  after(async () => {
    if (createdUserIds.length > 0) {
      await ImprovementReport.deleteMany({ user: { $in: createdUserIds } });
      await MatchReport.deleteMany({ user: { $in: createdUserIds } });
      await JobDescription.deleteMany({ user: { $in: createdUserIds } });
      await Resume.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await disconnectDatabase();
  });

  it('saves match & improvement reports, enforces ownership, applies edits, and deletes reports', async () => {
    const suffix = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
    const userARes = await request(app).post('/api/auth/register').send({
      name: 'User Match A',
      email: `matcha.${suffix}@resumate-test.local`,
      password: 'Password123!',
    });
    const userBRes = await request(app).post('/api/auth/register').send({
      name: 'User Match B',
      email: `matchb.${suffix}@resumate-test.local`,
      password: 'Password123!',
    });

    const userAId = userARes.body.data.user.id;
    const tokenA = userARes.body.data.token;
    const tokenB = userBRes.body.data.token;
    createdUserIds.push(userAId, userBRes.body.data.user.id);

    const resumeA = await Resume.create({
      user: userAId,
      title: 'Candidate Resume A',
      fileName: 'resume-a.pdf',
      fileType: 'pdf',
      ...SAMPLE_CANDIDATE_RESUME,
    });

    const mockMatchAi = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            aiMatchScore: 84,
            experienceRelevanceScore: 88,
            projectRelevanceScore: 80,
            suitabilitySummary: 'Good fit for full-stack Node.js & React role.',
            relevantExperience: [],
            projectRelevance: [],
            transferableSkills: [],
            improvementSuggestions: ['Add Docker containerization note if applicable.'],
            partiallyDemonstratedSkills: [],
            missingSkillsDetailed: [
              {
                skill: 'Docker',
                importance: 'preferred',
                whyItMatters: 'Standardizes deployment.',
                whatToLearn: 'Container basics',
                suggestedProject: 'Dockerize LedgerFlow',
                priority: 'medium',
              },
            ],
            recommendedSkills: ['Docker'],
          }),
        }),
      },
    };

    const { matchReport } = await createJobMatch(
      {
        userId: userAId,
        resumeId: resumeA._id.toString(),
        jobTitle: 'Full-Stack Engineer',
        company: 'Northstar',
        jobDescriptionText:
          'We need JavaScript, TypeScript, React, Node.js, PostgreSQL, and Docker experience for building web services.',
      },
      mockMatchAi
    );

    assert.equal(matchReport.disclaimer, MATCH_SCORE_DISCLAIMER);
    assert.ok(matchReport.matchScore > 0);

    // Retrieve history & reopen
    const historyRes = await request(app)
      .get('/api/match/history')
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(historyRes.status, 200);
    assert.equal(historyRes.body.data.reports.length, 1);

    const reopenRes = await request(app)
      .get(`/api/match/${matchReport._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(reopenRes.status, 200);

    // User B cannot access User A's report
    const forbiddenRes = await request(app)
      .get(`/api/match/${matchReport._id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(forbiddenRes.status, 404);

    // Generate & apply AI improvement
    const mockImproveAi = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify({
            summaryImprovement: {
              original: SAMPLE_CANDIDATE_RESUME.parsedData.summary,
              improved: 'Improved grounded summary for Full-Stack Engineer.',
              rationale: 'Clearer positioning.',
            },
            experienceImprovements: [],
            projectImprovements: [],
            skillsImprovement: {
              original: ['JS'],
              improved: ['JavaScript', 'TypeScript', 'React', 'Node.js'],
              rationale: 'Standardized names.',
            },
          }),
        }),
      },
    };

    const { improvement } = await generateResumeImprovements(
      { userId: userAId, resumeId: resumeA._id.toString(), matchReportId: matchReport._id.toString() },
      mockImproveAi
    );

    const applied = await applyImprovementSections({
      userId: userAId,
      improvementId: improvement._id.toString(),
      sections: ['summary', 'skills'],
    });
    assert.deepEqual(applied.appliedSections, ['summary', 'skills']);

    const updatedResume = await Resume.findById(resumeA._id);
    assert.equal(updatedResume.parsedData.summary, 'Improved grounded summary for Full-Stack Engineer.');

    // Delete match report
    const delRes = await request(app)
      .delete(`/api/match/${matchReport._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(delRes.status, 200);
  });
});
