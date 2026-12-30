/* Dựng bản tiếng Anh: node tools/i18n/build.cjs  (cần acorn: npm i --prefix tools/i18n acorn, hoặc NODE_PATH tới nơi có acorn)
   Đọc app.js (tiếng Việt, bản gốc) + bảng en.json ⇒ ghi *.en.js. Câu chưa có trong bảng ⇒ giữ tiếng Việt và báo ra; --check: thiếu câu hoặc bản .en.js cũ ⇒ thoát mã 1; --prune: bỏ câu không còn dùng khỏi bảng.
   Chữ gửi về máy chủ / dùng so khớp: đặt chú thích vi (dạng / * vi * / viết liền) ngay trước chuỗi ⇒ không bao giờ dịch. */
const fs = require('fs'), path = require('path'), { scan, rewrite } = require('./lib.cjs');
const R = path.join(__dirname, '../../'), T = JSON.parse(fs.readFileSync(path.join(__dirname, 'en.json'), 'utf8')), OV = JSON.parse(fs.readFileSync(path.join(__dirname, 'en-over.json'), 'utf8')), CK = process.argv.includes('--check');
const LOCK = { 'map/app.js': new Set(['KQTT', 'NPP', 'Pending', 'KQ', 'BV', 'TTYT']) };
const KEEP = new Set(OV.keep || []);
let miss = new Set(), used = new Set(), old = 0;
for (const f of ['kqtt/core.js', 'kqtt/app.js', 'kqtt/spec.js', 'kqtt/td.js', 'kqtt/moi/moi.js', 'kqtt/moi/them.js', 'kqtt/moi/follow.js', 'kqtt/moi/xuat.js', 'kqtt/report.js', 'map/app.js']) {
  const s = fs.readFileSync(R + f, 'utf8'), { segs } = scan(s, { all: OV.all || [], plain: OV.plain || [] });
  const out = rewrite(s, segs, g => { const whole = g.items.length === 1 && !(g.S.slice(0, g.a) + g.S.slice(g.b)).trim(); if (whole && (/\/\*vi\*\/\s*$/.test(s.slice(Math.max(0, g.items[0].s - 14), g.items[0].s - 1)) || (LOCK[f] && LOCK[f].has(g.k)))) return null;
    for (const o of OV.at || []) if (o.f === f && o.v === g.k && s.slice(Math.max(0, g.pos - 90), g.pos).includes(o.before)) return o.e;
    if (T[g.k] == null) { if (!KEEP.has(g.k)) miss.add(g.k); return null; } used.add(g.k); return T[g.k]; });
  const o = f.replace(/\.js$/, '.en.js'), h = '/* TỰ DỰNG bởi tools/i18n/build.cjs từ ' + path.basename(f) + ' + tools/i18n/en.json — KHÔNG sửa tay */\n' + out;
  new Function(h.replace(/^\s*export /gm, '')); if (CK) { if (!fs.existsSync(R + o) || fs.readFileSync(R + o, 'utf8') !== h) { old++; console.log('Bản tiếng Anh cũ: ' + o + ' — chạy lại node tools/i18n/build.cjs'); } } else fs.writeFileSync(R + o, h); }
/* từ điển cho chữ do máy chủ trả về (tên nhóm hàng, bước, loại cơ sở, thông số…) */
{ const D = JSON.parse(fs.readFileSync(path.join(__dirname, 'data.json'), 'utf8')), h = '/* TỰ DỰNG bởi tools/i18n/build.cjs từ tools/i18n/data.json — KHÔNG sửa tay */\n(function(){ var T=window.MTRD=' + JSON.stringify(D) + ';\nwindow.MTR=function(s){ return typeof s==="string" && T.hasOwnProperty(s) ? T[s] : s; }; })();\n', o = 'i18n/data.en.js';
  if (CK) { if (!fs.existsSync(R + o) || fs.readFileSync(R + o, 'utf8') !== h) { old++; console.log('Bản tiếng Anh cũ: ' + o); } } else fs.writeFileSync(R + o, h); }
if (process.argv.includes('--prune')) { const N = {}; for (const k in T) if (used.has(k)) N[k] = T[k]; fs.writeFileSync(path.join(__dirname, 'en.json'), JSON.stringify(N).replace(/","/g, '",\n"')); console.log('Đã bỏ ' + (Object.keys(T).length - Object.keys(N).length) + ' câu không còn dùng'); }
console.log('Bảng: ' + Object.keys(T).length + ' câu · dùng ' + used.size + ' · thiếu ' + miss.size); if (miss.size) console.log([...miss].slice(0, 80).map(x => ' - ' + x).join('\n')); if (CK && (miss.size || old)) process.exit(1);
