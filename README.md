# Bảo Vệ Thực Vật Minh Khai

Website thương mại điện tử Node.js/Express cho baovethucvatminhkhai.com. Storefront và quản trị dùng EJS SSR; JSON API hiện hữu tiếp tục phục vụ tương tác phía trình duyệt.

## Kiến trúc

```text
server/
├── controllers/       # Điều phối trang SSR và nghiệp vụ theo request
├── db/                # Adapter SQLite/MySQL, schema và seed
├── middleware/        # Xác thực, RBAC, giới hạn request, xử lý lỗi
├── models/            # Product, Category, Crop, Pest, Inventory, Order, QuoteRequest, User
├── routes/            # webRoutes, adminRoutes và JSON API
└── views/             # EJS layouts, partials và trang SSR

public/                # CSS/JS phía trình duyệt
assets/images/         # Ảnh sản phẩm và ảnh dự phòng
db/mysql/              # Schema/migration MySQL tương thích
```

`server/db/index.js` cung cấp cùng giao diện query có tham số cho SQLite và MySQL. SQLite dùng `node:sqlite`; MySQL dùng `mysql2`. Giá lưu theo đơn vị VND nguyên, tồn kho nằm trên từng quy cách (`product_variants.stock_qty`).

## Chạy local

Node.js 22 trở lên:

```powershell
npm.cmd install
npm.cmd run dev
```

Đặt `DB_CLIENT=sqlite` và `SQLITE_PATH=./data/minhkhai.sqlite` trong cấu hình local để chạy không cần database server. Ảnh cục bộ được phục vụ từ `./assets/images/`.

## Dữ liệu và kiểm thử

- Migration dùng `CREATE TABLE/INDEX IF NOT EXISTS` và bảng `schema_migrations`; schema SQLite và MySQL duy trì cùng tên bảng/cột.
- Seed chỉ chạy khi database chưa có dữ liệu catalog, đơn hàng, báo giá hoặc tài khoản; nếu phát hiện bản ghi thì dừng mà không cập nhật/xóa dữ liệu.
- Không chạy `npm.cmd run db:seed` trên database vận hành. Không dùng lệnh `db:reset` với dữ liệu cần giữ.
- `npm.cmd test` dùng `data/test-verify.sqlite` riêng, kiểm tra SSR, 14 sản phẩm/31 quy cách, lọc 3 bước, đơn hàng, báo giá, RBAC và thao tác ẩn dữ liệu.

## Lưu ý nội dung BVTV

Giá VND và bảng liều dùng trên trang chi tiết/checkout được ghi rõ là **tạm tính, tham khảo và chưa xác minh nhãn chính thức**. Nội dung không thay thế nhãn thuốc đã đăng ký hoặc hướng dẫn của cán bộ chuyên môn.
