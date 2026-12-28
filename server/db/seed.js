'use strict';

const config = require('../config/env');
const { getDb } = require('./index');
const { CATEGORIES, CROPS, PESTS, PRODUCTS, ARTICLES } = require('./seed-data');
const { hashPassword, generateCode } = require('../utils/crypto');

async function seedDatabase({ silent = false } = {}) {
  const db = getDb();
  const log = (...args) => {
    if (!silent) console.log(...args);
  };

  await db.migrate();

  const existingData = await db.queryOne(
    `SELECT
      (SELECT COUNT(*) FROM categories) +
      (SELECT COUNT(*) FROM crops) +
      (SELECT COUNT(*) FROM pests) +
      (SELECT COUNT(*) FROM products) +
      (SELECT COUNT(*) FROM product_variants) +
      (SELECT COUNT(*) FROM product_crops) +
      (SELECT COUNT(*) FROM product_pests) +
      (SELECT COUNT(*) FROM dosage_guides) +
      (SELECT COUNT(*) FROM articles) +
      (SELECT COUNT(*) FROM orders) +
      (SELECT COUNT(*) FROM order_items) +
      (SELECT COUNT(*) FROM wholesale_quotes) +
      (SELECT COUNT(*) FROM users) +
      (SELECT COUNT(*) FROM sessions) +
      (SELECT COUNT(*) FROM audit_logs) AS row_count`
  );
  if (Number(existingData.row_count) > 0) {
    log('Seed skipped: database contains existing records; no data was changed.');
    return;
  }

  // 1. Categories
  const categoryIdBySlug = {};
  for (const cat of CATEGORIES) {
    const existing = await db.queryOne('SELECT id FROM categories WHERE slug = ?', [cat.slug]);
    if (existing) {
      await db.query(
        'UPDATE categories SET name = ?, description = ?, icon = ?, sort_order = ?, is_active = 1 WHERE id = ?',
        [cat.name, cat.description, cat.icon, cat.sort_order, existing.id]
      );
      categoryIdBySlug[cat.slug] = existing.id;
    } else {
      const res = await db.query(
        'INSERT INTO categories (slug, name, description, icon, sort_order, is_active) VALUES (?, ?, ?, ?, ?, 1)',
        [cat.slug, cat.name, cat.description, cat.icon, cat.sort_order]
      );
      categoryIdBySlug[cat.slug] = res.insertId;
    }
  }

  // 2. Crops
  const cropIdBySlug = {};
  for (const crop of CROPS) {
    const existing = await db.queryOne('SELECT id FROM crops WHERE slug = ?', [crop.slug]);
    if (existing) {
      await db.query('UPDATE crops SET name = ?, sort_order = ? WHERE id = ?', [crop.name, crop.sort_order, existing.id]);
      cropIdBySlug[crop.slug] = existing.id;
    } else {
      const res = await db.query('INSERT INTO crops (slug, name, sort_order) VALUES (?, ?, ?)', [
        crop.slug,
        crop.name,
        crop.sort_order,
      ]);
      cropIdBySlug[crop.slug] = res.insertId;
    }
  }

  // 3. Pests
  const pestIdBySlug = {};
  for (const pest of PESTS) {
    const existing = await db.queryOne('SELECT id FROM pests WHERE slug = ?', [pest.slug]);
    if (existing) {
      await db.query('UPDATE pests SET name = ?, pest_type = ?, sort_order = ? WHERE id = ?', [
        pest.name,
        pest.pest_type,
        pest.sort_order,
        existing.id,
      ]);
      pestIdBySlug[pest.slug] = existing.id;
    } else {
      const res = await db.query('INSERT INTO pests (slug, name, pest_type, sort_order) VALUES (?, ?, ?, ?)', [
        pest.slug,
        pest.name,
        pest.pest_type,
        pest.sort_order,
      ]);
      pestIdBySlug[pest.slug] = res.insertId;
    }
  }

  // 4. Products, Variants, Junctions, Dosage Guides
  for (const prod of PRODUCTS) {
    const categoryId = categoryIdBySlug[prod.category_slug];
    if (!categoryId) {
      throw new Error(`Missing category slug ${prod.category_slug} for product ${prod.slug}`);
    }

    const metaTitle = `${prod.name} (${prod.active_ingredient}) — Minh Khai BVTV`;
    const metaDescription = prod.summary.slice(0, 300);

    let productRow = await db.queryOne('SELECT id FROM products WHERE slug = ?', [prod.slug]);
    let productId;

    if (productRow) {
      productId = productRow.id;
      await db.query(
        `UPDATE products SET
          name = ?, short_code = ?, concentration = ?, category_id = ?, active_ingredient = ?,
          formulation = ?, action_group = ?, mode_of_action = ?, reg_number = ?,
          safety_band = ?, safety_label = ?, package_style = ?, primary_color = ?, secondary_color = ?, cap_color = ?,
          image_url = ?, summary = ?, highlights_json = ?, mixing_note = ?, weather_note = ?,
          ppe_note = ?, storage_note = ?, warning_text = ?, dosage_per_16l = ?, dosage_unit = ?,
          phi_days = ?, phi_label = ?, is_featured = ?, is_new = ?, is_active = 1,
          meta_title = ?, meta_description = ?
        WHERE id = ?`,
        [
          prod.name,
          prod.short_code,
          prod.concentration,
          categoryId,
          prod.active_ingredient,
          prod.formulation,
          prod.action_group,
          prod.mode_of_action,
          prod.reg_number,
          prod.safety_band,
          prod.safety_label,
          prod.package_style,
          prod.primary_color,
          prod.secondary_color,
          prod.cap_color,
          prod.image_url,
          prod.summary,
          JSON.stringify(prod.highlights),
          prod.mixing_note,
          prod.weather_note,
          prod.ppe_note,
          prod.storage_note,
          prod.warning_text,
          prod.dosage_per_16l,
          prod.dosage_unit,
          prod.phi_days,
          prod.phi_label,
          prod.is_featured,
          prod.is_new,
          metaTitle,
          metaDescription,
          productId,
        ]
      );
    } else {
      const res = await db.query(
        `INSERT INTO products (
          slug, name, short_code, concentration, category_id, active_ingredient,
          formulation, action_group, mode_of_action, reg_number,
          safety_band, safety_label, package_style, primary_color, secondary_color, cap_color,
          image_url, summary, highlights_json, mixing_note, weather_note,
          ppe_note, storage_note, warning_text, dosage_per_16l, dosage_unit,
          phi_days, phi_label, is_featured, is_new, is_active, meta_title, meta_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
        [
          prod.slug,
          prod.name,
          prod.short_code,
          prod.concentration,
          categoryId,
          prod.active_ingredient,
          prod.formulation,
          prod.action_group,
          prod.mode_of_action,
          prod.reg_number,
          prod.safety_band,
          prod.safety_label,
          prod.package_style,
          prod.primary_color,
          prod.secondary_color,
          prod.cap_color,
          prod.image_url,
          prod.summary,
          JSON.stringify(prod.highlights),
          prod.mixing_note,
          prod.weather_note,
          prod.ppe_note,
          prod.storage_note,
          prod.warning_text,
          prod.dosage_per_16l,
          prod.dosage_unit,
          prod.phi_days,
          prod.phi_label,
          prod.is_featured,
          prod.is_new,
          metaTitle,
          metaDescription,
        ]
      );
      productId = res.insertId;
    }

    // Variants (upsert by SKU to stay idempotent without wiping order foreign keys)
    for (let i = 0; i < prod.variants.length; i += 1) {
      const v = prod.variants[i];
      const existingVar = await db.queryOne('SELECT id FROM product_variants WHERE sku = ?', [v.sku]);
      if (existingVar) {
        await db.query(
          `UPDATE product_variants SET
            product_id = ?, label = ?, volume_label = ?, pack_size = ?,
            price = ?, original_price = ?, stock_qty = ?, min_wholesale_qty = ?,
            is_default = ?, is_active = 1, sort_order = ?
          WHERE id = ?`,
          [
            productId,
            v.label,
            v.volume_label,
            v.pack_size,
            v.price,
            v.original_price,
            v.stock_qty,
            v.min_wholesale_qty,
            v.is_default,
            i,
            existingVar.id,
          ]
        );
      } else {
        await db.query(
          `INSERT INTO product_variants (
            product_id, sku, label, volume_label, pack_size, price, original_price,
            stock_qty, min_wholesale_qty, is_default, is_active, sort_order
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          [
            productId,
            v.sku,
            v.label,
            v.volume_label,
            v.pack_size,
            v.price,
            v.original_price,
            v.stock_qty,
            v.min_wholesale_qty,
            v.is_default,
            i,
          ]
        );
      }
    }

    // Junctions
    await db.query('DELETE FROM product_crops WHERE product_id = ?', [productId]);
    for (const cropSlug of prod.crops) {
      const cropId = cropIdBySlug[cropSlug];
      if (cropId) {
        await db.query('INSERT INTO product_crops (product_id, crop_id) VALUES (?, ?)', [productId, cropId]);
      }
    }

    await db.query('DELETE FROM product_pests WHERE product_id = ?', [productId]);
    for (const pestSlug of prod.pests) {
      const pestId = pestIdBySlug[pestSlug];
      if (pestId) {
        await db.query('INSERT INTO product_pests (product_id, pest_id) VALUES (?, ?)', [productId, pestId]);
      }
    }

    // Dosage guides
    await db.query('DELETE FROM dosage_guides WHERE product_id = ?', [productId]);
    for (let i = 0; i < prod.dosage_guides.length; i += 1) {
      const g = prod.dosage_guides[i];
      await db.query(
        `INSERT INTO dosage_guides (
          product_id, crop_id, pest_id, crop_label, pest_label, dosage_per_ha,
          dosage_per_16l, water_volume, timing, phi_label, safety_note, sort_order
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          cropIdBySlug[g.crop_slug] || null,
          pestIdBySlug[g.pest_slug] || null,
          g.crop_label,
          g.pest_label,
          g.dosage_per_ha,
          g.dosage_per_16l,
          g.water_volume,
          g.timing,
          g.phi_label,
          g.safety_note || '',
          i,
        ]
      );
    }
  }

  // 5. Articles
  for (const art of ARTICLES) {
    const existing = await db.queryOne('SELECT id FROM articles WHERE slug = ?', [art.slug]);
    const metaTitle = `${art.title} | Cẩm nang Minh Khai BVTV`;
    const metaDescription = art.excerpt.slice(0, 300);
    if (existing) {
      await db.query(
        `UPDATE articles SET
          title = ?, category = ?, excerpt = ?, content_html = ?, cover_image = ?,
          author_name = ?, read_time_min = ?, related_crop = ?, related_category_slug = ?,
          meta_title = ?, meta_description = ?, is_published = 1, published_at = ?
        WHERE id = ?`,
        [
          art.title,
          art.category,
          art.excerpt,
          art.content_html.trim(),
          art.cover_image,
          art.author_name,
          art.read_time_min,
          art.related_crop,
          art.related_category_slug,
          metaTitle,
          metaDescription,
          art.published_at,
          existing.id,
        ]
      );
    } else {
      await db.query(
        `INSERT INTO articles (
          slug, title, category, excerpt, content_html, cover_image,
          author_name, read_time_min, related_crop, related_category_slug,
          meta_title, meta_description, is_published, published_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
        [
          art.slug,
          art.title,
          art.category,
          art.excerpt,
          art.content_html.trim(),
          art.cover_image,
          art.author_name,
          art.read_time_min,
          art.related_crop,
          art.related_category_slug,
          metaTitle,
          metaDescription,
          art.published_at,
        ]
      );
    }
  }

  // 6. Admin User (never overwrite existing password on re-seed)
  const existingAdmin = await db.queryOne('SELECT id FROM users WHERE username = ?', [config.adminSeed.username]);
  if (!existingAdmin) {
    const hash = hashPassword(config.adminSeed.password);
    await db.query(
      `INSERT INTO users (username, email, full_name, password_hash, role, is_active, must_change_password)
       VALUES (?, ?, ?, ?, 'admin', 1, 1)`,
      [config.adminSeed.username, config.adminSeed.email, config.adminSeed.fullName, hash]
    );
    log(`Created default admin user: ${config.adminSeed.username} (please change password after first login!)`);
  }

  // 7. Sample operational wholesale quotes (only if table is empty)
  const quoteCountRow = await db.queryOne('SELECT COUNT(*) AS cnt FROM wholesale_quotes');
  if (Number(quoteCountRow?.cnt || 0) === 0) {
    const miktin = await db.queryOne('SELECT id, name FROM products WHERE slug = ?', ['miktin-36ec']);
    const azoxy = await db.queryOne('SELECT id, name FROM products WHERE slug = ?', ['mk-azoxy-top-325sc']);
    await db.query(
      `INSERT INTO wholesale_quotes (
        quote_code, contact_name, phone, email, store_name, region, product_id, product_name,
        variant_label, estimated_qty, notes, status, quoted_amount, admin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'BG-20261220-1042A',
        'Trần Văn Hùng',
        '0914222889',
        'vtnnhungphat@example.vn',
        'Đại lý VTNN Hùng Phát',
        'Đồng bằng sông Cửu Long',
        azoxy ? azoxy.id : null,
        azoxy ? azoxy.name : 'MK-Azoxy Top 325SC',
        'Chai 250ml',
        '10 thùng (400 chai)',
        'Cần báo giá sỉ giao về Chợ Mới, An Giang cho vụ Đông Xuân.',
        'new',
        null,
        '',
      ]
    );
    await db.query(
      `INSERT INTO wholesale_quotes (
        quote_code, contact_name, phone, email, store_name, region, product_id, product_name,
        variant_label, estimated_qty, notes, status, quoted_amount, admin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'BG-20261218-2085B',
        'Nguyễn Thị Hoa',
        '0977654321',
        '',
        'Cửa hàng VTNN Hoa Lộc',
        'Tây Nguyên (Đắk Lắk, Gia Lai, Lâm Đồng)',
        miktin ? miktin.id : null,
        miktin ? miktin.name : 'Miktin 3.6EC',
        'Chai 450ml',
        '6 thùng (144 chai)',
        'Báo giá kèm chính sách hỗ trợ vận chuyển lên Buôn Ma Thuột.',
        'quoted',
        14900000,
        'Đã gửi bảng giá chiết khấu 10% qua Zalo.',
      ]
    );
    await db.query(
      `INSERT INTO wholesale_quotes (
        quote_code, contact_name, phone, email, store_name, region, product_id, product_name,
        variant_label, estimated_qty, notes, status, quoted_amount, admin_note
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'BG-20261212-3019C',
        'Lê Minh Tuấn',
        '0903888776',
        'htx.binhminh@example.vn',
        'HTX Nông nghiệp Bình Minh',
        'Đồng bằng sông Hồng & Miền Bắc',
        null,
        'Đạo Ôn MK-Beam 75WP & MinhKhai-Imida 700WG',
        'Hộp nguyên đai',
        '15 hộp mỗi loại',
        'Đơn cung ứng vùng nguyên liệu lúa nếp.',
        'completed',
        36500000,
        'Đã ký hợp đồng và xuất kho Hà Nội.',
      ]
    );
  }

  // 8. Sample orders (only if table is empty)
  const orderCountRow = await db.queryOne('SELECT COUNT(*) AS cnt FROM orders');
  if (Number(orderCountRow?.cnt || 0) === 0) {
    const vMiktin = await db.queryOne(
      'SELECT v.id, v.sku, v.label, v.price, p.id AS product_id, p.slug, p.name FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.sku = ?',
      ['MK-INS-001-450']
    );
    const vImida = await db.queryOne(
      'SELECT v.id, v.sku, v.label, v.price, p.id AS product_id, p.slug, p.name FROM product_variants v JOIN products p ON p.id = v.product_id WHERE v.sku = ?',
      ['MK-INS-004-100']
    );
    if (vMiktin && vImida) {
      const sub1 = vMiktin.price * 10 + vImida.price * 20; // 1.150.000 + 1.160.000 = 2.310.000
      const disc1 = Math.round(sub1 * 0.03);
      const total1 = sub1 - disc1;
      const orderRes = await db.query(
        `INSERT INTO orders (
          order_code, customer_name, phone, email, province, address, note,
          subtotal, discount_rate, discount_amount, shipping_fee, total_amount,
          payment_method, status, admin_note
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'confirmed', ?)`,
        [
          'MK-20261221-8821A',
          'Phạm Văn Sơn',
          '0985112233',
          '',
          'Thái Bình',
          'Xã Đông Hưng, Huyện Đông Hưng, Thái Bình',
          'Giao giờ hành chính giúp tôi.',
          sub1,
          3,
          disc1,
          0,
          total1,
          'Đã gọi xác nhận đơn, chờ đóng thùng.',
        ]
      );
      await db.query(
        `INSERT INTO order_items (order_id, product_id, variant_id, product_slug, product_name, variant_label, sku, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderRes.insertId, vMiktin.product_id, vMiktin.id, vMiktin.slug, vMiktin.name, vMiktin.label, vMiktin.sku, vMiktin.price, 10, vMiktin.price * 10]
      );
      await db.query(
        `INSERT INTO order_items (order_id, product_id, variant_id, product_slug, product_name, variant_label, sku, unit_price, quantity, line_total)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [orderRes.insertId, vImida.product_id, vImida.id, vImida.slug, vImida.name, vImida.label, vImida.sku, vImida.price, 20, vImida.price * 20]
      );
    }

    await db.query(
      'INSERT INTO audit_logs (user_id, username, action, entity_type, entity_id, details_json, ip_address) VALUES (NULL, ?, ?, ?, ?, ?, ?)',
      ['system', 'SEED_DATABASE', 'system', generateCode('SEED'), JSON.stringify({ products: PRODUCTS.length, articles: ARTICLES.length }), '127.0.0.1']
    );
  }

  log(`Seed completed: ${CATEGORIES.length} categories, ${CROPS.length} crops, ${PESTS.length} pests, ${PRODUCTS.length} products, ${ARTICLES.length} articles.`);
}

module.exports = { seedDatabase };
