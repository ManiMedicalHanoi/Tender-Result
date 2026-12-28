# Tender Map — bản đồ trúng thầu dao / chỉ khâu nhãn khoa (`map/`)

Trang tĩnh (GitHub Pages): `https://manimedicalhanoi.github.io/Tender-Result/map/`

## Trang (`index.html` + `app.css` + `app.js`, SVG, không cần thư viện ngoài — trừ SheetJS khi bấm Xuất Excel) — cài được như app

- **App (PWA)**: `manifest.webmanifest` + biểu tượng `app/` (bản đồ Việt Nam, chấm vàng Hà Nội / xanh TP.HCM; dựng bằng script SVG ⇒ PNG) + `sw.js` (trang / script lấy mạng trước, mất mạng ⇒ bản lưu;
  dữ liệu Apps Script không qua service worker, trang tự nhớ bản đọc gần nhất). Nút **Cài app**: Chrome / Android ⇒ hộp cài của trình duyệt, iPhone / trình duyệt trong Zalo… ⇒ hướng dẫn từng bước.
  Đổi quy tắc lưu ⇒ tăng `V` trong `sw.js`.
- **Thống kê theo Giá trị / Số lượng** (nút trên cùng) và **loại sản phẩm** (ô chọn: Dao · Slit · Stab · Crescent · Chỉ khâu · Nylon…) — áp cho màu bản đồ, số liệu, sản phẩm trúng,
  theo tháng, theo miền, tỉnh dẫn đầu, top bệnh viện, thẻ bệnh viện.
- **Bệnh viện trên bản đồ**: bấm tỉnh ⇒ chấm từng bệnh viện (vị trí theo quận / phường trong địa chỉ — `vn-dist.js`; không thấy ⇒ tâm tỉnh cũ), to theo chỉ số, vòng vàng = top 10, tên tự tránh chồng;
  bấm chấm ⇒ chi tiết. Điện thoại: bản đồ ghim trên cùng khi cuộn danh sách, 2 ngón để phóng to.

- Bản đồ 34 tỉnh / thành (từ 01/07/2025), đường nét đứt = 63 tỉnh cũ, Hoàng Sa · Trường Sa. Màu: Hùng Vĩ (xanh dương) · iCare (xanh ngọc) · cả 2 (tím); đậm hơn = giá trị cao hơn; số trên tỉnh = số gói.
- **Nhóm sản phẩm trúng**: Dao Slit / Stab / Crescent / khác · Chỉ Nylon / Polypropylene / PGA / Silk / Polyester (chỉ khâu theo `products.js` — bảng mã catalogue MANI trong MMH Library).
  Lọc nhanh: Dao / Chỉ khâu ở thanh trên, bấm 1 nhóm trong "Sản phẩm trúng" để chỉ xem nhóm đó.
- **Bệnh viện trúng nhiều nhất**: tab Giá trị · Dao · Slit · Stab · Crescent · Chỉ khâu · Nylon… (theo số lượng); rê chuột ⇒ tô viền tỉnh.
- Bấm tỉnh ⇒ phóng to, bóng tròn theo tỉnh cũ, danh sách **bệnh viện trúng** (gói, ngày trúng gần nhất, hiệu lực, sản phẩm). Bấm bệnh viện ⇒ hiệu lực hợp đồng, **gói trúng gần nhất**
  (thanh tiến độ, sản phẩm · SL · đơn giá), cơ cấu sản phẩm, **lịch sử trúng** mọi năm (từ FY65, bật xem cả gói trượt / chờ).
- Quay lại: nút **‹** ở góc bản đồ / tiêu đề bảng, Esc, bấm ra biển, nút Back trình duyệt / điện thoại. Link `#<Tỉnh>` hoặc `#<Tỉnh>/<Bệnh viện>` mở thẳng.
- Lọc: FY (từ FY67) + quý, NPP, Dao / Chỉ khâu, Trúng thầu / mọi gói tham dự. `2d.html` = chuyển hướng về `index.html` (link cũ).
- Bản 3D (deck.gl) thử ngày 03/11/2026 đã bỏ theo yêu cầu người dùng (xem lịch sử git nếu cần). Dòng ghi chú nguồn dữ liệu cuối trang đã bỏ (người dùng yêu cầu).

## Cập nhật 22/12/2026 (2) — 3 nhóm phủ hết thị trường (v85, người dùng chốt)
- Tổng quan ▸ **Tổng thị trường** chỉ còn 3 nhóm, cộng đủ 100%: **Existing Tender** (đã có kết quả, MANI đang cung cấp; 2 màu: từ FY trước · có kết quả trong FY này) · **Đã ra hồ sơ** (Pending Tender: đang mời thầu hoặc đang chấm) · **Chưa ra hồ sơ** (chưa có gói thầu mới).
  Khối doanh số bên trái và màn Hoạt động Sales dùng cùng 3 nhóm, cùng màu (`fl3`, `.z-* / .f-*` trong v71.css); Expected / Not Yet Updated nằm trong Chưa ra hồ sơ.
- Cách chia 1 dòng bệnh viện × nhóm hàng (`dmCut`): đang có gói mở / chấm ⇒ cả dòng vào Đã ra hồ sơ; không thì phần MANI đang cung cấp vào Existing, phần còn lại (hãng khác) vào Chưa ra hồ sơ.
- v86 (người dùng: "NPP tham dự chỉ là tập con của một bước, không tách riêng"): Đã ra hồ sơ chia theo BƯỚC **Đang mời thầu** · **Đang chấm thầu** (2 màu xanh dương); NPP của MMH dự, chưa rõ danh mục là dòng "trong đó" của bước (`pnRows`).
  Bước = phần tử thứ 7 của `rev.cells` + mã `ty` (`bidm` NPP dự, còn đang mời · `pdc` chưa rõ danh mục, đang chấm); dữ liệu cũ ⇒ suy theo mã (`dmStep`).
- v87 (rà độ phủ, 22/12/2026): Chưa ra hồ sơ tách **Đến kỳ thầu lại** (hợp đồng đã hết / hết trong FY này / chưa rõ hạn) · **Còn hạn sau FY này** (hãng khác đang giữ). Còn hiệu lực xét theo ngày hết hạn, không theo số tháng làm tròn;
  hợp đồng MANI chưa rõ hạn ⇒ 12 tháng từ ngày có kết quả; gói đang mở mà hồ sơ chưa ghi số lượng vẫn có trong danh sách và số bệnh viện. Phạm vi = bệnh viện đã thấy có gói thầu nhóm hàng MMH (không gồm phòng khám, bệnh viện tư mua trực tiếp).
- v89 (người dùng): 2 nhóm lớn **Existing Tender** · **Cơ hội thầu** (= Đã ra hồ sơ + Chưa ra hồ sơ, gồm cả khách MANI đến kỳ thầu lại nên không gọi "khách hàng mới"). Bản v88 vẽ khối ô (treemap) đã bỏ: người dùng thấy xấu, không làm lại kiểu này.
- NPP dự hay không, Renew / New, Sales đã cập nhật, đến hạn, hợp đồng đã hết… là **nhãn** (`dmTags`): hiện ở từng dòng và để lọc sau khi bấm 1 nhóm, không tạo nhóm mới.

## Cập nhật 22/12/2026 — Existing · Renew · New (v71, người dùng)
- Mỗi dòng hàng (bệnh viện × loại SP, kho Thị trường thầu) thuộc vòng đời: **Existing** (MANI đang cung cấp) · **Renew** (hợp đồng MANI hết ≤ 12 tháng / đã hết / đang thầu lại) · **New** (hãng khác đang giữ);
  Renew / New tách **Đang dự thầu** (hệ thống tự cập nhật từ muasamcong) · **Đã nhập kỳ vọng** (Sales đã cập nhật) · **Cần follow up** (chưa có thông tin). Mục thứ 4 **Đang dự thầu** chia: đang mời thầu · đã đóng / mở thầu · NPP của MMH đang dự.
- Bảng bên (tab "Follow up", V66 ▸ `html`): 4 ô mục; Existing = theo miền, tỉnh (độ phủ: BV dùng MANI / BV có mua), tỉnh có mua chưa có MANI; Renew / New = lọc trạng thái + xếp theo tiềm năng (tiền / năm) hoặc hạn HĐ.
- Khối doanh số bên trái (FA.split ▸ `sg`): Existing (gói MANI chạy trong FY, kể cả trúng từ năm trước) · Renew · New, mỗi nhóm Đang dự thầu · Kỳ vọng · Chưa cập nhật; dưới là **Hợp đồng hết hạn 12 tháng tới** (chuyển từ Thị trường sản phẩm; MANI đang giữ = Renew, hãng khác = New).
- "Đang dự thầu" trước luôn trống: dòng NPP chưa có kết quả không có tháng bắt đầu ⇒ doanh số 0 — sửa ở mmh-backend `MMH_FcCore.gs` (tháng sau mở thầu / HĐ cũ hết / tháng hiện tại).
- Bỏ nút phóng to / thu nhỏ bản đồ. Nhúng trong Tender Result: 1 chế độ xem (bỏ Cơ hội Sales cập nhật · Hoạt động Sales), nhóm sản phẩm theo thanh của Tender Result (`TMG`), ẩn Thông báo / Đọc lại / tên người dùng (đã có ở Tender Result). Tender Map mở riêng cũng chỉ còn 1 chế độ xem (người dùng chốt 22/12/2026, v71b); link cũ `?v=fu|act|pk` mở bản đồ thị trường.
- v71c (22/12/2026, người dùng): **Hợp đồng hết hạn 12 tháng tới** chuyển từ khối bên trái sang đầu tab **Tổng quan** (khối lớn, tab MANI đang giữ · Hãng khác đang giữ · Tất cả, biểu đồ đổi theo tab, bấm cột ⇒ danh sách tháng đó xếp theo tiềm năng).
  Ô tỉnh + danh sách khi bấm 1 nhóm SP: mỗi bệnh viện thuộc đúng 1 mục — **MANI đang cung cấp** · **Hãng khác đang cung cấp** (HĐ còn hiệu lực) · **Đang thầu lại** · **HĐ đã hết, chưa ra thầu** (thay "BV đang trúng · Đang dự thầu · HĐ sắp hết"), mặc định xếp theo tiềm năng (tiền / năm).
- v71d (22/12/2026, người dùng): mọi chỗ dùng đúng 3 nhóm như khối bên trái — **Existing** (HĐ MANI còn > 12 tháng / chưa rõ hạn) · **Renew** (HĐ MANI hết ≤ 12 tháng / đã hết / đang thầu lại) · **New** (hãng khác đang giữ), không trùng nhau (`V43.segRow`).
  Mỗi bệnh viện có 3 nhãn (`V43.tagsHtml`): Sales đã / chưa cập nhật · số hoạt động trong kỳ đang chọn (lượt gặp khách CRM + lần Sales cập nhật, đổi theo kỳ ở thanh trên) · hồ sơ thầu (chưa ra hồ sơ / có kế hoạch / đang mời thầu / đã đóng thầu / NPP đang dự). "Mọi dòng hàng" ⇒ "Tất cả hàng hóa".
- Kiểm thử: `tools/map_test_v71.js` (map_test_v66 / v69 kiểm giao diện cũ, không còn dùng).

## Cập nhật 17/12/2026 — mục "Theo dõi KQ" + xem hồ sơ từng bước Chuyển đổi (v69)

- Gói đã ra hồ sơ mời thầu (kho: Mã nhóm M, hoặc K có tín hiệu TBMT) hoặc NPP của MMH đang dự / đã mở thầu (B) ⇒ mức 6 **Theo dõi KQ**, không còn gắn Gấp / Sớm.
  Cũng tính Theo dõi KQ khi Theo dõi thầu của dòng hàng đang ở "Đang dự thầu" (cột fu của kho). Gấp chỉ còn: có kế hoạch LCNT mới, HĐ đã hết / hết trong 3 tháng mà chưa ra hồ sơ. `V43.isFk` · `V43.rk` (thứ tự Gấp ⇒ Theo dõi KQ ⇒ Sớm…) · `V43.mx` (gộp mức nhiều dòng hàng — không dùng Math.max).
  Cần follow up: ô + nút lọc "Theo dõi KQ"; cơ sở vừa có dòng Gấp / Sớm vừa có dòng đang thầu ⇒ hiện ở mức Gấp / Sớm, dòng đang thầu gắn chữ "theo dõi KQ".
- Thẻ dòng hàng (Tiến trình): mức theo tiến trình thật (bước 5–6 ⇒ Theo dõi KQ). Gói của dòng hàng: gói đang chạy bắt đầu sau gói đã có kết quả = chu kỳ mới, được chọn làm gói hiện tại.
- Dải "Hồ sơ gốc · Chuyển đổi": tên bước là nút ⇒ khung chi tiết (tài liệu + thông tin đã đọc: kế hoạch, HSMT, biên bản / nhà thầu, kết quả — `MSCX.pane`).
  Bỏ vòng quay "đang tải" vô hạn: chỉ quay khi app đang đọc gói thầu; còn lại ghi rõ (đã đọc HSMT, chờ tải biên bản, chờ máy Agent, chưa thấy gói, lỗi đọc + Thử lại) và luôn kèm link trang gói.
