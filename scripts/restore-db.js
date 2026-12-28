'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const config = require('../server/config/env');

const inputPath = process.argv[2];
if (!inputPath) {
  console.error('Cách dùng: npm run db:restore -- backups/<ten-file-sao-luu>');
  process.exit(1);
}

const resolved = path.isAbsolute(inputPath) ? inputPath : path.resolve(config.rootDir, inputPath);
if (!fs.existsSync(resolved)) {
  console.error(`Không tìm thấy file sao lưu: ${resolved}`);
  process.exit(1);
}

if (config.dbClient === 'sqlite') {
  fs.mkdirSync(path.dirname(config.sqlite.path), { recursive: true });
  for (const suffix of ['-wal', '-shm']) {
    const stale = `${config.sqlite.path}${suffix}`;
    if (fs.existsSync(stale)) fs.unlinkSync(stale);
  }
  fs.copyFileSync(resolved, config.sqlite.path);
  console.log(`Đã khôi phục SQLite từ: ${resolved} -> ${config.sqlite.path}`);
} else {
  const args = [
    '-h',
    config.mysql.host,
    '-P',
    String(config.mysql.port),
    '-u',
    config.mysql.user,
    '--default-character-set=utf8mb4',
    config.mysql.database,
  ];
  const env = { ...process.env };
  if (config.mysql.password) env.MYSQL_PWD = config.mysql.password;
  const sqlContent = fs.readFileSync(resolved);
  execFileSync('mysql', args, { env, input: sqlContent, maxBuffer: 50 * 1024 * 1024 });
  console.log(`Đã khôi phục MySQL thành công từ: ${resolved}`);
}
