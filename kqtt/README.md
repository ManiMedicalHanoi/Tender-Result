# Tender Result 3.0 (thư mục `kqtt/`)

App phân tích thị trường thầu của MMH, bốn màn hình: **Thị trường sản phẩm** (dung lượng thị trường, thị phần MANI, chọn sản phẩm bằng hình, chọn kỳ tự do) ·
**Hợp đồng đang cung cấp** (giá trị hợp đồng hàng MANI, doanh số MMH ước tính trong năm tài chính, cập nhật bởi Sales trên Tender Map) ·
**Tiến độ thầu** (kế hoạch, đang mời thầu, đã mở thầu, có kết quả, kèm cảnh báo) · **Đối thủ** (hồ sơ cạnh tranh từng hãng).

- `index.html` (giao diện + CSS) · `core.js` (đăng nhập mã email qua Training Hub, tải gói dữ liệu, cài app) · `app.js` (năm màn hình) · `spec.js` (Tiêu chí kỹ thuật · Chủ đầu tư) · `vn-geo.js` (ranh giới tỉnh) · `sw.js`.
- **Kho này KHÔNG chứa dữ liệu.** Gói dữ liệu v3 do kho riêng tư `mmh-backend` ▸ `tools/kqtt/build3.mjs` dựng và gửi lên Training Hub; app tải sau khi đăng nhập email công ty.
- Đổi file ⇒ tăng `?v=` trong `index.html` và `V` + danh sách `CORE` trong `sw.js`.
- Thử trên máy: chép `index.html app.js core.js vn-geo.js` vào một thư mục cùng `data.json` (gói v3), `python3 -m http.server`, mã đăng nhập thử `123456`.
- Giao diện: nền sáng, Aptos, kẻ mảnh, không ô hộp đổ bóng; chữ dùng "Dung lượng thị trường", "Thị phần MANI", "Cập nhật bởi Sales".
- **Khung chung của MỌI màn hình (12/12/2026, người dùng yêu cầu các tab phải đồng nhất bố cục + câu chữ)**: thanh điều khiển = tiêu đề (`TT()`, trùng tên tab, không dòng mô tả phụ) · chọn sản phẩm (`prodBar`) hoặc ô tìm · nút chọn · **Từ ngày – đến ngày** (`timeCtl()` / `timeWire()`, chọn nhanh 3 / 6 / 12 tháng · 2 / 3 năm · năm tài chính · quý · tất cả; `ST.per` thêm dạng `<n>m` và `d:<yyyymmdd>:<yyyymmdd>`, lọc mọi màn hình);
  dòng cuối luôn "Đang xem: … · <từ ngày đến ngày>" + nút + "Nguồn: …". Từ dùng chung: **chủ đầu tư** (không "cơ sở"), **thị phần** (hãng trong thị trường / tại 1 chủ đầu tư) — "tỷ trọng" chỉ cho phần trong tổng của 1 nhà thầu / hợp đồng, **số lượng trúng · giá trị trúng · không trúng**, mục "Điểm chính", "Xếp hạng hãng / nhà thầu / chủ đầu tư", "… mua nhiều nhất".
  Màn hình mới phải dựng thanh điều khiển bằng `TT` + `timeCtl` và viết dòng "Đang xem".
- `spec.js` = 2 màn hình **Tiêu chí kỹ thuật · Chủ đầu tư** (dao + chỉ khâu nhãn khoa; gói kho thông số `hsData kind=ts`, `core.js ▸ KQ_TS_DATA`, thử trên máy: `ts.json`), dùng khung chung qua `window.KQ_UI`. Sinh từ bản mẫu ở `mmh-backend ▸ tools/spec/proto/` — sửa giao diện thì sửa thẳng `spec.js`.

## Góp ý 12/12/2026 (lượt 3) — thứ tự tab, xem theo năm, Nhà thầu, Thông số kỹ thuật

- Thứ tự tab: Thị trường sản phẩm · Hợp đồng đang cung cấp · Tiến độ thầu · **Chủ đầu tư · Nhà thầu · Đối thủ · Thông số kỹ thuật** (tab "Tiêu chí kỹ thuật" đổi tên).
- 4 tab sau xem theo **NĂM dương lịch** (`YM` trong app.js, kỳ riêng `ST.perY`, mặc định năm của dữ liệu mới nhất; bảng chọn: từng năm · Tất cả · 3 / 6 / 12 tháng · 2 / 3 năm · tự chọn ngày).
  Năm tài chính (FY) chỉ còn ở 3 tab kết quả thầu (kỳ `ST.per`). Không ghi "FY" / "năm tài chính" trong 4 tab đó.
- Nhà thầu: 3 cột (xếp hạng · hồ sơ · bản đồ + tỉnh + miền ở cột phải như tab Thị trường sản phẩm), tên nhà thầu hiện đủ (xuống dòng, không cắt "…").
- Thông số kỹ thuật (`spec.js`): mặc định **Bảng so sánh** = dòng là thông số MANI, cột là MANI · số hãng không đáp ứng · từng hãng trúng thầu trong kỳ
  (ô = Đáp ứng / Không / Một phần / Không công bố + giá trị hãng công bố; bấm tên hãng ⇒ **Từng hãng**). Bỏ kiểu tích chọn tiêu chí (người dùng: không hiểu tích ra cái gì).
  Chữ trên giao diện dùng "thông số", không dùng "tiêu chí". Bảng `.tbl` trên điện thoại ẩn cột 2 (quy tắc cũ) ⇒ bảng mới cần cột 2 phải tự bật lại như `.tbl.mx`.

## 12/12/2026 (lượt 4) — hàng qua đại lý ủy quyền · trung bình 1 năm

- Gói dữ liệu v3 cột 13 = nhà phân phối thực (`r.via`): nhà thầu đứng tên trên muasamcong là đại lý ủy quyền, hàng của Hùng Vĩ / I-Care (dao, chỉ khâu, ghim da MANI theo file thầu của nhà phân phối; thủy tinh thể HumanOptics theo địa bàn: miền Bắc đến hết Đà Nẵng cũ = Hùng Vĩ, còn lại = I-Care).
- Tab Nhà thầu: hồ sơ nhà phân phối có ô "Qua đại lý ủy quyền", bảng đại lý đứng tên, hàng MANI tính cả phần qua đại lý; hồ sơ đại lý ghi phần hàng của nhà phân phối. Giá trị trúng thầu (xếp hạng, tổng) vẫn theo tên nhà thầu trên muasamcong.
- Nút **Tính theo: Cả hợp đồng · Trung bình 1 năm** ở tab Nhà thầu (mặc định Cả hợp đồng) và Chủ đầu tư (mặc định Trung bình 1 năm): giá trị, số lượng ÷ số năm hợp đồng (`r.vy` / `r.qy`; hợp đồng dưới 12 tháng hoặc chưa rõ thời hạn giữ nguyên), có ghi "n trên m gói đã rõ thời hạn hợp đồng".
- Tab Chủ đầu tư (spec.js) lấy thời hạn theo số TBMT từ gói kết quả thầu: `KQ_UI.durOf(số TBMT)`.
- Thời hạn hợp đồng do bot đọc dần trên trang gói muasamcong (mmh-backend ▸ tender-info `MMH_WatchDur.gs`), ghi tab "Hiệu lực hợp đồng" của file Thị trường thầu · MMH.

## 13/12/2026 (lượt 5 — app.js v17, spec.js v4, sw v18)
- Danh sách mặt hàng trúng thầu (hộp chi tiết gói, danh sách hàng hóa, hồ sơ nhà thầu): số lượng · thời hạn hợp đồng (chưa rõ ⇒ tạm tính 12 tháng) · nhu cầu / tháng · đơn giá trúng + % so giá kế hoạch (dòng HSMT / QĐ KHLCNT cùng tên mặt hàng; không có ⇒ % giá trúng gói so giá gói) · tổng · nhà thầu trúng. Điện thoại: mỗi mặt hàng 1 thẻ.
- Gói chưa có kết quả: "Hàng nhóm MMH trong hồ sơ mời thầu" (gói dữ liệu `dl`, máy chủ tender-info `botMarket op=docl`) hoặc "Hàng nhóm MMH chủ đầu tư đã mua" (gói gần nhất từng nhóm). Dòng "Hàng MANI đã trúng" ghi rõ nhóm sản phẩm, SL, ngày trúng, hợp đồng đến tháng nào.
- Nhà phân phối, đại lý của MMH tô vàng (xếp hạng, bảng nhà thầu); dòng đang chọn tô xanh nhạt. Hồ sơ nhà thầu: ô số ghi thứ hạng; "Gói gần nhất" chọn xem gói khác (‹ › / danh sách).
- Quay lại: nút Quay lại của điện thoại / trình duyệt lùi đúng từng bước (khung chi tiết ⇒ hồ sơ ⇒ danh sách ⇒ tab trước); điện thoại có nút nổi "‹ Danh sách" khi đang xem hồ sơ.