- Khung "Số lượng trúng thầu · thị phần MANI" (thẻ trên bản đồ + viên thu gọn): đang mở 1 cơ sở ⇒ số lượng trúng + thị phần CHỈ của cơ sở đó (`COV.winH`, hrows của kho khớp tên / tên cũ);
  xem tỉnh ⇒ theo tỉnh; không chọn ⇒ địa bàn / toàn quốc.
- Tìm thông minh dùng chung `SM` (bỏ dấu, từ theo thứ tự bất kỳ, khớp đầu từ, viết tắt bv · bvdk · ttyt · rhm · tw · hn · hcm · sg · dn · hp · ct · brvt, số TBMT / mã khớp mọi đoạn):
  ô tìm chính (gõ tên tỉnh / tên tỉnh cũ ⇒ tỉnh hiện đầu danh sách, chọn = mở cả tỉnh), ô tìm bệnh viện trong tỉnh, Theo dõi thầu, khách hàng (Hoạt động), gói thầu + chủ đầu tư, nhà thầu, ô chọn tỉnh.
  Ô tìm mới ⇒ dùng `SM.ok(q, chữ)` / `SM.provs(q)`, không so chuỗi con `indexOf`.
- Tender Result (kqtt v38): cùng luật `smOk` cho ô tìm nhóm sản phẩm, danh sách hàng hóa, Tiến độ thầu, Nhà thầu, bảng chi tiết; Thông số kỹ thuật dùng `smMatch` của spec.js.
- Kiểm thử: `tools/map_test_v69.js` (+ sửa v59 / v61 / v66 theo cách mới).

## Cập nhật 14/12/2026 — phần giữa = danh sách cần follow up (v68)
- Người dùng: "phần giữa phải đập vào mắt địa bàn nào cần follow up sát sườn, mang lại bao nhiêu tiền; bỏ Tổng hợp Sales / Xếp hạng BV; bản đồ thu nhỏ; có Smart Search".
- Tab đầu tiên **Cần follow up** (mặc định, khối `V66` trong `app.js`, CSS `v66.css`): 3 ô mức Gấp · Sớm · Chuẩn bị (tiền / năm, số cơ sở, số chưa cập nhật) ·
  bảng **Theo Sales** (quản lý, toàn quốc) · danh sách chủ đầu tư xếp theo mức gấp rồi số tiền: lý do (đang mời thầu / kế hoạch mới / NPP đang dự / HĐ hết hạn),
  dòng hàng + nhu cầu / năm, tiền / năm theo giá MMH (cơ hội = phần hãng khác giữ, `wMkFac ▸ opp`; + doanh số MANI cần giữ khi HĐ sắp hết), tình trạng Sales (đã cập nhật · lần gặp khách gần nhất).
- Tìm thông minh `#v66q` (bỏ dấu, viết tắt bv / ttyt / hcm…, khớp tên · tỉnh · PIC · hãng; gợi ý tỉnh ⇒ chọn tỉnh). Bấm tỉnh trên bản đồ ⇒ danh sách cùng tỉnh. Bấm 1 dòng ⇒ chi tiết cơ sở.
- Máy tính: cột bản đồ thu nhỏ (`minmax(240px,22%)`); nút `#v43-btn` / `#v56-btn` ẩn. Kiểm thử: `tools/map_test_v66.js`.

## Cập nhật 04/11/2026 — KQTT toàn quốc · tra cứu cơ sở y tế · Theo dõi thầu

- **Nguồn thứ 3 — KQTT thị trường** (file tender tổng `1lI1s1nE…` ▸ sheet *Data xử lý*: KQTT dao nhãn khoa MỌI hãng trên bệnh viện công lập, từ 01/2023):
  đọc qua web app Hùng Vĩ `?action=kqttMap&from=202209` (`mmh-backend/backends/tender-hungvi/MMH_KqttMap.gs`). **Bỏ trùng theo số TBMT**: gói KQTT có TBMT (bỏ hậu tố `-01`)
  đã xuất hiện ở file iCare / Hùng Vĩ ⇒ bỏ cả gói, chỉ tính theo NPP. Màu KQTT `#B4532A`. Bộ lọc nguồn: Mọi nguồn · 2 NPP · Hùng Vĩ · iCare · KQTT thị trường;
  **Hãng**: Mọi hãng · MANI · Hãng khác (NPP = MANI; KQTT theo Manufacturer / mã `M…`); kỳ thêm **Mọi năm** (từ FY64) và FY64–FY66. Khối **Hãng trúng** = thị phần theo SL / giá trị.
- **Danh mục cơ sở y tế công lập** `csyt.js` (1.233 cơ sở: bệnh viện, TTYT, PKĐK khu vực…; tên, loại, chuyên khoa, tuyến, tỉnh mới + cũ, địa chỉ, **toạ độ thật** từ OpenStreetMap).
  Dựng bằng `python3 -I tools/csyt_build.py --kqtt <file KQTT.xlsx>` (OSM bản xuất HOT + bên mời thầu KQTT + `tools/csyt_seed.csv` bệnh viện lớn OSM thiếu). Số giường / hạng: chưa có nguồn mở (cột `beds` / `rank` trống).
  Bệnh viện có gói thầu được nối với danh mục (cùng tỉnh, tên khớp gần đúng — `sameName`: bỏ dấu, mở viết tắt BV / BVĐK / TTYT, khác chuyên khoa / số hiệu ⇒ khác cơ sở) ⇒ chấm trên bản đồ theo toạ độ thật.
- **Ô tìm** (thanh trên, Ctrl/⌘ + K): bỏ dấu, hiểu viết tắt (`bv mat nghe an`, `ttyt anh son`, `bvdk tinh`), khớp tên / tỉnh mới / tỉnh cũ / địa chỉ; nhãn NPP · KQTT · Theo dõi.
  Chọn ⇒ chi tiết cơ sở: **Thông tin cơ sở** (loại, tuyến, địa chỉ, tỉnh, quy mô, lượng trúng theo FY, Google Maps) + gói trúng gần nhất + hãng trúng + lịch sử dao & chỉ khâu (mọi nguồn).
  Cơ sở chưa có gói thầu vẫn mở được (chấm xám).
- **Chế độ Theo dõi thầu** (nút *Kết quả thầu | Theo dõi thầu*): **chỉ tài khoản email công ty** @manimedicalhanoi.com / @mani.inc (người dùng chốt 04/11/2026)
  — đăng nhập email + mã 6 số qua Training Hub, phiên `localStorage.mmh_tk` dùng chung Report Hub / CRM (đã đăng nhập ở 2 app đó thì vào thẳng). Người cập nhật = tên trong phiên.
  Phần Kết quả thầu (NPP + KQTT) vẫn xem không cần đăng nhập.
  Ghi / đọc sheet ẨN **FOLLOW UP TENDER** của backend CRM Surgical VN (`crm-surgical/MMH_TenderFU.gs`: `fuList` / `fuSave`). Mỗi lần cập nhật = 1 dòng mới (giữ đủ lịch sử, không xoá):
  cơ sở · tên gói · TBMT · loại SP (Dao nhãn khoa · Chỉ khâu · Ghim da Manipler · Hook = móc mở vùng bè · Micro Forceps = kìm vi phẫu) · mã + SL ước tính (`codes.js` từ MMH Library: 114 mã dao, 187 mã chỉ, 4 mã ghim da, 10 mã kìm vi phẫu, mã Hook MTH-S — hồ sơ dịch catalogue S0017 / flyer S0038; `python3 -I tools/codes_build.py <mmh-library>`) ·
  **giai đoạn** 1 Giới thiệu → 2 Lên danh mục → 3 Chốt cấu hình → 4 Ra báo giá → 5 Ra HSMT → 6 Đang chấm thầu → 7 Đã trúng / 8 Đã trượt / 9 Huỷ · mốc dự kiến · giá trị ước tính · tình hình (chữ tự do).
  Bản đồ tô tỉnh theo số gói, chấm cơ sở theo giai đoạn; bảng bên: số gói, theo giai đoạn (bấm để lọc), tỉnh, mốc sắp tới, cập nhật gần đây; lọc Mọi PIC / Của tôi, Đang theo dõi / Đã trúng / Trượt – dừng.
  Ghi không chờ: hiện ngay, gửi nền theo hàng đợi `localStorage.tm_fu_outbox_v1` (cùng `rid`, mất mạng tự thử lại, lỗi ⇒ chip đỏ Thử lại / Bỏ).
- **Kiểm thử**: `python3 -m http.server 8771` rồi `NODE_PATH=$(npm root -g) node tools/map_test.js [thư mục ảnh]` (backend giả lập `tools/map_mock.js`; `KQTT_JSON=<file>` để dùng dữ liệu kqttMap thật — không đưa vào repo).

## Cập nhật 04/11/2026 (2) — giao diện gọn sau review

- Thanh trên: ô tìm · *Kết quả thầu | Theo dõi thầu* · **Kỳ** (ô chọn: Từ FY67 / Mọi năm / FYxx / quý) · Giá trị | Số lượng · **Bộ lọc** (nguồn, hãng, loại SP, chỉ gói trúng / mọi gói, tô màu,
  ranh giới tỉnh cũ). Bộ lọc đang bật hiện thành nhãn có × dưới thanh trên.
- **Tô màu theo thị phần MANI** (Bộ lọc ▸ Tô màu): tỉnh màu cam (hãng khác nhiều) ⇄ xanh (MANI nhiều), số trên tỉnh = % MANI; bảng bên có “Thị phần MANI theo tỉnh”.
- Chi tiết cơ sở tách **hợp đồng MANI** và **hãng khác đang có hợp đồng**, gói MANI / hãng khác trúng gần nhất, lịch sử gắn nhãn hãng. Không có gói trong kỳ ⇒ gợi ý gói gần nhất + “Xem Mọi năm”.
- Trong tỉnh: chấm xám = cơ sở y tế công lập chưa có gói (bấm xem thông tin). Chú giải thu gọn được (tự thu khi vào tỉnh). Top bệnh viện có ▲▼ so với kỳ trước và nút **+ Theo dõi**.
- Điện thoại: thanh trên gọn (logo · tìm · bộ lọc), bản đồ toàn màn hình, bảng chi tiết **trượt từ dưới lên** (kéo / bấm thanh để mở rộng).
- Hướng dẫn từng bước lần đầu mở app; nút **?** để xem lại. Bỏ ghi chú kỹ thuật về gói KQTT trùng TBMT.

## Cập nhật 04/11/2026 (3) — phân tích & xuất

- Bảng bên có tab **Tổng quan · Thầu lại · Giá trúng · Hiệu quả NPP · Dự báo** (theo toàn quốc hoặc tỉnh đang xem, áp bộ lọc):
  - **Thầu lại**: hợp đồng MANI / hãng khác hết hạn trong 12 tháng tới (+ vừa hết hạn ≤ 3 tháng), nhóm theo tháng, mời thầu dự kiến ≈ hết hạn − 3 tháng;
    nút **+ Theo dõi thầu lại** mở hộp theo dõi điền sẵn tên gói, mã + SL (hợp đồng hãng khác: SL + ghi chú hãng / mã / đơn giá đang dùng), mốc, ghi chú. Chưa đăng nhập ⇒ đăng nhập xong tự mở tiếp.
  - **Giá trúng** (dao): giá TB có trọng số MANI ⇄ hãng khác theo loại dao, theo hãng (thấp – cao), theo FY; danh sách cơ sở chuyển từ MANI sang hãng khác.
  - **Hiệu quả NPP**: Hùng Vĩ / iCare — tham dự, trúng, trượt, chờ, tỉ lệ trúng, giá trị, thị phần MANI ở miền phụ trách; theo quý, theo tỉnh.
  - **Dự báo**: hợp đồng MANI còn hiệu lực ⇒ SL ÷ số tháng thực hiện mỗi tháng (12 tháng tới), theo nguồn, theo nhóm SP — để đối chiếu file Dự trù NPP.
- **Theo dõi thầu tự khớp kết quả**: gói theo dõi có số TBMT trùng gói trúng (KQTT / NPP) — hoặc chưa có TBMT, đang ở giai đoạn 4–6 và cơ sở có gói trúng phê duyệt sau ngày bắt đầu theo dõi —
  hiện “Đã có kết quả: MANI trúng / <hãng> trúng” + nút **Ghi kết quả** (điền sẵn giai đoạn 7 / 8, hãng, mã, SL, đơn giá). Bảng bên Theo dõi có mục “Đã có kết quả thầu — cần cập nhật”.
- Nút **Xuất** (thanh trên): **Excel** (SheetJS 0.18.5 từ cdnjs, tải khi bấm) — sheet Bộ lọc, Gói thầu (từng SP), Bệnh viện, Tỉnh, Thầu lại, Giá trúng dao, Chuyển sang hãng khác,
  Hiệu quả NPP, Dự báo tiêu thụ; **ảnh bản đồ PNG** (đúng khung đang xem, tiêu đề + chú giải bộ lọc).
  Kiểm thử Excel: `XLSX_JS=<đường dẫn xlsx.full.min.js> NODE_PATH=$(npm root -g) node tools/map_test.js` (cdnjs bị chặn trong môi trường kiểm thử; `npm pack xlsx@0.18.5`).

## Cập nhật 04/11/2026 (4) — nhắc việc, CRM, tách file, CI

