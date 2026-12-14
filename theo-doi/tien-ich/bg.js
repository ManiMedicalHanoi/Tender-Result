/* MMH Tải hồ sơ thầu — phần chạy nền (service worker).
   Mỗi phút (hoặc ngay khi app Theo dõi gói thầu báo có gói mới): hỏi máy chủ tender-info (phiên email của người dùng, lấy từ app)
   ⇒ còn gói Chờ tải ⇒ mở muasamcong trong 1 CỬA SỔ THU NHỎ của trình duyệt ⇒ làm đúng các bước của bot GitHub (tools/msc/bot.mjs):
   tìm số ⇒ trang chi tiết ⇒ Thông tin chung, Tải TBMT, file đính kèm, HSMT, Biên bản mở thầu, Kết quả (Xuất Excel)
   ⇒ gửi file lên Drive (botFile) ⇒ botDone. VNeGP Agent đang chạy ⇒ file "cần Agent" tải luôn (trang gọi Agent), gói cũ còn thiếu cũng tải nốt. */
const VER = chrome.runtime.getManifest().version;   // v1.8: + KQTT theo từ khoá (cuối file)
const API_DEF = 'https://script.google.com/macros/s/AKfycbwv3R7EACqtt3pQZfMWRQFilC4E0W7td8Z8xWxQW6P7UckqFjWFJSFxcOWBZknHplhQuQ/exec';
const HOME = 'https://muasamcong.mof.gov.vn/';
const MAX_JOBS = 8, MAX_MIN = 10;         // mỗi lượt: ≤ 8 gói hoặc 10 phút rồi đóng cửa sổ (lượt sau mở lại)
// v1.6 (09/12/2026): file "cần Agent" có NGÂN SÁCH RIÊNG mỗi lượt (trước đây chỉ chạy khi gói thường còn thừa giờ ⇒ 48 giờ không tải được file nào)
const AG_MAX = 60, AG_MIN = 8, AG_PAR = 3;   // ≤ 60 file hoặc 8 phút, 3 file cùng lúc (v1.7)
const UP_PAR = 3;                          // v1.7: gửi 3 file của 1 gói lên máy chủ cùng lúc
/* chạy fn cho từng phần tử, tối đa n việc cùng lúc */
async function pool(items, n, fn) {
  let i = 0;
  const run = async () => { while (i < items.length) { const k = i++; await fn(items[k], k); } };
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, run));
}
const UP_MAX = 33 * 1024 * 1024;           // máy chủ nhận tối đa 35 MB / file; lớn hơn ⇒ báo lỗi, không gửi
const MIME = { pdf: 'application/pdf', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', xls: 'application/vnd.ms-excel',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', zip: 'application/zip', rar: 'application/vnd.rar' };

/* ───────── trạng thái (popup + app đọc) ───────── */
let ST = { v: VER, busy: false, msg: 'Đang khởi động', agent: false, n: 0, ag: 0, me: '', last: null, err: '', job: '', log: [], day: null };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const now = () => new Date().toLocaleString('vi-VN', { hour12: false });
function say(m) { ST.log.unshift(now().slice(0, 8) + ' ' + m); ST.log = ST.log.slice(0, 40); console.log('[MMH]', m); save(); }
function set(o) { Object.assign(ST, o); save(); }
function save() { chrome.storage.local.set({ st: ST }).catch(() => {}); chrome.action.setBadgeText({ text: ST.busy ? '…' : ST.err ? '!' : ST.n ? String(Math.min(ST.n, 99)) : '' }).catch(() => {}); chrome.action.setBadgeBackgroundColor({ color: ST.err ? '#B3261E' : '#2C4A5E' }).catch(() => {}); }
const cfg = () => chrome.storage.local.get(['tk', 'pwk', 'pic', 'api', 'off', 'dev', 'show']);
/* đếm trong ngày (popup hiện "Hôm nay: …") */
function count(k, n) {
  const d = new Date().toLocaleDateString('vi-VN');
  if (!ST.day || ST.day.d !== d) ST.day = { d, pk: 0, f: 0, ag: 0, mb: 0, er: 0 };
  ST.day[k] = (ST.day[k] || 0) + (n || 1); save();
}
const kb = b64 => Math.round(String(b64 || '').length * 0.75 / 1024);
const plainErr = m => String(m || '').replace(/Failed to fetch|NetworkError|Load failed/gi, 'mất kết nối');   // máy chủ coi "Failed to fetch" là lỗi Agent, không tính lượt thử

/* ───────── máy chủ ───────── */
async function api(action, body, tries) {
  const c = await cfg();
  if (!c.tk && !c.pwk) throw new Error('NOTK');
  // v1.9 (14/12/2026): người ngoài MMH dùng Mã kích hoạt trong email xác nhận theo dõi công khai (pwk) thay phiên email công ty
  const payload = JSON.stringify(Object.assign(c.tk ? { action, tk: c.tk } : { action, pwk: c.pwk }, { v: VER, dev: c.dev || '' }, body || {}));
  const big = payload.length > 2e6;   // gửi file: chờ lâu hơn
  let last;
  for (let i = 0; i < (tries || 3); i++) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), big ? 360000 : 120000);   // v1.6: lệnh treo không giữ lượt mãi
    try {
      const r = await fetch(c.api || API_DEF, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: payload, redirect: 'follow', credentials: 'omit', signal: ac.signal });
      const t = await r.text();
      try { return JSON.parse(t); } catch (e) { throw new Error('máy chủ trả về không phải JSON (HTTP ' + r.status + '): ' + t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 120)); }
    } catch (e) { last = e.name === 'AbortError' ? new Error('quá giờ chờ') : e; await sleep(2500 * (i + 1)); }
    finally { clearTimeout(to); }
  }
  return { ok: false, error: 'Không gọi được máy chủ (' + (last && last.message) + ')' };
}
/* lệnh ghi trạng thái (botDone, báo lỗi file): máy chủ bận (khoá ghi) ⇒ chờ rồi gửi lại — v1.6: trước đây bỏ luôn ⇒ gói nằm "Đang tải" 30 phút rồi bị tải lại từ đầu */
async function apiSure(action, body) {
  let r;
  for (let i = 0; i < 6; i++) {
    r = await api(action, body, 2);
    if (r.ok || !(r.code === 'BUSY' || /bận|Không gọi được|quá giờ|JSON/i.test(r.error || ''))) return r;
    await sleep(8000 + i * 6000);
  }
  return r;
}

/* Agent của muasamcong có đang chạy trên máy không (cổng 1234 trả lời bất kỳ mã nào) */
async function agentAlive() {
  for (const h of ['http://127.0.0.1:1234/', 'http://localhost:1234/']) {
    try { const ac = new AbortController(); setTimeout(() => ac.abort(), 2500); await fetch(h, { signal: ac.signal, credentials: 'omit' }); return true; } catch (e) {}
  }
  return false;
}

