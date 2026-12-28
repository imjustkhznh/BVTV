'use strict';

const config = require('../config/env');
const { getDb } = require('../db');
const { generateCode } = require('../utils/crypto');
const { normalizePhone } = require('../utils/text');

function calculateOrderTotals(subtotal) {
  let discountRate = 0;
  let discountLabel = '';
  for (const tier of config.orders.discountTiers) {
    if (subtotal >= tier.minSubtotal) {
      discountRate = tier.rate;
      discountLabel = tier.label;
      break;
    }
  }
  const discountAmount = Math.round((subtotal * discountRate) / 100);
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const shippingFee = afterDiscount >= config.orders.freeShippingThreshold ? 0 : config.orders.defaultShippingFee;
  const totalAmount = afterDiscount + shippingFee;
  return {
    subtotal,
    discountRate,
    discountLabel,
    discountAmount,
    shippingFee,
    totalAmount,
  };
}

async function createOrder(payload) {
  const db = getDb();
  const normalizedPhone = normalizePhone(payload.phone);

  // Merge duplicate variant IDs safely
  const qtyByVariant = new Map();
  for (const item of payload.items) {
    const vid = Number(item.variant_id);
    const qty = Number(item.quantity);
    qtyByVariant.set(vid, (qtyByVariant.get(vid) || 0) + qty);
  }

  return db.transaction(async (tx) => {
    const lineItems = [];
    let subtotal = 0;

    for (const [variantId, qty] of qtyByVariant.entries()) {
      const row = await tx.queryOne(
        `SELECT v.id, v.product_id, v.sku, v.label, v.price, v.stock_qty, v.is_active AS variant_active,
                p.slug AS product_slug, p.name AS product_name, p.is_active AS product_active
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         WHERE v.id = ?`,
        [variantId]
      );
      if (!row || !row.variant_active || !row.product_active) {
        const err = new Error('Một quy cách sản phẩm trong giỏ không còn mở bán. Vui lòng cập nhật giỏ hàng.');
        err.statusCode = 400;
        throw err;
      }
      if (Number(row.stock_qty) < qty) {
        const err = new Error(`Sản phẩm "${row.product_name} (${row.label})" chỉ còn ${row.stock_qty} trong kho.`);
        err.statusCode = 400;
        throw err;
      }

      // Atomic stock decrement to prevent overselling under concurrent requests
      const dec = await tx.query(
        'UPDATE product_variants SET stock_qty = stock_qty - ? WHERE id = ? AND stock_qty >= ?',
        [qty, variantId, qty]
      );
      if (!dec.affectedRows) {
        const err = new Error(`Không đủ tồn kho cho "${row.product_name} (${row.label})".`);
        err.statusCode = 409;
        throw err;
      }

      const unitPrice = Number(row.price);
      const lineTotal = unitPrice * qty;
      subtotal += lineTotal;
      lineItems.push({
        product_id: row.product_id,
        variant_id: row.id,
        product_slug: row.product_slug,
        product_name: row.product_name,
        variant_label: row.label,
        sku: row.sku,
        unit_price: unitPrice,
        quantity: qty,
        line_total: lineTotal,
      });
    }

    const totals = calculateOrderTotals(subtotal);
    const orderCode = generateCode('MK');

    const insertRes = await tx.query(
      `INSERT INTO orders (
        order_code, customer_name, phone, email, province, address, note,
        subtotal, discount_rate, discount_amount, shipping_fee, total_amount,
        payment_method, status, admin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', '')`,
      [
        orderCode,
        payload.customer_name.trim(),
        normalizedPhone,
        (payload.email || '').trim(),
        payload.province.trim(),
        payload.address.trim(),
        (payload.note || '').trim(),
        totals.subtotal,
        totals.discountRate,
        totals.discountAmount,
        totals.shippingFee,
        totals.totalAmount,
        payload.payment_method || 'cod',
      ]
    );

    const orderId = insertRes.insertId;
    for (const li of lineItems) {
      await tx.query(
        `INSERT INTO order_items (
          order_id, product_id, variant_id, product_slug, product_name,
          variant_label, sku, unit_price, quantity, line_total
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderId, li.product_id, li.variant_id, li.product_slug, li.product_name, li.variant_label, li.sku, li.unit_price, li.quantity, li.line_total]
      );
    }

    return {
      id: orderId,
      order_code: orderCode,
      customer_name: payload.customer_name.trim(),
      phone: normalizedPhone,
      province: payload.province.trim(),
      address: payload.address.trim(),
      payment_method: payload.payment_method || 'cod',
      status: 'pending',
      ...totals,
      items: lineItems,
    };
  });
}

async function lookupOrder(orderCode, phone) {
  const db = getDb();
  const code = String(orderCode || '').trim().toUpperCase();
  const normPhone = normalizePhone(phone);
  if (!code || !normPhone) return null;

  const order = await db.queryOne(
    'SELECT id, order_code, customer_name, phone, email, province, address, note, subtotal, discount_rate, discount_amount, shipping_fee, total_amount, payment_method, status, created_at, updated_at FROM orders WHERE UPPER(order_code) = ? AND phone = ?',
    [code, normPhone]
  );
  if (!order) return null;
  const items = await db.query('SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC', [order.id]);
  return {
    ...order,
    subtotal: Number(order.subtotal),
    discount_rate: Number(order.discount_rate),
    discount_amount: Number(order.discount_amount),
    shipping_fee: Number(order.shipping_fee),
    total_amount: Number(order.total_amount),
    items: items.map((i) => ({
      ...i,
      unit_price: Number(i.unit_price),
      quantity: Number(i.quantity),
      line_total: Number(i.line_total),
    })),
  };
}

module.exports = {
  calculateOrderTotals,
  createOrder,
  lookupOrder,
};
