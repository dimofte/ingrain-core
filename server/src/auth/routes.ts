import { APIError } from 'better-auth/api';
import { fromNodeHeaders } from 'better-auth/node';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { z } from 'zod';
import type { Config } from '../config.js';
import { AppError } from '../http/errors.js';
import { isAllowedRedirect } from './redirect.js';

const invalidRedirect = () =>
  new AppError(400, 'INVALID_REDIRECT', 'redirect is not an allowed callback URL');

function allowedRedirect(value: unknown, config: Config): string {
  if (typeof value !== 'string' || !isAllowedRedirect(value, config.trustedOrigins)) {
    throw invalidRedirect();
  }
  return value;
}

/** Forward a Fetch `Response` from Better Auth to Fastify. CORS stays owned by @fastify/cors. */
async function sendResponse(reply: FastifyReply, res: Response): Promise<FastifyReply> {
  reply.status(res.status);
  res.headers.forEach((value, key) => {
    if (key === 'set-cookie' || key.startsWith('access-control-')) return;
    reply.header(key, value);
  });
  const cookies = res.headers.getSetCookie();
  if (cookies.length) reply.header('set-cookie', cookies);
  return reply.send(res.body ? Buffer.from(await res.arrayBuffer()) : null);
}

/**
 * `ALL /api/auth/*` (Better Auth handler), the enabled-provider list and the two OAuth
 * navigation routes.
 *
 * Bearer hand-off after OAuth: `POST /api/auth/one-time-token/verify` sets the session
 * cookie, so the bearer plugin returns the token in the `set-auth-token` response header
 * (verified in test/auth.test.ts); the body also carries `session.token`.
 */
export async function authRoutes(app: FastifyInstance, opts: { config: Config }): Promise<void> {
  const { config } = opts;
  const { auth } = app;

  await app.register(async (scope) => {
    // Better Auth parses and validates bodies itself: pass them through untouched.
    scope.removeAllContentTypeParsers();
    scope.addContentTypeParser('*', { parseAs: 'string' }, (_req, body, done) => done(null, body));

    // Password-reset link target; `disabledPaths` cannot match a path with a parameter.
    scope.get('/api/auth/reset-password/*', async () => {
      throw new AppError(404, 'NOT_FOUND', 'Route not found');
    });

    scope.route({
      method: ['GET', 'POST'],
      url: '/api/auth/*',
      handler: async (request: FastifyRequest, reply) => {
        const url = new URL(request.url, config.authUrl);
        const body =
          typeof request.body === 'string' && request.body.length ? request.body : undefined;
        const res = await auth.handler(
          new Request(url, {
            method: request.method,
            headers: fromNodeHeaders(request.headers),
            body,
          })
        );
        return sendResponse(reply, res);
      },
    });
  });

  const providers = config.googleClientId && config.googleClientSecret ? ['google'] : [];

  // Public: the app shows a provider's sign-in button only when it is listed here.
  app.get('/v1/auth/providers', async (_request, reply) => {
    reply.header('cache-control', 'public, max-age=300');
    return { providers };
  });

  const startQuery = z.object({
    provider: z.string().refine((p) => providers.includes(p), { message: 'Unsupported provider' }),
  });

  app.get('/v1/auth/oauth/start', async (request, reply) => {
    const query = request.query as Record<string, unknown>;
    const { provider } = startQuery.parse(query);
    const redirect = allowedRedirect(query.redirect, config);

    const complete = new URL('/v1/auth/oauth/complete', config.authUrl);
    complete.searchParams.set('redirect', redirect);
    complete.searchParams.set('provider', provider);

    // Server-side call: the OAuth state cookie is set on this top-level navigation,
    // so it is first-party on the API host even when the app is on another site.
    const { headers, response } = await auth.api.signInSocial({
      body: {
        provider,
        callbackURL: complete.toString(),
        errorCallbackURL: redirect,
        disableRedirect: true,
      },
      returnHeaders: true,
    });
    if (!response.url) throw new Error('signInSocial returned no URL');
    const cookies = headers?.getSetCookie() ?? [];
    if (cookies.length) reply.header('set-cookie', cookies);
    return reply.redirect(response.url, 302);
  });

  app.get('/v1/auth/oauth/complete', async (request, reply) => {
    const query = request.query as Record<string, unknown>;
    const target = new URL(allowedRedirect(query.redirect, config));
    if (typeof query.provider === 'string' && providers.includes(query.provider)) {
      target.searchParams.set('provider', query.provider);
    }

    // Only the session cookie set by the OAuth callback counts here.
    const cookie = request.headers.cookie;
    try {
      if (!cookie) throw new APIError('UNAUTHORIZED');
      const { token } = await auth.api.generateOneTimeToken({ headers: new Headers({ cookie }) });
      target.searchParams.set('ott', token);
    } catch (err) {
      if (!(err instanceof APIError) || err.statusCode !== 401) throw err;
      target.searchParams.set('error', 'no_session');
    }
    return reply.redirect(target.toString(), 302);
  });
}
