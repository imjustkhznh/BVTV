'use strict';

const { z } = require('zod');

const vnPhoneRegex = /^(0|\+?84)[0-9\s.-]{8,13}$/;

const optionalEmail = z
  .string()
  .trim()
  .max(160)
  .refine((v) => v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), 'Địa chỉ email không hợp lệ.')
  .optional()
  .default('');

const createOrderSchema = z.object({
  customer_name: z.string().trim().min(2, 'Vui lòng nhập họ và tên (tối thiểu 2 ký tự).').max(140),
  phone: z.string().trim().regex(vnPhoneRegex, 'Số điện thoại Việt Nam không hợp lệ (VD: 0988376325).'),
  email: optionalEmail,
  province: z.string().trim().min(2, 'Vui lòng chọn hoặc nhập tỉnh/thành phố.').max(100),
  address: z.string().trim().min(6, 'Vui lòng nhập địa chỉ giao hàng chi tiết.').max(280),
  note: z.string().trim().max(600).optional().default(''),
  payment_method: z.enum(['cod', 'bank_transfer']).optional().default('cod'),
  items: z
    .array(
      z.object({
        variant_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(500),
      })
    )
    .min(1, 'Giỏ hàng đang trống.')
    .max(50),
});

const orderPreviewSchema = z.object({
  items: z
    .array(
      z.object({
        variant_id: z.coerce.number().int().positive(),
        quantity: z.coerce.number().int().min(1).max(500),
      })
    )
    .max(50),
});

const createQuoteSchema = z.object({
  contact_name: z.string().trim().min(2, 'Vui lòng nhập họ và tên người liên hệ.').max(140),
  phone: z.string().trim().regex(vnPhoneRegex, 'Số điện thoại / Zalo không hợp lệ (VD: 0988376325).'),
  email: optionalEmail,
  store_name: z.string().trim().max(180).optional().default(''),
  region: z.string().trim().min(2, 'Vui lòng chọn khu vực phân phối.').max(100),
  product_id: z.coerce.number().int().positive().nullable().optional(),
  product_name: z.string().trim().max(180).optional().default(''),
  variant_label: z.string().trim().max(120).optional().default(''),
  estimated_qty: z.string().trim().max(120).optional().default(''),
  notes: z.string().trim().max(1000).optional().default(''),
});

const loginSchema = z.object({
  username: z.string().trim().min(2, 'Vui lòng nhập tên đăng nhập.').max(64),
  password: z.string().min(1, 'Vui lòng nhập mật khẩu.').max(200),
});

const changePasswordSchema = z.object({
  current_password: z.string().min(1, 'Vui lòng nhập mật khẩu hiện tại.').max(200),
  new_password: z
    .string()
    .min(8, 'Mật khẩu mới tối thiểu 8 ký tự.')
    .max(200)
    .refine((v) => /[A-Za-z]/.test(v) && /\d/.test(v), 'Mật khẩu mới cần có cả chữ và số.'),
});

