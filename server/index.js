'use strict';

const config = require('./config/env');
const { initDb, getDb } = require('./db');
const { seedDatabase } = require('./db/seed');
const { createApp } = require('./app');

async function startServer() {
  console.log(`Starting Minh Khai BVTV (${config.nodeEnv}) using DB_CLIENT=${config.dbClient}...`);

  const db = await initDb();
  console.log(`Database connection OK (${db.client}).`);

  const applied = await db.migrate();
  if (applied.length > 0) {
    console.log(`Applied migrations: ${applied.join(', ')}`);
  }

  // Ensure baseline catalog exists on fresh SQLite/MySQL startup
  const catCount = await db.queryOne('SELECT COUNT(*) AS cnt FROM categories');
  if (Number(catCount?.cnt || 0) === 0) {
    console.log('Empty database detected — running initial seed...');
    await seedDatabase();
  }

  const app = createApp();
  const server = app.listen(config.port, config.host, () => {
    console.log(`Minh Khai BVTV listening at http://${config.host === '0.0.0.0' ? 'localhost' : config.host}:${config.port}`);
    console.log(`Admin console: http://localhost:${config.port}/admin`);
  });

  const shutdown = async (signal) => {
    console.log(`\nReceived ${signal}, closing server and database pool...`);
    server.close(async () => {
      try {
        await getDb().close();
      } catch {
        // ignore close errors
      }
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[FATAL STARTUP ERROR]', err.message);
  process.exit(1);
});
