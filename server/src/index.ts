import 'dotenv/config';
import { createApp } from './app.ts';
import { getEnvConfig } from './utils/env.ts';
import { disconnectPrisma } from './utils/prisma.ts';

const config = getEnvConfig();
const app = createApp();

const server = app.listen(config.port, '0.0.0.0', () => {
  console.log(
    `Sweety API server listening on http://localhost:${config.port} (env: ${config.nodeEnv}, timezone: ${config.appTimezone})`,
  );
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}. Closing Sweety API server...`);
  server.close(async () => {
    await disconnectPrisma();
    process.exit(0);
  });
}

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
