# PROJECT STATE — BẢO VỆ THỰC VẬT MINH KHAI

- **Dự án:** Website thương mại điện tử production Công ty CP Thương mại Bảo Vệ Thực Vật Minh Khai (`baovethucvatminhkhai.com`)
- **Thư mục làm việc:** `E:\minhkhai`
- **Kiến trúc:** Node.js + Express + MySQL 8.0+ (`DB_CLIENT=mysql` chuẩn production, kèm `docker-compose.yml` và `db/mysql/schema.sql`/`seed.sql`) + SQLite cục bộ (`DB_CLIENT=sqlite`, Node 24 `node:sqlite`) dùng chung schema 16 bảng chuẩn hóa.
- **Bảng màu (`DESIGN.md`):** Nền `#FFFFFF`/`#F8F9F7`, xanh rừng `#14452F`, nhấn cam `#D97706`, chữ `#1E293B`, `tabular-nums`, icon Lucide đóng gói cục bộ (`public/vendor/lucide.min.js`).

## Nhật ký mốc hoàn thành
- [x] **Mốc 1 — Hạ tầng, package & tài nguyên ảnh:** Khởi tạo cấu trúc backend/frontend/scripts, cài đặt dependencies (`express`, `mysql2`, `zod`, `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `dotenv`, `multer`, `compression`, `lucide`), tạo 14 ảnh packshot SVG + 5 ảnh bìa cẩm nang SVG + 1 ảnh macro lúa thật (`assets/images/articles/article-rice-ipm.jpg`, `hero-rice.jpg`) + `fallback-product.svg`.
- [x] **Mốc 2 — Cơ sở dữ liệu & Seed dữ liệu thật:** Thiết kế đầy đủ schema MySQL (`db/mysql/schema.sql`, migrations `001`/`002`, `seed.sql`), SQLite mirror (`server/db/sqlite-schema.js`), migration & seed thành công 4 nhóm thuốc, 5 cây trồng, 30 dịch hại, 14 sản phẩm BVTV với 30+ biến thể SKU/giá VNĐ/tồn kho, bảng liều lượng, 6 bài viết Cẩm nang, tài khoản admin băm `scrypt`, 3 báo giá sỉ & 1 đơn mẫu.
- [ ] **Mốc 3 — Backend Express API, Auth, Bảo mật & SEO SSR** *(đang triển khai)*
- [ ] **Mốc 4 — Frontend Storefront, Bộ lọc theo cây trồng/dịch hại/nhóm sản phẩm/hoạt chất, So sánh nhanh, Giỏ hàng, Tra cứu đơn, Báo giá sỉ, Cẩm nang & Admin Panel**
- [ ] **Mốc 5 — Automated Tests, Browser Verification & Tự sửa lỗi**
- [ ] **Mốc 6 — Hướng dẫn vận hành & Bàn giao**
