import { apiFetch, apiUrl } from './helpers/api';

/** Fails early, with one clear message, when the API or its data is missing. */
export default async function globalSetup() {
  const lessons = await apiFetch<unknown[]>(
    '/v1/lessons?id=965b645e-c154-5bb3-9144-a9996a92e8a8'
  ).catch((error: unknown) => {
    throw new Error(`The API at ${apiUrl()} does not answer. Start it with \`pnpm api:dev\`.`, {
      cause: error,
    });
  });
  if (lessons.length === 0) {
    throw new Error('The sample course is missing. Run `pnpm db:seed --content --e2e`.');
  }
}
