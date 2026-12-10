import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import zlib from 'node:zlib';
import dotenv from 'dotenv';
import request from 'supertest';
import express from 'express';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { errorHandler } from '../src/middleware/errorMiddleware.js';
import {
  detectValidatedFileType,
  uploadSingleResume,
} from '../src/middleware/uploadMiddleware.js';
import { Analysis } from '../src/models/Analysis.js';
import { Resume } from '../src/models/Resume.js';
import { User } from '../src/models/User.js';
import {
  ATS_ASSESSMENT_DISCLAIMER,
  evaluateResumeAtsRules,
} from '../src/services/atsService.js';
import {
  extractTextFromFile,
  parseResumeSections,
} from '../src/services/extractionService.js';
import {
  analyzeResumeWithGemini,
  validateAiAnalysisPayload,
} from '../src/services/geminiService.js';

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-for-resumate-ai';
process.env.JWT_EXPIRES_IN = '1h';

const testMongoUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
const { createApp } = await import('../src/app.js');

/**
 * Build a minimal, valid PDF 1.4 buffer containing one text page for pdf-parse testing.
 */
function buildTestPdfBuffer(lines = []) {
  const escapedLines = lines.map((line) =>
    line.replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)')
  );
  const textCommands = escapedLines
    .map((line, index) => (index === 0 ? `(${line}) Tj` : `T* (${line}) Tj`))
    .join('\n');

  const streamContent = `BT\n/F1 11 Tf\n14 TL\n50 760 Td\n${textCommands}\nET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(streamContent, 'utf8')} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }
  const xrefStart = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i += 1) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`;
  return Buffer.from(pdf, 'utf8');
}

/**
 * Build a minimal valid uncompressed DOCX (OpenXML ZIP) buffer for mammoth testing.
 */
function buildTestDocxBuffer(paragraphs = []) {
  const escapeXml = (str) =>
    str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  const bodyXml = paragraphs
    .map((p) => `<w:p><w:r><w:t>${escapeXml(p)}</w:t></w:r></w:p>`)
    .join('');

  const files = [
    {
      name: '[Content_Types].xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
        'utf8'
      ),
    },
    {
      name: '_rels/.rels',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
        'utf8'
      ),
    },
    {
      name: 'word/document.xml',
      data: Buffer.from(
        `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>${bodyXml}</w:body>
</w:document>`,
        'utf8'
      ),
    },
  ];

  const localChunks = [];
  const centralChunks = [];
  let offset = 0;

  for (const file of files) {
    const nameBuf = Buffer.from(file.name, 'utf8');
    const crc = zlib.crc32(file.data);
    const size = file.data.length;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0, 12);
    localHeader.writeUInt32LE(crc >>> 0, 14);
    localHeader.writeUInt32LE(size, 18);
    localHeader.writeUInt32LE(size, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localChunks.push(localHeader, nameBuf, file.data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0, 14);
    centralHeader.writeUInt32LE(crc >>> 0, 16);
    centralHeader.writeUInt32LE(size, 20);
    centralHeader.writeUInt32LE(size, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralChunks.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + size;
  }

  const centralSize = centralChunks.reduce((sum, b) => sum + b.length, 0);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(files.length, 8);
  eocd.writeUInt16LE(files.length, 10);
  eocd.writeUInt32LE(centralSize, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localChunks, ...centralChunks, eocd]);
}

const SAMPLE_RESUME_LINES = [
  'Jordan Rivera',
  'jordan.rivera@example.com | (555) 234-5678 | https://linkedin.com/in/jordanrivera',
  'Summary',
  'Full-stack software engineer with 4 years building Node.js and React web platforms.',
  'Experience',
  'Software Engineer - Northstar Labs | Jan 2022 - Present',
  '- Built REST APIs in Node.js serving 45,000+ monthly active users and cut p95 latency by 30%.',
  '- Implemented automated CI checks and improved frontend test coverage to 88%.',
  'Education',
  'B.S. Computer Science, State University, 2021',
  'Skills',
  'JavaScript, TypeScript, React, Node.js, MongoDB, Teamwork, Communication',
  'Projects',
  'Resume Tracker | Built a document versioning portal with React and Express.',
  'Certifications',
  'AWS Certified Developer - Associate',
];

