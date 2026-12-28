'use strict';

const { getDb } = require('../db');
const { generateCode } = require('../utils/crypto');
const { normalizePhone } = require('../utils/text');

async function create(data) {
  const db = getDb();
  let productName = data.product_name || '';
  if (data.product_id) {
    const product = await db.queryOne('SELECT name FROM products WHERE id = ?', [data.product_id]);
    if (product) productName = product.name;
  }

  const quoteCode = generateCode('BG');
  const result = await db.query(
    `INSERT INTO wholesale_quotes (
      quote_code, contact_name, phone, email, store_name, region,
      product_id, product_name, variant_label, estimated_qty, notes, status, admin_note
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '')`,
    [
      quoteCode,
      data.contact_name,
      normalizePhone(data.phone),
      data.email,
      data.store_name,
      data.region,
      data.product_id || null,
      productName,
      data.variant_label,
      data.estimated_qty,
      data.notes,
    ]
  );

  return { id: result.insertId, quote_code: quoteCode, status: 'new', product_name: productName };
}

module.exports = { create };
