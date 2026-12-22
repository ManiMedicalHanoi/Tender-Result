/* Đọc mọi câu chữ hiển thị trong 1 tệp JS và thay theo bảng (giữ nguyên code): dùng để dựng bản tiếng Anh (build.cjs) và đổi câu chữ tiếng Việt (reword.cjs).
   Mỗi "câu" = đoạn chữ liền giữa 2 thẻ HTML (thẻ b / i / em / u / sup trần giữ trong câu), biểu thức ⇒ {1} {2}… (bảng dịch được đổi thứ tự). */
const acorn = require('acorn');
const VN = /[àáảãạăằắẳẵặâầấẩẫậđèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵÀÁẢÃẠĂẰẮẲẴẶÂẦẤẨẪẬĐÈÉẺẼẸÊỀẾỂỄỆÌÍỈĨỊÒÓỎÕỌÔỒỐỔỖỘƠỜỚỞỠỢÙÚỦŨỤƯỪỨỬỮỰỲÝỶỸỴ]/;
const AS = /(^|[\s(·>])(theo|trong|cho|cao|xem|Xem|sau|khi|qua|hai|ba|thay|mua|hay|giao|sang|tin|kim|Nam|Trung|so|nay|Trong|Theo|Sau|Khi|tay|Cao|gian|chung|trung|nam|xa|gia|chi|tra|Tin|Hay|trang|Trang|gom|do|ra|bao|in|quy)(?=$|[\s),.:;·<])/;
const EN = /\b(Existing|Pending|Expected|Not Yet|Follow up|Renew|Remaining|Potential|KQTT|NPP|PIC|TBMT|HSMT|BV|SL|KQ|TB)\b/;
const P0 = 0xE000;
const isStr = n => { if (n.type === 'ParenthesizedExpression') return isStr(n.expression); if (n.type === 'Literal') return typeof n.value === 'string'; if (n.type === 'TemplateLiteral') return true; if (n.type === 'BinaryExpression' && n.operator === '+') return isStr(n.left) || isStr(n.right); return false; };
/* raw ⇒ [ký tự đã giải mã, vị trí nguồn] */
function cook(src, s, e) { const out = []; let i = s; while (i < e) { let c = src[i]; if (c === '\\') { const d = src[i + 1]; if (d === 'u') { if (src[i + 2] === '{') { const j = src.indexOf('}', i); out.push([String.fromCodePoint(parseInt(src.slice(i + 3, j), 16)), i, j + 1]); i = j + 1; } else { out.push([String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)), i, i + 6]); i += 6; } } else if (d === 'x') { out.push([String.fromCharCode(parseInt(src.slice(i + 2, i + 4), 16)), i, i + 4]); i += 4; } else if (d === '\n') { i += 2; } else { out.push([{ n: '\n', t: '\t', r: '\r' }[d] || d, i, i + 2]); i += 2; } } else { out.push([c, i, i + 1]); i++; } } return out; }
function flat(n, src) {
  if (n.type === 'Literal' && typeof n.value === 'string') return [{ k: 't', q: src[n.start], s: n.start + 1, e: n.end - 1 }];
  if (n.type === 'BinaryExpression' && n.operator === '+' && isStr(n)) return [...flat(n.left, src), ...flat(n.right, src)];
  return [{ k: 'x', n, s: n.start, e: n.end }]; }
