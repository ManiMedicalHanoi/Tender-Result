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
