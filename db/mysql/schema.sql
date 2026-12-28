-- ==============================================================================
-- Minh Khai BVTV — MySQL 8.0+ Production Schema
-- Charset: utf8mb4 / utf8mb4_unicode_ci | Engine: InnoDB
-- Domain: baovethucvatminhkhai.com
-- ==============================================================================

SET NAMES utf8mb4;
SET time_zone = '+07:00';

CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(64) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS categories (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(300) NOT NULL DEFAULT '',
  icon VARCHAR(60) NOT NULL DEFAULT 'layers',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_categories_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS crops (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(80) NOT NULL,
  name VARCHAR(120) NOT NULL,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_crops_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS pests (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(100) NOT NULL,
  name VARCHAR(140) NOT NULL,
  pest_type VARCHAR(40) NOT NULL DEFAULT 'general',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_pests_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS products (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(140) NOT NULL,
  name VARCHAR(180) NOT NULL,
  short_code VARCHAR(40) NOT NULL DEFAULT '',
  concentration VARCHAR(60) NOT NULL DEFAULT '',
  category_id INT UNSIGNED NOT NULL,
  active_ingredient VARCHAR(255) NOT NULL,
  formulation VARCHAR(180) NOT NULL DEFAULT '',
  action_group VARCHAR(140) NOT NULL DEFAULT '',
  mode_of_action VARCHAR(255) NOT NULL DEFAULT '',
  reg_number VARCHAR(100) NOT NULL DEFAULT '',
  safety_band VARCHAR(20) NOT NULL DEFAULT '#16A34A',
  safety_label VARCHAR(120) NOT NULL DEFAULT 'Nhóm độc GHS 5 (Xanh lá)',
  package_style VARCHAR(40) NOT NULL DEFAULT 'bottle-cyl',
  primary_color VARCHAR(20) NOT NULL DEFAULT '#14452F',
  secondary_color VARCHAR(20) NOT NULL DEFAULT '#2F6F4E',
  cap_color VARCHAR(20) NOT NULL DEFAULT '#D97706',
  image_url VARCHAR(255) NOT NULL DEFAULT '',
  summary TEXT NOT NULL,
  highlights_json JSON NOT NULL,
  mixing_note TEXT NOT NULL,
  weather_note TEXT NOT NULL,
  ppe_note TEXT NOT NULL,
  storage_note TEXT NOT NULL,
  warning_text TEXT NOT NULL,
  dosage_per_16l DECIMAL(10,2) NOT NULL DEFAULT 0,
  dosage_unit VARCHAR(20) NOT NULL DEFAULT 'ml',
  phi_days INT NOT NULL DEFAULT 0,
  phi_label VARCHAR(80) NOT NULL DEFAULT '7 ngày',
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  is_new TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  meta_title VARCHAR(200) NOT NULL DEFAULT '',
  meta_description VARCHAR(320) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_products_slug (slug),
  KEY idx_products_category (category_id),
  KEY idx_products_active_featured (is_active, is_featured),
  CONSTRAINT fk_products_category FOREIGN KEY (category_id) REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_variants (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  sku VARCHAR(80) NOT NULL,
  label VARCHAR(120) NOT NULL,
  volume_label VARCHAR(60) NOT NULL DEFAULT '',
  pack_size VARCHAR(120) NOT NULL DEFAULT '',
  price BIGINT UNSIGNED NOT NULL,
  original_price BIGINT UNSIGNED DEFAULT NULL,
  stock_qty INT NOT NULL DEFAULT 0,
  min_wholesale_qty INT NOT NULL DEFAULT 10,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_variants_sku (sku),
  KEY idx_variants_product (product_id),
  KEY idx_variants_price (price),
  CONSTRAINT fk_variants_product FOREIGN KEY (product_id) REFERENCES products(id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_crops (
  product_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (product_id, crop_id),
  KEY idx_pc_crop (crop_id),
  CONSTRAINT fk_pc_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_pc_crop FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS product_pests (
  product_id INT UNSIGNED NOT NULL,
  pest_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (product_id, pest_id),
  KEY idx_pp_pest (pest_id),
  CONSTRAINT fk_pp_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_pp_pest FOREIGN KEY (pest_id) REFERENCES pests(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS dosage_guides (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  product_id INT UNSIGNED NOT NULL,
  crop_id INT UNSIGNED DEFAULT NULL,
  pest_id INT UNSIGNED DEFAULT NULL,
  crop_label VARCHAR(140) NOT NULL,
  pest_label VARCHAR(200) NOT NULL,
  dosage_per_ha VARCHAR(160) NOT NULL,
  dosage_per_16l VARCHAR(80) NOT NULL DEFAULT '',
  water_volume VARCHAR(120) NOT NULL DEFAULT '',
  timing TEXT NOT NULL,
  phi_label VARCHAR(80) NOT NULL DEFAULT '',
  safety_note VARCHAR(255) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_dosage_product (product_id),
  CONSTRAINT fk_dosage_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
  CONSTRAINT fk_dosage_crop FOREIGN KEY (crop_id) REFERENCES crops(id) ON DELETE SET NULL,
  CONSTRAINT fk_dosage_pest FOREIGN KEY (pest_id) REFERENCES pests(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS articles (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  slug VARCHAR(160) NOT NULL,
  title VARCHAR(220) NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Kỹ thuật canh tác',
  excerpt VARCHAR(400) NOT NULL,
  content_html MEDIUMTEXT NOT NULL,
  cover_image VARCHAR(255) NOT NULL DEFAULT '',
  author_name VARCHAR(120) NOT NULL DEFAULT 'Phòng Kỹ thuật Minh Khai',
  read_time_min INT UNSIGNED NOT NULL DEFAULT 5,
  related_crop VARCHAR(80) NOT NULL DEFAULT '',
  related_category_slug VARCHAR(80) NOT NULL DEFAULT '',
  meta_title VARCHAR(200) NOT NULL DEFAULT '',
  meta_description VARCHAR(320) NOT NULL DEFAULT '',
  is_published TINYINT(1) NOT NULL DEFAULT 1,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_articles_slug (slug),
  KEY idx_articles_pub (is_published, published_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wholesale_quotes (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  quote_code VARCHAR(40) NOT NULL,
  contact_name VARCHAR(140) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(160) NOT NULL DEFAULT '',
  store_name VARCHAR(180) NOT NULL DEFAULT '',
  region VARCHAR(100) NOT NULL,
  product_id INT UNSIGNED DEFAULT NULL,
  product_name VARCHAR(180) NOT NULL DEFAULT '',
  variant_label VARCHAR(120) NOT NULL DEFAULT '',
  estimated_qty VARCHAR(120) NOT NULL DEFAULT '',
  notes TEXT NOT NULL,
  status ENUM('new', 'quoted', 'completed', 'cancelled') NOT NULL DEFAULT 'new',
  quoted_amount BIGINT UNSIGNED DEFAULT NULL,
  admin_note TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_quotes_code (quote_code),
  KEY idx_quotes_status (status),
  KEY idx_quotes_phone (phone),
  CONSTRAINT fk_quotes_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS orders (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_code VARCHAR(40) NOT NULL,
  customer_name VARCHAR(140) NOT NULL,
  phone VARCHAR(30) NOT NULL,
  email VARCHAR(160) NOT NULL DEFAULT '',
  province VARCHAR(100) NOT NULL,
  address VARCHAR(280) NOT NULL,
  note TEXT NOT NULL,
  subtotal BIGINT UNSIGNED NOT NULL,
  discount_rate DECIMAL(5,2) NOT NULL DEFAULT 0,
  discount_amount BIGINT UNSIGNED NOT NULL DEFAULT 0,
  shipping_fee BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_amount BIGINT UNSIGNED NOT NULL,
  payment_method VARCHAR(40) NOT NULL DEFAULT 'cod',
  status ENUM('pending', 'confirmed', 'shipping', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  admin_note TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_orders_code (order_code),
  KEY idx_orders_phone (phone),
  KEY idx_orders_status (status),
  KEY idx_orders_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_items (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  order_id INT UNSIGNED NOT NULL,
  product_id INT UNSIGNED DEFAULT NULL,
  variant_id INT UNSIGNED DEFAULT NULL,
  product_slug VARCHAR(140) NOT NULL,
  product_name VARCHAR(180) NOT NULL,
  variant_label VARCHAR(120) NOT NULL,
  sku VARCHAR(80) NOT NULL,
  unit_price BIGINT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL,
  line_total BIGINT UNSIGNED NOT NULL,
  KEY idx_oi_order (order_id),
  CONSTRAINT fk_oi_order FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  CONSTRAINT fk_oi_product FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL,
  CONSTRAINT fk_oi_variant FOREIGN KEY (variant_id) REFERENCES product_variants(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS users (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(64) NOT NULL,
  email VARCHAR(160) NOT NULL,
  full_name VARCHAR(140) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('admin', 'staff') NOT NULL DEFAULT 'staff',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  must_change_password TINYINT(1) NOT NULL DEFAULT 0,
  last_login_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_users_username (username),
  UNIQUE KEY uq_users_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS sessions (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  token_hash CHAR(64) NOT NULL,
  user_id INT UNSIGNED NOT NULL,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  expires_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_sessions_token (token_hash),
  KEY idx_sessions_user (user_id),
  KEY idx_sessions_expires (expires_at),
  CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  username VARCHAR(64) NOT NULL DEFAULT 'system',
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(60) NOT NULL,
  entity_id VARCHAR(80) NOT NULL DEFAULT '',
  details_json JSON DEFAULT NULL,
  ip_address VARCHAR(64) NOT NULL DEFAULT '',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_entity (entity_type, entity_id),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
