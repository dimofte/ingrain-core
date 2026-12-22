import cors from '@fastify/cors';
import { DrizzleQueryError } from 'drizzle-orm/errors';
import Fastify, { type FastifyInstance, type FastifyPluginAsync } from 'fastify';
import type { Writable } from 'node:stream';
import { stdSerializers } from 'pino';
import type { Config } from './config.js';
import { contentRoutes } from './content/routes.js';
import { createDb, type Db } from './db/client.js';
import { registerErrorHandler } from './http/errors.js';
import { registerHealthRoutes } from './http/health.js';
import { matchTrustedOrigin } from './http/origins.js';
import { registerV1 } from './http/v1.js';
import { localProfile, type Identity } from './identity.js';
import { meRoutes } from './me/routes.js';
import { mistakeRoutes } from './mistakes/routes.js';
import { progressRoutes } from './progress/routes.js';
import { questRoutes } from './quests/routes.js';

export type ApiOptions = {
  /** Who the user is. Default: one built-in local profile. */
  identity?: Identity;
  /** Extra `/v1` route modules of the host app. They get `request.user`, like the core routes. */
  plugins?: FastifyPluginAsync[];
  /** Enables logging into this stream (tests use it to inspect log output). */
  logStream?: Writable;
};

declare module 'fastify' {
  interface FastifyInstance {
    db: Db;
  }
}

/** Log paths that carry credentials; pino replaces them with "[Redacted]". */
export const LOG_REDACT = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
  // Ad-hoc `log.info({ headers: request.headers })` calls.
  'headers.authorization',
  'headers.cookie',
];

/**
 * Keep personal data out of the logs. Fastify's default request log carries the client's IP
 * address. A failed query carries the values of its parameters in the message, so only the
 * query, the database error code and the stack frames are logged.
 */
const serializers = {
  req: (req: { method?: string; url?: string }) => ({ method: req.method, url: req.url }),
  err: (err: Error) => {
    if (!(err instanceof DrizzleQueryError)) return stdSerializers.err(err);
    const frames = err.stack?.split('\n').filter((line) => /^\s+at /.test(line)) ?? [];
    return {
      type: 'DrizzleQueryError',
      message: `Failed query: ${err.query}`,
      code: (err.cause as { code?: string } | undefined)?.code,
      stack: frames.join('\n'),
    };
  },
};

/** Builds the API. The caller starts it with `app.listen`. */
export async function createApi(
  config: Config,
  { identity = localProfile(), plugins = [], logStream }: ApiOptions = {}
): Promise<FastifyInstance> {
  if (identity.singleUser && config.nodeEnv === 'production') {
    throw new Error(
      'The local profile must not run in production: all visitors would share one user. ' +
        'Pass an `identity` with accounts to createApi.'
    );
  }

  const app = Fastify({
    trustProxy: config.nodeEnv === 'production',
    logger: logStream
      ? { stream: logStream, redact: LOG_REDACT, serializers }
      : config.nodeEnv === 'test'
        ? false
        : { redact: LOG_REDACT, serializers },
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
      ...(identity.cors?.allowedHeaders ?? []),
    ],
    exposedHeaders: ['x-total-count', ...(identity.cors?.exposedHeaders ?? [])],
    // Browsers cache the preflight for 10 min (Chrome caps it at 2 h, Firefox at 24 h).
    maxAge: 600,
  });

  const { db, pool } = createDb(config.databaseUrl, config.dbPoolMax);
  app.addHook('onClose', async () => {
    await pool.end();
  });
  app.decorate('db', db);
  app.decorateRequest('user', null as never);

  registerHealthRoutes(app, pool);
  await identity.register?.(app);
  // Core resources first, then the host app's modules.
  await registerV1(app, identity, [
    meRoutes,
    contentRoutes,
    progressRoutes,
    questRoutes,
    mistakeRoutes,
    ...plugins,
  ]);

  return app;
}
