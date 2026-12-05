# Ảnh nhân vật

| File        | Nhân vật                  |
|-------------|---------------------------|
| `kuro.svg`  | Kuro-chan (クロ~ちゃん)   |
| `yuki.svg`  | Yuki (雪ーちゃん)         |
| `favicon.svg` | Biểu tượng tab          |

Đây là tranh chibi gốc, vẽ bằng SVG (viewBox `0 0 120 160`, bàn chân ở y ≈ 156, nhìn thẳng).

## Cách thay bằng ảnh riêng

1. Đặt ảnh mới vào thư mục này (PNG/WebP/GIF/SVG, nền trong suốt, chân chạm đáy, tỉ lệ ~3:4).
2. Sửa `image`, `size`, `anchor` của nhân vật trong `js/config.js`:

```js
kuro: { name: 'Kuro-chan', image: 'assets/ten-file-moi.png', size: [80, 107], anchor: [0.5, 0.97], color: '#ff4da6' }
```

3. Tải lại trang. Không cần build.

Nếu giữ định dạng SVG, trang sẽ nhúng trực tiếp SVG nên các class sau được hoạt hình hóa:

- `.eye` – chớp mắt (và nhắm lim dim khi ngồi nghỉ)
- `.leg-l`, `.leg-r`, `.arm-l`, `.arm-r` – vung chân/tay khi đi bộ

Ảnh raster chỉ có hiệu ứng nhún nhẹ, đi bộ lắc lư, bóng đổ, `zzz` và tách trà (do trang vẽ chồng lên).
