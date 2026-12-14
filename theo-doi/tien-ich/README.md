# MMH Tải hồ sơ thầu — tiện ích Chrome / Edge

Thay bộ cài "Máy tải Agent" (.bat + Python, bị Kaspersky chặn) và bot GitHub cần token.

**Cài 1 lần:** app Theo dõi gói thầu ▸ Tài liệu ▸ *Cài tiện ích* ⇒ tải `MMH_Tai_ho_so_thau.zip` ⇒ giải nén ⇒
`chrome://extensions` (Edge: `edge://extensions`) ▸ bật Developer mode ▸ *Load unpacked* ▸ chọn thư mục vừa giải nén.

**Chạy thế nào:** mở app MMH bất kỳ 1 lần ⇒ tiện ích nhận phiên đăng nhập email (`mmh_tk`). Mỗi phút hỏi máy chủ tender-info
(`botHello`) ⇒ có gói Chờ tải ⇒ mở muasamcong trong cửa sổ thu nhỏ, làm như `mmh-backend/tools/msc/bot.mjs` ⇒ file lên Drive.
VNeGP Client Agent đang chạy ⇒ trang muasamcong gọi Agent lấy luôn file cần Agent (HSMT, QĐ, Báo cáo đánh giá).

- `bg.js` — điều phối (service worker) · `page.js` — chạy trong trang muasamcong (chỉ cửa sổ của tiện ích, cờ `sessionStorage.mmhbot`)
- `app.js` — trên app MMH: gửi phiên đăng nhập, nhận lệnh "kick" từ app · `popup.*` — bảng trạng thái khi bấm biểu tượng

**Sửa xong:** tăng `version` trong `manifest.json` + `EXT_ZIP` (?v=) trong `theo-doi/index.html`, đóng gói lại:
`cd theo-doi/tien-ich && rm -f ../MMH_Tai_ho_so_thau.zip && zip -qr ../MMH_Tai_ho_so_thau.zip . -x README.md`
(người dùng tải zip mới ▸ chrome://extensions ▸ nút tải lại của tiện ích). Thử với muasamcong thật: workflow *Thử tiện ích tải hồ sơ thầu*.

**v1.4 (05/12/2026)**: `page.js` bỏ bộ lọc `caseKHKQ` trong yêu cầu tìm kiếm (giống bot GitHub từ 21/11/2026) — trước đây tiện ích không tìm thấy gói Chỉ định thầu rút gọn / Chào giá trực tuyến rút gọn / Mua sắm trực tiếp (đăng kế hoạch + kết quả cùng lúc).

**v1.5 (05/12/2026)**: không thấy số ⇒ tìm lại bỏ MỌI bộ lọc (gói kết quả nhập ngoài hệ thống: chỉ định thầu / mua sắm trực tiếp không qua mạng, loại `es-bide-contractor-input-result-other`); kết quả lẫn hợp đồng ⇒ ưu tiên thông báo, mở đúng link theo `id`.

**v1.7 (09/12/2026, người dùng: "tăng tốc, tồn lắm")** — chạy SONG SONG: file "cần Agent" (3 file cùng lúc, ≤ 60 file / 8 phút, hết danh sách thì xin tiếp)
chạy cùng lúc với gói thường; gửi file của gói lên máy chủ 3 file cùng lúc và chạy NỀN (`finishJob`) trong khi cửa sổ đã mở gói kế (tối đa 2 gói đang gửi);
8 gói / 10 phút mỗi lượt. Máy chủ tender-info (09/12/2026) `wtHitOne_` / `wtHitsNo_`: botFile / botDone / botAgentPut tìm đúng dòng thay vì đọc cả sheet GÓI TÌM THẤY
(trước 2–4 lần / file trong khoá ghi chung ⇒ "máy chủ bận"); `botAgentPut quick=1` không trả lại cả gói.

**v1.6 (09/12/2026, người dùng: "không thấy tải")** — rà 48 giờ: 4 máy bật tiện ích nhưng chỉ ~27 gói, 0 file "cần Agent" (còn ~18.900 file chờ):
① file cần Agent có ngân sách riêng mỗi lượt (`AG_MAX` 30 file / `AG_MIN` 4 phút, chạy TRƯỚC gói thường, không cần cửa sổ) — trước đây chỉ chạy khi gói thường còn thừa giờ (không bao giờ);
② file lấy được mà gửi lên máy chủ lỗi / > 33 MB ⇒ báo lỗi về máy chủ (`botAgentPut err`, chữ "Failed to fetch" đổi thành "mất kết nối" để tính 1 lượt thử) — trước đây im lặng ⇒ kẹt mãi đúng 1 file;
③ `botDone` máy chủ bận ⇒ chờ rồi gửi lại (`apiSure`) — trước đây bỏ ⇒ gói "Đang tải" 30 phút rồi bị tải lại; gửi file lỗi hết ⇒ gói "Lỗi" (không phải "Không có file");
④ hỏi `botNext` trước rồi mới mở cửa sổ muasamcong; máy chủ bận ⇒ chờ 15 giây hỏi lại; mọi lệnh có giờ chờ tối đa, lượt treo > 20 phút tự bỏ;
⑤ 6 gói / 8 phút mỗi lượt; popup thêm dòng "Hôm nay máy này: n gói · file · file Agent · MB · lỗi".

**v1.3 (02/12/2026)**: file cần Agent lấy từ PHẦN CHẠY NỀN (`agentGet` trong `bg.js`) — Chrome / Edge mới chặn trang web gọi `localhost`
("truy cập mạng cục bộ") ⇒ trước đây báo "Agent không trả lời (Failed to fetch)". Agent chỉ nhận Origin muasamcong ⇒ quy tắc
declarativeNetRequest (quyền `declarativeNetRequestWithHostAccess`) đặt Origin / Referer cho yêu cầu của tiện ích; trang gọi Agent chỉ còn dự phòng.

**v1.8 (11/12/2026) — KQTT theo từ khoá**: popup ▸ *KQTT THEO TỪ KHOÁ*: **Đăng nhập muasamcong** (mở trang "Hỗ trợ lập giá dự thầu" ở tab thường — người dùng tự đăng nhập tài khoản nhà thầu;
đăng nhập xong tiện ích tự tải) · **Cập nhật KQTT mới nhất** · **Dừng** · **Danh mục** · ô thêm từ khoá (kiểm đã có chưa; mới ⇒ chọn sản phẩm + ngày bắt đầu, mặc định 01/01/2024).
`bg.js` ▸ `kqRound`: mỗi từ khoá tải từ "đã có dữ liệu tới ngày" − 2 ngày tới hôm nay (khoảng ≤ 92 ngày, nhiều quá ⇒ chia đôi) ⇒ `botKqtt put` (mmh-backend `MMH_WatchKqtt.gs`).
`page.js` ▸ `W.kqOpen` / `W.kqRun` / `W.xlsx`: sửa thân lệnh search / export của trang (từ khoá + khoảng ngày `ngay_dang_tai_kqlcnt`), đọc file Excel trang tự dựng. Quyền mới: `cookies` (biết đã đăng nhập muasamcong).

**v1.9 (14/12/2026) — dùng được NGOÀI MMH**: popup có ô **Mã kích hoạt** (in trong email xác nhận của file công khai "Theo dõi gói thầu muasamcong — đăng ký nhận tin",
mmh-backend `MMH_PubWatch.gs`). Không có phiên email công ty ⇒ tiện ích gửi `pwk` thay `tk`; máy chủ chỉ cho các lệnh tải (WTX.ACTIONS, trừ KQTT theo từ khoá).
