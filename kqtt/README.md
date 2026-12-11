# Tender Result 2.0 (bản thử, chưa thay trang gốc)

Kết quả trúng thầu nhãn khoa · nha khoa · ngoại khoa: Sản phẩm (nhu cầu, thị phần, phân khúc giá, MANI so với đối thủ) · Nhà thầu · Gói thầu theo giai đoạn · Mới nhất.

- Dữ liệu KHÔNG nằm trong kho công khai này: sau khi đăng nhập email công ty (mã 6 số, nhập 1 lần — phiên `mmh_tk` dùng chung Tender Map / CRM / Report Hub),
  app đọc Training Hub `hsData kind=kq` (bộ dựng ở kho riêng tư mmh-backend ▸ `tools/kqtt/`, ghi chú `docs/kqtt-hub.md`).
- Cài app: `manifest.webmanifest` + `sw.js` (tệp có `?v=` lấy bản lưu ⇒ đổi tệp phải tăng `?v=` trong index.html và `V` trong sw.js).
- Nút qua lại: thanh trên cùng ▸ biểu tượng bản đồ / "Tender Map" ⇒ `../map/?team=surg|dent#<tỉnh>`; Tender Map ▸ biểu tượng biểu đồ ⇒ `../kqtt/#mat|rang`.
- Thử cục bộ: đặt `data.json` (bản dựng của build2.mjs) cạnh index.html, `python3 -m http.server`, mã thử 123456 (máy không phải github.io).