- **Nhắc việc Theo dõi thầu** (backend `crm-surgical/MMH_TenderFU.gs` v1.3): mỗi sáng (~08:00, trừ CN) gói có mốc dự kiến trong 3 ngày tới / quá mốc chưa cập nhật,
  hoặc ≥ 30 ngày chưa cập nhật (kèm trưởng nhóm) ⇒ thông báo ở nút **Nhắc tôi** của Report Hub / CRM; bấm ⇒ mở Tender Map `?v=fu#<Tỉnh>/<Cơ sở>` (đúng cơ sở, chế độ Theo dõi thầu).
  Thứ Hai: email danh sách gói đang theo dõi cho từng PIC + email tổng cho trưởng nhóm.
- **CRM Surgical trong chi tiết cơ sở** (đã đăng nhập): địa bàn khớp tên + tỉnh ⇒ mã, PIC, lượt gặp 12 tháng (5 lượt gần nhất, phản hồi), người liên hệ (CBC, không SĐT), đơn hàng 12 tháng (`fuCrm`).
- Mã trang tách khỏi `index.html`: `app.css` (giao diện) + `app.js` (mã). Đổi 2 file này ⇒ tăng `?v=` trong `index.html` và trong `CORE` của `sw.js` (cùng `V`).
- **Kiểm thử tự động** (GitHub Actions `.github/workflows/map-test.yml`): mỗi PR đổi `map/**` / `tools/map_*.js` chạy `tools/map_test.js` (Playwright 1.48.2 + SheetJS 0.18.5, backend giả lập); lỗi ⇒ xem ảnh chụp trong Artifacts.

## Cập nhật 05/11/2026 — màu theo tiến độ · cảnh báo hợp đồng sắp hết hiệu lực

- Chế độ **Theo dõi thầu**: tỉnh tô màu theo **giai đoạn đang theo dõi xa nhất** (1 Giới thiệu → 6 Chấm thầu: xanh nhạt → xanh đậm → cam; 7 Đã trúng xanh lá,
  8 Đã trượt đỏ, 9 Dừng xám), chấm cơ sở cùng màu; chú giải liệt kê đủ 9 giai đoạn, tooltip tỉnh đếm gói theo giai đoạn.
- **Cảnh báo**: hợp đồng MANI hết hiệu lực trong 6 tháng tới (hoặc vừa hết ≤ 3 tháng) mà cơ sở **chưa có gói theo dõi** đang chạy, hoặc gói theo dõi đã **≥ 30 ngày chưa cập nhật**
  ⇒ khối đỏ đầu bảng bên (nút **+ Theo dõi thầu lại** điền sẵn / **Cập nhật**), tỉnh có vòng đỏ nhấp nháy (tỉnh chưa có gói theo dõi hiện huy hiệu "!"),
  cơ sở có viền đỏ nét đứt, số cảnh báo trên nút *Theo dõi thầu* (cả khi đang xem Kết quả thầu). Hợp đồng hãng khác sắp hết hạn chưa ai theo dõi = mục "cơ hội" thu gọn bên dưới.
  Tab Thầu lại gắn nhãn "Chưa theo dõi". Cần đăng nhập (dữ liệu theo dõi chỉ tài khoản công ty xem được).

## Cập nhật 05/11/2026 (2) — Hoạt động Sales · cơ sở tư nhân · tự cập nhật

- Chế độ thứ 3 **Hoạt động** (nút *Kết quả thầu | Theo dõi thầu | Hoạt động*, link `?v=act`; chỉ tài khoản email công ty — ai đăng nhập cũng xem toàn bộ dữ liệu của Viet Ha và Khang):
  đọc CRM Surgical `fuVisits` (backend `crm-surgical/MMH_VisitMap.gs`): danh sách khách 1. CUSTOMER CODE + mọi lượt việc khách hàng 6. WEEKLY REPORT từ 01/09/2025.
  - Chọn **kỳ** (FY · quý · từng tháng), **PIC** (Cả nhóm · Viet Ha · Khang), **loại** (Viếng thăm | Mọi việc), **trạng thái** (Đã làm | Cả kế hoạch).
  - Chỉ tính **Viet Ha (tím xanh) và Khang (cam)** — lượt của quản lý, Admin, tài khoản TEST không lên bản đồ.
  - Tỉnh tô **màu PIC, đậm / nhạt theo số lượt viếng thăm**; chấm khách màu PIC, to theo số lượt, vòng vàng = top 10; chấm xám = khách chưa gặp trong kỳ.
  - Bảng bên: số lượt, khách được gặp / tổng, tỉnh, % lượt có ảnh, **theo PIC**, lượt theo tháng, **khách gặp nhiều nhất**, **khách lâu chưa gặp** (≥ 90 ngày), lượt gần đây.
  - Bấm chấm / tìm tên khách ⇒ **lịch sử chăm sóc** (mọi lượt: hoạt động, kết quả, phản hồi, bước tiếp theo, ảnh — `fuVisitLog`) + **lịch sử thầu** (cơ sở công lập đã nối với danh mục).
  - **Định vị khách**: ghim tay (sheet ẩn *TENDER MAP · VỊ TRÍ ĐỊA BÀN*, `fuLocSave`) > cơ sở trong danh mục (toạ độ thật) > cụm GPS ảnh viếng thăm (trung vị, ≥ 50% điểm trong 1,5 km) > phường / quận trong địa chỉ > tâm tỉnh.
    Nút **Ghim trên bản đồ** (bấm vào vị trí đúng), **Gắn cơ sở khác** (chọn cơ sở trong danh mục), **Sửa tên chuẩn**.
- **Tên chuẩn** khách hàng: bảng `VM_STD` (backend `crm-surgical/MMH_AccNames.gs`, 292 khách của 2 PIC: tên đúng ngoài đời + loại công lập / tư nhân / NPP) > cột "Tên chuẩn" sửa trên app >
  tự chuẩn hoá (viết hoa đầu từ, mở BV / BVĐK / PK / TTYT…). Tên gốc CRM vẫn tìm được.
- **Cơ sở tư nhân** (theo `VM_STD`): khách chưa có trong danh mục cơ sở công lập được thêm vào danh mục (nhãn *Tư nhân · CRM*); khách khớp bệnh viện tư trong danh mục OSM (Mắt Sài Gòn, Cao Thắng…) ⇒ đánh dấu tư nhân.
  Theo dõi thầu của cơ sở tư nhân dùng giai đoạn mua sắm riêng: **11 Giới thiệu → 12 Demo → 13 Đề xuất từ chuyên môn → 14 Ký hợp đồng → 15 Sử dụng hàng** (18 Không thành công · 19 Dừng),
  không có ô TBMT; bản đồ / chú giải / bảng bên tách *thầu công lập* và *mua sắm tư nhân*. Nút **+ Thêm cơ hội mua sắm** trong chi tiết khách tư nhân.
- **Tự cập nhật**: trang đang mở đọc lại 3 nguồn thầu (iCare, Hùng Vĩ, KQTT) + Theo dõi thầu + Hoạt động mỗi ~5 phút (và khi quay lại tab sau ≥ 2 phút); không đọc lại khi đang gõ / mở hộp thoại / đang ghim.
  Sales lưu việc trên CRM ⇒ bản đồ Hoạt động đổi ở lần đọc kế (backend đệm theo dấu của 2 tab CRM).
- Vòng nhấp nháy cảnh báo hợp đồng sắp hết hiệu lực đổi sang **đỏ hồng `#FF1F5A`** (viền sáng) — màu nâu cũ trùng màu KQTT, khó nhận ra.

## Cập nhật 08/11/2026 — độ phủ địa bàn · ảnh đi địa bàn · hiện tức thì · bảng bên gọn

- **Độ phủ** (Hoạt động ▸ *Độ phủ cơ sở trúng thầu*): các cơ sở **MANI đã trúng thầu** (hoặc **có KQTT dao / chỉ khâu, mọi hãng**) đã được Sales chăm sóc trong kỳ chưa —
  tỉnh tô cam (ít) ⇄ xanh lá (đủ), số trên tỉnh = đã chăm sóc / tổng, chấm đỏ = chưa chăm sóc; bảng bên: 4 ô số, theo tỉnh, danh sách chưa chăm sóc theo ưu tiên (hợp đồng sắp hết hạn trước).
- **Ảnh + lần gặp gần nhất**: rê chuột vào khách (Hoạt động) hoặc bệnh viện (Kết quả thầu / Theo dõi thầu) ⇒ ảnh đi địa bàn gần nhất + kết quả, bước tiếp theo; chi tiết khách / cơ sở có thẻ ảnh ở đầu.
- **Hiện tức thì**: bấm khách / bệnh viện không còn chờ máy chủ — dùng 3 lượt gần nhất có sẵn và bản lưu trên máy, đọc mới ở nền (backend `crm-surgical/MMH_VisitMap.gs` v1.1).
- **Bảng bên gọn**: số chính ở trên, dòng điểm chính thay đoạn văn, xếp hạng / biểu đồ / danh sách phụ thành mục thu gọn (nhớ mở / đóng).

## Cập nhật 11/11/2026 (4) — rà soát theo 3 mục đích: theo dõi thầu · Sales cập nhật · quản lý xem hiệu quả (v24)
- **So sánh theo Sales** (quản lý; ở Hoạt động và Theo dõi thầu khi xem cả nhóm): cột = Sales, dòng = Lượt viếng thăm · Khách phụ trách đã gặp (% và số) ·
  Gói đang theo dõi · Lần cập nhật trong kỳ · Gói > 30 ngày chưa cập nhật · NPP trúng ở địa bàn · Doanh số ước tính FY. Theo kỳ đang xem, theo tỉnh đang chọn;
  bấm tên 1 Sales ⇒ xem riêng địa bàn đó. Sales đăng nhập chỉ thấy cột của mình ("Kết quả của …").
- **Theo dõi thầu**: bảng bên xếp lại — 3 ô số (gói đang theo dõi · cơ sở · cập nhật 7 ngày) + nút to **+ Thêm gói theo dõi** ⇒ gói đã có kết quả cần cập nhật ⇒ hợp đồng sắp hết hạn
  ⇒ So sánh theo Sales ⇒ chi tiết. Bỏ ô dao / chỉ ước tính (trùng thẻ doanh số) và nút Thêm gói trùng ở thanh trên. Hàng nút giai đoạn đếm đúng tỉnh đang xem (trước đếm cả nước).
- **Chi tiết cơ sở**: nút chính to — có 1 gói đang mở ⇒ **Cập nhật gói: <giai đoạn>** + "+ Gói khác"; chưa có ⇒ **+ Thêm gói theo dõi**. Địa chỉ quá dài (file NPP dính tên gói) cắt gọn.
- **Kết quả thầu**: kỳ hiện tại chưa có gói ở tỉnh / toàn quốc (đầu FY, KQTT cập nhật chậm) ⇒ thông báo ngay đầu bảng "FY68 chưa có gói trúng ở … KQTT toàn quốc mới cập nhật đến mm/yyyy"
  + nút **Xem FY67** · **Xem mọi năm**.
- **Hoạt động**: số "khách phụ trách đã gặp" ở bảng bên = thẻ trên bản đồ (cùng bỏ NPP; trước lệch 290 / 292).

## Cập nhật 11/11/2026 (3) — đăng nhập mật khẩu · điện thoại không che bản đồ · chống nhập trùng · mở nhanh (v23)
- **Đăng nhập email + mật khẩu**: màn hình đầu có ô Email + Mật khẩu (trình duyệt / app nhớ và tự điền); chưa có / quên mật khẩu ⇒ **Nhận mã qua email** như cũ,
  đăng nhập bằng mã xong app mời **Đặt mật khẩu cho lần sau**. Chrome / Edge / Android: đã lưu mật khẩu thì phiên hết hạn tự đăng nhập lại (không hỏi).
  Phiên còn < 25 ngày tự gia hạn 30 ngày. Bấm tên ở thanh trên ⇒ Đặt / đổi mật khẩu · Đăng xuất (bấm 2 lần, không dùng hộp hỏi của trình duyệt).
  Máy chủ: Training Hub v3.43 (`rhAuthPw` / `rhAuthPwSet` / `rhAuthRenew`, mật khẩu băm + khoá bí mật, sai 5 lần khoá 15 phút; gửi bằng POST, không nằm trên URL).
- **Điện thoại**: thẻ tỷ lệ / doanh số nằm đầu bảng trượt (không nổi trên bản đồ); bỏ nút +/− (phóng to bằng 2 ngón tay), giữ ⌂.
- **Chữ dễ hiểu** thay "độ phủ": Kết quả thầu = **Đã trúng thầu ở đâu** (tỉnh đã có gói trúng · bệnh viện đã trúng), Theo dõi thầu = **Đang theo dõi ở đâu**,
  Hoạt động = **Khách đã gặp trong kỳ** (khách công lập · khách tư nhân, trên tổng khách phụ trách); nút Hoạt động "Khách hàng đã tiếp cận" (v45: xếp theo sao tiềm năng 5 ⇒ 1).
- **Chống nhập trùng**: thêm gói ở cơ sở đã có gói cùng loại sản phẩm đang theo dõi (hoặc cùng số TBMT) ⇒ báo ngay, nút **Cập nhật gói này** (mang theo ghi chú đang gõ)
  hoặc tick "Đây là gói khác"; cập nhật giống hệt lần trước ⇒ không lưu lại. 2 máy cùng nhập ⇒ máy chủ báo trùng (crm-surgical MMH_TenderFU v1.10) ⇒ bảng xử lý
  **Gộp vào gói có sẵn** · Vẫn tạo gói mới · Bỏ (thay hộp confirm).
