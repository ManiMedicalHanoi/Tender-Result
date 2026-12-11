/* Tender Result 2.0 — bản xem trước. Dữ liệu: data.json (KQTT Hub bản thử: kho Thị trường thầu · MMH ▸ Mặt hàng + bộ nhận diện loại chi tiết). */
const $ = s => document.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('vi-VN');
const N = v => nf.format(Math.round(v || 0));
const K = v => { v = Math.round(v || 0); if (v >= 1e6) return (v / 1e6).toFixed(v >= 1e7 ? 0 : 1).replace('.', ',') + ' tr'; if (v >= 1e4) return Math.round(v / 1e3) + 'k'; return N(v); };
const VND = v => v >= 1e9 ? (v / 1e9).toFixed(v >= 1e11 ? 0 : 1).replace('.', ',') + ' tỷ' : v >= 1e6 ? Math.round(v / 1e6) + ' tr' : N(v);
const PCT = (a, b) => b > 0 ? (a / b * 100) : 0;
const P1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',') + '%';
const P0 = x => Math.round(x) + '%';
const title = s => (s = String(s || ''), s !== s.toUpperCase()) ? s : s.toLowerCase().replace(/(^|\s|\()(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
const dmy = d => { d = String(d); return d.slice(6, 8) + '/' + d.slice(4, 6) + '/' + d.slice(0, 4); };
const ST = { meas: 'aw', sp: 'mat', g: '', t: '', mat: '', size: '', per: '12m', reg: '', ht: '', prov: '', tab: 'tong', page: 0, q: '', ps: '', h2h: '', sort: { k: 'q', d: -1 } };
let D = null, R = [], GR = [], ANCHOR = 0, GEO = null;
const TABS = [['tong', 'Tổng quan'], ['cau', 'Nhu cầu'], ['thi', 'Thị phần'], ['gia', 'Phân khúc giá'], ['mani', 'MANI so với đối thủ'], ['dong', 'Dòng trúng thầu']];
const PERS = [['12m', '12 tháng gần nhất'], ['fy68', 'FY68 (từ 09/2026)'], ['fy67', 'FY67 (09/2025 – 08/2026)'], ['fy66', 'FY66 (09/2024 – 08/2025)'], ['fy65', 'FY65 (09/2023 – 08/2024)'], ['all', 'Từ 2023 đến nay']];
const ICON = {
  knife: '<path d="M4 20 15 9l2 2L8 20z" fill="currentColor" opacity=".35"/><path d="M15 9l5-5 1 1-4 6z" fill="currentColor"/>',
  suture: '<path d="M5 17c0-7 8-11 13-8" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M18 9c2 1 2 5-1 6s-7 0-9 3" stroke="currentColor" stroke-width="1.2" fill="none" stroke-dasharray="2 2"/>',
  forceps: '<path d="M5 20 15 5M9 20 16 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M15 5l3-2M16 6l3-1" stroke="currentColor" stroke-width="1.5"/>',
  hook: '<path d="M6 20 15 7c2-3 6-1 4 2l-2 1" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/>',
  file: '<path d="M12 3v14" stroke="currentColor" stroke-width="2"/><path d="M9 6l6 2M9 9l6 2M9 12l6 2" stroke="currentColor" stroke-width="1.3"/><rect x="8" y="17" width="8" height="4" rx="1.5" fill="currentColor"/>',
  rotary: '<path d="M12 3c3 3-3 4 0 7s-3 4 0 7" stroke="currentColor" stroke-width="2" fill="none"/><rect x="9" y="17" width="6" height="4" rx="1.5" fill="currentColor"/>',
  spiral: '<path d="M12 3c4 2-4 3 0 5s-4 3 0 5-4 3 0 5" stroke="currentColor" stroke-width="1.8" fill="none"/>',
  bur: '<circle cx="12" cy="6" r="3.5" fill="currentColor"/><path d="M12 9v12" stroke="currentColor" stroke-width="2"/>',
  syringe: '<rect x="9" y="4" width="6" height="12" rx="2" fill="currentColor" opacity=".4"/><path d="M12 16v5M10 4h4" stroke="currentColor" stroke-width="2"/>',
  bottle: '<path d="M10 3h4v3l2 3v11H8V9l2-3z" fill="currentColor" opacity=".45"/><path d="M10 3h4" stroke="currentColor" stroke-width="2"/>',
  sparkle: '<path d="M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" fill="currentColor"/>',
  stapler: '<path d="M4 14c0-4 4-6 9-6s7 2 7 5v1H4z" fill="currentColor" opacity=".45"/><path d="M8 16v3h8v-3" stroke="currentColor" stroke-width="2" fill="none"/>'
};
const ico = g => '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[g] || '') + '</svg>';

/* ---------- nạp dữ liệu ---------- */
async function load() {
  D = await window.KQ_DATA(kb => { $('#hUpd').textContent = 'Đang tải dữ liệu… ' + kb + ' KB'; });
  GR = D.groups;
  R = D.rows.map(a => { const d = a[0], ym = Math.floor(d / 100), y = Math.floor(ym / 100), m = ym % 100; const h = D.hosps[a[8]];
    return { d, ym, fy: (m >= 9 ? y : y - 1) - 1958, gi: a[1], g: GR[a[1]].id, sp: GR[a[1]].sp, t: D.types[a[2]], b: D.brands[a[3]], mani: a[4], q: a[5], p: a[6], v: a[7],
      h: a[8], qy: a[13] > 12 ? a[5] * 12 / a[13] : a[5], dur: a[13], hn: title(h[1]), prov: D.provs[h[2]] || '', reg: h[3] || '', ht: h[4], wi: a[9], w: a[9] >= 0 ? D.wins[a[9]] : 'Chưa rõ nhà thầu', wnpp: a[9] >= 0 ? D.winNpp[a[9]] : 0, ki: a[10], k: D.pkgs[a[10]], src: a[11], npp: a[12], nm: D.names[a[14]], mmh: GR[a[1]].mmh }; }).filter(r => r.d);
  ANCHOR = Math.max(...R.map(r => r.d));
  try { const t = window.VN_TOPO; GEO = topo(t, 'new'); } catch (e) { GEO = null; }
  home(); route();
}

/* ---------- lọc ---------- */
const anchorMinus = (y) => { const a = String(ANCHOR); return +(String(+a.slice(0, 4) - y) + a.slice(4)); };
function inPer(r, per, prev) {
  if (per === '12m') return prev ? r.d > anchorMinus(2) && r.d <= anchorMinus(1) : r.d > anchorMinus(1);
  if (per === 'all') return !prev;
  const fy = +per.slice(2); return r.fy === (prev ? fy - 1 : fy);
}
const perLabel = () => (PERS.find(p => p[0] === ST.per) || [, ''])[1];
const grp = () => GR.find(g => g.id === ST.g);
function typeOk(r) {
  const g = grp(); if (!g) return true;
  if (g.dims) { const [m, s] = r.t.split(' · '); return (!ST.mat || m === ST.mat) && (!ST.size || s === ST.size); }
  return !ST.t || r.t === ST.t;
}
function rows(o = {}) {
  return R.filter(r => r.g === ST.g && (o.anyType || typeOk(r)) && (o.anyPer || inPer(r, ST.per, o.prev)) && (o.anyGeo || ((!ST.reg || r.reg === ST.reg) && (!ST.prov || r.prov === ST.prov))) && (!ST.ht || r.ht === ST.ht));
}
const Q = r => ST.meas === 'yr' ? r.qy : r.q, VV = r => ST.meas === 'yr' && r.q ? r.v * r.qy / r.q : r.v;
const sum = (a, f) => a.reduce((t, r) => t + (f ? f(r) : Q(r)), 0);
function priced(a) { let pq = 0, q = 0; for (const r of a) if (r.p > 0) { pq += r.p * r.q; q += r.q; } return q ? pq / q : 0; }
function byKey(a, key) { const m = new Map(); for (const r of a) { const k = key(r); let o = m.get(k); if (!o) m.set(k, o = { k, q: 0, v: 0, mq: 0, n: 0, pq: 0, pqq: 0, hs: new Set(), rows: [] }); o.q += Q(r); o.v += VV(r); o.n++; if (r.mani) o.mq += Q(r); if (r.p > 0) { o.pq += r.p * r.q; o.pqq += r.q; } o.hs.add(r.h); o.rows.push(r); } return [...m.values()]; }
const avgP = o => o.pqq ? o.pq / o.pqq : 0;

/* ---------- tooltip ---------- */
const TIPS = []; const tipEl = $('#tip');
const tipId = html => { TIPS.push(html); return TIPS.length - 1; };
document.addEventListener('pointermove', e => { const t = e.target.closest && e.target.closest('[data-ti]'); if (!t) { tipEl.hidden = true; return; }
  tipEl.innerHTML = TIPS[+t.dataset.ti] || ''; tipEl.hidden = false; const w = tipEl.offsetWidth, h = tipEl.offsetHeight;
  tipEl.style.left = Math.min(innerWidth - w - 8, e.clientX + 14) + 'px'; tipEl.style.top = Math.max(8, e.clientY - h - 12) + 'px'; });
document.addEventListener('pointerleave', () => tipEl.hidden = true);

/* ---------- trang mở đầu ---------- */
function home() {
  const a12 = R.filter(r => r.d > anchorMinus(1));
  $('#hUpd').innerHTML = '<i></i>Cập nhật đến ' + dmy(ANCHOR) + ' · ' + N(R.length) + ' dòng trúng thầu';
  for (const [sp, el] of [['mat', '#kMat'], ['rang', '#kRang'], ['ngoai', '#kNgoai']]) {
    const a = a12.filter(r => r.sp === sp && r.mmh), v = sum(a, r => r.v), mv = sum(a.filter(r => r.mani), r => r.v), hs = new Set(a.map(r => r.h)).size;
    const brands = new Set(a.filter(r => r.b !== 'Chưa rõ hãng').map(r => r.b)).size;
    $(el).innerHTML = `<div><dt>Nhóm hàng MMH · 12 tháng</dt><dd>${VND(v)}<small>đ</small></dd></div><div><dt>MANI theo giá trị</dt><dd class="gold">${P1(PCT(mv, v))}</dd></div>` +
      (sp === 'ngoai' ? '' : `<div><dt>Bệnh viện có kết quả</dt><dd>${N(hs)}</dd></div><div><dt>Hãng trúng thầu</dt><dd>${N(brands)}</dd></div>`);
  }
  const seen = new Set(), last = R.slice().sort((x, y) => y.d - x.d || y.q - x.q).filter(r => !seen.has(r.k + r.g) && seen.add(r.k + r.g)).slice(0, 7);
  $('#feed').innerHTML = last.map(r => `<li><span class="d">${dmy(r.d).slice(0, 5)}</span><span class="h">${esc(r.hn)}</span><span>${esc(r.nm)} · <span class="${r.mani ? 'm' : ''}">${esc(r.b)}</span></span><span class="q">${N(r.q)} ${esc(GR[r.gi].unit)}</span></li>`).join('');
  $('#hNote').textContent = 'Bản xem trước · dữ liệu chụp từ kho Thị trường thầu · MMH ngày ' + D.built.slice(8, 10) + '/' + D.built.slice(5, 7) + '/' + D.built.slice(0, 4) + ' (kết quả muasamcong). Thị phần tính theo số lượng trong kênh thầu công lập.';
  document.querySelectorAll('.case').forEach(c => {
    c.addEventListener('click', () => go(c.dataset.sp));
    c.addEventListener('pointermove', e => { if (matchMedia('(prefers-reduced-motion:reduce)').matches || e.pointerType !== 'mouse') return; const b = c.getBoundingClientRect();
      c.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 10 + 'deg'); c.style.setProperty('--rx', -((e.clientY - b.top) / b.height - .5) * 8 + 'deg'); });
    c.addEventListener('pointerleave', () => { c.style.setProperty('--rx', '0deg'); c.style.setProperty('--ry', '0deg'); });
  });
  window.KQ_HOME && KQ_HOME();
}

/* ---------- điều hướng ---------- */
function go(sp, gid) {
  ST.sp = sp; const gs = GR.filter(g => g.sp === sp);
  const a12 = R.filter(r => r.sp === sp && r.d > anchorMinus(1));
  if (ST.view && ST.view !== 'sp') ST.q = '';
  ST.view = 'sp'; ST.g = gid && gs.some(g => g.id === gid) ? gid : gs.filter(g => g.mmh).sort((x, y) => sum(a12.filter(r => r.g === y.id), r => r.v) - sum(a12.filter(r => r.g === x.id), r => r.v))[0].id;
  ST.t = ST.mat = ST.size = ST.prov = ST.ps = ST.h2h = ''; ST.page = 0;
  const h = sp + '-' + ST.g.toLowerCase(); if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  $('#home').hidden = true; $('#app').hidden = false; scrollTo(0, 0); render();
}
function route() {
  const h = location.hash.slice(1); if (!h || h === 'home') { $('#home').hidden = false; $('#app').hidden = true; return; }
  const [sp, ...g] = h.split('-'); if (!['mat', 'rang', 'ngoai'].includes(sp)) return;
  if (g[0] === 'v' && window.KQV && KQV[g[1]]) { goView(sp, g[1]); return; }
  go(sp, g.join('-').toUpperCase() || '');
}
addEventListener('hashchange', route);
function goView(sp, v) {
  if (ST.view !== v) ST.q = '';
  ST.sp = sp; ST.view = v; ST.page = 0; const h = sp + '-v-' + v; if (location.hash.slice(1) !== h) history.replaceState(null, '', '#' + h);
  $('#home').hidden = true; $('#app').hidden = false; scrollTo(0, 0); render();
}
window.goView = goView; window.go = go;
$('#goHome').onclick = () => { history.replaceState(null, '', '#home'); $('#app').hidden = true; $('#home').hidden = false; scrollTo(0, 0); };

/* ---------- khung ứng dụng ---------- */
function render() {
  TIPS.length = 0; while (OBS.length) OBS.pop().disconnect(); const g = grp();
  $('#barUpd').innerHTML = '<i></i>Cập nhật đến ' + dmy(ANCHOR);
  $('#spSw').innerHTML = [['mat', 'Nhãn khoa'], ['rang', 'Nha khoa'], ['ngoai', 'Ngoại khoa']].map(([k, n]) => `<button aria-pressed="${k === ST.sp}" data-sp="${k}">${n}</button>`).join('');
  $('#spSw').querySelectorAll('button').forEach(b => b.onclick = () => ST.view && ST.view !== 'sp' ? goView(b.dataset.sp, ST.view) : go(b.dataset.sp));
  window.KQV_NAV && KQV_NAV();
  if (ST.view && ST.view !== 'sp') { document.body.dataset.view = ST.view; window.KQV[ST.view](); foot(); return; }
  document.body.dataset.view = 'sp';
  const gs = GR.filter(x => x.sp === ST.sp), gb = x => { const a = R.filter(r => r.g === x.id && inPer(r, ST.per)); return `<button aria-pressed="${x.id === ST.g}" data-g="${x.id}">${ico(x.glyph)}<span>${esc(x.short)} <span class="n">${K(sum(a))} ${esc(x.unit)}</span></span></button>`; };
  const gm = gs.filter(x => x.mmh), gr = gs.filter(x => !x.mmh);
  $('#grail').innerHTML = gm.map(gb).join('') + (gr.length ? `<span class="gsep">Nhóm liên quan</span>` + gr.map(gb).join('') : '');
  $('#grail').querySelectorAll('button').forEach(b => b.onclick = () => go(ST.sp, b.dataset.g));
  $('#gTitle').textContent = g.name;
  $('#gSub').textContent = perLabel() + ' · đơn vị: ' + g.unit + ' · kết quả trúng thầu muasamcong, mọi hãng' + (g.mmh ? '' : ' · nhóm liên quan (MMH không phân phối)');
  const opt = (id, lb, list, val) => `<label>${lb}<select id="${id}">${list.map(([k, n]) => `<option value="${esc(k)}"${k === val ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  const hts = [...new Set(R.filter(r => r.g === ST.g).map(r => r.ht))].sort();
  $('#flt').innerHTML = opt('fPer', 'Kỳ', PERS, ST.per) + opt('fReg', 'Miền', [['', 'Cả nước'], ['Miền Bắc', 'Miền Bắc'], ['Miền Trung', 'Miền Trung'], ['Miền Nam', 'Miền Nam']], ST.reg) +
    opt('fHt', 'Loại cơ sở', [['', 'Mọi cơ sở']].concat(hts.map(x => [x, x])), ST.ht) +
    opt('fMe', 'Tính số lượng', [['aw', 'Theo kết quả trúng thầu'], ['yr', 'Quy về 1 năm theo thời gian HĐ']], ST.meas);
  $('#fPer').onchange = e => { ST.per = e.target.value; render(); };
  $('#fReg').onchange = e => { ST.reg = e.target.value; ST.prov = ''; render(); };
  $('#fHt').onchange = e => { ST.ht = e.target.value; render(); };
  $('#fMe').onchange = e => { ST.meas = e.target.value; render(); };
  typesBar(g);
  const ch = [];
  if (ST.prov) ch.push(['prov', 'Tỉnh: ' + ST.prov]);
  $('#chips').innerHTML = ch.map(([k, n]) => `<span class="chip">${esc(n)}<button data-x="${k}" aria-label="Bỏ lọc">×</button></span>`).join('');
  $('#chips').querySelectorAll('button').forEach(b => b.onclick = () => { ST[b.dataset.x] = ''; render(); });
  kpis(g);
  if (!g.mmh && ST.tab === 'mani') ST.tab = 'tong';
  $('#tabs').innerHTML = TABS.filter(([k]) => g.mmh || k !== 'mani').map(([k, n]) => `<button role="tab" aria-selected="${k === ST.tab}" data-t="${k}">${n}</button>`).join('');
  $('#tabs').querySelectorAll('button').forEach(b => b.onclick = () => { ST.tab = b.dataset.t; ST.page = 0; render(); });
  ({ tong: vTong, cau: vCau, thi: vThi, gia: vGia, mani: vMani, dong: vDong })[ST.tab](g);
  foot();
}
function typesBar(g) {
  const a = R.filter(r => r.g === ST.g && inPer(r, ST.per));
  const chips = (lb, key, list) => `<div class="row"><span class="lb">${lb}</span><button class="tchip" aria-pressed="${!ST[key]}" data-k="${key}" data-v="">Tất cả</button>` +
    list.map(([v, q]) => `<button class="tchip" aria-pressed="${ST[key] === v}" data-k="${key}" data-v="${esc(v)}">${esc(v)}<span class="n">${K(q)}</span></button>`).join('') + '</div>';
  let html;
  if (g.dims) {
    const mats = byKey(a, r => r.t.split(' · ')[0]).sort((x, y) => y.q - x.q).map(o => [o.k, o.q]);
    const sizes = byKey(a.filter(r => !ST.mat || r.t.startsWith(ST.mat + ' ·')), r => r.t.split(' · ')[1]).sort((x, y) => sz(x.k) - sz(y.k)).map(o => [o.k, o.q]);
    html = chips('Chất liệu', 'mat', mats) + chips('Cỡ chỉ', 'size', sizes);
  } else {
    const ts = byKey(a, r => r.t).sort((x, y) => y.q - x.q).map(o => [o.k, o.q]);
    html = ts.length > 1 ? chips('Loại', 't', ts) : '';
  }
  $('#types').innerHTML = html;
  $('#types').querySelectorAll('.tchip').forEach(b => b.onclick = () => { ST[b.dataset.k] = b.dataset.v; if (b.dataset.k === 'mat') ST.size = ''; ST.ps = ''; render(); });
}
const sz = s => { const m = /^(\d+)-0/.exec(s || ''); return m ? +m[1] : 99; };
function kpis(g) {
  const a = rows(), b = ST.per === 'all' ? [] : rows({ prev: true });
  const q = sum(a), qp = sum(b), v = sum(a, VV), mq = sum(a.filter(r => r.mani)), mqp = sum(b.filter(r => r.mani));
  const share = PCT(mq, q), shareP = PCT(mqp, qp);
  const comp = a.filter(r => !r.mani), pm = priced(a.filter(r => r.mani)), pc = priced(comp);
  const brands = new Set(a.filter(r => r.b !== 'Chưa rõ hãng').map(r => r.b)).size;
  const dl = (x, y, pt) => { if (!y) return ''; const d = pt ? x - y : PCT(x - y, y); const s = (d >= 0 ? '+' : '−') + (pt ? Math.abs(d).toFixed(1).replace('.', ',') + ' điểm' : P0(Math.abs(d))); return `<span class="${d >= 0 ? 'up' : 'dn'}">${s}</span> so với kỳ trước`; };
  const sameType = !g.dims ? !!ST.t : !!(ST.mat && ST.size);
  $('#kpis').innerHTML = [
    `<div class="kpi"><div class="l">${ST.meas === 'yr' ? 'Nhu cầu quy về 1 năm' : 'Nhu cầu trúng thầu'}</div><div class="v">${N(q)}<small>${esc(g.unit)}</small></div><div class="s">${dl(q, qp)}</div></div>`,
    `<div class="kpi"><div class="l">Giá trị trúng thầu</div><div class="v">${VND(v)}<small>đ</small></div><div class="s">${N(new Set(a.map(r => r.k)).size)} gói · ${N(new Set(a.map(r => r.h)).size)} cơ sở</div></div>`,
    g.mmh ? `<div class="kpi m"><div class="l">Thị phần MANI (số lượng)</div><div class="v">${P1(share)}</div><div class="s">${b.length ? dl(share, shareP, 1) : N(mq) + ' ' + esc(g.unit)}</div></div>`
      : (() => { const ld = byKey(a.filter(r => r.b !== 'Chưa rõ hãng'), r => r.b).sort((x, y) => y.q - x.q)[0]; return `<div class="kpi"><div class="l">Hãng dẫn đầu (số lượng)</div><div class="v sm">${ld ? esc(ld.k) : '—'}</div><div class="s">${ld ? P1(PCT(ld.q, q)) + ' số lượng' : ''}</div></div>`; })(),
    `<div class="kpi"><div class="l">${sameType ? 'Giá TB MANI / đối thủ' : 'Giá TB mỗi ' + esc(g.unit)}</div><div class="v">${sameType && pm ? K(pm) + ' <small>/ ' + K(pc) + '</small>' : K(priced(a)) + '<small>đ</small>'}</div><div class="s">${sameType && pm && pc ? 'MANI ' + (pm >= pc ? 'cao hơn ' : 'thấp hơn ') + P0(Math.abs(PCT(pm - pc, pc))) : 'trung bình theo số lượng, mọi loại'}</div></div>`,
    `<div class="kpi"><div class="l">Hãng trúng thầu</div><div class="v">${N(brands)}</div><div class="s">${P0(PCT(sum(a.filter(r => r.b === 'Chưa rõ hãng')), q))} số lượng chưa rõ hãng</div></div>`
  ].join('');
}

/* ---------- biểu đồ chung ---------- */
const OBS = [];
function onSize(el, draw) { const ro = new ResizeObserver(() => { if (!el.isConnected || el.clientWidth < 40 || el.clientHeight < 40) return; draw(el.clientWidth, el.clientHeight); }); ro.observe(el); OBS.push(ro); }
function niceTicks(max, n = 4) { if (max <= 0) return [0]; const raw = max / n, p = Math.pow(10, Math.floor(Math.log10(raw))), m = raw / p, st = (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * p; const t = []; for (let v = 0; v <= max + st * .001; v += st) t.push(v); if (t[t.length - 1] < max) t.push(t[t.length - 1] + st); return t; }
const months = (from, to) => { const o = []; let y = Math.floor(from / 100), m = from % 100; while (y * 100 + m <= to) { o.push(y * 100 + m); m++; if (m > 12) { m = 1; y++; } } return o; };
const colP = (x, y0, y1, w, rt) => { if (y0 - y1 < 1) y1 = y0 - 1; const r = rt ? Math.min(4, w / 2, y0 - y1) : 0; return `M${x} ${y0}V${y1 + r}${r ? `Q${x} ${y1} ${x + r} ${y1}` : ''}H${x + w - r}${r ? `Q${x + w} ${y1} ${x + w} ${y1 + r}` : ''}V${y0}Z`; };
const ymAdd = (ym, k) => { let y = Math.floor(ym / 100), m = ym % 100 + k; while (m > 12) { m -= 12; y++; } while (m < 1) { m += 12; y--; } return y * 100 + m; };
function perMonths() { const am = Math.floor(ANCHOR / 100);
  if (ST.per === '12m') return [ymAdd(am, -11), ST.meas === 'yr' ? ymAdd(am, 6) : am];
  if (ST.per === 'all') return [202301, ST.meas === 'yr' ? ymAdd(am, 6) : am];
  const fy = +ST.per.slice(2) + 1957; return [fy * 100 + 9, (fy + 1) * 100 + 8]; }
function monthChart(el, a, unit) {
  const am = Math.floor(ANCHOR / 100), [m0, m1] = perMonths(), spread = ST.meas === 'yr';
  const ms = a.length || spread ? months(spread ? m0 : Math.max(m0, Math.min(...a.map(r => r.ym))), spread ? m1 : Math.min(m1, am)) : [];
  const by = new Map(ms.map(m => [m, { t: 0, m: 0 }]));
  if (spread) { for (const r of rows({ anyPer: true })) { const dur = r.dur > 0 ? Math.round(r.dur) : 12, per = r.q / dur; for (let i = 1; i <= dur; i++) { const o = by.get(ymAdd(r.ym, i)); if (o) { o.t += per; if (r.mani) o.m += per; } } } }
  else for (const r of a) { const o = by.get(r.ym); if (o) { o.t += r.q; if (r.mani) o.m += r.q; } }
  const gap = /CHI/.test(ST.g) ? 202405 : 0;
  onSize(el, (W, H) => {
    if (!ms.length) { el.innerHTML = '<div class="empty">Không có kết quả trong kỳ này.</div>'; return; }
    const L = W < 520 ? 34 : 46, B = 24, T = 10, max = Math.max(...[...by.values()].map(o => o.t)), tk = niceTicks(max), top = tk[tk.length - 1] || 1;
    const bw = (W - L - 4) / ms.length, bar = Math.min(24, Math.max(2, bw - 3)), y = v => T + (H - T - B) * (1 - v / top);
    let s = `<svg viewBox="0 0 ${W} ${H}">`;
    s += tk.map(v => `<line x1="${L}" x2="${W}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${K(v)}</text>`).join('');
    ms.forEach((m, i) => { const o = by.get(m), x = L + i * bw + (bw - bar) / 2; const yt = y(o.t), ym = y(o.m);
      if ((gap && m < gap) || m > am) s += `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" fill="var(--soft)"/>`;
      if (o.t > 0) { const oth = o.t - o.m, y0 = y(0);
        if (o.m > 0) s += `<path d="${colP(x, y0, ym, bar, !oth)}" fill="var(--mani)"/>`;
        if (oth > 0) s += `<path d="${colP(x, o.m ? ym - 2 : y0, yt, bar, true)}" fill="var(--steel)"/>`; }
      s += `<rect x="${L + i * bw}" y="${T}" width="${bw}" height="${H - T - B}" fill="transparent" data-ti="${tipId(`<b>${String(m).slice(4)}/${String(m).slice(0, 4)}</b><br>${N(o.t)} ${esc(unit)} · MANI ${N(o.m)} (${P0(PCT(o.m, o.t))})`)}"/>`;
      const step = Math.ceil(ms.length / (W < 520 ? 5 : 10)); if (i % step === 0) s += `<text x="${L + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${String(m).slice(4)}/${String(m).slice(2, 4)}</text>`; });
    s += `<line x1="${L}" x2="${W}" y1="${y(0)}" y2="${y(0)}" stroke="var(--steel2)"/>`;
    if (gap && ms[0] < gap) s += `<text x="${L + 6}" y="${T + 14}" class="lbl">Thiếu dữ liệu trước 05/2024</text>`;
    const fi = ms.findIndex(m => m > am); if (fi > 0) s += `<text x="${L + fi * bw + 4}" y="${T + 14}" class="lbl">Hợp đồng đang chạy →</text>`;
    el.innerHTML = s + '</svg>';
  });
}
function brandRows(a, n = 8, total) {
  const bs = byKey(a, r => r.b).sort((x, y) => y.q - x.q); total = total || sum(a);
  let top = bs.slice(0, n); const mani = bs.find(o => o.k === 'MANI'); if (mani && !top.includes(mani)) top = top.slice(0, n - 1).concat(mani);
  const rest = bs.filter(o => !top.includes(o)), rq = sum(rest, o => o.q), max = Math.max(...top.map(o => o.q), rq, 1);
  const line = (nm, q, mn, extra) => `<div class="br${mn ? ' mn' : ''}" data-ti="${tipId(`<b>${esc(nm)}</b><br>${N(q)} · ${P1(PCT(q, total))}${extra || ''}`)}"><span class="nm">${esc(nm)}</span><span class="tr"><b style="width:${PCT(q, max)}%"></b></span><span class="pc">${P1(PCT(q, total))}</span><span class="qq">${K(q)}</span></div>`;
  return '<div class="rows">' + top.map(o => line(o.k, o.q, o.k === 'MANI', `<br>${N(o.hs.size)} cơ sở · giá TB ${K(avgP(o))} đ`)).join('') + (rq ? line(rest.length + ' hãng khác', rq, false) : '') + '</div>';
}

/* ---------- Tổng quan ---------- */
function vTong(g) {
  const a = rows(), q = sum(a), mq = sum(a.filter(r => r.mani)), unit = g.unit;
  const ts = byKey(rows({ anyType: true }), r => g.dims ? r.t.split(' · ')[0] : r.t).sort((x, y) => y.q - x.q);
  const tq = sum(ts, o => o.q), tmax = Math.max(...ts.map(o => o.q), 1);
  $('#view').innerHTML = `<div class="grid2"><section class="pan"><h2 id="tT"></h2><p class="sub">${ST.meas === 'yr' ? 'Số lượng mỗi gói chia đều theo thời gian thực hiện hợp đồng (chưa rõ ⇒ 12 tháng), từ tháng sau ngày có kết quả. Vùng nhạt = tháng tới.' : 'Số lượng trúng thầu mỗi tháng theo ngày phê duyệt kết quả. Một gói nhiều năm hiện thành 1 cột cao — chọn "Quy về 1 năm" để xem nhu cầu đang chạy.'}</p>
    ${g.mmh ? '<div class="lg"><span><i style="background:var(--mani)"></i>MANI</span><span><i style="background:var(--steel)"></i>Hãng khác</span></div>' : ''}<div class="fig" id="fM"></div></section>
    <section class="pan"><h2>Ai đang trúng thầu</h2><p class="sub">Thị phần theo số lượng, ${esc(perLabel().toLowerCase())}.</p>${brandRows(a)}</section></div>
    <section class="pan"><h2>Nhận định nhanh</h2><div class="ins" id="ins"></div></section>
    <section class="pan"><h2>${g.dims ? 'Theo chất liệu' : 'Theo loại sản phẩm'}</h2><p class="sub">Thanh = số lượng${g.mmh ? '; phần vàng = MANI' : ''}.</p><div class="rows">${ts.map(o => `<div class="br" data-ti="${tipId(`<b>${esc(o.k)}</b><br>${N(o.q)} ${esc(unit)}${g.mmh ? ' · MANI ' + P1(PCT(o.mq, o.q)) : ''}<br>giá TB ${K(avgP(o))} đ`)}"><span class="nm">${esc(o.k)}</span><span class="tr" style="position:relative"><b style="width:${PCT(o.q, tmax)}%"></b><b style="position:absolute;left:0;top:0;width:${PCT(o.mq, tmax)}%;background:var(--mani);border-radius:0"></b></span><span class="pc">${P0(PCT(o.q, tq))}</span><span class="qq">${g.mmh ? 'MANI ' + P0(PCT(o.mq, o.q)) : ''}</span></div>`).join('')}</div></section>`;
  $('#tT').textContent = 'Nhu cầu ' + perLabel().toLowerCase() + ': ' + N(q) + ' ' + unit + (q && g.mmh ? ', MANI ' + P0(PCT(mq, q)) : '');
  monthChart($('#fM'), a, unit);
  $('#ins').innerHTML = insights(g, a).map(([k, t]) => `<p class="${k ? 'k' : ''}">${t}</p>`).join('');
}
function insights(g, a) {
  const out = [], q = sum(a), unit = g.unit; if (!q) return [[0, 'Không có kết quả trong kỳ và phạm vi đang chọn.']];
  if (ST.per !== 'all') { const qp = sum(rows({ prev: true })); if (qp) { const d = PCT(q - qp, qp); out.push([0, `Nhu cầu ${d >= 0 ? 'tăng' : 'giảm'} <b>${P0(Math.abs(d))}</b> so với kỳ trước (${N(qp)} → ${N(q)} ${esc(unit)}).` + (/CHI/.test(ST.g) && ST.per === 'fy65' ? ' Lưu ý: dữ liệu chỉ khâu trước 05/2024 chưa đủ.' : '')]); } }
  const bs = byKey(a, r => r.b).filter(o => o.k !== 'Chưa rõ hãng').sort((x, y) => y.q - x.q), mi = bs.findIndex(o => o.k === 'MANI');
  if (!g.mmh) { if (bs[0]) out.push([1, `Dẫn đầu: <b>${esc(bs[0].k)}</b> ${P1(PCT(bs[0].q, q))} số lượng` + (bs[1] ? `, tiếp theo ${esc(bs[1].k)} ${P1(PCT(bs[1].q, q))}` : '') + '. Nhóm này MMH không phân phối — theo dõi để biết bệnh viện mua gì cùng hàng MMH.']); }
  else if (mi >= 0) out.push([1, `MANI chiếm <b>${P1(PCT(bs[mi].q, q))}</b> số lượng, đứng <b>thứ ${mi + 1}/${bs.length}</b> hãng.` + (mi > 0 ? ` Dẫn đầu: ${esc(bs[0].k)} ${P1(PCT(bs[0].q, q))}.` : ` Hãng kế tiếp: ${esc((bs[1] || {}).k || '—')} ${P1(PCT((bs[1] || {}).q || 0, q))}.`)]);
  else if (g.mmh) out.push([1, `MANI chưa có dòng trúng thầu trong phạm vi này. Dẫn đầu: ${esc((bs[0] || {}).k || '—')} ${P1(PCT((bs[0] || {}).q || 0, q))}.`]);
  // giá cùng loại: chỉ số giá MANI / đối thủ theo từng loại, trọng số = số lượng MANI
  const ts = byKey(a, r => r.t); let w = 0, s = 0; for (const o of ts) { const m = o.rows.filter(r => r.mani), c = o.rows.filter(r => !r.mani), pm = priced(m), pc = priced(c); if (pm && pc) { const mq = sum(m.filter(r => r.p > 0)); w += mq; s += mq * pm / pc; } }
  if (w) { const x = (s / w - 1) * 100; out.push([1, `So cùng loại sản phẩm, giá trúng của MANI ${x >= 0 ? 'cao hơn' : 'thấp hơn'} giá trung bình đối thủ khoảng <b>${P0(Math.abs(x))}</b>.`]); }
  const tt = ts.filter(o => !/chưa rõ/i.test(o.k)).sort((x, y) => y.q - x.q)[0]; if (tt) out.push([0, `Loại lớn nhất: <b>${esc(tt.k)}</b> — ${P0(PCT(tt.q, q))} nhu cầu` + (g.mmh ? `, MANI ${P0(PCT(tt.mq, tt.q))}` : '') + '.']);
  const rg = byKey(a, r => r.reg).filter(o => o.k && o.q > q * .1).sort((x, y) => PCT(x.mq, x.q) - PCT(y.mq, y.q)); if (g.mmh && rg.length > 1) out.push([0, `Thị phần MANI thấp nhất ở <b>${esc(rg[0].k)}</b> (${P0(PCT(rg[0].mq, rg[0].q))}), cao nhất ở ${esc(rg[rg.length - 1].k)} (${P0(PCT(rg[rg.length - 1].mq, rg[rg.length - 1].q))}).`]);
  const unk = sum(a.filter(r => /chưa rõ/i.test(r.t))); if (unk / q > .05) out.push([0, `${P0(PCT(unk, q))} số lượng chưa nhận ra loại chi tiết (tên hàng chỉ ghi chung) — sẽ đọc thêm cấu hình / HSMT.`]);
  return out;
}

/* ---------- Nhu cầu ---------- */
function topo(t, obj) { const [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
  const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
  const ring = r => { let pts = []; r.forEach((i, j) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; pts = pts.concat(j ? a.slice(1) : a); }); return pts; };
  return t.objects[obj].geometries.map(gm => ({ n: gm.properties.n, polys: gm.type === 'Polygon' ? [gm.arcs.map(ring)] : gm.type === 'MultiPolygon' ? gm.arcs.map(p => p.map(ring)) : [] })); }
function mapChart(el, a, unit) {
  const by = new Map(byKey(a, r => r.prov).map(o => [o.k, o]));
  const vals = [...by.values()].map(o => o.q).filter(v => v > 0).sort((x, y) => x - y), qt = k => vals[Math.floor((vals.length - 1) * k)] || 0, cuts = [.2, .4, .6, .8].map(qt);
  const col = v => !v ? 'var(--soft)' : 'var(--b' + (1 + cuts.filter(c => v > c).length) + ')';
  onSize(el, (W, H) => { if (!GEO) { el.innerHTML = '<div class="empty">Không tải được bản đồ.</div>'; return; }
    let x0 = 180, x1 = -180, y0 = 90, y1 = -90; for (const p of GEO) for (const pl of p.polys) for (const r of pl) for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const c = Math.cos(16 * Math.PI / 180), k = Math.min((W - 8) / ((x1 - x0) * c), (H - 8) / (y1 - y0)), ox = (W - (x1 - x0) * c * k) / 2, oy = (H - (y1 - y0) * k) / 2;
    const P = ([x, y]) => (ox + (x - x0) * c * k).toFixed(1) + ' ' + (oy + (y1 - y) * k).toFixed(1);
    let s = `<svg viewBox="0 0 ${W} ${H}">`, lab = [];
    for (const p of GEO) { const o = by.get(p.n), d = p.polys.map(pl => pl.map(r => 'M' + r.map(P).join('L') + 'Z').join('')).join('');
      s += `<path d="${d}" fill="${col(o && o.q)}" stroke="${ST.prov === p.n ? 'var(--ink)' : 'var(--bg)'}" stroke-width="${ST.prov === p.n ? 2 : .8}" data-p="${esc(p.n)}" style="cursor:pointer" data-ti="${tipId(`<b>${esc(p.n)}</b><br>` + (o ? `${N(o.q)} ${esc(unit)} · ${N(o.hs.size)} cơ sở<br>MANI ${P1(PCT(o.mq, o.q))}` : 'Chưa có kết quả trong kỳ'))}"/>`;
      if (o) { let big = null, bn = 0; for (const pl of p.polys) if (pl[0].length > bn) { bn = pl[0].length; big = pl[0]; } const cx = big.reduce((t, q) => t + q[0], 0) / bn, cy = big.reduce((t, q) => t + q[1], 0) / bn; lab.push([o.q, p.n, P([cx, cy]).split(' ')]); } }
    lab.sort((x, y) => y[0] - x[0]).slice(0, W < 520 ? 3 : 5).forEach(([v, n, [x, y]]) => { s += `<circle cx="${x}" cy="${y}" r="3" fill="var(--ink)"/><text x="${+x + 6}" y="${+y + 4}" class="lbl ink">${esc(n)} ${K(v)}</text>`; });
    el.innerHTML = s + '</svg>';
    el.querySelectorAll('path[data-p]').forEach(pth => pth.onclick = () => { ST.prov = ST.prov === pth.dataset.p ? '' : pth.dataset.p; render(); });
  });
  return `<div class="lg"><span><i style="background:var(--soft)"></i>Chưa có</span>${[1, 2, 3, 4, 5].map((i, j) => `<span><i style="background:var(--b${i})"></i>${j ? '> ' + K(cuts[j - 1]) : 'thấp nhất'}</span>`).join('')}</div>`;
}
function vCau(g) {
  const a = rows(), unit = g.unit, aGeo = rows({ anyGeo: true }).filter(r => !ST.reg || r.reg === ST.reg);
  const hts = byKey(a, r => r.ht).sort((x, y) => y.q - x.q), hmax = Math.max(...hts.map(o => o.q), 1), q = sum(a);
  const hs = byKey(a, r => r.h).sort((x, y) => y.q - x.q).slice(0, 25);
  const provs = byKey(aGeo, r => r.prov).filter(o => o.k).sort((x, y) => y.q - x.q).slice(0, 12), pmax = Math.max(...provs.map(o => o.q), 1);
  $('#view').innerHTML = `<div class="grid2"><section class="pan"><h2>Nhu cầu theo tỉnh</h2><p class="sub">Bấm một tỉnh để xem riêng tỉnh đó. Màu đậm = số lượng lớn.</p><div id="mLg"></div><div class="fig map" id="fMap"></div></section>
    <section class="pan"><h2>Tỉnh dẫn đầu</h2><p class="sub">${esc(ST.reg || 'Cả nước')} · số lượng${g.mmh ? ', phần vàng = MANI' : ''}.</p><div class="rows">${provs.map(o => `<div class="br" data-ti="${tipId(`<b>${esc(o.k)}</b><br>${N(o.q)} ${esc(unit)}${g.mmh ? ' · MANI ' + P1(PCT(o.mq, o.q)) : ''}`)}"><span class="nm">${esc(o.k)}</span><span class="tr" style="position:relative"><b style="width:${PCT(o.q, pmax)}%"></b><b style="position:absolute;left:0;top:0;width:${PCT(o.mq, pmax)}%;background:var(--mani);border-radius:0"></b></span><span class="pc">${K(o.q)}</span><span class="qq">${g.mmh ? 'MANI ' + P0(PCT(o.mq, o.q)) : ''}</span></div>`).join('')}</div>
    <h2 style="margin-top:18px">Theo loại cơ sở</h2><div class="rows" style="margin-top:8px">${hts.map(o => `<div class="br"><span class="nm">${esc(o.k)}</span><span class="tr" style="position:relative"><b style="width:${PCT(o.q, hmax)}%"></b><b style="position:absolute;left:0;top:0;width:${PCT(o.mq, hmax)}%;background:var(--mani);border-radius:0"></b></span><span class="pc">${P0(PCT(o.q, q))}</span><span class="qq">${g.mmh ? 'MANI ' + P0(PCT(o.mq, o.q)) : ''}</span></div>`).join('')}</div></section></div>
    <section class="pan"><h2>Cơ sở mua nhiều nhất</h2><p class="sub">${esc(perLabel())}. Hãng chính = hãng có số lượng lớn nhất ở cơ sở đó.</p><div class="tbl"><table class="stack"><thead><tr><th>Cơ sở</th><th>Tỉnh</th><th>Loại</th><th class="n">Số lượng</th><th class="n">MANI</th><th>Hãng chính</th><th class="n">Kết quả gần nhất</th></tr></thead><tbody>${hs.map(o => {
      const b = byKey(o.rows, r => r.b).sort((x, y) => y.q - x.q)[0], last = Math.max(...o.rows.map(r => r.d)), r0 = o.rows[0];
      return `<tr class="${o.mq > o.q / 2 ? 'mn' : ''}"><td>${esc(r0.hn)}</td><td>${esc(r0.prov)}</td><td>${esc(r0.ht)}</td><td class="n">${N(o.q)}</td><td class="n">${P0(PCT(o.mq, o.q))}</td><td>${esc(b.k)}</td><td class="n">${dmy(last)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
  $('#mLg').innerHTML = mapChart($('#fMap'), aGeo, unit);
}

/* ---------- Thị phần ---------- */
function vThi(g) {
  const a = rows(), q = sum(a), v = sum(a, VV);
  const bs = byKey(a, r => r.b).map(o => Object.assign(o, { p: avgP(o), sh: PCT(o.q, q), vs: PCT(o.v, v), nh: o.hs.size }));
  const { k: sk, d: sd } = ST.sort; bs.sort((x, y) => sd * ((x[sk] > y[sk]) - (x[sk] < y[sk])) || y.q - x.q);
  const fys = [...new Set(rows({ anyPer: true }).map(r => r.fy))].sort().slice(-4), all = rows({ anyPer: true });
  const fyT = Object.fromEntries(fys.map(f => [f, sum(all.filter(r => r.fy === f))]));
  const topB = byKey(all.filter(r => fys.includes(r.fy)), r => r.b).sort((x, y) => y.q - x.q).slice(0, 7).map(o => o.k); if (!topB.includes('MANI') && all.some(r => r.mani)) topB.push('MANI');
  const tsb = byKey(a, r => r.t).filter(o => o.q > 0).sort((x, y) => y.q - x.q), rg = byKey(a, r => r.reg).filter(o => o.k).sort((x, y) => y.q - x.q);
  const th = (k, n, cls) => `<th class="s ${cls || ''}" data-s="${k}">${n}${ST.sort.k === k ? (ST.sort.d < 0 ? ' ↓' : ' ↑') : ''}</th>`;
  $('#view').innerHTML = `<section class="pan"><h2>Thị phần các hãng</h2><p class="sub">${esc(perLabel())} · bấm tiêu đề cột để sắp xếp. Giá TB tính theo số lượng, chỉ dòng có giá hợp lệ.</p>
    <div class="tbl"><table class="stack"><thead><tr>${th('k', 'Hãng')}${th('q', 'Số lượng', 'n')}${th('sh', 'Thị phần SL', 'n')}${th('v', 'Giá trị (đ)', 'n')}${th('vs', 'Thị phần giá trị', 'n')}${th('p', 'Giá TB / ' + esc(g.unit), 'n')}${th('nh', 'Số cơ sở', 'n')}</tr></thead>
    <tbody>${bs.slice(0, 30).map(o => `<tr class="${o.k === 'MANI' ? 'mn' : ''}"><td>${esc(o.k)}</td><td class="n">${N(o.q)}</td><td class="n">${P1(o.sh)}</td><td class="n">${VND(o.v)}</td><td class="n">${P1(o.vs)}</td><td class="n">${o.p ? N(o.p) : '—'}</td><td class="n">${N(o.nh)}</td></tr>`).join('')}</tbody></table></div>${bs.length > 30 ? `<p class="note">+ ${bs.length - 30} hãng khác.</p>` : ''}</section>
    <div class="grid2 eq"><section class="pan"><h2>Thị phần theo năm tài chính</h2><p class="sub">Số lượng, mọi miền đang chọn. FY bắt đầu tháng 9.</p><div class="tbl"><table><thead><tr><th>Hãng</th>${fys.map(f => `<th class="n">FY${f}</th>`).join('')}</tr></thead><tbody>${topB.map(b => `<tr class="${b === 'MANI' ? 'mn' : ''}"><td>${esc(b)}</td>${fys.map(f => { const x = PCT(sum(all.filter(r => r.fy === f && r.b === b)), fyT[f]); return `<td class="n">${x ? P1(x) : '—'}</td>`; }).join('')}</tr>`).join('')}<tr><td style="color:var(--muted)">Tổng số lượng</td>${fys.map(f => `<td class="n" style="color:var(--muted)">${K(fyT[f])}</td>`).join('')}</tr></tbody></table></div>${/CHI/.test(ST.g) ? '<p class="note">Chỉ khâu: dữ liệu trước 05/2024 chưa đủ (bản xuất gốc chạm trần 30.000 dòng).</p>' : ''}</section>
    <section class="pan"><h2>MANI theo ${g.dims ? 'loại chỉ' : 'loại sản phẩm'}</h2><p class="sub">Thị phần MANI trong từng loại (số lượng).</p><div class="rows">${tsb.slice(0, 12).map(o => `<div class="br mn"><span class="nm">${esc(o.k)}</span><span class="tr"><b style="width:${PCT(o.mq, o.q)}%"></b></span><span class="pc">${P0(PCT(o.mq, o.q))}</span><span class="qq">${K(o.q)}</span></div>`).join('')}</div>
    <h2 style="margin-top:18px">MANI theo miền</h2><div class="rows" style="margin-top:8px">${rg.map(o => `<div class="br mn"><span class="nm">${esc(o.k)}</span><span class="tr"><b style="width:${PCT(o.mq, o.q)}%"></b></span><span class="pc">${P0(PCT(o.mq, o.q))}</span><span class="qq">${K(o.q)}</span></div>`).join('')}</div></section></div>`;
  $('#view').querySelectorAll('th[data-s]').forEach(t => t.onclick = () => { const k = t.dataset.s; ST.sort = { k, d: ST.sort.k === k ? -ST.sort.d : (k === 'k' ? 1 : -1) }; render(); });
}

/* ---------- Phân khúc giá ---------- */
function segOf(a) { const s = a.filter(r => r.p > 0).sort((x, y) => x.p - y.p), tot = sum(s); let c = 0, med = 0; for (const r of s) { c += r.q; if (c >= tot / 2) { med = r.p; break; } } return { med, lo: med * .8, hi: med * 1.25, s }; }
const segName = { lo: 'Thấp', mi: 'Trung bình', hi: 'Cao' };
const segK = (p, sg) => p < sg.lo ? 'lo' : p > sg.hi ? 'hi' : 'mi';
function pickType(g) {
  const a = rows({ anyType: true }).filter(r => r.p > 0 && !/chưa rõ/i.test(r.t));
  const ts = byKey(a, r => r.t).filter(o => o.n >= 3).sort((x, y) => y.q - x.q);
  let cur = g.dims ? (ST.mat && ST.size ? ST.mat + ' · ' + ST.size : '') : ST.t;
  if (!cur || !ts.some(o => o.k === cur)) cur = ST.ps && ts.some(o => o.k === ST.ps) ? ST.ps : (ts[0] || {}).k || '';
  return { ts, cur };
}
function vGia(g) {
  const { ts, cur } = pickType(g); ST.ps = cur;
  if (!cur) { $('#view').innerHTML = '<div class="empty">Chưa đủ dòng có giá để chia phân khúc trong kỳ này.</div>'; return; }
  const a = rows({ anyType: true, anyGeo: true }).filter(r => r.t === cur), sg = segOf(a), aa = a.filter(r => (!ST.reg || r.reg === ST.reg) && (!ST.prov || r.prov === ST.prov)), q = sum(aa.filter(r => r.p > 0));
  const segQ = { lo: 0, mi: 0, hi: 0 }; for (const r of aa) if (r.p > 0) segQ[segK(r.p, sg)] += r.q;
  const bs = byKey(aa.filter(r => r.p > 0), r => r.b).map(o => { const c = { lo: 0, mi: 0, hi: 0 }; o.rows.forEach(r => c[segK(r.p, sg)]++); const best = Object.entries(c).sort((x, y) => y[1] - x[1]); const p = avgP(o);
    return Object.assign(o, { p, seg: best[0][1] === (best[1] || [])[1] ? segK(p, sg) : best[0][0], mn: Math.min(...o.rows.map(r => r.p)), mx: Math.max(...o.rows.map(r => r.p)) }); }).sort((x, y) => y.q - x.q);
  const M = bs.find(o => o.k === 'MANI'), comp = aa.filter(r => !r.mani && r.p > 0), cq = sum(comp);
  const below = M ? PCT(sum(comp.filter(r => r.p < M.p)), cq) : 0, rank = M ? bs.slice().sort((x, y) => x.p - y.p).indexOf(M) + 1 : 0;
  $('#view').innerHTML = `<section class="pan"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end"><div><h2 id="gT"></h2><p class="sub">Giá trúng thầu mỗi ${esc(g.unit)} (đã gồm VAT). Giá giữa thị trường = mức mà 50% số lượng có giá thấp hơn: <b>${N(sg.med)} đ</b>. Thấp &lt; ${N(sg.lo)} ≤ Trung bình ≤ ${N(sg.hi)} &lt; Cao.</p></div>
    <label style="font-size:12.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px">Loại sản phẩm<select id="psSel">${ts.map(o => `<option${o.k === cur ? ' selected' : ''}>${esc(o.k)}</option>`).join('')}</select></label></div>
    <div class="seg">${['lo', 'mi', 'hi'].map(k => segQ[k] ? `<div class="${k}" style="flex:${segQ[k]}" data-ti="${tipId(`<b>Phân khúc ${segName[k]}</b><br>${N(segQ[k])} ${esc(g.unit)} · ${P1(PCT(segQ[k], q))}`)}">${PCT(segQ[k], q) > 9 ? segName[k] + ' ' + P0(PCT(segQ[k], q)) : ''}</div>` : '').join('')}</div>
    <div class="lg"><span><i style="background:var(--b3)"></i>Thấp</span><span><i style="background:var(--b4)"></i>Trung bình</span><span><i style="background:var(--b5)"></i>Cao</span><span>· tỷ trọng theo số lượng</span></div>
    <div class="lg" style="margin-top:12px"><span><i style="background:var(--mani);border-radius:50%"></i>Dòng MANI</span><span><i style="background:var(--steel);border-radius:50%"></i>Dòng hãng khác</span><span>· mỗi chấm 1 dòng trúng thầu, to = số lượng lớn</span></div><div class="fig" id="fS" style="min-height:220px"></div></section>
    <div class="grid2"><section class="pan"><h2>Vị trí giá từng hãng</h2><p class="sub">Phân khúc của hãng = phân khúc có nhiều dòng trúng nhất.</p><div class="tbl"><table class="stack"><thead><tr><th>Hãng</th><th class="n">Giá TB</th><th class="n">Thấp nhất – cao nhất</th><th>Phân khúc</th><th class="n">Thị phần</th></tr></thead><tbody>${bs.slice(0, 16).map(o => `<tr class="${o.k === 'MANI' ? 'mn' : ''}"><td>${esc(o.k)}</td><td class="n">${N(o.p)}</td><td class="n">${K(o.mn)} – ${K(o.mx)}</td><td><span class="tag ${o.seg}">${segName[o.seg]}</span></td><td class="n">${P1(PCT(o.q, q))}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="pan"><h2>MANI ở phân khúc nào</h2>${M ? `<div class="ins" style="grid-template-columns:1fr"><p class="k">Giá TB MANI <b>${N(M.p)} đ</b> — phân khúc <b>${segName[segK(M.p, sg)]}</b> (${M.p >= sg.med ? 'cao hơn' : 'thấp hơn'} giá giữa thị trường ${P0(Math.abs(PCT(M.p - sg.med, sg.med)))}).</p>
      <p><b>${P0(below)}</b> số lượng của đối thủ có giá thấp hơn MANI. MANI xếp <b>thứ ${rank}/${bs.length}</b> về giá (1 = rẻ nhất).</p><p>Thị phần MANI trong loại này: <b>${P1(PCT(M.q, q))}</b> · ${N(M.hs.size)} cơ sở.</p></div>` : '<div class="empty">MANI chưa có dòng trúng thầu có giá cho loại này.</div>'}</section></div>`;
  $('#gT').textContent = cur + ': ' + (M ? 'MANI ở phân khúc ' + segName[segK(M.p, sg)].toLowerCase() : 'phân khúc giá thị trường');
  $('#psSel').onchange = e => { ST.ps = e.target.value; if (g.dims) { const [m, s] = ST.ps.split(' · '); ST.mat = m; ST.size = s; } else ST.t = ST.ps; render(); };
  strip($('#fS'), aa.filter(r => r.p > 0), sg, g.unit);
}
function strip(el, a, sg, unit) {
  onSize(el, (W, H) => {
    if (!a.length) { el.innerHTML = ''; return; }
    const ps = a.map(r => r.p), lo = Math.min(...ps) * .92, hi = Math.max(...ps) * 1.08, L = 8, Rr = 8, B = 26, lx = v => L + (W - L - Rr) * (Math.log(v) - Math.log(lo)) / (Math.log(hi) - Math.log(lo));
    const qmax = Math.max(...a.map(r => r.q)), rad = q => 3 + 9 * Math.sqrt(q / qmax);
    let s = `<svg viewBox="0 0 ${W} ${H}">`;
    const bands = [['lo', lo, sg.lo], ['mi', sg.lo, sg.hi], ['hi', sg.hi, hi]];
    for (const [k, x0, x1] of bands) { const a0 = lx(Math.max(lo, x0)), a1 = lx(Math.min(hi, x1)); if (a1 > a0) s += `<rect x="${a0}" y="0" width="${a1 - a0}" height="${H - B}" fill="var(--b${k === 'lo' ? 1 : k === 'mi' ? 1 : 1})" opacity="${k === 'mi' ? .35 : .7}"/><text x="${a0 + 6}" y="16" class="lbl">${segName[k]}</text>`; }
    s += `<line x1="${lx(sg.med)}" x2="${lx(sg.med)}" y1="20" y2="${H - B}" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 4"/><text x="${lx(sg.med) + 5}" y="${H - B - 6}" class="lbl">Giá giữa ${K(sg.med)}</text>`;
    const tk = []; for (let e = Math.floor(Math.log10(lo)); e <= Math.ceil(Math.log10(hi)); e++) for (const m of [1, 2, 5]) { const v = m * 10 ** e; if (v >= lo && v <= hi) tk.push(v); }
    tk.forEach(v => { s += `<line x1="${lx(v)}" x2="${lx(v)}" y1="${H - B}" y2="${H - B + 4}" stroke="var(--steel2)"/><text x="${lx(v)}" y="${H - 6}" text-anchor="middle">${K(v)}</text>`; });
    s += `<line x1="${L}" x2="${W - Rr}" y1="${H - B}" y2="${H - B}" stroke="var(--steel2)"/>`;
    let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const ord = a.slice().sort((x, y) => x.mani - y.mani);
    for (const r of ord) { const cy = 30 + rnd() * (H - B - 44);
      s += `<circle cx="${lx(r.p)}" cy="${cy}" r="${rad(r.q)}" fill="${r.mani ? 'var(--mani)' : 'var(--steel)'}" fill-opacity="${r.mani ? .95 : .45}" stroke="var(--bg)" stroke-width="${r.mani ? 2 : 1}" data-ti="${tipId(`<b>${esc(r.b)}</b> · ${N(r.p)} đ / ${esc(unit)}<br>${N(r.q)} ${esc(unit)} · ${esc(r.hn)}<br>${dmy(r.d)} · ${esc(r.nm)}`)}"/>`; }
    el.innerHTML = s + '</svg>';
  });
}

/* ---------- MANI so với đối thủ ---------- */
function vMani(g) {
  const all = rows({ anyType: true }), ts = byKey(all.filter(r => r.p > 0 && !/chưa rõ/i.test(r.t)), r => r.t).filter(o => o.n >= 3).sort((x, y) => y.q - x.q);
  const rowsT = ts.map(o => { const m = o.rows.filter(r => r.mani), c = o.rows.filter(r => !r.mani), pm = priced(m), pc = priced(c), cp = c.map(r => r.p).sort((x, y) => x - y);
    const cb = byKey(c, r => r.b).sort((x, y) => y.q - x.q)[0]; const bs = byKey(o.rows, r => r.b).map(b => avgP(b)).filter(Boolean).sort((x, y) => x - y);
    return { k: o.k, q: o.q, mq: sum(m), pm, pc, p10: cp[Math.floor(cp.length * .1)] || 0, p90: cp[Math.floor((cp.length - 1) * .9)] || 0, top: cb, rank: pm ? bs.findIndex(x => Math.abs(x - pm) < 1e-6) + 1 : 0, nb: bs.length }; });
  const comps = byKey(all.filter(r => !r.mani && r.b !== 'Chưa rõ hãng'), r => r.b).sort((x, y) => y.q - x.q).slice(0, 12);
  const h2 = ST.h2h && comps.some(o => o.k === ST.h2h) ? ST.h2h : (comps[0] || {}).k || '';
  const hh = ts.map(o => { const m = o.rows.filter(r => r.mani), c = o.rows.filter(r => r.b === h2); return { k: o.k, pm: priced(m), pc: priced(c), mq: sum(m), cq: sum(c), q: o.q, mh: new Set(m.map(r => r.h)).size, ch: new Set(c.map(r => r.h)).size }; }).filter(o => o.mq || o.cq);
  const lines = rowsT.filter(o => o.pm && o.pc);
  $('#view').innerHTML = `<section class="pan"><h2>Giá MANI so với giá trung bình đối thủ, từng loại</h2><p class="sub">Mỗi hàng 1 loại sản phẩm, thang giá riêng của loại đó. Dải xám = 10% – 90% giá đối thủ.</p>
    <div class="lg"><span><i style="background:var(--mani);border-radius:50%"></i>MANI</span><span><i style="background:var(--steel);border-radius:50%"></i>Giá TB đối thủ</span></div>
    ${lines.length ? lines.map(o => { const lo = Math.min(o.p10, o.pm, o.pc) * .9, hi = Math.max(o.p90, o.pm, o.pc) * 1.1, X = v => PCT(v - lo, hi - lo), d = PCT(o.pm - o.pc, o.pc);
      return `<div class="cmp" data-ti="${tipId(`<b>${esc(o.k)}</b><br>MANI ${N(o.pm)} đ · đối thủ TB ${N(o.pc)} đ<br>10–90%: ${N(o.p10)} – ${N(o.p90)} đ`)}"><span class="nm" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(o.k)}</span><span class="ax"><span class="rg" style="left:${X(o.p10)}%;width:${X(o.p90) - X(o.p10)}%"></span><span class="ln" style="left:${Math.min(X(o.pm), X(o.pc))}%;width:${Math.abs(X(o.pm) - X(o.pc))}%"></span><i style="left:${X(o.pc)}%;background:var(--steel)"></i><i style="left:${X(o.pm)}%;background:var(--mani)"></i></span><span class="pc" style="text-align:right;font-weight:600">${(d >= 0 ? '+' : '−') + P0(Math.abs(d))}</span></div>`; }).join('') : '<div class="empty">MANI chưa có dòng có giá ở các loại của nhóm này trong kỳ.</div>'}</section>
    <section class="pan"><h2>Bảng so sánh</h2><p class="sub">Giá mỗi ${esc(g.unit)}, trung bình theo số lượng. Hạng giá: 1 = rẻ nhất trong các hãng.</p><div class="tbl"><table class="stack"><thead><tr><th>Loại</th><th class="n">Giá MANI</th><th class="n">Giá TB đối thủ</th><th class="n">Chênh lệch</th><th class="n">Hạng giá</th><th class="n">Thị phần MANI</th><th>Đối thủ lớn nhất</th><th class="n">Nhu cầu</th></tr></thead><tbody>${rowsT.map(o => `<tr><td>${esc(o.k)}</td><td class="n">${o.pm ? N(o.pm) : '—'}</td><td class="n">${N(o.pc)}</td><td class="n">${o.pm && o.pc ? (o.pm >= o.pc ? '+' : '−') + P0(Math.abs(PCT(o.pm - o.pc, o.pc))) : '—'}</td><td class="n">${o.rank ? o.rank + '/' + o.nb : '—'}</td><td class="n">${P1(PCT(o.mq, o.q))}</td><td>${o.top ? esc(o.top.k) + ' · ' + P0(PCT(o.top.q, o.q)) : '—'}</td><td class="n">${K(o.q)}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="pan"><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-end"><div><h2>Đối đầu: MANI và ${esc(h2)}</h2><p class="sub">Cùng kỳ, cùng phạm vi đang chọn.</p></div><label style="font-size:12.5px;color:var(--muted);display:flex;flex-direction:column;gap:3px">Đối thủ<select id="h2Sel">${comps.map(o => `<option${o.k === h2 ? ' selected' : ''}>${esc(o.k)}</option>`).join('')}</select></label></div>
    <div class="tbl"><table class="stack"><thead><tr><th>Loại</th><th class="n">Giá MANI</th><th class="n">Giá ${esc(h2)}</th><th class="n">SL MANI</th><th class="n">SL ${esc(h2)}</th><th class="n">Cơ sở MANI</th><th class="n">Cơ sở ${esc(h2)}</th></tr></thead><tbody>${hh.map(o => `<tr><td>${esc(o.k)}</td><td class="n">${o.pm ? N(o.pm) : '—'}</td><td class="n">${o.pc ? N(o.pc) : '—'}</td><td class="n">${N(o.mq)}</td><td class="n">${N(o.cq)}</td><td class="n">${N(o.mh)}</td><td class="n">${N(o.ch)}</td></tr>`).join('')}</tbody></table></div></section>`;
  const sel = $('#h2Sel'); if (sel) sel.onchange = e => { ST.h2h = e.target.value; render(); };
}

/* ---------- Dòng trúng thầu ---------- */
function vDong(g) {
  const f = ST.q ? ST.q.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase() : '';
  const fo = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
  const a = rows().filter(r => !f || fo(r.nm + ' ' + r.hn + ' ' + r.b + ' ' + r.w + ' ' + r.k + ' ' + r.prov).includes(f)).sort((x, y) => y.d - x.d);
  const per = 50, pg = Math.min(ST.page, Math.max(0, Math.ceil(a.length / per) - 1)), sl = a.slice(pg * per, pg * per + per);
  const src = ['KQTT lịch sử', 'Bot tải', 'File NPP'];
  $('#view').innerHTML = `<section class="pan"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h2>${N(a.length)} dòng trúng thầu</h2><input class="srch" id="srch" type="search" placeholder="Tìm mặt hàng, cơ sở, hãng, nhà thầu, số TBMT" value="${esc(ST.q)}" aria-label="Tìm"></div>
    <div class="tbl" style="margin-top:10px"><table class="stack"><thead><tr><th>Ngày</th><th>Cơ sở</th><th>Mặt hàng</th><th>Loại</th><th>Hãng</th><th class="n">Số lượng</th><th class="n">Giá / ${esc(g.unit)}</th><th>Nhà thầu trúng</th><th>Số TBMT</th><th>Nguồn</th></tr></thead><tbody>${sl.map(r => `<tr class="${r.mani ? 'mn' : ''}"><td class="n">${dmy(r.d)}</td><td>${esc(r.hn)}<br><span style="color:var(--muted);font-size:12.5px">${esc(r.prov)}</span></td><td>${esc(r.nm)}</td><td>${esc(r.t)}</td><td>${esc(r.b)}</td><td class="n">${N(r.q)}</td><td class="n">${r.p ? N(r.p) : '<span title="Giá bất thường hoặc chưa quy đổi đơn vị">—</span>'}</td><td>${esc(title(r.w))}</td><td>${esc(r.k)}</td><td>${src[r.src] || ''}</td></tr>`).join('')}</tbody></table></div>
    <div class="pager"><button class="btn" id="pv"${pg ? '' : ' disabled'}>‹ Trước</button><span>Trang ${pg + 1}/${Math.max(1, Math.ceil(a.length / per))}</span><button class="btn" id="nx"${(pg + 1) * per < a.length ? '' : ' disabled'}>Sau ›</button></div></section>`;
  const s = $('#srch'); s.oninput = () => { ST.q = s.value; ST.page = 0; clearTimeout(vDong.t); vDong.t = setTimeout(() => { render(); const n = $('#srch'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  $('#pv').onclick = () => { ST.page = pg - 1; render(); }; $('#nx').onclick = () => { ST.page = pg + 1; render(); };
}

function foot() {
  const c = [0, 0, 0]; for (const r of R) c[r.src]++;
  $('#foot').innerHTML = `<b>Nguồn & làm sạch.</b> ${N(R.length)} dòng trúng thầu (13 nhóm sản phẩm MMH + nhóm liên quan): ${N(c[0])} dòng từ bản xuất KQTT muasamcong (01/2023 – 28/10/2026), ${N(c[1])} dòng bot tải từng gói (từ 12/2025), ${N(c[2])} dòng file thầu NPP chưa có kết quả muasamcong. ` +
    `Đã loại ${N(D.dropped)} dòng nhận nhầm nhóm (vd. kim đưa xi măng đốt sống, mũi mài xương chỉnh hình) và tách ${N(D.pout)} dòng giá bất thường khỏi phần tính giá (chênh &gt; 4 lần giá giữa — thường do chưa quy đổi hộp / vỉ); ${N(D.vout || 0)} dòng giá cao hơn 10 lần giá giữa (hồ sơ ghi nhầm đơn giá) không tính vào giá trị. ` +
    `Hãng chuẩn hoá theo từ điển của kho; dòng không ghi hãng để "Chưa rõ hãng". Bản xem trước — dữ liệu chụp ${D.built.slice(8, 10)}/${D.built.slice(5, 7)}/${D.built.slice(0, 4)}.`;
}

window.KQ_BOOT = () => load().catch(e => { $('#hUpd').textContent = 'Không tải được dữ liệu: ' + e.message; });
