import 'dotenv/config';
import { execFile } from 'node:child_process';
import http from 'node:http';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { createApp } from './server/src/app.ts';
import { getEnvConfig } from './server/src/utils/env.ts';
import { disconnectPrisma, isDatabaseConfigured } from './server/src/utils/prisma.ts';

const execFileAsync = promisify(execFile);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);


async function applyPendingMigrations(): Promise<void> {
  if (!isDatabaseConfigured()) return;

  const prismaCli = path.resolve(
    __dirname,
    'node_modules',
    'prisma',
    'build',
    'index.js',
  );

  const schemaPath = path.resolve(
    __dirname,
    'server',
    'prisma',
    'schema.prisma',
  );

  try {
    const { stdout } = await execFileAsync(
      process.execPath,
      [prismaCli, 'migrate', 'deploy', '--schema', schemaPath],
      {
        cwd: __dirname,
        env: process.env,
        timeout: 60000,
      },
    );

    if (stdout && stdout.trim()) {
      console.log(stdout.trim());
    }
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : 'Unknown migration error';

    console.warn(
      `Prisma migrate deploy did not complete automatically: ${message}`,
    );
  }
}


async function startUnifiedServer(): Promise<void> {
  const config = getEnvConfig();
  const port = Number(process.env.PORT) || 3000;

  if (config.nodeEnv !== 'test') {
    await applyPendingMigrations();
  }

  const app = createApp();
  const httpServer = http.createServer(app);

  if (config.nodeEnv !== 'production') {
    const disableHmr =
      process.env.DISABLE_HMR === 'true' || Boolean(process.env.APP_URL?.trim());
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: disableHmr ? false : undefined,
        hmr: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.use((req, res, next) => {
      if (req.method === 'GET' && !req.path.startsWith('/api')) {
        res.sendFile(path.join(distDir, 'index.html'));
        return;
      }
      next();
    });
  }

  httpServer.listen(port, '0.0.0.0', () => {
    console.log(
      `Sweety full-stack server running on http://localhost:${port} (env: ${config.nodeEnv}, timezone: ${config.appTimezone})`,
    );
  });

  const shutdown = async (signal: string) => {
    console.log(`Received ${signal}. Shutting down Sweety server...`);
    httpServer.close(async () => {
      await disconnectPrisma();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startUnifiedServer().catch((error) => {
  console.error('Failed to start Sweety server:', error);
  process.exit(1);
});