## 13/12/2026 — v18
- Thị trường sản phẩm: thước đo **Giá MMH** (USD, = SL × giá bán trung bình MMH → NPP, tính trong gói dữ liệu, bảng giá không có trong kho này) + mục **Theo giá MMH bán NPP**: dung lượng thị trường và thị phần MANI.
- Chọn sản phẩm có **Tất cả nha khoa · Tất cả nhãn khoa · Tất cả** (chỉ các nhóm hàng MMH; chỉ ở tab này — sang tab khác tự về một nhóm cùng chuyên khoa). Xem Tất cả: cơ cấu theo nhóm sản phẩm (bấm để mở nhóm), không có Số lượng / Phân khúc giá (khác đơn vị).
- Mọi nhóm có ảnh (trâm bít: ảnh catalogue MANI; nhóm liên quan: ảnh minh hoạ, ở `mmh-backend ▸ tools/kqtt/thumbs.json`).

## 13/12/2026 — v19 (người dùng yêu cầu)
- **Tender Map là 1 trang của Tender Result** (thứ tự: Thị trường sản phẩm · Tender Map · Hợp đồng · Tiến độ thầu · Chủ đầu tư · Nhà thầu · Đối thủ · Thông số kỹ thuật): khung nhúng `../map/?embed=1&team=surg|dent`,
  giữ nguyên khi đổi trang (không tải lại). Liên kết "trên Tender Map" ở mọi trang (`data-tm="Tỉnh|Bệnh viện"`, `KQ_UI.tmOpen`) ⇒ chuyển trang + `postMessage {tm:'open'}` ⇒ Tender Map mở đúng tỉnh / bệnh viện
  (tên không khớp ⇒ mở tỉnh + điền ô tìm). Trang Tender Map riêng (`map/`) vẫn dùng được.
- **Thanh trang dạng khối nổi** (biểu tượng + tên, trang đang mở tô đậm) và dòng **đặc tính chính** của trang đang xem (`MINFO`) ngay dưới thanh trang. Trang mới ⇒ thêm vào `MODES` + `MINFO` + `MICO`.

## Thông tin mới · Thông báo · Làm mới (v22, 14/12/2026)
- Thanh trên cùng: dòng chữ chạy chậm (14 ngày gần nhất, CHỈ tin của trang + nhóm sản phẩm đang xem; rê chuột để dừng, bấm để mở): KQTT mới · Sales cập nhật thầu (fuList của CRM Surgical / Dental, bỏ dòng hệ thống tự ghi, nhóm SP theo loại hàng) · Đi địa bàn (visitFeed 60 ngày, lượt Completed, gom theo PIC × ngày, nhóm SP theo Product group) · Gói thầu mới (kế hoạch / mời thầu; gói đã đọc HSMT phải có dòng của nhóm) · Nghiên cứu đối thủ (mcList) · KQTT theo từ khoá (tender-info `wNews`).
- "KQTT mới" = gói có kết quả lần đầu xuất hiện trong dữ liệu trên máy này (IndexedDB `nwseen`); lần đầu dùng ngày phê duyệt.
- Nút chuông = trang Thông báo (nền mờ): Từ ngày – Đến ngày (mặc định từ lần xem trước), nhóm đang xem / tất cả sản phẩm, lọc theo loại; số đỏ = tin chưa xem.
- Nút Làm mới = kiểm bản app mới (index.html) + dữ liệu mới (hsData) rồi tải lại; tự kiểm 10 phút / lần, có bản mới ⇒ chấm xanh.

## v24 (14/12/2026, người dùng yêu cầu)
- Link nguồn: `KQ_SRCFIX` (core.js) đổi link api.fda.gov (JSON thô) sang trang tra cứu FDA (Establishment Registration & Device Listing theo tên / số đăng ký / tên thương mại; 510(k) theo số K…); ghép lại đường dẫn có dấu cách.
- Tab "Chủ đầu tư" đổi tên **Địa bàn** (mọi chữ "chủ đầu tư" trên app ⇒ "địa bàn").
- Địa bàn: chuỗi hãng trúng qua các năm theo từng loại (MANI 2024 → Feather 2025 → MANI 2026, dùng toàn bộ lịch sử, không theo bộ lọc năm) dưới tên địa bàn + dòng gọn trong danh sách; bấm 1 mốc ⇒ cửa sổ các gói của mốc đó (nhà thầu không trúng + lý do).
- "Địa bàn đổi hãng đứng đầu" bấm ⇒ gói năm trước / năm sau + "Vì sao đổi hãng" (hãng cũ có chào không, trượt vì giá / kỹ thuật…, khi có danh sách nhà thầu).
- Đối thủ ▸ Điểm chính: "B thay MANI tại n địa bàn" / "MANI thay B" bấm ⇒ từng địa bàn, gói 2 năm, NPP của MMH có dự không, giá so bên trúng.

## v25 (14/12/2026) — kiểm chứng nguồn thông số kỹ thuật
- Mọi link nguồn của kho thông số được máy mở thật (vượt trang xác nhận nhân viên y tế), lưu chữ trang, đối chiếu với nội dung thông số. Gói dữ liệu ts có `ck` từng thông số:
  v đã thấy nội dung trên trang · g trang cần xác nhận nhân viên y tế (kèm ảnh chụp `D.shots[sh]`, nút "Ảnh trang nguồn") · w mở được nhưng nội dung trong ảnh / PDF quét, chưa đối chiếu tự động
  · b trang chặn máy truy cập · x link chết / nguồn không phải link ⇒ hạ về "Chưa xác minh" (không còn tính Đáp ứng / Không đáp ứng) · l tài liệu MMH Library (MANI).

## v26 (14/12/2026, người dùng góp ý)
- Chi tiết gói (Tiến độ thầu, Nhà thầu ▸ Gói gần đây): khung ý chính theo ĐÚNG bước (kế hoạch · mời thầu: hạn đóng, mặt hàng MMH trong HSMT · mở thầu: số nhà thầu, giá thấp nhất, hạng giá NPP · kết quả: nhà thầu trúng, hàng MANI) + "Gói gần nhất của địa bàn" 1 dòng / nhóm SP (hãng ~SL/năm, giá trúng, hợp đồng đến) — bỏ bảng lịch sử dài.
- Nhà thầu: thanh chuyên khoa · nhóm SP · hãng · địa bàn mua nhiều nhất bấm ra mặt hàng; "Gói gần đây đã tham dự" bấm ra gói.
- Chữ: "Bệnh viện chuyển sang hãng khác so với năm trước" (thay "Địa bàn đổi hãng đứng đầu").

## v29 (14/12/2026) — Thông số kỹ thuật: 7 nhóm nha khoa

- Tên nhóm trên màn hình Thông số kỹ thuật: Trâm tay · Trâm máy · Trám bít ống tủy · Mũi khoan · Composite · Keo dán · Tẩy trắng (`GS` trong spec.js). Dữ liệu (gói `ts`, gen 202612141216): tiêu chí theo TSKT nha khoa MANI (Catalogue 2026, rà 16/11/2026) + tờ thông tin MANI Medical Germany 11/2025; các hãng trúng thầu 2024–2026, mọi nguồn đã mở lại và đối chiếu.

## v28 (14/12/2026) — Đối thủ: MANI luôn có trong Xếp hạng hãng

- Danh sách Xếp hạng hãng ở màn hình Đối thủ luôn có dòng MANI (tô vàng, nền `--sel`), kể cả khi MANI ngoài 16 hãng đầu. Bấm dòng MANI không đổi hãng đang so sánh.

## v27 (14/12/2026) — Thông số kỹ thuật: nhóm Ghim da (kìm đính da)
- Tab Thông số kỹ thuật có thêm nhóm **Ghim da**: 16 tiêu chí MANI Manipler AZ / DSX / S-2 (số ghim, kích thước ghim sau khi bấm, đường kính dây, thép 316L, MRI, chống kẹt ghim, tầm nhìn, lực bóp, kích thước, góc bấm, đầu xoay, tiệt trùng, đóng gói, hạn dùng, kìm tháo ghim) + xuất xứ, chứng nhận; nguồn MANI = MMH Library.
- 16 hãng đã trúng thầu ghim da 2024–2026 (Covidien, Teleflex, Meril, Healthium, Sunmedix, Ningbo Advan, Lookmed, Coopwin, Sinolinks…): thông số đọc trên trang hãng / GUDID / PMDA / EUDAMED, mọi link đã được máy mở và đối chiếu. Integra / Codman là kẹp cầm máu da đầu ⇒ không tính vào nhóm này.
- Bảng so sánh: cột "Hãng không đáp ứng" xuống dòng, không còn đè chữ sang cột bên.