/* Lấy file qua Agent từ PHẦN CHẠY NỀN (v1.3, 02/12/2026).
   Trước đây trang muasamcong tự gọi http://localhost:1234 ⇒ Chrome / Edge mới chặn trang web gọi vào máy ("truy cập mạng cục bộ",
   hộp hỏi quyền không hiện ở cửa sổ thu nhỏ) ⇒ "Failed to fetch". Phần chạy nền của tiện ích được phép gọi localhost (host_permissions);
   Agent chỉ nhận yêu cầu từ muasamcong ⇒ quy tắc declarativeNetRequest đặt Origin / Referer = muasamcong cho yêu cầu của tiện ích (tabId -1). */
const MSC = 'https://muasamcong.mof.gov.vn';
let RULE = false;
async function agentRule() {
  if (RULE) return true;
  try {
    await chrome.declarativeNetRequest.updateSessionRules({ removeRuleIds: [9001], addRules: [{ id: 9001, priority: 1,
      action: { type: 'modifyHeaders', requestHeaders: [{ header: 'origin', operation: 'set', value: MSC }, { header: 'referer', operation: 'set', value: MSC + '/' }] },
      condition: { regexFilter: '^https?://(localhost|127\\.0\\.0\\.1):1234/', tabIds: [chrome.tabs.TAB_ID_NONE] } }] });
    RULE = true;
  } catch (e) { say('! Không đặt được quy tắc Origin cho Agent: ' + e.message); }
  return RULE;
}
function bufB64(buf) {
  const u = new Uint8Array(buf); let s = '';
  for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
  return btoa(s);
}
async function agentParse(r) {
  const ct = r.headers.get('content-type') || '', cd = r.headers.get('content-disposition') || '';
  const buf = await r.arrayBuffer();
  if (/json/i.test(ct) || new Uint8Array(buf.slice(0, 1))[0] === 123) {
    try {
      const j = JSON.parse(new TextDecoder().decode(buf)), res = j && typeof j.result === 'object' ? j.result : {};
      for (const k of ['data', 'content', 'file', 'base64', 'fileContent']) { const v = (j || {})[k] || res[k]; if (typeof v === 'string' && v.length > 100) return { b64: v.replace(/^data:[^,]*,/, ''), type: '' }; }
      return { err: 'Agent trả lời: ' + JSON.stringify(j).slice(0, 160) };
    } catch (e) {}
  }
  if (buf.byteLength < 100) return { err: 'Agent trả về dữ liệu rỗng' };
  let name = ''; try { name = decodeURIComponent((cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i) || [])[1] || ''); } catch (e) {}
  return { b64: bufB64(buf), type: ct.split(';')[0], name };
}
async function agentGet(fid) {
  await agentRule();
  let last = '';
  for (const h of ['http://127.0.0.1:1234', 'http://localhost:1234']) {
    const ac = new AbortController(), to = setTimeout(() => ac.abort(), 180000);
    try {
      const r = await fetch(h + '/api/download/file/browser/public?fileId=' + encodeURIComponent(fid), { credentials: 'omit', signal: ac.signal });
      if (!r.ok) { last = 'Agent trả lỗi HTTP ' + r.status; continue; }
      const a = await agentParse(r);
      if (a.b64) return a;
      last = a.err;
    } catch (e) { last = 'Agent không trả lời (' + e.message + ')'; }
    finally { clearTimeout(to); }
  }
  if (TAB) {   // dự phòng: để chính trang muasamcong gọi (Chrome cũ / máy đã cho phép truy cập mạng cục bộ)
    const a = await P('agent', fid).catch(e => ({ err: e.message }));
    if (a && a.b64) return a;
    if (a && a.err && !/Failed to fetch|không trả lời/i.test(last)) last += ' · trang: ' + a.err;
  }
  return { err: last || 'không có dữ liệu' };
}

/* ───────── cửa sổ tải ───────── */
let WIN = null, TAB = null, KEEP = null;
function tabDone(tabId, ms) {
  return new Promise(res => {
    let fin = false;
    const end = ok => { if (fin) return; fin = true; chrome.tabs.onUpdated.removeListener(fn); clearTimeout(to); res(ok); };
    const fn = (id, ch, tab) => { if (id === tabId && ch.status === 'complete') end(true); };
    const to = setTimeout(() => end(false), ms || 90000);
    chrome.tabs.onUpdated.addListener(fn);
    chrome.tabs.get(tabId).then(t => { if (t.status === 'complete' && t.url && t.url.startsWith('https://muasamcong')) end(true); }).catch(() => end(false));
  });
}
async function P(fn, ...args) {   // gọi window.__mmh.<fn>(...args) trong trang
  const [r] = await chrome.scripting.executeScript({ target: { tabId: TAB }, world: 'MAIN', func: (f, a) => {
    const W = window.__mmh; if (!W) return { __nohook: 1 };
    return Promise.resolve(W[f].apply(W, a)).then(x => x === undefined ? null : x, e => ({ __err: String(e && e.message || e) }));
  }, args: [fn, args] });
  const v = r && r.result;
  if (v && v.__nohook) throw new Error('Trang muasamcong chưa sẵn sàng');
  if (v && v.__err) throw new Error(v.__err);
  return v;
}
async function nav(url) {
  await chrome.tabs.update(TAB, { url });
  await sleep(400);
  const ok = await tabDone(TAB, 90000);
  if (!ok) say('Trang tải chậm: ' + url.slice(0, 80));
  for (let i = 0; i < 20; i++) { try { await P('info'); return; } catch (e) { await sleep(500); } }
  throw new Error('Không mở được trang muasamcong');
}
async function openWin() {
  if (TAB) { try { await chrome.tabs.get(TAB); return; } catch (e) { TAB = WIN = null; } }
  const c = await cfg();
  const w = await chrome.windows.create(Object.assign({ url: HOME, focused: false }, c.show ? { width: 1280, height: 860, state: 'normal' } : { state: 'minimized' }));
  WIN = w.id; TAB = w.tabs[0].id;
  chrome.storage.session.set({ win: WIN }).catch(() => {});
  await tabDone(TAB, 90000);
  await chrome.scripting.executeScript({ target: { tabId: TAB }, world: 'MAIN', func: () => { sessionStorage.setItem('mmhbot', '1'); } });
  await nav(HOME);
  KEEP = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);   // giữ phần chạy nền không bị tắt giữa chừng
}
async function closeWin() {
  if (KEEP) { clearInterval(KEEP); KEEP = null; }
  if (WIN) { try { await chrome.windows.remove(WIN); } catch (e) {} }
  WIN = TAB = null;
}
chrome.windows.onRemoved.addListener(id => { if (id === WIN) { WIN = TAB = null; } });

/* tải xuống thật lọt ra ngoài (trang chuyển hướng tải) trong lúc đang làm ⇒ huỷ, lấy lại bằng trang */
const LEAK = [];
chrome.downloads.onCreated.addListener(d => {
  if (!TAB || !ST.busy) return;
  const u = d.finalUrl || d.url || '', ref = d.referrer || '';
  if (!/muasamcong\.mof\.gov\.vn/.test(u + ' ' + ref)) return;
  chrome.downloads.cancel(d.id).then(() => chrome.downloads.erase({ id: d.id })).catch(() => {});
  LEAK.push({ url: u, name: (d.filename || '').split(/[\\/]/).pop(), t: Date.now() });
});
async function leak(t0) {
  const L = LEAK.filter(x => x.t >= t0).pop(); if (!L) return null;
  const r = await P('fetchB64', L.url).catch(() => null);
  return r && r.b64 ? { b64: r.b64, name: L.name, type: r.type } : null;
}

