'use strict';

const express = require('express');
const { formSubmitLimiter } = require('../middleware/rateLimit');
const controller = require('../controllers/webController');

const router = express.Router();

router.get('/', controller.home);
router.get('/san-pham', controller.catalog);
router.get('/san-pham/:slug', controller.product);
router.get('/gio-hang', controller.cart);
router.get('/bao-gia-si', controller.quote);
router.post('/bao-gia-si', formSubmitLimiter, controller.submitQuote);
router.post('/dat-hang-nhanh', formSubmitLimiter, controller.submitQuickOrder);
router.get(['/tra-cuu-don-hang', '/gioi-thieu-dai-ly', '/cam-nang'], controller.info);
router.get('/cam-nang/:slug', controller.info);

module.exports = router;