### v30 (14/12/2026) — logo hãng
Danh sách hãng (Đối thủ, Thị trường, Thông số kỹ thuật) và ảnh đại diện đầu hồ sơ hãng hiện **logo chính thức** — biểu tượng lấy từ trang chủ website của chính hãng
(`kqtt/logo/*.png` 64 px + `logo/index.json` = tệp + URL nguồn; rê chuột thấy tên miền nguồn). 63 hãng; hãng chưa có website / logo trang chủ không phải của chính hãng
(3M ⇒ Solventum, Covidien ⇒ Medtronic, Nexcomp ⇒ Meta Biomed) giữ chấm màu / chữ cái đầu. Nhà thầu (công ty Việt Nam) chưa có logo — dữ liệu không có website nhà thầu.
Gắn bằng `core.js` (MutationObserver: phần tử có `data-b` / `data-k` + `i.dot`). Thêm logo: đặt PNG vào `kqtt/logo/`, thêm dòng vào `index.json` kèm nguồn.

### v31 (14/12/2026) — Thông số kỹ thuật · Địa bàn: số lượng đã làm sạch như các tab khác
Gói thông số (`hsData kind=ts`) dựng riêng, chưa qua bước làm sạch của `tools/kqtt/build3.mjs` ⇒ gói composite BV Việt - Hàn Đà Nẵng (IB2500589553) ghi đơn vị **mg**
(100.000 mg × 3 + 70.000 mg) bị cộng thành 370 nghìn tuýp, Prevest Denpro 71.202 tuýp · 18%. `spec.js` nay làm sạch lúc mở gói, GIỐNG HỆT build3: composite giá trị ÷ SL < 1.500 đ ⇒ mg ⇒ tuýp
(2 g lỏng · 4 g đặc), giá / đơn vị < 1/20 mức thấp nhất của nhóm ⇒ bỏ giá, giữ số lượng. Sửa luật làm sạch ở build3 ⇒ chép sang `spec.js` (khối `LO`). Thị phần mọi tab tính theo số lượng.

### v32 (14/12/2026) — tên nhà thầu, bệnh viện bấm được
Hồ sơ hãng (Đối thủ): "Nhà thầu phân phối chính" ⇒ hồ sơ ở tab Nhà thầu; "Địa bàn mua nhiều nhất của hãng" ⇒ hồ sơ bệnh viện ở tab Địa bàn (`KQ_UI.hdOpen` ⇒ `KQ_TS.openHosp`,
khớp tên + tỉnh sau khi bỏ dấu; bệnh viện không có trong gói thông số ⇒ Tender Map). Thông số kỹ thuật ▸ Từng hãng: "Nhà thầu trúng", bảng Không trúng thầu, danh sách nhà thầu dự từng phần ⇒ hồ sơ nhà thầu.
Tên nhà thầu từ gói khác viết khác ⇒ `ntName` tìm tên đúng (bỏ "công ty, TNHH, cổ phần…", rồi chứa nhau). Mọi liên kết mới dùng `data-nt="<tên>"` / `data-hd="<bệnh viện>|<tỉnh>"` (bắt chung ở `document`), nút Quay lại về đúng tab trước.

### v33 (14/12/2026) — một đơn vị tiền cho mọi tab: USD / VNĐ + tỷ giá
Nút **USD · 26.000** trên thanh trên cùng (`#curB`): chọn USD hoặc VNĐ, sửa tỷ giá (mặc định 26.000 đồng / 1 USD), lưu trên máy (`localStorage.mmh_cur` {u, r}).
Mọi số tiền đi qua `window.KQ_CUR` (core.js): `num` (tổng, không kèm đơn vị) · `short` · `price` (đơn giá) · `money` (kèm đơn vị) · `unit()` "đồng" / "USD" · `su()` "đ" / "USD".
Dữ liệu gốc: giá trị trúng thầu = đồng, giá MMH bán NPP (dung lượng "Giá MMH", doanh số MMH ước tính, tab Hợp đồng) = USD ⇒ quy đổi theo tỷ giá đang chọn.
Tender Map (`map/app.js` v67) đọc cùng khoá + nhận `postMessage {tm:'cur'}`; đổi ở Tender Map thì Tender Result cũng đổi (sự kiện `storage`). Xuất Excel nghiên cứu giữ cột "(đồng)".
**Số tiền mới trên giao diện: dùng `KQ_CUR` (app.js: `fmtV` / `fmtU` / `U` / `PZ`), không viết cứng "USD", "đồng", "đ".**

### v35 (14/12/2026) — góp ý của người dùng
- **Địa bàn ▸ Smart Search** (`spec.js` ▸ `smMatch` / `sgWire`): gõ không dấu, khớp đầu từ, hiểu viết tắt (bv, tp, hcm, rhm, ttyt, dk, tw…); "mắt" không khớp "hàm mặt" trừ khi gõ "ham".
  Hộp gợi ý: tỉnh (lọc tỉnh) · địa bàn của nhóm đang xem (mở hồ sơ) · địa bàn chưa mua nhóm này (mở Tender Map); ↑ ↓ Enter Esc.
- **Tiến độ thầu**: mỗi lần xem 1 bước (bấm ô bước), mỗi gói 1 dòng rộng: thời điểm (còn n ngày / n ngày từ khi mở thầu) · địa bàn + gói · đường tiến độ 4 bước có ngày
  (Kế hoạch ⇄ mời thầu ghép theo `pkSib`, mời thầu ⇄ kết quả theo cùng số gói) · giá gói · tình trạng. Điện thoại: dòng xếp chồng.
- **Hợp đồng đang cung cấp**: bỏ 2 thanh "Bên trúng thầu" + "Thời hạn hợp đồng"; thêm khối **Doanh số Sales cập nhật** (Kỳ vọng · Đang dự thầu · Chưa cập nhật,
  cả Ngoại & Nhãn khoa + Nha khoa, theo bộ lọc chuyên khoa / nhóm SP) chia Theo nhóm sản phẩm · Theo tỉnh · Theo cơ sở (bấm ⇒ lọc nhóm / mở Tender Map).
  Dữ liệu `DT.sales.det` = `[tier, nhóm, cơ sở, tỉnh, PIC, USD, bước, SL, surg|dent, tư nhân]` (mmh-backend build3 ▸ crm-surgical `fuRevSum.det` + crm-dental `fuRevSum`).

### v34 (14/12/2026) — danh mục hàng hóa đầy đủ của kế hoạch / HSMT
- Người dùng: bấm thông báo "Kế hoạch LCNT" mà không thấy gói đó có sản phẩm gì.
- Gói dữ liệu có thêm `ia[chỉ số gói]` = `[{k: loại tài liệu, s: phần, u: link file, n: số mặt hàng, t: tổng tiền, r: [[tên, hãng, ĐVT, SL, đơn giá, thành tiền, nhóm SP MMH, phần / lô]]}]`
  (mmh-backend ▸ tender-info `MMH_WatchItems.gs` + `tools/msc/doc_items.py`: Claude dựng lại bảng từ QĐ phê duyệt KHLCNT / HSMT, bản scan đọc thẳng ảnh trang).
- Khung Gói thầu (kế hoạch / mời thầu): bảng "Danh mục hàng hóa", dòng thuộc nhóm hàng MMH tô vàng; ý chính ghi "n mặt hàng · có / không có sản phẩm thuộc nhóm hàng MMH".
  Gói mời thầu chưa đọc HSMT ⇒ dùng danh mục của gói kế hoạch cùng địa bàn, tên gói giống (`pkSib`), và ngược lại; gói kế hoạch ghi "Đã có thông báo mời thầu …".
- Dải tin / Thông báo: gói đã có danh mục chỉ vào trang 1 nhóm sản phẩm MMH khi danh mục có dòng của nhóm đó ("Danh mục có: …"); chưa đọc ⇒ "Chưa đọc danh mục". Trang nhóm liên quan giữ như cũ.

### v36 (15/12/2026) — rà soát UI/UX
- Thị trường sản phẩm: biểu đồ Cơ cấu hãng không còn co nhỏ hơn nội dung (`.sec.grow.fit`) — trước đè lên mục Cơ cấu theo loại ở màn 1440 px.
- Đối thủ: thanh xếp hạng tính trên cả MANI (`mxL`) — trước MANI > 100% ⇒ trang tràn ngang trên điện thoại. `.rk .tr` cắt phần thừa.
- Phần đầu trang gọn hơn (khối CSS 15/12 cuối `<style>`): máy tính thấp hơn ~26 px; điện thoại thanh trên cùng 1 dòng (Cài app ⇒ "Cài", tên ⇒ chữ cái đầu `#whoB[data-i]`, bấm vẫn đăng xuất 2 lần), ẩn dòng đặc tính trang.
- Kỳ xem dùng chung: chọn n tháng gần nhất · tự chọn ngày · Tất cả ở 1 trang ⇒ mọi trang cùng kỳ (`setPer`). Năm dương lịch / năm tài chính / quý vẫn riêng theo nhóm trang.
- Câu lỗi kỹ thuật ⇒ câu thường (`KQ_ERR`, chi tiết ở title `KQ_ERRT`, core.js). Lỗi mới hiện cho người dùng: dùng `KQ_ERR(e)`.

