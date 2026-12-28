'use strict';

function normalizeVietnamese(str) {
  if (!str) return '';
  return String(str)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function slugify(str) {
  return normalizeVietnamese(str)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

function normalizePhone(phone) {
  if (!phone) return '';
  const digits = String(phone).replace(/[^\d+]/g, '');
  if (digits.startsWith('+84')) {
    return `0${digits.slice(3)}`;
  }
  if (digits.startsWith('84') && digits.length >= 11) {
    return `0${digits.slice(2)}`;
  }
  return digits.replace(/\D/g, '');
}

function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(str) {
  return escapeHtml(str);
}

function formatVnd(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return '0đ';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num))}đ`;
}

function safeJsonParse(raw, fallback) {
  if (raw === null || raw === undefined) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function nowIsoSql() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

function sanitizeImageUrl(url) {
  if (!url) return '';
  const trimmed = String(url).trim();
  if (/^\/assets\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(trimmed)) {
    if (trimmed.includes('..')) return '';
    return trimmed;
  }
  if (/^\.\/assets\/images\/[a-zA-Z0-9/_-]+\.(jpg|jpeg|png|webp|svg)$/i.test(trimmed)) {
    if (trimmed.includes('..')) return '';
    return trimmed.slice(1);
  }
  if (/^https:\/\/[a-zA-Z0-9.-]+\//i.test(trimmed)) {
    return trimmed;
  }
  return '';
}

function sanitizeArticleHtml(html) {
  if (!html) return '';
  return String(html)
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<(iframe|object|embed|form|input|button|textarea|select|meta|link|base)[\s\S]*?>/gi, '')
    .replace(/<\/(iframe|object|embed|form|textarea|select)>/gi, '')
    .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/(href|src)\s*=\s*(['"])\s*javascript:[^'"]*\2/gi, '$1="#"');
}

module.exports = {
  normalizeVietnamese,
  slugify,
  normalizePhone,
  escapeHtml,
  escapeXml,
  formatVnd,
  safeJsonParse,
  nowIsoSql,
  sanitizeImageUrl,
  sanitizeArticleHtml,
};
