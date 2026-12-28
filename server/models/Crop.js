'use strict';

const { getDb } = require('../db');

async function list() {
  return getDb().query('SELECT id, slug, name, sort_order FROM crops ORDER BY sort_order ASC, id ASC');
}

module.exports = { list };
