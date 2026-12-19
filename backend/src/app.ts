import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { pinoHttp } from 'pino-http';
import type { Server as SocketIOServer } from 'socket.io';
import { env, getAllowedOrigins } from './config/env.js';
import { logger } from './lib/logger.js';
import type { DataStore } from './lib/store.js';
import { errorHandler } from './middleware/error.js';
import { generalRateLimiter } from './middleware/rateLimit.js';
import { createAuthRouter } from './routes/auth.js';
import { createHealthRouter } from './routes/health.js';
import { createIceServersRouter } from './routes/iceServers.js';
import { createMeRouter } from './routes/me.js';
import { createSessionsRouter } from './routes/sessions.js';

export function createApp(store: DataStore, getIo: () => SocketIOServer | null = () => null): Express {
  const app = express();

  // Required behind Railway / Render / Vercel reverse proxies for rate-limiting & client IP
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );
  app.use(
    cors({
      origin: getAllowedOrigins(),
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  if (env.NODE_ENV !== 'test') {
    app.use(pinoHttp({ logger }));
  }

  app.use(generalRateLimiter);

  app.use('/', createHealthRouter());
  app.use('/api/auth', createAuthRouter());
  app.use('/api', createMeRouter(store));
  app.use('/api/sessions', createSessionsRouter(store, getIo));
  app.use('/api', createIceServersRouter(store));

  app.use(errorHandler);
  return app;
}
