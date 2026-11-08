import type { preHandlerHookHandler } from 'fastify';
import { AppError } from './errors.js';

export type AuthUser = { id: string; email: string };

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by `requireUser`; only read it in routes that use that preHandler. */
    user: AuthUser;
  }
}

const unauthorized = () => new AppError(401, 'UNAUTHORIZED', 'Authentication required');

/**
 * `/v1/*` auth: only `Authorization: Bearer <token>` counts. The session cookie is
 * deliberately not forwarded, so cookie-only requests get 401.
 */
export const requireUser: preHandlerHookHandler = async (request) => {
  const authorization = request.headers.authorization;
  if (!authorization) throw unauthorized();
  const session = await request.server.auth.api.getSession({
    headers: new Headers({ authorization }),
  });
  if (!session) throw unauthorized();
  request.user = { id: session.user.id, email: session.user.email };
};
