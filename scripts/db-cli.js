'use strict';

const fs = require('fs');
const config = require('../server/config/env');
const { initDb, getDb } = require('../server/db');
const { seedDatabase } = require('../server/db/seed');

async function main() {
  const cmd = process.argv[2] || 'migrate';

  if (cmd === 'reset') {
    if (config.dbClient === 'sqlite') {
      for (const suffix of ['', '-wal', '-shm']) {
        const target = `${config.sqlite.path}${suffix}`;
        if (fs.existsSync(target)) fs.unlinkSync(target);
      }
      console.log(`Removed SQLite file: ${config.sqlite.path}`);
    } else {
      console.log('For MySQL reset, drop and recreate the database first, then run migrate & seed.');
    }
  }

  const db = await initDb();
  try {
    if (cmd === 'migrate') {
      const ran = await db.migrate();
      console.log(`Migrations applied (${db.client}): ${ran.length ? ran.join(', ') : 'already up to date'}`);
    } else if (cmd === 'seed' || cmd === 'reset') {
      await seedDatabase();
    } else {
      console.error(`Unknown command: ${cmd}. Use migrate | seed | reset.`);
      process.exitCode = 1;
    }
  } finally {
    await getDb().close();
  }
}

main().catch((err) => {
  console.error('[db-cli error]', err.message);
  process.exit(1);
});
