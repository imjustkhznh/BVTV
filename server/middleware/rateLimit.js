'use strict';

const rateLimit = require('express-rate-limit');
const config = require('../config/env');

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 2000 : 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Quá nhiều yêu cầu từ địa chỉ IP của bạn. Vui lòng thử lại sau ít phút.' },
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 20 : 10,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  message: { error: 'Bạn đã đăng nhập sai quá số lần cho phép. Vui lòng thử lại sau 15 phút.' },
});

const formSubmitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 100 : 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Bạn đã gửi biểu mẫu quá nhanh. Vui lòng đợi ít phút rồi thử lại.' },
});

const lookupLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: config.nodeEnv === 'test' ? 100 : 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Bạn đã tra cứu quá nhiều lần. Vui lòng thử lại sau ít phút.' },
});

module.exports = {
  apiLimiter,
  loginLimiter,
  formSubmitLimiter,
  lookupLimiter,
};
