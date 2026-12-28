'use strict';

const { getDb } = require('../db');
const { normalizeVietnamese, safeJsonParse } = require('../utils/text');

async function getFilterMetadata({ cropSlug = '', pestSlug = '', categorySlug = '' } = {}) {
  const db = getDb();
  const categories = await db.query(
    `SELECT c.id, c.slug, c.name, c.description, c.icon, c.sort_order,
            COUNT(DISTINCT CASE WHEN p.is_active = 1 THEN p.id END) AS product_count
     FROM categories c
     LEFT JOIN products p ON p.category_id = c.id
     WHERE c.is_active = 1
     GROUP BY c.id, c.slug, c.name, c.description, c.icon, c.sort_order
     ORDER BY c.sort_order ASC, c.id ASC`
  );

  const crops = await db.query(
    `SELECT cr.id, cr.slug, cr.name, cr.sort_order,
            COUNT(DISTINCT CASE WHEN p.is_active = 1 THEN p.id END) AS product_count
     FROM crops cr
     LEFT JOIN product_crops pc ON pc.crop_id = cr.id
     LEFT JOIN products p ON p.id = pc.product_id
     GROUP BY cr.id, cr.slug, cr.name, cr.sort_order
     ORDER BY cr.sort_order ASC, cr.id ASC`
  );

  const ingredientConditions = ['p.is_active = 1'];
  const ingredientParams = [];
  if (cropSlug) {
    ingredientConditions.push(
      'EXISTS (SELECT 1 FROM product_crops pc JOIN crops cr ON cr.id = pc.crop_id WHERE pc.product_id = p.id AND cr.slug = ?)'
    );
    ingredientParams.push(cropSlug);
  }
  if (pestSlug) {
    ingredientConditions.push(
      'EXISTS (SELECT 1 FROM product_pests pp JOIN pests pe ON pe.id = pp.pest_id WHERE pp.product_id = p.id AND pe.slug = ?)'
    );
    ingredientParams.push(pestSlug);
  }
  if (categorySlug) {
    ingredientConditions.push(
      'EXISTS (SELECT 1 FROM categories c WHERE c.id = p.category_id AND c.slug = ?)'
    );
    ingredientParams.push(categorySlug);
  }
  const activeIngredients = await db.query(
    `SELECT DISTINCT p.active_ingredient
     FROM products p
     WHERE ${ingredientConditions.join(' AND ')}
     ORDER BY p.active_ingredient ASC`,
    ingredientParams
  );

  let pests;
  if (cropSlug) {
    pests = await db.query(
      `SELECT pe.id, pe.slug, pe.name, pe.pest_type, pe.sort_order,
              COUNT(DISTINCT p.id) AS product_count
       FROM pests pe
       JOIN product_pests pp ON pp.pest_id = pe.id
       JOIN products p ON p.id = pp.product_id AND p.is_active = 1
       JOIN product_crops pc ON pc.product_id = p.id
       JOIN crops cr ON cr.id = pc.crop_id AND cr.slug = ?
       GROUP BY pe.id, pe.slug, pe.name, pe.pest_type, pe.sort_order
       ORDER BY pe.sort_order ASC, pe.name ASC`,
      [cropSlug]
    );
  } else {
    pests = await db.query(
      `SELECT pe.id, pe.slug, pe.name, pe.pest_type, pe.sort_order,
              COUNT(DISTINCT CASE WHEN p.is_active = 1 THEN p.id END) AS product_count
       FROM pests pe
       LEFT JOIN product_pests pp ON pp.pest_id = pe.id
       LEFT JOIN products p ON p.id = pp.product_id
       GROUP BY pe.id, pe.slug, pe.name, pe.pest_type, pe.sort_order
       HAVING product_count > 0
       ORDER BY pe.sort_order ASC, pe.name ASC`
    );
  }

  // If pest or crop chosen, compute matching category counts for step 3
  if (cropSlug || pestSlug) {
    const conds = ['p.is_active = 1'];
    const params = [];
    if (cropSlug) {
      conds.push('EXISTS (SELECT 1 FROM product_crops pc JOIN crops cr ON cr.id = pc.crop_id WHERE pc.product_id = p.id AND cr.slug = ?)');
      params.push(cropSlug);
    }
    if (pestSlug) {
      conds.push('EXISTS (SELECT 1 FROM product_pests pp JOIN pests pe ON pe.id = pp.pest_id WHERE pp.product_id = p.id AND pe.slug = ?)');
      params.push(pestSlug);
    }
    const counts = await db.query(
      `SELECT c.slug, COUNT(DISTINCT p.id) AS cnt
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id AND ${conds.join(' AND ')}
       WHERE c.is_active = 1
       GROUP BY c.slug`,
      params
    );
    const countMap = Object.fromEntries(counts.map((r) => [r.slug, Number(r.cnt || 0)]));
    for (const cat of categories) {
      cat.filtered_count = countMap[cat.slug] || 0;
    }
  } else {
    for (const cat of categories) {
      cat.filtered_count = Number(cat.product_count || 0);
    }
  }

  return {
    categories: categories.map((c) => ({ ...c, product_count: Number(c.product_count || 0), filtered_count: Number(c.filtered_count || 0) })),
    crops: crops.map((c) => ({ ...c, product_count: Number(c.product_count || 0) })),
    pests: pests.map((p) => ({ ...p, product_count: Number(p.product_count || 0) })),
    active_ingredients: activeIngredients.map((row) => row.active_ingredient),
    selected: { crop: cropSlug, pest: pestSlug, category: categorySlug },
  };
}

