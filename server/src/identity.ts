import type { FastifyInstance, onRequestHookHandler } from 'fastify';
import { ensureProfile } from './me/profile.js';

/** Who makes the request. The API needs an id only; it never sees personal data. */
export type RequestUser = { id: string };

declare module 'fastify' {
  interface FastifyRequest {
    /** Set by `Identity.requireUser`; only read it in routes registered through `registerV1`. */
    user: RequestUser;
  }
}

/**
 * How the API knows its user. Core ships `localProfile()`. A host app with accounts passes its
 * own implementation to `createApi`, and keeps its tables, routes and mail in its own code.
 */
export type Identity = {
  /** Runs before every `/v1` route. Sets `request.user` or throws `AppError(401, …)`. */
  requireUser: onRequestHookHandler;
  /** Registers what the identity needs, e.g. sign-in routes. They stay outside `requireUser`. */
  register?: (app: FastifyInstance) => Promise<void>;
  /** Extra headers that browsers may send and read across origins. */
  cors?: { allowedHeaders?: string[]; exposedHeaders?: string[] };
  /** All visitors share one user, so the API refuses to start in production. */
  singleUser?: boolean;
};

export const LOCAL_PROFILE_ID = '00000000-0000-4000-8000-000000000001';

/** One built-in profile for every request: no accounts, no personal data. Local use only. */
export function localProfile(id: string = LOCAL_PROFILE_ID): Identity {
  return {
    singleUser: true,
    requireUser: async (request) => {
      request.user = { id };
    },
    register: async (app) => {
      app.addHook('onReady', () => ensureProfile(app.db, id));
    },
  };
}
