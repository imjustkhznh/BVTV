'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const config = require('../server/config/env');

const backupsDir = path.join(config.rootDir, 'backups');
fs.mkdirSync(backupsDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);

if (config.dbClient === 'sqlite') {
  if (!fs.existsSync(config.sqlite.path)) {
    console.error(`Không tìm thấy file database SQLite: ${config.sqlite.path}`);
    process.exit(1);
  }
  const dest = path.join(backupsDir, `minhkhai-${stamp}.sqlite`);
  const { DatabaseSync } = require('node:sqlite');
  const db = new DatabaseSync(config.sqlite.path);
  try {
    // Safe hot backup via VACUUM INTO
    const escaped = dest.replace(/'/g, "''");
    db.exec(`VACUUM INTO '${escaped}';`);
  } finally {
    db.close();
  }
  console.log(`Đã sao lưu SQLite thành công: ${dest}`);
} else {
  const dest = path.join(backupsDir, `minhkhai-mysql-${stamp}.sql`);
  const args = [
    '-h',
    config.mysql.host,
    '-P',
    String(config.mysql.port),
    '-u',
    config.mysql.user,
    '--single-transaction',
    '--routines',
    '--default-character-set=utf8mb4',
    config.mysql.database,
  ];
  const env = { ...process.env };
  if (config.mysql.password) env.MYSQL_PWD = config.mysql.password;
  const output = execFileSync('mysqldump', args, { env, maxBuffer: 50 * 1024 * 1024 });
  fs.writeFileSync(dest, output);
  console.log(`Đã sao lưu MySQL thành công: ${dest}`);
}
