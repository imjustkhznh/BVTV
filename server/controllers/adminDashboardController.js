'use strict';

const { getDb } = require('../db');
const Inventory = require('../models/Inventory');

async function getDashboard(req, res, next) {
  try {
    const db = getDb();
    const [prodCount, lowStock, orderStats, quoteStats, articleCount, recentAudit] = await Promise.all([
      db.queryOne('SELECT COUNT(*) AS total, SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) AS active_count FROM products'),
      db.query(
        `SELECT v.id, v.sku, v.label, v.stock_qty, v.price, p.name AS product_name, p.slug AS product_slug
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         WHERE v.is_active = 1 AND v.stock_qty <= 30
         ORDER BY v.stock_qty ASC
         LIMIT 8`
      ),
      db.queryOne(
        `SELECT COUNT(*) AS total_orders,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
                SUM(CASE WHEN status != 'cancelled' THEN total_amount ELSE 0 END) AS revenue
         FROM orders`
      ),
      db.queryOne(
        `SELECT COUNT(*) AS total_quotes,
                SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS new_quotes
         FROM wholesale_quotes`
      ),
      db.queryOne('SELECT COUNT(*) AS total FROM articles'),
      db.query('SELECT id, username, action, entity_type, entity_id, details_json, ip_address, created_at FROM audit_logs ORDER BY id DESC LIMIT 12'),
    ]);

    res.json({
      kpis: {
        productsTotal: Number(prodCount?.total || 0),
        productsActive: Number(prodCount?.active_count || 0),
        lowStockCount: lowStock.length,
        ordersTotal: Number(orderStats?.total_orders || 0),
        ordersPending: Number(orderStats?.pending_orders || 0),
        revenueTotal: Number(orderStats?.revenue || 0),
        quotesTotal: Number(quoteStats?.total_quotes || 0),
        quotesNew: Number(quoteStats?.new_quotes || 0),
        articlesTotal: Number(articleCount?.total || 0),
      },
      lowStock,
      recentAudit,
    });
  } catch (err) {
    next(err);
  }

}

async function getMeta(req, res, next) {
  try {
    const db = getDb();
    const [categories, crops, pests] = await Promise.all([
      db.query('SELECT * FROM categories ORDER BY sort_order ASC, id ASC'),
      db.query('SELECT * FROM crops ORDER BY sort_order ASC, id ASC'),
      db.query('SELECT * FROM pests ORDER BY sort_order ASC, name ASC'),
    ]);
    res.json({ categories, crops, pests });
  } catch (err) {
    next(err);
  }

}

async function getAuditLogs(req, res, next) {
  try {
    const db = getDb();
    const items = await db.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100');
    res.json({ items });
  } catch (err) {
    next(err);
  }

}

module.exports = {
  getDashboard,
  getMeta,
  getAuditLogs
};
