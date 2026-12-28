'use strict';

const path = require('path');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const config = require('./config/env');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');
const publicRoutes = require('./routes/public');
const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const { router: seoRoutes, resolvePageSeo, renderHtmlShell } = require('./routes/seo');

function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.isProd) {
    app.set('trust proxy', 1);
  }

  // Security headers with strict script CSP (zero inline script execution required)
  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          scriptSrcAttr: ["'none'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:'],
          connectSrc: ["'self'"],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
          frameAncestors: ["'none'"],
          upgradeInsecureRequests: config.isProd && config.siteUrl.startsWith('https://') ? [] : null,
        },
      },
      crossOriginResourcePolicy: { policy: 'same-origin' },
    })
  );

  // Strict CORS origin whitelist
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (config.allowedOrigins.includes(origin)) return callback(null, true);
        const err = new Error('CORS_ORIGIN_DENIED');
        err.statusCode = 403;
        return callback(err);
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(compression());
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '256kb' }));

  // Minimal request logging (avoid sensitive headers/bodies)
  app.use((req, res, next) => {
    if (config.nodeEnv === 'test') return next();
    const start = Date.now();
    res.on('finish', () => {
      if (req.originalUrl.startsWith('/public/') || req.originalUrl.startsWith('/assets/')) return;
      const ms = Date.now() - start;
      console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl} -> ${res.statusCode} (${ms}ms)`);
    });
    return next();
  });

  // Static files
  app.use(
    '/public',
    express.static(path.join(config.rootDir, 'public'), {
      maxAge: config.isProd ? '7d' : 0,
      etag: true,
      dotfiles: 'ignore',
    })
  );
  app.use(
    '/assets',
    express.static(path.join(config.rootDir, 'assets'), {
      maxAge: config.isProd ? '14d' : 0,
      etag: true,
      dotfiles: 'ignore',
    })
  );

  // SEO files
  app.use(seoRoutes);

  // API endpoints
  app.use('/api', apiLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api', publicRoutes);

  // Clean SPA routes with dynamic SSR SEO metadata injection
  const spaRoutePatterns = [
    '/',
    '/san-pham',
    '/san-pham/:slug',
    '/gio-hang',
    '/tra-cuu-don-hang',
    '/bao-gia-si',
    '/cam-nang',
    '/cam-nang/:slug',
    '/gioi-thieu-dai-ly',
    '/admin',
    '/admin/*',
  ];

  app.get(spaRoutePatterns, async (req, res, next) => {
    try {
      const seo = await resolvePageSeo(req.path);
      const html = renderHtmlShell(seo);
      res.status(200).type('text/html; charset=utf-8').send(html);
    } catch (err) {
      next(err);
    }
  });

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
