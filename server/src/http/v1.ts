import type { FastifyInstance, FastifyPluginAsync } from 'fastify';
import type { Identity } from '../identity.js';

/**
 * Registers the `/v1` resource routes in one encapsulated scope whose `onRequest` hook runs
 * `identity.requireUser` for every route in it (before body parsing and schema validation, so
 * calls without a user always get 401). Route modules must not add their own check. Routes that
 * work without a user belong in `Identity.register`, outside this scope.
 */
export async function registerV1(
  app: FastifyInstance,
  identity: Identity,
  routes: FastifyPluginAsync[]
): Promise<void> {
  await app.register(async (scope) => {
    scope.addHook('onRequest', identity.requireUser);
    for (const route of routes) await scope.register(route);
  });
}
