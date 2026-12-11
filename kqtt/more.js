/* Tender Result 2.0 — phần thêm (11/12/2026):
   ① 3 góc nhìn cấp chuyên khoa: Nhà thầu (xếp hạng, cơ cấu mặt hàng, địa bàn, phân khúc giá, thị phần số lượng) · Gói thầu theo giai đoạn (Kế hoạch LCNT · Mời thầu · Mở thầu · Kết quả) · KQTT mới nhất.
   ② Đăng nhập bằng mã gửi qua email, nhập 1 lần (phiên Training Hub mmh_tk dùng chung Tender Map / CRM / Report Hub, tự gia hạn).
   ③ Cài app (PWA) · ④ nút sang Tender Map. Dùng biến / hàm chung của app.js (ST, R, D, GR, ANCHOR, GEO, byKey, sum, tipId…). */
(() => {
'use strict';
const HUB = 'https://script.google.com/macros/s/AKfycbwsX4cQEoH4LNlmcNfe8qWIM9K6EiDEXy7PjhP9bHY2citL6xHn5L1unsAlQJHyL9EP/exec';
const LIVE = /(^|\.)github\.io$/.test(location.hostname);
const MAP_URL = LIVE ? '../map/' : 'https://manimedicalhanoi.github.io/Tender-Result/map/';
const TGT = LIVE ? '' : ' target="_blank" rel="noopener"';
const LS_TK = LIVE ? 'mmh_tk' : 'kq_demo_tk', LS_MAIL = 'mmh_last_email';
const BIG = v => v >= 1e12 ? (v / 1e12).toFixed(v >= 1e13 ? 0 : 1).replace('.', ',') + ' nghìn tỷ' : VND(v);
const PHONE = () => matchMedia('(max-width:600px)').matches;
const fo = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const today = () => { const d = new Date(Date.now() + 7 * 36e5); return +(d.toISOString().slice(0, 10).replace(/-/g, '')); };
const SPBIT = { mat: 1, rang: 2, ngoai: 4 };
const SPNAME = { mat: 'Nhãn khoa', rang: 'Nha khoa', ngoai: 'Ngoại khoa' };
const STG = ['Kế hoạch LCNT', 'Mời thầu (HSMT)', 'Có kết quả'];
const BASIS = { 1: 'Bệnh viện chuyên khoa', 2: 'Hàng hóa đã đọc', 3: 'Tên gói' };
const CAT = ['Vật tư · hóa chất', 'Thiết bị · máy', 'Thuốc'];
const VIEWS = [['sp', 'Sản phẩm'], ['nt', 'Nhà thầu'], ['goi', 'Gói thầu'], ['moi', 'Mới nhất']];

/* biểu tượng cho nhóm liên quan (thêm vào bảng ICON của app.js) */
Object.assign(ICON, {
  lens: '<ellipse cx="12" cy="12" rx="5" ry="5" fill="currentColor" opacity=".35"/><path d="M7 12C4 9 3 6 5 4M17 12c3 3 4 6 2 8" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  drop: '<path d="M12 3c3 5 6 8 6 11a6 6 0 0 1-12 0c0-3 3-6 6-11z" fill="currentColor" opacity=".45"/>',
  phaco: '<path d="M4 20 13 11" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><path d="M13 11l6-6" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  vitreo: '<circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 21 10 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  ring: '<circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 3v3M12 18v3" stroke="currentColor" stroke-width="2"/>',
  eye: '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6S2 12 2 12z" fill="currentColor" opacity=".3"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  tools: '<path d="M5 20 14 7M10 20l9-13" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="15" cy="5" r="2" fill="currentColor"/>',
  tooth: '<path d="M7 4c2-1 3 0 5 0s3-1 5 0c2 2 1 6 0 8-1 3-1 8-3 8-1 0-1-5-2-5s-1 5-2 5c-2 0-2-5-3-8-1-2-2-6 0-8z" fill="currentColor" opacity=".45"/>',
  root: '<path d="M8 3h8l-1 6-2 12h-2L9 9z" fill="currentColor" opacity=".4"/><path d="M12 6v14" stroke="currentColor" stroke-width="1.6"/>',
  implant: '<path d="M9 3h6v4H9z" fill="currentColor"/><path d="M10 8h4l-1 13h-2z" fill="currentColor" opacity=".45"/><path d="M9 11h6M9 14h6M10 17h4" stroke="currentColor" stroke-width="1.3"/>',
  brace: '<path d="M3 12h18" stroke="currentColor" stroke-width="1.6"/><rect x="5" y="9" width="4" height="6" rx="1" fill="currentColor"/><rect x="15" y="9" width="4" height="6" rx="1" fill="currentColor"/>',
  crown: '<path d="M5 9l3 3 4-6 4 6 3-3-1 10H6z" fill="currentColor" opacity=".5"/>',
  cup: '<path d="M7 6h10l-2 13H9z" fill="currentColor" opacity=".45"/><path d="M6 6h12" stroke="currentColor" stroke-width="2"/>',
  film: '<rect x="5" y="6" width="14" height="12" rx="2" fill="currentColor" opacity=".35"/><path d="M9 6v12M15 6v12" stroke="currentColor" stroke-width="1.4"/>',
  drill: '<path d="M3 15h10l3-3h5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" fill="none"/><path d="M5 15v4" stroke="currentColor" stroke-width="2"/>'
});

/* ═════════ dữ liệu phụ (dựng 1 lần sau khi tải) ═════════ */
let PK = null, BID = null, BA = null, MED = null;
function prep() {
  if (PK) return;
  PK = (D.packs || []).map(a => { const h = D.hosps[a[4]] || []; const ym = Math.floor(a[1] / 100), y = Math.floor(ym / 100), m = ym % 100;
    return { st: a[0], d: a[1], ym, fy: (m >= 9 ? y : y - 1) - 1958, sp: a[2], basis: a[3], h: a[4], hn: title(h[1] || ''), prov: D.provs[h[2]] || '', reg: h[3] || '', ht: h[4] || '',
      price: a[5], win: a[6], wi: a[7], w: a[7] >= 0 ? D.wins[a[7]] : '', form: D.forms[a[8]] || '', open: a[9], nm: D.names[a[10]], ki: a[11], k: D.pkgs[a[11]], close: a[12], lots: a[13], items: a[14], cat: a[15], nb: a[16] }; });
  BID = new Map(); for (const b of D.bids || []) { let l = BID.get(b[0]); if (!l) BID.set(b[0], l = []); l.push({ lot: b[1], wi: b[2], w: D.wins[b[2]], p: b[3], won: b[4] }); }
  BA = new Map((D.bidAgg || []).map(x => [x[0], { mat: x[1], rang: x[2], ngoai: x[3] }]));
  // giá giữa theo nhóm × loại (12 tháng gần nhất, theo số lượng) — dùng cho phân khúc giá
  MED = new Map(); const by = new Map();
  for (const r of R) if (r.p > 0 && r.d > anchorMinus(1)) { const k = r.g + '|' + r.t; if (!by.has(k)) by.set(k, []); by.get(k).push(r); }
  for (const [k, a] of by) { a.sort((x, y) => x.p - y.p); const tot = a.reduce((t, r) => t + r.q, 0); let c = 0, med = a[0].p; for (const r of a) { c += r.q; if (c >= tot / 2) { med = r.p; break; } } MED.set(k, med); }
}
const segOfRow = r => { if (!(r.p > 0)) return ''; const m = MED.get(r.g + '|' + r.t); if (!m) return ''; return r.p < m * .8 ? 'lo' : r.p > m * 1.25 ? 'hi' : 'mi'; };
const SEGN = { lo: 'Thấp', mi: 'Trung bình', hi: 'Cao' };
const geoOk = o => (!ST.reg || o.reg === ST.reg) && (!ST.prov || o.prov === ST.prov) && (!ST.ht || o.ht === ST.ht);
const gname = id => (GR.find(g => g.id === id) || {}).short || id;
const gOf = id => GR.find(g => g.id === id) || {};

/* ═════════ thanh góc nhìn + bộ lọc chung ═════════ */
window.KQV_NAV = function () {
  let nav = document.getElementById('vnav');
  if (!nav) { nav = document.createElement('nav'); nav.id = 'vnav'; nav.className = 'vnav'; nav.setAttribute('aria-label', 'Góc nhìn'); document.querySelector('.bar').after(nav); }
  const cur = ST.view || 'sp';
  nav.innerHTML = VIEWS.map(([k, n]) => `<button aria-pressed="${k === cur}" data-v="${k}">${VICON[k]}<span>${n}</span></button>`).join('') +
    `<a class="tomap" id="toMap2" href="${mapHref()}"${TGT} title="Mở Tender Map: gói thầu, theo dõi thầu, doanh số ước tính">${MAPICO}<span>Tender Map</span></a>`;
  nav.querySelectorAll('button').forEach(b => b.onclick = () => { const v = b.dataset.v; if (v === 'sp') go(ST.sp, ST.g || ''); else goView(ST.sp, v); });
  const tm = document.getElementById('toMap'); if (tm) tm.href = mapHref();
};
const VICON = {
  sp: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/></svg>',
  nt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 21V8l7-4v17M10 21V11l8 3v7M6 10v1M6 14v1M6 18v1M14 16v1M14 19v1"/></svg>',
  goi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/></svg>',
  moi: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/><circle cx="12" cy="12" r="3.2"/></svg>'
};
const MAPICO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6.5v13.5L9 17.5l6 2.5 6-2.5V4L15 6.5zM9 4v13.5M15 6.5V20"/></svg>';
function mapHref() { const sp = ST && ST.sp; return MAP_URL + '?team=' + (sp === 'rang' ? 'dent' : 'surg') + (ST && ST.prov ? '#' + encodeURIComponent(ST.prov) : ''); }
function head(title, sub, extra) {
  $('#gTitle').textContent = title; $('#gSub').textContent = sub;
  const opt = (id, lb, list, val) => `<label>${lb}<select id="${id}">${list.map(([k, n]) => `<option value="${esc(k)}"${String(k) === String(val) ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`;
  const hts = ['BV Mắt', 'BV Răng Hàm Mặt', 'BV trung ương', 'BV đa khoa', 'Trung tâm Y tế', 'Quân đội · Công an', 'BV trường đại học', 'Sở Y tế · mua tập trung', 'BV chuyên khoa khác', 'Khác'];
  $('#flt').innerHTML = opt('fPer', 'Kỳ', PERS, ST.per) + opt('fReg', 'Miền', [['', 'Cả nước'], ['Miền Bắc', 'Miền Bắc'], ['Miền Trung', 'Miền Trung'], ['Miền Nam', 'Miền Nam']], ST.reg) +
    opt('fHt', 'Loại cơ sở', [['', 'Mọi cơ sở']].concat(hts.map(x => [x, x])), ST.ht) + (extra || []).map(e => opt(...e)).join('');
  $('#fPer').onchange = e => { ST.per = e.target.value; ST.page = 0; render(); };
  $('#fReg').onchange = e => { ST.reg = e.target.value; ST.prov = ''; ST.page = 0; render(); };
  $('#fHt').onchange = e => { ST.ht = e.target.value; ST.page = 0; render(); };
  const ch = []; if (ST.prov) ch.push(['prov', 'Tỉnh: ' + ST.prov]);
  $('#chips').innerHTML = ch.map(([k, n]) => `<span class="chip">${esc(n)}<button data-x="${k}" aria-label="Bỏ lọc">×</button></span>`).join('');
  $('#chips').querySelectorAll('button').forEach(b => b.onclick = () => { ST[b.dataset.x] = ''; render(); });
  $('#types').innerHTML = ''; $('#tabs').innerHTML = '';
}
const tile = (l, v, s, m) => `<div class="kpi${m ? ' m' : ''}"><div class="l">${l}</div><div class="v">${v}</div><div class="s">${s || ''}</div></div>`;
const groupSel = () => { const gs = GR.filter(g => g.sp === ST.sp); return [['', 'Mọi nhóm'], ['mmh', 'Nhóm MMH phân phối'], ['rel', 'Nhóm liên quan']].concat(gs.map(g => [g.id, (g.mmh ? '' : '· ') + g.name])); };
const grpOk = r => !ST.vg ? true : ST.vg === 'mmh' ? r.mmh : ST.vg === 'rel' ? !r.mmh : r.g === ST.vg;

/* bản đồ theo giá trị / số lượng tuỳ ý */
function mapBy(el, list, fmt, onPick) {
  const by = new Map(list.map(o => [o.k, o]));
  const vals = list.map(o => o.v).filter(v => v > 0).sort((x, y) => x - y), qt = k => vals[Math.floor((vals.length - 1) * k)] || 0, cuts = [.2, .4, .6, .8].map(qt);
  const col = v => !v ? 'var(--soft)' : 'var(--b' + (1 + cuts.filter(c => v > c).length) + ')';
  onSize(el, (W, H) => { if (!GEO) { el.innerHTML = '<div class="empty">Không tải được bản đồ.</div>'; return; }
    let x0 = 180, x1 = -180, y0 = 90, y1 = -90; for (const p of GEO) for (const pl of p.polys) for (const r of pl) for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const c = Math.cos(16 * Math.PI / 180), k = Math.min((W - 8) / ((x1 - x0) * c), (H - 8) / (y1 - y0)), ox = (W - (x1 - x0) * c * k) / 2, oy = (H - (y1 - y0) * k) / 2;
    const P = ([x, y]) => (ox + (x - x0) * c * k).toFixed(1) + ' ' + (oy + (y1 - y) * k).toFixed(1);
    let s = `<svg viewBox="0 0 ${W} ${H}">`, lab = [];
    for (const p of GEO) { const o = by.get(p.n), d = p.polys.map(pl => pl.map(r => 'M' + r.map(P).join('L') + 'Z').join('')).join('');
      s += `<path d="${d}" fill="${col(o && o.v)}" stroke="var(--bg)" stroke-width=".8" data-p="${esc(p.n)}"${onPick ? ' style="cursor:pointer"' : ''} data-ti="${tipId(`<b>${esc(p.n)}</b><br>` + (o ? o.tip || fmt(o.v) : 'Chưa có'))}"/>`;
      if (o && o.v) { let big = null, bn = 0; for (const pl of p.polys) if (pl[0].length > bn) { bn = pl[0].length; big = pl[0]; } const cx = big.reduce((t, q) => t + q[0], 0) / bn, cy = big.reduce((t, q) => t + q[1], 0) / bn; lab.push([o.v, p.n, P([cx, cy]).split(' ')]); } }
    lab.sort((x, y) => y[0] - x[0]).slice(0, W < 520 ? 3 : 5).forEach(([v, n, [x, y]]) => { s += `<circle cx="${x}" cy="${y}" r="3" fill="var(--ink)"/><text x="${+x + 6}" y="${+y + 4}" class="lbl ink">${esc(n)} ${fmt(v)}</text>`; });
    el.innerHTML = s + '</svg>';
    if (onPick) el.querySelectorAll('path[data-p]').forEach(pth => pth.onclick = () => onPick(pth.dataset.p));
  });
  return `<div class="lg"><span><i style="background:var(--soft)"></i>Chưa có</span>${[1, 2, 3, 4, 5].map((i, j) => `<span><i style="background:var(--b${i})"></i>${j ? '> ' + fmt(cuts[j - 1]) : 'thấp nhất'}</span>`).join('')}</div>`;
}
const hbar = (rows, fmt, opt = {}) => { const max = Math.max(...rows.map(o => o.v), 1);
  return '<div class="rows">' + rows.map(o => `<div class="br${o.hl ? ' mn' : ''}"${o.tip ? ` data-ti="${tipId(o.tip)}"` : ''}${o.click ? ` data-k="${esc(o.click)}" style="cursor:pointer"` : ''}><span class="nm">${esc(o.k)}</span><span class="tr"><b style="width:${PCT(o.v, max)}%"></b></span><span class="pc">${o.pc != null ? o.pc : ''}</span><span class="qq">${fmt(o.v)}</span></div>`).join('') + '</div>'; };
const segBar = s => { const t = (s.lo || 0) + (s.mi || 0) + (s.hi || 0); if (!t) return '<span class="muted">—</span>';
  return `<span class="sgb" data-ti="${tipId(`Thấp ${P0(PCT(s.lo, t))} · Trung bình ${P0(PCT(s.mi, t))} · Cao ${P0(PCT(s.hi, t))}<br><small>theo số lượng, so giá giữa thị trường cùng loại</small>`)}"><i class="lo" style="flex:${s.lo || 0}"></i><i class="mi" style="flex:${s.mi || 0}"></i><i class="hi" style="flex:${s.hi || 0}"></i></span>`; };
const nppTag = x => x ? '<span class="tag npp">NPP MMH</span>' : '';
const pager = (n, per, on) => { const pg = Math.min(ST.page, Math.max(0, Math.ceil(n / per) - 1));
  setTimeout(() => { const a = document.getElementById('pv'), b = document.getElementById('nx'); if (a) a.onclick = () => { ST.page = pg - 1; on(); }; if (b) b.onclick = () => { ST.page = pg + 1; on(); }; });
  return [pg, `<div class="pager"><button class="btn" id="pv"${pg ? '' : ' disabled'}>‹ Trước</button><span>Trang ${pg + 1}/${Math.max(1, Math.ceil(n / per))}</span><button class="btn" id="nx"${(pg + 1) * per < n ? '' : ' disabled'}>Sau ›</button></div>`]; };

/* ═════════ ① NHÀ THẦU ═════════ */
function vNt() {
  prep();
  head('Nhà thầu trúng thầu · ' + SPNAME[ST.sp], perLabel() + ' · xếp hạng theo giá trị trúng thầu của hàng ' + SPNAME[ST.sp].toLowerCase() + ' · thị phần trong từng loại tính theo số lượng',
    [['fVg', 'Nhóm sản phẩm', groupSel(), ST.vg || '']]);
  $('#fVg').onchange = e => { ST.vg = e.target.value; ST.ntSel = null; ST.page = 0; render(); };
  const A = R.filter(r => r.sp === ST.sp && inPer(r, ST.per) && geoOk(r) && grpOk(r));
  const T = A.reduce((t, r) => t + r.v, 0);
  // tổng số lượng từng loại (mẫu số thị phần)
  const TQ = new Map(); for (const r of A) { const k = r.g + '|' + r.t; TQ.set(k, (TQ.get(k) || 0) + r.q); }
  const W = new Map();
  for (const r of A) { if (r.wi < 0) continue; let o = W.get(r.wi); if (!o) W.set(r.wi, o = { wi: r.wi, k: r.w, npp: r.wnpp, v: 0, pk: new Set(), hs: new Set(), pv: new Set(), g: new Map(), seg: { lo: 0, mi: 0, hi: 0 }, rows: [] });
    o.v += r.v; o.pk.add(r.k); o.hs.add(r.h); if (r.prov) o.pv.add(r.prov); o.g.set(r.g, (o.g.get(r.g) || 0) + r.v); const s = segOfRow(r); if (s) o.seg[s] += r.q; o.rows.push(r); }
  const L = [...W.values()].sort((x, y) => y.v - x.v); L.forEach((o, i) => o.rank = i + 1);
  const unk = A.filter(r => r.wi < 0).reduce((t, r) => t + r.v, 0);
  const top5 = L.slice(0, 5).reduce((t, o) => t + o.v, 0), npps = L.filter(o => o.npp), wide = L.slice().sort((x, y) => y.pv.size - x.pv.size)[0];
  $('#kpis').innerHTML = tile('Nhà thầu có trúng thầu', N(L.length), N(new Set(A.map(r => r.k)).size) + ' gói · ' + N(new Set(A.map(r => r.h)).size) + ' cơ sở') +
    tile('Giá trị trúng thầu', VND(T) + '<small>đ</small>', unk ? P0(PCT(unk, T)) + ' chưa rõ nhà thầu' : '') +
    tile('5 nhà thầu lớn nhất', P1(PCT(top5, T)), 'tổng giá trị trúng thầu') +
    tile('NPP / đại lý của MMH', npps.length ? VND(npps.reduce((t, o) => t + o.v, 0)) + '<small>đ</small>' : '—', npps.length ? npps.slice(0, 3).map(o => esc(o.k) + ' hạng ' + o.rank).join(' · ') : 'không có trong phạm vi', 1) +
    tile('Hoạt động rộng nhất', wide ? '<span class="vsm">' + esc(wide.k) + '</span>' : '—', wide ? N(wide.pv.size) + ' tỉnh · ' + N(wide.hs.size) + ' cơ sở' : '');
  const f = fo(ST.q || ''), LL = f ? L.filter(o => fo(o.k).includes(f)) : L;
  const one = ST.vg && ST.vg !== 'mmh' && ST.vg !== 'rel', gq = one ? A.reduce((t, r) => t + r.q, 0) : 0;
  const per = PHONE() ? 10 : 25, [pg, pgHtml] = pager(LL.length, per, render), sl = LL.slice(pg * per, pg * per + per);
  const gcol = new Map(GR.filter(g => g.sp === ST.sp).map((g, i) => [g.id, i]));
  const mix = o => { const parts = [...o.g.entries()].sort((a, b) => b[1] - a[1]); const top = parts.slice(0, 3);
    return `<span class="mix" data-ti="${tipId(parts.map(([g, v]) => `${esc(gname(g))} ${P0(PCT(v, o.v))}`).join('<br>'))}">${top.map(([g, v]) => `<i class="c${gcol.get(g) % 6}" style="flex:${v}"></i>`).join('')}${parts.length > 3 ? `<i class="cx" style="flex:${parts.slice(3).reduce((t, x) => t + x[1], 0)}"></i>` : ''}</span><span class="mixn">${esc(gname(top[0][0]))}${parts.length > 1 ? ' +' + (parts.length - 1) : ''}</span>`; };
  const wr = o => { const a = (BA.get(o.wi) || {})[ST.sp]; return a && a[0] >= 3 ? `<span data-ti="${tipId(`Trúng ${N(a[1])} / tham dự ${N(a[0])} gói ${SPNAME[ST.sp].toLowerCase()}<br><small>mọi gói có danh sách nhà thầu, không theo kỳ</small>`)}">${P0(PCT(a[1], a[0]))}</span>` : '<span class="muted">—</span>'; };
  const sel = ST.ntSel != null ? W.get(+ST.ntSel) : null;
  $('#view').innerHTML = (sel ? ntDetail(sel, A, TQ) : '') + `<section class="pan"><div class="phd"><h2>Xếp hạng nhà thầu</h2><input class="srch" id="srch" type="search" placeholder="Tìm nhà thầu" value="${esc(ST.q || '')}" aria-label="Tìm nhà thầu"></div>
    <p class="sub">Bấm một nhà thầu để xem cơ cấu mặt hàng, tỉnh hoạt động, phân khúc giá và thị phần số lượng. Màu thanh "Nhóm hàng" = nhóm sản phẩm (rê chuột để xem).</p>
    <div class="tbl"><table class="stack ntt"><thead><tr><th class="n">#</th><th>Nhà thầu</th><th class="n">Giá trị trúng</th><th class="n">${one ? 'Thị phần SL' : 'Thị phần GT'}</th><th class="n">Gói</th><th class="n">Cơ sở</th><th class="n">Tỉnh</th><th>Nhóm hàng</th><th>Phân khúc giá</th><th class="n">Tỷ lệ trúng</th></tr></thead>
    <tbody>${sl.map(o => `<tr data-w="${o.wi}" class="${o.npp ? 'mn ' : ''}${sel && sel.wi === o.wi ? 'on' : ''}" tabindex="0"><td class="n">${o.rank}</td><td data-l="Nhà thầu"><span class="rk">${o.rank}.</span> <b>${esc(o.k)}</b> ${nppTag(o.npp)}</td><td class="n" data-l="Giá trị">${VND(o.v)}</td><td class="n" data-l="${one ? 'Thị phần SL' : 'Thị phần GT'}">${one ? P1(PCT(o.rows.reduce((t, r) => t + r.q, 0), gq)) : P1(PCT(o.v, T))}</td><td class="n" data-l="Gói">${N(o.pk.size)}</td><td class="n" data-l="Cơ sở">${N(o.hs.size)}</td><td class="n" data-l="Tỉnh">${N(o.pv.size)}</td><td data-l="Nhóm hàng">${mix(o)}</td><td data-l="Phân khúc giá">${segBar(o.seg)}</td><td class="n" data-l="Tỷ lệ trúng">${wr(o)}</td></tr>`).join('') || '<tr><td colspan="10" class="empty">Không có nhà thầu trong phạm vi đang chọn.</td></tr>'}</tbody></table></div>${pgHtml}
    <p class="note">Tên nhà thầu đã bỏ phần loại hình doanh nghiệp (Công ty TNHH, Cổ phần…) để gộp cách viết khác nhau. Tỷ lệ trúng = số gói trúng ÷ số gói tham dự (danh sách nhà thầu của kết quả), chỉ hiện khi tham dự từ 3 gói.</p></section>`;
  $('#view').querySelectorAll('tr[data-w]').forEach(tr => { const f = () => { ST.ntSel = ST.ntSel != null && +ST.ntSel === +tr.dataset.w ? null : +tr.dataset.w; render(); if (ST.ntSel != null) document.getElementById('ntd').scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    tr.onclick = f; tr.onkeydown = e => { if (e.key === 'Enter') f(); }; });
  const s = $('#srch'); s.oninput = () => { ST.q = s.value; ST.page = 0; clearTimeout(vNt.t); vNt.t = setTimeout(() => { render(); const n = $('#srch'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  if (sel) { const pv = new Map(); for (const r of sel.rows) { if (!r.prov) continue; let o = pv.get(r.prov); if (!o) pv.set(r.prov, o = { k: r.prov, v: 0, hs: new Set() }); o.v += r.v; o.hs.add(r.h); }
    const list = [...pv.values()].map(o => ({ k: o.k, v: o.v, tip: `${VND(o.v)} đ · ${N(o.hs.size)} cơ sở` }));
    $('#ntMapLg').innerHTML = mapBy($('#ntMap'), list, VND, p => { ST.prov = ST.prov === p ? '' : p; render(); });
    const x = $('#ntX'); if (x) x.onclick = () => { ST.ntSel = null; render(); }; }
}
function ntDetail(o, A, TQ) {
  const byG = new Map(); for (const r of o.rows) { let x = byG.get(r.g); if (!x) byG.set(r.g, x = { g: r.g, v: 0, q: 0, mq: 0, t: new Map(), b: new Map() }); x.v += r.v; x.q += r.q;
    let t = x.t.get(r.t); if (!t) x.t.set(r.t, t = { t: r.t, q: 0, v: 0, pq: 0, pqq: 0, seg: { lo: 0, mi: 0, hi: 0 } }); t.q += r.q; t.v += r.v; if (r.p > 0) { t.pq += r.p * r.q; t.pqq += r.q; } const s = segOfRow(r); if (s) t.seg[s] += r.q;
    x.b.set(r.b, (x.b.get(r.b) || 0) + r.q); }
  const gq = new Map(); for (const r of A) gq.set(r.g, (gq.get(r.g) || 0) + r.q);
  const G = [...byG.values()].sort((a, b) => b.v - a.v);
  const rowsG = G.map(x => { const g = gOf(x.g), sh = PCT(x.q, gq.get(x.g)), br = [...x.b.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([b, q]) => `${esc(b)} ${P0(PCT(q, x.q))}`).join(' · ');
    const ts = [...x.t.values()].sort((a, b) => b.v - a.v).slice(0, 6).map(t => { const m = MED.get(x.g + '|' + t.t), pa = t.pqq ? t.pq / t.pqq : 0;
      return `<tr class="sub"><td data-l="Loại">${esc(t.t)}</td><td class="n" data-l="SL">${N(t.q)}</td><td class="n" data-l="Thị phần SL">${P1(PCT(t.q, TQ.get(x.g + '|' + t.t)))}</td><td class="n" data-l="Giá TB">${pa ? K(pa) + ' đ' : '—'}</td><td class="n" data-l="So giá giữa">${pa && m ? (pa >= m ? '+' : '−') + P0(Math.abs(PCT(pa - m, m))) : '—'}</td><td data-l="Phân khúc">${segBar(t.seg)}</td></tr>`; }).join('');
    return `<tr class="grp"><td data-l="Nhóm"><b>${esc(g.name || x.g)}</b>${g.mmh ? '' : ' <span class="tag rel">liên quan</span>'}<div class="muted sm">${br}</div></td><td class="n" data-l="SL">${N(x.q)} ${esc(g.unit || '')}</td><td class="n" data-l="Thị phần SL"><b>${P1(sh)}</b></td><td class="n" data-l="Giá trị">${VND(x.v)}</td><td class="n" data-l="Tỷ trọng">${P0(PCT(x.v, o.v))}</td><td></td></tr>${ts}`; }).join('');
  const hs = new Map(); for (const r of o.rows) { let x = hs.get(r.h); if (!x) hs.set(r.h, x = { k: r.hn, v: 0, n: new Set() }); x.v += r.v; x.n.add(r.k); }
  const cust = [...hs.values()].sort((a, b) => b.v - a.v).slice(0, 8).map(x => ({ k: x.k, v: x.v, pc: N(x.n.size) + ' gói' }));
  const pk = new Map(); for (const r of o.rows) { let x = pk.get(r.k); if (!x) pk.set(r.k, x = { k: r.k, d: r.d, hn: r.hn, prov: r.prov, v: 0, n: 0, g: new Set() }); x.v += r.v; x.n++; x.g.add(gname(r.g)); if (r.d > x.d) x.d = r.d; }
  const last = [...pk.values()].sort((a, b) => b.d - a.d).slice(0, 8);
  const a = (BA.get(o.wi) || {})[ST.sp];
  const segT = { lo: 0, mi: 0, hi: 0 }; for (const r of o.rows) { const s = segOfRow(r); if (s) segT[s] += r.q; } const st = segT.lo + segT.mi + segT.hi;
  const rg = new Map(); for (const r of o.rows) rg.set(r.reg || 'Chưa rõ', (rg.get(r.reg || 'Chưa rõ') || 0) + r.v);
  const rgTxt = [...rg.entries()].sort((x, y) => y[1] - x[1]).map(([k, v]) => `${esc(k)} ${P0(PCT(v, o.v))}`).join(' · ');
  const segTxt = st ? Object.entries(segT).sort((x, y) => y[1] - x[1]).map(([k, v]) => `${SEGN[k]} ${P0(PCT(v, st))}`).join(' · ') : 'chưa đủ dữ liệu giá';
  return `<section class="pan ntd" id="ntd"><div class="phd"><h2>${esc(o.k)} ${nppTag(o.npp)}</h2><button class="btn" id="ntX">Đóng ✕</button></div>
    <p class="sub">Hạng ${o.rank} · ${VND(o.v)} đ trúng thầu · ${N(o.pk.size)} gói · ${N(o.hs.size)} cơ sở · ${N(o.pv.size)} tỉnh${a && a[0] ? ` · trúng ${N(a[1])}/${N(a[0])} gói tham dự` : ''} <br>Theo miền (giá trị): ${rgTxt} · phân khúc giá (theo số lượng): ${segTxt}</p>
    <div class="grid2"><div><h3>Cơ cấu mặt hàng trúng thầu</h3><p class="sub">Thị phần SL = số lượng của nhà thầu ÷ tổng số lượng trúng thầu cùng nhóm / loại trong phạm vi. Phân khúc so với giá giữa thị trường 12 tháng (Thấp &lt; 80%, Cao &gt; 125%).</p>
      <div class="tbl"><table class="stack mixt"><thead><tr><th>Nhóm · loại</th><th class="n">Số lượng</th><th class="n">Thị phần SL</th><th class="n">Giá trị / giá TB</th><th class="n">Tỷ trọng / so giá giữa</th><th>Phân khúc</th></tr></thead><tbody>${rowsG}</tbody></table></div></div>
      <div><h3>Địa bàn hoạt động</h3><p class="sub">Giá trị trúng thầu theo tỉnh (bấm tỉnh để lọc).</p><div class="fig map sm" id="ntMap"></div><div id="ntMapLg"></div></div></div>
    <div class="grid2 eq"><div><h3>Khách hàng chính</h3>${hbar(cust, VND)}</div>
      <div><h3>Gói trúng gần nhất</h3><ol class="lst">${last.map(x => `<li><span class="d">${dmy(x.d)}</span><span><b>${esc(x.hn)}</b> · ${esc(x.prov)}<br><span class="muted sm">${esc([...x.g].join(', '))} · ${N(x.n)} dòng · ${esc(x.k)}</span></span><span class="q">${VND(x.v)}</span></li>`).join('')}</ol></div></div></section>`;
}

/* ═════════ ② GÓI THẦU THEO GIAI ĐOẠN ═════════ */
function vGoi() {
  prep();
  head('Gói thầu theo giai đoạn · ' + SPNAME[ST.sp], perLabel() + ' · kế hoạch lựa chọn nhà thầu, hồ sơ mời thầu, mở thầu và kết quả của gói liên quan ' + SPNAME[ST.sp].toLowerCase(),
    [['fCat', 'Loại gói', [['', 'Mọi loại'], ['0', CAT[0]], ['1', CAT[1]], ['2', CAT[2]]], ST.gcat || ''], ['fBs', 'Căn cứ', [['', 'Mọi căn cứ'], ['2', BASIS[2]], ['1', BASIS[1]], ['3', BASIS[3]]], ST.gbs || '']]);
  $('#fCat').onchange = e => { ST.gcat = e.target.value; ST.page = 0; render(); };
  $('#fBs').onchange = e => { ST.gbs = e.target.value; ST.page = 0; render(); };
  const bit = SPBIT[ST.sp], td = today();
  const P = PK.filter(p => (p.sp & bit) && inPer(p, ST.per) && geoOk(p) && (ST.gcat === '' || ST.gcat == null || p.cat === +ST.gcat) && (!ST.gbs || p.basis === +ST.gbs));
  const kh = P.filter(p => p.st === 0), tb = P.filter(p => p.st === 1), kq = P.filter(p => p.st === 2);
  const kqSet = new Set(PK.filter(p => p.st === 2).map(p => p.k));
  const opened = tb.filter(p => (p.open && p.open <= td) || (p.close && p.close <= td)), waiting = opened.filter(p => !kqSet.has(p.k)), live = tb.filter(p => p.close > td || (!p.close && p.open > td));
  const sumP = (a, f) => a.reduce((t, p) => t + (f(p) || 0), 0);
  const rat = kq.filter(p => p.price > 0 && p.win > 0 && p.lots <= 1).map(p => p.win / p.price).filter(x => x > 0 && x <= 1.2).sort((x, y) => x - y), ratM = rat.length ? rat[Math.floor(rat.length / 2)] : 0;
  const withNb = P.filter(p => p.nb > 0), nbs = withNb.map(p => p.nb).sort((x, y) => x - y), nbAvg = nbs.length ? nbs[Math.floor(nbs.length / 2)] : 0, one = withNb.filter(p => p.nb === 1).length;
  ST.gst = ST.gst || 'tb';
  const card = (k, lb, n, v, s) => `<button class="stg${ST.gst === k ? ' on' : ''}" data-s="${k}"><span class="l">${lb}</span><span class="v">${N(n)}<small> gói</small></span><span class="s">${v}</span><span class="s">${s || ''}</span></button>`;
  $('#kpis').innerHTML = `<div class="stgs">${card('kh', 'Kế hoạch LCNT', kh.length, BIG(sumP(kh, p => p.price)) + ' đ giá gói', '') +
    card('tb', 'Đã ra hồ sơ mời thầu', tb.length, BIG(sumP(tb, p => p.price)) + ' đ giá gói', N(live.length) + ' gói đang mở thầu') +
    card('mo', 'Đã mở thầu', opened.length, N(waiting.length) + ' gói chờ kết quả', nbAvg ? 'trung vị ' + nbAvg + ' nhà thầu / gói' : '') +
    card('kq', 'Có kết quả', kq.length, BIG(sumP(kq, p => p.win)) + ' đ giá trúng', ratM ? 'giá trúng ≈ ' + P0(ratM * 100) + ' giá gói (trung vị)' : '')}</div>`;
  $('#kpis').querySelectorAll('.stg').forEach(b => b.onclick = () => { ST.gst = b.dataset.s; ST.page = 0; render(); });
  const curA = { kh, tb, mo: opened, kq }[ST.gst];
  // theo tháng: 3 biểu đồ nhỏ cùng thang
  const ms = monthsOf(P);
  const cnt = (a, m) => a.filter(p => p.ym === m).length;
  const series = [['Kế hoạch LCNT', kh], ['Hồ sơ mời thầu', tb], ['Có kết quả', kq]];
  const ymax = Math.max(1, ...series.flatMap(([, a]) => ms.map(m => cnt(a, m))));
  const forms = byCount(curA, p => p.form || 'Chưa rõ').slice(0, 8);
  const bands = [[1, 1e8, 'Dưới 100 triệu'], [1e8, 5e8, '100 – 500 triệu'], [5e8, 1e9, '0,5 – 1 tỷ'], [1e9, 5e9, '1 – 5 tỷ'], [5e9, 2e10, '5 – 20 tỷ'], [2e10, 1e15, 'Trên 20 tỷ']];
  const bandRows = bands.map(([a, b, lb]) => { const x = curA.filter(p => p.price >= a && p.price < b); return { k: lb, v: x.length, pc: BIG(sumP(x, p => p.price)) }; }).concat([{ k: 'Chưa rõ giá', v: curA.filter(p => !p.price).length, pc: '' }]);
  const inv = byCount(curA, p => p.hn).slice(0, 10);
  const nbD = [['1 nhà thầu', p => p.nb === 1], ['2 nhà thầu', p => p.nb === 2], ['3 – 4', p => p.nb >= 3 && p.nb <= 4], ['5 – 9', p => p.nb >= 5 && p.nb <= 9], ['Từ 10', p => p.nb >= 10]].map(([k, f]) => ({ k, v: withNb.filter(f).length }));
  const basisN = [1, 2, 3].map(b => P.filter(p => p.basis === b).length);
  $('#view').innerHTML = `<section class="pan"><h2>Số gói theo tháng</h2><p class="sub">Mỗi biểu đồ một giai đoạn, cùng thang để so sánh. Tháng theo ngày đăng tải (kế hoạch, mời thầu) hoặc ngày có kết quả.</p>
      <div class="sm3">${series.map(([lb, a], i) => `<div><div class="sm3h">${lb} <b>${N(a.length)}</b></div><div class="fig sm" id="gm${i}"></div></div>`).join('')}</div></section>
    <div class="grid2 eq"><section class="pan"><h2>Hình thức lựa chọn nhà thầu</h2><p class="sub">${esc(stgName(ST.gst))} · số gói.</p>${hbar(forms.map(o => ({ k: o.k, v: o.n, pc: P0(PCT(o.n, curA.length)) })), N)}</section>
      <section class="pan"><h2>Quy mô gói (giá gói)</h2><p class="sub">${esc(stgName(ST.gst))} · số gói; bên phải là tổng giá cả gói (gói vật tư tổng hợp gồm cả hàng khác).</p>${hbar(bandRows, N)}</section></div>
    <div class="grid2 eq"><section class="pan"><h2>Số nhà thầu tham dự mỗi gói</h2><p class="sub">Theo danh sách nhà thầu của biên bản / kết quả đã tải (${N(withNb.length)} gói). ${withNb.length ? P0(PCT(one, withNb.length)) + ' gói chỉ 1 nhà thầu tham dự.' : ''}</p>${hbar(nbD, N)}</section>
      <section class="pan"><h2>Chủ đầu tư nhiều gói nhất</h2><p class="sub">${esc(stgName(ST.gst))}.</p>${hbar(inv.map(o => ({ k: o.k, v: o.n, pc: BIG(o.v) })), N)}</section></div>
    <section class="pan"><div class="phd"><h2>${esc(stgName(ST.gst))}: ${N(curA.length)} gói</h2><input class="srch" id="srch" type="search" placeholder="Tìm tên gói, chủ đầu tư, tỉnh, số TBMT" value="${esc(ST.q || '')}" aria-label="Tìm gói"></div>
      <p class="sub">Căn cứ xếp gói vào ${SPNAME[ST.sp].toLowerCase()}: hàng hóa đã đọc trong hồ sơ ${N(basisN[1])} gói · chủ đầu tư là bệnh viện chuyên khoa ${N(basisN[0])} · tên gói ${N(basisN[2])}. Gói xây dựng, sửa chữa, dịch vụ đã bỏ.</p>
      <div id="gList"></div></section>`;
  series.forEach(([, a], i) => smallCols($('#gm' + i), ms, ms.map(m => cnt(a, m)), ymax));
  const s = $('#srch'); s.oninput = () => { ST.q = s.value; ST.page = 0; clearTimeout(vGoi.t); vGoi.t = setTimeout(() => goiList(curA, kqSet), 200); };
  goiList(curA, kqSet);
}
const stgName = k => ({ kh: 'Kế hoạch LCNT', tb: 'Gói đã ra hồ sơ mời thầu', mo: 'Gói đã mở thầu', kq: 'Gói có kết quả' })[k];
function byCount(a, key) { const m = new Map(); for (const p of a) { const k = key(p); let o = m.get(k); if (!o) m.set(k, o = { k, n: 0, v: 0 }); o.n++; o.v += p.price || 0; } return [...m.values()].sort((x, y) => y.n - x.n); }
function monthsOf(P) { let lo = 1e9, hi = 0; for (const p of P) { if (p.ym < lo) lo = p.ym; if (p.ym > hi) hi = p.ym; } if (!hi) return []; const o = []; let y = Math.floor(lo / 100), m = lo % 100; while (y * 100 + m <= hi && o.length < 48) { o.push(y * 100 + m); m++; if (m > 12) { m = 1; y++; } } return o; }
function smallCols(el, ms, vals, ymax) {
  onSize(el, (W, H) => { const L = 26, B = 18, T = 6, w = (W - L - 4) / Math.max(1, ms.length), bw = Math.max(2, Math.min(18, w - 2));
    const ty = niceTicks(ymax, 3), top = ty[ty.length - 1] || 1, y = v => T + (H - T - B) * (1 - v / top);
    let s = `<svg viewBox="0 0 ${W} ${H}">` + ty.map(t => `<line x1="${L}" x2="${W}" y1="${y(t)}" y2="${y(t)}" class="grid"/><text x="${L - 4}" y="${y(t) + 4}" class="lbl" text-anchor="end">${t}</text>`).join('');
    ms.forEach((m, i) => { const x = L + i * w + (w - bw) / 2, v = vals[i]; if (v) s += `<path d="${colP(x, y(0), y(v), bw, 1)}" fill="var(--steel)" data-ti="${tipId(`<b>${String(m).slice(4)}/${String(m).slice(0, 4)}</b><br>${N(v)} gói`)}"/>`;
      if (i % Math.ceil(ms.length / 6) === 0) s += `<text x="${x + bw / 2}" y="${H - 4}" class="lbl" text-anchor="middle">${String(m).slice(4)}/${String(m).slice(2, 4)}</text>`; });
    el.innerHTML = s + '</svg>'; });
}
function goiList(curA, kqSet) {
  const f = fo(ST.q || ''), a = curA.filter(p => !f || fo(p.nm + ' ' + p.hn + ' ' + p.prov + ' ' + p.k + ' ' + p.w).includes(f)).sort((x, y) => (ST.gst === 'mo' ? (y.open || y.close) - (x.open || x.close) : y.d - x.d));
  const per = PHONE() ? 12 : 30, [pg, pgHtml] = pager(a.length, per, () => goiList(curA, kqSet)), sl = a.slice(pg * per, pg * per + per), st = ST.gst;
  const bs = p => `<span class="tag b${p.basis}" title="Căn cứ: ${esc(BASIS[p.basis])}">${p.basis === 2 ? 'Đã đọc hàng' : p.basis === 1 ? 'BV chuyên khoa' : 'Tên gói'}</span>`;
  const extra = p => st === 'kq' ? `<td class="n" data-l="Giá trúng">${p.win ? VND(p.win) : '—'}</td><td data-l="Nhà thầu trúng">${esc(p.w || '—')}</td><td class="n" data-l="Số NT">${p.nb || '—'}</td>`
    : st === 'mo' ? `<td class="n" data-l="Mở / đóng thầu">${p.open ? dmy(p.open) : p.close ? dmy(p.close) : '—'}</td><td data-l="Trạng thái">${kqSet.has(p.k) ? '<span class="tag ok">Có kết quả</span>' : '<span class="tag wt">Chờ kết quả</span>'}</td><td class="n" data-l="Số NT">${p.nb || '—'}</td>`
    : st === 'tb' ? `<td class="n" data-l="Đóng thầu">${p.close ? dmy(p.close) : '—'}</td><td data-l="Phần">${p.lots ? N(p.lots) + ' phần' : '—'}</td><td data-l="">${p.close > today() ? '<span class="tag wt">Đang mở</span>' : ''}</td>` : `<td data-l="Hình thức" colspan="3">${esc(p.form || '—')}</td>`;
  const hd = st === 'kq' ? '<th class="n">Giá trúng</th><th>Nhà thầu trúng</th><th class="n">Số NT</th>' : st === 'mo' ? '<th class="n">Mở thầu</th><th>Trạng thái</th><th class="n">Số NT</th>' : st === 'tb' ? '<th class="n">Đóng thầu</th><th>Phần</th><th></th>' : '<th colspan="3">Hình thức</th>';
  $('#gList').innerHTML = `<div class="tbl"><table class="stack"><thead><tr><th class="n">Ngày</th><th>Chủ đầu tư</th><th>Tên gói</th><th class="n">Giá gói</th>${hd}<th>Căn cứ</th></tr></thead><tbody>${sl.map(p => `<tr><td class="n">${dmy(p.d)}</td><td data-l="Chủ đầu tư"><b>${esc(p.hn)}</b><div class="muted sm">${esc(p.prov)}</div></td><td data-l="Tên gói">${esc(p.nm)}<div class="muted sm">${esc(p.k)}${p.cat ? ' · ' + CAT[p.cat] : ''}</div></td><td class="n" data-l="Giá gói">${p.price ? VND(p.price) : '—'}</td>${extra(p)}<td data-l="Căn cứ">${bs(p)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">Không có gói trong phạm vi đang chọn.</td></tr>'}</tbody></table></div>${pgHtml}`;
}

/* ═════════ ③ KQTT MỚI NHẤT ═════════ */
function vMoi() {
  prep();
  head('Kết quả trúng thầu mới nhất · ' + SPNAME[ST.sp], 'Mỗi gói: mặt hàng theo nhóm, hãng, giá trúng so với giá giữa thị trường, nhà thầu trúng và nhà thầu tham dự', [['fVg', 'Nhóm sản phẩm', groupSel(), ST.vg || '']]);
  $('#fVg').onchange = e => { ST.vg = e.target.value; ST.page = 0; render(); };
  $('#flt').querySelector('#fPer').closest('label').hidden = true;
  const A = R.filter(r => r.sp === ST.sp && geoOk(r) && grpOk(r));
  const P = new Map(); for (const r of A) { let o = P.get(r.ki); if (!o) P.set(r.ki, o = { ki: r.ki, k: r.k, d: r.d, h: r.h, hn: r.hn, prov: r.prov, rows: [], v: 0 }); o.rows.push(r); o.v += r.v; if (r.d > o.d) o.d = r.d; }
  const L = [...P.values()].sort((x, y) => y.d - x.d || y.v - x.v);
  const d30 = (() => { const t = String(ANCHOR); const dt = new Date(+t.slice(0, 4), +t.slice(4, 6) - 1, +t.slice(6, 8) - 30); return dt.getFullYear() * 1e4 + (dt.getMonth() + 1) * 100 + dt.getDate(); })();
  const R30 = A.filter(r => r.d > d30), mm = R30.filter(r => r.mmh), mq = mm.filter(r => r.mani).reduce((t, r) => t + r.q, 0), tq = mm.reduce((t, r) => t + r.q, 0);
  const bb = byKey(R30.filter(r => r.b !== 'Chưa rõ hãng'), r => r.b).sort((x, y) => y.v - x.v)[0];
  const ww = new Map(); for (const r of R30) if (r.wi >= 0) ww.set(r.w, (ww.get(r.w) || 0) + r.v); const wt = [...ww.entries()].sort((a, b) => b[1] - a[1])[0];
  let hiN = 0, loN = 0; for (const r of R30) { const s = segOfRow(r); if (s === 'hi') hiN++; if (s === 'lo') loN++; }
  $('#kpis').innerHTML = tile('Gói có kết quả · 30 ngày', N(new Set(R30.map(r => r.k)).size), 'đến ' + dmy(ANCHOR)) + tile('Giá trị hàng ' + SPNAME[ST.sp].toLowerCase(), VND(R30.reduce((t, r) => t + r.v, 0)) + '<small>đ</small>', N(R30.length) + ' dòng hàng') +
    tile('MANI · nhóm MMH (số lượng)', tq ? P1(PCT(mq, tq)) : '—', tq ? N(mq) + ' / ' + N(tq) : 'không có dòng nhóm MMH', 1) + tile('Hãng trúng nhiều nhất', bb ? '<span class="vsm">' + esc(bb.k) + '</span>' : '—', bb ? VND(bb.v) + ' đ' : '') +
    tile('Nhà thầu trúng nhiều nhất', wt ? '<span class="vsm">' + esc(wt[0]) + '</span>' : '—', wt ? VND(wt[1]) + ' đ' + (hiN + loN ? ` · giá cao ${N(hiN)} · thấp ${N(loN)} dòng` : '') : '');
  const f = fo(ST.q || ''), LL = f ? L.filter(o => fo(o.hn + ' ' + o.prov + ' ' + o.k + ' ' + o.rows.map(r => r.nm + ' ' + r.b + ' ' + r.w).join(' ')).includes(f)) : L;
  const per = PHONE() ? 6 : 12, [pg, pgHtml] = pager(LL.length, per, render), sl = LL.slice(pg * per, pg * per + per);
  $('#view').innerHTML = `<section class="pan"><div class="phd"><h2>${N(LL.length)} gói có kết quả</h2><input class="srch" id="srch" type="search" placeholder="Tìm cơ sở, tỉnh, mặt hàng, hãng, nhà thầu, số TBMT" value="${esc(ST.q || '')}" aria-label="Tìm gói"></div>
    <p class="sub">Mới nhất trước. "So giá giữa" = giá trúng ÷ giá giữa thị trường cùng loại trong 12 tháng (Thấp &lt; 80%, Cao &gt; 125%). Nhà thầu tham dự lấy từ danh sách nhà thầu của gói (có ở ${N(BID.size)} gói gần nhất).</p>
    <div class="kqs">${sl.map(kqCard).join('') || '<div class="empty">Không có gói trong phạm vi đang chọn.</div>'}</div>${pgHtml}</section>`;
  const s = $('#srch'); s.oninput = () => { ST.q = s.value; ST.page = 0; clearTimeout(vMoi.t); vMoi.t = setTimeout(() => { render(); const n = $('#srch'); n.focus(); n.setSelectionRange(n.value.length, n.value.length); }, 250); };
  $('#view').querySelectorAll('[data-more]').forEach(b => b.onclick = () => { b.closest('.kq').classList.add('open'); b.remove(); });
}
function kqCard(o) {
  const SHOW = PHONE() ? 3 : 6;
  const rs = o.rows.slice().sort((x, y) => y.v - x.v), mani = rs.some(r => r.mani), npp = rs.some(r => r.wnpp);
  const gs = [...new Set(rs.map(r => gname(r.g)))];
  const ws = [...new Set(rs.filter(r => r.wi >= 0).map(r => r.w))];
  const line = r => { const s = segOfRow(r), m = MED.get(r.g + '|' + r.t);
    return `<tr class="${r.mani ? 'mn' : ''}"><td data-l="Mặt hàng">${esc(r.nm)}<div class="muted sm">${esc(gname(r.g))} · ${esc(r.t)}</div></td><td data-l="Hãng">${esc(r.b)}</td><td class="n" data-l="SL">${N(r.q)}</td><td class="n" data-l="Đơn giá">${r.p ? K(r.p) : '—'}</td><td class="n" data-l="So giá giữa">${s && m ? `<span class="sg ${s}">${P0(PCT(r.p, m))}</span>` : '—'}</td><td data-l="Nhà thầu">${esc(r.w)}${r.wnpp ? ' ' + nppTag(1) : ''}</td></tr>`; };
  const bid = BID.get(o.ki) || [];
  const bl = (() => { if (!bid.length) return ''; const by = new Map(); for (const b of bid) { let x = by.get(b.wi); if (!x) by.set(b.wi, x = { w: b.w, npp: D.winNpp[b.wi], n: 0, won: 0, p: 0 }); x.n++; x.won += b.won; x.p += b.p; }
    const L = [...by.values()].sort((a, b) => b.won - a.won || a.p - b.p), lots = new Set(bid.map(b => b.lot)).size;
    return `<div class="bids"><b>${N(L.length)} nhà thầu tham dự${lots > 1 ? ' · ' + N(lots) + ' phần' : ''}:</b> ${L.slice(0, 10).map(x => `<span class="bd${x.won ? ' won' : ''}">${esc(x.w)}${x.npp ? ' (NPP MMH)' : ''}${x.won ? ` · trúng ${lots > 1 ? x.won + ' phần' : ''}` : ''}${lots === 1 && x.p ? ' · ' + VND(x.p) : ''}</span>`).join('')}${L.length > 10 ? ` <span class="muted">+${L.length - 10}</span>` : ''}</div>`; })();
  return `<article class="kq"><header><span class="d">${dmy(o.d)}</span><div class="t"><b>${esc(o.hn)}</b> · ${esc(o.prov || '')}<div class="muted sm">${esc(o.k)} · ${esc(gs.join(', '))}</div></div><div class="v">${VND(o.v)} đ<div class="muted sm">${N(rs.length)} dòng hàng</div></div></header>
    <div class="flags">${mani ? '<span class="tag mani">Có hàng MANI</span>' : ''}${npp ? '<span class="tag npp">NPP MMH trúng</span>' : ''}${ws.length ? `<span class="muted sm">Nhà thầu trúng: ${esc(ws.slice(0, 3).join(' · '))}${ws.length > 3 ? ' +' + (ws.length - 3) : ''}</span>` : ''}</div>
    <div class="tbl"><table class="stack"><thead><tr><th>Mặt hàng</th><th>Hãng</th><th class="n">SL</th><th class="n">Đơn giá</th><th class="n">So giá giữa</th><th>Nhà thầu</th></tr></thead><tbody>${rs.slice(0, SHOW).map(line).join('')}${rs.slice(SHOW).map(r => line(r).replace('<tr class="', '<tr class="more ')).join('')}</tbody></table></div>
    ${rs.length > SHOW ? `<button class="btn lnk" data-more>Xem thêm ${N(rs.length - SHOW)} dòng</button>` : ''}${bl}</article>`;
}

window.KQV = { nt: vNt, goi: vGoi, moi: vMoi };

/* ═════════ trang mở đầu: lối vào 3 góc nhìn ═════════ */
window.KQ_HOME = function () {
  prep(); if (document.getElementById('hviews')) return;
  const sec = document.createElement('section'); sec.className = 'hviews'; sec.id = 'hviews';
  const t12 = R.filter(r => r.d > anchorMinus(1)), nW = new Set(t12.filter(r => r.wi >= 0).map(r => r.wi)).size;
  const td = today(), live = PK.filter(p => p.st === 1 && p.close > td).length, n30 = PK.filter(p => p.st === 0 && p.d > anchorMinus(0) - 100).length;
  const item = (v, t, s) => `<div class="hv"><div class="hv-i">${VICON[v]}</div><div class="hv-t"><h3>${t}</h3><p>${s}</p><div class="hv-b"><button data-v="${v}" data-sp="mat">Nhãn khoa</button><button data-v="${v}" data-sp="rang">Nha khoa</button></div></div></div>`;
  sec.innerHTML = item('nt', 'Nhà thầu', `Xếp hạng ${N(nW)} nhà thầu trúng thầu 12 tháng: cơ cấu mặt hàng, tỉnh hoạt động, phân khúc giá, thị phần.`) +
    item('goi', 'Gói thầu theo giai đoạn', `Kế hoạch LCNT, hồ sơ mời thầu, mở thầu, kết quả. Đang mở thầu: ${N(live)} gói.`) +
    item('moi', 'KQTT mới nhất', 'Từng gói vừa có kết quả: mặt hàng, hãng, giá so thị trường, nhà thầu tham dự.');
  document.getElementById('cases').after(sec);
  sec.querySelectorAll('button').forEach(b => b.onclick = () => goView(b.dataset.sp, b.dataset.v));
};

/* ═════════ đăng nhập: mã 6 số qua email, nhập 1 lần ═════════ */
const lsGet = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
function session() { const o = lsGet(LS_TK); if (!o || !o.tk || !o.user) return null; if (o.exp && Date.now() > o.exp) return null; return o; }
function getJSON(url, ms) { const c = new AbortController(), t = setTimeout(() => c.abort(), ms || 30000);
  return fetch(url, { credentials: 'omit', redirect: 'follow', signal: c.signal }).then(r => { clearTimeout(t); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
const hub = (action, p) => getJSON(HUB + '?' + new URLSearchParams(Object.assign({ action }, p || {})), 60000);
function hubPost(action, p) { return fetch(HUB, { method: 'POST', body: new URLSearchParams(Object.assign({ action }, p || {})), credentials: 'omit', redirect: 'follow' }).then(r => r.json()); }
const lg = { step: 'mail', email: '', busy: false, err: '' };
function gate() {
  let g = document.getElementById('gate'); if (!g) { g = document.createElement('div'); g.id = 'gate'; g.className = 'gate'; document.body.appendChild(g); }
  g.hidden = false; document.getElementById('home').hidden = true; document.getElementById('app').hidden = true;
  const em = lg.email || localStorage.getItem(LS_MAIL) || '';
  g.innerHTML = `<form class="gcard" id="gform" autocomplete="on" novalidate><div class="brand"><span class="logo">MANI</span><b>Tender Result</b></div>
    <h1>Đăng nhập</h1>${lg.step === 'mail' ? `<p>Nhập email công ty, hệ thống gửi mã 6 số. Chỉ cần nhập mã <b>một lần</b>: máy này sẽ ghi nhớ đăng nhập (dùng chung với Tender Map, CRM, Report Hub).</p>
    <label for="gEmail">Email công ty</label><input id="gEmail" name="username" type="email" autocomplete="username" inputmode="email" placeholder="ten@manimedicalhanoi.com" value="${esc(em)}" required>
    <button class="gbtn" type="submit"${lg.busy ? ' disabled' : ''}>${lg.busy ? 'Đang gửi mã…' : 'Gửi mã đăng nhập'}</button>`
    : `<p>Mã 6 số đã gửi tới <b>${esc(lg.email)}</b>. Mở email rồi nhập mã.</p><label for="gCode">Mã đăng nhập</label>
    <input id="gCode" class="code" name="one-time-code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" placeholder="······" required>
    <button class="gbtn" type="submit"${lg.busy ? ' disabled' : ''}>${lg.busy ? 'Đang kiểm tra…' : 'Đăng nhập'}</button>
    <div class="glinks"><button type="button" id="gResend" class="lnk">Gửi lại mã</button><button type="button" id="gBack" class="lnk">Đổi email</button></div>`}
    <div class="gerr" role="alert">${esc(lg.err)}</div>${LIVE ? '' : '<p class="gdemo">Bản xem trước: không gửi email thật, nhập mã <b>123456</b>.</p>'}</form>`;
  const f = document.getElementById('gform');
  f.onsubmit = e => { e.preventDefault(); if (lg.step === 'mail') sendCode(); else verify(); };
  if (lg.step === 'code') { document.getElementById('gBack').onclick = () => { lg.step = 'mail'; lg.err = ''; gate(); }; document.getElementById('gResend').onclick = sendCode;
    const c = document.getElementById('gCode'); c.oninput = () => { c.value = c.value.replace(/\D/g, '').slice(0, 6); if (c.value.length === 6) verify(); }; setTimeout(() => c.focus(), 30); }
  else setTimeout(() => document.getElementById('gEmail').focus(), 30);
}
const cleanEmail = v => { let e = String(v || '').trim().toLowerCase().replace(/\s+/g, ''); if (e && e.indexOf('@') < 0) e += '@manimedicalhanoi.com'; return e; };
function sendCode() {
  if (lg.busy) return; const i = document.getElementById('gEmail'); if (i) lg.email = cleanEmail(i.value);
  if (!/^[a-z0-9._%+\-]+@(mani\.inc|manimedicalhanoi\.com)$/.test(lg.email)) { lg.err = 'Nhập email công ty: …@manimedicalhanoi.com hoặc …@mani.inc'; gate(); return; }
  lg.busy = true; lg.err = ''; gate();
  const p = LIVE ? hub('rhAuthStart', { email: lg.email }) : new Promise(r => setTimeout(() => r({ ok: true }), 500));
  p.then(d => { lg.busy = false; if (d && (d.ok || d.code === 'WAIT')) { lg.step = 'code'; lg.err = d.ok ? '' : (d.error || ''); } else lg.err = (d && d.error) || 'Chưa gửi được mã.'; gate(); },
    e => { lg.busy = false; lg.err = 'Không kết nối được máy chủ đăng nhập (' + e.message + ').'; gate(); });
}
function verify() {
  if (lg.busy) return; const code = String((document.getElementById('gCode') || {}).value || '').replace(/\D/g, '');
  if (code.length !== 6) { lg.err = 'Nhập đủ 6 số trong email.'; gate(); return; }
  lg.busy = true; lg.err = ''; gate();
  const p = LIVE ? hub('rhAuthVerify', { email: lg.email, code }) : new Promise(r => setTimeout(() => r(code === '123456' ? { ok: true, token: 'demo', exp: Date.now() + 30 * 864e5, user: { pic: lg.email.split('@')[0], email: lg.email } } : { ok: false, error: 'Mã chưa đúng.' }), 400));
  p.then(d => { lg.busy = false;
    if (d && d.ok && d.token && d.user) { try { localStorage.setItem(LS_TK, JSON.stringify({ tk: d.token, exp: d.exp, user: d.user, at: Date.now() })); localStorage.setItem(LS_MAIL, lg.email); } catch (e) {}
      lg.step = 'mail'; document.getElementById('gate').hidden = true; boot(); return; }
    lg.err = (d && d.error) || 'Mã chưa đúng.'; gate(); }, e => { lg.busy = false; lg.err = e.message; gate(); });
}
function renew() { if (!LIVE) return; const a = session(); if (!a || (a.exp || 0) - Date.now() > 25 * 864e5) return;
  hubPost('rhAuthRenew', { tk: a.tk }).then(d => { const b = session(); if (d && d.ok && d.token && b && b.tk === a.tk) localStorage.setItem(LS_TK, JSON.stringify({ tk: d.token, exp: d.exp, user: Object.assign({}, d.user, a.user), at: a.at || Date.now() })); }, () => {}); }
function logout() { try { localStorage.removeItem(LS_TK); } catch (e) {} location.reload(); }

/* ═════════ dữ liệu: máy chủ (sau đăng nhập) hoặc tệp bản xem trước ═════════ */
const IDB = { db: null, open() { return this.db || (this.db = new Promise((ok, no) => { const r = indexedDB.open('mmh_kqtt', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); })); },
  get(k) { return this.open().then(db => new Promise(ok => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); })).catch(() => null); },
  put(k, v) { return this.open().then(db => new Promise(ok => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(1); t.onerror = () => ok(0); })).catch(() => 0); } };
async function gunzipB64(b) { const bin = Uint8Array.from(atob(b), c => c.charCodeAt(0)); const s = new Blob([bin]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }
window.KQ_DATA = async function (progress) {
  if (!LIVE) { const res = await fetch('data.json'); const rd = res.body.getReader(), ch = []; let got = 0;
    for (;;) { const { done, value } = await rd.read(); if (done) break; ch.push(value); got += value.length; progress(Math.round(got / 1024)); }
    const buf = new Uint8Array(got); let o = 0; for (const c of ch) { buf.set(c, o); o += c.length; } return JSON.parse(new TextDecoder().decode(buf)); }
  const a = session(), cache = await IDB.get('bundle');
  try { const d = await hub('hsData', { kind: 'kq', tk: a ? a.tk : '', since: cache ? cache.gen : '' });
    if (d && d.code === 'AUTH') { try { localStorage.removeItem(LS_TK); } catch (e) {} gate(); throw new Error(d.error || 'Cần đăng nhập'); }
    if (d && d.same && cache) return JSON.parse(cache.text);
    if (d && d.gz) { const text = await gunzipB64(d.gz); IDB.put('bundle', { gen: d.gen, text }); return JSON.parse(text); }
    if (cache) return JSON.parse(cache.text); throw new Error((d && d.error) || 'Máy chủ chưa có dữ liệu');
  } catch (e) { if (cache) return JSON.parse(cache.text); throw e; }
};

/* ═════════ cài app (PWA) + liên kết Tender Map + người dùng ═════════ */
let BIP = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); BIP = e; showInst(); });
const standalone = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
function showInst() { document.querySelectorAll('.inst').forEach(b => b.hidden = standalone()); }
function install() {
  if (BIP) { BIP.prompt(); BIP.userChoice.finally(() => { BIP = null; }); return; }
  const m = document.createElement('div'); m.className = 'modal'; const safari = /safari/i.test(navigator.userAgent) && !/chrome|crios|edg/i.test(navigator.userAgent);
  m.innerHTML = `<div class="mcard" role="dialog" aria-modal="true" aria-label="Cài app"><h2>Cài Tender Result lên máy</h2>${isIOS() ? `<ol><li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên).</li><li>Chọn <b>Thêm vào MH chính</b> rồi bấm <b>Thêm</b>.</li></ol>`
    : safari ? `<ol><li>Trên thanh menu Safari, chọn <b>Tệp ▸ Thêm vào Dock</b>.</li><li>Bấm <b>Thêm</b>.</li></ol>` : `<ol><li>Mở trang này bằng <b>Chrome</b> hoặc <b>Edge</b>.</li><li>Bấm biểu tượng cài đặt ở cuối thanh địa chỉ (màn hình có mũi tên), hoặc menu ⋮ ▸ <b>Cài đặt Tender Result</b>.</li><li>Điện thoại Android: menu ⋮ ▸ <b>Thêm vào màn hình chính</b>.</li></ol>`}
    ${LIVE ? '' : '<p class="muted sm">Bản xem trước chạy trong khung của Claude nên không cài được. Khi đưa lên trang GitHub, nút này mở hộp cài của trình duyệt.</p>'}<button class="btn" id="mX">Đóng</button></div>`;
  document.body.appendChild(m); const x = () => m.remove(); m.querySelector('#mX').onclick = x; m.onclick = e => { if (e.target === m) x(); }; m.querySelector('#mX').focus();
}
function chrome() {
  const bar = document.querySelector('.bar'), top = document.querySelector('.h-top');
  const INS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg>';
  if (bar && !document.getElementById('barTools')) { const t = document.createElement('div'); t.id = 'barTools'; t.className = 'btools';
    t.innerHTML = `<a class="ib" id="toMap" href="${mapHref()}"${TGT} title="Mở Tender Map" aria-label="Mở Tender Map">${MAPICO}</a><button class="ib inst" type="button" title="Cài app" aria-label="Cài app">${INS}</button><button class="ib who" id="who" type="button" aria-haspopup="menu"></button><div class="umenu" id="umenu" hidden role="menu"></div>`;
    bar.appendChild(t); }
  if (top && !document.getElementById('homeTools')) { const t = document.createElement('div'); t.id = 'homeTools'; t.className = 'htools';
    t.innerHTML = `<a class="hb" href="${MAP_URL}?team=surg"${TGT}>${MAPICO}<span>Tender Map</span></a><button class="hb inst" type="button">${INS}<span>Cài app</span></button>`; top.appendChild(t); }
  document.querySelectorAll('.inst').forEach(b => b.onclick = install); showInst();
  const a = session(), who = document.getElementById('who'), um = document.getElementById('umenu');
  if (who && a) { const nm = (a.user.pic || a.user.name || a.user.email || '').toString(); who.textContent = nm.slice(0, 1).toUpperCase(); who.title = nm;
    who.onclick = () => { um.hidden = !um.hidden; um.innerHTML = `<div class="um-n">${esc(nm)}<div class="muted sm">${esc(a.user.email || '')}</div></div>${standalone() ? '' : '<button type="button" id="umInst" role="menuitem">Cài app lên máy này</button>'}<a role="menuitem" href="${mapHref()}"${TGT}>Mở Tender Map</a><button type="button" id="umOut" role="menuitem">Đăng xuất</button>`;
      const ui = document.getElementById('umInst'); if (ui) ui.onclick = () => { um.hidden = true; install(); };
      const o = document.getElementById('umOut'); o.onclick = () => { if (o.dataset.ok) return logout(); o.dataset.ok = 1; o.textContent = 'Bấm lần nữa để đăng xuất'; }; };
    document.addEventListener('click', e => { if (!e.target.closest('#who,#umenu')) um.hidden = true; }); }
}
function boot() { chrome(); renew(); setInterval(renew, 6 * 36e5); window.KQ_BOOT(); }
if (LIVE && 'serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
document.addEventListener('DOMContentLoaded', () => { if (session()) boot(); else gate(); });
})();
