# Hai ngôn ngữ VI | EN (Tender Result + Tender Map)

Người dùng yêu cầu 22/12/2026: 1 bản thuần tiếng Việt, 1 bản tiếng Anh, chữ i giải thích từng nhóm bệnh viện.

- **Bản gốc = tiếng Việt**: `kqtt/core.js`, `kqtt/app.js`, `kqtt/spec.js`, `map/app.js`. Bản tiếng Anh `*.en.js` do máy dựng, KHÔNG sửa tay.
- Sửa câu chữ / thêm tính năng ⇒ sửa file gốc ⇒ `node tools/i18n/build.cjs` (cần `acorn`: `npm i --prefix /tmp/ac acorn`, `NODE_PATH=/tmp/ac/node_modules`).
  Máy in câu chưa có bản dịch ⇒ thêm vào `en.json` (khoá = câu tiếng Việt, `{1}` `{2}` = biểu thức, được đổi thứ tự) ⇒ dựng lại tới khi "thiếu 0". `--check` dùng cho CI, `--prune` bỏ câu thừa.
- `en-over.json`: `at` = cùng câu Việt nhưng khác nghĩa theo chỗ dùng; `all` = câu dùng để so sánh vẫn phải dịch cả 2 vế; `plain` = chữ Việt không dấu; `keep` = tên riêng giữ nguyên.
- **Chữ gửi về máy chủ hoặc dùng làm khoá**: đặt `/*vi*/` ngay trước chuỗi ⇒ không bao giờ dịch (vd. `/*vi*/"Tư nhân"`, `RH_APPS`). Mã mới có so sánh với chữ của máy chủ phải dùng cách này.
- Chữ do máy chủ trả về (nhóm hàng, bước, đơn vị, nước…): `data.json` ⇒ `i18n/data.en.js`, hiện bằng `MTR(chữ)`. Tên bệnh viện, tên gói thầu, ghi chú của Sales giữ nguyên văn.
- **Bộ tiêu chí + thông số trong kho thông số kỹ thuật** không được ghi dạng đọc được ở kho công khai ⇒ `i18n/spec.en.json` mã hoá theo từng câu gốc (`seal.cjs`): `add <tệp.json>` thêm bản dịch, `open <gói thông số.json>` xem câu còn thiếu.
- `i18n/lang.js`: nút VI | EN (nhớ ở `localStorage.mmh_tr_lang`, chung 2 trang, thử bằng `?lang=en`), số theo ngôn ngữ (`MLC`), tháng (`MLM`, `MLS`), định nghĩa nhóm `DF` + chữ i `MDI(khoá)`.
  Chữ có sẵn trong `index.html`: thêm `data-en`, `data-en-title`, `data-en-aria`, `data-en-ph`; chữ trong CSS `content` ⇒ thêm luật `html[lang=en]`.

## Tên gọi chuẩn

| Tiếng Việt | English |
|---|---|
| MANI đang cung cấp | Existing Tender |
| Chuyển tiếp từ FY67 · Trúng trong FY68 | Carried over from FY67 · Won in FY68 |
| Cơ hội thầu | Tender Opportunities |
| Đã ra hồ sơ (Đang mời thầu · Đang chấm thầu) | Pending Tender (Open for bids · Under evaluation) |
| Chưa ra hồ sơ (Đến kỳ thầu lại · Còn hạn sau FY68) | Not Yet Tendered (Due for re-tender · Runs beyond FY68) |
| Sales đã cập nhật · Sales chưa cập nhật | Expected · Not Yet Updated |
| chuyển từ hãng khác · MANI trúng lại · MANI thầu lại | New · Remaining · Renew |

Thử: `python3 -m http.server 8771` ở gốc kho rồi `NODE_PATH=$(npm root -g) node tools/i18n_test.js`.
