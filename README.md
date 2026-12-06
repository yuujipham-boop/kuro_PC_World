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
| `cafe`    | Góc trà         | Bàn trà, ghế, xe trà – nơi nhân vật đứng nghỉ              |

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

- `state = idle` **hoặc** `updated_at` của agent cũ hơn **6 giờ** → nhân vật đi về **góc trà**, đứng cạnh bàn trà (lúc cười, lúc buồn ngủ + `zzz`; bong bóng thoại đổi thành "Zzz…" nếu do quá hạn).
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

### Trạng thái "tươi" trên trang Pages

Deploy Pages có thể chậm / bị huỷ, nên trên `*.github.io` trang đọc `status.json` từ **3 nguồn** và dùng bản có `updated_at` mới nhất (không bao giờ lùi về bản cũ hơn):

| Nguồn | Độ trễ | Ghi chú |
|---|---|---|
| Bản Pages (`status.json` cùng origin), 15 s/lần | bằng độ trễ deploy | luôn dùng được, kể cả khi hai nguồn kia lỗi |
| `raw.githubusercontent.com/.../main/status.json`, 30 s/lần | tối đa ~5 phút (CDN `max-age=300`, bỏ qua query cache-busting) | không giới hạn tốc độ |
| GitHub REST contents API, 60 s/lần | ≲ 1 phút | giới hạn 60 req/giờ/IP khi chưa đăng nhập: trình duyệt gửi `If-None-Match` (ETag), tự giãn lên 3 phút khi còn ≤ 20 lượt và dừng tới giờ reset khi còn ≤ 6 hoặc bị 403/429; chỉ gọi khi tab đang hiện |

Workflow Pages có `paths-ignore: status.json` nên commit chỉ đổi trạng thái không còn kích hoạt deploy. Ở `localhost` (hoặc khi có `?status=`) chỉ đọc file cục bộ; thêm `?live=1` để thử các nguồn từ xa.

## Tính năng

- Thế giới isometric vẽ bằng **Canvas 2D** (đổ bóng/AO, đèn neon phát sáng, ánh sáng đổi theo giờ Sài Gòn: bình minh – ban ngày – hoàng hôn – đêm; ban đêm đèn trần, neon, màn hình bật sáng).
- Cửa hàng 2 tầng thấp (sàn Studio MV nâng cao, có cầu thang + lan can), mặt tiền kính nhìn ra phố mưa: biển neon **KURO PC** nhấp nháy, đèn đường, vũng nước phản chiếu, người đi đường cầm ô.
- 5 khu vực chi tiết: Bàn sửa chữa, Quầy bán hàng (tủ kính linh kiện, kệ laptop, PC RGB, PC showcase anime, quầy thu ngân), Studio MV (3 màn hình timeline/waveform, mic, tai nghe, LED cube), Văn phòng (bảng kanban Sắp/Đang/Xong, đồng hồ treo tường chạy giờ Sài Gòn thật), Góc trà (bàn tròn, ấm trà, tủ bánh, mèo đen đi dạo và ngủ).
- Nút **Mưa** (mưa phố, kính cửa sổ, gợn nước); lựa chọn được nhớ trong `localStorage`.
- Nhân vật là sprite chibi v2 (xem bên dưới): biểu cảm theo trạng thái, chớp mắt ngẫu nhiên, mấp máy khi nói, thở nhẹ khi đứng, đi bộ nhìn theo hướng đi (chân không trượt).
- Bong bóng thoại nhỏ gọn, đuôi bám đỉnh đầu nhân vật, co giãn theo zoom và bám theo khi nhân vật đi.
- Bảng HUD (trạng thái, công việc, khu vực, "cập nhật X phút trước"), nhật ký cuộn tối đa 20 dòng; bấm nhân vật (trên cảnh hoặc HUD) để xem chi tiết.
- Hiệu năng: lớp tĩnh (sàn, tường, đồ đạc) được "nướng" sẵn vào canvas, mỗi khung hình chỉ vẽ lại phần chuyển động; tự giảm xuống 30 fps nếu máy yếu.
- Thu phóng / kéo cảnh (pinch, cuộn chuột, nút +/−), nhân vật và đồ vật bấm được, máy phát nhạc, TV, phiếu sửa chữa, khuyến mãi (xem các mục bên dưới).
- Responsive: desktop 2 cột; iPhone dọc xếp 1 cột, cảnh tự phóng to bám theo nhân vật (nút *Toàn cảnh* / *Phóng to*).

## Chế độ Chơi game (quản lý tiệm)