- **Form nhập trên điện thoại**: toàn màn hình, ô chữ 16px, nút giai đoạn / loại sản phẩm to, nút Lưu luôn ở chân hộp.
- **Mở nhanh**: index.html gọi sẵn 7 lệnh dữ liệu ngay khi trang mở (song song với tải app; app dùng lại qua `window.__PRE`); service worker trả bản lưu của tệp có `?v=`
  (không chờ mạng), trang chờ mạng tối đa 2,5 giây; máy chủ NPP / KQTT đệm kết quả 10 phút (MMH_WinMap v1.1, nút Tải lại bỏ đệm). Đo thật: mỗi lệnh Apps Script 3,3–5,4 giây
  (≈ 2,7 giây là thời gian khởi động của Google); điện thoại giả lập: lần mở sau có bản đồ + dữ liệu sau ~0,8–1 giây (trước ~2,1 giây).

## Cập nhật 11/11/2026 (2) — kỳ mặc định · biểu đồ tròn độ phủ · thanh trên gọn (v22)
- **Kỳ** dùng chung 1 bộ chọn gọn `‹ kỳ ▾ ›` (tab **Tuần · Tháng · Quý · Kỳ (FY)**, Hoạt động thêm **Khoảng ngày**; Kết quả / Theo dõi thêm **Mọi năm**).
  Mặc định: **Kết quả thầu** và **Theo dõi thầu** = kỳ hiện tại (hôm nay thuộc FY68 = T09/2026 – T08/2027; sang 09/2027 tự thành FY69), **Hoạt động** = tháng hiện tại. Vẫn chọn được các kỳ trước.
  Theo dõi thầu lọc theo kỳ: gói có cập nhật trong kỳ, hoặc đang mở (kỳ chứa hôm nay); kế hoạch FY hiện tại luôn tính.
- **Biểu đồ tròn độ phủ** ở thẻ trong bản đồ (thu gọn được, đổi theo tab):
  Kết quả thầu = **tỉnh có ≥ 1 kết quả trúng của NPP trong kỳ ÷ tỉnh NPP phụ trách** (Hùng Vĩ = địa bàn Viet Ha, iCare = Khang) và **bệnh viện NPP trúng trong kỳ ÷ bệnh viện có kết quả trúng ở KQTT toàn quốc** trong địa bàn;
  Theo dõi thầu = bệnh viện / tỉnh có gói theo dõi hoặc kế hoạch FY có giai đoạn (tư nhân: khách tư nhân đang theo dõi ÷ khách tư nhân trong customer list);
  Hoạt động = **khách đã chăm sóc trong kỳ ÷ khách trong customer list của Sales** (CRM Surgical ▸ 1. CUSTOMER CODE), tách công lập · tư nhân + tổng.
- Thanh trên Theo dõi thầu gọn: lọc tình trạng gói (Đang theo dõi · Thành công · Trượt / dừng · Tất cả) chuyển vào **Bộ lọc**; hàng nút giai đoạn chuyển vào bảng bên (không che bản đồ).

## Cập nhật 11/11/2026 — Mới cập nhật · nút giai đoạn · VND / USD · số TBMT theo giai đoạn (v21)
- **Mới cập nhật** (chuông ở thanh trên, có số): ① gói đang theo dõi đã có kết quả (khớp số TBMT / cùng cơ sở sau ngày bắt đầu theo dõi) + nút "Ghi kết quả";
  ② kết quả thầu mới 45 ngày từ sổ **TENDER MAP · GÓI MỚI** của backend (crm-surgical `fuNews`: mỗi giờ ghi gói lần đầu thấy ở file Hùng Vĩ / iCare / KQTT, gói NPP đổi Pending ⇒ Win / Fail),
  theo ngày, lọc MANI trúng · Hãng khác / trượt · NPP dự thầu, đánh dấu "Đang theo dõi"; ③ Sales vừa cập nhật 7 ngày. Link thông báo `?new=1` mở thẳng. Backend còn gửi RH_Notify
  (nút "Nhắc tôi" Report Hub / CRM): gói ở cơ sở đang theo dõi có kết quả ⇒ báo ngay; gói mới khác ⇒ tóm tắt hằng ngày.
- **Hàng nút giai đoạn** (Theo dõi thầu; đầu bảng bên phải / bảng trượt điện thoại — không che bản đồ): **Thầu công lập | Tư nhân · mua sắm** + mỗi giai đoạn 1 nút có số ⇒ bấm để bản đồ + danh sách theo tỉnh
  chỉ còn giai đoạn đó. Đếm cả gói Theo dõi thầu lẫn **kế hoạch FY68** (dòng ② ③ / Đang dự thầu / tư nhân của Follow up by Account đã có giai đoạn); dòng kế hoạch chưa có giai đoạn chỉ hiện ở nút
  "Chưa có giai đoạn" (không làm rối bản đồ).
- **VND | USD** ở thanh trên: mọi doanh số / giá đổi sang USD theo **tỷ giá cố định 26.400** (Excel xuất vẫn VND).
- **Số TBMT**: chỉ hỏi khi gói ở giai đoạn **Đang dự thầu (đã nộp hồ sơ)** — bắt buộc — hoặc đã có kết quả (không bắt buộc); giai đoạn trước không hiện ô này. Tên gói không bắt buộc (tự đặt theo loại SP + năm).
  Kết quả thầu cũ hơn ngày bắt đầu theo dõi (> 60 ngày) không còn bị khớp nhầm thành "Đã có kết quả".
- Gọn: cảnh báo hợp đồng sắp hết hạn 1 dòng / cơ sở (3 dòng đầu + "Xem cả"); cơ sở có kế hoạch FY68 đã có giai đoạn không bị báo "chưa theo dõi"; bảng dự báo ở chi tiết cơ sở gom mã chưa điền vào 1 dòng thu gọn;
  chú giải Theo dõi thầu mặc định thu gọn (màu đã có ở hàng nút).

## Cập nhật 09/11/2026 (2) — Doanh số ước tính · sheet "Follow up by Account" · giai đoạn bán hàng mới (v20)

- **Doanh số ước tính** (khối trong khung bản đồ, chỉ tài khoản công ty): doanh số FY68 của NPP (T09/2026 – T08/2027) + **SL dao / chỉ khâu / ghim da** trong FY,
  chọn **Kênh thầu · Tư nhân · Tất cả**, theo tỉnh đang chọn + địa bàn PIC; thanh màu ① Existing · ② Duy trì · ③ Mở mới · Đang dự thầu · Tư nhân. Điện thoại: nút thu gọn dưới thanh trên.
- Nguồn = sheet **"Follow up by Account"** của CRM Surgical (backend `MMH_FcAccount.gs`, đồng bộ mỗi giờ từ file thầu Hùng Vĩ, I-Care + KQTT toàn quốc; 1 mã / gói = 1 dòng):
  doanh số = SL ÷ hiệu lực × **giá MANI → NPP theo mã** (bảng giá đại lý 01/01/2025 + ghim da 01/10/2025) × số tháng trong FY.
- **Chi tiết cơ sở ▸ Dự báo doanh số FY68**: các mã của cơ sở (nhóm, SL / tháng, số tháng, doanh số, giai đoạn) — bấm 1 dòng để Sales sửa SL, tháng bắt đầu, hiệu lực,
  giai đoạn bán hàng, tiến độ, cơ hội, cấu hình, hãng đề xuất, tiêu chí, ghi chú (dòng ① = hợp đồng đang chạy: không sửa SL); **+ Thêm mã** cho kênh tư nhân / gói mới.
- **Theo dõi thầu**: giai đoạn = danh sách của file kế hoạch FY68 (Chưa tiếp cận → Đã giới thiệu tới chuyên môn → Đang xây cấu hình → Đã gửi báo giá → Đang dự thầu → Đã trúng thầu ·
  Trượt thầu · Không tham dự · Tạm dừng theo dõi); hộp cập nhật thêm **Bắt đầu (tháng)** + **Hiệu lực** để gói đang theo dõi vào doanh số ước tính.
- Tên chuẩn **kìm vi phẫu** (MANI Micro Forceps) theo MMH Library.

## Cập nhật 09/11/2026 — chọn kỳ tuần / tháng / quý / FY / khoảng ngày · thẻ ảnh khi rê chuột · rà công lập / tư nhân (v19)

- **Hoạt động ▸ kỳ**: thanh `‹ kỳ ▾ ›` (nút ‹ › sang kỳ trước / sau cùng loại) mở bảng chọn **Tuần · Tháng · Quý · FY · Khoảng ngày** (từ ngày – đến ngày, nhanh: 7 / 30 / 90 ngày qua, từ đầu FY).
  Lượt lọc theo **ngày** của lượt; biểu đồ tự chia cột theo ngày (≤ 14 ngày) · tuần (≤ 10 tuần) · tháng. *Viếng thăm / Mọi việc · Đã làm / Cả kế hoạch* gom vào 1 nút `▾` ⇒ thanh trên còn 1 hàng.
- **Rê chuột vào địa bàn** (khách CRM) ⇒ thẻ trắng: ảnh đi địa bàn cỡ lớn (ngày chụp, số ảnh) + tên, loại, PIC, công lập / tư nhân, số lượt trong kỳ theo PIC + **kết quả gần nhất**
  (ngày · PIC · loại việc · kết quả · phản hồi · bước tiếp theo). Rê vào **tỉnh** ⇒ ảnh mới nhất trong kỳ của tỉnh + kết quả gần nhất. Chỉ tính lượt của Sales (Viet Ha, Khang).
- **Công lập / tư nhân** (người dùng báo BV Mắt tỉnh Ninh Bình hiện tư nhân): khách tư nhân *Bệnh viện Mắt Thanh Bình* bị ghép **gần đúng** vào *BV Mắt tỉnh Ninh Bình* rồi ghi đè
  loại cơ sở thành tư nhân — cùng lỗi ở ~20 bệnh viện công (Mắt Nam Định / Thái Bình / Phú Thọ / Hải Phòng / TP.HCM, ĐK Bạc Liêu / Long An / Trà Vinh / Cà Mau / Gia Lai…).
  Nay khách CRM chỉ ghép cơ sở **cùng loại** công / tư (bảng `VM_STD`), chỉ khớp **đúng tên chính** (hoặc Sales đã ghim) mới được đổi loại cơ sở; so tên phân biệt
  *thành phố X ≠ tỉnh X*, *Tân Bình ≠ Bình Tân*, quân y / bệnh viện đại học ≠ bệnh viện thường. Danh mục `csyt.js` (`tools/csyt_own.py`): bỏ 50 tên phụ gộp nhầm
  (vd. *BV Phổi Long An ⇐ BV ĐK tỉnh Long An*, *BV Da liễu Bắc Ninh ⇐ Sở Y tế*, *Tâm Trí Sài Gòn (tư) ⇐ BV ĐK Sài Gòn (công)*) ⇒ 37 bên mời thầu KQTT thành cơ sở riêng;
  thêm tư nhân: ĐH Phenikaa, ĐH Nam Cần Thơ, Thành An – Thăng Long, Việt – Bỉ, Mắt Cao Thắng, Phụ sản Mekong, ĐK 115 Nghệ An, Chuyên khoa Mắt Vĩnh Long (theo CRM).
  `VM_STD`: *BV Mắt Hà Đông* = công lập (Sở Y tế Hà Nội, nay thuộc BV Mắt Hà Nội).

## Cập nhật 05/11/2026 (3) — đăng nhập ở màn hình đầu · địa bàn theo PIC · công lập / tư nhân · hãng · tóm tắt tỉnh

- **Đăng nhập ngay khi mở app** (màn hình đầu: bản đồ minh hoạ tô theo địa bàn 2 PIC, 3 tính năng, ô email + mã 6 số, phím Enter). Chỉ email công ty;
  phiên dùng chung Report Hub / CRM nên đã đăng nhập ở đó thì vào thẳng. Phiên hết hạn / đăng xuất ⇒ về màn hình này.
- **Địa bàn phụ trách** (chia theo **tỉnh cũ**, người dùng chốt 05/11/2026): Viet Ha = miền Bắc → hết **Đà Nẵng cũ**, Khang = từ **Quảng Nam cũ** trở vào (tỉnh Đà Nẵng mới gồm cả 2 — cơ sở xét theo tỉnh cũ: toạ độ danh mục, hoặc tên huyện / thị Quảng Nam cũ trong địa chỉ). Đăng nhập là Viet Ha / Khang ⇒ **chỉ thấy địa bàn của mình**
  (bản đồ phóng vào địa bàn, tỉnh ngoài địa bàn mờ, số liệu / tìm kiếm / theo dõi thầu / cảnh báo / Hoạt động chỉ trong địa bàn). Người khác (Giang, Nguyen Ha, Tuyen…)
  xem tất cả và chọn **Cả nhóm · Viet Ha · Khang** ở thanh trên. Nhắc việc + email thứ Hai của Theo dõi thầu gửi PIC phụ trách địa bàn (backend `MMH_TenderFU.gs` v1.6).
