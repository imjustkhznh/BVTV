'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const multer = require('multer');
const config = require('../config/env');
const { getDb } = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');
const { listProducts, getProductBySlug } = require('../models/Product');
const { logAudit } = require('../services/audit');
const { buildCsv } = require('../utils/csv');
const { slugify, sanitizeImageUrl, sanitizeArticleHtml, nowIsoSql } = require('../utils/text');
const {
  productUpsertSchema,
  variantUpsertSchema,
  dosageUpsertSchema,
  orderStatusSchema,
  quoteUpdateSchema,
  articleUpsertSchema,
} = require('../utils/validators');

const router = express.Router();

// Protect every admin route
router.use(requireAuth, requireRole('admin', 'staff'));

// Memory multer for magic-byte verification before writing to disk
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxBytes },
});

function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

// 1. Dashboard Overview
router.get('/dashboard', async (req, res, next) => {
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
});

// 2. Meta lists for Admin forms
router.get('/meta', async (req, res, next) => {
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
});

// 3. Products CRUD
router.get('/products', async (req, res, next) => {
  try {
    const data = await listProducts({
      q: String(req.query.q || '').trim(),
      category: String(req.query.category || '').trim(),
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 50,
      includeInactive: true,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const data = productUpsertSchema.parse(req.body);
    const db = getDb();
    const slug = slugify(data.slug || data.name);
    if (!slug) return res.status(400).json({ error: 'Slug sản phẩm không hợp lệ.' });
    const imgUrl = sanitizeImageUrl(data.image_url) || `/assets/images/${slug}.svg`;

    const prodId = await db.transaction(async (tx) => {
      const ins = await tx.query(
        `INSERT INTO products (
          slug, name, short_code, concentration, category_id, active_ingredient,
          formulation, action_group, mode_of_action, reg_number,
          safety_band, safety_label, package_style, image_url, summary, highlights_json,
          mixing_note, weather_note, ppe_note, storage_note, warning_text,
          dosage_per_16l, dosage_unit, phi_days, phi_label,
          is_featured, is_new, is_active, meta_title, meta_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          slug,
          data.name,
          data.short_code || data.name.slice(0, 12).toUpperCase(),
          data.concentration,
          data.category_id,
          data.active_ingredient,
          data.formulation,
          data.action_group,
          data.mode_of_action,
          data.reg_number,
          data.safety_band,
          data.safety_label,
          data.package_style,
          imgUrl,
          data.summary,
          JSON.stringify(data.highlights || []),
          data.mixing_note,
          data.weather_note,
          data.ppe_note,
          data.storage_note,
          data.warning_text,
          data.dosage_per_16l,
          data.dosage_unit,
          data.phi_days,
          data.phi_label,
          data.is_featured ? 1 : 0,
          data.is_new ? 1 : 0,
          data.is_active ? 1 : 0,
          data.meta_title || `${data.name} — Minh Khai BVTV`,
          data.meta_description || data.summary.slice(0, 300),
        ]
      );
      const id = ins.insertId;
      if (Array.isArray(data.crop_ids)) {
        for (const cid of data.crop_ids) {
          await tx.query('INSERT INTO product_crops (product_id, crop_id) VALUES (?, ?)', [id, cid]);
        }
      }
      if (Array.isArray(data.pest_ids)) {
        for (const pid of data.pest_ids) {
          await tx.query('INSERT INTO product_pests (product_id, pest_id) VALUES (?, ?)', [id, pid]);
        }
      }
      return id;
    });

    await logAudit({
      req,
      action: 'CREATE_PRODUCT',
      entityType: 'product',
      entityId: String(prodId),
      details: { slug, name: data.name },
    });
    const product = await getProductBySlug(slug, { includeInactive: true });
    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
    const data = productUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, slug FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

    const slug = slugify(data.slug || existing.slug);
    const imgUrl = sanitizeImageUrl(data.image_url) || `/assets/images/${slug}.svg`;

    await db.transaction(async (tx) => {
      await tx.query(
        `UPDATE products SET
          slug = ?, name = ?, short_code = ?, concentration = ?, category_id = ?, active_ingredient = ?,
          formulation = ?, action_group = ?, mode_of_action = ?, reg_number = ?,
          safety_band = ?, safety_label = ?, package_style = ?, image_url = ?, summary = ?, highlights_json = ?,
          mixing_note = ?, weather_note = ?, ppe_note = ?, storage_note = ?, warning_text = ?,
          dosage_per_16l = ?, dosage_unit = ?, phi_days = ?, phi_label = ?,
          is_featured = ?, is_new = ?, is_active = ?, meta_title = ?, meta_description = ?,
          updated_at = ?
        WHERE id = ?`,
        [
          slug,
          data.name,
          data.short_code,
          data.concentration,
          data.category_id,
          data.active_ingredient,
          data.formulation,
          data.action_group,
          data.mode_of_action,
          data.reg_number,
          data.safety_band,
          data.safety_label,
          data.package_style,
          imgUrl,
          data.summary,
          JSON.stringify(data.highlights || []),
          data.mixing_note,
          data.weather_note,
          data.ppe_note,
          data.storage_note,
          data.warning_text,
          data.dosage_per_16l,
          data.dosage_unit,
          data.phi_days,
          data.phi_label,
          data.is_featured ? 1 : 0,
          data.is_new ? 1 : 0,
          data.is_active ? 1 : 0,
          data.meta_title || `${data.name} — Minh Khai BVTV`,
          data.meta_description || data.summary.slice(0, 300),
          nowIsoSql(),
          id,
        ]
      );
      if (Array.isArray(data.crop_ids)) {
        await tx.query('DELETE FROM product_crops WHERE product_id = ?', [id]);
        for (const cid of data.crop_ids) {
          await tx.query('INSERT INTO product_crops (product_id, crop_id) VALUES (?, ?)', [id, cid]);
        }
      }
      if (Array.isArray(data.pest_ids)) {
        await tx.query('DELETE FROM product_pests WHERE product_id = ?', [id]);
        for (const pid of data.pest_ids) {
          await tx.query('INSERT INTO product_pests (product_id, pest_id) VALUES (?, ?)', [id, pid]);
        }
      }
    });

    await logAudit({
      req,
      action: 'UPDATE_PRODUCT',
      entityType: 'product',
      entityId: String(id),
      details: { slug, name: data.name },
    });
    const product = await getProductBySlug(slug, { includeInactive: true });
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

router.delete('/products/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, name FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    await db.query('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?', [nowIsoSql(), id]);
    await logAudit({
      req,
      action: 'HIDE_PRODUCT',
      entityType: 'product',
      entityId: String(id),
      details: { name: existing.name },
    });
    return res.json({ message: 'Đã ẩn sản phẩm; dữ liệu và lịch sử được giữ nguyên.' });
  } catch (err) {
    return next(err);
  }
});

// 4. Variants CRUD
router.post('/products/:productId/variants', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const data = variantUpsertSchema.parse(req.body);
    const db = getDb();
    const prod = await db.queryOne('SELECT id FROM products WHERE id = ?', [productId]);
    if (!prod) return res.status(404).json({ error: 'Không tìm thấy sản phẩm cha.' });

    const origPrice = data.original_price === '' || data.original_price === undefined ? null : data.original_price;
    const ins = await db.transaction(async (tx) => {
      if (data.is_default) {
        await tx.query('UPDATE product_variants SET is_default = 0 WHERE product_id = ?', [productId]);
      }
      return tx.query(
        `INSERT INTO product_variants (product_id, sku, label, volume_label, pack_size, price, original_price, stock_qty, min_wholesale_qty, is_default, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          data.sku.toUpperCase(),
          data.label,
          data.volume_label,
          data.pack_size,
          data.price,
          origPrice,
          data.stock_qty,
          data.min_wholesale_qty,
          data.is_default ? 1 : 0,
          data.is_active ? 1 : 0,
        ]
      );
    });
    const variant = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [ins.insertId]);
    await logAudit({
      req,
      action: 'CREATE_VARIANT',
      entityType: 'product_variant',
      entityId: String(ins.insertId),
      details: { sku: variant.sku, price: variant.price, stock_qty: variant.stock_qty },
    });
    return res.status(201).json({ variant });
  } catch (err) {
    return next(err);
  }
});

router.put('/variants/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = variantUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy quy cách sản phẩm.' });

    const origPrice = data.original_price === '' || data.original_price === undefined ? null : data.original_price;
    await db.transaction(async (tx) => {
      if (data.is_default) {
        await tx.query('UPDATE product_variants SET is_default = 0 WHERE product_id = ?', [existing.product_id]);
      }
      await tx.query(
        `UPDATE product_variants SET
          sku = ?, label = ?, volume_label = ?, pack_size = ?, price = ?, original_price = ?,
          stock_qty = ?, min_wholesale_qty = ?, is_default = ?, is_active = ?, updated_at = ?
        WHERE id = ?`,
        [
          data.sku.toUpperCase(),
          data.label,
          data.volume_label,
          data.pack_size,
          data.price,
          origPrice,
          data.stock_qty,
          data.min_wholesale_qty,
          data.is_default ? 1 : 0,
          data.is_active ? 1 : 0,
          nowIsoSql(),
          id,
        ]
      );
    });
    const variant = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [id]);
    await logAudit({
      req,
      action: 'UPDATE_VARIANT',
      entityType: 'product_variant',
      entityId: String(id),
      details: { sku: variant.sku, price: variant.price, stock_qty: variant.stock_qty },
    });
    return res.json({ variant });
  } catch (err) {
    return next(err);
  }
});

