'use strict';

const { getDb } = require('../db');

async function listByProduct(productId) {
  return getDb().query(
    `SELECT id, sku, label, stock_qty, is_active
     FROM product_variants
     WHERE product_id = ?
     ORDER BY sort_order ASC, id ASC`,
    [productId]
  );
}

async function listLowStock(limit = 8) {
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 8));
  return getDb().query(
    `SELECT v.id, v.sku, v.label, v.stock_qty, v.price, p.name AS product_name, p.slug AS product_slug
     FROM product_variants v
     JOIN products p ON p.id = v.product_id
     WHERE v.is_active = 1 AND p.is_active = 1 AND v.stock_qty <= 30
     ORDER BY v.stock_qty ASC, v.id ASC
     LIMIT ?`,
    [safeLimit]
  );
}

module.exports = { listByProduct, listLowStock };
