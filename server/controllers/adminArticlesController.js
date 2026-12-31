'use strict';

const { getDb } = require('../db');
const { logAudit } = require('../services/audit');
const { slugify, sanitizeImageUrl, sanitizeArticleHtml, nowIsoSql } = require('../utils/text');
const { articleUpsertSchema } = require('../utils/validators');

async function getArticles(req, res, next) {
  try {
    const db = getDb();
    const items = await db.query('SELECT * FROM articles ORDER BY id DESC LIMIT 200');
    res.json({ items });
  } catch (err) {
    next(err);
  }

}

async function createArticle(req, res, next) {
  try {
    const data = articleUpsertSchema.parse(req.body);
    const db = getDb();
    const slug = slugify(data.slug || data.title);
    const cover = sanitizeImageUrl(data.cover_image) || '/assets/images/articles/article-safe-spraying.svg';
    const ins = await db.query(
      `INSERT INTO articles (
        slug, title, category, excerpt, content_html, cover_image, author_name,
        read_time_min, related_crop, related_category_slug, meta_title, meta_description, is_published
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        slug,
        data.title,
        data.category,
        data.excerpt,
        sanitizeArticleHtml(data.content_html),
        cover,
        data.author_name,
        data.read_time_min,
        data.related_crop,
        data.related_category_slug,
        data.meta_title || `${data.title} | Cẩm nang Minh Khai BVTV`,
        data.meta_description || data.excerpt.slice(0, 300),
        data.is_published ? 1 : 0,
      ]
    );
    const article = await db.queryOne('SELECT * FROM articles WHERE id = ?', [ins.insertId]);
    await logAudit({ req, action: 'CREATE_ARTICLE', entityType: 'article', entityId: String(ins.insertId), details: { slug } });
    return res.status(201).json({ article });
  } catch (err) {
    return next(err);
  }

}

async function updateArticle(req, res, next) {
  try {
    const id = Number(req.params.id);
    const data = articleUpsertSchema.parse(req.body);
    const db = getDb();
    const existing = await db.queryOne('SELECT id, slug FROM articles WHERE id = ?', [id]);
    if (!existing) return res.status(404).json({ error: 'Không tìm thấy bài viết.' });
    const slug = slugify(data.slug || existing.slug);
    const cover = sanitizeImageUrl(data.cover_image) || '/assets/images/articles/article-safe-spraying.svg';
    await db.query(
      `UPDATE articles SET
        slug = ?, title = ?, category = ?, excerpt = ?, content_html = ?, cover_image = ?, author_name = ?,
        read_time_min = ?, related_crop = ?, related_category_slug = ?, meta_title = ?, meta_description = ?,
        is_published = ?, updated_at = ?
       WHERE id = ?`,
      [
        slug,
        data.title,
        data.category,
        data.excerpt,
        sanitizeArticleHtml(data.content_html),
        cover,
        data.author_name,
        data.read_time_min,
        data.related_crop,
        data.related_category_slug,
        data.meta_title || `${data.title} | Cẩm nang Minh Khai BVTV`,
        data.meta_description || data.excerpt.slice(0, 300),
        data.is_published ? 1 : 0,
        nowIsoSql(),
        id,
      ]
    );
    const article = await db.queryOne('SELECT * FROM articles WHERE id = ?', [id]);
    await logAudit({ req, action: 'UPDATE_ARTICLE', entityType: 'article', entityId: String(id), details: { slug } });
    return res.json({ article });
  } catch (err) {
    return next(err);
  }

}

async function deleteArticle(req, res, next) {
  try {
    const id = Number(req.params.id);
    const db = getDb();
    await db.query('DELETE FROM articles WHERE id = ?', [id]);
    await logAudit({ req, action: 'DELETE_ARTICLE', entityType: 'article', entityId: String(id) });
    return res.json({ message: 'Đã xóa bài viết.' });
  } catch (err) {
    return next(err);
  }

}

module.exports = {
  getArticles,
  createArticle,
  updateArticle,
  deleteArticle
};