### v37 (15/12/2026) — thị phần trong hợp đồng đang hiệu lực + mức thiếu dữ liệu
- Thị trường sản phẩm: ô **Thị phần MANI trong hợp đồng đang hiệu lực** tại ngày cuối kỳ (`liveAt` / `liveBlk`: bắt đầu tháng sau ngày có kết quả, hết sau thời hạn; chưa rõ thời hạn ⇒ tạm tính 12 tháng như trang Hợp đồng; tính theo số lượng / giá trị mỗi năm). Thị phần "trúng trong kỳ" nhảy mạnh theo vài gói lớn nhiều năm, ô này ổn định hơn.
- Cơ cấu hãng theo năm tài chính: dòng cam "chưa rõ hãng x% · thời hạn y%" (`dqOf`, khi hãng ≥ 5% / thời hạn ≥ 30% số lượng), rê chuột xem đủ 2 tỷ lệ.

### v39 (22/12/2026, người dùng) — Thị trường sản phẩm gọn lại, Tender Map dùng chung thanh chọn sản phẩm
- Thanh chọn sản phẩm (mọi trang + Tender Map) = MỘT hàng ảnh (`prodBar` ▸ `.pst`, tên ngắn dưới ảnh, "Tất cả …", "Nhóm khác" mở bảng chọn đầy đủ); bỏ nút lớn + tiêu đề trang cạnh ảnh; dòng đặc tính trang không lặp tên trang.
- Đầu Thị trường sản phẩm: 3 số lớn (gói thầu theo số TBMT không trùng · địa bàn mua · tỉnh thành); Dung lượng thị trường 3 dòng — Số lượng · Giá trị theo giá trúng thầu · Giá trị theo giá MMH bán NPP, mỗi dòng có thị phần MANI ngay dưới.
  Thay đổi thị phần ghi "tăng từ a% lên b% so với cùng kỳ năm trước" (không dùng "điểm"). Thị phần theo giá MMH gần bằng theo số lượng vì mọi hãng tính cùng một giá (ghi ở chú thích).
- Ô "MANI đang cung cấp" (= thị phần trong MỌI hợp đồng của cả thị trường còn hiệu lực tại ngày cuối kỳ, kể cả hợp đồng trúng trước kỳ) thay "Thị phần MANI trong hợp đồng đang hiệu lực".
- Mục giữa: **Thị phần** (Theo hãng = biểu đồ tròn + bảng so cùng kỳ năm trước · Theo khoảng giá = biểu đồ tròn cả thị trường và của MANI, giá cao / trung bình / thấp so giá giữa từng loại) · **Địa bàn tiềm năng**.
  Bỏ "Theo thời gian (FY / quý)", "Phân khúc giá" riêng; "Đến hạn thầu lại" chuyển sang Tender Map. **Mọi phần theo kỳ đang chọn ở trên (năm / khoảng ngày)**.
- Tender Map trong Tender Result: `?embed=1&team=&g=<nhóm>` + `postMessage {tm:'prod', g, name}` khi đổi nhóm; đổi chuyên khoa ⇒ nạp lại khung.

### v40 (22/12/2026, người dùng: "thay chữ bằng ảnh; các tab có khớp, có trùng lặp, có mạch lạc không")
- `prodBar` = ô ảnh cho MỌI lựa chọn (Tất cả · Tất cả nhãn khoa · Tất cả nha khoa = ảnh ghép 4 sản phẩm; Ghim da nằm cùng hàng nhãn khoa) và dùng ở **mọi trang**: Hợp đồng, Tiến độ thầu, Nhà thầu bỏ nút Chuyên khoa riêng, theo `ST.g`. Đối thủ · Địa bàn · Thông số chỉ xem từng nhóm: "Tất cả" được nhớ ở `ST.hold`, quay lại trang khác thì trả về.
- Bỏ tiêu đề lặp tên trang (`TT` = ''). Cách tính gọi thống nhất: Số lượng · Giá trúng thầu · Giá MMH.
- Thị trường sản phẩm: bỏ khối Cơ cấu theo hãng (trùng Thị phần ▸ Theo hãng, nay liệt kê 8 hãng) và nút đổi sang Địa bàn tiềm năng; bên phải = Phân bố theo tỉnh + Địa bàn mua nhiều nhất (`mkHosp`).
- Hợp đồng đang cung cấp: giá trị theo giá trúng thầu VÀ giá MMH; bỏ danh sách hết hạn + bảng Sales cập nhật chi tiết (đã có ở Tender Map), còn 3 số + nút sang Tender Map.
- Tiến độ thầu: gói mời thầu thiếu ô "đóng thầu" dùng ngày mở thầu (trước bị bỏ hẳn ⇒ "Đang mời thầu 0"); chưa rõ cả hai ⇒ tính gói đăng trong 20 ngày. Chọn 1 nhóm sản phẩm ⇒ gói có nhóm đó trong danh mục đã đọc (`pkGs`); gói chưa đọc được danh mục có nút xem thêm.
- v41: ô gộp nằm bên PHẢI hàng sản phẩm, tên Sản phẩm nhãn khoa · Sản phẩm nha khoa · Tất cả sản phẩm; đang xem Tất cả vẫn giữ hàng ảnh của chuyên khoa vừa xem (`ST.gl`).
- v41: sửa `tot()` bỏ qua cách tính truyền vào ⇒ thị phần ở Đối thủ sai khi Thị trường sản phẩm đang xem theo tiền.

### v43 (22/12/2026, người dùng: "bấm trong Tender Result phải ra luôn dữ liệu địa bàn hoặc file trên Google Drive, không sang Tender Map")
- Không còn nút nào mở Tender Map: bệnh viện ⇒ `hdOpen` (tab Địa bàn; không có trong gói thông số ⇒ `hsDrawer` = mọi gói thầu của địa bàn), tỉnh ⇒ `KQ_TS.openProv`, "Xem từng bệnh viện" ⇒ `sdDrawer`.
- Bảng gói thầu có mục **Hồ sơ trên Google Drive** (`docLoad` ⇒ `KQ_PKFILES` ⇒ tender-info `wPkFiles`), xếp theo Kết quả · Mở thầu · Mời thầu · Kế hoạch. Gói cũ chỉ có kết quả cũng mở được (`pkOpen`).
- Link thẳng 1 gói: `kqtt/#pk=IB…`.

### v44 (22/12/2026, người dùng: "bấm vào xem dữ liệu phải có thống kê, phân tích số liệu, làm nổi con số, có ảnh sản phẩm; không nhất thiết đóng khung")
- Khối phân tích đầu MỌI bảng mở ra (`AN`): con số lớn · Điểm chính (tự tính từ đúng các dòng đang xem, đổi theo ô tìm) · ảnh sản phẩm + số lượng, thị phần, giá bình quân · thị phần theo hãng · theo năm.
  Danh sách hàng hóa, Hợp đồng MANI, Sales cập nhật, Địa bàn, Gói thầu (`pkAna`: đúng bước của gói).
- Danh sách hàng hóa tính TRUNG BÌNH 1 NĂM hợp đồng (`yr: 1`) để khớp số ở trang; địa bàn (lịch sử nhiều năm) và 1 gói tính cả hợp đồng. So cùng kỳ / theo năm chỉ hiện khi dữ liệu đang xem phủ đủ năm.
- Bảng mới ⇒ dùng `AN.full` / `AN.figs` / `AN.prods` / `AN.pts`, không liệt kê trần.

### v45 (22/12/2026, rà soát toàn bộ: "đã mượt, không mâu thuẫn, dữ liệu hợp lý chưa"; "2 biểu đồ khoảng giá không khớp thị phần chung")
- Thị phần theo khoảng giá = 1 biểu đồ: vòng ngoài là cả thị trường chia theo khoảng giá, vòng trong là phần của MANI; dòng không có đơn giá nằm ở "Chưa có giá" ⇒ tổng và thị phần MANI luôn bằng "Theo hãng".
- Địa bàn · Thông số kỹ thuật lấy mặt hàng từ CÙNG gói dữ liệu `kind=kq` với các trang khác (`KQ_UI.data()`, trước đọc gói `ts` đứng ở ngày cũ ⇒ thị phần lệch).
- Tiến độ thầu: kế hoạch đã ra TBMT không đếm lại ở bước Kế hoạch. Tender Map ghi tiền cùng kiểu Tender Result ($3.846 · $1,2 triệu).
- Dung lượng, hãng: hàng lạc nhóm (mũi khoan sọ não, kim bơm xi măng cột sống, bồn rửa composite, hóa chất giặt là…) lọc ở kho (mmh-backend ▸ `wtqStrict_`), tên hãng viết khác kiểu gộp ở `build3.mjs`.