Kuro PC World có hai chế độ, chuyển bằng hai nút dưới tiêu đề (nhớ trong `localStorage` khóa `kuro-mode`, mặc định *Chơi game*; thêm `?mode=real` hoặc `?mode=game` vào URL để ép):

- **Chơi game** - mini game quản lý tiệm. Kuro và Yuki do game điều khiển.
- **Trạng thái thật** - như cũ: nhân vật phản ánh `status.json`. Bảng "Trạng thái nhân viên" và nhật ký luôn hiển thị ở cả hai chế độ.

### Cách chơi

1. **Thời gian thật.** Giờ trong game chính là giờ Sài Gòn (Asia/Saigon, UTC+7); ánh sáng ngày/đêm đi theo đồng hồ thật (đồng hồ trên thanh trên cùng). Tiệm **mở cửa 08:00 - 21:30**, khách cuối vào lúc 21:00. Ngoài giờ đó là trạng thái **"Cửa hàng đóng cửa"**: Kuro và Yuki nghỉ ngơi, đèn đêm dịu, nhưng anh vẫn trang trí, mua nâng cấp, xem nhiệm vụ và **Luyện tập** mini-game (không tốn thời gian khách, không tính tiền, nhận tối đa 6 XP/ngày). Mở cửa lại tự động lúc 08:00. Nút **Tạm nghỉ** chỉ đóng băng khách mới và độ kiên nhẫn; công việc đã giao vẫn chạy theo giờ thật.
   - **Nhịp khách:** trung bình khoảng 6-7 phút thật một khách, đông hơn giờ ăn trưa (11:30-13:30) và buổi tối (18:00-20:30, đông nhất), vắng hơn sáng sớm; mưa và danh tiếng/trang trí cũng ảnh hưởng. Khách kiên nhẫn **14-22 phút thật**.
   - **Thời gian làm việc** thật: sửa máy ~3-30 phút tùy độ khó, vệ sinh ~6 phút, phụ kiện ~2,5 phút, nâng cấp ~14 phút, ráp PC ~11-25 phút; dụng cụ, đồ nghề và cấp độ nhân viên làm việc nhanh hơn.
   - **Tính tiến độ khi vắng mặt:** game lưu mốc thời gian. Khi mở lại (hoặc quay lại tab sau khi để nền) game mô phỏng lại khoảng đã trôi qua: việc đang làm vẫn hoàn thành và trả tiền, bảng **"Trong lúc anh vắng mặt..."** tóm tắt (số việc, tiền, khách ghé nhưng không ai tiếp, cấp mới). Số khách mới tới khi vắng mặt bị **giới hạn** (tối đa vài người mỗi lần) và chỉ phạt danh tiếng nhẹ.
   - **Tổng kết ngày** hiện sau khi đóng cửa (khoảng 21:40, sau khi hết việc đang làm); nếu anh vắng lúc đó, nó xuất hiện ở lần mở tiếp theo. **Chuỗi đăng nhập** và **nhiệm vụ hằng ngày** tính theo ngày dương lịch Việt Nam và đặt lại lúc 00:00.
2. **Khách** (học sinh, game thủ, streamer, otaku, bác bảo vệ... màu sắc ngẫu nhiên) vào tiệm, đứng chờ với bong bóng yêu cầu và thanh **kiên nhẫn**. Hết kiên nhẫn là họ bỏ về và để lại đánh giá xấu.
3. **Chạm khách** để xem yêu cầu rồi chọn ai làm: **Kuro** (chuyên sửa chữa), **Yuki** (chuyên ráp PC, RGB, itasha, nâng cấp), **Mochi** (bán phụ kiện, sau khi thuê) hoặc **Onii-sama tự làm** (mini game, thời gian game dừng khi bạn làm). Nhân vật được giao việc tự đi tới bàn, có thanh tiến độ, đổi biểu cảm và lên cấp nhờ XP. Số việc làm đồng thời bị giới hạn bởi số **bàn làm việc**.
4. Các loại yêu cầu:
   - **Sửa máy** - chẩn đoán theo quy trình thật của thợ sửa máy tính (xem mục *Mini-game sửa máy* bên dưới).
   - **Ráp PC** (văn phòng, gaming, streaming, itasha anime) và **nâng cấp**: chọn linh kiện cho từng ô (case, mainboard, CPU, tản nhiệt, RAM, card đồ họa, SSD, nguồn, RGB) theo ngân sách và nhu cầu. Có luật tương thích: **socket CPU, loại RAM (DDR4/DDR5), cỡ mainboard so với case, chiều dài card, công suất nguồn, TDP tản nhiệt**. Điểm "độ phù hợp" quyết định số sao.
   - **Mua phụ kiện** (chuột, bàn phím, tai nghe, màn hình...): chọn món vừa túi tiền khách.
   - **Vệ sinh máy**: mini game chạm bụi + căn nhịp bấm "DỪNG" để đi dây gọn.