/* ───────── tên + loại tài liệu (giống bot.mjs) ───────── */
const safe = (s, n = 150) => String(s || '').replace(/[\\/:*?"<>|\r\n\t]+/g, ' ').trim().slice(0, n) || 'file';
const extOf = n => ((String(n).match(/\.([a-z0-9]{2,5})$/i) || [])[1] || '').toLowerCase();
const vnTime = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/); return m ? m[3] + '/' + m[2] + '/' + m[1] + (m[4] ? ' ' + m[4] + ':' + m[5] : '') : ''; };
function docName(no, label, ext, used) { let base = safe(no + ' - ' + (label || 'Tài liệu'), 140), nm = base + (ext ? '.' + ext : ''), k = 2; while (used.has(nm)) nm = base + ' (' + (k++) + ')' + (ext ? '.' + ext : ''); used.add(nm); return nm; }
function docType(sec, label, fname) {
  const t = (label + ' ' + fname).toLowerCase();
  if (sec === 'kq') {
    if (/quyết định|quyet dinh|qđ|qd/.test(t)) return 'Quyết định phê duyệt KQLCNT';
    if (/báo cáo|bao cao|đánh giá|danh gia/.test(t)) return 'Báo cáo đánh giá tổng hợp E-HSDT';
    if (/nhà thầu|nha.?thau/.test(t)) return 'Danh sách nhà thầu';
    if (/hàng hóa|hàng hoá|hang.?hoa/.test(t)) return 'Danh sách hàng hóa';
  }
  if (sec === 'tbmt' && /quyết định|quyet dinh/.test(t)) return 'Quyết định phê duyệt HSMT';
  if (sec === 'kh' && /quyết định|quyet dinh/.test(t)) return 'Quyết định phê duyệt KHLCNT';
  if (sec === 'mo') return /nhà thầu|nha.?thau/.test(t) ? 'Nhà thầu tham dự' : 'Biên bản mở thầu';
  return label || (sec === 'kq' ? 'Tài liệu kết quả' : sec === 'kh' ? 'Tài liệu KHLCNT' : 'Tài liệu TBMT');
}
function wants(c, ...keys) { const W = (c.job.info || {}).want; return !W || !W.length || keys.some(k => W.indexOf(k) >= 0); }
function keyOf(sec, type, prefix) {
  if (/^Danh sách nhà thầu/.test(type)) return ['nt'];
  if (/^Danh sách hàng hóa/.test(type)) return ['hh'];
  if (/^(Quyết định|Báo cáo)/.test(type)) return sec === 'kh' ? ['qd', 'kh'] : ['qd'];
  if (prefix === 'HSMT') return ['hsmt'];
  if (sec === 'mo') return ['mo'];
  return [sec === 'kq' ? 'kq' : sec];
}
function pkgRow(r) {
  const o = {}, dur = [];
  r.forEach(v => {
    if (!o['Giá gói thầu'] && /^\d{1,3}(\.\d{3}){2,}$/.test(v)) o['Giá gói thầu'] = v;
    else if (!o['Hình thức LCNT'] && /^(Đấu thầu|Chào hàng|Chỉ định|Mua sắm trực tiếp|Tự thực hiện|Đàm phán|Lựa chọn nhà thầu trong trường hợp đặc biệt)/i.test(v)) o['Hình thức LCNT'] = v;
    else if (!o['Phương thức LCNT'] && /^(Một|Hai) giai đoạn|túi hồ sơ/i.test(v)) o['Phương thức LCNT'] = v;
    else if (!o['Loại hợp đồng'] && /^(Trọn gói|Đơn giá|Theo thời gian|Theo chi phí|Theo kết quả|Hỗn hợp)/i.test(v)) o['Loại hợp đồng'] = v;
    else if (/^\d+([.,]\d+)?\s*(tháng|ngày|năm|tuần)$/i.test(v)) dur.push(v);
    else if (!o['Chi tiết nguồn vốn'] && /(nguồn|vốn|ngân sách|quỹ|thu sự nghiệp)/i.test(v) && v.length > 12) o['Chi tiết nguồn vốn'] = v;
  });
  if (dur.length) o['Thời gian thực hiện gói thầu'] = dur[dur.length - 1];
  return o;
}
const KNOWN = ['Mã TBMT', 'Ngày đăng tải', 'Mã KHLCNT', 'Tên KHLCNT', 'Phân loại KHLCNT', 'Tên dự toán mua sắm', 'Tên gói thầu', 'Bên mời thầu', 'Chủ đầu tư', 'Chi tiết nguồn vốn',
  'Lĩnh vực', 'Hình thức lựa chọn nhà thầu', 'Loại hợp đồng', 'Trong nước/ Quốc tế', 'Phương thức lựa chọn nhà thầu', 'Thời gian thực hiện hợp đồng', 'Thời gian thực hiện gói thầu',
  'Gói thầu có nhiều phần/lô', 'Số lượng phần (lô)', 'Hình thức dự thầu', 'Địa điểm thực hiện gói thầu', 'Thời điểm đóng thầu', 'Thời điểm mở thầu', 'Hiệu lực hồ sơ dự thầu',
  'Số tiền bảo đảm dự thầu', 'Số quyết định phê duyệt', 'Ngày phê duyệt', 'Cơ quan ban hành quyết định', 'Số lượng gói thầu', 'Dự toán mua sắm', 'Giá gói thầu', 'Giá dự toán',
  'Thời gian đăng tải', 'Trạng thái đăng tải', 'Tổng số nhà thầu tham dự', 'Thời điểm hoàn thành mở thầu', 'Tên chủ đầu tư', 'Hình thức LCNT', 'Giá trúng thầu', 'Nhà thầu trúng thầu', 'Tên nhà thầu trúng thầu', 'Ngày phê duyệt kết quả'];