router.delete('/variants/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, sku FROM product_variants WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy quy cách.' });
    await db.query('UPDATE product_variants SET is_active = 0, updated_at = ? WHERE id = ?', [nowIsoSql(), id]);
    await logAudit({
      req,
      action: 'HIDE_VARIANT',
      entityType: 'product_variant',
      entityId: String(id),
      details: { sku: existing.sku },
    });
    return res.json({ message: 'Đã ẩn quy cách; dữ liệu và lịch sử được giữ nguyên.' });
  } catch (err) {
    return next(err);
  }
});

// 5. Dosage guides CRUD
router.post('/products/:productId/dosages', async (req, res, next) => {
  try {
    const productId = Number(req.params.productId);
    const data = dosageUpsertSchema.parse(req.body);
    const db = getDb();
    const ins = await db.query(
      `INSERT INTO dosage_guides (product_id, crop_label, pest_label, dosage_per_ha, dosage_per_16l, water_volume, timing, phi_label, safety_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [productId, data.crop_label, data.pest_label, data.dosage_per_ha, data.dosage_per_16l, data.water_volume, data.timing, data.phi_label, data.safety_note]
    );
    const guide = await db.queryOne('SELECT * FROM dosage_guides WHERE id = ?', [ins.insertId]);
    await logAudit({ req, action: 'CREATE_DOSAGE', entityType: 'dosage_guide', entityId: String(ins.insertId) });
    return res.status(201).json({ guide });
  } catch (err) {
    return next(err);
  }
});

router.delete('/dosages/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.query('DELETE FROM dosage_guides WHERE id = ?', [id]);
    await logAudit({ req, action: 'DELETE_DOSAGE', entityType: 'dosage_guide', entityId: String(id) });
    return res.json({ message: 'Đã xóa dòng liều lượng.' });
  } catch (err) {
    return next(err);
  }
});

// 6. Image Upload (JPEG / PNG / WebP only, magic-byte checked, max 3MB)
router.post('/upload', upload.single('image'), async (req, res, next) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Vui lòng chọn file ảnh (JPG, PNG hoặc WebP).' });
    }
    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      return res.status(400).json({ error: 'File không đúng định dạng ảnh thật (chỉ chấp nhận JPG, PNG, WebP).' });
    }
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(req.file.mimetype)) {
      return res.status(400).json({ error: 'MIME type ảnh không hợp lệ (chỉ chấp nhận JPG, PNG, WebP).' });
    }
    fs.mkdirSync(config.upload.dir, { recursive: true });
    const baseName = slugify(path.parse(req.file.originalname || 'product').name) || 'product';
    const fileName = `${baseName.slice(0, 48)}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${detected.ext}`;
    const fullPath = path.join(config.upload.dir, fileName);
    if (!fullPath.startsWith(config.upload.dir)) {
      return res.status(400).json({ error: 'Tên file không hợp lệ.' });
    }
    fs.writeFileSync(fullPath, req.file.buffer);
    const url = `/assets/images/uploads/${fileName}`;
    await logAudit({
      req,
      action: 'UPLOAD_IMAGE',
      entityType: 'media',
      entityId: fileName,
      details: { size: req.file.size, mime: detected.mime },
    });
    return res.status(201).json({ url, fileName, size: req.file.size, mime: detected.mime });
  } catch (err) {
    return next(err);
  }
});

// 7. Orders management
router.get('/orders', async (req, res, next) => {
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
});

router.patch('/orders/:id', async (req, res, next) => {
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
});

// 8. Wholesale quotes management
router.get('/quotes', async (req, res, next) => {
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
});

router.patch('/quotes/:id', async (req, res, next) => {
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
});

// 9. Articles CRUD
router.get('/articles', async (req, res, next) => {
  try {
    const db = getDb();
    const items = await db.query('SELECT * FROM articles ORDER BY id DESC LIMIT 200');
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/articles', async (req, res, next) => {
  try {
    const data = articleUpsertSchema.parse(req.body);
    const db = getDb();
    const slug = slugify(data.slug || data.title);
    const cover = sanitizeImageUrl(data.cover_image) || '/assets/images/articles/article-safe-spraying.svg';
    const ins = await db.query(
      `INSERT INTO articles (
        slug, title, category, excerpt, content_html, cover_image, author_name,
        read_time_min, related_crop, related_category_slug, meta_title, meta_description, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        data.title,
        data.category,
        data.excerpt,
        sanitizeArticleHtml(data.content_html),
        cover,
        data.author_name,
        data.read_time_min,
        data.related_crop,
        data.related_category_slug,
        data.meta_title || `${data.title} | Cẩm nang Minh Khai BVTV`,
        data.meta_description || data.excerpt.slice(0, 300),
        data.is_published ? 1 : 0,
      ]
    );
    const article = await db.queryOne('SELECT * FROM articles WHERE id = ?', [ins.insertId]);
    await logAudit({ req, action: 'CREATE_ARTICLE', entityType: 'article', entityId: String(ins.insertId), details: { slug } });
    return res.status(201).json({ article });
  } catch (err) {
    return next(err);
  }
});