function flatT(n) { const r = []; n.quasis.forEach((q, i) => { r.push({ k: 't', q: '`', s: q.start, e: q.end }); if (i < n.expressions.length) r.push({ k: 'x', n: n.expressions[i], s: n.expressions[i].start, e: n.expressions[i].end, t: 1 }); }); return r; }
const INL = /^<\/?(b|strong|em|i|u|sup|sub)>$/i;
/* chia S (chuỗi ký tự, biểu thức = 1 ký tự riêng) thành đoạn [a,b) + loại */
function split(S) { const R = []; let i = 0, a = 0; const n = S.length;
  const attrs = (x, y) => { const t = S.slice(x, y), re = /(?:^|\s|["'])(title|aria-label|placeholder|data-tip|alt|data-t|data-lb|data-l)=(["'])/g; let m; while ((m = re.exec(t))) { const st = x + re.lastIndex; let en = S.indexOf(m[2], st); if (en < 0 || en > y) en = y; R.push([st, en, m[1]]); } };
  const g = S.indexOf('>'), l = S.indexOf('<'); if (g >= 0 && (l < 0 || g < l) && /["']\s*>|="|^\s*[\w-]+\s*>/.test(S.slice(0, g + 1))) { attrs(0, g); i = a = g + 1; }
  else if (l < 0 && g < 0 && /^\s*[\w-]+="/.test(S)) { attrs(0, n); return R; }
  while (i < n) { if (S[i] === '<' && /[a-zA-Z\/!]/.test(S[i + 1] || '')) { let j = i + 1, q = ''; while (j < n) { const c = S[j]; if (q) { if (c === q) q = ''; } else if (c === '"' || c === "'") q = c; else if (c === '>') break; j++; }
      const tag = S.slice(i, Math.min(j + 1, n)); if (INL.test(tag)) { i = j + 1; continue; }
      if (i > a) R.push([a, i, '']); attrs(i, Math.min(j, n)); i = j + 1; a = i; } else i++; }
  if (a < n) R.push([a, n, '']); return R; }
const key = (S, a, b) => { let c = 0; let k = ''; for (let i = a; i < b; i++) { const o = S.charCodeAt(i); if (o >= P0 && o < P0 + 4000) k += '{' + (++c) + '}'; else k += S[i]; } return k; };
const SKIPCALL = /^(indexOf|includes|startsWith|endsWith|test|match|split|exec|getItem|setItem|removeItem|querySelector|querySelectorAll|getElementById|closest|matches|addEventListener|createElement|getAttribute|setItem|lastIndexOf|search|RegExp|nk|nk2|nkey|norm|bd|ndau|unac|lsGet|lsSet|hub|hubPost|require)$/;
function scan(src, opt = {}) { const ast = acorn.parse(src, { ecmaVersion: 'latest', allowReturnOutsideFunction: true, preserveParens: true }); const segs = [], skipped = [];
  const chain = (items, ctx) => { let S = ''; const M = []; items.forEach((it, ix) => { if (it.k === 't') for (const [c, s, e] of cook(src, it.s, it.e)) { for (const ch of [c]) { S += ch.length > 1 ? ch[0] : ch; M.push({ ix, s, e }); } } else { S += String.fromCharCode(P0 + ix); M.push({ ix, x: 1 }); } });
    const html = /[<>]|="/.test(S);
    for (let [a, b, at] of split(S)) { while (a < b && /[\s\u00a0]/.test(S[a])) a++; while (b > a && /[\s\u00a0]/.test(S[b - 1])) b--; if (a >= b) continue; const k = key(S, a, b), bare = k.replace(/\{\d+\}|<\/?\w+>|&\w+;/g, '');
      if (!(VN.test(bare) || EN.test(bare) || AS.test(bare) && (html || /\s/.test(k) || /^[A-Z]/.test(k)) || opt.plain && opt.plain.includes(k))) continue; if (/[{};]\s*(display|color|var |return)|=>|&&|\|\|/.test(bare)) continue;
      if (ctx.skip && !html && !(opt.all && opt.all.includes(k))) { skipped.push([k, ctx.skip, a, M[a].s || 0]); continue; } segs.push({ k, at, items, S, M, a, b, pos: M[a].x ? items[M[a].ix].s : M[a].s, names: items.filter((it, ix) => it.k === 'x' && S.slice(a, b).includes(String.fromCharCode(P0 + ix))).map(it => src.slice(it.s, it.e).slice(0, 40)) }); } };
  const W = (n, ctx) => { if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach(x => W(x, ctx)); return; } if (!n.type) return;
    if (n.type === 'ParenthesizedExpression') return W(n.expression, ctx);
    if (n.type === 'Literal') { if (typeof n.value === 'string') chain(flat(n, src), ctx); return; }
    if (n.type === 'TemplateLiteral') { const it = flatT(n); chain(it, ctx); it.forEach(x => x.k === 'x' && W(x.n, {})); return; }
    if (n.type === 'BinaryExpression' && n.operator === '+' && isStr(n)) { const it = flat(n, src); chain(it, ctx); it.forEach(x => x.k === 'x' && W(x.n, ctx.skip ? ctx : {})); return; }
    if (n.type === 'BinaryExpression' && /^[=!]==?$|^in$|^[<>]=?$/.test(n.operator)) { W(n.left, { skip: 'so sánh' }); W(n.right, { skip: 'so sánh' }); return; }
    if (n.type === 'SwitchCase') { W(n.test, { skip: 'case' }); W(n.consequent, {}); return; }
    if (n.type === 'Property') { if (n.computed) W(n.key, { skip: 'khoá' }); W(n.value, {}); return; }
    if (n.type === 'MemberExpression') { W(n.object, {}); if (n.computed) W(n.property, { skip: 'khoá' }); return; }
    if (n.type === 'CallExpression' || n.type === 'NewExpression') { W(n.callee, {}); const f = n.callee.type === 'MemberExpression' ? (n.callee.property.name || '') : (n.callee.name || ''); n.arguments.forEach((x, i) => W(x, SKIPCALL.test(f) || (/^replace(All)?$/.test(f) && i === 0) ? { skip: f } : {})); return; }
    for (const p of Object.keys(n)) { if (p === 'type' || p === 'start' || p === 'end') continue; const v = n[p]; if (v && typeof v === 'object') W(v, (n.type === 'ConditionalExpression' && p !== 'test') || n.type === 'LogicalExpression' ? ctx : {}); } };
  W(ast, {}); return { segs, skipped }; }
const escq = (t, q) => t.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(q === '`' ? /`|\$\{/g : q === '"' ? /"/g : /'/g, m => '\\' + m);
/* tr(seg) ⇒ chuỗi mới hoặc null */
function rewrite(src, segs, tr) { const E = []; for (const g of segs) { const t = tr(g); if (t == null || t === g.k) continue; const A = g.M[g.a], B = g.M[g.b - 1], it = g.items, ia = it[A.ix], ib = it[B.ix], T = it[0].q === '`' || it.some(x => x.t);
      const inA = !A.x || (A.ix > 0 && it[A.ix - 1].k === 't'), inB = !B.x || (B.ix < it.length - 1 && it[B.ix + 1].k === 't');
      const s = !A.x ? A.s : T ? it[A.ix - 1].e : inA ? it[A.ix - 1].e : ia.s, e = !B.x ? B.e : T ? it[B.ix + 1].s : inB ? it[B.ix + 1].s : ib.e;
      const qA = T ? '`' : inA ? (A.x ? it[A.ix - 1].q : ia.q) : '', qB = T ? '`' : inB ? (B.x ? it[B.ix + 1].q : ib.q) : '';
      const X = []; for (let i = g.a; i < g.b; i++) if (g.M[i].x) X.push(it[g.M[i].ix]); E.push({ s, e, g, t, T, qA, qB, X }); }
  E.sort((a, b) => a.s - b.s || b.e - a.e);
  for (const x of E) { const used = (x.t.match(/\{\d+\}/g) || []).map(y => +y.slice(1, -1)); if (used.some(u => u < 1 || u > x.X.length)) throw new Error('Sai chỗ trống: ' + x.g.k + ' ⇒ ' + x.t); }
  const render = (s, e, not) => { let o = '', p = s; for (const x of E) { if (x === not || x.s < p || x.e > e || x.s < s) continue; if (not && x.s <= not.s && x.e >= not.e) continue; o += src.slice(p, x.s) + make(x); p = x.e; } return o + src.slice(p, e); };
  const make = x => { const parts = x.t.split(/(\{\d+\})/).filter(y => y !== ''); if (x.T) return parts.map(y => /^\{\d+\}$/.test(y) ? '${' + render(x.X[+y.slice(1, -1) - 1].s, x.X[+y.slice(1, -1) - 1].e, x) + '}' : escq(y, '`')).join('');
    let o = '', q = x.qA, first = !x.qA; const Q = x.qA || x.qB || "'"; for (const y of parts) { if (/^\{\d+\}$/.test(y)) { const u = x.X[+y.slice(1, -1) - 1]; if (q) { o += q + '+'; q = ''; } else if (!first) o += '+'; o += render(u.s, u.e, x); first = false; } else { if (!q) { if (!first) o += '+'; q = Q; o += q; } o += escq(y, q); first = false; } }
    if (x.qB) { if (!q) o += '+' + x.qB; else if (q !== x.qB) o += q + '+' + x.qB; } else if (q) o += q; return o; };
  return render(0, src.length, null); }
module.exports = { scan, rewrite, VN };
