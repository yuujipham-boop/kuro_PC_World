# Hình ảnh

| Thư mục / file | Nội dung |
|---|---|
| `sprites/{kuro,yuki}-{idle,work,tea,think}.webp/.png` | Sprite chibi theo tư thế (nền trong suốt, cao 256 px) |
| `sprites/{kuro,yuki}-icon.webp/.png` | Icon vuông 160×160 cho HUD và cửa sổ chi tiết |
| `kuro.svg`, `yuki.svg` | Tranh vector dự phòng, chỉ dùng khi không tải được sprite |
| `favicon.svg` | Biểu tượng tab |

## Ánh xạ trạng thái → sprite

- `working` → `*-work`
- `thinking` → `*-think`
- `idle` / quá 6 giờ / đang ở góc trà → `*-tea` (Kuro có ghế đẩu sẵn trong ảnh; Yuki ngồi trên ghế đệm trong cảnh)
- `done` → `*-idle`
- đang đi → `*-idle` với hiệu ứng nhún bước, lật ngang theo hướng đi

## Cách thay bằng ảnh riêng

1. Ghi đè file cùng tên trong `sprites/` (cả `.webp` và `.png`; trang thử `.webp` trước, lỗi thì dùng `.png`).
2. Giữ nền trong suốt, cắt sát nhân vật, chân (hoặc chân ghế) chạm đáy ảnh và dùng cùng tỉ lệ vẽ ở mọi tư thế để nhân vật không đổi kích cỡ khi đổi tư thế.
3. Chỉnh `displayH` (chiều cao hiển thị, mặc định 100 px ≈ 1,5 ô sàn) trong `js/config.js` nếu cần.

Tạo bản tối ưu từ PNG gốc (ví dụ bằng Pillow): thu nhỏ còn khoảng 256 px chiều cao rồi lưu `webp` (quality ~85, method 6) và `png` (optimize).
