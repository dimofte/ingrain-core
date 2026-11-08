import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { TestProject } from 'vitest/node';
import pg from 'pg';
import { runMigrations } from '../db/migrate.js';
import { REJECTED_CAPTCHA, TEST_DATABASE_URL } from './env.js';

export async function ensureDatabase(url: string): Promise<void> {
  const target = new URL(url);
  const name = decodeURIComponent(target.pathname.slice(1));
  const admin = new URL(url);
  admin.pathname = '/postgres';
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const found = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (found.rowCount === 0) await client.query(`CREATE DATABASE "${name.replace(/"/g, '""')}"`);
  } finally {
    await client.end();
  }
}

declare module 'vitest' {
  interface ProvidedContext {
    turnstileVerifyUrl: string;
  }
}

/** Local Turnstile siteverify stub, so captcha tests never call Cloudflare. */
function startTurnstileStub(): Promise<Server> {
  const server = createServer((req, res) => {
    let raw = '';
    req.on('data', (chunk) => (raw += String(chunk)));
    req.on('end', () => {
      let token: unknown;
      try {
        token = (JSON.parse(raw) as { response?: unknown }).response;
      } catch {
        token = undefined;
      }
      const success = typeof token === 'string' && token !== REJECTED_CAPTCHA;
      res.writeHead(200, { 'content-type': 'application/json' });
      res.end(
        JSON.stringify({ success, 'error-codes': success ? [] : ['invalid-input-response'] })
      );
    });
  });
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)));
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  await ensureDatabase(TEST_DATABASE_URL);
  await runMigrations(TEST_DATABASE_URL);
  const stub = await startTurnstileStub();
  const { port } = stub.address() as AddressInfo;
  project.provide('turnstileVerifyUrl', `http://127.0.0.1:${port}/siteverify`);
  return () => new Promise<void>((resolve) => stub.close(() => resolve()));
}
