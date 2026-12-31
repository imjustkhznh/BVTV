'use strict';

const { getDb } = require('../db');
const { logAudit } = require('../services/audit');
const { nowIsoSql } = require('../utils/text');
const { orderStatusSchema, quoteUpdateSchema } = require('../utils/validators');

async function getOrders(req, res, next) {
  try {
    const db = getDb();
    const status = String(req.query.status || '').trim();
    const q = String(req.query.q || '').trim();
    const conds = [];
    const params = [];
    if (status && status !== 'all') {
      conds.push('status = ?');
      params.push(status);
    }
    if (q) {
      conds.push('(order_code LIKE ? OR customer_name LIKE ? OR phone LIKE ?)');
      params.push(`%${q}%`, `%${q}%`, `%${q}%`);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const orders = await db.query(`SELECT * FROM orders ${where} ORDER BY id DESC LIMIT 200`, params);
    if (orders.length) {
      const ids = orders.map((o) => o.id);
      const items = await db.query(
        `SELECT * FROM order_items WHERE order_id IN (${ids.map(() => '?').join(',')}) ORDER BY id ASC`,
        ids
      );
      const byOrder = new Map();
      for (const it of items) {
        if (!byOrder.has(it.order_id)) byOrder.set(it.order_id, []);
        byOrder.get(it.order_id).push(it);
      }
      for (const o of orders) {
        o.subtotal = Number(o.subtotal);
        o.discount_rate = Number(o.discount_rate);
        o.discount_amount = Number(o.discount_amount);
        o.shipping_fee = Number(o.shipping_fee);
        o.total_amount = Number(o.total_amount);
        o.items = byOrder.get(o.id) || [];
      }
    }
    res.json({ items: orders });
  } catch (err) {
    next(err);
  }

}

async function updateOrderStatus(req, res, next) {
  try {
    const id = Number(req.params.id);
    const data = orderStatusSchema.parse(req.body);
    const db = getDb();

    const updated = await db.transaction(async (tx) => {
      const order = await tx.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
      if (!order) {
        const err = new Error('Không tìm thấy đơn hàng.');
        err.statusCode = 404;
        throw err;
      }

      // Restore stock once when transitioning to cancelled; deduct again if un-cancelling
      if (order.status !== 'cancelled' && data.status === 'cancelled') {
        const items = await tx.query('SELECT variant_id, quantity FROM order_items WHERE order_id = ?', [id]);
        for (const it of items) {
          if (it.variant_id) {
            await tx.query('UPDATE product_variants SET stock_qty = stock_qty + ? WHERE id = ?', [it.quantity, it.variant_id]);
          }
        }
      } else if (order.status === 'cancelled' && data.status !== 'cancelled') {
        const items = await tx.query('SELECT variant_id, quantity, product_name FROM order_items WHERE order_id = ?', [id]);
        for (const it of items) {
          if (it.variant_id) {
            const dec = await tx.query('UPDATE product_variants SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?', [
              it.quantity,
              it.variant_id,
              it.quantity,
            ]);
            if (!dec.affectedRows) {
              const err = new Error(`Không đủ tồn kho để mở lại đơn hàng (${it.product_name}).`);
              err.statusCode = 409;
              throw err;
            }
          }
        }
      }

      await tx.query('UPDATE orders SET status = ?, admin_note = ?, updated_at = ? WHERE id = ?', [
        data.status,
        data.admin_note,
        nowIsoSql(),
        id,
      ]);
      return tx.queryOne('SELECT * FROM orders WHERE id = ?', [id]);
    });

    await logAudit({
      req,
      action: 'UPDATE_ORDER_STATUS',
      entityType: 'order',
      entityId: updated.order_code,
      details: { status: data.status },
    });
    return res.json({ order: updated });
  } catch (err) {
    return next(err);
  }

}

async function getQuotes(req, res, next) {
  try {
    const db = getDb();
    const status = String(req.query.status || '').trim();
    const conds = [];
    const params = [];
    if (status && status !== 'all') {
      conds.push('status = ?');
      params.push(status);
    }
    const where = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
    const items = await db.query(`SELECT * FROM wholesale_quotes ${where} ORDER BY id DESC LIMIT 200`, params);
    res.json({ items });
  } catch (err) {
    next(err);
  }

}

async function updateQuote(req, res, next) {
  try {
    const id = Number(req.params.id);
    const data = quoteUpdateSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT * FROM wholesale_quotes WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy yêu cầu báo giá.' });

    const quotedAmount = data.quoted_amount === '' || data.quoted_amount === undefined ? null : data.quoted_amount;
    await db.query(
      'UPDATE wholesale_quotes SET status = ?, quoted_amount = ?, admin_note = ?, updated_at = ? WHERE id = ?',
      [data.status, quotedAmount, data.admin_note, nowIsoSql(), id]
    );
    const quote = await db.queryOne('SELECT * FROM wholesale_quotes WHERE id = ?', [id]);
    await logAudit({
      req,
      action: 'UPDATE_QUOTE_STATUS',
      entityType: 'wholesale_quote',
      entityId: existing.quote_code,
      details: { status: data.status, quoted_amount: quotedAmount },
    });
    return res.json({ quote });
  } catch (err) {
    return next(err);
  }

}

module.exports = {
  getOrders,
  updateOrderStatus,
  getQuotes,
  updateQuote
};
