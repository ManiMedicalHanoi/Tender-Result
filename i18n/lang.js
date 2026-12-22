/* Tender Result + Tender Map — 2 bản ngôn ngữ (Tiếng Việt · English) và ô giải thích thuật ngữ khi rê chuột / chạm (22/12/2026, người dùng yêu cầu).
   · MLANG = 'vi' | 'en' (localStorage mmh_tr_lang, dùng chung 2 trang). Bản tiếng Anh của app.js / core.js / spec.js do tools/i18n/build.cjs dựng ra (*.en.js) — KHÔNG sửa tay.
   · Giải thích: phần tử có data-df="<mã>" ⇒ rê chuột, chạm biểu tượng "i" hoặc bấm Tab tới. Định nghĩa ở DF dưới đây, mỗi mã [vi, en] = [tên, là nhóm nào, cách tính, việc cần làm]. */
(function(){
'use strict';
var L='vi'; try{ L=(new URLSearchParams(location.search).get('lang')||localStorage.getItem('mmh_tr_lang')||'vi')==='en'?'en':'vi'; }catch(e){}
window.MLANG=L; window.MLC=L==='en'?'en-US':'vi-VN'; document.documentElement.lang=L;
var EN=L==='en';
window.MLSET=function(x){ try{ localStorage.setItem('mmh_tr_lang',x==='en'?'en':'vi'); }catch(e){} try{ var u=new URL(location.href); if(u.searchParams.has('lang')){ u.searchParams.delete('lang'); location.replace(u.href); return; } }catch(e){} location.reload(); };
/* năm tài chính: tháng 9 đến hết tháng 8; FY68 = 09/2026 đến 08/2027 */
var d=new Date(), fy=d.getFullYear()-1958-(d.getMonth()<8?1:0), F='FY'+fy, P='FY'+(fy-1);
var DF={
ex:[["MANI đang cung cấp","Bệnh viện đang dùng hàng MANI theo hợp đồng còn hiệu lực.","Chỉ tính phần hàng MANI trong hợp đồng, quy về một năm. Gồm hợp đồng chuyển tiếp từ năm trước và hợp đồng trúng trong năm nay.","Chăm sóc để giữ khách, theo dõi ngày hết hạn để chuẩn bị thầu lại."],
    ["Existing Tender","Hospitals using MANI under a contract that is still running.","Only the MANI share of the contract, per year. Contracts carried over from last year plus those won this year.","Retain the account and watch the expiry date for the next tender."]],
cf:[["Chuyển tiếp từ {p}","Bệnh viện MANI đã trúng thầu từ {p} trở về trước, hợp đồng vẫn còn hiệu lực trong {f}.","Phần giá trị hợp đồng còn lại, quy về một năm.",""],
    ["Carried over from {p}","MANI won the tender in {p} or earlier and the contract still runs in {f}.","The remaining contract value, per year.",""]],
wn:[["Trúng trong {f}","Bệnh viện có kết quả thầu trong {f} và MANI trúng.","Gồm 3 trường hợp: chuyển từ hãng khác sang MANI, khách MANI trúng lại, và bệnh viện chưa có lịch sử thầu nhóm hàng này.",""],
    ["Won in {f}","The tender result was published in {f} and MANI won.","Three cases: switched from another brand (New), MANI customer won again (Remaining), and no earlier tender on record.",""]],
op:[["Cơ hội thầu","Phần nhu cầu MANI chưa nắm giữ. Phần lớn là bệnh viện đang dùng hãng khác, một phần nhỏ là khách MANI đã hết hợp đồng hoặc đang thầu lại.","Bằng Đã ra hồ sơ cộng Chưa ra hồ sơ. Cộng với MANI đang cung cấp là đủ 100% thị trường.",""],
    ["Tender Opportunities","Demand MANI does not hold yet. Mostly hospitals using other brands, plus a few MANI customers whose contract has ended or is being re-tendered.","Pending Tender plus Not Yet Tendered. Together with Existing Tender this is 100% of the market.",""]],
pd:[["Đã ra hồ sơ","Bệnh viện đã phát hành hồ sơ mời thầu, chưa công bố kết quả.","Tính mọi gói có nhóm hàng của MMH, dù nhà phân phối của MMH có tham dự hay không.","Kiểm tra nhà phân phối đã nộp hồ sơ chưa, theo dõi ngày đóng thầu và kết quả."],
    ["Pending Tender","Tender documents are out, the result is not published yet.","Every tender with MMH product groups, whether or not an MMH distributor bids.","Check that the distributor has bid, watch the closing date and the result."]],
pm:[["Đang mời thầu","Đã phát hành hồ sơ mời thầu, chưa tới giờ đóng thầu.","","Nhà phân phối còn kịp nộp hồ sơ."],
    ["Open for bids","Tender documents are out and the closing time has not passed.","","The distributor can still bid."]],
pc:[["Đang chấm thầu","Đã đóng thầu, bệnh viện đang đánh giá hồ sơ.","","Không nộp thêm hồ sơ được, chờ kết quả."],
    ["Under evaluation","Bidding has closed and the hospital is evaluating the bids.","","No more bids are accepted; wait for the result."]],
nt:[["Chưa ra hồ sơ","Bệnh viện có nhu cầu nhưng chưa có gói thầu mới cho nhóm hàng này.","Gồm bệnh viện đến kỳ thầu lại và bệnh viện mà hợp đồng hiện tại còn hạn.","Đây là lúc giới thiệu sản phẩm, xây dựng cấu hình và gửi báo giá."],
    ["Not Yet Tendered","The hospital has demand, but no new tender is out for this product group.","Hospitals due for re-tender plus hospitals whose current contract still runs.","The time to introduce products, build the specification and send quotations."]],
du:[["Đến kỳ thầu lại","Hợp đồng đã hết, sẽ hết trong {f}, hoặc chưa rõ ngày hết hạn, và chưa có gói thầu mới.","","Ưu tiên tiếp cận trước: gói mới có thể ra bất cứ lúc nào."],
    ["Due for re-tender","The contract has ended, ends within {f}, or has no known expiry date, and no new tender is out.","","Approach these first: a new tender may come out at any time."]],
fr:[["Còn hạn sau {f}","Hãng khác đang cung cấp, hợp đồng còn hiệu lực sang sau {f}.","","Chưa gấp. Tiếp cận sớm để kịp xây dựng cấu hình cho lần thầu sau."],
    ["Runs beyond {f}","Another brand supplies the hospital and the contract runs past {f}.","","Not urgent. Start early to shape the next specification."]],
sx:[["Sales đã cập nhật","Bệnh viện chưa ra hồ sơ, Sales đã ghi bước làm việc và số lượng dự kiến.","Số lượng Sales nhập nhân giá MMH, tính tới hết {f}.",""],
    ["Expected","No tender yet; Sales has entered the work stage and the expected quantity.","Quantity entered by Sales times the MMH price, up to the end of {f}.",""]],
su:[["Sales chưa cập nhật","Bệnh viện có hợp đồng hết hạn trong {f} mà Sales chưa ghi thông tin.","Ước tính theo số lượng của gói thầu gần nhất nhân giá MMH.","Sales cần ghi bước làm việc và số lượng dự kiến."],
    ["Not Yet Updated","The contract ends within {f} and Sales has not entered anything yet.","Estimated from the last tender's quantity times the MMH price.","Sales should enter the work stage and the expected quantity."]],
nw:[["Chuyển từ hãng khác","Lần thầu trước bệnh viện dùng hãng khác.","",""],["New","The hospital used another brand in the previous tender.","",""]],
rn:[["MANI thầu lại","Bệnh viện đã dùng MANI, nay thầu lại.","",""],["Renew","The hospital already uses MANI and is tendering again.","",""]],
rm:[["MANI trúng lại","Bệnh viện đã dùng MANI và MANI trúng tiếp trong {f}.","",""],["Remaining","The hospital used MANI before and MANI won again in {f}.","",""]],
nh:[["Chưa có lịch sử thầu","Không tìm thấy gói thầu nào trước đó của nhóm hàng này tại bệnh viện.","",""],["No tender history","No earlier tender for this product group was found at the hospital.","",""]],
fe:[["MANI đang cung cấp, còn trên 12 tháng","Bệnh viện đang dùng MANI, hợp đồng còn dài.","","Chưa cần làm gì về thầu. Giữ liên hệ và theo dõi sử dụng."],
    ["Existing Tender, over 12 months left","The hospital uses MANI and the contract still has a long way to run.","","No tender action needed. Keep in touch and follow usage."]],
fr1:[["MANI đến kỳ thầu lại","Bệnh viện đang hoặc đã dùng MANI, hợp đồng đã hết hoặc còn không quá 12 tháng.","","Việc quan trọng nhất: giữ được khách khi thầu lại."],
    ["MANI due for re-tender","The hospital uses or used MANI; the contract has ended or has 12 months or less left.","","Top priority: keep the account at re-tender."]],
fn:[["Hãng khác đang cung cấp","Bệnh viện mua nhóm hàng này của hãng khác.","Xếp theo giá trị mỗi năm và hạn hợp đồng.","Nơi MANI có thể giành thêm. Bắt đầu từ bệnh viện sắp hết hợp đồng."],
    ["Held by other brands","The hospital buys this product group from another brand.","Sorted by yearly value and contract expiry.","Where MANI can gain share. Start with contracts about to end."]],
b5:[["Gấp","Có kế hoạch thầu mới, hoặc hợp đồng đã hết hay còn không quá 3 tháng, chưa ra hồ sơ.","",""],["Urgent","A new procurement plan is out, or the contract has ended or ends within 3 months, and no tender documents yet.","",""]],
b6:[["Chờ kết quả","Đã ra hồ sơ mời thầu hoặc đã mở thầu.","",""],["Awaiting result","Tender documents are out or bids have been opened.","",""]],
b4:[["Sớm","Hợp đồng hết trong 3 đến 6 tháng.","",""],["Soon","The contract ends in 3 to 6 months.","",""]],
b3:[["Chuẩn bị","Hợp đồng hết trong 6 đến 12 tháng.","",""],["Prepare","The contract ends in 6 to 12 months.","",""]],
b2:[["Còn xa","Hợp đồng còn trên 12 tháng.","",""],["Later","The contract has more than 12 months left.","",""]],
b1:[["Chưa rõ hạn","Chưa biết thời hạn hợp đồng.","",""],["Expiry unknown","The contract period is not known.","",""]],
ms:[["Dung lượng thị trường","Tổng lượng mua của mọi hãng trong các gói có kết quả ở kỳ đang xem.","",""],["Market size","Everything bought from all brands in tenders with a result in the selected period.","",""]],
pa:[["Giá trị trúng thầu","Số tiền bệnh viện chi theo kết quả thầu.","Đơn giá trúng thầu nhân số lượng của từng mặt hàng.",""],["Awarded value","What hospitals pay according to the tender results.","Awarded unit price times quantity, item by item.",""]],
pp:[["Giá trị theo giá MMH","Doanh số MMH có thể đạt nếu bán toàn bộ số lượng đó.","Số lượng của mọi hãng nhân giá bán bình quân của MMH cho nhà phân phối. Mọi hãng tính cùng một giá.",""],["Value at MMH price","What MMH could sell if it supplied the whole quantity.","Quantity of all brands times MMH's average price to distributors. The same price for every brand.",""]],
ac:[["MANI đang cung cấp","Thị phần MANI trong mọi hợp đồng còn hiệu lực tại ngày dữ liệu, kể cả hợp đồng trúng trước kỳ đang xem.","Hợp đồng bắt đầu tháng sau ngày có kết quả, chưa rõ thời hạn thì tạm tính 12 tháng. Thị phần phía trên chỉ tính gói có kết quả trong kỳ.",""],["MANI currently supplies","MANI's share of all contracts running on the data date, including those won before the selected period.","Contracts start the month after the result; unknown periods are taken as 12 months. The share above counts only results within the period.",""]],
bd:[["Đang tham dự thầu","Gói thầu nhà phân phối của MMH đã nộp hồ sơ, chưa có kết quả.","Doanh số nếu trúng, theo giá MMH.",""],["Bidding","Tenders where an MMH distributor has bid and the result is pending.","Sales if won, at MMH price.",""]]
};
window.MDF=DF;
var fx=function(s){ return String(s||'').replace(/\{f\}/g,F).replace(/\{p\}/g,P); }, es=function(s){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;'); };
/* chữ i nhỏ cạnh tên nhóm: máy tính rê chuột, điện thoại chạm */
window.MDI=function(k){ return DF[k] ? '&#8288;<span class="dfi" data-df="'+k+'" role="button" tabindex="0" aria-label="'+(EN?'What this means: ':'Giải thích: ')+es(fx(DF[k][EN?1:0][0]))+'"></span>' : ''; };
var CSS='.dfi{display:inline-flex;align-items:center;justify-content:center;width:13px;height:13px;margin-left:4px;border:1px solid #9DB2C6;border-radius:50%;font:italic 600 9px/1 Georgia,serif;color:#4F6B84;background:#fff;cursor:help;vertical-align:1px;flex:none;position:relative}.dfi::before{content:"i"}.dfi::after{content:"";position:absolute;inset:-10px}.dfi:hover,.dfi:focus-visible,.dfi.on{background:#2C4A5E;border-color:#2C4A5E;color:#fff;outline:none}'+
'.dfp{position:fixed;z-index:2147483000;width:max-content;max-width:min(330px,calc(100vw - 20px));background:#fff;border:1px solid #C9D6E2;border-radius:10px;box-shadow:0 10px 30px rgba(20,40,60,.18);padding:11px 13px 12px;font-size:13px;line-height:1.5;color:#33475B;text-align:left;text-transform:none;letter-spacing:0;font-weight:400;white-space:normal;pointer-events:none}.dfp b{display:block;font-size:13.5px;color:#1F3442;margin-bottom:3px}.dfp p{margin:0 0 6px}.dfp p:last-child{margin:0}.dfp u{text-decoration:none;font-weight:600;color:#2C4A5E}'+
'.lgs{display:inline-flex;vertical-align:middle;align-self:center;border:1px solid #D5DEE6;border-radius:9px;overflow:hidden;flex:none;height:32px;background:#fff}.lgs button{all:unset;box-sizing:border-box;cursor:pointer;padding:0 9px;font-size:12.5px;font-weight:600;color:#5F7181;display:flex;align-items:center}.lgs button.on{background:#1F3442;color:#fff}.lgs button:focus-visible{outline:2px solid #3A5CAA;outline-offset:-2px}';
var st=document.createElement('style'); st.textContent=CSS; document.head.appendChild(st);
var pop=null, cur=null, tm=0;
function hide(){ clearTimeout(tm); if(pop){ pop.remove(); pop=null; } if(cur){ cur.classList.remove('on'); cur=null; } }
function show(el){ var k=el.getAttribute('data-df'), D=DF[k]; if(!D) return; if(cur===el && pop) return; hide(); D=D[EN?1:0]; cur=el; el.classList.add('on');
  pop=document.createElement('div'); pop.className='dfp'; pop.setAttribute('role','tooltip');
  pop.innerHTML='<b>'+es(fx(D[0]))+'</b><p>'+es(fx(D[1]))+'</p>'+(D[2]?'<p><u>'+(EN?'Counted as:':'Cách tính:')+'</u> '+es(fx(D[2]))+'</p>':'')+(D[3]?'<p><u>'+(EN?'What to do:':'Việc cần làm:')+'</u> '+es(fx(D[3]))+'</p>':'');
  document.body.appendChild(pop); var r=el.getBoundingClientRect(), w=pop.offsetWidth, h=pop.offsetHeight, x=Math.max(10,Math.min(innerWidth-w-10,r.left+r.width/2-w/2)), y=r.bottom+8; if(y+h>innerHeight-8) y=Math.max(8,r.top-h-8); pop.style.left=x+'px'; pop.style.top=y+'px'; }
var hit=function(e){ return e.target && e.target.closest ? e.target.closest('[data-df]') : null; };
document.addEventListener('mouseover',function(e){ if(!matchMedia('(hover:hover)').matches) return; var el=hit(e); if(!el){ if(cur) hide(); return; } if(el===cur) return; clearTimeout(tm); tm=setTimeout(function(){ show(el); }, el.classList.contains('dfi')?60:260); });
document.addEventListener('mouseout',function(e){ if(!matchMedia('(hover:hover)').matches) return; var el=hit(e); if(el && !(e.relatedTarget && el.contains(e.relatedTarget))) hide(); });
document.addEventListener('click',function(e){ var el=e.target && e.target.closest ? e.target.closest('.dfi') : null; if(el){ e.preventDefault(); e.stopImmediatePropagation(); if(cur===el && pop && !matchMedia('(hover:hover)').matches) hide(); else show(el); } else hide(); },true);
document.addEventListener('focusin',function(e){ var el=hit(e); if(el && el.classList.contains('dfi') && el.matches(':focus-visible')) show(el); });
document.addEventListener('keydown',function(e){ if(e.key==="Escape" && pop){ hide(); e.stopImmediatePropagation(); } else if((e.key==='Enter'||e.key===' ') && e.target.classList && e.target.classList.contains("dfi")){ e.preventDefault(); e.stopImmediatePropagation(); show(e.target); } },true);
addEventListener('scroll',function(){ if(pop) hide(); },true);
/* nhãn tháng: T9/2026 · Sep 2026 (2 chữ số năm ⇒ Sep ’26); MLS nhận chuỗi "9/2026" */
var MON='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
window.MLM=function(m,y){ m=+m; y=y==null?'':String(y); return EN ? (MON[m-1]||m)+(y?' '+(y.length===2?'’':'')+y:'') : 'T'+m+(y?'/'+y:''); };
window.MLS=function(s){ var p=/^0?(\d{1,2})\/(\d{2,4})$/.exec(String(s||'').trim()); return p ? MLM(p[1],p[2]) : 'T'+s; };
/* chữ do máy chủ trả về (tên bước, nhóm hàng…): đổi sang tên đang dùng trên app; bản tiếng Anh thay bằng từ điển ở data.en.js */
var VM={'Đã giới thiệu tới chuyên môn':'Đã giới thiệu sản phẩm','Đang xây cấu hình':'Đang xây dựng cấu hình','Móc vùng bè':'Móc mở vùng bè'};
window.MTR=function(s){ return VM.hasOwnProperty(s) ? VM[s] : s; };
var VNR=/[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
window.KQ_TR=function(D){ var T=window.MTR; (D.groups||[]).concat(D.G||[]).forEach(function(g){ g.nameVi=g.name; g.name=T(g.name); if(g.short) g.short=T(g.short); if(EN) g.unit=T(g.unit); });
  if(!EN) return D; (D.spec||[]).forEach(function(x){ x.name=T(x.name); }); ['types','forms','brands'].forEach(function(k){ if(D[k]) D[k]=D[k].map(T); }); (D.hosps||[]).forEach(function(h){ for(var i=1;i<h.length;i++) if(typeof h[i]==='string') h[i]=T(h[i]); });
  Object.keys(D.crit||{}).forEach(function(g){ var v=D.crit[g]; (Array.isArray(v)?v:v&&typeof v==='object'?[].concat.apply([],Object.keys(v).map(function(k){ return v[k]; })):[]).forEach(function(c){ if(c && c.name){ c.name=T(c.name); if(c.mani) c.mani=T(c.mani); } }); }); (D.sig||[]).forEach(function(x){ x.name=T(x.name); });
  /* thông số từng hãng: nước theo từ điển; chữ hãng công bố lấy bản gốc (thường là tiếng Anh) thay cho bản dịch tiếng Việt */
  Object.keys(D.store||{}).forEach(function(b){ var S=D.store[b]; if(S.country) S.country=S.country.split(' · ').map(T).join(' · '); var f=function(o){ Object.keys(o||{}).forEach(function(k){ var x=o[k]; if(!x) return; if(x.vi && x.v && !VNR.test(x.v)) x.vi=x.v; else { x.vi=T(x.vi); x.v=T(x.v); } }); }; f(S.c); Object.keys(S.g||{}).forEach(function(g){ f((S.g[g]||{}).f); }); });
  return D; };
/* bản tiếng Anh của bộ tiêu chí thông số: nằm trong spec.en.json đã mã hoá theo từng câu gốc (tools/i18n/seal.cjs), mở bằng chính câu tiếng Việt trong gói dữ liệu sau đăng nhập; lỗi ⇒ giữ tiếng Việt */
window.KQ_SEAL=async function(D){ if(!EN || !window.MTRD || !(window.crypto && crypto.subtle)) return D; try{ var J=await (await fetch('../i18n/spec.en.json?v=1')).json(), te=new TextEncoder(), td=new TextDecoder(), sha=function(s){ return crypto.subtle.digest('SHA-256',te.encode(s)); }, S={}, a=function(x){ if(typeof x==='string' && x && !window.MTRD.hasOwnProperty(x)) S[x]=1; }, un=function(b){ return Uint8Array.from(atob(b),function(c){ return c.charCodeAt(0); }); };
  Object.keys(D.crit||{}).forEach(function(g){ if(Array.isArray(D.crit[g])) D.crit[g].forEach(function(c){ a(c.name); a(c.mani); }); }); (D.sig||[]).forEach(function(x){ a(x.name); }); Object.keys(D.store||{}).forEach(function(b){ var o=D.store[b], f=function(z){ Object.keys(z||{}).forEach(function(k){ if(z[k]){ a(z[k].vi); a(z[k].v); } }); }; f(o.c); Object.keys(o.g||{}).forEach(function(g){ f((o.g[g]||{}).f); }); });
  await Promise.all(Object.keys(S).map(async function(v){ try{ var h=Array.from(new Uint8Array(await sha('i|'+v))).map(function(x){ return ('0'+x.toString(16)).slice(-2); }).join('').slice(0,16); if(!J[h]) return; var b=un(J[h]), k=await crypto.subtle.importKey('raw',await sha('k|'+v),'AES-GCM',false,['decrypt']); window.MTRD[v]=td.decode(await crypto.subtle.decrypt({ name:'AES-GCM', iv:b.subarray(0,12) },k,b.subarray(12))); }catch(e){} })); }catch(e){} return D; };
/* nút chuyển ngôn ngữ */
window.MLBTN=function(){ var w=document.createElement('div'); w.className='lgs'; w.setAttribute('role','group'); w.setAttribute('aria-label',EN?'Language':'Ngôn ngữ'); w.innerHTML='<button type="button" data-lg="vi" lang="vi" title="Tiếng Việt" aria-pressed="'+!EN+'"'+(EN?'':' class="on"')+'>VI</button><button type="button" data-lg="en" lang="en" title="English" aria-pressed="'+EN+'"'+(EN?' class="on"':'')+'>EN</button>'; w.onclick=function(e){ var b=e.target.closest('[data-lg]'); if(b && b.getAttribute('data-lg')!==L) MLSET(b.getAttribute('data-lg')); }; return w; };
/* chữ có sẵn trong index.html: bản tiếng Anh ở data-en (chữ) · data-en-title · data-en-aria · data-en-ph */
window.MLHTML=function(){ if(!EN) return; document.querySelectorAll('[data-en]').forEach(function(x){ x.innerHTML=x.getAttribute('data-en'); }); [['title','title'],['aria','aria-label'],['ph','placeholder']].forEach(function(a){ document.querySelectorAll('[data-en-'+a[0]+']').forEach(function(x){ x.setAttribute(a[1],x.getAttribute('data-en-'+a[0])); }); }); };
})();
