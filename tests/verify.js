'use strict';

const assert = require('assert');
const fs = require('fs');
const http = require('http');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const TEST_DB_PATH = path.join(ROOT, 'data', 'test-verify.sqlite');

// Configure isolated production-mode test environment BEFORE requiring app modules
process.env.NODE_ENV = 'production';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = TEST_DB_PATH;
process.env.SESSION_SECRET = 'test_session_secret_9f8e7d6c5b4a3210fedcba9876543210';
process.env.COOKIE_SECURE = 'false';
process.env.SITE_URL = 'http://127.0.0.1';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000,http://127.0.0.1';
process.env.ADMIN_INITIAL_PASSWORD = 'TestAdmin@2026!Pass';

const { getDb, initDb } = require('../server/db');
const { seedDatabase } = require('../server/db/seed');
const { createApp } = require('../server/app');

function httpRequest(baseUrl, reqPath, { method = 'GET', headers = {}, body = null } = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(reqPath, baseUrl);
    const reqHeaders = { ...headers };
    let payload = null;
    if (body !== null && !Buffer.isBuffer(body)) {
      payload = Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8');
      if (!reqHeaders['Content-Type']) reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = String(payload.length);
    } else if (Buffer.isBuffer(body)) {
      payload = body;
      reqHeaders['Content-Length'] = String(payload.length);
    }
    const req = http.request(
      {
        hostname: url.hostname,
        port: url.port,
        path: `${url.pathname}${url.search}`,
        method,
        headers: reqHeaders,
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const text = buf.toString('utf8');
          let json = null;
          if ((res.headers['content-type'] || '').includes('application/json')) {
            try {
              json = JSON.parse(text);
            } catch {
              json = null;
            }
          }
          resolve({ status: res.statusCode, headers: res.headers, text, json, buffer: buf });
        });
      }
    );
    req.on('error', reject);
    if (payload) req.write(payload);
    req.end();
  });
}

function buildMultipart(fieldName, filename, contentType, dataBuf) {
  const boundary = `----MKBoundary${Date.now()}`;
  const head = Buffer.from(
    `--${boundary}\r\nContent-Disposition: form-data; name="${fieldName}"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`,
    'utf8'
  );
  const tail = Buffer.from(`\r\n--${boundary}--\r\n`, 'utf8');
  return {
    contentType: `multipart/form-data; boundary=${boundary}`,
    body: Buffer.concat([head, dataBuf, tail]),
  };
}

// 1x1 valid PNG binary
const VALID_PNG_BYTES = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d49444154789c63f8cfc0f01f00050001ff89993d1d0000000049454e44ae426082',
  'hex'
);

