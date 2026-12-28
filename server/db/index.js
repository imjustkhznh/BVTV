'use strict';

const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const config = require('../config/env');
const { SQLITE_MIGRATIONS } = require('./sqlite-schema');

let dbInstance = null;

function createSqliteAdapter() {
  const { DatabaseSync } = require('node:sqlite');
  fs.mkdirSync(path.dirname(config.sqlite.path), { recursive: true });
  const rawDb = new DatabaseSync(config.sqlite.path);
  rawDb.exec('PRAGMA foreign_keys = ON;');
  rawDb.exec('PRAGMA journal_mode = WAL;');
  rawDb.exec('PRAGMA busy_timeout = 5000;');

  const execSql = (db) => ({
    client: 'sqlite',
    async query(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      const stmt = db.prepare(normalized);
      const isSelect = /^(SELECT|PRAGMA|WITH)\b/i.test(normalized);
      if (isSelect) {
        return stmt.all(...params);
      }
      const res = stmt.run(...params);
      return {
        insertId: Number(res.lastInsertRowid || 0),
        affectedRows: Number(res.changes || 0),
      };
    },
    async queryOne(sql, params = []) {
      const normalized = sql.replace(/\s+/g, ' ').trim();
      const stmt = db.prepare(normalized);
      return stmt.get(...params) || null;
    },
    async execScript(script) {
      db.exec(script);
    },
  });

  const base = execSql(rawDb);

  return {
    ...base,
    async healthCheck() {
      const row = await base.queryOne('SELECT 1 AS ok');
      return row && row.ok === 1;
    },
    async transaction(fn) {
      rawDb.exec('BEGIN IMMEDIATE;');
      try {
        const result = await fn(base);
        rawDb.exec('COMMIT;');
        return result;
      } catch (err) {
        try {
          rawDb.exec('ROLLBACK;');
        } catch {
          // ignore rollback error
        }
        throw err;
      }
    },
    async migrate() {
      rawDb.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version TEXT PRIMARY KEY,
          name TEXT NOT NULL,
          applied_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );
      `);
      const appliedRows = await base.query('SELECT version FROM schema_migrations');
      const applied = new Set(appliedRows.map((r) => r.version));
      const ran = [];
      for (const mig of SQLITE_MIGRATIONS) {
        if (applied.has(mig.version)) continue;
        rawDb.exec('BEGIN IMMEDIATE;');
        try {
          rawDb.exec(mig.sql);
          await base.query('INSERT INTO schema_migrations (version, name) VALUES (?, ?)', [mig.version, mig.name]);
          rawDb.exec('COMMIT;');
          ran.push(`${mig.version}_${mig.name}`);
        } catch (err) {
          rawDb.exec('ROLLBACK;');
          throw err;
        }
      }
      return ran;
    },
    async close() {
      rawDb.close();
    },
    filePath: config.sqlite.path,
  };
}

function createMysqlAdapter() {
  const pool = mysql.createPool({
    host: config.mysql.host,
    port: config.mysql.port,
    database: config.mysql.database,
    user: config.mysql.user,
    password: config.mysql.password,
    waitForConnections: true,
    connectionLimit: config.mysql.connectionLimit,
    multipleStatements: false,
    charset: 'utf8mb4',
    timezone: '+07:00',
  });

  const makeRunner = (conn) => ({
    client: 'mysql',
    async query(sql, params = []) {
      const [rows] = await conn.execute(sql, params);
      if (Array.isArray(rows)) return rows;
      return {
        insertId: Number(rows.insertId || 0),
        affectedRows: Number(rows.affectedRows || 0),
      };
    },
    async queryOne(sql, params = []) {
      const [rows] = await conn.execute(sql, params);
      return Array.isArray(rows) && rows.length > 0 ? rows[0] : null;
    },
  });

  const base = makeRunner(pool);

  return {
    ...base,
    async healthCheck() {
      const row = await base.queryOne('SELECT 1 AS ok');
      return row && Number(row.ok) === 1;
    },
    async transaction(fn) {
      const conn = await pool.getConnection();
      try {
        await conn.beginTransaction();
        const runner = makeRunner(conn);
        const result = await fn(runner);
        await conn.commit();
        return result;
      } catch (err) {
        try {
          await conn.rollback();
        } catch {
          // ignore rollback error
        }
        throw err;
      } finally {
        conn.release();
      }
    },
    async migrate() {
      const migConn = await mysql.createConnection({
        host: config.mysql.host,
        port: config.mysql.port,
        database: config.mysql.database,
        user: config.mysql.user,
        password: config.mysql.password,
        multipleStatements: true,
        charset: 'utf8mb4',
      });
      try {
        await migConn.query(`
          CREATE TABLE IF NOT EXISTS schema_migrations (
            version VARCHAR(64) NOT NULL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
          ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        const [rows] = await migConn.query('SELECT version FROM schema_migrations');
        const applied = new Set(rows.map((r) => r.version));
        const migDir = path.join(config.rootDir, 'db', 'mysql', 'migrations');
        const files = fs
          .readdirSync(migDir)
          .filter((f) => f.endsWith('.sql'))
          .sort();
        const ran = [];
        for (const file of files) {
          const version = file.split('_')[0];
          const name = file.replace(/\.sql$/, '').replace(/^\d+_/, '');
          if (applied.has(version)) continue;
          const sql = fs.readFileSync(path.join(migDir, file), 'utf8');
          await migConn.query(sql);
          await migConn.execute('INSERT INTO schema_migrations (version, name) VALUES (?, ?)', [version, name]);
          ran.push(`${version}_${name}`);
        }
        return ran;
      } finally {
        await migConn.end();
      }
    },
    async close() {
      await pool.end();
    },
  };
}

function getDb() {
  if (!dbInstance) {
    dbInstance = config.dbClient === 'sqlite' ? createSqliteAdapter() : createMysqlAdapter();
  }
  return dbInstance;
}

async function initDb() {
  const db = getDb();
  try {
    await db.healthCheck();
  } catch (err) {
    if (db.client === 'mysql') {
      throw new Error(
        `Không thể kết nối MySQL (${config.mysql.user}@${config.mysql.host}:${config.mysql.port}/${config.mysql.database}). ` +
          `Hãy bật MySQL/XAMPP/Docker hoặc chuyển DB_CLIENT=sqlite trong file .env để chạy cục bộ. Chi tiết: ${err.message}`
      );
    }
    throw err;
  }
  return db;
}

module.exports = { getDb, initDb };
