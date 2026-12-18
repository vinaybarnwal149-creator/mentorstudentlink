import { Router } from 'express';
import { env } from '../config/env.js';
import type { DataStore } from '../lib/store.js';
import { requireAuth } from '../middleware/auth.js';

export interface IceServerEntry {
  urls: string | string[];
  username?: string;
  credential?: string;
}

export function buildIceServers(): IceServerEntry[] {
  const servers: IceServerEntry[] = [];
  const stunUrls = env.STUN_URLS.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (stunUrls.length > 0) {
    servers.push({ urls: stunUrls });
  }
  if (env.TURN_URL) {
    servers.push({
      urls: env.TURN_URL,
      ...(env.TURN_USERNAME ? { username: env.TURN_USERNAME } : {}),
      ...(env.TURN_CREDENTIAL ? { credential: env.TURN_CREDENTIAL } : {}),
    });
  }
  return servers;
}

export function createIceServersRouter(store: DataStore): Router {
  const router = Router();
  router.get('/ice-servers', requireAuth(store), (_req, res) => {
    res.json({ iceServers: buildIceServers() });
  });
  return router;
}