/* ───────── 1 gói ───────── */
async function addFile(c, f, sec, type, extDef) {
  const ext = extOf(f.name) || extDef || (/pdf/.test(f.type || '') ? 'pdf' : /sheet|excel/.test(f.type || '') ? 'xlsx' : '');
  const name = docName(c.no, type, ext, c.used);
  c.files.push({ name, b64: f.b64, sec, type, mime: MIME[ext] || f.type || 'application/octet-stream' });
  say('  ⬇ ' + name + ' (' + Math.round(f.b64.length * 0.75 / 1024) + ' KB)');
}
async function attachments(c, sec, prefix) {
  const list = await P('attachList') || [];
  for (const it of list) {
    const orig = safe(it.orig);
    if (!orig || c.seenF.has(orig)) continue; c.seenF.add(orig);
    const label = it.label || orig.replace(/\.[a-z0-9]+$/i, '');
    const type = (prefix ? prefix + ' - ' : '') + docType(sec, label, orig);
    if (!wants(c, ...keyOf(sec, type, prefix))) continue;
    const t0 = Date.now(), r = await P('attachClick', it.i) || {};
    if (r.file && r.file.b64) { await addFile(c, Object.assign({ name: orig }, r.file), sec, type); continue; }
    const lk = await leak(t0); if (lk) { await addFile(c, Object.assign({ name: orig }, lk), sec, type); continue; }
    if (c.agent && r.fid) {
      const a = await agentGet(r.fid);
      if (a && a.b64) { await addFile(c, { name: orig, b64: a.b64, type: a.type }, sec, type); continue; }
      say('  ! Agent: ' + ((a && a.err) || 'không có dữ liệu') + ' — ' + orig);
    }
    c.agentFiles.push({ name: orig, fileId: r.fid || '', tab: sec, type });
    c.docs.push({ sec, docType: type, name: orig, agent: true });
    say('  · ' + type + ' (' + orig + ') — cần Agent');
  }
}
async function excels(c, sec, fixType) {
  if (sec === 'mo' ? !wants(c, 'mo') : !wants(c, 'nt', 'hh')) return;
  const n = await P('excelCount') || 0;
  for (let k = 0; k < n; k++) {
    let r = await P('excelClick', k, 45000) || {};
    if (!r.b64) { const lk = await leak(r.t0 || Date.now() - 46000); if (lk) r = Object.assign(r, lk); }
    if (!r.b64) { await P('closePopups'); await sleep(3000); r = await P('excelClick', k, 75000) || {}; }
    if (!r.b64) { say('  · Xuất Excel #' + (k + 1) + ': không ra file'); c.miss = (c.miss || 0) + 1; continue; }
    const type = fixType || docType(sec, r.label || '', r.name || '');
    if (!wants(c, ...keyOf(sec, type, ''))) continue;
    await addFile(c, r, sec, type, 'xlsx');
  }
}
async function pagePdf(c, sec, type, src) {
  if (!wants(c, sec)) return true;
  const t0 = Date.now();
  let r = await P('pdfButton', src, 60000) || {};
  if (r.none) return false;
  if (!r.b64) { const lk = await leak(t0); if (lk) r = lk; }
  if (!r.b64 || r.b64.length < 2000 || !r.b64.startsWith('JVBER')) { say('  · "' + (r.label || type) + '": chưa lấy được file PDF'); return false; }
  await addFile(c, { name: 'x.pdf', b64: r.b64 }, sec, type);
  return true;
}
async function ensureValues(url, re, tabs) {
  for (let i = 0; i < 2; i++) {
    for (const t of tabs) await P('clickTab', t);
    if (await P('waitValues', re, 40000)) return true;
    if (i) break;
    say('  · trang chậm — tải lại');
    await nav(url); await sleep(3000); await P('closePopups');
  }
  return false;
}

/* gõ số ⇒ chờ kết quả tìm kiếm (trang có thể chuyển trang) ⇒ { hit, url } | { none } */
const Pq = (fn, ...a) => P(fn, ...a).catch(() => null);    // lệnh bị cắt vì trang đang chuyển ⇒ null, hỏi lại
async function search(no, plan) {
  const r = await search1(no, plan);
  if (!r.none || plan) return r;
  // v1.5: không thấy ⇒ tìm lại bỏ mọi bộ lọc (gói kết quả nhập ngoài hệ thống)
  say('  · ' + no + ' không thấy ⇒ tìm lại bỏ mọi bộ lọc');
  await nav(HOME); await Pq('setAll', true);
  try {
    const r2 = await search1(no, plan, true);
    if (r2.none) say('  · bỏ mọi bộ lọc vẫn không thấy (' + JSON.stringify(await Pq('srchDbg')).slice(0, 900) + ')');
    return r2;
  } finally { await Pq('setAll', false); }
}
async function search1(no, plan, all) {
  if (!all) await nav(HOME);
  const pr = await P('prepSearch', plan);
  if (!pr || pr.err) throw new Error((pr && pr.err) || 'Trang chủ muasamcong chưa sẵn sàng');
  for (let i = 0; i < 3; i++) {
    await sleep(1500 + i * 2500);
    for (let k = 0; k < 2; k++) {
      const t = await Pq('typeSearch', no, k === 1, !!all);
      if (!t || !t.ok) { if (k === 0 && t && t.err) throw new Error(t.err); continue; }
      const T = Date.now();
      while (Date.now() - T < (k ? 15000 : 20000)) {
        await sleep(700);
        const r = await Pq('srchFind', no);
        if (r && (r.none || r.url)) return r;
        if (r && r.wait && Date.now() - T > 14000) break;
      }
    }
    say('  · tìm ' + no + ' chưa ra (' + JSON.stringify(await Pq('srchDbg')).slice(0, 300) + ')');
    await nav(HOME); if (all) await Pq('setAll', true); await Pq('prepSearch', plan);
  }
  throw new Error('Trang tìm kiếm muasamcong không phản hồi (thử 3 lần)');
}

