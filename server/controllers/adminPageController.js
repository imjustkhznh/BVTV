'use strict';

const { getDb } = require('../db');
const Inventory = require('../models/Inventory');
const { resolveSession } = require('../middleware/auth');
const { resolvePageSeo } = require('../routes/seo');

async function renderAdmin(req, res, next) {
  try {
    const session = await resolveSession(req);
    const seo = await resolvePageSeo(req.path);
    let dashboard = null;
    if (session) {
      const db = getDb();
      const [products, orders, quotes, lowStock] = await Promise.all([
        db.queryOne('SELECT COUNT(*) AS total FROM products WHERE is_active = 1'),
        db.queryOne("SELECT COUNT(*) AS total FROM orders WHERE status = 'pending'"),
        db.queryOne("SELECT COUNT(*) AS total FROM wholesale_quotes WHERE status = 'new'"),
        Inventory.listLowStock(8),
      ]);
      dashboard = {
        products: Number(products.total || 0),
        pendingOrders: Number(orders.total || 0),
        newQuotes: Number(quotes.total || 0),
        lowStock,
      };
    }
    return res.render('admin', { seo, user: session ? session.user : null, dashboard });
  } catch (err) {
    return next(err);
  }
}

module.exports = { renderAdmin };