- **Công lập / tư nhân**: danh mục `csyt.js` có cột `own` (`tools/csyt_own.py`, 53 bệnh viện tư bị OSM ghi lẫn như Mắt Sài Gòn, Việt Nhật, Tâm Trí, Pháp Việt…);
  khách CRM theo bảng tên chuẩn `VM_STD` (ưu tiên). Cơ sở tư nhân: nhãn **Tư nhân**, "mua sắm theo **hợp đồng mua sắm** (không qua đấu thầu công)", mục **Theo dõi mua sắm**
  (giai đoạn … Ký hợp đồng mua sắm → Sử dụng hàng), chấm viền tím trên bản đồ. Bộ lọc ▸ **Cơ sở y tế**: Công lập + tư nhân · Công lập · Tư nhân (mọi chế độ).
- **Ghi theo hãng** thay tên nguồn: tooltip, top bệnh viện, thẻ bệnh viện ghi "MANI x% · <hãng lớn nhất> y% · <hãng thứ 2> z%" (theo số lượng trúng).
- **Tóm tắt địa bàn** đầu tab Tổng quan (tỉnh đang xem / toàn quốc / địa bàn PIC): số bệnh viện công lập, TTYT, PKĐK khu vực, cơ sở tư nhân (theo danh mục);
  thầu dao từ tháng đầu đến tháng cuối có dữ liệu KQTT: số cơ sở trúng thầu dao, cơ sở nhiều gói nhất (số gói, số dao); hãng chiếm tỉ trọng lớn nhất theo số lượng dao trúng trong kỳ đang lọc.

## Cập nhật 05/11/2026 (4) — rà soát toàn bộ (dữ liệu thật 2 NPP + 292 khách CRM)

- **Bộ nhớ đệm chuyển sang IndexedDB** (`tender_map` ▸ `kv`: `mmh_winmap_v1` = thầu 2 NPP + KQTT, `act` = hoạt động CRM). Trước để ở localStorage —
  vùng ~5 MB DÙNG CHUNG với Report Hub / CRM (hàng đợi ghi khi mất mạng của CRM nằm ở đó), dữ liệu KQTT toàn quốc lớn có thể làm đầy. Bản cũ ở localStorage tự chuyển sang rồi xoá.
  Mở lại app: bản đồ + Hoạt động hiện từ bộ nhớ đệm (~0,4 giây), dữ liệu mới đọc nền rồi tự thay.
- **Khớp khách CRM với danh mục bằng tên chuẩn** (VM_STD) trước tên gõ trên CRM ("BỆNH VIỆN QUÂN Y 175/BQP", "BỆNH VIỆT MẮT"…): 169 → 185 / 292 khách khớp đúng cơ sở (toạ độ thật, lịch sử thầu).
- Sales luôn thấy / tìm được khách CRM của chính mình kể cả khi nằm ngoài địa bàn chia theo tỉnh (vd. Khang có 3 khách ở Quảng Nam cũ — nay thuộc TP Đà Nẵng — và 1 ở Hà Nội).
- Bệnh viện chỉ có trong dữ liệu thầu (chưa có trong danh mục): nhận tư nhân theo tên (Vinmec, Hoàn Mỹ, quốc tế, công ty cổ phần…).
- Sửa: chú thích nổi của chế độ trước còn đọng khi đổi chế độ; dòng tóm tắt điện thoại lặp tên PIC; ngăn Bộ lọc điện thoại tràn ngang và thiếu mục Cơ sở y tế ở Theo dõi thầu;
  lỗi đọc dữ liệu có nút **Thử lại**; tóm tắt địa bàn khi chưa có dữ liệu thầu không còn hiện "từ — đến —"; nhãn ngày không xuống dòng.

## Quy ước

- FY67 = 09/2025 – 08/2026, FY68 = 09/2026 – 08/2027 (Q1 = T9–T11).
- Kỳ của gói = tháng **Ngày phê duyệt gói thầu**; chưa có ⇒ cột Month (giấy uỷ quyền) ⇒ ngày ký.
- Hợp đồng = Ngày phê duyệt → + Thời gian thực hiện (trống = 12 tháng). "Sắp hết hạn" = còn ≤ 6 tháng.
- Giá trị = SL trúng × đơn giá trúng (thiếu thì dùng phần chào thầu).
- Tỉnh lấy từ cột City (tên cũ hoặc mới đều nhận), không nhận ra thì dò trong địa chỉ.

## Dữ liệu

Đọc trực tiếp 2 web app Apps Script (`NPP` đầu script trong `index.html`) bằng `?action=winMap&from=202209` (FY65 trở đi cho lịch sử; bản đồ / số liệu chỉ tính từ FY67).
Code máy chủ ở kho riêng tư `ManiMedicalHanoi/mmh-backend` ▸ `backends/tender-icare|tender-hungvi/MMH_WinMap.gs`.
Máy chủ chưa có `winMap` ⇒ trang tự dùng feed mặc định (chỉ dao) và báo trên màn hình. Lần mở sau hiện ngay bản lưu trên máy (localStorage) rồi đọc bản mới.

## Ranh giới (`vn-geo.js`)

TopoJSON 2 lớp `new` (34) / `old` (63), dựng từ dữ liệu xã/phường của gói npm `@xdev-asia/vietnam-map-34-provinces` (MIT):

```bash
npm pack @xdev-asia/vietnam-map-34-provinces@2.1.0 && tar xzf *.tgz
# gộp package/src/core/assets/provinces/*.json thành wards.json (thuộc tính n = NEW_PROVINCE, o = OLD_PROVINCE)
npx mapshaper@0.6.102 wards.json -dissolve2 o copy-fields=n name=old -simplify 5% keep-shapes -clean -filter-slivers \
  -dissolve2 n + name=new target=old -o target=old,new format=topojson vn.topo.json quantization=30000
# vn-geo.js = "window.VN_TOPO=" + nội dung vn.topo.json
```

Quần đảo Hoàng Sa (Đà Nẵng) và Trường Sa (Khánh Hòa) vẽ bằng điểm theo toạ độ thật (`ISL` trong `index.html`).

## Cập nhật 14/11/2026 — Khang phụ trách Manipler khu vực Đà Nẵng (v25)
- Địa bàn Khang = Quảng Nam (cũ) → miền Nam **+ Manipler (ghim da) ở Đà Nẵng cũ** (`TERR[1].x`). Khang đăng nhập ⇒ xem được thêm Đà Nẵng cũ (bản đồ, gói, theo dõi, hoạt động);
  Đà Nẵng cũ vẫn tô màu và thuộc Viet Ha cho dao / chỉ khâu.
- Lưu gói theo dõi ở Đà Nẵng cũ mà mọi mã là ghim da ⇒ "PIC phụ trách địa bàn" = Khang (`SCOPE.ownerOf(ni, oi, kinds)`) ⇒ nhắc việc / email thứ Hai tới Khang
  (backend `crm-surgical/MMH_TenderFU.gs` v1.11 dùng cùng luật cho dòng cũ). CRM v36.7: Khang chọn được account Đà Nẵng khi lên kế hoạch đi địa bàn.

## Cập nhật 29/11/2026 — Tender Map là app duy nhất của Sales cho thầu + mua sắm (v26, người dùng chốt)
- **Gói thầu trên muasamcong** (khối đầu chi tiết cơ sở, `MSCX`, chỉ phiên email công ty): backend `tender-info` ▸ `wFac` (mmh-backend `MMH_WatchFac.gs`) —
  chủ đầu tư khớp tên cơ sở (bảng TÊN CHUNG · ĐỐI CHIẾU; cơ sở danh mục gửi `src=csyt&code=<id>`), 3 ô số **Đang mời thầu · Kết quả 12 tháng · Kế hoạch 12 tháng**,
  dòng **Thông tin thầu MANI** của chủ đầu tư (đang mời thầu có hàng MANI · NPP của MMH dự thầu · MANI trúng từ 01/09/2026), **gói gần đây** + **hồ sơ đã tải** (link file Drive),
  nút **Theo dõi chủ đầu tư này** / Bỏ theo dõi (`wWatch`: đủ 3 loại tin, tự tải hồ sơ). Chưa chắc chủ đầu tư ⇒ "Chọn đúng tên chủ đầu tư" / "Không phải?" (`wName op=set`).
  Đệm IndexedDB `msc:<cơ sở>`, đọc lại ở nền ≤ 2 phút; rê chuột vào cơ sở ⇒ đọc trước. Sales không cần mở app Theo dõi gói thầu (công cụ của quản lý / Admin).
- **Mới cập nhật ▸ Thông báo của bạn**: hộp RH_Notify của người đăng nhập (Training Hub `rhNotifyList`, chỉ 3 app thầu: Theo dõi thầu · Thông tin thầu MANI · Theo dõi gói thầu) —
  đúng nội dung email sáng "Cập nhật thầu" (mmh.notify) và nút Nhắc tôi của Report Hub / CRM; số trên chuông cộng thông báo chưa xem; mở ra ⇒ `rhNotifySeen`.
- Kiểm thử: mock `tender-info` (wFac / wWatch / wName) + `rhNotifyList` / `rhNotifySeen` trong `tools/map_mock.js`; ảnh `d1m_goi_muasamcong.png`.

## Cập nhật 30/11/2026 — chế độ "Gói thầu" theo tỉnh + tin thầu theo địa bàn (v28, người dùng yêu cầu)
- Thanh chế độ: Kết quả thầu · Theo dõi thầu · **Gói thầu** · Hoạt động. Gói thầu = mọi gói trên Báo Đấu Thầu / muasamcong (kế hoạch, mời thầu, kết quả):
  bản đồ tô theo số gói trong kỳ (tender-info `wAll`), bấm tỉnh ⇒ lịch sử gói của tỉnh (`wProv`, tên tỉnh mới + tên cũ), lọc loại tin / chỉ gói có sản phẩm liên quan nhóm SP
  của người xem / tìm; nút Tải hồ sơ (`wGrab`), Hồ sơ đã tải, **Theo dõi tỉnh này** (`wWatch prov`). Không chọn tỉnh ⇒ địa bàn tự nhận tin (`wArea`) + tỉnh nhiều gói nhất.
- Tin thầu theo địa bàn (máy chủ `MMH_WatchArea.gs`): mỗi sáng gói có sản phẩm liên quan ở địa bàn của Sales + tỉnh / chủ đầu tư theo dõi thêm ⇒ nút chuông + email sáng "Cập nhật thầu".
  Link trong thông báo: `?pk=<số TBMT>&pv=<tỉnh>` ⇒ mở chế độ Gói thầu, đúng tỉnh, tô vàng đúng gói. Module `PKG` cuối `app.js` (trong IIFE).

## Cập nhật 30/11/2026 — nhóm Nha khoa + "Gửi email ngay" (v30, người dùng yêu cầu)
- Thanh trên có nút **Ngoại & Nhãn khoa | Nha khoa** (`#f-team`, `TEAMUI`, localStorage `tm_team`, đổi ⇒ tải lại; `?team=dent|surg`). Sales Nha khoa (Viet · Vinh · Phuong) lần đầu tự sang Nha khoa.
  Nha khoa (`DENT`): Theo dõi thầu / Hoạt động / chi tiết CRM đọc **CRM Dental** (`CRM_DENT`, cùng lệnh fu…: mmh-backend `crm-dental/MMH_DentMap.gs` = cơ hội thầu ⇄ Theo dõi thầu),
  Kết quả thầu = **KQTT nha khoa** (tender-info `wDentMap`, nhóm SP nha khoa `dentGrp`; khoá nhóm lớn vẫn là dao = Dụng cụ, chi = Vật liệu & chỉ khâu), địa bàn Viet Miền Bắc · Vinh Miền Trung · Phuong Miền Nam,
  form Thêm gói 9 nhóm SP như Working Map (không bắt buộc mã), Gói thầu lọc liên quan nha khoa. Bộ nhớ đệm tách theo nhóm (`TSUF`). Chưa có: Follow up by Account / sổ gói mới NPP cho nha khoa.
- **Gửi email ngay** (chi tiết cơ sở ▸ khối muasamcong, và Gói thầu ▸ tỉnh): `SENDNOW` ⇒ tender-info `wNotifyNow` (soát 12 tháng) ⇒ Training Hub `rhNotifyNow` ⇒ 1 email từ mmh.notify cho người bấm.
  Email sau đó (mở thầu, kết quả, gói mới) = bấm Theo dõi ⇒ email sáng "Cập nhật thầu". Kiểm thử: `tools/map_test_dent.js`.

## Cập nhật 04/12/2026 — chi tiết cơ sở thống nhất + gói thầu theo từng bước (v47, người dùng yêu cầu)
- Nút chế độ trên cùng (Kết quả thầu · Theo dõi thầu · Gói thầu · Hoạt động) CHỈ đổi bản đồ / số liệu thống kê; bấm / tìm 1 cơ sở ⇒ chi tiết GIỐNG NHAU ở mọi chế độ,
  đổi chế độ không bỏ cơ sở đang xem (chỉ chi tiết khách CRM của chế độ Hoạt động là riêng). Thứ tự: sao tiềm năng (tiêu đề) ⇒ **Đang cung cấp** (ai đang trúng, SL, thị phần hãng, sao từng sản phẩm — V43)
  ⇒ **Gói thầu đang diễn ra** ⇒ **Lịch sử trúng thầu** (hợp đồng MANI / hãng khác, thị phần hãng, các lần trúng) ⇒ Theo dõi thầu của Sales ⇒ CRM ⇒ Doanh số ước tính ⇒ thông tin cơ sở.
