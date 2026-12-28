'use strict';

const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProd = nodeEnv === 'production';

let sessionSecret = process.env.SESSION_SECRET || '';
if (!sessionSecret || sessionSecret.startsWith('REPLACE_WITH_')) {
  if (isProd) {
    throw new Error('SESSION_SECRET must be set to at least 32 random characters in production.');
  }
  sessionSecret = crypto.createHash('sha256').update(`dev-only-${ROOT_DIR}`).digest('hex');
}

const allowedOrigins = (process.env.ALLOWED_ORIGINS || 'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const sqliteRaw = process.env.SQLITE_PATH || './data/minhkhai.sqlite';
const sqlitePath = path.isAbsolute(sqliteRaw) ? sqliteRaw : path.resolve(ROOT_DIR, sqliteRaw);

const config = {
  rootDir: ROOT_DIR,
  nodeEnv,
  isProd,
  port: Number(process.env.PORT) || 3000,
  host: process.env.HOST || '0.0.0.0',
  siteUrl: (process.env.SITE_URL || 'http://localhost:3000').replace(/\/+$/, ''),
  allowedOrigins,
  sessionSecret,
  sessionTtlHours: Math.max(1, Number(process.env.SESSION_TTL_HOURS) || 24),
  cookieSecure: process.env.COOKIE_SECURE === 'true',
  cookieName: 'mk_session',
  dbClient: (process.env.DB_CLIENT || 'mysql').toLowerCase() === 'sqlite' ? 'sqlite' : 'mysql',
  mysql: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT) || 3306,
    database: process.env.DB_NAME || 'minhkhai_bvtv',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    connectionLimit: Math.max(2, Number(process.env.DB_POOL_LIMIT) || 10),
  },
  sqlite: {
    path: sqlitePath,
  },
  adminSeed: {
    username: process.env.ADMIN_USERNAME || 'admin',
    email: process.env.ADMIN_EMAIL || 'admin@baovethucvatminhkhai.com',
    fullName: process.env.ADMIN_FULL_NAME || 'Quản trị viên Minh Khai',
    password: process.env.ADMIN_INITIAL_PASSWORD || 'MinhKhai@2026!ChangeMe',
  },
  orders: {
    freeShippingThreshold: Number(process.env.FREE_SHIPPING_THRESHOLD) || 1500000,
    defaultShippingFee: Number(process.env.DEFAULT_SHIPPING_FEE) || 35000,
    discountTiers: [
      { minSubtotal: 10000000, rate: 10, label: 'Đơn từ 10.000.000đ' },
      { minSubtotal: 5000000, rate: 6, label: 'Đơn từ 5.000.000đ' },
      { minSubtotal: 2000000, rate: 3, label: 'Đơn từ 2.000.000đ' },
    ],
  },
  upload: {
    maxBytes: Math.max(1, Number(process.env.MAX_UPLOAD_SIZE_MB) || 3) * 1024 * 1024,
    dir: path.join(ROOT_DIR, 'assets', 'images', 'uploads'),
  },
};

module.exports = config;
