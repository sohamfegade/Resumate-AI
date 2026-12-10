import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import dotenv from 'dotenv';
import request from 'supertest';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';

dotenv.config();

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-only-jwt-secret-key-for-resumate-ai';
process.env.JWT_EXPIRES_IN = '1h';

const testMongoUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
const { createApp } = await import('../src/app.js');

const createdEmails = [];
const makeTestEmail = (prefix) => {
  const email = `${prefix}.${Date.now()}.${Math.random().toString(36).slice(2, 7)}@resumate-test.local`;
  createdEmails.push(email.toLowerCase());
  return email;
};

describe('ResuMate AI Authentication & User APIs', { skip: !testMongoUri }, () => {
  let app;

  before(async () => {
    await connectDatabase(testMongoUri);
    app = createApp();
  });

  after(async () => {
    if (createdEmails.length > 0) {
      await User.deleteMany({ email: { $in: createdEmails } });
    }
    await disconnectDatabase();
  });

  it('GET /api/health reports connected MongoDB status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.database, 'connected');
  });

  it('POST /api/auth/register creates user with hashed password and returns JWT', async () => {
    const email = makeTestEmail('alex');
    const res = await request(app).post('/api/auth/register').send({
      name: 'Alex Morgan',
      email,
      password: 'Password123!',
      experienceLevel: 'mid',
      targetRole: 'Senior Frontend Engineer',
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.email, email);
    assert.equal(res.body.data.user.password, undefined);
    assert.equal(res.body.data.user.profile.experienceLevel, 'mid');
    assert.equal(res.body.data.user.profile.targetRole, 'Senior Frontend Engineer');

    const dbUser = await User.findOne({ email }).select('+password');
    assert.ok(dbUser);
    assert.notEqual(dbUser.password, 'Password123!');
    assert.ok(dbUser.password.startsWith('$2'));
  });

  it('POST /api/auth/register rejects duplicate email with 409', async () => {
    const email = makeTestEmail('dup');
    await request(app).post('/api/auth/register').send({
      name: 'Alex Morgan',
      email,
      password: 'Password123!',
    });

    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Alex Duplicate',
      email: email.toUpperCase(),
      password: 'Password123!',
    });

    assert.equal(dupRes.status, 409);
    assert.equal(dupRes.body.success, false);
  });

  it('POST /api/auth/register returns 400 on invalid fields', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: '123',
    });

    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(res.body.errors.name);
    assert.ok(res.body.errors.email);
    assert.ok(res.body.errors.password);
  });

  it('POST /api/auth/login authenticates valid user and rejects wrong password', async () => {
    const email = makeTestEmail('jordan');
    await request(app).post('/api/auth/register').send({
      name: 'Jordan Lee',
      email,
      password: 'StrongPassword99!',
    });

    const badRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'WrongPassword!',
    });
    assert.equal(badRes.status, 401);

    const goodRes = await request(app).post('/api/auth/login').send({
      email,
      password: 'StrongPassword99!',
    });
    assert.equal(goodRes.status, 200);
    assert.equal(goodRes.body.success, true);
    assert.ok(goodRes.body.data.token);
    assert.equal(goodRes.body.data.user.email, email);
  });

  it('GET /api/auth/me requires Bearer token and returns current user', async () => {
    const unauthRes = await request(app).get('/api/auth/me');
    assert.equal(unauthRes.status, 401);

    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(invalidRes.status, 401);

    const email = makeTestEmail('sam');
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Sam Patel',
      email,
      password: 'Password123!',
    });

    const token = regRes.body.data.token;
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    assert.equal(meRes.status, 200);
    assert.equal(meRes.body.success, true);
    assert.equal(meRes.body.data.user.email, email);
  });

  it('PATCH /api/users/profile updates authenticated user profile in MongoDB', async () => {
    const email = makeTestEmail('taylor');
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Taylor Kim',
      email,
      password: 'Password123!',
    });

    const token = regRes.body.data.token;
    const updateRes = await request(app)
      .patch('/api/users/profile')
      .set('Authorization', `Bearer ${token}`)
      .send({
        name: 'Taylor S. Kim',
        profile: {
          headline: 'Product-minded Full-Stack Engineer',
          currentRole: 'Software Engineer',
          targetRole: 'Staff Software Engineer',
          experienceLevel: 'senior',
          location: 'Austin, TX',
          linkedinUrl: 'https://linkedin.com/in/taylorkim',
          skills: ['React', 'Node.js', 'MongoDB'],
        },
      });

    assert.equal(updateRes.status, 200);
    assert.equal(updateRes.body.data.user.name, 'Taylor S. Kim');
    assert.equal(updateRes.body.data.user.profile.targetRole, 'Staff Software Engineer');
    assert.deepEqual(updateRes.body.data.user.profile.skills, ['React', 'Node.js', 'MongoDB']);
  });
});