5. **Kinh tế**: tiền VND, danh tiếng (sao). Tiền công tăng theo số sao (1/2/3), khách VIP trả hơn, 3 sao có tiền boa. Cuối ngày có **tổng kết** (doanh thu, số khách, đánh giá của khách, khoảnh khắc đẹp nhất, lên cấp, nhiệm vụ).
6. **Nâng cấp** (nút *Cửa hàng*): thêm bàn làm việc, dụng cụ tốt hơn, kho linh kiện bậc cao, đồ trang trí (biển neon, cây, poster, tủ figure, góc bánh, đồ cho mèo), quảng cáo, thuê Mochi, đào tạo Kuro/Yuki, mở loại khách mới. Nhiều thứ đổi hẳn cảnh isometric của tiệm.
7. **Nhiệm vụ** hằng ngày, **thành tựu**, thưởng đăng nhập mỗi ngày và các **đoạn truyện** ngắn của Kuro/Yuki (nội dung trong sáng).
8. **Lưu game**: tự lưu trong `localStorage` (khóa `kuro-game-v1`). Menu có *Xuất mã lưu* / *Nhập mã lưu* (`KURO1.<base64>.<checksum>`) để chuyển thiết bị và *Xoá dữ liệu & chơi lại* (có xác nhận). Menu cũng có nút tắt tiếng, xem lại hướng dẫn và máy phát nhạc.
9. Âm thanh (xu, chuông cửa, thành công, thất bại, tiếng mèo) tạo bằng WebAudio, chỉ phát sau khi người chơi chạm lần đầu, theo âm lượng máy phát nhạc và nút tắt tiếng. Không dùng tài nguyên bên thứ ba nào cho game: toàn bộ hình vẽ là canvas/CSS, âm thanh là tổng hợp, nên không có giấy phép bên ngoài cần ghi nhận (mã và nội dung game phát hành theo CC0 như phần nhạc).

**Chế độ thử nghiệm giờ (chỉ để test).** Ẩn khỏi giao diện thường: nhấn giữ đồng hồ trên thanh trên cùng ~0,7 giây để mở bảng *Thời gian* (tốc độ x1/x10/x60/x300/x1200, nhảy +10 phút/+1 giờ/+4 giờ hoặc tới 21:25 / 07:55; nhảy được xử lý như thời gian vắng mặt), hoặc dùng tham số URL: `?speed=60` (tăng tốc, 0,1-3600), `?at=12:30` (đặt giờ Sài Gòn bắt đầu), `?now=2026-12-07T09:00:00+07:00` (đặt thời điểm). Khi bật bất kỳ tuỳ chọn nào, game dùng khóa lưu **riêng** (`kuro-game-v1-dbg`, `kuro-game-live-v1-dbg`) nên không làm hỏng bản lưu thật; thanh trên cùng hiện nhãn "DEBUG". Tải lại trang không kèm tham số để quay về giờ thật.

### Mini-game sửa máy (giáo dục)

50 ca (máy bàn và laptop) viết theo chuỗi thật **triệu chứng → phép thử → nguyên nhân → cách sửa**: không lên nguồn (ổ điện, công tắc PSU, cáp 24-pin/8-pin, kẹp giấy / PSU tester, chân PWR_SW, LED standby; laptop thử sạc khác, xả điện dư, giắc DC), bật máy không hình (input/cáp, iGPU, cắm lại RAM từng thanh, đèn debug/beep, xóa CMOS, BIOS không hỗ trợ CPU, chân socket cong), màn hình xanh (đọc Stop code, MemTest86, minidump, rollback driver, sfc/DISM, tắt XMP/ép xung), quá nhiệt (HWiNFO, RPM quạt, bụi, keo khô, bơm AIO, luồng gió), quạt kêu (xác định quạt nào), máy chậm (Task Manager, SMART/CrystalDiskInfo, startup, mã độc), không vào Windows (boot order, ổ có được nhận không, Startup Repair, bootrec), mất dữ liệu (xóa logic vs hỏng cơ học, clone trước khi phục hồi), mạng, âm thanh, USB, pin laptop (`powercfg /batteryreport`), bàn phím, màn hình nhấp nháy, virus/ransomware.

