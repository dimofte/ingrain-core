import cors from '@fastify/cors';
import Fastify, { type FastifyInstance } from 'fastify';
import { matchTrustedOrigin } from './auth/origins.js';
import type { Config } from './config.js';
import { registerErrorHandler } from './http/errors.js';
import type { Mailer } from './mail/types.js';

export type AppDeps = { mailer?: Mailer };

export async function buildApp(config: Config, _deps: AppDeps = {}): Promise<FastifyInstance> {
  const app = Fastify({
    trustProxy: config.nodeEnv === 'production',
    logger:
      config.nodeEnv === 'test'
        ? false
        : {
            redact: [
              'req.headers.authorization',
              'req.headers.cookie',
              'res.headers["set-auth-token"]',
              'res.headers["set-cookie"]',
            ],
          },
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

  app.get('/health', async () => ({ status: 'ok' }));

  return app;
}