### v46 (22/12/2026, người dùng: "đưa dung lượng thị trường vào giữa, to lên, phần trăm nhỏ lại; khoảng giá theo phân khúc nhìn không hiểu, tạo lại")
- Biểu đồ tròn Thị phần: giữa vòng là dung lượng (số to + đơn vị), dưới là thị phần hãng đang xem (`donut`, vẽ trên khung 240, vành 25).
- Theo khoảng giá: khoảng tiền thật theo đơn vị tiền đang chọn ("Dưới 3 USD", "80 đến 120 nghìn"), mốc = số tròn gần phân vị 25 · 50 · 75 % số lượng của nhóm / loại (`pCuts`, mọi thời gian ⇒ đổi kỳ không đổi mốc, 2 mốc cách nhau ≥ 1,4 lần).
  Mỗi khoảng 1 thanh: MANI (vàng) và hãng khác (xám), dài theo dung lượng; dưới là thị phần MANI + 3 hãng lớn. Bỏ cách chia theo "giá giữa" và vòng tròn 2 lớp.

- **22/12/2026 — 2 ngôn ngữ VI | EN + chữ i giải thích nhóm bệnh viện (Tender Result v43)**: câu chữ rà lại theo bản góp ý, đổi tên nhóm (Existing Tender ⇒ MANI đang cung cấp, Expected ⇒ Sales đã cập nhật…). Sửa file gốc tiếng Việt xong phải chạy `node tools/i18n/build.cjs`; cách làm + bảng tên gọi: `tools/i18n/README.md`.

## Báo cáo địa bàn PDF (v47, 23/12/2026; viết lại 30/12/2026)
- Người dùng 30/12/2026: "PDF quá rườm rà, khoanh vùng theo nhóm sản phẩm theo chuyên khoa, phân tích sâu đối thủ, dung lượng thị trường ở địa bàn, vùng, cả nước". Bố cục do ChatGPT đề xuất.
- Nút **Tải báo cáo PDF** ở hồ sơ 1 bệnh viện (Giao diện 1 và các trang cũ) ⇒ `repOpen` tải `report.js` (lần đầu) ⇒ khung `.rpv` xem các trang A4, **Tải PDF** · In (máy tính) · Đóng (Esc, nút Quay lại).
  Bệnh viện mua cả hai mảng ⇒ có nút chọn Tất cả | Nhãn khoa, ngoại khoa | Nha khoa, mở sẵn đúng chuyên khoa đang xem (`me.loc`), tệp tải về chỉ có phần đang chọn.
- **Trang đầu**: mỗi chuyên khoa một bảng, mỗi nhóm hàng một dòng (số lượng, giá trị một năm, thị phần MANI, Top 1, gói đang mở). KHÔNG cộng số giữa các chuyên khoa.
  **Mỗi nhóm hàng một khối**: dung lượng + thị phần từng hãng ở 4 phạm vi (bệnh viện, tỉnh, miền, cả nước) · Đối thủ cạnh tranh (thị phần từng phạm vi, loại hàng trúng nhiều nhất, khoảng đơn giá, nhà thầu chính) · bệnh viện khác trong tỉnh đang dùng MANI
  · Hợp đồng tại bệnh viện (đơn giá, lần trước, trung vị BV khác, giá tối thiểu MANI) · gói đang mở (mặt hàng, thông số, giá kế hoạch, mức đáp ứng MANI, nhà thầu). **Cuối**: việc cần làm theo chuyên khoa.
- Nhu cầu một năm (`NC`, dùng chung cho 4 phạm vi): từng bệnh viện × loại hàng ⇒ hợp đồng còn hạn; hết hạn chưa quá 12 tháng ⇒ gói gần nhất. Giá trị theo giá MMH bán cho NPP (`r.ey`), thị phần theo số lượng, chỉ tính dòng có ghi hãng.
- `extra` đọc thêm bằng phiên email (thiếu phần nào bỏ phần đó): tender-info `wPipe` (nhà thầu từng phần) · crm-surgical `fuHospPrice` (giá tối thiểu MANI) · `winMap` Hùng Vĩ, I-Care. Mức đáp ứng lấy từ `MOIX.FW.hgOf` (cùng số với thẻ gói).
- Chia trang (`paginate`): các khối nối tiếp nhau, còn dưới một phần ba trang thì sang trang mới; bảng dài chia theo dòng, lặp tiêu đề cột, không để lẻ một dòng.
- Lớp CSS của trang báo cáo tự thêm tiền tố `z-` lúc chạy (`zc`). Sửa `report.js` ⇒ dựng lại `report.en.js`, tăng `?v=` trong `app.js ▸ repOpen`. Thử: `node tools/moi_test.js <thư mục ảnh> bcao`.
- Mã MANI đại diện để so giá: `SUT`, `codeOf` (chỉ mã, GIÁ không bao giờ ghi trong kho). Người phụ trách: `picOfH`, cùng luật `map/app.js`. "Không tham dự" chỉ ghi khi đã có danh sách nhà thầu. Tên, logo hãng lấy từ `MOIX.hang`. Ảnh sản phẩm `rp/*.webp` lấy từ wiki MMH (đang công khai).

**23/12/2026 — dữ liệu mới tự báo**: app đang mở hỏi máy chủ 4 phút / lần và ngay khi quay lại app; có dữ liệu hoặc bản app mới ⇒ nút Làm mới chuyển xanh "Dữ liệu mới" (điện thoại: chấm xanh).

## Tải Excel lịch sử thầu của nhà thầu (27/12/2026, người dùng yêu cầu)
- Trang Nhà thầu: nút **Tải Excel lịch sử thầu** (mọi nhà thầu đang lọc: Tổng hợp · Hàng MANI theo năm · Hàng MANI đã trúng · Mọi mặt hàng) và **Tải Excel** ở hồ sơ từng nhà thầu; khung "Danh sách hàng hóa trúng thầu" có **Tải Excel** đúng các dòng đang tìm.
  Hàm `goodsXl` / `ntXl` / `listXl` trong app.js. CHỈ số liệu công bố trên muasamcong; không bao giờ đưa giá MMH bán nhà phân phối (`r.est`) vào file.
- Đổi ô Nhóm hoặc Xếp theo thì hồ sơ bên phải chuyển sang nhà thầu đứng đầu danh sách.

## Giao diện 1 (`moi/`, 29/12/2026, người dùng: "đơn giản hơn nhưng trực quan hơn, nổi bật số liệu quan trọng")
- Lớp phủ toàn màn hình trong Shadow DOM (`moi/moi.js` ▸ `window.MOI`, `moi/moi.css`), 5 mục: **Tổng quan · Tender Map · Gói thầu · Đối thủ · Theo dõi** + Thêm (mọi trang trước đây, vẫn chạy). Trên màn hình gọi là Giao diện 1 | Giao diện 2;
  chọn Giao diện 2 ⇒ `localStorage.mmh_moi = '0'`, nút nổi `#moiB` đưa về. Nhập kỳ vọng, tham dự: khối Follow up thầu (`follow.js`, xem dưới); link email `#tg=` / `#nt=` vẫn mở trang cũ, `#pk=` mở thẻ gói ở giao diện mới.
- Không dùng chữ "trọng điểm" (người dùng yêu cầu) ⇒ **Khách hàng cần follow**, nằm trong Tender Map: Đang mời thầu · Hợp đồng MANI · Hợp đồng hãng khác (đã hết ≤ 12 tháng hoặc còn dưới 3 tháng) · Chờ kết quả (`VC`, `thong()`).
- **Một cách chia dung lượng cho mọi mục** (`ST`, `thong()`): mỗi nhu cầu (bệnh viện × sản phẩm) thuộc ĐÚNG 1 trong 3 tình trạng, cộng đủ 100%, cùng 5 màu ở mọi nơi (người dùng 29/12/2026: "đến kỳ thầu lại" khó hiểu, có sót demand không):
  **Hợp đồng còn hiệu lực** (`ma` MANI · `xa` hãng khác, dòng nhỏ "hết hạn trong FY68") · **Đang đấu thầu** (`du` NPP đang dự · `ho` chưa thấy NPP dự) · **Hợp đồng đã hết hạn** (`ky` chưa có gói thầu mới, dòng nhỏ "từng dùng MANI").
  Nhóm cũ "Đến kỳ thầu lại" trộn hợp đồng đã hết với hợp đồng hãng khác còn hạn nhưng hết trong FY ⇒ đã bỏ; `xa` + `ky` = "Chưa ra hồ sơ" của Tender Map (cách chia bên trong khác nhau).
  **Con số tổng KHÔNG phải toàn bộ nhu cầu**: chỉ gồm bệnh viện đã có kết quả thầu. Dòng "Chưa tính vào tổng" (`ngoai()`) ghi số cơ sở công lập chưa có kết quả thầu (danh mục `map/csyt.js` trừ số bệnh viện có dữ liệu, làm tròn chục), bệnh viện tư nhân trong danh mục, bệnh viện có mặt hàng thiếu số lượng, đơn giá.
  Thị phần hãng (`chiaHang`, `hangCua`) dùng đúng mẫu số đó, chỉ tính hợp đồng còn hiệu lực ⇒ dùng cho "MANI đang cung cấp" (tình trạng hôm nay). Thị phần từng hãng là chỉ tiêu KHÁC, xem mục thị phần 30/12/2026 bên dưới. Phần đang ra hồ sơ hoặc đã hết hợp đồng ghi "chưa thuộc hãng nào".
