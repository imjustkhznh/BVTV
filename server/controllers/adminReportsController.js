'use strict';

const { getDb } = require('../db');
const { logAudit } = require('../services/audit');
const { buildCsv } = require('../utils/csv');

async function exportCsv(req, res, next) {
  try {
    const db = getDb();
    const type = req.params.type;
    let csv = '';
    let filename = '';

    if (type === 'orders') {
      const rows = await db.query('SELECT * FROM orders ORDER BY id DESC');
      csv = buildCsv(
        [
          { label: 'Mã đơn hàng', key: 'order_code' },
          { label: 'Khách hàng', key: 'customer_name' },
          { label: 'Điện thoại', key: 'phone' },
          { label: 'Email', key: 'email' },
          { label: 'Tỉnh/Thành', key: 'province' },
          { label: 'Địa chỉ', key: 'address' },
          { label: 'Tạm tính (VNĐ)', key: 'subtotal' },
          { label: 'Chiết khấu (%)', key: 'discount_rate' },
          { label: 'Tiền giảm (VNĐ)', key: 'discount_amount' },
          { label: 'Phí ship (VNĐ)', key: 'shipping_fee' },
          { label: 'Tổng cộng (VNĐ)', key: 'total_amount' },
          { label: 'Thanh toán', key: 'payment_method' },
          { label: 'Trạng thái', key: 'status' },
          { label: 'Ghi chú khách', key: 'note' },
          { label: 'Ghi chú nội bộ', key: 'admin_note' },
          { label: 'Ngày tạo', key: 'created_at' },
        ],
        rows
      );
      filename = `minhkhai-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'quotes') {
      const rows = await db.query('SELECT * FROM wholesale_quotes ORDER BY id DESC');
      csv = buildCsv(
        [
          { label: 'Mã báo giá', key: 'quote_code' },
          { label: 'Người liên hệ', key: 'contact_name' },
          { label: 'Điện thoại / Zalo', key: 'phone' },
          { label: 'Email', key: 'email' },
          { label: 'Cửa hàng / HTX', key: 'store_name' },
          { label: 'Khu vực', key: 'region' },
          { label: 'Sản phẩm', key: 'product_name' },
          { label: 'Quy cách', key: 'variant_label' },
          { label: 'Số lượng dự kiến', key: 'estimated_qty' },
          { label: 'Trạng thái', key: 'status' },
          { label: 'Giá báo (VNĐ)', key: 'quoted_amount' },
          { label: 'Ghi chú khách', key: 'notes' },
          { label: 'Ghi chú nội bộ', key: 'admin_note' },
          { label: 'Ngày tạo', key: 'created_at' },
        ],
        rows
      );
      filename = `minhkhai-quotes-${new Date().toISOString().slice(0, 10)}.csv`;
    } else if (type === 'products') {
      const rows = await db.query(
        `SELECT p.name, p.active_ingredient, p.action_group, p.reg_number, p.phi_label, c.name AS category_name,
                v.sku, v.label AS variant_label, v.pack_size, v.price, v.original_price, v.stock_qty, v.is_active
         FROM product_variants v
         JOIN products p ON p.id = v.product_id
         JOIN categories c ON c.id = p.category_id
         ORDER BY p.id ASC, v.sort_order ASC`
      );
      csv = buildCsv(
        [
          { label: 'SKU', key: 'sku' },
          { label: 'Tên sản phẩm', key: 'name' },
          { label: 'Nhóm sản phẩm', key: 'category_name' },
          { label: 'Hoạt chất', key: 'active_ingredient' },
          { label: 'Nhóm tác dụng', key: 'action_group' },
          { label: 'Số đăng ký', key: 'reg_number' },
          { label: 'Quy cách', key: 'variant_label' },
          { label: 'Đóng thùng', key: 'pack_size' },
          { label: 'Giá bán (VNĐ)', key: 'price' },
          { label: 'Giá niêm yết (VNĐ)', key: 'original_price' },
          { label: 'Tồn kho', key: 'stock_qty' },
          { label: 'Thời gian cách ly', key: 'phi_label' },
          { label: 'Đang bán', value: (r) => (r.is_active ? 'Có' : 'Không') },
        ],
        rows
      );
      filename = `minhkhai-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    } else {
      return res.status(400).json({ error: 'Loại báo cáo không hợp lệ (orders | quotes | products).' });
    }

    await logAudit({
      req,
      action: 'EXPORT_CSV',
      entityType: 'report',
      entityId: type,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(csv);
  } catch (err) {
    return next(err);
  }

}

module.exports = {
  exportCsv
};
