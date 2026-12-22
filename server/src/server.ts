import { createApi } from './app.js';
import { loadConfig } from './config.js';
import { localProfile } from './identity.js';

const config = loadConfig(process.env);
const app = await createApi(config, { identity: localProfile() });

const shutdown = async () => {
  await app.close();
  process.exit(0);
};
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

await app.listen({ port: config.port, host: config.host });
