/* Backend giả lập cho Tender Map (map/) — dùng với Playwright: await mock.install(page[, opt]).
   · NPP Hùng Vĩ / iCare: ?action=winMap ⇒ dòng giả (dao + chỉ khâu), vài số TBMT trùng KQTT để thử bỏ trùng
   · KQTT toàn quốc: ?action=kqttMap ⇒ dữ liệu giả, hoặc file JSON thật của kqttMap (opt.kqttJson / env KQTT_JSON — KHÔNG đưa vào repo)
   · CRM Surgical: fuList / fuSave (sheet FOLLOW UP TENDER, ghi nối tiếp, cần tk) · fuCrm (địa bàn CRM của cơ sở) · Training Hub: rhAuthStart / rhAuthVerify (mã đúng 123456)
   opt: { kqttJson, failSave:n (n lần fuSave đầu lỗi mạng), lag:ms, noKqtt:true (máy chủ chưa có kqttMap), xlsxJs (hoặc env XLSX_JS = xlsx.full.min.js cho nút Xuất Excel), authErr (fu* luôn trả AUTH với câu này) }  ⇒ trả { db } để kiểm tra. */
const fs = require('fs');
const HV = 'AKfycbyL5FRVXl0Zr35ndE1PGJMGXzHOYzHjdsyQK7vHwIYhqe5owjSg3o1QtH-i8qGNBKJ-';
const IC = 'AKfycbx8xuGaBOVgLxb8JtaH25t1pcisacigDecTMLKOVaBucuDWZ7hw2W_W4IngA1nSODg4';
const CRM = 'AKfycbxxckrqwkfhE0fszm1XVdpYyEHU_PCKQWMKE_2wBnMTgoJCZ-1nRZ_fhOCPXXsVfEE';
const HUB = 'AKfycbwsX4cQEoH4LNlmcNfe8qWIM9K6EiDEXy7PjhP9bHY2citL6xHn5L1unsAlQJHyL9EP';
const TI = 'AKfycbwv3R7EACqtt3pQZfMWRQFilC4E0W7td8Z8xWxQW6P7UckqFjWFJSFxcOWBZknHplhQuQ';
const DENTC = 'AKfycbyzmhECZZfbOZUyXOK5O70ukwTgQ9DHp70MN-HUAL0wMpOptdTTbaGcvMEmcnCrCji6';   // CRM Dental (Tender Map nhóm Nha khoa, MMH_DentMap.gs) — 30/11/2026   // tender-info (Theo dõi gói thầu): wFac / wWatch / wName — 29/11/2026
const ST = ['', 'Chưa tiếp cận', 'Đã giới thiệu tới chuyên môn', 'Đang xây cấu hình', 'Đã gửi báo giá', 'Đang dự thầu', 'Duy trì sau trúng thầu', 'Đã trúng thầu', 'Trượt thầu', 'Tạm dừng theo dõi', 'Không tham dự',
  'Giới thiệu', 'Demo', 'Đề xuất từ chuyên môn', 'Ký hợp đồng mua sắm', 'Sử dụng hàng', '', '', 'Không thành công', 'Dừng theo dõi'];   // như backend MMH_TenderFU v1.9
/* Follow up by Account (backend MMH_FcAccount.gs) — dòng dự báo giả lập, giá NPP giả lập */
const FA_COLS = ['id','caseId','kenh','grp','pic','npp','hosp','prov','tbmt','now','kind','type','code','qty','dur','start','end','price','n','qtyFy','valFy','inFc','stage','prog','cfg','brand','crit','chance','note','due','others','src','man','at','by','fid','months'];
/* giá GIẢ để kiểm thử — bảng giá MANI → NPP thật là tài liệu nội bộ, không đưa vào repo công khai này */
const FA_PRICE = { MSL28SH:[100000,'dao'], MST15MK:[50000,'dao'], MCU26:[90000,'dao'], MSL28:[96000,'dao'], '1406':[80000,'chi'], AZ35WS:[40000,'ghim'] };
const FA_M0 = 2026 * 12 + 8;
function faMi(s) { const m = /^(\d{1,2})\/(\d{4})$/.exec(s || ''); return m ? +m[2] * 12 + (+m[1] - 1) : 0; }
function faMs(i) { return i ? String(i % 12 + 1).padStart(2, '0') + '/' + Math.floor(i / 12) : ''; }
function faCalc(o) {
  const s = faMi(o.start), d = +o.dur || 12, per = (+o.qty || 0) / d, a = Math.max(s, FA_M0), b = Math.min(s ? s + d - 1 : 0, FA_M0 + 11), n = s && b >= a ? b - a + 1 : 0, pr = (FA_PRICE[o.code] || [0])[0];
  o.price = pr; o.n = n; o.qtyFy = Math.round(per * n); o.valFy = Math.round(per * n * pr); o.end = s ? faMs(s + d - 1) : '';
  o.months = Array.from({ length: 12 }, (_, i) => (s && FA_M0 + i >= a && FA_M0 + i <= b) ? Math.round(per * 10) / 10 : 0);
  o.inFc = ['Trượt thầu', 'Không tham dự', 'Tạm dừng theo dõi'].includes(o.stage) ? 'Không — Giai đoạn: ' + o.stage : !(+o.qty > 0) ? 'Không — Chưa có SL' : !s ? 'Không — Chưa có tháng bắt đầu' : 'Có';
  return o;
}
function faRow(o) { return FA_COLS.map(c => o[c] == null ? '' : o[c]); }
function faSeedRows() {
  return [
    { id: 'E|IB2500484361|MSL28SH', caseId: 'IB2500484361', kenh: 'Thầu', grp: '① Existing', pic: 'Viet Ha', npp: 'Hùng Vĩ', hosp: 'Bệnh viện Mắt Nghệ An', prov: 'Nghệ An', tbmt: 'IB2500484361', now: 'Mani trúng 2.000 Slit knife\n(Hiệu lực thầu: đến hết T11/2027)', kind: 'dao', type: 'MSL', code: 'MSL28SH', qty: 2000, dur: 24, start: '12/2025', stage: 'Đã trúng thầu', src: 'Hùng Vĩ' },
    { id: 'D|IB2500484361|MST15MK', caseId: 'D|IB2500484361', kenh: 'Thầu', grp: '② Duy trì', pic: 'Viet Ha', npp: 'Hùng Vĩ', hosp: 'Bệnh viện Mắt Nghệ An', prov: 'Nghệ An', tbmt: 'IB2500484361', kind: 'dao', type: 'MST', code: 'MST15MK', qty: 1200, dur: 12, start: '03/2027', stage: '', src: 'Hùng Vĩ' },
    { id: 'M|IB2500484361|MCU', caseId: 'M|IB2500484361', kenh: 'Thầu', grp: '③ Mở mới', pic: 'Viet Ha', npp: 'Hùng Vĩ', hosp: 'Bệnh viện Mắt Nghệ An', prov: 'Nghệ An', tbmt: 'IB2500484361', kind: 'dao', type: 'MCU', code: 'MCU26', qty: 0, dur: 12, start: '01/2027', others: 200, stage: '', src: 'KQTT' },
    { id: 'M|IB2600063266|MSL', caseId: 'M|IB2600063266', kenh: 'Thầu', grp: '③ Mở mới', pic: 'Khang', npp: 'I-Care', hosp: 'Bệnh viện Chợ Rẫy', prov: 'Hồ Chí Minh', tbmt: 'IB2600063266', kind: 'dao', type: 'MSL', code: 'MSL28', qty: 3650, dur: 12, start: '05/2027', others: 3650, stage: 'Đã giới thiệu tới chuyên môn', src: 'KQTT' },
    { id: 'E|IB2600070000|AZ35WS', caseId: 'IB2600070000', kenh: 'Thầu', grp: '① Existing', pic: 'Khang', npp: 'I-Care', hosp: 'Bệnh viện Chợ Rẫy', prov: 'Hồ Chí Minh', tbmt: 'IB2600070000', kind: 'ghim', type: 'GHIM', code: 'AZ35WS', qty: 600, dur: 12, start: '09/2026', stage: 'Đã trúng thầu', src: 'I-Care' },
    { id: 'E|IB2600080000|1406', caseId: 'IB2600080000', kenh: 'Thầu', grp: '① Existing', pic: 'Viet Ha', npp: 'Hùng Vĩ', hosp: 'Bệnh viện Bạch Mai', prov: 'Hà Nội', tbmt: 'IB2600080000', kind: 'chi', type: 'CHI', code: '1406', qty: 1200, dur: 12, start: '10/2026', stage: 'Đã trúng thầu', src: 'Hùng Vĩ' },
    { id: 'S|261109-AB12|MSL28SH', caseId: '261109-AB12', kenh: 'Tư nhân', grp: 'Tư nhân', pic: 'Khang', npp: '', hosp: 'Phòng khám Mắt Sài Gòn', prov: 'Hồ Chí Minh', tbmt: '', kind: 'dao', type: 'MSL', code: 'MSL28SH', qty: 600, dur: 12, start: '10/2026', stage: 'Demo', src: 'Sales (Tender Map)' }
  ].map(faCalc);
}
const COLS = ['at','id','rev','pic','mail','fid','hosp','prov','addr','pkg','tbmt','ptype','itemsTxt','qty','value','stage','stageName','due','note','items','rid','src','ll','own','fcStart','fcDur','join','why','jno','jk'];
/* 28/12/2026 — fuSave có join (Có thể / Không tham dự): như backend — cùng số gói ⇒ ghi tiếp, giữ sản phẩm cũ, no ⇒ bước 10 */
function joinRec(rows, p, pic, pre) {
  const no = String(p.jno || ''), last = {}; rows.forEach(r => { if (!last[r[1]] || r[2] >= last[r[1]][2]) last[r[1]] = r; });
  const L = last[p.case] || Object.values(last).find(r => r[28] === no || r[10] === no), d = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 19);
  const o = L ? L.slice() : ['', pre + String(1000 + rows.length), 0, pic, '', p.fid || '', p.hosp, p.prov, p.addr || '', p.pkg || '', '', p.ptype || '', '', 0, 0, 0, '', '', '', '[]', '', '', p.ll || '', p.own || '', '', 0, '', '', '', '']; while (o.length < 30) o.push('');
  const st = p.join === 'no' ? 10 : +p.stage || o[15] || 1; o[0] = d; o[2]++; o[3] = pic; if (/^IB/.test(p.tbmt || '')) o[10] = p.tbmt; o[15] = st; o[16] = ST[st]; o[18] = [p.note, o[18]].filter(Boolean).join(' | '); o[20] = p.rid; o[21] = p.src;
  o[26] = p.join === 'no' ? 'Không tham dự' : 'Có thể tham dự'; o[27] = p.why || ''; o[28] = no; o[29] = p.jk || ''; rows.push(o); return o;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const pick = a => a[Math.floor(rnd() * a.length)];