- Quy trình 3 bước: **1. Chẩn đoán** (chọn phép thử theo nhóm *Hỏi & quan sát*, *Điện & ngoại vi*, *Phần cứng*, *Phần mềm*, *Ổ đĩa & dữ liệu*, *Kết nối*; mỗi phép thử cho kết quả đo thật như `CPU 98°C`, `Reallocated Sectors: 412`, `Stop code: MEMORY_MANAGEMENT`, `LED DRAM sáng đỏ`), **2. Kết luận nguyên nhân**, **3. Chọn cách sửa**.
- Mỗi phép thử **tốn thời gian** (và đôi khi tiền, ví dụ clone ổ); tổng thời gian, chi phí và số phép thử hợp lý hiện ngay trên đầu.
- **Điểm quy trình** (0-100) quyết định số sao: thưởng khi hỏi khách trước, đi từ kiểm tra đơn giản đến phức tạp, đủ bằng chứng then chốt, đúng an toàn **ESD** (rút nguồn/xả tĩnh điện trước khi chạm linh kiện), **sao lưu dữ liệu trước** khi can thiệp. Trừ điểm khi đoán mò, làm thừa phép thử, kết luận sai, **thay linh kiện thừa** (mất tiền và uy tín), cài lại / thay ổ khi chưa sao lưu (mất dữ liệu khách, tối đa 1 sao), chạy phần mềm phục hồi trên ổ gốc thay vì bản clone, cấp điện nhiều lần cho HDD đang click.
- Sau mỗi ca hiện bảng **"Giải thích của Kuro"**: các điểm cộng/trừ, chi phí phát sinh, chuỗi chẩn đoán chuẩn và lời giải thích bằng tiếng Việt. Khi Kuro tự sửa, một dòng giải thích ngắn hiện lên và ca được ghi vào **Sổ tay sửa máy** (Menu → *Sổ tay sửa máy*) để đọc lại đầy đủ.

### KuroCheck → tiệm (dán báo cáo, 100% local)