- **Gói thầu đang diễn ra** (`MSCX` ▸ `pipeHtml` / `card`): mỗi gói 1 thẻ, thanh 4 bước Kế hoạch ⇒ Hồ sơ mời thầu ⇒ Mở thầu ⇒ Kết quả, thông tin cộng dồn: mặt hàng MANI trong HSMT + SL + giá kế hoạch,
  **cấu hình** (mở · MANI đáp ứng x/y mặt hàng + mã / lệch + lý do / mô tả chung — tender-info `pkg_eval.py`), tình trạng HSMT (chưa tải · chờ máy Agent · chưa đọc), **MANI tham dự** (file thầu NPP: mã chào × SL;
  Thông tin thầu MANI), **mở thầu** (số nhà thầu, hạng giá NPP từng phần, % so giá thấp nhất, mức khả năng trúng — `wPipe`), **kết quả** (nhà thầu trúng, NPP trúng / trượt + lý do, mặt hàng MANI trúng);
  doanh số: ước tính nếu trúng (HSMT / mở thầu: mã NPP chào hoặc mã MANI đáp ứng × SL × giá MANI → NPP) · theo kết quả. Xếp: có SP MANI trước, kết quả ⇒ mở thầu ⇒ mời thầu ⇒ kế hoạch;
  gói chưa thấy SP MANI và gói cũ gom vào mục thu gọn. Nguồn: tender-info `wFac ▸ pipe` (MMH_WatchPipe.gs, đệm 3 phút) + `wPipe`.
- Kiểm thử: `NODE_PATH=$(npm root -g) node tools/map_test_v47.js [thư mục ảnh]` (mock `wFac.pipe`, `wPipe` trong `tools/map_mock.js`).
- **v48 (05/12/2026, người dùng: "theo dõi một lúc theo tỉnh — mọi bệnh viện trong tỉnh — tổng hợp gửi về theo lịch")**: bấm 1 tỉnh ở MỌI chế độ ⇒ khối **Theo dõi cả tỉnh** (`PKG.watchBar`, trước chỉ ở chế độ Gói thầu)
  ⇒ tender-info `wWatch {prov}`: mọi bệnh viện / TTYT / sở y tế ghi tên tỉnh mới hoặc cũ ⇒ tin thầu có sản phẩm liên quan vào email sáng "Cập nhật thầu" (T2–T7) + nút chuông; "Gửi email ngay" = tình hình 12 tháng của tỉnh.
  Tỉnh thuộc địa bàn của Sales đã tự theo dõi. Kiểm thử: `tools/map_test_v47b.js`.
- **v49 (04/12/2026, người dùng: "nhìn nhanh top khách 5 sao + số lượng thị trường ⇒ biết đang chăm sóc đúng khách tiềm năng chưa")**: trang **Hoạt động Sales** ▸ thẻ **Top khách 5 sao · quy mô thị trường** (`topHtml`, nút 5 sao / 4–5 sao): xếp theo giá trị thị trường / năm (SL nhu cầu × đơn giá trúng TB, kho Bệnh viện × sản phẩm `wMkFac`), SL từng nhóm SP + đơn vị, hãng đang giữ + phần MANI + hạn HĐ, lần gặp gần nhất (CRM) + đã cập nhật Tender Map; ô tổng = % giá trị thị trường đã được gặp ≤ 60 ngày. 10 dòng đầu, "Xem cả n bệnh viện"; bấm dòng ⇒ chi tiết bệnh viện. Điện thoại: dạng thẻ. Test `tools/map_test_v49.js`.
- **v50 (04/12/2026, người dùng: bản v49 gộp dao + chỉ + 4–5 sao thành 1 "thị trường" ⇒ khiên cưỡng, khó hiểu)**: thẻ đổi thành **Khách hàng tiềm năng lớn nhất** — chọn 1 nhóm sản phẩm (Dao · Chỉ khâu · Ghim da…) và **Khách 5 sao** hoặc **Khách 4 sao** (không gộp); bệnh viện xếp theo số lượng mua mỗi năm (cùng đơn vị), cột Đang dùng hãng (tỷ lệ) · Hợp đồng hết · Sales gặp gần nhất; 1 câu tóm tắt "n bệnh viện mua khoảng … mỗi năm. Sales đã gặp x bệnh viện trong 60 ngày qua — chiếm y% số lượng". Bỏ giá trị / lũy kế. Test `tools/map_test_v50.js`.
- **v51 (04/12/2026, người dùng: "tiến độ 1 gói để 1 view, chuyển tab theo tiến độ; đến đâu phân tích đến đấy")**: mỗi gói trong "Gói thầu đang diễn ra" = 1 khung có 4 tab **1 Kế hoạch · 2 Mời thầu · 3 Mở thầu · 4 Kết quả** (`PANES` / `paneKh|Tb|Mo|Kq`): mặc định mở tab bước mới nhất, tab chưa tới bị khoá, đổi tab chỉ đổi nội dung trong khung (`TAB[số TBMT]` nhớ lựa chọn khi vẽ lại). Doanh số theo bước: Mời thầu = **ước tính** (SL HSMT × giá MANI → NPP), Mở thầu = **dự kiến** (mã NPP chào × giá MANI → NPP, kèm khả năng theo hạng giá), Kết quả = **chắc chắn** (theo kết quả trúng; trượt ⇒ 0). Test `tools/map_test_v51.js`.

## Cập nhật 05/12/2026 — v52: thẻ tóm tắt bệnh viện trên bản đồ · dung lượng cạnh sao · link hồ sơ theo bước

- **Thẻ tóm tắt bệnh viện** (`HSUM` cuối `app.js`, CSS `v43.css` ▸ v52): chọn 1 bệnh viện ⇒ máy tính: thẻ nổi góc dưới-trái bản đồ (thu gọn `–` / đóng `×`, nhớ `tm_hsum_min`); điện thoại: đầu bảng trượt.
  Trái = ảnh địa bàn Sales chụp gần nhất (CRM `fuVisits ▸ ph`); chưa có ảnh ⇒ bản đồ quanh cơ sở (ô CARTO Voyager / OpenStreetMap theo toạ độ) hoặc hình tỉnh có ghim.
  Phải = bảng **dung lượng thị trường** từng dòng SP (nhu cầu / năm · đang hiệu lực · MANI % · HĐ đến) + thanh **thị phần hãng** theo số lượng (kho Bệnh viện × sản phẩm, `wMkFac`).
  Dưới = **lượt gặp khách** (12 tháng) + lần gặp gần nhất (ngày, PIC, loại việc, kết quả, phản hồi, bước tiếp theo) + Sales đã / chưa cập nhật.
  Khối "Đang cung cấp / Tiếp cận của Sales" cũ không còn ở bảng bên phải. Khi thẻ mở: ẩn chú giải, khung thị phần tỉnh.
- **Dung lượng cạnh sao** (`HSUM.cap`): danh sách Hoạt động (Khách hàng đã tiếp cận, khách ở tỉnh, khách lâu chưa gặp, khách gặp nhiều nhất) hiện "Dao 2.400 · Chỉ 1.200" (nhu cầu / năm).
- **Link hồ sơ theo bước**: mỗi tab Kế hoạch · Mời thầu · Mở thầu · Kết quả của gói có dòng *Tài liệu* (file đã tải + Trang gói ↗), chấm xanh trên tab có tài liệu, dải *Hồ sơ* dưới thẻ mở nhanh KHLCNT · HSMT · biên bản · kết quả; gói cũ hơn cũng có link.
  Backend tender-info `MMH_WatchPipe.gs` v1.1 gửi phần `s` + trang gói `pg`; chưa có ⇒ đoán theo tên tài liệu.
- Kiểm thử: `PHOTO=<jpg> TILE=<png> NODE_PATH=$(npm root -g) node tools/map_test_v52.js [thư mục ảnh]`.

## Cập nhật 05/12/2026 — v53: gọn thanh trên · doanh số 1 dòng · tab chi tiết cơ sở · Tiềm năng & hoạt động

- Giá trị / Số lượng và VND / USD chuyển vào **Bộ lọc** (khác mặc định thì hiện nhãn dưới thanh trên).
- Khung **Doanh số ước tính** mặc định 1 dòng số tổng (Chắc chắn · Đang dự thầu · Kỳ vọng · Chưa cập nhật), bấm ▾ mở bảng, "Thu gọn ▴" (nhớ `tm_rv_min`).
- Chi tiết cơ sở chia **tab**: Gói thầu · Lịch sử trúng thầu · Sales & doanh số · Thông tin (nhớ trong phiên `tm_dtab`). Lịch sử trúng thầu có link hồ sơ đã tải (nối theo số TBMT).
- Thẻ tóm tắt che chấm bệnh viện ⇒ bản đồ tự dịch cho chấm nằm ở phần trống.
- Danh sách Khách đã tiếp cận / khách ở tỉnh: nút **Xếp theo** Sao tiềm năng · Dung lượng lớn ⇒ nhỏ (`tm_act_srt`).
- **Hoạt động ▸ Tiềm năng & hoạt động** (`POT`, mặc định): bản đồ tô theo dung lượng thị trường / năm (nhu cầu × giá trúng TB), số trên tỉnh = % dung lượng Sales đã gặp trong kỳ;
  bảng bên: 4 số chính, **Hoạt động Sales vào nhóm khách hàng nào** (theo sao hoặc tình trạng thầu: so tỉ trọng dung lượng ⇄ tỉ trọng lượt, cả lượt vào khách ngoài kho thầu),
  tỉnh xếp theo phần chưa tiếp cận, bệnh viện lớn chưa gặp. Theo kỳ / PIC / loại lượt ở thanh trên.

## Cập nhật 05/12/2026 — v54: thị phần theo mọi gói còn hiệu lực · sao theo sản phẩm · địa bàn khác cùng tỉnh

- **Thị phần + Đang hiệu lực** = cộng MỌI gói còn hiệu lực theo số lượng từng hãng (backend `MMH_WatchMkFac.gs` v1.1: `brA` · `qA` · `qAM` · `aEst` · `aEnd` · `nA`;
  gói chưa có ngày hết hạn ⇒ ngày phê duyệt + thời gian thực hiện, chưa rõ thì 12 tháng — dấu `~`). Không có gói còn hiệu lực ⇒ gói gần nhất.
- **Sao theo từng sản phẩm** (`HSUM.prodH`): "Chỉ ★★★★★ 1.792 · Dao ★★ 4" ở tiêu đề cơ sở, thẻ tóm tắt và mọi danh sách; Tiềm năng & hoạt động có bộ chọn sản phẩm (`tm_pot_pg`).
- **Địa bàn khác cùng tỉnh** (`#hnear`, máy tính góc trên-phải bản đồ; điện thoại cuối thẻ): theo nhóm SP, xếp sao ⇒ HĐ sắp hết ⇒ nhu cầu; bấm để mở.
- Bấm **Theo dõi** khi tên chủ đầu tư chưa chắc ⇒ mở tab Gói thầu, tô vàng danh sách tên để chọn (cơ sở không có mã danh mục: chọn tên = theo dõi thẳng tên đó).
- Tab Kết quả: "MANI trúng" chỉ khi hàng MANI; hàng hãng khác do NPP của MMH trúng ghi riêng kèm tên mặt hàng + hãng; doanh số MMH chỉ cộng hàng MANI (backend `MMH_WatchPipe` v1.2).
- Dao nhãn khoa chỉ nhận đơn giá / cái > 40.000 đ và < 300.000 đ (backend `wtqStrict_` + kho thị trường `build.mjs`).
- Kiểm thử: `tools/map_test_v53.js`, `tools/map_test_v54.js`.

## Cập nhật 05/12/2026 — v55: mọi gói theo dõi đổi trạng thái theo hồ sơ đã tải (người dùng yêu cầu)
- Trước: Theo dõi thầu chỉ tự đổi bước với gói có NPP của MMH dự (file Thông tin thầu MANI / file NPP). Nay mọi gói có số TBMT đổi bước theo hồ sơ bot đã tải
  (mmh-backend `tender-info/MMH_WatchTau.gs` ▸ `botTau`, `MMH_TenderAuto.gs` v1.2, Training Hub `fkTauAll_` mỗi giờ): đã đóng thầu (chờ biên bản) · mở thầu có tên NPP ⇒ 5 + hạng giá ·
  không có tên NPP ⇒ 10 Không tham dự · kết quả ⇒ 7 / 8 / 10 (+ nhà thầu trúng, giá trúng). Phần hồ sơ còn thiếu tự được đặt tải. Mỗi lần đổi ⇒ chuông "Thông báo của bạn" + thông báo đẩy.
- Thẻ "Thông báo trên máy này" + lời mời bật thông báo đổi chữ theo phạm vi mới.
- Tiện ích "MMH Tải hồ sơ thầu" v1.4 (`theo-doi/tien-ich/page.js`): bỏ bộ lọc `caseKHKQ` khi tìm theo số, như bot GitHub ⇒ tìm được gói Chỉ định thầu rút gọn / Chào giá trực tuyến rút gọn /
  Mua sắm trực tiếp (trước báo "Không tìm thấy số … trên muasamcong"). Người đã cài: tải zip mới ▸ chrome://extensions ▸ nút tải lại.

