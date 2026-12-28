'use strict';

const config = require('../config/env');
const { ZodError } = require('zod');

function notFoundHandler(req, res) {
  if (req.originalUrl.startsWith('/api/')) {
    return res.status(404).json({ error: 'Không tìm thấy endpoint API yêu cầu.' });
  }
  return res.status(404).type('text/plain; charset=utf-8').send('Không tìm thấy trang yêu cầu (404).');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof ZodError) {
    const fieldErrors = {};
    for (const issue of err.issues) {
      const key = issue.path.join('.') || '_root';
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return res.status(400).json({
      error: 'Dữ liệu gửi lên chưa hợp lệ. Vui lòng kiểm tra lại.',
      fields: fieldErrors,
    });
  }

  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Định dạng JSON không hợp lệ.' });
  }

  if (err && err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ error: `Dung lượng ảnh vượt quá giới hạn cho phép (${Math.round(config.upload.maxBytes / 1024 / 1024)}MB).` });
  }

  if (err && err.message === 'CORS_ORIGIN_DENIED') {
    return res.status(403).json({ error: 'Nguồn truy cập (Origin) không được phép.' });
  }

  const statusCode = Number(err.statusCode || err.status) || 500;
  const isDuplicate =
    err &&
    (err.code === 'ER_DUP_ENTRY' ||
      String(err.message || '').includes('UNIQUE constraint failed'));

  if (isDuplicate) {
    return res.status(409).json({ error: 'Dữ liệu đã tồn tại (trùng slug, SKU hoặc mã định danh).' });
  }

  if (statusCode >= 500) {
    console.error(`[ERROR ${new Date().toISOString()}] ${req.method} ${req.originalUrl}:`, err.stack || err.message);
  }

  const payload = {
    error: statusCode >= 500 && config.isProd ? 'Đã xảy ra lỗi hệ thống. Vui lòng thử lại sau.' : err.message || 'Lỗi không xác định.',
  };

  if (!config.isProd && statusCode >= 500) {
    payload.detail = err.message;
  }

  return res.status(statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