Menu **Dán KuroCheck**: dán export text/JSON/HTML từ công cụ [KuroCheck](https://github.com/yuujipham-boop/KuroCheck) trên máy khách. Trang web **không upload** dữ liệu; parser chịu `key: value`, JSON lồng nhau, hoặc HTML đã copy. Kuro gợi ý tra cứu khớp `FACT_KB` / ca sửa trong game và vài rule (SMART, pin, nhiệt, Event 41, BitLocker…) — luôn kèm nhãn *cần xác minh*.

Ví dụ JSON tối thiểu (tự phát minh nếu repo KuroCheck dùng tên khác):

```json
{
  "system": { "model": "MSI Modern 14 B5M", "cpu": "Ryzen 5 5500U" },
  "battery": { "wear": "42%", "design_capacity_mwh": 50000 },
  "disks": [{ "model": "Samsung 980 PRO", "smart_health": "Cảnh báo", "percentage_used": "12" }],
  "events": [{ "id": 41, "source": "Kernel-Power" }]
}
```

### Trang trí theo mùa (isometric trong tiệm)

`js/game-seasons.js` chọn chủ đề theo ngày (Asia/Saigon) hoặc `?season=noel|tet|trungthu|halloween|valentine` / Menu → **Trang trí mùa**. Vẽ trong world: `js/items-season.js` (cây thông, mai/đào, bí ngô, đèn, banner, tuyết/cánh hoa, đường phố) + phụ kiện nhân vật trên sprite (`sprites.js`). Layer `seasonFloorDyns` vẽ prop lớn đè lên nội thất để nhìn rõ ở zoom mặc định.

### Báo giá thị trường VN (mini-game)

File `js/game-parts-vn.js` chứa khoảng giá linh kiện (VNĐ), ngày `lastUpdated` và ghi chú nguồn/xu hướng (DRAM, NAND…). Một số khách sửa / vệ sinh bắt buộc **báo giá** trước (`js/game-quote.js`): trượt thanh linh kiện + công trong khoảng hợp lý; giá quá cao khách có thể bỏ đi. Cập nhật giá: sửa mảng `CATALOG.parts` và `lastUpdated`, không cần đổi code game.

### Mã đèn / tiếng bíp / mã POST và Sổ tay kỹ thuật

Một số ca ("Đèn / tiếng bíp / mã POST báo lỗi", 30 ca) cho khách có máy phát tín hiệu thật của từng hãng. Trong màn chẩn đoán, phép thử **"Đọc tín hiệu báo lỗi của máy"** hiện một khung tín hiệu có hoạt ảnh (đèn LED, đèn nháy theo nhóm, mã 2 ký tự trên mainboard, hoặc tiếng bíp với nút **Phát lại / Nghe**). Người chơi phải **giải mã ý nghĩa** (chọn 1 trong 4), rồi mới kết luận nguyên nhân thật sự và chọn cách sửa: giải mã đúng ngay lần đầu +6 điểm, mỗi lần sai -4 điểm. Nút **Sổ tay kỹ thuật** (trong màn sửa máy, trong Menu và ở bảng giải thích) mở bảng tra cứu theo hãng, có ô tìm kiếm, hoạt ảnh từng mã và link nguồn.

Nội dung nằm trong `js/game-repair-codes.js` (bảng `CODES`, nhóm `SECT` kèm link nguồn; mỗi hãng có một comment ghi URL tài liệu chính thức). Muốn thêm một mã: thêm một dòng vào nhóm hãng tương ứng (`id`, tiêu đề, mẫu hoạt ảnh `BL` nháy / `BP` bíp / `LED` / mã POST, ý nghĩa, cách xử lý), rồi nếu muốn thành ca thì thêm vào `NEW` một object có `ind: '<id>'`, `fam: 'signal'` và `key` có `read_ind`. Nguyên tắc: **chỉ ghi mã đã kiểm chứng trên tài liệu chính thức của hãng, không chắc thì bỏ qua**. Nguồn đã dùng: ASUS (FAQ Q-LED, Q-LED Core, buzzer, sách hướng dẫn bo), MSI (EZ Debug LED), Gigabyte (sách hướng dẫn bo, bảng Debug LED; bảng bíp Award), ASRock (Dr. Debug), AMI (AMIBIOS8, Aptio 4.x), Phoenix (PhoenixBIOS 4.0), Dell (Latitude, OptiPlex, ePSA, PSU BIST), HP (máy bàn, laptop), Lenovo (ThinkPad SmartBeep, ThinkCentre), Apple (bíp khởi động, DFU), Intel NUC (Technical Product Specification), ASUS / MSI / Acer laptop (tài liệu hỗ trợ).

Đã **cố ý bỏ qua** vì chưa tìm được bảng chính thức: bảng nháy đèn của Acer; bảng mã nháy đèn khởi động của laptop ASUS và MSI; ánh xạ nháy hổ phách / trắng của ThinkPad ngoài ví dụ 0001 do Lenovo nêu; mã bíp ThinkPad đời IBM; bảng "2-11 tiếng bíp" kinh điển của AMI (chỉ có trên bản sao); một số dòng Dell OptiPlex có diễn đạt chưa rõ; các mã HP laptop 5,x; Q-Code 00 như một lỗi (ASUS ghi "không dùng"). Lưu ý: độ dài tiếng bíp và nhịp nháy trong hoạt ảnh chỉ mang tính minh họa trừ những chỗ hãng nêu số cụ thể (Q-LED Core, Dell, HP máy bàn, Intel NUC); giai điệu SmartBeep của ThinkPad là mô phỏng, không phải mã hóa thật (app Lenovo PC Diagnostics giải mã bản thật).

### Thêm nội dung mới

Mọi nội dung là dữ liệu trong `js/game-data.js` (đối tượng `KuroGame.data`), không cần sửa logic:

| Muốn thêm | Sửa mảng | Ghi chú |
|---|---|---|
| Linh kiện | `PARTS.<cpu\|board\|ram\|gpu\|ssd\|psu\|case\|cooler\|rgb>` | cần `id`, `name`, `price`, `tier` (bậc kho) và thuộc tính tương thích của loại đó (`socket`, `ddr`, `size`, `len`, `watts`...) |
| Ca sửa máy | `js/game-repair-data.js` + `js/game-repair-faults.js` (lỗi OEM có nguồn) | thêm case trong `scripts/gen-repair-faults-cases-*.mjs`, rồi `node scripts/gen-repair-faults-main.mjs`; nguồn nghiên cứu cục bộ: `scripts/RESEARCH.md` (`fam`, `dev`, `say`, `find` = kết quả đo riêng, `key` = chuỗi bằng chứng chuẩn, `cause`, `fix`, `alt`, `why` = lời giải thích của Kuro, `backup`, `clk`); cú pháp đầy đủ ở đầu file. Kết quả có dấu `!` ở đầu là phát hiện bất thường; phép thử không khai báo dùng kết quả "bình thường" mặc định. Nhắc sai id sẽ báo trong console |
| Phụ kiện | `ACCESSORIES` | 3 bậc giá: cơ bản, tầm trung, cao cấp |
| Loại khách | `PERSONAS`, `REQUESTS` | `like` tăng xác suất loại yêu cầu; `req` mở khóa theo ngày hoặc nâng cấp |
| Nâng cấp | `UPGRADES` | `cost`, `req` (điều kiện), `fx` (`speed`, `star`, `patience`, `charm` = lượng khách, `tip`, `bench`...); hiển thị trong cảnh bằng cách thêm vật vẽ có `show: () => KuroGame.has('id')` trong `js/items-d.js` |
| Nhiệm vụ / thành tựu | `DAILY_QUESTS`, `ACHIEVEMENTS` | `evt`/`stat` là tên chỉ số đếm bằng `KG.count(...)` |
| Đánh giá, lời thoại | `REVIEWS`, `THANKS`, `WORK_LINES`, `DONE_LINES`, `LEAVE_LINES` | chỉ là mảng câu |
| Truyện, sự kiện | `STORIES` (theo số ngày đã chơi), `EVENTS` (ngẫu nhiên giữa ngày, có lựa chọn và `effect`) | `effect`: `money`, `rep`, `xp`, `buff`, `vip` |
| Cân bằng | `DAY`, `START`, `ACC_MARGIN` | giờ mở/đóng cửa (phút trong ngày), nhịp khách (`arrive`, `rush` theo khung giờ), độ kiên nhẫn (phút thật), vốn ban đầu, lợi nhuận phụ kiện |

Các module game (tất cả gắn vào `window.KuroGame`): `game-data.js` (nội dung), `game-core.js` (trạng thái, lưu/tải, tiền, XP, nhiệm vụ), `game-eval.js` (luật tương thích, chấm điểm, sinh đơn), `game-ui.js` (thanh trên, modal, toast), `game-customers.js` (khách, bong bóng), `game-minigames.js` (ráp PC, bụi, căn nhịp), `game-repair.js` + `game-repair-data.js` + `game-repair-codes.js` (chẩn đoán sửa máy, mã đèn / bíp / POST, sổ tay) và `game-handbook.js` (khung tín hiệu có hoạt ảnh, Sổ tay kỹ thuật), `game-jobs.js` (giao việc, tiến độ, thanh toán), `game-flow.js` (ngày, sự kiện, mưa, tổng kết, chuyển chế độ), `items-d.js` (vật thể hiện theo nâng cấp).

## Sprite nhân vật (v2)

Nguồn: [`assets/sprites-v2/`](assets/sprites-v2/) - khung 360×512, mỏ neo (180, 496) = điểm chạm đất, nhân vật quay sang phải (lật ngang khi đi sang trái). Bản chạy trên web là atlas nửa kích thước `assets/sprites-v2/atlas/{kuro,yuki}.webp` (+ `.png` dự phòng) và atlas đủ kích thước `{kuro,yuki}@2x.webp` nạp khi phóng to, tạo bằng `python3 tools/pack-sprites.py`.

| Trạng thái trong `status.json` | Biểu cảm (`js/sprites.js`, bảng `MOODS`) |
|---|---|
| `working` | `focus`, thỉnh thoảng `happy` (hiếm: `pout` / `embarrassed`) |
| `thinking` | `focus` / `surprised` |
| `done` | `laugh` / `happy` |
| `idle` (ở góc trà) | `idle` (vòng thở 0-1-2-3-2-1 @ 4 fps) / `happy` / `sleepy`; quá 6 giờ thì chủ yếu `sleepy` + `zzz` |
| mọi trạng thái | chớp mắt ngẫu nhiên mỗi 3–6 s; khung `talk` xen kẽ khi có bong bóng mới (và thỉnh thoảng) |
| đang đi | `walk1..12` (xem dưới) |

Tính cách: Kuro hay `pout`, Yuki hay `embarrassed`.

### Dáng đi

12 khung `walk-N` nhìn theo hướng đi (3/4 sang ngang), chân luân phiên có tư thế qua, gối gập khi nhấc chân, tay vung ngược chân, nhún hông 8 px, tóc / váy / đuôi / tai trễ nhịp. Quãng đường mỗi chu kỳ (`strideCyclePx`: Kuro 120, Yuki 150, ở tỉ lệ sprite 1) được dùng để tính pha bước từ **quãng đường đã đi** nên chân đứng yên trên đất (không trượt); tốc độ đi `SPEED` = 1,2 ô/s trong `js/app.js`.

Dáng đi được dựng lại bằng rig trong [`tools/walk/`](tools/walk/): ảnh nghiêng AI vẽ (`src/*-side.jpg`) → tách nền (`matte.py`) → bỏ chân/tay → chân dựng bằng IK 2 xương, vẽ lại như ống thon có texture lấy từ ảnh (tất/vớ đúng theo trang phục), giày cắt từ ảnh và xoay theo bàn chân, tay cắt rời và vung quanh vai. Chạy lại bằng `tools/walk/build.sh` rồi `python3 tools/pack-sprites.py` (cần Pillow, numpy, scipy, opencv-python-headless).

### Bong bóng thoại

Rộng ≈ 1,45 × chiều cao nhân vật trên màn hình (kẹp 76–150 px), chữ 9,5–12,5 px, tối đa 2 dòng; đuôi bám đỉnh đầu (`headTop · spriteScale`, trừ 4 px), được tính lại mỗi khung hình và kẹp trong khung nhìn. `spriteScale` = `v2.scale` trong `js/config.js`.

### Sprite v1 và icon

`assets/sprites/{kuro,yuki}-icon` vẫn dùng cho thẻ HUD và cửa sổ chi tiết. Các tư thế v1 (`idle/work/tea/think`) chỉ còn là dự phòng nếu atlas v2 không tải được; nếu cả hai lỗi, trang dùng tranh SVG `assets/kuro.svg` / `assets/yuki.svg`.

Xem thêm [`assets/README.md`](assets/README.md).

## Điều khiển: thu phóng và kéo cảnh

| Thao tác | iPhone / điện thoại | Máy tính |
|---|---|---|
| Phóng to / thu nhỏ | **chụm hai ngón** (pinch) | lăn chuột / trackpad (phóng về phía con trỏ, giữ Ctrl + lăn cũng được), nút **+** / **−**, phím `+` `-` |
| Kéo cảnh | kéo **một ngón** (sau khi đã phóng to) | giữ chuột trái và kéo |
| Phóng nhanh | **chạm đúp** vào chỗ trống | **nhấp đúp** vào chỗ trống |
| Về mặc định | nút **↺** hoặc chạm đúp lần nữa | nút **↺** hoặc phím `0` |

- Giới hạn thu phóng **0,6× – 3×** so với mức "100%" (mức hiển thị mặc định của từng thiết bị), và giới hạn vùng kéo để không trôi ra ngoài cửa hàng. Hiển thị `%` hiện tại cạnh nút.
- Trên điện thoại, khi chưa tự thu phóng, cảnh vẫn tự bám theo nhân vật và **cuộn trang bình thường** bằng cách vuốt lên xuống ngay trên cảnh (`touch-action: pan-y`). Chỉ khi bạn chụm/phóng thì cảnh mới "nhận" cử chỉ (`touch-action: none`), nút **↺** trả lại chế độ cũ. Các sự kiện `gesturestart/change` của Safari bị chặn để không zoom cả trang.
- Hình ảnh giữ nét: canvas theo `devicePixelRatio`, tắt làm mượt khi cần, nhân vật dùng atlas **@2x** (`assets/sprites-v2/atlas/{kuro,yuki}@2x.webp`, nạp lười khi phóng đủ lớn). Nền cửa hàng được "nướng" sẵn ở độ phân giải tối đa 2× nên ở 3× hơi mềm hơn nhân vật. Bong bóng, nhãn khu vực, viền sáng đều co giãn theo mức zoom.

## Tương tác

- **Nhân vật**: chạm / nhấp Kuro-chan hoặc Yuki (hoặc bong bóng thoại của họ) để mở menu nhỏ: *Chào*, *Xoa đầu*, *Hỏi đang làm gì*, *Chọc*, *Hồ sơ*. Nhân vật dừng lại, đổi biểu cảm (`happy` / `embarrassed` / `pout` / `surprised`...) kèm hiệu ứng (tim, mồ hôi, gân, lấp lánh) và nói một câu ngắn bằng tiếng Việt. Kuro là cô em gái tsundere gọi chủ nhân là "Onii-sama"; Yuki là đạo diễn MV điềm tĩnh. *Hỏi đang làm gì* trả lời bằng công việc hiện tại lấy từ `status.json`. Hết câu thoại, nhân vật quay lại hành vi theo trạng thái thật (đi, nghỉ, biểu cảm mặc định); lời thoại do `LINES` trong `js/interact.js` định nghĩa.
- **Đồ vật trong tiệm** (rê chuột / chạm để thấy viền sáng + nhãn, bấm để mở bảng nhỏ; trên điện thoại bảng hiện dạng "sheet" dưới cảnh):
  - **Máy phát nhạc (jukebox)** hoặc nút *♪ Nhạc*: playlist (4 bài tích hợp + nhạc tải lên), **Tải nhạc lên** / kéo-thả (desktop), thêm URL, shuffle/repeat, seek, **Media Session** trên điện thoại; file lưu **IndexedDB** (`js/library.js`) — không cần server.
  - **TV** ở lối vào: trình chiếu sản phẩm (tự chạy hoặc chuyển tay).
  - **Bàn sửa chữa**: danh sách phiếu sửa chữa (dữ liệu mẫu) và việc Kuro đang làm.
  - **Quầy thu ngân / biển SALE**: khuyến mãi hôm nay (bấm để chép mã).
  - **Giá ô**: bật/tắt mưa.
  - **Mèo**: chạm để mèo kêu "Meo~" và dụi.

### Thêm một đồ vật tương tác mới

Mọi đồ vật nằm trong một danh sách cấu hình `DEVICES` ở đầu `js/interact.js`:

```js
{ id: 'jukebox', label: 'Máy phát nhạc',
  box: { minx: 8.3, miny: 12.7, maxx: 9.15, maxy: 13.4, h: 82 },   // hộp theo toạ độ ô + chiều cao (px)
  open: openMusic }                                                  // hoặc act: (dev) => { ... } cho hành động tức thì
```

Hộp được chiếu ra đa giác để bắt chạm/rê chuột và vẽ viền sáng; đồ vật chồng nhau thì cái nhỏ hơn được ưu tiên. Viết hàm `open(dev)` bằng `openShell(title, cls)` (khung popup dùng chung) rồi thêm nội dung. Dữ liệu mẫu (phiếu sửa chữa, khuyến mãi, slide sản phẩm) nằm ở `js/data.js`; vật thể 3D tương ứng thêm bằng `W.add(...)` ở `js/items-c.js`.

### Âm nhạc và giấy phép

- Nhạc tích hợp do **WebAudio** (`js/audio.js`): 4 bản chiptune/lo-fi (*Neon Arcade*, …) — **CC0**. Người chơi có thể thêm file riêng (mp3/m4a/wav/flac/ogg); dữ liệu chỉ nằm trên thiết bị.
- Tiếng **bíp POST** dùng sóng vuông ~896 Hz + lọc piezo; nhịp **Dell/HP/Apple/NUC** theo tài liệu hãng, AMI/Award/Phoenix minh họa — xem dòng ⏱ trong **Sổ tay kỹ thuật** (`js/game-handbook.js`).
- Âm thanh chỉ bắt đầu sau một thao tác của người dùng (quy tắc của iOS/Safari); trên iPhone, `navigator.audioSession` được đặt `playback` để vẫn nghe khi gạt công tắc im lặng.
- Lưu trong `localStorage`: `kuro-music` = `{"track": "...", "vol": 0..1}` (bài và âm lượng) và `kuro-rain` (mưa).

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
js/items-c.js         jukebox và TV sản phẩm
js/data.js            dữ liệu mẫu (phiếu sửa chữa, khuyến mãi, slide) + vẽ slideshow
js/library.js         IndexedDB nhạc người dùng (tải lên / URL)
js/audio.js           jukebox WebAudio + SFX + bíp POST
js/game-repair-faults.js  +82 ca OEM (162 tổng), FACT_KB tra hãng/model
js/game-*.js          mini game quản lý tiệm (xem mục Chế độ Chơi game)
js/items-d.js         đồ vật hiện theo nâng cấp của game
js/interact.js        danh sách đồ vật tương tác (DEVICES), popup, menu nhân vật
js/sprites.js         nhân vật (atlas v2, biểu cảm, dáng đi, dự phòng) và mèo NPC
js/app.js             logic: đọc status.json, tìm đường, camera, bong bóng, HUD, ngày/đêm
assets/sprites/       icon + sprite v1 (dự phòng)
assets/sprites-v2/    khung nhân vật 360×512, atlas web, rig cũ
tools/                pack-sprites.py và rig dáng đi (tools/walk)
assets/               tranh SVG dự phòng, favicon
status.json           trạng thái realtime (agent ghi file này)
scripts/set-status.mjs  cập nhật status.json qua GitHub API
.github/workflows/pages.yml  deploy Pages
```