describe('Phase 2: Extraction, Validation, ATS Rules & Gemini Service', () => {
  it('extracts text from a valid PDF and parses all resume sections', async () => {
    const pdfBuffer = buildTestPdfBuffer(SAMPLE_RESUME_LINES);
    const detected = detectValidatedFileType({
      originalname: 'jordan-resume.pdf',
      buffer: pdfBuffer,
    });
    assert.equal(detected, 'pdf');

    const { rawText, extractionMeta } = await extractTextFromFile(pdfBuffer, 'pdf');
    assert.equal(extractionMeta.method, 'pdf-parse');
    assert.ok(rawText.includes('Jordan Rivera'));
    assert.ok(rawText.includes('Northstar Labs'));

    const parsed = parseResumeSections(rawText);
    assert.equal(parsed.name, 'Jordan Rivera');
    assert.equal(parsed.email, 'jordan.rivera@example.com');
    assert.ok(parsed.phone.includes('555'));
    assert.ok(parsed.summary.includes('Full-stack software engineer'));
    assert.ok(parsed.experience.length >= 1);
    assert.ok(parsed.education.length >= 1);
    assert.ok(parsed.technicalSkills.includes('JavaScript'));
    assert.ok(parsed.softSkills.includes('Teamwork'));
    assert.ok(parsed.projects.length >= 1);
    assert.ok(parsed.certifications.some((c) => c.includes('AWS')));
  });

  it('flags scanned or text-empty PDFs as requiring OCR instead of faking extraction', async () => {
    const emptyTextPdf = buildTestPdfBuffer(['   ']);
    await assert.rejects(
      () => extractTextFromFile(emptyTextPdf, 'pdf'),
      (err) => err.statusCode === 422 && err.code === 'OCR_REQUIRED'
    );
  });

  it('extracts text from a valid DOCX file using mammoth', async () => {
    const docxBuffer = buildTestDocxBuffer(SAMPLE_RESUME_LINES);
    const detected = detectValidatedFileType({
      originalname: 'jordan-resume.docx',
      buffer: docxBuffer,
    });
    assert.equal(detected, 'docx');

    const { rawText, extractionMeta } = await extractTextFromFile(docxBuffer, 'docx');
    assert.equal(extractionMeta.method, 'mammoth');
    assert.ok(rawText.includes('Jordan Rivera'));
    assert.ok(rawText.includes('JavaScript'));
  });

  it('rejects empty files and spoofed/invalid file signatures', () => {
    assert.throws(
      () =>
        detectValidatedFileType({
          originalname: 'empty.pdf',
          buffer: Buffer.alloc(0),
        }),
      (err) => err.statusCode === 400
    );

    assert.throws(
      () =>
        detectValidatedFileType({
          originalname: 'fake.pdf',
          buffer: Buffer.from('Plain text pretending to be a PDF', 'utf8'),
        }),
      (err) => err.statusCode === 400
    );

    assert.throws(
      () =>
        detectValidatedFileType({
          originalname: 'fake.docx',
          buffer: Buffer.from('Not a zip archive', 'utf8'),
        }),
      (err) => err.statusCode === 400
    );
  });

  it('runs transparent rule-based ATS evaluation with explicit non-predictive disclaimer', () => {
    const rawText = SAMPLE_RESUME_LINES.join('\n');
    const parsed = parseResumeSections(rawText);
    const ats = evaluateResumeAtsRules(rawText, parsed);

    assert.ok(ats.score >= 70 && ats.score <= 100);
    assert.equal(ats.disclaimer, ATS_ASSESSMENT_DISCLAIMER);
    assert.equal(ats.checks.length, 7);
    assert.ok(ats.passedChecks.length >= 4);
  });

  it('validates Gemini structured JSON output and rejects invalid AI payloads', async () => {
    const validPayload = {
      overallScore: 84,
      sectionScores: {
        summary: 82,
        skills: 88,
        experience: 86,
        education: 80,
        projects: 78,
      },
      strengths: ['Strong measurable bullet impact in Node.js experience.'],
      weaknesses: ['Projects section could include specific technologies used.'],
      missingElements: ['GitHub portfolio link'],
      suggestions: ['Add architecture details to the Resume Tracker project.'],
      missingKeywords: ['CI/CD', 'Docker'],
      improvedSummary:
        'Full-stack software engineer with 4 years of experience building Node.js and React platforms.',
      bulletImprovements: [
        {
          original: 'Implemented automated CI checks and improved frontend test coverage to 88%.',
          improved:
            'Implemented automated CI pipelines, raising frontend test coverage to 88% across core workflows.',
          reason: 'Highlights engineering quality ownership.',
        },
      ],
    };

    const mockClient = {
      models: {
        generateContent: async () => ({
          text: JSON.stringify(validPayload),
        }),
      },
    };

    const result = await analyzeResumeWithGemini(
      { rawText: SAMPLE_RESUME_LINES.join('\n'), targetRole: 'Senior Software Engineer' },
      mockClient
    );
    assert.equal(result.overallScore, 84);
    assert.equal(result.sectionScores.experience, 86);
    assert.equal(result.bulletImprovements.length, 1);

    // Invalid JSON from AI
    const badJsonClient = {
      models: {
        generateContent: async () => ({ text: '{not valid json' }),
      },
    };
    await assert.rejects(
      () => analyzeResumeWithGemini({ rawText: 'Sample resume content' }, badJsonClient),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );

    // Out-of-range score in AI output
    assert.throws(
      () =>
        validateAiAnalysisPayload({
          ...validPayload,
          overallScore: 150,
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );

    // Missing sectionScores
    assert.throws(
      () =>
        validateAiAnalysisPayload({
          overallScore: 80,
          strengths: [],
        }),
      (err) => err.statusCode === 502 && err.code === 'AI_INVALID_RESPONSE'
    );
  });

  it('rejects unauthenticated requests to protected resume and analysis routes', async () => {
    const app = createApp();
    const resList = await request(app).get('/api/resumes');
    assert.equal(resList.status, 401);

    const resUpload = await request(app).post('/api/resumes/upload');
    assert.equal(resUpload.status, 401);

    const resAnalyze = await request(app).post('/api/analysis/507f1f77bcf86cd799439011');
    assert.equal(resAnalyze.status, 401);

    const resGetAnalysis = await request(app).get('/api/analysis/507f1f77bcf86cd799439011');
    assert.equal(resGetAnalysis.status, 401);

    const resDelete = await request(app).delete('/api/resumes/507f1f77bcf86cd799439011');
    assert.equal(resDelete.status, 401);
  });

  it('rejects unsupported extensions and oversized files in Multer upload middleware', async () => {
    const testApp = express();
    testApp.post('/upload-check', uploadSingleResume, (_req, res) => {
      res.status(200).json({ ok: true });
    });
    testApp.use(errorHandler);

    const invalidExtRes = await request(testApp)
      .post('/upload-check')
      .attach('resume', Buffer.from('plain text'), {
        filename: 'resume.txt',
        contentType: 'text/plain',
      });
    assert.equal(invalidExtRes.status, 400);
    assert.match(invalidExtRes.body.message, /Unsupported file extension/i);

    const oversizedBuffer = Buffer.alloc(5 * 1024 * 1024 + 1024, 0x41);
    const oversizedRes = await request(testApp)
      .post('/upload-check')
      .attach('resume', oversizedBuffer, {
        filename: 'huge.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(oversizedRes.status, 400);
    assert.match(oversizedRes.body.message, /5 MB size limit/i);
  });
});

describe('Phase 2: MongoDB Resume Upload, Analysis History & Authorization', { skip: !testMongoUri }, () => {
  let app;
  const createdUserIds = [];

  before(async () => {
    await connectDatabase(testMongoUri);
    app = createApp();
  });

  after(async () => {
    if (createdUserIds.length > 0) {
      await Analysis.deleteMany({ user: { $in: createdUserIds } });
      await Resume.deleteMany({ user: { $in: createdUserIds } });
      await User.deleteMany({ _id: { $in: createdUserIds } });
    }
    await disconnectDatabase();
  });

  it('uploads PDF & DOCX, blocks invalid files, isolates users, and deletes resume with reports', async () => {
    const suffix = `${Date.now()}.${Math.random().toString(36).slice(2, 6)}`;
    const userARes = await request(app).post('/api/auth/register').send({
      name: 'User Alpha',
      email: `alpha.${suffix}@resumate-test.local`,
      password: 'Password123!',
    });
    const userBRes = await request(app).post('/api/auth/register').send({
      name: 'User Beta',
      email: `beta.${suffix}@resumate-test.local`,
      password: 'Password123!',
    });

    const tokenA = userARes.body.data.token;
    const tokenB = userBRes.body.data.token;
    createdUserIds.push(userARes.body.data.user.id, userBRes.body.data.user.id);

    // 1. PDF Upload
    const pdfBuf = buildTestPdfBuffer(SAMPLE_RESUME_LINES);
    const pdfUploadRes = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('title', 'Alpha PDF Resume')
      .field('targetRole', 'Full-Stack Engineer')
      .attach('resume', pdfBuf, { filename: 'alpha.pdf', contentType: 'application/pdf' });

    assert.equal(pdfUploadRes.status, 201);
    const pdfResumeId = pdfUploadRes.body.data.resume._id;

    // 2. DOCX Upload
    const docxBuf = buildTestDocxBuffer(SAMPLE_RESUME_LINES);
    const docxUploadRes = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .field('title', 'Alpha DOCX Resume')
      .attach('resume', docxBuf, {
        filename: 'alpha.docx',
        contentType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      });

    assert.equal(docxUploadRes.status, 201);

    // 3. Invalid & empty files rejected
    const invalidUpload = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('resume', Buffer.from('not a pdf', 'utf8'), {
        filename: 'bad.txt',
        contentType: 'text/plain',
      });
    assert.equal(invalidUpload.status, 400);

    const emptyUpload = await request(app)
      .post('/api/resumes/upload')
      .set('Authorization', `Bearer ${tokenA}`)
      .attach('resume', Buffer.alloc(0), {
        filename: 'empty.pdf',
        contentType: 'application/pdf',
      });
    assert.equal(emptyUpload.status, 400);

    // 4. Cross-user authorization check
    const unauthorizedGet = await request(app)
      .get(`/api/resumes/${pdfResumeId}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(unauthorizedGet.status, 404);

    // 5. Save an analysis report & reopen via GET /api/analysis/:id
    const savedAnalysis = await Analysis.create({
      user: userARes.body.data.user.id,
      resume: pdfResumeId,
      overallScore: 85,
      sectionScores: { summary: 80, skills: 88, experience: 86, education: 84, projects: 82 },
      strengths: ['Clear impact metrics'],
      weaknesses: ['Add cloud certifications if applicable'],
      missingElements: [],
      suggestions: ['Highlight CI/CD metrics'],
      missingKeywords: ['Docker'],
      improvedSummary: 'Full-stack engineer with Node.js and React experience.',
      bulletImprovements: [],
      atsEvaluation: evaluateResumeAtsRules(SAMPLE_RESUME_LINES.join('\n'), {}),
      modelUsed: 'test-model',
      status: 'completed',
    });

    const reopenRes = await request(app)
      .get(`/api/analysis/${savedAnalysis._id}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(reopenRes.status, 200);
    assert.equal(reopenRes.body.data.analysis.overallScore, 85);
    assert.equal(reopenRes.body.data.history.length, 1);

    // User B cannot view User A's analysis
    const forbiddenAnalysis = await request(app)
      .get(`/api/analysis/${savedAnalysis._id}`)
      .set('Authorization', `Bearer ${tokenB}`);
    assert.equal(forbiddenAnalysis.status, 404);

    // 6. Deleting resume deletes associated analysis reports
    const deleteRes = await request(app)
      .delete(`/api/resumes/${pdfResumeId}`)
      .set('Authorization', `Bearer ${tokenA}`);
    assert.equal(deleteRes.status, 200);

    const remainingAnalyses = await Analysis.countDocuments({ resume: pdfResumeId });
    assert.equal(remainingAnalyses, 0);
  });
});