async function doJob(job, agent) {
  const t0 = Date.now(), bare = job.no.toUpperCase().replace(/-\d+$/, ''), plan = /^PL/.test(bare);
  set({ job: job.no + ' · ' + String(job.investor || job.name || '').slice(0, 60) });
  say('▶ ' + job.no + ' · ' + String(job.investor || '').slice(0, 50));
  const s = await search(bare, plan);
  if (s.none || !s.url) { const nf = () => apiSure('botDone', { hit: job.key, status: 'error', note: 'Không tìm thấy số ' + job.no + ' trên muasamcong' }); return nf; }
  const hit = s.hit || {}, one = v => Array.isArray(v) ? v[0] : (v || ''), loc = (hit.locations || [])[0] || {};
  const pk = { url: s.url, plan, investor: one(hit.investorName) || one(hit.procuringEntityName) || '', bidName: plan ? (hit.name || one(hit.bidName)) : one(hit.bidName),
    planNo: one(hit.planNo), planName: one(hit.planName) || (plan ? hit.name || '' : ''), prov: loc.provName || loc.provinceName || '', posted: vnTime(one(hit.publicDate)), close: vnTime(hit.bidCloseDate), price: hit.investTotal || '' };
  await nav(pk.url);
  const c = { job, no: bare, files: [], docs: [], agentFiles: [], used: new Set(), seenF: new Set(), agent };
  const info = { url: pk.url, investor: pk.investor, bidName: pk.bidName, planNo: pk.planNo, planName: pk.planName, prov: pk.prov, posted: pk.posted, fields: {}, kqFields: {}, by: 'ext' };
  if (plan) {
    if (!(await ensureValues(pk.url, 'PL\\d{8}', []))) say('  · KHLCNT chưa hiện số liệu');
    await P('closePopups');
    info.fields = await P('readFields', KNOWN) || {};
    const F = info.fields, PK = F._pkgs || [], P0 = pkgRow(PK[0] || []); delete F._pkgs;
    info.pkgs = PK.length;
    const put = (k, v) => { if (v && !F[k]) F[k] = v; };
    put('Giá gói thầu', F['Dự toán mua sắm'] || pk.price); put('Ngày đăng tải', pk.posted || F['Thời gian đăng tải']);
    put('Chi tiết nguồn vốn', P0['Chi tiết nguồn vốn']); put('Hình thức lựa chọn nhà thầu', P0['Hình thức LCNT']); put('Phương thức lựa chọn nhà thầu', P0['Phương thức LCNT']);
    put('Loại hợp đồng', P0['Loại hợp đồng']); put('Thời gian thực hiện gói thầu', P0['Thời gian thực hiện gói thầu']);
    info.planNo = F['Mã KHLCNT'] || info.planNo || bare;
    info.planName = F['Tên KHLCNT'] || F['Tên dự toán mua sắm'] || F['Tên dự án'] || info.planName;
    await pagePdf(c, 'kh', 'Kế hoạch lựa chọn nhà thầu', '^Tải\\s*(KHLCNT|KH\\s*LCNT|kế hoạch)');
    await attachments(c, 'kh', '');
    await excels(c, 'kh');
  } else {
    if (!(await ensureValues(pk.url, 'IB\\d{8}', ['Thông báo mời thầu', 'Thông tin chung']))) say('  · Thông tin chung chưa hiện số TBMT');
    await sleep(800); await P('closePopups');
    info.fields = await P('readFields', KNOWN) || {}; delete info.fields._pkgs;
    const put = (k, v) => { if (v && !info.fields[k]) info.fields[k] = v; };
    put('Ngày đăng tải', pk.posted); put('Thời điểm đóng thầu', pk.close);
    if (!info.planNo) info.planNo = info.fields['Mã KHLCNT'] || '';
    await pagePdf(c, 'tbmt', 'Thông báo mời thầu', '^Tải\\s*(TBMT|thông báo)');
    await attachments(c, 'tbmt', '');
    if (wants(c, 'hsmt') && await P('clickTab', 'Hồ sơ mời thầu')) {
      if (!(await P('waitTdFile', 20000))) say('  · tab HSMT chưa hiện file');
      await attachments(c, 'tbmt', 'HSMT');
    }
    if (wants(c, 'mo') && await P('clickTab', 'Biên bản mở thầu')) {
      await P('waitText', 'Tổng số nhà thầu|Thông tin nhà thầu|Xuất Excel', 25000); await sleep(1200); await P('closePopups');
      info.moFields = await P('readFields', KNOWN) || {}; delete info.moFields._pkgs;
      const nT = parseInt(String(info.moFields['Tổng số nhà thầu tham dự'] || '').replace(/\D/g, ''), 10);
      if (!(await pagePdf(c, 'mo', 'Biên bản mở thầu', '^Tải\\s*(biên bản|BBMT)'))) {
        await attachments(c, 'mo', '');
        if (!c.agentFiles.some(a => a.tab === 'mo') && !c.files.some(f => f.sec === 'mo' && /\.pdf$/i.test(f.name))) {
          const b = await P('bbmt') || {};
          if (b.file && b.file.b64) await addFile(c, Object.assign({ name: 'x.pdf' }, b.file), 'mo', 'Biên bản mở thầu');
          else if (b.fid) {
            const a = agent ? await agentGet(b.fid) : null;
            if (a && a.b64) await addFile(c, { name: 'x.pdf', b64: a.b64 }, 'mo', 'Biên bản mở thầu');
            else { c.agentFiles.push({ name: 'Biên bản mở thầu.pdf', fileId: b.fid, tab: 'mo', type: 'Biên bản mở thầu' }); c.docs.push({ sec: 'mo', docType: 'Biên bản mở thầu', name: 'Biên bản mở thầu.pdf', agent: true }); }
          }
        }
      }
      await excels(c, 'mo', (nT ? nT + ' ' : '') + 'Nhà thầu tham dự');
    }
    if (await P('clickTab', 'Kết quả lựa chọn nhà thầu')) {
      await P('waitText', 'Xuất Excel|Quyết định phê duyệt|Nhà thầu trúng', 25000); await sleep(1200); await P('closePopups');
      info.kqFields = await P('readFields', KNOWN) || {}; delete info.kqFields._pkgs;
      await pagePdf(c, 'kq', 'Kết quả lựa chọn nhà thầu', '^Tải\\s*(KQLCNT|KQ\\s*LCNT|kết quả)');
      await attachments(c, 'kq', '');
      await excels(c, 'kq');
    }
  }
  // v1.5: trang "kết quả nhập ngoài hệ thống" chỉ có 1 trang = kết quả ⇒ tài liệu phần TBMT là của kết quả
  if (/type=es-bide-contractor-input-result-other/.test(pk.url)) {
    const kqT = t => /^Quyết định phê duyệt/.test(t) ? 'Quyết định phê duyệt KQLCNT' : t;
    [c.files, c.agentFiles, c.docs].forEach(L => (L || []).forEach(x => { if (x.sec === 'tbmt' || x.tab === 'tbmt') { if (x.sec) x.sec = 'kq'; if (x.tab) x.tab = 'kq'; if (x.type) x.type = kqT(x.type); if (x.docType) x.docType = kqT(x.docType); } }));
    if (!Object.keys(info.kqFields || {}).length) info.kqFields = info.fields;
  }
  // v1.7: phần gửi file + báo xong chạy NỀN (trả về hàm) ⇒ cửa sổ muasamcong mở luôn gói kế, không ngồi chờ máy chủ
  const browse = Math.round((Date.now() - t0) / 1000);
  return () => finishJob(job, c, info, pk, t0, browse);
}
async function finishJob(job, c, info, pk, t0, browse) {
  let up = 0, upErr = 0;
  await pool(c.files, UP_PAR, async f => {
    if (f.b64.length * 0.75 > UP_MAX) { say('  ! ' + f.name + ': file ' + Math.round(kb(f.b64) / 1024) + ' MB quá lớn, máy chủ không nhận'); upErr++; return; }
    const r = await api('botFile', { hit: job.key, name: f.name, kind: f.type, sec: f.sec, planNo: info.planNo, investor: pk.investor, bidName: pk.bidName, mime: f.mime, b64: f.b64 });
    if (r.ok) { up++; count('f'); count('mb', kb(f.b64) / 1024); c.docs.push({ sec: f.sec, docType: f.type, name: r.name || f.name, url: r.url }); }
    else { upErr++; say('  ! gửi file lỗi: ' + (r.error || '')); }
    f.b64 = '';   // nhả bộ nhớ
  });
  info.agentFiles = c.agentFiles;
  const ag = c.agentFiles.length;
  // gửi file lỗi hết ⇒ để gói "Lỗi" (lượt sau thử lại), không đánh "Không có file"
  if (!up && upErr) { await apiSure('botDone', { hit: job.key, status: 'error', note: 'Tiện ích: tải được ' + c.files.length + ' file nhưng gửi lên máy chủ lỗi' }); count('er'); return 0; }
  const dn = await apiSure('botDone', { hit: job.key, status: up ? 'done' : 'nofile', note: up + ' file' + (ag ? ' · ' + ag + ' file cần Agent' : '') + (c.miss ? ' · ' + c.miss + ' file Excel chưa xuất được (bấm Tải lại)' : '') + ' · tiện ích trình duyệt', info: JSON.stringify(info), docs: JSON.stringify(c.docs) });
  if (!dn.ok) say('  ! máy chủ chưa ghi kết quả gói: ' + (dn.error || dn.code || ''));
  count('pk');
  say('✓ ' + job.no + ': ' + up + ' file' + (ag ? ' + ' + ag + ' cần Agent' : '') + ' · đọc trang ' + browse + ' giây · tổng ' + Math.round((Date.now() - t0) / 1000) + ' giây');
  return up;
}

