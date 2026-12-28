'use strict';

const { getDb } = require('../db');

async function list({ cropSlug = '' } = {}) {
  const db = getDb();
  if (!cropSlug) {
    return db.query('SELECT id, slug, name, pest_type, sort_order FROM pests ORDER BY sort_order ASC, name ASC');
  }
  return db.query(
    `SELECT DISTINCT pe.id, pe.slug, pe.name, pe.pest_type, pe.sort_order
     FROM pests pe
     JOIN product_pests pp ON pp.pest_id = pe.id
     JOIN products p ON p.id = pp.product_id AND p.is_active = 1
     JOIN product_crops pc ON pc.product_id = p.id
     JOIN crops cr ON cr.id = pc.crop_id AND cr.slug = ?
     ORDER BY pe.sort_order ASC, pe.name ASC`,
    [cropSlug]
  );
}

module.exports = { list };