## Cập nhật 06/12/2026 — v58: chuyển nhóm mượt · 3 chế độ · tiến trình theo loại sản phẩm · Ưu tiên tiếp cận · Nhà thầu (nha khoa) (người dùng yêu cầu)
- **Sửa lỗi chuyển nhóm** (bấm Ngoại & Nhãn khoa | Nha khoa "không thấy gì"): `setTeam` dùng `location.replace` cùng URL — khi đang xem 1 tỉnh / bệnh viện URL có `#Tỉnh/Cơ sở` ⇒ trình duyệt
  chỉ đổi neo, không tải lại. Nay bỏ neo rồi `location.reload()`. Bấm ⇒ màn chờ `#v58sw` ngay. Dữ liệu nhóm kia được **tải sẵn** vào IndexedDB (`mmh_winmap_v1` / `mmh_winmap_v1_dent`
  + `mkf1…`) 8 giây sau khi trang đọc xong / khi rê chuột vào nút nhóm ⇒ lần chuyển sau mở tức thì. `index.html` chỉ tải sớm dữ liệu của nhóm đang mở (Nha khoa: `wDentMap` + CRM Dental).
- **3 chế độ** (bỏ "Gói thầu" khỏi thanh chọn): **Thị trường thầu** (`win`) · **Cơ hội đang theo dõi** (`fu`) · **Hoạt động Sales** (`act`); điện thoại tên ngắn (Thị trường · Cơ hội · Hoạt động),
  thanh chế độ nằm ngay dưới ô tìm (không phải mở Bộ lọc). Chế độ Gói thầu (`pk`) chỉ còn mở qua link thông báo `?pk=&pv=`. Nút trang `#v43-btn` đổi tên **Tổng hợp Sales**.
- **Tiến trình làm việc theo loại sản phẩm** (chi tiết bệnh viện, cả 2 nhóm): hàng nút chọn loại SP (`.v58pc`, có bước / cảnh báo) ⇒ chỉ 1 thẻ; chọn bệnh viện ⇒ luôn mở tab Tiến trình trước.
  Nha khoa: 9 loại SP (FU.KD), khớp kho Bệnh viện × sản phẩm qua `V43.dkOf` (tên nhóm NK-…). Điện thoại: thẻ tóm tắt bệnh viện thu gọn (`details.v58hs`, nhớ `tm_hsum_mob`).
- **Ưu tiên tiếp cận** (tab của Thị trường thầu, cả 2 nhóm, `V58 ▸ pri`): chọn loại SP + mức (Gấp · Gấp + Sớm · Đến 12 tháng · Tất cả) ⇒ bản đồ tô tỉnh theo nhu cầu cần tiếp cận (gấp × 1, sớm × 0,7…),
  số trên tỉnh = BV gấp + sớm; bảng tỉnh xếp hạng; bấm tỉnh ⇒ bệnh viện xếp hạng + chấm màu theo mức. Tổng quan và Hoạt động Sales có thẻ nhỏ "Địa bàn nên tiếp cận trước". Nguồn: `P8.rowsFor` (kho `wMkFac` + Theo dõi thầu).
- **Nhà thầu** (tab của Thị trường thầu, chỉ Nha khoa, thay "Hiệu quả NPP"; `V58 ▸ NT`): từ cột nhà thầu trúng của KQTT nha khoa (`wDentMap ▸ win`) — gộp cách viết (bỏ "Công ty TNHH / CP…"),
  nhận NPP của MMH (Meci · S.P.I · Nam Dũng · Việt Thái), dẫn đầu từng miền, bản đồ tô tỉnh theo nhà thầu dẫn đầu. Bấm 1 nhà thầu ⇒ lọc mọi số liệu / bản đồ theo nhà thầu đó (`itOk0`, nhãn trên thanh trên),
  chi tiết: đã trúng hàng MANI chưa (kỳ / mọi năm), hàng hãng khác tương đương MANI theo nhóm, gợi ý, tỉnh, bệnh viện, mặt hàng gần đây.
- Kiểm thử: `tools/map_test_v58.js` (máy chủ giả có thêm kho nha khoa + nhà thầu nha khoa). Bài kiểm cũ giữ tab Gói thầu bằng `window.__dtabKeep`.

## Cập nhật 06/12/2026 — v57: tiến trình 3 giai đoạn · mức ưu tiên bằng chữ (thay sao) · sửa bảng Xếp hạng BV (người dùng yêu cầu)
- **Sửa lỗi**: bảng Xếp hạng BV vỡ dòng (từ dòng "có kết quả — chưa cập nhật" trở đi) — lớp `.stl` của dòng trùng với lớp `.stl{display:flex}` trong `app.css` ⇒ đổi thành `v57stale`.
  Lớp mới cho phần tử bảng / thẻ: luôn có tiền tố phiên bản (`v57…`), không dùng tên ngắn.
- **Tiến trình theo dòng hàng = 3 giai đoạn, mỗi giai đoạn 1 màu**: ① Tiếp cận & thuyết phục (Sales: Giới thiệu sản phẩm · Đưa vào danh mục · Gửi báo giá) ·
  ② Chuyển đổi (tự cập nhật từ hồ sơ thầu: Kế hoạch LCNT · Mời thầu (HSMT) · Mở thầu · Kết quả) · ③ Duy trì (Sales: Duy trì sau trúng thầu). Giai đoạn đã qua có dấu ✓,
  giai đoạn hiện tại có nhãn "đang ở đây", bước hiện tại tô đậm; dòng tiêu đề thẻ "Đang ở: <giai đoạn> · bước n/8 <tên bước>".
- **Bỏ sao ở mọi nơi** (`V43.stars` vẽ chữ): mức ưu tiên theo hạn hợp đồng — **Gấp** (đang mời thầu, HĐ đã hết hoặc hết trong 3 tháng) · **Sớm** (3–6 tháng) · **Chuẩn bị** (6–12 tháng) ·
  **Còn xa** (trên 12 tháng) · **Chưa rõ hạn**; trong cùng mức xếp theo nhu cầu / năm. Bảng Xếp hạng: cột "Mức ưu tiên" kèm lý do (HĐ còn n tháng · đang mời thầu…), nút lọc theo mức, "khách 4–5 sao" ⇒ "khách gấp + sớm".
- Kiểm thử: `tools/map_test_v57.js` (thêm: 3 giai đoạn, mọi dòng bảng hiện 1 hàng, không còn sao).

## Cập nhật 05/12/2026 — v56: tiến trình 8 bước theo dòng hàng · trang Xếp hạng bệnh viện (người dùng yêu cầu)
- **Chi tiết bệnh viện ▸ tab đầu "Tiến trình"**: mỗi dòng hàng (dao · chỉ · ghim · hook · kìm; nha khoa theo nhóm SP) 1 thẻ — 8 bước:
  Sales (Giới thiệu · Xây danh mục · Báo giá) ⇒ hệ thống tự cập nhật (Kế hoạch LCNT · Hồ sơ mời thầu · Mở thầu · Kết quả) ⇒ **Duy trì** (sau trúng thầu: phản hồi sử dụng, nhu cầu thêm).
  Thẻ có sao + nhu cầu / năm + HĐ đến + MANI %, kỳ vọng Sales (SL · giá trị), cảnh báo "Có kết quả — Sales chưa cập nhật sau kết quả", nút Cập nhật đúng dòng hàng.
  Sales cập nhật bước 1–3 sau kết quả gói trước ⇒ tính là chu kỳ mới (gói cũ chỉ ghi "gói trước … đã có kết quả").
- **Biểu tượng dữ liệu từng bước** (thẻ gói thầu + Tiến trình): ✓ đã có / đã đọc · đồng hồ cát = hệ thống đang tải / đang đọc · màn hình = cần máy có VNeGP Agent · vòng nét đứt = chưa tới bước. Rê chuột xem lý do.
- Thẻ gói: **Tổng hợp theo loại SP** đọc trong QĐ KHLCNT / HSMT (vd. Dao 4.000 cái · Chỉ 600 sợi, giá KH) — không cần mã; gói NPP của MMH dự: bảng **So với HSMT** (SL HSMT · SL NPP chào · giá dự thầu, % giá KH).
- **Trang Xếp hạng BV** (nút "Xếp hạng BV"): chọn dòng hàng · tỉnh (gõ tìm) / toàn quốc · mức sao · "Chỉ BV chưa cập nhật" · cách xếp (sao + nhu cầu · nhu cầu · hạn HĐ);
  thẻ số: số BV, đã có bước Sales, đã nhập kỳ vọng, nhu cầu / năm, có kết quả chưa cập nhật; **Doanh số kỳ vọng do Sales nhập** theo 5 dòng hàng (SL · BV · giá trị) + chỉ chỗ nhập; bảng top BV (bấm ⇒ mở BV ở tab Tiến trình).
- Form Theo dõi thầu: bước 6 **Duy trì sau trúng thầu** (backend crm-surgical / crm-dental 05/12/2026) — chỉ chọn được khi gói đã trúng; ô SL đổi thành "Nhu cầu thêm".
- Kiểm thử: `tools/map_test_v56.js` (bài cũ v44 / v47 còn 2 lỗi có sẵn từ trước — đổi tên mục, thứ tự khối).

## Cập nhật 07/12/2026 — v59: Tiến trình rõ bước Sales chưa điền · link hồ sơ gốc · kỳ FY cho Hoạt động Sales

- **Tiến trình làm việc theo loại sản phẩm**: bước Tiếp cận & thuyết phục (Giới thiệu · Đưa vào danh mục · Gửi báo giá) chỉ tính là đã làm khi Sales THỰC SỰ đã ghi bước đó
  trong lịch sử Theo dõi thầu (`caseLine ▸ ap`); tiến trình đã đi qua mà Sales chưa ghi ⇒ nút bước + nhãn giai đoạn hiện **?** "Sales chưa cập nhật" (trước: dấu ✓ như đã làm).
- **Hồ sơ gốc · Chuyển đổi** (dải dưới tiến trình): mỗi bước Kế hoạch LCNT · Mời thầu (HSMT) · Mở thầu · Kết quả có link thẳng file đã tải (QĐ KHLCNT, HSMT · YCKT, TBMT, BB mở thầu,
  Hàng hóa trúng (Sheet), DS nhà thầu, QĐ kết quả — `MSCX.docsOf`, phần `s` của MMH_WatchPipe); bước đã tới mà chưa có file ⇒ **đang tải** (vòng quay) hoặc **chờ máy Agent**;
  gói không có KHLCNT riêng ⇒ "chưa thấy"; nút bước hiện số file / vòng quay. Gói chưa có trên muasamcong (chỉ kho thị trường) ⇒ link số TBMT sang Theo dõi gói thầu.
- Địa bàn khác: số cạnh Dao / Chỉ… = số bệnh viện khác trong tỉnh ở mức Gấp / Sớm (có chú thích khi rê chuột).
- **Hoạt động Sales (lượt chăm sóc)** mặc định kỳ hiện tại **FY** (trước: tháng hiện tại).
- Kiểm thử: `tools/map_test_v59.js`.
- **Bước hiện tại "sáng trưng"** (người dùng 07/12/2026): giai đoạn đang ở nổi hẳn lên (nền trắng, viền đậm, bóng), các giai đoạn khác mờ đi; nút bước hiện tại to hơn, quầng sáng nhấp nháy + nhãn "đang ở đây".
  Chưa có bước làm việc nào ⇒ bước 1 Giới thiệu sản phẩm sáng với nhãn "bắt đầu từ đây".

## Cập nhật 07/12/2026 (2) — v60: bấm Tải lại là thấy bản mới ngay

- `sw.js`: trang luôn hỏi lại máy chủ (`cache:'no-cache'`, bỏ qua bộ nhớ đệm 10 phút của trình duyệt cho GitHub Pages); người dùng **bấm tải lại** ⇒ chờ mạng tới khi xong, chỉ dùng bản lưu khi mất mạng.
- `app.js` khối v60 (`TM_VER`): trang đang mở tự hỏi máy chủ có bản mới chưa (khi mở, khi quay lại app từ nền, 5 phút / lần) ⇒ thanh "Đã có bản mới của Tender Map · Tải lại".
- Dữ liệu (Apps Script) không qua service worker: mỗi lần mở / tải lại app đều đọc lại máy chủ.

