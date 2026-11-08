import type { FastifyError, FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

export class AppError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message);
    this.name = 'AppError';
  }
}

const CLIENT_ERROR_CODES: Record<number, string> = {
  413: 'PAYLOAD_TOO_LARGE',
  415: 'UNSUPPORTED_MEDIA_TYPE',
};

export function registerErrorHandler(app: FastifyInstance): void {
  app.setErrorHandler((err: FastifyError | AppError | ZodError, req, reply) => {
    if (err instanceof AppError) {
      return reply.status(err.status).send({ error: { code: err.code, message: err.message } });
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({
        error: { code: 'VALIDATION', message: err.issues.map((i) => i.message).join('; ') },
      });
    }
    const fastifyErr = err as FastifyError;
    if (fastifyErr.validation) {
      return reply.status(400).send({ error: { code: 'VALIDATION', message: fastifyErr.message } });
    }
    const status = fastifyErr.statusCode;
    if (status !== undefined && status >= 400 && status < 500) {
      req.log.warn({ err }, 'client error');
      const code = CLIENT_ERROR_CODES[status] ?? 'BAD_REQUEST';
      return reply.status(status).send({ error: { code, message: fastifyErr.message } });
    }
    req.log.error({ err }, 'unhandled error');
    return reply
      .status(500)
      .send({ error: { code: 'INTERNAL', message: 'Internal server error' } });
  });

  app.setNotFoundHandler((_req, reply) =>
    reply.status(404).send({ error: { code: 'NOT_FOUND', message: 'Route not found' } })
  );
}
