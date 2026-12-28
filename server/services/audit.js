'use strict';

const { getDb } = require('../db');

function getClientIp(req) {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.trim()) {
    return fwd.split(',')[0].trim().slice(0, 64);
  }
  return String(req.socket?.remoteAddress || req.ip || '').slice(0, 64);
}

async function logAudit({ req, user, action, entityType, entityId = '', details = null }) {
  try {
    const db = getDb();
    const actor = user || (req && req.auth && req.auth.user) || null;
    await db.query(
      `INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details_json, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        actor ? actor.id : null,
        actor ? actor.username : 'anonymous',
        String(action).slice(0, 80),
        String(entityType).slice(0, 60),
        String(entityId).slice(0, 80),
        details ? JSON.stringify(details) : null,
        req ? getClientIp(req) : '',
      ]
    );
  } catch (err) {
    console.error('[audit_logs error]', err.message);
  }
}

module.exports = { logAudit, getClientIp };
