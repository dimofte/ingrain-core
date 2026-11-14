import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import { requireUser } from './requireUser.js';

/**
 * Registers the authenticated `/v1` resource routes in one encapsulated scope whose
 * `onRequest` hook runs `requireUser` for every route in it (before body parsing and
 * schema validation, so unauthenticated calls always get 401). Route modules must not
 * add their own auth. To add resources, append the module to the list passed in
 * `buildApp` (`registerV1(app, [meRoutes, …])`). The `/v1/auth/oauth/*` navigation
 * routes are cookie-based and stay outside this scope (see `auth/routes.ts`).
 */
export async function registerV1(
  app: FastifyInstance,
  routes: FastifyPluginAsync[]
): Promise<void> {
  await app.register(async (scope) => {
    scope.addHook('onRequest', requireUser);
    for (const route of routes) await scope.register(route);
  });
}
