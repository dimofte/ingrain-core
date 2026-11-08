import type { FastifyInstance } from 'fastify';
import type pg from 'pg';

/** `/health` waits at most this long for `SELECT 1`. */
export const HEALTH_DB_TIMEOUT_MS = 2000;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * `GET /live`: the process answers (no DB). Docker HEALTHCHECK and Caddy's active
 * health check use it, so a database outage does not mark the container unhealthy.
 * `GET /health`: the API can reach the database (`SELECT 1`). Uptime monitors and the
 * post-deploy gate use it; `503 DB_UNAVAILABLE` when the query fails or is too slow.
 */
export function registerHealthRoutes(app: FastifyInstance, pool: pg.Pool): void {
  app.get('/live', async () => ({ status: 'ok' }));

  app.get('/health', async (request, reply) => {
    try {
      await withTimeout(pool.query('SELECT 1'), HEALTH_DB_TIMEOUT_MS);
      return { status: 'ok' };
    } catch (err) {
      request.log.warn({ err }, 'health: database unavailable');
      return reply
        .status(503)
        .send({ error: { code: 'DB_UNAVAILABLE', message: 'Database unavailable' } });
    }
  });
}
