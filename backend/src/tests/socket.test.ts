import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { io as createClient, type Socket as ClientSocket } from 'socket.io-client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../app.js';
import { MemoryDataStore } from '../lib/store.js';
import { createSocketServer } from '../sockets/index.js';
import { roomStates } from '../sockets/roomState.js';

describe('MentorLink Socket.io integration', () => {
  let store: MemoryDataStore;
  let server: http.Server;
  let url: string;
  let sessionId: string;
  const sockets: ClientSocket[] = [];

  const mentorToken = 'mentor-tok';
  const studentToken = 'student-tok';
  const strangerToken = 'stranger-tok';

  beforeEach(async () => {
    roomStates.clear();
    store = new MemoryDataStore();
    store.seedUser(mentorToken, {
      id: '11111111-1111-4111-8111-111111111111',
      fullName: 'Asha Mentor',
      role: 'mentor',
    });
    store.seedUser(studentToken, {
      id: '22222222-2222-4222-8222-222222222222',
      fullName: 'Rohan Student',
      role: 'student',
    });
    store.seedUser(strangerToken, {
      id: '44444444-4444-4444-8444-444444444444',
      fullName: 'Stranger',
      role: 'student',
    });

    const session = await store.createSession({
      mentorId: '11111111-1111-4111-8111-111111111111',
      title: 'Socket Test',
      language: 'javascript',
    });
    await store.bindStudentToSession(session.id, '22222222-2222-4222-8222-222222222222');
    await store.startSession(session.id);
    sessionId = session.id;

    let ioRef: ReturnType<typeof createSocketServer> | null = null;
    const app = createApp(store, () => ioRef);
    server = http.createServer(app);
    ioRef = createSocketServer(server, store);
    await new Promise<void>((resolve) => server.listen(0, resolve));
    const addr = server.address() as AddressInfo;
    url = `http://localhost:${addr.port}`;
  });

  afterEach(async () => {
    for (const s of sockets) {
      s.disconnect();
    }
    sockets.length = 0;
    await new Promise<void>((resolve) => server.close(() => resolve()));
  });

  function connect(token: string): Promise<ClientSocket> {
    return new Promise((resolve, reject) => {
      const client = createClient(url, { auth: { token }, transports: ['websocket'] });
      sockets.push(client);
      client.on('connect', () => resolve(client));
      client.on('connect_error', reject);
    });
  }

  it('rejects unauthenticated socket', async () => {
    await expect(connect('bad-token')).rejects.toThrow();
  });

  it('rejects non-member room:join', async () => {
    const stranger = await connect(strangerToken);
    const ack = await new Promise<{ ok: boolean; error?: string }>((resolve) => {
      stranger.emit('room:join', { sessionId }, resolve);
    });
    expect(ack.ok).toBe(false);
    expect(ack.error).toBe('Forbidden');
  });

  it('syncs code, language, and chat between mentor and student', async () => {
    const mentor = await connect(mentorToken);
    const student = await connect(studentToken);

    const joinM = await new Promise<{ ok: boolean }>((r) => mentor.emit('room:join', { sessionId }, r));
    const joinS = await new Promise<{ ok: boolean }>((r) => student.emit('room:join', { sessionId }, r));
    expect(joinM.ok).toBe(true);
    expect(joinS.ok).toBe(true);

    // Code sync
    const codePromise = new Promise<{ content: string; version: number }>((resolve) => {
      student.once('code:update', resolve);
    });
    mentor.emit('code:change', { sessionId, content: 'console.log("hi");', version: 0 });
    const codeUpdate = await codePromise;
    expect(codeUpdate.content).toBe('console.log("hi");');
    expect(codeUpdate.version).toBe(1);

    // Language sync
    const langPromise = new Promise<{ language: string }>((resolve) => {
      student.once('code:language', resolve);
    });
    mentor.emit('code:language', { sessionId, language: 'python' });
    const langUpdate = await langPromise;
    expect(langUpdate.language).toBe('python');

    // Chat sync + persistence
    const chatPromise = new Promise<{ content: string; senderName: string }>((resolve) => {
      mentor.once('chat:message', (msg) => {
        if (msg.type === 'user') resolve(msg);
      });
    });
    const chatAck = await new Promise<{ ok: boolean }>((r) =>
      student.emit('chat:send', { sessionId, content: 'Hello mentor!' }, r),
    );
    expect(chatAck.ok).toBe(true);
    const chatMsg = await chatPromise;
    expect(chatMsg.content).toBe('Hello mentor!');
    expect(chatMsg.senderName).toBe('Rohan Student');

    const persisted = await store.listMessages(sessionId, 50);
    expect(persisted.some((m) => m.content === 'Hello mentor!')).toBe(true);
  });
});