router.put('/articles/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = articleUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, slug FROM articles WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
    const slug = slugify(data.slug || existing.slug);
    const cover = sanitizeImageUrl(data.cover_image) || '/assets/images/articles/article-safe-spraying.svg';
    await db.query(
      `UPDATE articles SET
        slug = ?, title = ?, category = ?, excerpt = ?, content_html = ?, cover_image = ?, author_name = ?,
        read_time_min = ?, related_crop = ?, related_category_slug = ?, meta_title = ?, meta_description = ?,
        is_published = ?, updated_at = ?
       WHERE id = ?`,
      [
        slug,
        data.title,
        data.category,
        data.excerpt,
        sanitizeArticleHtml(data.content_html),
        cover,
        data.author_name,
        data.read_time_min,
        data.related_crop,
        data.related_category_slug,
        data.meta_title || `${data.title} | Cẩm nang Minh Khai BVTV`,
        data.meta_description || data.excerpt.slice(0, 300),
        data.is_published ? 1 : 0,
        nowIsoSql(),
        id,
      ]
    );
    const article = await db.queryOne('SELECT * FROM articles WHERE id = ?', [id]);
    await logAudit({ req, action: 'UPDATE_ARTICLE', entityType: 'article', entityId: String(id), details: { slug } });
    return res.json({ article });
  } catch (err) {
    return next(err);
  }
});

