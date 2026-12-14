/* Kiểm thử Tender Map v58 (06/12/2026): 3 chế độ (bỏ Gói thầu) · chuyển nhóm có màn chờ + dữ liệu nhóm kia tải sẵn · tiến trình theo loại sản phẩm (nút chọn)
   · tab Ưu tiên tiếp cận (cả 2 nhóm) · tab Nhà thầu (nha khoa) · điện thoại: thanh chế độ ngay dưới ô tìm, thẻ tóm tắt bệnh viện thu gọn.
   Chạy:  python3 -m http.server 8771 (ở gốc repo)  rồi  NODE_PATH=$(npm root -g) node tools/map_test_v58.js [thư mục ảnh] */
const { chromium, devices } = require('playwright');
const path = require('path'), fs = require('fs');
const mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771';
const OUT = process.argv[2] || path.join(__dirname, '.shots');
fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m) => { console.log((c ? '✅ ' : '❌ ') + m); if (!c) fails++; };
async function boot(b, o) {
  const ctx = await b.newContext(Object.assign({ serviceWorkers: 'block' }, o.mobile ? Object.assign({}, devices['Pixel 7'], { deviceScaleFactor: 2 }) : { viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 }));
  await ctx.addInitScript(t => { try { if (!sessionStorage.getItem('t58')) { sessionStorage.setItem('t58', '1'); localStorage.setItem('tm_tour_v1', '1'); localStorage.setItem('tm_view', 'win'); localStorage.setItem('tm_team', t);
    ['tm_v58pr', 'tm_hsum_mob', 'tm_hsum_min'].forEach(k => localStorage.removeItem(k)); } } catch (e) {} }, o.team || 'surg');
  const page = await ctx.newPage(), errs = [];
  page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, {});
  await page.addInitScript(x => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: x, exp: Date.now() + 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' } })); } catch (e) {} }, m.db.tk);
  await page.goto(BASE + '/map/index.html');
  await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 });
  await page.waitForTimeout(1200);
  return { ctx, page, errs, db: m.db };
}
const views = p => p.evaluate(() => [...document.querySelectorAll('#f-view button')].map(b => [...b.querySelectorAll('.v58l,.v58s')].filter(x => getComputedStyle(x).display !== 'none').map(x => x.textContent).join('')));
(async () => {
  const b = await chromium.launch();
  /* ═════ máy tính · Ngoại & Nhãn khoa ═════ */
  console.log('— máy tính · Ngoại & Nhãn khoa —');
  let { ctx, page, errs } = await boot(b, { team: 'surg' });
  const V = await views(page);
  ok(V.join('|') === 'Bản đồ thị trường|Cơ hội Sales cập nhật|Hoạt động Sales', '3 chế độ, tên theo nội dung, không còn "Gói thầu": ' + V.join(' · '));
  const T = await page.evaluate(() => [...document.querySelectorAll('.stabs .tab')].map(x => x.textContent));
  ok(T[0] === 'Cần follow up' && T[2] === 'Ưu tiên tiếp cận' && T.indexOf('Hiệu quả NPP') > 0 && T.indexOf('Nhà thầu') < 0, 'tab Thị trường thầu: ' + T.join(' · '));
  await page.click('.stabs .tab[data-tab="ov"]');   /* v66: tab mặc định là Cần follow up */
  await page.waitForSelector('.v58mini .v58mr', { timeout: 10000 }).catch(() => {});
  const mini = await page.evaluate(() => { const x = document.querySelector('.v58mini'); return x ? { t: x.querySelector('.hd b').textContent, r: [...x.querySelectorAll('.v58mr')].map(r => r.innerText.replace(/\s+/g, ' ')) } : null; });
  ok(mini && /Địa bàn nên tiếp cận trước/.test(mini.t) && mini.r.length >= 2 && /Hà Nội|Nghệ An/.test(mini.r[0]), 'Tổng quan có thẻ "Địa bàn nên tiếp cận trước": ' + (mini ? mini.r.join(' | ') : '—'));
  /* Ưu tiên tiếp cận — toàn quốc */
  await page.click('.stabs [data-tab="pri"]'); await page.waitForTimeout(800);
  const P = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.v58tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), k: (document.querySelector('.v58kc .on') || {}).textContent, lv: (document.querySelector('.v58lv .on') || {}).textContent,
    fill: (() => { const i = WINMAP.provIx('Hà Nội'); return document.querySelector('#map .prov[data-i="' + i + '"]').getAttribute('fill'); })(), fab: getComputedStyle(document.getElementById('fabox')).display, lg: document.getElementById('legend').innerText }));
  ok(P.rows.length >= 2 && /Hà Nội/.test(P.rows[0]) && /Nghệ An/.test(P.rows.join(' ')), 'xếp hạng tỉnh (dao, gấp + sớm): ' + P.rows.join(' || '));
  ok(/^Dao/.test(P.k || '') && P.lv === 'Gấp + Sớm', 'mặc định loại SP đầu (' + P.k + ') + mức ' + P.lv);
  ok(/^#/.test(P.fill) && P.fab === 'none' && /Ưu tiên tiếp cận/.test(P.lg), 'bản đồ tô theo nhu cầu cần tiếp cận (' + P.fill + '), ẩn hộp thị phần, chú giải đổi');
  await page.screenshot({ path: path.join(OUT, 'v58_uutien.png') });
  await page.click('.v58lv [data-v58lv="5"]'); await page.waitForTimeout(400);
  const P5 = await page.evaluate(() => [...document.querySelectorAll('.v58tb tbody tr')].map(r => r.querySelector('b').textContent));
  ok(P5.length >= 1 && P5.length <= P.rows.length, 'chỉ mức Gấp: ' + P5.join(', '));
  await page.click('.v58lv [data-v58lv="45"]'); await page.waitForTimeout(300);
  /* bấm 1 tỉnh ⇒ bệnh viện xếp hạng trong tỉnh + chấm trên bản đồ */
  await page.click('.v58tb tbody tr:has-text("Nghệ An")'); await page.waitForTimeout(1200);
  const PV = await page.evaluate(() => ({ t: document.getElementById('sh-t').textContent, h: [...document.querySelectorAll('.v58hl .v58hr b')].map(x => x.textContent), dots: document.querySelectorAll('#map .hm.v58d').length, tab: (document.querySelector('.stabs .tab.on') || {}).textContent }));
  ok(PV.t === 'Nghệ An' && PV.tab === 'Ưu tiên tiếp cận' && PV.h.length >= 2 && /Hữu nghị/.test(PV.h[0]), 'Nghệ An: bệnh viện xếp hạng ' + PV.h.join(', '));
  ok(PV.dots >= 2, 'chấm bệnh viện theo mức ưu tiên trên bản đồ: ' + PV.dots);
  await page.screenshot({ path: path.join(OUT, 'v58_uutien_tinh.png') });
  /* bấm bệnh viện ⇒ chi tiết mở tab Tiến trình, nút chọn loại sản phẩm */
  await page.evaluate(() => sessionStorage.setItem('tm_dtab', 'goi'));
  await page.click('.v58hl .v58hr:has-text("Mắt Nghệ An")'); await page.waitForTimeout(1500);
  await page.waitForSelector('#v56tt .v58pc button', { timeout: 10000 }).catch(() => {});
  const H = await page.evaluate(() => ({ tab: (document.querySelector('.v53tabs button.on') || {}).textContent, head: (document.querySelector('#v56tt .v56h b') || {}).textContent,
    chips: [...document.querySelectorAll('#v56tt .v58pc button')].map(x => x.dataset.p8sel + ':' + x.querySelector('small').textContent), cards: document.querySelectorAll('#v56tt .v56c').length, on: (document.querySelector('#v56tt .v58pc .on') || {}).dataset }));
  ok(H.tab === 'Tiến trình', 'bệnh viện mở tab "Tiến trình" trước (dù trước đó đang ở tab Gói thầu)');
  ok(H.head === 'Tiến trình làm việc theo loại sản phẩm' && H.chips.length === 5 && H.cards === 1, 'nút chọn 5 loại SP, chỉ 1 thẻ: ' + H.chips.join(' · '));
  const k2 = H.chips.map(c => c.split(':')[0]).find(k => k !== (H.on && H.on.p8sel));
  await page.click('#v56tt .v58pc [data-p8sel="' + k2 + '"]'); await page.waitForTimeout(400);
  const H2 = await page.evaluate(() => ({ k: document.querySelector('#v56tt .v56c').dataset.k, on: document.querySelector('#v56tt .v58pc .on').dataset.p8sel }));
  ok(H2.k === k2 && H2.on === k2, 'bấm loại SP khác ⇒ thẻ đổi sang ' + k2);
  await page.locator('.side').screenshot({ path: path.join(OUT, 'v58_tientrinh.png') });
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  /* chuyển nhóm: dữ liệu nha khoa tải sẵn vào máy ⇒ màn chờ báo "mở ngay" */
  await page.evaluate(() => WINMAP.v58.prefetch());
  await page.waitForFunction(() => new Promise(res => { const r = indexedDB.open('tender_map', 1); r.onsuccess = () => { const q = r.result.transaction('kv').objectStore('kv').get('mmh_winmap_v1_dent'); q.onsuccess = () => res(!!(q.result && q.result.RAW && q.result.RAW.KQTT)); q.onerror = () => res(false); }; r.onerror = () => res(false); }), null, { timeout: 15000, polling: 500 }).catch(() => {});
  await page.waitForTimeout(300);
  const nav = page.waitForNavigation({ timeout: 15000 }).catch(() => {});
  await page.click('#f-team [data-v="dent"]').catch(() => {});
  const SW = await page.evaluate(() => { const o = document.getElementById('v58sw'); return o && !o.hidden ? o.innerText : ''; }).catch(() => 'nav');
  ok(/Đang chuyển sang nhóm Nha khoa/.test(SW) && /đã có sẵn trên máy/.test(SW), 'bấm Nha khoa ⇒ màn chờ ngay: ' + SW.replace(/\n/g, ' · '));
  await nav;
  await page.waitForFunction(() => window.WINMAP && localStorage.getItem('tm_team') === 'dent' && WINMAP.pkgs().length > 0 && /Nha khoa/.test(document.querySelector('.brand .bt span').textContent), null, { timeout: 20000 });
  const D0 = await page.evaluate(() => ({ n: WINMAP.pkgs().length, s: document.getElementById('sh-s').textContent }));
  ok(D0.n >= 3 && /KQTT nha khoa/.test(D0.s), 'đã sang nhóm Nha khoa: ' + D0.n + ' gói · ' + D0.s);
  await ctx.close();

  /* ═════ máy tính · Nha khoa ═════ */
  console.log('— máy tính · Nha khoa —');
  ({ ctx, page, errs } = await boot(b, { team: 'dent' }));
  const TD = await page.evaluate(() => [...document.querySelectorAll('.stabs .tab')].map(x => x.textContent));
  ok(TD.slice(0, 4).join('|') === 'Cần follow up|Tổng quan|Ưu tiên tiếp cận|Nhà thầu' && TD.indexOf('Hiệu quả NPP') < 0, 'tab nhóm Nha khoa: ' + TD.join(' · '));
  await page.click('.stabs [data-tab="nt"]'); await page.waitForTimeout(800);
  const N = await page.evaluate(() => ({ rows: [...document.querySelectorAll('.v58tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')), reg: [...document.querySelectorAll('.v58rg>div')].map(d => d.innerText.replace(/\s+/g, ' ')),
    lg: document.getElementById('legend').innerText, fills: [...document.querySelectorAll('#map .prov')].map(p => p.getAttribute('fill')).filter(f => /^#/.test(f)).length }));
  ok(N.rows.length >= 5 && /Nha Phát/.test(N.rows[0]) && N.rows.filter(r => /Nha Phát/.test(r)).length === 1, 'nhà thầu xếp hạng (gộp 2 cách viết "Nha Phát"): ' + N.rows.slice(0, 3).join(' || '));
  ok(N.rows.some(r => /Nam Dũng/.test(r) && /NPP MMH/.test(r)), 'nhận ra NPP của MMH (Nam Dũng)');
  ok(N.reg.length === 3 && /MIỀN BẮC|Miền Bắc/i.test(N.reg[0]), 'nhà thầu dẫn đầu từng miền: ' + N.reg.join(' || '));
  ok(/Nhà thầu dẫn đầu từng tỉnh/.test(N.lg) && N.fills >= 4, 'bản đồ tô tỉnh theo nhà thầu dẫn đầu (' + N.fills + ' tỉnh)');
  await page.screenshot({ path: path.join(OUT, 'v58_nhathau.png') });
  await page.click('.v58tb tbody tr:has-text("Nha Phát")'); await page.waitForTimeout(1000);
  const ND = await page.evaluate(() => ({ nm: (document.querySelector('.v58bn') || {}).textContent, box: [...document.querySelectorAll('.v58box')].map(x => x.innerText.replace(/\s+/g, ' ')), eq: [...document.querySelectorAll('.side .v58tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')),
    chip: (document.querySelector('.v58fc') || {}).textContent, pv: [...document.querySelectorAll('#map .prov')].filter(p => WINMAP.stat(+p.dataset.i).n > 0).map(p => +p.dataset.i).length, hs: [...document.querySelectorAll('.side .v58hr b')].map(x => x.textContent) }));
  ok(/Nha Phát/i.test(ND.nm || '') && /Nha Phát/.test(ND.chip || ''), 'chi tiết nhà thầu + nhãn lọc trên thanh trên: ' + ND.nm + ' · ' + ND.chip);
  ok(ND.box.some(t => /Đã trúng hàng MANI/.test(t)), 'đã trúng hàng MANI: ' + ND.box[0]);
  ok(ND.eq.some(r => /Trâm máy khác/.test(r) && /JIZAI/.test(r)) && ND.eq.some(r => /Trâm tay/.test(r)), 'hàng tương đương MANI: ' + ND.eq.join(' || '));
  ok(ND.pv === 2 && ND.hs.length === 2, 'bản đồ chỉ còn 2 tỉnh / 2 bệnh viện nhà thầu trúng: ' + ND.hs.join(', '));
  await page.screenshot({ path: path.join(OUT, 'v58_nhathau_ct.png') });
  await page.click('.v58fc [data-v58b=""]'); await page.waitForTimeout(500);
  const NC = await page.evaluate(() => ({ chip: !!document.querySelector('.v58fc'), n: [...document.querySelectorAll('.v58tb tbody tr')].length }));
  ok(!NC.chip && NC.n >= 5, 'bỏ lọc nhà thầu ⇒ về danh sách');
  /* Ưu tiên tiếp cận nhóm Nha khoa: kho Bệnh viện × sản phẩm (nha khoa) theo loại SP */
  await page.click('.stabs [data-tab="pri"]'); await page.waitForTimeout(800);
  const PD = await page.evaluate(() => ({ k: [...document.querySelectorAll('.v58kc button')].map(x => x.textContent), rows: [...document.querySelectorAll('.v58tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')) }));
  await page.click('.v58kc [data-v58k="handfile"]'); await page.waitForTimeout(500);
  const PD2 = await page.evaluate(() => [...document.querySelectorAll('.v58tb tbody tr')].map(r => r.innerText.replace(/\s+/g, ' ')));
  ok(PD.k.length === 9 && PD2.length >= 1 && /Hà Nội/.test(PD2[0]), 'ưu tiên nha khoa theo loại SP (9 loại) · Trâm tay: ' + PD2.join(' || '));
  /* chi tiết bệnh viện nha khoa: tiến trình có dung lượng từ kho */
  await page.evaluate(() => WINMAP.hosp('Răng Hàm Mặt Trung ương')); await page.waitForTimeout(1500);
  const HD = await page.evaluate(() => ({ chips: [...document.querySelectorAll('#v56tt .v58pc button')].map(x => x.innerText.replace(/\s+/g, ' ')), mt: (document.querySelector('#v56tt .v56c .mt') || {}).textContent || '' }));
  ok(HD.chips.length === 9 && /nhu cầu/.test(HD.mt), 'tiến trình nha khoa: 9 loại SP, có nhu cầu / hạn HĐ từ kho — ' + HD.chips.slice(0, 3).join(' · ') + ' · ' + HD.mt);
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();

  /* ═════ điện thoại · Nha khoa ═════ */
  console.log('— điện thoại · Nha khoa —');
  ({ ctx, page, errs } = await boot(b, { team: 'dent', mobile: true }));
  const MV = await page.evaluate(() => { const v = document.getElementById('f-view'); const r = v.getBoundingClientRect(); return { inTop: v.parentNode.id === 'top', y: r.top, h: r.height, t: [...v.querySelectorAll('button')].map(x => x.innerText.replace(/\d+$/, '').trim()), vis: getComputedStyle(v).display !== 'none' }; });
  ok(MV.inTop && MV.vis && MV.y < 120 && MV.t.join('|') === 'Bản đồ|Cơ hội|Hoạt động', 'thanh chế độ ngay dưới ô tìm (y=' + Math.round(MV.y) + '): ' + MV.t.join(' · '));
  await page.click('#f-view [data-v="act"]'); await page.waitForTimeout(800);
  ok(await page.evaluate(() => document.body.classList.contains('act')), 'bấm "Hoạt động" đổi chế độ không cần mở Bộ lọc');
  await page.click('#f-view [data-v="win"]'); await page.waitForTimeout(600);
  await page.evaluate(() => WINMAP.hosp('Răng Hàm Mặt Trung ương')); await page.waitForTimeout(1800);
  await page.evaluate(() => WINMAP.sheet.to('full')); await page.waitForTimeout(500);
  const MH = await page.evaluate(() => { const s = document.querySelector('details.v58hs'), tt = document.getElementById('v56tt'), sb = document.getElementById('sb');
    return { closed: s && !s.open, ttTop: tt ? tt.getBoundingClientRect().top - sb.getBoundingClientRect().top : 9999 }; });
  ok(MH.closed && MH.ttTop < 400, 'điện thoại: tóm tắt bệnh viện thu gọn, Tiến trình ở đầu bảng (cách ' + Math.round(MH.ttTop) + ' px)');
  await page.screenshot({ path: path.join(OUT, 'v58_mobile_benhvien.png') });
  await page.evaluate(() => { WINMAP.select(-1); WINMAP.goTab('nt'); }); await page.waitForTimeout(800);
  await page.evaluate(() => WINMAP.sheet.to('half')); await page.waitForTimeout(400);
  await page.screenshot({ path: path.join(OUT, 'v58_mobile_nhathau.png') });
  ok(!errs.length, 'không lỗi JS' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
  await b.close(); console.log(fails ? fails + ' lỗi' : 'Tất cả đạt'); process.exit(fails ? 1 : 0);
})();