/* file "cần Agent" của các gói đã tải trước (bot GitHub ghi tên + mã file).
   v1.6: chạy bằng phần chạy nền (không cần cửa sổ muasamcong), ngân sách riêng AG_MAX file / AG_MIN phút;
   file lấy được mà gửi lên máy chủ lỗi / quá lớn ⇒ BÁO LỖI cho máy chủ (tính 1 lượt thử) — trước đây im lặng
   ⇒ lượt sau máy chủ trả lại đúng file đó ⇒ kẹt mãi ở 1 file, không file nào khác được tải. */
async function agentBacklog() {
  const T0 = Date.now(), seen = new Set();
  let n = 0, tried = 0, more = false;
  // v1.7: hết danh sách mà còn giờ ⇒ xin danh sách tiếp; 3 file cùng lúc (Agent + máy chủ) — trước đây lần lượt từng file
  while (tried < AG_MAX && Date.now() - T0 < AG_MIN * 60e3) {
    const d = await api('botAgentList', { agent: 1 });
    if (!d.ok) { say('! Danh sách file cần Agent: ' + (d.error || d.code || 'lỗi')); break; }
    const L = [];
    (d.items || []).forEach(it => (it.files || []).forEach(f => { const k = it.hit + '|' + f.name; if (!seen.has(k)) { seen.add(k); L.push({ it, f }); } }));
    if (!L.length) { more = false; break; }
    more = true;
    await pool(L.slice(0, AG_MAX - tried), AG_PAR, one);
  }
  return { n, tried, more };
  async function one({ it, f }) {
    if (Date.now() - T0 > AG_MIN * 60e3) { more = true; return; }
    tried++;
    set({ job: it.no + ' · ' + f.name });
    const a = await agentGet(f.fileId);
    let err = '';
    if (a && a.b64) {
      const size = a.b64.length * 0.75;
      if (size > UP_MAX) err = 'File ' + Math.round(size / 1048576) + ' MB quá lớn — máy chủ không nhận, cần tải tay';
      else {
        const mime = MIME[extOf(f.name)] || a.type || 'application/octet-stream';
        const r = await api('botAgentPut', { hit: it.hit, orig: f.name, name: f.name, mime, b64: a.b64, quick: 1 });
        if (r.ok) { n++; count('ag'); count('mb', size / 1048576); say('  ⬇ ' + it.no + ' · ' + f.name + ' (Agent, ' + Math.round(size / 1024) + ' KB)'); return; }
        err = 'Gửi lên máy chủ lỗi (' + Math.round(size / 1024) + ' KB): ' + plainErr(r.error || r.code);
      }
    } else err = (a && a.err) || 'không có dữ liệu';
    say('  ! ' + it.no + ' · ' + f.name + ': ' + err);
    count('er');
    await apiSure('botAgentPut', { hit: it.hit, orig: f.name, err });
  }
}

/* ───────── 1 lượt ───────── */
let RUN = null, RUN_AT = 0;
function tick(why) {
  // v1.6: lượt treo quá 20 phút (lệnh không bao giờ trả lời) ⇒ bỏ, chạy lượt mới
  if (KQRUN && Date.now() - KQ_AT > 180 * 60e3) { say('! Lượt KQTT treo quá 3 giờ — bỏ'); closeWin(); KQRUN = null; }
  if (KQRUN) return KQRUN;   // v1.8: đang tải KQTT (dùng chung cửa sổ) ⇒ lượt tải hồ sơ chờ
  if (RUN && Date.now() - RUN_AT > 20 * 60e3) { say('! Lượt trước treo quá 20 phút — chạy lại'); closeWin(); RUN = null; }
  if (!RUN) { RUN_AT = Date.now(); RUN = round(why).catch(e => say('✗ ' + e.message)).finally(() => { RUN = null; kqMaybe().catch(e => say('✗ KQTT: ' + e.message)); }); }
  return RUN;
}
async function round(why) {
  const c = await cfg();
  if (c.off) { set({ msg: 'Đang tạm dừng', busy: false, err: '' }); return; }
  if ((await chrome.storage.local.get('kqWant')).kqWant) return;   // v1.8: người dùng vừa bấm Cập nhật KQTT ⇒ để KQTT chạy trước
  if (!c.tk && !c.pwk) { attachApps(); set({ msg: 'Chưa đăng nhập — nhập Mã kích hoạt (email xác nhận theo dõi) hoặc mở app Theo dõi gói thầu MMH 1 lần', err: 'login', busy: false }); return; }
  const agent = await agentAlive();
  let h;
  try { h = await api('botHello', { agent: agent ? 1 : 0, job: ST.job || '' }, 2); } catch (e) { return; }
  if (!h.ok) {
    const auth = h.code === 'AUTH';
    if (auth && c.tk) { await chrome.storage.local.remove('tk'); attachApps(); }
    set({ msg: auth ? (c.tk ? 'Phiên đăng nhập hết hạn — mở app Theo dõi gói thầu để đăng nhập lại' : 'Mã kích hoạt: ' + (h.error || 'không đúng')) : (h.error || 'Máy chủ lỗi'), err: auth ? 'login' : 'server', busy: false, agent });
    return;
  }
  set({ agent, n: h.n || 0, ag: h.ag || 0, me: h.me || c.pic || '', err: '' });
  const jobs = h.n || 0, backlog = agent ? (h.ag || 0) : 0;
  if (!jobs && !backlog) { set({ msg: 'Không có gói chờ tải', busy: false, job: '' }); return; }
  set({ busy: true, msg: 'Đang tải hồ sơ…' });
  const T0 = Date.now();
  let done = 0, A = { n: 0, tried: 0 }, busy = 0, more = false, agP = Promise.resolve(A);
  const alive = setInterval(() => chrome.runtime.getPlatformInfo(), 20000);   // giữ phần chạy nền sống cả lúc gửi file nền (cửa sổ đã đóng)
  try {
    // ① file cần Agent chạy SONG SONG với ② (v1.7): không cần cửa sổ, HSMT gói đang mời thầu được máy chủ xếp lên đầu
    agP = backlog ? agentBacklog().catch(e => { say('✗ Agent: ' + e.message); return A; }) : Promise.resolve(A);
    const pend = [];
    // ② gói chờ tải: hỏi việc TRƯỚC rồi mới mở cửa sổ muasamcong (v1.6: trước đây mở cửa sổ cả khi máy chủ bận / không còn việc)
    for (let k = 0; jobs && k < MAX_JOBS && Date.now() - T0 < MAX_MIN * 60e3; k++) {
      let q = await api('botNext', { n: 1 });
      if (q.ok && q.busy && busy < 2) { busy++; await sleep(15000); q = await api('botNext', { n: 1 }); }
      if (!q.ok || !q.jobs || !q.jobs.length) { if (q.busy) say('· máy chủ đang bận — lượt sau lấy gói'); else if (!q.ok) say('! Lấy gói: ' + (q.error || q.code || 'lỗi')); break; }
      if (k === MAX_JOBS - 1) more = true;
      const job = q.jobs[0];
      try {
        await openWin();
        const fin = await doJob(job, agent); done++;
        pend.push(fin().catch(e => say('✗ ' + job.no + ' gửi: ' + e.message)));
        if (pend.length >= 2) await pend.shift();   // tối đa 2 gói đang gửi nền
      }
      catch (e) {
        say('✗ ' + job.no + ': ' + e.message); count('er');
        await apiSure('botDone', { hit: job.key, status: 'error', note: ('Tiện ích: ' + e.message).slice(0, 300) });
        if (/chưa sẵn sàng|Không mở được|No tab|tab/i.test(e.message)) await closeWin();
      }
    }
    await closeWin();
    await Promise.all(pend);
  } catch (e) { say('✗ ' + e.message); set({ err: 'run' }); }
  finally { await closeWin(); A = await agP; clearInterval(alive); }
  set({ busy: false, job: '', msg: 'Lượt xong: ' + done + ' gói' + (A.tried ? ' · ' + A.n + '/' + A.tried + ' file Agent' : ''), last: { at: now(), done, upAg: A.n } });
  if (done || A.n || A.more || more) setTimeout(() => tick('tiếp'), 3000);   // còn việc ⇒ lượt kế ngay
}

