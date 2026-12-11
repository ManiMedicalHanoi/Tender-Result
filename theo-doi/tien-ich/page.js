/* MMH Tải hồ sơ thầu — chạy TRONG trang muasamcong (world MAIN, trước mọi script của trang).
   CHỈ bật ở cửa sổ tải của tiện ích (sessionStorage mmhbot = 1); trang muasamcong người dùng tự mở không bị đụng tới.
   - Bắt mã file (fileId) trang gửi tới VNeGP Agent (localhost:1234) — trang không tự lưu file vào máy, tiện ích tự lấy file từ Agent.
   - Bắt kết quả tìm kiếm (JSON), file trang tự dựng (Xuất Excel, Tải TBMT bằng pdfmake / blob) — không lưu vào thư mục Tải xuống.
   - Hàm tiện ích gọi qua window.__mmh (giống các bước của bot GitHub tools/msc/bot.mjs). */
(() => {
  let on = false;
  try { on = sessionStorage.getItem('mmhbot') === '1'; } catch (e) {}
  if (!on || window.__mmh) return;
  const W = window.__mmh = { v: 1, cap: [], srch: [], blobs: [], dl: [], pdf: null, pdfT: 0 };
  const oFetch = window.fetch;
  W.fetch = function () { return oFetch.apply(window, arguments); };
  const AG = /^https?:\/\/(localhost|127\.0\.0\.1):1234\//i;
  const fidOf = u => (String(u).match(/fileId=([\w-]+)/) || [])[1];
  const isSearch = u => /search/i.test(u) && /token=/.test(u);
  /* v1.4 (05/12/2026, như bot GitHub từ 21/11/2026): ô tìm kiếm trang chủ tự gắn bộ lọc caseKHKQ ≠ 1 ⇒ gói đăng kế hoạch + kết quả cùng lúc
     (Chỉ định thầu rút gọn, Chào giá trực tuyến rút gọn, Mua sắm trực tiếp…) không bao giờ hiện ⇒ "Không tìm thấy số". Bỏ bộ lọc này, giữ nguyên mã reCAPTCHA. */
  /* v1.5 (05/12/2026): gói kết quả nhập ngoài hệ thống (chỉ định thầu / mua sắm trực tiếp không qua mạng) không thuộc loại "thông báo mời thầu"
     ⇒ không thấy ⇒ bg.js tìm lại với W.allF = bỏ MỌI bộ lọc (bot GitHub làm như vậy, đã thử IB2600537766). */
  const dropK = b => {
    if (typeof b !== 'string' || (!W.allF && b.indexOf('caseKHKQ') < 0)) return b;
    try { const j = JSON.parse(b); (Array.isArray(j) ? j : [j]).forEach(q => (q.query || []).forEach(x => { x.filters = W.allF ? [] : (x.filters || []).filter(f => f.fieldName !== 'caseKHKQ'); })); return JSON.stringify(j); } catch (e) { return b; }
  };
  // trang tìm kiếm chuyển sang trang kết quả (render=index) rồi mới gọi tìm ⇒ giữ cờ qua lần tải trang bằng sessionStorage
  try { W.allF = sessionStorage.getItem('mmh_allF') === '1'; } catch (e) {}
  W.setAll = v => { W.allF = !!v; W.srch = []; try { v ? sessionStorage.setItem('mmh_allF', '1') : sessionStorage.removeItem('mmh_allF'); } catch (e) {} return { ok: 1 }; };

  /* v1.8 (11/12/2026) — KQTT theo từ khoá (trang epricefe "Hỗ trợ lập giá dự thầu"): khi tiện ích đang tải (W.kq = {kw, from, to}),
     lệnh tìm kiếm / xuất Excel của trang được sửa đúng từ khoá + khoảng "Thời gian đăng tải KQLCNT" (không phải gõ vào ô chọn ngày) và kết quả được giữ lại. */
  const isKq = u => /\/epricefe\/api\//i.test(u) && /(search|export)(\?|$)/i.test(u);
  W.kqRes = [];
  const kqFix = b => {
    if (!W.kq || typeof b !== 'string') return b;
    try {
      const j = JSON.parse(b), K = W.kq;
      const walk = o => {
        if (!o || typeof o !== 'object') return;
        if (Array.isArray(o)) { o.forEach(walk); return; }
        if (Array.isArray(o.filters) && 'keyWord' in o) {
          o.keyWord = K.kw;
          o.filters = o.filters.filter(f => !f || f.fieldName !== 'ngay_dang_tai_kqlcnt');
          o.filters.unshift({ fieldName: 'ngay_dang_tai_kqlcnt', searchType: 'range', from: K.from + 'T00:00:00.000Z', to: K.to + 'T23:59:59.059Z' });
          W.kqFixed = (W.kqFixed || 0) + 1;
        }
        Object.keys(o).forEach(k => walk(o[k]));
      };
      walk(j);
      return JSON.stringify(j);
    } catch (e) { return b; }
  };
  const kqKeep = (u, j) => { W.kqRes.push({ k: /export/i.test(u) ? 'export' : 'search', j, t: Date.now() }); if (W.kqRes.length > 12) W.kqRes.shift(); };
  window.fetch = function (input, init) {
    const u = typeof input === 'string' ? input : (input && input.url) || String(input || '');
    if (AG.test(u)) {
      const f = fidOf(u); if (f) W.cap.push(f);
      return Promise.resolve(new Response('{}', { status: 200, headers: { 'Content-Type': 'application/json' } }));
    }
    if (isSearch(u) && init && typeof init.body === 'string') { init = Object.assign({}, init, { body: dropK(init.body) }); arguments[1] = init; }
    if (isKq(u) && W.kq && init && typeof init.body === 'string') { init = Object.assign({}, init, { body: kqFix(init.body) }); arguments[1] = init; }
    const p = oFetch.apply(this, arguments);
    if (isKq(u)) p.then(r => r.clone().json()).then(j => kqKeep(u, j)).catch(() => {});
    if (isSearch(u)) {
      const body = init && init.body ? String(init.body) : '';
      p.then(r => r.clone().json()).then(j => W.srch.push({ u, body, j, t: Date.now() })).catch(() => {});
    }
    return p;
  };
  const XO = XMLHttpRequest.prototype.open, XS = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, u) {
    this.__mmhU = String(u || '');
    if (AG.test(this.__mmhU)) {
      const f = fidOf(this.__mmhU); if (f) W.cap.push(f);
      const a = [].slice.call(arguments); a[0] = 'GET'; a[1] = 'data:application/json,%7B%7D';
      return XO.apply(this, a);
    }
    return XO.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function (body) {
    const u = this.__mmhU || '';
    if (AG.test(u)) return XS.call(this);
    if (isKq(u)) {
      if (W.kq && typeof body === 'string') { body = kqFix(body); arguments[0] = body; }
      this.addEventListener('load', () => { try { kqKeep(u, typeof this.response === 'object' && this.response && this.responseType === 'json' ? this.response : JSON.parse(this.responseText)); } catch (e) {} });
    }
    if (isSearch(u)) {
      if (typeof body === 'string') { body = dropK(body); arguments[0] = body; }
      const b = body ? String(body) : '';
      this.addEventListener('load', () => { try { W.srch.push({ u, body: b, j: JSON.parse(this.responseText), t: Date.now() }); } catch (e) {} });
    }
    return XS.apply(this, arguments);
  };

  /* file trang tự dựng: giữ Blob + chặn lưu xuống máy */
  const COU = URL.createObjectURL;
  URL.createObjectURL = function (b) {
    const u = COU.apply(this, arguments);
    try { if (b instanceof Blob) { W.blobs.push({ u, b, t: Date.now() }); if (W.blobs.length > 30) W.blobs.shift(); } } catch (e) {}
    return u;
  };
  const grab = a => {
    const href = a.href || '';
    if (!a.hasAttribute('download') && !/^(blob:|data:)/.test(href)) return false;
    W.dl.push({ name: a.getAttribute('download') || '', href, t: Date.now() });
    return true;
  };
  const AC = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () { if (grab(this)) return; return AC.apply(this, arguments); };
  const DE = EventTarget.prototype.dispatchEvent;
  EventTarget.prototype.dispatchEvent = function (ev) {
    if (this instanceof HTMLAnchorElement && ev && ev.type === 'click' && grab(this)) return true;
    return DE.apply(this, arguments);
  };
  document.addEventListener('click', e => {
    const a = e.target && e.target.closest && e.target.closest('a[download], a[href^="blob:"]');
    if (a && grab(a)) e.preventDefault();
  }, true);
  const WO = window.open;
  window.open = function (u) {
    if (/^(blob:|data:)/.test(String(u || ''))) { W.dl.push({ name: '', href: String(u), t: Date.now() }); return null; }
    return WO.apply(this, arguments);
  };
  /* pdfmake (nút "Tải TBMT"…): lấy bản base64 */
  const hookPdf = () => {
    const M = window.pdfMake; if (!M || !M.createPdf || M.__mmh) return;
    const o = M.createPdf; M.__mmh = 1;
    M.createPdf = function () {
      const d = o.apply(this, arguments);
      const keep = b => { if (b) { W.pdf = b; W.pdfT = Date.now(); } };
      ['download', 'open', 'print'].forEach(k => { if (d[k]) d[k] = function () { try { const r = d.getBase64(keep); if (r && r.then) r.then(keep).catch(() => {}); } catch (e) {} }; });
      return d;
    };
  };
  setInterval(hookPdf, 300);
  try { window.alert = () => {}; window.confirm = () => true; window.print = () => {}; } catch (e) {}

  /* ───────── hàm cho tiện ích ───────── */
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const vis = e => !!(e && e.offsetParent !== null && e.getClientRects().length);
  const txt = e => (e && (e.innerText || e.textContent) || '').trim();
  const b64 = blob => new Promise((res, rej) => { const r = new FileReader(); r.onload = () => { const s = String(r.result || ''); res(s.slice(s.indexOf(',') + 1)); }; r.onerror = rej; r.readAsDataURL(blob); });
  const RXF = /\.(pdf|docx?|xlsx?|zip|rar|7z)$/i;

  W.closePopups = async () => {
    for (let i = 0; i < 4; i++) {
      const big = e => { const cs = getComputedStyle(e); return cs.position === 'fixed' && e.offsetWidth > innerWidth * 0.6 && e.offsetHeight > innerHeight * 0.6 && +cs.zIndex >= 50 && cs.display !== 'none' && cs.visibility !== 'hidden'; };
      const ov = [...document.querySelectorAll('body *')].filter(big);
      if (!ov.length) return;
      let hit = false;
      for (const o of ov) for (const b of o.querySelectorAll('button,a,[role=button]')) {
        const t = (b.innerText || b.getAttribute('aria-label') || '').trim();
        if (/^(đóng|đóng thông báo|close|bỏ qua|đã hiểu|tôi đã hiểu|ok|x|×|✕)$/i.test(t)) { b.click(); hit = true; break; }
      }
      if (!hit) { ov.forEach(e => e.remove()); document.body.style.overflow = 'auto'; }
      await sleep(300);
    }
  };
  W.waitFor = async (fn, ms) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { const r = fn(); if (r) return r; } catch (e) {} await sleep(250); } return null; };
  W.waitSel = (sel, ms) => W.waitFor(() => [...document.querySelectorAll(sel)].some(vis), ms).then(Boolean);
  W.waitText = (src, ms) => W.waitFor(() => new RegExp(src, 'i').test(document.body.innerText), ms).then(Boolean);
  W.waitTdFile = ms => W.waitFor(() => [...document.querySelectorAll('td')].some(td => td.offsetParent && /\.(pdf|docx?|xlsx?|zip|rar)\s*$/i.test(td.innerText)), ms).then(Boolean);
  W.info = () => ({ url: location.href, title: document.title, n: document.querySelectorAll('*').length, txt: (document.body ? document.body.innerText : '').slice(0, 300) });

  const setVal = (el, v) => {
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    el.focus(); set.call(el, v);
    el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
  };
  const enter = el => ['keydown', 'keypress', 'keyup'].forEach(t => el.dispatchEvent(new KeyboardEvent(t, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true })));
  const realClick = el => {
    try { el.scrollIntoView({ block: 'center' }); } catch (e) {}
    const r = el.getBoundingClientRect(), o = { bubbles: true, cancelable: true, view: window, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 };
    ['pointerdown', 'mousedown', 'pointerup', 'mouseup'].forEach(t => el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, o)));
    el.click();
  };
  W.click = realClick;

  /* tìm số TBMT / KHLCNT — từng bước (bấm tìm có thể làm trang chuyển trang ⇒ tiện ích hỏi lại ở trang mới) */
  W.prepSearch = async plan => {
    if (!(await W.waitSel('input[placeholder*="IB000202"]', 30000))) return { err: 'Trang chủ muasamcong chưa hiện ô tìm kiếm', info: W.info() };
    await W.closePopups();
    if (plan) {
      const lb = [...document.querySelectorAll('label')].find(l => vis(l) && /KHLCNT/.test(txt(l)));
      if (lb) { realClick(lb); await sleep(800); }
    }
    return { ok: 1 };
  };
  const box = () => [...document.querySelectorAll('input[placeholder*="KHLCNT"]')].find(vis) || [...document.querySelectorAll('input[placeholder*="IB000202"]')].find(vis);
  W.typeSearch = (no, btn, all) => {
    if (all !== undefined && !!all !== !!W.allF) W.setAll(all);
    const b = box(); if (!b) return { err: 'Không thấy ô tìm kiếm', info: W.info() };
    if (btn) {
      const wrap = b.closest('form') || (b.parentElement && b.parentElement.parentElement);
      const k = wrap && [...wrap.querySelectorAll('button,[role=button],i,svg,span')].find(e => vis(e) && e !== b && (/tìm/i.test(txt(e)) || /search/i.test(String(e.className && e.className.baseVal !== undefined ? e.className.baseVal : e.className))));
      if (k) { setTimeout(() => realClick(k), 50); return { ok: 1, btn: 1 }; }
      return { ok: 0 };
    }
    setVal(b, ''); setVal(b, no);
    setTimeout(() => enter(b), 50);
    return { ok: 1 };
  };
  W.srchFind = no => {
    const res = W.srch.filter(x => x.body.indexOf(no) >= 0 || x.u.indexOf(no) >= 0 || JSON.stringify((x.j || {}).page || {}).indexOf(no) >= 0).pop();
    if (!res) return null;
    const items = ((res.j || {}).page || {}).content || [];
    const RANK = ['es-notify-contractor', 'es-bide-contractor-input-result-other'], rk = x => { const i = RANK.indexOf(x.type); return i < 0 ? 9 : i; };
    const hit = items.filter(x => String(x.notifyNo || x.planNo || '').toUpperCase().startsWith(no)).sort((a, b) => rk(a) - rk(b))[0] || (/^PL/.test(no) ? items[0] : null);
    if (!hit) return { none: true };
    const a = document.querySelector('a[href*="render=detail"][href*="&id=' + hit.id + '&"]') || document.querySelector('a[href*="render=detail"]');
    if (!a) return { hit, wait: 1 };
    let url = a.getAttribute('href');
    if (url && url.startsWith('/')) url = location.origin + url;
    return { hit, url };
  };
  W.srchDbg = () => ({ n: W.srch.length, allF: !!W.allF, last: W.srch.slice(-3).map(x => x.u.slice(0, 80) + ' | ' + x.body.slice(0, 400) + ' ⇒ ' + JSON.stringify(((x.j || {}).page || {}).totalElements)), info: W.info() });

  W.clickTab = async text => {
    const t = [...document.querySelectorAll('a,button,li,span,div,[role=tab]')].filter(e => vis(e) && txt(e) === text).pop();
    if (!t) return false;
    realClick(t); await sleep(1500); await W.closePopups();
    return true;
  };

  W.readFields = KN => {
    const o = {};
    for (const r of document.querySelectorAll('.infomation__content')) {
      if (!r.offsetParent) continue;
      const t = r.querySelector('.infomation__content__title'); if (!t) continue;
      const k = t.innerText.trim().replace(/:$/, ''); if (!k || o[k]) continue;
      const v = r.innerText.replace(t.innerText, '').replace(/\s+\n/g, '\n').trim().slice(0, 500);
      if (v) o[k] = v;
    }
    const tb = [...document.querySelectorAll('table')].find(t => t.offsetParent && /Giá gói thầu/.test(t.innerText) && /Tên gói thầu/.test(t.innerText));
    let all = document.body.innerText;
    if (tb) all = all.split(tb.innerText).join('\n');
    const lines = [].concat(...all.split('\n').map(x => x.split('\t'))).map(x => x.trim()).filter(Boolean);
    const nInfo = Object.keys(o).length;
    for (let i = 0; nInfo < 5 && i < lines.length - 1; i++) {
      const k = lines[i];
      if (KN.indexOf(k) >= 0 && !o[k] && KN.indexOf(lines[i + 1]) < 0) o[k] = (lines[i + 1] + (/^\d\d:\d\d$/.test(lines[i + 1]) && /^\d\d\/\d\d\/\d{4}$/.test(lines[i + 2] || '') ? ' ' + lines[i + 2] : '')).slice(0, 500);
    }
    if (tb) {
      const hr = [...tb.querySelectorAll('tr')].find(tr => tr.querySelector('th') && /Giá gói thầu/.test(tr.innerText)) || tb.querySelector('tr');
      const head = [...hr.querySelectorAll('th,td')].map(th => th.innerText.trim());
      o._pkgs = [...tb.querySelectorAll('tr')].filter(tr => tr !== hr && !tr.querySelector('th')).map(tr => [...tr.querySelectorAll('td')].map(td => td.innerText.trim())).filter(r => r.length >= Math.min(head.length - 2, 6)).slice(0, 30);
    }
    return o;
  };
  W.waitValues = (s, ms) => W.waitFor(() => { const R = new RegExp(s); return [...document.querySelectorAll('.infomation__content')].some(r => r.offsetParent && R.test(r.innerText)) || (/^PL/.test(s) && new RegExp('[\\n\\t]\\s*' + s).test(document.body.innerText)); }, ms || 40000).then(Boolean);

  const labelOf = e => {
    const own = txt(e);
    const clean = s => String(s || '').replace(own, '').replace(/\s+/g, ' ').replace(/^\s*\d+(\.\d+)*\s*/, '').replace(/^(Chương|Phần)\s+[\dIVXLC]+[A-Z]?\s*[.:\-]?\s*/i, '').replace(/[\w.\- ()]+\.(pdf|docx?|xlsx?|zip|rar)\b/gi, '').replace(/\s*(Xuất Excel|Tải về|Tải xuống)\s*/gi, ' ').trim();
    const ic = e.closest('.infomation__content'); if (ic) { const t = ic.querySelector('.infomation__content__title'); if (t) return clean(t.innerText); }
    const tr = e.closest('tr');
    if (tr) { const tds = [...tr.querySelectorAll('th,td')].map(td => clean(td.innerText)).filter(x => x && !/^\d+(\.\d+)*$/.test(x)); if (tds[0]) return tds[0]; }
    let n = e;
    for (let i = 0; i < 6 && n; i++, n = n.parentElement) {
      let p = n.previousElementSibling;
      for (let k = 0; k < 3 && p; k++, p = p.previousElementSibling) { const t = clean(p.innerText); if (t && t.length < 120) return t; }
    }
    return '';
  };
  /* danh sách file đính kèm đang hiện ⇒ [{i, orig, label}] */
  W.attachList = () => {
    document.querySelectorAll('[data-wtf]').forEach(e => e.removeAttribute('data-wtf'));
    let n = 0; const out = [];
    for (const e of document.querySelectorAll('tags.tags-fileAttach, body a, body span, body div, body td, body p, body li, body button')) {
      if (!e.offsetParent || e.closest('[data-wtf]') || e.querySelector('[data-wtf]')) continue;
      const t = txt(e);
      if (!t || t.length > 250) continue;
      if (e.matches('tags.tags-fileAttach') || (RXF.test(t) && ![...e.children].some(c => RXF.test(txt(c))))) { e.setAttribute('data-wtf', String(n)); out.push({ i: n, orig: t, label: labelOf(e) }); n++; }
    }
    return out;
  };
  /* bấm 1 file đính kèm ⇒ mã file trang gửi tới Agent (hoặc file tải thẳng) */
  W.attachClick = async i => {
    const el = document.querySelector('[data-wtf="' + i + '"]'); if (!el) return {};
    const n0 = W.cap.length, t0 = Date.now();
    realClick(el);
    await W.waitFor(() => W.cap.length > n0 || W.dl.some(d => d.t >= t0), 3000);
    await W.closePopups();
    if (W.cap.length > n0) return { fid: W.cap[W.cap.length - 1] };
    const f = await W.take(t0, 1500);
    return f ? { file: f } : {};
  };
  /* file trang tạo ra sau thời điểm t0 (chờ tối đa ms) ⇒ {b64, name, type} */
  W.take = async (t0, ms) => {
    const got = await W.waitFor(() => (W.pdf && W.pdfT >= t0) || W.dl.some(d => d.t >= t0) || W.blobs.some(x => x.t >= t0 && x.b.size > 1000), ms || 1);
    if (!got) return null;
    await sleep(300);
    if (W.pdf && W.pdfT >= t0) return { b64: W.pdf, name: '', type: 'application/pdf' };
    const d = W.dl.filter(x => x.t >= t0).pop();
    if (d) {
      let blob = (W.blobs.find(x => x.u === d.href) || {}).b;
      if (!blob) { try { blob = await (await W.fetch(d.href, { credentials: 'include' })).blob(); } catch (e) {} }
      if (blob) return { b64: await b64(blob), name: d.name, type: blob.type };
    }
    const bl = W.blobs.filter(x => x.t >= t0 && x.b.size > 1000).pop();
    if (bl) return { b64: await b64(bl.b), name: '', type: bl.b.type };
    return null;
  };
  W.fetchB64 = async u => { const r = await W.fetch(u, { credentials: 'include' }); if (!r.ok) return { err: 'HTTP ' + r.status }; const b = await r.blob(); return { b64: await b64(b), type: b.type }; };

  /* nút "Xuất Excel" đang hiện */
  const excelBtns = () => [...document.querySelectorAll('a,button')].filter(b => vis(b) && txt(b) === 'Xuất Excel');
  W.excelCount = () => excelBtns().length;
  W.excelClick = async (k, ms) => {
    const b = excelBtns()[k]; if (!b) return { err: 'không còn nút' };
    const label = labelOf(b), t0 = Date.now();
    realClick(b);
    const f = await W.take(t0, ms || 45000);
    await W.closePopups();
    return f ? Object.assign(f, { label }) : { label, t0 };
  };
  W.takeLater = (t0, ms) => W.take(t0, ms);

  /* nút "Tải TBMT" / "Tải KQLCNT" / "Tải KHLCNT" / "Tải biên bản" ⇒ PDF trang tự dựng */
  W.pdfButton = async (src, ms) => {
    const R = new RegExp(src, 'i');
    const C = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && R.test(txt(e)) && txt(e).length <= 30);
    const leaf = C.filter(e => !C.some(o => o !== e && e.contains(o)))[0];
    if (!leaf) return { none: true };
    const btn = leaf.closest('a,button,[role=button],tags,span') || leaf, label = txt(leaf), t0 = Date.now();
    hookPdf();
    realClick(btn);
    const f = await W.take(t0, ms || 60000);
    await W.closePopups();
    return f ? Object.assign(f, { label }) : { label, miss: true };
  };

  /* Biên bản mở thầu ở khung phải (không có đuôi .pdf trong chữ) */
  W.bbmt = async () => {
    const C = [...document.querySelectorAll('body *')].filter(e => e.offsetParent && /^\s*Biên bản mở thầu\s*$/i.test(e.textContent || '') && !e.closest('[role=tab],[role=tablist],.ant-tabs-tab,nav'));
    const leaf = C.filter(e => !C.some(o => o !== e && e.contains(o)));
    for (let i = leaf.length - 1; i >= 0; i--) {
      const box = leaf[i].closest('a,button,[role=button],li,div') || leaf[i];
      const n0 = W.cap.length, t0 = Date.now();
      realClick(box);
      const icon = [...box.querySelectorAll('svg,img,i,[class*=icon]')].pop(); if (icon) realClick(icon);
      await W.waitFor(() => W.cap.length > n0 || W.dl.some(d => d.t >= t0), 8000);
      await W.closePopups();
      const f = await W.take(t0, 500);
      if (f) return { file: f };
      if (W.cap.length > n0) return { fid: W.cap[W.cap.length - 1] };
    }
    return { n: leaf.length };
  };

  /* lấy file qua VNeGP Agent — chính trang muasamcong gọi (đúng như người dùng bấm tải) */
  W.agent = async fid => {
    const u = 'http://localhost:1234/api/download/file/browser/public?fileId=' + encodeURIComponent(fid);
    let r;
    try { r = await W.fetch(u); } catch (e) { try { r = await W.fetch(u.replace('localhost', '127.0.0.1')); } catch (e2) { return { err: 'Agent không trả lời (' + e2.message + ')' }; } }
    if (!r.ok) return { err: 'Agent trả lỗi HTTP ' + r.status };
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
    const name = decodeURIComponent((cd.match(/filename\*?=(?:UTF-8'')?"?([^";]+)/i) || [])[1] || '');
    return { b64: await b64(new Blob([buf])), type: ct.split(';')[0], name };
  };
  /* ───────── v1.8 — KQTT theo từ khoá (epricefe) ───────── */
  /* đọc file .xlsx ngay trong trang (trang tự dựng file Excel từ dữ liệu tìm kiếm) */
  const unzip = async buf => {
    const dv = new DataView(buf), u8 = new Uint8Array(buf), files = {};
    let e = buf.byteLength - 22; while (e > 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e <= 0) throw new Error('file Excel hỏng (không đọc được)');
    const n = dv.getUint16(e + 10, true); let o = dv.getUint32(e + 16, true);
    for (let i = 0; i < n; i++) {
      const meth = dv.getUint16(o + 10, true), csz = dv.getUint32(o + 20, true), nl = dv.getUint16(o + 28, true), xl = dv.getUint16(o + 30, true), cl = dv.getUint16(o + 32, true), lo = dv.getUint32(o + 42, true);
      const name = new TextDecoder().decode(u8.subarray(o + 46, o + 46 + nl));
      files[name] = { meth, csz, lo };
      o += 46 + nl + xl + cl;
    }
    const read = async name => {
      const f = files[name]; if (!f) return null;
      const start = f.lo + 30 + dv.getUint16(f.lo + 26, true) + dv.getUint16(f.lo + 28, true), raw = u8.subarray(start, start + f.csz);
      if (f.meth === 0) return new TextDecoder().decode(raw);
      const ds = new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return await new Response(ds).text();
    };
    return { names: Object.keys(files), read };
  };
  const colIx = ref => { let n = 0; for (const ch of String(ref).replace(/\d+$/, '')) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; };
  W.xlsx = async blob => {
    const z = await unzip(await blob.arrayBuffer());
    const sst = [], ssx = await z.read('xl/sharedStrings.xml');
    if (ssx) { const d = new DOMParser().parseFromString(ssx, 'application/xml'); for (const si of d.getElementsByTagName('si')) sst.push([...si.getElementsByTagName('t')].map(t => t.textContent).join('')); }
    const sheetName = z.names.find(x => /^xl\/worksheets\/sheet1\.xml$/.test(x)) || z.names.find(x => /^xl\/worksheets\/.+\.xml$/.test(x));
    const d = new DOMParser().parseFromString(await z.read(sheetName), 'application/xml'), rows = [];
    for (const r of d.getElementsByTagName('row')) {
      const ri = +r.getAttribute('r') - 1, out = [];
      for (const c of r.getElementsByTagName('c')) {
        const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
        let val = '';
        if (t === 's') val = sst[+(v && v.textContent)] || '';
        else if (t === 'inlineStr') val = [...c.getElementsByTagName('t')].map(x => x.textContent).join('');
        else val = v ? v.textContent : '';
        out[colIx(c.getAttribute('r'))] = val;
      }
      rows[ri] = Array.from(out, x => x === undefined ? '' : x);
    }
    const all = Array.from(rows, x => x || []);
    const hi = all.findIndex(r => r.some(x => /^STT$/i.test(String(x).trim())) && r.some(x => /Mã TBMT/i.test(x)));
    if (hi < 0) return { err: 'file Excel không có dòng tiêu đề (STT, Mã TBMT)' };
    const head = all[hi].map(x => String(x).trim());
    return { head, rows: all.slice(hi + 1).filter(r => r.some(x => String(x).trim() !== '')).map(r => head.map((_, i) => r[i] === undefined ? '' : r[i])), note: (all[0] || []).join(' ').slice(0, 120) };
  };

  const byText = (rx, root) => {
    const L = [...(root || document).querySelectorAll('button,a,[role=tab],li,span,div,label')].filter(e => vis(e) && rx.test(txt(e)) && txt(e).length < 60);
    return L.sort((a, b) => txt(a).length - txt(b).length || a.querySelectorAll('*').length - b.querySelectorAll('*').length)[0];
  };
  const kwBox = () => [...document.querySelectorAll('egp-price-search-form input, input')].find(i => vis(i) && /t(ừ|u) kh(ó|o)a|tên hàng hóa/i.test(i.placeholder || '') && !/không chứa|áp dụng cho tất cả/i.test(i.placeholder || ''));
  W.kqState = () => {
    const t = document.body ? document.body.innerText : '';
    return { url: location.href, login: /\/security\/auth\//.test(location.href) || !!document.querySelector('input#password,input[name=password]'),
      form: !!kwBox(), tabs: !!byText(/^Thiết bị, vật tư y tế$/i), signIn: /Đăng nhập/.test(t) && !/Đăng xuất/.test(t), txt: t.slice(0, 200) };
  };
  /* mở đúng mục: Hàng hóa ▸ Thiết bị, vật tư y tế */
  W.kqOpen = async () => {
    await W.waitFor(() => document.querySelector('egp-price-search-form, egp-price-egp-tab') || byText(/^Hàng hóa$/i), 40000);
    await W.closePopups();
    const g = byText(/^Hàng hóa$/i); if (g) { realClick(g); await sleep(900); }
    const t = await W.waitFor(() => byText(/^Thiết bị, vật tư y tế$/i), 15000);
    if (!t) return { err: 'Không thấy mục "Thiết bị, vật tư y tế"', st: W.kqState() };
    realClick(t); await sleep(1200);
    if (!(await W.waitFor(kwBox, 15000))) return { err: 'Không thấy ô Từ khóa', st: W.kqState() };
    return { ok: 1, st: W.kqState() };
  };
  const countOf = j => {
    let n = null;
    const walk = o => { if (n !== null || !o || typeof o !== 'object') return; for (const k of ['total', 'totalHits', 'totalElements']) if (typeof o[k] === 'number') { n = o[k]; return; } Object.values(o).forEach(walk); };
    walk(j); return n;
  };
  /* 1 lần tìm (+ xuất Excel nếu cần): {kw, from, to, max} ⇒ {total} hoặc {total, head, rows} */
  W.kqRun = async o => {
    W.kq = { kw: o.kw, from: o.from, to: o.to }; W.kqFixed = 0;
    try {
      const box = kwBox(); if (!box) return { err: 'Không thấy ô Từ khóa', st: W.kqState() };
      setVal(box, ''); setVal(box, o.kw);
      const btn = byText(/^Tìm kiếm$/i, box.closest('egp-price-search-form') || document);
      if (!btn) return { err: 'Không thấy nút Tìm kiếm', st: W.kqState() };
      let t0 = Date.now(); realClick(btn);
      const sr = await W.waitFor(() => W.kqRes.filter(x => x.k === 'search' && x.t >= t0).pop(), 60000);
      if (!sr) return { err: 'Trang không trả kết quả tìm kiếm', st: W.kqState() };
      if (!W.kqFixed) return { err: 'Không đặt được khoảng ngày cho lệnh tìm (trang đã đổi cách gửi)', st: W.kqState() };
      const total = countOf(sr.j);
      if (total === null) return { err: 'Không đọc được số kết quả', raw: JSON.stringify(sr.j).slice(0, 300) };
      if (!total || (o.max && total > o.max)) return { total };
      await sleep(600);
      const ex = byText(/^Xuất Excel$/i); if (!ex) return { err: 'Không thấy nút Xuất Excel', total };
      t0 = Date.now(); realClick(ex);
      const got = await W.waitFor(() => W.dl.some(d => d.t >= t0) || W.blobs.some(x => x.t >= t0 && x.b.size > 1000) || W.kqState().login || /đăng nhập/i.test([...document.querySelectorAll('[role=dialog],.p-dialog,.modal,egp-confirm-dialog')].filter(vis).map(txt).join(' ')), 300000);
      if (!got) return { err: 'Hết giờ chờ file Excel', total };
      await sleep(400);
      const d = W.dl.filter(x => x.t >= t0).pop();
      let blob = d && (W.blobs.find(x => x.u === d.href) || {}).b;
      if (!blob) blob = (W.blobs.filter(x => x.t >= t0 && x.b.size > 1000).pop() || {}).b;
      if (!blob) return { err: 'LOGIN', st: W.kqState() };
      const X = await W.xlsx(blob);
      if (X.err) return { err: X.err, total };
      return { total, head: X.head, rows: X.rows, note: X.note };
    } catch (e) { return { err: String(e && e.message || e) }; }
    finally { W.kq = null; }
  };
})();