router.delete('/articles/:id', requireRole('admin'), async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.query('DELETE FROM articles WHERE id = ?', [id]);
    await logAudit({ req, action: 'DELETE_ARTICLE', entityType: 'article', entityId: String(id) });
    return res.json({ message: 'Đã xóa bài viết.' });
  } catch (err) {
    return next(err);
  }
});

// 10. Audit Logs
router.get('/audit-logs', async (req, res, next) => {
  try {
    const db = getDb();
    const items = await db.query('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 100');
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

// 11. CSV Exports (UTF-8 BOM + Formula-injection protection)
router.get('/export/:type', async (req, res, next) => {
  try {
    const db = getDb();
    const type = req.params.type;
    let csv = '';
    let filename = '';

    if (type === 'orders') {
      const rows = await db.query('SELECT * FROM orders ORDER BY id DESC');
      csv = buildCsv(
        [
          { label: 'Mã đơn hàng', key: 'order_code' },
          { label: 'Khách hàng', key: 'customer_name' },
          { label: 'Điện thoại', key: 'phone' },
          { label: 'Email', key: 'email' },
          { label: 'Tỉnh/Thành', key: 'province' },
          { label: 'Địa chỉ', key: 'address' },
          { label: 'Tạm tính (VNĐ)', key: 'subtotal' },
          { label: 'Chiết khấu (%)', key: 'discount_rate' },
          { label: 'Tiền giảm (VNĐ)', key: 'discount_amount' },
          { label: 'Phí ship (VNĐ)', key: 'shipping_fee' },
          { label: 'Tổng cộng (VNĐ)', key: 'total_amount' },
          { label: 'Thanh toán', key: 'payment_method' },
          { label: 'Trạng thái', key: 'status' },
          { label: 'Ghi chú khách', key: 'note' },
          { label: 'Ghi chú nội bộ', key: 'admin_note' },
          { label: 'Ngày tạo', key: 'created_at' },
        ],
        rows
      );
      filename = `minhkhai-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'quotes') {
      const rows = await db.query('SELECT * FROM wholesale_quotes ORDER BY id DESC');
      csv = buildCsv(
        [
          { label: 'Mã báo giá', key: 'quote_code' },
          { label: 'Người liên hệ', key: 'contact_name' },
          { label: 'Điện thoại / Zalo', key: 'phone' },
          { label: 'Email', key: 'email' },
          { label: 'Cửa hàng / HTX', key: 'store_name' },
          { label: 'Khu vực', key: 'region' },
          { label: 'Sản phẩm', key: 'product_name' },
          { label: 'Quy cách', key: 'variant_label' },
          { label: 'Số lượng dự kiến', key: 'estimated_qty' },
          { label: 'Trạng thái', key: 'status' },
          { label: 'Giá báo (VNĐ)', key: 'quoted_amount' },
          { label: 'Ghi chú khách', key: 'notes' },
          { label: 'Ghi chú nội bộ', key: 'admin_note' },
          { label: 'Ngày tạo', key: 'created_at' },
        ],
        rows
      );
      filename = `minhkhai-quotes-${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'products') {
      const rows = await db.query(
        `SELECT p.name, p.active_ingredient, p.action_group, p.reg_number, p.phi_label, c.name AS category_name,
                v.sku, v.label AS variant_label, v.pack_size, v.price, v.original_price, v.stock_qty, v.is_active
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.id ASC, v.sort_order ASC`
      );
      csv = buildCsv(
        [
          { label: 'SKU', key: 'sku' },
          { label: 'Tên sản phẩm', key: 'name' },
          { label: 'Nhóm sản phẩm', key: 'category_name' },
          { label: 'Hoạt chất', key: 'active_ingredient' },
          { label: 'Nhóm tác dụng', key: 'action_group' },
          { label: 'Số đăng ký', key: 'reg_number' },
          { label: 'Quy cách', key: 'variant_label' },
          { label: 'Đóng thùng', key: 'pack_size' },
          { label: 'Giá bán (VNĐ)', key: 'price' },
          { label: 'Giá niêm yết (VNĐ)', key: 'original_price' },
          { label: 'Tồn kho', key: 'stock_qty' },
          { label: 'Thời gian cách ly', key: 'phi_label' },
          { label: 'Đang bán', value: (r) => (r.is_active ? 'Có' : 'Không') },
        ],
        rows
      );
      filename = `minhkhai-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      return res.status(400).json({ error: 'Loại báo cáo không hợp lệ (orders | quotes | products).' });
    }

    await logAudit({
      req,
      action: 'EXPORT_CSV',
      entityType: 'report',
      entityId: type,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
