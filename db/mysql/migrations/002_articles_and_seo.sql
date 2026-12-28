-- Migration 002: Farming handbook & safety articles with SEO metadata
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
