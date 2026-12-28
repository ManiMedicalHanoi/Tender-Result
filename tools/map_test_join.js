/* Kiểm thử "Cập nhật tham dự" (28/12/2026): link email ⇒ hộp #jndlg trên Tender Map ⇒ fuSave join. Chạy: python3 -m http.server 8771 (gốc repo) rồi NODE_PATH=$(npm root -g) node tools/map_test_join.js [thư mục ảnh] [rộng] [en] */
const { chromium } = require('playwright'), path = require('path'), fs = require('fs'), mock = require('./map_mock');
const BASE = process.env.BASE || 'http://localhost:8771', OUT = process.argv[2] || path.join(__dirname, '.shots'), W = +process.argv[3] || 1440, EN = process.argv[4] === 'en'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const ok = (c, m, x) => { console.log((c ? '✅ ' : '❌ ') + m + (c || x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 500))); if (!c) fails++; };
async function boot(b, team, pic, mail) {
  const ctx = await b.newContext({ serviceWorkers: 'block', viewport: { width: W, height: W < 600 ? 844 : 900 }, isMobile: W < 600, hasTouch: W < 600 }); await ctx.addInitScript(([t, en]) => { try { localStorage.setItem('tm_tour_v1', '1'); if (t) localStorage.setItem('tm_team', t); localStorage.setItem('mmh_tr_lang', en ? 'en' : 'vi'); } catch (e) { } }, [team, EN]);
  const page = await ctx.newPage(), errs = []; page.on('pageerror', e => errs.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|Failed to load resource/.test(m.text())) errs.push(m.text()); });
  const m = await mock.install(page, {}); await page.addInitScript(x => { try { localStorage.setItem('mmh_tk', JSON.stringify({ tk: x.tk, exp: Date.now() + 864e5, user: { pic: x.pic, email: x.mail } })); } catch (e) { } }, { tk: m.db.tk, pic, mail });
  await page.goto(BASE + '/map/index.html'); await page.waitForFunction(() => window.WINMAP && WINMAP.pkgs().length > 0 && document.getElementById('load').style.display === 'none', null, { timeout: 20000 }); return { ctx, page, errs, db: m.db }; }
