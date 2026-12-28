# HƯỚNG DẪN VẬN HÀNH — WEBSITE BẢO VỆ THỰC VẬT MINH KHAI

Tài liệu ngắn gọn dành cho quản trị viên không chuyên về lập trình.

---

## 1. Cách bật Website & Cơ sở dữ liệu

### Cách A — Chạy ngay trên máy Windows (không cần cài thêm MySQL)
Hệ thống đã cấu hình sẵn chế độ cơ sở dữ liệu tích hợp (`SQLite`) cùng toàn bộ dữ liệu mẫu:
1. Mở thư mục `E:\minhkhai`.
2. Nhấp đúp file **`start.bat`**.
3. Chờ màn hình đen hiện dòng `Minh Khai BVTV listening at http://127.0.0.1:3000`.
4. Mở trình duyệt:
   - Trang bán hàng: `http://localhost:3000`
   - Trang quản trị: `http://localhost:3000/admin`
5. Muốn tắt server: bấm `Ctrl + C` hoặc đóng cửa sổ `start.bat`.

### Cách B — Chạy với MySQL 8.0 (khuyến nghị khi đưa lên máy chủ thật / VPS)
1. Cài đặt **MySQL 8.0** (hoặc XAMPP / Laragon / chạy bằng Docker với file `docker-compose.yml`: `docker compose up -d`).
2. Tạo database trống tên `minhkhai_bvtv` (chuẩn mã hóa `utf8mb4_unicode_ci`).
3. Mở file `.env` (sao chép từ `.env.example`), đổi các dòng sau:
   ```env
   NODE_ENV=production
   DB_CLIENT=mysql
   DB_HOST=127.0.0.1
   DB_PORT=3306
   DB_NAME=minhkhai_bvtv
   DB_USER=ten_user_mysql
   DB_PASSWORD=mat_khau_mysql_manh
   COOKIE_SECURE=true
   SITE_URL=https://baovethucvatminhkhai.com
   ```
   *(Lưu ý: Nếu chạy trên máy cục bộ không có HTTPS `https://`, đặt `COOKIE_SECURE=false` để đăng nhập Admin hoạt động.)*
4. Mở Terminal trong `E:\minhkhai` và chạy lần lượt:
   ```cmd
   npm.cmd run db:migrate
   npm.cmd run db:seed
   npm.cmd start
   ```

---

## 2. Tài khoản Quản trị mẫu (Quan trọng!)

Truy cập `/admin` và đăng nhập bằng tài khoản khởi tạo:
- **Tên đăng nhập:** `admin`
- **Mật khẩu mặc định:** `MinhKhai@2026!ChangeMe`

> **Lưu ý bảo mật bắt buộc:** Ngay sau lần đăng nhập đầu tiên, bấm nút **Đổi mật khẩu** ở góc trên bên phải trang Quản trị (đặt mật khẩu tối thiểu 8 ký tự gồm cả chữ và số). Hệ thống sẽ hiện banner nhắc nhở cho đến khi bạn đổi xong mật khẩu mặc định.

---

## 3. Cách thêm sản phẩm, sửa giá/tồn kho và đổi ảnh thật

1. Đăng nhập vào **`/admin`** → chọn tab **Sản phẩm & Tồn kho**.
2. **Thêm sản phẩm mới:** Bấm **+ Thêm sản phẩm mới** → điền tên thuốc, hoạt chất, nhóm sản phẩm, liều pha bình 16L, thời gian cách ly (PHI), cảnh báo an toàn → bấm **Tạo sản phẩm**.
3. **Đổi ảnh thật:**
   - Cách dễ nhất: trong cửa sổ Thêm/Sửa sản phẩm, bấm **Choose File** ngay cạnh ô *Đường dẫn ảnh sản phẩm* và chọn ảnh **JPG, PNG hoặc WebP** (tối đa 3MB). Ảnh sẽ tự tải lên thư mục `assets/images/uploads/`.
   - Cách thủ công: chép ảnh vào `E:\minhkhai\assets\images\` và điền đường dẫn `/assets/images/ten-file.jpg`. Nếu ảnh bị xóa/thiếu file, website sẽ tự hiển thị ảnh dự phòng an toàn mà không bị lỗi vỡ hình.
4. **Sửa quy cách / giá VNĐ / tồn kho:** Bấm nút **Quy cách** bên cạnh sản phẩm để chỉnh trực tiếp giá bán, số lượng tồn kho hoặc thêm quy cách mới (chai, gói, can, thùng).
5. **Xử lý đơn hàng & báo giá sỉ:** Mở tab **Đơn hàng** hoặc **Báo giá sỉ**, chọn trạng thái mới (`Đã xác nhận`, `Đang giao hàng`, `Hoàn tất`, `Đã hủy`...) và bấm **Lưu**. *(Lưu ý: Khi hủy đơn hàng, hệ thống tự động cộng trả lại số lượng tồn kho.)*
6. **Xuất báo cáo Excel:** Bấm **Xuất CSV Tồn kho / Đơn hàng / Báo giá sỉ** ở tab Tổng quan — file xuất ra có sẵn chuẩn UTF-8 BOM mở tiếng Việt đẹp trên Microsoft Excel.

---

## 4. Cách sao lưu & khôi phục cơ sở dữ liệu

### Sao lưu (nên thực hiện mỗi ngày hoặc trước khi sửa lớn)
- **Trên Windows:** Nhấp đúp file **`backup-db.bat`** (hoặc chạy `npm.cmd run db:backup`).
- File sao lưu sẽ được lưu tự động trong thư mục `E:\minhkhai\backups\`.

### Khôi phục khi gặp sự cố
1. Tắt server đang chạy (`Ctrl + C`).
2. Kéo thả file sao lưu trong `backups\` vào biểu tượng **`restore-db.bat`**, **hoặc** chạy lệnh:
   ```cmd
   npm.cmd run db:restore -- backups\ten-file-sao-luu.sqlite
   ```
   *(Với MySQL, chạy cùng lệnh trên với file `.sql` tương ứng.)*
3. Bật lại server bằng **`start.bat`**.

---

## 5. Kiểm tra hệ thống sau khi cập nhật
Bất cứ khi nào chỉnh sửa dữ liệu hoặc nâng cấp, bạn có thể chạy lệnh kiểm tra tự động:
```cmd
npm.cmd test
```
Lệnh này tự kiểm tra cấu trúc DB MySQL, mọi link/ảnh (không lỗi 404), đặt hàng/tồn kho, báo giá sỉ, phân quyền admin, tải ảnh an toàn và xuất CSV.
