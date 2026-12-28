'use strict';

const { getDb } = require('../db');

async function listActive() {
  return getDb().query(
    'SELECT id, slug, name, description, icon, sort_order FROM categories WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  );
}

module.exports = { listActive };
