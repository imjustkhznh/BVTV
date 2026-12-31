'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const config = require('../config/env');
const { getDb } = require('../db');
const { listProducts, getProductBySlug } = require('../models/Product');
const { logAudit } = require('../services/audit');
const { slugify, sanitizeImageUrl, nowIsoSql } = require('../utils/text');
const { productUpsertSchema, variantUpsertSchema, dosageUpsertSchema } = require('../utils/validators');

function detectImageType(buffer) {
  if (!buffer || buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return { ext: 'jpg', mime: 'image/jpeg' };
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 && buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a) return { ext: 'png', mime: 'image/png' };
  if (buffer.subarray(0, 4).toString('ascii') === 'RIFF' && buffer.subarray(8, 12).toString('ascii') === 'WEBP') return { ext: 'webp', mime: 'image/webp' };
  return null;
}

async function getProducts(req, res, next) {
  try {
    const data = await listProducts({
      q: String(req.query.q || '').trim(),
      category: String(req.query.category || '').trim(),
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 50,
      includeInactive: true,
    });
    res.json(data);
  } catch (err) {
    next(err);
  }

}

async function createProduct(req, res, next) {
  try {
    const data = productUpsertSchema.parse(req.body);
    const db = getDb();
    const slug = slugify(data.slug || data.name);
    if (!slug) return res.status(400).json({ error: 'Slug sản phẩm không hợp lệ.' });
    const imgUrl = sanitizeImageUrl(data.image_url) || `/assets/images/${slug}.svg`;

    const prodId = await db.transaction(async (tx) => {
      const ins = await tx.query(
        `INSERT INTO products (
          slug, name, short_code, concentration, category_id, active_ingredient,
          formulation, action_group, mode_of_action, reg_number,
          safety_band, safety_label, package_style, image_url, summary, highlights_json,
          mixing_note, weather_note, ppe_note, storage_note, warning_text,
          dosage_per_16l, dosage_unit, phi_days, phi_label,
          is_featured, is_new, is_active, meta_title, meta_description
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          slug,
          data.name,
          data.short_code || data.name.slice(0, 12).toUpperCase(),
          data.concentration,
          data.category_id,
          data.active_ingredient,
          data.formulation,
          data.action_group,
          data.mode_of_action,
          data.reg_number,
          data.safety_band,
          data.safety_label,
          data.package_style,
          imgUrl,
          data.summary,
          JSON.stringify(data.highlights || []),
          data.mixing_note,
          data.weather_note,
          data.ppe_note,
          data.storage_note,
          data.warning_text,
          data.dosage_per_16l,
          data.dosage_unit,
          data.phi_days,
          data.phi_label,
          data.is_featured ? 1 : 0,
          data.is_new ? 1 : 0,
          data.is_active ? 1 : 0,
          data.meta_title || `${data.name} — Minh Khai BVTV`,
          data.meta_description || data.summary.slice(0, 300),
        ]
      );
      const id = ins.insertId;
      if (Array.isArray(data.crop_ids)) {
        for (const cid of data.crop_ids) {
          await tx.query('INSERT INTO product_crops (product_id, crop_id) VALUES (?, ?)', [id, cid]);
        }
      }
      if (Array.isArray(data.pest_ids)) {
        for (const pid of data.pest_ids) {
          await tx.query('INSERT INTO product_pests (product_id, pest_id) VALUES (?, ?)', [id, pid]);
        }
      }
      return id;
    });

    await logAudit({
      req,
      action: 'CREATE_PRODUCT',
      entityType: 'product',
      entityId: String(prodId),
      details: { slug, name: data.name },
    });
    const product = await getProductBySlug(slug, { includeInactive: true });
    return res.status(201).json({ product });
  } catch (err) {
    return next(err);
  }

}

async function updateProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) return res.status(400).json({ error: 'ID sản phẩm không hợp lệ.' });
    const data = productUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, slug FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });

    const slug = slugify(data.slug || existing.slug);
    const imgUrl = sanitizeImageUrl(data.image_url) || `/assets/images/${slug}.svg`;

    await db.transaction(async (tx) => {
      await tx.query(
        `UPDATE products SET
          slug = ?, name = ?, short_code = ?, concentration = ?, category_id = ?, active_ingredient = ?,
          formulation = ?, action_group = ?, mode_of_action = ?, reg_number = ?,
          safety_band = ?, safety_label = ?, package_style = ?, image_url = ?, summary = ?, highlights_json = ?,
          mixing_note = ?, weather_note = ?, ppe_note = ?, storage_note = ?, warning_text = ?,
          dosage_per_16l = ?, dosage_unit = ?, phi_days = ?, phi_label = ?,
          is_featured = ?, is_new = ?, is_active = ?, meta_title = ?, meta_description = ?,
          updated_at = ?
        WHERE id = ?`,
        [
          slug,
          data.name,
          data.short_code,
          data.concentration,
          data.category_id,
          data.active_ingredient,
          data.formulation,
          data.action_group,
          data.mode_of_action,
          data.reg_number,
          data.safety_band,
          data.safety_label,
          data.package_style,
          imgUrl,
          data.summary,
          JSON.stringify(data.highlights || []),
          data.mixing_note,
          data.weather_note,
          data.ppe_note,
          data.storage_note,
          data.warning_text,
          data.dosage_per_16l,
          data.dosage_unit,
          data.phi_days,
          data.phi_label,
          data.is_featured ? 1 : 0,
          data.is_new ? 1 : 0,
          data.is_active ? 1 : 0,
          data.meta_title || `${data.name} — Minh Khai BVTV`,
          data.meta_description || data.summary.slice(0, 300),
          nowIsoSql(),
          id,
        ]
      );
      if (Array.isArray(data.crop_ids)) {
        await tx.query('DELETE FROM product_crops WHERE product_id = ?', [id]);
        for (const cid of data.crop_ids) {
          await tx.query('INSERT INTO product_crops (product_id, crop_id) VALUES (?, ?)', [id, cid]);
        }
      }
      if (Array.isArray(data.pest_ids)) {
        await tx.query('DELETE FROM product_pests WHERE product_id = ?', [id]);
        for (const pid of data.pest_ids) {
          await tx.query('INSERT INTO product_pests (product_id, pest_id) VALUES (?, ?)', [id, pid]);
        }
      }
    });

    await logAudit({
      req,
      action: 'UPDATE_PRODUCT',
      entityType: 'product',
      entityId: String(id),
      details: { slug, name: data.name },
    });
    const product = await getProductBySlug(slug, { includeInactive: true });
    return res.json({ product });
  } catch (err) {
    return next(err);
  }

}

async function hideProduct(req, res, next) {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, name FROM products WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy sản phẩm.' });
    await db.query('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ?', [nowIsoSql(), id]);
    await logAudit({
      req,
      action: 'HIDE_PRODUCT',
      entityType: 'product',
      entityId: String(id),
      details: { name: existing.name },
    });
    return res.json({ message: 'Đã ẩn sản phẩm; dữ liệu và lịch sử được giữ nguyên.' });
  } catch (err) {
    return next(err);
  }

}

async function createVariant(req, res, next) {
  try {
    const productId = Number(req.params.productId);
    const data = variantUpsertSchema.parse(req.body);
    const db = getDb();
    const prod = await db.queryOne('SELECT id FROM products WHERE id = ?', [productId]);
    if (!prod) return res.status(404).json({ error: 'Không tìm thấy sản phẩm cha.' });

    const origPrice = data.original_price === '' || data.original_price === undefined ? null : data.original_price;
    const ins = await db.transaction(async (tx) => {
      if (data.is_default) {
        await tx.query('UPDATE product_variants SET is_default = 0 WHERE product_id = ?', [productId]);
      }
      return tx.query(
        `INSERT INTO product_variants (product_id, sku, label, volume_label, pack_size, price, original_price, stock_qty, min_wholesale_qty, is_default, is_active)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          productId,
          data.sku.toUpperCase(),
          data.label,
          data.volume_label,
          data.pack_size,
          data.price,
          origPrice,
          data.stock_qty,
          data.min_wholesale_qty,
          data.is_default ? 1 : 0,
          data.is_active ? 1 : 0,
        ]
      );
    });
    const variant = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [ins.insertId]);
    await logAudit({
      req,
      action: 'CREATE_VARIANT',
      entityType: 'product_variant',
      entityId: String(ins.insertId),
      details: { sku: variant.sku, price: variant.price, stock_qty: variant.stock_qty },
    });
    return res.status(201).json({ variant });
  } catch (err) {
    return next(err);
  }

}