- Dữ liệu: kho thị trường `wMkFac` (nhu cầu, tiền theo giá MMH do máy chủ tính); chưa tải được ⇒ tạm tính từ kết quả trúng thầu của gói dữ liệu, dưới số tổng ghi rõ "theo giá trúng thầu" hay "theo giá MMH bán".
  Đơn giá vượt trần (`TRAN`, như `WTQS.PCMAX`) ⇒ ô thành tiền ghi cả gói, không tính vào dung lượng. Tên bệnh viện của kho khác tên của gói dữ liệu ⇒ nối qua số TBMT gần nhất (`noi()`).
- Địa bàn: đăng nhập là Sales ⇒ mở đúng chuyên khoa và địa bàn của mình (`map/terr.js`; nha khoa: Viet miền Bắc + Thanh Hóa, Nghệ An · Vinh · Phuong).
- **Theo dõi** (`FO`): bệnh viện, tỉnh ⇒ `wWatch`; gói có số IB ⇒ `wFollow` (theo người đăng nhập, có email sáng); hãng và kế hoạch PL chỉ nhớ trên máy (`mmh_tr_fol_<PIC>`), máy chủ chưa có chỗ lưu.
- Logo hãng: `logo/` trước, thiếu thì `moi/br/` (chung với Trang Sales của CRM). Biểu tượng nét đậm, không emoji, không hình hoạt hình.
- **Câu chữ (29/12/2026, người dùng yêu cầu, ChatGPT viết qua skill `gpt-soat-chu` của kho mmh-backend)**: tiêu đề = một cụm từ khẳng định ngắn, chi tiết ở dòng nhỏ bên dưới; tiền viết $585K, $1,2M, 350 tr, 1,2 tỷ (`T()`), đơn giá $5,77 (`gia()`);
  thứ hạng "Top 1"; thời hạn chỉ có 3 kiểu "Còn hạn 16 tháng" · "Quá hạn 41 ngày" · "Đóng thầu sau 9 ngày"; "/năm" đứng sau số. Không dùng "giữ khách", "nơi", "đang dẫn đầu", "ai đang giữ".
  Đổi nhiều câu một lúc: `node tools/i18n/reword.cjs kqtt/moi/moi.js bang.json [en.json]` (bảng câu cũ ⇒ câu mới, tự giữ {1} {2}).
- **Tải Excel (29/12/2026, người dùng yêu cầu: mỗi mục một file khác nhau, file phải có Dashboard, "một sheet data, một sheet dashboard, lọc là số chạy theo", không giải thích dài)**: nút Excel ở thanh trên cùng (đúng mục, sản phẩm, địa bàn, ô tìm đang xem) và ở thẻ bệnh viện, hãng, sản phẩm.
  Tổng quan ⇒ Tổng quan thị trường · Tender Map cả nước ⇒ Khách hàng cần follow · đang xem một tỉnh hoặc mục Kết quả trúng thầu ⇒ Lịch sử trúng thầu của phạm vi đó · Gói thầu ⇒ gói theo bước · Đối thủ ⇒ thị phần, thẻ hãng ⇒ hồ sơ hãng so với MANI · Theo dõi ⇒ lịch sử của các mục đã gắn sao.
  `moi/xuat.js` = nội dung từng file (có bản `xuat.en.js`), `moi/xl.js` = bộ tạo file .xlsx không cần thư viện (zip, kiểu ô, 3 biểu đồ Excel thật), chỉ tải khi bấm. Người dùng thấy 2 sheet **Dashboard** + **Data**, sheet `Calc` ẩn giữ phép tính trung gian. 6 ô chọn (4 ô lọc + Xem theo + Chỉ số), mọi số là công thức đọc sheet Data, ghi kèm giá trị tính sẵn cho máy chỉ xem trước.
  **Mỗi file một bố cục riêng (30/12/2026, người dùng: "phần nào nó theo phần đó, phân tích sâu, dễ hiểu hẳn, ảnh ọt cho trực quan")**: `lichSu` (kiểu vien · sp · hang · nt · nt1 · doithu · mot · hdm · hdk · het · tỉnh), `nhuCau`, `goi` tự khai 6 ô số, 2 biểu đồ, bảng giữa, bảng ảnh cuối trang trả lời đúng câu hỏi của mục đó; trong một file không ô nào nói lại ô khác.
  Cấu hình cho `MOIXL.tao` ghi ở đầu `xl.js`: `o` (ô số) · `truc` (cột theo thời gian) · `ben` (thị phần, đường, vòng, thời hạn, đơn giá, so hai hãng) · `bang` (Top 10 theo góc nhìn, hoặc 10 dòng cần xem trước) · `luoi` (logo hãng × ảnh sản phẩm, tỉnh × tình trạng). Bảng thị phần luôn có dòng "Hãng còn lại" để mỗi cột đủ 100%.
  Dòng dưới tên file có "Thời hạn tính đến <hôm nay>" (công thức). Chữ dùng để so sánh trong `xuat.js` phải khai bằng hằng (`CR`, `CN`, `CTH`…): bộ dựng tiếng Anh không dịch chuỗi đứng sau `===`.
  **KHÔNG có giá MMH bán nhà phân phối**: mọi giá trị trong file tính theo đơn giá trúng thầu công bố (file hay được gửi tiếp) ⇒ dung lượng trong file khác con số "theo giá MMH bán" trên màn hình. Bệnh viện trùng tên ở nhiều tỉnh được thêm tên tỉnh.
  Đổi bố cục file ⇒ kiểm theo chuẩn OOXML (xsd của skill xlsx), mở bằng LibreOffice đổi ô chọn rồi so với phép tính độc lập từ sheet Data.
- **Thông báo (29/12/2026)**: chuông mở bảng của chính giao diện này (`tinVe()`): Của tôi (hộp RH_Notify của người đăng nhập, `KQ_TDAPI.tin` / `tinXem`) + kết quả, gói mới, Sales cập nhật, đối thủ (`KQ_UI.tin` = `nwItems`), theo sản phẩm và địa bàn đang xem; số đỏ = tin chưa xem.
  Có dữ liệu hoặc phiên bản mới ⇒ nút "Có dữ liệu mới" trên thanh trên cùng (`#rfB.new` của trang cũ). Tổng quan ghi "dữ liệu đến ngày".
- **Sales cập nhật (29/12/2026)**: thẻ bệnh viện hiện bước, số lượng, ngày dự kiến, có tham dự không và nguyên nhân, ghi chú (`ghiSl`); danh sách khách hàng có thêm nhóm "Sales đang theo dõi" cho bệnh viện tư nhân, nơi chưa có kết quả thầu, hợp đồng còn dài (`SLX`, `dsSales`).
- **Phần 2 (30/12/2026, `moi/them.js`, dùng chung `window.MOIX` của moi.js; người dùng: "các mục Thêm vẫn theo giao diện cũ, bấm vào từng nhóm phải ra danh sách, mọi giao diện khi bấm ra phải clean và clear")**:
  Thêm = 4 trang làm lại **Nhà thầu** (`VE.nt`, thẻ `n`) · **Địa bàn** (`VE.cd`, thẻ tỉnh `p`) · **Hợp đồng MANI** (`VE.ct`) · **Thông số kỹ thuật** (`VE.tc`, thẻ `s`, đọc `KQ_TS_DATA`). Chỉ còn 2 lối sang trang cũ, đều là nơi Sales nhập liệu: Tender Map chi tiết, Kỳ vọng theo sản phẩm.
  *Số nào cũng bấm được*: nút `data-a="ls"` (`data-v` = ma · xa · du · ho · ky · hh, kèm g · p · b · w) ⇒ thẻ danh sách `l`; dòng lấy từ `muc(Q)`, tổng danh sách PHẢI bằng con số vừa bấm (có bài thử, 337 chỗ trên dữ liệu thật).
  *Thẻ lồng nhau*: bấm trong thẻ thì thẻ cũ vào ngăn xếp `NG`, nút quay lại ghi tên thẻ trước, nút quay lại của điện thoại lùi từng thẻ (`LP` / `lop` / `khopLop` giữ số bước lịch sử trình duyệt khớp số lớp đang mở). Mở lớp mới (bảng, hộp) ⇒ gọi `lop(khoá, hàm đóng)`, không tự `pushState`.
  *Thẻ sản phẩm* 5 tab: Tổng quan · Thị phần · Nơi dùng (xếp theo số lượng một năm, phần vàng + "MANI x%" = MANI đang cung cấp ở đó) · Kết quả · Gói thầu, có Tải Excel.
