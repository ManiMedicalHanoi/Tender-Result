# Tender Result 3.0 (thư mục `kqtt/`)

App phân tích thị trường thầu của MMH, bốn màn hình: **Thị trường sản phẩm** (dung lượng thị trường, thị phần MANI, chọn sản phẩm bằng hình, chọn kỳ tự do) ·
**Hợp đồng đang cung cấp** (giá trị hợp đồng hàng MANI, doanh số MMH ước tính trong năm tài chính, cập nhật bởi Sales trên Tender Map) ·
**Tiến độ thầu** (kế hoạch, đang mời thầu, đã mở thầu, có kết quả, kèm cảnh báo) · **Đối thủ** (hồ sơ cạnh tranh từng hãng).

- `index.html` (giao diện + CSS) · `core.js` (đăng nhập mã email qua Training Hub, tải gói dữ liệu, cài app) · `app.js` (bốn màn hình) · `vn-geo.js` (ranh giới tỉnh) · `sw.js`.
- **Kho này KHÔNG chứa dữ liệu.** Gói dữ liệu v3 do kho riêng tư `mmh-backend` ▸ `tools/kqtt/build3.mjs` dựng và gửi lên Training Hub; app tải sau khi đăng nhập email công ty.
- Đổi file ⇒ tăng `?v=` trong `index.html` và `V` + danh sách `CORE` trong `sw.js`.
- Thử trên máy: chép `index.html app.js core.js vn-geo.js` vào một thư mục cùng `data.json` (gói v3), `python3 -m http.server`, mã đăng nhập thử `123456`.
- Giao diện: nền sáng, Aptos, kẻ mảnh, không ô hộp đổ bóng; chữ dùng "Dung lượng thị trường", "Thị phần MANI", "Cập nhật bởi Sales".
