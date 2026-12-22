/* Từ điển KÍN (tên tiêu chí, thông số trong kho thông số kỹ thuật): kho này công khai ⇒ không ghi các câu đó dạng đọc được.
   Mỗi câu 1 mục trong i18n/spec.en.json: mã = SHA-256("i|"+câu Việt) (16 ký tự đầu) ⇒ bản tiếng Anh mã hoá AES-GCM, khoá = SHA-256("k|"+câu Việt).
   ⇒ chỉ ai đã đăng nhập và nhận được gói thông số (có câu tiếng Việt gốc) mới mở được. Câu gốc đổi chữ ⇒ câu đó tạm hiện tiếng Việt, thêm bản dịch mới.
     node tools/i18n/seal.cjs add <tệp.json {"câu Việt":"English"}>   thêm / thay (tệp nguồn để ngoài kho)
     node tools/i18n/seal.cjs open <gói thông số.json>                 xem lại: in câu đã dịch, câu chưa dịch */
const fs = require('fs'), path = require('path'), { webcrypto: W } = require('crypto'), F = path.join(__dirname, '../../i18n/spec.en.json');
const te = new TextEncoder(), td = new TextDecoder(), sha = s => W.subtle.digest('SHA-256', te.encode(s)), hex = b => Buffer.from(b).toString('hex').slice(0, 16);
const key = async (v, u) => W.subtle.importKey('raw', await sha('k|' + v), 'AES-GCM', false, [u]);
/* mọi chuỗi có thể cần dịch trong gói thông số */
function terms(D) { const S = new Set(), a = x => { if (typeof x === 'string' && x) S.add(x); }; Object.values(D.crit || {}).forEach(L => Array.isArray(L) && L.forEach(c => { a(c.name); a(c.mani); })); (D.sig || []).forEach(x => a(x.name)); return [...S]; }
(async () => { const [op, f] = process.argv.slice(2), J = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F, 'utf8')) : {}, I = JSON.parse(fs.readFileSync(f, 'utf8'));
  if (op === 'add') { for (const v in I) { const iv = W.getRandomValues(new Uint8Array(12)), c = await W.subtle.encrypt({ name: 'AES-GCM', iv }, await key(v, 'encrypt'), te.encode(I[v])); J[hex(await sha('i|' + v))] = Buffer.concat([Buffer.from(iv), Buffer.from(c)]).toString('base64'); }
    fs.writeFileSync(F, JSON.stringify(J).replace(/","/g, '",\n"')); console.log('Đã ghi ' + Object.keys(I).length + ' câu, tổng ' + Object.keys(J).length); return; }
  const miss = []; let n = 0; for (const v of terms(I)) { const x = J[hex(await sha('i|' + v))]; if (!x) { if (/[^\x00-\x7f]/.test(v)) miss.push(v); continue; } const b = Buffer.from(x, 'base64'); n++; if (process.argv.includes('-v')) console.log(v + '  ⇒  ' + td.decode(await W.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await key(v, 'decrypt'), b.subarray(12)))); }
  console.log('Đã dịch ' + n + ', chưa dịch ' + miss.length); miss.forEach(v => console.log(' - ' + v)); })();
