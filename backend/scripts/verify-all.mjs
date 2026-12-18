import assert from 'node:assert/strict';
import http from 'node:http';
import request from 'supertest';
import { io as createClient } from 'socket.io-client';
import { createApp } from '../dist/app.js';
import { MemoryDataStore } from '../dist/lib/store.js';
import { createSocketServer } from '../dist/sockets/index.js';
import { roomStates } from '../dist/sockets/roomState.js';

async function run() {
  const store = new MemoryDataStore();
  const mentorToken = 'mentor-tok';
  const studentToken = 'student-tok';
  const student2Token = 'student2-tok';
  const strangerToken = 'stranger-tok';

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

  let ioRef = null;
  const app = createApp(store, () => ioRef);
  const server = http.createServer(app);
  ioRef = createSocketServer(server, store);
  await new Promise((r) => server.listen(0, r));
  const { port } = server.address();
  const url = `http://localhost:${port}`;

  try {
    // 1. GET /health
    const health = await request(app).get('/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.status, 'ok');
    console.log('PASS: GET /health');

    // 2. GET /api/me
    const unauthMe = await request(app).get('/api/me');
    assert.equal(unauthMe.status, 401);
    const me = await request(app).get('/api/me').set('Authorization', `Bearer ${mentorToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.role, 'mentor');
    console.log('PASS: GET /api/me');

    // 3. PATCH /api/me
    const patchMe = await request(app)
      .patch('/api/me')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ fullName: 'Rohan Updated' });
    assert.equal(patchMe.status, 200);
    assert.equal(patchMe.body.fullName, 'Rohan Updated');
    console.log('PASS: PATCH /api/me');

    // 4. GET /api/ice-servers
    const ice = await request(app)
      .get('/api/ice-servers')
      .set('Authorization', `Bearer ${mentorToken}`);
    assert.equal(ice.status, 200);
    assert.ok(Array.isArray(ice.body.iceServers) && ice.body.iceServers.length > 0);
    console.log('PASS: GET /api/ice-servers');

    // 5. POST /api/sessions (student blocked, mentor succeeds)
    const studentCreate = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ title: 'Blocked', language: 'javascript' });
    assert.equal(studentCreate.status, 403);

    const created = await request(app)
      .post('/api/sessions')
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ title: 'React hooks deep-dive', language: 'typescript' });
    assert.equal(created.status, 201);
    const { session, inviteUrl } = created.body;
    assert.ok(session.inviteToken);
    assert.ok(inviteUrl.includes(session.inviteToken));
    console.log('PASS: POST /api/sessions');

    // 6. GET /api/sessions/invite/:token
    const preview = await request(app)
      .get(`/api/sessions/invite/${session.inviteToken}`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(preview.status, 200);
    assert.equal(preview.body.state, 'joinable');
    console.log('PASS: GET /api/sessions/invite/:token');

    // 7. POST /api/sessions/join (mentor 403, student 200, second student 409)
    const mentorJoin = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${mentorToken}`)
      .send({ token: session.inviteToken });
    assert.equal(mentorJoin.status, 403);

    const joinRes = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${studentToken}`)
      .send({ token: session.inviteToken });
    assert.equal(joinRes.status, 200);
    assert.equal(joinRes.body.session.inviteToken, undefined);

    const fullRes = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ token: session.inviteToken });
    assert.equal(fullRes.status, 409);
    console.log('PASS: POST /api/sessions/join (200, 403, 409)');

    // 8. GET /api/sessions & GET /api/sessions/:id (stranger 403)
    const listRes = await request(app)
      .get('/api/sessions')
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(listRes.status, 200);
    assert.equal(listRes.body.sessions.length, 1);

    const strangerGet = await request(app)
      .get(`/api/sessions/${session.id}`)
      .set('Authorization', `Bearer ${strangerToken}`);
    assert.equal(strangerGet.status, 403);
    console.log('PASS: GET /api/sessions & GET /api/sessions/:id');

    // 9. POST /api/sessions/:id/start
    const startRes = await request(app)
      .post(`/api/sessions/${session.id}/start`)
      .set('Authorization', `Bearer ${mentorToken}`);
    assert.equal(startRes.status, 200);
    assert.equal(startRes.body.session.status, 'active');
    console.log('PASS: POST /api/sessions/:id/start');

    // 10. Socket.io: auth rejection, non-member rejection, room:join, code:change, code:language, chat:send
    await assert.rejects(
      () =>
        new Promise((resolve, reject) => {
          const c = createClient(url, { auth: { token: 'bad' }, transports: ['websocket'] });
          c.on('connect', () => { c.disconnect(); resolve(); });
          c.on('connect_error', (err) => { c.disconnect(); reject(err); });
        }),
    );

    const connectClient = (token) =>
      new Promise((resolve, reject) => {
        const c = createClient(url, { auth: { token }, transports: ['websocket'] });
        c.on('connect', () => resolve(c));
        c.on('connect_error', reject);
      });

    const strangerSock = await connectClient(strangerToken);
    const strangerAck = await new Promise((r) =>
      strangerSock.emit('room:join', { sessionId: session.id }, r),
    );
    assert.equal(strangerAck.ok, false);
    strangerSock.disconnect();

    const mentorSock = await connectClient(mentorToken);
    const studentSock = await connectClient(studentToken);

    const ackM = await new Promise((r) => mentorSock.emit('room:join', { sessionId: session.id }, r));
    const ackS = await new Promise((r) => studentSock.emit('room:join', { sessionId: session.id }, r));
    assert.equal(ackM.ok, true);
    assert.equal(ackS.ok, true);

    const codePromise = new Promise((r) => studentSock.once('code:update', r));
    mentorSock.emit('code:change', { sessionId: session.id, content: 'const x = 42;', version: 0 });
    const codeUpd = await codePromise;
    assert.equal(codeUpd.content, 'const x = 42;');
    assert.equal(codeUpd.version, 1);

    const langPromise = new Promise((r) => studentSock.once('code:language', r));
    mentorSock.emit('code:language', { sessionId: session.id, language: 'python' });
    const langUpd = await langPromise;
    assert.equal(langUpd.language, 'python');

    const chatPromise = new Promise((r) => {
      mentorSock.on('chat:message', (m) => {
        if (m.type === 'user') r(m);
      });
    });
    const chatAck = await new Promise((r) =>
      studentSock.emit('chat:send', { sessionId: session.id, content: 'Hello mentor!' }, r),
    );
    assert.equal(chatAck.ok, true);
    const chatMsg = await chatPromise;
    assert.equal(chatMsg.content, 'Hello mentor!');
    console.log('PASS: Socket.io auth, room:join, code:change, code:language, chat:send');

    // 11. GET /api/sessions/:id/code (live room wins) & GET /api/sessions/:id/messages
    const liveCode = await request(app)
      .get(`/api/sessions/${session.id}/code`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(liveCode.status, 200);
    assert.equal(liveCode.body.content, 'const x = 42;');
    assert.equal(liveCode.body.language, 'python');

    const msgs = await request(app)
      .get(`/api/sessions/${session.id}/messages`)
      .set('Authorization', `Bearer ${studentToken}`);
    assert.equal(msgs.status, 200);
    assert.ok(msgs.body.messages.some((m) => m.content === 'Hello mentor!'));
    console.log('PASS: GET /api/sessions/:id/code & /messages');

    // 12. POST /api/sessions/:id/end & 410 on ended join
    const endedEvent = new Promise((r) => studentSock.once('session:ended', r));
    const endRes = await request(app)
      .post(`/api/sessions/${session.id}/end`)
      .set('Authorization', `Bearer ${mentorToken}`);
    assert.equal(endRes.status, 200);
    assert.equal(endRes.body.session.status, 'ended');
    const endedPayload = await endedEvent;
    assert.equal(endedPayload.reason, 'ended_by_mentor');

    const endedJoin = await request(app)
      .post('/api/sessions/join')
      .set('Authorization', `Bearer ${student2Token}`)
      .send({ token: session.inviteToken });
    assert.equal(endedJoin.status, 410);
    console.log('PASS: POST /api/sessions/:id/end & 410 on ended join');

    mentorSock.disconnect();
    studentSock.disconnect();
    roomStates.clear();
    console.log('\nALL BACKEND ENDPOINTS & SOCKET EVENTS VERIFIED!');
  } finally {
    await new Promise((r) => server.close(r));
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