- **THỊ PHẦN = phần của từng hãng trong kết quả trúng thầu của MỘT KỲ (30/12/2026, người dùng: "thị phần nên tính theo năm gần nhất, bấm vào thì chọn được năm khác, khoảng thời gian khác")**: `KY` (mặc định 12 tháng qua · từng năm · chọn ngày), `gopKy`, `hangDs`.
  Một sản phẩm ⇒ theo số lượng một năm (đổi được sang giá trị trúng), nhiều sản phẩm ⇒ theo giá trị một năm. Khác "MANI đang cung cấp" (hợp đồng còn hạn hôm nay) ⇒ không ghi hai số này cùng một nhãn.
- **Khối Theo dõi (`kTd`, 30/12/2026)**: hai công tắc riêng, mỗi công tắc ghi sẵn được gửi gì. Gói thầu (`wFollow`, chỉ số IB…) ⇒ email riêng cho người bấm khi mở thầu và khi có kết quả rồi dừng; bệnh viện, địa bàn (`wWatch`) ⇒ chuông + email mỗi sáng khi có tin; hãng ⇒ chỉ lưu trên máy, không email.
  Đổi cách gửi ở máy chủ ⇒ sửa `tdDong` (them.js) và `GUI` (moi.js) cho khớp.
- **Tender Map trên điện thoại (30/12/2026, người dùng: "cái bản đồ thu gọn lại thành một góc thôi, ưu tiên phần danh sách")**: danh sách bệnh viện hiện ngay, bản đồ là ô nhỏ `#goc`; bấm ⇒ bản đồ toàn màn hình (`bdMo` / `bdDong`), chọn tỉnh xong tự về danh sách.
- **Phần 3 (30/12/2026, người dùng góp ý trên màn Gói thầu + Tender Map máy tính)**:
  *Gói thầu*: ô **Thời gian** (30 ngày · 3 tháng · 6 tháng · từ đầu FY · 12 tháng · chọn ngày) + **Sắp xếp** (mặc định **Giá trị MMH**, rồi đóng thầu gần nhất · mới nhất · giá gói), nhớ ở `localStorage.mmh_moi_goi` (`TG`, `goiLoc`, `goiXep`).
  **Giá trị MMH** (`peOf` trong app.js ⇒ `giaTri`) = số lượng hàng nhóm MMH trong hồ sơ × giá bán bình quân, máy chủ tính sẵn (`pe` trong gói dữ liệu, chỉ có con số đã nhân); gói có kết quả ⇒ cộng các dòng trúng thầu; hồ sơ không ghi số lượng ⇒ "Chưa rõ số lượng", xếp cuối.
  Chỉ hiện gói có hàng nhóm MMH (`rel` = 2). Gói vật tư chưa đọc được hồ sơ ⇒ gập lại ở cuối "Chưa đọc được danh mục (n)"; gói đã đọc mà không có hàng nhóm MMH (`rd`, `daDoc`) ⇒ không hiện. **Không đoán hàng theo tên gói.**
  `pkSib` (nối kế hoạch ⇄ mời thầu ⇄ kết quả của cùng gói) phải trùng chữ riêng của tên gói hoặc trùng giá ⇒ gói tim mạch không còn mượn hàng của gói mắt cùng bệnh viện.
  *Bước của gói theo NGÀY ĐÓNG THẦU THẬT* (`buocOf`): quá giờ đóng ⇒ "Chờ kết quả", không còn "đóng sau -21 ngày". Dòng "NPP đang dự" mở đúng gói NPP dự.
  *Thẻ gói*: 4 bước ⇒ 3 ô số ⇒ Nhà thầu tham dự (chưa có thì nói vì sao) ⇒ Hàng nhóm MMH ⇒ sản phẩm đang dùng ⇒ hồ sơ ⇒ Theo dõi. *Thẻ bệnh viện*: gói đang diễn ra lên đầu.
  *Tender Map máy tính* 3 cột: số liệu trên cùng (`#cgi`) · danh sách · thẻ chi tiết · bản đồ nhỏ + bảng tỉnh (`#ban`, `#xht`). Ô **Hết hạn trong** (`HH`, mặc định 3 tháng tới) áp cho mọi con số "cần follow"; mục Kết quả trúng thầu có ô thời gian riêng (`S.kk`).
  *Bấm dòng nào ra thẻ dòng đó* (v7, người dùng: "bấm vào các gói thầu bên trái là phải ra thông tin gói đấy", "khu vực nào show thông tin liên quan thôi"): trên Tender Map, dòng Đang mời thầu / Chờ kết quả = MỘT GÓI THẦU (`theoGoi`) ⇒ thẻ gói `k`;
  dòng hợp đồng (hoặc một tình trạng đang lọc) ⇒ thẻ `v` (`thV`, id = JSON [bệnh viện, nhóm, sản phẩm, số gói]) chỉ có hợp đồng của đúng dòng đó; bệnh viện khác, kết quả tìm ⇒ thẻ bệnh viện `h`. Chọn thẻ ở `dich(o)`, danh sách lấy từ `dsVien()` {st, muc, con}, số ở Tổng quan phải khớp `dsMuc`.
  Bấm dòng thì bản đồ đứng yên, chỉ đánh dấu (`danhDau`). Thẻ bệnh viện, thẻ gói không còn công tắc theo dõi cả tỉnh (nằm ở thẻ tỉnh). Thêm loại dòng mới ⇒ thêm vào `dich`, không gắn thẳng `data-a="h"`.
  *Gói có kết quả luôn kèm logo, tên hãng trúng* (v9, người dùng: "nên có ảnh hãng trúng bên cạnh, tránh hiểu nhầm là MMH trúng"): thẻ gói có khối "Hãng trúng thầu" (`khTrung`: từng sản phẩm, hãng, phần trăm số lượng), dòng gói, mục Theo dõi, chuông dùng `ttHang(hangTrung(dòng kết quả))`.
  Số tiền của gói có kết quả ghi "theo giá MMH bán" (số lượng của mọi hãng × giá MMH), không ghi "giá trị MMH". Chỗ mới nói tới kết quả ⇒ dùng `hangTrung`, không chỉ ghi tên sản phẩm.
  *Link tới một gói* (v8, người dùng: "bấm thông báo tải thành công phải ra file đã tải, đúng trang gói trên app Result"): `kqtt/#pk=<số>` mở thẻ gói; thêm `&hs=1` ⇒ hồ sơ trên Drive nằm đầu thẻ (`moSo`, `hsKhoi`). Gói ngoài dữ liệu của app ⇒ thẻ hồ sơ `f` (`thF`: tên gói, chủ đầu tư lấy từ thông báo, tệp từ `wPkFiles`).
  Link cũ `theo-doi/#g=<loại>:<số>` (thông báo, email, chuông Report Hub và CRM, thông báo đẩy) tự chuyển sang link này ở đầu `theo-doi/index.html` (`WT_GOI`). Thông báo mới có một số gói ⇒ dùng thẳng `kqtt/#pk=<số>&hs=1`.
  *Quay lại*: mọi chuyển màn đi qua `chay()`, màn trước chụp vào `LV` (cả chỗ cuộn, bộ lọc, thẻ đang mở) ⇒ nút `#veb` ghi tên màn trước; phím quay lại của điện thoại cũng lùi từng màn. Thêm lệnh chuyển màn mới ⇒ gọi qua `act()`, không đổi `S.v` trực tiếp.
  *USD | VNĐ* `#tien` trên thanh trên cùng, dùng chung `KQ_CUR` với các trang cũ.
- Chữ giữ nguyên tiếng Việt trong bản tiếng Anh: đánh dấu `/*vi*/` ngay trước chuỗi (từ 30/12/2026 nhận cả chuỗi có dấu cách ở đầu, cuối).
- Sửa `moi.js` ⇒ dựng lại tiếng Anh (`tools/i18n/build.cjs`), tăng `?v=` trong index.html, `VER` trong moi.js (cho moi.css, xl.js, xuat.js) và `V` trong sw.js. Thử: `node tools/moi_test.js` (dữ liệu bịa: tổng 5 phần, % MANI khớp giữa các mục, địa bàn, theo dõi, qua lại hai giao diện, 390 / 900 / 1440 px, tiếng Anh).