const productUpsertSchema = z.object({
  name: z.string().trim().min(2, 'Tên sản phẩm tối thiểu 2 ký tự.').max(180),
  slug: z.string().trim().max(140).optional().default(''),
  short_code: z.string().trim().max(40).optional().default(''),
  concentration: z.string().trim().max(60).optional().default(''),
  category_id: z.coerce.number().int().positive('Vui lòng chọn nhóm sản phẩm.'),
  active_ingredient: z.string().trim().min(2, 'Vui lòng nhập hoạt chất.').max(255),
  formulation: z.string().trim().max(180).optional().default(''),
  action_group: z.string().trim().max(140).optional().default(''),
  mode_of_action: z.string().trim().max(255).optional().default(''),
  reg_number: z.string().trim().max(100).optional().default(''),
  safety_band: z.string().trim().regex(/^#[0-9A-Fa-f]{6}$/).optional().default('#16A34A'),
  safety_label: z.string().trim().max(120).optional().default('Nhóm độc GHS 5 (Xanh lá)'),
  package_style: z.enum(['bottle-cyl', 'bottle-handle', 'pouch-foil', 'box-sachet']).optional().default('bottle-cyl'),
  image_url: z.string().trim().max(255).optional().default(''),
  summary: z.string().trim().min(10, 'Mô tả sản phẩm tối thiểu 10 ký tự.').max(2000),
  highlights: z.array(z.string().trim().min(1).max(300)).optional().default([]),
  mixing_note: z.string().trim().max(1000).optional().default(''),
  weather_note: z.string().trim().max(1000).optional().default(''),
  ppe_note: z.string().trim().max(1000).optional().default(''),
  storage_note: z.string().trim().max(1000).optional().default(''),
  warning_text: z.string().trim().max(1000).optional().default(''),
  dosage_per_16l: z.coerce.number().min(0).max(5000).optional().default(0),
  dosage_unit: z.string().trim().max(20).optional().default('ml'),
  phi_days: z.coerce.number().int().min(0).max(365).optional().default(0),
  phi_label: z.string().trim().max(80).optional().default('7 ngày'),
  is_featured: z.coerce.boolean().optional().default(false),
  is_new: z.coerce.boolean().optional().default(false),
  is_active: z.coerce.boolean().optional().default(true),
  crop_ids: z.array(z.coerce.number().int().positive()).optional(),
  pest_ids: z.array(z.coerce.number().int().positive()).optional(),
  meta_title: z.string().trim().max(200).optional().default(''),
  meta_description: z.string().trim().max(320).optional().default(''),
});

const variantUpsertSchema = z.object({
  sku: z.string().trim().min(2, 'Vui lòng nhập SKU.').max(80),
  label: z.string().trim().min(2, 'Vui lòng nhập tên quy cách.').max(120),
  volume_label: z.string().trim().max(60).optional().default(''),
  pack_size: z.string().trim().max(120).optional().default(''),
  price: z.coerce.number().int().positive('Giá bán phải lớn hơn 0 VNĐ.').max(500000000),
  original_price: z.union([z.coerce.number().int().positive().max(500000000), z.null(), z.literal('')]).optional(),
  stock_qty: z.coerce.number().int().min(0, 'Tồn kho không được âm.').max(1000000),
  min_wholesale_qty: z.coerce.number().int().min(1).max(10000).optional().default(10),
  is_default: z.coerce.boolean().optional().default(false),
  is_active: z.coerce.boolean().optional().default(true),
});

const dosageUpsertSchema = z.object({
  crop_label: z.string().trim().min(2).max(140),
  pest_label: z.string().trim().min(2).max(200),
  dosage_per_ha: z.string().trim().min(1).max(160),
  dosage_per_16l: z.string().trim().max(80).optional().default(''),
  water_volume: z.string().trim().max(120).optional().default(''),
  timing: z.string().trim().min(2).max(500),
  phi_label: z.string().trim().max(80).optional().default(''),
  safety_note: z.string().trim().max(255).optional().default(''),
});

const orderStatusSchema = z.object({
  status: z.enum(['pending', 'confirmed', 'shipping', 'completed', 'cancelled']),
  admin_note: z.string().trim().max(1000).optional().default(''),
});

const quoteUpdateSchema = z.object({
  status: z.enum(['new', 'quoted', 'completed', 'cancelled']),
  quoted_amount: z.union([z.coerce.number().int().min(0).max(50000000000), z.null(), z.literal('')]).optional(),
  admin_note: z.string().trim().max(1000).optional().default(''),
});

const articleUpsertSchema = z.object({
  title: z.string().trim().min(5).max(220),
  slug: z.string().trim().max(160).optional().default(''),
  category: z.string().trim().min(2).max(80).optional().default('Kỹ thuật canh tác'),
  excerpt: z.string().trim().min(10).max(400),
  content_html: z.string().trim().min(20).max(50000),
  cover_image: z.string().trim().max(255).optional().default(''),
  author_name: z.string().trim().max(120).optional().default('Phòng Kỹ thuật Minh Khai'),
  read_time_min: z.coerce.number().int().min(1).max(60).optional().default(5),
  related_crop: z.string().trim().max(80).optional().default(''),
  related_category_slug: z.string().trim().max(80).optional().default(''),
  meta_title: z.string().trim().max(200).optional().default(''),
  meta_description: z.string().trim().max(320).optional().default(''),
  is_published: z.coerce.boolean().optional().default(true),
});

module.exports = {
  createOrderSchema,
  orderPreviewSchema,
  createQuoteSchema,
  loginSchema,
  changePasswordSchema,
  productUpsertSchema,
  variantUpsertSchema,
  dosageUpsertSchema,
  orderStatusSchema,
  quoteUpdateSchema,
  articleUpsertSchema,
};
