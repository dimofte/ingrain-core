import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import type { Writable } from 'node:stream';
import { createAuth, type Auth } from './auth/auth.js';
import { createMailer } from './auth/email.js';
import { matchTrustedOrigin } from './auth/origins.js';
import { authRoutes } from './auth/routes.js';
import type { Config } from './config.js';
import { createDb, type Db } from './db/client.js';
import { registerErrorHandler } from './http/errors.js';
import type { Mailer } from './mail/types.js';
import { meRoutes } from './me/routes.js';

export type AppDeps = {
  mailer?: Mailer;
  /** Enables logging into this stream (tests use it to inspect log output). */
  logStream?: Writable;
};

declare module 'fastify' {
  interface FastifyInstance {
    auth: Auth;
    db: Db;
  }
}

const redact = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-auth-token"]',
  'res.headers["set-cookie"]',
];

export async function buildApp(config: Config, deps: AppDeps = {}): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: config.nodeEnv === 'production',
    logger: deps.logStream
      ? { stream: deps.logStream, redact }
      : config.nodeEnv === 'test'
        ? false
        : { redact },
  });

  registerErrorHandler(app);

  await app.register(cors, {
    origin: (origin, cb) => {
      // Non-browser callers send no Origin; CORS does not apply to them.
      if (!origin) return cb(null, false);
      cb(null, matchTrustedOrigin(origin, config.trustedOrigins));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['authorization', 'content-type', 'x-captcha-response', 'x-otp-intent'],
    exposedHeaders: ['set-auth-token', 'x-total-count'],
  });

  const { db, pool } = createDb(config.databaseUrl);
  app.addHook('onClose', async () => {
    await pool.end();
  });
  const auth = createAuth({
    config,
    db,
    mailer: deps.mailer ?? createMailer(config),
    logger: app.log,
  });
  app.decorate('db', db);
  app.decorate('auth', auth);
  app.decorateRequest('user', null as never);

  app.get('/health', async () => ({ status: 'ok' }));
  await app.register(authRoutes, { config });
  await app.register(meRoutes);

  return app;
}