/* ───────── v1.8 (11/12/2026) — KQTT THEO TỪ KHOÁ ─────────
   Trang muasamcong ▸ "Hỗ trợ lập giá dự thầu" (epricefe) ▸ Hàng hóa ▸ Thiết bị, vật tư y tế ▸ từ khoá ▸ Thời gian đăng tải KQLCNT ▸ Tìm kiếm ▸ Xuất Excel.
   Người dùng TỰ đăng nhập tài khoản nhà thầu (mật khẩu + reCAPTCHA + Google Authenticator) ở tab thường — tiện ích không lưu mật khẩu, không vượt reCAPTCHA.
   Đăng nhập xong (hoặc bấm "Cập nhật KQTT mới nhất") ⇒ cửa sổ thu nhỏ: mỗi từ khoá tải tiếp từ "đã có dữ liệu tới ngày" (lùi 2 ngày, máy chủ bỏ dòng trùng)
   tới hôm nay, chia khoảng ≤ 92 ngày, quá nhiều kết quả thì chia đôi ⇒ gửi dòng lên máy chủ (botKqtt put) ⇒ Google Sheet (1 file = 1 sản phẩm, mỗi tab = 1 từ khoá).
   Hằng tháng máy chủ email nhắc đăng nhập; đã đăng nhập sẵn thì tiện ích tự chạy khi đến lượt. */
