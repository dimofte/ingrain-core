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
import { registerHealthRoutes } from './http/health.js';
import { registerV1 } from './http/v1.js';
import type { Mailer } from './mail/types.js';
import { contentRoutes } from './content/routes.js';
import { mistakeRoutes } from './mistakes/routes.js';
import { meRoutes } from './me/routes.js';
import { progressRoutes } from './progress/routes.js';
import { questRoutes } from './quests/routes.js';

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

/** Log paths that carry credentials; pino replaces them with "[Redacted]". */
export const LOG_REDACT = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-auth-token"]',
  'res.headers["set-cookie"]',
  // Ad-hoc `log.info({ headers: request.headers })` calls.
  'headers.authorization',
  'headers.cookie',
];

export async function buildApp(config: Config, deps: AppDeps = {}): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: config.nodeEnv === 'production',
    logger: deps.logStream
      ? { stream: deps.logStream, redact: LOG_REDACT }
      : config.nodeEnv === 'test'
        ? false
        : { redact: LOG_REDACT },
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
    allowedHeaders: [
      'authorization',
      'content-type',
      'idempotency-key',
      'x-captcha-response',
      'x-otp-intent',
    ],
    exposedHeaders: ['set-auth-token', 'x-total-count'],
    // Browsers cache the preflight for 10 min (Chrome caps it at 2 h, Firefox at 24 h).
    maxAge: 600,
  });

  const { db, pool } = createDb(config.databaseUrl, config.dbPoolMax);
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

  registerHealthRoutes(app, pool);
  await app.register(authRoutes, { config });
  // Authenticated /v1 resources: add new route modules to this list.
  await registerV1(app, [meRoutes, contentRoutes, progressRoutes, questRoutes, mistakeRoutes]);

  return app;
}
