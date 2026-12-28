'use strict';

const express = require('express');
const config = require('../config/env');
const { getDb } = require('../db');
const { COMPANY } = require('../db/seed-data');
const { getProductBySlug } = require('../models/Product');
const { escapeXml } = require('../utils/text');

const router = express.Router();

router.get('/robots.txt', (req, res) => {
  const txt = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/admin',
    `Sitemap: ${config.siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
  res.type('text/plain; charset=utf-8').send(txt);
});

router.get('/sitemap.xml', async (req, res, next) => {
  try {
    const db = getDb();
    const [products, articles] = await Promise.all([
      db.query('SELECT slug, updated_at FROM products WHERE is_active = 1 ORDER BY id ASC'),
      db.query('SELECT slug, updated_at FROM articles WHERE is_published = 1 ORDER BY published_at DESC'),
    ]);

    const today = new Date().toISOString().slice(0, 10);
    const urls = [
      { loc: `${config.siteUrl}/`, lastmod: today, priority: '1.0' },
      { loc: `${config.siteUrl}/san-pham`, lastmod: today, priority: '0.9' },
      { loc: `${config.siteUrl}/cam-nang`, lastmod: today, priority: '0.8' },
      { loc: `${config.siteUrl}/bao-gia-si`, lastmod: today, priority: '0.8' },
      { loc: `${config.siteUrl}/tra-cuu-don-hang`, lastmod: today, priority: '0.6' },
      { loc: `${config.siteUrl}/gioi-thieu-dai-ly`, lastmod: today, priority: '0.7' },
    ];
    for (const p of products) {
      urls.push({
        loc: `${config.siteUrl}/san-pham/${encodeURIComponent(p.slug)}`,
        lastmod: String(p.updated_at || today).slice(0, 10),
        priority: '0.8',
      });
    }
    for (const a of articles) {
      urls.push({
        loc: `${config.siteUrl}/cam-nang/${encodeURIComponent(a.slug)}`,
        lastmod: String(a.updated_at || today).slice(0, 10),
        priority: '0.7',
      });
    }

    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
      .map(
        (u) =>
          `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${escapeXml(u.lastmod)}</lastmod>\n    <priority>${u.priority}</priority>\n  </url>`
      )
      .join('\n')}\n</urlset>\n`;

    res.type('application/xml; charset=utf-8').send(xml);
  } catch (err) {
    next(err);
  }
});

async function resolvePageSeo(reqPath) {
  const siteUrl = config.siteUrl;
  const base = {
    title: 'Minh Khai BVTV — Giải pháp Bảo vệ Thực vật & Vật tư Nông nghiệp',
    description:
      'Công ty Cổ phần Thương mại Bảo Vệ Thực Vật Minh Khai (baovethucvatminhkhai.com) — Phân phối thuốc trừ sâu, trừ bệnh, trừ cỏ và phân bón lá chính hãng, giá minh bạch VNĐ.',
    canonical: `${siteUrl}${reqPath === '/' ? '' : reqPath}`,
    ogImage: `${siteUrl}/assets/images/hero-rice.jpg`,
    ogType: 'website',
    robots: 'index,follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: COMPANY.fullName,
      url: siteUrl,
      telephone: COMPANY.hotlineRaw,
      email: COMPANY.email,
      address: {
        '@type': 'PostalAddress',
        streetAddress: COMPANY.headquarters,
        addressCountry: 'VN',
      },
    },
  };

  if (reqPath.startsWith('/admin')) {
    return { ...base, title: 'Quản trị hệ thống — Minh Khai BVTV', robots: 'noindex,nofollow' };
  }
  if (reqPath === '/san-pham') {
    return {
      ...base,
      title: 'Danh mục thuốc BVTV & Phân bón lá — Minh Khai BVTV',
      description: 'Lọc 3 bước theo cây trồng, sâu bệnh và nhóm sản phẩm. Giá bán VNĐ minh bạch, đủ quy cách chai/gói/thùng và bảng liều lượng chuẩn.',
    };
  }
  if (reqPath.startsWith('/san-pham/')) {
    const slug = reqPath.replace('/san-pham/', '').split('/')[0];
    const prod = await getProductBySlug(slug);
    if (prod) {
      const defVar = prod.default_variant || prod.variants[0];
      return {
        ...base,
        title: prod.meta_title || `${prod.name} — Minh Khai BVTV`,
        description: prod.meta_description || prod.summary,
        ogImage: `${siteUrl}${prod.image_url}`,
        ogType: 'product',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: prod.name,
          description: prod.summary,
          sku: defVar ? defVar.sku : prod.slug,
          image: `${siteUrl}${prod.image_url}`,
          brand: { '@type': 'Brand', name: COMPANY.shortName },
          offers: defVar
            ? {
                '@type': 'Offer',
                priceCurrency: 'VND',
                price: String(defVar.price),
                availability: defVar.stock_qty > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
                url: `${siteUrl}/san-pham/${prod.slug}`,
              }
            : undefined,
        },
      };
    }
  }
  if (reqPath === '/cam-nang') {
    return {
      ...base,
      title: 'Cẩm nang canh tác & Khuyến cáo an toàn BVTV — Minh Khai',
      description: 'Hướng dẫn quản lý dịch hại theo nguyên tắc 4 Đúng, đọc nhãn GHS, lịch phun phòng vụ Đông Xuân và xoay vòng hoạt chất IRAC/FRAC.',
    };
  }
  if (reqPath.startsWith('/cam-nang/')) {
    const slug = reqPath.replace('/cam-nang/', '').split('/')[0];
    const db = getDb();
    const art = await db.queryOne('SELECT * FROM articles WHERE slug = ? AND is_published = 1', [slug]);
    if (art) {
      return {
        ...base,
        title: art.meta_title || `${art.title} | Minh Khai BVTV`,
        description: art.meta_description || art.excerpt,
        ogImage: `${siteUrl}${art.cover_image}`,
        ogType: 'article',
        jsonLd: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: art.title,
          description: art.excerpt,
          image: `${siteUrl}${art.cover_image}`,
          author: { '@type': 'Person', name: art.author_name },
          publisher: { '@type': 'Organization', name: COMPANY.fullName },
          datePublished: art.published_at,
        },
      };
    }
  }
  if (reqPath === '/bao-gia-si') {
    return {
      ...base,
      title: 'Yêu cầu báo giá sỉ đại lý — Minh Khai BVTV',
      description: 'Gửi yêu cầu báo giá thùng/đại lý vật tư nông nghiệp, chiết khấu theo sản lượng, hỗ trợ giao hàng từ 3 kho Hà Nội, Đắk Lắk và Cần Thơ.',
    };
  }
  if (reqPath === '/gio-hang') {
    return { ...base, title: 'Giỏ hàng & Đặt hàng — Minh Khai BVTV', robots: 'noindex,follow' };
  }
  if (reqPath === '/tra-cuu-don-hang') {
    return { ...base, title: 'Tra cứu đơn hàng — Minh Khai BVTV', description: 'Kiểm tra trạng thái đơn hàng bằng mã đơn và số điện thoại đặt hàng.' };
  }
  if (reqPath === '/gioi-thieu-dai-ly') {
    return {
      ...base,
      title: 'Giới thiệu doanh nghiệp & Hệ thống kho vận — Minh Khai BVTV',
      description: 'Công ty CP Thương mại BVTV Minh Khai (MST 0102850285) — đối tác cung ứng chiến lược và hệ thống đại lý toàn quốc.',
    };
  }
  return base;
}

module.exports = { router, resolvePageSeo };