async function hydrateProducts(rows, { includeInactiveVariants = false } = {}) {
  if (!rows || rows.length === 0) return [];
  const db = getDb();
  const ids = rows.map((r) => r.id);
  const placeholders = ids.map(() => '?').join(',');

  const variantsSql = includeInactiveVariants
    ? `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) ORDER BY is_default DESC, sort_order ASC, price ASC`
    : `SELECT * FROM product_variants WHERE product_id IN (${placeholders}) AND is_active = 1 ORDER BY is_default DESC, sort_order ASC, price ASC`;
  const [variants, cropLinks, pestLinks, dosages] = await Promise.all([
    db.query(variantsSql, ids),
    db.query(
      `SELECT pc.product_id, cr.id, cr.slug, cr.name
       FROM product_crops pc JOIN crops cr ON cr.id = pc.crop_id
       WHERE pc.product_id IN (${placeholders}) ORDER BY cr.sort_order ASC`,
      ids
    ),
    db.query(
      `SELECT pp.product_id, pe.id, pe.slug, pe.name, pe.pest_type
       FROM product_pests pp JOIN pests pe ON pe.id = pp.pest_id
       WHERE pp.product_id IN (${placeholders}) ORDER BY pe.sort_order ASC`,
      ids
    ),
    db.query(
      `SELECT * FROM dosage_guides WHERE product_id IN (${placeholders}) ORDER BY sort_order ASC, id ASC`,
      ids
    ),
  ]);

  const byProd = (arr) => {
    const map = new Map();
    for (const item of arr) {
      if (!map.has(item.product_id)) map.set(item.product_id, []);
      map.get(item.product_id).push(item);
    }
    return map;
  };

  const varMap = byProd(variants);
  const cropMap = byProd(cropLinks);
  const pestMap = byProd(pestLinks);
  const dosageMap = byProd(dosages);

  return rows.map((r) => {
    const prodVariants = (varMap.get(r.id) || []).map((v) => ({
      ...v,
      price: Number(v.price),
      original_price: v.original_price !== null && v.original_price !== undefined ? Number(v.original_price) : null,
      stock_qty: Number(v.stock_qty),
      min_wholesale_qty: Number(v.min_wholesale_qty),
      is_default: Boolean(v.is_default),
      is_active: Boolean(v.is_active),
    }));
    const defaultVariant = prodVariants.find((v) => v.is_default) || prodVariants[0] || null;
    const minPrice = prodVariants.length ? Math.min(...prodVariants.map((v) => v.price)) : 0;
    const totalStock = prodVariants.reduce((sum, v) => sum + v.stock_qty, 0);

    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      short_code: r.short_code,
      concentration: r.concentration,
      category_id: r.category_id,
      category_slug: r.category_slug,
      category_name: r.category_name,
      active_ingredient: r.active_ingredient,
      formulation: r.formulation,
      action_group: r.action_group,
      mode_of_action: r.mode_of_action,
      reg_number: r.reg_number,
      safety_band: r.safety_band,
      safety_label: r.safety_label,
      package_style: r.package_style,
      primary_color: r.primary_color,
      secondary_color: r.secondary_color,
      cap_color: r.cap_color,
      image_url: r.image_url || `/assets/images/${r.slug}.svg`,
      summary: r.summary,
      highlights: safeJsonParse(r.highlights_json, []),
      mixing_note: r.mixing_note,
      weather_note: r.weather_note,
      ppe_note: r.ppe_note,
      storage_note: r.storage_note,
      warning_text: r.warning_text,
      dosage_per_16l: Number(r.dosage_per_16l || 0),
      dosage_unit: r.dosage_unit || 'ml',
      phi_days: Number(r.phi_days || 0),
      phi_label: r.phi_label || '7 ngày',
      is_featured: Boolean(r.is_featured),
      is_new: Boolean(r.is_new),
      is_active: Boolean(r.is_active),
      meta_title: r.meta_title,
      meta_description: r.meta_description,
      created_at: r.created_at,
      updated_at: r.updated_at,
      default_variant: defaultVariant,
      min_price: minPrice,
      total_stock: totalStock,
      variants: prodVariants,
      crops: (cropMap.get(r.id) || []).map((c) => ({ id: c.id, slug: c.slug, name: c.name })),
      pests: (pestMap.get(r.id) || []).map((pe) => ({ id: pe.id, slug: pe.slug, name: pe.name, pest_type: pe.pest_type })),
      dosage_guides: dosageMap.get(r.id) || [],
    };
  });
}

