import http from 'node:http';
import type { Server as SocketIOServer } from 'socket.io';
import { createApp } from './app.js';
import { env, isSupabaseConfigured } from './config/env.js';
import { startBackgroundJobs } from './jobs/cleanup.js';
import { logger } from './lib/logger.js';
import { SupabaseDataStore, type DataStore } from './lib/store.js';
import { getSupabaseAdmin } from './lib/supabase.js';
import { createSocketServer } from './sockets/index.js';

function createStore(): DataStore {
  const supabase = getSupabaseAdmin();
  if (!supabase || !isSupabaseConfigured()) {
    logger.error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in backend/.env. Cannot start without Supabase.',
    );
    process.exit(1);
  }
  logger.info('Using SupabaseDataStore');
  return new SupabaseDataStore(supabase);
}

const store = createStore();
let io: SocketIOServer | null = null;
const app = createApp(store, () => io);
const server = http.createServer(app);
io = createSocketServer(server, store);
const stopJobs = startBackgroundJobs(store, () => io);

server.listen(env.PORT, () => {
  logger.info(`MentorLink backend listening on http://localhost:${env.PORT}`);
});

function shutdown() {
  stopJobs();
  io?.close();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
