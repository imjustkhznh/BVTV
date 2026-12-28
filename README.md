# Minh Khai BVTV — Web Demo (baovethucvatminhkhai.com)

Bản web demo Light Mode cho **Công ty Cổ phần Thương mại Bảo Vệ Thực Vật Minh Khai** (`MKPC.,CORP`).

## Cấu trúc thư mục

```text
E:\minhkhai\
├── index.html                    # Entry HTML, cấu hình Tailwind CSS CDN, Google Fonts & Lucide Icons
├── styles\
│   └── main.css                  # Design tokens, họa tiết nền sáng, accessibility & reduced-motion
└── src\
    ├── app.js                    # Bộ điều phối SPA (Hash Router & vòng đời 4 màn hình)
    ├── utils\
    │   └── helpers.js            # Thoát HTML, chuẩn hóa tìm kiếm tiếng Việt không dấu, toast, aria-live
    ├── data\
    │   ├── company.js            # Thông tin pháp lý (MST 0102850285), Hotline, Zalo, kho vận, đối tác
    │   └── products.js           # 12 sản phẩm mẫu (thuốc trừ sâu, trừ bệnh, trừ cỏ, phân bón lá)
    ├── components\
    │   ├── PackagingSvg.js       # Trình dựng SVG bao bì/nhãn sản phẩm theo 4 quy cách chuẩn BVTV
    │   ├── ProductCard.js        # Card sản phẩm tái sử dụng
    │   ├── Header.js             # Header sticky + Menu di động
    │   └── Footer.js             # Footer thương hiệu (#0F3D2E)
    └── views\
        ├── HomeView.js           # Màn hình 1: Trang chủ
        ├── CatalogView.js        # Màn hình 2: Danh mục sản phẩm (lọc JS thật + đồng bộ URL)
        ├── ProductDetailView.js  # Màn hình 3: Chi tiết sản phẩm (bảng liều lượng, máy tính pha bình, ghi chú)
        └── AboutContactView.js   # Màn hình 4: Giới thiệu, đối tác & Form đăng ký đại lý
```

## Hướng mở rộng & Nối Backend

1. **Thay dữ liệu tĩnh bằng API**: Chuyển `window.MK.PRODUCTS` trong `src/data/products.js` sang hàm `fetch('/api/products')` trong `src/app.js` trước khi gọi `renderRoute()`.
2. **Form đăng ký đại lý**: Gắn endpoint `POST /api/dealers/register` trong sự kiện submit của `src/views/AboutContactView.js`.
3. **Xem nhanh tại chỗ**: Mở trực tiếp [index.html](./index.html) trên trình duyệt hoặc chạy qua bất kỳ máy chủ tĩnh nào (VS Code Live Server, Nginx, Vercel, Netlify).