const EPRICE = 'https://muasamcong.mof.gov.vn/epricefe/';
const KQ_SPAN = 92, KQ_MAX = 20000, KQ_CHUNK = 1500;
let KQRUN = null, KQ_AT = 0, KQ_STOP = false, KQL = null, KQL_AT = 0;
const isoAdd = (iso, d) => { const t = new Date(iso + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + d); return t.toISOString().slice(0, 10); };
const isoToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);
const vnD = iso => iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '';
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
function kqSet(o) { ST.kq = Object.assign(ST.kq || {}, o); save(); }
async function kqLogged() {
  try { const C = await chrome.cookies.getAll({ domain: 'muasamcong.mof.gov.vn' }); if (C.some(c => /^KEYCLOAK_(IDENTITY|SESSION)/i.test(c.name))) return true; } catch (e) {}
  const x = await chrome.storage.local.get('kqOkAt');
  return !!(x.kqOkAt && Date.now() - x.kqOkAt < 6 * 3600e3);   // lượt trước xuất Excel được trong 6 giờ
}
async function kqList(force) {
  if (!force && KQL && Date.now() - KQL_AT < 30 * 60e3) return KQL;
  const r = await api('botKqtt', { op: 'list' }, 2);
  if (r.ok) { KQL = r; KQL_AT = Date.now(); kqSet({ due: r.due, ctrl: r.ctrl, n: (r.kws || []).filter(k => k.on).length }); }
  return r;
}
/* tick: đến lượt tháng / người dùng bấm ⇒ chạy (không chạy cùng lúc với lượt tải hồ sơ — dùng chung cửa sổ) */
async function kqMaybe() {
  if (KQRUN || RUN) return;
  const c = await chrome.storage.local.get(['tk', 'off', 'kqWant']);
  if (!c.tk || c.off) return;
  const L = await kqList(!!c.kqWant); if (!L.ok) return;
  const logged = await kqLogged();
  if (!c.kqWant && !(L.due && L.due.need && logged)) {
    if (L.due && L.due.need && !logged) kqSet({ msg: 'Đến lượt cập nhật KQTT tháng ' + L.due.month + ' — bấm "Đăng nhập muasamcong"', need: true });
    return;
  }
  KQ_AT = Date.now(); KQ_STOP = false;
  KQRUN = kqRound(L, !!c.kqWant).catch(e => { say('✗ KQTT: ' + e.message); kqSet({ busy: false, msg: 'Lỗi: ' + e.message }); }).finally(() => { KQRUN = null; closeWin(); });
}
async function kqRound(L, manual) {
  await chrome.storage.local.remove('kqWant');
  const today = isoToday(), kws = (L.kws || []).filter(k => k.on !== false && k.on !== 'Không');
  kws.sort((a, b) => String(a.to || '').localeCompare(String(b.to || '')));
  kqSet({ busy: true, msg: 'Đang mở trang Hỗ trợ lập giá dự thầu…', done: 0, total: kws.length, rows: 0, need: false });
  say('KQTT: bắt đầu ' + kws.length + ' từ khoá');
  await openWin(); await nav(EPRICE);
  let o = await P('kqOpen').catch(e => ({ err: e.message }));
  if (o.err) {
    const t = await chrome.tabs.get(TAB).catch(() => null);
    if (/\/security\/auth\//.test((t && t.url) || '') || (o.st && o.st.login)) return kqNeedLogin();
    throw new Error(o.err);
  }
  let rows = 0, n = 0; const errs = [];
  for (const k of kws) {
    if (KQ_STOP) break;
    let from = k.to ? isoAdd(k.to, -2) : (L.from || '2024-01-01');
    if (from > today) { n++; continue; }
    kqSet({ cur: k.kw, msg: 'Đang tải "' + k.kw + '" từ ' + vnD(from) });
    const tot = { add: 0, dup: 0, total: 0 };
    try {
      // các khoảng ≤ 92 ngày, cũ trước
      const spans = []; for (let a = from; a <= today; a = isoAdd(a, KQ_SPAN)) spans.push([a, [isoAdd(a, KQ_SPAN - 1), today].sort()[0]]);
      for (const [a, b] of spans) { if (KQ_STOP) break; await kqSpan(k.kw, a, b, tot); }
      if (KQ_STOP) break;
      rows += tot.add; n++;
      say('  ✓ ' + k.kw + ': ' + tot.add + ' dòng mới (' + tot.total + ' kết quả, ' + tot.dup + ' trùng)');
      kqSet({ done: n, rows });
    } catch (e) {
      if (e.message === 'LOGIN') return kqNeedLogin(n, rows);
      errs.push(k.kw + ': ' + e.message); say('  ✗ ' + k.kw + ': ' + e.message);
      await apiSure('botKqtt', { op: 'fail', kw: k.kw, from, to: today, err: e.message });
      await closeWin(); await openWin(); await nav(EPRICE); await P('kqOpen').catch(() => {});
    }
  }
  await chrome.storage.local.set({ kqOkAt: Date.now() });
  if (!KQ_STOP) await apiSure('botKqtt', { op: 'finish', n, rows, errs, mail: manual ? 1 : 0 });
  KQL = null;
  kqSet({ busy: false, cur: '', msg: (KQ_STOP ? 'Đã dừng: ' : 'Xong: ') + n + '/' + kws.length + ' từ khoá · ' + rows + ' dòng mới' + (errs.length ? ' · ' + errs.length + ' lỗi' : ''), last: now() });
  say('KQTT xong: ' + rows + ' dòng mới');
}
async function kqSpan(kw, a, b, tot) {
  const r = await P('kqRun', { kw, from: a, to: b, max: KQ_MAX }).catch(e => ({ err: e.message }));
  if (r.err) {
    const t = await chrome.tabs.get(TAB).catch(() => null);
    if (r.err === 'LOGIN' || /\/security\/auth\//.test((t && t.url) || '') || (r.st && r.st.login)) throw new Error('LOGIN');
    throw new Error(r.err);
  }
  const total = r.total || 0;
  const tooMany = total > KQ_MAX || (r.rows && r.rows.length < total * 0.98 && r.rows.length >= 1000);
  if (tooMany && a < b) {   // trang chỉ xuất được giới hạn dòng ⇒ chia đôi khoảng ngày
    const mid = isoAdd(a, Math.floor(dayDiff(a, b) / 2));
    await kqSpan(kw, a, mid, tot); await kqSpan(kw, isoAdd(mid, 1), b, tot); return;
  }
  tot.total += total;
  const R = r.rows || [];
  let add = 0, dup = 0;
  for (let i = 0; i < Math.max(R.length, 1); i += KQ_CHUNK) {
    const part = R.slice(i, i + KQ_CHUNK), last = i + KQ_CHUNK >= R.length;
    const q = await apiSure('botKqtt', { op: 'put', kw, from: a, to: b, head: r.head || [], rows: part, last: last ? 1 : 0, total, add0: add, dup0: dup });
    if (!q.ok) throw new Error('máy chủ: ' + (q.error || 'lỗi ghi'));
    add += q.add || 0; dup += q.dup || 0;
  }
  tot.add += add; tot.dup += dup;
  if (R.length && R.length < total) say('  ! ' + kw + ' ' + vnD(a) + '–' + vnD(b) + ': file có ' + R.length + '/' + total + ' dòng');
}
async function kqNeedLogin(n, rows) {
  await chrome.storage.local.remove('kqOkAt');
  kqSet({ busy: false, cur: '', need: true, msg: 'Cần đăng nhập tài khoản nhà thầu — bấm "Đăng nhập muasamcong"' + (n ? ' (đã xong ' + n + ' từ khoá, ' + (rows || 0) + ' dòng)' : '') });
  say('KQTT: cần đăng nhập muasamcong');
}
/* người dùng đăng nhập xong ở tab thường ⇒ tự chạy */
chrome.cookies.onChanged.addListener(ch => {
  if (ch.removed || !/muasamcong/.test(ch.cookie.domain) || !/^KEYCLOAK_IDENTITY/i.test(ch.cookie.name)) return;
  chrome.storage.local.get('kqLoginAt').then(x => {
    if (x.kqLoginAt && Date.now() - x.kqLoginAt < 60 * 60e3) {
      chrome.storage.local.set({ kqWant: true }).then(() => { chrome.storage.local.remove('kqLoginAt'); say('KQTT: đã đăng nhập — bắt đầu tải'); setTimeout(() => tick('đăng nhập muasamcong'), 4000); });
    }
  });
});
async function kqMsg(m) {
  if (m.op === 'list') { const r = await kqList(!!m.force); return r; }
  if (m.op === 'login') { await chrome.storage.local.set({ kqLoginAt: Date.now() }); chrome.tabs.create({ url: EPRICE, active: true }); return { ok: true }; }
  if (m.op === 'run') { await chrome.storage.local.set({ kqWant: true }); tick('KQTT'); return { ok: true }; }
  if (m.op === 'stop') { KQ_STOP = true; await chrome.storage.local.remove(['kqWant', 'kqLoginAt']); kqSet({ msg: 'Đang dừng…' }); return { ok: true }; }
  if (m.op === 'check') return api('botKqtt', { op: 'check', kw: m.kw }, 2);
  if (m.op === 'add') { const r = await api('botKqtt', { op: 'add', kw: m.kw, groups: m.groups, from: m.from, ck: m.ck || '' }, 2); KQL = null; return r; }
  return { ok: false, error: 'lệnh lạ' };
}

/* ───────── sự kiện ───────── */
/* trang app MMH mở TRƯỚC khi cài / cập nhật tiện ích ⇒ Chrome chưa gắn app.js ⇒ gắn ngay (không cần F5) */
async function attachApps() {
  try {
    const tabs = await chrome.tabs.query({ url: 'https://manimedicalhanoi.github.io/*' });
    for (const t of tabs) await chrome.scripting.executeScript({ target: { tabId: t.id }, files: ['app.js'] }).catch(() => {});
  } catch (e) {}
}
chrome.runtime.onInstalled.addListener(() => { chrome.alarms.create('tick', { periodInMinutes: 0.5 }); attachApps().then(() => setTimeout(() => tick('cài'), 1500)); });
chrome.runtime.onStartup.addListener(() => { chrome.alarms.create('tick', { periodInMinutes: 0.5 }); attachApps(); tick('mở'); });
chrome.alarms.onAlarm.addListener(a => { if (a.name === 'tick') tick('hẹn giờ'); });
chrome.runtime.onMessage.addListener((m, sender, reply) => {
  (async () => {
    if (m.t === 'tk') {   // app gửi phiên đăng nhập
      const c = await cfg();
      if (m.tk && m.tk !== c.tk) { await chrome.storage.local.set({ tk: m.tk, pic: m.pic || '' }); if (ST.err === 'login') set({ err: '', msg: 'Đã nhận đăng nhập' }); tick('đăng nhập'); }
      if (!m.tk && c.tk && m.out) await chrome.storage.local.remove('tk');
      reply(ST); return;
    }
    if (m.t === 'kick') { tick('app'); reply(ST); return; }
    if (m.t === 'kq') { reply(await kqMsg(m).catch(e => ({ ok: false, error: e.message }))); return; }
    if (m.t === 'state') { reply(ST); return; }
    if (m.t === 'set') { await chrome.storage.local.set(m.v || {}); if (m.v && m.v.off === false) tick('bật'); reply(ST); return; }
    reply(ST);
  })();
  return true;
});
chrome.alarms.get('tick').then(a => { if (!a) chrome.alarms.create('tick', { periodInMinutes: 0.5 }); });
/* phần chạy nền bị trình duyệt tắt giữa lượt ⇒ đóng cửa sổ tải còn sót */
chrome.storage.session.get('win').then(x => { if (x.win && !WIN) chrome.windows.remove(x.win).catch(() => {}); }).catch(() => {});
chrome.storage.local.get('st').then(x => { if (x.st) ST = Object.assign(x.st, { busy: false, v: VER }); save(); });