## Follow up thầu (`moi/follow.js`, 30/12/2026, người dùng yêu cầu)
- Sales cập nhật kỳ vọng ngay trên Tender Map: sản phẩm, số lượng/năm, tháng gói thầu tới có hiệu lực, kế hoạch, hoặc Không tham dự kèm lý do. Đủ ba thông tin mới tính **Đã cập nhật**; quá 6 tháng ⇒ Cần cập nhật lại.
  Áp dụng cho hợp đồng còn từ 6 tháng trở xuống (kể cả MANI), đã hết hạn, đang có gói thầu. Máy chủ crm-surgical / crm-dental ▸ `MMH_FollowList.gs` (`fuFlwList`, `fuFlwSave`), cùng dữ liệu với Google Sheet **Follow up thầu MMH** và CRM.
- Doanh số kỳ vọng = phần Sales đã cập nhật (xanh nhạt) + phần hệ thống ước tính (xám), theo giá MMH bán; app không nhận bảng giá.
- **Mức đáp ứng MANI** (`DT.hg`, dựng ở mmh-backend `tools/kqtt/hang.mjs`): thông số từng mặt hàng so với mọi mã MANI + giá kế hoạch so với giá trúng thầu trung bình của MANI ⇒ Dự được · Cần xem lại · Khó dự (biểu tượng `matH`). Nhãn NPP: Đã dự · Chưa tham dự · Chưa có thông tin (nha khoa: Chưa xác định).
- **Mở trong CRM** `?crm=1&sp=mat|rang[&bv=&tinh=]` (`K.CRMF`): ẩn chuyển giao diện, nút CRM thay logo, nói chuyện với CRM bằng postMessage (`crmGoi`). Thử: `node tools/moi_test.js <thư mục ảnh> flw` · `crm`; cả bộ chạy từng nửa: `node tools/moi_test.js "" 1/2` · `2/2`.

## Trang Trọng điểm (27/12/2026, người dùng duyệt bản xem trước 26/12) — `td.js` + `td/`
- Bệnh viện công lập xếp hạng dọc cho 4 sản phẩm Dao · Chỉ khâu · Kìm đính da · Kìm vi phẫu (mô hình 3D `td/canh.js`, `td/hinh.*`, chỉ tải khi mở trang; máy không có WebGL dùng ảnh `td/tn-*.webp`). Vẽ trong shadow DOM, kiểu dáng nằm trong `td.js`.
- **Bốn nhóm**: Ưu tiên 1 (đang mời thầu, có kế hoạch mới, hợp đồng hết trong 12 tháng qua hoặc 92 ngày tới; lấy theo doanh số tới khoảng 60%, tối đa 15 nơi; gói đóng thầu trong 14 ngày luôn đứng đầu trừ nơi dưới 0,5% nhóm) · Ưu tiên 2 · Chờ kết quả · Chưa tới kỳ. Đổi luật ở `xep()`, `viec`, `sat`.
- Dữ liệu sau đăng nhập (`KQ_TDAPI` trong core.js): tender-info `wMkFac` (nhu cầu, tiền theo giá MMH do máy chủ tính — KHÔNG ghi giá vào kho này) · Training Hub `hsImgMap` (ảnh Drive, `mp` = ảnh mô phỏng, phải ghi rõ trên thẻ) · crm-surgical `fuList` / `fuSave` / `fuCrm`; hạn từng hãng tính từ gói dữ liệu của app (chưa rõ thời hạn ⇒ 12 tháng, ghi "ước").
- **Lưu kỳ vọng** ghi vào sổ Theo dõi thầu chung với Tender Map (nguồn "Tender Result"): giữ mặt hàng khác, ghi chú, số TBMT của gói; gói có nhiều mã cùng loại hoặc đang dự thầu ⇒ nút mở Tender Map. Gửi lại cùng nội dung dùng lại mã yêu cầu ⇒ không ghi trùng.
- Số Sales nhập gấp trên 5 lần nhu cầu và lệch trên 50.000 USD ⇒ hiện "kiểm tra lại", không cộng vào tổng.
- Khớp tên giữa kho thầu, Theo dõi thầu và danh mục ảnh: `khoa()` / `rut()` (bỏ "tỉnh, huyện, bệnh viện, đa khoa"; "TP. X" chỉ bỏ khi X là thành phố trực thuộc trung ương).
- Bản lưu trên máy: IndexedDB `mmh_kqtt` khoá `td1` ⇒ mở lại hiện ngay, bản mới tải nền (15 phút / lần).
- Tệp trong `td/` được máy người dùng lưu theo tên ⇒ đổi mô hình 3D hoặc ảnh thì tăng `V` trong `sw.js`.

- **Tham dự gói thầu** (28/12/2026): Sales ghi ở Tender Map (hộp "Cập nhật tham dự") ⇒ trang này hiện nguyên nhân; "Không tham dự" gói đang ra ⇒ bệnh viện không còn ở nhóm cần làm ngay (`thoi()`), có gói mới hơn thì xếp lại như thường.

### Link từ email thầu ⇒ Tender Map (28/12/2026, người dùng yêu cầu)
- `kqtt/#tg=<số KHLCNT / TBMT>&p=<tỉnh>&h=<chủ đầu tư>&g=<mã nhóm hàng, cách dấu phẩy>&c=<ngày đóng thầu>&n=<tên gói>` (`tmJoin`) mở trang Tender Map đúng chuyên khoa, tới bệnh viện đó và hộp **Cập nhật tham dự** (`map/app.js` ▸ `FU.join`):
  Có thể tham dự / Không tham dự, nguyên nhân bấm chọn (nhiều), ghi chú ngắn, nhóm sản phẩm; không cần mã sản phẩm. Mở xong thì bỏ phần sau `#` khỏi địa chỉ để tải lại không hiện lại hộp.
- Lưu qua `fuSave` có `join` · `why` · `jno` · `jk` (mmh-backend: crm-surgical `MMH_TenderFU.gs` v1.16, crm-dental `MMH_DentMap.gs` v1.2). Chữ lưu luôn là tiếng Việt (`/*vi*/`), hiện bằng `MTR`. Nút này cũng có ở từng gói đang ra trong trang bệnh viện.
- Tin thầu hay để trống tỉnh ⇒ `facAny()` tìm theo tên trên cả nước hoặc tên tỉnh có trong tên chủ đầu tư (tên chung chung như Bệnh viện Phục hồi chức năng thì không đoán); không ra ⇒ `jAsk()` hỏi tỉnh ngay trong hộp.
- Email dựng link bằng mmh-backend ▸ `tools/notify/joinlink.py`; đổi tên tham số thì sửa cả hai nơi. Thử: `node tools/map_test_join.js`.

### Khối Nha khoa của trang Trọng điểm (27/12/2026, người dùng yêu cầu)
- Nút chuyển **Nhãn khoa, ngoại khoa | Nha khoa** (`S.sp` mat | rang, nhớ ở `localStorage.td_sp`; lần đầu: Sales nha khoa Viet, Vinh, Phuong mở thẳng Nha khoa). Mỗi khối có dữ liệu (`DL`), sổ Sales, bộ lọc Sales và gói mô hình riêng; bản lưu IndexedDB `td2mat` · `td2rang` · `td2img`.
- 8 sản phẩm: Composite · Mũi khoan · Trâm tay · Trâm máy · Chỉ khâu · Keo dán · Tẩy trắng · Trám bít. Mô hình 3D `td/hinh-nk.*` + ảnh phủ `td/nk-*.webp` (ống bơm, lọ, hộp MMG; cán trâm, mũi khoan, ống tẩy trắng dựng tròn xoay từ ảnh sản phẩm thật; lưỡi trâm và trâm đưa hồ dựng theo thông số).
- **Chỉ khâu nha khoa chỉ tính chỉ không tiêu** (`tieu()` đọc tên mặt hàng của từng bệnh viện): MANI không có chỉ nha khoa tự tiêu.
- Ưu tiên 1 của nha khoa có ít nhất 8 nơi, vì một, hai bệnh viện răng hàm mặt chiếm phần lớn nhu cầu.
- **Lưu kỳ vọng**: sổ Cơ hội thầu của CRM Dental (`crm-dental ▸ MMH_DentMap.gs` v1.1), mỗi bệnh viện một gói chứa mọi sản phẩm ⇒ sản phẩm mới được thêm vào gói đang mở, giữ nguyên bước và ghi chú; mã không bắt buộc; gói đang dự thầu ⇒ mở Tender Map. Nhóm `obt` = dụng cụ trám bít.