function nppRows(npp) {
  const H = npp === 'HUNGVI'
    ? [['Bệnh viện Mắt Nghệ An', 'Nghệ An'], ['Bệnh viện Mắt Trung ương', 'Hà Nội'], ['Bệnh viện Mắt Hà Nội', 'Hà Nội'], ['Bệnh viện Đa khoa tỉnh Thanh Hóa', 'Thanh Hóa'],
       ['Bệnh viện Mắt Hà Tĩnh', 'Hà Tĩnh'], ['Trung tâm Y tế huyện Anh Sơn', 'Nghệ An'], ['Bệnh viện Mắt tỉnh Bắc Ninh', 'Bắc Ninh'], ['Bệnh viện Đa khoa tỉnh Phú Thọ', 'Phú Thọ']]
    : [['Bệnh viện Mắt Thành phố Hồ Chí Minh', 'TP. HCM'], ['Bệnh viện Chợ Rẫy', 'Hồ Chí Minh'], ['Bệnh viện Mắt tỉnh Tiền Giang', 'Tiền Giang'], ['Bệnh viện Đa khoa Trung ương Cần Thơ', 'Cần Thơ'],
       ['Bệnh viện Mắt Đồng Tháp', 'Đồng Tháp'], ['Bệnh viện Đa khoa tỉnh Bình Dương', 'Bình Dương']];
  const codes = ['MSL28SH', 'MSL22', 'MST15', 'MCU26', '1406', '1430', '2808', '3305'];
  const rows = []; let k = 0;
  for (let y = 2023; y <= 2026; y++) H.forEach(([h, c], i) => {
    if (rnd() < 0.35) return;
    const m = 1 + Math.floor(rnd() * 12); if (y === 2026 && m > 10) return;
    const tb = 'IB' + String(y).slice(2) + String(9000000 + (++k) * 137 + i).padStart(8, '0');
    const res = rnd() < 0.75 ? 'Win' : pick(['Fail', 'Pending']);
    const n = 1 + Math.floor(rnd() * 3);
    for (let j = 0; j < n; j++) {
      const code = pick(codes), q = (1 + Math.floor(rnd() * 20)) * 50, p = code[0] === 'M' ? 240000 + Math.floor(rnd() * 20) * 1000 : 95000;
      rows.push({ row: rows.length + 8, tbmt: tb + '-0' + (j + 1), hospital: h, city: c, address: '', tender: 'Gói vật tư nhãn khoa ' + y, project: '', company: '', signed: '',
        month: y * 100 + m, pcode: code, qty: q, price: p, unit: code[0] === 'M' ? 'Cái' : 'Sợi', result: res, wonProduct: code, wonQty: q, wonPrice: p, total: 0,
        approve: res === 'Win' ? `${y}-${String(m).padStart(2, '0')}-15` : '', dur: 12, note: '', link: '' });
    }
  });
  return rows;
}
function kqttFake() {
  const buyers = [['Bệnh viện Mắt Nghệ An', 'Nghệ An', 'Thành phố Vinh,Tỉnh Nghệ An'], ['Bệnh viện Bạch Mai', 'Hà Nội', 'Quận Đống Đa,Thành phố Hà Nội'],
    ['Bệnh viện Đa khoa tỉnh Quảng Ninh', 'Quảng Ninh', 'Thành phố Hạ Long,Tỉnh Quảng Ninh'], ['Bệnh viện Mắt Đà Nẵng', 'Đà Nẵng', 'Quận Hải Châu,Thành phố Đà Nẵng'],
    ['Bệnh viện Mắt tỉnh Gia Lai', 'Gia Lai', 'Thành phố Pleiku,Tỉnh Gia Lai'], ['Trung tâm Y tế khu vực Cao Lộc', 'Lạng Sơn', 'Phường Kỳ Lừa,Tỉnh Lạng Sơn']];
  const mf = [['Mani', 'MSL28SH', 'Slit knife'], ['Surgistar', 'SS-2820', 'Slit knife'], ['Oasis Medical', 'OM-15', 'Stab knife'], ['Aurolab', 'AU-CR', 'Cresent knife'], ['KAI', 'A-15F', 'Stab knife']];
  const rows = [];
  for (let i = 0; i < 40; i++) {
    const b = pick(buyers), m = pick(mf), y = 2023 + Math.floor(rnd() * 4), mo = 1 + Math.floor(rnd() * 12);
    if (y * 100 + mo > 202605) continue;
    rows.push(['IB' + String(y).slice(2) + String(5000000 + i * 911).padStart(8, '0'), b[0], 'Dao mổ mắt', m[1], m[1], m[0], 'Japan', 'Cái', (1 + Math.floor(rnd() * 10)) * 100,
      60000 + Math.floor(rnd() * 200) * 1000, 'Đấu thầu rộng rãi', `${y}-${String(mo).padStart(2, '0')}-20`, '1/QĐ', `${y}-${String(mo).padStart(2, '0')}-18`, 1.5, b[2], y * 100 + mo,
      'North', 'Mid', b[1], m[2], 12, '', i + 3]);
  }
  return { ok: true, v: '1.0', sheet: 'Data xử lý', from: 202209, exported: '2026-11-04 08:00',
    cols: ['tbmt','buyer','pname','pcode','brand','mfr','country','unit','qty','price','method','pub','decNo','dec','bidders','loc','month','region','tier','prov','ktype','dur','exp','row'], rows, n: rows.length };
}

