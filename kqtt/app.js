/* Tender Result 3.1 (12/12/2026) — bảy màn hình CÙNG MỘT KHUNG (tiêu đề · chọn sản phẩm / ô tìm · nút chọn · Từ ngày – đến ngày · dòng "Đang xem"):
   Thị trường sản phẩm · Hợp đồng đang cung cấp · Tiến độ thầu · Đối thủ · Nhà thầu (file này) + Tiêu chí kỹ thuật · Địa bàn (spec.js, dùng window.KQ_UI).
   Từ dùng chung: địa bàn (không "cơ sở"), thị phần MANI, số lượng trúng, giá trị trúng, không trúng, Điểm chính, "Đang xem: …".
   Tender Result 3.0 (11/12/2026) — bốn màn hình: Thị trường sản phẩm · Hợp đồng đang cung cấp · Tiến độ thầu · Đối thủ.
   Dữ liệu: gói v3 do mmh-backend ▸ tools/kqtt/build3.mjs dựng, tải sau khi đăng nhập (core.js ▸ KQ_DATA). Kho này không chứa dữ liệu. */
'use strict';
const ICONS = {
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
window.KQ_BOOT = async function () { const up = document.getElementById('upd'), main = document.getElementById('main');
  main.innerHTML = '<div class="colx"><div class="note" style="font-size:15px">Đang tải dữ liệu…</div></div>';
  try { const d = await window.KQ_DATA(kb => { up.textContent = 'Đang tải dữ liệu… ' + kb + ' KB'; });
    if (!d || d.v !== 3) { main.innerHTML = '<div class="colx"><div class="note" style="font-size:15px">Dữ liệu trên máy chủ đang được cập nhật sang bản mới. Vui lòng mở lại sau ít phút.</div></div>'; return; }
    START(d); } catch (e) { if (!document.getElementById('gate') || document.getElementById('gate').hidden) main.innerHTML = '<div class="colx"><div class="note" style="font-size:15px" title="' + KQ_ERRT(e) + '">Chưa tải được dữ liệu: ' + KQ_ERR(e) + '. Kiểm tra mạng rồi bấm Làm mới.</div></div>'; } };
function START(DT) {
  DT.icon = ICONS; if (window.KQ_TR) KQ_TR(DT);   /* tên nhóm hàng, loại, hình thức… theo ngôn ngữ (i18n/) */
  if (!DT.geo) { DT.geo = []; DT.MW = 200; DT.MH = 430; try { const t = window.VN_TOPO, [sx, sy] = t.transform.scale, [tx, ty] = t.transform.translate;
    const arcs = t.arcs.map(a => { let x = 0, y = 0; return a.map(([dx, dy]) => { x += dx; y += dy; return [x * sx + tx, y * sy + ty]; }); });
    const ring = r => { let pts = []; r.forEach((i, j) => { const a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; pts = pts.concat(j ? a.slice(1) : a); }); return pts; };
    const G = t.objects.new.geometries.map(gm => ({ n: gm.properties.n, polys: gm.type === 'Polygon' ? [gm.arcs.map(ring)] : gm.arcs.map(p => p.map(ring)) }));
    let x0 = 180, x1 = -180, y0 = 90, y1 = -90; for (const p of G) for (const pl of p.polys) for (const r of pl) for (const [x, y] of r) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    const c = Math.cos(16 * Math.PI / 180), k = 200 / ((x1 - x0) * c), P = ([x, y]) => ((x - x0) * c * k).toFixed(1) + ' ' + ((y1 - y) * k).toFixed(1);
    DT.MH = Math.ceil((y1 - y0) * k); DT.geo = G.map(p => [p.n, p.polys.map(pl => pl.map(r => 'M' + r.map(P).join('L') + 'Z').join('')).join('')]); } catch (e) {} }
  /* ───────── dùng chung ───────── */
  const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf0 = new Intl.NumberFormat(window.MLC || 'vi-VN', { maximumFractionDigits: 0 }), nf1 = new Intl.NumberFormat(window.MLC || 'vi-VN', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const N = v => nf0.format(Math.round(v)), P1 = v => nf1.format(v) + '%', pct = (a, b) => b ? a / b * 100 : 0;
  const title = s => (s = String(s || ''), s !== s.toUpperCase()) ? s : s.toLowerCase().replace(/(^|\s|\()(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const cap = s => { s = String(s || ''); return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; };
  const dmy = d => String(d).replace(/(\d{4})(\d\d)(\d\d)/, '$3/$2/$1');
  const CUR = window.KQ_CUR, fmtV = v => CUR.num(v), fmtU = v => CUR.money(v * CUR.r), U = v => CUR.num(v * CUR.r), PZ = v => CUR.price(v);   /* tiền: đồng (giá trị trúng) · USD (giá MMH) ⇒ đơn vị đang chọn (core.js KQ_CUR) */
  const fo = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
  /* 17/12/2026 (người dùng: "mọi ô tìm kiếm phải work và phải Smart Search"): bỏ dấu, từ gõ theo thứ tự bất kỳ, khớp ĐẦU từ (gõ dở vẫn ra),
     hiểu viết tắt (bv, bvdk, ttyt, rhm, tw, hn, hcm, sg, dn, hp, ct…); từ có chữ số (số TBMT, mã) khớp bất kỳ đoạn nào. smOk(q, chữ) — trùng luật smMatch của spec.js. */
  const SAB2 = { bv: 'benh vien', bvdk: 'benh vien da khoa', bvm: 'benh vien mat', tp: 'thanh pho', hcm: 'ho chi minh', tphcm: 'thanh pho ho chi minh', sg: 'ho chi minh', hn: 'ha noi', rhm: 'rang ham mat',
    ttyt: 'trung tam y te', dk: 'da khoa', dhyd: 'dai hoc y duoc', tw: 'trung uong', syt: 'so y te', dn: 'da nang', hp: 'hai phong', ct: 'can tho', cty: 'cong ty', tnhh: 'trach nhiem huu han' };
  const smT = q => fo(q).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean).flatMap(t => (SAB2[t] || t).split(' '));
  const smH = t => { const h = ' ' + fo(t).replace(/[^a-z0-9]+/g, ' ').trim() + ' '; return h + h.replace(/ rhm /g, ' rang ham mat ').replace(/ ttyt /g, ' trung tam y te ').replace(/ bv /g, ' benh vien ') + ' '; };
  const smOkT = (T, h) => T.every(t => /\d/.test(t) ? h.replace(/ /g, '').includes(t) : h.includes(' ' + t));
  const smOk = (q, text) => { const T = smT(q); return !T.length || smOkT(T, smH(text)); };
  const nk = s => fo(s).replace(/[^a-z0-9]+/g, ' ').replace(/\b(tp|thanh pho|tinh|benh vien|bv)\b/g, ' ').replace(/\s+/g, ' ').trim();
  const GR = DT.groups, GIX = new Map(GR.map((g, i) => [g.id, i])), SPN = Object.fromEntries(DT.spec.map(s => [s.id, s.name]));
  const mi = d => Math.floor(d / 1e4) * 12 + Math.floor(d / 100) % 100 - 1, miLb = i => MLM(i % 12 + 1, String(Math.floor(i / 12)).slice(2));
  const ymd2date = d => new Date(Math.floor(d / 1e4), Math.floor(d / 100) % 100 - 1, d % 100), days = (a, b) => Math.round((ymd2date(b) - ymd2date(a)) / 864e5);
  const TODAY = window.KQ_TODAY || (() => { const d = new Date(); return d.getFullYear() * 1e4 + (d.getMonth() + 1) * 100 + d.getDate(); })();
  const shiftDays = (d, n) => { const t = ymd2date(d); t.setDate(t.getDate() + n); return t.getFullYear() * 1e4 + (t.getMonth() + 1) * 100 + t.getDate(); };
  const R = DT.rows.map(a => { const h = DT.hosps[a[7]], dur = a[10], kq = dur > 12 ? 12 / dur : 1, g = GR[a[1]], b = DT.brands[a[3]];
    return { d: a[0], ym: Math.floor(a[0] / 100), gi: a[1], g: g.id, sp: g.sp, t: DT.types[a[2]], b, mani: b === 'MANI', q: a[4], p: a[5], v: a[6], qy: a[4] * kq, vy: a[6] * kq, ey: a[12] > 0 ? a[12] * kq : 0, eu: a[12] < 0,
      hi: a[7], hn: title(h[0]), prov: DT.provs[h[1]], reg: h[2], ht: h[3], w: a[8] >= 0 ? DT.wins[a[8]] : 'Chưa rõ nhà thầu', wn: a[8] >= 0 ? DT.winNpp[a[8]] : 0, ki: a[9], k: DT.pkgs[a[9]], dur, nm: DT.names[a[11]], est: a[12], via: a[13] >= 0 ? DT.wins[a[13]] : '' }; });
  const DURK = new Map(); for (const r of R) { if (r.dur > 0) { const m = /IB\d{8,}/i.exec(String(r.k || '')); if (m) DURK.set(m[0].toUpperCase(), r.dur); } }
  const ANCHOR = Math.max(...R.map(r => r.d));
  const FY0 = (TODAY % 1e4 >= 901 ? Math.floor(TODAY / 1e4) : Math.floor(TODAY / 1e4) - 1), fyNo = y => y - 1958, fyOfD = d => (d % 1e4 >= 901 ? Math.floor(d / 1e4) : Math.floor(d / 1e4) - 1);
  const RG = new Map(); for (const r of R) { let l = RG.get(r.g); if (!l) RG.set(r.g, l = []); l.push(r); }
  const ALLG = [['*mat', 'mat', 'Sản phẩm nhãn khoa'], ['*rang', 'rang', 'Sản phẩm nha khoa'], ['*', '', 'Tất cả sản phẩm']].map(([id, sp, name]) => ({ id, sp, name, short: name, unit: '', glyph: '', mmh: 1, all: 1 }));
  for (const g of ALLG) RG.set(g.id, R.filter(r => GR[r.gi].mmh && (!g.sp || r.sp === g.sp)));
  const HASE = new Set(R.filter(r => r.ey > 0).map(r => r.g)); for (const g of ALLG) if (RG.get(g.id).some(r => r.ey > 0)) HASE.add(g.id);
  let MODE = 'mk';
  const ST = { g: 'MK-DAO', per: '12m', perY: '', reg: '', mea: 'q', brand: '', prov: '', type: '', hosp: '', view: 'sh', shBy: 'b', gran: 'fy', mapBy: 'q' };
  const GLY = g => DT.icon[g.glyph] || '<circle cx="12" cy="12" r="6" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/>';
  const img = g => DT.img[g.id] ? `style="background-image:url(${DT.img[g.id]})"` : '', ico = g => DT.img[g.id] ? '' : `<svg viewBox="0 0 24 24" aria-hidden="true">${GLY(g)}</svg>`;
  function seg(el, items, cur, on) { el.innerHTML = items.map(([k, n]) => `<button aria-pressed="${String(k) === String(cur)}" data-k="${esc(k)}">${esc(n)}</button>`).join(''); $$('button', el).forEach(b => b.onclick = () => on(b.dataset.k)); }
  function agg(a, key, foc, val) { foc = foc || 'MANI'; const m = new Map(); for (const r of a) { const k = key(r); let o = m.get(k); if (!o) m.set(k, o = { k, q: 0, v: 0, e: 0, mq: 0, mv: 0, me: 0, uq: 0, x: 0, mx: 0, n: 0, hs: new Set(), ks: new Set() });
    const x = val ? val(r) : xOf(r); o.q += r.qy; o.v += r.vy; o.e += r.ey; o.x += x; o.n++; o.hs.add(r.hi); o.ks.add(r.ki); if (r.eu) o.uq += r.qy; if (r.b === foc) { o.mq += r.qy; o.mv += r.vy; o.me += r.ey; o.mx += x; } } return [...m.values()].sort((x, y) => y.x - x.x); }
  const tot = (a, foc, val) => agg(a, () => 1, foc, val)[0] || { q: 0, v: 0, e: 0, mq: 0, mv: 0, me: 0, uq: 0, x: 0, mx: 0, n: 0, hs: new Set(), ks: new Set() };
  function xOf(r) { return ST.mea === 'q' ? r.qy : ST.mea === 'm' ? r.ey : r.vy; }
  const meaN = () => ST.mea === 'q' ? 'Số lượng' : ST.mea === 'm' ? 'Giá trị' : 'Giá trị', meaL = () => ST.mea === 'q' ? 'số lượng' : ST.mea === 'm' ? 'giá MMH bán cho nhà phân phối' : 'giá trị trúng thầu';
  /* thẻ chi tiết khi rê chuột */
  const hc = $('#hc');
  function hov(el, fn) { el.addEventListener('mousemove', e => { if (el._hc !== 1) { hc.innerHTML = fn(); el._hc = 1; } hc.classList.add('on'); const w = hc.offsetWidth, h = hc.offsetHeight; let x = e.clientX + 16, y = e.clientY + 14; if (x + w > innerWidth - 8) x = e.clientX - w - 16; if (y + h > innerHeight - 8) y = Math.max(8, innerHeight - h - 8); hc.style.left = x + 'px'; hc.style.top = y + 'px'; });
    el.addEventListener('mouseleave', () => { hc.classList.remove('on'); el._hc = 0; }); }
  const hcList = (ttl, list, T, colOf) => list.length ? `<div class="t">${ttl}</div>` + list.map(o => `<div class="l"><span>${esc(o.k)}</span><i style="width:${Math.max(3, pct(o.x, list[0].x) * .54).toFixed(0)}px;background:${colOf ? colOf(o.k) : 'var(--oth)'}"></i><b>${P1(pct(o.x, T))}</b></div>`).join('') : '';
  /* số chạy */
  const CNT = {};
  function cnt(id, to, f) { const el = document.getElementById(id); if (!el) return; const from = CNT[id] == null ? to * .6 : CNT[id]; CNT[id] = to; if (matchMedia('(prefers-reduced-motion:reduce)').matches || from === to) { el.textContent = f(to); return; }
    const t0 = performance.now(), run = t => { const k = Math.min(1, (t - t0) / 420), e = 1 - Math.pow(1 - k, 3); el.textContent = f(from + (to - from) * e); if (k < 1) requestAnimationFrame(run); }; requestAnimationFrame(run); }
  /* khung chi tiết */
  let DRF = null;
  /* điều hướng: nút Quay lại của điện thoại / trình duyệt đi lùi đúng từng bước (khung chi tiết ⇒ hồ sơ ⇒ danh sách ⇒ tab trước) */
  const NS = []; let NSD = 0;
  const nPush = o => { NS.push(o); try { history.pushState({ kq: NS.length }, ''); } catch (e) { } };
  try { history.replaceState({ kq: 0 }, ''); } catch (e) { }
  function drawer(ttl, sub, tools, body) { const was = document.body.classList.contains('dro'); $('#drT').textContent = ttl; $('#drSub').textContent = sub; $('#drTools').innerHTML = tools || ''; $('#drSc').innerHTML = body; $('#drSc').scrollTop = 0; document.body.classList.add('dro'); if (!was) nPush({ k: 'dr' }); $('#drX').focus(); }
  const drClose0 = () => { document.body.classList.remove('dro'); DRF = null; };
  const drClose = user => { const t = NS[NS.length - 1]; if (t && t.k === 'dr' && !t.dead) { if (user === true) { NS.pop(); NSD++; drClose0(); history.back(); return; } t.dead = 1; } drClose0(); };
  $('#drX').onclick = () => drClose(true); $('#scrim').onclick = () => drClose(true);
  addEventListener('keydown', e => { if (e.key !== 'Escape') return; if ($('#pp').classList.contains('on')) $('#pp').classList.remove('on'); else if ($('#pop').classList.contains('on')) $('#pop').classList.remove('on'); else if (document.body.classList.contains('dro')) drClose(true); });
  addEventListener('click', e => { const p = $('#pop'); if (p.classList.contains('on') && !p.contains(e.target) && !e.target.closest('.perb')) p.classList.remove('on'); });

  /* ───────── chọn sản phẩm bằng hình ───────── */
  const g0 = () => GR[GIX.get(ST.g)] || ALLG.find(x => x.id === ST.g) || GR[0];
  const mos = g => { const L = GR.filter(x => x.mmh && (!g.sp || x.sp === g.sp) && DT.img[x.id]), ls = g.sp ? L.slice(0, 4) : ['MK-DAO', 'NK-MUI-KHOAN', 'NG-MANIPLER', 'NK-COMPOSITE'].map(k => L.find(x => x.id === k)).filter(Boolean); return `<span class="mos">${ls.map(x => `<i style="background-image:url(${DT.img[x.id]})"></i>`).join('')}</span>`; };
  const imgG = g => g.all ? '' : img(g), icoG = g => g.all ? mos(g) : ico(g);
  const G12 = new Map(GR.map(g => { const a = (RG.get(g.id) || []).filter(r => r.d > ANCHOR - 10000), q = a.reduce((s, r) => s + r.qy, 0), m = a.filter(r => r.mani).reduce((s, r) => s + r.qy, 0); return [g.id, { q, sh: pct(m, q), n: (RG.get(g.id) || []).length }]; }));
  for (const g of ALLG) { const a = RG.get(g.id).filter(r => r.d > ANCHOR - 10000), q = a.reduce((s, r) => s + r.ey, 0), m = a.filter(r => r.mani).reduce((s, r) => s + r.ey, 0); G12.set(g.id, { q, sh: pct(m, q), n: RG.get(g.id).length }); }
  const kq = v => v >= 1e6 ? nf1.format(v / 1e6) + ' triệu' : v >= 1e4 ? nf0.format(v / 1e3) + ' nghìn' : N(v);
  function openPP() { const pn = $('#ppPn');
    const paint = q => { const f = fo(q || '');
      pn.innerHTML = `<div class="hd"><h3>Chọn nhóm sản phẩm</h3><input id="ppQ" type="search" placeholder="Tìm nhóm sản phẩm" value="${esc(q || '')}" aria-label="Tìm nhóm sản phẩm"><button class="x" id="ppX" aria-label="Đóng">×</button></div><div class="spc">` +
        (ALLOK(MODE) && MODE !== 'map' && !f ? `<div style="grid-column:1/-1"><h4>Xem tổng</h4><div class="tiles">` + ALLG.map((g, i) => { const o = G12.get(g.id); return `<button class="tile" data-g="${g.id}" aria-pressed="${g.id === ST.g}" style="animation-delay:${i * 30}ms"><div class="ph">${mos(g)}</div><div class="tx"><div class="n">${esc(g.short)}</div><div class="f"><b>${CUR.short(o.q * CUR.r)}</b> ${CUR.unit()} / năm</div><div class="f">MANI <b>${P1(o.sh)}</b></div></div></button>`; }).join('') + `</div></div>` : '') +
        DT.spec.map(s => { const all = GR.filter(g => g.sp === s.id && (!f || smOk(q, g.name + ' ' + g.short + ' ' + (g.id || '')))), mm = all.filter(g => g.mmh), rel = all.filter(g => !g.mmh);
          if (!all.length) return ''; return `<div><h4>${esc(s.name)}</h4><div class="tiles">` + mm.map((g, i) => { const o = G12.get(g.id); return `<button class="tile" data-g="${g.id}" aria-pressed="${g.id === ST.g}" style="animation-delay:${i * 30}ms"><div class="ph" ${img(g)}>${ico(g)}</div><div class="tx"><div class="n">${esc(g.short)}</div><div class="f"><b>${kq(o.q)}</b> ${esc(g.unit)} / năm</div><div class="f">MANI <b>${P1(o.sh)}</b></div></div></button>`; }).join('') + `</div>` +
            (rel.length ? `<div class="rel"><span class="lab">Nhóm liên quan (MMH chưa có sản phẩm)</span>` + rel.map(g => `<button data-g="${g.id}" aria-pressed="${g.id === ST.g}"><svg viewBox="0 0 24 24">${GLY(g)}</svg>${esc(g.short)}</button>`).join('') + `</div>` : '') + `</div>`; }).join('') + `</div>`;
      $$('[data-g]', pn).forEach(b => b.onclick = () => { ST.g = b.dataset.g; ST.brand = ST.prov = ST.type = ST.hosp = ''; CP.b = ''; $('#pp').classList.remove('on'); render(); });
      $('#ppX').onclick = () => $('#pp').classList.remove('on'); const i = $('#ppQ'); i.oninput = () => { paint(i.value); const j = $('#ppQ'); j.focus(); j.setSelectionRange(j.value.length, j.value.length); }; };
    paint(''); $('#pp').classList.add('on'); $('#ppSc').onclick = () => $('#pp').classList.remove('on'); }
  /* 22/12/2026 (người dùng: "bên trái đã có chọn sản phẩm, đưa hết hình ảnh sản phẩm sang một chỗ, bỏ thông tin lặp"): MỘT hàng ảnh sản phẩm (tên ngắn dưới ảnh),
     nhóm đang chọn tô viền; "Tất cả …" và "Nhóm khác" (đổi chuyên khoa / nhóm liên quan) cùng hàng. Dùng chung mọi trang + Tender Map. */
  /* v40 (22/12/2026, người dùng: "phần chọn tất cả vẫn chưa có hình sản phẩm, thay bằng ảnh được không"): mọi lựa chọn đều là ô ảnh — Tất cả · Nhãn khoa · Nha khoa là ô ghép 4 ảnh sản phẩm;
     CÙNG một thanh ở mọi trang, chọn 1 lần, đổi trang vẫn giữ (trước: 3 trang có nút Chuyên khoa riêng, không theo nhóm sản phẩm). */
  const ALLOK = m => ['mk', 'ct', 'tp', 'nt', 'map'].includes(m);
  function prodBar() { const g = g0(), sp0 = g.id === '*' ? (GR[GIX.get(ST.gl)] || GR[0]).sp : g.sp, sp = sp0 === 'ngoai' ? 'mat' : sp0, all = ALLOK(MODE);   /* đang xem Tất cả ⇒ giữ hàng ảnh của chuyên khoa vừa xem để bấm tiếp */
    const al = ALLG.filter(x => x.id !== '*' || (all && MODE !== 'map'));
    let sib = sp ? GR.filter(x => x.mmh && (x.sp === sp || (sp === 'mat' && x.sp === 'ngoai'))) : []; if (!g.all && !g.mmh) sib = [g, ...sib];
    const tl = (x, cl, nm, pr) => `<button class="pi${cl}" data-g="${x.id}" aria-pressed="${pr}" title="${esc(x.name)}"><span class="im" ${imgG(x)}>${icoG(x)}</span><span class="pn">${esc(nm)}</span></button>`;
    /* v41 (22/12/2026, người dùng): các ô gộp nằm bên phải hàng sản phẩm, tên Sản phẩm nhãn khoa · Sản phẩm nha khoa · Tất cả sản phẩm */
    return `<div class="pst" role="group" aria-label="Nhóm sản phẩm">` + sib.map(x => tl(x, '', x.short || x.name, x.id === g.id)).join('') + (sib.length ? '<span class="pv0" aria-hidden="true"></span>' : '') +
      al.map(x => tl(x, ' al' + (x.sp && x.sp === sp && x.id !== g.id ? ' in' : ''), x.name, x.id === g.id)).join('') +
      `<button class="pi more" id="pbtn" title="Nhóm hàng liên quan và tìm nhóm sản phẩm"><span class="im"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="18" cy="12" r="1.6" fill="currentColor"/></svg></span><span class="pn">Nhóm khác</span></button></div>`; }
  function prodBarWire() { $('#pbtn').onclick = openPP; $$('.pst button[data-g]').forEach(b => { b.onclick = () => { ST.g = b.dataset.g; ST.brand = ST.prov = ST.type = ST.hosp = ''; CP.b = ''; render(); }; const x = GR[GIX.get(b.dataset.g)] || ALLG.find(z => z.id === b.dataset.g), o = G12.get(x.id);
      if (o) hov(b, () => `<h5>${esc(x.name)}</h5><div class="kv"><span>Dung lượng 12 tháng</span><b>${x.all ? CUR.short(o.q * CUR.r) + ' ' + CUR.unit() + ' theo giá MMH' : kq(o.q) + ' ' + esc(x.unit)}</b><span>Thị phần MANI</span><b>${P1(o.sh)}</b></div>`); });
    const a = $('.pst button[aria-pressed="true"]'); if (a && a.scrollIntoView && innerWidth < 760) a.scrollIntoView({ block: 'nearest', inline: 'center' }); }
  /* ───────── kỳ thời gian ───────── */
  const dOf = t => t.getUTCFullYear() * 1e4 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate(), dUt = (d, dm, dd) => new Date(Date.UTC(Math.floor(d / 1e4), Math.floor(d / 100) % 100 - 1 + dm, d % 100 + dd));
  const shD = (d, n) => dOf(dUt(d, 0, n)), shM = (d, n) => dOf(dUt(d, n, 0)), iso = d => String(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3'), DMIN = Math.min(...R.map(r => r.d));
  /* khung chung của mọi màn hình: tiêu đề · ô tìm · nút chọn · thời gian (từ ngày đến ngày) */
  /* Địa bàn · Nhà thầu · Đối thủ · Thông số kỹ thuật xem theo NĂM (dương lịch); năm tài chính chỉ ở 3 màn hình kết quả thầu */
  const YM = new Set(['cd', 'nt', 'cp', 'tc']), YNOW = Math.floor(ANCHOR / 1e4), curPer = () => YM.has(MODE) ? (ST.perY || 'y:' + YNOW) : ST.per, setPer = v => { if (/^(\d+m|d:\d+:\d+|all)$/.test(v)) { ST.per = ST.perY = v; return; } if (YM.has(MODE)) ST.perY = v; else ST.per = v; };
  /* 15/12/2026 (rà soát): kỳ dùng chung được (n tháng gần nhất · tự chọn ngày · tất cả) ⇒ áp cho MỌI trang, số giữa các trang khớp nhau. Năm dương lịch (4 trang phân tích) và năm tài chính / quý (3 trang kết quả thầu) vẫn giữ riêng như người dùng chốt 12/12/2026. */
  const TT = () => '';   /* v40: tên trang đã sáng ở thanh trên, không lặp lại */
  const perDates = () => { const pr = perRange(); return [pr.lo ? shD(pr.lo, 1) : DMIN, pr.hi]; }, perTxt = () => { const [a, b] = perDates(); return dmy(a) + ' đến ' + dmy(b); };
  function timeCtl() { const pr = perRange(), [a, b] = perDates(); return `<div class="ctl dts"><span>Từ ngày</span><input type="date" id="tcA" value="${iso(a)}" aria-label="Từ ngày"><span>đến</span><input type="date" id="tcB" value="${iso(b)}" aria-label="Đến ngày"><button class="perb" id="perb">${esc(pr.btn)}<span class="pr"> · ${dmy(a)} – ${dmy(b)}</span></button></div>`; }
  function timeWire() { const A = $('#tcA'), B = $('#tcB'), pb = $('#perb'); if (!pb) return; pb.onclick = e => { e.stopPropagation(); perPop(e.currentTarget); };
    const ch = () => { const a = +A.value.replace(/-/g, ''), b = +B.value.replace(/-/g, ''); if (a && b && a <= b) { setPer('d:' + a + ':' + b); render(); } }; A.onchange = ch; B.onchange = ch; }
  const qOf = (y, n) => { const sm = [9, 12, 3, 6][n - 1], sy = n <= 2 ? y : y + 1, e = sy * 12 + sm - 1 + 2; return { lo: sy * 1e4 + sm * 100, hi: Math.floor(e / 12) * 1e4 + (e % 12 + 1) * 100 + 31 }; };
  function perRange(per) { per = per || curPer(); let lo, hi, name, months = null, btn = '';
    if (per.startsWith('y:')) { const y = +per.slice(2); lo = (y - 1) * 1e4 + 1231; hi = Math.min(y * 1e4 + 1231, ANCHOR); name = 'Năm ' + y; months = hi < y * 1e4 + 1231 ? Math.floor(hi / 100) % 100 : 12; return { lo, hi, name, btn: name, months, prev: { lo: lo - 10000, hi: hi - 10000 }, suf: '' }; }
    if (per === '12m') { lo = ANCHOR - 10000; hi = ANCHOR; name = '12 tháng gần nhất'; months = 12; }
    else if (/^\d+m$/.test(per)) { const n = parseInt(per, 10); lo = shM(ANCHOR, -n); hi = ANCHOR; name = n % 12 ? n + ' tháng gần nhất' : (n / 12) + ' năm gần nhất'; months = n; }
    else if (per.startsWith('d:')) { const [, a, b] = per.split(':'); lo = shD(+a, -1); hi = +b; name = dmy(+a) + ' đến ' + dmy(+b); btn = 'Tự chọn'; months = Math.max(1, mi(hi) - mi(+a) + 1); }
    else if (per === 'all') { lo = 0; hi = ANCHOR; name = 'Tất cả'; }
    else if (per.startsWith('fy:')) { const y = +per.slice(3); lo = y * 1e4 + 831; hi = Math.min((y + 1) * 1e4 + 831, ANCHOR); name = 'FY' + fyNo(y); months = hi < (y + 1) * 1e4 + 831 ? mi(hi) - (y * 12 + 8) + 1 : 12; }
    else if (per.startsWith('q:')) { const [, y, n] = per.split(':'), r = qOf(+y, +n); lo = r.lo; hi = Math.min(r.hi, ANCHOR); name = 'Q' + n + ' FY' + fyNo(+y); months = 3; }
    else { const [, a, b] = per.split(':'); lo = +a * 100; hi = +b * 100 + 31; name = MLM(+a % 100, Math.floor(+a / 100)) + ' đến ' + MLM(+b % 100, Math.floor(+b / 100)); months = mi(hi) - mi(lo + 1) + 1; }
    return { lo, hi, name, btn: btn || (per.startsWith('c:') ? 'Tự chọn' : name), months, prev: per === 'all' ? null : { lo: lo - 10000, hi: hi - 10000 }, suf: months === 12 ? ' / năm' : '' }; }
  function perPop(btn) { const p = $('#pop'), fys = []; for (let y = FY0; y >= fyOfD(Math.min(...R.map(r => r.d))); y--) fys.push(y);
    const qs = []; for (const y of [FY0, FY0 - 1]) for (let n = 4; n >= 1; n--) if (qOf(y, n).lo < ANCHOR) qs.push([y, n]);
    
    const ys = []; for (let y = YNOW; y >= Math.floor(DMIN / 1e4); y--) ys.push(y);
    p.innerHTML = YM.has(MODE) ? `<h4>Năm</h4><div class="ops">${ys.map(y => `<button data-p="y:${y}">${y}</button>`).join('')}<button data-p="all">Tất cả</button></div>
      <h4>Gần đây</h4><div class="ops"><button data-p="3m">3 tháng</button><button data-p="6m">6 tháng</button><button data-p="12m">12 tháng</button><button data-p="24m">2 năm</button><button data-p="36m">3 năm</button></div>
      <h4>Tự chọn</h4><div class="cus">Từ ngày <input type="date" id="pcA" value="${iso(perDates()[0])}"> đến <input type="date" id="pcB" value="${iso(perDates()[1])}"> <button class="go" id="pcGo">Áp dụng</button></div>` : `<h4>Nhanh</h4><div class="ops"><button data-p="3m">3 tháng</button><button data-p="6m">6 tháng</button><button data-p="12m">12 tháng</button><button data-p="24m">2 năm</button><button data-p="36m">3 năm</button><button data-p="all">Tất cả</button></div>
      <h4>Năm tài chính (tháng 9 đến tháng 8)</h4><div class="ops">${fys.map(y => `<button data-p="fy:${y}">FY${fyNo(y)}</button>`).join('')}</div>
      <h4>Quý</h4><div class="ops">${qs.map(([y, n]) => `<button data-p="q:${y}:${n}">Q${n} FY${fyNo(y)}</button>`).join('')}</div>
      <h4>Tự chọn</h4><div class="cus">Từ ngày <input type="date" id="pcA" value="${iso(perDates()[0])}"> đến <input type="date" id="pcB" value="${iso(perDates()[1])}"> <button class="go" id="pcGo">Áp dụng</button></div>`;
    $$('[data-p]', p).forEach(b => { b.setAttribute('aria-pressed', b.dataset.p === curPer()); b.onclick = () => { setPer(b.dataset.p); p.classList.remove('on'); render(); }; });
    $('#pcGo').onclick = () => { const a = +$('#pcA').value.replace(/-/g, ''), b = +$('#pcB').value.replace(/-/g, ''); if (a && b && a <= b) { setPer('d:' + a + ':' + b); p.classList.remove('on'); render(); } };
    const r = btn.getBoundingClientRect(); p.style.top = (r.bottom + 6) + 'px'; p.style.left = Math.max(10, Math.min(r.right - 430, innerWidth - 440)) + 'px'; p.classList.add('on'); }

  /* ═════════ 1. THỊ TRƯỜNG SẢN PHẨM ═════════ */
  const sk = (skip, k) => skip === k || (Array.isArray(skip) && skip.includes(k));
  function rows(skip, prev, noPer) { const pr = perRange(), rg = prev ? pr.prev : pr; if (prev && !rg) return [];
    return (RG.get(ST.g) || []).filter(r => (noPer || (r.d > rg.lo && r.d <= rg.hi)) && (!ST.reg || r.reg === ST.reg) && (sk(skip, 'brand') || !ST.brand || r.b === ST.brand) && (sk(skip, 'prov') || !ST.prov || r.prov === ST.prov)
      && (sk(skip, 'type') || !ST.type || r.t === ST.type) && (sk(skip, 'hosp') || !ST.hosp || r.hn === ST.hosp)); }
  const FOC = () => ST.brand || 'MANI', unit = () => ST.mea === 'q' ? g0().unit : CUR.unit(), toV = v => ST.mea === 'm' ? v * CUR.r : v, fmtX = v => ST.mea === 'q' ? N(v) : CUR.num(toV(v));
  const short = v => ST.mea === 'q' ? kq(v) : CUR.short(toV(v));
  let TOP3 = [];
  function cls(b) { if (b === 'MANI') return 'm'; const i = TOP3.indexOf(b); if (i >= 0) return 'c' + (i + 1); if (b === 'Chưa rõ hãng') return 'u'; if (b === ST.brand) return 'f'; return 'o'; }
  const COL = { m: 'var(--mani)', c1: 'var(--c1)', c2: 'var(--c2)', c3: 'var(--c3)', f: 'var(--ink)', o: 'var(--oth)', u: 'var(--unk)' }, colB = b => COL[cls(b)];
  function stack(a, h, sc) { sc = sc || 1; const by = agg(a, r => r.b), T = by.reduce((s, o) => s + o.x, 0), segs = []; let o = 0, u = 0;
    for (const c of ['MANI', ...TOP3, ...(ST.brand && cls(ST.brand) === 'f' ? [ST.brand] : [])]) { const x = by.find(z => z.k === c); if (x && x.x > 0) segs.push([c, x.x]); }
    for (const x of by) { const c = cls(x.k); if (c === 'o') o += x.x; else if (c === 'u') u += x.x; }
    if (o) segs.push(['Hãng khác', o, 'o']); if (u) segs.push(['Chưa rõ hãng', u, 'u']);
    return { T, html: `<span class="stk"${h ? ` style="height:${h}px"` : ''}>` + segs.map(([b, x, c]) => { const p = pct(x, T), k = c || cls(b); return `<i class="${k}" data-b="${esc(c ? '·' : b)}" style="flex:${Math.max(x, T * .004)};background:${COL[k]}">${h ? '' : (b === 'MANI' || b === ST.brand) && p * sc >= 18 ? esc(b) + ' ' + nf0.format(p) + '%' : p * sc >= 7 ? nf0.format(p) + '%' : ''}</i>`; }).join('') + `</span>`, by }; }
  function chg(cur, prev, pts) { if (!prev) return ''; if (pts) { const p0 = prev < .001 ? 0 : prev, d = cur - p0; return Math.abs(d) < .05 ? ' · không đổi so với cùng kỳ năm trước' : ` · <span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? 'tăng' : 'giảm'} từ ${P1(p0)} thành ${P1(cur)}</span> so với cùng kỳ năm trước`; }
    const d = (cur - prev) / prev * 100; return Math.abs(d) < .5 ? 'Tương đương cùng kỳ năm trước' : `<span class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? 'Tăng' : 'Giảm'} ${nf0.format(Math.abs(d))}%</span> so với cùng kỳ năm trước`; }
  function mkBar() { const pr = perRange();
    $('#bar').innerHTML = prodBar() + `<div class="sp"></div><div class="ctl">Miền <div class="seg" id="sReg"></div></div><div class="ctl">Tính theo <div class="seg" id="sMea"></div></div>` + timeCtl();
    prodBarWire(); timeWire();
    seg($('#sReg'), [['', 'Toàn quốc'], ['Miền Bắc', 'Bắc'], ['Miền Trung', 'Trung'], ['Miền Nam', 'Nam']], ST.reg, k => { ST.reg = k; ST.prov = ''; render(); });
    seg($('#sMea'), MEAS(), ST.mea, k => { ST.mea = k; render(); }); }
  function MEAS() { const g = g0(), m = HASE.has(g.id) ? [['m', 'Giá MMH']] : []; return g.all ? [['v', 'Giá trúng thầu'], ...m] : [['q', 'Số lượng'], ['v', 'Giá trúng thầu'], ...m]; }
  function fltBar(f, clear) { $('#flt').innerHTML = f.length ? `<span class="lab">Đang lọc</span>` + f.map(([k, n]) => `<span class="f">${esc(n)}<button data-k="${k}" aria-label="Bỏ lọc ${esc(n)}">×</button></span>`).join('') + (f.length > 1 ? `<button class="clr">Bỏ mọi bộ lọc</button>` : '') : ''; $('#flt').hidden = !f.length;
    $$('#flt .f button').forEach(b => b.onclick = () => clear(b.dataset.k)); const c = $('#flt .clr'); if (c) c.onclick = () => clear('*'); }
  function mkRender() { const g = g0(), all = RG.get(g.id) || [], pr = perRange();
    if (!MEAS().some(([k]) => k === ST.mea)) ST.mea = g.all ? (HASE.has(g.id) ? 'm' : 'v') : 'q'; if (g.all || !g.mmh) ST.shBy = 'b';
    TOP3 = agg(all, r => r.b, 'MANI', g.all ? null : r => r.qy).filter(o => o.k !== 'MANI' && o.k !== 'Chưa rõ hãng').slice(0, 3).map(o => o.k);
    mkBar();
    const f = []; if (ST.brand) f.push(['brand', 'Hãng: ' + ST.brand]); if (ST.type) f.push(['type', 'Loại: ' + ST.type]); if (ST.prov) f.push(['prov', 'Tỉnh: ' + ST.prov]); if (ST.hosp) f.push(['hosp', 'Bệnh viện: '+ST.hosp]);
    fltBar(f, k => { if (k === '*') ST.brand = ST.type = ST.prov = ST.hosp = ''; else ST[k] = ''; render(); });
    const F = FOC();   /* v40: bỏ khối Cơ cấu theo hãng (cùng số với Thị phần ▸ Theo hãng) ⇒ bản đồ + địa bàn mua nhiều nhất hiện sẵn, không phải đổi tab */
    $('#main').className = 'main g3';
    $('#main').innerHTML = `<div class="colx"><div class="sec hero" id="hero"></div><div class="sec"><h2>Điểm chính</h2><ol class="pts" id="pts"></ol></div></div>
      <div class="colx"><div class="sec grow fit"><h2><span id="cTtl"></span></h2><div id="cSub" class="lgd" style="margin-bottom:6px"></div><div id="cv" class="cv"></div></div>
        <div class="sec"><h2>${g.all ? 'Cơ cấu theo nhóm sản phẩm' : 'Cơ cấu theo loại'}</h2><div class="rk ty" id="types"></div></div></div>
      <div class="colx"><div class="sec"><h2>Phân bố theo tỉnh<small><button class="mini" id="mQ">Dung lượng</button><button class="mini" id="mS">Thị phần ${esc(F)}</button></small></h2><div class="geo"><div class="mapw"><div class="map" id="map"></div><div class="mlg" id="mlg"></div></div><div class="side"><div class="rk pv" id="provs"></div><div class="tmln" id="tmln"></div></div></div></div>
        <div class="sec grow"><h2>Bệnh viện mua nhiều nhất<small id="hoN"></small></h2><div class="hbx" id="hosB"></div></div></div>`;
    mkHero(); mkPoints(); mkCenter(); mkHosp(); mkTypes(); mkGeo();
    const a = rows(), T = tot(a);
    $('#foot').innerHTML = `<span>Đang xem: <b>${N(T.n)}</b> mặt hàng trúng thầu trong <b>${N(T.ks.size)}</b> gói thầu · ${perTxt()}</span><button class="open" id="open">Xem danh sách hàng hóa trúng thầu</button><span class="nt">Nguồn: muasamcong, đến ${dmy(ANCHOR)}</span>`;
    $('#open').onclick = () => mkDrawer(rows(), pr.name); }
  /* 15/12/2026 (rà soát): thị phần trúng thầu trong kỳ nhảy mạnh theo vài gói lớn nhiều năm ⇒ thêm thị phần trong CÁC HỢP ĐỒNG ĐANG HIỆU LỰC tại ngày cuối kỳ
     (bắt đầu tháng sau ngày có kết quả, hết sau thời hạn hợp đồng; chưa rõ thời hạn ⇒ tạm tính 12 tháng như trang Hợp đồng), tính theo số lượng / giá trị mỗi năm. */
  function liveAt(ref) { const m = mi(ref); return rows('brand', false, true).filter(r => { const s = mi(r.d) + 1; return s <= m && m <= s + (r.dur || 12) - 1; }); }
  function liveBlk(g, pr) { const L = liveAt(pr.hi), vy = r => ST.mea === 'q' ? r.qy : ST.mea === 'm' ? r.ey : r.vy;
    let t = 0, m = 0, asm = 0; const ks = new Set(); for (const r of L) { const x = vy(r) || 0; t += x; if (r.mani) m += x; if (!r.dur) asm += x; ks.add(r.ki); }
    if (!t) return '';
    const p = pct(m, t), pa = pct(asm, t), bar = `<div class="sbar"><i class="m" style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i><i class="o"></i></div>`;
    return `<div class="blk"><div class="lab">MANI đang cung cấp${MDI('ac')}<small>hợp đồng còn hiệu lực tại ${dmy(pr.hi)}</small></div>
      <div class="big">${P1(p)}</div>${bar}<div class="cap"><b>${N(ks.size)}</b> gói còn hiệu lực · ${short(t)} ${esc(ST.mea === 'q' ? g.unit : CUR.su())} / năm${pa >= 10 ? ` · <span class="dq">${P1(pa)} chưa rõ thời hạn, tạm tính 12 tháng</span>` : ''}</div></div>`; }
  /* mức đầy đủ dữ liệu của 1 nhóm dòng: phần số lượng chưa rõ hãng · chưa rõ thời hạn hợp đồng */
  function dqOf(a) { let q = 0, ub = 0, ud = 0; for (const r of a) { const x = r.q || 0; q += x; if (r.b === 'Chưa rõ hãng') ub += x; if (!r.dur) ud += x; } return { b: pct(ub, q), d: pct(ud, q) }; }
  /* 22/12/2026 (người dùng): đầu màn hình = số gói thầu (theo số TBMT, không trùng) · số địa bàn · số tỉnh nổi rõ;
     Dung lượng thị trường 3 dòng: số lượng · giá trị theo giá trúng thầu thật · giá trị theo giá MMH bán NPP, mỗi dòng có thị phần MANI ngay dưới;
     thay đổi thị phần ghi "tăng từ a% lên b%" (không dùng "điểm"); ô hợp đồng đang hiệu lực đổi tên "MANI đang cung cấp" + ghi rõ cách tính. */
  const tbOf = k => { const s = String(DT.pkgs[k] || ''), m = /[A-Z]{2}\d{8,}/.exec(s.toUpperCase()); return m ? m[0] : s || 'k' + k; };
  function mkHero() { const g = g0(), pr = perRange(), a = rows('brand'), aP = rows('brand', true), T = tot(a), pv = tot(aP), hasP = aP.length > 0;
    const bar = p => `<div class="sbar"><i class="m" style="width:${Math.max(0, Math.min(100, p)).toFixed(1)}%"></i><i class="o"></i></div>`;
    const nTb = new Set([...T.ks].map(tbOf)).size, nPv = new Set(a.map(r => r.prov).filter(Boolean)).size, nB = new Set(a.filter(r => r.b !== 'Chưa rõ hãng').map(r => r.b)).size;
    let h = `<div class="kp3"><div><b id="hK">${N(nTb)}</b><span>gói thầu<small>theo số TBMT</small></span></div><div><b>${N(T.hs.size)}</b><span>bệnh viện mua<small>bệnh viện, TTYT…</small></span></div><div><b>${N(nPv)}</b><span>tỉnh thành<small>${N(nB)} hãng trúng</small></span></div></div>`;
    const hasE = HASE.has(g.id) && T.e > 0, unq = pct(T.uq, T.q);
    const MR = [];
    if (!g.all) MR.push(['q', 'Số lượng', N(T.q), esc(g.unit), T.q, pv.q, pct(T.mq, T.q), pct(pv.mq, pv.q), '']);
    MR.push(['v', 'Giá trị trúng thầu', CUR.short(T.v), CUR.unit(), T.v, pv.v, pct(T.mv, T.v), pct(pv.mv, pv.v), '']);
    if (hasE) MR.push(['m', 'Giá trị theo giá MMH bán cho nhà phân phối', CUR.short(T.e * CUR.r), CUR.unit(), T.e, pv.e, pct(T.me, T.e), pct(pv.me, pv.e),
      unq >= 3 ? `Chưa tính ${P1(unq)} số lượng vì chưa quy đổi được đơn vị.` : '']);
    const mrow = ([k, lb, vtxt, un, x, px, sh, psh, tip]) => `<div class="mrow${ST.mea === k ? ' on' : ''}"${tip ? ` title="${esc(tip)}"` : ''}><div class="ml">${lb}${MDI({ v: 'pa', m: 'pp' }[k])}</div><div class="mv"><b>${vtxt}</b> <small>${esc(un)}</small><span class="mc">${hasP && px ? chg(x, px) : ''}</span></div>${g.mmh ? `<div class="msh"><span>Thị phần MANI <b>${P1(sh)}</b></span> ${bar(sh)}<span class="mc">${hasP && px ? chg(sh, psh || .0001, 1).replace(/^ · /, '') : ''}</span></div>` : ''}</div>`;
    h += `<div class="blk"><div class="lab">Dung lượng thị trường${MDI('ms')}<small>${esc(pr.name)}</small></div>${MR.map(mrow).join('')}</div>`;
    if (!g.mmh) { const lead = agg(a, r => r.b).filter(o => o.k !== 'Chưa rõ hãng')[0]; h += `<div class="blk"><div class="lab">Hãng dẫn đầu</div><div class="big" style="font-size:26px">${lead ? esc(lead.k) : 'Chưa rõ'}</div><div class="chg">${lead ? P1(pct(lead.x, T.x))+' dung lượng thị trường. MMH chưa có sản phẩm trong nhóm này.' : ''}</div></div>`; }
    if (g.mmh && !g.all) h += liveBlk(g, pr);
    if (ST.brand && ST.brand !== 'MANI') { const b = tot(rows()); h += `<div class="blk"><div class="lab">${esc(ST.brand)}</div><div class="chg" style="font-size:14.5px;color:var(--txt)"><b style="color:var(--ink)">${fmtX(b.x)}</b> ${esc(unit())}${pr.suf}, chiếm <b style="color:var(--ink)">${P1(pct(b.x, T.x))}</b> dung lượng thị trường</div></div>`; }
    $('#hero').innerHTML = h; cnt('hK', nTb, N); }
  function mkPoints() { const g = g0(), a = rows('brand'), T = tot(a), L = [];
    if (!T.n) { $('#pts').innerHTML = '<li><span>Chưa có kết quả trúng thầu trong phạm vi đang chọn.</span></li>'; return; }
    const br = agg(a, r => r.b), comp = br.filter(o => o.k !== 'MANI' && o.k !== 'Chưa rõ hãng'), mI = br.findIndex(o => o.k === 'MANI'), sq = pct(T.mq, T.q), sv = pct(T.mv, T.v);
    const se = pct(T.me, T.e);
    if (g.all) L.push(`MANI ${mI === 0 ? 'đứng đầu' : mI > 0 ? 'đứng thứ ' + (mI + 1) : 'chưa có kết quả trúng thầu'} về ${meaL()}: ${T.e ? `<b>${P1(se)}</b> theo giá MMH (${CUR.short(T.me * CUR.r)} / ${CUR.short(T.e * CUR.r)} ${CUR.unit()}), ` : ''}<b>${P1(sv)}</b> giá trị trúng thầu.`);
    else if (g.mmh) L.push(`MANI ${mI === 0 ? 'đứng đầu' : mI > 0 ? 'đứng thứ ' + (mI + 1) : 'chưa có kết quả trúng thầu'} về ${meaL()}: <b>${P1(sq)}</b> số lượng, <b>${P1(sv)}</b> giá trị${T.e ? `, <b>${P1(se)}</b> theo giá MMH` : ''}.`);
    const pk = agg(a.filter(r => r.k), r => r.ki)[0];
    if (pk && pct(pk.x, T.x) >= 15) { const r0 = a.find(r => r.ki === pk.k); L.push(`Một gói thầu của <b>${esc(r0.hn)}</b> (tháng ${r0.ym % 100}/${Math.floor(r0.ym / 100)}) chiếm <b>${P1(pct(pk.x, T.x))}</b> dung lượng trong kỳ${g.mmh ? (pk.mx ? `, trong đó MANI trúng ${P1(pct(pk.mx, pk.x))}` : ', MANI không trúng') : ''}. Số liệu kỳ đang xem phụ thuộc nhiều vào gói này.`); }
    if (comp[0]) L.push(`${g.mmh ? 'Đối thủ lớn nhất' : 'Hãng lớn nhất'} là <b>${esc(comp[0].k)}</b>, chiếm <b>${P1(pct(comp[0].x, T.x))}</b> dung lượng${comp[1] ? `, tiếp theo là ${esc(comp[1].k)} (${P1(pct(comp[1].x, T.x))})` : ''}${comp[2] ? ` và ${esc(comp[2].k)} (${P1(pct(comp[2].x, T.x))})` : ''}.`);
    const pr = agg(rows(['brand', 'prov']), r => r.prov).filter(o => o.k);
    if (!ST.prov && pr.length > 2) { const TT = pr.reduce((s, o) => s + o.x, 0), big = pr.slice(0, 8).filter(o => o.x > TT * .02), lo = big.slice().sort((x, y) => pct(x.mx, x.x) - pct(y.mx, y.x))[0], hi = big.slice().sort((x, y) => pct(y.mx, y.x) - pct(x.mx, x.x))[0];
      L.push(`<b>${esc(pr[0].k)}</b> và <b>${esc(pr[1].k)}</b> chiếm <b>${P1(pct(pr[0].x + pr[1].x, TT))}</b> dung lượng.${g.mmh ? ` Thị phần MANI cao nhất ở ${esc(hi.k)} (${P1(pct(hi.mx, hi.x))}) và thấp nhất ở ${esc(lo.k)} (${P1(pct(lo.mx, lo.x))}).` : ''}`); }
    const ty = agg(rows(['brand', 'type']), tyK()).filter(o => !/^(Chưa rõ|Unknown)/.test(o.k)), cut = s => s.replace(/\s*\(.*$/, '');
    if (!ST.type && ty.length > 1) { const TT = ty.reduce((s, o) => s + o.x, 0), w = ty.filter(o => o.x > TT * .02).sort((x, y) => pct(x.mx, x.x) - pct(y.mx, y.x));
      L.push(`<b>${esc(cut(ty[0].k))}</b> là ${g.all ? 'nhóm' : 'loại'} có dung lượng lớn nhất, chiếm ${P1(pct(ty[0].x, TT))}.${g.mmh && w.length > 1 ? ` Thị phần MANI cao nhất ở ${esc(cut(w[w.length - 1].k))} (${P1(pct(w[w.length - 1].mx, w[w.length - 1].x))}), thấp nhất ở ${esc(cut(w[0].k))} (${P1(pct(w[0].mx, w[0].x))}).` : ''}`); }
    const unk = br.find(o => o.k === 'Chưa rõ hãng'); if (unk && pct(unk.x, T.x) >= 5) L.push(`Còn <b>${P1(pct(unk.x, T.x))}</b> dung lượng chưa xác định được hãng từ hồ sơ.`);
    $('#pts').innerHTML = L.slice(0, innerHeight >= 1000 || innerWidth < 1160 ? 5 : 4).map((s, i) => `<li style="animation-delay:${i * 50}ms"><span>${s}</span></li>`).join(''); }
  function legend() { const F = FOC(); return [['MANI', 'm'], ...TOP3.map(b => [b, cls(b)]), ...(ST.brand && cls(ST.brand) === 'f' ? [[ST.brand, 'f']] : []), ['Hãng khác', 'o'], ['Chưa rõ hãng', 'u']].map(([b, c]) => `<span><i style="background:${COL[c]}"></i>${esc(b)}</span>`).join(''); }
  function linkHover(root) { $$('[data-b]', root).forEach(el => { el.addEventListener('mouseenter', () => { const b = el.dataset.b; $$('[data-b]').forEach(x => x.classList.toggle('dim', x.dataset.b !== b)); }); el.addEventListener('mouseleave', () => $$('.dim').forEach(x => x.classList.remove('dim'))); }); }
  function mkCenter() { const g = g0(), F = FOC(), cv = $('#cv'), pr = perRange();
    { const sub = !g.all && g.mmh ? [['b', 'Theo hãng'], ['p', 'Theo khoảng giá']] : [['b', 'Theo hãng']];
      $('#cTtl').textContent = 'Thị phần'; $('#cSub').innerHTML = `<span class="seg sm" id="sShBy"></span><span style="margin-left:auto">${esc(pr.name)} · theo ${meaL()}</span>`;
      if (sub.length < 2) $('#sShBy').hidden = true; seg($('#sShBy'), sub, ST.shBy, k => { ST.shBy = k; mkCenter(); });
      cv.style.display = 'block'; cv.style.justifyContent = '';
      if (ST.shBy === 'p' && !g.all && g.mmh) shPrice(cv, g, F, pr); else shBrand(cv, g, F, pr); } }
  function mkHosp() { const cv = $('#hosB'); {
      const a = rows(['brand', 'hosp']), hA = agg(a, r => r.hn), hs = hA.slice(0, innerWidth < 1160 ? 8 : 10), mx = hs[0] ? hs[0].x : 1, T = a.reduce((s, r) => s + xOf(r), 0);
      $('#hoN').textContent = N(hA.length)+' bệnh viện';
      cv.innerHTML = `<div class="lgd" style="margin-bottom:4px">${legend()}</div>` + hs.map((o, i) => { const ar = a.filter(r => r.hn === o.k), s = stack(ar, 14), lead = s.by.filter(x => x.k !== 'Chưa rõ hãng')[0]; o.ar = ar; o.s = s;
        return `<button class="hrow" data-i="${i}" aria-pressed="${ST.hosp === o.k}"><span class="n">${esc(o.k)}<small>${esc(ar[0].prov)}</small></span><span style="display:block;width:${Math.max(3, pct(o.x, mx)).toFixed(1)}%">${s.html}</span><span class="v">${short(o.x)}</span><span class="w">${lead ? esc(lead.k) + ' ' + nf0.format(pct(lead.x, s.T)) + '%' : ''}</span></button>`; }).join('') + `<div class="note">${N(hs.length)} bệnh viện này chiếm ${P1(pct(hs.reduce((s, o) => s + o.x, 0), T))} dung lượng trong kỳ.</div>`;
      $$('.hrow', cv).forEach(el => { const o = hs[+el.dataset.i]; el.onclick = () => { ST.hosp = ST.hosp === o.k ? '' : o.k; render(); };
        hov(el, () => { const last = o.ar.slice().sort((x, y) => y.d - x.d)[0], end = last.dur ? miLb(mi(last.d) + last.dur) : ''; return `<h5>${esc(o.k)}</h5><div class="s">${esc(o.ar[0].prov)} · ${esc(o.ar[0].ht || '')}</div><div class="kv"><span>Dung lượng trong kỳ</span><b>${fmtX(o.x)} ${esc(unit())}</b><span>Số gói thầu</span><b>${N(o.ks.size)}</b><span>Kết quả gần nhất</span><b>${dmy(last.d)}</b>${end ? `<span>Hợp đồng gần nhất đến</span><b>${end}</b>` : ''}</div>${hcList('Hãng đang trúng', o.s.by.slice(0, 5), o.s.T, colB)}${hcList('Nhà thầu', agg(o.ar, r => r.w).slice(0, 3), o.s.T)}`; }); }); linkHover(cv); } }
  /* 22/12/2026 (người dùng): mục Thị phần = 2 cách xem trong kỳ đang chọn (năm / khoảng ngày ở trên áp cho mọi phần):
     Theo hãng (biểu đồ tròn + bảng, so cùng kỳ năm trước) · Theo khoảng giá (cùng tổng + cùng thị phần; giá cao / trung bình / thấp so với giá giữa của từng loại). */
  /* v46 (22/12/2026, người dùng: "đưa dung lượng thị trường vào giữa, to lên; phần trăm nhỏ lại; khoảng giá nhìn không hiểu, tạo lại"): giữa vòng = dung lượng, dưới là thị phần hãng đang xem;
     khoảng giá = khoảng tiền thật (dưới 100 nghìn, 100 đến 200 nghìn…), mỗi khoảng 1 thanh: MANI và hãng khác. */
  function donut(parts, T0, f, c, lb) { const T = parts.reduce((s, o) => s + o.x, 0) || 1, R0 = 100, W = 25, C = 2 * Math.PI * R0; let off = 0, s = `<svg viewBox="0 0 240 240" class="dn dnx" role="img" aria-label="${esc(lb)}">`;
    for (const o of parts) { const q = o.x / T; if (q > .002) { const len = q * C, gp = parts.length > 1 && len > 7 ? 2.5 : 0;
        s += `<circle cx="120" cy="120" r="${R0}" fill="none" stroke="${o.c}" stroke-width="${W}" stroke-dasharray="${(len - gp).toFixed(2)} ${(C - len + gp).toFixed(2)}" stroke-dashoffset="${(-off * C - gp / 2).toFixed(2)}" transform="rotate(-90 120 120)" data-k="${esc(o.k)}"/>`; }
      off += q; }
    const t0 = short(T0), i0 = t0.search(/[^\d.,<]/), n0 = i0 < 0 ? t0 : t0.slice(0, i0).trim(), u = ((i0 < 0 ? '' : t0.slice(i0).trim() + ' ') + unit()).trim(), z = n0.length > 5 ? 40 : n0.length > 4 ? 46 : 56;
    return s + `<text x="120" y="118" text-anchor="middle" class="dnt" style="font-size:${z}px">${n0}</text><text x="120" y="141" text-anchor="middle" class="dnu">${esc(u)}</text><text x="120" y="166" text-anchor="middle" class="dns" style="fill:${c}">${esc(f)}</text></svg>`; }
  function shBrand(cv, g, F, pr) { const a = rows('brand'), by = agg(a, r => r.b), T = by.reduce((s, o) => s + o.x, 0), aP = rows('brand', true), pB = agg(aP, r => r.b), pT = pB.reduce((s, o) => s + o.x, 0), pX = new Map(pB.map(o => [o.k, o.x]));
    if (!T) { cv.innerHTML = '<div class="note">Chưa có kết quả trúng thầu trong kỳ đang chọn.</div>'; return; }
    const keys = ['MANI', ...TOP3]; if (ST.brand && !keys.includes(ST.brand) && ST.brand !== 'Chưa rõ hãng') keys.push(ST.brand);
    const parts = [], oth = []; let ox = 0; { const nT = innerWidth < 1160 ? 5 : 8; for (const o of by) { if (keys.length >= nT) break; if (o.k !== 'Chưa rõ hãng' && !keys.includes(o.k)) keys.push(o.k); } }
    for (const o of by) { if (o.k === 'Chưa rõ hãng') continue; if (keys.includes(o.k)) parts.push({ k: o.k, x: o.x, c: colB(o.k) }); else { ox += o.x; oth.push(o); } }
    parts.sort((x, y) => x.k === 'MANI' ? -1 : y.k === 'MANI' ? 1 : y.x - x.x);
    const pOth = oth.reduce((s, o) => s + (pX.get(o.k) || 0), 0);
    if (ox) parts.push({ k: '·oth', n: N(oth.length) + ' hãng khác', x: ox, c: 'var(--oth)', px: pOth });
    const unk = by.find(o => o.k === 'Chưa rõ hãng'); if (unk) parts.push({ k: 'Chưa rõ hãng', x: unk.x, c: 'var(--unk)' });
    const fx = (by.find(o => o.k === F) || { x: 0 }).x;
    const cmp = (cur, prv) => { if (!pT || prv == null) return '<span class="pv">—</span>'; const d = cur - prv; return `<span class="pv">${P1(prv)}${Math.abs(d) >= .05 ? ` <small class="${d > 0 ? 'up' : 'dn'}">${d > 0 ? '▲' : '▼'} ${nf1.format(Math.abs(d))}</small>` : ''}</span>`; };
    let h = `<div class="shw"><div class="shd">${donut(parts, T, F + ' ' + P1(pct(fx, T)), F === 'MANI' ? 'var(--maniT)' : 'var(--ink)', 'Dung lượng thị trường theo hãng')}<div class="shdc">Dung lượng thị trường<br>${esc(pr.name)}</div></div>
      <div class="shl"><div class="hd"><span>Hãng</span><span>${meaN()}</span><span>Thị phần</span><span>Cùng kỳ năm trước</span></div>` +
      parts.map(p => { const sh = pct(p.x, T), prv = p.k === '·oth' ? (pT ? pct(p.px, pT) : null) : (pX.has(p.k) ? pct(pX.get(p.k), pT) : (pT ? 0 : null));
        return `<button class="shr${p.k === F ? ' me' : ''}" data-k="${esc(p.k)}" aria-pressed="${ST.brand === p.k}"${p.k === '·oth' ? ' disabled' : ''}><span class="n"><i class="dot" style="background:${p.c}"></i><span>${esc(p.n || p.k)}</span></span><span class="v">${short(p.x)}</span><span class="p">${P1(sh)}</span>${cmp(sh, prv)}</button>`; }).join('') +
      (oth.length ? `<div class="shx">Hãng khác: ${oth.slice(0, 6).map(o => `${esc(o.k)} ${P1(pct(o.x, T))}`).join(' · ')}${oth.length > 6 ? ' …' : ''}</div>` : '') + `</div></div>`;
    cv.innerHTML = h;
    $$('.shr[data-k]:not([disabled])', cv).forEach(b => { const k = b.dataset.k; b.onclick = () => { ST.brand = ST.brand === k ? '' : k; render(); }; });
    $$('circle[data-k]', cv).forEach(el => { const k = el.dataset.k, p = parts.find(z => z.k === k); if (!p) return; hov(el, () => `<h5>${esc(p.n || k)}</h5><div class="kv"><span>${meaN()}</span><b>${fmtX(p.x)} ${esc(unit())}</b><span>Thị phần</span><b>${P1(pct(p.x, T))}</b></div>${k === '·oth' ? hcList('Gồm', oth.slice(0, 8), T, colB) : hcList('Bệnh viện mua nhiều nhất', agg(a.filter(r => r.b === k), r => r.hn).slice(0, 4), p.x)}`); }); }
  /* Theo khoảng giá: cùng tổng dung lượng + cùng thị phần với Theo hãng. Mốc giá = số tròn gần các phân vị 25 · 50 · 75 % số lượng của nhóm / loại đang xem (mọi thời gian ⇒ đổi kỳ không đổi mốc);
     dòng chỉ có thành tiền ⇒ đơn giá = thành tiền ÷ số lượng, không có cả hai ⇒ "Chưa có giá". */
  const puOf = r => r.p > 0 ? r.p : r.v > 0 && r.q > 0 ? r.v / r.q : 0;
  const PU = () => CUR.unit() === 'USD' ? CUR.r : 1, pF1 = v => PU() !== 1 ? [String(+v.toPrecision(2)).replace('.', window.MLC === 'en-US' ? '.' : ','), 'USD'] : v >= 1e6 ? [nf1.format(v / 1e6).replace(/[.,]0$/, ''), 'triệu'] : [nf1.format(v / 1e3).replace(/[.,]0$/, ''), 'nghìn'], PF = v => pF1(v).join(' ');
  const PFR = (x, y) => { const a = pF1(x), b = pF1(y); return `${a[1] === b[1] ? a[0] : a.join(' ')} đến ${b.join(' ')}`; };
  function pCuts(g) { const L = (RG.get(ST.g) || []).filter(r => (!ST.type || r.t === ST.type) && r.q > 0 && puOf(r) > 0).map(r => [puOf(r) / PU(), r.q]).sort((x, y) => x[0] - y[0]), Tq = L.reduce((s, x) => s + x[1], 0), out = [];
    const nice = v => { const e = Math.pow(10, Math.floor(Math.log10(v))); let b = e; for (const k of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (Math.abs(Math.log(k * e / v)) < Math.abs(Math.log(b / v))) b = k * e; return b; };
    for (const q of [.25, .5, .75]) { let c = 0; for (const [p, n] of L) { c += n; if (c >= Tq * q) { const v = nice(p); if (!out.length || v >= out[out.length - 1] * 1.4) out.push(v); break; } } }
    return out; }
  function shPrice(cv, g, F, pr) { const base = rows('brand').filter(r => xOf(r) > 0), T = base.reduce((s, r) => s + xOf(r), 0), cut = pCuts(g);
    if (!T || !cut.length || !base.some(puOf)) { cv.innerHTML = '<div class="note">Chưa có hàng hóa trúng thầu kèm đơn giá trong kỳ đang chọn.</div>'; return; }
    const RMP = { 2: ['var(--p1)', 'var(--p4)'], 3: ['var(--p1)', 'var(--p3)', 'var(--p4)'], 4: ['var(--p1)', 'var(--p2)', 'var(--p3)', 'var(--p4)'] }[cut.length + 1];
    const B = cut.map((c, i) => ({ k: 'b' + i, n: i ? PFR(cut[i - 1], c) : `Dưới ${PF(c)}`, c: RMP[i] })).concat([{ k: 'b' + cut.length, n: `Từ ${PF(cut[cut.length - 1])} trở lên`, c: RMP[cut.length] }, { k: 'na', n: 'Chưa có giá', c: 'var(--unk)' }]);
    B.forEach(o => { o.x = 0; o.m = 0; o.by = new Map(); });
    for (const r of base) { const u = puOf(r) / PU(), o = u ? B[cut.filter(c => u >= c).length] : B[B.length - 1], x = xOf(r); o.x += x; if (r.b === F) o.m += x; o.by.set(r.b, (o.by.get(r.b) || 0) + x); }
    const L = B.filter(o => o.x > 0), TM = L.reduce((s, o) => s + o.m, 0), mx = Math.max(...L.map(o => o.x));
    cv.innerHTML = `<div class="shw p2"><div class="shd">${donut(L, T, F + ' ' + P1(pct(TM, T)), F === 'MANI' ? 'var(--maniT)' : 'var(--ink)', 'Dung lượng thị trường theo khoảng giá')}<div class="shdc">Dung lượng thị trường<br>${esc(pr.name)}</div></div>
      <div class="pbs"><div class="pbl"><span>Đơn giá trúng thầu${PU() === 1 ? ' (đồng)' : ''} / ${esc(g.unit)}</span><span><i style="background:${colB(F)}"></i>${esc(F)}</span><span><i style="background:var(--oth)"></i>Hãng khác</span></div>` +
      L.map(o => { const bs = [...o.by.entries()].filter(z => z[0] !== F && z[0] !== 'Chưa rõ hãng').sort((u, v) => v[1] - u[1]).slice(0, 3), s = pct(o.m, o.x);
        return `<div class="pbr" data-k="${o.k}"><div class="a"><i class="dot" style="background:${o.c}"></i><b>${o.n}</b><span>${short(o.x)} ${esc(unit())} · ${P1(pct(o.x, T))} thị trường</span></div>
          <div class="b"><span class="tr" style="width:${Math.max(2, pct(o.x, mx)).toFixed(1)}%">${o.m ? `<i style="flex:${o.m};background:${colB(F)}"></i>` : ''}${o.x > o.m ? `<i style="flex:${o.x - o.m};background:var(--oth)"></i>` : ''}</span></div>
          <div class="c"><b>${esc(F)} ${P1(s)}</b>${bs.length ? ' · ' + bs.map(([b, x]) => esc(b) + ' ' + nf0.format(pct(x, o.x)) + '%').join(' · ') : ''}</div></div>`; }).join('') + `</div></div>`;
    $$('circle[data-k]', cv).forEach(el => { const o = L.find(z => z.k === el.dataset.k); if (o) hov(el, () => `<h5>${o.n}</h5><div class="kv"><span>${meaN()}</span><b>${fmtX(o.x)} ${esc(unit())}</b><span>Tỷ trọng</span><b>${P1(pct(o.x, T))}</b><span>Thị phần ${esc(F)}</span><b>${P1(pct(o.m, o.x))}</b></div>`); }); }
  function tyK() { return g0().all ? r => GR[r.gi].short : r => r.t; }
  function mkTypes() { const F = FOC(), a = rows(['brand', 'type']), K = tyK(), GA = g0().all, all0 = agg(a, K, F), NT = all0.length > 6 ? 5 : 6, all = all0.slice(0, NT), max = Math.max(1, ...all.map(o => o.x));
    let h = `<div class="hd"><span>${GA ? 'Nhóm' : 'Loại'}</span><span></span><span>${meaN()}</span><span>Thị phần ${esc(F)}</span><span></span></div>`;
    h += all.map(o => { const sp = pct(o.mx, o.x); return `<button aria-pressed="${!GA && ST.type === o.k}" data-k="${esc(o.k)}"><span class="n"><span>${esc(o.k)}</span></span><span class="tr"><i style="width:${pct(o.x, max).toFixed(1)}%;background:var(--steel)"></i></span><span class="v">${short(o.x)}</span><span class="ms"><i style="width:${sp.toFixed(1)}%;background:${colB(F)}"></i><i class="o"></i></span><span class="p">${P1(sp)}</span></button>`; }).join('');
    if (all0.length > NT) { const rs = all0.slice(NT), x = rs.reduce((s, o) => s + o.x, 0), mx = rs.reduce((s, o) => s + o.mx, 0), sp = pct(mx, x); h += `<div class="more"><span class="n"><span>${N(rs.length)} ${GA ? 'nhóm' : 'loại'} còn lại</span></span><span class="tr"><i style="width:${pct(x, max).toFixed(1)}%;background:var(--oth)"></i></span><span class="v">${short(x)}</span><span class="ms"><i style="width:${sp.toFixed(1)}%;background:${colB(F)}"></i><i class="o"></i></span><span class="p">${P1(sp)}</span></div>`; }
    $('#types').innerHTML = h;
    $$('#types button[data-k]').forEach(b => { const k = b.dataset.k; b.onclick = () => { if (GA) { const x = GR.find(z => z.short === k); if (x) { nPush({ k: 'g', g: ST.g, y: scrollY }); ST.g = x.id; ST.brand = ST.prov = ST.type = ST.hosp = ''; render(); } return; } ST.type = ST.type === k ? '' : k; render(); };
      hov(b, () => { const ar = a.filter(r => K(r) === k), t = tot(ar, F); return `<h5>${esc(k)}</h5><div class="kv"><span>Dung lượng</span><b>${fmtX(t.x)} ${esc(unit())}</b><span>Thị phần ${esc(F)}</span><b>${P1(pct(t.mx, t.x))}</b><span>Số bệnh viện mua</span><b>${N(t.hs.size)}</b></div>${hcList('Hãng', agg(ar, r => r.b).slice(0, 5), t.x, colB)}${hcList('Bệnh viện mua nhiều nhất', agg(ar, r => r.hn).slice(0, 3), t.x)}`; }); }); }
  function mkGeo() { const F = FOC(), a = rows(['brand', 'prov']), all = agg(a, r => r.prov, F).filter(o => o.k), by = new Map(all.map(o => [o.k, o])), share = ST.mapBy === 's', vOf = o => share ? pct(o.mx, o.x) : o.x;
    const vals = all.map(vOf).filter(v => v > 0).sort((x, y) => x - y), qt = k => vals[Math.floor((vals.length - 1) * k)] || 0, cuts = share ? [20, 40, 60, 80] : [.2, .4, .6, .8].map(qt), col = o => !o ? 'var(--soft)' : (share && !o.mx) ? 'var(--b1)' : 'var(--b' + (1 + cuts.filter(c => vOf(o) > c).length) + ')';
    let s = `<svg viewBox="-2 -2 ${DT.MW + 4} ${DT.MH + 4}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bản đồ theo tỉnh">`; DT.geo.forEach(([n, d], i) => { s += `<path d="${d}" fill="${col(by.get(n))}" class="${ST.prov === n ? 's' : ''}" data-i="${i}"/>`; });
    const sp = DT.geo.find(x => x[0] === ST.prov); if (sp) s += `<path d="${sp[1]}" fill="none" class="s" style="pointer-events:none"/>`; $('#map').innerHTML = s + '</svg>';
    const card = n => { const o = by.get(n); if (!o) return `<h5>${esc(n)}</h5><div class="s">Chưa có kết quả trong kỳ</div>`; const ar = a.filter(r => r.prov === n); return `<h5>${esc(n)}</h5><div class="kv"><span>Dung lượng</span><b>${fmtX(o.x)} ${esc(unit())}</b><span>Thị phần ${esc(F)}</span><b>${P1(pct(o.mx, o.x))}</b><span>Số bệnh viện mua</span><b>${N(o.hs.size)}</b></div>${hcList('Bệnh viện mua nhiều nhất', agg(ar, r => r.hn).slice(0, 4), o.x)}${hcList('Hãng', agg(ar, r => r.b).slice(0, 4), o.x, colB)}<div class="ft">Bấm để lọc theo tỉnh này</div>`; };
    $$('#map path[data-i]').forEach(p => { const n = DT.geo[+p.dataset.i][0]; p.onclick = () => { ST.prov = ST.prov === n ? '' : n; render(); }; hov(p, () => card(n)); });
    $('#mlg').innerHTML = (share ? ['0', '20', '40', '60', '80%'] : ['Thấp', '', '', '', 'Cao']).map((t, i) => `<i style="background:var(--b${i + 1})"></i>${t ? `<span>${t}</span>` : ''}`).join('');
    $('#mQ').setAttribute('aria-pressed', !share); $('#mS').setAttribute('aria-pressed', share); $('#mQ').onclick = () => { ST.mapBy = 'q'; mkGeo(); }; $('#mS').onclick = () => { ST.mapBy = 's'; mkGeo(); };
    const list = all.slice(0, innerWidth < 1160 ? 7 : innerHeight < 800 ? 5 : innerHeight >= 860 ? 8 : 7); if (ST.prov && !list.some(o => o.k === ST.prov) && by.get(ST.prov)) list[list.length - 1] = by.get(ST.prov);
    $('#provs').innerHTML = `<div class="hd"><span>Tỉnh, thành</span><span>${meaN()}</span><span>${esc(F.length > 6 ? 'Hãng' : F)}</span></div>` + list.map(o => `<button aria-pressed="${ST.prov === o.k}" data-k="${esc(o.k)}"><span class="n"><span>${esc(o.k)}</span></span><span class="v">${short(o.x)}</span><span class="p">${nf0.format(pct(o.mx, o.x))}%</span></button>`).join('');
    $$('#provs button[data-k]').forEach(b => { b.onclick = () => { ST.prov = ST.prov === b.dataset.k ? '' : b.dataset.k; render(); }; hov(b, () => card(b.dataset.k)); });
    $('#tmln').innerHTML = ST.prov ? `<a href="#" data-pvo="${esc(ST.prov)}">Xem các bệnh viện ở ${esc(ST.prov)}</a>` : ``; }
  /* dòng mặt hàng: SL · thời hạn hợp đồng · nhu cầu / tháng · đơn giá trúng (% so giá kế hoạch) · nhà thầu trúng */
  let PKI = null; const pkOf = ki => { if (!PKI) { PKI = new Map(); for (const p of (typeof PK !== 'undefined' ? PK : [])) { const o = PKI.get(p.ki); if (!o || p.st > o.st || (p.st === o.st && p.win && !o.win)) PKI.set(p.ki, p); } } return PKI.get(ki); };
  const IA = DT.ia || {};   /* 14/12/2026: toàn bộ danh mục hàng hóa đọc được trong QĐ KHLCNT / HSMT (Claude dựng lại bảng) */
  /* gói kế hoạch ⇄ gói mời thầu cùng địa bàn, tên gói giống (≥ 60 % từ) — mời thầu chưa đọc HSMT thì dùng danh mục của kế hoạch và ngược lại */
  const pkNm = p => String(p.nm || '').replace(/^\s*mã\s*(tbmt|khlcnt)\s*:?\s*[A-Z]{2}\d+(-\d+)?-?/i, '');
  /* 30/12/2026: ghép bằng chữ RIÊNG của tên gói (chuyên khoa, mặt hàng), không bằng chữ chung ("mua sắm vật tư, hóa chất phẫu thuật chuyên khoa…") — trước đó gói Ngoại tim mạch
     mượn danh mục của gói chuyên khoa Mắt cùng bệnh viện nên hiện có dao. Chữ riêng khác nhau thì chỉ nhận khi giá gói bằng nhau */
  const SIB_CH = new Set(/*vi*/'mua sam cung cap goi thau vat tu hoa chat sinh pham thiet dung cu phau thuat chuyen khoa benh vien nam thuoc cac loai danh muc hang trong phuc cong tac kham chua cho cua nhu cau theo phan lan thu dot thang quy san xuat tieu hao thay the linh kien xet nghiem trung tam tinh thanh pho gom mat phan khac dieu tri hoat dong chuyen mon don nguoi thuc hien viec lua chon nha dau rong rai qua mang bo sung giai doan'.split(' ').filter(w => w.length >= 3 && w !== 'mat'));
  let SIBX = null; const sibW = p => p._sw || (p._sw = (() => { const A = wds(pkNm(p)), R0 = new Set([...A].filter(w => !SIB_CH.has(w) && !/^\d+$/.test(w))); if (/\bm[aắ]t\b/i.test(String(p.nm || '').normalize('NFC').replace(/bề mặt|có mặt|ra mắt|răng hàm mặt/gi, ' '))) R0.add('mat'); return { A, R: R0 }; })());
  function pkSib(p, st) { if (typeof PK === 'undefined') return null; if (!SIBX) { SIBX = new Map(); for (const q of PK) { const k = q.st + '|' + q.hi; let l = SIBX.get(k); if (!l) SIBX.set(k, l = []); l.push(q); } }
    const a = sibW(p); let best = null, bs = 0; const giao = (x, y) => { let o = 0; for (const w of x) if (y.has(w)) o++; return x.size && y.size ? o / Math.min(x.size, y.size) : 0; };
    for (const q of SIBX.get(st + '|' + p.hi) || []) { if (q.ki === p.ki || (st === 0 ? q.d > shiftDays(p.d, 7) : q.d < shiftDays(p.d, -7))) continue; const b = sibW(q), gia = p.price > 0 && q.price > 0 ? Math.abs(p.price / q.price - 1) : 1, rg = a.R.size && b.R.size ? giao(a.R, b.R) : a.R.size || b.R.size ? 0 : 1;
      if (!(gia < .005 ? giao(a.A, b.A) >= .3 : rg >= .6 && giao(a.A, b.A) >= .6 && (gia === 1 || gia < .5))) continue; const sc = giao(a.A, b.A) + (gia < .005 ? 1 : 0) - Math.abs(q.d - p.d) / 1e6; if (sc > bs) { bs = sc; best = q; } } return best; }
  const iaOf = p => { if (IA[p.ki]) return { A: IA[p.ki] }; if (p.st === 2) return null; const q = pkSib(p, p.st === 1 ? 0 : 1); return q && IA[q.ki] ? { A: IA[q.ki], via: q } : null; };
  const iaRows = o => o ? o.A.flatMap(d => d.r || []) : [], iaGroups = o => new Set(iaRows(o).map(x => x[6]).filter(Boolean));
  const DL = DT.dl || {}, wds = s => new Set(fo(s).split(/[^a-z0-9]+/).filter(w => w.length >= 3));
  function planOf(r) { const L = DL[r.ki];
    if (L && r.p > 0) { const A = wds(r.nm); let best = null, bs = 0;
      for (const x of L) { if (!(x[5] > 0)) continue; const B = wds(x[2]); let o = 0; for (const w of A) if (B.has(w)) o++; const ov = A.size && B.size ? o / Math.min(A.size, B.size) : 0; if (ov < .6) continue; const sc = ov + (x[4] && x[4] === r.q ? .3 : 0); if (sc > bs) { bs = sc; best = x; } }
      if (best) { const k = r.p / best[5]; if (k >= .3 && k <= 1.15) return { x: (1 - k) * 100, it: 1, pu: best[5] }; } }
    const p = pkOf(r.ki); if (p && p.price > 0 && p.win > 0) { const k = p.win / p.price; if (k >= .4 && k <= 1.02) return { x: (1 - k) * 100, it: 0 }; }
    return null; }
  const pctTxt = o => o ? `<div class="s2 ${o.x >= .5 ? 'dn' : ''}">${o.x >= .5 ? '−' + nf1.format(o.x) + '%' : o.x <= -.5 ? '+' + nf1.format(-o.x) + '%' : 'bằng'} ${o.it ? 'so với giá kế hoạch' : 'so với giá gói'}</div>` : '';
  const durTxt = r => r.dur ? r.dur + ' tháng' : 'tạm tính 12 tháng';
  const perM = r => r.q / (r.dur || 12); const mRound = x => x > 0 ? Math.max(1, Math.round(x)) : 0;
  const itCells = r => { const u = GR[r.gi].unit;
    return `<td class="r" data-l="Số lượng">${N(r.q)}<div class="s2">${esc(durTxt(r))}</div><div class="s2">≈ ${N(mRound(perM(r)))} ${esc(u)}/tháng</div></td>`
      + `<td class="r" data-l="Đơn giá trúng">${r.p ? PZ(r.p) : r.v && r.q ? PZ(r.v / r.q) : '–'}${pctTxt(planOf(r))}${r.v ? `<div class="s2">tổng ${fmtV(r.v)}</div>` : ''}</td>`
      + `<td data-l="Nhà thầu trúng" class="${r.wn ? 'nppc' : ''}">${ntA(r.w)}${r.via ? `<div class="s2">hàng của ${esc(r.via)}</div>` : r.wn ? '<div class="s2">Nhà phân phối của MMH</div>' : ''}</td>`; };
  const itHeadF = () => `<th class="r">Số lượng</th><th class="r">Đơn giá trúng (${CUR.su()})</th><th>Nhà thầu trúng</th>`;
  /* ═════════ PHÂN TÍCH ĐẦU BẢNG (v44, 22/12/2026, người dùng: "bấm vào xem dữ liệu phải có thống kê, phân tích số liệu liên quan, làm nổi con số, có ảnh sản phẩm bên cạnh; không nhất thiết phải đóng khung") ═════════
     Dùng chung mọi bảng mở ra: figs (con số lớn) · prods (ảnh sản phẩm + số lượng, thị phần, giá) · share (thị phần theo hãng) · years (theo năm) · notes (điểm chính, tự tính từ đúng các dòng đang xem). */
  const AN = (() => {
    const UNKB = 'Chưa rõ hãng', sm = (a, f) => a.reduce((t, r) => t + f(r), 0), top = (a, key, val) => { const m = new Map(); for (const r of a) { const k = key(r); m.set(k, (m.get(k) || 0) + val(r)); } return [...m].sort((x, y) => y[1] - x[1]); };
    const one = a => a.length && a.every(r => r.gi === a[0].gi) ? GR[a[0].gi] : null;
    /* YR = 1: tính trung bình 1 năm hợp đồng (cùng cách tính với trang Thị trường sản phẩm ⇒ số khớp); 0: cả hợp đồng (1 gói, lịch sử 1 địa bàn) */
    let YR = 0; const Q = r => YR ? r.qy : r.q, VV = r => YR ? r.vy : r.v, xOf = a => one(a) ? Q : VV, uq = (a, f) => new Set(a.map(f)).size;
    const xt = (a, x) => one(a) ? N(x) + ' ' + one(a).unit : fmtV(x) + ' ' + CUR.unit();
    const figs = l => `<div class="anf">` + l.filter(Boolean).map(([v, n, d, c]) => `<div${c ? ` class="${c}"` : ''}><b>${v}</b><span>${n}</span>${d ? `<small>${d}</small>` : ''}</div>`).join('') + `</div>`;
    const pic = g => `<span class="anim" ${img(g)}>${ico(g)}</span>`;
    const avgP = a => { const l = a.filter(r => r.v > 0 && r.q > 0), q = sm(l, r => r.q); return q ? sm(l, r => r.v) / q : 0; };
    function prods(a, lim) { const m = new Map(); for (const r of a) { if (!m.has(r.gi)) m.set(r.gi, []); m.get(r.gi).push(r); }
      const L = [...m].map(([gi, l]) => { const q = sm(l, Q), mq = sm(l.filter(r => r.mani), Q), o = top(l.filter(r => !r.mani && r.b !== UNKB), r => r.b, Q)[0]; return { g: GR[gi], l, q, v: sm(l, VV), mq, o, p: avgP(l), pm: avgP(l.filter(r => r.mani)) }; }).sort((x, y) => y.v - x.v || y.q - x.q);
      if (!L.length) return '';
      return `<div class="anp">` + L.slice(0, lim || 6).map(o => { const ms = pct(o.mq, o.q); return `<div>${pic(o.g)}<div class="t"><b>${esc(o.g.short || o.g.name)}</b><small>${N(uq(o.l, r => r.ki))} gói${o.v ? ` · ${fmtV(o.v)} ${CUR.unit()}${YR ? ' / năm' : ''}` : ''}</small></div><div class="q"><b>${N(o.q)}</b><small>${esc(o.g.unit)}${YR ? ' / năm' : ''}</small></div><div class="s"><i class="anb"><i style="width:${ms.toFixed(1)}%"></i></i><small>MANI <b>${P1(ms)}</b>${o.o ? ` · ${esc(o.o[0])} ${P1(pct(o.o[1], o.q))}` : ''}</small></div><div class="p"><b>${o.p ? PZ(o.p) : '–'}</b><small>${CUR.su()} / ${esc(o.g.unit)}, bình quân${o.pm && o.mq < o.q ? `<span class="pm">MANI ${PZ(o.pm)}</span>` : ''}</small></div></div>`; }).join('') + `</div>`; }
    function share(a) { const f = xOf(a), T = sm(a, f); if (!(T > 0)) return ''; const l = top(a, r => r.b, f), mn = l.find(x => x[0] === 'MANI'), un = l.find(x => x[0] === UNKB), ot = l.filter(x => x[0] !== 'MANI' && x[0] !== UNKB), P = []; if (l.length < 2) return '';
      if (mn) P.push(['MANI', mn[1], 'var(--mani)']); ot.slice(0, 3).forEach((x, i) => P.push([x[0], x[1], `var(--c${i + 1})`])); const r3 = ot.slice(3).reduce((t, x) => t + x[1], 0); if (r3) P.push([`${ot.length - 3} hãng khác`, r3, 'var(--oth)']); if (un) P.push([UNKB, un[1], 'var(--unk)']);
      return `<h4 class="dh">Thị phần theo hãng<small>${one(a) ? 'theo số lượng trúng' : 'theo giá trị trúng'}</small></h4><div class="ans">${P.map(x => `<i style="flex:${(x[1] / T * 100).toFixed(2)};background:${x[2]}" title="${esc(x[0])} ${P1(pct(x[1], T))}"></i>`).join('')}</div><div class="anl">${P.map(x => `<span><i style="background:${x[2]}"></i>${esc(x[0])} <b>${P1(pct(x[1], T))}</b></span>`).join('')}</div>`; }
    function years(a, all) { const f = xOf(a), m = new Map(), d0 = Math.min(...a.map(r => r.d)); for (const r of a) { const y = Math.floor(r.d / 1e4), o = m.get(y) || [0, 0]; o[0] += f(r); if (r.mani) o[1] += f(r); m.set(y, o); } const l = [...m].sort((x, y) => x[0] - y[0]).filter(x => all || d0 <= x[0] * 1e4 + 131).slice(-5); if (l.length < 2) return ''; const mx = Math.max(...l.map(x => x[1][0])) || 1;
      return `<h4 class="dh">Theo năm có kết quả<small>${one(a) ? 'số lượng trúng, ' + esc(one(a).unit) : 'giá trị trúng, ' + CUR.unit()}</small></h4><div class="any">${l.map(([y, o]) => `<div><span>${y}</span><i class="anb" style="width:auto"><i class="o" style="width:${(o[0] / mx * 100).toFixed(1)}%"><i style="width:${pct(o[1], o[0]).toFixed(1)}%"></i></i></i><b>${one(a) ? N(o[0]) : fmtV(o[0])}</b><small>MANI ${P1(pct(o[1], o[0]))}</small></div>`).join('')}</div>`; }
    function notes(a, o) { o = o || {}; const K = [], f = xOf(a), T = sm(a, f), by = one(a) ? 'số lượng' : 'giá trị'; if (!a.length) return '';
      if (T > 0) { const l = top(a.filter(r => r.b !== UNKB), r => r.b, f), i = l.findIndex(x => x[0] === 'MANI');
        if (l.length > 1) K.push(i === 0 ? `<b>MANI</b> dẫn đầu với <b>${P1(pct(l[0][1], T))}</b> ${by}, tiếp theo là ${esc(l[1][0])} <b>${P1(pct(l[1][1], T))}</b>.` : `<b>${esc(l[0][0])}</b> dẫn đầu với <b>${P1(pct(l[0][1], T))}</b> ${by}${i > 0 ? `; MANI đứng thứ <b>${i + 1}</b>, <b>${P1(pct(l[i][1], T))}</b>` : '; chưa có hàng MANI trúng'}.`); }
      /* giá: cùng loại sản phẩm mới so được */
      { const m = new Map(); for (const r of a) if (r.v > 0 && r.q > 0 && r.b !== UNKB) { const k = r.gi + '|' + r.t, x = m.get(k) || { g: GR[r.gi], t: r.t, M: [], O: [] }; (r.mani ? x.M : x.O).push(r); m.set(k, x); }
        const c = [...m.values()].filter(x => x.M.length && x.O.length).sort((x, y) => sm(y.M, r => r.q) + sm(y.O, r => r.q) - sm(x.M, r => r.q) - sm(x.O, r => r.q))[0];
        if (c) { const pm = avgP(c.M), po = avgP(c.O), d = (pm / po - 1) * 100; if (Math.abs(d) < 400) K.push(`${esc(c.t)}: giá trúng thầu bình quân của MANI là <b>${PZ(pm)}</b>, của hãng khác là <b>${PZ(po)}</b> ${CUR.su()}/${esc(c.g.unit)}. MANI ${Math.abs(d) < 1 ? 'ngang bằng' : `${d > 0 ? 'cao hơn' : 'thấp hơn'} <b>${nf0.format(Math.abs(d))}%</b>`}.`); } }
      if (!o.hosp && T > 0) { const l = top(a, r => r.hn, f); if (l.length > 3) K.push(`Mua nhiều nhất: <b>${esc(l[0][0])}</b> (<b>${P1(pct(l[0][1], T))}</b>). Ba bệnh viện đứng đầu chiếm <b>${P1(pct(l[0][1] + l[1][1] + l[2][1], T))}</b> tổng ${by}.`); }
      { const V = sm(a, VV), l = top(a.filter(r => !/^(chưa rõ|unknown)/i.test(r.w)), r => r.w, VV), n = sm(a.filter(r => r.wn), VV); if (V > 0 && l.length > 1) K.push(`Nhà thầu trúng nhiều nhất là <b>${esc(l[0][0])}</b>, chiếm <b>${P1(pct(l[0][1], V))}</b> giá trị${n ? `. Nhà phân phối của MMH: <b>${P1(pct(n, V))}</b>` : ''}.`); }
      if (o.trend === 'all' || (o.trend && Math.min(...a.map(r => r.d)) <= (Math.floor(ANCHOR / 1e4) - 1) * 1e4 + 131)) { const Y = Math.floor(ANCHOR / 1e4), md = ANCHOR % 1e4, c = sm(a.filter(r => r.d > Y * 1e4 && r.d <= ANCHOR), f), p = sm(a.filter(r => r.d > (Y - 1) * 1e4 && r.d <= (Y - 1) * 1e4 + md), f); if (p > 0 && c > 0) { const d = (c / p - 1) * 100; K.push(`Từ đầu năm ${Y}: <b>${xt(a, c)}</b>, ${Math.abs(d) < 1 ? 'bằng' : d > 0 ? `tăng <b>${d > 300 ? nf1.format(c / p) + ' lần' : nf0.format(d) + '%'}</b> so với` : `giảm <b>${nf0.format(-d)}%</b> so với`} cùng kỳ ${Y - 1}.`); } }
      { const n0 = mi(TODAY), l = a.filter(r => r.dur && r.v > 0 && mi(r.d) + r.dur >= n0 && mi(r.d) + r.dur <= n0 + 6); if (l.length) { const ot = l.filter(r => !r.mani); K.push(`<b>${N(uq(l, r => r.ki))}</b> hợp đồng hết hạn trong 6 tháng tới, trị giá <b>${fmtV(sm(l, r => r.v))}</b> ${CUR.unit()}${ot.length && ot.length < l.length ? `, trong đó hãng khác đang cung cấp <b>${fmtV(sm(ot, r => r.v))}</b>` : ot.length ? ', đều do hãng khác cung cấp' : ', đều là hàng MANI'}.`); } }
      return K.length ? pts(K) : ''; }
    const pts = K => `<div class="ank"><b>Điểm chính</b><ul>${K.map(x => `<li>${x}</li>`).join('')}</ul></div>`;
    /* con số chung của một danh sách mặt hàng trúng thầu */
    function head(a, o) { o = o || {}; if (!a.length) return ''; const g = one(a), V = sm(a, r => r.v), f = xOf(a), T = sm(a, f), M = sm(a.filter(r => r.mani), f);
      return figs([g ? [N(T), esc(g.unit) + (YR ? ' / năm' : ' trúng thầu'), YR ? `cả hợp đồng ${N(sm(a, r => r.q))}` : ''] : null, [fmtV(sm(a, VV)), CUR.unit() + ' giá trị trúng' + (YR ? ' / năm' : ''), YR ? `cả hợp đồng ${fmtV(V)}` : ''], T > 0 && uq(a, r => r.b) > 1 ? [P1(pct(M, T)), uq(a, r => r.w) === 1 ? 'là hàng MANI' : 'thị phần MANI', g ? 'theo số lượng' : 'theo giá trị', 'm'] : null, [N(uq(a, r => r.ki)), 'gói thầu', o.hosp ? '' : N(uq(a, r => r.hi))+' bệnh viện'], g && avgP(a) ? [PZ(avgP(a)), CUR.su() + ' / ' + esc(g.unit), 'giá trúng bình quân'] : null]); }
    const full = (a, o) => { YR = (o || {}).yr ? 1 : 0; const h = full0(a, o); YR = 0; return h; };
    const full0 = (a, o) => a.length ? `<div class="an">${head(a, o)}${notes(a, o)}<h4 class="dh">Theo sản phẩm</h4>${prods(a, (o || {}).lim)}${share(a)}${(o || {}).trend ? years(a) : ''}</div>` : '';
    return { figs, prods, share, years, notes, pts, head, full, pic, sm, top, uq, avgP };
  })();
  function mkDrawer(a, ttl) { let by = 'time', q = '', cur = a;
    const paint = () => { const f = fo(q), l = a.filter(r => !f || smOk(q, r.hn + ' ' + r.nm + ' ' + r.b + ' ' + r.w + ' ' + r.k + ' ' + r.prov)); cur = l;
      const key = by === 'time' ? r => 'Tháng ' + (r.ym % 100) + '/' + Math.floor(r.ym / 100) : by === 'hosp' ? r => r.hn : r => r.b;
      const gs = new Map(); for (const r of l.slice().sort((x, y) => y.d - x.d)) { const k = key(r); if (!gs.has(k)) gs.set(k, []); gs.get(k).push(r); }
      let grp = [...gs.entries()]; if (by !== 'time') grp.sort((x, y) => y[1].reduce((s, r) => s + r.qy, 0) - x[1].reduce((s, r) => s + r.qy, 0));
      let n = 0, h = `<table class="itm"><thead><tr><th>Bệnh viện mua</th><th>Mặt hàng</th>${itHeadF()}</tr></thead><tbody>`;
      for (const [k, rs] of grp) { if (n > 160) break; h += `<tr class="g"><td colspan="5">${esc(k)}<small>${N(rs.length)} mặt hàng · ${N(rs.reduce((s, r) => s + r.q, 0))} ${esc(GR[rs[0].gi].unit)} · ${fmtV(rs.reduce((s, r) => s + r.v, 0))} ${CUR.unit()}</small></td></tr>`;
        for (const r of rs) { if (++n > 160) break; h += `<tr><td class="w2">${esc(r.hn)}<div class="s2">${dmy(r.d)} · ${esc(r.prov)}</div></td><td class="w2">${esc(cap(r.nm))}<div class="s2"><span class="${r.mani ? 'mn' : ''}">${esc(r.b)}</span> · ${esc(r.t)} · ${esc(r.k)}</div></td>${itCells(r)}</tr>`; } }
      $('#drSc').innerHTML = (l.length ? AN.full(l, { yr: 1, trend: 1, hosp: AN.uq(l, r => r.hi) === 1 }) + '<h4 class="dh">Từng mặt hàng<small>' + N(l.length) + '</small></h4>' + h + '</tbody></table>' + (l.length > 160 ? `<p class="s2" style="margin:10px 0">Đang hiện 160 trong ${N(l.length)} mặt hàng. Nhập từ khóa vào ô tìm để thu hẹp danh sách.</p>` : '') : '<p class="s2" style="margin:14px 0">Không có mặt hàng nào khớp.</p>'); $('#drSub').textContent = N(l.length) + ' mặt hàng · ' + ttl; };
    drawer('Danh sách hàng hóa trúng thầu', '', `<input id="drQ" type="search" placeholder="Tìm bệnh viện, tên hàng, hãng, nhà thầu, số TBMT" aria-label="Tìm"><span class="ctl">Xem theo <span class="seg" id="drBy"></span></span><button class="open" id="drXl">Tải Excel</button>`, '');
    const wire = () => seg($('#drBy'), [['time', 'Thời gian'], ['hosp', 'Địa bàn'], ['brand', 'Hãng']], by, k => { by = k; wire(); paint(); }); wire(); $('#drQ').oninput = e => { q = e.target.value; paint(); }; $('#drXl').onclick = e => listXl(cur, ttl, e.currentTarget); paint(); }

  /* ═════════ 2. HỢP ĐỒNG MANI ĐANG CUNG CẤP ═════════ */
  const CT = { sp: '', npp: '', g: '', asm: 1 };
  const SPBIT = { mat: 1, rang: 2, ngoai: 4 };
  const nowI = mi(TODAY), fyA = FY0 * 12 + 8, fyB = fyA + 11, ov = (a, b, c, d) => Math.max(0, Math.min(b, d) - Math.max(a, c) + 1);
  const CON = R.filter(r => r.mani).map(r => { const da = r.dur || 12, s = mi(r.d) + 1, e = s + da - 1, est = r.est > 0 ? r.est : 0; return { r, s, e, da, asm: !r.dur, est, bad: r.est < 0 ? r.est : 0, pm: est / da, live: s <= nowI && nowI <= e, fy: est / da * ov(s, e, fyA, fyB) }; });
  const SPC = { mat: 'var(--c1)', rang: 'var(--c2)', ngoai: 'var(--c3)' };
  function ctRows(skip) { const pr = perRange(), pa = pr.lo ? mi(shD(pr.lo, 1)) : 0, pb = pr.hi === ANCHOR ? 1e9 : mi(pr.hi); return CON.filter(c => ov(c.s, c.e, pa, pb) > 0 && (!CT.sp || c.r.sp === CT.sp) && (CT.asm || !c.asm) && (skip === 'npp' || !CT.npp || c.r.w === CT.npp) && (skip === 'g' || !CT.g || c.r.g === CT.g)); }
  function ctRender() { const FYN = 'FY' + fyNo(FY0), sg = g0(); CT.sp = sg.sp || ''; CT.g = sg.all ? '' : sg.mmh ? sg.id : '';
    $('#bar').innerHTML = prodBar() + `<div class="sp"></div><div class="ctl">Chưa rõ thời hạn <div class="seg" id="cAsm"></div></div>` + timeCtl();
    prodBarWire(); seg($('#cAsm'), [[1, 'Tạm tính 12 tháng'], [0, 'Không tính']], CT.asm, k => { CT.asm = +k; render(); });
    const f = []; if (CT.npp) f.push(['npp', 'Nhà phân phối: ' + CT.npp]);
    fltBar(f, () => { CT.npp = ''; render(); });
    const all = ctRows(), live = all.filter(c => c.live && c.est), inFy = all.filter(c => c.fy > 0), vLive = live.reduce((s, c) => s + c.est, 0), vWin = live.reduce((s, c) => s + (c.r.v || 0), 0), vFy = inFy.reduce((s, c) => s + c.fy, 0);
    const done = inFy.reduce((s, c) => s + c.pm * ov(c.s, c.e, fyA, Math.min(fyB, nowI)), 0), bad = all.filter(c => c.bad && c.live), asmV = inFy.filter(c => c.asm).reduce((s, c) => s + c.fy, 0);
    const S = DT.sales && DT.sales.surg, showT = S && (!CT.sp || CT.sp === 'mat') && !CT.npp && !CT.g;
    const SD = sdOf();
    $('#main').className = 'main g3';
    $('#main').innerHTML = `<div class="colx"><div class="sec hero">
        <div class="blk"><div class="lab">Giá trị hợp đồng còn hiệu lực</div><div class="v2p"><div><span>Theo giá trúng thầu</span><b id="cV0"></b></div><div><span>Theo giá MMH bán cho nhà phân phối</span><b id="cV1"></b></div></div><div class="chg"><b style="color:var(--ink)">${N(new Set(live.map(c => c.r.ki)).size)}</b> gói thầu · <b style="color:var(--ink)">${N(new Set(live.map(c => c.r.hi)).size)}</b> bệnh viện · <b style="color:var(--ink)">${N(new Set(live.map(c => c.r.w)).size)}</b> nhà phân phối, đại lý</div></div>
        <div class="blk"><div class="lab">Doanh số MMH ước tính ${FYN}</div><div class="big"><span id="cV2"></span></div><div class="chg">Đã qua ${ov(fyA, fyB, fyA, nowI)} tháng: <b style="color:var(--ink)">${fmtU(done)}</b> · còn lại: <b style="color:var(--ink)">${fmtU(vFy - done)}</b></div></div>
      </div><div class="sec"><h2>Điểm chính</h2><ol class="pts" id="pts"></ol></div>
</div>
      <div class="colx"><div class="sec"><h2>Theo nhóm sản phẩm<small>giá trị tính bằng ${CUR.unit()}</small></h2><div id="cTbl"></div></div>
        <div class="sec"><h2>Cơ cấu doanh số ${FYN}</h2><div class="mixs" id="cMix"></div></div>
        ${SD.ok ? `<div class="sec"><h2>Cơ hội ngoài hợp đồng<small>${esc(SD.scope)} · ${FYN} · theo giá MMH bán cho nhà phân phối</small></h2><div class="sdn">${['exp', 'bid'].map(t => `<div><span><i style="background:${SDT[t][1]}"></i>${SDT[t][0]}${MDI(t === 'exp' ? 'sx' : 'bd')}</span><b>${fmtU(SD.T[t].v)}</b><small>${N(SD.T[t].h.size)} cơ sở</small></div>`).join('')}</div><button class="tl" id="cTm">Xem từng bệnh viện</button></div>` : ''}</div>
      <div class="colx"><div class="sec"><h2>Theo nhà phân phối, đại lý<small id="cNn"></small></h2><div class="rk br" id="cNpp"></div></div>
        <div class="sec grow"><h2>Bệnh viện mua nhiều nhất<small id="cHn"></small></h2><div class="rk br" id="cHos"></div></div></div>`;
    $('#cV0').textContent = CUR.short(vWin) + ' ' + CUR.unit(); cnt('cV1', vLive, fmtU); cnt('cV2', vFy, fmtU);
    if ($('#cTm')) $('#cTm').onclick = () => sdDrawer(SD.rows, SD.scope);
    /* điểm chính */
    const L = [], byN = aggC(inFy, c => c.r.w), byG = aggC(inFy, c => c.r.g), soon = live.filter(c => c.e <= nowI + 2);
    if (byN[0]) L.push(`<b>${esc(byN[0].k)}</b> đóng góp <b>${P1(pct(byN[0].fy, vFy))}</b> doanh số ước tính ${FYN}${byN[1] ? `, tiếp theo là ${esc(byN[1].k)} (${P1(pct(byN[1].fy, vFy))})` : ''}.`);
    if (byG.length > 1) L.push(`<b>${esc(GR[GIX.get(byG[0].k)].name)}</b> là nhóm lớn nhất với <b>${fmtU(byG[0].fy)}</b>, chiếm ${P1(pct(byG[0].fy, vFy))} tổng.`);
    if (soon.length) L.push(`<b>${N(new Set(soon.map(c => c.r.ki)).size)}</b> gói hết hạn trong 3 tháng tới, tương đương <b>${fmtU(soon.reduce((s, c) => s + c.pm * 12, 0))}</b> doanh số một năm cần giữ khi thầu lại.`);
    if (asmV) L.push(`<b>${P1(pct(asmV, vFy))}</b> doanh số ${FYN} đến từ hợp đồng chưa rõ thời hạn, hiện tạm tính 12 tháng.`);
    if (bad.length) L.push(`<b>${N(bad.length)}</b> mặt hàng MANI chưa tính được giá trị vì chưa có giá hoặc đơn vị tính chưa khớp. Cần rà soát lại.`);
    L.push(`Nhà phân phối của MMH (Hùng Vĩ, I-Care và các đại lý nha khoa) chiếm <b>${P1(pct(inFy.filter(c => c.r.wn).reduce((s, c) => s + c.fy, 0), vFy))}</b>. Phần còn lại là các nhà thầu khác trúng hàng MANI.`);
    $('#pts').innerHTML = L.slice(0, 5).map((s, i) => `<li style="animation-delay:${i * 50}ms"><span>${s}</span></li>`).join('');
    /* bảng theo nhóm sản phẩm */
    const gA = aggC(ctRows('g').filter(c => c.fy > 0 || (c.live && c.est)), c => c.r.g), mxG = Math.max(1, ...gA.map(o => o.fy));
    $('#cTbl').innerHTML = `<table class="tbl"><thead><tr><th>Sản phẩm</th><th>Gói thầu</th><th>Số lượng</th><th class="hm">Giá trúng thầu</th><th class="hm">Giá MMH</th><th>Doanh số ${FYN}</th></tr></thead><tbody>` + gA.map((o, i) => { const g = GR[GIX.get(o.k)];
      return `<tr class="r" data-k="${o.k}" aria-pressed="${CT.g === o.k}" style="animation-delay:${i * 30}ms"><td><span class="pn2"><span class="th" ${img(g)}>${ico(g)}</span>${esc(g.short || g.name)}</span></td><td>${N(o.ksL.size)}</td><td>${N(o.qL)} <small>${esc(g.unit)}</small></td><td class="hm">${CUR.num(o.wL)}${o.n0 >= 3 ? `<br><small>${N(o.n0)} mặt hàng chưa có giá</small>` : ''}</td><td class="hm">${U(o.vL)}</td><td><span class="bb" style="width:${(pct(o.fy, mxG) * .4).toFixed(0)}px"></span><b style="color:var(--ink)">${U(o.fy)}</b></td></tr>`; }).join('') +
      `</tbody><tfoot><tr><td>Tổng${CT.sp ? ' ' + esc(((DT.spec.find(z => z.id === CT.sp) || {}).name || '').toLowerCase()) : ''}</td><td>${N(new Set(gA.flatMap(o => [...o.ksL])).size)}</td><td></td><td class="hm">${CUR.num(gA.reduce((s, o) => s + o.wL, 0))}</td><td class="hm">${U(gA.reduce((s, o) => s + o.vL, 0))}</td><td>${U(gA.reduce((s, o) => s + o.fy, 0))}</td></tr></tfoot></table>`;
    $$('#cTbl tr.r').forEach(tr => { const k = tr.dataset.k, o = gA.find(x => x.k === k); tr.onclick = () => { ST.g = CT.g === k ? '*' + (CT.sp === 'ngoai' ? '' : CT.sp) : k; render(); };
      hov(tr, () => `<h5>${esc(GR[GIX.get(k)].name)}</h5><div class="kv"><span>Gói đang hiệu lực</span><b>${N(o.ksL.size)}</b><span>Số lượng đang cung cấp</span><b>${N(o.qL)} ${esc(GR[GIX.get(k)].unit)}</b><span>Theo giá trúng thầu</span><b>${CUR.short(o.wL)} ${CUR.unit()}</b><span>Theo giá MMH</span><b>${fmtU(o.vL)}</b><span>Doanh số ${FYN}</span><b>${fmtU(o.fy)}</b></div>${hcListC('Nhà phân phối', aggC(o.cs, c => c.r.w).slice(0, 4), o.fy)}${hcListC('Loại', aggC(o.cs, c => c.r.t).slice(0, 4), o.fy)}`); });
    /* cơ cấu doanh số + địa bàn mua nhiều nhất (thay biểu đồ theo tháng, người dùng yêu cầu 12/12/2026) */
    const sumF = f => inFy.filter(f).reduce((t, c) => t + c.fy, 0), mixR = (lab, parts) => { const T = parts.reduce((t, x) => t + x[1], 0) || 1; return `<div class="mixr"><div class="ml">${lab}</div><div class="mb">${parts.filter(x => x[1] > 0).map(x => `<i style="flex:${x[1]};background:${x[2]}"></i>`).join('')}</div><div class="mk">${parts.filter(x => x[1] > 0).map(x => `<span><i style="background:${x[2]}"></i>${x[0]} <b>${P1(pct(x[1], T))}</b> · ${fmtU(x[1])}</span>`).join('')}</div></div>`; };
    $('#cMix').innerHTML = mixR('Nguồn hợp đồng', [['Trúng trong năm', sumF(c => c.s >= fyA), 'var(--mani)'], ['Chuyển tiếp từ năm trước', sumF(c => c.s < fyA), 'var(--b2)']])
      + (CT.sp ? '' : mixR('Chuyên khoa', DT.spec.map(x => [esc(x.name), sumF(c => c.r.sp === x.id), SPC[x.id]])));
    const hA = aggC(inFy, c => c.r.hi), hTop = hA.slice(0, innerHeight < 800 ? 6 : 9), mxH = Math.max(1, ...hA.map(o => o.fy)); $('#cHn').textContent = N(hA.length)+' bệnh viện có doanh số '+FYN;
    $('#cHos').innerHTML = `<div class="hd" style="grid-template-columns:minmax(0,13em) 1fr 5.4em 4.6em"><span>Địa bàn</span><span></span><span>${FYN} (${CUR.unit()})</span><span>Hết hạn</span></div>` + hTop.map((o, i) => { const r0 = o.cs[0].r, lv = o.cs.filter(c => c.live), e = lv.length ? Math.min(...lv.map(c => c.e)) : 0;
      return `<button style="grid-template-columns:minmax(0,13em) 1fr 5.4em 4.6em" data-i="${i}"><span class="n"><span>${esc(r0.hn)}</span></span><span class="tr"><i style="width:${pct(o.fy, mxH).toFixed(1)}%;background:var(--mani)"></i></span><span class="v">${U(o.fy)}</span><span class="p" style="${e && e <= nowI + 2 ? 'color:var(--warn);font-weight:700' : ''}">${e ? miLb(e) : ''}</span></button>`; }).join('');
    $$('#cHos button[data-i]').forEach(b => { const o = hTop[+b.dataset.i], r0 = o.cs[0].r; b.onclick = () => ctDrawer(o.cs, r0.hn);
      hov(b, () => `<h5>${esc(r0.hn)}</h5><div class="s">${esc(r0.prov)}</div><div class="kv"><span>Doanh số ${FYN}</span><b>${fmtU(o.fy)}</b><span>Tỷ trọng</span><b>${P1(pct(o.fy, vFy))}</b><span>Gói thầu</span><b>${N(o.ks.size)}</b></div>${hcListC('Sản phẩm', aggC(o.cs, c => GR[c.r.gi].short).slice(0, 4), o.fy)}${hcListC('Nhà thầu trúng', aggC(o.cs, c => c.r.w).slice(0, 3), o.fy)}<div class="ft">Bấm để xem hợp đồng</div>`); });
    /* theo NPP */
    const nA = aggC(ctRows('npp').filter(c => c.fy > 0), c => c.r.w), top = nA.slice(0, innerHeight < 800 ? 6 : 9), mxN = Math.max(1, ...nA.map(o => o.fy)), vAll = nA.reduce((s, o) => s + o.fy, 0); $('#cNn').textContent = N(nA.length) + ' nhà thầu có doanh số ' + FYN;
    if (CT.npp && !top.some(o => o.k === CT.npp)) { const s = nA.find(o => o.k === CT.npp); if (s) top[top.length - 1] = s; }
    $('#cNpp').innerHTML = `<div class="hd" style="grid-template-columns:minmax(0,13em) 1fr 5.4em 2.4em"><span>Nhà thầu trúng</span><span></span><span>${FYN} (${CUR.unit()})</span><span>Gói</span></div>` + top.map(o => `<button style="grid-template-columns:minmax(0,13em) 1fr 5.4em 2.4em" aria-pressed="${CT.npp === o.k}" data-k="${esc(o.k)}"><span class="n"><i class="dot" style="background:${o.cs[0].r.wn ? 'var(--mani)' : 'var(--oth)'}"></i><span>${esc(o.k)}</span></span><span class="tr"><i style="width:${pct(o.fy, mxN).toFixed(1)}%;background:${o.cs[0].r.wn ? 'var(--mani)' : 'var(--oth)'}"></i></span><span class="v">${U(o.fy)}</span><span class="p">${N(o.ks.size)}</span></button>`).join('') +
      (nA.length > top.length ? `<button disabled style="cursor:default;grid-template-columns:minmax(0,13em) 1fr 5.4em 2.4em"><span class="n" style="color:var(--muted)"><i class="dot" style="background:var(--unk)"></i><span>${N(nA.length - top.length)} nhà thầu còn lại</span></span><span class="tr"></span><span class="v">${U(nA.slice(top.length).reduce((s, o) => s + o.fy, 0))}</span><span class="p"></span></button>` : '') + `<div class="note"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--mani);margin-right:5px"></i>Nhà phân phối, đại lý của MMH${CT.npp ? ` · <button class="nta" data-nt="${esc(CT.npp)}">Xem hồ sơ ${esc(CT.npp)}</button>` : ''}</div>`;
    $$('#cNpp button[data-k]').forEach(b => { const k = b.dataset.k, o = nA.find(x => x.k === k); b.onclick = () => { CT.npp = CT.npp === k ? '' : k; render(); };
      hov(b, () => `<h5>${esc(k)}</h5><div class="s">${o.cs[0].r.wn ? 'Nhà phân phối, đại lý của MMH' : 'Nhà thầu khác trúng hàng MANI'}</div><div class="kv"><span>Doanh số ${FYN}</span><b>${fmtU(o.fy)}</b><span>Tỷ trọng</span><b>${P1(pct(o.fy, vAll))}</b><span>Gói thầu</span><b>${N(o.ks.size)}</b><span>Địa bàn</span><b>${N(new Set(o.cs.map(c => c.r.hi)).size)}</b></div>${hcListC('Sản phẩm', aggC(o.cs, c => GR[c.r.gi].short).slice(0, 4), o.fy)}${hcListC('Địa bàn', aggC(o.cs, c => c.r.hn).slice(0, 4), o.fy)}`); });
    $('#foot').innerHTML = `<span>Đang xem: <b>${N(live.length)}</b> mặt hàng còn hiệu lực trong <b>${N(new Set(live.map(c => c.r.ki)).size)}</b> gói thầu · ${perTxt()}</span><button class="open" id="open">Xem danh sách hợp đồng</button><span class="nt">Giá trị theo giá MMH bán cho nhà phân phối · ${FYN}</span>`;
    $('#open').onclick = () => ctDrawer(live, 'Hợp đồng còn hiệu lực'); }
  /* 14/12/2026: doanh số Sales cập nhật trên Tender Map — Ngoại & Nhãn khoa (Follow up by Account) + Nha khoa (cơ hội CRM Dental); theo bộ lọc chuyên khoa · nhóm SP */
  const SDT = { exp: ['Sales đã cập nhật', 'var(--c3)'], bid: ['Đã ra hồ sơ (NPP tham dự)', 'var(--c1)'], no: ['Sales chưa cập nhật', 'var(--unk)'] };
  function sdOf() { const L = (DT.sales && DT.sales.det) || [], T = { exp: { v: 0, h: new Set() }, bid: { v: 0, h: new Set() }, no: { v: 0, h: new Set() } }, rows = [];
    for (const x of L) { const gi = GIX.get(x[1]); if (gi == null) continue; const g = GR[gi]; if (CT.sp && g.sp !== CT.sp) continue; if (CT.g && x[1] !== CT.g) continue;
      const tier = x[8] === 'dent' && /dự thầu/i.test(x[6] || '') ? 'bid' : x[0]; if (!T[tier] || !(x[5] > 0)) continue;
      const o = { tier, g: x[1], gn: g.short || g.name, sp: g.sp, h: x[2] || '', pv: x[3] || '', pic: x[4] || '', v: x[5], st: typeof x[6] === 'string' ? x[6] : '', q: x[7] || 0, team: x[8], tn: x[9] }; rows.push(o); T[tier].v += o.v; T[tier].h.add(o.pv + '|' + o.h); }
    const sc = CT.g ? GR[GIX.get(CT.g)].name : CT.sp ? (DT.spec.find(z => z.id === CT.sp) || {}).name || '' : 'Ngoại khoa và Nhãn khoa · Nha khoa';
    return { ok: rows.length > 0, rows, T, scope: sc, nH: new Set(rows.map(o => o.pv + '|' + o.h)).size }; }
  function aggC(a, key, val) { const m = new Map(); for (const c of a) { const k = key(c); let o = m.get(k); if (!o) m.set(k, o = { k, fy: 0, x: 0, vL: 0, wL: 0, n0: 0, qL: 0, ks: new Set(), ksL: new Set(), cs: [] }); o.fy += val ? val(c) : c.fy; o.x = o.fy; o.ks.add(c.r.ki); o.cs.push(c); if (c.live) { o.vL += c.est; if (c.est) { o.wL += c.r.v || 0; if (!(c.r.v > 0)) o.n0++; } o.qL += c.r.q; o.ksL.add(c.r.ki); } } return [...m.values()].sort((x, y) => y.fy - x.fy); }
  const hcListC = (ttl, list, T) => hcList(ttl, list, T);
  function ctDrawer(cs, ttl) { const l = cs.slice().sort((x, y) => y.fy - x.fy);
    const sf = AN.sm(l, c => c.fy), se = AN.sm(l, c => c.est), dn = AN.sm(l, c => c.pm * ov(c.s, c.e, fyA, Math.min(fyB, nowI))), e6 = l.filter(c => c.e >= nowI && c.e <= nowI + 6), K = [], W = AN.top(l, c => c.r.w, c => c.fy), H = AN.top(l, c => c.r.hn, c => c.fy), FN = 'FY' + fyNo(FY0);
    if (sf > 0 && W.length > 1) K.push(`<b>${esc(W[0][0])}</b> đóng góp <b>${P1(pct(W[0][1], sf))}</b> doanh số ${FN}, tiếp theo là ${esc(W[1][0])} <b>${P1(pct(W[1][1], sf))}</b>.`);
    if (sf > 0 && H.length > 3) K.push(`Bệnh viện có doanh số cao nhất là <b>${esc(H[0][0])}</b> với <b>${U(H[0][1])}</b> ${CUR.unit()} trong ${FN}. Ba bệnh viện đứng đầu chiếm <b>${P1(pct(H[0][1] + H[1][1] + H[2][1], sf))}</b>.`);
    if (e6.length) K.push(`<b>${N(AN.uq(e6, c => c.r.ki))}</b> hợp đồng hết hạn trong 6 tháng tới, tương đương <b>${U(AN.sm(e6, c => c.pm * 12))}</b> ${CUR.unit()} doanh số một năm cần giữ khi thầu lại.`);
    { const as = AN.sm(l.filter(c => c.asm), c => c.fy); if (sf > 0 && as / sf > .05) K.push(`<b>${P1(pct(as, sf))}</b> doanh số ${FN} đến từ hợp đồng chưa rõ thời hạn, tạm tính 12 tháng.`); }
    const PG = new Map(); for (const c of l) { const o = PG.get(c.r.gi) || { g: GR[c.r.gi], q: 0, est: 0, fy: 0, e: 0, k: new Set() }; o.q += c.r.q; o.est += c.est; o.fy += c.fy; if (c.live) o.e = Math.max(o.e, c.e); o.k.add(c.r.ki); PG.set(c.r.gi, o); }
    const ana = l.length ? `<div class="an">${AN.figs([[U(sf), `${CUR.unit()} doanh số ${FN}`, 'theo giá MMH bán cho nhà phân phối', 'm'], [U(dn), 'đã phát sinh', `còn lại ${U(Math.max(0, sf - dn))}`], [U(se), 'giá trị cả hợp đồng', ''], [N(AN.uq(l, c => c.r.ki)), 'gói thầu', N(AN.uq(l, c => c.r.hi))+' bệnh viện']])}${K.length ? AN.pts(K) : ''}<h4 class="dh">Theo sản phẩm<small>doanh số ${FN}</small></h4><div class="anp">${[...PG.values()].sort((x, y) => y.fy - x.fy).slice(0, 8).map(o => `<div>${AN.pic(o.g)}<div class="t"><b>${esc(o.g.short || o.g.name)}</b><small>${N(o.k.size)} gói${o.e ? ` · hợp đồng dài nhất đến ${miLb(o.e)}` : ''}</small></div><div class="q"><b>${N(o.q)}</b><small>${esc(o.g.unit)}</small></div><div class="s"><i class="anb"><i style="width:${pct(o.fy, sf).toFixed(1)}%"></i></i><small><b>${P1(pct(o.fy, sf))}</b> doanh số ${FN}</small></div><div class="p"><b>${U(o.fy)}</b><small>${CUR.unit()} trong ${FN}</small></div></div>`).join('')}</div><h4 class="dh">Từng mặt hàng<small>${N(l.length)}</small></h4></div>` : '';
    drawer('Hợp đồng MANI', N(l.length) + ' mặt hàng · ' + ttl, '', ana + `<div class="ovx"><table><thead><tr><th>Địa bàn</th><th>Mặt hàng</th><th>Nhà thầu trúng</th><th class="r">Số lượng</th><th>Hiệu lực</th><th class="r">Giá trị HĐ (${CUR.unit()})</th><th class="r">FY${fyNo(FY0)} (${CUR.unit()})</th></tr></thead><tbody>` + l.slice(0, 200).map(c => `<tr><td>${esc(c.r.hn)}<div class="s2">${esc(c.r.prov)}</div></td><td>${esc(cap(c.r.nm))}<div class="s2">${esc(GR[c.r.gi].short)} · ${esc(c.r.k)}</div></td><td>${ntA(c.r.w)}${c.r.wn ? '<div class="s2">Nhà phân phối của MMH</div>' : ''}</td><td class="r">${N(c.r.q)}</td><td>${miLb(c.s)} đến ${miLb(c.e)}${c.asm ? '<div class="s2">tạm tính 12 tháng</div>' : ''}</td><td class="r">${c.est ? U(c.est) : '<span class="s2">' + (c.bad === -2 ? 'đơn vị chưa khớp' : 'chưa có giá') + '</span>'}</td><td class="r">${U(c.fy)}</td></tr>`).join('') + '</tbody></table></div>'); }

  /* ═════════ 3. TIẾN ĐỘ THẦU ═════════ */
  const TP = { sp: '', cat: 0, al: '' };
  const PK = DT.packs.map(a => { const h = DT.hosps[a[4]] || ['', 0, '', '']; return { st: a[0], d: a[1], sp: a[2], basis: a[3], hi: a[4], hn: title(h[0]), prov: DT.provs[h[1]] || '', price: a[5], win: a[6], w: a[7] >= 0 ? DT.wins[a[7]] : '', wn: a[7] >= 0 ? DT.winNpp[a[7]] : 0, form: a[8], open: a[9], nm: DT.names[a[10]], ki: a[11], k: DT.pkgs[a[11]], close: a[12] || (a[0] === 1 ? a[9] : 0), lots: a[13], cat: a[15], nb: a[16] }; });
  const BID = new Map(); for (const b of DT.bids) { let l = BID.get(b[0]); if (!l) BID.set(b[0], l = []); l.push({ w: DT.wins[b[2]], wn: DT.winNpp[b[2]], p: b[3], won: b[4] }); }
  const KQSET = new Set([...PK.filter(p => p.st === 2).map(p => p.ki), ...DT.kqk]), ROWK = new Map(); for (const r of R) { let l = ROWK.get(r.ki); if (!l) ROWK.set(r.ki, l = []); l.push(r); }
  const HM = { mat: new Set(), rang: new Set(), ngoai: new Set() }, HE = { mat: new Set(), rang: new Set(), ngoai: new Set() }; for (const c of CON) if (c.live) HM[c.r.sp].add(c.r.hi); for (const r of R) if (r.mani) HE[r.sp].add(r.hi);
  const spOf = p => ['mat', 'rang', 'ngoai'].filter(k => p.sp & SPBIT[k]);
  const FU = new Map(); if (DT.sales) for (const x of DT.sales.fu) FU.set(nk(x.fac), x);
  const fuOf = p => { const n = nk(p.hn); if (FU.has(n)) return FU.get(n); for (const [k, v] of FU) if (k.length >= 10 && (n.includes(k) || k.includes(n)) && fo(v.prov).includes(fo(p.prov).slice(0, 6))) return v; return null; };
  function sigOf(p) { if (p._s) return p._s; const bs = BID.get(p.ki) || [], npp = bs.filter(b => b.wn), s = { npp: bs.length ? (npp.length ? 1 : -1) : 0, nppN: [...new Set(npp.map(b => b.w))], cust: spOf(p).some(k => HM[k].has(p.hi)), ever: spOf(p).some(k => HE[k].has(p.hi)), fu: (p.sp & 5) ? fuOf(p) : null, fuCan: !!(p.sp & 5) && !!DT.sales, rows: ROWK.get(p.ki) || [] };
    s.mani = s.rows.some(r => r.mani); s.mmh = s.rows.some(r => GR[r.gi].mmh); return p._s = s; }
  /* kế hoạch đã ra thông báo mời thầu (cùng địa bàn, cùng gói) ⇒ gói đó tính ở bước sau, không đếm 2 lần */
  const khOut = p => p._ko != null ? p._ko : (p._ko = pkSib(p, 1) ? 1 : 0);
  /* bước thật của gói, không giới hạn số ngày (30/12/2026, người dùng: xem gói thầu theo thời gian rộng hơn): [bước, ngày của bước yyyymmdd] */
  function buocOf(p) { if (p._bc) return p._bc; const b = p.st === 0 ? (khOut(p) || pkSib(p, 2) ? '' : 'kh') : p.st === 2 ? 'kq' : KQSET.has(p.ki) ? '' : !p.close ? (p.d >= shiftDays(TODAY, -20) ? 'tb' : '') : p.close >= TODAY ? 'tb' : 'mo'; return p._bc = [b, b === 'mo' ? p.close : p.d]; }
  /* giá trị ước tính theo giá MMH bán NPP của các mặt hàng nhóm MMH trong gói: gói chưa có kết quả ⇒ DT.pe (máy chủ tính sẵn từ danh mục trong hồ sơ), gói có kết quả ⇒ mặt hàng trúng thầu.
     Trả [[nhóm, USD, số mặt hàng, số mặt hàng chưa tính được]] */
  function peOf(p) { if (p._pe) return p._pe; let L = []; if (p.st === 2) { const m = new Map(); for (const r of ROWK.get(p.ki) || []) { if (!GR[r.gi].mmh) continue; let z = m.get(r.g); if (!z) m.set(r.g, z = [r.g, 0, 0, 0]); const v = r.est > 0 ? r.est : r.v > 0 ? r.v / 26000 : 0; z[1] += v; z[2]++; if (!v) z[3]++; } L = [...m.values()]; }
    else { const E = DT.pe || {}, io = iaOf(p); L = E[p.ki] || (io && io.via && E[io.via.ki]) || []; } return p._pe = L; }
  const RDS = new Set(DT.rd || []);   /* gói đã đọc hồ sơ, không có hàng nhóm MMH */
  function stageOf(p) { if (p.st === 0) return p.d >= shiftDays(TODAY, -60) && !khOut(p) ? 'kh' : ''; if (p.st === 2) return p.d >= shiftDays(TODAY, -30) ? 'kq' : ''; if (!p.close) return p.d >= shiftDays(TODAY, -20) && !KQSET.has(p.ki) ? 'tb' : ''; if (p.close >= TODAY) return KQSET.has(p.ki) ? '' : 'tb'; return p.close >= shiftDays(TODAY, -90) && !KQSET.has(p.ki) ? 'mo' : ''; }
  const STG = [['kh', 'Kế hoạch lựa chọn nhà thầu', 'Kế hoạch', 'đăng trong 60 ngày qua', p => -p.d], ['tb', 'Đang mời thầu', 'Mời thầu', 'còn hạn nộp hồ sơ; chưa rõ ngày đóng thầu thì tính gói đăng trong 20 ngày', p => p.close || 99999999], ['mo', 'Đã mở thầu, chờ kết quả', 'Mở thầu', 'đóng thầu trong 90 ngày qua', p => -p.close], ['kq', 'Có kết quả', 'Kết quả', 'trong 30 ngày qua', p => -p.d]];
  /* mỗi bước chia 3 nhóm để nhìn nhanh; bấm một nhóm để lọc */
  const SPLIT = { kh: [['Bệnh viện đang dùng MANI', 'var(--mani)'], ['Đã từng mua MANI', 'var(--b3)'], ['Bệnh viện mới', 'var(--oth)']], tb: [['Đóng trong 7 ngày', 'var(--neg)'], ['Còn trên 7 ngày', 'var(--b4)'], ['Chưa rõ ngày đóng', 'var(--oth)']],
    mo: [['Nhà phân phối đã tham dự', 'var(--pos)'], ['Nhà phân phối không tham dự', 'var(--neg)'], ['Chưa có danh sách', 'var(--oth)']], kq: [['Hàng MANI trúng', 'var(--mani)'], ['Hãng khác trúng nhóm hàng MMH', 'var(--neg)'], ['Gói khác', 'var(--oth)']] };
  const pkGs = p => p._gs || (p._gs = new Set([...(ROWK.get(p.ki) || []).map(r => r.g), ...(DL[p.ki] || []).map(x => x[11]), ...iaGroups(iaOf(p))].filter(x => GIX.has(x))));
  function splitOf(p) { const s = sigOf(p); if (p.stg === 'kh') return s.cust ? 0 : s.ever ? 1 : 2; if (p.stg === 'tb') { if (!p.close) return 2; return days(TODAY, p.close) <= 7 ? 0 : 1; }
    if (p.stg === 'mo') return s.npp === 1 ? 0 : s.npp === -1 ? 1 : 2; return s.mani ? 0 : s.mmh ? 1 : 2; }
  const pkName = p => cap(String(p.nm || '').replace(/^\s*mã\s*tbmt\s*:?\s*IB[\d-]+\s*[-–:]*\s*/i, '').replace(/^\s*gói\s*thầu(\s*số)?\s*[\dIVX.]*\s*[:\-–]\s*/i, '').trim() || p.nm || '');
  const hayOf = p => p._hay || (p._hay = smH([p.hn, p.prov, p.nm, p.k, p.w, (BID.get(p.ki) || []).map(b => b.w).join(' ')].join(' ')));
  function tpRender() { if (!TP.sg) { TP.sg = {}; TP.more = {}; TP.q = ''; TP.stg = ''; }
    { const sg = g0(); TP.sp = sg.sp || ''; TP.g = sg.all ? '' : sg.id; }
    $('#bar').innerHTML = prodBar() + `<input id="tQ" class="tq" type="search" placeholder="${innerWidth < 700 ? 'Tìm gói, bệnh viện, tỉnh' : 'Tìm bệnh viện, tên gói, tỉnh, số thông báo, nhà thầu'}" value="${esc(TP.q)}" aria-label="Tìm gói thầu"><div class="sp"></div><div class="ctl nl c-cat">Loại gói <div class="seg" id="tCat"></div></div>` + timeCtl();
    prodBarWire(); seg($('#tCat'), [[0, 'Vật tư'], [-1, 'Tất cả']], TP.cat, k => { TP.cat = +k; TP.more = {}; render(); });
    let tm = 0; $('#tQ').oninput = e => { clearTimeout(tm); const v = e.target.value; tm = setTimeout(() => { TP.q = v; TP.more = {}; tpPaint(); }, 160); };
    $('#main').className = 'main'; $('#main').innerHTML = `<div class="colx np tpx"><div class="tal" id="tAl"></div><div class="tsteps" id="tSt" role="tablist"></div><div class="board" id="tBd"></div></div>`;
    tpPaint(); }
  function tpPaint() {
    const pr = perRange(), phi = pr.hi === ANCHOR ? 1e9 : pr.hi, base0 = PK.filter(p => (!p.d || (p.d > pr.lo && p.d <= phi)) && (!TP.sp || (p.sp & SPBIT[TP.sp])) && (TP.cat < 0 || p.cat === TP.cat)).map(p => (p.stg = stageOf(p), p)).filter(p => p.stg);
    /* v40: chọn 1 nhóm sản phẩm ⇒ gói có hàng của nhóm đó trong danh mục đã đọc; gói chưa đọc được danh mục để riêng, bấm để xem thêm */
    const inG = TP.g ? base0.filter(p => pkGs(p).has(TP.g)) : base0, unk = TP.g ? base0.filter(p => !pkGs(p).size) : [], base = TP.unk && TP.g ? inG.concat(unk) : inG;
    const qs = smT(TP.q), P = qs.length ? base.filter(p => smOkT(qs, hayOf(p))) : base;
    const S = { kh: [], tb: [], mo: [], kq: [] }; for (const p of P) S[p.stg].push(p);
    const AL = [
      ['d7', S.tb.filter(p => p.close && days(TODAY, p.close) <= 7), 'Đóng thầu trong 7 ngày', 1, 'tb'],
      ['cust', [...S.tb, ...S.kh].filter(p => sigOf(p).cust), 'Gói mới của bệnh viện đang dùng MANI', 1, 'tb'],
      ['nonpp', S.mo.filter(p => sigOf(p).npp === -1), 'Đã mở thầu, nhà phân phối không tham dự', 1, 'mo'],
      ['nofu', [...S.tb, ...S.mo].filter(p => { const s = sigOf(p); return s.fuCan && (s.cust || s.npp === 1) && !s.fu; }), 'Sales chưa cập nhật', 1, 'tb'],
      ['lost', S.kq.filter(p => { const s = sigOf(p); return s.mmh && !s.mani; }), 'Hãng khác trúng nhóm hàng MMH', 1, 'kq'],
      ['npp', S.mo.filter(p => sigOf(p).npp === 1), 'Nhà phân phối đã tham dự, chờ kết quả', 0, 'mo'],
      ['won', S.kq.filter(p => sigOf(p).mani), 'Hàng MANI trúng', 0, 'kq'],
      ['new', S.kh.filter(p => !sigOf(p).ever), 'Kế hoạch thầu của bệnh viện mới', 0, 'kh']].filter(a => a[1].length);
    const pick = AL.find(a => a[0] === TP.al), only = pick ? new Set(pick[1]) : null; if (!pick) TP.al = '';
    fltBar([], () => { });
    $('#tAl').innerHTML = `<span class="tl">Cần xử lý</span>` + (AL.map(a => `<button class="${a[3] ? 'r' : ''}" data-k="${a[0]}" aria-pressed="${TP.al === a[0]}"><b>${N(a[1].length)}</b><span>${a[2]}</span></button>`).join('') || '<span class="note">Không có gói cần xử lý trong phạm vi đang chọn.</span>') + (TP.g && unk.length ? `<button class="unk" id="tUnk" aria-pressed="${!!TP.unk}"><b>${N(unk.length)}</b><span>${TP.unk ? 'Ẩn gói' : 'Xem thêm gói'} chưa đọc được danh mục</span></button>` : '');
    if ($('#tUnk')) $('#tUnk').onclick = () => { TP.unk = !TP.unk; tpPaint(); };
    $$('#tAl button[data-k]').forEach(b => b.onclick = () => { const on = TP.al !== b.dataset.k; TP.al = on ? b.dataset.k : ''; if (on) { const a = AL.find(x => x[0] === TP.al); TP.sg = {}; TP.more = {}; const st = STG.map(x => x[0]).find(k => a[1].some(p => p.stg === k)); if (st) TP.stg = st; } tpPaint(); });
    /* từng bước */
    const L = {}; for (const [k, , , , ord] of STG) { const all = S[k].filter(p => !only || only.has(p)), cnt = [0, 0, 0]; for (const p of all) cnt[p._sp = splitOf(p)]++;
      const f = TP.sg[k], l = (f == null ? all : all.filter(p => p._sp === f)).sort((x, y) => { const sx = sigOf(x), sy = sigOf(y); return (sy.cust - sx.cust) || ord(x) - ord(y); });
      L[k] = { all, cnt, l, val: all.reduce((s, p) => s + (p.price || 0), 0), mx: Math.max(1, ...l.map(p => p.price || 0)) }; }
    if (!TP.stg || !L[TP.stg].all.length) TP.stg = (STG.find(x => x[0] === 'tb' && L.tb.all.length) || STG.find(x => L[x[0]].all.length) || STG[1])[0];
    const bar3 = (k, h) => { const o = L[k], T = o.all.length || 1; return `<span class="sp3" style="height:${h}px">` + o.cnt.map((c, i) => c ? `<i style="flex:${c};background:${SPLIT[k][i][1]}"></i>` : '').join('') + `</span>`; };
    $('#tSt').innerHTML = STG.map(([k, n, sh], i) => `<button role="tab" data-k="${k}" aria-selected="${TP.stg === k}"><span class="no">${i + 1}</span><b>${N(L[k].all.length)}</b><span class="n1">${n}</span><span class="n2">${sh}</span><span class="vv">${L[k].val ? fmtV(L[k].val) + ' ' + CUR.unit() : '&nbsp;'}</span>${bar3(k, 5)}</button>`).join('');
    $$('#tSt button').forEach(b => b.onclick = () => { TP.stg = b.dataset.k; tpPaint(); const y = $('#tSt').getBoundingClientRect().top; if (y < 0) $('#tSt').scrollIntoView({ block: 'start' }); });
    const PG = innerWidth < 1160 ? 12 : 24;
    $('#tBd').innerHTML = STG.map(([k, n, , sub]) => { const o = L[k], f = TP.sg[k], show = PG + (TP.more[k] || 0), T = o.all.length;
      return `<div class="stg${TP.stg === k ? ' on' : ''}" data-k="${k}"><div class="shd"><b>${n}</b><span>${sub}</span></div>` +
        (T ? `<div class="lg3">` + SPLIT[k].map(([nm, c], i) => o.cnt[i] ? `<button data-s="${k}:${i}" aria-pressed="${f === i}"><i style="background:${c}"></i>${nm} <b>${N(o.cnt[i])}</b></button>` : '').join('') + `</div>` : '') +
        `<div class="list">` + o.l.slice(0, show).map((p, i) => card(p, i, o.mx)).join('') + (o.l.length > show ? `<button class="more" data-m="${k}">Xem thêm ${N(Math.min(24, o.l.length - show))} gói (còn ${N(o.l.length - show)})</button>` : '') + (o.l.length ? '' : `<div class="note" style="padding:14px 4px">${qs.length ? 'Không có gói khớp từ khóa ở bước này.' : 'Không có gói.'}</div>`) + `</div></div>`; }).join('');
    $$('#tBd .pk').forEach(el => { const p = PK[+el.dataset.i]; el.onclick = () => pkDrawer(p); });
    $$('#tBd .lg3 button').forEach(b => b.onclick = () => { const [k, i] = b.dataset.s.split(':'); TP.sg[k] = TP.sg[k] === +i ? null : +i; TP.more[k] = 0; tpPaint(); });
    $$('#tBd .more').forEach(b => b.onclick = () => { TP.more[b.dataset.m] = (TP.more[b.dataset.m] || 0) + 24; tpPaint(); });
    $('#foot').innerHTML = `<span>Đang xem: <b>${N(P.length)}</b> gói thầu${qs.length ? ' khớp từ khóa' : ''} · ${perTxt()}${pick ? ' · đang lọc: '+esc(pick[2])+' <button class="clr" id="tClr">Bỏ lọc</button>' : ''}</span><span class="nt">Nguồn: muasamcong, Báo Đấu thầu, Tender Map</span>`;
    if ($('#tClr')) $('#tClr').onclick = () => { TP.al = ''; tpPaint(); }; }
  /* 14/12/2026 (người dùng: 4 cột chật, khó thấy tiến độ thật) — mỗi gói 1 dòng rộng: thời điểm · địa bàn + gói · đường tiến độ 4 bước có ngày · giá gói · tình trạng */
  let TBK = null; const tbOfK = ki => { if (!TBK) { TBK = new Map(); for (const q of PK) if (q.st === 1) TBK.set(q.ki, q); } return TBK.get(ki); };
  function trackOf(p) { if (p._tr) return p._tr; const kh = p.st === 0 ? p : pkSib(p, 0), tb = p.st === 1 ? p : p.st === 2 ? (tbOfK(p.ki) || null) : pkSib(p, 1), cl = tb && tb.close ? tb.close : 0,
      kq = p.st === 2 ? p : null, bs = (BID.get(p.ki) || []).length, opened = !!(cl && cl <= TODAY);
    return p._tr = { kh: kh ? kh.d : 0, tb: tb ? tb.d : 0, cl, mo: opened || bs || kq ? (cl || 0) : 0, bs, kq: kq ? kq.d : 0, has: { kh: !!kh, tb: !!tb, mo: opened || !!bs || !!kq, kq: !!kq || KQSET.has(p.ki) } }; }
  function card(p, i, mx) { const s = sigOf(p), dl = p.stg === 'tb' && p.close ? days(TODAY, p.close) : null, ch = [], T = trackOf(p);
    let when = dmy(p.d).slice(0, 5), wsub = '', wc = '', tone = '';
    if (p.stg === 'kh') wsub = 'đăng kế hoạch';
    if (p.stg === 'tb' && dl == null) wsub = 'đăng mời thầu'; else if (p.stg === 'tb') { if (dl > 200) { when = dmy(p.close).slice(0, 5); wsub = 'đóng thầu'; } else { when = dl <= 0 ? 'Hôm nay' : dl + ' ngày'; wsub = dl <= 0 ? 'đóng thầu' : 'đến khi đóng thầu'; wc = dl <= 7 ? ' al' : ''; if (dl <= 7) tone = ' t-al'; } }
    if (p.stg === 'mo') { const w = days(p.close, TODAY); when = w + ' ngày'; wsub = 'từ khi mở thầu'; if (w > 45) wc = ' al'; }
    if (p.stg === 'kq') wsub = 'có kết quả';
    if (s.cust) { const m = maniAt(p).live.map(o => o.s); ch.push(`<span class="c mn">Đang dùng MANI: ${esc(m.slice(0, 2).join(', '))}${m.length > 2 ? ' +' + (m.length - 2) : ''}</span>`); } else if (p.stg === 'kh' && !s.ever) ch.push(`<span class="c no">Bệnh viện mới</span>`);
    if (p.stg === 'mo') { if (s.npp === 1) ch.push(`<span class="c ok">${esc(s.nppN.join(', '))} đã tham dự</span>`); else if (s.npp === -1) { ch.push(`<span class="c al">Nhà phân phối không tham dự</span>`); tone = ' t-al'; } else ch.push(`<span class="c no">Chưa có danh sách nhà thầu</span>`); }
    if (p.stg === 'kq') { if (s.mani) { ch.push(`<span class="c mn s">Hàng MANI trúng${p.wn ? ' qua ' + esc(p.w) : ''}</span>`); tone = ' t-mn'; } else if (s.mmh) { ch.push(`<span class="c al">Hãng khác trúng</span>`); tone = ' t-al'; } }
    if (s.fu) ch.push(`<span class="c ok">Sales: ${esc(MTR(s.fu.stage))}</span>`); else if (s.fuCan && p.stg !== 'kq' && (s.cust || s.npp === 1)) ch.push(`<span class="c al">Sales chưa cập nhật</span>`);
    if (!tone && s.cust) tone = ' t-mn';
    const w = p.price ? Math.max(4, Math.sqrt(p.price / mx) * 100) : 0, ww = p.stg === 'kq' && p.win && p.price ? Math.min(100, p.win / p.price * 100) : 0, meta = [];
    if (p.stg === 'kq' && p.win) meta.push(`trúng <b>${fmtV(p.win)}</b>`); if (p.nb || T.bs) meta.push(`<b>${p.nb || T.bs}</b> nhà thầu`); if (p.stg === 'kq' && !s.mani && p.w) meta.push(esc(title(p.w)));
    const cur = { kh: 0, tb: 1, mo: 2, kq: 3 }[p.stg], st = (k, j) => T.has[k] ? (j === cur ? 'cur' : 'ok') : j < cur ? 'skip' : 'no';
    const nodes = [['kh', 'Kế hoạch', T.kh ? dmy(T.kh).slice(0, 5) : ''], ['tb', 'Mời thầu', T.tb ? dmy(T.tb).slice(0, 5) : ''], ['mo', 'Mở thầu', T.cl ? dmy(T.cl).slice(0, 5) + (T.cl > TODAY ? ' (dự kiến)' : '') : ''], ['kq', 'Kết quả', T.kq ? dmy(T.kq).slice(0, 5) : '']]
      .map(([k, n, d], j) => { const c = st(k, j); return `<span class="tn s-${c}"><i></i><b>${n}</b><em>${d || (c === 'skip' ? 'không có tin' : c === 'no' ? '—' : '')}</em></span>`; }).join('');
    return `<div class="pk pkr${tone}" data-i="${PK.indexOf(p)}" style="animation-delay:${Math.min(i, 10) * 22}ms"><div class="pw${wc}"><b>${when}</b><small>${wsub}</small></div>`
      + `<div class="pm"><div class="h">${esc(p.hn)}</div><div class="nm">${esc(pkName(p))}</div><div class="pv">${esc(p.prov)}${p.k ? ' · ' + esc(p.k) : ''}</div></div>`
      + `<div class="trk">${nodes}</div>`
      + `<div class="vz">${p.price ? `<b>${fmtV(p.price)}</b><span class="vb"><i style="width:${w.toFixed(1)}%">${ww ? `<u style="width:${ww.toFixed(1)}%"></u>` : ''}</i></span>` : '<span class="mu">Chưa rõ giá gói</span>'}${meta.length ? `<span class="mt">${meta.join(' · ')}</span>` : ''}</div>`
      + `<div class="chs">${ch.join('')}</div></div>`; }
  /* gói chưa có kết quả: phần có thể có hàng MANI — dòng HSMT / QĐ KHLCNT đã đọc; chưa đọc ⇒ nhóm hàng MMH địa bàn đã mua ở gói gần nhất */
  const iaKind = d => { const t = String((d && d.k) || ''); return /khlcnt|kế hoạch/i.test(t) || d.s === 'kh' || d.s === 'khmt' ? 'Quyết định phê duyệt kế hoạch' : /chương|yêu cầu|kỹ thuật/i.test(t) ? 'Yêu cầu kỹ thuật (HSMT)' : /hsmt|hồ sơ mời thầu/i.test(t) ? 'Hồ sơ mời thầu' : (t || 'Hồ sơ'); };
  /* danh mục hàng hóa đầy đủ của từng tài liệu; dòng thuộc nhóm hàng MMH tô vàng */
  function pkAllHtml(p) { const io = iaOf(p), A = io ? io.A : []; if (!A.length) return '';
    return A.map(d => { const rs = (d.r || []).slice().sort((x, y) => (y[6] ? 1 : 0) - (x[6] ? 1 : 0)), more = (d.n || 0) - rs.length;
      return `<h4 class="dh">Danh mục hàng hóa · ${esc(iaKind(d))}${io.via ? ` (gói ${esc(io.via.k || '')})` : ''}<small>${N(d.n || rs.length)} mặt hàng${d.t ? ' · tổng ' + fmtV(d.t) + ' ' + CUR.unit() : ''}${d.u ? ` · <a href="${esc(d.u)}" target="_blank" rel="noopener">Xem tệp</a>` : ''}</small></h4>`
        + (rs.length ? `<table class="itm ia"><thead><tr><th>Mặt hàng</th><th class="r">Số lượng</th><th class="r">Đơn giá (${CUR.su()})</th><th class="r">Thành tiền (${CUR.unit()})</th></tr></thead><tbody>`
        + rs.map(x => { const G = x[6] ? GR[GIX.get(x[6])] : null; return `<tr class="${x[6] ? 'iam' : ''}"><td class="w2">${esc(cap(x[0]))}<div class="s2">${[x[1], x[7]].filter(Boolean).map(esc).join(' · ')}${G ? `${x[1] || x[7] ? ' · ' : ''}<b>nhóm hàng MMH: ${esc(G.short || G.name)}</b>` : ''}</div></td><td class="r" data-l="Số lượng">${x[3] ? N(x[3]) : '–'}${x[2] ? `<div class="s2">${esc(MTR(x[2]))}</div>` : ''}</td><td class="r" data-l="Đơn giá">${x[4] ? PZ(x[4]) : '–'}</td><td class="r" data-l="Thành tiền">${x[5] ? fmtV(x[5]) : '–'}</td></tr>`; }).join('') + '</tbody></table>'
        + (more > 0 ? `<p class="s2">Còn ${N(more)} mặt hàng khác trong tệp.</p>` : '') : '<p class="s2">Tài liệu này không có bảng danh mục hàng hóa.</p>'); }).join(''); }
  function pkMayHtml(p) { const L = DL[p.ki];
    if (L && L.length) { const ev = { ok: 'Có mã MANI đáp ứng', no: 'Cấu hình chưa phù hợp với MANI', gen: 'Thông số chung' };
      return `<h4 class="dh">Danh sách hàng hóa mời thầu<small>${N(L.length)} mặt hàng thuộc nhóm hàng MMH</small></h4><table class="itm"><thead><tr><th>Mặt hàng</th><th class="r">Số lượng</th><th class="r">Giá kế hoạch (${CUR.su()})</th><th>Mã MANI</th></tr></thead><tbody>`
        + L.map(x => `<tr><td class="w2">${esc(cap(x[2]))}<div class="s2">${esc(MTR(x[0]))}${x[9] ? ' · ' + esc(x[9]) : ''}</div></td><td class="r" data-l="Số lượng">${x[4] ? N(x[4]) : '–'}${x[3] ? `<div class="s2">${esc(MTR(x[3]))}</div>` : ''}</td><td class="r" data-l="Giá kế hoạch">${x[5] ? PZ(x[5]) : '–'}${x[6] ? `<div class="s2">tổng ${fmtV(x[6])}</div>` : ''}</td><td data-l="Mã MANI" class="${x[7] === 'ok' ? 'mn' : ''}">${esc(x[8] || '')}${x[7] && ev[x[7]] ? `<div class="s2">${ev[x[7]]}</div>` : ''}</td></tr>`).join('') + '</tbody></table>'; }
    const sb = spOf(p), prev = R.filter(r => r.hi === p.hi && GR[r.gi].mmh && (!sb.length || sb.includes(r.sp)) && r.ki !== p.ki);
    if (!prev.length) return `<h4 class="dh">Danh sách hàng hóa trúng thầu</h4><p class="s2">Chưa có.</p>`;
    const by = new Map(); for (const r of prev) { const o = by.get(r.g); if (!o || r.d > o.d) by.set(r.g, { d: r.d, ki: r.ki }); }
    const rows = []; for (const [g, o] of by) { const rs = prev.filter(r => r.g === g && r.ki === o.ki), q = rs.reduce((t, r) => t + r.q, 0), v = rs.reduce((t, r) => t + r.v, 0), dur = Math.max(0, ...rs.map(r => r.dur || 0)), bm = new Map(), wm = new Map();
      for (const r of rs) { bm.set(r.b, (bm.get(r.b) || 0) + r.q); wm.set(r.w, (wm.get(r.w) || 0) + r.v); }
      rows.push({ g: GR[GIX.get(g)], d: o.d, k: rs[0].k, q, v, dur, b: [...bm].sort((x, y) => y[1] - x[1]).map(x => x[0]), w: [...wm].sort((x, y) => y[1] - x[1])[0][0], wn: rs.some(r => r.wn), mani: rs.some(r => r.mani), n: rs.length }); }
    rows.sort((x, y) => y.v - x.v);
    return `<h4 class="dh">Danh sách hàng hóa trúng thầu<small>gói gần nhất của bệnh viện · nhóm hàng MMH</small></h4><table class="itm"><thead><tr><th>Nhóm sản phẩm</th><th class="r">Số lượng</th><th class="r">Đơn giá bình quân (${CUR.su()})</th><th>Nhà thầu trúng</th></tr></thead><tbody>`
      + rows.map(o => `<tr><td class="w2">${esc(o.g.name)}<div class="s2"><span class="${o.mani ? 'mn' : ''}">${esc(o.b.slice(0, 3).join(', '))}</span> · ${N(o.n)} mặt hàng · ${dmy(o.d)} · ${esc(o.k)}</div></td><td class="r" data-l="Số lượng">${N(o.q)}<div class="s2">${o.dur ? o.dur + ' tháng' : 'tạm tính 12 tháng'}</div><div class="s2">≈ ${N(mRound(o.q / (o.dur || 12)))} ${esc(o.g.unit)}/tháng</div></td><td class="r" data-l="Đơn giá bình quân">${o.q ? PZ(o.v / o.q) : '–'}<div class="s2">tổng ${fmtV(o.v)}</div></td><td data-l="Nhà thầu trúng" class="${o.wn ? 'nppc' : ''}">${ntA(o.w)}</td></tr>`).join('') + '</tbody></table>'; }
  /* hàng MANI địa bàn đang dùng (hợp đồng còn hiệu lực) / đã từng mua — theo nhóm sản phẩm */
  function maniAt(p) { const sb = spOf(p), live = new Map(), ever = new Map();
    for (const c of CON) { if (c.r.hi !== p.hi || (sb.length && !sb.includes(c.r.sp))) continue; const g = GR[c.r.gi], k = g.name;
      const o = (c.live ? live : ever).get(k) || { k, s: g.short || g.name, q: 0, e: 0, d: 0, u: g.unit }; o.q += c.r.q; o.e = Math.max(o.e, c.e); o.d = Math.max(o.d, c.r.d); (c.live ? live : ever).set(k, o); }
    for (const k of live.keys()) ever.delete(k);
    const srt = m => [...m.values()].sort((x, y) => y.q - x.q); return { live: srt(live), ever: srt(ever) }; }
  /* 14/12/2026 (người dùng): chi tiết gói chỉ phân tích ĐÚNG bước hiện tại; lịch sử gói cũ rút thành vài dòng ý chính (gói gần nhất: hãng, SL / năm, giá trúng) */
  function pkPrev(p) { const sb = spOf(p), prev = R.filter(r => r.hi === p.hi && GR[r.gi].mmh && (!sb.length || sb.includes(r.sp)) && r.ki !== p.ki && r.d <= (p.d || TODAY)), by = new Map();
    for (const r of prev) { const o = by.get(r.g); if (!o || r.d > o.d) by.set(r.g, { d: r.d, ki: r.ki }); }
    const out = []; for (const [g, o] of by) { const rs = prev.filter(r => r.g === g && r.ki === o.ki), G = GR[GIX.get(g)], q = rs.reduce((t, r) => t + r.q, 0), v = rs.reduce((t, r) => t + r.v, 0), dur = Math.max(0, ...rs.map(r => r.dur || 0)), bm = new Map();
      for (const r of rs) bm.set(r.b, (bm.get(r.b) || 0) + r.q); const b = [...bm].sort((x, y) => y[1] - x[1])[0][0], yq = q * 12 / Math.max(12, dur || 12), e = dur ? shiftDays(o.d, Math.round(dur * 30.4)) : 0;
      out.push({ v, t: `<b>${esc(G.short || G.name)}</b>: <span class="${b === 'MANI' ? 'mn' : ''}">${esc(b)}</span> đang cung cấp khoảng <b>${N(mRound(yq))}</b> ${esc(G.unit)}/năm${q && v ? `, giá trúng thầu <b>${PZ(v / q)}</b> ${CUR.su()}/${esc(G.unit)}` : ''} · gói ${dmy(o.d)}${e ? `, hợp đồng đến ${String(e).slice(4, 6)}/${String(e).slice(0, 4)}` : dur ? '' : ' (chưa rõ thời hạn)'}` }); }
    return out.sort((x, y) => y.v - x.v).slice(0, 4).map(x => x.t); }
  /* v44: con số chính + ảnh sản phẩm theo đúng bước của gói */
  function pkAna(p, s, bs, L) { const F = [], u = CUR.unit(), io = iaOf(p), nIa = iaRows(io).length, pr = p.price ? [fmtV(p.price), u + ' giá gói', ''] : null;
    if (p.stg === 'kq') { const win = p.win || AN.sm(s.rows, r => r.v), k = p.price && p.win ? (1 - p.win / p.price) * 100 : null, mr = s.rows.filter(r => r.mani); F.push(win ? [fmtV(win), u+' giá trúng thầu', k != null && k > -5 && k < 70 ? (k >= .5 ? `thấp hơn giá gói ${nf1.format(k)}%` : 'bằng giá gói') : ''] : null, pr, bs.length ? [N(bs.length), 'nhà thầu tham dự', N(bs.filter(b => b.won).length) + ' nhà thầu trúng'] : null, s.rows.length ? [N(mr.length) + ' / ' + N(s.rows.length), 'mặt hàng là MANI', mr.length ? fmtV(AN.sm(mr, r => r.v)) + ' ' + u : '', 'm'] : null); }
    else if (p.stg === 'mo') { const t = bs[0], n = bs.find(b => b.wn), b2 = bs[1]; F.push(pr, bs.length ? [N(bs.length), 'nhà thầu tham dự', ''] : null, t && t.p ? [fmtV(t.p), u + ' giá thấp nhất', p.price ? `bằng ${P1(pct(t.p, p.price))} giá gói` : ''] : null, n ? [bs.indexOf(n) + 1 + ' / ' + bs.length, 'hạng giá của nhà phân phối', esc(n.w), 'm'] : b2 && b2.p && t.p ? [nf1.format((b2.p / t.p - 1) * 100) + '%', 'chênh lệch giữa hạng 2 và hạng 1', ''] : null); }
    else { const ok = L.filter(x => x[7] === 'ok').length; F.push(pr, p.stg === 'tb' && p.close && p.close >= TODAY ? [N(days(TODAY, p.close)), 'ngày tới đóng thầu', dmy(p.close)] : null, nIa || L.length ? [N(Math.max(nIa, L.length)), 'mặt hàng trong danh mục', ''] : null, L.length ? [N(L.length), 'mặt hàng thuộc nhóm MMH', ok ? N(ok) + ' có mã MANI đáp ứng' : '', 'm'] : null); }
    const f = F.filter(Boolean); let h = f.length ? AN.figs(f) : '';
    if (p.stg === 'kq') { const rs = s.rows.filter(r => GR[r.gi].mmh); if (rs.length) h += AN.prods(rs, 8); }
    else { const G = new Map(); for (const x of L) { const c = x[11] || (GR.find(z => z.name === x[0]) || {}).id, g = GR[GIX.get(c)]; if (!g || !g.mmh) continue; const o = G.get(c) || { g, n: 0, q: 0, v: 0, ok: 0 }; o.n++; o.q += +x[4] || 0; o.v += +x[6] || (+x[5] || 0) * (+x[4] || 0); if (x[7] === 'ok') o.ok++; G.set(c, o); }
      const l = [...G.values()].sort((x, y) => y.v - x.v || y.q - x.q), lastP = g => { const r = R.filter(z => z.hi === p.hi && z.gi === GIX.get(g.id) && z.q > 0).sort((x, y) => y.d - x.d)[0]; return r ? `lần trước: ${esc(r.b)} ${dmy(r.d)}` : 'bệnh viện chưa có kết quả nhóm này'; };
      if (l.length) h += `<div class="anp">` + l.map(o => `<div>${AN.pic(o.g)}<div class="t"><b>${esc(o.g.short || o.g.name)}</b><small>${N(o.n)} mặt hàng mời thầu</small></div><div class="q"><b>${o.q ? N(o.q) : '–'}</b><small>${esc(o.g.unit)}</small></div><div class="s"><i class="anb"><i style="width:${pct(o.ok, o.n).toFixed(1)}%"></i></i><small><b>${N(o.ok)} / ${N(o.n)}</b> có mã MANI đáp ứng · ${lastP(o.g)}</small></div><div class="p"><b>${o.v ? fmtV(o.v) : '–'}</b><small>${o.v ? u + ' theo giá kế hoạch' : 'chưa có giá kế hoạch'}</small></div></div>`).join('') + `</div>`; }
    return h ? `<div class="an">${h}</div>` : ''; }
  function pkDrawer(p) { const s = sigOf(p), bs = (BID.get(p.ki) || []).slice().sort((x, y) => x.p - y.p), STN = { kh: 'Kế hoạch lựa chọn nhà thầu', tb: 'Đang mời thầu', mo: 'Đã mở thầu, chờ kết quả', kq: 'Có kết quả' };
    const si = ['kh', 'tb', 'mo', 'kq'].indexOf(p.stg), L = DL[p.ki] || [];
    /* nhà thầu trúng ở danh sách mặt hàng mà chưa có trong danh sách nhà thầu tham dự ⇒ thêm vào (hai nguồn khác nhau) */
    { const have = new Set(bs.map(b => fo(b.w))), add = new Map(); for (const r of s.rows) { if (!r.w || /^(chưa rõ|unknown)/i.test(r.w) || have.has(fo(r.w))) continue; const o = add.get(r.w) || { w: r.w, wn: r.wn, p: 0, won: 1, x: 1 }; o.p += r.v || 0; add.set(r.w, o); } bs.push(...add.values()); bs.sort((x, y) => (x.p || 9e15) - (y.p || 9e15)); }
    /* ý chính theo bước */
    const K = [];
    if (p.stg === 'kh') K.push(`Kế hoạch đăng ngày ${dmy(p.d)}${p.price ? `, giá gói <b>${fmtV(p.price)}</b> ${CUR.unit()}` : ''}. Chưa có hồ sơ mời thầu.`);
    { const io = iaOf(p), A = io ? io.A : [], rs = iaRows(io);
      if (p.stg === 'kh') { const t = pkSib(p, 1); if (t) { K[0] = K[0].replace(' Chưa có hồ sơ mời thầu.', ''); K.push(`Đã có thông báo mời thầu <b>${esc(t.k || '')}</b> ngày ${dmy(t.d)}${t.close ? ` · đóng thầu ${dmy(t.close)}` : ''}.`); } }
      if (A.length && (p.stg === 'kh' || p.stg === 'tb')) { const gs = [...new Set(rs.map(x => x[6]).filter(Boolean))], n = A.reduce((t, d) => t + (d.n || (d.r || []).length), 0);
        K.push(`Đã đọc ${esc(A.map(d => iaKind(d)).filter((x, i, a) => a.indexOf(x) === i).join(', '))}${io.via ? ` của gói ${io.via.st === 0 ? 'kế hoạch' : 'mời thầu'} ${esc(io.via.k || '')}` : ''}: <b>${N(n)}</b> mặt hàng · ${gs.length ? `có sản phẩm thuộc nhóm hàng MMH: <b>${esc(gs.map(g => (GR[GIX.get(g)] || {}).short || g).join(', '))}</b>` : '<b>không có sản phẩm thuộc nhóm hàng MMH</b>'}.`); }
      else if (p.stg === 'kh') K.push('Chưa đọc được danh mục hàng hóa trong tài liệu kế hoạch.'); }
    if (p.stg === 'tb') { K.push(p.close ? `Đóng thầu <b>${dmy(p.close)}</b> · còn <b>${days(TODAY, p.close)}</b> ngày${p.price ? ` · giá gói ${fmtV(p.price)} ${CUR.unit()}` : ''}.` : `Thông báo mời thầu đăng ngày ${dmy(p.d)}${p.price ? ` · giá gói ${fmtV(p.price)} ${CUR.unit()}` : ''} · chưa có ngày đóng thầu trong dữ liệu.`);
      if (L.length) { const ok = L.filter(x => x[7] === 'ok').length, no = L.filter(x => x[7] === 'no').length; K.push(`Hồ sơ mời thầu có <b>${N(L.length)}</b> mặt hàng thuộc nhóm hàng MMH${ok ? ` · <b>${N(ok)}</b> có mã MANI đáp ứng` : ''}${no ? ` · ${N(no)} có cấu hình chưa phù hợp với MANI` : ''}.`); }
      else if (!iaOf(p)) K.push('Chưa đọc được danh mục hàng hóa trong hồ sơ mời thầu.'); }
    if (p.stg === 'mo') { if (bs.length) { const npp = bs.filter(b => b.wn), top = bs[0]; K.push(`<b>${N(bs.length)}</b> nhà thầu tham dự · giá thấp nhất: <b>${esc(top.w)}</b>${top.p ? ` ${fmtV(top.p)} ${CUR.unit()}` : ''}.`);
        K.push(npp.length ? npp.map(b => `Nhà phân phối của MMH <b>${esc(b.w)}</b> xếp hạng giá <b>${bs.indexOf(b) + 1}/${bs.length}</b>${b.p && top.p && b !== top ? ` (cao hơn hạng 1 ${nf0.format((b.p / top.p - 1) * 100)}%)` : ''}.`).join('<br>') : 'Không có nhà phân phối hoặc đại lý của MMH trong danh sách nhà thầu.'); }
      else K.push(`Đóng thầu ${dmy(p.close)} · chưa có danh sách nhà thầu tham dự.`); }
    if (p.stg === 'kq') { const won = bs.filter(b => b.won), mani = s.rows.filter(r => r.mani); K.push(`Nhà thầu trúng: <b>${won.slice(0, 3).map(b => esc(b.w)).join(', ') || 'chưa rõ'}</b>${won.length > 3 ? ` và ${N(won.length - 3)} nhà thầu khác` : ''}${bs.length ? ` (trong ${N(bs.length)} nhà thầu tham dự)` : ''}${p.win ? ` · giá trúng thầu ${fmtV(p.win)} ${CUR.unit()}` : ''}.`);
      K.push(mani.length ? `MANI trúng <b>${N(mani.length)}</b> mặt hàng · ${N(mani.reduce((t, r) => t + r.q, 0))} ${esc(GR[mani[0].gi].unit)}.` : 'Không có hàng MANI trúng ở gói này.'); }
    const pv = p.stg === 'kq' ? [] : pkPrev(p), m = maniAt(p);
    let h = `<div class="dst">` + STG.map(([k, , sh], i) => `<span class="${i < si ? 'dn1' : i === si ? 'cur' : ''}"><i>${i + 1}</i>${sh}</span>`).join('') + `</div>
      ${pkAna(p, s, bs, L)}<div class="pkk"><b>${STN[p.stg]}</b><ul>${K.map(x => `<li>${x}</li>`).join('')}</ul>${pv.length ? `<div class="pkh">Gói gần nhất của bệnh viện</div><ul>${pv.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
        ${m.live.length ? `<div class="pkh">Hàng MANI đang cung cấp</div><ul>${m.live.map(o => `<li><b>${esc(o.k)}</b> · ${N(o.q)} ${esc(MTR(o.u))} · hợp đồng đến ${('0' + (o.e % 12 + 1)).slice(-2)}/${Math.floor(o.e / 12)}</li>`).join('')}</ul>` : ''}
        ${s.fu ? `<div class="pkh">Sales cập nhật</div><ul><li>${esc(MTR(s.fu.stage))} · ${esc(s.fu.pic)} · ${esc(s.fu.at)}${s.fu.note ? ' — ' + esc(String(s.fu.note).slice(0, 160)) : ''}</li></ul>` : ''}</div>
      <dl><dt>Địa bàn</dt><dd>${esc(p.hn)} · ${esc(p.prov)}</dd><dt>Tên gói</dt><dd>${esc(pkName(p))}</dd><dt>Số thông báo</dt><dd>${esc(p.k || '')}</dd><dt>Hình thức</dt><dd>${esc(DT.forms[p.form] || 'Chưa rõ')}</dd><dt>Giá gói</dt><dd>${p.price ? fmtV(p.price) + ' ' + CUR.unit() : 'Chưa rõ'}</dd><dt>Ngày đăng</dt><dd>${dmy(p.d)}</dd>${p.close ? `<dt>Đóng thầu</dt><dd>${dmy(p.close)}</dd>` : ''}</dl>`;
    /* chi tiết của đúng bước */
    if ((p.stg === 'mo' || p.stg === 'kq') && bs.length) h += `<h4 class="dh">Nhà thầu tham dự<small>${N(bs.length)}</small></h4><table><thead><tr><th>#</th><th>Nhà thầu</th><th class="r">Giá dự thầu (${CUR.unit()})</th><th>Kết quả</th></tr></thead><tbody>` + bs.slice(0, 30).map((b, i) => `<tr class="${b.wn ? 'npp' : ''}"><td>${i + 1}</td><td>${ntA(b.w)}${b.wn ? ' <span class="s2">· NPP của MMH</span>' : ''}</td><td class="r">${b.p ? fmtV(b.p) : ''}${b.x ? '<div class="s2">tổng giá trúng các mặt hàng</div>' : ''}</td><td>${b.won ? 'Trúng' : p.stg === 'kq' ? 'Không trúng' : ''}</td></tr>`).join('') + '</tbody></table>';
    if (p.stg === 'kq' && s.rows.length) { const rs = s.rows.slice().sort((x, y) => (y.mani - x.mani) || (y.v - x.v));
      h += `<h4 class="dh">Mặt hàng trúng thầu<small>${N(rs.length)}</small></h4><table class="itm"><thead><tr><th>Mặt hàng</th>${itHeadF()}</tr></thead><tbody>` + rs.slice(0, 60).map(r => `<tr><td class="w2">${esc(cap(r.nm))}<div class="s2"><span class="${r.mani ? 'mn' : ''}">${esc(r.b)}</span> · ${esc(GR[r.gi].short)} · ${esc(r.t)}</div></td>${itCells(r)}</tr>`).join('') + '</tbody></table>'; }
    if (p.stg === 'tb' || p.stg === 'kh') h += pkAllHtml(p);
    if ((p.stg === 'tb' || p.stg === 'kh') && L.length) h += pkMayHtml(p);
    drawer('Gói thầu', p.hn, '', h + docBox() + `<p style="margin-top:14px"><a href="#" data-hs="${p.hi}" style="color:var(--ink)">Xem mọi gói thầu của bệnh viện này</a></p>`); docLoad(p.k); }

  /* ═════════ HỒ SƠ ĐỊA BÀN (22/12/2026, người dùng: "bấm trong Tender Result phải ra luôn dữ liệu của địa bàn đó hoặc file trên Google Drive, không nhảy sang Tender Map") ═════════ */
  const DOCO = { kh: 'Kế hoạch lựa chọn nhà thầu', tbmt: 'Thông báo mời thầu và hồ sơ mời thầu', mo: 'Mở thầu', kq: 'Kết quả' };
  function docLoad(no) { const el = $('#pkF'); if (!el) return; no = String(no || '').toUpperCase(); if (!/^[A-Z]{2}\d{8}/.test(no)) { el.innerHTML = '<p class="s2">Gói thầu không có số thông báo nên chưa có hồ sơ.</p>'; return; }
    el.innerHTML = '<p class="s2">Đang mở danh sách hồ sơ…</p>'; el.dataset.no = no;
    window.KQ_PKFILES(no).then(d => { const e2 = $('#pkF'); if (!e2 || e2.dataset.no !== no) return; if (!d || !d.ok) { e2.innerHTML = `<p class="s2">${esc((d && d.error) || 'Không đọc được danh sách hồ sơ.')}</p>`; return; }
      const F = (d.files || []).filter(f => /^https:/.test(f.u)); let h = '';
      for (const k of ['kq', 'mo', 'tbmt', 'kh']) { const l = F.filter(f => (DOCO[f.s] ? f.s : 'tbmt') === k); if (l.length) h += `<div class="dcs"><b>${DOCO[k]}</b>${l.map(f => `<a href="${esc(f.u)}" target="_blank" rel="noopener">${esc(String(f.n).replace(/^[A-Z]{2}\d+(-\d+)?\s*-\s*/, ''))}</a>`).join('')}</div>`; }
      e2.innerHTML = (h || `<p class="s2">${d.wait ? 'Hồ sơ đang trong hàng chờ tải.' : 'Chưa có hồ sơ của gói thầu này trên Google Drive.'}</p>`) + (d.url ? `<p class="s2"><a href="${esc(d.url)}" target="_blank" rel="noopener" style="color:var(--ink)">Trang gói trên muasamcong</a></p>` : ''); },
      () => { const e2 = $('#pkF'); if (e2) e2.innerHTML = '<p class="s2">Không kết nối được máy chủ hồ sơ.</p>'; }); }
  const docBox = () => `<h4 class="dh">Hồ sơ trên Google Drive</h4><div id="pkF"></div>`;
  /* mở 1 gói bất kỳ: gói đang theo dõi tiến độ ⇒ bảng gói thầu; gói cũ (chỉ có kết quả) ⇒ mặt hàng trúng + hồ sơ */
  function pkOpen(ki) { const p = PK.filter(x => x.ki === ki).sort((a, b) => b.st - a.st || b.d - a.d)[0]; if (p) { p.stg = stageOf(p) || (p.st === 2 ? 'kq' : p.st === 0 ? 'kh' : p.close && p.close < TODAY ? 'mo' : 'tb'); pkDrawer(p); return; }
    const rs = (ROWK.get(ki) || []).slice().sort((x, y) => (y.mani - x.mani) || (y.v - x.v)); if (!rs.length) return; const a = rs[0];
    drawer('Gói thầu', a.hn, '', `<dl><dt>Địa bàn</dt><dd><a href="#" data-hs="${a.hi}" style="color:var(--ink)">${esc(a.hn)}</a> · ${esc(a.prov)}</dd><dt>Số thông báo</dt><dd>${esc(a.k || 'Chưa rõ')}</dd><dt>Ngày có kết quả</dt><dd>${dmy(a.d)}</dd><dt>Thời gian thực hiện</dt><dd>${esc(durTxt(a))}</dd></dl>${AN.full(rs, { hosp: 1 })}
      <h4 class="dh">Mặt hàng trúng thầu<small>${N(rs.length)}</small></h4><table class="itm"><thead><tr><th>Mặt hàng</th>${itHeadF()}</tr></thead><tbody>${rs.slice(0, 80).map(r => `<tr><td class="w2">${esc(cap(r.nm))}<div class="s2"><span class="${r.mani ? 'mn' : ''}">${esc(r.b)}</span> · ${esc(GR[r.gi].short)} · ${esc(r.t)}</div></td>${itCells(r)}</tr>`).join('')}</tbody></table>` + docBox()); docLoad(a.k); }
  /* mọi gói thầu của 1 địa bàn (đang chạy + kết quả từ 2023, mọi nhóm sản phẩm MMH) */
  function hiOf(hn, prov) { const k = nk(hn), pv = nk(prov); let b = -1; DT.hosps.forEach((h, i) => { if (nk(h[0]) !== k) return; if (b < 0 || (pv && nk(DT.provs[h[1]] || '') === pv)) b = i; }); return b; }
  function hsDrawer(hi, hn, prov) { if (hi < 0) { drawer('Địa bàn', title(hn || ''), '', `<p class="s2" style="margin:14px 0">Chưa có gói thầu nào của bệnh viện này trong dữ liệu kết quả và tiến độ thầu.</p>`); return; }
    const h0 = DT.hosps[hi], nm = title(h0[0]), pv = DT.provs[h0[1]] || '', rs = R.filter(r => r.hi === hi && GR[r.gi].mmh), M = new Map();
    for (const r of rs) { let o = M.get(r.ki); if (!o) M.set(r.ki, o = { ki: r.ki, d: r.d, k: r.k, st: 'Có kết quả', a: [] }); o.a.push(r); if (r.d > o.d) o.d = r.d; }
    const run = PK.filter(p => p.hi === hi && !M.has(p.ki)).sort((a, b) => b.d - a.d), seen = new Set(), RL = run.filter(p => !seen.has(p.ki) && seen.add(p.ki));
    const L = [...M.values()].sort((a, b) => b.d - a.d), mani = rs.filter(r => r.mani), live = CON.filter(c => c.live && c.r.hi === hi);
    const stN = p => { const s = stageOf(p) || (p.st === 0 ? 'kh' : p.st === 2 ? 'kq' : p.close && p.close < TODAY ? 'mo' : 'tb'); return (STG.find(x => x[0] === s) || [])[1] || ''; };
    let h = ''; { const o = L[0], K = [];
      if (live.length) { const e = Math.min(...live.map(c => c.e)); K.push(`MANI đang cung cấp: <b>${esc([...new Set(live.map(c => GR[c.r.gi].short || GR[c.r.gi].name))].join(', '))}</b>. Hợp đồng hết sớm nhất <b>${miLb(e)}</b>. Doanh số FY${fyNo(FY0)} <b>${U(AN.sm(live, c => c.fy))}</b> ${CUR.unit()} theo giá MMH.`); }
      else if (rs.length) K.push(mani.length ? `Hiện không có hợp đồng MANI còn hiệu lực. Lần trúng gần nhất là <b>${dmy(Math.max(...mani.map(r => r.d)))}</b>.` : 'Chưa từng có hàng MANI trúng ở bệnh viện này.');
      if (o) K.push(`Gói gần nhất có kết quả ngày <b>${dmy(o.d)}</b>, nhà thầu trúng là ${esc([...new Set(o.a.map(r => r.w))].slice(0, 2).join(', '))}.`);
      { const c = RL.filter(p => ['kh', 'tb', 'mo'].includes(stageOf(p))); if (c.length) K.push(`<b>${N(c.length)}</b> gói đang ở bước kế hoạch, mời thầu hoặc chờ kết quả${c.some(p => p.price) ? `, tổng giá gói <b>${fmtV(AN.sm(c, p => p.price || 0))}</b> ${CUR.unit()}` : ''}.`); }
      if (rs.length) h = `<div class="an">${AN.head(rs, { hosp: 1 })}${AN.pts(K).replace('</ul></div>', '') + (AN.notes(rs, { hosp: 1, trend: 'all' }).split('<ul>')[1] || '</ul></div>')}<h4 class="dh">Theo sản phẩm<small>mọi kết quả từ 2023</small></h4>${AN.prods(rs, 8)}${AN.share(rs)}${AN.years(rs, 1)}</div>`; else if (K.length) h = AN.pts(K); }
    if (RL.length) h += `<h4 class="dh">Gói thầu gần đây<small>${N(RL.length)}</small></h4><table><thead><tr><th>Gói thầu</th><th>Bước</th><th class="r">Giá gói (${CUR.unit()})</th></tr></thead><tbody>${RL.slice(0, 60).map(p => `<tr class="tko" data-pko="${p.ki}"><td>${esc(pkName(p))}<div class="s2">${esc(p.k || '')} · ${dmy(p.d)}</div></td><td>${esc(stN(p))}</td><td class="r">${p.price ? fmtV(p.price) : ''}</td></tr>`).join('')}</tbody></table>`;
    if (L.length) h += `<h4 class="dh">Kết quả trúng thầu<small>${N(L.length)} gói</small></h4><table><thead><tr><th>Ngày</th><th>Mặt hàng · nhà thầu trúng</th><th class="r">Giá trị (${CUR.unit()})</th></tr></thead><tbody>${L.slice(0, 80).map(o => { const a = o.a.slice().sort((x, y) => (y.mani - x.mani) || (y.v - x.v)), ws = [...new Set(a.map(r => r.w))];
      return `<tr class="tko" data-pko="${o.ki}"><td>${dmy(o.d)}<div class="s2">${esc(o.k || '')}</div></td><td class="w2">${a.slice(0, 3).map(r => `<div>${esc(cap(String(r.nm).slice(0, 70)))} <span class="s2">· <span class="${r.mani ? 'mn' : ''}">${esc(r.b)}</span> · ${N(r.q)} ${esc(GR[r.gi].unit)}</span></div>`).join('')}${a.length > 3 ? `<div class="s2">và ${N(a.length - 3)} mặt hàng khác</div>` : ''}<div class="s2">Trúng: ${ws.slice(0, 2).map(w => esc(w)).join(', ')}${ws.length > 2 ? '…' : ''}</div></td><td class="r">${fmtV(a.reduce((t, r) => t + r.v, 0))}</td></tr>`; }).join('')}</tbody></table>`;
    if (!L.length && !RL.length) h += '<p class="s2" style="margin:14px 0">Chưa có gói thầu nào của bệnh viện này.</p>';
    drawer('Địa bàn', nm + ' · ' + pv, `<button class="open" id="rpDr">Tải báo cáo PDF</button>`, h); $('#rpDr').onclick = e => repOpen(hi, e.currentTarget); }
  /* 23/12/2026 (người dùng yêu cầu) — báo cáo địa bàn PDF của 1 bệnh viện bất kỳ: report.js tải khi bấm lần đầu */
  let repB = 0;
  async function repOpen(hi, btn) { if (repB) return; repB = 1; const t0 = btn && btn.textContent; if (btn) btn.textContent = 'Đang mở…';
    try { if (!window.KQ_REP) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = window.MLANG === 'en' ? 'report.en.js?v=2' : 'report.js?v=2'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
      nPush({ k: 'rp' }); KQ_REP.open({ DT, R, PK, GR, GIX, stageOf, title, pkName, ymd: ymd2date, TODAY, ANCHOR }, hi, () => history.back()); if (btn) btn.textContent = t0; }
    catch (e) { if (btn) { btn.textContent = 'Chưa mở được, bấm lại'; setTimeout(() => { btn.textContent = t0; }, 3000); } } finally { repB = 0; } }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-pko],[data-hs]'); if (!t) return; e.preventDefault(); if (t.dataset.pko != null) pkOpen(+t.dataset.pko); else hsDrawer(+t.dataset.hs); });
  /* cơ hội Sales cập nhật: từng cơ sở */
  function sdDrawer(rows, scope) { const M = new Map(); for (const o of rows) { if (o.tier === 'no') continue; const k = [o.tier, nk(o.h), o.gn, o.pv].join('|'), x = M.get(k); if (x) { x.v += o.v; const a = String(x.st || ''), b = String(o.st || ''); if (b && a.indexOf(b) < 0) x.st = a ? a + ', ' + b : b; } else M.set(k, { ...o }); }
    const l = [...M.values()].sort((a, b) => b.v - a.v);
    const TV = AN.sm(l, o => o.v), bv = AN.sm(l.filter(o => o.tier === 'bid'), o => o.v), ev = TV - bv, H = AN.top(l, o => o.h, o => o.v), PC = AN.top(l.filter(o => o.pic), o => o.pic, o => o.v), K = [], PG = new Map();
    if (H.length > 1) K.push(`Lớn nhất: <b>${esc(title(H[0][0]))}</b>, <b>${fmtU(H[0][1])}</b>, chiếm <b>${P1(pct(H[0][1], TV))}</b>.${H.length > 3 ? ` Ba cơ sở đầu chiếm <b>${P1(pct(H.slice(0, 3).reduce((t, x) => t + x[1], 0), TV))}</b>.` : ''}`);
    if (PC.length > 1) K.push('Theo người phụ trách: ' + PC.slice(0, 5).map(x => `${esc(x[0])} <b>${fmtU(x[1])}</b>`).join(', ') + '.');
    for (const o of l) { const x = PG.get(o.g) || { g: GR[GIX.get(o.g)], b: 0, e: 0, h: new Set() }; if (o.tier === 'bid') x.b += o.v; else x.e += o.v; x.h.add(nk(o.h)); PG.set(o.g, x); }
    const ana = l.length ? `<div class="an">${AN.figs([ev && bv ? [fmtU(TV), 'tổng FY' + fyNo(FY0), 'theo giá MMH bán cho nhà phân phối'] : null, !ev ? null : [fmtU(ev), 'Sales đã cập nhật', N(AN.uq(l.filter(o => o.tier !== 'bid'), o => nk(o.h))) + ' cơ sở'], !bv ? null : [fmtU(bv), 'Đã ra hồ sơ (NPP tham dự)', N(AN.uq(l.filter(o => o.tier === 'bid'), o => nk(o.h))) + ' cơ sở', 'm']])}${K.length ? AN.pts(K) : ''}<h4 class="dh">Theo sản phẩm</h4><div class="anp">${[...PG.values()].sort((x, y) => y.b + y.e - x.b - x.e).map(x => `<div>${AN.pic(x.g)}<div class="t"><b>${esc(x.g.short || x.g.name)}</b><small>${N(x.h.size)} cơ sở</small></div><div class="q"><b>${P1(pct(x.b + x.e, TV))}</b><small>tổng cơ hội</small></div><div class="s"><i class="anb"><i style="width:${pct(x.b, x.b + x.e).toFixed(1)}%"></i></i><small>Đã ra hồ sơ <b>${fmtU(x.b)}</b> · Sales đã cập nhật <b>${fmtU(x.e)}</b></small></div><div class="p"><b>${fmtU(x.b + x.e)}</b><small>FY${fyNo(FY0)}</small></div></div>`).join('')}</div><h4 class="dh">Từng cơ sở<small>${N(l.length)}</small></h4></div>` : '';
    drawer('Cơ hội ngoài hợp đồng', N(l.length) + ' dòng · ' + scope, '', ana + `<table><thead><tr><th>Cơ sở</th><th>Sản phẩm · trạng thái</th><th class="r">FY${fyNo(FY0)} (${CUR.unit()})</th></tr></thead><tbody>${l.slice(0, 200).map(o => `<tr class="tko" data-hd2="${esc(o.h)}|${esc(o.pv)}"><td>${esc(title(o.h))}<div class="s2">${esc(o.pv)}${o.pic ? ' · ' + esc(o.pic) : ''}</div></td><td>${esc(o.gn)}<div class="s2">${esc(SDT[o.tier][0])}${o.tier === 'exp' && o.st ? ' · ' + esc(o.st) : ''}</div></td><td class="r">${fmtU(o.v)}</td></tr>`).join('')}</tbody></table>`); }
  document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-hd2]'); if (!t) return; e.preventDefault(); const [h, p] = t.dataset.hd2.split('|'); hsDrawer(hiOf(h, p), h, p); });

  /* ═════════ 4. ĐỐI THỦ ═════════ */
  const CP = { b: '' };
  /* ── Nghiên cứu sâu (kho Market Competition trên máy chủ): hàng chờ, tiến độ, kết quả kèm nguồn ── */
  const RS = { items: null, at: 0, rt: false, data: new Map(), tm: 0, busy: false, cur: null };
  const rsKey = (g, b) => g + '|' + fo(b).replace(/[^a-z0-9]+/g, ' ').trim();
  const rsItem = (g, b) => (RS.items || []).find(o => rsKey(o.g, o.brand) === rsKey(g, b)) || null;
  const okUrl = u => /^https?:\/\//i.test(String(u || ''));
  const srcL = x => { const l = [].concat((x && x.src) || []).flatMap(u => String(u || '').split(/\s+\|\s+/)).map(u => window.KQ_SRCFIX ? window.KQ_SRCFIX(u, (x && (x.detail || x.text || x.v || x.note)) || '') : u).filter(okUrl); return l.length ? `<span class="srcs">` + l.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${l.length > 1 ? 'Nguồn ' + (i + 1) : 'Nguồn'}</a>`).join('') + `</span>` : ''; };
  async function rsLoad(force) { if (!window.KQ_MC || RS.busy) return; if (!force && RS.items && Date.now() - RS.at < 20000) return; RS.busy = true;
    try { const r = await window.KQ_MC.list(); if (r && r.ok) { RS.items = r.items || []; RS.rt = !!r.rt; RS.admin = !!r.admin; RS.at = Date.now(); } } catch (e) { } RS.busy = false;
    if (MODE === 'cp' && RS.cur) rsPaint(RS.cur[0], RS.cur[1]); if (NTM.cur) ntRs(); if (typeof nwPaint === 'function') nwPaint(); }
  function rsPaint(g, B) { RS.cur = [g, B]; const st = $('#rsSt'), go = $('#rsGo'), pg = $('#rsProg'), bd = $('#rsBody'); if (!st || !go) return; clearTimeout(RS.tm);
    const it = rsItem(g.id, B), run = it && (it.st === 'Chờ' || it.st === 'Đang chạy');
    go.disabled = !!run || !window.KQ_MC; go.style.opacity = go.disabled ? .45 : 1; go.textContent = it && it.has ? 'Phân tích lại' : 'Cập nhật phân tích';
    st.textContent = !RS.items ? '' : !it ? 'Chưa có phân tích' : it.st === 'Xong' ? `Cập nhật ${it.doneAt} · ${N(it.nsrc)} nguồn` : it.st === 'Chờ' ? 'Trong hàng chờ' : it.st === 'Đang chạy' ? 'Đang phân tích' : it.st;
    pg.innerHTML = run ? `<div class="rsp"><div class="rspb"><i style="width:${Math.max(3, it.pct || 0)}%"></i></div><div class="rspt"><b>${it.st === 'Chờ' ? 'Trong hàng chờ' : N(it.pct || 0) + '%'}</b>${it.step && it.step !== 'Trong hàng chờ' ? `<span>${esc(it.step)}</span>` : ''}${it.st === 'Chờ' && !RS.rt ? '<span>Phiên phân tích chưa được kết nối với máy chủ.</span>' : ''}</div></div>` : it && (it.st === 'Lỗi' || it.st === 'Quá giờ') ? `<div class="rsp err"><b>${esc(it.st)}</b><span>${esc(it.err || '')}</span></div>` : '';
    let cf = $('#rsCfg'); if (RS.admin && window.KQ_MC.setup) { if (!cf) { cf = document.createElement('button'); cf.id = 'rsCfg'; cf.className = 'tl'; go.before(cf); } cf.textContent = RS.rt ? 'Đổi phiên phân tích' : 'Kết nối phiên phân tích'; cf.onclick = rsCfg; } else if (cf) cf.remove();
    go.onclick = async () => { go.disabled = true; go.style.opacity = .45; st.textContent = 'Đang gửi yêu cầu';
      try { const r = await window.KQ_MC.req({ g: g.id, gname: g.nameVi || g.name, sp: g.sp, brand: B }); if (!r || !r.ok) st.textContent = (r && r.error) || 'Chưa gửi được yêu cầu'; } catch (e) { st.textContent = 'Chưa gửi được yêu cầu'; }
      await rsLoad(true); };
    if (it && it.has) { const k = it.id + '|' + it.doneAt; if (RS.data.has(k)) { bd.innerHTML = rsHtml(RS.data.get(k), B); rsBar(bd, RS.data.get(k), B, false); } else { bd.innerHTML = '<div class="note">Đang tải kết quả phân tích…</div>';
        window.KQ_MC.get(g.id, B).then(r => { if (r && r.ok && r.data) { RS.data.set(k, r.data); if (RS.cur && RS.cur[0] === g && RS.cur[1] === B && $('#rsBody')) { $('#rsBody').innerHTML = rsHtml(r.data, B); rsBar($('#rsBody'), r.data, B, false); } } }).catch(() => { }); } }
    else bd.innerHTML = RS.items && !run ? `<div class="note">Chưa có phân tích về ${esc(B)} ở nhóm ${esc(g.name)}.</div>` : '';
    if ((RS.items || []).some(o => o.st === 'Chờ' || o.st === 'Đang chạy')) RS.tm = setTimeout(() => { if (MODE === 'cp') rsLoad(true); }, 20000); }
  function rsCfg() { const m = document.createElement('div'); m.className = 'modal';
    m.innerHTML = `<div class="mcard" role="dialog" aria-modal="true" aria-label="Kết nối phiên phân tích"><h2>Kết nối phiên phân tích</h2>
      <p class="muted sm">${RS.rt ? 'Máy chủ đang có Routine. Dán Fire URL và token mới để thay.' : 'Dán Fire URL và token của Routine "MMH Market Competition".'}</p>
      <form class="gcard" id="rcF" style="padding:0;border:0;box-shadow:none;background:none" autocomplete="off"><label style="display:grid;gap:4px">Fire URL<input id="rcU" placeholder="https://api.anthropic.com/v1/claude_code/routines/…/fire" spellcheck="false"></label>
      <label style="display:grid;gap:4px">Token<input id="rcT" type="password" spellcheck="false"></label><div class="gerr" id="rcE"></div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn" id="rcS" type="submit">Lưu</button><button class="tl" type="button" id="rcX">Đóng</button>${RS.rt ? '<span style="flex:1"></span><button class="tl" type="button" id="rcR">Gỡ kết nối</button>' : ''}</div></form></div>`;
    document.body.appendChild(m); const x = () => m.remove(), e = m.querySelector('#rcE'); m.onclick = ev => { if (ev.target === m) x(); }; m.querySelector('#rcX').onclick = x; m.querySelector('#rcU').focus();
    const send = async o => { e.textContent = 'Đang lưu…'; try { const r = await window.KQ_MC.setup(o); if (!r || !r.ok) { e.textContent = (r && r.error) || 'Chưa lưu được.'; return; } RS.rt = !!r.rt; x(); await rsLoad(true); const s2 = $('#rsSt'); if (s2) s2.textContent = r.msg || 'Đã lưu.'; } catch (er) { e.textContent = 'Chưa kết nối được với máy chủ.'; } };
    m.querySelector('#rcF').onsubmit = ev => { ev.preventDefault(); const u = m.querySelector('#rcU').value.trim(), t = m.querySelector('#rcT').value.trim();
      if (!/^https:\/\/api\.anthropic\.com\/v1\/claude_code\/routines\/[\w-]+\/fire$/.test(u)) { e.textContent = 'Fire URL phải có dạng https://api.anthropic.com/v1/claude_code/routines/…/fire'; return; }
      if (!t) { e.textContent = 'Chưa dán token.'; return; } send({ rtUrl: u, rtToken: t }); };
    const rr = m.querySelector('#rcR'); if (rr) rr.onclick = () => { if (rr.dataset.ok) return send({ rm: 'rt' }); rr.dataset.ok = 1; rr.textContent = 'Bấm lần nữa để gỡ'; }; }
  /* ── độ sâu nghiên cứu (audit) ── */
  function audL(d) { const a = d && d.audit; if (!a) return `<div class="rsp warn"><b>Bản phân tích nhanh</b><span>Chưa làm đủ các bước (chưa đọc trang của hãng, nhà thầu tham dự, hồ sơ mời thầu). Bấm Phân tích lại để làm đủ.</span></div>`;
    const L = [['kqtt_rows', 'mặt hàng trúng thầu'], ['site_pages', 'trang của hãng'], ['web_pages', 'trang về công ty'], ['codes', 'mã đã ghép'], ['dists', 'nhà phân phối'], ['bid_lots', 'phần đã tham dự'], ['lots_read', 'gói xem chi tiết'], ['hsmt_docs', 'hồ sơ mời thầu'], ['images', 'hình ảnh'], ['docs', 'tài liệu']].filter(x => a[x[0]] > 0).map(x => `<b>${N(a[x[0]])}</b> ${x[1]}`);
    const sk = a.skipped && typeof a.skipped === 'object' ? Object.values(a.skipped).filter(Boolean) : [];
    return `<div class="raud"><span>Đã đọc: ${L.join(' · ')}${a.minutes ? ` · trong <b>${N(a.minutes)}</b> phút` : ''}</span>${sk.length ? `<details><summary>${N(sk.length)} bước chưa làm được</summary><ul class="rul">${sk.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}</div>`; }
  /* ═════════ HỒ SƠ NHÀ THẦU (12/12/2026) ═════════ */
  const NTM = { cur: '', tm: 0 }, NTG = { id: 'NT', name: 'Hồ sơ nhà thầu', sp: 'nt' };
  const ntA = n => n ? `<button class="nta" data-nt="${esc(n)}">${esc(n)}</button>` : '';
  const fyLb = ym => { const y = Math.floor(ym / 100), m = ym % 100; return 'FY' + fyNo(m >= 9 ? y : y - 1); };
  function ntOpen(name) { if (document.body.classList.contains('rsfo')) { document.body.classList.remove('rsfo'); const e0 = $('#rsF'); if (e0) e0.innerHTML = ''; } NT.sel = ntName(name); NT.kind = NT.q = ''; { const sg = g0(), o = ntAll().find(x => x.k === NT.sel), has = o && o.rows.some(r => (sg.all ? !sg.sp || r.sp === sg.sp : r.g === sg.id)); if (!has) ST.g = '*'; } const prev = MODE, y = scrollY; MODE = 'nt'; drClose(); if (prev !== 'nt') nPush({ k: 'tab', m: prev, y }); render(); jump($('#ntR'), 0); }
  /* tên nhà thầu từ gói khác (gói thông số, nghiên cứu) có thể viết khác ⇒ tìm tên đúng trong danh sách: trùng sau khi bỏ dấu / chữ "công ty, TNHH, cổ phần…" ⇒ chứa nhau */
  const ntKey = s => fo(s).replace(/\b(cong ty|cty|tnhh|co phan|cp|mtv|mot thanh vien|thuong mai|tm|dich vu|dv|va|xuat nhap khau|xnk|trach nhiem huu han)\b/g, ' ').replace(/[^a-z0-9]+/g, ' ').trim();
  function ntName(n) { const L = ntAll(); if (L.some(o => o.k === n)) return n; const k = ntKey(n); if (!k) return n; let o = L.find(x => ntKey(x.k) === k); if (!o && k.length >= 6) o = L.filter(x => { const y = ntKey(x.k); return y.length >= 6 && (y.includes(k) || k.includes(y)); }).sort((a, b) => b.rows.length - a.rows.length)[0]; return o ? o.k : n; }
  const NT = { sel: '', sp: '', kind: '', by: 'v', q: '', n: 30, av: '' }, NTP = { k: '', i: 0 }; let VNL = null;
  const nv = r => NT.av ? r.vy : r.v, nq = r => NT.av ? r.qy : r.q;   // Cả hợp đồng | Trung bình 1 năm (giá trị ÷ số năm hợp đồng; hợp đồng dưới 12 tháng giữ nguyên)
  const ntAll = () => { if (VNL) return VNL; const m = new Map(), get = k => { let o = m.get(k); if (!o) m.set(k, o = { k, wn: 0, rows: [], via: [] }); return o; };
    for (const r of R) { if (r.via) get(r.via).via.push(r); if (!r.w || /^(chưa rõ|unknown)/i.test(r.w)) continue; const o = get(r.w); if (r.wn) o.wn = 1; o.rows.push(r); } return VNL = [...m.values()]; };
  function ntRender() { NBR.length = 0; { const sg = g0(); NT.sp = sg.sp || ''; NT.g = sg.all ? '' : sg.id; }
    $('#bar').innerHTML = prodBar() + `<input class="tq" id="nQ" type="search" placeholder="Tìm nhà thầu" aria-label="Tìm nhà thầu" value="${esc(NT.q)}"><div class="sp"></div><div class="ctl">Nhóm <div class="seg" id="nKd"></div></div><div class="ctl">Xếp theo <div class="seg" id="nBy"></div></div><div class="ctl">Tính theo <div class="seg" id="nAv"></div></div>` + timeCtl();
    seg($('#nAv'), [['', 'Cả hợp đồng'], ['y', 'Bình quân mỗi năm']], NT.av, k => { NT.av = k; render(); });
    prodBarWire();
    seg($('#nKd'), [['', 'Tất cả'], ['npp', 'Nhà phân phối của MMH'], ['mani', 'Có hàng MANI'], ['oth', 'Chỉ hãng khác']], NT.kind, k => { NT.kind = k; NT.n = 30; NT.sel = ''; render(); });
    seg($('#nBy'), [['v', NT.av ? 'Giá trị mỗi năm' : 'Giá trị trúng'], ['m', 'Hàng MANI'], ['k', 'Số gói']], NT.by, k => { NT.by = k; NT.sel = ''; render(); });
    let qT = 0; $('#nQ').oninput = e => { clearTimeout(qT); qT = setTimeout(() => { NT.q = e.target.value; NT.n = 30; render(); const q = $('#nQ'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 220); };
    fltBar([], () => { });
    const pr = perRange(), f = fo(NT.q), inP = r => r.d > pr.lo && r.d <= pr.hi && (NT.g ? r.g === NT.g : !NT.sp || r.sp === NT.sp), L0 = ntAll().map(o => { const a = o.rows.filter(inP), va = o.via.filter(inP); let v = 0, md = 0, vv = 0, vm = 0; const ks = new Set(); for (const r of a) { v += nv(r); if (r.mani) md += nv(r); ks.add(r.ki); } for (const r of va) { vv += nv(r); if (r.mani) vm += nv(r); }
      return { k: o.k, wn: o.wn, a, va, v, md, m: md + vm, vv, vm, kn: ks.size }; })
      .filter(o => o.a.length && (NT.kind === 'npp' ? o.wn : NT.kind === 'mani' ? o.m > 0 : NT.kind === 'oth' ? o.m === 0 : true))
      .sort((x, y) => NT.by === 'm' ? y.m - x.m || y.v - x.v : NT.by === 'k' ? y.kn - x.kn || y.v - x.v : y.v - x.v);
    L0.forEach((o, i) => o.rank = i + 1); const L = f ? L0.filter(o => smOk(NT.q, o.k)) : L0; if (!L.some(o => o.k === NT.sel)) NT.sel = L[0] ? L[0].k : '';
    const mx = Math.max(1, ...L.map(o => NT.by === 'k' ? o.kn : NT.by === 'm' ? o.m : o.v)), top = L.slice(0, NT.n), sel = L.find(o => o.k === NT.sel); if (sel && !top.includes(sel)) top.push(sel);
    $('#main').className = 'main g3 ntx';
    $('#main').innerHTML = `<div class="colx"><div class="sec"><h2>Xếp hạng nhà thầu<small>${N(L.length)} nhà thầu</small></h2>${L.length ? `<button class="open" id="ntXl" style="margin:0 0 10px;text-align:center">Tải Excel lịch sử thầu</button>` : ''}<div class="rk br" id="ntL"></div></div></div><div class="colx" id="ntR"></div><div class="colx" id="ntG"></div>`;
    const GT = 'grid-template-columns:1.6em minmax(0,1fr) 5em 4em';
    $('#ntL').innerHTML = `<div class="hd" style="${GT}"><span>#</span><span>Nhà thầu</span><span>${NT.by === 'k' ? 'Số gói' : NT.by === 'm' ? 'Hàng MANI' : NT.av ? 'Giá trị mỗi năm' : 'Giá trị trúng'}</span><span>MANI</span></div>` + top.map(o => { const x = NT.by === 'k' ? o.kn : NT.by === 'm' ? o.m : o.v, w = pct(x, mx), wm = NT.by === 'k' ? 0 : pct(NT.by === 'm' ? o.m : o.m, x || 1);
      return `<button style="${GT}" class="${o.wn ? 'npp' : ''}" aria-pressed="${o.k === NT.sel}" data-k="${esc(o.k)}"><span class="p" style="text-align:left">${o.rank}</span><span class="n ntn"><i class="dot" style="background:${o.wn ? 'var(--mani)' : 'transparent'}"></i><span>${esc(o.k)}</span></span><span class="v">${NT.by === 'k' ? N(o.kn) : fmtV(x)}</span><span class="p">${o.v ? P1(pct(o.m, o.v + o.vv)) : ''}</span></button>`; }).join('')
      + (L.length > NT.n ? `<button id="ntMore" style="grid-template-columns:1fr;justify-items:center;color:var(--steel)">Xem thêm ${N(Math.min(30, L.length - NT.n))} nhà thầu</button>` : '') + (L.length ? `<div class="note"><i style="display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--sel);border:1px solid var(--mani);margin-right:5px;vertical-align:-2px"></i>Nhà phân phối, đại lý của MMH</div>` : '<div class="note">Không có nhà thầu nào khớp.</div>');
    $$('#ntL button[data-k]').forEach(b => b.onclick = () => { const y = scrollY; NT.sel = b.dataset.k; render(); jump($('#ntR'), y); });
    { const x = $('#ntXl'); if (x) x.onclick = () => ntXl(L, x); }
    const mo = $('#ntMore'); if (mo) mo.onclick = () => { NT.n += 30; render(); };
    $('#foot').innerHTML = `<span>Đang xem: <b>${N(L.length)}</b> nhà thầu · ${NT.av ? 'giá trị bình quân mỗi năm' : 'giá trị trúng'} <b>${fmtV(L.reduce((t, o) => t + o.v, 0))}</b> ${CUR.unit()} · hàng MANI <b>${P1(pct(L.reduce((t, o) => t + o.md, 0), L.reduce((t, o) => t + o.v, 0)))}</b> · ${perTxt()}</span><span class="nt">Nguồn: muasamcong, đến ${dmy(ANCHOR)}</span>`;
    if (sel) ntProfile(sel, L0.length, L0); else { $('#ntR').innerHTML = ''; $('#ntG').innerHTML = ''; NTM.cur = ''; } }
  function ntProfile(o, total, LL) { const name = o.k, a = o.a, va = o.va || [], V = o.v, VT = o.v + o.vv; NTM.cur = name;
    /* thứ hạng của nhà thầu theo từng chỉ số, trong cùng danh sách đang xem */
    const RKC = new Map(), rkOf = (id, f) => { const me = f(o); return 1 + (LL || []).filter(x => x !== o && f(x) > me).length; };
    const cH = x => x._h != null ? x._h : (x._h = new Set(x.a.map(r => r.hi)).size), cP = x => x._p != null ? x._p : (x._p = new Set(x.a.map(r => r.prov)).size);
    const RK = { v: rkOf('v', x => x.v), vv: rkOf('vv', x => x.vv), k: rkOf('k', x => x.kn), h: rkOf('h', cH), p: rkOf('p', cP), n: rkOf('n', x => x.a.length), m: rkOf('m', x => x.m / Math.max(1, x.v + x.vv)) };
    const rkT = k => `<small>thứ ${N(RK[k])}</small>`;
    const ag = (rows, key, lab) => { const m = new Map(); for (const r of rows) { const k = key(r); let x = m.get(k); if (!x) m.set(k, x = { k, n: lab ? lab(r) : k, v: 0, c: 0, mani: 0, rows: [] }); x.v += nv(r); x.c++; x.rows.push(r); if (r.mani) x.mani += nv(r); } return [...m.values()].sort((x, y) => y.v - x.v); };
    const bar = (l, T, col) => l.map(x => `<div class="ntr ck"${x.rows ? ` data-nbi="${NBR.push({ t: name + ' · ' + x.n, rows: x.rows }) - 1}" role="button" tabindex="0" title="Bấm để xem các mặt hàng"` : ''}><span title="${esc(x.n)}">${esc(x.n)}</span><i><u style="width:${Math.max(2, pct(x.v, l.reduce((mm, y) => Math.max(mm, y.v), 1))).toFixed(0)}%;background:${col ? col(x) : 'var(--b3)'}"></u></i><b>${P1(pct(x.v, T))}</b><em>${fmtV(x.v)}</em></div>`).join('') || '<div class="note">Chưa có dữ liệu.</div>';
    const bySp = ag(a, r => r.sp, r => (DT.spec.find(x => x.id === r.sp) || { name: r.sp }).name), byG = ag(a, r => r.g, r => GR[r.gi].name).slice(0, 7), byB = ag(a, r => r.b).slice(0, 7), byH = ag(a, r => r.hi, r => r.hn).slice(0, 7), byPA = ag(a, r => r.prov || 'Chưa rõ'), byP = byPA.slice(0, 8), byR = ag(a.filter(r => r.reg), r => r.reg);
    const yK = r => String(Math.floor(r.d / 1e4)), byY = ag(a, yK), vY = new Map(); for (const r of va) vY.set(yK(r), (vY.get(yK(r)) || 0) + nv(r));
    for (const k of vY.keys()) if (!byY.some(x => x.k === k)) byY.push({ k, n: k, v: 0, c: 0, mani: 0 }); byY.sort((x, y) => x.k < y.k ? -1 : 1); byY.forEach(x => x.via = vY.get(x.k) || 0); const mxY = Math.max(1, ...byY.map(x => x.v + x.via));
    const vMan = va.filter(r => r.mani), man = a.filter(r => r.mani).concat(vMan), mV = o.m, yrs = byY.length ? byY[0].k + (byY.length > 1 ? ' đến ' + byY[byY.length - 1].k : '') : '';
    /* mặt hàng MANI đã trúng: gom theo nhóm sản phẩm + loại */
    const mm = new Map(); for (const r of man) { const k = r.g + '|' + r.t; let x = mm.get(k); if (!x) mm.set(k, x = { g: GR[r.gi], t: r.t, q: 0, v: 0, ks: new Set(), hs: new Set(), lo: Infinity, hi: 0, d: 0 }); x.q += nq(r); x.v += nv(r); x.ks.add(r.ki); x.hs.add(r.hi); if (r.p > 0) { x.lo = Math.min(x.lo, r.p); x.hi = Math.max(x.hi, r.p); } if (r.d > x.d) x.d = r.d; }
    const mL = [...mm.values()].sort((x, y) => y.v - x.v);
    /* gói gần đây đã tham dự */
    const rec = []; PK.forEach((pk, i) => { const l = BID.get(i); if (!l) return; const b = l.find(x => x.w === name); if (b) rec.push({ pk, b }); }); rec.sort((x, y) => y.pk.d - x.pk.d);
    const comp = byB.filter(x => x.k !== 'MANI' && x.k !== 'Chưa rõ hãng').slice(0, 3).map(x => x.k);
    /* hàng qua đại lý ủy quyền: nhà thầu khác đứng tên trên muasamcong, hàng của nhà phân phối này */
    const dl = new Map(); for (const r of va) { let x = dl.get(r.w); if (!x) dl.set(r.w, x = { k: r.w, v: 0, ks: new Set(), hs: new Set(), it: new Set() }); x.v += nv(r); x.ks.add(r.ki); x.hs.add(r.hi); x.it.add(r.mani ? (GR[r.gi].short || GR[r.gi].name) + ' MANI' : (GR[r.gi].short || GR[r.gi].name) + ' ' + r.b.replace(/\s+(Holding\s+)?Ag\b.*$/i, '')); }
    const dL = [...dl.values()].sort((x, y) => y.v - x.v), own = new Map(); for (const r of a) if (r.via) own.set(r.via, (own.get(r.via) || 0) + nv(r));
    const kAll = new Set(a.map(r => r.ki)), kDur = new Set(a.filter(r => r.dur > 0).map(r => r.ki));
    const L = []; if (mV) L.push(`Hàng MANI chiếm <b>${P1(pct(mV, VT))}</b> giá trị trúng thầu của nhà thầu này (${fmtV(mV)} ${CUR.unit()}, ${N(new Set(man.map(r => r.hi)).size)} bệnh viện).`); else L.push(`Chưa trúng mặt hàng MANI nào trong các nhóm sản phẩm đang theo dõi.`);
    if (dL.length) L.push(`Ngoài ra, có <b>${fmtV(o.vv)}</b> ${CUR.unit()} (${N(new Set(va.map(r => r.ki)).size)} gói) do đại lý ủy quyền đứng tên trúng thầu: <b>${dL.filter(x => !/^(chưa rõ|unknown)/i.test(x.k)).slice(0, 4).map(x => esc(x.k)).join(', ')}</b>${dL.length > 4 ? ' và ' + N(dL.length - 4) + ' đại lý khác' : ''}.`);
    for (const [k, x] of own) L.push(`Trong đó <b>${fmtV(x)}</b> ${CUR.unit()} là hàng của <b>${esc(k)}</b>, trúng với tư cách đại lý ủy quyền.`);
    if (comp.length) L.push(`${mV ? 'Đồng thời bán' : 'Đang bán'} các hãng khác: <b>${comp.map(esc).join(', ').replace(/\.$/, '')}</b>.`);
    if (byH[0]) L.push(`Bệnh viện mua nhiều nhất: <b>${esc(byH[0].n)}</b> (${P1(pct(byH[0].v, V))}).`);
    if (byY.length > 1) { const y1 = byY[byY.length - 1], y0 = byY[byY.length - 2]; L.push(`Năm ${esc(y1.k)} đạt <b>${fmtV(y1.v + y1.via)}</b> ${CUR.unit()}, năm ${esc(y0.k)} là ${fmtV(y0.v + y0.via)} ${CUR.unit()}${o.vv ? ', kể cả qua đại lý ủy quyền' : ''}.`); }
    $('#ntR').innerHTML = `<div class="sec"><div class="nth"><div><div style="font-size:22px;font-weight:700;color:var(--ink);line-height:1.15">${esc(name)}</div><div class="s2">${o.wn ? '<b style="color:var(--mani)">Nhà phân phối, đại lý của MMH</b> · ' : ''}Xếp hạng ${o.rank} trên ${N(total)}${yrs ? ' · trúng thầu ' + esc(yrs) : ''}${NT.av ? ' · ' + N(kDur.size) + ' trên ' + N(kAll.size) + ' gói đã rõ thời hạn hợp đồng' : ''}</div></div><button class="open" id="ntX1">Tải Excel</button></div>
        <div class="ntk"><div><span>${NT.av ? 'Giá trị bình quân mỗi năm' : 'Giá trị trúng thầu'}</span><b>${fmtV(V)} ${CUR.unit()}</b>${rkT('v')}</div>${o.vv ? `<div><span>Qua đại lý ủy quyền</span><b>${fmtV(o.vv)} ${CUR.unit()}</b>${rkT('vv')}</div>` : ''}<div><span>Gói thầu</span><b>${N(o.kn)}</b>${rkT('k')}</div><div><span>Địa bàn</span><b>${N(cH(o))}</b>${rkT('h')}</div><div><span>Tỉnh, thành</span><b>${N(cP(o))}</b>${rkT('p')}</div><div><span>Mặt hàng</span><b>${N(a.length)}</b>${rkT('n')}</div><div><span>Tỷ trọng hàng MANI</span><b>${P1(pct(mV, VT))}</b>${mV ? rkT('m') : ''}</div></div>
        <ol class="pts">${L.map(x => `<li><span>${x}</span></li>`).join('')}</ol></div>
      <div class="sec" id="ntPk"></div>
      <div class="sec"><h2>Mặt hàng MANI đã trúng<small>${N(man.length)} mặt hàng · ${N(new Set(man.map(r => r.ki)).size)} gói${vMan.length ? ' · gồm ' + N(vMan.length) + ' mặt hàng qua đại lý ủy quyền' : ''}</small></h2>${mL.length ? `<div class="tw"><table class="tbl mt"><thead><tr><th>Sản phẩm</th><th>Số lượng</th><th>Gói</th><th>Địa bàn</th><th>Đơn giá trúng (${CUR.su()})</th><th>Gần nhất</th><th>Giá trị (${CUR.unit()})</th></tr></thead><tbody>` + mL.slice(0, 12).map(x => `<tr><td><b style="color:var(--ink)">${esc(x.g.short || x.g.name)}</b>${x.t ? ' · ' + esc(x.t) : ''}</td><td>${N(x.q)} <small>${esc(x.g.unit)}</small></td><td>${N(x.ks.size)}</td><td>${N(x.hs.size)}</td><td>${x.hi ? (x.lo === x.hi ? N(x.lo) : N(x.lo) + ' đến ' + N(x.hi)) : ''}</td><td>${dmy(x.d)}</td><td>${fmtV(x.v)}</td></tr>`).join('') + `</tbody></table></div><div style="margin-top:8px"><button class="tl" id="ntMn">Xem danh sách hàng hóa MANI đã trúng</button> <button class="tl" id="ntAllB">Xem mọi mặt hàng đã trúng</button></div>` : `<div class="note">Nhà thầu này chưa trúng mặt hàng MANI nào.</div><div style="margin-top:8px"><button class="tl" id="ntAllB">Xem mọi mặt hàng đã trúng</button></div>`}</div>
      ${dL.length ? `<div class="sec"><h2>Qua đại lý ủy quyền<small>${N(dL.length)} đại lý · ${N(new Set(va.map(r => r.ki)).size)} gói</small></h2><div class="tw"><table class="tbl"><thead><tr><th>Đại lý đứng tên trúng thầu</th><th class="l">Hàng</th><th>Gói</th><th>Địa bàn</th><th>Giá trị (${CUR.unit()})</th></tr></thead><tbody>${dL.map(x => `<tr><td>${/^(chưa rõ|unknown)/i.test(x.k) ? 'Chưa rõ nhà thầu đứng tên' : ntA(x.k)}</td><td class="l">${esc([...x.it].join(', '))}</td><td>${N(x.ks.size)}</td><td>${N(x.hs.size)}</td><td>${fmtV(x.v)}</td></tr>`).join('')}</tbody></table></div><div style="margin-top:8px"><button class="tl" id="ntVia">Xem danh sách hàng hóa qua đại lý</button></div></div>` : ''}
      <div class="sec"><div class="ntg"><div><h4>Theo chuyên khoa</h4>${bar(bySp, V, x => SPC[x.k] || 'var(--b3)')}</div><div><h4>Nhóm sản phẩm</h4>${bar(byG, V)}</div><div><h4>Hãng đã trúng</h4>${bar(byB, V, x => x.k === 'MANI' ? 'var(--mani)' : 'var(--oth)')}</div><div><h4>Bệnh viện mua nhiều nhất</h4>${bar(byH, V)}</div>
        ${rec.length ? `<div><h4>Gói thầu tham dự gần đây</h4>${rec.slice(0, 6).map(x => `<div class="ntr ck" data-nbp="${PK.indexOf(x.pk)}" role="button" tabindex="0" title="Bấm để xem gói thầu" style="grid-template-columns:minmax(0,1fr) auto"><span title="${esc(x.pk.hn)}">${esc(x.pk.hn)} <small style="color:var(--muted)">${dmy(x.pk.d)}</small></span><b style="color:${x.b.won ? 'var(--pos)' : 'var(--muted)'}">${x.b.won ? 'Trúng' : x.pk.st === 'kq' ? 'Không trúng' : 'Chờ kết quả'}</b></div>`).join('')}</div>` : ''}</div></div>
      <div class="sec"><div class="nth"><h2 style="margin:0;border:0;padding:0">Phân tích chi tiết<small id="ntSt"></small></h2><button class="open" id="ntGo">Phân tích nhà thầu</button></div><div id="ntProg"></div><div id="ntBody" class="rsb"></div></div>`;
    /* gói gần nhất + chọn xem gói khác */
    { const pm = new Map(); for (const r of a.concat(va)) { let x = pm.get(r.ki); if (!x) pm.set(r.ki, x = { ki: r.ki, k: r.k, d: 0, hn: r.hn, prov: r.prov, rows: [], v: 0, mv: 0 }); x.rows.push(r); x.v += nv(r); if (r.mani) x.mv += nv(r); if (r.d > x.d) x.d = r.d; }
      const PL = [...pm.values()].sort((x, y) => y.d - x.d || y.v - x.v); if (NTP.k !== name) { NTP.k = name; NTP.i = 0; } if (NTP.i >= PL.length) NTP.i = 0;
      const paint = () => { const el = $('#ntPk'); if (!el) return; if (!PL.length) { el.innerHTML = ''; return; } const x = PL[NTP.i], pk = pkOf(x.ki), rs = x.rows.slice().sort((u, w) => (w.mani - u.mani) || (w.v - u.v)), via = x.rows.some(r => r.w !== name);
        el.innerHTML = `<div class="nth"><h2 style="margin:0;border:0;padding:0">${NTP.i ? 'Gói thầu' : 'Gói gần nhất'}<small style="margin-left:8px;font-size:13px;font-weight:400;color:var(--muted)">${N(NTP.i + 1)} trên ${N(PL.length)} gói</small></h2><div class="pkn"><button class="tl" id="ntPp" ${NTP.i ? '' : 'disabled'} aria-label="Gói mới hơn">‹</button><select id="ntPs" aria-label="Chọn gói">${PL.map((y, i) => `<option value="${i}" ${i === NTP.i ? 'selected' : ''}>${dmy(y.d)} · ${esc(y.hn)}</option>`).join('')}</select><button class="tl" id="ntPn" ${NTP.i < PL.length - 1 ? '' : 'disabled'} aria-label="Gói cũ hơn">›</button></div></div>
          <dl class="pkd"><dt>Địa bàn</dt><dd><b>${esc(x.hn)}</b> · ${esc(x.prov || '')}</dd><dt>Ngày</dt><dd>${dmy(x.d)}</dd><dt>Số thông báo</dt><dd>${esc(x.k || '')}</dd><dt>Giá trị trúng</dt><dd><b>${fmtV(x.v)}</b> ${CUR.unit()}${x.mv ? ` · hàng MANI <b>${fmtV(x.mv)}</b>` : ''}${via ? ' · qua đại lý ủy quyền' : ''}</dd>${pk && pk.price ? `<dt>Giá gói</dt><dd>${fmtV(pk.price)} ${CUR.unit()}</dd>` : ''}</dl>
          <div class="pkx"><table class="itm"><thead><tr><th>Mặt hàng</th>${itHeadF()}</tr></thead><tbody>${rs.slice(0, 15).map(r => `<tr><td class="w2">${esc(cap(r.nm))}<div class="s2"><span class="${r.mani ? 'mn' : ''}">${esc(r.b)}</span> · ${esc(GR[r.gi].short)} · ${esc(r.t)}</div></td>${itCells(r)}</tr>`).join('')}</tbody></table></div>
          <div style="margin-top:8px">${rs.length > 15 ? `<button class="tl" id="ntPa">Xem đủ ${N(rs.length)} mặt hàng</button> ` : ''}${pk ? `<button class="tl" id="ntPd">Xem gói thầu</button>` : ''}</div>`;
        const go = i => { NTP.i = Math.max(0, Math.min(PL.length - 1, i)); paint(); };
        $('#ntPp').onclick = () => go(NTP.i - 1); $('#ntPn').onclick = () => go(NTP.i + 1); $('#ntPs').onchange = e => go(+e.target.value);
        const pa = $('#ntPa'); if (pa) pa.onclick = () => mkDrawer(x.rows, name + ' · ' + x.hn); const pd = $('#ntPd'); if (pd) pd.onclick = () => pkDrawer(pk); };
      paint(); }
    $('#ntG').innerHTML = `<div class="sec"><h2>Trúng thầu theo địa bàn<small>${N(byPA.length)} tỉnh, thành</small></h2><div class="ntmap"><div class="map" id="ntMap"></div><div class="mlg" id="ntMlg"></div></div>${bar(byP, V)}${byR.length ? `<h4 class="nth4">Theo miền</h4>${bar(byR, V)}` : ''}</div>`;
    { const by = new Map(byPA.map(x => [x.k, x])), vals = byPA.map(x => x.v).filter(v => v > 0).sort((x, y) => x - y), cuts = [.2, .4, .6, .8].map(k => vals[Math.floor((vals.length - 1) * k)] || 0), col = x => !x ? 'var(--soft)' : 'var(--b' + (1 + cuts.filter(c => x.v > c).length) + ')';
      let g = `<svg viewBox="-2 -2 ${DT.MW + 4} ${DT.MH + 4}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Bản đồ trúng thầu theo tỉnh">`; DT.geo.forEach(([n, d], i) => { g += `<path d="${d}" fill="${col(by.get(n))}" data-i="${i}"/>`; }); $('#ntMap').innerHTML = g + '</svg>';
      $('#ntMlg').innerHTML = ['Thấp', '', '', '', 'Cao'].map((t, i) => `<i style="background:var(--b${i + 1})"></i>${t ? `<span>${t}</span>` : ''}`).join('');
      $$('#ntMap path[data-i]').forEach(pa => { const n = DT.geo[+pa.dataset.i][0], x = by.get(n), ar = a.filter(r => r.prov === n); if (x) pa.onclick = () => mkDrawer(ar, name + ' · ' + n); else pa.style.cursor = 'default';
        hov(pa, () => x ? `<h5>${esc(n)}</h5><div class="kv"><span>Giá trị trúng</span><b>${fmtV(x.v)} ${CUR.unit()}</b><span>Tỷ trọng</span><b>${P1(pct(x.v, V))}</b><span>Gói thầu</span><b>${N(new Set(ar.map(r => r.ki)).size)}</b><span>Địa bàn</span><b>${N(new Set(ar.map(r => r.hi)).size)}</b><span>Hàng MANI</span><b>${P1(pct(x.mani, x.v))}</b></div>${hcList('Bệnh viện mua nhiều nhất', ag(ar, r => r.hi, r => r.hn).slice(0, 4).map(y => ({ k: y.n, x: y.v })), x.v)}<div class="ft">Bấm để xem danh sách hàng hóa</div>` : `<h5>${esc(n)}</h5><div class="s">Chưa trúng thầu tại đây</div>`); }); }
    $('#ntX1').onclick = e => ntXl([o], e.currentTarget); const b1 = $('#ntMn'), b2 = $('#ntAllB'), b3 = $('#ntVia'); if (b1) b1.onclick = () => mkDrawer(man, name + ' · hàng MANI'); if (b2) b2.onclick = () => mkDrawer(a, name); if (b3) b3.onclick = () => mkDrawer(va, name + ' · qua đại lý ủy quyền');
    $('#ntGo').onclick = async () => { const go = $('#ntGo'), st = $('#ntSt'); go.disabled = true; go.style.opacity = .45; st.textContent = 'Đang gửi yêu cầu';
      try { const r = await window.KQ_MC.req({ g: NTG.id, gname: NTG.nameVi || NTG.name, sp: NTG.sp, brand: name }); if (!r || !r.ok) st.textContent = (r && r.error) || 'Chưa gửi được yêu cầu'; } catch (e) { st.textContent = 'Chưa gửi được yêu cầu'; } await rsLoad(true); ntRs(); };
    ntRs(); rsLoad(); }
  function ntRs() { const name = NTM.cur, st = $('#ntSt'), go = $('#ntGo'), pg = $('#ntProg'), bd = $('#ntBody'); if (!name || !st) return; clearTimeout(NTM.tm);
    const it = rsItem(NTG.id, name), run = it && (it.st === 'Chờ' || it.st === 'Đang chạy');
    go.disabled = !!run; go.style.opacity = run ? .45 : 1; go.textContent = it && it.has ? 'Phân tích lại' : 'Phân tích nhà thầu';
    st.textContent = !RS.items ? '' : !it ? 'Chưa có phân tích' : it.st === 'Xong' ? `Cập nhật ${it.doneAt} · ${N(it.nsrc)} nguồn` : it.st === 'Chờ' ? 'Trong hàng chờ' : it.st === 'Đang chạy' ? 'Đang phân tích' : it.st;
    pg.innerHTML = run ? `<div class="rsp"><div class="rspb"><i style="width:${Math.max(3, it.pct || 0)}%"></i></div><div class="rspt"><b>${it.st === 'Chờ' ? 'Trong hàng chờ' : N(it.pct || 0) + '%'}</b>${it.step && it.step !== 'Trong hàng chờ' ? `<span>${esc(it.step)}</span>` : ''}</div></div>` : it && (it.st === 'Lỗi' || it.st === 'Quá giờ') ? `<div class="rsp err"><b>${esc(it.st)}</b><span>${esc(it.err || '')}</span></div>` : '';
    if (it && it.has) { const k = it.id + '|' + it.doneAt; if (RS.data.has(k)) { bd.innerHTML = ntHtml(RS.data.get(k)); rsBar(bd, RS.data.get(k), name, true); } else if (!bd.dataset.k || bd.dataset.k !== k) { bd.dataset.k = k; bd.innerHTML = '<div class="note">Đang tải kết quả phân tích…</div>';
        window.KQ_MC.get(NTG.id, name).then(r => { if (r && r.ok && r.data) { RS.data.set(k, r.data); if (NTM.cur === name && $('#ntBody')) { $('#ntBody').innerHTML = ntHtml(r.data); rsBar($('#ntBody'), r.data, name, true); } } }).catch(() => { }); } }
    if (run) NTM.tm = setTimeout(() => { if (NTM.cur) rsLoad(true); }, 20000); }
  function ntHtml(d) { const A = x => Array.isArray(x) ? x : [], RSN = { gia: 'Giá', ky_thuat: 'Kỹ thuật', ho_so: 'Hồ sơ', khac: 'Khác' }, sec = (t, n, h) => h ? `<div class="rss"><h4>${t}${n ? `<small>${n}</small>` : ''}</h4>${h}</div>` : '';
    const tb = (hd, rows) => rows.length ? `<div class="tw"><table><thead><tr>${hd.map(x => `<th>${x}</th>`).join('')}<th></th></tr></thead><tbody>${rows.join('')}</tbody></table></div>` : '';
    const p = d.profile || {}, s = d.stats || {}; let h = `<p class="rsum">${esc(d.summary || '')}</p>` + audL(d);
    h += sec('Thông tin công ty', '', (p.name || p.tax || p.addr) ? `<dl class="rdl">${p.name ? `<dt>Tên pháp nhân</dt><dd>${esc(p.name)}</dd>` : ''}${p.tax ? `<dt>Mã số thuế</dt><dd>${esc(p.tax)}</dd>` : ''}${p.addr ? `<dt>Địa chỉ</dt><dd>${esc(p.addr)}</dd>` : ''}${p.phone ? `<dt>Điện thoại</dt><dd>${esc([].concat(p.phone).join(' · '))}</dd>` : ''}${p.email ? `<dt>Email</dt><dd>${[].concat(p.email).map(x => `<a href="mailto:${esc(x)}">${esc(x)}</a>`).join(' · ')}</dd>` : ''}${A(p.contacts).length ? `<dt>Đầu mối liên hệ</dt><dd>${A(p.contacts).map(x => esc([x.name, x.role, x.phone, x.email].filter(Boolean).join(' · ')) + ' ' + srcL(x)).join('<br>')}</dd>` : ''}${p.founded ? `<dt>Thành lập</dt><dd>${esc(p.founded)}</dd>` : ''}${p.scale ? `<dt>Quy mô</dt><dd>${esc(p.scale)}</dd>` : ''}${okUrl(p.site) ? `<dt>Trang công ty</dt><dd><a href="${esc(p.site)}" target="_blank" rel="noopener">${esc(String(p.site).replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></dd>` : ''}${A(p.people).length ? `<dt>Người đại diện</dt><dd>${A(p.people).map(x => esc(x.name) + (x.role ? ` <span class="s2">(${esc(x.role)})</span>` : '') + ' ' + srcL(x)).join('<br>')}</dd>` : ''}</dl>${srcL(p)}` : '');
    h += sec('Kết quả dự thầu', s.from ? `${esc(s.from)} đến ${esc(s.to || '')}` : '', s.lots ? `<div class="ntk"><div><span>Phần đã tham dự</span><b>${N(s.lots)}</b></div><div><span>Trúng</span><b>${N(s.win || 0)}</b></div><div><span>Không trúng</span><b>${N(s.lose || 0)}</b></div><div><span>Tỷ lệ trúng</span><b>${P1(s.winRate > 1 ? s.winRate : (s.winRate || 0) * 100)}</b></div><div><span>Giá trị trúng</span><b>${fmtV(s.winVnd || 0)} ${CUR.unit()}</b></div></div>` : '');
    h += sec('Theo năm', '', tb(['Năm', 'Phần đã tham dự', 'Trúng', 'Không trúng', 'Giá trị trúng'], A(d.years).map(x => `<tr><td>${esc(x.y)}</td><td>${N(x.lots || 0)}</td><td>${N(x.win || 0)}</td><td>${N(x.lose || 0)}</td><td>${fmtV(x.winVnd || 0)}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Tỷ trọng theo nhóm hàng', '', tb(['Chuyên khoa', 'Nhóm sản phẩm', 'Mặt hàng', 'Giá trị', 'Tỷ trọng'], A(d.groups).map(x => `<tr><td>${esc(x.sp || '')}</td><td>${esc(x.group || '')}</td><td>${N(x.items || 0)}</td><td>${fmtV(x.vnd || 0)}</td><td>${P1(x.share > 1 ? x.share : (x.share || 0) * 100)}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Hãng phân phối', '', tb(['Hãng', 'Nhóm sản phẩm', 'Giá trị', 'Quan hệ với MANI'], A(d.brands).map(x => `<tr><td class="${/^mani/i.test(x.brand || '') ? 'mn' : ''}">${esc(x.brand || '')}</td><td>${esc(x.group || '')}</td><td>${fmtV(x.vnd || 0)}</td><td>${esc(x.mani || '')}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Khách hàng chính', '', tb(['Địa bàn', 'Tỉnh', 'Gói', 'Giá trị'], A(d.customers).map(x => `<tr><td>${esc(x.hosp || '')}</td><td>${esc(x.prov || '')}</td><td>${N(x.pkgs || 0)}</td><td>${fmtV(x.vnd || 0)}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Nhà thầu thường cùng tham dự', '', tb(['Nhà thầu', 'Số lần gặp', 'Thắng họ', 'Thua họ', 'Ghi chú'], A(d.rivals).map(x => `<tr><td>${esc(x.name || '')}</td><td>${N(x.met || 0)}</td><td>${N(x.beat || 0)}</td><td>${N(x.lostTo || 0)}</td><td>${esc(x.note || '')}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Gói đã trúng', N(A(d.wins).length) + ' mục', tb(['Địa bàn', 'Mặt hàng', 'Hãng', 'Giá trị'], A(d.wins).slice(0, 60).map(x => `<tr><td>${esc(x.hosp || '')}<div class="s2">${esc(x.tbmt || '')} · ${esc(x.date || '')}</div></td><td>${esc(x.item || '')}</td><td>${esc(x.brand || '')}</td><td>${fmtV(x.vnd || 0)}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Phần không trúng', N(A(d.losses).length) + ' phần', tb(['Địa bàn', 'Phần', 'Lý do', 'Chi tiết', 'Bên trúng'], A(d.losses).slice(0, 60).map(x => `<tr><td>${esc(x.hosp || '')}<div class="s2">${esc(x.tbmt || '')}</div></td><td>${esc(x.lot || '')}</td><td>${esc(RSN[x.reason] || x.reason || '')}</td><td>${esc(x.detail || '')}</td><td>${esc(x.winner || '')}</td><td>${srcL(x)}</td></tr>`)));
    h += sec('Dòng thời gian', '', A(d.timeline).concat(A(d.news)).length ? `<ul class="rul tl">` + A(d.timeline).concat(A(d.news)).map(x => `<li><b>${esc(x.d || '')}</b> ${esc(x.text || '')} ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Tài liệu', '', A(d.docs).filter(x => okUrl(x.url)).length ? `<ul class="rul">` + A(d.docs).filter(x => okUrl(x.url)).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name || 'Tài liệu')}</a> ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Chưa tìm thấy', '', A(d.gaps).length ? `<ul class="rul">` + A(d.gaps).map(x => `<li>${esc(x)}</li>`).join('') + `</ul>` : '');
    return h; }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-nt]'); if (b) { e.preventDefault(); e.stopPropagation(); ntOpen(b.dataset.nt); } }, true);
  function rsHtml(d, B) { const VD = { hon: ['MANI hơn', 'pos'], bang: ['Tương đương', ''], kem: ['MANI kém', 'neg'], khac: ['Khác loại', ''] }, RSN = { gia: 'Giá', ky_thuat: 'Kỹ thuật', ho_so: 'Hồ sơ', khac: 'Khác' }, A = x => Array.isArray(x) ? x : [];
    const vd = v => { const o = VD[v] || [esc(v || ''), '']; return `<span class="vd ${o[1]}">${o[0]}</span>`; }, sec = (t, n, h) => h ? `<div class="rss"><h4>${t}${n ? `<small>${n}</small>` : ''}</h4>${h}</div>` : '';
    /* 14/12/2026 (người dùng: khó nhận ra chỗ cần chú ý) — dòng tô theo đánh giá (kém đỏ · khác loại vàng · hơn xanh), đánh giá dạng nhãn màu, đầu mỗi cặp mã có dải tóm tắt + chênh giá */
    const cmpT = (rows, them) => `<div class="tw"><table class="rct"><thead><tr><th>Thông số</th><th>${esc(them)}</th><th>MANI</th><th>Đánh giá</th><th></th></tr></thead><tbody>` + A(rows).map(r => `<tr class="v-${esc(r.verdict || '')}"><td>${esc(r.k)}</td><td>${esc(r.them)}</td><td>${esc(r.mani)}</td><td>${vd(r.verdict)}</td><td>${srcL(r)}</td></tr>`).join('') + `</tbody></table></div>`;
    const cmpSum = c => { const n = { kem: 0, khac: 0, hon: 0, bang: 0 }; A(c.rows).forEach(r => { if (n[r.verdict] != null) n[r.verdict]++; });
      const pr = c.price || {}, t = +pr.them || 0, m = +pr.mani || 0, d = t && m ? Math.round((m - t) / t * 100) : null;
      const chips = [n.kem ? `<span class="rcs neg">MANI kém ${n.kem}</span>` : '', n.khac ? `<span class="rcs warn">Khác loại ${n.khac}</span>` : '', n.hon ? `<span class="rcs pos">MANI hơn ${n.hon}</span>` : '', n.bang ? `<span class="rcs">Tương đương ${n.bang}</span>` : '',
        d != null && d !== 0 ? `<span class="rcs ${d > 0 ? 'neg' : 'pos'}">Giá MANI ${d > 0 ? 'cao hơn' : 'thấp hơn'} ${Math.abs(d)}%</span>` : ''].join('');
      return chips ? `<div class="rcsum">${chips}</div>` : ''; };
    const p = d.profile || {}; let h = `<p class="rsum">${esc(d.summary || '')}</p>` + audL(d);
    h += sec('Hồ sơ hãng', '', (p.maker || p.country || p.site) ? `<dl class="rdl">${p.maker ? `<dt>Nhà sản xuất</dt><dd>${esc(p.maker)}</dd>` : ''}${p.country ? `<dt>Nước</dt><dd>${esc(p.country)}</dd>` : ''}${okUrl(p.site) ? `<dt>Trang của hãng</dt><dd><a href="${esc(p.site)}" target="_blank" rel="noopener">${esc(String(p.site).replace(/^https?:\/\//, '').replace(/\/$/, ''))}</a></dd>` : ''}${A(p.certs).length ? `<dt>Chứng nhận</dt><dd>${esc(A(p.certs).join(' · '))}</dd>` : ''}${A(p.dist).length ? `<dt>Phân phối tại Việt Nam</dt><dd>${A(p.dist).map(x => ntA(x.name) + (x.role ? ` <span class="s2">(${esc(x.role)})</span>` : '') + ' ' + srcL(x)).join('<br>')}</dd>` : ''}</dl>${srcL(p)}` : '');
    h += sec('Hình ảnh sản phẩm', '', A(d.images).length ? `<div class="rimg">` + A(d.images).filter(x => okUrl(x.url)).slice(0, 12).map(x => `<figure><img loading="lazy" src="${esc(x.url)}" alt="${esc(x.name || '')}"><figcaption>${esc(x.name || '')} ${srcL(x)}</figcaption></figure>`).join('') + `</div>` : '');
    h += sec('So sánh theo mã', N(A(d.compare).length) + ' cặp mã', A(d.compare).map(c => `<div class="rcmp"><div class="rch"><b>${esc(c.code)}</b> so với <b class="mn">${esc(c.mani || 'chưa có mã MANI tương ứng')}</b>${c.price && c.price.them ? `<span>Giá trúng: ${N(c.price.them)} và ${N(c.price.mani)} ${esc(c.price.unit || '')}</span>` : ''}${srcL(c)}</div>${cmpSum(c)}${cmpT(c.rows, B)}</div>`).join(''));
    h += sec('So sánh chung', '', A(d.general).length ? cmpT(d.general, B) : '');
    h += sec('Các gói hãng không trúng', N(A(d.losses).length) + ' phần', A(d.losses).length ? `<div class="tw"><table><thead><tr><th>Địa bàn</th><th>Phần</th><th>Lý do</th><th>Chi tiết</th><th>Bên trúng</th><th></th></tr></thead><tbody>` + A(d.losses).slice(0, 60).map(x => `<tr><td>${esc(x.hosp)}<div class="s2">${esc(x.tbmt || '')} · ${esc(x.date || '')}</div></td><td>${esc(x.lot || '')}</td><td>${esc(RSN[x.reason] || x.reason || '')}</td><td>${esc(x.detail || '')}</td><td>${esc(x.winner || '')}</td><td>${srcL(x)}</td></tr>`).join('') + `</tbody></table></div>` : '');
    h += sec('Yêu cầu kỹ thuật trong hồ sơ mời thầu', N(A(d.hsmt).length) + ' đoạn trích', A(d.hsmt).length ? `<ul class="rul">` + A(d.hsmt).slice(0, 40).map(x => `<li><b>${esc(x.hosp || '')}</b> <span class="s2">${esc(x.tbmt || '')}${x.lot ? ' · ' + esc(x.lot) : ''}</span><br>“${esc(x.quote || '')}”${x.note ? `<br><span class="s2">${esc(x.note)}</span>` : ''} ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Điểm MANI còn yếu', '', A(d.weak).length ? `<ul class="rul">` + A(d.weak).map(x => `<li><b>${esc(x.point)}</b>${x.detail ? ': ' + esc(x.detail) : ''} ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Mã MANI nên chào', '', A(d.suggest).length ? sgLeg(d.suggest) + `<ul class="rul">` + A(d.suggest).map(x => `<li><b class="mn">${esc(x.mani)}</b>${x.group ? ` ${sgTag(x.group)}` : ''}: ${esc(x.why || '')}${x.action ? '. Việc nên làm: ' + esc(x.action) : ''} ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Dòng thời gian', '', A(d.timeline).length ? `<ul class="rul tl">` + A(d.timeline).map(x => `<li><b>${esc(x.d)}</b> ${esc(x.text)} ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Tài liệu', '', A(d.docs).length ? `<ul class="rul">` + A(d.docs).filter(x => okUrl(x.url)).map(x => `<li><a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name || 'Tài liệu')}</a> ${srcL(x)}</li>`).join('') + `</ul>` : '');
    h += sec('Chưa tìm thấy', '', A(d.gaps).length ? `<ul class="rul">` + A(d.gaps).map(x => `<li>${esc(x)}</li>`).join('') + `</ul>` : '');
    return h; }
  /* Nhóm đề xuất A → E (skill mmh-competitor-compare ▸ analysis-rules): nhãn ngắn trên từng mã + chú giải đầu mục */
  const SGG = { A: ['Chào giá ngay', 'Thay thế 1:1. Phù hợp với gói có yêu cầu về chứng nhận hoặc xuất xứ, giá MANI không quá 1,6 lần giá đối thủ.'], B: ['Chào giá ngay, kể cả gói chỉ xét giá', 'Thay thế được, giá MANI không quá 1,2 lần giá đối thủ.'],
    C: ['Chỉ gói có yêu cầu riêng', 'Thay thế được nhưng giá MANI trên 1,6 lần giá đối thủ. Chỉ thắng ở gói yêu cầu chứng nhận hoặc xuất xứ (FDA, CE, G7…).'], D: ['MANI chưa có hàng', 'Không cạnh tranh trực tiếp. Đề xuất loại MANI hiện có để bệnh viện điều chỉnh cấu hình.'],
    E: ['Lệch cấu hình', 'Khác thông số (chất liệu, cỡ, kiểu kim…). Chỉ chào khi điều chỉnh được yêu cầu kỹ thuật, hoặc đề xuất bổ sung mã hàng.'] };
  const sgK = g => String(g || '').trim().toUpperCase().charAt(0);
  const sgTag = g => { const k = sgK(g), m = SGG[k]; return m ? `<span class="sgt sg-${k}" title="${esc(m[1])}">Nhóm ${k} · ${esc(m[0])}</span>` : `<span class="s2">nhóm ${esc(g)}</span>`; };
  const sgLeg = list => { const ks = [...new Set(A(list).map(x => sgK(x.group)).filter(k => SGG[k]))].sort(); return ks.length ? `<dl class="sgl">` + ks.map(k => `<dt><span class="sgt sg-${k}">Nhóm ${k}</span></dt><dd>${esc(SGG[k][1])}</dd>`).join('') + `</dl>` : ''; };
  /* ═════════ Nghiên cứu: XEM TOÀN TRANG + TẢI EXCEL (v13) ═════════
     d.files  = file Excel do phiên nghiên cứu dựng (đủ các tab) · d.sheets = các tab đó dạng bảng.
     Kết quả cũ chưa có 2 mục này ⇒ app tự dựng bảng (rsDerive) và tự xuất Excel từ dữ liệu đang có. */
  const srcT = x => [].concat((x && x.src) || []).filter(okUrl).join('\n');
  const VDT = { hon: 'MANI hơn', bang: 'Tương đương', kem: 'MANI kém', khac: 'Khác loại' }, RSNT = { gia: 'Giá', ky_thuat: 'Kỹ thuật', ho_so: 'Hồ sơ', khac: 'Khác' };
  function rsDerive(d, B, nt) { const A = x => Array.isArray(x) ? x : [], S = [], add = (name, title, head, rows, note) => { if (rows.length) S.push({ name, title, head, rows, note: note || '', total: rows.length }); };
    const p = d.profile || {}, a = d.audit || {};
    if (nt) { const s = d.stats || {};
      add('Tổng quan', 'Hồ sơ nhà thầu ' + B, ['Mục', 'Nội dung', 'Nguồn'], [['Tóm tắt', d.summary || '', ''], ['Tên pháp nhân', p.name || '', srcT(p)], ['Mã số thuế', p.tax || '', ''], ['Địa chỉ', p.addr || '', ''], ['Điện thoại', [].concat(p.phone || []).join(' · '), ''], ['Email', [].concat(p.email || []).join(' · '), ''], ['Thành lập', p.founded || '', ''], ['Quy mô', p.scale || '', ''], ['Trang công ty', p.site || '', ''],
        ['Phần đã tham dự', s.lots || 0, ''], ['Trúng', s.win || 0, ''], ['Không trúng', s.lose || 0, ''], ['Giá trị trúng (đồng)', s.winVnd || 0, ''], ['Cập nhật', d.at || '', '']].filter(r => r[1] !== '' && r[1] != null).concat(A(p.contacts).map(x => ['Đầu mối liên hệ', [x.name, x.role, x.phone, x.email].filter(Boolean).join(' · '), srcT(x)])));
      add('Theo năm', 'Kết quả dự thầu theo năm', ['Năm', 'Phần đã tham dự', 'Trúng', 'Không trúng', 'Giá trị trúng (đồng)', 'Nguồn'], A(d.years).map(x => [x.y, x.lots || 0, x.win || 0, x.lose || 0, x.winVnd || 0, srcT(x)]));
      add('Theo nhóm hàng', 'Tỷ trọng theo nhóm hàng', ['Chuyên khoa', 'Nhóm sản phẩm', 'Mặt hàng', 'Giá trị (đồng)', 'Tỷ trọng (%)', 'Nguồn'], A(d.groups).map(x => [x.sp || '', x.group || '', x.items || 0, x.vnd || 0, +(x.share > 1 ? x.share : (x.share || 0) * 100).toFixed(1), srcT(x)]));
      add('Hãng phân phối', 'Hãng nhà thầu đã trúng', ['Hãng', 'Nhóm sản phẩm', 'Giá trị (đồng)', 'Quan hệ với MANI', 'Nguồn'], A(d.brands).map(x => [x.brand || '', x.group || '', x.vnd || 0, x.mani || '', srcT(x)]));
      add('Khách hàng', 'Khách hàng chính', ['Địa bàn', 'Tỉnh', 'Gói', 'Giá trị (đồng)', 'Nguồn'], A(d.customers).map(x => [x.hosp || '', x.prov || '', x.pkgs || 0, x.vnd || 0, srcT(x)]));
      add('Cùng tham dự', 'Nhà thầu thường cùng tham dự', ['Nhà thầu', 'Số lần gặp', 'Thắng họ', 'Thua họ', 'Ghi chú', 'Nguồn'], A(d.rivals).map(x => [x.name || '', x.met || 0, x.beat || 0, x.lostTo || 0, x.note || '', srcT(x)]));
      add('Gói đã trúng', 'Gói đã trúng', ['Số TBMT', 'Ngày', 'Địa bàn', 'Mặt hàng', 'Hãng', 'Giá trị (đồng)', 'Nguồn'], A(d.wins).map(x => [x.tbmt || '', x.date || '', x.hosp || '', x.item || '', x.brand || '', x.vnd || 0, srcT(x)]));
      add('Không trúng', 'Phần không trúng', ['Số TBMT', 'Địa bàn', 'Phần', 'Lý do', 'Chi tiết', 'Bên trúng', 'Nguồn'], A(d.losses).map(x => [x.tbmt || '', x.hosp || '', x.lot || '', RSNT[x.reason] || x.reason || '', x.detail || '', x.winner || '', srcT(x)]));
      add('Dòng thời gian', 'Dòng thời gian và tin tức', ['Thời điểm', 'Nội dung', 'Nguồn'], A(d.timeline).concat(A(d.news)).map(x => [x.d || '', x.text || '', srcT(x)]));
    } else {
      add('Tổng quan', 'MANI so với ' + B + (d.gname ? ' · ' + d.gname : ''), ['Mục', 'Nội dung', 'Nguồn'], [['Tóm tắt', d.summary || '', ''], ['Nhà sản xuất', p.maker || '', srcT(p)], ['Nước', p.country || '', ''], ['Trang của hãng', p.site || '', ''], ['Chứng nhận', A(p.certs).join(' · '), ''], ['Cập nhật', d.at || '', '']].filter(r => r[1] !== '').concat(A(p.dist).map(x => ['Phân phối tại Việt Nam', x.name + (x.role ? ' (' + x.role + ')' : ''), srcT(x)]))
        .concat([['kqtt_rows', 'Mặt hàng trúng thầu đã đọc'], ['site_pages', 'Trang của hãng đã đọc'], ['codes', 'Mã đã ghép'], ['bid_lots', 'Phần nhà phân phối đã tham dự'], ['lose_lots', 'Phần không trúng'], ['hsmt_docs', 'Hồ sơ mời thầu đã đọc']].filter(k => a[k[0]] > 0).map(k => [k[1], a[k[0]], ''])));
      const cr = []; A(d.compare).forEach(c => { const pr = c.price || {}; A(c.rows).forEach((r, i) => cr.push([c.code || '', c.mani || '', r.k || '', r.them == null ? '' : r.them, r.mani == null ? '' : r.mani, VDT[r.verdict] || r.verdict || '', i ? '' : (pr.them || ''), i ? '' : (pr.mani || ''), i ? '' : (pr.unit || ''), srcT(r) || srcT(c)])); if (!A(c.rows).length) cr.push([c.code || '', c.mani || '', '', '', '', '', pr.them || '', pr.mani || '', pr.unit || '', srcT(c)]); });
      add('So sánh theo mã', 'So sánh theo mã: ' + B + ' và MANI', ['Mã ' + B, 'Mã MANI', 'Thông số', B, 'MANI', 'Đánh giá', 'Giá trúng ' + B, 'Giá trúng MANI', 'Đơn vị giá', 'Nguồn'], cr);
      add('So sánh chung', 'So sánh chung', ['Thông số', B, 'MANI', 'Đánh giá', 'Nguồn'], A(d.general).map(r => [r.k || '', r.them == null ? '' : r.them, r.mani == null ? '' : r.mani, VDT[r.verdict] || r.verdict || '', srcT(r)]));
      const pr2 = []; A(d.products).forEach(x => { if (A(x.specs).length) A(x.specs).forEach(s => pr2.push([x.code || '', x.name || '', x.type || '', s.k || '', s.v == null ? '' : s.v, srcT(s) || srcT(x)])); else pr2.push([x.code || '', x.name || '', x.type || '', '', '', srcT(x)]); });
      add('Sản phẩm của hãng', 'Thông số sản phẩm của ' + B, ['Mã', 'Tên', 'Loại', 'Thông số', 'Giá trị', 'Nguồn'], pr2);
      add('Mã MANI nên chào', 'Mã MANI nên chào', ['Mã MANI', 'Nhóm', 'Lý do', 'Việc nên làm', 'Nguồn'], A(d.suggest).map(x => [x.mani || '', x.group || '', x.why || '', x.action || '', srcT(x)]));
      add('Điểm MANI còn yếu', 'Điểm MANI còn yếu', ['Điểm', 'Chi tiết', 'Nguồn'], A(d.weak).map(x => [x.point || '', x.detail || '', srcT(x)]));
      add('Hãng đã trúng', 'Các gói hãng đã trúng', ['Số TBMT', 'Ngày', 'Địa bàn', 'Mặt hàng', 'Số lượng', 'Đơn giá', 'So với nhà phân phối của MMH', 'Nguồn'], A(d.wins).map(x => [x.tbmt || '', x.date || '', x.hosp || '', x.item || '', x.qty || '', x.price || '', x.vs || '', srcT(x)]));
      add('Hãng không trúng', 'Các gói hãng không trúng', ['Số TBMT', 'Ngày', 'Địa bàn', 'Phần', 'Lý do', 'Chi tiết', 'Bên trúng', 'Nguồn'], A(d.losses).map(x => [x.tbmt || '', x.date || '', x.hosp || '', x.lot || '', RSNT[x.reason] || x.reason || '', x.detail || '', x.winner || '', srcT(x)]));
      add('Hồ sơ mời thầu', 'Yêu cầu kỹ thuật trong hồ sơ mời thầu', ['Số TBMT', 'Địa bàn', 'Phần', 'Trích nguyên văn', 'Ghi chú', 'Nguồn'], A(d.hsmt).map(x => [x.tbmt || '', x.hosp || '', x.lot || '', x.quote || '', x.note || '', srcT(x)]));
      add('Dòng thời gian', 'Dòng thời gian', ['Thời điểm', 'Sự kiện', 'Nguồn'], A(d.timeline).map(x => [x.d || '', x.text || '', srcT(x)]));
    }
    add('Tài liệu', 'Tài liệu và hình ảnh', ['Loại', 'Tên', 'Đường dẫn', 'Nguồn'], A(d.docs).map(x => ['Tài liệu', x.name || '', x.url || '', srcT(x)]).concat(A(d.images).map(x => ['Hình ảnh', x.name || '', x.url || '', srcT(x)])));
    add('Chưa tìm thấy', 'Điều chưa tìm thấy hoặc chưa xác minh', ['Nội dung'], A(d.gaps).map(x => [String(x)]));
    return S; }
  const rsFileOf = d => { const f = (Array.isArray(d && d.files) ? d.files : []).filter(x => x && okUrl(x.url)); return f.find(x => /\.xlsx?$/i.test(x.name || '')) || f[0] || null; };
  const rsSheetsOf = (d, B, nt) => Array.isArray(d.sheets) && d.sheets.length ? d.sheets : rsDerive(d, B, nt);
  const rsName = (d, B, nt) => ((nt ? 'Ho so nha thau ' : 'MANI so voi ') + fo(B) + (!nt && d.gname ? ' - ' + fo(d.gname) : '')).replace(/[^a-z0-9 .&()-]+/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 90);
  let xlP = null; const xlLib = () => xlP || (xlP = new Promise((ok, no) => { if (window.XLSX) return ok(window.XLSX); const s = document.createElement('script'); s.src = 'vendor/xlsx.full.min.js?v=1'; s.onload = () => ok(window.XLSX); s.onerror = () => { xlP = null; no(new Error('xlsx')); }; document.head.appendChild(s); }));
  async function rsXl(d, B, nt, btn) { const f = rsFileOf(d); if (f) { window.open(f.url, '_blank', 'noopener'); return; }
    const t0 = btn && btn.textContent; if (btn) { btn.disabled = true; btn.textContent = 'Đang tạo file…'; }
    try { const X = await xlLib(), wb = X.utils.book_new(), used = new Set();
      rsDerive(d, B, nt).forEach(s => { const aoa = [[String(s.title || s.name).toUpperCase()], [s.note || ('Nguồn: phân tích chi tiết trên Tender Result'+(d.at ? ' · cập nhật ' + d.at : ''))], [], s.head].concat(s.rows), ws = X.utils.aoa_to_sheet(aoa);
        ws['!cols'] = s.head.map((h, j) => ({ wch: Math.min(60, Math.max(10, String(h).length + 2, ...s.rows.slice(0, 200).map(r => Math.min(60, String(r[j] == null ? '' : r[j]).split('\n')[0].length + 2)))) }));
        let nm = String(s.name).replace(/[\\/?*\[\]:]/g, ' ').slice(0, 31) || 'Bảng'; while (used.has(nm)) nm = nm.slice(0, 28) + ' ' + (used.size + 1); used.add(nm); X.utils.book_append_sheet(wb, ws, nm); });
      X.writeFile(wb, rsName(d, B, nt) + '.xlsx'); } catch (e) { if (btn) { btn.textContent = 'Chưa tạo được file'; setTimeout(() => { btn.textContent = t0; btn.disabled = false; }, 2500); return; } }
    if (btn) { btn.textContent = t0; btn.disabled = false; } }
  /* 27/12/2026 (người dùng: xem và tải lịch sử thầu hàng MANI của từng nhà thầu) — tải Excel danh sách mặt hàng trúng thầu. Chỉ số liệu công bố trên muasamcong, KHÔNG có giá MMH bán nhà phân phối (r.est). */
  const xlD = d => { const s = String(d); return s.length === 8 ? new Date(Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8))) : ''; };
  const XLG = ['Nhà thầu trúng', 'Phân loại', 'Ngày có kết quả', 'Số TBMT', 'Bệnh viện', 'Tỉnh, thành', 'Nhóm sản phẩm', 'Loại', 'Tên mặt hàng', 'Hãng', 'Số lượng', 'Đơn vị', 'Đơn giá trúng (VND)', 'Thành tiền (VND)', 'Thành tiền (USD)', 'Thời hạn hợp đồng (tháng)', 'Hàng của nhà phân phối'];
  const xlRow = r => [r.w, r.wn ? 'Nhà phân phối, đại lý của MMH' : '', xlD(r.d), r.k, r.hn, r.prov, GR[r.gi].short || GR[r.gi].name, r.t, cap(String(r.nm || '')), r.b, r.q, GR[r.gi].unit, r.p || '', r.v || '', r.v ? Math.round(r.v / CUR.r) : '', r.dur || '', r.via || ''];
  function xlSheet(X, wb, name, title, note, head, rows) { const ws = X.utils.aoa_to_sheet([[title.toUpperCase()], [note], [], head].concat(rows), { UTC: true });
    ws['!cols'] = head.map((t, j) => ({ wch: Math.min(58, Math.max(11, Math.min(26, t.length + 2), ...rows.slice(0, 300).map(o => o[j] instanceof Date ? 12 : typeof o[j] === 'number' ? N(o[j]).length + 3 : Math.min(58, String(o[j] == null ? '' : o[j]).length + 2)))) }));
    if (rows.length) ws['!autofilter'] = { ref: X.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + rows.length, c: head.length - 1 } }) };
    rows.forEach((o, i) => o.forEach((v, j) => { const c = ws[X.utils.encode_cell({ r: i + 4, c: j })]; if (!c) return; if (v instanceof Date) c.z = 'dd/mm/yyyy'; else if (typeof v === 'number') c.z = '#,##0'; })); X.utils.book_append_sheet(wb, ws, name); }
  async function goodsXl(file, make, btn) { const t0 = btn.textContent; btn.disabled = true; btn.textContent = 'Đang tạo file…';
    try { const X = await xlLib(), wb = X.utils.book_new(); make((...a) => xlSheet(X, wb, ...a)); X.writeFile(wb, fo(file).replace(/[^a-z0-9 .-]+/gi, ' ').replace(/\s+/g, ' ').trim().slice(0, 90).replace(/^./, c => c.toUpperCase()) + ' ' + ANCHOR + '.xlsx'); btn.textContent = t0; btn.disabled = false; }
    catch (e) { btn.textContent = 'Chưa tạo được file'; setTimeout(() => { btn.textContent = t0; btn.disabled = false; }, 2500); } }
  const xlNote = () => 'Nguồn: muasamcong, dữ liệu đến ' + dmy(ANCHOR) + ' · ' + String(perTxt()).replace(/<[^>]*>/g, '');
  /* nhiều nhà thầu cùng lúc: tổng hợp · hàng MANI theo năm · từng mặt hàng */
  function ntXl(L, btn) { const sp = NT.g ? (GR[GIX.get(NT.g)] || {}).name : NT.sp ? (DT.spec.find(x => x.id === NT.sp) || {}).name : 'mọi nhóm sản phẩm', nt = xlNote() + ' · ' + sp, by = (x, y) => y.d - x.d || (x.k < y.k ? -1 : 1);
    goodsXl('Lich su thau ' + (L.length === 1 ? L[0].k + ' ' : 'nha thau ') + (NT.kind === 'mani' ? 'co hang MANI ' : '') + sp, add => { const A = L.map(o => ({ o, m: o.a.filter(r => r.mani) })), ys = [...new Set(A.flatMap(x => x.m.map(r => Math.floor(r.d / 1e4))))].sort(), sum = (l, f) => l.reduce((t, r) => t + f(r), 0), uq = (l, f) => new Set(l.map(f)).size;
      add('Tổng hợp', 'Nhà thầu đã trúng thầu', nt, ['Thứ hạng', 'Nhà thầu', 'Phân loại', 'Số gói', 'Số bệnh viện', 'Giá trị trúng (VND)', 'Hàng MANI: số gói', 'Hàng MANI: số bệnh viện', 'Hàng MANI: giá trị (VND)', 'Hàng MANI: giá trị (USD)', 'Hàng MANI qua đại lý ủy quyền (VND)', 'Lần trúng hàng MANI gần nhất'],
        A.map(({ o, m }) => [o.rank, o.k, o.wn ? 'Nhà phân phối, đại lý của MMH' : '', uq(o.a, r => r.ki), uq(o.a, r => r.hi), sum(o.a, r => r.v), uq(m, r => r.ki), uq(m, r => r.hi), sum(m, r => r.v), Math.round(sum(m, r => r.v) / CUR.r), sum((o.va || []).filter(r => r.mani), r => r.v) || '', m.length ? xlD(Math.max(...m.map(r => r.d))) : '']));
      if (ys.length) add('Hàng MANI theo năm', 'Giá trị hàng MANI trúng thầu theo năm (VND)', nt, ['Nhà thầu', ...ys.map(String), 'Tổng'], A.filter(x => x.m.length).map(({ o, m }) => [o.k, ...ys.map(y => sum(m.filter(r => Math.floor(r.d / 1e4) === y), r => r.v) || ''), sum(m, r => r.v)]));
      const M = A.flatMap(x => x.m.slice().sort(by)); if (M.length) add('Hàng MANI đã trúng', 'Từng mặt hàng MANI đã trúng thầu', nt, XLG, M.map(xlRow));
      add('Mọi mặt hàng', 'Từng mặt hàng đã trúng thầu', nt, XLG, A.flatMap(x => x.o.a.slice().sort(by)).map(xlRow)); }, btn); }
  /* một danh sách mặt hàng bất kỳ */
  const listXl = (rows, ttl, btn) => goodsXl('Hang hoa trung thau ' + ttl, add => add('Mặt hàng trúng thầu', 'Mặt hàng trúng thầu: ' + ttl, xlNote(), XLG, rows.slice().sort((x, y) => y.d - x.d).map(xlRow)), btn);
  /* thanh nút trên đầu kết quả nghiên cứu (màn Đối thủ và hồ sơ Nhà thầu) */
  function rsBar(bd, d, B, nt) { if (!bd || !d) return; const f = rsFileOf(d), n = rsSheetsOf(d, B, nt).length;
    const w = document.createElement('div'); w.className = 'rstl'; w.innerHTML = `<button class="pri" data-a="full">Xem toàn trang</button><button data-a="xl">${f ? 'Tải file Excel' : 'Tải Excel'}</button>${f && okUrl(f.view) ? `<a href="${esc(f.view)}" target="_blank" rel="noopener">Mở trên Google Drive</a>` : ''}<span>${f ? 'File Excel đầy đủ của phiên phân tích'+(f.tabs ? ' · ' + N(f.tabs) + ' tab' : '') : N(n) + ' bảng chi tiết'}</span>`;
    bd.prepend(w); $('[data-a="full"]', w).onclick = () => rsFull(d, B, nt); const x = $('[data-a="xl"]', w); x.onclick = () => rsXl(d, B, nt, x); }
  const cellH = v => { if (typeof v === 'number') return `<td class="num">${Math.abs(v) >= 1000 ? N(v) : nf1.format(v).replace(/[.,]0$/, '')}</td>`; const s = String(v == null ? '' : v);
    if (/^https?:\/\/\S+$/.test(s.trim().split(/\s+/)[0]) && s.trim().split(/\s+/).every(okUrl)) { const l = s.trim().split(/\s+/); return `<td class="src">` + l.map((u, i) => `<a href="${esc(u)}" target="_blank" rel="noopener">${l.length > 1 ? 'Nguồn ' + (i + 1) : 'Nguồn'}</a>`).join(' ') + `</td>`; }
    return `<td>${esc(s).replace(/\n/g, '<br>')}</td>`; };
  const RF = { d: null, B: '', nt: false, tab: 0, q: '' };
  function rsFull(d, B, nt) { RF.d = d; RF.B = B; RF.nt = !!nt; RF.tab = 0; RF.q = '';
    let el = $('#rsF'); if (!el) { el = document.createElement('div'); el.id = 'rsF'; el.className = 'rsf'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); document.body.appendChild(el); }
    const f = rsFileOf(d), it = rsItem(nt ? 'NT' : d.g, B);
    el.innerHTML = `<header><div class="t"><small>Phân tích chi tiết${!nt && d.gname ? ' · ' + esc(d.gname) : nt ? ' · Hồ sơ nhà thầu' : ''}</small><h2>${nt ? esc(B) : 'MANI so với ' + esc(B)}</h2><span>${d.at ? 'Cập nhật ' + esc(d.at) : ''}${it && it.nsrc ? ' · ' + N(it.nsrc) + ' nguồn' : ''}</span></div>
      <div class="bt"><button id="rsFx" class="pri">${f ? 'Tải file Excel' : 'Tải Excel'}</button><button id="rsFp">In hoặc lưu PDF</button><button id="rsFc">Đóng</button></div></header><nav id="rsFn" aria-label="Các bảng"></nav><main id="rsFm" class="rsb"></main>`;
    $('#rsFc').onclick = rsFullClose; $('#rsFp').onclick = () => window.print(); const x = $('#rsFx'); x.onclick = () => rsXl(d, B, nt, x);
    document.body.classList.add('rsfo'); el.scrollTop = 0; el.style.setProperty('--rsfh', $('header', el).offsetHeight + 'px'); NS.push({ k: 'rsf' }); try { history.pushState({ rsf: 1, kq: NS.length }, ''); } catch (e) { } rsFullPaint(); }
  function rsFullClose() { if (!document.body.classList.contains('rsfo')) return; if (history.state && history.state.rsf) { history.back(); return; } document.body.classList.remove('rsfo'); const el = $('#rsF'); if (el) el.innerHTML = ''; }
  window.addEventListener('popstate', () => { if (document.body.classList.contains('rsfo')) { document.body.classList.remove('rsfo'); const el = $('#rsF'); if (el) el.innerHTML = ''; } });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && document.body.classList.contains('rsfo') && !document.body.classList.contains('dro')) rsFullClose(); });
  function rsFullPaint() { const d = RF.d, S = rsSheetsOf(d, RF.B, RF.nt), nav = $('#rsFn'), m = $('#rsFm'); if (!nav || !m) return;
    nav.innerHTML = `<button data-i="0" aria-pressed="${RF.tab === 0}">Báo cáo</button>` + S.map((s, i) => `<button data-i="${i + 1}" aria-pressed="${RF.tab === i + 1}">${esc(s.name)}<small>${N(s.total || s.rows.length)}</small></button>`).join('');
    $$('button', nav).forEach(b => b.onclick = () => { RF.tab = +b.dataset.i; RF.q = ''; rsFullPaint(); $('#rsF').scrollTop = 0; });
    const cur = $('button[aria-pressed="true"]', nav); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    if (RF.tab === 0) { const h = RF.nt ? ntHtml(d) : rsHtml(d, RF.B); m.className = 'rsb rsfr';
      const secs = []; m.innerHTML = `<div class="rsfb">${h}</div>`; $$('.rss', m).forEach((s, i) => { s.id = 'rsS' + i; const t = $('h4', s); if (t) secs.push([s.id, t.childNodes[0] ? t.childNodes[0].textContent.trim() : '']); });
      if (secs.length > 3) { const ix = document.createElement('aside'); ix.className = 'rsfi'; ix.innerHTML = `<b>Trong báo cáo</b>` + secs.map(x => `<a data-s="${x[0]}">${esc(x[1])}</a>`).join('') + (S.length ? `<b>Bảng chi tiết</b>` + S.map((s, i) => `<a data-t="${i + 1}">${esc(s.name)}</a>`).join('') : ''); m.prepend(ix);
        $$('a[data-s]', ix).forEach(a => a.onclick = () => { const t = document.getElementById(a.dataset.s); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); }); $$('a[data-t]', ix).forEach(a => a.onclick = () => { RF.tab = +a.dataset.t; rsFullPaint(); $('#rsF').scrollTop = 0; }); }
      return; }
    const s = S[RF.tab - 1]; if (!s) { RF.tab = 0; return rsFullPaint(); } m.className = 'rsb rsft';
    const q = fo(RF.q).trim(), rows = q ? s.rows.filter(r => smOk(RF.q, r.join(' '))) : s.rows, more = (s.total || s.rows.length) > s.rows.length;
    m.innerHTML = `<div class="rsfh"><div><h3>${esc(s.title || s.name)}</h3>${s.note ? `<p>${esc(s.note)}</p>` : ''}</div><input id="rsFq" type="search" placeholder="Tìm trong bảng" value="${esc(RF.q)}" aria-label="Tìm trong bảng"></div>
      <div class="rsfc">${q ? N(rows.length) + ' trên ' : ''}${N(s.rows.length)} dòng${more ? ` · bảng trên app hiện ${N(s.rows.length)} dòng đầu, file Excel có đủ ${N(s.total)} dòng` : ''}</div>
      <div class="tw rsfw"><table><thead><tr>${s.head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.slice(0, 600).map(r => `<tr>${s.head.map((_, j) => cellH(r[j])).join('')}</tr>`).join('') || `<tr><td colspan="${s.head.length}" class="s2">Không có dòng nào khớp.</td></tr>`}</tbody></table></div>`;
    const i = $('#rsFq'); i.oninput = () => { RF.q = i.value; clearTimeout(RF.tm); RF.tm = setTimeout(() => { rsFullPaint(); const j = $('#rsFq'); if (j) { j.focus(); j.setSelectionRange(j.value.length, j.value.length); } }, 180); }; }
  function cpRender() { const g = g0(), pr = perRange(), all = RG.get(g.id) || [], a = all.filter(r => r.d > pr.lo && r.d <= pr.hi && (!ST.reg || r.reg === ST.reg)), T = tot(a, 'MANI', r => r.qy);
    TOP3 = agg(all, r => r.b, 'MANI', r => r.qy).filter(o => o.k !== 'MANI' && o.k !== 'Chưa rõ hãng').slice(0, 3).map(o => o.k);
    $('#bar').innerHTML = TT('Đối thủ') + prodBar() + `<div class="sp"></div><div class="ctl">Miền <div class="seg" id="sReg"></div></div>` + timeCtl(); prodBarWire(); timeWire();
    seg($('#sReg'), [['', 'Toàn quốc'], ['Miền Bắc', 'Bắc'], ['Miền Trung', 'Trung'], ['Miền Nam', 'Nam']], ST.reg, k => { ST.reg = k; render(); });
    const comp = agg(a, r => r.b, 'MANI', r => r.qy).filter(o => o.k !== 'MANI' && o.k !== 'Chưa rõ hãng'); if (!comp.some(o => o.k === CP.b)) CP.b = comp[0] ? comp[0].k : '';
    fltBar([], () => { });
    $('#main').className = 'main g2';
    $('#main').innerHTML = `<div class="colx"><div class="sec"><h2>Xếp hạng hãng<small>MANI và ${N(comp.length)} đối thủ trong kỳ</small></h2><div class="rk br" id="cpL"></div></div></div><div class="colx" id="cpR"></div>`;
    const mx = Math.max(1, ...comp.map(o => o.x));
    const rkL = agg(a, r => r.b, 'MANI', r => r.qy).filter(o => o.k !== 'Chưa rõ hãng'), rkT = rkL.slice(0, 16); if (!rkT.some(o => o.k === 'MANI')) { const mo = rkL.find(o => o.k === 'MANI'); if (mo) rkT.push(mo); }   /* MANI luôn có trong danh sách, tô vàng */
    const mxL = Math.max(mx, ...rkT.map(o => o.x));   /* 15/12/2026: thanh MANI tính trên cả MANI (trước chỉ đối thủ ⇒ MANI > 100%, tràn ngang trên điện thoại) */
    $('#cpL').innerHTML = `<div class="hd"><span>Hãng</span><span></span><span>Số lượng</span><span>Thị phần</span></div>` + rkT.map((o, i) => `<button aria-pressed="${CP.b === o.k}" data-k="${esc(o.k)}"${o.k === 'MANI' ? ' class="npp cpm" title="MANI. Bấm một hãng đối thủ để so sánh."' : ''} style="animation:up .3s both;animation-delay:${i * 25}ms"><span class="n"><i class="dot" style="background:${colB(o.k)};width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:11px;font-weight:700;font-style:normal">${esc(o.k.replace(/[^A-Za-zÀ-ỹ]/g, '').slice(0, 1).toUpperCase())}</i><span>${esc(o.k)}</span></span><span class="tr"><i style="width:${pct(o.x, mxL).toFixed(1)}%;background:${colB(o.k)}"></i></span><span class="v">${kq(o.x)}</span><span class="p">${P1(pct(o.x, T.x))}</span></button>`).join('');
    $$('#cpL button[data-k]').forEach(b => b.onclick = () => { if (b.dataset.k === 'MANI') return; const y = scrollY; CP.b = b.dataset.k; render(); jump($('#cpR'), y); });
    if (!CP.b) { $('#cpR').innerHTML = '<div class="note">Chưa có hãng đối thủ trong phạm vi đang chọn.</div>'; $('#foot').innerHTML = ''; return; }
    const B = CP.b, ar = a.filter(r => r.b === B), ma = a.filter(r => r.mani), t = tot(ar, B, r => r.qy), tm = tot(ma, 'MANI', r => r.qy);
    /* đối đầu theo địa bàn: so năm liền kề */
    const byHF = new Map(); for (const r of all) { if (r.b !== B && !r.mani) continue; const k = r.hi + '|' + Math.floor(r.d / 1e4); let o = byHF.get(k); if (!o) byHF.set(k, o = { m: 0, c: 0 }); if (r.mani) o.m += r.qy; else o.c += r.qy; }
    let both = 0, took = 0, lost = 0; const tookL = [], lostL = []; for (const [k, o] of byHF) { const [hi, fy] = k.split('|'), p = byHF.get(hi + '|' + (+fy - 1)); if (o.m && o.c) both++; if (p) { if (p.m && !p.c && o.c && !o.m) { took++; tookL.push({ hi: +hi, y: +fy }); } if (p.c && !p.m && o.m && !o.c) { lost++; lostL.push({ hi: +hi, y: +fy }); } } } CP.sw = { took: tookL, lost: lostL, B, all };
    const med = l => { const s = l.filter(r => r.p > 0).map(r => r.p).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
    const tyC = agg(ar, r => r.t, B, r => r.qy), tyAll = agg(a, r => r.t, 'MANI', r => r.qy), fys = []; for (let y = Math.floor(Math.min(...all.map(r => r.d)) / 1e4); y <= YNOW; y++) fys.push(y);
    const fyS = fys.map(y => { const rg = perRange('y:' + y), l = all.filter(r => r.d > rg.lo && r.d <= rg.hi && (!ST.reg || r.reg === ST.reg)), q = l.reduce((s, r) => s + r.qy, 0); return { y, c: pct(l.filter(r => r.b === B).reduce((s, r) => s + r.qy, 0), q), m: pct(l.filter(r => r.mani).reduce((s, r) => s + r.qy, 0), q) }; });
    const cmpT = tyC.find(o => ma.some(r => r.t === o.k) && !/^(Chưa rõ|Unknown)/.test(o.k)), pc = cmpT ? med(ar.filter(r => r.t === cmpT.k)) : 0, pm = cmpT ? med(ma.filter(r => r.t === cmpT.k)) : 0, pts = [];
    if (g.mmh) pts.push(`${esc(B)} chiếm <b>${P1(pct(t.x, T.x))}</b> dung lượng thị trường. MANI chiếm <b>${P1(pct(tm.x, T.x))}</b> trong cùng kỳ.`);
    if (g.mmh && pc && pm) pts.push(`Với loại ${esc(cmpT.k.replace(/\s*\(.*$/, ''))}, đơn giá trúng thường gặp của ${esc(B)} là <b>${PZ(pc)} ${CUR.unit()}</b>, của MANI là <b>${PZ(pm)} ${CUR.unit()}</b>: ${pc < pm * .9 ? 'thấp hơn MANI '+nf0.format((1 - pc / pm) * 100)+'%, đối thủ có lợi thế về giá' : pc > pm * 1.1 ? 'cao hơn MANI ' + nf0.format((pc / pm - 1) * 100) + '%, MANI có lợi thế về giá' : 'tương đương MANI'}.`);
    if (g.mmh) pts.push(`Tính theo từng năm: ${esc(B)} thay MANI tại ${took ? `<button class="swl" data-sw="took">${N(took)} bệnh viện</button>` : '<b>0</b> bệnh viện'}; MANI thay ${esc(B)} tại ${lost ? `<button class="swl" data-sw="lost">${N(lost)} bệnh viện</button>` : '<b>0</b> bệnh viện'}; cả hai cùng trúng ở cùng bệnh viện <b>${N(both)}</b> lượt.`);
    const open = tyC.filter(o => { const x = tyAll.find(z => z.k === o.k); return x && pct(x.mx, x.x) < 10 && o.x > t.x * .1; }); if (g.mmh && open[0]) pts.push(`Ở loại <b>${esc(open[0].k.replace(/\s*\(.*$/, ''))}</b>, ${esc(B)} bán nhiều trong khi thị phần MANI dưới 10%. Đây là khoảng trống cần xem lại mã hàng và giá.`);
    const wn = agg(ar, r => r.w, B, r => r.qy); if (wn[0]) pts.push(`Nhà thầu phân phối chính: <b>${ntA(wn[0].k)}</b> (${P1(pct(wn[0].x, t.x))} số lượng của hãng)${wn[1] && !/^(chưa rõ|unknown)/i.test(wn[1].k) ? ', ' + ntA(wn[1].k) : ''}.`);
    $('#cpR').innerHTML = `<div style="display:flex;align-items:center;gap:14px;flex-wrap:wrap"><span style="width:52px;height:52px;border-radius:50%;background:${colB(B)};color:#fff;display:grid;place-items:center;font-size:22px;font-weight:700">${esc(B.replace(/[^A-Za-zÀ-ỹ]/g, '').slice(0, 1).toUpperCase())}</span><div><div style="font-size:24px;font-weight:700;color:var(--ink);line-height:1.1">${esc(B)}</div><div style="font-size:13px;color:var(--muted)">${esc(g.name)} · ${esc(pr.name)} · ${ST.reg || 'Toàn quốc'}</div></div><span style="flex:1"></span><span style="font-size:12.5px;color:var(--muted);text-align:right" id="rsSt"></span><button class="open" id="rsGo">Cập nhật phân tích</button></div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:18px;border-top:1px solid var(--line);border-bottom:1px solid var(--line);padding:10px 0" class="hero">
        ${[['Thị phần', P1(pct(t.x, T.x))], ['Dung lượng', kq(t.x) + ' ' + g.unit], ['Bệnh viện mua', N(t.hs.size)], ['Gói trúng', N(t.ks.size)], ...(g.mmh ? [['Thay MANI tại', N(took)+' bệnh viện'], ['MANI giành lại', N(lost)+' bệnh viện']] : [])].map(([l, v]) => `<div><div class="lab">${l}</div><div class="big" style="font-size:26px">${v}</div></div>`).join('')}</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:22px;min-height:0">
        <div class="sec"><h2>Điểm chính</h2><ol class="pts">${pts.map((s, i) => `<li style="animation-delay:${i * 50}ms"><span>${s}</span></li>`).join('')}</ol></div>
        <div class="sec"><h2>Thị phần theo năm<small class="lgd"><span><i style="background:${colB(B)}"></i>${esc(B)}</span>${g.mmh ? '<span><i style="background:var(--mani)"></i>MANI</span>' : ''}</small></h2>${fyS.map(o => `<div style="display:grid;grid-template-columns:4em 1fr;gap:10px;align-items:center;padding:4px 0;font-size:13.5px"><b style="color:var(--ink)">${o.y}</b><div><div style="display:flex;align-items:center;gap:8px"><span class="ms" style="flex:1"><i style="width:${o.c.toFixed(1)}%;background:${colB(B)}"></i><i style="flex:1;background:none"></i></span><b style="width:3.6em;text-align:right;color:var(--ink)">${P1(o.c)}</b></div>${g.mmh ? `<div style="display:flex;align-items:center;gap:8px;margin-top:3px"><span class="ms" style="flex:1"><i style="width:${o.m.toFixed(1)}%;background:var(--mani)"></i><i style="flex:1;background:none"></i></span><b style="width:3.6em;text-align:right;color:var(--ink)">${P1(o.m)}</b></div>` : ''}</div></div>`).join('')}</div>
        <div class="sec"><h2>Theo loại sản phẩm<small>số lượng của hãng · thị phần MANI ở loại đó</small></h2><div class="rk">${tyC.slice(0, 5).map(o => { const x = tyAll.find(z => z.k === o.k) || { mx: 0, x: 1 }; return `<button style="grid-template-columns:minmax(0,1fr) 4.6em 60px 3.4em;cursor:default"><span class="n"><span>${esc(o.k)}</span></span><span class="v">${kq(o.x)}</span><span class="ms"><i style="width:${pct(x.mx, x.x).toFixed(1)}%;background:var(--mani)"></i><i class="o"></i></span><span class="p">${P1(pct(x.mx, x.x))}</span></button>`; }).join('')}</div></div>
        <div class="sec"><h2>Bệnh viện mua nhiều nhất của hãng</h2><div class="rk">${agg(ar, r => r.hn, B, r => r.qy).slice(0, 5).map(o => `<button style="grid-template-columns:minmax(0,1fr) 5em 3.4em" data-hd="${esc(o.k)}|${esc((ar.find(r => r.hn === o.k) || {}).prov || '')}" title="Xem hồ sơ bệnh viện"><span class="n"><span>${esc(o.k)}</span></span><span class="v">${kq(o.x)}</span><span class="p">${P1(pct(o.x, t.x))}</span></button>`).join('')}</div></div>
        <div class="sec" style="grid-column:1/-1"><h2>Phân tích chi tiết</h2><div id="rsProg"></div><div id="rsBody" class="rsb"></div></div>
      </div>`;
    rsPaint(g, B); rsLoad(false);
    $('#foot').innerHTML = `<span>Đang xem: <b>${N(ar.length)}</b> mặt hàng trúng thầu của ${esc(B)} · ${perTxt()}</span><button class="open" id="open">Xem danh sách hàng hóa trúng thầu</button><span class="nt">Nguồn: muasamcong, đến ${dmy(ANCHOR)}</span>`;
    $('#open').onclick = () => mkDrawer(ar, B + ' · ' + pr.name); }

  /* ═════════ khung ═════════ */
  const MODES = [['td', 'Cần follow'], ['mk', 'Thị trường'], ['map', 'Tender Map'], ['ct', 'Hợp đồng MANI'], ['tp', 'Tiến độ thầu'], ['cd', 'Địa bàn'], ['nt', 'Nhà thầu'], ['cp', 'Đối thủ'], ['tc', 'Thông số kỹ thuật']];
  /* đặc tính chính của từng trang (hiện dưới thanh trang khi bấm) + biểu tượng */
  const MINFO = { td: ['Bệnh viện công lập xếp theo thứ tự ưu tiên', 'Lý do và việc cần làm ở từng nơi', 'Sales nhập kỳ vọng tại chỗ'],
    mk: ['Dung lượng thị trường và thị phần MANI theo số lượng, giá trúng thầu hoặc giá MMH', 'Thị phần theo hãng và khoảng giá', 'Cơ cấu sản phẩm và bệnh viện tiềm năng'],
    map: ['Bệnh viện MANI đang cung cấp và cơ hội thầu', 'Giá trị hợp đồng hết hạn trong 12 tháng tới', 'Gói đang dự thầu và cập nhật của Sales'],
    ct: ['Hợp đồng MANI còn hiệu lực, theo giá trúng thầu và giá MMH', 'Doanh số MMH ước tính trong năm tài chính', 'Theo nhà phân phối và bệnh viện'],
    tp: ['Gói thầu theo từng bước: kế hoạch, mời thầu, mở thầu, kết quả', 'Gói cần xử lý', 'Hàng hóa mời thầu và nhà thầu tham dự'],
    cd: ['Xếp hạng bệnh viện', 'Hãng trúng qua các năm và bệnh viện chuyển sang hãng khác', 'Tiêu chí kỹ thuật của cấu hình trúng gần nhất'],
    nt: ['Xếp hạng nhà thầu theo giá trị trúng, số gói và hàng MANI', 'Địa bàn, gói thầu gần nhất và mặt hàng đã trúng', 'Nhà phân phối và đại lý của MMH được tô vàng'],
    cp: ['Hồ sơ từng hãng đối thủ', 'Thị phần, giá trúng và bệnh viện mua nhiều nhất', 'Phân tích chi tiết: báo cáo và Excel'],
    tc: ['So sánh thông số MANI với từng hãng trúng thầu', 'Đáp ứng, không đáp ứng hoặc không công bố', 'Chứng nhận và xuất xứ'] };
  const MICO = { td: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>', mk: '<path d="M4 19V9M10 19V5M16 19v-7M22 19H2"/>', map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>', ct: '<path d="M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6"/>',
    tp: '<path d="M4 6h4M4 12h9M4 18h14"/><circle cx="10" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="20" cy="18" r="2"/>', cd: '<path d="M4 21V8l8-5 8 5v13M9 21v-6h6v6M12 8v4M10 10h4"/>',
    nt: '<path d="M3 21v-2a5 5 0 0 1 5-5h4M9 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M16 15l2 2 4-4"/>', cp: '<path d="M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0z"/>', tc: '<path d="M4 6h16M4 12h16M4 18h16M9 4v4M15 10v4M7 16v4"/>' };
  /* trang Tender Map nhúng (giữ nguyên khi đổi trang ⇒ không tải lại) */
  let TMF = null;
  function tmFrame() { const w = $('#tmw'); if (!TMF) { TMF = document.createElement('iframe'); TMF.title = 'Tender Map'; TMF.addEventListener('load', () => { TMF.dataset.ok = 1; }); TMF.setAttribute('allow', 'clipboard-write; geolocation');
      const sp = (GR[GIX.get(ST.gl || ST.g)] || {}).sp; TMF.dataset.team = sp === 'rang' ? 'dent' : 'surg'; TMF.src = '../map/?embed=1&team=' + TMF.dataset.team + '&g=' + encodeURIComponent(ST.g) + (TMQ.h ? '#' + encodeURIComponent(TMQ.h) : ''); TMQ.h = ''; w.appendChild(TMF); }
    const fit = () => { const t = w.getBoundingClientRect().top + scrollY; TMF.style.height = Math.max(480, innerHeight - t) + 'px'; }; fit(); return TMF; }
  const TMQ = { h: '' };
  /* 22/12/2026 (người dùng): Tender Map dùng CÙNG thanh chọn sản phẩm với Thị trường sản phẩm ⇒ đổi nhóm ở đây, bản đồ tự lọc theo (postMessage {tm:'prod'});
     đổi chuyên khoa (nhãn khoa ⇄ nha khoa) ⇒ nạp lại khung với team tương ứng. */
  function tmTeam() { const g = GR[GIX.get(ST.g)] || ALLG.find(x => x.id === ST.g) || {}; return g.sp === 'rang' ? 'dent' : 'surg'; }
  function tmSync() { if (!TMF) return; const g = GR[GIX.get(ST.g)] || ALLG.find(x => x.id === ST.g) || {}, tm = tmTeam();
    if (TMF.dataset.team && TMF.dataset.team !== tm) { TMF.dataset.ok = ''; TMF.dataset.team = tm; TMF.src = '../map/?embed=1&team=' + tm + '&g=' + encodeURIComponent(ST.g) + '&gn=' + encodeURIComponent(g.name || ''); return; }
    TMF.dataset.team = tm; const send = () => { try { TMF.contentWindow.postMessage({ tm: 'prod', g: ST.g, name: g.name || '' }, location.origin); } catch (e) {} };
    if (TMF.dataset.ok) send(); else TMF.addEventListener('load', send, { once: true }); }
  /* mở 1 tỉnh / bệnh viện trên Tender Map (từ mọi trang của Tender Result) */
  /* (không còn nút nào gọi; giữ cho link cũ) */
  function tmOpen(prov, hosp) { if (MODE !== 'map') { nPush({ k: 'tab', m: MODE, y: scrollY }); MODE = 'map'; }
    const h = [prov || '', hosp || ''].filter(Boolean).join('/'); if (!TMF) TMQ.h = h; render(); scrollTo(0, 0);
    if (TMF && h) { const send = () => { try { TMF.contentWindow.postMessage({ tm: 'open', prov: prov || '', hosp: hosp || '' }, location.origin); } catch (e) { } };
      if (TMF.dataset.ok) send(); else TMF.addEventListener('load', send, { once: true }); } }
  /* 28/12/2026 (người dùng: link trong email thầu dẫn vào Tender Map của app Tender Result): kqtt/#tg=<số KHLCNT / TBMT>&p=<tỉnh>&h=<chủ đầu tư>&g=<mã nhóm hàng, cách dấu phẩy>&c=<ngày đóng thầu>&n=<tên gói>
     ⇒ mở trang Tender Map đúng chuyên khoa, tới bệnh viện đó và hộp "Cập nhật tham dự" (map/app.js ▸ FU.joinByName) */
  function tmJoin(hash) { const q = new URLSearchParams(String(hash || '').replace(/^#/, '')), no = String(q.get('tg') || '').toUpperCase(), h = q.get('h') || ''; if (!/^[A-Z]{2}\d{8,}$/.test(no) || !h) return false;
    const gs = String(q.get('g') || '').split(',').filter(x => /^[A-Z]{2}-[A-Z-]+$/.test(x)), nk = gs.length && gs.every(x => /^NK/.test(x)), sp = nk ? 'rang' : 'mat';
    const g = gs.find(x => GIX.has(x) && GR[GIX.get(x)].sp === sp) || (GR.find(x => x.sp === sp) || {}).id; if (g) { ST.g = g; ST.brand = ST.prov = ST.type = ST.hosp = ''; }
    if (MODE !== 'map') { nPush({ k: 'tab', m: MODE, y: scrollY }); MODE = 'map'; } render(); scrollTo(0, 0);
    const msg = { tm: 'join', no, hosp: h, prov: q.get('p') || '', kinds: gs, pkg: q.get('n') || '', close: /^\d{4}-\d\d-\d\d$/.test(q.get('c') || '') ? q.get('c') : '' };
    const send = () => { try { TMF.contentWindow.postMessage(msg, location.origin); } catch (e) { } };
    if (TMF) { if (TMF.dataset.ok) send(); else TMF.addEventListener('load', send, { once: true }); }
    try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) { }   /* tải lại trang không mở lại hộp */
    return true; }
  /* tên bệnh viện bấm được (Đối thủ, Nhà thầu…): mở hồ sơ ở tab Địa bàn (gói thông số); bệnh viện không có ở tab đó ⇒ bảng mọi gói thầu của địa bàn (không sang Tender Map) */
  function hdOpen(hn, prov) { if (document.body.classList.contains('dro')) drClose(true); if (window.KQ_TS && KQ_TS.openHosp) KQ_TS.openHosp(hn, prov); else hsDrawer(hiOf(hn, prov), hn, prov); }
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-hd]'); if (!a) return; e.preventDefault(); e.stopPropagation(); const [h, p] = a.dataset.hd.split('|'); hdOpen(h, p); }, true);
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-pvo]'); if (!a) return; e.preventDefault(); if (window.KQ_TS && KQ_TS.openProv) KQ_TS.openProv(a.dataset.pvo); });
  /* hồ sơ trên điện thoại nằm dưới danh sách ⇒ nhảy xuống + ghi lịch sử để nút Quay lại về đúng chỗ */
  function jump(el, y) { if (!el || innerWidth >= 1160) return; const t = NS[NS.length - 1]; if (t && t.k === 'prof' && t.m === MODE && !t.dead) t.y = y; else nPush({ k: 'prof', m: MODE, y }); el.scrollIntoView({ block: 'start' }); bkPaint(); }
  const PROF = () => $('#ntR') || $('#cpR') || $('#R'), LIST = () => $('#ntL') || $('#cpL') || $('#L');
  function toList() { const t = NS[NS.length - 1]; if (t && t.k === 'prof' && !t.dead) { history.back(); return; } const L = LIST(); if (!L) return; const s = $('[aria-pressed="true"]', L); (s || L).scrollIntoView({ block: s ? 'center' : 'start' }); }
  addEventListener('popstate', e => { if (NSD) { NSD--; return; } const to = e.state && e.state.kq != null ? +e.state.kq : (e.state && e.state.rsf ? NS.length : 0); if (to >= NS.length) return;
    let live = 0; while (NS.length > to) { const o = NS.pop(); if (o.dead) continue; live++;
      if (o.k === 'rp') { if (window.KQ_REP) KQ_REP.close(); } else if (o.k === 'dr') drClose0(); else if (o.k === 'prof') { if (o.m === MODE) scrollTo(0, o.y); } else if (o.k === 'tab') { MODE = o.m; hc.classList.remove('on'); render(); scrollTo(0, o.y); } else if (o.k === 'g') { ST.g = o.g; ST.brand = ST.prov = ST.type = ST.hosp = ''; render(); scrollTo(0, o.y); } }
    if (!live && NS.length) history.back(); bkPaint(); });
  const bkb = document.createElement('button'); bkb.id = 'bkf'; bkb.type = 'button'; bkb.textContent = '‹ Danh sách'; bkb.onclick = toList; document.body.appendChild(bkb);
  function bkPaint() { const P = innerWidth < 1160 && !document.body.classList.contains('dro') ? PROF() : null; bkb.classList.toggle('on', !!P && P.getBoundingClientRect().top < 70); }
  addEventListener('scroll', () => { if (!bkPaint.r) { bkPaint.r = 1; requestAnimationFrame(() => { bkPaint.r = 0; bkPaint(); }); } }, { passive: true });
  /* đổi đơn vị tiền / tỷ giá ⇒ vẽ lại trang đang xem + báo Tender Map (khung bên trong) */
  CUR.on(() => { render(); try { if (TMF) TMF.contentWindow.postMessage({ tm: 'cur' }, location.origin); } catch (e) { } });
  /* X: hàm dùng chung cho giao diện mới (moi/moi.js) — cùng một luật bước thầu, danh mục, nhà thầu với các trang này */
  window.KQ_UI = { tin: (g, n) => nwItems(g, shiftDays(TODAY, -n), TODAY).map(x => ({ ...x, seen: NW.seen.has(x.id) })), tinXem: ids => { nwMark(ids); nwPaint(); }, X: { buocOf, peOf, coPe: !!DT.pe, daDoc: p => RDS.has(p.ki) || iaRows(iaOf(p)).length > 0, today: TODAY, rs: (d, B, nt) => rsFull(d, B, nt), stageOf, sigOf, bids: k => BID.get(k) || [], pkGs, pkSib, pkOpen, pkName, iaRows: p => iaRows(iaOf(p)), dl: k => DL[k] || [], rowsOf: k => ROWK.get(k) || [], fo, smH, smT, smOkT, title, goodsOf: (rows, t) => mkDrawer(rows, t) }, data: () => DT, rows: () => R, pks: () => PK, hiOf, smOk, gset: g => { ST.g = g; ST.brand = ST.prov = ST.type = ST.hosp = ''; }, tmOpen: (p, h) => tmOpen(p, h), hsOpen: (hn, prov) => hsDrawer(hiOf(hn, prov), hn, prov), report: (hn, prov, btn) => { const i = hiOf(hn, prov); if (i < 0) hsDrawer(i, hn, prov); else repOpen(i, btn); }, hdOpen, nav: () => nPush({ k: 'tab', m: MODE, y: scrollY }), TT, timeCtl, jump: (el, y) => jump(el, y), toList: () => toList(), timeWire, perRange, perTxt, prodBar, prodBarWire, render: () => render(), mode: () => MODE, go: k => { MODE = k; render(); }, g: () => ST.g, durOf: k => { const m = /IB\d{8,}/i.exec(String(k || '')); return m ? DURK.get(m[0].toUpperCase()) || 0 : 0; },
    setG: g => { ST.g = g; ST.brand = ST.prov = ST.type = ST.hosp = ''; CP.b = ''; render(); } };
  let HM0 = '';
  function render() { if ((MODE === 'ct' || MODE === 'map') && !g0().all && !g0().mmh) ST.g = '*' + g0().sp;   /* nhóm liên quan (IOL…): MMH không có hàng ⇒ xem cả chuyên khoa */
    if (!String(ST.g).startsWith('*')) ST.gl = ST.g; else if (!ALLOK(MODE) || (MODE === 'map' && ST.g === '*')) { const A = ALLG.find(x => x.id === ST.g), l = GR[GIX.get(ST.gl)]; ST.g = l && (!A.sp || l.sp === A.sp) ? l.id : (GR.find(x => x.mmh && x.sp === A.sp) || GR[0]).id; ST.hold = A.id; ST.holdG = ST.g; }
    if (ST.hold && MODE !== HM0) { if (ST.g !== ST.holdG) ST.hold = ''; else if (ALLOK(MODE) && !(MODE === 'map' && ST.hold === '*')) { ST.g = ST.hold; ST.hold = ''; } } HM0 = MODE;
    $('#modes').innerHTML = MODES.map(([k, n]) => `<button role="tab" aria-selected="${k === MODE}" data-k="${k}" title="${esc(MINFO[k].join(' · '))}"><span class="ti"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${MICO[k]}</svg></span><span class="tn">${n}</span></button>`).join('');
    { const ti = $('#tinfo'), nm = (MODES.find(m => m[0] === MODE) || [])[1]; if (ti.dataset.k !== MODE) { ti.dataset.k = MODE; ti.classList.remove('in'); void ti.offsetWidth; ti.classList.add('in'); }
      ti.innerHTML = `<span class="tf">${MINFO[MODE].map((x, i) => `<span style="animation-delay:${i * 60}ms">${esc(x)}</span>`).join('')}</span>`; }
    document.body.classList.toggle('tmo', MODE === 'map'); document.body.classList.toggle('tdo', MODE === 'td'); $('#tmw').hidden = MODE !== 'map'; $$('#modes button').forEach(b => b.onclick = () => { if (b.dataset.k === MODE) return; nPush({ k: 'tab', m: MODE, y: scrollY }); MODE = b.dataset.k; hc.classList.remove('on'); render(); scrollTo(0, 0); });
    { const nav = $('#modes'), ab = $('#modes button[aria-selected="true"]'); if (nav && ab && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = Math.max(0, ab.offsetLeft - nav.offsetLeft - (nav.clientWidth - ab.offsetWidth) / 2); }
    $('#upd').textContent = 'Dữ liệu đến ' + dmy(ANCHOR); hc.classList.remove('on'); nwPaint();
    document.body.classList.remove('hasselb'); const sb0 = $('#selb'); if (sb0) sb0.classList.remove('on');
    if (MODE === 'map') { $('#bar').innerHTML = prodBar(); prodBarWire(); tmFrame(); tmSync(); $('#upd').textContent = 'Dữ liệu đến ' + dmy(ANCHOR); bkPaint(); return; }
    ({ mk: mkRender, ct: ctRender, tp: tpRender, cp: cpRender, nt: ntRender, td: () => window.KQ_TD.render(), tc: () => window.KQ_TS.render('tc'), cd: () => window.KQ_TS.render('cd') })[MODE](); timeWire(); bkPaint(); }
  /* 14/12/2026 — tab Nhà thầu: các thanh (chuyên khoa · nhóm SP · hãng · địa bàn) và "Gói gần đây" bấm được */
  const NBR = []; document.addEventListener('click', e => { const t = e.target.closest && e.target.closest('[data-nbi],[data-nbp]'); if (!t) return;
    if (t.dataset.nbi != null) { const x = NBR[+t.dataset.nbi]; if (x) mkDrawer(x.rows, x.t); } else { const p = PK[+t.dataset.nbp]; if (p) { p.stg = stageOf(p) || (p.st === 2 ? 'kq' : p.st === 0 ? 'kh' : p.close && p.close < TODAY ? 'mo' : 'tb'); pkDrawer(p); } } });
  /* 14/12/2026 — "hãng nào thay hãng nào" bấm được: từng địa bàn · năm trước → năm sau · gói · nhà thầu tham dự + lý do (khi đủ dữ liệu) */
  function swDrawer(kind) { const S = CP.sw; if (!S) return; const L = S[kind] || [], B = S.B, from = kind === 'took' ? 'MANI' : B, to = kind === 'took' ? B : 'MANI';
    const yOf = r => Math.floor(r.d / 1e4), blk = L.map(({ hi, y }) => { const rows = S.all.filter(r => r.hi === hi && (r.b === B || r.mani) && (yOf(r) === y || yOf(r) === y - 1)), H = DT.hosps[hi];
      const q0 = rows.filter(r => yOf(r) === y - 1).reduce((s, r) => s + r.qy, 0), q1 = rows.filter(r => yOf(r) === y).reduce((s, r) => s + r.qy, 0);
      const pk = [...new Set(rows.map(r => r.ki))].map(ki => ({ ki, l: rows.filter(r => r.ki === ki) })).sort((a, b) => b.l[0].d - a.l[0].d);
      const why = []; for (const p of pk.filter(p => yOf(p.l[0]) === y)) { const bs = (BID.get(p.ki) || []).slice().sort((a, b) => a.p - b.p);
        if (!bs.length) { why.push('Gói ' + esc(DT.pkgs[p.ki] || '') + ': chưa có danh sách nhà thầu tham dự.'); continue; }
        const win = bs.find(b => b.won), nppL = bs.filter(b => b.wn && !b.won);
        if (to !== 'MANI' && nppL.length) { const b = nppL[0]; why.push(`Gói ${esc(DT.pkgs[p.ki] || '')}: nhà phân phối của MMH ${esc(b.w)} có tham dự nhưng không trúng${win && b.p && win.p ? ` với giá ${b.p > win.p ? 'cao hơn' : 'thấp hơn'} nhà thầu trúng ${nf0.format(Math.abs(b.p / win.p - 1) * 100)}%${b.p < win.p ? ' (trượt vì lý do khác giá: kỹ thuật hoặc hồ sơ)' : ''}` : ''}.`); }
        else if (to !== 'MANI') why.push(`Gói ${esc(DT.pkgs[p.ki] || '')}: không có nhà phân phối hoặc đại lý của MMH tham dự (${bs.length} nhà thầu tham dự).`);
        else if (win) why.push(`Gói ${esc(DT.pkgs[p.ki] || '')}: ${esc(win.w)} trúng${bs.length > 1 ? `, giá thấp thứ ${bs.findIndex(b => b === win) + 1}/${bs.length}` : ' (nhà thầu duy nhất)'}.`); }
      return `<div class="swb"><div class="swh"><b>${esc(title(H[0]))}</b><span>${esc(DT.provs[H[1]] || '')}</span><span class="chs${from === 'MANI' ? ' m' : ''}">${esc(from)} <small>${y - 1} · ${N(q0)}</small></span><i class="cha">→</i><span class="chs${to === 'MANI' ? ' m' : ''}">${esc(to)} <small>${y} · ${N(q1)}</small></span></div>
        ${why.length ? `<ul class="chw">${why.map(x => `<li>${x}</li>`).join('')}</ul>` : ''}
        <table><thead><tr><th>Ngày</th><th>Gói thầu</th><th>Mặt hàng</th><th>Hãng</th><th class="r">Số lượng</th><th class="r">Đơn giá (${CUR.su()})</th><th>Nhà thầu trúng</th></tr></thead><tbody>${pk.flatMap(p => p.l.slice(0, 6).map((r, i) => `<tr><td>${i ? '' : dmy(r.d)}</td><td>${i ? '' : esc(r.k || '')}</td><td>${esc(cap(r.nm))}</td><td style="${r.mani ? 'color:var(--mani);font-weight:700' : ''}">${esc(r.b)}</td><td class="r">${N(r.q)}</td><td class="r">${r.p ? PZ(r.p) : ''}</td><td>${esc(r.w)}</td></tr>`)).join('')}</tbody></table></div>`; });
    drawer(`${from} → ${to}`, `${N(L.length)} bệnh viện · ${esc(B)} và MANI theo từng năm`, '', blk.join('') || '<p class="s2">Không có bệnh viện nào.</p>'); }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sw]'); if (b) { e.preventDefault(); swDrawer(b.dataset.sw); } });
  /* ═════════ THÔNG TIN MỚI (14/12/2026, người dùng yêu cầu): dòng chữ chạy chậm theo trang + nhóm SP đang xem · nút Thông báo (trang nổi, nền mờ) · nút Làm mới ═════════
     Nguồn: KQTT mới (gói có kết quả mới vào dữ liệu — máy nhớ gói đã thấy ở IndexedDB, chưa từng thấy ⇒ ngày đầu thấy; lần đầu dùng ngày phê duyệt) · gói mời thầu / kế hoạch mới (DT.packs)
     · nghiên cứu đối thủ (mcList) · KQTT theo từ khoá (tender-info wNews). */
  const NW = { first: new Map(), kw: null, open: false, kind: '', scope: 'g', lo: 0, hi: 0, seen: new Set(JSON.parse(localStorage.getItem('kq_nw_seen') || '[]')) };
  const NWK = { kq: 'Kết quả thầu mới', pk: 'Gói thầu mới', sa: 'Sales cập nhật gói thầu', vs: 'Thăm bệnh viện', rs: 'Phân tích đối thủ', kw: 'Kết quả thầu theo từ khóa' };
  const NWP = { mk: ['kq', 'sa', 'kw', 'vs', 'rs', 'pk'], ct: ['kq', 'sa', 'vs', 'kw', 'rs', 'pk'], tp: ['pk', 'sa', 'kq', 'vs', 'kw', 'rs'], cd: ['kq', 'sa', 'vs', 'pk', 'kw', 'rs'], nt: ['kq', 'rs', 'sa', 'kw', 'pk', 'vs'], cp: ['rs', 'kq', 'sa', 'kw', 'pk', 'vs'], tc: ['rs', 'kq', 'kw', 'sa', 'pk', 'vs'], map: ['sa', 'vs', 'pk', 'kq', 'kw', 'rs'] };
  /* Sales cập nhật thầu + đi địa bàn: team surg (Nhãn + Ngoại khoa) · dent (Nha khoa); nhóm SP của dòng theo loại hàng / Product group */
  const CRMD = { surg: { fu: null, vs: null }, dent: { fu: null, vs: null } };
  const FUK = { dao: 'MK-DAO', chi: 'MK-CHI', ghim: 'NG-MANIPLER', hook: 'MK-MOC-BE', forcep: 'MK-KEP', diaburs: 'NK-MUI-KHOAN', carbide: 'NK-MUI-KHOAN', handfile: 'NK-TRAM-TAY', jizai: 'NK-TRAM-MAY', rotary: 'NK-TRAM-MAY', suture: 'NK-CHI', composite: 'NK-COMPOSITE', bond: 'NK-KEO-DAN', bleach: 'NK-TAY-TRANG' };
  const PGRX = [[/manipler|ghim|staple/, 'NG-MANIPLER'], [/forcep|kim vi phau|\bkim\b/, 'MK-KEP'], [/hook|moc/, 'MK-MOC-BE'], [/knife|\bdao\b|mst|msl|mvr|mcu/, 'MK-DAO'], [/eyeless|kim khau/, 'NG-KIM'],
    [/jizai|rotary|niti|tram may/, 'NK-TRAM-MAY'], [/hand ?file|k-?file|h-?file|tram tay|reamer/, 'NK-TRAM-TAY'], [/dia|bur|mui khoan|carbide|ipr/, 'NK-MUI-KHOAN'], [/composite/, 'NK-COMPOSITE'], [/bond|keo dan/, 'NK-KEO-DAN'], [/bleach|tay trang/, 'NK-TAY-TRANG'], [/suture|chi khau|\bchi\b/, '*CHI']];
  const teamsOf = sp => sp === 'rang' ? ['dent'] : sp ? ['surg'] : ['surg', 'dent'];
  function pgOf(t, team) { const f = fo(t); if (!f) return []; const out = []; for (const [rx, g] of PGRX) if (rx.test(f)) out.push(g === '*CHI' ? (team === 'dent' ? 'NK-CHI' : 'MK-CHI') : g); return out; }
  const relG = (gs, gid, g) => g.all || !gs.length || gs.includes(gid);
  async function crmLoad() { const lo = shiftDays(TODAY, -60), iso = d => toIso(d);
    for (const t of ['surg', 'dent']) {
      try { const r = await window.KQ_CRM(t, 'fuList'); if (r && r.ok && Array.isArray(r.rows)) CRMD[t].fu = r.rows; } catch (e) { }
      try { const r = await window.KQ_CRM(t, 'visitFeed', { from: iso(lo), to: iso(TODAY), pic: '' }); if (r && r.ok && Array.isArray(r.rows)) CRMD[t].vs = r.rows; } catch (e) { } }
    nwPaint(); if (NW.open) nwRender(); }
  function crmItems(gid, g, lo, hi, out) { const sp = spOfG(g);
    for (const t of teamsOf(sp)) { const D = CRMD[t];
      for (const r of D.fu || []) { const d = isoN(r[0]); if (d < lo || d > hi || /^hệ thống/i.test(String(r[21] || '')) || /^hệ thống$/i.test(String(r[3] || ''))) continue;
        let it = []; try { it = JSON.parse(r[19] || '[]'); } catch (e) { } const gs = [...new Set((Array.isArray(it) ? it : []).map(x => FUK[x.kind || x.g] || '').filter(Boolean))];
        if (sp === 'mat' && gs.length && !gs.some(x => x.startsWith('MK'))) continue; if (sp === 'ngoai' && gs.length && !gs.some(x => x.startsWith('NG'))) continue; if (!relG(gs, gid, g)) continue;
        const note = String(r[18] || '').replace(/\s+/g, ' ').trim();
        out.push({ k: 'sa', id: 'sa' + r[1] + '_' + r[2], d, txt: `${r[3]} cập nhật ${title(r[6])}: ${r[16] || 'giai đoạn ' + r[15]}`, sub: (note ? note.slice(0, 110) + (note.length > 110 ? '…' : '') : r[7]) + (r[17] ? ' · mốc ' + dmy(isoN(r[17])) : ''), hot: [5, 7].includes(+r[15]),
          go: () => { nwClose(); hsDrawer(hiOf(r[6], r[7]), r[6], r[7]); } }); }
      const day = new Map();
      for (const v of D.vs || []) { const d = isoN(v.start); if (d < lo || d > hi || !/^complete/i.test(String(v.status || '')) || /tbd/i.test(String(v.account || ''))) continue;
        const gs = pgOf(v.product, t); if (!relG(gs, gid, g)) continue; const k = d + '|' + v.pic; let o = day.get(k); if (!o) day.set(k, o = { d, pic: v.pic, l: [] }); o.l.push(v); }
      for (const o of day.values()) { const acc = [...new Set(o.l.map(v => title(v.accName || v.account)))];
        out.push({ k: 'vs', id: 'vs' + t + o.d + o.pic, d: o.d, txt: `${o.pic} thăm bệnh viện · ${N(o.l.length)} lượt`, sub: acc.slice(0, 3).join(', ') + (acc.length > 3 ? ' và '+(acc.length - 3)+' cơ sở khác' : ''),
          go: () => { nwClose(); drawer('Thăm bệnh viện · '+o.pic, dmy(o.d) + ' · ' + N(o.l.length) + ' lượt', '', `<table><thead><tr><th>Khách hàng</th><th>Hoạt động</th><th>Kết quả</th><th>Phản hồi</th></tr></thead><tbody>` + o.l.map(v => `<tr><td>${esc(title(v.accName || v.account))}<div class="s2">${esc(v.accProv || '')}</div></td><td>${esc(v.typeAction || '')}<div class="s2">${esc(v.product || '')}</div></td><td style="white-space:pre-line">${esc(String(v.result || '').slice(0, 600))}</td><td>${esc(v.feedback || '')}</td></tr>`).join('') + `</tbody></table>`); } }); } } }
  const isoN = s => { const m = /(\d{4})-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? +(m[1] + m[2] + m[3]) : 0; };
  const nwH = s => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  async function nwSeed() { const I = window.KQ_IDB; if (!I) return; try { const o = await I.get('nwseen'), hs = DT.pkgs.map(nwH);
      if (!o || !o.ks) { await I.put('nwseen', { ks: hs, f: {} }); return; }
      const ks = new Set(o.ks), f = o.f || {}; let add = 0; hs.forEach(h => { if (!ks.has(h)) { ks.add(h); f[h] = TODAY; add++; } });
      for (const h in f) { if (f[h] < shiftDays(TODAY, -120)) delete f[h]; } if (add) await I.put('nwseen', { ks: [...ks], f });
      for (const h in f) NW.first.set(h, f[h]); } catch (e) { } nwPaint(); }
  const spOfG = g => g.sp || '';
  /* tin của 1 nhóm (g = nhóm đang xem; '*' = mọi nhóm MMH) trong khoảng [lo, hi] */
  function nwItems(gid, lo, hi) { const g = ALLG.find(x => x.id === gid) || GR[GIX.get(gid)] || ALLG[2], sp = spOfG(g), out = [];
    const rows = gid === '*' ? RG.get('*') : RG.get(gid) || [], byK = new Map();
    for (const r of rows) { let l = byK.get(r.ki); if (!l) byK.set(r.ki, l = []); l.push(r); }
    for (const [ki, l] of byK) { const f = NW.first.get(nwH(DT.pkgs[ki])), d0 = Math.max(...l.map(r => r.d)), d = f || d0; if (d < lo || d > hi) continue;
      const r = l[0], mani = l.some(x => x.mani), gs = [...new Set(l.map(x => GR[x.gi].short))].slice(0, 2).join(', '), w = [...new Set(l.map(x => x.w))];
      out.push({ k: 'kq', id: 'kq' + ki, d, txt: `${r.hn} · ${N(l.length)} mặt hàng ${gs}`, sub: (w.length ? 'Nhà thầu trúng: ' + w.slice(0, 2).join(', ') : mani ? 'MANI trúng' : '') + (f ? ' · mới vào dữ liệu' : ' · phê duyệt ' + dmy(d0)), hot: mani, go: () => mkDrawer(l, r.hn + ' · ' + (r.k || '')) }); }
    for (const p of PK) { if (p.st === 2 || !p.d || p.d < lo || p.d > hi || p.cat !== 0) continue; if (sp && !(p.sp & SPBIT[sp])) continue;
      const L = DL[p.ki], hit = L && !g.all ? L.filter(x => x[0] === gid) : null; if (L && hit && !hit.length) continue;   // HSMT đã đọc mà không có dòng của nhóm ⇒ bỏ
      const io = iaOf(p), iaG = io ? iaGroups(io) : null;   // 14/12/2026: danh mục đầy đủ đã dựng ⇒ chỉ giữ gói có dòng thuộc nhóm đang xem
      if (iaG && (gid === '*' ? !iaG.size : g.mmh ? !iaG.has(gid) : g.all ? ![...iaG].some(x => !sp || ((GR[GIX.get(x)] || {}).sp === sp)) : false)) continue;
      const iaHit = iaG ? iaRows(io).find(x => x[6] && (gid === '*' || g.all || x[6] === gid)) : null;
      out.push({ k: 'pk', id: 'pk' + p.ki, d: p.d, txt: `${p.st === 0 ? 'Kế hoạch thầu' : 'Mời thầu'} · ${p.hn}`, sub: (hit && hit.length ? 'Hồ sơ mời thầu có: '+cap(hit[0][2])+(hit.length > 1 ? ' và ' + (hit.length - 1) + ' dòng khác' : '')+' · ' : iaHit ? 'Danh mục có: ' + cap(iaHit[0]) + ' · ' : !iaG && !L ? 'Chưa rõ danh mục · ' : '') + pkName(p) + (p.st === 1 && p.close ? ' · đóng thầu ' + dmy(p.close) : ''), hot: !!(hit && hit.length) || !!iaHit || (p.st === 1 && p.close >= TODAY),
        go: () => { p.stg = stageOf(p) || (p.st === 0 ? 'kh' : 'tb'); pkDrawer(p); } }); }
    for (const it of RS.items || []) { const d = isoN(it.doneAt); const run = it.st === 'Chờ' || it.st === 'Đang chạy'; if (!run && (it.st !== 'Xong' || d < lo || d > hi)) continue;
      const nt = it.g === 'NT'; if (gid !== '*' && !nt && it.g !== gid && !(g.all && (!sp || it.sp === sp))) continue; if (nt && gid !== '*' && MODE !== 'nt') continue;
      out.push({ k: 'rs', id: 'rs' + it.g + it.brand + (it.doneAt || ''), d: run ? TODAY : d, txt: run ? `Đang phân tích ${it.brand}${it.pct ? ' · ' + N(it.pct) + '%' : ''}` : `Cập nhật phân tích về ${it.brand}`, sub: nt ? 'Hồ sơ nhà thầu' : (it.gname || ''), hot: !run,
        go: () => { nwClose(); if (nt) { MODE = 'nt'; render(); ntOpen(it.brand); } else { ST.g = it.g; ST.brand = ST.prov = ST.type = ST.hosp = ''; CP.b = it.brand; MODE = 'cp'; render(); } } }); }
    for (const x of (NW.kw && NW.kw.runs) || []) { const d = isoN(x[0]); if (d < lo || d > hi) continue; const gs = x[5] || [];
      if (gid !== '*' && !gs.includes(gid) && !(g.all ? (!sp || gs.some(c => c.startsWith({ mat: 'MK', rang: 'NK', ngoai: 'NG' }[sp]))) : gs.some(c => c === (sp === 'mat' ? 'MK-ALL' : sp === 'rang' ? 'NK-ALL' : '')))) continue;
      out.push({ k: 'kw', id: 'kw' + x[0], d, txt: `Cập nhật kết quả thầu theo từ khóa từ ${dmy(isoN(x[2]))} đến ${dmy(isoN(x[3]))}`, sub: `${N(x[1])} từ khóa · ${N(x[4])} dòng mới`, hot: x[4] > 0,
        go: () => { nwOpen('kw'); } }); }
    crmItems(gid, g, lo, hi, out);
    return out.sort((a, b) => b.d - a.d); }
  /* dòng chữ chạy: 14 ngày gần nhất, ưu tiên loại tin theo trang đang xem */
  function nwPaint() { const el = $('#tkrIn'); if (!el || !R.length) return; const lo = shiftDays(TODAY, -14), all = nwItems(ST.g, lo, TODAY), pri = NWP[MODE] || NWP.mk, cap0 = [6, 4, 3, 3, 3, 3];
    let L = []; pri.forEach((k, i) => { L = L.concat(all.filter(x => x.k === k).slice(0, cap0[i])); });
    const gname = (ALLG.find(x => x.id === ST.g) || GR[GIX.get(ST.g)] || {}).short || '';
    if (!L.length) L = [{ k: '', id: '', txt: `Chưa có thông tin mới trong 14 ngày qua · ${gname}`, sub: '' }];
    const sig = MODE + '|' + ST.g + '|' + L.map(x => x.id).join(','); NW.tk = L;
    if (el.dataset.sig !== sig) { el.dataset.sig = sig;
      const one = L.map((x, i) => `<button type="button" class="tki${x.hot ? ' hot' : ''}" data-i="${i}">${x.k ? `<i class="tk-${x.k}">${NWK[x.k]}</i>` : ''}<b>${esc(x.txt)}</b>${x.sub ? `<span>${esc(x.sub)}</span>` : ''}</button>`).join('<em>·</em>');
      el.innerHTML = `<div class="tkr-r">${one}<em>·</em></div><div class="tkr-r" aria-hidden="true">${one}<em>·</em></div>`;
      $$('.tki', el).forEach(b => b.onclick = () => { const x = NW.tk[+b.dataset.i]; if (x && x.go) x.go(); else nwOpen(); });
      requestAnimationFrame(() => { const w = el.firstElementChild ? el.firstElementChild.offsetWidth : 0; el.style.setProperty('--tkd', Math.max(30, Math.round(w / 32)) + 's'); }); }
    const nb = $('#ntfN'); if (nb) { const n = nwItems(ST.g, shiftDays(TODAY, -14), TODAY).filter(x => x.k && !NW.seen.has(x.id)).length; nb.textContent = n > 99 ? '99+' : n; nb.hidden = !n; } if (window.MOI && MOI.tin) MOI.tin(); }
  /* trang Thông báo: từ ngày … đến ngày …, nhóm đang xem / mọi nhóm, lọc theo loại */
  function nwOpen(kind) { NW.kind = kind || ''; if (!NW.lo) { const last = +(localStorage.getItem('kq_nw_at') || 0); NW.lo = last && last >= shiftDays(TODAY, -60) ? shiftDays(last, -1) : shiftDays(TODAY, -14); NW.hi = TODAY; }
    let m = $('#nwM'); if (!m) { m = document.createElement('div'); m.id = 'nwM'; m.className = 'nwm'; document.body.appendChild(m); m.onclick = e => { if (e.target === m) nwClose(); }; }
    if (!NW.open) { NW.open = true; history.pushState({ kq: NS.length, nw: 1 }, ''); NS.push({ k: 'nw' }); } document.body.classList.add('nwo'); nwRender(); }
  function nwClose() { if (!NW.open) return; NW.open = false; document.body.classList.remove('nwo'); const m = $('#nwM'); if (m) m.remove();
    const t = NS[NS.length - 1]; if (t && t.k === 'nw') { t.dead = true; } localStorage.setItem('kq_nw_at', String(TODAY)); nwPaint(); }
  const toIso = d => String(d).replace(/(\d{4})(\d\d)(\d\d)/, '$1-$2-$3');
  function nwRender() { const m = $('#nwM'); if (!m) return; const gid = NW.scope === 'g' ? ST.g : '*', gname = (ALLG.find(x => x.id === ST.g) || GR[GIX.get(ST.g)] || {}).name || '';
    const all = nwItems(gid, NW.lo, NW.hi), L = NW.kind ? all.filter(x => x.k === NW.kind) : all, cnt = k => all.filter(x => x.k === k).length;
    const byD = new Map(); L.forEach(x => { let l = byD.get(x.d); if (!l) byD.set(x.d, l = []); l.push(x); });
    const wd = d => ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][ymd2date(d).getDay()];
    const kwL = NW.kind === 'kw' && NW.kw && NW.kw.items ? NW.kw.items.filter(x => { const d = isoN(x[0]); return d >= NW.lo && d <= NW.hi; }) : [];
    m.innerHTML = `<div class="nwp" role="dialog" aria-modal="true" aria-label="Thông báo cập nhật"><header><div><h2>Thông báo cập nhật</h2><span>Từ ${dmy(NW.lo)} đến ${dmy(NW.hi)} · ${esc(NW.scope === 'g' ? gname : 'Tất cả sản phẩm')}</span></div><button class="x" id="nwX" aria-label="Đóng">×</button></header>
      <div class="nwf"><label>Từ ngày <input type="date" id="nwLo" value="${toIso(NW.lo)}"></label><label>Đến ngày <input type="date" id="nwHi" value="${toIso(NW.hi)}"></label>
        <span class="nwq"><button data-q="7">7 ngày</button><button data-q="30">30 ngày</button><button data-q="90">90 ngày</button></span>
        <span class="nws"><button aria-pressed="${NW.scope === 'g'}" data-s="g">${esc(gname)}</button><button aria-pressed="${NW.scope !== 'g'}" data-s="*">Tất cả sản phẩm</button></span></div>
      <div class="nwk"><button aria-pressed="${!NW.kind}" data-k="">Tất cả <b>${N(all.length)}</b></button>${Object.keys(NWK).map(k => `<button aria-pressed="${NW.kind === k}" data-k="${k}"><i class="tk-${k}"></i>${NWK[k]} <b>${N(cnt(k))}</b></button>`).join('')}</div>
      <div class="nwl">${L.length ? [...byD].map(([d, l]) => `<h4>${wd(d)} ${dmy(d)}</h4>` + l.map(x => `<button class="nwi${NW.seen.has(x.id) ? '' : ' un'}" data-id="${esc(x.id)}"><i class="tk-${x.k}">${NWK[x.k]}</i><span><b>${esc(x.txt)}</b>${x.sub ? `<em>${esc(x.sub)}</em>` : ''}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8"/></svg></button>`).join('')).join('')
        : `<p class="nwe">Không có thông tin mới trong khoảng này.</p>`}
        ${kwL.length ? `<h4>Từng lượt tải theo từ khóa</h4><div class="tw"><table><thead><tr><th>Thời gian</th><th>Từ khóa</th><th>Từ ngày</th><th>Đến ngày</th><th class="r">Dòng mới</th></tr></thead><tbody>${kwL.slice(0, 200).map(x => `<tr><td>${esc(x[0].slice(0, 16))}</td><td>${esc(x[1])}</td><td>${dmy(isoN(x[2]))}</td><td>${dmy(isoN(x[3]))}</td><td class="r">${N(x[4])}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>
      <footer>Dữ liệu kết quả thầu cập nhật đến ${dmy(ANCHOR)}${NW.kw && NW.kw.oldest ? ` · Kết quả thầu theo từ khóa: mọi từ khóa đã có dữ liệu tới ít nhất ${dmy(isoN(NW.kw.oldest))}` : ''}</footer></div>`;
    $('#nwX').onclick = () => { if (history.state && history.state.nw) history.back(); else nwClose(); };
    const setR = () => { const a = isoN($('#nwLo').value), b = isoN($('#nwHi').value); if (a && b) { NW.lo = Math.min(a, b); NW.hi = Math.max(a, b); nwRender(); } };
    $('#nwLo').onchange = setR; $('#nwHi').onchange = setR;
    $$('.nwq button', m).forEach(b => b.onclick = () => { NW.lo = shiftDays(TODAY, -+b.dataset.q); NW.hi = TODAY; nwRender(); });
    $$('.nws button', m).forEach(b => b.onclick = () => { NW.scope = b.dataset.s; nwRender(); });
    $$('.nwk button', m).forEach(b => b.onclick = () => { NW.kind = b.dataset.k; nwRender(); });
    $$('.nwi', m).forEach(b => b.onclick = () => { const x = L.find(y => y.id === b.dataset.id); if (!x) return; nwMark([x.id]); if (x.k === 'kw') return; nwClose(); setTimeout(() => x.go(), 30); });
    nwMark(all.map(x => x.id)); }
  function nwMark(ids) { ids.forEach(i => NW.seen.add(i)); try { localStorage.setItem('kq_nw_seen', JSON.stringify([...NW.seen].slice(-1500))); } catch (e) { } }
  addEventListener('popstate', () => { if (NW.open && !(history.state && history.state.nw)) { NW.open = false; document.body.classList.remove('nwo'); const m = $('#nwM'); if (m) m.remove(); localStorage.setItem('kq_nw_at', String(TODAY)); nwPaint(); } });
  addEventListener('keydown', e => { if (e.key === 'Escape' && NW.open) { if (history.state && history.state.nw) history.back(); else nwClose(); } });
  /* Làm mới: kiểm bản app + dữ liệu mới, rồi tải lại trang (máy cài app cũng nhận bản mới) */
  const curV = (() => { const s = [...document.scripts].map(x => x.src).find(u => /app(\.en)?\.js\?v=/.test(u)); return s ? s.split('v=')[1] : ''; })();
  async function nwCheck() { const b = $('#rfB'); if (!b) return; let app = false, data = false;
    try { const t = await (await fetch('index.html', { cache: 'no-store' })).text(), m = /app(?:\.en)?\.js\?v=([\w.]+)/.exec(t); app = !!(m && curV && m[1] !== curV); } catch (e) { }
    try { data = await window.KQ_DATA_CHECK(); } catch (e) { }
    if (app || data) { b.classList.add('new'); b.title = app ? 'Có phiên bản ứng dụng mới. Bấm để làm mới.' : 'Có dữ liệu mới. Bấm để làm mới.'; if (window.MOI && MOI.tin) MOI.tin(); } }
  async function nwRefresh() { const b = $('#rfB'); if (b.classList.contains('spin')) return; b.classList.add('spin'); b.title = 'Đang làm mới…';
    const tm = new Promise(r => setTimeout(r, 9000));
    await Promise.race([tm, (async () => { try { const g = await navigator.serviceWorker.getRegistration(); if (g) await g.update(); } catch (e) { } try { await window.KQ_DATA_CHECK(); } catch (e) { } })()]);
    location.reload(); }
  { const b = $('#ntfB'), r = $('#rfB'); if (b) b.onclick = () => nwOpen(); if (r) r.onclick = nwRefresh; }
  nwSeed(); rsLoad(); setTimeout(crmLoad, 2500); setInterval(crmLoad, 10 * 60000); window.KQ_NEWS().then(d => { if (d && d.ok) { NW.kw = d; nwPaint(); if (NW.open) nwRender(); } }, () => { });
  /* 23/12/2026: máy chủ đẩy dữ liệu nhiều lần mỗi ngày ⇒ hỏi 4 phút / lần khi đang mở + ngay khi quay lại app (tối thiểu cách 2 phút) */
  let ckAt = Date.now(); const ckGo = () => { if (document.hidden || Date.now() - ckAt < 12e4) return; ckAt = Date.now(); nwCheck(); };
  setTimeout(nwCheck, 60000); setInterval(ckGo, 4 * 60000); document.addEventListener('visibilitychange', ckGo); setInterval(() => { rsLoad(true); }, 5 * 60000);
  let rzT = 0; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(render, 150); });
  render();
  if (window.MOI) MOI.start();   /* giao diện 1 (moi/moi.js) phủ lên các trang này */
  { const m = /^#pk=([A-Z]{2}\d{8,})/i.exec(location.hash || ''); if (m && !(window.MOI && localStorage.getItem('mmh_moi') !== '0')) { const no = m[1].toUpperCase(), ki = DT.pkgs.findIndex(k => String(k || '').toUpperCase().replace(/-\d+$/, '') === no); if (ki >= 0) setTimeout(() => pkOpen(ki), 60); } }
  if (/^#tg=/.test(location.hash || '')) tmJoin(location.hash); addEventListener('hashchange', () => { if (/^#tg=/.test(location.hash || '')) tmJoin(location.hash); });
  const hs = /^#nt=(.+)$/.exec(location.hash || ''); if (hs) { try { ntOpen(decodeURIComponent(hs[1])); } catch (e) { } }

}
