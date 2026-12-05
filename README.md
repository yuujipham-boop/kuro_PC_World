# Kuro PC World

> *Where the dream come true*

Trang web tĩnh phong cách isometric (2.5D, kiểu Habbo / cozy shop) về cửa hàng máy tính **Kuro PC**, nơi hai nhân vật chibi đang sống:

- **Kuro-chan (クロ~ちゃん)** – nhân viên cửa hàng, cô em gái tsundere, tông màu đen/hồng neon.
- **Yuki (雪ーちゃん)** – đạo diễn MV, tông màu tuyết / xanh lam nhạt.

Không có backend, không cần build: chỉ HTML + CSS + JS thuần, chạy trên GitHub Pages.

- Trang web: <https://yuujipham-boop.github.io/kuro_PC_World/>
- Mỗi ~15 giây trang tự tải lại `status.json` (kèm tham số chống cache) và cho nhân vật đi bộ đến khu vực tương ứng.

## Các khu vực trong cửa hàng

| zone      | Tên hiển thị    | Có gì                                                    |
|-----------|-----------------|----------------------------------------------------------|
| `repair`  | Bàn sửa chữa    | Bàn kỹ thuật, PC đang mở thùng, dụng cụ, kệ linh kiện     |
| `sales`   | Quầy bán hàng   | Quầy thu ngân, kệ PC / laptop                             |
| `studio`  | Studio MV       | Bàn dựng nhạc/MV, 2 màn hình, tai nghe, đèn softbox        |
| `office`  | Văn phòng       | Bàn giấy tờ, bảng kế hoạch, tủ sách                        |
| `cafe`    | Góc trà         | Bàn trà, ghế, xe trà – nơi nhân vật ngồi nghỉ              |

Zone không hợp lệ (ví dụ `"moon"`) sẽ **tự động rơi về `office`**.

## Cấu trúc `status.json`

```json
{
  "updated_at": "2026-12-05T18:40:00+07:00",
  "agents": {
    "kuro": {"name": "Kuro-chan", "state": "working", "zone": "office", "task": "Dựng Kuro PC World", "updated_at": "2026-12-05T18:40:00+07:00"},
    "yuki": {"name": "Yuki", "state": "idle", "zone": "cafe", "task": "Đang uống trà", "updated_at": "2026-12-05T18:40:00+07:00"}
  },
  "log": [{"at": "2026-12-05T18:40:00+07:00", "agent": "kuro", "text": "Mở cửa Kuro PC World"}]
}
```

| Trường                     | Ý nghĩa |
|----------------------------|---------|
| `updated_at` (gốc)         | Lần cập nhật gần nhất của cả file (ISO 8601, nên dùng `+07:00`). |
| `agents.<id>`              | `id` hiện hỗ trợ: `kuro`, `yuki` (các id khác bị bỏ qua khi vẽ). |
| `agents.<id>.name`         | Tên hiển thị. |
| `agents.<id>.state`        | `working` · `idle` · `thinking` · `done` (giá trị lạ được coi là `idle`). |
| `agents.<id>.zone`         | `repair` · `sales` · `studio` · `office` · `cafe` (lạ => `office`). |
| `agents.<id>.task`         | Nội dung hiện trong bong bóng thoại và bảng trạng thái. |
| `agents.<id>.updated_at`   | Thời điểm agent cập nhật (ISO 8601). Dùng để tính "cập nhật X phút trước" và độ cũ. |
| `log[]`                    | `{at, agent, text}` – nhật ký hoạt động. Trang hiển thị tối đa 20 dòng mới nhất, mới nhất ở trên. |

### Quy tắc hiển thị

- `state = idle` **hoặc** `updated_at` của agent cũ hơn **6 giờ** → nhân vật đi về **góc trà**, ngồi uống trà, có hiệu ứng hơi nóng và `zzz` (bong bóng thoại đổi thành "Zzz…" nếu do quá hạn).
- Các trạng thái khác → nhân vật đi bộ (tìm đường tránh đồ đạc) đến `zone` rồi làm việc; `thinking` có dấu "…", `done` có bong bóng xanh nhạt.
- Mọi giờ hiển thị theo **Asia/Saigon (UTC+7)**, ví dụ "5 phút trước (18:40 · 05/12)".
- Nhấn vào nhân vật (hoặc thẻ trạng thái / bong bóng) để xem chi tiết.

## Agent cập nhật `status.json` như thế nào

Agent chỉnh `status.json` ở nhánh `main` bằng **GitHub contents API**. Mỗi commit sẽ tự kích hoạt workflow Pages và trang cập nhật sau khoảng 30–90 giây (cộng với tối đa 15 giây polling).