/* như backend VisitMap v1.1: mỗi khách thêm last (≤ 3 lượt gần nhất đến hôm nay) + ph (ảnh của lượt gần nhất có ảnh); mã ảnh giả 33 ký tự */
const RES = ['Gặp trưởng khoa, giới thiệu dao Slit 2.8 mm (MSL28SH) và chỉ Nylon 10-0', 'Demo dao MST15 cho 2 bác sĩ phaco, phản hồi tốt về độ sắc', 'Gọi điện xác nhận danh mục vật tư 2027', 'Gửi catalogue + báo giá, hẹn tuần sau gặp phòng VTYT'];
function photoId(ai, k) { return ('PH' + ai + 'x' + k + 'abcdefghijklmnopqrstuvwxyz0123456789').slice(0, 33); }
function addLast(d) {
  d.accCols = d.accCols.concat(['last', 'ph']);
  const today = d.today || '2026-11-05', by = {};
  d.rows.forEach((r, k) => { if (r[0] <= today) (by[r[2]] = by[r[2]] || []).push([r, k]); });
  d.acc.forEach((a, ai) => {
    while (a.length < 11) a.push(a.length === 8 ? null : '');
    const L = (by[ai] || []).slice().sort((x, y) => (x[0][0] < y[0][0] ? 1 : -1));
    a[11] = L.length ? L.slice(0, 3).map(([r, k]) => [r[0], d.pics[r[1]], d.acts[r[3]], d.sts[r[4]], RES[k % RES.length], k % 2 ? 'Quan tâm giá thầu' : '', k % 3 ? 'Gửi báo giá trước 20/11' : '', r[7] ? [photoId(ai, k), photoId(ai, k + 1)] : []]) : null;
    const P = L.find(([r]) => r[7]);
    a[12] = P ? [P[0][0], [photoId(ai, P[1]), photoId(ai, P[1] + 1)]] : null;
  });
  return d;
}
/* CRM Surgical ▸ fuVisits: khách hàng (công lập + tư nhân) + lượt việc khách hàng của Viet Ha / Khang */
function visitsFake() {
  const acc = [
    ['S-001', 'Bệnh viện Mắt Nghệ An', 'Hospital', 'Nghệ An', 'Miền Trung', 'Viet Ha', 'Thành phố Vinh, Nghệ An', [18.6715, 105.6806, 4, 4], null, '', 'cl'],
    ['S-002', 'BV Bạch Mai', 'Hospital', 'Hà Nội', 'Miền Bắc', 'Viet Ha', '78 Giải Phóng, Đống Đa, Hà Nội', null, null, '', 'cl'],
    ['S-003', 'Bệnh viện Chợ Rẫy', 'Hospital', 'Hồ Chí Minh', 'Miền Nam', 'Khang', '201B Nguyễn Chí Thanh, Quận 5', null, null, '', 'cl'],
    ['S-004', 'PK MẮT SÀI GÒN', '', 'Hồ Chí Minh', 'Miền Nam', 'Khang', 'Phường 7, Quận 3, Thành phố Hồ Chí Minh', null, null, '', 'tn'],
    ['S-005', 'Phòng khám Nhãn khoa Thanh Hà', '', 'Hà Nội', 'Miền Bắc', 'Viet Ha', 'Cầu Giấy, Hà Nội', [21.0301, 105.8012, 3, 3], null, '', 'tn'],
    ['S-006', 'Bệnh viện Mắt tỉnh Tiền Giang', 'Hospital', 'Tiền Giang', 'Miền Nam', 'Khang', 'Mỹ Tho, Tiền Giang', null, null, '', 'cl'],
    ['S-007', 'BV Quốc tế Đồng Nai', 'Hospital', 'Đồng Nai', 'Miền Nam', 'Khang', 'Biên Hòa, Đồng Nai', null, null, '', 'tn'],
    ['', 'BV Mới Toanh', 'Hospital', 'Đồng Nai', 'Miền Nam', 'Khang', '', null, null, '', ''],
    ['S-008', 'BỆNH VIỆN MẮT SÀI GÒN - HÀ NỘI ( CHI NHÁNH SỐ 1)', 'Hospital', 'Ha Noi', 'Miền Bắc', 'Khang', '', null, null, 'Bệnh viện Mắt Sài Gòn - Hà Nội (cơ sở 1)', 'tn'],   // khách của Khang nằm ngoài địa bàn chia theo tỉnh
    ['T-001', 'TEST Bệnh viện ảo', 'Hospital', 'Hà Nội', 'Miền Bắc', 'Test', 'Hà Nội', null, null, '', ''],   // như dữ liệu thật: khách TEST
    /* 09/11/2026: khách tư nhân tên gần giống bệnh viện công (Mắt Thanh Bình ≈ Mắt tỉnh Ninh Bình) — không được ghép / đổi loại cơ sở công lập */
    ['S-010', 'BỆNH VIỆN MẮT TỈNH NINH BÌNH', 'Hospital', 'Ninh Binh', 'Miền Bắc', 'Viet Ha', '', null, null, 'Bệnh viện Mắt tỉnh Ninh Bình', 'cl'],
    ['S-011', 'BỆNH VIỆN MẮT THANH BÌNH', '', 'Ninh Binh', 'Miền Bắc', 'Viet Ha', '', null, null, 'Bệnh viện Mắt Thanh Bình', 'tn']];
  const pics = ['Viet Ha', 'Khang', 'Nguyen Ha', 'Test', 'Giang'], acts = ['Visiting', 'Telephone', 'Presentation'], sts = ['Completed', 'Plan', 'Cancel'], tasks = ['Customer visit', 'Other'];
  const rows = []; let r = 11;
  const rnd2 = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 160; k++) {
    const ai = [0, 0, 1, 1, 2, 3, 3, 4, 5, 7][Math.floor(rnd2() * 10)], a = acc[ai];
    const y = 2025 + Math.floor(rnd2() * 2), m = 1 + Math.floor(rnd2() * 12), d = 1 + Math.floor(rnd2() * 27);
    if (y * 100 + m < 202509 || y * 100 + m > 202611) continue;
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, fut = iso > '2026-11-04';
    const act = rnd2() < 0.75 ? 0 : 1 + Math.floor(rnd2() * 2), st = fut ? 1 : (rnd2() < 0.9 ? 0 : 2), g = act === 0 && a[7];
    rows.push([iso, pics.indexOf(a[5]), ai, act, st, g ? a[7][0] : '', g ? a[7][1] : '', act === 0 && st === 0 ? 1 : 0, 0]);
  }
  /* như dữ liệu thật: CRM có cả lượt của quản lý / Admin / TEST ⇒ app chỉ tính Viet Ha, Khang */
  [['2026-10-06', 2, 1], ['2026-10-14', 2, 2], ['2026-09-22', 4, 0], ['2026-10-20', 3, 9], ['2026-10-21', 3, 2]].forEach(([iso, pi, ai]) => rows.push([iso, pi, ai, 0, 0, '', '', 0, 0]));
  rows.sort((x, y) => x[0] < y[0] ? -1 : 1);
  return { ok: true, v: '1.0', from: '2025-09-01', to: '2027-02-04', today: '2026-11-04', accCols: ['code', 'name', 'type', 'province', 'area', 'pic', 'address', 'gps', 'loc', 'std', 'kind'], acc, pics, acts, sts, tasks,
    cols: ['d', 'pic', 'acc', 'act', 'st', 'lat', 'lng', 'photo', 'task'], rows };
}
/* tên người dùng theo email (như RH_Users): Sales Surgical Viet Ha / Khang bị giới hạn địa bàn; người khác xem tất cả */
function picOf(email) {
  const l = String(email || '').split('@')[0];
  return { vietha: 'Viet Ha', 'mmh.saigon1': 'Khang', khang: 'Khang', 'mmh.product': 'Giang', 'tt.tuyen': 'Tuyen', 'nt.ha': 'Nguyen Ha' }[l] || 'Giang';
}
/* fuVisits từ danh sách khách thật (không địa chỉ / GPS — thử mức định vị theo tên + tỉnh), lượt viếng thăm giả 09/2025 → 11/2026 */
function visitsFromList(txt) {
  const acc = txt.split('\n').map(l => l.split('|')).filter(p => p.length >= 5 && p[0]).map(p => [p[0], p[1], p[2], p[3], '', p[4], '', null, null, '', '']);
  const pics = ['Viet Ha', 'Khang'], acts = ['Visiting', 'Telephone', 'Presentation'], sts = ['Completed', 'Plan', 'Cancel'], tasks = ['Customer visit', 'Other'];
  const rows = []; let r = 5; const rr = () => (r = (r * 16807) % 2147483647) / 2147483647;
  acc.forEach((a, ai) => { const n = Math.floor(rr() * rr() * 14); for (let k = 0; k < n; k++) {
    const y = 2025 + (rr() < 0.4 ? 0 : 1), m = y === 2025 ? 9 + Math.floor(rr() * 4) : 1 + Math.floor(rr() * 11), d = 1 + Math.floor(rr() * 27);
    const iso = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`, fut = iso > '2026-11-05', act = rr() < 0.75 ? 0 : 1 + Math.floor(rr() * 2);
    rows.push([iso, Math.max(0, pics.indexOf(a[5])), ai, act, fut ? 1 : (rr() < 0.9 ? 0 : 2), '', '', act === 0 ? 1 : 0, 0]); } });
  rows.sort((x, y) => x[0] < y[0] ? -1 : 1);
  return { ok: true, v: '1.0', from: '2025-09-01', today: '2026-11-05', accCols: ['code', 'name', 'type', 'province', 'area', 'pic', 'address', 'gps', 'loc', 'std', 'kind'], acc, pics, acts, sts, tasks,
    cols: ['d', 'pic', 'acc', 'act', 'st', 'lat', 'lng', 'photo', 'task'], rows };
}
async function install(page, opt = {}) {
  /* bài kiểm thử không phụ thuộc ngày chạy: mốc chia địa bàn Viet Ha / Thang (terr.js ▸ FROM) — opt.terr = true ⇒ đã có hiệu lực, mặc định chưa */
  await page.route(/\/terr\.js/, async r => { const t = fs.readFileSync(require('path').join(__dirname, '../map/terr.js'), 'utf8'); r.fulfill({ contentType: 'application/javascript', body: t.replace(/FROM: '[\d-]+'/, "FROM: '" + (opt.terr ? '2000-01-01' : '2999-01-01') + "'") }); });
  seed = 7;
  const db = { fu: [], locs: [], vis: addLast(visitsFake()), saves: 0, failSave: opt.failSave || 0, hv: nppRows('HUNGVI'), ic: nppRows('ICARE'), tk: 'mock.tk.' + 'x'.repeat(20), calls: [], fa: faSeedRows(), faSaves: [], pw: Object.assign({}, opt.pw || {}), me: opt.me || 'mmh.product',
    /* 29/11/2026 — hộp RH_Notify (thông báo thầu) + tender-info wFac / wWatch / wName */
    rhn: (opt.rhn || [{ id: 'N1', at: '2026-11-29T14:12:00', app: 'Theo dõi thầu', kind: 'auto', title: 'Theo dõi thầu tự cập nhật 2 gói', text: '• BV Mắt Nghệ An ⇒ Đang dự thầu (IB2600611111)\n• BV Bạch Mai ⇒ Đã trúng thầu', url: '', by: 'Hệ thống', seen: false },
      { id: 'N2', at: '2026-11-29T09:05:00', app: 'Thông tin thầu MANI', kind: 'book', title: 'Thông tin thầu MANI: 1 gói mời thầu có hàng MANI', text: '• BV Mắt Nghệ An · Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', url: 'https://docs.google.com/spreadsheets/d/book', by: 'Hệ thống', seen: false },
      { id: 'N3', at: '2026-11-28T17:40:00', app: 'event', kind: 'mention', title: 'Không phải thầu', text: '', url: '', by: 'Thuong', seen: false }]).map(n => Object.assign({}, n)),
    rhSeen: [], facCalls: [], watchCalls: [], nameCalls: [], watch: null };
  /* dữ liệu thật để rà soát (KHÔNG đưa vào repo): bản xuất winMap của 2 NPP, danh sách khách CRM Surgical "mã|tên|loại|tỉnh|PIC" */
  const hvp = opt.hvJson || process.env.NPP_HV_JSON, icp = opt.icJson || process.env.NPP_IC_JSON, accp = opt.accTxt || process.env.CRM_ACC_TXT;
  if (hvp) db.hv = JSON.parse(fs.readFileSync(hvp, 'utf8')).rows;
  if (icp) db.ic = JSON.parse(fs.readFileSync(icp, 'utf8')).rows;
  if (accp) db.vis = addLast(visitsFromList(fs.readFileSync(accp, 'utf8')));
  const stdp = opt.stdJson || process.env.CRM_STD_JSON;            // bảng tên chuẩn VM_STD {mã: [tên, cl|tn|npp]} như backend trả
  if (accp && stdp) { const st = JSON.parse(fs.readFileSync(stdp, 'utf8')); db.vis.acc.forEach(a => { const v = st[a[0]]; if (v) { a[9] = v[0]; a[10] = v[1]; } }); }
  const kpath = opt.kqttJson || process.env.KQTT_JSON;
  db.kqtt = kpath ? JSON.parse(fs.readFileSync(kpath, 'utf8')) : kqttFake();
  // vài gói NPP trùng số TBMT với KQTT ⇒ app phải bỏ gói KQTT tương ứng
  const pk = [...new Set(db.hv.map(z => z.tbmt.replace(/-\d+$/, '')))].slice(0, 3), tbs = [...new Set(db.kqtt.rows.map(r => r[0]))].slice(0, 3);
  pk.forEach((b, i) => db.hv.filter(z => z.tbmt.replace(/-\d+$/, '') === b).forEach((z, j) => { z.tbmt = tbs[i] + '-0' + (j + 1); }));
  db.dupTb = tbs;
  const reply = (route, url, obj) => {
    const cb = url.searchParams.get('callback'), body = JSON.stringify(obj);
    const go = () => route.fulfill({ status: 200, headers: { 'access-control-allow-origin': '*' }, contentType: cb ? 'application/javascript' : 'application/json', body: cb ? `${cb}(${body});` : body });
    return opt.lag ? new Promise(r => setTimeout(() => r(go()), opt.lag)) : go();
  };
  // thư viện Excel (cdnjs bị chặn khi kiểm thử) ⇒ file cục bộ XLSX_JS nếu có
  const xjs = opt.xlsxJs || process.env.XLSX_JS;
  await page.route(/cdnjs\.cloudflare\.com\/ajax\/libs\/xlsx\//, route => xjs && fs.existsSync(xjs)
    ? route.fulfill({ status: 200, contentType: 'application/javascript', body: fs.readFileSync(xjs, 'utf8') }) : route.abort('failed'));
  db.thumbs = 0;
  await page.route(/drive\.google\.com\/thumbnail/, route => { db.thumbs++;
    const id = new URL(route.request().url()).searchParams.get('id') || '', h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 360, 7);
    route.fulfill({ status: 200, contentType: 'image/svg+xml', body: `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h},35%,72%)"/><stop offset="1" stop-color="hsl(${(h + 40) % 360},40%,42%)"/></linearGradient></defs><rect width="400" height="300" fill="url(#g)"/><rect x="40" y="70" width="320" height="170" rx="6" fill="#fff" fill-opacity=".85"/><g fill="hsl(${h},30%,55%)">${[0, 1, 2, 3].map(i => `<rect x="${64 + i * 76}" y="96" width="48" height="40" rx="3"/><rect x="${64 + i * 76}" y="160" width="48" height="40" rx="3"/>`).join('')}</g><text x="200" y="272" font-family="Arial" font-size="18" fill="#fff" text-anchor="middle">Ảnh đi địa bàn (minh hoạ)</text></svg>` });
  });
  await page.route(/script\.google\.com/, async route => {
    const req = route.request(), url = new URL(req.url());
    if (req.resourceType && req.resourceType() === 'script' && opt.scriptFail) return route.fulfill({ status: 404, body: '' });
    let p = Object.fromEntries(url.searchParams.entries());
    if (req.method() === 'POST') { const body = req.postData() || '';
      try { p = Object.assign(p, JSON.parse(body || '{}')); } catch (e) { p = Object.assign(p, Object.fromEntries(new URLSearchParams(body).entries())); } }
    const a = p.action || ''; db.calls.push(a);
    if (url.pathname.includes(HV) || url.pathname.includes(IC)) {
      const npp = url.pathname.includes(HV) ? 'HUNGVI' : 'ICARE';
      if (a === 'winMap') return reply(route, url, { ok: true, v: '1.0', npp, sheet: 'Tender', exported: '2026-11-04 08:00', rows: npp === 'HUNGVI' ? db.hv : db.ic });
      if (a === 'kqttMap') return opt.noKqtt ? reply(route, url, { ok: false, error: 'Unknown action' }) : reply(route, url, db.kqtt);
      return reply(route, url, { ok: true, rows: [] });
    }
    if (url.pathname.includes(HUB)) {
      if (a === 'rhNotifyNow') { db.nowHub = (db.nowHub || []).concat([p]); return reply(route, url, p.tk === db.tk ? { ok: true, queued: true, pic: 'Giang' } : { ok: false, code: 'AUTH', error: 'Cần đăng nhập.' }); }
      if (a === 'rhPush') { db.pushCalls = (db.pushCalls || []).concat([{ op: p.op, app: p.app, sub: p.sub ? JSON.parse(p.sub).endpoint : '' }]); return reply(route, url, { ok: true, on: p.op !== 'off', n: 1 }); }
      if (a === 'rhNotifyList') return reply(route, url, { ok: true, items: db.rhn, unseen: db.rhn.filter(n => !n.seen).length });
      if (a === 'rhNotifySeen') { const ids = String(p.ids || '').split(','); db.rhn.forEach(n => { if (ids.includes(n.id)) n.seen = true; }); db.rhSeen.push(...ids); return reply(route, url, { ok: true, marked: ids.length }); }
      if (a === 'rhAuthStart') return reply(route, url, /@(manimedicalhanoi\.com|mani\.inc)$/.test(p.email || '') ? { ok: true, gap: 45 } : { ok: false, error: 'Email không có trong danh sách.' });
      if (a === 'rhAuthVerify') return reply(route, url, p.code === '123456' ? { ok: true, token: db.tk, exp: Date.now() + 30 * 864e5, user: { pic: picOf(p.email), email: p.email, level: 'pic' }, hasPw: !!db.pw[(p.email || '').split('@')[0]] } : { ok: false, error: 'Mã chưa đúng.' });
      /* mật khẩu (11/11/2026): POST form — db.pw[phần trước @] = mật khẩu; mật khẩu KHÔNG được nằm trên URL */
      if (/^rhAuthPw/.test(a) && url.searchParams.get('pw')) db.pwInUrl = (db.pwInUrl || 0) + 1;
      if (a === 'rhAuthPw') { db.pwCalls = (db.pwCalls || 0) + 1; const l = (p.email || '').split('@')[0];
        if (!db.pw[l]) return reply(route, url, { ok: false, code: 'NOPW', error: 'Email này chưa đặt mật khẩu. Bấm "Nhận mã qua email" để đăng nhập, sau đó đặt mật khẩu cho lần sau.' });
        return reply(route, url, db.pw[l] === p.pw ? { ok: true, token: db.tk, exp: Date.now() + 30 * 864e5, user: { pic: picOf(p.email), email: p.email, level: 'pic' }, hasPw: true } : { ok: false, code: 'PW', left: 4, error: 'Mật khẩu chưa đúng. Còn 4 lần thử (hoặc bấm "Nhận mã qua email").' }); }
      if (a === 'rhAuthPwSet') { if (p.tk !== db.tk) return reply(route, url, { ok: false, code: 'AUTH', error: 'Phiên đăng nhập đã hết hạn.' });
        if (String(p.pw || '').length < 8) return reply(route, url, { ok: false, code: 'WEAK', error: 'Mật khẩu cần ít nhất 8 ký tự.' });
        db.pw[db.me || 'mmh.product'] = p.pw; db.pwSets = (db.pwSets || 0) + 1; return reply(route, url, { ok: true, hasPw: true, message: 'Đã lưu mật khẩu — lần sau đăng nhập bằng email + mật khẩu.' }); }
      if (a === 'rhAuthRenew') { db.renews = (db.renews || 0) + 1; return reply(route, url, p.tk === db.tk ? { ok: true, token: db.tk, exp: Date.now() + 30 * 864e5, user: { pic: 'Giang', email: 'mmh.product@manimedicalhanoi.com' }, hasPw: !!db.pw['mmh.product'] } : { ok: false, code: 'AUTH', error: 'Phiên đăng nhập đã hết hạn.' }); }
      return reply(route, url, { ok: true });
    }
    if (url.pathname.includes(TI)) {   // tender-info ▸ MMH_WatchFac.gs (dữ liệu giả)
      if (p.tk !== db.tk) return reply(route, url, { ok: false, code: 'AUTH', error: 'App Theo dõi gói thầu chỉ dành cho nhân sự MMH — đăng nhập bằng email công ty.' });
      if (a === 'wFac') { db.facCalls.push(p);
        if (/Hữu nghị/.test(p.name || '')) return reply(route, url, { ok: true, v: '1.0', st: 'ask', inv: '', also: [], cands: [{ name: 'Bệnh viện Hữu nghị Đa khoa Nghệ An', prov: 'Nghệ An', n: 12 }, { name: 'Bệnh viện Hữu nghị Đa khoa tỉnh Nghệ An', prov: 'Nghệ An', n: 3 }] });
        if (!/Mắt Nghệ An/.test(p.name || '')) return reply(route, url, { ok: true, v: '1.0', st: 'none', inv: '', also: [] });
        const facOut = (o) => reply(route, url, db.facHook ? db.facHook(o) : o);   /* v61: kịch bản thử sửa dữ liệu (vd. phần không có nhà thầu trúng) */
        return facOut({ ok: true, v: '1.0', st: 'auto', id: 'csyt|' + (p.code || ''), inv: 'Bệnh viện Mắt Nghệ An', also: [], n: { open: 1, kq: 3, kh: 2, tbmt: 2, all: 9 },
          cols: ['type', 'no', 'name', 'date', 'price', 'win', 'winner', 'form', 'close', 'n'],
          pkgs: [['tbmt', 'IB2600611111', 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', '2026-11-25', 4200000000, '', '', 'Đấu thầu rộng rãi', '2026-12-09', 1],
                 ['kqdt', 'IB2600512222', 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', '2026-11-10', 900000000, 860000000, 'CÔNG TY TNHH HÙNG VĨ', 'Chào hàng cạnh tranh', '', 1],
                 ['khmt', 'PL2600333333', 'Kế hoạch LCNT vật tư y tế 2027', '2026-10-30', 6000000000, '', '', '', '', 1]],
          docs: [{ k: 'kqdt:IB2505020953', t: 'kqdt', no: 'IB2505020953', nm: 'Gói dao 2025', done: '2025-06-01 08:00', ag: 0, f: [{ n: 'IB2505020953 - Quyết định phê duyệt KQLCNT', u: 'https://drive.google.com/file/d/qd25', d: 'Quyết định phê duyệt KQLCNT', s: 'kq' }, { n: 'IB2505020953 - HSMT', u: 'https://drive.google.com/file/d/hs25', d: 'HSMT', s: 'tbmt' }] }, { k: 'kqdt:IB2600512222', t: 'kqdt', no: 'IB2600512222', nm: 'Gói thầu số 3', done: '2026-11-11 08:00', ag: 1, f: [{ n: 'IB2600512222 - Danh sách hàng hóa', u: 'https://docs.google.com/spreadsheets/d/x', d: 'Danh sách hàng hóa', s: 'kq' }, { n: 'IB2600512222 - Danh sách nhà thầu', u: 'https://docs.google.com/spreadsheets/d/y', d: 'Danh sách nhà thầu', s: 'kq' }] }],
          book: { url: 'https://docs.google.com/spreadsheets/d/book', cols: {
              win: ['Số TBMT', 'Tên gói thầu', 'Nhóm sản phẩm MMH', 'Danh mục hàng hóa', 'Ký mã hiệu', 'Số lượng', 'Đơn vị tính', 'Đơn giá trúng (VND)', 'Nhà thầu trúng', 'NPP của MMH', 'Hiệu lực HĐ đến (ước tính)', 'Còn hiệu lực?', 'Trang gói', 'Ngày phê duyệt kết quả'],
              npp: ['Số TBMT', 'Tên gói thầu', 'Tên phần/lô', 'NPP của MMH', 'Giá dự thầu (VND)', 'Kết quả', 'Nhà thầu trúng phần này', 'Lý do không đáp ứng', 'Ngày phê duyệt kết quả', 'Trang gói'],
              open: ['Số TBMT', 'Tên gói thầu', 'Nhóm sản phẩm MMH', 'Giá gói thầu (VND)', 'Đóng thầu', 'Còn (ngày)', 'Đoạn trích HSMT / tên hàng', 'NPP của MMH đã dự', 'Trang gói'] },
            win: [['IB2600512222', 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', 'MK · Dao nhãn khoa', 'Dao mổ phaco 2.8 mm', 'MSL28SH', 500, 'cái', 98000, 'CÔNG TY TNHH HÙNG VĨ', 'Hùng Vĩ', '2027-11-10', 'Còn', 'https://muasamcong.mpi.gov.vn/x', '2026-11-10']],
            npp: [['IB2600512222', 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', 'Phần 1: Dao phaco', 'Hùng Vĩ', 49000000, 'Win', '', '', '2026-11-10', 'https://muasamcong.mpi.gov.vn/x']],
            open: [['IB2600611111', 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', 'MK · Dao nhãn khoa', 4200000000, '2026-12-09', 10, 'Dao phẫu thuật nhãn khoa 15 độ, cán nhựa…', '', 'https://muasamcong.mpi.gov.vn/y']] },
          watch: db.watch, app: 'https://manimedicalhanoi.github.io/Tender-Result/theo-doi/',
          /* 04/12/2026 (v47): tiến độ từng gói — MMH_WatchPipe.gs */
          pipe: [
            { b: 'IB2600512222', name: 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', date: '2026-11-10', stage: 'kq', rel: true, hs: 'read',
              tb: { no: 'IB2600512222-00', name: 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', date: '2026-10-01', price: 900000000, close: '2026-10-15' },
              kq: { no: 'IB2600512222-00', date: '2026-11-10', price: 900000000, win: 860000000, winner: 'CÔNG TY TNHH HÙNG VĨ' },
              lines: [{ g: 'Dao phẫu thuật nhãn khoa', it: 'Dao mổ phaco 2.8 mm', s: 'Dao mổ phaco 2.8mm', ev: { v: 'ok', c: ['MSL28AB', 'MSL28SH'], q: 500, u: 'cái', pu: 120000, b: ['dao rạch', '2.8 mm'] } }],
              npp: [{ npp: 'Hùng Vĩ', lot: 'Phần 1: Dao phaco', bid: 49000000, res: 'Win', winner: '', why: '', usd: 1900 }],
              win: [{ grp: 'Dao nhãn khoa', code: 'MSL28SH', item: 'Dao mổ phaco 2.8 mm', qty: 500, unit: 'cái', price: 98000, who: 'Hùng Vĩ', end: '2027-11-10', usd: 1900, mani: 1, brand: 'MANI', npp: 'Hùng Vĩ' },
                    { grp: 'Chỉ khâu nhãn khoa', code: 'CXL-20-1812-12', item: 'Chỉ khâu tổng hợp không tiêu', qty: 40, unit: 'sợi', price: 30000, who: 'Hùng Vĩ', end: '2027-11-10', usd: 50, mani: 0, brand: 'Kim Đô', npp: 'Hùng Vĩ' }],
              docs: [{ n: 'Danh sách hàng hóa', u: 'https://docs.google.com/spreadsheets/d/x', s: 'kq' }, { n: 'Quyết định phê duyệt KQLCNT', u: 'https://drive.google.com/file/d/qd', s: 'kq' }, { n: 'HSMT - Chương V Yêu cầu kỹ thuật', u: 'https://drive.google.com/file/d/hsmt', s: 'tbmt' }, { n: 'Thông báo mời thầu', u: 'https://drive.google.com/file/d/tb', s: 'tbmt' }, { n: 'Biên bản mở thầu', u: 'https://drive.google.com/file/d/bb', s: 'mo' }],
              pg: { tbmt: 'https://muasamcong.mpi.gov.vn/web/guest/contractor-selection?render=detail-v2&no=IB2600512222', kqdt: 'https://muasamcong.mpi.gov.vn/kq' }, ev: { n: 1, ok: 1 } },
            { b: 'IB2600599999', name: 'Mua chỉ khâu phẫu thuật mắt', date: '2026-11-18', stage: 'mo', rel: true, hs: 'read',
              tb: { no: 'IB2600599999-00', name: 'Mua chỉ khâu phẫu thuật mắt', date: '2026-11-18', price: 650000000, close: '2026-12-01' },
              lines: [{ g: 'Chỉ khâu nhãn khoa', it: 'Nylon 10/0 kim spatula 3/8', ev: { v: 'ok', c: ['1406', '2002'], q: 800, u: 'sợi', pu: 145000 } }, { g: 'Chỉ khâu nhãn khoa', it: 'Polyester 5/0 hai kim 6,5 mm', ev: { v: 'no', w: 'HSMT nêu polyester, 5-0, kim 6.5 mm — không mã MANI nào khớp đủ', q: 200, u: 'sợi' } }],
              npp: [{ npp: 'Hùng Vĩ', lot: 'PP1', bid: 88000000, res: 'Pending' }], win: [], ev: { n: 2, ok: 1, no: 1 } },
            { b: 'IB2600611111', name: 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', date: '2026-11-25', stage: 'tb', rel: true, hs: 'read',
              tb: { no: 'IB2600611111-00', name: 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', date: '2026-11-25', price: 4200000000, close: '2026-12-29', form: 'Đấu thầu rộng rãi' },
              lines: [{ g: 'Dao phẫu thuật nhãn khoa', it: 'Dao 15 độ', ev: { v: 'ok', c: ['MST15', 'MST15MK'], q: 4000, u: 'cái', pu: 85000, o: ['G7'], ql: ['ISO 13485'] } }, { g: 'Chỉ khâu nhãn khoa', it: 'Nylon 10/0', ev: { v: 'gen', q: 600, u: 'sợi' } }],
              npp: [], win: [], open: { grp: 'Dao nhãn khoa', ex: 'Dao 15 độ', npp: '' }, ev: { n: 2, ok: 1, gen: 1 } },
            { b: 'IB2600655555', name: 'Mua vật tư y tế tiêu hao đợt 2', date: '2026-12-01', stage: 'tb', rel: false, hs: 'agent', ag: 2,
              tb: { no: 'IB2600655555-00', date: '2026-12-01', price: 2100000000, close: '2026-12-10' }, lines: [], npp: [], win: [] },
            { b: 'PL2600333333', name: 'Kế hoạch LCNT vật tư y tế 2027', date: '2026-10-30', stage: 'kh', rel: true, hs: 'read',
              kh: { no: 'PL2600333333', date: '2026-10-30', price: 6000000000 }, docs: [{ n: 'PL2600333333 - Quyết định phê duyệt KHLCNT', u: 'https://drive.google.com/file/d/kh' }], lines: [{ g: 'Ghim da (Manipler)', it: 'Kìm đính da 35 ghim', k: 'Quyết định phê duyệt KHLCNT', ev: { v: 'ok', c: ['AZ35WS'], q: 300, u: 'cái' } }], npp: [], win: [] }] }); }
      if (a === 'wPipe') { db.pipeCalls = (db.pipeCalls || []).concat([p]);
        if (db.bidHook) return reply(route, url, db.bidHook(p));
        return reply(route, url, { ok: true, bid: { IB2600599999: { n: 4, lots: { PP1: { n: 4, min: 80000000, npp: [['Hùng Vĩ', 2, 88000000]], top: [['CÔNG TY TNHH ABC', 80000000], ['CÔNG TY TNHH HÙNG VĨ', 88000000], ['CÔNG TY CP XYZ', 95000000]] } } } } }); }
      if (a === 'wWatch' && !p.prov) { db.watchCalls.push(p); db.watch = p.on === '0' ? null : { id: 'W1', active: true, types: ['khmt', 'tbmt', 'kqdt'], email: true }; return reply(route, url, { ok: true, watch: db.watch }); }
      if (a === 'wName') { db.nameCalls.push(p); return reply(route, url, { ok: true, saved: true }); }
      /* 30/11/2026 — tab Gói thầu (MMH_WatchArea.gs): wAll · wArea · wProv · wGrab; wWatch {prov} = theo dõi cả tỉnh */
      if (a === 'wAll') {
        const provs = ['', 'Nghệ An', 'Hà Nội', 'Thanh Hóa', 'Hồ Chí Minh', 'Đà Nẵng', 'Hưng Yên', 'Thái Bình'], invs = ['Bệnh viện Mắt Nghệ An', 'Bệnh viện Bạch Mai', 'BVĐK tỉnh Thanh Hóa', 'Bệnh viện Chợ Rẫy', 'Bệnh viện Đà Nẵng', 'TTYT huyện Yên Mỹ', 'BVĐK tỉnh Thái Bình'];
        const rows = []; let n = 0;
        [[1, 0, 18], [2, 1, 64], [3, 2, 30], [4, 3, 52], [5, 4, 22], [6, 5, 9], [7, 6, 14]].forEach(function (x) { for (let i = 0; i < x[2]; i++) { n++; rows.push([n % 3, x[1], 20260900 + 1 + (i * 7) % 28 + (i % 3) * 100, 300000 + 13000 * i, n % 3 === 2 ? 280000 : 0, 1, x[0]]); } });
        return reply(route, url, { ok: true, v: '2026-11-30 06:10', invs: invs, provs: provs, forms: ['', 'Đấu thầu rộng rãi'], rows: rows });
      }
      if (a === 'wArea') return reply(route, url, { ok: true, v: '1.0', me: db.pkMe === null ? null : (db.pkMe || { pic: 'Viet Ha', line: 'surg', lineName: 'Ngoại khoa & Nhãn khoa', area: 'Miền Bắc đến hết Đà Nẵng cũ' }),
        provs: db.pkProvs || (db.pkProvs = []), invs: [{ inv: 'Bệnh viện Mắt Nghệ An', id: 'W1' }], feedOn: true });
      if (a === 'wWatch' && p.prov) { db.watchCalls.push(p); db.pkProvs = (db.pkProvs || []).filter(function (x) { return x.prov !== p.prov; }); if (p.on !== '0') db.pkProvs.push({ prov: p.prov, alias: (p.alias || '').split(';'), id: 'WP1' });
        return reply(route, url, { ok: true, watch: p.on === '0' ? null : { id: 'WP1', active: true, prov: p.prov } }); }
      if (a === 'wProv') { db.provCalls = (db.provCalls || []).concat([p]);
        const R = [['kqdt', 'IB2600512222', 'Gói thầu số 3: Dao phẫu thuật nhãn khoa', '2026-11-10', 900000000, 860000000, 'CÔNG TY TNHH HÙNG VĨ', 'Chào hàng cạnh tranh', 'Bệnh viện Mắt Nghệ An', '', 's', 'Hùng Vĩ', 'https://drive.google.com/drive/folders/x'],
          ['tbmt', 'IB2600611111', 'Mua sắm vật tư tiêu hao phẫu thuật mắt năm 2027', '2026-11-25', 4200000000, 0, '', 'Đấu thầu rộng rãi', 'Bệnh viện Mắt Nghệ An', '2026-12-09', 's', '', ''],
          ['tbmt', 'IB2600622222', 'Mua sắm vật tư nha khoa, mũi khoan, trâm nội nha', '2026-11-20', 750000000, 0, '', 'Chào hàng cạnh tranh', 'BVĐK tỉnh Nghệ An', '2026-12-04', 'd', '', ''],
          ['kqdt', 'IB2600433333', 'Mua thuốc generic năm 2027', '2026-11-05', 12000000000, 11800000000, 'CÔNG TY CP DƯỢC A', 'Đấu thầu rộng rãi', 'BVĐK tỉnh Nghệ An', '', '', '', ''],
          ['khmt', 'PL2600333333', 'Kế hoạch LCNT vật tư y tế 2027 (chỉ khâu, dao mổ, ghim da)', '2026-10-30', 6000000000, 0, '', '', 'Bệnh viện Mắt Nghệ An', '', 's', '', '']];
        return reply(route, url, { ok: true, v: '1.0', prov: p.prov, from: p.from, cols: ['type', 'no', 'name', 'date', 'price', 'win', 'winner', 'form', 'inv', 'close', 'rel', 'npp', 'doc'], rows: R, total: R.length, watch: false }); }
      /* 30/11/2026 — Theo dõi 1 gói đến khi có kết quả (MMH_WatchFollow.gs) */
      if (a === 'wFollows') return reply(route, url, { ok: true, v: '1.0', items: Object.values(db.fol || (db.fol = {})) });
      if (a === 'wFollow') { db.folCalls = (db.folCalls || []).concat([p]); db.fol = db.fol || {};
        if (p.on === '0') delete db.fol[p.no]; else db.fol[p.no] = { no: p.no, name: p.name, inv: p.inv, prov: p.prov, grp: p.grp, at: '2026-11-30 09:00:00', st: { mo: '', ky: '', kq: '', none: 0 } };
        return reply(route, url, { ok: true, no: p.no, on: p.on !== '0', name: p.name, inv: p.inv, queued: 'vào hàng đợi', state: { mo: '', ky: '', kq: '', none: 0 } }); }
      if (a === 'wNotifyNow') { db.nowCalls = (db.nowCalls || []).concat([p]); return reply(route, url, { ok: true, v: '1.0', ref: 'S0123456789', label: p.prov ? 'Tỉnh ' + p.prov : 'Bệnh viện Mắt Nghệ An', n: 5, total: 5, cnt: { tb: 1, mo: 1, kq: 2, kh: 1 } }); }
      if (a === 'wMeet') { /* 04/12/2026: số liệu thầu kỳ họp — N (NPP dự) + bid (biên bản mở thầu: hạng giá NPP) */
        return reply(route, url, { ok: true, cols: { N: ['b', 'pic', 'npp', 'lot', 'res', 'usd', 'appr', 'inv', 'prov', 'winner', 'why', 'bid', 'grp', 'close', 'spec'] },
          N: [['IB2600099001', 'Viet Ha', 'Hùng Vĩ', 'PP1', 'P', 1200, '', 'Bệnh viện Mắt Hà Nội', 'Hà Nội', '', '', 90000000, 'Dao nhãn khoa', '2026-11-20', 'Nhãn khoa'],
              ['IB2600099002', 'Viet Ha', 'Hùng Vĩ', 'PP1', 'P', 800, '', 'Bệnh viện Bạch Mai', 'Hà Nội', '', '', 50000000, 'Dao nhãn khoa', '2026-11-22', 'Nhãn khoa']],
          bid: { IB2600099001: { n: 3, lots: { PP1: { n: 3, min: 90000000, npp: [['Hùng Vĩ', 1, 90000000]] } } }, IB2600099002: { n: 4, lots: { PP1: { n: 4, min: 40000000, npp: [['Hùng Vĩ', 3, 50000000]] } } } }, W: [], O: [], P: [] }); }
      if (a === 'wMkShare') { /* 03/12/2026: thị phần MANI từ kho Thị trường thầu (dữ liệu giả: tháng × tỉnh × nhóm SP) */
        const ym = []; const d0 = new Date(); for (let i = 0; i < 14; i++) { const x = new Date(d0.getFullYear(), d0.getMonth() - i, 1); ym.push(x.getFullYear() * 100 + x.getMonth() + 1); }
        const rows = []; ['Hà Nội', 'Nghệ An', 'Hồ Chí Minh', 'Cần Thơ', 'Đà Nẵng'].forEach((pv, j) => ym.forEach((m, i) => {
          rows.push([m, pv, 'Nhãn khoa', 'Dao nhãn khoa – Slit', 400 + 37 * i + 90 * j, 120 + 11 * i + 25 * j, (400 + 37 * i) * 52000, (120 + 11 * i) * 61000]);
          rows.push([m, pv, 'Nhãn khoa', 'Chỉ khâu nhãn khoa – Nylon', 300 + 20 * i, 45 + 3 * j, (300 + 20 * i) * 30000, (45 + 3 * j) * 34000]);
          rows.push([m, pv, 'Nha khoa', 'Trâm tay', 900, 200, 900 * 9000, 200 * 9000]); }));
        const hrows = []; [['Nghệ An', 'Bệnh viện Mắt Nghệ An', 0.25], ['Hồ Chí Minh', 'Bệnh viện Chợ Rẫy', 0.6], ['Hà Nội', 'Bệnh viện Bạch Mai', 0.1], ['Hà Nội', 'Bệnh viện Mắt Hà Nội', 0], ['Cần Thơ', 'Bệnh viện Mắt Cần Thơ', 0.4]].forEach(([pv, nm, sh]) => ym.forEach(m => {
          hrows.push([m, pv, 'Nhãn khoa', 'Dao nhãn khoa – Slit', 100, Math.round(100 * sh), nm, '']); hrows.push([m, pv, 'Nhãn khoa', 'Chỉ khâu nhãn khoa – Nylon', 50, Math.round(50 * sh / 2), nm, '']); }));
        const brows = []; rows.forEach(r => { if (/Nha khoa/.test(r[2])) return; const o = r[4] - r[5]; brows.push([r[0], r[1], r[2], r[3], 'MANI', r[5]]); brows.push([r[0], r[1], r[2], r[3], /Dao/.test(r[3]) ? 'Alcon' : 'Ethicon', Math.round(o * 0.7)]); brows.push([r[0], r[1], r[2], r[3], 'Kai', o - Math.round(o * 0.7)]); });
        return reply(route, url, { ok: true, bcols: ['ym', 'prov', 'spec', 'grp', 'brand', 'q'], brows, cols: ['ym', 'prov', 'spec', 'grp', 'q', 'mq', 'v', 'mv'], rows, hcols: ['ym', 'prov', 'spec', 'grp', 'q', 'mq', 'name', 'src'].length ? ['ym', 'prov', 'spec', 'grp', 'q', 'mq', 'name', 'src'] : [], hrows, at: '2026-12-03 10:00:00' }); }
      if (a === 'wMkFac') { db.mkfCalls = (db.mkfCalls || 0) + 1;  /* 04/12/2026 (v43): Bệnh viện × sản phẩm — dữ liệu giả */
        const C = ['id', 'name', 'prov', 'pic', 'spec', 'grp', 'st', 'pr', 'need', 'other', 'end', 'left', 'holder', 'winner', 'fu', 'rev', 'type', 'last', 'lastB', 'qLast', 'qAct', 'qMani', 'q12', 'dur', 'bid', 'win', 'lose', 'open', 'pend', 'sig', 'brands', 'up', 'brA', 'qA', 'qAM', 'aEst', 'aEnd', 'nA', 'opp', 'needV'];   /* v54: thị phần mọi gói còn hiệu lực · v66: cơ hội / nhu cầu / năm theo giá MMH (USD) */
        const mk = (id, nm, pv, pic, grp, st, pr, need, other, end, left, holder, winner, qAct, qMani, brands, up, extra) => Object.assign([id, nm, pv, pic, 'Nhãn khoa', grp, st, pr, need, other, end, left, holder, winner, '', 0, 'Bệnh viện', '2026-03-10', 'IB2600100' + id.slice(-3), qAct, qAct, qMani, qAct, 12, 2, 1, 1, '', '', '', brands, up], extra || {});
        const R = [
          mk('BV001', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 'Viet Ha', 'Dao nhãn khoa – Slit', 'A', '2 · Cao', 2400, 1800, '2027-04-30', 4, 'Alcon', 'CÔNG TY TNHH HÙNG VĨ', 2400, 600, [['Alcon', 1300], ['MANI', 600], ['BD', 500]], 98000),
          mk('BV001', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 'Viet Ha', 'Chỉ khâu nhãn khoa – Nylon', 'M', '1 · Rất cao', 1200, 1200, '2026-12-31', 0, 'Alcon', 'CÔNG TY B', 1200, 0, [['Alcon', 800], ['Ethicon', 400]], 34000, { 27: 'IB2600611111', 32: [['Alcon', 800], ['MANI', 700], ['CPT', 500]], 33: 2000, 34: 700, 35: 1, 36: '2027-06-30', 37: 3 }),
          mk('BV007', 'Bệnh viện Hữu nghị Đa khoa Nghệ An', 'Nghệ An', 'Viet Ha', 'Dao nhãn khoa – Slit', 'E', '1 · Rất cao', 1900, 1900, '2026-11-30', -1, 'Kai', 'CÔNG TY H', 0, 0, [['Kai', 1900]], 76000),
          mk('BV008', 'Bệnh viện Sản Nhi Nghệ An', 'Nghệ An', 'Viet Ha', 'Chỉ khâu nhãn khoa – Nylon', 'A', '4 · Thấp', 300, 300, '2028-02-28', 26, 'Ethicon', 'CÔNG TY I', 300, 0, [['Ethicon', 300]], 30000),
          mk('BV002', 'Bệnh viện Bạch Mai', 'Hà Nội', 'Viet Ha', 'Dao nhãn khoa – Slit', 'E', '1 · Rất cao', 5000, 5000, '2026-10-31', -1, 'Alcon', 'CÔNG TY C', 0, 0, [['Alcon', 3000], ['Kai', 2000]], 92000),
          mk('BV002', 'Bệnh viện Bạch Mai', 'Hà Nội', 'Viet Ha', 'Ghim da (kìm đính da)', 'B', '5 · Chờ kết quả', 800, 800, '', '', '3M', 'CÔNG TY D', 0, 0, [['3M', 800]], 210000, { 28: 'IB2600700001' }),
          mk('BV003', 'Bệnh viện Chợ Rẫy', 'Hồ Chí Minh', 'Khang', 'Dao nhãn khoa – Slit', 'A', '3 · Trung bình', 3600, 1400, '2027-09-30', 9, 'MANI', 'CÔNG TY TNHH Y TẾ ICARE', 3600, 2200, [['MANI', 2200], ['Alcon', 1400]], 95000),
          mk('BV003', 'Bệnh viện Chợ Rẫy', 'Hồ Chí Minh', 'Khang', 'Kìm vi phẫu', 'D', '4 · Thấp', 60, 60, '2028-01-31', 13, 'Geuder', 'CÔNG TY E', 60, 0, [['Geuder', 40], ['Vortex', 20]], 4200000),
          mk('BV004', 'Bệnh viện Mắt Cần Thơ', 'Cần Thơ', 'Khang', 'Chỉ khâu nhãn khoa – Nylon', 'C', '2 · Cao', 900, 900, '2027-03-31', 4, 'Alcon', 'CÔNG TY F', 900, 0, [['Alcon', 900]], 36000),
          mk('BV005', 'Bệnh viện Đà Nẵng', 'Đà Nẵng', 'Viet Ha', 'Dao nhãn khoa – Slit', 'A', '6 · Cần xác minh hiệu lực', 1500, 900, '', '', 'BD', 'CÔNG TY G', 1500, 600, [['BD', 900], ['MANI', 600]], 88000),
          mk('BV006', 'Bệnh viện Mắt Hà Nội', 'Hà Nội', 'Viet Ha', 'Móc mở vùng bè', 'K', '1 · Rất cao', 40, 40, '', '', '', '', 0, 0, [], 0)];
        R.forEach(r => { r[38] = Math.round((+r[9] || 0) * 1.15); r[39] = Math.round((+r[8] || 0) * 1.15); if (r[6] === 'A' && r[21]) r[15] = Math.round(r[21] * 1.15); });
        if (p.spec === 'dent') {   /* v58 (06/12/2026): kho Bệnh viện × sản phẩm nhóm Nha khoa — dữ liệu giả */
          const dk = (id, nm, pv, pic, grp, st, pr, need, end, left, holder, qAct, qMani, brands) => mk(id, nm, pv, pic, grp, st, pr, need, need, end, left, holder, 'CÔNG TY X', qAct, qMani, brands, 50000).map((v, i) => i === 4 ? 'Nha khoa' : v);
          const D = [
            dk('NK001', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', 'Viet', 'Trâm nội nha cầm tay', 'E', '1 · Rất cao', 3000, '2026-11-30', -1, 'Dentsply', 0, 0, [['Dentsply', 3000]]),
            dk('NK001', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', 'Viet', 'Mũi khoan nha khoa', 'A', '2 · Cao', 5000, '2027-03-31', 4, 'Dentsply', 5000, 800, [['Dentsply', 4200], ['MANI', 800]]),
            dk('NK002', 'Bệnh viện Đa khoa tỉnh Nghệ An', 'Nghệ An', 'Vinh', 'Trâm nội nha cầm tay', 'A', '3 · Trung bình', 900, '2027-09-30', 9, 'MANI', 900, 900, [['MANI', 900]]),
            dk('NK003', 'Bệnh viện Chợ Rẫy', 'Hồ Chí Minh', 'Phuong', 'Composite (MMG)', 'M', '1 · Rất cao', 400, '', '', '3M', 0, 0, [['3M', 400]]),
            dk('NK004', 'Bệnh viện Răng Hàm Mặt TP.HCM', 'Hồ Chí Minh', 'Phuong', 'Trâm máy nội nha', 'E', '1 · Rất cao', 1200, '2026-10-31', -1, 'Dentsply', 0, 0, [['Dentsply', 1200]]),
            dk('NK005', 'Bệnh viện Đa khoa Đà Nẵng', 'Đà Nẵng', 'Vinh', 'Mũi khoan nha khoa', 'A', '2 · Cao', 700, '2027-04-30', 5, 'Komet', 700, 0, [['Komet', 700]])];
          return reply(route, url, { ok: true, cols: C, rows: D, at: '2026-12-04 08:00:00', spec: 'dent' });
        }
        if (db.mkfHook) db.mkfHook(R);
        return reply(route, url, { ok: true, cols: C, rows: R, at: '2026-12-04 08:00:00', spec: p.spec || 'surg' }); }
      if (a === 'wSum' && /line=surg/.test(url)) return reply(route, url, { ok: true, line: 'surg', fy: 'FY68', rate: 26000, rev: { tot: { won: 100000, nw: 21000, bid: 0, exp: 0, no: 0, g: {} }, pics: {}, provs: {},   /* v75: Existing Tender — số giả, USD */
        cells: [['Nghệ An', 'Viet Ha', 'MK-DAO', 'cf', 40000, 3], ['Nghệ An', 'Viet Ha', 'MK-DAO', 'nc', 6000, 1], ['Hà Nội', 'Viet Ha', 'MK-CHI', 'nr', 5000, 2], ['Hồ Chí Minh', 'Khang', 'MK-DAO', 'cf', 39000, 4], ['Hồ Chí Minh', 'Khang', 'MK-DAO', 'nc', 10000, 2], ['Hà Nội', 'Viet Ha', 'MK-CHI', 'po', 7000, 2], ['Hồ Chí Minh', 'Khang', 'MK-DAO', 'pu', 3000, 1], ['Hồ Chí Minh', 'Khang', 'MK-DAO', 'px', 5000, 1]],
        nh: { '*|ex': 11, '*|cf': 7, '*|nc': 3, '*|nr': 2, '*|pot': 9, '*|pend': 5, '*|bid': 2, '*|po': 2, '*|pu': 1, '*|exp': 3, '*|no': 5 } } });
      if (a === 'wSum') { const z = () => ({ won: 0, bid: 0, exp: 0, no: 0, mkt: 0 });   /* 22/12/2026 (v74): doanh số nha khoa từ kho hợp đồng — số giả, USD */
        const g = (tt, mk, cp) => ({ 'NK-TRAM-TAY': { ...z(), ...tt }, 'NK-MUI-KHOAN': { ...z(), ...mk }, 'NK-COMPOSITE': { ...z(), ...cp } });
        return reply(route, url, { ok: true, line: 'dent', fy: 'FY68', rate: 26000, rev: { tot: { won: 60000, nw: 9000, bid: 4000, exp: 10000, no: 0, sg: { Rb: 4000, Re: 2500, Ne: 7500 }, g: g({ won: 40000, exp: 10000 }, { won: 15000, bid: 4000 }, { won: 5000 }) },
          pics: { Viet: { won: 35000, nw: 5000, bid: 4000, exp: 0, g: g({ won: 25000 }, { won: 10000, bid: 4000 }, {}), sg: { Rb: 4000 } } }, cells: [['Hà Nội', 'Viet', 'NK-TRAM-TAY', 'cf', 14000, 4], ['Hà Nội', 'Viet', 'NK-MUI-KHOAN', 'nc', 6000, 2], ['Nghệ An', 'Vinh', 'NK-COMPOSITE', 'nr', 3000, 1], ['Hồ Chí Minh', 'Phuong', 'NK-TRAM-TAY', 'cf', 37000, 9], ['Hà Nội', 'Viet', 'NK-MUI-KHOAN', 'bid', 4000, 1], ['Hồ Chí Minh', 'Phuong', 'NK-MUI-KHOAN', 'exp', 1000, 1], ['Nghệ An', 'Vinh', 'NK-TRAM-TAY', 'no', 9000, 3]], nh: { '*|ex': 15 }, provs: { 'Hà Nội': { won: 20000, nw: 1000, g: { 'NK-TRAM-TAY': 14000, 'NK-MUI-KHOAN': 6000 } }, 'Nghệ An': { won: 3000, nw: 0, g: { 'NK-COMPOSITE': 3000 } } } } }); }
      if (a === 'wDentMap') { db.dentMapCalls = (db.dentMapCalls || 0) + 1;
        const C = ['tbmt', 'buyer', 'prov', 'reg', 'pcode', 'pname', 'mfr', 'brand', 'country', 'unit', 'qty', 'price', 'ktype', 'win', 'lot', 'dec', 'month', 'mani', 'pkg'];
        const R = [['IB2600500001', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', 'Miền Bắc', 'JIZAI', 'Trâm máy nội nha JIZAI', 'MANI', 'JIZAI', 'Nhật Bản', 'Hộp', 120, 1650000, 'NK-TRAM-MAY · Trâm máy và dụng cụ máy nội nha', 'Công ty Nam Dũng', 'PP01', '2026-10-15', 202610, 1, 'Mua vật tư nha khoa 2027'],
          ['IB2600500001', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', 'Miền Bắc', 'TR-13', 'Mũi khoan kim cương TR-13', 'Dentsply', 'Dentsply', 'Đức', 'Cái', 500, 42000, 'NK-MUI-KHOAN · Mũi khoan nha khoa', 'Công ty X', 'PP02', '2026-10-15', 202610, 0, 'Mua vật tư nha khoa 2027'],
          ['IB2600500002', 'Bệnh viện Đa khoa tỉnh Nghệ An', 'Nghệ An', 'Miền Trung', 'K-File', 'Trâm tay K-File 25mm', 'MANI', 'MANI', 'Nhật Bản', 'Vỉ', 300, 95000, 'NK-TRAM-TAY · Trâm nội nha cầm tay', 'Công ty S.P.I', 'PP03', '2026-09-20', 202609, 1, 'Vật tư răng hàm mặt'],
          ['IB2600500003', 'Bệnh viện Chợ Rẫy', 'Hồ Chí Minh', 'Miền Nam', 'Filtek Z350', 'Composite Filtek Z350', '3M', '3M', 'Mỹ', 'Tuýp', 200, 650000, 'NK-COMPOSITE · Composite (MMG)', 'Công ty Y', '', '2026-11-02', 202611, 0, 'Vật tư nha khoa'],
          /* v58: thêm nhà thầu để thử tab Nhà thầu (cùng 1 nhà thầu viết khác nhau: "Công ty TNHH Thiết bị Nha Phát" / "CÔNG TY TNHH THIẾT BỊ NHA PHÁT") */
          ['IB2600500004', 'Bệnh viện Răng Hàm Mặt TP.HCM', 'Hồ Chí Minh', 'Miền Nam', 'ProTaper', 'Trâm máy ProTaper Gold', 'Dentsply', 'Dentsply', 'Thụy Sĩ', 'Vỉ', 400, 1900000, 'NK-TRAM-MAY · Trâm máy và dụng cụ máy nội nha', 'Công ty TNHH Thiết bị Nha Phát', 'PP01', '2026-10-05', 202610, 0, 'Vật tư nha khoa 2027'],
          ['IB2600500004', 'Bệnh viện Răng Hàm Mặt TP.HCM', 'Hồ Chí Minh', 'Miền Nam', 'K-File', 'Trâm tay K-File 21mm', 'Dentsply', 'Dentsply', 'Thụy Sĩ', 'Vỉ', 600, 120000, 'NK-TRAM-TAY · Trâm nội nha cầm tay', 'Công ty TNHH Thiết bị Nha Phát', 'PP02', '2026-10-05', 202610, 0, 'Vật tư nha khoa 2027'],
          ['IB2600500005', 'Bệnh viện Đa khoa Đà Nẵng', 'Đà Nẵng', 'Miền Trung', 'H-File', 'Trâm tay H-File MANI', 'MANI', 'MANI', 'Nhật Bản', 'Vỉ', 150, 110000, 'NK-TRAM-TAY · Trâm nội nha cầm tay', 'CÔNG TY TNHH THIẾT BỊ NHA PHÁT', 'PP01', '2026-11-12', 202611, 1, 'Vật tư răng hàm mặt'],
          ['IB2600500006', 'Bệnh viện Đa khoa tỉnh Nghệ An', 'Nghệ An', 'Miền Trung', 'Tetric', 'Composite Tetric N-Ceram', 'Ivoclar', 'Ivoclar', 'Liechtenstein', 'Tuýp', 120, 580000, 'NK-COMPOSITE · Composite (MMG)', 'Công ty Cổ phần Y tế Miền Trung', '', '2026-11-20', 202611, 0, 'Vật tư nha khoa'],
          ['IB2600500007', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', 'Miền Bắc', 'Komet', 'Mũi khoan kim cương Komet', 'Komet', 'Komet', 'Đức', 'Cái', 800, 60000, 'NK-MUI-KHOAN · Mũi khoan nha khoa', 'Công ty TNHH Meci', 'PP04', '2026-11-25', 202611, 0, 'Vật tư nha khoa 2027']];
        return reply(route, url, { ok: true, v: '1.0', cols: C, rows: R, at: '2026-11-30 08:00:00' }); }
      if (a === 'wGrab') { db.grabCalls = (db.grabCalls || []).concat([p]); return reply(route, url, { ok: true, items: [{ no: 'x' }], skipped: [] }); }
      return reply(route, url, { ok: true });
    }
    if (url.pathname.includes(DENTC)) {   // CRM Dental — Tender Map nhóm Nha khoa (dữ liệu giả)
      db.dentCalls = (db.dentCalls || []).concat([a]);
      if (/^fu/.test(a) && p.tk !== db.tk) return reply(route, url, { ok: false, code: 'AUTH', error: 'Cần đăng nhập bằng email công ty.' });
      db.dfu = db.dfu || [['2026-11-20 09:00:00', 'OP261120-AAA111', 1, 'Viet', '', '', 'Bệnh viện Răng Hàm Mặt Trung ương Hà Nội', 'Hà Nội', '', 'Vật tư nha khoa 2027', '', '', 'JIZAI 40; DIA-BURS 100', 140, 0, 3, ST[3], '2026-12-15', 'Đã gặp trưởng khoa nội nha', JSON.stringify([{ code: 'JIZAI', qty: 40, kind: 'jizai', name: 'JIZAI' }, { code: 'DIA-BURS', qty: 100, kind: 'diaburs', name: 'DIA-BURS' }]), 'r0', 'Working Map / CRM', '', 'Viet', '', 0]];
      if (a === 'fuList') return reply(route, url, { ok: true, v: '1.0', team: 'dental', me: { pic: 'Giang', local: 'mmh.product', level: 'admin', admin: true }, stages: ST, cols: COLS, rows: db.dfu });
      if (a === 'fuSave') { db.dentSaves = (db.dentSaves || []).concat([p]);
        if (p.join) return reply(route, url, { ok: true, rec: joinRec(db.dfu, p, 'Viet', 'OP261130-'), cols: COLS });
        const items = typeof p.items === 'string' ? JSON.parse(p.items) : (p.items || []);
        const id = p.case || 'OP261130-' + String(100 + db.dfu.length), rev = db.dfu.filter(r => r[1] === id).length + 1;
        const rec = ['2026-11-30 10:00:00', id, rev, 'Giang', '', p.fid || '', p.hosp, p.prov, p.addr || '', p.pkg || '', p.tbmt || '', p.ptype || '', items.map(x => x.code + ' ' + x.qty).join('; '), items.reduce((s, x) => s + (+x.qty || 0), 0), 0, +p.stage, ST[+p.stage], p.due || '', p.note || '', JSON.stringify(items), p.rid, 'Tender Map', '', p.own || '', '', 0];
        db.dfu.push(rec); return reply(route, url, { ok: true, rec, cols: COLS }); }
      if (a === 'fuVisits') return reply(route, url, db.vis);
      if (a === 'fuCrm') return reply(route, url, { ok: true, v: '1.0', acc: null });
      if (a === 'fuFcList') return reply(route, url, { ok: true, v: '1.0', team: 'dental', cols: [], rows: [], stages: [], prices: {}, priv: [], lists: {}, sync: {} });
      if (a === 'fuNews') return reply(route, url, { ok: true, v: '1.0', team: 'dental', cols: [], rows: [], base: '', last: '' });
      return reply(route, url, { ok: true });
    }
    if (url.pathname.includes(CRM)) {
      if (/^fu/.test(a) && p.tk !== db.tk) return reply(route, url, { ok: false, code: 'AUTH', error: 'Cần đăng nhập bằng email công ty.' });
      if (/^fu/.test(a) && opt.authErr) return reply(route, url, { ok: false, code: 'AUTH', error: opt.authErr });
      if (a === 'fuCrm') return reply(route, url, /Mắt Nghệ An/.test(p.hosp || '') ? { ok: true, v: '1.3', alt: 0,
        acc: { code: 'S-NA-001', name: 'Bệnh viện Mắt Nghệ An', type: 'Hospital', province: 'Nghệ An', area: 'Miền Trung', pic: 'Viet Ha' },
        visits: { n12: 6, done12: 5, total: 14, last: [{ d: '2026-10-28', pic: 'Viet Ha', act: 'Visiting', st: 'Completed', res: 'Gặp trưởng khoa, giới thiệu MSL-SH', fb: 'Quan tâm giá' }] },
        cbc: [{ name: 'BS. Trần Văn A', title: 'Trưởng khoa', spec: 'Phaco', role: 'Decision maker', inf: 'High' }], orders: { n: 2, amount: 48000000, last: '2026-09-12', prods: [['Dao Slit', 200]] } }
        : { ok: true, v: '1.3', acc: null });
      if (a === 'fuVisits') return reply(route, url, db.vis);
      if (a === 'fuVisitLog') { const ai = db.vis.acc.findIndex(x => x[0] && x[0] === p.code), L = db.vis.rows.filter(rw => rw[2] === ai).reverse();
        return reply(route, url, { ok: true, v: '1.0', acc: ai >= 0 ? { code: p.code, name: db.vis.acc[ai][1] } : null, rows: L.map(rw => ({ no: '1', d: rw[0], f: rw[0], pic: db.vis.pics[rw[1]], task: 'Customer visit', act: db.vis.acts[rw[3]], proc: 'Follow up',
          prod: 'Dao Slit', plan: 'Giới thiệu MSL28SH', res: 'Gặp trưởng khoa, demo dao Slit 2.8 mm', st: db.vis.sts[rw[4]], fb: 'Hài lòng độ sắc', next: 'Gửi báo giá', stop: '', photo: rw[7] ? 'https://drive.google.com/file/d/' + photoId(ai, db.vis.rows.indexOf(rw)) + '/view' : '', gps: rw[5] ? rw[5] + ',' + rw[6] : '', addr: '' })) }); }
      if (a === 'fuLocSave') { db.locs.push(p); const ai = db.vis.acc.findIndex(x => x[0] === p.code);
        const loc = p.op === 'clear' ? null : p.op === 'name' ? ['', '', '', '', '', 'Viet Ha', '', p.std] : [+p.lat || '', +p.lng || '', p.fid || '', p.fname || '', p.src || 'tay', 'Viet Ha', '2026-11-04 10:00', ''];
        if (ai >= 0) { db.vis.acc[ai][8] = loc; if (p.op === 'name') db.vis.acc[ai][9] = p.std; }
        return reply(route, url, { ok: true, code: p.code, loc }); }
      if (a === 'fuNews') {                                    // sổ gói mới (backend MMH_FcNews.gs) — dữ liệu giả
        const iso = d => { const x = new Date(Date.now() - d * 864e5); return x.toISOString().slice(0, 10) + ' ' + x.toISOString().slice(11, 16); };
        const rows = opt.noNews ? [] : [
          [iso(0.1), 'KQ', 'Win', '', '', 'Bệnh viện Mắt Nghệ An', 'Nghệ An', 'IB2600888002', '11/2026', 0, 'Aurolab AU-CR × 300', 'Viet Ha'],
          [iso(0.2), 'HV', 'Win', 'Pending', iso(0.2), 'Bệnh viện Đa khoa tỉnh Thái Bình', 'Hưng Yên', 'IB2600999001', '10/2026', 1, 'MSL28SH × 500', 'Viet Ha'],
          [iso(1.2), 'KQ', 'Win', '', '', 'Bệnh viện Chợ Rẫy', 'Hồ Chí Minh', 'IB2600777003', '10/2026', 1, 'MANI MST15 × 200', 'Khang'],
          [iso(3), 'IC', 'Pending', '', '', 'Bệnh viện Đa khoa Khánh Hòa', 'Khánh Hòa', 'IB2600666004', '11/2026', 0, 'MST15MK × 2034', 'Khang']];
        return reply(route, url, { ok: true, v: '1.0', days: 45, base: '2026-11-11', last: iso(0.05), cols: ['seen','src','res','prev','chg','hosp','prov','tbmt','mon','mani','sum','pic'], rows });
      }
      if (a === 'fuFcList') return reply(route, url, { ok: true, v: '1.0', fy: { fy: 68, m0: FA_M0, from: '09/2026', to: '08/2027' }, cols: FA_COLS, rows: db.fa.map(faRow), prices: FA_PRICE,
        stages: ST.slice(1, 6).concat(['Đã trúng thầu', 'Trượt thầu', 'Không tham dự', 'Tạm dừng theo dõi']), priv: ['Giới thiệu', 'Demo', 'Đề xuất từ chuyên môn', 'Ký hợp đồng mua sắm', 'Sử dụng hàng', 'Không thành công', 'Dừng theo dõi'],
        lists: { prog: ['Chưa có thông tin', 'Xây dựng danh mục', 'Yêu cầu báo giá', 'Đã phê duyệt kế hoạch', 'Đã ra HSMT', 'Đang chấm thầu', 'Đã có KQLCNT'], cfg: ['Mở', 'Khóa'], crit: ['Giá thấp', 'Chất lượng cao'], chance: ['Cao', 'Trung bình', 'Thấp'], brand: ['All', 'Mani', 'Feather'] },
        sync: { at: '2026-11-09 08:00', err: '', n: db.fa.length } });
      if (a === 'fuFcSave') {
        db.faSaves.push(p);
        let o = p.id ? db.fa.find(r => r.id === p.id) : null;
        if (p.id && !o) return reply(route, url, { ok: false, error: 'Không tìm thấy dòng ' + p.id });
        if (!o) { o = { id: 'S|261109-' + (1000 + db.fa.length) + '|' + String(p.code || '').toUpperCase(), caseId: '', kenh: p.kenh === 'Tư nhân' ? 'Tư nhân' : 'Thầu', grp: p.kenh === 'Tư nhân' ? 'Tư nhân' : (p.grp || '③ Mở mới'), pic: 'Viet Ha', npp: '', hosp: p.hosp, prov: p.prov, tbmt: '', kind: 'dao', type: '', code: '', qty: 0, dur: 12, start: '', stage: '', src: 'Sales (Tender Map)', fid: p.fid || '' }; db.fa.push(o); }
        const lock = String(o.grp).charAt(0) === '①';
        if (!lock) { if (p.code != null) o.code = String(p.code).toUpperCase(); if (p.qty != null) o.qty = +p.qty || 0; if (p.dur != null) o.dur = +p.dur || 12; if (p.start != null) o.start = p.start ? faMs(+p.start.slice(0, 4) * 12 + (+p.start.slice(5, 7) - 1)) : ''; }
        ['stage', 'prog', 'cfg', 'brand', 'crit', 'chance', 'note', 'due'].forEach(k => { if (p[k] != null) o[k] = p[k]; });
        o.kind = /^\d/.test(o.code) ? 'chi' : /^(AZ|DS)/.test(o.code) ? 'ghim' : 'dao'; faCalc(o);
        return reply(route, url, { ok: true, id: o.id, isNew: !p.id });
      }
      if (a === 'fuFcDel') { const i = db.fa.findIndex(r => r.id === p.id); if (i < 0 || !/^S\|/.test(p.id)) return reply(route, url, { ok: false, error: 'Chỉ xoá được dòng do Sales thêm.' }); db.fa.splice(i, 1); return reply(route, url, { ok: true, id: p.id }); }
      if (a === 'fuList') return reply(route, url, { ok: true, v: '1.0', me: { pic: 'Viet Ha', local: 'vietha', level: 'pic', admin: false }, stages: ST, cols: COLS, rows: db.fu });
      if (a === 'fuSave') {
        if (db.failSave > 0) { db.failSave--; return route.abort('failed'); }
        db.saves++; db.joins = (db.joins || []).concat(p.join ? [p] : []);
        const dup = db.fu.find(r => r[20] === p.rid); if (dup) return reply(route, url, { ok: true, dup: true, rec: dup, cols: COLS });
        if (p.join) return reply(route, url, { ok: true, rec: joinRec(db.fu, p, 'Viet Ha', 'FU261228-'), cols: COLS });
        let id = p.case, rev = 1;
        if (id) { const ex = db.fu.filter(r => r[1] === id); if (!ex.length) return reply(route, url, { ok: false, error: 'Không tìm thấy gói ' + id }); rev = ex.length + 1; }
        else id = 'FU261104-' + String(1000 + db.fu.length);
        /* như backend v1.10 (fuDupOf_): gói mới ở cơ sở đã có gói đang theo dõi (giai đoạn 1–6 / 11–14) cùng tên cơ sở ⇒ DUP, trừ khi force=1 */
        if (!p.case && String(p.force || '') !== '1' && opt.dupCheck) { const last = {}; db.fu.forEach(r => { if (!last[r[1]] || r[2] >= last[r[1]][2]) last[r[1]] = r; });
          const hit = Object.values(last).find(r => r[6] === p.hosp && ((+r[15] >= 1 && +r[15] <= 6) || (+r[15] >= 11 && +r[15] <= 14)));
          if (hit) { db.dups = (db.dups || 0) + 1; return reply(route, url, { ok: false, code: 'DUP', case: hit[1], error: 'Cơ sở này đã có gói đang theo dõi: ' + (hit[9] || hit[1]) + ' · ' + hit[16] + '. Gộp cập nhật vào gói đó, hoặc chọn "Vẫn tạo gói mới".' }); } }
        const KINDS = ['dao', 'chi', 'ghim', 'hook', 'forcep'];   // như backend MMH_TenderFU v1.8 (fuKind_)
        const items = (typeof p.items === 'string' ? JSON.parse(p.items) : (p.items || [])).map(x => Object.assign({}, x, { kind: KINDS.includes(String(x.kind || '').toLowerCase()) ? String(x.kind).toLowerCase() : /^chi/i.test(x.kind || '') ? 'chi' : 'dao' }));
        const d = new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 19);
        const rec = [d, id, rev, 'Viet Ha', 'vietha', p.fid || '', p.hosp, p.prov, p.addr || '', p.pkg || '', p.tbmt || '', p.ptype || '', items.map(x => x.code + ' × ' + x.qty).join('; '),
          items.reduce((s, x) => s + (+x.qty || 0), 0), +p.value || 0, +p.stage, ST[+p.stage], p.due || '', p.note || '', JSON.stringify(items), p.rid, p.src || '', p.ll || '', p.own || ''];
        db.fu.push(rec); return reply(route, url, { ok: true, rec, cols: COLS });
      }
      return reply(route, url, { ok: true });
    }
    return reply(route, url, { ok: false, error: 'mock: không rõ backend' });
  });
  return { db };
}
module.exports = { install, COLS, ST, picOf };