async function updateVariant(req, res, next) {
  try {
    const id = Number(req.params.id);
    const data = variantUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy quy cách sản phẩm.' });

    const origPrice = data.original_price === '' || data.original_price === undefined ? null : data.original_price;
    await db.transaction(async (tx) => {
      if (data.is_default) {
        await tx.query('UPDATE product_variants SET is_default = 0 WHERE product_id = ?', [existing.product_id]);
      }
      await tx.query(
        `UPDATE product_variants SET
          sku = ?, label = ?, volume_label = ?, pack_size = ?, price = ?, original_price = ?,
          stock_qty = ?, min_wholesale_qty = ?, is_default = ?, is_active = ?, updated_at = ?
        WHERE id = ?`,
        [
          data.sku.toUpperCase(),
          data.label,
          data.volume_label,
          data.pack_size,
          data.price,
          origPrice,
          data.stock_qty,
          data.min_wholesale_qty,
          data.is_default ? 1 : 0,
          data.is_active ? 1 : 0,
          nowIsoSql(),
          id,
        ]
      );
    });
    const variant = await db.queryOne('SELECT * FROM product_variants WHERE id = ?', [id]);
    await logAudit({
      req,
      action: 'UPDATE_VARIANT',
      entityType: 'product_variant',
      entityId: String(id),
      details: { sku: variant.sku, price: variant.price, stock_qty: variant.stock_qty },
    });
    return res.json({ variant });
  } catch (err) {
    return next(err);
  }

}