Token (`GITHUB_TOKEN` trong script bên dưới) có thể là fine-grained PAT với quyền **Contents: Read and write** cho repo này.

### 1) Dùng script có sẵn

```bash
export GITHUB_TOKEN=github_pat_xxx

# Kuro-chan đi sửa máy
node scripts/set-status.mjs --agent kuro --state working --zone repair \
  --task "Sửa laptop khách" --log "Nhận laptop mới ở bàn sửa chữa"

# Yuki nghỉ giải lao (idle luôn về góc trà)
node scripts/set-status.mjs --agent yuki --state idle --task "Đang uống trà"

# Chỉ xem kết quả, không commit
node scripts/set-status.mjs --agent kuro --state done --zone sales --task "Giao máy xong" --dry-run
```

Script (cần Node 18+) sẽ: GET `status.json` → cập nhật agent + `updated_at` (giờ `+07:00`) + thêm dòng `log` (giữ 20 dòng cuối) → PUT lại. Nếu `sha` bị đổi giữa chừng (409/422) nó tự thử lại. Chạy `node scripts/set-status.mjs --help` để xem hết tùy chọn (`--repo`, `--branch`, `--no-log`, ...).

### 2) Tự gọi API (curl)

```bash
REPO=yuujipham-boop/kuro_PC_World
API=https://api.github.com/repos/$REPO/contents/status.json

# Bước 1 - GET để lấy sha (và nội dung hiện tại, base64)
curl -s -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github+json" "$API?ref=main" > /tmp/file.json
SHA=$(jq -r .sha /tmp/file.json)
jq -r .content /tmp/file.json | base64 -d > status.json      # sửa file này theo schema ở trên

# Bước 2 - PUT nội dung mới (base64) kèm sha vừa lấy
curl -s -X PUT -H "Authorization: Bearer $GITHUB_TOKEN" -H "Accept: application/vnd.github+json" "$API" \
  -d "$(jq -n --arg sha "$SHA" --arg c "$(base64 -w0 status.json)" \
        '{message:"status: kuro working", content:$c, sha:$sha, branch:"main"}')"
```

Điểm cần nhớ: `PUT` **bắt buộc** gửi `sha` hiện tại của file, `content` là **base64** của toàn bộ JSON mới, `branch` là `main`.

## Deploy lên GitHub Pages

Workflow `.github/workflows/pages.yml` chạy trên mỗi push vào `main`: `actions/configure-pages` (với `enablement: true`) → `actions/upload-pages-artifact` → `actions/deploy-pages`.

> Nếu lần chạy đầu tiên báo lỗi *"Get Pages site failed / Resource not accessible by integration"* thì `GITHUB_TOKEN` mặc định không có quyền tự bật Pages. Hãy vào **Settings → Pages → Build and deployment → Source: GitHub Actions** một lần (hoặc thêm secret `PAGES_ADMIN_TOKEN` là PAT có quyền admin repo), rồi chạy lại workflow (Actions → *Deploy GitHub Pages* → *Run workflow*).

## Chạy thử trên máy

```bash
python3 -m http.server 8000      # hoặc: npx serve .
# mở http://localhost:8000/
```

Sửa `status.json`, lưu lại – trong tối đa 15 giây nhân vật sẽ đi sang khu vực mới (nhớ để `updated_at` là thời điểm gần đây, nếu không nhân vật sẽ bị coi là "ngủ gật" sau 6 giờ).

Tham số URL dùng để thử:

| Tham số | Ví dụ | Tác dụng |
|---------|-------|----------|
| `rain`  | `?rain=1` / `?rain=0` | Bật/tắt mưa (mặc định: bật, trừ khi người dùng đã chọn khác hoặc bật "giảm chuyển động"). |
| `hour`  | `?hour=21` | Ép giờ Sài Gòn để xem ngày/đêm. |
| `now`   | `?now=2026-12-06T09:00:00%2B07:00` | Giả lập "bây giờ" (để thử trạng thái quá 6 giờ). |
| `status`| `?status=test.json` | Đọc file trạng thái khác. |

## Tính năng

