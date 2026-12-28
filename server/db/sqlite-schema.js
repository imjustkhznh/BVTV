'use strict';

/**
 * SQLite schema mirroring db/mysql/schema.sql 1:1 for zero-setup local dev & automated tests.
 * Uses identical table names, column names, constraints, foreign keys, and indexes.
 */
const SQLITE_MIGRATIONS = [
  {
    version: '001',
    name: 'initial_schema',
    sql: `
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        icon TEXT NOT NULL DEFAULT 'layers',
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS crops (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS pests (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        pest_type TEXT NOT NULL DEFAULT 'general',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        short_code TEXT NOT NULL DEFAULT '',
        concentration TEXT NOT NULL DEFAULT '',
        category_id INTEGER NOT NULL,
        active_ingredient TEXT NOT NULL,
        formulation TEXT NOT NULL DEFAULT '',
        action_group TEXT NOT NULL DEFAULT '',
        mode_of_action TEXT NOT NULL DEFAULT '',
        reg_number TEXT NOT NULL DEFAULT '',
        safety_band TEXT NOT NULL DEFAULT '#16A34A',
        safety_label TEXT NOT NULL DEFAULT 'Nhóm độc GHS 5 (Xanh lá)',
        package_style TEXT NOT NULL DEFAULT 'bottle-cyl',
        primary_color TEXT NOT NULL DEFAULT '#14452F',
        secondary_color TEXT NOT NULL DEFAULT '#2F6F4E',
        cap_color TEXT NOT NULL DEFAULT '#D97706',
        image_url TEXT NOT NULL DEFAULT '',
        summary TEXT NOT NULL,
        highlights_json TEXT NOT NULL DEFAULT '[]',
        mixing_note TEXT NOT NULL DEFAULT '',
        weather_note TEXT NOT NULL DEFAULT '',
        ppe_note TEXT NOT NULL DEFAULT '',
        storage_note TEXT NOT NULL DEFAULT '',
        warning_text TEXT NOT NULL DEFAULT '',
        dosage_per_16l REAL NOT NULL DEFAULT 0,
        dosage_unit TEXT NOT NULL DEFAULT 'ml',
        phi_days INTEGER NOT NULL DEFAULT 0,
        phi_label TEXT NOT NULL DEFAULT '7 ngày',
        is_featured INTEGER NOT NULL DEFAULT 0,
        is_new INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        meta_title TEXT NOT NULL DEFAULT '',
        meta_description TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
      );
      CREATE INDEX IF NOT EXISTS idx_products_category ON products(category_id);
      CREATE INDEX IF NOT EXISTS idx_products_active_featured ON products(is_active, is_featured);

      CREATE TABLE IF NOT EXISTS product_variants (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        sku TEXT NOT NULL UNIQUE,
        label TEXT NOT NULL,
        volume_label TEXT NOT NULL DEFAULT '',
        pack_size TEXT NOT NULL DEFAULT '',
        price INTEGER NOT NULL,
        original_price INTEGER DEFAULT NULL,
        stock_qty INTEGER NOT NULL DEFAULT 0,
        min_wholesale_qty INTEGER NOT NULL DEFAULT 10,
        is_default INTEGER NOT NULL DEFAULT 0,
        is_active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_variants_product ON product_variants(product_id);
      CREATE INDEX IF NOT EXISTS idx_variants_price ON product_variants(price);

      CREATE TABLE IF NOT EXISTS product_crops (
        product_id INTEGER NOT NULL,
        crop_id INTEGER NOT NULL,
        PRIMARY KEY (product_id, crop_id),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_pc_crop ON product_crops(crop_id);

      CREATE TABLE IF NOT EXISTS product_pests (
        product_id INTEGER NOT NULL,
        pest_id INTEGER NOT NULL,
        PRIMARY KEY (product_id, pest_id),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (pest_id) REFERENCES pests(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_pp_pest ON product_pests(pest_id);

      CREATE TABLE IF NOT EXISTS dosage_guides (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        product_id INTEGER NOT NULL,
        crop_id INTEGER DEFAULT NULL,
        pest_id INTEGER DEFAULT NULL,
        crop_label TEXT NOT NULL,
        pest_label TEXT NOT NULL,
        dosage_per_ha TEXT NOT NULL,
        dosage_per_16l TEXT NOT NULL DEFAULT '',
        water_volume TEXT NOT NULL DEFAULT '',
        timing TEXT NOT NULL,
        phi_label TEXT NOT NULL DEFAULT '',
        safety_note TEXT NOT NULL DEFAULT '',
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
        FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL,
        FOREIGN KEY (pest_id) REFERENCES pests(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_dosage_product ON dosage_guides(product_id);

      CREATE TABLE IF NOT EXISTS wholesale_quotes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        quote_code TEXT NOT NULL UNIQUE,
        contact_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        store_name TEXT NOT NULL DEFAULT '',
        region TEXT NOT NULL,
        product_id INTEGER DEFAULT NULL,
        product_name TEXT NOT NULL DEFAULT '',
        variant_label TEXT NOT NULL DEFAULT '',
        estimated_qty TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'quoted', 'completed', 'cancelled')),
        quoted_amount INTEGER DEFAULT NULL,
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_quotes_status ON wholesale_quotes(status);
      CREATE INDEX IF NOT EXISTS idx_quotes_phone ON wholesale_quotes(phone);

      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_code TEXT NOT NULL UNIQUE,
        customer_name TEXT NOT NULL,
        phone TEXT NOT NULL,
        email TEXT NOT NULL DEFAULT '',
        province TEXT NOT NULL,
        address TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        subtotal INTEGER NOT NULL,
        discount_rate REAL NOT NULL DEFAULT 0,
        discount_amount INTEGER NOT NULL DEFAULT 0,
        shipping_fee INTEGER NOT NULL DEFAULT 0,
        total_amount INTEGER NOT NULL,
        payment_method TEXT NOT NULL DEFAULT 'cod',
        status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'shipping', 'completed', 'cancelled')),
        admin_note TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
      CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
      CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);

      CREATE TABLE IF NOT EXISTS order_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        order_id INTEGER NOT NULL,
        product_id INTEGER DEFAULT NULL,
        variant_id INTEGER DEFAULT NULL,
        product_slug TEXT NOT NULL,
        product_name TEXT NOT NULL,
        variant_label TEXT NOT NULL,
        sku TEXT NOT NULL,
        unit_price INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        line_total INTEGER NOT NULL,
        FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
        FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
        FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_oi_order ON order_items(order_id);

      CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        username TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        full_name TEXT NOT NULL,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
        is_active INTEGER NOT NULL DEFAULT 1,
        must_change_password INTEGER NOT NULL DEFAULT 0,
        last_login_at TEXT DEFAULT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );

      CREATE TABLE IF NOT EXISTS sessions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        token_hash TEXT NOT NULL UNIQUE,
        user_id INTEGER NOT NULL,
        ip_address TEXT NOT NULL DEFAULT '',
        user_agent TEXT NOT NULL DEFAULT '',
        expires_at TEXT NOT NULL,
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

      CREATE TABLE IF NOT EXISTS audit_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER DEFAULT NULL,
        username TEXT NOT NULL DEFAULT 'system',
        action TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL DEFAULT '',
        details_json TEXT DEFAULT NULL,
        ip_address TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      );
      CREATE INDEX IF NOT EXISTS idx_audit_entity ON audit_logs(entity_type, entity_id);
      CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
    `,
  },
  {
    version: '002',
    name: 'articles_and_seo',
    sql: `
      CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        slug TEXT NOT NULL UNIQUE,
        title TEXT NOT NULL,
        category TEXT NOT NULL DEFAULT 'Kỹ thuật canh tác',
        excerpt TEXT NOT NULL,
        content_html TEXT NOT NULL,
        cover_image TEXT NOT NULL DEFAULT '',
        author_name TEXT NOT NULL DEFAULT 'Phòng Kỹ thuật Minh Khai',
        read_time_min INTEGER NOT NULL DEFAULT 5,
        related_crop TEXT NOT NULL DEFAULT '',
        related_category_slug TEXT NOT NULL DEFAULT '',
        meta_title TEXT NOT NULL DEFAULT '',
        meta_description TEXT NOT NULL DEFAULT '',
        is_published INTEGER NOT NULL DEFAULT 1,
        published_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );
      CREATE INDEX IF NOT EXISTS idx_articles_pub ON articles(is_published, published_at);
    `,
  },
];

module.exports = { SQLITE_MIGRATIONS };
