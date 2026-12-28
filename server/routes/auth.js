'use strict';

const express = require('express');
const config = require('../config/env');
const { getDb } = require('../db');
const { hashPassword, verifyPassword, generateSessionToken, hashToken } = require('../utils/crypto');
const { nowIsoSql } = require('../utils/text');
const { loginSchema, changePasswordSchema } = require('../utils/validators');
const { requireAuth, resolveSession, setSessionCookie, clearSessionCookie } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');
const { logAudit, getClientIp } = require('../services/audit');

const router = express.Router();

function futureSqlTimestamp(hours) {
  const d = new Date(Date.now() + hours * 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

router.post('/login', loginLimiter, async (req, res, next) => {
  try {
    const parsed = loginSchema.parse(req.body);
    const db = getDb();
    const user = await db.queryOne(
      'SELECT * FROM users WHERE (username = ? OR email = ?) AND is_active = 1',
      [parsed.username, parsed.username]
    );
    if (!user || !verifyPassword(parsed.password, user.password_hash)) {
      await logAudit({
        req,
        user: { id: null, username: parsed.username },
        action: 'LOGIN_FAILED',
        entityType: 'user',
        entityId: parsed.username,
      });
      return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không chính xác.' });
    }

    const token = generateSessionToken();
    const tokenHash = hashToken(token);
    const expiresAt = futureSqlTimestamp(config.sessionTtlHours);

    await db.query(
      'INSERT INTO sessions (token_hash, user_id, ip_address, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)',
      [tokenHash, user.id, getClientIp(req), String(req.headers['user-agent'] || '').slice(0, 250), expiresAt]
    );
    await db.query('UPDATE users SET last_login_at = ? WHERE id = ?', [nowIsoSql(), user.id]);
    await db.query('DELETE FROM sessions WHERE expires_at <= ?', [nowIsoSql()]);

    setSessionCookie(res, token);
    await logAudit({
      req,
      user: { id: user.id, username: user.username },
      action: 'LOGIN_SUCCESS',
      entityType: 'user',
      entityId: String(user.id),
    });

    return res.json({
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
        must_change_password: Boolean(user.must_change_password),
      },
      token,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', async (req, res, next) => {
  try {
    const session = await resolveSession(req);
    if (!session) {
      return res.json({ authenticated: false, user: null });
    }
    return res.json({ authenticated: true, user: session.user });
  } catch (err) {
    return next(err);
  }
});

router.post('/logout', async (req, res, next) => {
  try {
    const session = await resolveSession(req);
    if (session) {
      const db = getDb();
      await db.query('DELETE FROM sessions WHERE id = ?', [session.sessionId]);
      await logAudit({
        req,
        user: session.user,
        action: 'LOGOUT',
        entityType: 'user',
        entityId: String(session.user.id),
      });
    }
    clearSessionCookie(res);
    return res.json({ message: 'Đã đăng xuất.' });
  } catch (err) {
    return next(err);
  }
});

router.post('/change-password', requireAuth, async (req, res, next) => {
  try {
    const parsed = changePasswordSchema.parse(req.body);
    const db = getDb();
    const user = await db.queryOne('SELECT * FROM users WHERE id = ?', [req.auth.user.id]);
    if (!user || !verifyPassword(parsed.current_password, user.password_hash)) {
      return res.status(400).json({ error: 'Mật khẩu hiện tại không đúng.' });
    }
    const newHash = hashPassword(parsed.new_password);
    await db.query('UPDATE users SET password_hash = ?, must_change_password = 0 WHERE id = ?', [
      newHash,
      user.id,
    ]);
    await db.query('DELETE FROM sessions WHERE user_id = ? AND id != ?', [user.id, req.auth.sessionId]);
    await logAudit({
      req,
      user: req.auth.user,
      action: 'CHANGE_PASSWORD',
      entityType: 'user',
      entityId: String(user.id),
    });
    return res.json({ message: 'Đổi mật khẩu thành công.' });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
