'use strict';

const express = require('express');
const { requireAuth } = require('../middleware/auth');
const { loginLimiter } = require('../middleware/rateLimit');
const controller = require('../controllers/authController');

const router = express.Router();

router.post('/login', loginLimiter, controller.login);
router.get('/me', controller.me);
router.post('/logout', controller.logout);
router.post('/change-password', requireAuth, controller.changePassword);

module.exports = router;
