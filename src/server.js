import http from 'node:http';
import { createApp } from './app.js';
import { closeDatabase } from './database/database.js';
import { logger } from './utils/logger.js';
import { env } from './config/env.js';

const { app, apollo } = await createApp();
const server = http.createServer(app);
server.listen(env.port, () => logger.info({ port: env.port }, 'GraphQL service listening'));

const shutdown = async (signal) => {
  logger.info({ signal }, 'Shutdown requested');
  await apollo.stop();
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
