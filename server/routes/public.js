'use strict';

const express = require('express');
const config = require('../config/env');
const { getDb } = require('../db');
const { COMPANY } = require('../db/seed-data');
const { getFilterMetadata, listProducts, getProductBySlug, getProductsBySlugs } = require('../services/catalog');
const { calculateOrderTotals, createOrder, lookupOrder } = require('../services/orders');
const { logAudit } = require('../services/audit');
const { formSubmitLimiter, lookupLimiter } = require('../middleware/rateLimit');
const { generateCode } = require('../utils/crypto');
const { normalizePhone } = require('../utils/text');
const {
  createOrderSchema,
  orderPreviewSchema,
  createQuoteSchema,
} = require('../utils/validators');

const router = express.Router();

router.get('/health', async (req, res, next) => {
  try {
    const db = getDb();
    const ok = await db.healthCheck();
    res.json({
      status: ok ? 'ok' : 'degraded',
      db_client: db.client,
      env: config.nodeEnv,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/company', (req, res) => {
  res.json({
    company: COMPANY,
    policies: {
      freeShippingThreshold: config.orders.freeShippingThreshold,
      defaultShippingFee: config.orders.defaultShippingFee,
      discountTiers: config.orders.discountTiers,
    },
  });
});

router.get('/filters', async (req, res, next) => {
  try {
    const data = await getFilterMetadata({
      cropSlug: String(req.query.crop || '').trim(),
      pestSlug: String(req.query.pest || '').trim(),
      categorySlug: String(req.query.category || '').trim(),
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/products', async (req, res, next) => {
  try {
    const featured =
      req.query.featured === '1' || req.query.featured === 'true' ? true : null;
    const data = await listProducts({
      category: String(req.query.category || '').trim(),
      crop: String(req.query.crop || '').trim(),
      pest: String(req.query.pest || '').trim(),
      q: String(req.query.q || '').trim(),
      sort: String(req.query.sort || 'default').trim(),
      featured,
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 12,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }
});

router.get('/products/compare', async (req, res, next) => {
  try {
    const slugs = String(req.query.slugs || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
    const items = await getProductsBySlugs(slugs);
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:slug', async (req, res, next) => {
  try {
    const product = await getProductBySlug(req.params.slug);
    if (!product) {
      return res.status(404).json({ error: 'Không tìm thấy sản phẩm yêu cầu.' });
    }
    return res.json({ product });
  } catch (err) {
    return next(err);
  }
});

router.get('/articles', async (req, res, next) => {
  try {
    const db = getDb();
    const category = String(req.query.category || '').trim();
    const conds = ['is_published = 1'];
    const params = [];
    if (category && category !== 'all') {
      conds.push('category = ?');
      params.push(category);
    }
    const items = await db.query(
      `SELECT id, slug, title, category, excerpt, cover_image, author_name, read_time_min, related_crop, related_category_slug, published_at
       FROM articles
       WHERE ${conds.join(' AND ')}
       ORDER BY published_at DESC, id DESC`,
      params
    );
    const categories = await db.query(
      'SELECT DISTINCT category FROM articles WHERE is_published = 1 ORDER BY category ASC'
    );
    res.json({
      items,
      categories: categories.map((r) => r.category),
    });
  } catch (err) {
    next(err);
  }
});

router.get('/articles/:slug', async (req, res, next) => {
  try {
    const db = getDb();
    const article = await db.queryOne(
      'SELECT * FROM articles WHERE slug = ? AND is_published = 1',
      [req.params.slug]
    );
    if (!article) {
      return res.status(404).json({ error: 'Không tìm thấy bài viết yêu cầu.' });
    }
    const relatedProducts = article.related_category_slug
      ? (await listProducts({ category: article.related_category_slug, limit: 3 })).items
      : (await listProducts({ featured: true, limit: 3 })).items;
    const moreArticles = await db.query(
      'SELECT id, slug, title, category, excerpt, cover_image, read_time_min, published_at FROM articles WHERE is_published = 1 AND id != ? ORDER BY published_at DESC LIMIT 3',
      [article.id]
    );
    return res.json({ article, relatedProducts, moreArticles });
  } catch (err) {
    return next(err);
  }
});

router.post('/orders/preview', async (req, res, next) => {
  try {
    const parsed = orderPreviewSchema.parse(req.body);
    if (!parsed.items.length) {
      return res.json({
        items: [],
        subtotal: 0,
        discountRate: 0,
        discountLabel: '',
        discountAmount: 0,
        shippingFee: 0,
        totalAmount: 0,
      });
    }
    const db = getDb();
    const merged = new Map();
    for (const item of parsed.items) {
      merged.set(item.variant_id, (merged.get(item.variant_id) || 0) + item.quantity);
    }
    const ids = [...merged.keys()];
    const rows = await db.query(
      `SELECT v.id, v.product_id, v.sku, v.label, v.volume_label, v.pack_size, v.price, v.stock_qty, v.is_active AS variant_active,
              p.slug AS product_slug, p.name AS product_name, p.image_url, p.is_active AS product_active
       FROM product_variants v
       JOIN products p ON p.id = v.product_id
       WHERE v.id IN (${ids.map(() => '?').join(',')})`,
      ids
    );
    const byId = new Map(rows.map((r) => [Number(r.id), r]));
    const items = [];
    let subtotal = 0;
    for (const [vid, qty] of merged.entries()) {
      const r = byId.get(vid);
      if (!r || !r.variant_active || !r.product_active) continue;
      const safeQty = Math.min(qty, Math.max(0, Number(r.stock_qty)));
      const price = Number(r.price);
      const lineTotal = price * safeQty;
      subtotal += lineTotal;
      items.push({
        variant_id: r.id,
        product_id: r.product_id,
        product_slug: r.product_slug,
        product_name: r.product_name,
        variant_label: r.label,
        sku: r.sku,
        image_url: r.image_url || `/assets/images/${r.product_slug}.svg`,
        unit_price: price,
        quantity: safeQty,
        requested_quantity: qty,
        stock_qty: Number(r.stock_qty),
        line_total: lineTotal,
        out_of_stock: qty > Number(r.stock_qty),
      });
    }
    return res.json({ items, ...calculateOrderTotals(subtotal) });
  } catch (err) {
    return next(err);
  }
});

router.post('/orders', formSubmitLimiter, async (req, res, next) => {
  try {
    const parsed = createOrderSchema.parse(req.body);
    const order = await createOrder(parsed);
    await logAudit({
      req,
      user: { id: null, username: 'customer' },
      action: 'CREATE_ORDER',
      entityType: 'order',
      entityId: order.order_code,
      details: { total_amount: order.total_amount, item_count: order.items.length },
    });
    return res.status(201).json({
      message: 'Đặt hàng thành công! Nhân viên Minh Khai sẽ gọi xác nhận trong giờ hành chính.',
      order,
    });
  } catch (err) {
    return next(err);
  }
});

router.get('/orders/lookup', lookupLimiter, async (req, res, next) => {
  try {
    const code = String(req.query.code || '').trim();
    const phone = String(req.query.phone || '').trim();
    if (!code || !phone) {
      return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mã đơn hàng và số điện thoại đặt hàng.' });
    }
    const order = await lookupOrder(code, phone);
    if (!order) {
      return res.status(404).json({ error: 'Không tìm thấy đơn hàng khớp với mã đơn và số điện thoại này.' });
    }
    return res.json({ order });
  } catch (err) {
    return next(err);
  }
});

router.post('/wholesale-quotes', formSubmitLimiter, async (req, res, next) => {
  try {
    const parsed = createQuoteSchema.parse(req.body);
    const db = getDb();
    let productName = parsed.product_name || '';
    if (parsed.product_id) {
      const prod = await db.queryOne('SELECT name FROM products WHERE id = ?', [parsed.product_id]);
      if (prod) productName = prod.name;
    }
    const quoteCode = generateCode('BG');
    const normPhone = normalizePhone(parsed.phone);
    const resInsert = await db.query(
      `INSERT INTO wholesale_quotes (
        quote_code, contact_name, phone, email, store_name, region,
        product_id, product_name, variant_label, estimated_qty, notes, status, admin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'new', '')`,
      [
        quoteCode,
        parsed.contact_name,
        normPhone,
        parsed.email,
        parsed.store_name,
        parsed.region,
        parsed.product_id || null,
        productName,
        parsed.variant_label,
        parsed.estimated_qty,
        parsed.notes,
      ]
    );
    await logAudit({
      req,
      user: { id: null, username: 'dealer' },
      action: 'CREATE_WHOLESALE_QUOTE',
      entityType: 'wholesale_quote',
      entityId: quoteCode,
      details: { region: parsed.region, product_name: productName },
    });
    return res.status(201).json({
      message: 'Đã ghi nhận yêu cầu báo giá sỉ! Bộ phận kinh doanh sẽ liên hệ trong vòng 2 giờ làm việc.',
      quote: {
        id: resInsert.insertId,
        quote_code: quoteCode,
        status: 'new',
      },
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
