/* Đổi câu chữ tiếng Việt trong 1 tệp nguồn theo bảng {"câu cũ": "câu mới"} (câu = khoá như trong en.json, giữ đủ {1} {2}…):
     node tools/i18n/reword.cjs kqtt/moi/moi.js bang.json [en-moi.json]
   en-moi.json {"câu mới": "bản tiếng Anh"}: thêm vào en.json. Chữ có chú thích vi (chữ gửi máy chủ, so khớp) không bao giờ đổi. Xong chạy build.cjs. */
const fs = require('fs'), path = require('path'), { scan, rewrite } = require('./lib.cjs');
const [, , f, bang, en] = process.argv, OV = JSON.parse(fs.readFileSync(path.join(__dirname, 'en-over.json'), 'utf8')), B = JSON.parse(fs.readFileSync(bang, 'utf8')), s = fs.readFileSync(f, 'utf8'), dung = {};
const out = rewrite(s, scan(s, { all: OV.all || [], plain: OV.plain || [] }).segs, g => { if (B[g.k] == null || /\/\*vi\*\/\s*$/.test(s.slice(Math.max(0, g.items[0].s - 14), g.items[0].s - (g.items[0].q === '`' ? 1 : 1)))) return null; dung[g.k] = (dung[g.k] || 0) + 1; return B[g.k]; });
new Function(out); fs.writeFileSync(f, out);
if (en) { const p = path.join(__dirname, 'en.json'), T = JSON.parse(fs.readFileSync(p, 'utf8')), E = JSON.parse(fs.readFileSync(en, 'utf8')); for (const k in E) if (T[k] == null || T[k] !== E[k]) { if (T[k] != null) console.log('en.json đổi: ' + k + ': ' + T[k] + ' => ' + E[k]); T[k] = E[k]; } fs.writeFileSync(p, JSON.stringify(T).replace(/","/g, '",\n"')); }
console.log('Đổi ' + Object.keys(dung).length + '/' + Object.keys(B).length + ' câu'); const k0 = Object.keys(B).filter(k => !dung[k]); if (k0.length) console.log('Không thấy: ' + k0.join(' | '));
