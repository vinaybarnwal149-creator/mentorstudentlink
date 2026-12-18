import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { MemoryDataStore } from '../lib/store.js';

describe('MentorLink REST API', () => {
  let store: MemoryDataStore;
  let app: ReturnType<typeof createApp>;

  const mentorToken = 'mentor-tok';
  const studentToken = 'student-tok';
  const student2Token = 'student2-tok';
  const strangerToken = 'stranger-tok';

  beforeEach(() => {
    store = new MemoryDataStore();
    store.seedUser(mentorToken, {
      id: '11111111-1111-4111-8111-111111111111',
      fullName: 'Asha Mentor',
      role: 'mentor',
      avatarUrl: null,
    });
    store.seedUser(studentToken, {
      id: '22222222-2222-4222-8222-222222222222',
      fullName: 'Rohan Student',
      role: 'student',
      avatarUrl: null,
    });
    store.seedUser(student2Token, {
      id: '33333333-3333-4333-8333-333333333333',
      fullName: 'Priya Student',
      role: 'student',
      avatarUrl: null,
    });
    store.seedUser(strangerToken, {
      id: '44444444-4444-4444-8444-444444444444',
      fullName: 'Stranger User',
      role: 'student',
      avatarUrl: null,
    });
    app = createApp(store);
  });

  it('GET /health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
  });

  it('GET /api/me requires auth and returns profile', async () => {
    const unauth = await request(app).get('/api/me');
    expect(unauth.status).toBe(401);

    const auth = await request(app).get('/api/me').set('Authorization', `Bearer ${mentorToken}`);
    expect(auth.status).toBe(200);
    expect(auth.body.role).toBe('mentor');
    expect(auth.body.fullName).toBe('Asha Mentor');
  });

  it('PATCH /api/me updates fullName', async () => {
    const res = await request(app)
      .patch('/api/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ fullName: 'Rohan Updated' });
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe('Rohan Updated');
  });

  it('GET /api/ice-servers returns STUN config for authenticated users', async () => {
    const unauth = await request(app).get('/api/ice-servers');
    expect(unauth.status).toBe(401);

    const res = await request(app)
      .get('/api/ice-servers')
      .set('Authorization', `Bearer ${mentorToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.iceServers)).toBe(true);
    expect(res.body.iceServers.length).toBeGreaterThan(0);
  });

  it('Full session lifecycle: create -> preview -> join -> 409 full -> start -> messages -> code -> end -> 410 -> 403 stranger', async () => {
    // Student cannot create session
    const studentCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Blocked', language: 'javascript' });
    expect(studentCreate.status).toBe(403);

    // Mentor creates session
    const createRes = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ title: 'React hooks deep-dive', language: 'typescript' });
    expect(createRes.status).toBe(201);
    const { session, inviteUrl } = createRes.body;
    expect(session.status).toBe('scheduled');
    expect(session.inviteToken).toBeTruthy();
    expect(inviteUrl).toContain(session.inviteToken);

    // Preview invite
    const previewRes = await request(app)
      .get(`/api/sessions/invite/${session.inviteToken}`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.body.state).toBe('joinable');

    // Mentor cannot join as student
    const mentorJoin = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ token: session.inviteToken });
    expect(mentorJoin.status).toBe(403);

    // Student joins
    const joinRes = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: session.inviteToken });
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.session.studentId).toBe('22222222-2222-4222-8222-222222222222');
    expect(joinRes.body.session.inviteToken).toBeUndefined();

    // Idempotent join for same student
    const rejoinRes = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: session.inviteToken });
    expect(rejoinRes.status).toBe(200);

    // Second student blocked (409)
    const fullRes = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ token: session.inviteToken });
    expect(fullRes.status).toBe(409);

    // Stranger cannot access session details, messages, or code (403)
    const strangerGet = await request(app)
      .get(`/api/sessions/${session.id}`)
      .set('Authorization', `Bearer ${strangerToken}`);
    expect(strangerGet.status).toBe(403);

    // List sessions
    const listRes = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${studentToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.sessions.length).toBe(1);

    // Start session
    const startRes = await request(app)
      .post(`/api/sessions/${session.id}/start`)
      .set('Authorization', `Bearer ${mentorToken}`);
    expect(startRes.status).toBe(200);
    expect(startRes.body.session.status).toBe('active');

    // Fetch messages & code
    const msgRes = await request(app)
      .get(`/api/sessions/${session.id}/messages`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(msgRes.status).toBe(200);
    expect(Array.isArray(msgRes.body.messages)).toBe(true);

    const codeRes = await request(app)
      .get(`/api/sessions/${session.id}/code`)
      .set('Authorization', `Bearer ${studentToken}`);
    expect(codeRes.status).toBe(200);
    expect(codeRes.body.language).toBe('typescript');

    // End session
    const endRes = await request(app)
      .post(`/api/sessions/${session.id}/end`)
      .set('Authorization', `Bearer ${mentorToken}`);
    expect(endRes.status).toBe(200);
    expect(endRes.body.session.status).toBe('ended');

    // Joining ended session returns 410
    const endedJoin = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ token: session.inviteToken });
    expect(endedJoin.status).toBe(410);
  });
});