async function hideVariant(req, res, next) {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, sku FROM product_variants WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy quy cách.' });
    await db.query('UPDATE product_variants SET is_active = 0, updated_at = ? WHERE id = ?', [nowIsoSql(), id]);
    await logAudit({
      req,
      action: 'HIDE_VARIANT',
      entityType: 'product_variant',
      entityId: String(id),
      details: { sku: existing.sku },
    });
    return res.json({ message: 'Đã ẩn quy cách; dữ liệu và lịch sử được giữ nguyên.' });
  } catch (err) {
    return next(err);
  }

}

async function createDosage(req, res, next) {
  try {
    const productId = Number(req.params.productId);
    const data = dosageUpsertSchema.parse(req.body);
    const db = getDb();
    const ins = await db.query(
      `INSERT INTO dosage_guides (product_id, crop_label, pest_label, dosage_per_ha, dosage_per_16l, water_volume, timing, phi_label, safety_note)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [productId, data.crop_label, data.pest_label, data.dosage_per_ha, data.dosage_per_16l, data.water_volume, data.timing, data.phi_label, data.safety_note]
    );
    const guide = await db.queryOne('SELECT * FROM dosage_guides WHERE id = ?', [ins.insertId]);
    await logAudit({ req, action: 'CREATE_DOSAGE', entityType: 'dosage_guide', entityId: String(ins.insertId) });
    return res.status(201).json({ guide });
  } catch (err) {
    return next(err);
  }

}

async function deleteDosage(req, res, next) {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.query('DELETE FROM dosage_guides WHERE id = ?', [id]);
    await logAudit({ req, action: 'DELETE_DOSAGE', entityType: 'dosage_guide', entityId: String(id) });
    return res.json({ message: 'Đã xóa dòng liều lượng.' });
  } catch (err) {
    return next(err);
  }

}

async function uploadImage(req, res, next) {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ error: 'Vui lòng chọn file ảnh (JPG, PNG hoặc WebP).' });
    }
    const detected = detectImageType(req.file.buffer);
    if (!detected) {
      return res.status(400).json({ error: 'File không đúng định dạng ảnh thật (chỉ chấp nhận JPG, PNG, WebP).' });
    }
    const allowedMimes = new Set(['image/jpeg', 'image/png', 'image/webp']);
    if (!allowedMimes.has(req.file.mimetype)) {
      return res.status(400).json({ error: 'MIME type ảnh không hợp lệ (chỉ chấp nhận JPG, PNG, WebP).' });
    }
    fs.mkdirSync(config.upload.dir, { recursive: true });
    const baseName = slugify(path.parse(req.file.originalname || 'product').name) || 'product';
    const fileName = `${baseName.slice(0, 48)}-${Date.now()}-${crypto.randomBytes(3).toString('hex')}.${detected.ext}`;
    const fullPath = path.join(config.upload.dir, fileName);
    if (!fullPath.startsWith(config.upload.dir)) {
      return res.status(400).json({ error: 'Tên file không hợp lệ.' });
    }
    fs.writeFileSync(fullPath, req.file.buffer);
    const url = `/assets/images/uploads/${fileName}`;
    await logAudit({
      req,
      action: 'UPLOAD_IMAGE',
      entityType: 'media',
      entityId: fileName,
      details: { size: req.file.size, mime: detected.mime },
    });
    return res.status(201).json({ url, fileName, size: req.file.size, mime: detected.mime });
  } catch (err) {
    return next(err);
  }

}

module.exports = {
  getProducts,
  createProduct,
  updateProduct,
  hideProduct,
  createVariant,
  updateVariant,
  hideVariant,
  createDosage,
  deleteDosage,
  uploadImage
};
