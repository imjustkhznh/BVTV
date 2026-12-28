'use strict';

const { COMPANY } = require('../db/seed-data');
const Category = require('../models/Category');
const Crop = require('../models/Crop');
const Pest = require('../models/Pest');
const Product = require('../models/Product');
const Order = require('../models/Order');
const QuoteRequest = require('../models/QuoteRequest');
const { createOrderSchema, createQuoteSchema } = require('../utils/validators');
const { resolvePageSeo } = require('../routes/seo');
const { logAudit } = require('../services/audit');

async function renderPage(req, res, page, data = {}) {
  const seo = await resolvePageSeo(req.path);
  return res.render('store', {
    seo,
    page,
    data,
    company: COMPANY,
    currentPath: req.path,
  });
}

async function home(req, res, next) {
  try {
    const [filters, products, categories, crops] = await Promise.all([
      Product.getFilterMetadata(),
      Product.listProducts({ limit: 100 }),
      Category.listActive(),
      Crop.list(),
    ]);
    return renderPage(req, res, 'pages/home', { filters, products: products.items, categories, crops });
  } catch (err) {
    return next(err);
  }
}

async function catalog(req, res, next) {
  try {
    const filters = await Product.getFilterMetadata({
      cropSlug: String(req.query.crop || '').trim(),
      pestSlug: String(req.query.pest || '').trim(),
      categorySlug: String(req.query.category || '').trim(),
    });
    filters.pests = await Pest.list({ cropSlug: String(req.query.crop || '').trim() });
    const products = await Product.listProducts({
      crop: String(req.query.crop || '').trim(),
      pest: String(req.query.pest || '').trim(),
      category: String(req.query.category || '').trim(),
      activeIngredient: String(req.query.ingredient || '').trim(),
      q: String(req.query.q || '').trim(),
      limit: 100,
    });
    return renderPage(req, res, 'pages/catalog', {
      filters,
      products: products.items,
      selected: {
        crop: String(req.query.crop || ''),
        pest: String(req.query.pest || ''),
        category: String(req.query.category || ''),
        ingredient: String(req.query.ingredient || ''),
        q: String(req.query.q || ''),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function product(req, res, next) {
  try {
    const productData = await Product.getProductBySlug(req.params.slug);
    if (!productData) {
      res.status(404);
      return renderPage(req, res, 'pages/not-found', { message: 'Không tìm thấy sản phẩm yêu cầu.' });
    }
    return renderPage(req, res, 'pages/product', { product: productData });
  } catch (err) {
    return next(err);
  }
}

async function cart(req, res, next) {
  try {
    return renderPage(req, res, 'pages/cart');
  } catch (err) {
    return next(err);
  }
}

async function quote(req, res, next) {
  try {
    const products = await Product.listProducts({ limit: 100 });
    return renderPage(req, res, 'pages/quote', {
      sent: String(req.query.sent || ''),
      products: products.items,
      productId: String(req.query.product || ''),
      variantLabel: String(req.query.variant || ''),
    });
  } catch (err) {
    return next(err);
  }
}

async function submitQuote(req, res, next) {
  try {
    const data = createQuoteSchema.parse({
      ...req.body,
      product_id: req.body.product_id || null,
    });
    const quoteData = await QuoteRequest.create(data);
    await logAudit({
      req,
      user: { id: null, username: 'dealer' },
      action: 'CREATE_WHOLESALE_QUOTE',
      entityType: 'wholesale_quote',
      entityId: quoteData.quote_code,
      details: { region: data.region, product_name: quoteData.product_name },
    });
    return res.redirect(303, `/bao-gia-si?sent=${encodeURIComponent(quoteData.quote_code)}`);
  } catch (err) {
    return next(err);
  }
}

async function submitQuickOrder(req, res, next) {
  try {
    const data = createOrderSchema.parse({
      ...req.body,
      items: [{ variant_id: req.body.variant_id, quantity: req.body.quantity }],
    });
    const order = await Order.createOrder(data);
    await logAudit({
      req,
      user: { id: null, username: 'customer' },
      action: 'CREATE_ORDER',
      entityType: 'order',
      entityId: order.order_code,
      details: { total_amount: order.total_amount, item_count: order.items.length },
    });
    return renderPage(req, res, 'pages/order-success', { order });
  } catch (err) {
    return next(err);
  }
}

async function info(req, res, next) {
  try {
    const pages = {
      '/tra-cuu-don-hang': ['Tra cứu đơn hàng', 'pages/info'],
      '/gioi-thieu-dai-ly': ['Giới thiệu Minh Khai', 'pages/info'],
      '/cam-nang': ['Cẩm nang canh tác', 'pages/info'],
    };
    const [title, page] = pages[req.path] || ['Thông tin Minh Khai', 'pages/info'];
    return renderPage(req, res, page, { title });
  } catch (err) {
    return next(err);
  }
}

module.exports = { home, catalog, product, cart, quote, submitQuote, submitQuickOrder, info };
