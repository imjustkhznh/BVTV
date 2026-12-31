'use strict';

const express = require('express');
const { formSubmitLimiter, lookupLimiter } = require('../middleware/rateLimit');
const controller = require('../controllers/publicApiController');

const router = express.Router();

router.get('/health', controller.health);
router.get('/company', controller.getCompany);
router.get('/filters', controller.getFilters);
router.get('/products', controller.getProducts);
router.get('/products/compare', controller.compareProducts);
router.get('/products/:slug', controller.getProduct);
router.get('/articles', controller.getArticles);
router.get('/articles/:slug', controller.getArticle);
router.post('/orders/preview', controller.previewOrder);
router.post('/orders', formSubmitLimiter, controller.submitOrder);
router.get('/orders/lookup', lookupLimiter, controller.findOrderByLookup);
router.post('/wholesale-quotes', formSubmitLimiter, controller.createWholesaleQuote);

module.exports = router;
