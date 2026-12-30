/* TỰ DỰNG bởi tools/i18n/build.cjs từ core.js + tools/i18n/en.json — KHÔNG sửa tay */
/* Tender Result 3.0 — lõi: đăng nhập bằng mã email (phiên Training Hub mmh_tk dùng chung Tender Map / CRM / Report Hub), tải gói dữ liệu (hsData kind=kq, lưu IndexedDB), cài app. */
(() => {
'use strict';
const HUB = 'https://script.google.com/macros/s/AKfycbwsX4cQEoH4LNlmcNfe8qWIM9K6EiDEXy7PjhP9bHY2citL6xHn5L1unsAlQJHyL9EP/exec';
const LIVE = /(^|\.)github\.io$/.test(location.hostname);
const LS_TK = LIVE ? 'mmh_tk' : 'kq_demo_tk', LS_MAIL = 'mmh_last_email';
/* ĐƠN VỊ TIỀN CHUNG (14/12/2026, người dùng: "lúc USD lúc VNĐ, cần nhất quán + chọn USD / VNĐ / tỷ giá, để sẵn 26.000, sửa được").
   Mọi số tiền của các tab đi qua đây: dữ liệu gốc giá trị trúng thầu = đồng, giá MMH bán NPP = USD ⇒ quy đổi theo tỷ giá đang chọn.
   Lưu localStorage mmh_cur {u:'usd'|'vnd', r} — dùng chung Tender Map (map/app.js đọc cùng khoá). */
window.KQ_CUR = (() => { let u = 'usd', r = 26000; const L = [];
  try { const o = JSON.parse(localStorage.getItem('mmh_cur') || 'null'); if (o) { u = o.u === 'vnd' ? 'vnd' : 'usd'; if (+o.r >= 1000 && +o.r <= 100000) r = Math.round(+o.r); } else if (localStorage.getItem('tm_cur') === 'vnd') u = 'vnd'; } catch (e) {}
  const n0 = new Intl.NumberFormat(window.MLC || 'vi-VN', { maximumFractionDigits: 0 }), n1 = new Intl.NumberFormat(window.MLC || 'vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), n2 = new Intl.NumberFormat(window.MLC || 'vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const N = v => n0.format(Math.round(v || 0)), t1 = v => n1.format(v).replace(/[.,]0$/, '');
  const M = { get u() { return u; }, get r() { return r; }, on(f) { L.push(f); },
    set(nu, nr) { u = nu === 'vnd' ? 'vnd' : 'usd'; if (+nr >= 1000 && +nr <= 100000) r = Math.round(+nr); try { localStorage.setItem('mmh_cur', JSON.stringify({ u, r })); localStorage.setItem('tm_cur', u); } catch (e) {} L.forEach(f => { try { f(); } catch (e) {} }); },
    unit: () => u === 'usd' ? 'USD' : 'VND',                   /* đơn vị đầy đủ: "… đồng" / "… USD" */
    su: () => u === 'usd' ? 'USD' : 'VND',                        /* đơn vị ngắn (đơn giá, tiêu đề cột) */
    num(vnd) { const v = +vnd || 0; if (u === 'usd') { const x = v / r; return Math.abs(x) >= 1e6 ? t1(x / 1e6)+'M' : N(x); }
      return Math.abs(v) >= 1e9 ? n1.format(v / 1e9)+'B' : Math.abs(v) >= 1e6 ? n0.format(v / 1e6)+'M' : N(v); },     /* tổng tiền, không kèm đơn vị */
    short(vnd) { const v = +vnd || 0; if (u === 'usd') { const x = v / r, a = Math.abs(x); return a >= 1e6 ? t1(x / 1e6)+'M' : a >= 1e4 ? n0.format(x / 1e3)+'K' : N(x); }
      return Math.abs(v) >= 1e9 ? n1.format(v / 1e9)+'B' : n0.format(v / 1e6) + ' tr'; },
    price(vnd) { const v = +vnd || 0; if (u === 'usd') { const x = v / r; return Math.abs(x) < 100 ? n2.format(x) : N(x); } return N(v); },   /* đơn giá, không kèm đơn vị */
    money(vnd) { return M.num(vnd) + ' ' + M.unit(); },
    label: () => (u === 'usd' ? 'USD' : 'VND') + ' · ' + N(r) };
  addEventListener('storage', e => { if (e.key !== 'mmh_cur') return; try { const o = JSON.parse(e.newValue || 'null'); if (!o) return; u = o.u === 'vnd' ? 'vnd' : 'usd'; if (+o.r >= 1000 && +o.r <= 100000) r = Math.round(+o.r); L.forEach(f => { try { f(); } catch (x) {} }); } catch (x) {} });   /* đổi ở Tender Map / tab khác */
  return M; })();
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
function session() { const o = lsGet(LS_TK); if (!o || !o.tk || !o.user) return null; if (o.exp && Date.now() > o.exp) return null; return o; }
function getJSON(url, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 30000);
  return fetch(url, { credentials: 'omit', redirect: 'follow', signal: c.signal }).then(r => { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
const hub = (action, p) => getJSON(HUB + '?' + new URLSearchParams(Object.assign({ action }, p || {})), 60000);
function hubPost(action, p) { return fetch(HUB, { method: 'POST', body: new URLSearchParams(Object.assign({ action }, p || {})), credentials: 'omit', redirect: 'follow' }).then(r => r.json()); }
const lg = LIVE ? { step: 'mail', email: '', busy: false, err: '' } : { step: 'code', email: 'xemthu@manimedicalhanoi.com', busy: false, err: '' };   // bản xem trước: chỉ nhập mã 123456
const lsRaw = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
function gate() {
  let g = document.getElementById('gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; g.className = 'gate'; document.body.appendChild(g); }
  g.hidden = false; document.querySelector('.app').hidden = true;
  const em = lg.email || lsRaw(LS_MAIL);
  g.innerHTML = `<form class="gcard" id="gform" autocomplete="on" novalidate><div class="brand"><span class="logo">MANI</span><b>Tender Result</b></div>
    <h1>Sign in</h1>${lg.step === 'mail' ? `<p>Enter your company email to receive a 6-digit code. You only enter the code <b>once</b>: this device stays signed in (shared with Tender Map, CRM, Report Hub).</p>
    <label for="gEmail">Company email</label><input id="gEmail" name="username" type="email" autocomplete="username" inputmode="email" placeholder="ten@manimedicalhanoi.com" value="${esc(em)}" required>
    <button class="gbtn" type="submit"${lg.busy ? ' disabled' : ''}>${lg.busy ? 'Sending code…' : 'Send sign-in code'}</button>`
    : `${LIVE ? `<p>A 6-digit code was sent to <b>${esc(lg.email)}</b>. Open the email and enter the code.</p>` : ''}<label for="gCode">Sign-in code</label>
    <input id="gCode" class="code" name="one-time-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="······" required>
    <button class="gbtn" type="submit"${lg.busy ? ' disabled' : ''}>${lg.busy ? 'Checking…' : 'Sign in'}</button>
    ${LIVE ? '<div class="glinks"><button type="button" id="gResend" class="lnk">Resend code</button><button type="button" id="gBack" class="lnk">Change email</button></div>' : ''}`}
    <div class="gerr" role="alert">${esc(lg.err)}</div>${LIVE ? '' : '<p class="gdemo">Preview version: enter code <b>123456</b>.</p>'}</form>`;
  const f = document.getElementById('gform');
  f.onsubmit = e => { e.preventDefault(); if (lg.step === 'mail') sendCode(); else verify(); };
  if (lg.step === 'code') { const gb = document.getElementById('gBack'), gr = document.getElementById('gResend'); if (gb) gb.onclick = () => { lg.step = 'mail'; lg.err = ''; gate(); }; if (gr) gr.onclick = sendCode;
    const c = document.getElementById('gCode'); c.oninput = () => { c.value = c.value.replace(/\D/g, '').slice(0, 6); if (c.value.length === 6) verify(); }; setTimeout(() => c.focus(), 30); }
  else setTimeout(() => document.getElementById('gEmail').focus(), 30);
}
const cleanEmail = v => { let e = String(v || '').trim().toLowerCase().replace(/\s+/g, ''); if (e && e.indexOf('@') < 0) e += '@manimedicalhanoi.com'; return e; };
function sendCode() {
  if (lg.busy) return; const i = document.getElementById('gEmail'); if (i) lg.email = cleanEmail(i.value);
  if (!/^[a-z0-9._%+\-]+@(mani\.inc|manimedicalhanoi\.com)$/.test(lg.email)) { lg.err = 'Enter a company email: …@manimedicalhanoi.com or …@mani.inc'; gate(); return; }
  lg.busy = true; lg.err = ''; gate();
  const p = LIVE ? hub('rhAuthStart', { email: lg.email }) : new Promise(r => setTimeout(() => r({ ok: true }), 500));
  p.then(d => { lg.busy = false; if (d && (d.ok || d.code === 'WAIT')) { lg.step = 'code'; lg.err = d.ok ? '' : (d.error || ''); } else lg.err = (d && d.error) || 'Code not sent.'; gate(); },
    e => { lg.busy = false; lg.err = 'Could not connect to the sign-in server ('+KQ_ERR(e)+').'; gate(); });
}
function verify() {
  if (lg.busy) return; const code = String((document.getElementById('gCode') || {}).value || '').replace(/\D/g, '');
  if (code.length !== 6) { lg.err = LIVE ? 'Enter all 6 digits from the email.' : 'Enter all 6 digits.'; gate(); return; }
  lg.busy = true; lg.err = ''; gate();
  const p = LIVE ? hub('rhAuthVerify', { email: lg.email, code }) : new Promise(r => setTimeout(() => r(code === '123456' ? { ok: true, token: 'demo', exp: Date.now() + 30 * 864e5, user: { pic: lg.email.split('@')[0], email: lg.email } } : { ok: false, error: 'Incorrect code.' }), 400));
  p.then(d => { lg.busy = false;
    if (d && d.ok && d.token && d.user) { try { localStorage.setItem(LS_TK, JSON.stringify({ tk: d.token, exp: d.exp, user: d.user, at: Date.now() })); localStorage.setItem(LS_MAIL, lg.email); } catch (e) {}
      lg.step = LIVE ? 'mail' : 'code'; document.getElementById('gate').hidden = true; boot(); return; }
    lg.err = (d && d.error) || 'Incorrect code.'; gate(); }, e => { lg.busy = false; lg.err = KQ_ERR(e) + '.'; gate(); });
}
function renew() { if (!LIVE) return; const a = session(); if (!a || (a.exp || 0) - Date.now() > 25 * 864e5) return;
  hubPost('rhAuthRenew', { tk: a.tk }).then(d => { const b = session(); if (d && d.ok && d.token && b && b.tk === a.tk) localStorage.setItem(LS_TK, JSON.stringify({ tk: d.token, exp: d.exp, user: Object.assign({}, d.user, a.user), at: a.at || Date.now() })); }, () => {}); }
function logout() { try { localStorage.removeItem(LS_TK); } catch (e) {} if (LIVE) location.reload(); else { document.querySelector('.app').hidden = true; gate(); } }

/* ═════════ dữ liệu: máy chủ (sau đăng nhập) hoặc tệp bản xem trước ═════════ */
const IDB = { db: null, open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('mmh_kqtt', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  get(k) { return this.open().then(db => new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); })).catch(() => null); },
  put(k, v) { return this.open().then(db => new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(1); t.onerror = () => ok(0); })).catch(() => 0); } };
async function gunzipB64(b) { const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0)); const s = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }
window.KQ_DATA = async function (progress) {
  if (!LIVE && window.KQ_EMBED) { progress(Math.round(window.KQ_EMBED.length / 1024)); return JSON.parse(await gunzipB64(window.KQ_EMBED)); }
  if (!LIVE) { const res = await fetch('data.json'); const rd = res.body.getReader(), ch = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; progress(Math.round(got / 1024)); }
    const buf = new Uint8Array(got); let o = 0; for (const c of ch) { buf.set(c, o); o += c.length; } return JSON.parse(new TextDecoder().decode(buf)); }
  const a = session(), cache = await IDB.get('bundle');
  try { const d = await hub('hsData', { kind: 'kq', tk: a ? a.tk : '', since: cache ? cache.gen : '' });
    if (d && d.code === 'AUTH') { try { localStorage.removeItem(LS_TK); } catch (e) {} gate(); throw new Error(d.error || 'Sign-in required'); }
    if (d && d.same && cache) return JSON.parse(cache.text);
    if (d && d.gz) { const text = await gunzipB64(d.gz); IDB.put('bundle', { gen: d.gen, text }); return JSON.parse(text); }
    if (cache) return JSON.parse(cache.text); throw new Error((d && d.error) || 'The server has no data yet');
  } catch (e) { if (cache) return JSON.parse(cache.text); throw e; }
};
/* gói kho thông số kỹ thuật (2 màn hình Tiêu chí kỹ thuật · Chủ đầu tư) — tải khi mở màn hình đó lần đầu */
window.KQ_TS_DATA = async function () {
  if (!LIVE && window.KQ_EMBED_TS) return JSON.parse(await gunzipB64(window.KQ_EMBED_TS));
  if (!LIVE) return await (await fetch('ts.json')).json();
  const a = session(), cache = await IDB.get('ts');
  try { const d = await hub('hsData', { kind: 'ts', tk: a ? a.tk : '', since: cache ? cache.gen : '' });
    if (d && d.same && cache) return JSON.parse(cache.text);
    if (d && d.gz) { const text = await gunzipB64(d.gz); IDB.put('ts', { gen: d.gen, text }); return JSON.parse(text); }
    if (cache) return JSON.parse(cache.text); throw new Error((d && d.error) || 'The server has no data yet');
  } catch (e) { if (cache) return JSON.parse(cache.text); throw e; }
};
let BIP = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; showInst(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
/* 15/12/2026 (rà soát): câu lỗi kỹ thuật ("Unexpected token '<'", "Failed to fetch"…) ⇒ câu thường; chi tiết để ở title cho người kiểm tra */
window.KQ_ERR = e => { const m = String((e && e.message) || e || '').replace(/[<>&"]/g, '').trim();
  if (/failed to fetch|networkerror|load failed|network|err_/i.test(m)) return 'No network, or the server is not responding';
  if (/timeout|timed out|aborted|hết giờ/i.test(m)) return 'The server took too long to respond';
  if (!m || /json|unexpected|doctype|undefined|null|typeerror|is not|cannot read|syntaxerror/i.test(m)) return 'The server returned data that could not be read';
  return m.slice(0, 160); };
window.KQ_ERRT = e => String((e && e.message) || e || '').replace(/[<>&"]/g, '').slice(0, 300);
function showInst() { document.querySelectorAll('.inst').forEach(b => b.hidden = standalone()); }
function install() {
  if (BIP) { BIP.prompt(); BIP.userChoice.finally(() => { BIP = null; }); return; }
  const m = document.createElement('div'); m.className = 'modal'; const safari = /safari/i.test(navigator.userAgent) && !/chrome|crios|edg/i.test(navigator.userAgent);
  m.innerHTML = `<div class="mcard" role="dialog" aria-modal="true" aria-label="Install app"><h2>Install Tender Result on this device</h2>${isIOS() ? `<ol><li>Open this page in <b>Safari</b>.</li><li>Tap the <b>Share</b> button (a square with an up arrow).</li><li>Tap <b>Add to Home Screen</b>, then tap <b>Add</b>.</li></ol>`
    : safari ? `<ol><li>In the Safari menu bar, choose <b>File ▸ Add to Dock</b>.</li><li>Click <b>Add</b>.</li></ol>` : `<ol><li>Open this page in <b>Chrome</b> or <b>Edge</b>.</li><li>Click the install icon at the end of the address bar (a screen with an arrow), or menu ⋮ ▸ <b>Install Tender Result</b>.</li><li>Android phone: menu ⋮ ▸ <b>Add to Home screen</b>.</li></ol>`}
    ${LIVE ? '' : '<p class="muted sm">The preview runs inside a Claude frame, so it cannot be installed. On the GitHub site, this button opens the browser\'s install prompt.</p>'}<button class="btn" id="mX">Close</button></div>`;
  document.body.appendChild(m); const x = () => m.remove(); m.querySelector('#mX').onclick = x; m.onclick = e => { if (e.target === m) x(); }; m.querySelector('#mX').focus();
}
function tools() { const a = session(), who = document.getElementById('whoB'); document.querySelectorAll('.inst').forEach(b => { b.onclick = install; }); showInst();
  if (who && a) { const nm = String(a.user.pic || a.user.name || a.user.email || ''); who.textContent = nm; who.dataset.i = nm.replace(/[^A-Za-zÀ-ỹ0-9]/g, '').slice(0, 1).toUpperCase() || '·'; who.hidden = false; who.title = 'Click to sign out';
    who.onclick = () => { if (who.dataset.ok) return logout(); who.dataset.ok = 1; who.textContent = 'Click again to sign out'; setTimeout(() => { delete who.dataset.ok; who.textContent = nm; }, 4000); }; } }
/* Kho nghiên cứu đối thủ (Training Hub ▸ mc*). Ngoài github.io: dữ liệu giả lập trên máy để thử giao diện. */
const MCD = { items: [], data: {} };
window.KQ_MC = { list: () => { const a = session(); return LIVE ? hub('mcList', { tk: a ? a.tk : '' }) : Promise.resolve({ ok: true, items: MCD.items, rt: !!MCD.rt, admin: !!window.KQ_MC_ADMIN }); },
  req: o => { const a = session(); if (LIVE) return hubPost('mcReq', Object.assign({ tk: a ? a.tk : '' }, o));
    const it = { id: 'MC' + Date.now(), g: o.g, gname: o.gname, sp: o.sp, brand: o.brand, st: 'Đang chạy', step: 'Reading specifications on the brand\'s website', pct: 20, has: false, nsrc: 0, doneAt: '' }; MCD.items = MCD.items.filter(x => !(x.g === o.g && x.brand === o.brand)).concat(it);
    if (window.KQ_MC_DEMO) setTimeout(() => { it.st = 'Xong'; it.pct = 100; it.has = true; it.nsrc = 6; it.doneAt = '2026-12-11 21:40'; MCD.data[o.g + '|' + o.brand] = window.KQ_MC_DEMO; }, 1500); return Promise.resolve({ ok: true, item: it }); },
  setup: o => { const a = session(); if (LIVE) return hubPost('mcSetup', Object.assign({ tk: a ? a.tk : '' }, o)); MCD.rt = o.rm !== 'rt'; return Promise.resolve({ ok: true, rt: MCD.rt, msg: o.rm === 'rt' ? 'Routine removed.' : 'Competitor research Routine saved.' }); },
  get: (g, brand) => { const a = session(); return LIVE ? hub('mcGet', { tk: a ? a.tk : '', g, brand }) : Promise.resolve({ ok: true, data: MCD.data[g + '|' + brand] || null }); } };
/* 14/12/2026 — Thông báo + Làm mới (app.js ▸ khối NW): nhật ký KQTT theo từ khoá (tender-info wNews), kiểm dữ liệu mới không tải lại trang. */
const TI = 'https://script.google.com/macros/s/AKfycbwv3R7EACqtt3pQZfMWRQFilC4E0W7td8Z8xWxQW6P7UckqFjWFJSFxcOWBZknHplhQuQ/exec';
/* 14/12/2026 — link nguồn: api.fda.gov (dữ liệu JSON thô, người dùng không đọc được) ⇒ trang tra cứu FDA tương ứng; đường dẫn có dấu cách (…/COMUNICARI PRIVIND SIGURANTA/x.pdf) ⇒ ghép lại.
   ctx = chữ chi tiết đi kèm (lấy số đăng ký / số 510(k) nếu có). Trả '' khi không có URL. */
window.KQ_SRCFIX = function (raw, ctx, brand) {
  raw = String(raw || ''); ctx = String(ctx || ''); const bh = String(brand || '').split(/[(/]/)[0].trim();
  const sp = /https?:\/\/\S[^|]*?\.(?:pdf|png|jpe?g|docx?|xlsx?)(?=\s*(?:\||\(|$))/i.exec(raw), m = sp || /https?:\/\/[^\s|)]+/.exec(raw); if (!m) return '';
  let u = m[0].trim().replace(/ /g, '%20');
  if (!/^https?:\/\/api\.fda\.gov\//i.test(u)) return u;
  const RL = 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRL/rl.cfm?start_search=1&showFirst=1&', q = (k, v) => RL + k + '=' + encodeURIComponent(String(v).replace(/^"|"$/g, '').trim());
  let sq = ''; try { sq = decodeURIComponent((new URL(u.replace(/"/g, '%22'))).searchParams.get('search') || ''); } catch (e) { sq = ''; } sq = sq.replace(/\+/g, ' ');
  const kn = /\bK\d{6}\b/.exec(ctx), rg = /(?:registration|đăng ký)[^0-9]{0,40}?(\d{7,10})/i.exec(ctx);
  if (/\/510k/i.test(u) && kn) return 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfPMN/pmn.cfm?ID=' + kn[0];
  let x = /registration\.registration_number:"?(\d+)/i.exec(sq); if (x) return q('RegistrationNumber', x[1]);
  x = /registration\.name:("[^"]+"|[^\s]+)/i.exec(sq); if (x) return q('establishmentName', x[1].replace(/,?\s*(CO\.?|LTD\.?|INC\.?|LLC|CORP\.?)\s*,?/gi, ' ').replace(/\s+/g, ' '));
  x = /proprietary_name:("[^"]+"|[^\s]+)/i.exec(sq); if (x) return q('ProprietaryName', x[1]);
  x = /applicant:("[^"]+"|[^\s]+)/i.exec(sq); if (x) return q('establishmentName', x[1]);
  if (rg && !/fei_number/i.test(sq)) return q('RegistrationNumber', rg[1]);
  if (bh) return q('ProprietaryName', bh);
  return 'https://www.accessdata.fda.gov/scripts/cdrh/cfdocs/cfRL/rl.cfm';
};
window.KQ_IDB = IDB;
window.KQ_NEWS = () => { const a = session(); return LIVE ? getJSON(TI + '?' + new URLSearchParams({ action: 'wNews', tk: a ? a.tk : '', days: 60 }), 60000) : Promise.resolve(window.KQ_NEWS_DEMO || { ok: true, runs: [], items: [] }); };
/* file Drive của 1 gói (tender-info wPkFiles) */
window.KQ_PKFILES = no => { const a = session(); return LIVE ? getJSON(TI + '?' + new URLSearchParams({ action: 'wPkFiles', no, tk: a ? a.tk : '' }), 60000) : Promise.resolve(window.KQ_PKF_DEMO ? window.KQ_PKF_DEMO(no) : { ok: true, files: [] }); };
/* Sales cập nhật thầu (fuList: Theo dõi thầu Surgical · cơ hội thầu Dental) + đi địa bàn (visitFeed) — đọc thẳng backend CRM bằng phiên email */
const CRM = { surg: 'https://script.google.com/macros/s/AKfycbxxckrqwkfhE0fszm1XVdpYyEHU_PCKQWMKE_2wBnMTgoJCZ-1nRZ_fhOCPXXsVfEE/exec', dent: 'https://script.google.com/macros/s/AKfycbyzmhECZZfbOZUyXOK5O70ukwTgQ9DHp70MN-HUAL0wMpOptdTTbaGcvMEmcnCrCji6/exec' };
window.KQ_CRM = (team, action, q) => { const a = session(); if (!LIVE) { const D = window.KQ_CRM_DEMO || {}; return Promise.resolve((D[team] || {})[action] || { ok: true, rows: [] }); }
  return getJSON(CRM[team] + '?' + new URLSearchParams(Object.assign({ action, tk: a ? a.tk : '' }, q || {})), 90000); };
/* trang Trọng điểm (td.js): kho thị trường thầu · ảnh bệnh viện · Sales cập nhật (cùng sổ Theo dõi thầu với Tender Map) */
window.KQ_TDAPI = LIVE ? { pic: () => ((session() || {}).user || {}).pic || '', fac: tm => getJSON(TI + '?' + new URLSearchParams({ action: 'wMkFac', spec: tm, tk: (session() || {}).tk || '' }), 120000), img: () => hub('hsImgMap', { tk: (session() || {}).tk || '' }), tin: () => hub('rhNotifyList', { tk: (session() || {}).tk || '' }), tinXem: ids => hub('rhNotifySeen', { tk: (session() || {}).tk || '', ids: ids.slice(0, 60).join(',') }).catch(() => null), fu: tm => window.KQ_CRM(tm, 'fuList'), flw: tm => window.KQ_CRM(tm, 'fuFlwList'), crm: (tm, q) => window.KQ_CRM(tm, 'fuCrm', q),
  save: (tm, b) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 60000); return fetch(CRM[tm], { method: 'POST', body: JSON.stringify(Object.assign({}, b, { tk: (session() || {}).tk || '' })), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit', redirect: 'follow', signal: c.signal }).then(r => { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); } }
  : window.KQ_TDAPI_DEMO || ['fac', 'img', 'fu', 'crm', 'save'].reduce((o, k) => (o[k] = () => Promise.resolve({ ok: false, error: 'not available in this preview' }), o), {});
/* báo cáo địa bàn PDF (report.js) — chỉ đọc, bằng phiên email: tender-info · crm-surgical · file thầu Hùng Vĩ, I-Care (winMap) */
const NPPX = { hv: 'https://script.google.com/macros/s/AKfycbyL5FRVXl0Zr35ndE1PGJMGXzHOYzHjdsyQK7vHwIYhqe5owjSg3o1QtH-i8qGNBKJ-/exec', ic: 'https://script.google.com/macros/s/AKfycbx8xuGaBOVgLxb8JtaH25t1pcisacigDecTMLKOVaBucuDWZ7hw2W_W4IngA1nSODg4/exec' };
window.KQ_REPAPI = LIVE ? { tender: (action, q) => getJSON(TI + '?' + new URLSearchParams(Object.assign({ action, tk: (session() || {}).tk || '' }, q)), 45000), crm: (action, q) => window.KQ_CRM('surg', action, q), npp: k => getJSON(NPPX[k] + '?action=winMap&from=202301', 45000) } : null;
window.KQ_DATA_CHECK = async function () { if (!LIVE) return false; const a = session(), cache = await IDB.get('bundle');
  try { const d = await hub('hsData', { kind: 'kq', tk: a ? a.tk : '', since: cache ? cache.gen : '' }); if (d && d.gz) { const text = await gunzipB64(d.gz); await IDB.put('bundle', { gen: d.gen, text }); return true; } } catch (e) {} return false; };
function boot() { document.querySelector('.app').hidden = false; tools(); renew(); setInterval(renew, 6 * 36e5); window.KQ_BOOT(); }
if (LIVE && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
document.addEventListener('DOMContentLoaded', () => { if (session()) boot(); else gate(); });
})();
/* v30 (14/12/2026, người dùng): logo hãng ở danh sách hãng (Đối thủ, Thị trường, Thông số kỹ thuật…).
   Logo = biểu tượng lấy từ TRANG CHỦ CHÍNH THỨC của hãng (kqtt/logo/index.json: tệp + nguồn); hãng chưa có logo giữ chấm màu. */
(function () {
  let L = null;
  const fix = root => {
    if (!L) return;
    root.querySelectorAll('[data-b],[data-k]').forEach(el => {
      if (el.dataset.lg) return; const k = el.dataset.b || el.dataset.k, o = L[k]; if (!o) return;
      const d = el.querySelector('i.dot'); if (!d) return; el.dataset.lg = '1';
      const im = document.createElement('img'); im.className = 'lg'; im.src = 'logo/' + o.f; im.alt = ''; im.loading = 'lazy'; im.title = k+' · logo from '+o.src.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
      im.onerror = () => { im.remove(); d.hidden = false; }; d.hidden = true; d.after(im);
    });
    root.querySelectorAll('span[style*="width:52px;height:52px;border-radius:50%"]').forEach(av => {   /* ảnh đại diện đầu hồ sơ hãng */
      const nm = av.nextElementSibling && av.nextElementSibling.firstElementChild, k = nm ? nm.textContent.trim() : '', o = L[k];
      if (!o || av.dataset.lg === k) return; av.dataset.lg = k;
      av.innerHTML = '<img alt="" src="logo/' + o.f + '" style="width:40px;height:40px;object-fit:contain">'; av.style.background = '#fff'; av.style.border = '1px solid var(--line, #E6EAEF)'; av.title = k+' · logo from '+o.src.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    });
  };
  fetch('logo/index.json').then(r => r.ok ? r.json() : null).then(j => { if (!j) return; L = j; fix(document);
    new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1) fix(n.parentNode || n); }).observe(document.body, { childList: true, subtree: true }); }).catch(() => {});
/* nút đơn vị tiền trên thanh trên cùng */
(function curUI() { const b = document.getElementById('curB'); if (!b) return; const C = window.KQ_CUR; const paint = () => { { const l = C.label().split(' · '); b.innerHTML = `${l[0]}<span class="rt"> · ${l[1]}</span>`; } b.title = 'Currency · 1 USD = '+C.label().split(' · ')[1]+' VND'; };
  paint(); C.on(paint);
  b.onclick = e => { e.stopPropagation(); let p = document.getElementById('curP'); if (p) { p.remove(); return; }
    p = document.createElement('div'); p.id = 'curP'; p.className = 'curp'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', 'Currency');
    p.innerHTML = `<div class="cl">Show amounts in</div><div class="seg" id="curU"><button data-u="usd" aria-pressed="${C.u === 'usd'}">USD</button><button data-u="vnd" aria-pressed="${C.u === 'vnd'}">VND</button></div>
      <label class="cl" for="curR">Exchange rate (VND / 1 USD)</label><input id="curR" type="number" min="1000" max="100000" step="100" value="${C.r}">
      <div class="cb"><button class="tl" id="curD" type="button">Reset to 26,000</button><button class="tl pri" id="curOk" type="button">Apply</button></div>`;
    document.body.appendChild(p); const rc = b.getBoundingClientRect(); p.style.top = (rc.bottom + 6 + scrollY) + 'px'; p.style.left = Math.max(8, Math.min(innerWidth - 268, rc.right - 260)) + 'px';
    let nu = C.u; p.querySelectorAll('#curU button').forEach(x => x.onclick = () => { nu = x.dataset.u; p.querySelectorAll('#curU button').forEach(y => y.setAttribute('aria-pressed', y === x)); });
    const ok = () => { const v = +p.querySelector('#curR').value; if (!(v >= 1000 && v <= 100000)) { p.querySelector('#curR').focus(); return; } C.set(nu, v); p.remove(); };
    p.querySelector('#curOk').onclick = ok; p.querySelector('#curR').onkeydown = e2 => { if (e2.key === 'Enter') ok(); if (e2.key === 'Escape') p.remove(); };
    p.querySelector('#curD').onclick = () => { p.querySelector('#curR').value = 26000; };
    p.onclick = e2 => e2.stopPropagation(); setTimeout(() => document.addEventListener('click', function cl() { const q = document.getElementById('curP'); if (q) q.remove(); document.removeEventListener('click', cl); }), 0); };
})();
})();
