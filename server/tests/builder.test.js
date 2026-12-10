import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import dotenv from 'dotenv';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Analysis } from '../src/models/Analysis.js';
import { ImprovementReport } from '../src/models/ImprovementReport.js';
import { JobDescription } from '../src/models/JobDescription.js';
import { MatchReport } from '../src/models/MatchReport.js';
import { Resume } from '../src/models/Resume.js';
import { User } from '../src/models/User.js';
import { buildRawTextFromParsedData } from '../src/services/resumeService.js';

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-for-resumate-ai';
process.env.JWT_EXPIRES_IN = '1h';
process.env.CLIENT_URL = 'http://localhost:5173,https://resumate-ai.vercel.app';

const testMongoUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
const { createApp } = await import('../src/app.js');

describe('Phase 4: Resume Builder, CORS Security & Account Deletion Endpoints', () => {
  it('synthesizes clean ATS-readable rawText respecting custom section order', () => {
    const raw = buildRawTextFromParsedData(
      {
        name: 'Maya Chen',
        headline: 'Computer Science Graduate',
        email: 'maya@example.com',
        phone: '555-010-2020',
        location: 'Boston, MA',
        summary: 'CS graduate focused on backend APIs and distributed systems.',
        education: [
          {
            institution: 'Boston Tech',
            degree: 'B.S.',
            fieldOfStudy: 'Computer Science',
            graduationYear: '2025',
            gpa: '3.9',
          },
        ],
        projects: [
          {
            name: 'DocParser',
            technologies: ['Node.js', 'React'],
            description: 'Built an automated resume parser.',
          },
        ],
        skills: ['JavaScript', 'Node.js', 'MongoDB'],
        certifications: ['AWS Cloud Practitioner'],
        achievements: ['Dean List 2024'],
      },
      ['summary', 'education', 'projects', 'skills', 'certifications', 'achievements']
    );

    assert.ok(raw.includes('Maya Chen'));
    assert.ok(raw.indexOf('Education') < raw.indexOf('Projects'));
    assert.ok(raw.includes('AWS Cloud Practitioner'));
    assert.ok(raw.includes('Dean List 2024'));
  });

  it('requires authentication on builder CRUD and account deletion endpoints', async () => {
    const app = createApp();

    const r1 = await request(app).post('/api/resumes').send({ title: 'Test' });
    assert.equal(r1.status, 401);

    const r2 = await request(app)
      .put('/api/resumes/507f1f77bcf86cd799439011')
      .send({ title: 'Updated' });
    assert.equal(r2.status, 401);

    const r3 = await request(app).delete('/api/users/account').send({ password: 'Password123!' });
    assert.equal(r3.status, 401);
  });

  it('enforces strict CORS origin allowlist while permitting configured Vercel origin', async () => {
    const app = createApp();

    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:5173');
    assert.equal(allowedRes.headers['access-control-allow-origin'], 'http://localhost:5173');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://evil-phishing-site.example');
    assert.equal(blockedRes.status, 403);
    assert.equal(blockedRes.headers['access-control-allow-origin'], undefined);
  });
});

describe('Phase 4: Full User Journey (Builder, Save, Update, Account Deletion)', { skip: !testMongoUri }, () => {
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
      await Analysis.deleteMany({ user: { $in: createdUserIds } });
      await Resume.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await disconnectDatabase();
  });

  it('creates & updates builder resume and permanently deletes account with password confirmation', async () => {
    const suffix = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
    const email = `journey.${suffix}@resumate-test.local`;

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Journey User',
      email,
      password: 'Password123!',
    });
    assert.equal(regRes.status, 201);
    const token = regRes.body.data.token;
    const userId = regRes.body.data.user.id;
    createdUserIds.push(userId);

    // Create builder resume
    const createRes = await request(app)
      .post('/api/resumes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Student Resume 2026',
        targetRole: 'Junior Backend Developer',
        template: 'student',
        sectionOrder: ['summary', 'education', 'projects', 'skills', 'experience', 'certifications', 'achievements'],
        parsedData: {
          name: 'Journey User',
          email,
          summary: 'Junior developer building Node.js and React applications.',
          skills: ['JavaScript', 'Node.js', 'MongoDB'],
          achievements: ['Hackathon Finalist 2025'],
        },
      });
    assert.equal(createRes.status, 201);
    const resumeId = createRes.body.data.resume._id;
    assert.equal(createRes.body.data.resume.template, 'student');

    // Update builder resume
    const updateRes = await request(app)
      .put(`/api/resumes/${resumeId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Student Resume Updated',
        template: 'modern',
      });
    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.resume.title, 'Student Resume Updated');
    assert.equal(updateRes.body.data.resume.template, 'modern');

    // Reject account deletion with wrong password
    const wrongPwDelete = await request(app)
      .delete('/api/users/account')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'WrongPassword!' });
    assert.equal(wrongPwDelete.status, 401);

    // Delete account with correct password and confirm cleanup
    const delAccount = await request(app)
      .delete('/api/users/account')
      .set('Authorization', `Bearer ${token}`)
      .send({ password: 'Password123!' });
    assert.equal(delAccount.status, 200);

    const remainingResumeCount = await Resume.countDocuments({ user: userId });
    assert.equal(remainingResumeCount, 0);
  });
});