const mo = (page, q) => page.evaluate(q => window.postMessage(Object.assign({ tm: 'join' }, q), location.origin), q);
const chu = page => page.evaluate(() => { const D = document.getElementById('jndlg'); return D.hidden ? '' : D.innerText; });
(async () => {
  const b = await chromium.launch();
  { let { ctx, page, errs, db } = await boot(b, '', 'Viet Ha', 'vietha@manimedicalhanoi.com');
    const Q = { no: 'PL2600700001', hosp: 'Bệnh viện Mắt Nghệ An', prov: 'Nghệ An', kinds: ['MK-DAO', 'MK-CHI'], pkg: 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027' };
    await mo(page, Q); await page.waitForSelector('#jndlg:not([hidden]) [data-jv]'); await page.waitForFunction(() => !/Đang đọc|Loading|Reading/.test(document.getElementById('jn-b').textContent), null, { timeout: 8000 });
    const t0 = await chu(page); ok(t0.includes('Mắt Nghệ An') && t0.includes('PL2600700001') && t0.includes(Q.pkg), 'link email mở đúng bệnh viện, số gói, tên gói', t0);
    ok(await page.evaluate(() => [...document.querySelectorAll('#jndlg [data-jk].on')].map(x => x.dataset.jk).join() === 'dao,chi'), 'chọn sẵn nhóm sản phẩm theo gói'); ok(await page.evaluate(() => document.querySelector('[data-jf=save]').disabled), 'chưa chọn tham dự thì chưa lưu được');
    await page.click('[data-jv=no]'); await page.click('[data-jf=save]'); ok(await page.evaluate(() => document.querySelector('#jndlg .er').textContent.length > 5 && !document.getElementById('jndlg').hidden), 'không tham dự mà chưa chọn nguyên nhân ⇒ báo, không lưu');
    await page.screenshot({ path: path.join(OUT, `join1_${W}${EN ? 'en' : ''}.png`) });
    await page.click('[data-jw="Khác"]'); await page.click('[data-jf=save]'); ok(await page.evaluate(() => !document.getElementById('jndlg').hidden), 'chọn Khác mà không ghi gì ⇒ báo'); await page.click('[data-jw="Khác"]');
    await page.click('[data-jw="Giá kế hoạch thấp"]'); await page.click('[data-jw="NPP không tham dự"]'); await page.fill('#jn-note', 'Đã hỏi nhà phân phối'); await page.click('[data-jf=save]'); await page.waitForTimeout(900);
    const p = db.joins[0]; ok(p && p.join === 'no' && p.why === 'Giá kế hoạch thấp, NPP không tham dự' && p.jno === 'PL2600700001' && p.jk === 'dao,chi' && p.stage === 10 && p.note === 'Đã hỏi nhà phân phối' && !p.tbmt && p.hosp.includes('Mắt Nghệ An') && p.prov === 'Nghệ An' && p.own === 'Viet Ha', 'gửi máy chủ đúng, chữ lưu là tiếng Việt', p);
    const sb = await page.evaluate(() => document.getElementById('sb').innerText); ok((EN ? /Planned price too low/ : /Giá kế hoạch thấp/).test(sb), 'trang bệnh viện hiện nguyên nhân', sb.slice(0, 300)); await page.screenshot({ path: path.join(OUT, `join2_${W}${EN ? 'en' : ''}.png`) });
    // mở lại link ⇒ điền sẵn lần trước; đổi ý ⇒ ghi tiếp vào đúng gói
    await mo(page, Q); await page.waitForSelector('#jndlg:not([hidden]) [data-jv=no].on'); ok(await page.evaluate(() => document.querySelectorAll('#jndlg [data-jw].on').length === 2 && !!document.querySelector('.jnl')), 'mở lại link thấy lựa chọn lần trước');
    await page.click('[data-jv=yes]'); await page.click('[data-jw="Cấu hình mở"]'); await page.click('[data-js="3"]'); await page.screenshot({ path: path.join(OUT, `join3_${W}${EN ? 'en' : ''}.png`) }); await page.click('[data-jf=save]'); await page.waitForTimeout(900);
    const p2 = db.joins[1]; ok(p2 && p2.join === 'yes' && p2.stage === 3 && p2.why === 'Cấu hình mở' && p2.case === db.fu[db.fu.length - 1][1] && db.fu.filter(r => r[28] === 'PL2600700001').length === 2, 'đổi ý ⇒ ghi tiếp vào đúng gói', p2);
    // gói mời thầu của cùng bệnh viện, cùng nhóm hàng ⇒ nối tiếp lần đánh giá lúc ra kế hoạch
    await mo(page, { ...Q, no: 'IB2600900001-00', close: '2027-01-20' }); await page.waitForSelector('#jndlg:not([hidden]) [data-jv]'); const t3 = await chu(page); ok(/20\/01\/2027/.test(t3) && t3.includes('IB2600900001'), 'gói mời thầu ghi ngày đóng thầu', t3); await page.click('[data-jv=yes]'); ok(!(await page.$('#jndlg [data-js]')), 'gói mời thầu không hỏi bước'); await page.click('[data-jf=save]'); await page.waitForTimeout(900);
    const p3 = db.joins[2]; ok(p3 && p3.case === p2.case && p3.tbmt === 'IB2600900001' && p3.stage === 5 && p3.due === '2027-01-20', 'nối tiếp gói đã đánh giá, gắn số TBMT', p3);
    // nút ở thẻ gói thầu
    const nut = await page.evaluate(() => [...document.querySelectorAll('.jnr [data-jn]')].map(x => x.dataset.jn)); console.log('   nút ở thẻ gói:', nut.join(', ') || '(không có gói đang mở có hàng MANI trong dữ liệu giả)');
    // bệnh viện không có trong danh mục
    await mo(page, { ...Q, no: 'PL2600700009', hosp: 'Sở Y tế tỉnh Nghệ An' }); await page.waitForTimeout(600); ok((await chu(page)).includes('Sở Y tế'), 'chủ đầu tư ngoài danh mục vẫn mở được'); await page.keyboard.press('Escape'); ok((await chu(page)) === '', 'phím Esc đóng hộp');
    // tin thầu để trống tỉnh: tên có địa danh ⇒ vẫn mở đúng nơi; tên chung chung ⇒ không đoán, điền sẵn ô tìm kiếm
    await mo(page, { ...Q, no: 'PL2600700011', prov: '' }); await page.waitForTimeout(600); { const t = await chu(page); ok(t.includes('Mắt Nghệ An') && t.split('Mắt Nghệ An')[1].includes('Nghệ An'), 'trống tỉnh vẫn mở đúng bệnh viện, hộp ghi rõ tỉnh', t.slice(0, 160)); } await page.keyboard.press('Escape');
    await mo(page, { ...Q, no: 'PL2600700012', hosp: 'Trung tâm Y tế Thử Nghiệm', prov: 'Thông tin dự thầu' }); await page.waitForTimeout(600); ok((await chu(page)) === '' && await page.evaluate(() => document.getElementById('qs').value === 'Trung tâm Y tế Thử Nghiệm'), 'không rõ tỉnh ⇒ không đoán, điền sẵn ô tìm kiếm');
    await mo(page, { ...Q, no: 'PL2600700013', hosp: 'Bệnh viện Phục hồi chức năng', prov: '' }); await page.waitForTimeout(600); ok((await chu(page)) === '', 'tên chung chung ⇒ không đoán'); await page.evaluate(() => { const q = document.getElementById('qs'); q.value = ''; q.dispatchEvent(new Event('input', { bubbles: true })); });
    // mất mạng lúc lưu ⇒ tự gửi lại
    db.failSave = 1; await mo(page, { ...Q, no: 'PL2600700010', kinds: ['NG-MANIPLER'] }); await page.waitForSelector('#jndlg:not([hidden]) [data-jv]'); await page.click('[data-jv=no]'); await page.click('[data-jw="Cấu hình không phù hợp"]'); await page.click('[data-jf=save]'); await page.waitForTimeout(8000); ok(db.joins.some(x => x.jno === 'PL2600700010'), 'mất mạng ⇒ tự gửi lại');
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'không tràn ngang'); ok(!errs.length, 'không lỗi console', errs); await ctx.close(); }
  { let { ctx, page, errs, db } = await boot(b, 'dent', 'Viet', 'viet@manimedicalhanoi.com');
    await mo(page, { no: 'PL2600700055', hosp: 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', prov: 'Hà Nội', kinds: ['NK-CHI'], pkg: 'Chỉ khâu nha khoa' }); await page.waitForSelector('#jndlg:not([hidden]) [data-jv]'); await page.waitForTimeout(500); await page.click('[data-jv=no]'); await page.click('[data-jw="Cấu hình mở"]'); await page.screenshot({ path: path.join(OUT, `join4_${W}${EN ? 'en' : ''}.png`) }); await page.click('[data-jf=save]'); await page.waitForTimeout(900);
    const p = (db.dentSaves || [])[0]; ok(p && p.jk === 'suture' && !p.case && p.join === 'no', 'nha khoa: cơ hội đang mở có nhóm hàng khác không bị đóng theo', p);
    await mo(page, { no: 'PL2600700056', hosp: 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', prov: 'Hà Nội', kinds: ['NK-MUI-KHOAN'] }); await page.waitForSelector('#jndlg:not([hidden]) [data-jv]'); await page.click('[data-jv=yes]'); await page.click('[data-jf=save]'); await page.waitForTimeout(900); const p2 = db.dentSaves[1]; ok(p2 && p2.case === 'OP261120-AAA111' && p2.stage === 3, 'nha khoa: có thể tham dự ⇒ dùng cơ hội đang mở cùng nhóm hàng, giữ bước', p2);
    ok(!errs.length, 'không lỗi console', errs); await ctx.close(); }
  await b.close(); console.log(fails ? `HỎNG ${fails}` : 'Đạt hết'); process.exit(fails ? 1 : 0);
})();