## Cập nhật 13/12/2026 — v62: thành 1 trang của Tender Result (người dùng yêu cầu)
- `?embed=1` (hoặc mở trong khung) ⇒ `html.tm-embed`: ẩn logo, nút Cài app, link sang Tender Result (Tender Result đã có). Lệnh `postMessage {tm:'open', prov, hosp}` từ Tender Result ⇒ `tmOpenName`.
- `tr.css`: màu chữ / viền / nút theo bảng màu Tender Result (navy #1F3442, viền #D9E3EC, nút góc 8px, nút đang chọn tô đậm); màu dữ liệu (NPP, vàng mật ong MANI, tiến trình) giữ nguyên.
- Tên chế độ: **Bản đồ thị trường** · **Cơ hội Sales cập nhật** · Hoạt động Sales (điện thoại: Bản đồ · Cơ hội · Hoạt động).

## Cập nhật 13/12/2026 — v64: cùng kiểu trình bày các tab khác của Tender Result, bản đồ thu nhỏ (người dùng yêu cầu)

- Máy tính: 3 cột như Tender Result ▸ Thị trường sản phẩm, không khung thẻ, kẻ dọc mảnh — trái: số chính (`c64()` trong `rv()`: Doanh số ước tính 4 tầng —
  số lớn 40 px, thanh tỉ lệ, 4 dòng số, kênh, "Theo nhóm sản phẩm" mở danh sách nhóm; Thị phần MANI dao · chỉ khâu (số 34 px + thanh); chế độ Cơ hội: Đang theo dõi ở đâu) · giữa: nội dung · phải: bản đồ (~27%).
  Thẻ đè trên bản đồ (`#fabox`) ẩn khi cột trái đã có số (`body.v64sh`). Chế độ không có cột số (Hoạt động, Gói thầu): nội dung + bản đồ.
- Tiêu đề mục chữ hoa xanh thép 12 px, ô số kiểu ô của tab Nhà thầu, không chữ giải thích dưới ô; Mới cập nhật: 4 ô số Tất cả · MANI trúng · Hãng khác / trượt · NPP dự thầu (bấm để lọc).
- Điện thoại: giữ bản đồ + bảng trượt; khung số 1 hàng cuộn ngang.
- CSS cuối `tr.css` (khối v64); `tools/map_test.js` đọc số ở `.c64r` thay bảng cũ.

## Cập nhật 13/12/2026 — v63: thẻ "Thông báo của bạn" gọn theo gói thầu (người dùng yêu cầu)
- Mỗi thẻ: nhãn loại + giờ · tiêu đề (bỏ tiền tố "Thông tin thầu MANI:") · nội dung gom theo GÓI (bệnh viện + số TBMT, bấm tên bệnh viện ⇒ mở trên bản đồ)
  ⇒ mỗi NPP 1 dòng: Trúng / Không trúng / Đang dự thầu · n phần + danh sách tên phần (≤ 4). Dòng "Trúng thầu MANI" / "Mời thầu" gom theo bệnh viện; thông báo khác ≤ 3 dòng + "Xem thêm".
- Dòng thông báo do máy chủ ghi (tender-info `MMH_WatchBook.gs` v1.3 thêm tên phần): `rhParse` trong `NEWS` — đổi định dạng dòng ở máy chủ thì sửa cả bộ đọc này.

## Cập nhật 14/12/2026 — v65: Việc ưu tiên của Sales (người dùng yêu cầu)
Chế độ **Theo dõi thầu** có khung **Việc ưu tiên của Sales** ngay dưới số tổng (`prio` / `prioHtml`):
- **Cần cập nhật ngay**: gói đã có kết quả thầu mà Sales chưa cập nhật · gói đang theo dõi ≥ 30 ngày chưa cập nhật · đã quá mốc dự kiến · hợp đồng MANI sắp hết hạn chưa có gói theo dõi.
- **Sắp đến mốc**: mốc dự kiến trong 14 ngày tới. **Nên mở theo dõi**: hợp đồng hãng khác sắp hết hạn, chưa có gói theo dõi.
Toàn quốc ⇒ bảng theo tỉnh (số cơ sở mỗi loại, tỉnh nhiều việc cần làm lên đầu), bấm tỉnh ⇒ từng cơ sở kèm lý do; bấm cơ sở ⇒ chi tiết bệnh viện. Sales chỉ thấy địa bàn của mình. Test `tools/map_test_v65.js`.

## Cập nhật 14/12/2026 — v67: đơn vị tiền + tỷ giá dùng chung với Tender Result
Đọc `localStorage.mmh_cur` {u: usd | vnd, r: tỷ giá} (nút "USD · 26.000" của Tender Result; mặc định USD · 26.000, trước đây cố định 26.400), nghe sự kiện `storage` và `postMessage {tm:'cur'}`
⇒ vẽ lại. Nút VND / USD của Tender Map ghi cùng khoá. Máy đã chọn VND ở Tender Map trước đây (`tm_cur`) vẫn giữ VND.

## Cập nhật 18/12/2026 — v70: "Cần follow up" chia theo giai đoạn hồ sơ thầu, nút quay lại (người dùng yêu cầu)
- Trước: 4 ô Gấp · Theo dõi KQ · Sớm · Chuẩn bị tính theo BỆNH VIỆN ⇒ bệnh viện có 1 dòng hàng "Gấp" + 1 dòng hàng "Theo dõi KQ" nằm ở cả 2 ô, tiền cộng 2 lần;
  "Gấp" lại trộn cả kế hoạch LCNT lẫn hạn hợp đồng.
- Nay mỗi DÒNG HÀNG (bệnh viện × loại SP) thuộc đúng 1 giai đoạn (`V66 ▸ stgOf`): **Đang mời thầu** (đã ra HSMT, chưa đóng thầu) · **Chờ kết quả**
  (đã đóng / mở thầu, NPP của MMH đang dự) · **Có kế hoạch LCNT** · **Chưa ra hồ sơ** — chia theo hạn HĐ (`expOf`: đã hết · ≤ 3 · 3–6 · 6–12 · > 12 tháng · chưa rõ),
  xếp hạn gần trước rồi tiền, hoặc theo nhu cầu / năm. Danh sách "Tất cả giai đoạn" chia mục theo thứ tự trên; ô / tiền các giai đoạn không chồng nhau.
  Lựa chọn lưu `localStorage.tm_v70[d]`.
- Nút **‹ Toàn quốc / Địa bàn <PIC>** (đang xem tỉnh) · **‹ <tỉnh>** (đang xem bệnh viện) ở đầu khung danh sách (`#v70bk`, cùng `goUp()` của bản đồ / phím Esc).
- v70b: giai đoạn tự xác định từ muasamcong; Đang mời thầu · Chờ kết quả ghi "Hệ thống tự cập nhật" (không báo Sales chưa cập nhật, `AUTO`); Có kế hoạch LCNT · Chưa ra hồ sơ mới đếm "Sales chưa cập nhật".
- Chưa đổi: nhãn Gấp / Sớm trong chi tiết bệnh viện và tab "Ưu tiên tiếp cận" (V43.star).

## Cập nhật 22/12/2026 — v72: hết hạn theo tiền, hai cách tính, bỏ tab lặp (người dùng yêu cầu)
- Công tắc **Tính theo: Giá trúng thầu · Giá MMH bán NPP** (`V43.vmSeg`, `localStorage.tm_vm`) cho mọi số tiền / năm của bảng bên; dòng phụ hiện cách tính còn lại. `vmApply` ghi lại `o.opp / o.rev / o.needV` theo cách đang chọn
  (gốc giá MMH `oM / rM / nM`; giá trúng thầu = nhu cầu / năm × đơn giá trúng TB `up`, thiếu ⇒ giá giữa cùng nhóm).
- Một định nghĩa tiền ở mọi nơi (`potOf`): Existing / Renew = phần MANI, New = phần hãng khác ⇒ Follow up, Tổng quan, ô tỉnh, danh sách khớp nhau. Ô của tỉnh đếm theo dòng hàng như danh sách khi bấm vào.
- Khối "Giá trị hợp đồng hết hạn 12 tháng tới": cột = tiền / năm.
- Bỏ tab Ưu tiên tiếp cận, Thầu lại, Giá trúng, Nhà thầu (nha khoa) và 8 mục lặp ở Tổng quan (`DROP` trong khối v71).

## Cập nhật 22/12/2026 — v73: trang Sales cập nhật, khối doanh số 2 mục (người dùng yêu cầu)
- Khối doanh số: Renew / New chỉ còn **Kỳ vọng** và **Đang giao hồ sơ** (thay "Đang dự thầu"); bỏ "Chưa cập nhật" vì chưa cập nhật mà có số là không hợp lý. Tổng Renew / New = 2 mục này.
- Tab **Sales cập nhật**: mọi gói / cơ hội Sales đang theo dõi (kể cả phòng khám tư nhân không có trong kho thầu), lọc trạng thái, tìm, nút **Cập nhật** từng gói và **+ Thêm gói theo dõi**. Bước Đang dự thầu, Đã trúng, Trượt do hệ thống ghi nên không có nút.
- Follow up ▸ Renew / New: mỗi dòng có nút **Cập nhật** mở thẳng form của bệnh viện (có đúng 1 gói đang mở thì mở gói đó). Form cũ trong trang bệnh viện giữ nguyên.

## Cập nhật 22/12/2026 — v74: doanh số nha khoa (người dùng: "Tender Map nha khoa đang rỗng")
- Nhóm nha khoa không có sheet Follow up by Account ⇒ khối doanh số đọc `tender-info ▸ wSum line=dent&stages=0` (`FA.dLoad`, `FA.dX(pic, tỉnh)`): đã trúng = mọi hợp đồng hàng MANI nha khoa còn phát sinh trong FY × giá MMH bán NPP; kỳ vọng, đang giao hồ sơ theo Sales và NPP.
  Theo nhóm sản phẩm chọn ở Tender Result, theo PIC, theo tỉnh. Nha khoa không có nút Kênh thầu / Tư nhân.

## Cập nhật 22/12/2026 — v75: Existing Tender · Potential (người dùng chốt cách chia, giống email từng Sales)
- Khối doanh số + Tổng quan: **Existing Tender** = Từ FY trước · FY này New (chuyển từ hãng khác) · FY này Remaining (đã dùng MANI, trúng lại) · chưa có lịch sử thầu (chỉ hiện khi có);
  **Potential** = Đã nộp hồ sơ, chờ kết quả · Expected · Not Yet Updated. `FA.fl(x, pic, tỉnh)`; phần Existing đọc `wSum ▸ rev.cells` (cùng nguồn email), phần Potential nhãn khoa tính trực tiếp từ Follow up by Account ⇒ Sales cập nhật là đổi ngay.
- Bảng bên: Existing Tender còn trên 12 tháng · Potential MANI đến hạn thầu lại · Potential hãng khác đang giữ · Đang dự thầu; nhãn trạng thái Expected / Not Yet Updated (thay Renew / New / Đã nhập kỳ vọng / Cần follow up).

## Cập nhật 22/12/2026 — v76: Pending Tender (người dùng: "áp dụng khi có gói đang mở / chấm, không chỉ gói NPP của MMH dự")
- "Đã nộp hồ sơ, chờ kết quả" ⇒ **Pending Tender** = nhà phân phối của MMH đang dự + đang mời thầu + đang chấm, chưa có danh sách nhà thầu (`pend()` trong app.js, `rev.cells` loại bid · po · pu).
  Bệnh viện đang chấm mà nhà phân phối của MMH không dự (`px`) chỉ ghi dưới dòng, không cộng. Phần đã chuyển khỏi Expected / Not Yet Updated (`me` / `mn`) được trừ ra để không đếm 2 lần.

## Cập nhật 22/12/2026 — v77: Tổng quan mở sẵn · Tổng thị trường · Nhu cầu theo loại (người dùng)
- Vào Tender Map là mở **Tổng quan** (tab đầu tiên; điện thoại: bảng tự kéo lên nửa màn hình).
- **Tổng thị trường** = nhu cầu / năm của mọi hãng, phần MANI đang cung cấp, từng nhóm hàng; **Nhu cầu theo loại** = Existing Tender (từ FY trước · New · Remaining) · Potential (Pending Tender · Expected · Not Yet Updated) · Chưa bán được trong FY này (hãng khác còn hạn, chưa rõ hạn, đang chấm mà NPP của MMH không dự, trượt / dừng),
  xếp từ lớn đến nhỏ, bấm 1 loại ⇒ danh sách bệnh viện. Xem theo **Giá trị** hoặc **Số lượng** (số lượng luôn theo 1 nhóm hàng vì cái và sợi không cộng chung).
- Loại của từng dòng = cột `ty` của `wMkFac` (mmh-backend ▸ tools/market/build.mjs mục 9), chưa có thì `tyOf()` tự xếp. `nx` trong `rev.cells` cộng vào Not Yet Updated.

- **22/12/2026 — 2 ngôn ngữ VI | EN + chữ i giải thích nhóm bệnh viện (Tender Map v90)**: câu chữ rà lại theo bản góp ý, đổi tên nhóm (Existing Tender ⇒ MANI đang cung cấp, Expected ⇒ Sales đã cập nhật…). Sửa file gốc tiếng Việt xong phải chạy `node tools/i18n/build.cjs`; cách làm + bảng tên gọi: `tools/i18n/README.md`.

## Địa bàn Surgical (v96, 28/12/2026)

- Luật người phụ trách ở `terr.js`, GIỐNG HỆT `mmh-backend ▸ MMH_Terr.gs` (sửa ở mmh-backend rồi chép sang, tăng `terr.js?v=` trong `map/index.html`, `kqtt/index.html`, 2 file `sw.js`). Chia Viet Ha / Thang có hiệu lực từ 04/01/2027.
- Hà Nội chia theo TÊN BỆNH VIỆN ⇒ mọi chỗ gọi `SCOPE.inProv(ni, oi, tên)` và `SCOPE.ownerOf(ni, oi, loại hàng, tên)` phải truyền tên cơ sở. Không có tên ⇒ cả hai cùng thấy Hà Nội.
- Số lượng trúng thầu theo tỉnh dùng `COV.msRows()` (không dùng thẳng `ms().rows`): phần Hà Nội được tính theo bệnh viện của người đang xem.
- Kìm đính da Manipler ở Đà Nẵng cũ = Khang, qua An Tâm.
- Thử: `node tools/map_test_terr.js`. Bài khác mặc định chạy với mốc chưa tới (`map_mock.js ▸ opt.terr`).
