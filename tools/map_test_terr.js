/* Kiểm thử chia địa bàn Surgical từ 04/01/2027 (map/terr.js): Viet Ha · Thang mỗi người tỉnh riêng, Hà Nội theo tên bệnh viện; Khang giữ miền Nam + xem Đà Nẵng cũ (Manipler).
   Chạy: python3 -m http.server 8771 ở gốc kho rồi NODE_PATH=$(npm root -g) node tools/map_test_terr.js [thư mục ảnh] · thoát mã 1 nếu có mục hỏng. Dữ liệu giả. */
const { chromium } = require('playwright'), path = require('path'), mock = require('./map_mock.js');
const BASE = process.env.BASE || 'http://localhost:8771', OUT = process.argv[2] || ''; let bad = 0;
const ok = (c, t, x) => { if (!c) bad++; console.log((c ? '✓ ' : '✗ ') + t + (c || x === undefined ? '' : ' → ' + JSON.stringify(x).slice(0, 500))); };
async function mo(b, pic, terr, en) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } }), page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message));
  const m = await mock.install(page, { as: pic, terr });
  await page.addInitScript(o => { try { localStorage.setItem('tm_tour_v1', '1'); if (o.en) localStorage.setItem('mmh_tr_lang', 'en'); localStorage.setItem('mmh_tk', JSON.stringify({ tk: o.tk, exp: Date.now() + 864e5 * 30, user: { pic: o.pic, email: 'x@manimedicalhanoi.com' } })); } catch (e) {} }, { tk: m.db.tk, pic, en });
  await page.goto(BASE + '/map/index.html'); await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 }); await page.waitForTimeout(1500);
  const o = await page.evaluate(() => { const s = WINMAP.scope, I = n => { const e = [...document.querySelectorAll('.prov')].findIndex(x => +x.dataset.i === n); return e; };
    const HN = WINMAP.fac().filter(f => f.ni === 0), T = f => s.inProv(f.ni, f.oi, f.name), cov = WINMAP.cov ? 1 : 0;
    return { chip: document.getElementById('f-pic').textContent, btn: document.querySelectorAll('#f-pic button').length, own: s.own(), part: s.part(), na: s.inProv(16), hn: s.inProv(0), dn: s.inProv(20, 'danang'), qn: s.inProv(20, 'quangnam'), hcm: s.inProv(28),
      hnF: HN.filter(T).map(f => f.id), hnN: HN.length, bm: s.inProv(0, 'hanoi', 'Bệnh viện Bạch Mai'), hl: s.inProv(0, 'hanoi', 'Bệnh viện Hữu nghị'), syt: s.inProv(0, 'hanoi', 'Sở Y tế Hà Nội'),
      who: [s.ownerOf(0, 'hanoi', null, 'Bệnh viện Bạch Mai'), s.ownerOf(0, 'hanoi', null, 'Bệnh viện Thanh Nhàn'), s.ownerOf(16, ''), s.ownerOf(20, 'danang', ['dao']), s.ownerOf(20, 'danang', ['ghim']), s.ownerOf(20, 'quangnam', ['dao']), s.ownerOf(28, '')].join(),
      out: [...document.querySelectorAll('.prov')].filter(e => !e.classList.contains('out')).map(e => +e.dataset.i), dd: document.documentElement.scrollWidth > innerWidth + 1 }; });
  if (OUT) await page.screenshot({ path: path.join(OUT, 'terr_' + pic.replace(' ', '') + (terr ? '_sau' : '_truoc') + (en ? '_en' : '') + '.png') });
  o.errs = errs; await ctx.close(); return o;
}
(async () => {
  const b = await chromium.launch(), [v0, v, t, k, g, te] = await Promise.all([['Viet Ha', false], ['Viet Ha', true], ['Thang', true], ['Khang', true], ['Giang', true], ['Thang', true, true]].map(a => mo(b, ...a)));
  ok(v0.part === -1 && v0.hn && v0.na && v0.dn && v0.bm && v0.hl && v0.who === 'Viet Ha,Viet Ha,Viet Ha,Viet Ha,Khang,Khang,Khang', 'chưa tới 04/01/2027: Viet Ha đứng tên cả miền Bắc đến hết Đà Nẵng cũ', v0);
  ok(v.na && !v.dn && !v.hcm && v.own === 'Viet Ha' && v.hl && !v.bm && v.syt, 'từ 04/01/2027 · Viet Ha: có Nghệ An, không còn Đà Nẵng; Hà Nội chỉ bệnh viện của mình (Hữu nghị, không có Bạch Mai)', v);
  ok(!t.na && t.dn && !t.qn && !t.hcm && t.own === 'Thang' && t.bm && !t.hl && t.syt, 'từ 04/01/2027 · Thang: có Đà Nẵng cũ, Bạch Mai; không có Nghệ An, Hữu nghị', t);
  const both = v.hnF.filter(x => t.hnF.includes(x)), all = new Set(v.hnF.concat(t.hnF));
  ok(v.hnF.length > 20 && t.hnF.length > 20 && all.size === v.hnN && both.length < v.hnN * 0.25, `cơ sở ở Hà Nội: Viet Ha ${v.hnF.length} · Thang ${t.hnF.length} · chưa rõ, cả hai cùng thấy ${both.length} · tổng ${v.hnN}`);
  ok(new Set(v.out.concat(t.out, k.out)).size === 34 && v.out.includes(0) && t.out.includes(0) && v.out.filter(x => t.out.includes(x)).join() === '0', 'bản đồ sáng đủ 34 tỉnh, hai người chỉ trùng Hà Nội', [v.out, t.out, k.out]);
  ok(k.hcm && k.qn && k.dn && !k.na && /An Tâm/.test(k.chip), 'Khang: miền Nam + xem Đà Nẵng cũ cho Manipler (An Tâm)', k);
  ok(g.who === 'Thang,Viet Ha,Viet Ha,Thang,Khang,Khang,Khang' && g.btn === 4 && g.hcm && g.na, 'người phụ trách đúng cho cả nhóm; quản lý chọn được 3 người', g);
  ok(/Thanh Hóa/.test(v.chip) && /Huế/.test(t.chip) && !/chung với/.test(t.chip) && /former/.test(te.chip) && /Hà Nội \(part\)/.test(te.chip), 'nhãn địa bàn theo bản chia mới, có bản tiếng Anh', [v.chip, t.chip, te.chip]);
  ok([v0, v, t, k, g, te].every(x => !x.errs.length && !x.dd), 'không lỗi JavaScript, không tràn ngang', [v0, v, t, k, g, te].map(x => x.errs));
  await b.close(); console.log(bad ? 'SAI ' + bad : 'ĐẠT'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('✗ ' + e.message.slice(0, 400)); process.exit(1); });
