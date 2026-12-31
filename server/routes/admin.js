'use strict';

const express = require('express');
const multer = require('multer');
const config = require('../config/env');
const { requireAuth, requireRole } = require('../middleware/auth');
const controllers = {
  dashboard: require('../controllers/adminDashboardController'),
  products: require('../controllers/adminProductsController'),
  orders: require('../controllers/adminOrdersController'),
  articles: require('../controllers/adminArticlesController'),
  reports: require('../controllers/adminReportsController'),
};

const router = express.Router();
router.use(requireAuth, requireRole('admin', 'staff'));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxBytes },
});

router.get('/dashboard', controllers.dashboard.getDashboard);

// 2. Meta lists for Admin forms
router.get('/meta', controllers.dashboard.getMeta);

// 3. Products CRUD
router.get('/products', controllers.products.getProducts);

router.post('/products', controllers.products.createProduct);

router.put('/products/:id', controllers.products.updateProduct);

router.delete('/products/:id', requireRole('admin'), controllers.products.hideProduct);

// 4. Variants CRUD
router.post('/products/:productId/variants', controllers.products.createVariant);

router.put('/variants/:id', controllers.products.updateVariant);

router.delete('/variants/:id', controllers.products.hideVariant);

// 5. Dosage guides CRUD
router.post('/products/:productId/dosages', controllers.products.createDosage);

router.delete('/dosages/:id', controllers.products.deleteDosage);

// 6. Image Upload (JPEG / PNG / WebP only, magic-byte checked, max 3MB)
router.post('/upload', upload.single('image'), controllers.products.uploadImage);

// 7. Orders management
router.get('/orders', controllers.orders.getOrders);

router.patch('/orders/:id', controllers.orders.updateOrderStatus);

// 8. Wholesale quotes management
router.get('/quotes', controllers.orders.getQuotes);

router.patch('/quotes/:id', controllers.orders.updateQuote);

// 9. Articles CRUD
router.get('/articles', controllers.articles.getArticles);

router.post('/articles', controllers.articles.createArticle);

router.put('/articles/:id', controllers.articles.updateArticle);

router.delete('/articles/:id', requireRole('admin'), controllers.articles.deleteArticle);

// 10. Audit Logs
router.get('/audit-logs', controllers.dashboard.getAuditLogs);

// 11. CSV Exports (UTF-8 BOM + Formula-injection protection)
router.get('/export/:type', controllers.reports.exportCsv);

module.exports = router;
