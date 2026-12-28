'use strict';

const { getDb } = require('../db');

async function findActiveByLogin(login) {
  return getDb().queryOne(
    'SELECT * FROM users WHERE (username = ? OR email = ?) AND is_active = 1',
    [login, login]
  );
}

module.exports = { findActiveByLogin };
