# Hình ảnh

| Thư mục / file | Nội dung |
|---|---|
| `sprites/{kuro,yuki}-{idle,work,tea,think}.webp/.png` | Sprite chibi theo tư thế (nền trong suốt, cao 256 px) |
| `sprites/{kuro,yuki}-icon.webp/.png` | Icon vuông 160×160 cho HUD và cửa sổ chi tiết |
| `kuro.svg`, `yuki.svg` | Tranh vector dự phòng, chỉ dùng khi không tải được sprite |
| `favicon.svg` | Biểu tượng tab |

## Sprite v2 (đang dùng)

| Thư mục / file | Nội dung |
|---|---|
| `sprites-v2/frames/{kuro,yuki}/` | Khung gốc 360×512 RGBA, mỏ neo (180, 496): 10 biểu cảm, `idle-breath-1..4`, `walk-1..12` |
| `sprites-v2/atlas/{kuro,yuki}.webp/.png` | Atlas nửa kích thước (7 cột × 4 hàng, ô 180×256) nạp bởi trang; tạo bằng `tools/pack-sprites.py` |
| `sprites-v2/atlas/{kuro,yuki}@2x.webp` | Atlas đủ kích thước (7 × 4 ô 360×512), chỉ nạp khi người dùng phóng to; cùng do `tools/pack-sprites.py` tạo |
| `sprites-v2/manifest.json` | Mô tả khung, mỏ neo, thông số bước đi |
| `sprites-v2/rig/`, `walk-v1-rejected/` | Rig và dáng đi cũ (bị loại), giữ để tham khảo; dáng đi mới do `tools/walk/` tạo |

Tư thế v1 bên dưới chỉ còn là dự phòng khi atlas v2 không tải được (và icon HUD vẫn lấy từ `sprites/*-icon`).

## Cách thay bằng ảnh riêng

1. Ghi đè file cùng tên trong `sprites/` (cả `.webp` và `.png`; trang thử `.webp` trước, lỗi thì dùng `.png`).
2. Giữ nền trong suốt, cắt sát nhân vật, chân (hoặc chân ghế) chạm đáy ảnh và dùng cùng tỉ lệ vẽ ở mọi tư thế để nhân vật không đổi kích cỡ khi đổi tư thế.
3. Chỉnh `displayH` (chiều cao hiển thị, mặc định 100 px ≈ 1,5 ô sàn) trong `js/config.js` nếu cần.

Tạo bản tối ưu từ PNG gốc (ví dụ bằng Pillow): thu nhỏ còn khoảng 256 px chiều cao rồi lưu `webp` (quality ~85, method 6) và `png` (optimize).
