'use strict';

const config = require('../config/env');
const { getDb } = require('../db');
const { hashToken } = require('../utils/crypto');
const { nowIsoSql } = require('../utils/text');

function extractToken(req) {
  const cookieToken = req.cookies && req.cookies[config.cookieName];
  if (cookieToken && typeof cookieToken === 'string') return cookieToken.trim();
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function resolveSession(req) {
  const token = extractToken(req);
  if (!token || token.length < 32) return null;
  const db = getDb();
  const tokenHash = hashToken(token);
  const now = nowIsoSql();
  const row = await db.queryOne(
    `SELECT s.id AS session_id, s.expires_at, u.id, u.username, u.email, u.full_name, u.role, u.is_active, u.must_change_password
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = ? AND s.expires_at > ? AND u.is_active = 1`,
    [tokenHash, now]
  );
  if (!row) return null;
  return {
    tokenHash,
    sessionId: row.session_id,
    user: {
      id: row.id,
      username: row.username,
      email: row.email,
      full_name: row.full_name,
      role: row.role,
      must_change_password: Boolean(row.must_change_password),
    },
  };
}

async function requireAuth(req, res, next) {
  try {
    const session = await resolveSession(req);
    if (!session) {
      return res.status(401).json({ error: 'Vui lòng đăng nhập để thực hiện thao tác này.' });
    }
    req.auth = session;
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.auth || !roles.includes(req.auth.user.role)) {
      return res.status(403).json({ error: 'Bạn không có quyền truy cập chức năng này.' });
    }
    return next();
  };
}

function setSessionCookie(res, token) {
  res.cookie(config.cookieName, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    maxAge: config.sessionTtlHours * 60 * 60 * 1000,
    path: '/',
  });
}

function clearSessionCookie(res) {
  res.clearCookie(config.cookieName, {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.cookieSecure,
    path: '/',
  });
}

module.exports = {
  extractToken,
  resolveSession,
  requireAuth,
  requireRole,
  setSessionCookie,
  clearSessionCookie,
};
