'use strict';

const fs = require('fs');
const path = require('path');
const { CATEGORIES, CROPS, PESTS, PRODUCTS, ARTICLES } = require('../server/db/seed-data');

function sqlVal(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'boolean') return v ? '1' : '0';
  const escaped = String(v)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${escaped}'`;
}

function generateMysqlSeedSql() {
  const lines = [
    '-- ==============================================================================',
    '-- Minh Khai BVTV — MySQL 8.0+ Seed SQL (Generated from server/db/seed-data.js)',
    '-- Sau khi import, chạy npm run db:seed để tạo tài khoản admin với mật khẩu băm scrypt.',
    '-- ==============================================================================',
    'SET NAMES utf8mb4;',
    "SET time_zone = '+07:00';",
    'SET FOREIGN_KEY_CHECKS = 0;',
    '',
  ];

  for (const c of CATEGORIES) {
    lines.push(
      `INSERT INTO categories (slug, name, description, icon, sort_order, is_active) VALUES (${sqlVal(c.slug)}, ${sqlVal(c.name)}, ${sqlVal(c.description)}, ${sqlVal(c.icon)}, ${c.sort_order}, 1) ON DUPLICATE KEY UPDATE name=VALUES(name), description=VALUES(description), icon=VALUES(icon), sort_order=VALUES(sort_order);`
    );
  }
  lines.push('');

  for (const c of CROPS) {
    lines.push(
      `INSERT INTO crops (slug, name, sort_order) VALUES (${sqlVal(c.slug)}, ${sqlVal(c.name)}, ${c.sort_order}) ON DUPLICATE KEY UPDATE name=VALUES(name), sort_order=VALUES(sort_order);`
    );
  }
  lines.push('');

  for (const p of PESTS) {
    lines.push(
      `INSERT INTO pests (slug, name, pest_type, sort_order) VALUES (${sqlVal(p.slug)}, ${sqlVal(p.name)}, ${sqlVal(p.pest_type)}, ${p.sort_order}) ON DUPLICATE KEY UPDATE name=VALUES(name), pest_type=VALUES(pest_type), sort_order=VALUES(sort_order);`
    );
  }
  lines.push('');

  for (const prod of PRODUCTS) {
    lines.push(
      `INSERT INTO products (slug, name, short_code, concentration, category_id, active_ingredient, formulation, action_group, mode_of_action, reg_number, safety_band, safety_label, package_style, primary_color, secondary_color, cap_color, image_url, summary, highlights_json, mixing_note, weather_note, ppe_note, storage_note, warning_text, dosage_per_16l, dosage_unit, phi_days, phi_label, is_featured, is_new, is_active, meta_title, meta_description) VALUES (${sqlVal(prod.slug)}, ${sqlVal(prod.name)}, ${sqlVal(prod.short_code)}, ${sqlVal(prod.concentration)}, (SELECT id FROM categories WHERE slug=${sqlVal(prod.category_slug)} LIMIT 1), ${sqlVal(prod.active_ingredient)}, ${sqlVal(prod.formulation)}, ${sqlVal(prod.action_group)}, ${sqlVal(prod.mode_of_action)}, ${sqlVal(prod.reg_number)}, ${sqlVal(prod.safety_band)}, ${sqlVal(prod.safety_label)}, ${sqlVal(prod.package_style)}, ${sqlVal(prod.primary_color)}, ${sqlVal(prod.secondary_color)}, ${sqlVal(prod.cap_color)}, ${sqlVal(prod.image_url)}, ${sqlVal(prod.summary)}, ${sqlVal(JSON.stringify(prod.highlights))}, ${sqlVal(prod.mixing_note)}, ${sqlVal(prod.weather_note)}, ${sqlVal(prod.ppe_note)}, ${sqlVal(prod.storage_note)}, ${sqlVal(prod.warning_text)}, ${prod.dosage_per_16l}, ${sqlVal(prod.dosage_unit)}, ${prod.phi_days}, ${sqlVal(prod.phi_label)}, ${prod.is_featured}, ${prod.is_new}, 1, ${sqlVal(`${prod.name} (${prod.active_ingredient}) — Minh Khai BVTV`)}, ${sqlVal(prod.summary.slice(0, 300))}) ON DUPLICATE KEY UPDATE name=VALUES(name), active_ingredient=VALUES(active_ingredient), summary=VALUES(summary);`
    );

    prod.variants.forEach((v, idx) => {
      lines.push(
        `INSERT INTO product_variants (product_id, sku, label, volume_label, pack_size, price, original_price, stock_qty, min_wholesale_qty, is_default, is_active, sort_order) VALUES ((SELECT id FROM products WHERE slug=${sqlVal(prod.slug)} LIMIT 1), ${sqlVal(v.sku)}, ${sqlVal(v.label)}, ${sqlVal(v.volume_label)}, ${sqlVal(v.pack_size)}, ${v.price}, ${sqlVal(v.original_price)}, ${v.stock_qty}, ${v.min_wholesale_qty}, ${v.is_default}, 1, ${idx}) ON DUPLICATE KEY UPDATE label=VALUES(label), price=VALUES(price), original_price=VALUES(original_price), stock_qty=VALUES(stock_qty);`
      );
    });

    prod.crops.forEach((cropSlug) => {
      lines.push(
        `INSERT IGNORE INTO product_crops (product_id, crop_id) SELECT p.id, c.id FROM products p, crops c WHERE p.slug=${sqlVal(prod.slug)} AND c.slug=${sqlVal(cropSlug)};`
      );
    });

    prod.pests.forEach((pestSlug) => {
      lines.push(
        `INSERT IGNORE INTO product_pests (product_id, pest_id) SELECT p.id, t.id FROM products p, pests t WHERE p.slug=${sqlVal(prod.slug)} AND t.slug=${sqlVal(pestSlug)};`
      );
    });

    lines.push(`DELETE FROM dosage_guides WHERE product_id = (SELECT id FROM products WHERE slug=${sqlVal(prod.slug)} LIMIT 1);`);
    prod.dosage_guides.forEach((g, idx) => {
      lines.push(
        `INSERT INTO dosage_guides (product_id, crop_id, pest_id, crop_label, pest_label, dosage_per_ha, dosage_per_16l, water_volume, timing, phi_label, safety_note, sort_order) VALUES ((SELECT id FROM products WHERE slug=${sqlVal(prod.slug)} LIMIT 1), (SELECT id FROM crops WHERE slug=${sqlVal(g.crop_slug)} LIMIT 1), (SELECT id FROM pests WHERE slug=${sqlVal(g.pest_slug)} LIMIT 1), ${sqlVal(g.crop_label)}, ${sqlVal(g.pest_label)}, ${sqlVal(g.dosage_per_ha)}, ${sqlVal(g.dosage_per_16l)}, ${sqlVal(g.water_volume)}, ${sqlVal(g.timing)}, ${sqlVal(g.phi_label)}, ${sqlVal(g.safety_note || '')}, ${idx});`
      );
    });
    lines.push('');
  }

  for (const art of ARTICLES) {
    lines.push(
      `INSERT INTO articles (slug, title, category, excerpt, content_html, cover_image, author_name, read_time_min, related_crop, related_category_slug, meta_title, meta_description, is_published, published_at) VALUES (${sqlVal(art.slug)}, ${sqlVal(art.title)}, ${sqlVal(art.category)}, ${sqlVal(art.excerpt)}, ${sqlVal(art.content_html.trim())}, ${sqlVal(art.cover_image)}, ${sqlVal(art.author_name)}, ${art.read_time_min}, ${sqlVal(art.related_crop)}, ${sqlVal(art.related_category_slug)}, ${sqlVal(`${art.title} | Cẩm nang Minh Khai BVTV`)}, ${sqlVal(art.excerpt.slice(0, 300))}, 1, ${sqlVal(art.published_at)}) ON DUPLICATE KEY UPDATE title=VALUES(title), excerpt=VALUES(excerpt), content_html=VALUES(content_html);`
    );
  }

  lines.push('');
  lines.push('SET FOREIGN_KEY_CHECKS = 1;');
  lines.push('');

  const outPath = path.resolve(__dirname, '..', 'db', 'mysql', 'seed.sql');
  fs.writeFileSync(outPath, lines.join('\n'), 'utf8');
  console.log(`Generated ${outPath}`);
}

if (require.main === module) {
  generateMysqlSeedSql();
}

module.exports = { generateMysqlSeedSql };