async function listProducts({
  category = '',
  crop = '',
  pest = '',
  q = '',
  sort = 'default',
  activeIngredient = '',
  featured = null,
  page = 1,
  limit = 12,
  includeInactive = false,
} = {}) {
  const db = getDb();
  const conds = [];
  const params = [];

  if (!includeInactive) conds.push('p.is_active = 1');
  if (category && category !== 'all') {
    conds.push('c.slug = ?');
    params.push(category);
  }
  if (activeIngredient) {
    conds.push('LOWER(p.active_ingredient) LIKE LOWER(?)');
    params.push(`%${activeIngredient}%`);
  }
  if (crop && crop !== 'all') {
    conds.push('EXISTS (SELECT 1 FROM product_crops pc JOIN crops cr ON cr.id = pc.crop_id WHERE pc.product_id = p.id AND cr.slug = ?)');
    params.push(crop);
  }
  if (pest && pest !== 'all') {
    conds.push('EXISTS (SELECT 1 FROM product_pests pp JOIN pests pe ON pe.id = pp.pest_id WHERE pp.product_id = p.id AND pe.slug = ?)');
    params.push(pest);
  }
  if (featured === true) conds.push('p.is_featured = 1');

  const whereClause = conds.length ? `WHERE ${conds.join(' AND ')}` : '';
  const rows = await db.query(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     ${whereClause}
     ORDER BY p.is_featured DESC, p.id ASC`,
    params
  );

  let hydrated = await hydrateProducts(rows, { includeInactiveVariants: includeInactive });

  // Accent-insensitive Vietnamese search across name, active ingredient, SKU, pests, crops, summary
  const normQ = normalizeVietnamese(q);
  if (normQ) {
    hydrated = hydrated.filter((p) => {
      const haystack = normalizeVietnamese(
        [
          p.name,
          p.active_ingredient,
          p.category_name,
          p.action_group,
          p.reg_number,
          p.summary,
          ...p.variants.map((v) => `${v.sku} ${v.label}`),
          ...p.crops.map((cr) => cr.name),
          ...p.pests.map((pe) => pe.name),
        ].join(' ')
      );
      return haystack.includes(normQ);
    });
  }

  // Sort
  if (sort === 'price_asc') {
    hydrated.sort((a, b) => (a.default_variant?.price || a.min_price) - (b.default_variant?.price || b.min_price));
  } else if (sort === 'price_desc') {
    hydrated.sort((a, b) => (b.default_variant?.price || b.min_price) - (a.default_variant?.price || a.min_price));
  } else if (sort === 'name_asc') {
    hydrated.sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  } else if (sort === 'newest') {
    hydrated.sort((a, b) => Number(b.is_new) - Number(a.is_new) || b.id - a.id);
  } else if (sort === 'dosage_asc') {
    hydrated.sort((a, b) => a.dosage_per_16l - b.dosage_per_16l);
  }

  const total = hydrated.length;
  const safeLimit = Math.max(1, Math.min(100, Number(limit) || 12));
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.max(1, Math.min(totalPages, Number(page) || 1));
  const start = (safePage - 1) * safeLimit;
  const items = hydrated.slice(start, start + safeLimit);

  return {
    items,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
}

async function getProductBySlug(slug, { includeInactive = false } = {}) {
  const db = getDb();
  const cond = includeInactive ? 'p.slug = ?' : 'p.slug = ? AND p.is_active = 1';
  const row = await db.queryOne(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE ${cond}`,
    [slug]
  );
  if (!row) return null;
  const [product] = await hydrateProducts([row], { includeInactiveVariants: includeInactive });

  const relatedRows = await db.query(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1 AND p.id != ?
     ORDER BY CASE WHEN p.category_id = ? THEN 0 ELSE 1 END, p.is_featured DESC, p.id ASC
     LIMIT 3`,
    [row.id, row.category_id]
  );
  product.related = await hydrateProducts(relatedRows);
  return product;
}

async function getProductsBySlugs(slugs) {
  if (!Array.isArray(slugs) || slugs.length === 0) return [];
  const clean = slugs.map((s) => String(s).trim()).filter(Boolean).slice(0, 3);
  if (!clean.length) return [];
  const db = getDb();
  const placeholders = clean.map(() => '?').join(',');
  const rows = await db.query(
    `SELECT p.*, c.slug AS category_slug, c.name AS category_name
     FROM products p
     JOIN categories c ON c.id = p.category_id
     WHERE p.is_active = 1 AND p.slug IN (${placeholders})`,
    clean
  );
  return hydrateProducts(rows);
}

module.exports = {
  getFilterMetadata,
  listProducts,
  getProductBySlug,
  getProductsBySlugs,
  hydrateProducts,
};
