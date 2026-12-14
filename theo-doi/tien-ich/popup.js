const $ = id => document.getElementById(id);
const APP = 'https://manimedicalhanoi.github.io/Tender-Result/theo-doi/';
function paint(st, c) {
  st = st || {}; c = c || {};
  $('who').textContent = c.tk ? 'Đăng nhập: ' + (st.me || c.pic || 'tài khoản MMH') + ' · v' + (st.v || '') : c.pwk ? 'Mã kích hoạt: ' + c.pwk.slice(0, 8) + '… · ' + (st.me || 'khách') : 'Chưa đăng nhập — nhập Mã kích hoạt bên dưới';
  $('pwRow').hidden = !!c.tk; document.querySelectorAll('.kqs').forEach(e => { e.hidden = !c.tk; });   // KQTT theo từ khoá chỉ cho tài khoản MMH if (document.activeElement !== $('pwk')) $('pwk').value = c.pwk || '';
  $('d1').className = 'dot ' + (st.agent ? 'on' : 'bad');
  $('s1').textContent = st.agent ? 'VNeGP Client Agent đang chạy — tải được cả file cần Agent' : 'VNeGP Client Agent chưa chạy — vẫn tải TBMT, Excel; file cần Agent chờ bật Agent';
  $('d2').className = 'dot ' + (st.busy ? 'on' : st.n ? '' : 'on');
  $('s2').textContent = st.busy ? 'Đang tải: ' + (st.job || '…') : (st.n ? st.n + ' gói chờ tải' : 'Không có gói chờ') + (st.ag ? ' · ' + st.ag + ' file cần Agent' : '');
  const D = st.day && st.day.d === new Date().toLocaleDateString('vi-VN') ? st.day : null;
  $('d3').className = 'dot ' + (D && (D.pk || D.ag) ? 'on' : '');
  $('s3').textContent = D ? 'Hôm nay máy này: ' + D.pk + ' gói · ' + D.f + ' file · ' + D.ag + ' file Agent · ' + (D.mb || 0).toFixed(1) + ' MB' + (D.er ? ' · ' + D.er + ' lỗi' : '') : 'Hôm nay máy này chưa tải file nào';
  $('msg').textContent = c.off ? 'Đang tạm dừng — bấm Bật lại' : (st.msg || '—') + (st.last ? ' · lượt cuối ' + st.last.at : '');
  $('off').textContent = c.off ? 'Bật lại' : 'Tạm dừng';
  $('show').checked = !!c.show;
  if (document.activeElement !== $('dev')) $('dev').value = c.dev || '';
  paintKq(st.kq || {}, c);
  $('log').innerHTML = (st.log || []).map(x => '<li>' + x.replace(/[<>&]/g, '') + '</li>').join('');
}
async function load() { const x = await chrome.storage.local.get(['st', 'tk', 'pwk', 'pic', 'off', 'show', 'dev']); paint(x.st, x); }
$('pwk').onchange = e => chrome.runtime.sendMessage({ t: 'set', v: { pwk: e.target.value.trim().slice(0, 40) } }, () => chrome.runtime.sendMessage({ t: 'kick' }, load));
$('go').onclick = () => chrome.runtime.sendMessage({ t: 'kick' }, () => setTimeout(load, 300));
$('off').onclick = async () => { const x = await chrome.storage.local.get('off'); chrome.runtime.sendMessage({ t: 'set', v: { off: !x.off } }, load); };
$('show').onchange = e => chrome.runtime.sendMessage({ t: 'set', v: { show: e.target.checked } }, load);
$('dev').onchange = e => chrome.runtime.sendMessage({ t: 'set', v: { dev: e.target.value.trim().slice(0, 24) } }, () => chrome.runtime.sendMessage({ t: 'kick' }, load));
$('app').onclick = () => chrome.tabs.create({ url: APP });
chrome.storage.onChanged.addListener(load);
load();