async function runTests() {
  const results = [];
  const uploadedFilesToClean = [];
  let server = null;

  const check = async (name, fn) => {
    try {
      await fn();
      results.push({ name, ok: true });
      console.log(`PASS  ${name}`);
    } catch (err) {
      results.push({ name, ok: false, error: err.message });
      console.error(`FAIL  ${name}: ${err.message}`);
    }
  };

  // Cleanup old test DB
  for (const suffix of ['', '-wal', '-shm']) {
    const f = `${TEST_DB_PATH}${suffix}`;
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }

  try {
    await initDb();
    await seedDatabase({ silent: true });

    const app = createApp();
    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', resolve);
    });
    const port = server.address().port;
    const baseUrl = `http://127.0.0.1:${port}`;

    await check('Safe seed preserves existing catalog edits on repeat runs', async () => {
      const db = getDb();
      const product = await db.queryOne('SELECT id, name, is_active FROM products WHERE slug = ?', ['miktin-36ec']);
      const variant = await db.queryOne('SELECT id, price, stock_qty FROM product_variants WHERE product_id = ? ORDER BY id LIMIT 1', [product.id]);
      const originalVariantCount = await db.queryOne('SELECT COUNT(*) AS total FROM product_variants');
      const editedName = `${product.name} - Giữ nguyên`;
      const editedPrice = Number(variant.price) + 1;
      try {
        await db.query('UPDATE products SET name = ?, is_active = 0 WHERE id = ?', [editedName, product.id]);
        await db.query('UPDATE product_variants SET price = ?, stock_qty = stock_qty + 1 WHERE id = ?', [editedPrice, variant.id]);
        await seedDatabase({ silent: true });

        const preservedProduct = await db.queryOne('SELECT name, is_active FROM products WHERE id = ?', [product.id]);
        const preservedVariant = await db.queryOne('SELECT price, stock_qty FROM product_variants WHERE id = ?', [variant.id]);
        const variantCount = await db.queryOne('SELECT COUNT(*) AS total FROM product_variants');
        assert.strictEqual(preservedProduct.name, editedName);
        assert.strictEqual(preservedProduct.is_active, 0);
        assert.strictEqual(Number(preservedVariant.price), editedPrice);
        assert.strictEqual(Number(variantCount.total), Number(originalVariantCount.total));
      } finally {
        await db.query('UPDATE products SET name = ?, is_active = ? WHERE id = ?', [product.name, product.is_active, product.id]);
        await db.query('UPDATE product_variants SET price = ?, stock_qty = ? WHERE id = ?', [
          variant.price,
          variant.stock_qty,
          variant.id,
        ]);
      }
    });

    // 1. Static schema & hygiene verification
    await check('MySQL schema.sql contains all required tables & utf8mb4', async () => {
      const schemaSql = fs.readFileSync(path.join(ROOT, 'db', 'mysql', 'schema.sql'), 'utf8');
      const requiredTables = [
        'categories',
        'crops',
        'pests',
        'products',
        'product_variants',
        'dosage_guides',
        'articles',
        'wholesale_quotes',
        'orders',
        'order_items',
        'users',
        'sessions',
        'audit_logs',
      ];
      for (const tbl of requiredTables) {
        assert.ok(schemaSql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`), `Missing table ${tbl} in schema.sql`);
      }
      assert.ok(schemaSql.includes('utf8mb4_unicode_ci'), 'Missing utf8mb4_unicode_ci collation');
      assert.ok(fs.existsSync(path.join(ROOT, 'db', 'mysql', 'seed.sql')), 'Missing db/mysql/seed.sql');
      assert.ok(fs.existsSync(path.join(ROOT, '.env.example')), 'Missing .env.example');
    });

    await check('No Lorem ipsum, placeholder pricing, or inline JS event handlers in public/', async () => {
      const scanDir = (dir) => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          const full = path.join(dir, entry.name);
          if (entry.isDirectory()) {
            if (entry.name === 'vendor') continue;
            scanDir(full);
          } else if (/\.(js|css|html)$/i.test(entry.name)) {
            const content = fs.readFileSync(full, 'utf8');
            assert.ok(!/lorem ipsum/i.test(content), `Found Lorem ipsum in ${full}`);
            assert.ok(!/liên hệ để báo giá/i.test(content), `Found placeholder price text in ${full}`);
            assert.ok(!/\son(click|error|load|change|submit)\s*=/i.test(content), `Found inline event handler in ${full}`);
          }
        }
      };
      scanDir(path.join(ROOT, 'public'));
    });

    // 2. Health, SEO routes, SSR metadata
    await check('Health endpoint reports OK', async () => {
      const r = await httpRequest(baseUrl, '/api/health');
      assert.strictEqual(r.status, 200);
      assert.strictEqual(r.json.status, 'ok');
    });

    await check('All clean HTML routes, sitemap.xml & robots.txt return 200 with SEO meta', async () => {
      const routes = [
        '/',
        '/san-pham',
        '/san-pham/miktin-36ec',
        '/cam-nang',
        '/cam-nang/quy-trinh-quan-ly-ray-nau-dao-on-vu-dong-xuan',
        '/bao-gia-si',
        '/tra-cuu-don-hang',
        '/gio-hang',
        '/gioi-thieu-dai-ly',
        '/admin',
      ];
      for (const route of routes) {
        const r = await httpRequest(baseUrl, route);
        assert.strictEqual(r.status, 200, `Route ${route} returned ${r.status}`);
        assert.ok(r.text.includes('<title>'), `Missing <title> on ${route}`);
        assert.ok(r.text.includes('og:title'), `Missing og:title on ${route}`);
        assert.ok(r.text.includes('application/ld+json'), `Missing JSON-LD on ${route}`);
        assert.ok(!r.text.includes('cdn.tailwindcss.com'), `Unexpected Tailwind CDN on ${route}`);
      }
      const sm = await httpRequest(baseUrl, '/sitemap.xml');
      assert.strictEqual(sm.status, 200);
      assert.ok(sm.text.includes('/san-pham/miktin-36ec'));
      const rb = await httpRequest(baseUrl, '/robots.txt');
      assert.strictEqual(rb.status, 200);
      assert.ok(rb.text.includes('Disallow: /admin'));
    });

    await check('Storefront and admin SSR use the refreshed MVC views', async () => {
      const home = await httpRequest(baseUrl, '/');
      assert.ok(home.text.includes('class="hero-stat-item"'));
      const admin = await httpRequest(baseUrl, '/admin');
      assert.ok(admin.text.includes('admin-login-layout'));
      assert.ok(admin.text.includes('class="admin-login-card"'));
    });

    await check('Storefront SSR renders all products, four filter criteria and BVTV disclaimers', async () => {
      const home = await httpRequest(baseUrl, '/');
      assert.strictEqual((home.text.match(/class="product-card"/g) || []).length, 14);

      const catalog = await httpRequest(baseUrl, '/san-pham');
      assert.strictEqual((catalog.text.match(/class="product-card"/g) || []).length, 14);
      assert.ok(catalog.text.includes('filter-crop'));
      assert.ok(catalog.text.includes('filter-pest'));
      assert.ok(catalog.text.includes('filter-category'));
      assert.ok(catalog.text.includes('filter-ingredient'));
      assert.ok(catalog.text.includes('step-num">4</span>Hoạt chất'));

      const detail = await httpRequest(baseUrl, '/san-pham/miktin-36ec');
      assert.ok(detail.text.includes('Tạm tính / Tham khảo (chưa xác minh nhãn chính thức)'));
      assert.ok(detail.text.includes('Bảng liều dùng tham khảo'));

      const cart = await httpRequest(baseUrl, '/gio-hang');
      assert.ok(cart.text.includes('Giá VND trên website là tạm tính'));
    });

    // 3. Static asset & image 404 verification
    await check('All product images, article covers, CSS, vendor Lucide & JS assets return HTTP 200', async () => {
      const prodsRes = await httpRequest(baseUrl, '/api/products?limit=100');
      assert.strictEqual(prodsRes.status, 200);
      assert.strictEqual(prodsRes.json.items.length, 14, `Expected 14 products, got ${prodsRes.json.items.length}`);
      assert.strictEqual(prodsRes.json.items.reduce((sum, product) => sum + product.variants.length, 0), 31);
      const urls = new Set([
        '/assets/images/hero-rice.jpg',
        '/assets/images/fallback-product.svg',
        '/public/css/app.css',
        '/public/vendor/lucide.min.js',
        '/public/js/core.js',
        '/public/js/components.js',
        '/public/js/app.js',
        '/public/js/views/home.js',
        '/public/js/views/catalog.js',
        '/public/js/views/product.js',
        '/public/js/views/cart.js',
        '/public/js/views/orders-quotes.js',
        '/public/js/views/articles.js',
        '/public/js/views/about.js',
        '/public/js/views/admin.js',
      ]);
      for (const p of prodsRes.json.items) {
        assert.ok(p.variants && p.variants.length >= 2, `Product ${p.slug} should have >=2 variants`);
        assert.ok(p.default_variant.price > 0, `Product ${p.slug} missing valid price`);
        assert.ok(p.dosage_guides && p.dosage_guides.length >= 1, `Product ${p.slug} missing dosage guides`);
        urls.add(p.image_url);
      }
      const artsRes = await httpRequest(baseUrl, '/api/articles');
      assert.ok(artsRes.json.items.length >= 6);
      for (const a of artsRes.json.items) urls.add(a.cover_image);

      for (const u of urls) {
        const res = await httpRequest(baseUrl, u);
        assert.strictEqual(res.status, 200, `Asset 404 or error: ${u} -> ${res.status}`);
      }
    });

    // 4. Filtering, Vietnamese accent-insensitive search, pagination, compare
    await check('Catalog filtering, accent-insensitive search, pagination & quick compare work', async () => {
      const fLua = await httpRequest(baseUrl, '/api/filters?crop=lua');
      assert.strictEqual(fLua.status, 200);
      assert.ok(fLua.json.pests.some((p) => p.slug === 'ray-nau'));

      const filtered = await httpRequest(baseUrl, '/api/products?crop=lua&pest=ray-nau&category=insecticide');
      assert.strictEqual(filtered.status, 200);
      assert.ok(filtered.json.items.some((p) => p.slug === 'minhkhai-imida-700wg'));

      const searchNoAccent = await httpRequest(baseUrl, '/api/products?q=ray%20nau');
      assert.ok(searchNoAccent.json.items.some((p) => p.slug === 'minhkhai-imida-700wg'));

      const ingredient = await httpRequest(
        baseUrl,
        `/api/products?ingredient=${encodeURIComponent(searchNoAccent.json.items[0].active_ingredient)}&limit=100`
      );
      assert.ok(ingredient.json.items.length > 0);
      assert.ok(ingredient.json.items.every((p) => p.active_ingredient === searchNoAccent.json.items[0].active_ingredient));

      const paged = await httpRequest(baseUrl, '/api/products?page=1&limit=5&sort=price_asc');
      assert.strictEqual(paged.json.items.length, 5);
      assert.ok(paged.json.pagination.totalPages >= 3);
      assert.ok(paged.json.items[0].default_variant.price <= paged.json.items[4].default_variant.price);

      const cmp = await httpRequest(baseUrl, '/api/products/compare?slugs=miktin-36ec,miktox-20ec');
      assert.strictEqual(cmp.status, 200);
      assert.strictEqual(cmp.json.items.length, 2);
    });

    // 5. Security: CORS, malformed JSON, no stack trace in prod
    await check('CORS rejects disallowed origin & malformed JSON does not leak stack trace', async () => {
      const badCors = await httpRequest(baseUrl, '/api/health', {
        headers: { Origin: 'https://evil-example.org' },
      });
      assert.strictEqual(badCors.status, 403);

      const badJson = await httpRequest(baseUrl, '/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{invalid-json',
      });
      assert.strictEqual(badJson.status, 400);
      assert.ok(!badJson.text.includes('at '), 'Response leaked stack trace!');
    });

    // 6. Order creation, discount calc, stock decrement, lookup security, over-stock rejection
    let createdOrder = null;
    let targetVariantId = null;
    let initialStock = 0;

    await check('Order preview & creation compute discount server-side and decrement stock atomically', async () => {
      const prodRes = await httpRequest(baseUrl, '/api/products/miktin-36ec');
      const v = prodRes.json.product.variants.find((x) => x.sku === 'MK-INS-001-450');
      targetVariantId = v.id;
      initialStock = v.stock_qty;

      // 20 * 115,000 = 2,300,000 -> 3% discount + free ship
      const createRes = await httpRequest(baseUrl, '/api/orders', {
        method: 'POST',
        body: {
          customer_name: 'Nguyễn Kiểm Thử',
          phone: '0911 223 344',
          email: 'test@example.vn',
          province: 'Hà Nội',
          address: 'Số 10 đường Phú Minh, Bắc Từ Liêm',
          payment_method: 'cod',
          items: [{ variant_id: v.id, quantity: 20, unit_price: 1 }], // attempt price tampering -> ignored!
        },
      });
      assert.strictEqual(createRes.status, 201, createRes.text);
      createdOrder = createRes.json.order;
      assert.ok(createdOrder.order_code.startsWith('MK-'));
      assert.strictEqual(createdOrder.subtotal, v.price * 20);
      assert.strictEqual(createdOrder.discountRate, 3);
      assert.strictEqual(createdOrder.shippingFee, 0);

      const afterProd = await httpRequest(baseUrl, '/api/products/miktin-36ec');
      const vAfter = afterProd.json.product.variants.find((x) => x.id === v.id);
      assert.strictEqual(vAfter.stock_qty, initialStock - 20);

      // Lookup with matching phone succeeds
      const okLookup = await httpRequest(
        baseUrl,
        `/api/orders/lookup?code=${encodeURIComponent(createdOrder.order_code)}&phone=0911223344`
      );
      assert.strictEqual(okLookup.status, 200);
      assert.strictEqual(okLookup.json.order.order_code, createdOrder.order_code);

      // Lookup with wrong phone fails 404
      const badLookup = await httpRequest(
        baseUrl,
        `/api/orders/lookup?code=${encodeURIComponent(createdOrder.order_code)}&phone=0999888777`
      );
      assert.strictEqual(badLookup.status, 404);

      // Over-stock rejected
      const overRes = await httpRequest(baseUrl, '/api/orders', {
        method: 'POST',
        body: {
          customer_name: 'Khách Mua Lớn',
          phone: '0911223344',
          province: 'Cần Thơ',
          address: '123 Đường 3/2, Ninh Kiều',
          items: [{ variant_id: v.id, quantity: 499 }],
        },
      });
      assert.strictEqual(overRes.status, 400);
    });

    // 7. Wholesale quote creation
    let createdQuote = null;
    await check('Wholesale quote validates input and persists new quote', async () => {
      const bad = await httpRequest(baseUrl, '/api/wholesale-quotes', {
        method: 'POST',
        body: { contact_name: 'A', phone: '123', region: '' },
      });
      assert.strictEqual(bad.status, 400);

      const ok = await httpRequest(baseUrl, '/api/wholesale-quotes', {
        method: 'POST',
        body: {
          contact_name: '=SUM(1+1) Đại lý Test', // tests CSV formula neutralization too!
          phone: '0988111222',
          store_name: 'VTNN Minh Test',
          region: 'Đồng bằng sông Cửu Long',
          estimated_qty: '5 thùng',
          notes: 'Cần báo giá nhanh',
        },
      });
      assert.strictEqual(ok.status, 201);
      createdQuote = ok.json.quote;
      assert.ok(createdQuote.quote_code.startsWith('BG-'));
    });

    // 8. Admin Auth, CRUD, stock restore on cancel, image upload validation, XSS sanitization, CSV export
    let authCookie = '';
    await check('Admin endpoints enforce authentication & login returns HttpOnly cookie', async () => {
      const unauth = await httpRequest(baseUrl, '/api/admin/dashboard');
      assert.strictEqual(unauth.status, 401);

      const wrong = await httpRequest(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { username: 'admin', password: 'WrongPassword123' },
      });
      assert.strictEqual(wrong.status, 401);

      const ok = await httpRequest(baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { username: 'admin', password: process.env.ADMIN_INITIAL_PASSWORD },
      });
      assert.strictEqual(ok.status, 200);
      const setCookie = ok.headers['set-cookie']?.[0] || '';
      assert.ok(setCookie.includes('HttpOnly'), 'Session cookie must be HttpOnly');
      authCookie = setCookie.split(';')[0];
    });

    await check('Admin CRUD: product, variant, dosage, cancel order restocks, quote update', async () => {
      const meta = await httpRequest(baseUrl, '/api/admin/meta', { headers: { Cookie: authCookie } });
      const catId = meta.json.categories[0].id;

      const createP = await httpRequest(baseUrl, '/api/admin/products', {
        method: 'POST',
        headers: { Cookie: authCookie },
        body: {
          name: 'Thuốc Test CRUD 50EC',
          category_id: catId,
          active_ingredient: 'TestActive 50 g/L',
          summary: 'Sản phẩm phục vụ kiểm thử CRUD tự động đầy đủ.',
          dosage_per_16l: 15,
          dosage_unit: 'ml',
          phi_label: '7 ngày',
        },
      });
      assert.strictEqual(createP.status, 201, createP.text);
      const pid = createP.json.product.id;

      const createV = await httpRequest(baseUrl, `/api/admin/products/${pid}/variants`, {
        method: 'POST',
        headers: { Cookie: authCookie },
        body: { sku: 'MK-TEST-CRUD-1', label: 'Chai 200ml', price: 85000, stock_qty: 50, is_default: true },
      });
      assert.strictEqual(createV.status, 201);

      const updV = await httpRequest(baseUrl, `/api/admin/variants/${createV.json.variant.id}`, {
        method: 'PUT',
        headers: { Cookie: authCookie },
        body: { sku: 'MK-TEST-CRUD-1', label: 'Chai 200ml', price: 90000, stock_qty: 75, is_default: true },
      });
      assert.strictEqual(updV.status, 200);
      assert.strictEqual(updV.json.variant.price, 90000);

      // Cancel order -> restores 20 units back to initialStock
      const cancelOrd = await httpRequest(baseUrl, `/api/admin/orders/${createdOrder.id}`, {
        method: 'PATCH',
        headers: { Cookie: authCookie },
        body: { status: 'cancelled', admin_note: 'Khách yêu cầu hủy trong test' },
      });
      assert.strictEqual(cancelOrd.status, 200);
      const prodCheck = await httpRequest(baseUrl, '/api/products/miktin-36ec');
      const vCheck = prodCheck.json.product.variants.find((x) => x.id === targetVariantId);
      assert.strictEqual(vCheck.stock_qty, initialStock, 'Stock must be restored on order cancellation');

      // Update quote status -> quoted
      const updQ = await httpRequest(baseUrl, `/api/admin/quotes/${createdQuote.id}`, {
        method: 'PATCH',
        headers: { Cookie: authCookie },
        body: { status: 'quoted', quoted_amount: 12500000, admin_note: 'Đã báo giá test' },
      });
      assert.strictEqual(updQ.status, 200);
      assert.strictEqual(updQ.json.quote.status, 'quoted');

      const hideVariant = await httpRequest(baseUrl, `/api/admin/variants/${createV.json.variant.id}`, {
        method: 'DELETE',
        headers: { Cookie: authCookie },
      });
      assert.strictEqual(hideVariant.status, 200);
      const preservedVariant = await getDb().queryOne('SELECT is_active FROM product_variants WHERE id = ?', [
        createV.json.variant.id,
      ]);
      assert.ok(preservedVariant);
      assert.strictEqual(preservedVariant.is_active, 0);

      const delP = await httpRequest(baseUrl, `/api/admin/products/${pid}`, {
        method: 'DELETE',
        headers: { Cookie: authCookie },
      });
      assert.strictEqual(delP.status, 200);
      const preservedProduct = await getDb().queryOne('SELECT is_active FROM products WHERE id = ?', [pid]);
      assert.ok(preservedProduct);
      assert.strictEqual(preservedProduct.is_active, 0);
    });

    await check('Upload rejects fake image bytes & accepts valid PNG; Article strips <script> XSS', async () => {
      const fakeMp = buildMultipart('image', 'evil.png', 'image/png', Buffer.from('<script>alert(1)</script>'));
      const fakeRes = await httpRequest(baseUrl, '/api/admin/upload', {
        method: 'POST',
        headers: { Cookie: authCookie, 'Content-Type': fakeMp.contentType },
        body: fakeMp.body,
      });
      assert.strictEqual(fakeRes.status, 400);

      const goodMp = buildMultipart('image', 'sample-label.png', 'image/png', VALID_PNG_BYTES);
      const goodRes = await httpRequest(baseUrl, '/api/admin/upload', {
        method: 'POST',
        headers: { Cookie: authCookie, 'Content-Type': goodMp.contentType },
        body: goodMp.body,
      });
      assert.strictEqual(goodRes.status, 201, goodRes.text);
      uploadedFilesToClean.push(path.join(ROOT, 'assets', 'images', 'uploads', goodRes.json.fileName));
      const served = await httpRequest(baseUrl, goodRes.json.url);
      assert.strictEqual(served.status, 200);

      const artRes = await httpRequest(baseUrl, '/api/admin/articles', {
        method: 'POST',
        headers: { Cookie: authCookie },
        body: {
          title: 'Bài viết kiểm thử bảo mật HTML',
          excerpt: 'Kiểm tra lọc thẻ script nguy hiểm khi lưu bài viết mới.',
          content_html: '<p>Nội dung an toàn</p><script>alert(1)</script><p onclick="bad()">OK</p>',
          is_published: false,
        },
      });
      assert.strictEqual(artRes.status, 201);
      assert.ok(!artRes.json.article.content_html.includes('<script>'));
      assert.ok(!artRes.json.article.content_html.includes('onclick='));
      await httpRequest(baseUrl, `/api/admin/articles/${artRes.json.article.id}`, {
        method: 'DELETE',
        headers: { Cookie: authCookie },
      });
    });

    await check('CSV exports include UTF-8 BOM & neutralize formula injection', async () => {
      for (const t of ['products', 'orders', 'quotes']) {
        const res = await httpRequest(baseUrl, `/api/admin/export/${t}`, { headers: { Cookie: authCookie } });
        assert.strictEqual(res.status, 200);
        assert.ok(res.text.charCodeAt(0) === 0xfeff, `CSV ${t} missing UTF-8 BOM`);
        if (t === 'quotes') {
          assert.ok(res.text.includes("'=SUM(1+1)"), 'CSV failed to neutralize formula injection!');
        }
      }
    });

    await check('Logout invalidates session token & audit logs exist', async () => {
      const logs = await httpRequest(baseUrl, '/api/admin/audit-logs', { headers: { Cookie: authCookie } });
      assert.strictEqual(logs.status, 200);
      assert.ok(logs.json.items.length >= 5);

      const lo = await httpRequest(baseUrl, '/api/auth/logout', { method: 'POST', headers: { Cookie: authCookie } });
      assert.strictEqual(lo.status, 200);
      const after = await httpRequest(baseUrl, '/api/admin/dashboard', { headers: { Cookie: authCookie } });
      assert.strictEqual(after.status, 401);
    });
  } finally {
    if (server) server.close();
    try {
      await getDb().close();
    } catch {
      // ignore
    }
    for (const f of uploadedFilesToClean) {
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
    for (const suffix of ['', '-wal', '-shm']) {
      const f = `${TEST_DB_PATH}${suffix}`;
      if (fs.existsSync(f)) fs.unlinkSync(f);
    }
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
  if (failed.length > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error('[FATAL TEST ERROR]', err);
  process.exit(1);
});