- Thế giới isometric vẽ bằng **Canvas 2D** (đổ bóng/AO, đèn neon phát sáng, ánh sáng đổi theo giờ Sài Gòn: bình minh – ban ngày – hoàng hôn – đêm; ban đêm đèn trần, neon, màn hình bật sáng).
- Cửa hàng 2 tầng thấp (sàn Studio MV nâng cao, có cầu thang + lan can), mặt tiền kính nhìn ra phố mưa: biển neon **KURO PC** nhấp nháy, đèn đường, vũng nước phản chiếu, người đi đường cầm ô.
- 5 khu vực chi tiết: Bàn sửa chữa, Quầy bán hàng (tủ kính linh kiện, kệ laptop, PC RGB, PC showcase anime, quầy thu ngân), Studio MV (3 màn hình timeline/waveform, mic, tai nghe, LED cube), Văn phòng (bảng kanban Sắp/Đang/Xong, đồng hồ treo tường chạy giờ Sài Gòn thật), Góc trà (bàn tròn, ấm trà, tủ bánh, mèo đen đi dạo và ngủ).
- Nút **Mưa** (mưa phố, kính cửa sổ, gợn nước); lựa chọn được nhớ trong `localStorage`.
- Nhân vật là sprite PNG/WebP chibi (xem bên dưới): làm việc, suy nghĩ, ngồi uống trà (+ `zzz`), đi bộ nhún bước và lật theo hướng đi.
- Bảng HUD (trạng thái, công việc, khu vực, "cập nhật X phút trước"), nhật ký cuộn tối đa 20 dòng; bấm nhân vật (trên cảnh hoặc HUD) để xem chi tiết.
- Hiệu năng: lớp tĩnh (sàn, tường, đồ đạc) được "nướng" sẵn vào canvas, mỗi khung hình chỉ vẽ lại phần chuyển động; tự giảm xuống 30 fps nếu máy yếu.
- Responsive: desktop 2 cột; iPhone dọc xếp 1 cột, cảnh tự phóng to bám theo nhân vật (nút *Toàn cảnh* / *Phóng to*).

## Sprite nhân vật

Mỗi nhân vật có 4 tư thế + 1 icon trong [`assets/sprites/`](assets/sprites/) (WebP là bản chính, PNG là bản dự phòng):

| Trạng thái trong `status.json` | Sprite |
|---|---|
| `working` | `{kuro,yuki}-work` |
| `thinking` | `{kuro,yuki}-think` |
| `idle` hoặc quá 6 giờ không cập nhật (ngồi ở góc trà) | `{kuro,yuki}-tea` (Kuro có sẵn ghế đẩu trong ảnh; Yuki ngồi trên ghế đệm hồng đặt trong cảnh) |
| `done` | `{kuro,yuki}-idle` |
| đang đi | `*-idle` + nhún/bước và lật ngang theo hướng đi |

`{kuro,yuki}-icon` dùng cho thẻ HUD và cửa sổ chi tiết. Ảnh cao 256 px (≈ 2,5 lần kích thước hiển thị), mỗi file ~11–14 KB.

Để thay sprite: ghi đè các file cùng tên trong `assets/sprites/` (nền trong suốt, cắt sát nhân vật, chân chạm đáy ảnh, cùng tỉ lệ vẽ giữa các tư thế). Chiều cao hiển thị chỉnh bằng `displayH` trong `js/config.js` (mặc định 100 px ≈ 1,5 ô sàn). Nếu không tải được sprite, trang tự dùng tranh SVG dự phòng `assets/kuro.svg` / `assets/yuki.svg`.

Xem thêm [`assets/README.md`](assets/README.md).

## Cấu trúc thư mục

```
index.html            trang chính
css/style.css         giao diện (bảng HUD, bong bóng, modal)
js/config.js          cấu hình (nhân vật, chu kỳ polling, ngưỡng 6 giờ, sprite)
js/render.js          công cụ vẽ isometric (chiếu, hộp, mặt phẳng, bóng, ánh sáng)
js/parts.js           linh kiện dùng chung (màn hình động, PC RGB, cây, hơi nước...)
js/world.js           bố cục, sàn, tường, mặt tiền + phố mưa, trần, đồng hồ, bake + render
js/items-a.js         đồ đạc: văn phòng, quầy bán hàng, biển neon
js/items-b.js         đồ đạc: studio, sửa chữa, góc trà
js/sprites.js         nhân vật (sprite, hoạt ảnh, dự phòng SVG) và mèo NPC
js/app.js             logic: đọc status.json, tìm đường, camera, bong bóng, HUD, ngày/đêm
assets/sprites/       sprite nhân vật (webp + png)
assets/               tranh SVG dự phòng, favicon
status.json           trạng thái realtime (agent ghi file này)
scripts/set-status.mjs  cập nhật status.json qua GitHub API
.github/workflows/pages.yml  deploy Pages
```