/* ───── v1.8 KQTT theo từ khoá ───── */
const esc = x => String(x == null ? '' : x).replace(/[<>&"]/g, ch => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[ch]);
const vn = iso => iso ? String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7) + '/' + String(iso).slice(0, 4) : '';
let KQ = null;
const kq = (m, cb) => chrome.runtime.sendMessage(Object.assign({ t: 'kq' }, m), r => { void chrome.runtime.lastError; cb && cb(r || {}); });
function paintKq(k, c) {
  const due = k.due || {};
  $('kq').innerHTML = k.busy
    ? 'Đang tải: <b>' + esc(k.cur || '…') + '</b> · ' + (k.done || 0) + '/' + (k.total || 0) + ' từ khoá · ' + (k.rows || 0) + ' dòng mới<br>' + esc(k.msg || '')
    : esc(k.msg || 'Tự tải kết quả trúng thầu theo từng từ khoá — bấm Đăng nhập muasamcong (tài khoản nhà thầu), đăng nhập xong tiện ích tự tải.')
      + (due.month ? '<br>Tháng ' + esc(due.month) + ': ' + (due.done ? '<b>đã cập nhật</b>' : 'chưa cập nhật') : '') + (k.n ? ' · ' + k.n + ' từ khoá' : '');
  $('kqStop').hidden = !k.busy; $('kqRun').disabled = !!k.busy;
  $('kqLogin').className = k.need ? 'pri' : ''; $('kqRun').className = k.need ? '' : 'pri';
  if (k.ctrl) $('kqCtrl').dataset.u = k.ctrl;
}
$('kqLogin').onclick = () => kq({ op: 'login' }, () => window.close());
$('kqRun').onclick = () => kq({ op: 'run' }, () => setTimeout(load, 300));
$('kqStop').onclick = () => kq({ op: 'stop' }, load);
$('kqCtrl').onclick = () => { const u = $('kqCtrl').dataset.u; if (u) chrome.tabs.create({ url: u }); else kq({ op: 'list', force: 1 }, r => r.ctrl ? chrome.tabs.create({ url: r.ctrl }) : ($('kqRes').textContent = r.error || 'Chưa mở được danh mục')); };
$('kqKw').onkeydown = e => { if (e.key === 'Enter') $('kqChk').click(); };
$('kqChk').onclick = () => {
  const kw = $('kqKw').value.trim(); if (!kw) return;
  $('kqRes').textContent = 'Đang kiểm tra…';
  kq({ op: 'check', kw }, r => {
    if (!r.ok) { $('kqRes').textContent = r.error || 'Lỗi'; return; }
    if (r.exact) { $('kqRes').innerHTML = 'Từ khoá <b>' + esc(r.exact.kw) + '</b> đã có' + (r.exact.to ? ' — dữ liệu tới <b>' + vn(r.exact.to) + '</b>' : ' — chưa tải') + '. Bấm "Cập nhật KQTT mới nhất" để tải tiếp.'; return; }
    kq({ op: 'list' }, L => {
      KQ = L; const G = (L.groups || []);
      $('kqRes').innerHTML = 'Chưa có từ khoá <b>' + esc(kw) + '</b>.' + (r.near && r.near.length ? '<div class="near">Gần giống: ' + r.near.map(x => esc(x.kw)).join(', ') + '</div>' : '')
        + '<div>Chọn sản phẩm liên quan:</div><div class="g">' + G.map(g => '<label><input type="checkbox" value="' + esc(g.c) + '"> ' + esc(g.t) + '</label>').join('') + '</div>'
        + '<div>Tải từ ngày <input type="date" id="kqFrom" value="' + esc(r.from || '2024-01-01') + '" style="font:inherit"> đến hôm nay</div>'
        + '<div class="btns" style="padding:6px 0 0"><button class="pri" id="kqAdd">Thêm và tải</button></div>';
      $('kqAdd').onclick = () => {
        const groups = [...document.querySelectorAll('#kqRes .g input:checked')].map(x => x.value);
        if (!groups.length) { alert('Chọn ít nhất 1 sản phẩm'); return; }
        kq({ op: 'add', kw, groups, from: $('kqFrom').value }, a => {
          if (!a.ok) { $('kqRes').textContent = a.error || 'Lỗi'; return; }
          $('kqRes').innerHTML = (a.exists ? 'Từ khoá đã có.' : 'Đã thêm <b>' + esc(a.kw) + '</b>.') + ' Đang tải…'; $('kqKw').value = '';
          kq({ op: 'run' }, () => setTimeout(load, 300));
        });
      };
    });
  });
};
kq({ op: 'list' }, () => setTimeout(load, 200));
