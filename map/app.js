/* Tender Map — mã trang (tách từ index.html 04/11/2026). Đọc dữ liệu (winMap / kqttMap / fuList), bản đồ SVG, bảng bên, Theo dõi thầu, xuất. Xem DESIGN.md. */
(function(){
"use strict";
/* ═════════ CẤU HÌNH ═════════ */
var NPP = {
  HUNGVI:{ name:"Hùng Vĩ", area:"Miền Bắc", color:"#3A5CAA",
    url:"https://script.google.com/macros/s/AKfycbyL5FRVXl0Zr35ndE1PGJMGXzHOYzHjdsyQK7vHwIYhqe5owjSg3o1QtH-i8qGNBKJ-/exec" },
  ICARE: { name:"iCare",   area:"Miền Nam", color:"#0E8C7E",
    url:"https://script.google.com/macros/s/AKfycbx8xuGaBOVgLxb8JtaH25t1pcisacigDecTMLKOVaBucuDWZ7hw2W_W4IngA1nSODg4/exec" },
  /* KQTT dao toàn quốc (mọi hãng) — file tender tổng "Data xử lý", đọc qua web app Hùng Vĩ ?action=kqttMap (MMH_KqttMap.gs) */
  KQTT:  { name:"Kết quả thầu thị trường", area:"Toàn quốc", color:"#B4532A",
    url:"https://script.google.com/macros/s/AKfycbyL5FRVXl0Zr35ndE1PGJMGXzHOYzHjdsyQK7vHwIYhqe5owjSg3o1QtH-i8qGNBKJ-/exec" }
};
var SRCS = ["HUNGVI","ICARE","KQTT"], NPPS = ["HUNGVI","ICARE"];
var BOTH = "#6A57A8";                                   // tỉnh có cả 2 NPP
/* Theo dõi thầu: ghi sheet ẩn "FOLLOW UP TENDER" của backend CRM Surgical VN (MMH_TenderFU.gs) · đăng nhập email qua Training Hub */
var CRM_SURG = "https://script.google.com/macros/s/AKfycbxxckrqwkfhE0fszm1XVdpYyEHU_PCKQWMKE_2wBnMTgoJCZ-1nRZ_fhOCPXXsVfEE/exec";
var TRAINING_HUB = "https://script.google.com/macros/s/AKfycbwsX4cQEoH4LNlmcNfe8qWIM9K6EiDEXy7PjhP9bHY2citL6xHn5L1unsAlQJHyL9EP/exec";
/* Theo dõi gói thầu (backend tender-info): gói muasamcong · hồ sơ đã tải · Thông tin thầu MANI · đăng ký theo dõi chủ đầu tư (29/11/2026, MMH_WatchFac.gs) */
var TENDER_INFO = "https://script.google.com/macros/s/AKfycbwv3R7EACqtt3pQZfMWRQFilC4E0W7td8Z8xWxQW6P7UckqFjWFJSFxcOWBZknHplhQuQ/exec";
/* NHÓM (30/11/2026, người dùng: Giang cần xem cả dữ liệu nhóm Nha khoa): Ngoại & Nhãn khoa = CRM Surgical + 2 NPP nhãn khoa + KQTT dao ·
   Nha khoa = CRM Dental (cùng lệnh fu…, mmh-backend crm-dental/MMH_DentMap.gs: cơ hội thầu ⇄ Theo dõi thầu, đi địa bàn) + KQTT nha khoa (tender-info wDentMap).
   Chọn ở thanh trên (#f-team) ⇒ lưu localStorage tm_team, tải lại trang (mọi bộ nhớ đệm tách theo nhóm). Sales Nha khoa (Viet · Vinh · Phuong) mặc định Nha khoa. */
var CRM_DENT = "https://script.google.com/macros/s/AKfycbyzmhECZZfbOZUyXOK5O70ukwTgQ9DHp70MN-HUAL0wMpOptdTTbaGcvMEmcnCrCji6/exec";
var DENT_PICS = ["Viet","Vinh","Phuong"];
var TEAM_SET = (function(){ try{ var q=new URLSearchParams(location.search).get("team"); if(q==="dent"||q==="surg"){ localStorage.setItem("tm_team",q); return q; } return localStorage.getItem("tm_team")||""; }catch(_){ return ""; } })();
var DENT = TEAM_SET==="dent", TSUF = DENT ? "_dent" : "";
if(DENT){ CRM_SURG=CRM_DENT; NPP.KQTT={ name:"Kết quả thầu nha khoa", area:"Toàn quốc", color:"#B4532A", url:TENDER_INFO }; SRCS=["KQTT"]; NPPS=[]; }
function setTeam(t){ try{ localStorage.setItem("tm_team", t); var u=new URL(location.href); u.searchParams.delete("team"); u.hash=""; history.replaceState(null, "", u.pathname+u.search); }catch(_){} location.reload(); }   /* v58: bỏ neo #Tỉnh/Cơ sở rồi tải lại thật (trước: location.replace cùng URL có neo ⇒ không tải lại) */
var FY_MIN = 64;                  // KQTT có từ 01/2023 (FY64)
var FY_FROM = 67;                 // FY67 = 09/2025 – 08/2026 (mặc định "Từ FY67"; "Mọi năm" = từ FY64)
var SOON_MONTHS = 6;              // "sắp hết hạn" = còn ≤ 6 tháng
var LS_KEY = "mmh_winmap_v1"+TSUF;
/* Bộ nhớ đệm dữ liệu lớn (thầu 2 NPP + KQTT, hoạt động CRM) để ở IndexedDB, KHÔNG ở localStorage: localStorage chỉ ~5 MB và DÙNG CHUNG với
   Report Hub / CRM trên cùng tên miền (hàng đợi ghi khi mất mạng của CRM nằm ở đó) — dữ liệu KQTT toàn quốc lớn có thể làm đầy, CRM không lưu được. */
var IDB=(function(){
  var dbp=null;
  function db(){ if(!dbp) dbp=new Promise(function(res,rej){ try{ var r=indexedDB.open("tender_map",1); r.onupgradeneeded=function(){ r.result.createObjectStore("kv"); }; r.onsuccess=function(){ res(r.result); }; r.onerror=function(){ rej(r.error); }; }catch(e){ rej(e); } }); return dbp; }
  function get(k){ return db().then(function(d){ return new Promise(function(res){ try{ var q=d.transaction("kv").objectStore("kv").get(k); q.onsuccess=function(){ res(q.result||null); }; q.onerror=function(){ res(null); }; }catch(_){ res(null); } }); }).catch(function(){ return null; }); }
  function set(k,v){ return db().then(function(d){ return new Promise(function(res){ try{ var t=d.transaction("kv","readwrite"); t.objectStore("kv").put(v,k); t.oncomplete=function(){ res(true); }; t.onerror=function(){ res(false); }; }catch(_){ res(false); } }); }).catch(function(){ return false; }); }
  return { get:get, set:set };
})();
var NETDONE=false, CACHE_NPP=IDB.get(LS_KEY), CACHE_ACT=IDB.get("act"+TSUF);   /* đọc bộ nhớ đệm ngay từ đầu, song song với dựng bản đồ */

/* 34 tỉnh / thành (NQ 202/2025/QH15, hiệu lực 01/07/2025) ⇐ tỉnh cũ */
var NEW = [
 ["Hà Nội","B",["Hà Nội"]],["Bắc Ninh","B",["Bắc Ninh","Bắc Giang"]],["Quảng Ninh","B",["Quảng Ninh"]],
 ["Hải Phòng","B",["Hải Phòng","Hải Dương"]],["Hưng Yên","B",["Hưng Yên","Thái Bình"]],["Ninh Bình","B",["Ninh Bình","Nam Định","Hà Nam"]],
 ["Cao Bằng","B",["Cao Bằng"]],["Tuyên Quang","B",["Tuyên Quang","Hà Giang"]],["Lào Cai","B",["Lào Cai","Yên Bái"]],
 ["Thái Nguyên","B",["Thái Nguyên","Bắc Kạn"]],["Lạng Sơn","B",["Lạng Sơn"]],["Phú Thọ","B",["Phú Thọ","Vĩnh Phúc","Hòa Bình"]],
 ["Điện Biên","B",["Điện Biên"]],["Lai Châu","B",["Lai Châu"]],["Sơn La","B",["Sơn La"]],
 ["Thanh Hóa","T",["Thanh Hóa"]],["Nghệ An","T",["Nghệ An"]],["Hà Tĩnh","T",["Hà Tĩnh"]],["Quảng Trị","T",["Quảng Trị","Quảng Bình"]],
 ["Huế","T",["Thừa Thiên Huế"]],["Đà Nẵng","T",["Đà Nẵng","Quảng Nam"]],["Quảng Ngãi","T",["Quảng Ngãi","Kon Tum"]],
 ["Khánh Hòa","T",["Khánh Hòa","Ninh Thuận"]],["Gia Lai","T",["Gia Lai","Bình Định"]],["Đắk Lắk","T",["Đắk Lắk","Phú Yên"]],
 ["Lâm Đồng","T",["Lâm Đồng","Đắk Nông","Bình Thuận"]],
 ["Tây Ninh","N",["Tây Ninh","Long An"]],["Đồng Nai","N",["Đồng Nai","Bình Phước"]],["Hồ Chí Minh","N",["Hồ Chí Minh","Bình Dương","Bà Rịa - Vũng Tàu"]],
 ["Vĩnh Long","N",["Vĩnh Long","Bến Tre","Trà Vinh"]],["Đồng Tháp","N",["Đồng Tháp","Tiền Giang"]],["An Giang","N",["An Giang","Kiên Giang"]],
 ["Cần Thơ","N",["Cần Thơ","Hậu Giang","Sóc Trăng"]],["Cà Mau","N",["Cà Mau","Bạc Liêu"]]
];
var REGION = { B:"Miền Bắc", T:"Miền Trung", N:"Miền Nam" };
var ALIAS = { "tphcm":"hochiminh","hcm":"hochiminh","saigon":"hochiminh","thuathien":"thuathienhue","hue":"thuathienhue",
  "brvt":"bariavungtau","vungtau":"bariavungtau","daklak":"daklak","daknong":"daknong","hoabinh":"hoabinh" };

/* ═════════ TIỆN ÍCH ═════════ */
function nk(s){
  s = String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]/g,"");
  s = s.replace(/^(thanhpho|tp|tinh)/,"");
  s = s.replace(/^dac/,"dak").replace(/^dak(lak|nong)$/,"dak$1");
  return ALIAS[s] || s;
}
/* tên cơ sở y tế: bỏ dấu, mở viết tắt (BV, BVĐK, TTYT, ĐK, TW) ⇒ khoá gộp; tok() = từ có nghĩa để so khớp gần đúng */
function nw(s){ return String(s||"").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/đ/g,"d").replace(/[^a-z0-9]+/g," ").trim()
  .replace(/\brang ham mat\b/g,"rhm").replace(/\bbvdk\b/g,"benh vien da khoa").replace(/\bbvd?\b/g,"benh vien").replace(/\bttyt\b/g,"trung tam y te")
  .replace(/\bdk\b/g,"da khoa").replace(/\btw\b/g,"trung uong").replace(/\btp\b/g,"thanh pho").replace(/\bhcm\b/g,"ho chi minh").replace(/\bpk\b/g,"phong kham"); }
function hkey(s){ return nw(s).replace(/\b(tinh|thanh pho)\b/g," ").replace(/\s+/g,""); }
/* khoá chặt hơn để ghép khách CRM ⇄ danh mục: giữ "thành phố" (BV ĐK thành phố Hà Tĩnh ≠ BV ĐK tỉnh Hà Tĩnh) */
function fkey(s){ return nw(s).replace(/\btinh\b/g," ").replace(/\s+/g,""); }
var STOPW = {benh:1,vien:1,trung:1,tam:1,y:1,te:1,da:1,khoa:1,tinh:1,huyen:1,thi:1,xa:1,quan:1,khu:1,vuc:1,so:1,co:1,cua:1,va:1};
var SPECW = /^(mat|san|nhi|ung|buou|phoi|lao|than|tiet|lieu|rhm|mui|hong|tim|mach|chan|thuong|truyen|phuc|nhiet|cong|huyet|dieu|duong|uong|\d+)$/;
/* "thành phố" bỏ cả cụm (không bỏ riêng chữ "thanh": Mắt Thanh Bình ≠ Mắt Ninh Bình) */
function tok(s){ return nw(s).replace(/\bthanh pho\b/g," ").split(" ").filter(function(w){ return w && !STOPW[w]; }); }
function kindOf(s){ var k=nw(s); return /trung tam y te/.test(k)?"tt":/benh vien|benh xa/.test(k)?"bv":"x"; }
var NAMEF=[/\b(quan y|quan dan y|quan doi|quan khu|cong an|bo quoc phong)\b/, /\b(dai hoc|truong)\b/];
function sameName(a,b){
  if(kindOf(a)!==kindOf(b)) return false;
  var A={}, B={}, ia=0, ib=0, inter=0, diff=[];
  tok(a).forEach(function(w){ if(!A[w]){ A[w]=1; ia++; } }); tok(b).forEach(function(w){ if(!B[w]){ B[w]=1; ib++; } });
  if(!ia||!ib) return false;
  var na=nw(a), nb=nw(b), ta=/\bthanh pho\b/.test(na), tb=/\bthanh pho\b/.test(nb);
  if(ta!==tb && !/\b(ha noi|ho chi minh|hai phong|da nang|can tho|hue)\b/.test(ta?na:nb) && (/\btinh\b/.test(ta?nb:na) || !/\b(khu vuc|huyen|thi xa|quan|trung tam y te)\b/.test(ta?nb:na))) return false;   // "BV thành phố X" ≠ "BV (tỉnh) X" (trừ 6 TP trực thuộc TW; TTYT / khu vực đổi tên lên thành phố vẫn khớp)
  if(NAMEF.some(function(rx){ return rx.test(na)!==rx.test(nb); })) return false;    // quân y / công an, bệnh viện đại học ≠ bệnh viện thường
  var oa=tok(a).filter(function(w){ return B[w]; }), ob=tok(b).filter(function(w){ return A[w]; });
  if(oa.filter(function(w,i){ return oa.indexOf(w)===i; }).join(" ")!==ob.filter(function(w,i){ return ob.indexOf(w)===i; }).join(" ")) return false;   // Tân Bình ≠ Bình Tân
  Object.keys(A).forEach(function(w){ if(B[w]) inter++; else diff.push(w); }); Object.keys(B).forEach(function(w){ if(!A[w]) diff.push(w); });
  if(!diff.length) return true;
  if(diff.some(function(w){ return SPECW.test(w); })) return false;   // khác chuyên khoa / số hiệu ⇒ khác cơ sở
  return inter>=2 && inter===Math.min(ia,ib) && Math.abs(ia-ib)<=2;
}
/* v69 (17/12/2026, người dùng: "mọi ô tìm kiếm phải work và phải Smart Search"): tìm thông minh dùng chung —
   bỏ dấu, không phân biệt hoa thường, từ gõ theo thứ tự bất kỳ, khớp ĐẦU từ (gõ dở vẫn ra), mở viết tắt (bv, bvdk, ttyt, rhm, tw, hn, hcm, sg, dn, hp, ct, brvt…),
   từ có chữ số (số TBMT, mã sản phẩm) khớp bất kỳ đoạn nào. SM.ok(q, chữ) · SM.provs(q) = tỉnh khớp (tên mới + tên tỉnh cũ). */
var SM=(function(){
  var AB={ hn:"ha noi", hcm:"ho chi minh", tphcm:"ho chi minh", sg:"ho chi minh", saigon:"ho chi minh", dn:"da nang", hp:"hai phong", ct:"can tho", brvt:"ba ria vung tau",
    rhm:"rang ham mat", tt:"trung tam", syt:"so y te", nk:"nha khoa", mk:"mat" };
  function toks(q){ var t=nw(q).split(" ").filter(Boolean), out=[]; t.forEach(function(x){ (AB[x]||x).split(" ").forEach(function(y){ if(y) out.push(y); }); }); return out; }
  function hay(t){ var w=nw(t); return " "+w+" "+w.replace(/\brhm\b/g,"rang ham mat")+" "; }
  function okT(T, H){ return T.every(function(x){ return /\d/.test(x) ? H.replace(/ /g,"").indexOf(x)>=0 || H.indexOf(x)>=0 : H.indexOf(" "+x)>=0; }); }
  function ok(q, text){ var T=toks(q); return !T.length || okT(T, hay(text)); }
  function provs(q, lim){ var T=toks(q); if(!T.length) return [];
    return NEW.map(function(p,i){ return [i, p[0], " "+nw(p[0]+" "+(p[2]||[]).join(" "))+" "]; }).filter(function(x){ return okT(T, x[2]); })
      .sort(function(a,b){ return a[1].length-b[1].length; }).slice(0, lim||4); }
  return { toks:toks, hay:hay, okT:okT, ok:ok, provs:provs };
})();
function esc(s){ return String(s==null?"":s).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c];}); }
/* đơn vị tiền (người dùng 11/11/2026): VND ⇄ USD, tỷ giá CỐ ĐỊNH 1 USD = 26.400 VND — nút ở thanh trên, nhớ lựa chọn (localStorage tm_cur) */
/* v67 (14/12/2026, người dùng): dùng CHUNG lựa chọn + tỷ giá với Tender Result (localStorage mmh_cur {u, r}, mặc định USD · 26.000, sửa được ở nút đơn vị tiền của Tender Result) */
var MLC=window.MLC||"vi-VN", MDC=MLC==="en-US"?".":",", MTR=window.MTR||function(s){ return s; }, MDI=window.MDI||function(){ return ""; };   /* ngôn ngữ: i18n/lang.js */
var USD_RATE=26000, CUR="usd";
function curLoad(){ try{ var o=JSON.parse(localStorage.getItem("mmh_cur")||"null"); if(o){ CUR=o.u==="vnd"?"vnd":"usd"; if(+o.r>=1000&&+o.r<=100000) USD_RATE=Math.round(+o.r); } else CUR=localStorage.getItem("tm_cur")==="vnd"?"vnd":"usd"; }catch(_){} }
curLoad();
window.addEventListener("storage",function(e){ if(e.key==="mmh_cur"){ curLoad(); try{ renderFilters(); refresh(); }catch(_){} } });
/* 22/12/2026 (rà soát): cùng cách ghi số với Tender Result + email — dấu chấm phần nghìn, dấu phẩy thập phân, "triệu" (trước: $3,846 · $50.5K · $1.2M trong khi các trang khác ghi 3.846 · 50.500 · 1,2 triệu) */
function usd(v){ var u=(+v||0)/USD_RATE, a=Math.abs(u);
  if(a>=1e6) return "$"+(u/1e6).toLocaleString(MLC,{maximumFractionDigits:a>=1e7?1:2})+" triệu";
  if(a>=20) return "$"+Math.round(u).toLocaleString(MLC);
  return "$"+u.toLocaleString(MLC,{minimumFractionDigits:u?2:0,maximumFractionDigits:2}); }
function prc(v){ return CUR==="usd" ? usd(v) : nfmt(Math.round(+v||0))+" đ"; }     /* đơn giá có đơn vị */
function prn(v){ return CUR==="usd" ? usd(v) : nfmt(Math.round(+v||0)); }          /* đơn giá trong bảng (tiêu đề cột ghi đơn vị) */
function curU(){ return CUR==="usd" ? "USD" : "đ"; }
function vnd(v){ if(CUR==="usd") return usd(v); v=+v||0; if(v>=1e9) return (v/1e9).toFixed(v>=1e10?1:2).replace(".",MDC).replace(/[.,]?0+$/,"")+" tỷ"; if(v>=1e6) return Math.round(v/1e6).toLocaleString(MLC)+" tr"; return Math.round(v).toLocaleString(MLC)+" đ"; }
function nfmt(v){ return (+v||0).toLocaleString(MLC); }
function isoD(x){ x=String(x||"").trim(); var m=/^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(x); return m ? m[3]+"-"+("0"+m[2]).slice(-2)+"-"+("0"+m[1]).slice(-2) : x.slice(0,10); }   /* yyyy-mm-dd hoặc dd/mm/yyyy ⇒ yyyy-mm-dd */
function d2(iso){ if(!iso) return "—"; var p=iso.split("-"); return p[2]+"/"+p[1]+"/"+p[0]; }
function monKey(iso){ return iso ? (+iso.slice(0,4))*100 + (+iso.slice(5,7)) : 0; }
function fyOf(k){ if(!k) return 0; var y=Math.floor(k/100), m=k%100; return (m>=9 ? y+1 : y) - 1959; }   // 2025-09 → 67
function qOf(k){ var m=k%100; return Math.floor(((m+3)%12)/3)+1; }                                       // T9–11 = Q1
function addMonths(iso,n){ var d=new Date(iso+"T00:00:00"); var day=d.getDate(); d.setDate(1); d.setMonth(d.getMonth()+n); var last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate(); d.setDate(Math.min(day,last)); d.setDate(d.getDate()-1); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function today(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
function monthsBetween(a,b){ var A=new Date(a+"T00:00:00"),B=new Date(b+"T00:00:00"); return (B-A)/(30.44*864e5); }
var NOW = today(), NOWK = monKey(NOW), FY_NOW = fyOf(NOWK);
var HOVER = matchMedia("(hover: hover) and (pointer: fine)").matches;
var MQ = matchMedia("(max-width:820px)");    // điện thoại: thanh trên gọn + bảng chi tiết trượt từ dưới lên (giống CSS)
function addrFmt(s){ return String(s||"").replace(/\s*,\s*/g,", ").replace(/\s{2,}/g," ").replace(/^,\s*|,\s*$/g,"").trim(); }

/* tỉnh cũ / mới ⇒ chỉ số */
var OLD2NEW = {}, NEWIDX = {};
NEW.forEach(function(p,i){ NEWIDX[nk(p[0])]=i; p[2].forEach(function(o){ OLD2NEW[nk(o)]=i; }); });
NEWIDX[nk("Thừa Thiên Huế")] = NEWIDX[nk("Huế")];
function provOf(city, addr){
  var r=provOf0(city, addr);
  if(r && r.n===DNI && r.o!=="quangnam" && QNAM_RE.test(nw(addr))) r.o="quangnam";
  return r;
}
function provOf0(city, addr){
  var c=nk(city), i;
  if(c in OLD2NEW) return {n:OLD2NEW[c], o:c};
  if(c in NEWIDX){ i=NEWIDX[c]; return {n:i, o:oldIn(i, addr) || nk(NEW[i][2][0])}; }
  // không nhận ra ⇒ dò trong địa chỉ (tên tỉnh thường ở cuối)
  var a=nk(addr), best=null, pos=-1;
  Object.keys(OLD2NEW).forEach(function(k){ var p=a.lastIndexOf(k); if(p>pos && k.length>3){ pos=p; best=k; } });
  if(best) return {n:OLD2NEW[best], o:best};
  return null;
}
function oldIn(i, addr){
  var a=nk(addr), best=null, pos=-1;
  NEW[i][2].forEach(function(o){ var k=nk(o), p=a.lastIndexOf(k); if(p>pos){ pos=p; best=k; } });
  return best;
}

/* ═════════ DỮ LIỆU ═════════ */
var RAW = { HUNGVI:null, ICARE:null, KQTT:null }, META = { HUNGVI:null, ICARE:null, KQTT:null }, PKGS = [], UNMAPPED = [], HOSP = [], HK = {};

/* nhóm sản phẩm: dao theo tiền tố mã, chỉ khâu theo bảng mã catalogue MANI (products.js) */
var GR = [
  {k:"slit", top:"dao", name:"Dao Slit", vi:/*vi*/"Dao Slit",       sub:"MSL", c:"#0EA5E9", u:"cái"},
  {k:"stab", top:"dao", name:"Dao Stab", vi:/*vi*/"Dao Stab",       sub:"MST", c:"#6366F1", u:"cái"},
  {k:"cres", top:"dao", name:"Dao Crescent", vi:/*vi*/"Dao Crescent",   sub:"MCU", c:"#A855F7", u:"cái"},
  {k:"dao_o",top:"dao", name:"Dao khác", vi:/*vi*/"Dao khác",       sub:"",    c:"#06B6D4", u:"cái"},
  {k:"nylon",top:"chi", name:"Chỉ Nylon", vi:/*vi*/"Chỉ Nylon",      sub:"",    c:"#F59E0B", u:"sợi"},
  {k:"pp",   top:"chi", name:"Chỉ Polypropylene", vi:/*vi*/"Chỉ Polypropylene",sub:"",  c:"#10B981", u:"sợi"},
  {k:"pga",  top:"chi", name:"Chỉ PGA tự tiêu", vi:/*vi*/"Chỉ PGA tự tiêu",sub:"",    c:"#EC4899", u:"sợi"},
  {k:"silk", top:"chi", name:"Chỉ Silk", vi:/*vi*/"Chỉ Silk",       sub:"",    c:"#F97316", u:"sợi"},
  {k:"poly", top:"chi", name:"Chỉ Polyester", vi:/*vi*/"Chỉ Polyester",  sub:"",    c:"#84CC16", u:"sợi"},
  {k:"chi_o",top:"chi", name:"Chỉ khác", vi:/*vi*/"Chỉ khác",       sub:"",    c:"#CA8A04", u:"sợi"},
  {k:"other",top:"khac",name:"Sản phẩm khác", vi:/*vi*/"Sản phẩm khác",  sub:"",    c:"#94A3B8", u:""}
];
/* Nha khoa: giữ khoá nhóm lớn dao / chi (dùng khắp mã) nhưng đổi nghĩa — dao = Dụng cụ (trâm, mũi khoan), chi = Vật liệu & chỉ khâu. Mã nhóm theo Working Map (MMH-CRM wmap/products.js) */
if(DENT) GR = [
  {k:"handfile", top:"dao", name:"Trâm tay", vi:/*vi*/"Trâm tay",              sub:"", c:"#0EA5E9", u:"SP"},
  {k:"jizai",    top:"dao", name:"Trâm máy JIZAI", vi:/*vi*/"Trâm máy JIZAI",        sub:"", c:"#6366F1", u:"SP"},
  {k:"rotary",   top:"dao", name:"Trâm máy khác", vi:/*vi*/"Trâm máy khác",         sub:"", c:"#A855F7", u:"SP"},
  {k:"obt",      top:"dao", name:"Dụng cụ trám bít ống tủy", vi:/*vi*/"Dụng cụ trám bít ống tủy", sub:"", c:"#06B6D4", u:"SP"},
  {k:"diaburs",  top:"dao", name:"Mũi khoan kim cương", vi:/*vi*/"Mũi khoan kim cương",   sub:"", c:"#2563EB", u:"SP"},
  {k:"carbide",  top:"dao", name:"Mũi khoan carbide / phẫu thuật", vi:/*vi*/"Mũi khoan carbide / phẫu thuật", sub:"", c:"#0891B2", u:"SP"},
  {k:"suture",   top:"chi", name:"Chỉ khâu nha khoa", vi:/*vi*/"Chỉ khâu nha khoa",     sub:"", c:"#F59E0B", u:"SP"},
  {k:"composite",top:"chi", name:"Composite", vi:/*vi*/"Composite",             sub:"", c:"#10B981", u:"SP"},
  {k:"bond",     top:"chi", name:"Keo dán", vi:/*vi*/"Keo dán",        sub:"", c:"#EC4899", u:"SP"},
  {k:"bleach",   top:"chi", name:"Tẩy trắng", vi:/*vi*/"Tẩy trắng",             sub:"", c:"#F97316", u:"SP"},
  {k:"dao_o",    top:"dao", name:"Dụng cụ khác", vi:/*vi*/"Dụng cụ khác",          sub:"", c:"#94A3B8", u:"SP"},
  {k:"chi_o",    top:"chi", name:"Vật liệu khác", vi:/*vi*/"Vật liệu khác",         sub:"", c:"#CA8A04", u:"SP"},
  {k:"other",    top:"khac",name:"Sản phẩm khác", vi:/*vi*/"Sản phẩm khác",         sub:"", c:"#94A3B8", u:""}
];
var GK={}; GR.forEach(function(g){ GK[g.k]=g; });
var TOPS=DENT ? {dao:{name:"Dụng cụ nha khoa",u:"SP"},chi:{name:"Vật liệu & chỉ khâu nha khoa",u:"SP"},khac:{name:"Khác",u:""}}
  : {dao:{name:"Dao nhãn khoa",u:"cái"},chi:{name:"Chỉ khâu nhãn khoa",u:"sợi"},khac:{name:"Khác",u:""}};
/* nhóm SP nha khoa của 1 dòng KQTT: mã nhóm MMH (NK-…) do tender-info gửi + tên hàng */
function dentGrp(t, code, name){
  var s=String(t||"").toUpperCase(), n=(String(code||"")+" "+String(name||"")).toLowerCase();
  if(/TRAM-TAY/.test(s)) return "handfile";
  if(/TRAM-MAY/.test(s)) return /jizai/.test(n) ? "jizai" : "rotary";
  if(/TRAM-BIT/.test(s)) return "obt";
  if(/MUI-KHOAN/.test(s)) return /carbide|tungsten|thép|thep|phẫu thuật|surgical|1559/.test(n) ? "carbide" : "diaburs";
  if(/NK-CHI/.test(s)) return "suture";
  if(/COMPOSITE/.test(s)) return "composite";
  if(/KEO-DAN/.test(s)) return "bond";
  if(/TAY-TRANG/.test(s)) return "bleach";
  if(/jizai/.test(n)) return "jizai"; if(/trâm|tram|file|reamer/.test(n)) return "handfile"; if(/khoan|bur/.test(n)) return "diaburs";
  if(/composite/.test(n)) return "composite"; if(/bond|keo dán/.test(n)) return "bond"; if(/tẩy trắng|bleach|whiten/.test(n)) return "bleach"; if(/chỉ|suture/.test(n)) return "suture";
  return "other";
}
function sutOf(code){ var m=String(code||"").toUpperCase().match(/^(\d{3,5}[A-Z]?)/); if(!m||!window.MANI_SUT) return null; return window.MANI_SUT[m[1]]||window.MANI_SUT[m[1].replace(/[A-Z]$/,"")]||null; }
function grpOf(code){
  var s=String(code||"").trim().toUpperCase();
  if(/^M[A-Z]/.test(s)){ if(/^MSL/.test(s)) return "slit"; if(/^MST/.test(s)) return "stab"; if(/^MCU/.test(s)) return "cres"; return "dao_o"; }
  if(/^\d/.test(s)){ var e=sutOf(s); return e ? ({N:"nylon",P:"pp",G:"pga",S:"silk",E:"poly"}[e[0]]||"chi_o") : "chi_o"; }
  return "other";
}
function catOf(code){ return GK[grpOf(code)].top; }
function knifeOf(code){
  var s=String(code||"").toUpperCase(), t=[];
  if(/MSL/.test(s)) t.push("Slit"); if(/MST/.test(s)) t.push("Stab"); if(/MCU/.test(s)) t.push("Crescent"); if(/MVR/.test(s)) t.push("MVR");
  return t.join(" · ");
}
/* hàng của action=winMap (đủ dao + chỉ) hoặc feed mặc định (chỉ dao) ⇒ dạng chung */
function normRow(r, npp){
  if(r.approveISO !== undefined || r.pcodeRaw !== undefined){
    return { npp:npp, tbmt:r.tbmtRaw||r.tbmt||"", hospital:r.hospital, city:r.city, address:"", tender:"", project:"",
      approve:r.approveISO||"", month:+r.month||0, signed:"", dur:+r.durationMonths||12, pcode:r.pcodeRaw||"",
      qty:+r.qty||0, price:+r.price||0, unit:"Cái", result:r.result||"", wonQty:+r.qty||0, wonPrice:+r.price||0, total:0,
      bidOpen:r.effISO||"", bidClose:"", note:"", link:"", row:r.row };
  }
  var o={}; for(var k in r) o[k]=r[k]; o.npp=npp; return o;
}
/* số TBMT / KHLCNT trong 1 chuỗi (kho ghi "N|Hùng Vĩ|…" khi gói chưa có số ⇒ không hiện mã nội bộ) */
function tbNos(t){ var m=String(t||"").toUpperCase().match(/\b(?:IB|PL|DC)\d{8,}/g); return m ? m.filter(function(x,i){ return m.indexOf(x)===i; }).join(", ") : ""; }
function tbNorm(t){ return String(t||"").replace(/\s+/g,"").toUpperCase().replace(/-\d{1,2}$/,""); }
var MANI_RE=/^M(SL|ST|SS|SP|VR|PK|CU|CD|CS|CB|RS|GL|LR|DP)\d/i;
function isMani(it){ return !!it.mani || /mani/i.test((it.mfr||"")+" "+(it.brand||"")) || MANI_RE.test(String(it.code||"")); }
/* hàng KQTT (cols + rows mảng) ⇒ đối tượng */
function kqRows(){
  var d=RAW.KQTT; if(!d || !Array.isArray(d.cols) || !Array.isArray(d.rows)) return [];
  var C={}; d.cols.forEach(function(c,i){ C[c]=i; });
  return d.rows.map(function(r){ var o={}; for(var k in C) o[k]=r[C[k]]; return o; });
}
function kqGrp(type, code, name){
  if(DENT) return dentGrp(type, code, name);
  if(/^M(SL|ST|CU)/i.test(String(code||""))) return grpOf(code);
  var s=String(type||"").toLowerCase();
  return /slit/.test(s)?"slit" : /stab|straight/.test(s)?"stab" : /cres/.test(s)?"cres" : "dao_o";
}
var KQ_SKIP=0, HBYP={};
function buildPackages(){
  PKGS=[]; UNMAPPED=[]; HOSP=[]; HK={}; HBYP={};
  var map={}, nppTb={};
  NPPS.forEach(function(n){
    (RAW[n]||[]).forEach(function(r0){
      var r=normRow(r0,n);
      var tb=String(r.tbmt||"").replace(/\s+/g,"").replace(/-\d{1,2}$/,"");
      if(tb) nppTb[tbNorm(tb)]=1;
      var key=n+"|"+(tb||"H:"+nk(r.hospital))+"|"+nk(r.hospital);
      var p=map[key];
      if(!p){
        p=map[key]={ key:key, npp:n, tbmt:tb, tbmtRaw:[], hospital:r.hospital||"(chưa ghi bệnh viện)", city:r.city, address:r.address||"",
          tender:r.tender||"", project:r.project||"", approve:"", month:0, signed:r.signed||"", dur:0, bidOpen:r.bidOpen||"",
          items:[], results:{}, link:r.link||"", note:"" };
        PKGS.push(p);
      }
      if(r.tbmt && p.tbmtRaw.indexOf(r.tbmt)<0) p.tbmtRaw.push(r.tbmt);
      if(!p.approve && r.approve) p.approve=r.approve;
      if(!p.month && r.month) p.month=+r.month;
      if(!p.dur && r.dur) p.dur=+r.dur;
      if(!p.link && r.link) p.link=r.link;
      if(!p.address && r.address) p.address=r.address;
      if(!p.tender && r.tender) p.tender=r.tender;
      if(r.note && p.note.indexOf(r.note)<0) p.note += (p.note?" · ":"")+r.note;
      var won = r.result==="Win";
      var q = won ? (+r.wonQty||+r.qty||0) : (+r.qty||0);
      var pr= won ? (+r.wonPrice||+r.price||0) : (+r.price||0);
      var tot = +r.total||0; if(tot && tot<1e5) tot*=1000;   // cột Total Amount: Sheet trả đồng, bản xuất Excel ghi nghìn đồng
      var val = q*pr || tot;
      var g=grpOf(r.pcode||r.wonProduct);
      p.items.push({ code: (won && r.wonProduct) ? r.wonProduct : r.pcode, offer:r.pcode, qty:q, price:pr, value:val, unit:r.unit||"",
        result:r.result||"", g:g, cat:GK[g].top, knife:knifeOf(r.pcode), mfr:"MANI" });
      p.results[r.result||"(trống)"]=1;
    });
  });
  /* KQTT toàn quốc: bỏ cả gói khi số TBMT đã có ở file NPP (iCare / Hùng Vĩ) */
  var skip={};
  kqRows().forEach(function(r){
    var tb=tbNorm(r.tbmt);
    if(tb && nppTb[tb]){ skip[tb]=1; return; }
    var key="KQTT|"+(tb||"H:"+hkey(r.buyer))+"|"+hkey(r.buyer), p=map[key];
    if(!p){
      p=map[key]={ key:key, npp:"KQTT", tbmt:tb, tbmtRaw:tb?[tb]:[], hospital:r.buyer||"(chưa ghi bên mời thầu)", city:r.prov||"", address:r.loc||"",
        tender:"", project:"", approve:"", month:0, signed:"", dur:0, bidOpen:"", items:[], results:{Win:1}, link:"", note:"", pkgName:r.pkg||"",
        kq:{ method:r.method||"", decNo:r.decNo||"", bidders:+r.bidders||0, pub:r.pub||"", exp:"" } };
      PKGS.push(p);
    }
    if(!p.approve && (r.dec||r.pub)) p.approve=r.dec||r.pub;
    if(+r.month > p.month) p.month=+r.month;
    if(!p.dur && +r.dur) p.dur=+r.dur;
    if(r.exp && r.exp>p.kq.exp) p.kq.exp=r.exp;
    if(!p.kq.decNo && r.decNo) p.kq.decNo=r.decNo;
    var q=+r.qty||0, pr=+r.price||0, g=kqGrp(r.ktype, r.pcode, r.pname);
    p.items.push({ code:String(r.pcode||"").trim()||"—", offer:r.pcode, qty:q, price:pr, value:q*pr, unit:r.unit||"", result:"Win", g:g, cat:DENT?GK[g].top:"dao", mani:+r.mani===1, winner:r.win||"",
      knife:String(r.ktype||"").replace(/\s*knife/i,"").replace(/^cresent$/i,"Crescent"), mfr:r.mfr||"", brand:r.brand||"", pname:r.pname||"", country:r.country||"" });
  });
  KQ_SKIP=Object.keys(skip).length;
  PKGS.forEach(function(p){
    if(p.npp==="KQTT") p.tender = DENT && p.pkgName ? p.pkgName+(p.tbmt?" · "+p.tbmt:"") : "Kết quả thầu "+(p.tbmt||"")+(p.kq.decNo?" · Quyết định "+p.kq.decNo:"");
    p.dur = p.dur || 12;
    var sk = p.npp==="KQTT" ? (p.month || monKey(p.approve)) : (p.approve ? monKey(p.approve) : (p.month || (p.signed ? monKey(p.signed) : 0)));
    p.sk = sk; p.fy = fyOf(sk); p.q = sk ? qOf(sk) : 0;
    p.res = p.results.Win ? "Win" : p.results.Pending ? "Pending" : p.results.Fail ? "Fail" : p.results.Cancel ? "Cancel" : "";
    p.end = (p.kq && p.kq.exp) ? p.kq.exp : p.approve ? addMonths(p.approve, p.dur) : "";
    if(p.res!=="Win") p.status = "";
    else if(!p.end) p.status = "na";
    else if(p.end < NOW) p.status = "bad";
    else if(monthsBetween(NOW,p.end) <= SOON_MONTHS) p.status = "warn";
    else p.status = "ok";
    var pv = provOf(p.city, p.address);
    if(pv){ p.ni=pv.n; p.oi=pv.o; p.reg=NEW[pv.n][1]; } else { p.ni=-1; UNMAPPED.push(p); return; }
    var hk=p.ni+"|"+hkey(p.hospital), h=HK[hk];
    if(!h){ h=(HBYP[p.ni]||[]).filter(function(x){ return sameName(x.name, p.hospital); })[0]; if(h) HK[hk]=h; }   // tên gần đúng ⇒ cùng cơ sở
    if(!h){ h=HK[hk]={key:hk, name:p.hospital, ni:p.ni, oi:p.oi, address:p.address, pk:[], npps:{}}; HOSP.push(h); (HBYP[p.ni]=HBYP[p.ni]||[]).push(h); }
    if(!h.address && p.address) h.address=p.address;
    h.pk.push(p); h.npps[p.npp]=1; p.h=h;
  });
  buildFac();
  placeHosp();
}
/* ═════════ DANH MỤC CƠ SỞ Y TẾ (csyt.js) — nối với bệnh viện có gói thầu ═════════ */
var FAC=[], FBYP={}, FID={};
var CT = (window.CSYT&&CSYT.types)||{bv:"Bệnh viện",ttyt:"Trung tâm Y tế",pkkv:"Phòng khám đa khoa khu vực",dv:"Đơn vị mua sắm",khac:"Cơ sở khác"};
/* CÔNG LẬP / TƯ NHÂN (người dùng 05/11/2026): danh mục csyt.js cột own (tools/csyt_own.py) + bảng tên chuẩn CRM (VM_STD ⇒ ACT.build).
   Tư nhân mua sắm theo HỢP ĐỒNG MUA SẮM (không qua đấu thầu công) ⇒ theo dõi bằng giai đoạn mua sắm 11–19, không hiện "hợp đồng thầu". */
var PVCOL="#7C3AED";
function isPv(f){ return !!f && (f.t==="tn" || !!f.pv); }
var PVNAME=/\b(quoc te|international|vinmec|hoan my|tam anh|hong ngoc|thu cuc|medlatec|cong ty|co phan|columbia|family medical|hanh phuc|phuong dong|an viet|thien hanh|xuyen a|hitec|dnd|viet nhat|ky thuat cao|tam tri|phap viet|trieu an|van phuc|nam viet|yersin|sai gon ito|mat sai gon)\b/;
function ownOk(pv){ return F.own==="all" || (pv ? F.own==="tn" : F.own==="cl"); }
var CSP = (window.CSYT&&CSYT.spec)||{};
function facAdd(f){ FAC.push(f); FID[f.id]=f; (FBYP[f.ni]=FBYP[f.ni]||[]).push(f); return f; }
function buildFac(){
  FAC=[]; FBYP={}; FID={};
  var C=window.CSYT;
  if(C && C.rows){
    var ix={}; C.cols.forEach(function(c,i){ ix[c]=i; });
    C.rows.forEach(function(r){
      var ni=NEWIDX[nk(r[ix.p])]; if(ni==null) return;
      facAdd({ id:r[ix.id], name:r[ix.n], t:r[ix.t]||"khac", sp:r[ix.sp]||"", lv:r[ix.lv]||"", ni:ni, oi:r[ix.o]?nk(r[ix.o]):"", addr:r[ix.a]||"",
        ll:(r[ix.lat]!==""&&r[ix.lat]!=null)?[+r[ix.lng],+r[ix.lat]]:null, beds:r[ix.beds]||"", rank:r[ix.rank]||"", src:r[ix.src]||"",
        alias:r[ix.alias]?String(r[ix.alias]).split("|"):[], h:null, pv:r[ix.own]==="tn"?1:0, pv0:r[ix.own]==="tn"?1:0 });
    });
  }
  HOSP.forEach(function(h){
    var list=FBYP[h.ni]||[], k=hkey(h.name);
    var k2=fkey(h.name), f=list.filter(function(x){ return fkey(x.name)===k2; })[0] || list.filter(function(x){ return x.alias.some(function(a){ return fkey(a)===k2; }); })[0]
       || list.filter(function(x){ return hkey(x.name)===k; })[0] || list.filter(function(x){ return x.alias.some(function(a){ return hkey(a)===k; }); })[0]
       || list.filter(function(x){ return sameName(x.name, h.name); })[0];
    if(!f) f=facAdd({ id:"H:"+h.key, name:h.name, t:kindOf(h.name)==="tt"?"ttyt":kindOf(h.name)==="bv"?"bv":"khac", sp:"", lv:"", ni:h.ni, oi:h.oi, addr:h.address||"", ll:null, src:"tender", alias:[], h:null, pv:PVNAME.test(nw(h.name))?1:0 });
    if(!f.h) f.h=h;
    h.f=f;
    if(f.addr && (!h.address || /^(tỉnh|thành phố)\b/i.test(h.address))) h.address=f.addr;
  });
}
/* cơ sở chưa có gói thầu ⇒ tạo "bệnh viện" rỗng để mở cùng một màn hình chi tiết */
function hospOf(f){
  if(f.h) return f.h;
  var h={ key:"F|"+f.id, name:f.name, ni:f.ni, oi:f.oi||nk(NEW[f.ni][2][0]), address:f.addr||"", pk:[], npps:{}, f:f, empty:true };
  var a = f.ll ? {ll:f.ll, o:f.oi||h.oi} : anchorOf(h);
  if(a.o) h.oi=a.o;
  h.xy = a.ll ? [px(a.ll[0]),py(a.ll[1])] : (PROV[h.ni]?PROV[h.ni].info.c.slice():[500,500]);
  f.h=h; HK[h.key]=h; return h;
}
/* vị trí bệnh viện: quận / huyện hoặc phường / thị trấn trong địa chỉ (vn-dist.js) ⇒ tên quận trong tên BV ⇒ tâm tỉnh cũ */
var WCACHE={};
function wardsOf(o){ if(WCACHE[o]) return WCACHE[o]; var str=(window.VN_WARD||{})[o]||""; WCACHE[o]=str?str.split(";").map(function(x){ var f=x.split(","); return {t:f[0][0], w:f[0].slice(1), d:+f[1], ll:[+f[2],+f[3]]}; }):[]; return WCACHE[o]; }
function lastPos(a,key){ var re=new RegExp(key+(/\d$/.test(key)?"(?!\\d)":""),"g"), m, p=-1; while((m=re.exec(a))){ p=m.index; } return p; }
function anchorOf(h){
  var olds=[h.oi].concat(NEW[h.ni][2].map(nk).filter(function(k){ return k!==h.oi; })), D=window.VN_DIST||{};
  var a=nk(h.address).replace(/(phuong|quan)0+(\d)/g,"$1$2"), n=nk(h.name), best=null, ward=null;
  olds.forEach(function(o){ (D[o]||[]).forEach(function(d,di){ if(d[0].length<3) return; var p=lastPos(a,d[0]); if(p>=0&&(!best||p>best.p||(p===best.p&&d[0].length>best.d[0].length))) best={p:p,d:d,di:di,o:o}; }); });
  olds.forEach(function(o){ wardsOf(o).forEach(function(w){ if(best&&(o!==best.o||w.d!==best.di)) return; var p=lastPos(a,(w.t==="p"?"phuong":"thitran")+w.w); if(p>=0&&(!ward||p>ward.p)) ward={p:p,w:w,o:o}; }); });
  if(ward) return {key:ward.o+"|"+ward.w.d+"|"+ward.w.w, ll:ward.w.ll, o:ward.o};
  if(best) return {key:best.o+"|"+best.d[0], ll:[best.d[1],best.d[2]], o:best.o};
  var bn=null; olds.forEach(function(o){ (D[o]||[]).forEach(function(d){ if(d[0].length>=4&&n.indexOf(d[0])>=0&&(!bn||d[0].length>bn.d[0].length)) bn={d:d,o:o}; }); });
  if(bn) return {key:bn.o+"|"+bn.d[0], ll:[bn.d[1],bn.d[2]], o:bn.o};
  return {key:"o|"+h.oi, ll:null, o:h.oi};
}
function placeHosp(){
  var spots={};
  HOSP.forEach(function(h){
    var a = (h.f && h.f.ll) ? {key:"ll|"+h.f.ll.join(","), ll:h.f.ll, o:(h.f.oi && NEW[h.ni][2].some(function(o){ return nk(o)===h.f.oi; })) ? h.f.oi : h.oi} : anchorOf(h);   // toạ độ thật (danh mục cơ sở y tế) ⇒ quận / phường trong địa chỉ
    if(a.o!==h.oi){ h.oi=a.o; h.pk.forEach(function(p){ p.oi=a.o; }); }
    var xy=a.ll?[px(a.ll[0]),py(a.ll[1])]:null;
    if(!xy){ var op=OLDP.filter(function(o){ return o.k===h.oi; })[0]; xy=op&&op.info.c?op.info.c.slice():(PROV[h.ni]?PROV[h.ni].info.c.slice():[500,500]); }
    (spots[a.key]=spots[a.key]||{xy:xy,list:[]}).list.push(h);
  });
  Object.keys(spots).forEach(function(k){ var sp=spots[k]; sp.list.sort(function(a,b){ return b.pk.length-a.pk.length; });
    sp.list.forEach(function(h,j){ if(sp.list.length===1){ h.xy=sp.xy; return; } var r=1.25*Math.sqrt(j+0.6), t=j*2.39996; h.xy=[sp.xy[0]+r*Math.cos(t), sp.xy[1]+r*Math.sin(t)]; }); });
}

/* ═════════ BỘ LỌC ═════════ */
var F = { fy:String(FY_NOW), q:0, pk:"fy"+FY_NOW, rng:null, npp:"all", cat:"all", res:"win", sub:null, m:"v", type:"all", brand:"all", view:"win", color:"src", own:"all" };
try{ var tv0=localStorage.getItem("tm_view"); /* v71b (22/12/2026, người dùng: "bỏ cả trang riêng"): một chế độ xem (bỏ Cơ hội Sales cập nhật · Hoạt động Sales) */ F.color = localStorage.getItem("tm_color")==="src" ? "src" : "mani";   /* v43 (04/12/2026, người dùng): mặc định tô tỉnh theo thị phần MANI (vàng mật ong) */
  var ow0=localStorage.getItem("tm_own"); if(ow0==="cl"||ow0==="tn") F.own=ow0; }catch(_){}

/* ═════════ ĐỊA BÀN PHỤ TRÁCH (người dùng 05/11/2026) ═════════
   Nhóm Surgical: luật ở terr.js (GIỐNG HỆT mmh-backend ▸ MMH_Terr.gs): tới 03/01/2027 Viet Ha đứng tên miền Bắc → hết Đà Nẵng cũ, Thang đi cùng; từ 04/01/2027 mỗi tỉnh 1 người,
   riêng Hà Nội chia theo TÊN BỆNH VIỆN ⇒ mọi chỗ gọi SCOPE.inProv / ownerOf phải truyền tên cơ sở (không có tên ⇒ Hà Nội tính cho cả hai).
   Đăng nhập là Viet Ha / Thang / Khang ⇒ chỉ thấy địa bàn + hoạt động của mình (khoá); người khác (Giang, Nguyen Ha, Tuyen…) xem tất cả và chọn xem theo PIC (#f-pic).
   Lọc ở app (pass / FU.pass / ACT.rowsF / tìm kiếm / khung bản đồ) — dữ liệu backend không đổi. */
var DNI=NEW.map(function(x){ return x[0]; }).indexOf("Đà Nẵng");
var TERR=(function(){   /* ni[i] = 1 (cả tỉnh) hoặc {tỉnh cũ: 1} (một phần tỉnh mới) — người dùng chốt 05/11/2026: chia theo tỉnh cũ */
  if(DENT){   /* Nha khoa (CLAUDE.md mmh-backend): Viet = Miền Bắc · Vinh = Miền Trung · Phuong = Miền Nam */
    var DENT_X={ "Thanh Hóa":"B", "Nghệ An":"B" };   /* tỉnh không theo miền: Thanh Hóa, Nghệ An = Viet (người dùng 22/12/2026) — GIỐNG WTR.DENT_X ở mmh-backend */
    var R=function(r){ var o={}; NEW.forEach(function(x,i){ if((DENT_X[x[0]]||x[1])===r) o[i]=1; }); return o; };
    return [{ pic:"Viet", lbl:"Miền Bắc, Thanh Hóa, Nghệ An", ni:R("B"), col:"#4F46E5" }, { pic:"Vinh", lbl:"Miền Trung", ni:R("T"), col:"#0E8C7E" }, { pic:"Phuong", lbl:"Miền Nam", ni:R("N"), col:"#D97706" }];
  }
  /* ni[i]: 1 = cả tỉnh · {tỉnh cũ:1} = một phần tỉnh mới (Đà Nẵng) · 2 = Hà Nội, chia theo bệnh viện.
     x = phụ trách THÊM theo nhóm sản phẩm: ghim da (Manipler) ở Đà Nẵng cũ = Khang, qua nhà phân phối An Tâm; dao / chỉ khâu Đà Nẵng cũ vẫn của người đứng tên miền Bắc ⇒ Khang chỉ được XEM thêm Đà Nẵng cũ. */
  var on=terrOn_(), en=(typeof MLANG!=="undefined" && MLANG==="en")?1:0, a={}, b={}, c={}, k={};
  NEW.forEach(function(x,i){ if(i>DNI) k[i]=1; else if(i<DNI){ a[i]=1; if(!on) return; var w=terrWho_({ prov:x[0] }); if(!w.sure){ b[i]=2; c[i]=2; } else (w.pic==="Thang"?c:b)[i]=1; } });
  a[DNI]={danang:1}; c[DNI]={danang:1}; k[DNI]={quangnam:1};
  var KH={ pic:"Khang", lbl:terrLb_("Khang",en), ni:k, col:"#D97706", x:[{ ni:DNI, oi:"danang", kind:"ghim" }] };
  return on ? [{ pic:"Viet Ha", lbl:terrLb_("Viet Ha",en), ni:b, col:"#4F46E5" }, KH, { pic:"Thang", lbl:terrLb_("Thang",en), ni:c, col:"#0E9384" }]
          /* mate = người đứng tên địa bàn: số liệu theo địa bàn lấy của người đó, lượt gặp khách tính riêng từng người */
          : [{ pic:"Viet Ha", lbl:terrLb_("Viet Ha",en), ni:a, col:"#4F46E5" }, KH, { pic:"Thang", lbl:terrLb_("Thang",en), ni:a, col:"#0E9384", mate:"Viet Ha" }];
})();
/* địa chỉ ghi "TP Đà Nẵng" sau sáp nhập nhưng thuộc Quảng Nam cũ ⇒ nhận qua tên huyện / thị cũ */
var QNAM_RE=/\b(quang nam|tam ky|hoi an|dien ban|duy xuyen|que son|thang binh|nui thanh|phu ninh|dai loc|nong son|hiep duc|tien phuoc|tra my|phuoc son|nam giang|dong giang|tay giang|chu lai)\b/;
var SCOPE=(function(){
  var LS="tm_scope";
  function me(){ var a=(typeof FU!=="undefined" && FU && FU.auth) ? FU.auth() : null; return a && a.user ? String(a.user.pic||"") : ""; }
  function lockT(){ var k=nk(me()); if(!k) return null; for(var i=0;i<TERR.length;i++) if(nk(TERR[i].pic)===k) return TERR[i]; return null; }
  function chosen(){ var v=""; try{ v=localStorage.getItem(LS)||""; }catch(_){} return TERR.some(function(t){ return t.pic===v; }) ? v : ""; }
  function terr(){ var L=lockT(); if(L) return L; var v=chosen(); return v ? TERR.filter(function(t){ return t.pic===v; })[0] : null; }
  function pic(){ var t=terr(); return t ? t.pic : ""; }
  function ownOf(p){ var t=TERR.filter(function(x){ return x.pic===p; })[0]; return t && t.mate ? t.mate : (p||""); }   /* người đứng tên địa bàn */
  function own(){ return ownOf(pic()); }
  /* oi = tỉnh cũ (khoá nk) — cần cho tỉnh mới chia đôi; không rõ tỉnh cũ ⇒ coi như thuộc */
  /* v === 2 (Hà Nội): nm = tên bệnh viện ⇒ đúng người; không có tên / đơn vị không rõ (vd. Sở Y tế) ⇒ cả hai */
  function hnOk(p, ni, nm){ if(!nm) return true; var w=terrWho_({ prov:NEW[ni][0], name:nm }); return !w.sure || w.pic===p; }
  function inProv(ni, oi, nm){ var t=terr(); if(!t) return true; if(ni==null || ni<0) return false;
    if((t.x||[]).some(function(x){ return x.ni===+ni && (!oi || oi===x.oi); })) return true;
    var v=t.ni[ni]; if(!v) return false; if(v===2) return hnOk(t.pic, ni, nm); return v===1 || !oi || !!v[oi]; }
  function part(){ var t=terr(); if(!t) return -1; for(var i in t.ni) if(t.ni[i]===2) return +i; return -1; }   /* tỉnh chia theo bệnh viện của người đang xem (-1 = không có) */
  /* PIC phụ trách theo tỉnh mới + tỉnh cũ (không xét người đang xem); kinds = loại SP của gói ⇒ gói chỉ có loại thuộc phần phụ trách thêm (x) ⇒ PIC đó */
  function ownerOf(ni, oi, kinds, nm){
    if(kinds && kinds.length) for(var j=0;j<TERR.length;j++){ if((TERR[j].x||[]).some(function(x){ return x.ni===+ni && oi===x.oi && kinds.every(function(k){ return k===x.kind; }); })) return TERR[j].pic; }
    for(var i=0;i<TERR.length;i++){ var v=TERR[i].ni[ni]; if(v===2) return terrWho_({ prov:NEW[ni][0], name:nm }).pic; if(v===1 || (v && oi && v[oi])) return TERR[i].pic; } return ""; }
  function place(){ var t=terr(); return t ? t.lbl : "toàn quốc"; }
  function bbox(){
    var t=terr(); if(!t || !PROV || !PROV.length) return null; var b=null;
    var add=function(q){ if(q) b = b ? [Math.min(b[0],q[0]), Math.min(b[1],q[1]), Math.max(b[2],q[2]), Math.max(b[3],q[3])] : q.slice(); };
    Object.keys(t.ni).forEach(function(i){ var v=t.ni[i], P=PROV[i];
      if(v===1 || v===2){ if(P && P.info) add(P.info.bb); }
      else OLDP.forEach(function(o){ if(o.n===+i && v[o.k]) add(o.info.bb); }); });
    return b;
  }
  /* đổi phạm vi ⇒ về khung địa bàn mới (đang xem tỉnh ngoài địa bàn ⇒ về toàn địa bàn) */
  function apply(){
    if(!svg || !PROV.length){ renderFilters(); return; }
    if(sel>=0 && !inProv(sel)) selectProv(-1);
    else if(sel<0){ VB0=homeBox(); animateTo(VB0); }
    crumbSet(); renderFilters(); refresh();
  }
  function set(v){ if(lockT()) return; try{ localStorage.setItem(LS, v||""); }catch(_){} apply(); }
  function ui(){
    var el=document.getElementById("f-pic"); if(!el) return;
    var m=me(); el.hidden=!m; if(!m){ el.innerHTML=""; return; }
    var L=lockT();
    if(L){ el.classList.add("lock"); el.onclick=null;
      el.innerHTML='<span class="scl" title="Địa bàn phụ trách của bạn. Bản đồ, gói thầu, theo dõi và hoạt động chỉ hiển thị trong địa bàn này."><i class="dot" style="background:'+L.col+'"></i>'+esc(L.pic)+' · '+esc(L.lbl)+'</span>'; return; }
    el.classList.remove("lock");
    var cur=pic();
    el.innerHTML=[["","Cả nhóm","Toàn quốc, mọi người phụ trách",""]].concat(TERR.map(function(t){ return [t.pic, t.pic, t.lbl, t.col]; })).map(function(o){
      var on=cur===o[0]; return '<button type="button" data-v="'+esc(o[0])+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'" title="'+esc(o[2])+'">'+(o[3]?'<i class="dot" style="background:'+o[3]+';margin-right:5px"></i>':'')+esc(o[1])+'</button>'; }).join("");
    el.onclick=function(e){ var b=e.target.closest("button"); if(!b) return; set(b.dataset.v); };
  }
  return { terr:terr, pic:pic, own:own, ownOf:ownOf, inProv:inProv, part:part, ownerOf:ownerOf, place:place, bbox:bbox, set:set, ui:ui, apply:apply, me:me, locked:function(){ return !!lockT(); } };
})();
try{ var qv0=new URLSearchParams(location.search).get("v"); /* v71b: ?v=fu / act / pk (link cũ) ⇒ bản đồ thị trường, #Tỉnh/Cơ sở vẫn mở đúng cơ sở */ }catch(_){}   // link từ nút "Nhắc tôi" / email: ?v=fu#<Tỉnh>/<Cơ sở>
function setType(t){ F.type=t; if(t==="all"){ F.cat="all"; F.sub=null; } else if(t==="dao"||t==="chi"){ F.cat=t; F.sub=null; } else { F.cat=GK[t].top; F.sub=t; } }
function unitNow(){ return F.sub ? GK[F.sub].u : DENT ? "SP" : F.cat==="dao" ? "cái" : F.cat==="chi" ? "sợi" : "SP"; }
function typeLabel(){ return F.sub ? GK[F.sub].name : F.cat==="dao" ? (DENT?"Dụng cụ":"Dao") : F.cat==="chi" ? (DENT?"Vật liệu":"Chỉ khâu") : "mọi sản phẩm"; }
function fm(v){ return F.m==="q" ? nfmt(Math.round(v))+" "+unitNow() : vnd(v); }   // định dạng theo chỉ số đang chọn
function mLabel(){ return F.m==="q" ? "Số lượng" : "Giá trị"; }
function itOk0(it){ return (F.cat==="all" || it.cat===F.cat) && (!F.sub || it.g===F.sub); }                 // bỏ qua bộ lọc hãng
function itOk(it){ return itOk0(it) && (F.brand==="all" || (F.brand==="mani")===isMani(it)); }
function inPeriod(p){
  if(F.fy==="rng"){ var d=pDate(p); return !!d && d>=F.rng[0] && d<=F.rng[1]; }
  if(F.fy==="every"){ if(p.fy < FY_MIN) return false; }
  else if(p.fy < FY_FROM) return false;
  if(F.fy!=="all" && F.fy!=="every" && p.fy!==+F.fy) return false;
  if(F.q && p.q!==F.q) return false;
  return true;
}
/* o.np = bỏ qua kỳ · o.nb = bỏ qua hãng (thị phần) */
function pass(p, ignoreRes, o){
  o=o||{};
  if(!SCOPE.inProv(p.ni, p.oi, p.h&&p.h.name)) return false;                             /* địa bàn PIC (Sales chỉ thấy địa bàn của mình) */
  if(F.own!=="all" && !ownOk(isPv(p.h&&p.h.f))) return false;
  if(!o.np && !inPeriod(p)) return false;
  if(F.npp==="NPP" ? p.npp==="KQTT" : (F.npp!=="all" && p.npp!==F.npp)) return false;
  if(!ignoreRes && F.res==="win" && p.res!=="Win") return false;
  if(!p.items.some(o.nb ? itOk0 : itOk)) return false;
  return true;
}
function pkgValue(p){
  return p.items.reduce(function(s,it){
    if(!itOk(it)) return s;
    if(p.res==="Win" && it.result!=="Win") return s;
    return s+it.value; },0);
}
function pkgQty(p){
  return p.items.reduce(function(s,it){ if(!itOk(it) || (p.res==="Win" && it.result!=="Win")) return s; return s+(+it.qty||0); },0);
}
function mv(p){ return F.m==="q" ? pkgQty(p) : pkgValue(p); }
/* kỳ: yyyymm của tháng đầu FY / quý */
function fyStartK(fy){ return (fy+1958)*100+9; }
function qStartK(fy,q){ var m0=[9,12,3,6][q-1]; return (m0>=9 ? fy+1958 : fy+1959)*100+m0; }
function addK(k,n){ var y=Math.floor(k/100), m=k%100-1+n; y+=Math.floor(m/12); m=((m%12)+12)%12; return y*100+m+1; }
function qShort(fy,q){ var a=qStartK(fy,q), b=addK(a,2); return MLC==="en-US" ? MLM(a%100)+"–"+MLM(b%100,Math.floor(b/100)) : "T"+(a%100)+"–"+(b%100)+"/"+Math.floor(b/100); }
function periodList(){
  var o=[["all","Từ FY67 đến nay"],["every","Mọi năm (từ FY"+FY_MIN+")"]];
  for(var f=Math.max(FY_NOW,FY_FROM); f>=FY_MIN; f--){
    o.push([String(f), "FY"+f+(f===FY_NOW?" đến nay":" cả năm")]);
    for(var q=1;q<=4;q++){ if(qStartK(f,q)<=NOWK) o.push([f+"q"+q, "   Q"+q+" FY"+f+" · "+qShort(f,q)]); }
  }
  return o;
}
function periodVal(){ return (F.fy==="all"||F.fy==="every") ? F.fy : F.fy+(F.q?"q"+F.q:""); }
function setPeriod(v){ var m=/^(\d+)(?:q(\d))?$/.exec(String(v)); if(m) v=m[2]?"q"+m[1]+"-"+m[2]:"fy"+m[1]; setPk(String(v)); }
function periodLabel(){ return F.fy==="all" ? "Từ FY67" : F.fy==="every" ? "Mọi năm" : F.fy==="rng" ? PERX.label(F.pk,true) : "FY"+F.fy+(F.q?" Q"+F.q:""); }
/* ═════════ KỲ DÙNG CHUNG (người dùng 11/11/2026): Tuần · Tháng · Quý · Kỳ (FY) [· Khoảng ngày] — 1 nút [‹ kỳ ▾ ›] ở thanh trên ═════════
   Khoá: "fy68" · "q68-1" · "m202611" · "w2026-11-09" (thứ Hai) · "c2026-10-01~2026-11-09" · "all" (từ FY67) · "every" (mọi năm, từ FY64).
   Kết quả thầu + Theo dõi thầu dùng F.pk — mặc định KỲ HIỆN TẠI (FY_NOW tính theo ngày hôm nay ⇒ tự sang FY69 từ 09/2027); Hoạt động mặc định THÁNG HIỆN TẠI.
   Không nhớ qua lần mở app sau (người dùng: mở ra luôn là kỳ / tháng hiện tại). */
var PERX=(function(){
  function p2(n){ return (n<10?"0":"")+n; }
  function isoD(d){ return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()); }
  function kS(k){ return Math.floor(k/100)+"-"+p2(k%100)+"-01"; }
  function kE(k){ return isoD(new Date(Math.floor(k/100), k%100, 0)); }
  function addD(s0,n){ var d=new Date(s0+"T00:00:00"); d.setDate(d.getDate()+n); return isoD(d); }
  function monOf(s0){ var d=new Date(s0+"T00:00:00"); return addD(s0, -((d.getDay()+6)%7)); }
  function dm(s0){ return s0.slice(8,10)+"/"+s0.slice(5,7); }
  function dmy(s0){ return dm(s0)+"/"+s0.slice(0,4); }
  function days(a,b){ return Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/864e5); }
  function mf(o){ return (o && o.min) || FY_FROM; }
  function span(p){
    var m; p=p||("fy"+FY_NOW);
    if(p==="all") return [kS(fyStartK(FY_FROM)), NOW, "all"];
    if(p==="every") return [kS(fyStartK(FY_MIN)), NOW, "all"];
    if((m=/^fy(\d+)$/.exec(p))){ var a=fyStartK(+m[1]); return [kS(a), kE(addK(a,11)), "fy"]; }
    if((m=/^q(\d+)-(\d)$/.exec(p))){ var b=qStartK(+m[1],+m[2]); return [kS(b), kE(addK(b,2)), "q"]; }
    if((m=/^m(\d{6})$/.exec(p))) return [kS(+m[1]), kE(+m[1]), "m"];
    if((m=/^w(\d{4}-\d\d-\d\d)$/.exec(p))) return [m[1], addD(m[1],6), "w"];
    if((m=/^c(\d{4}-\d\d-\d\d)~(\d{4}-\d\d-\d\d)$/.exec(p))) return m[1]<=m[2] ? [m[1], m[2], "c"] : [m[2], m[1], "c"];
    var c=fyStartK(FY_NOW); return [kS(c), kE(addK(c,11)), "fy"];
  }
  /* kỳ liền trước / sau cùng loại (nút ‹ ›): không trước FY đầu, không sau kỳ hiện tại (tuần: cho xem tuần sau ⇒ kế hoạch) */
  function mv(p, dir, o){
    var m, F0=mf(o), D0=kS(fyStartK(F0));
    if(p==="all" || p==="every") return null;
    if((m=/^fy(\d+)$/.exec(p))){ var f=+m[1]+dir; return f>=F0 && f<=FY_NOW ? "fy"+f : null; }
    if((m=/^q(\d+)-(\d)$/.exec(p))){ var f2=+m[1], q=+m[2]+dir; if(q<1){ q=4; f2--; } if(q>4){ q=1; f2++; } var k=qStartK(f2,q); return f2>=F0 && k<=NOWK ? "q"+f2+"-"+q : null; }
    if((m=/^m(\d{6})$/.exec(p))){ var k2=addK(+m[1],dir); return k2>=fyStartK(F0) && k2<=NOWK ? "m"+k2 : null; }
    if((m=/^w(.+)$/.exec(p))){ var w=addD(m[1],7*dir); return addD(w,6)>=D0 && w<=addD(monOf(NOW),7) ? "w"+w : null; }
    var s0=span(p); if(s0[2]==="c"){ var L=days(s0[0],s0[1])+1, a=addD(s0[0],L*dir), b=addD(s0[1],L*dir); return b>=D0 && a<=NOW ? "c"+a+"~"+b : null; }
    return null;
  }
  function label(p, short){
    var m, s0=span(p); p=p||("fy"+FY_NOW);
    if(p==="all") return "Từ FY"+FY_FROM+" đến nay"; if(p==="every") return "Mọi năm (từ FY"+FY_MIN+")";
    if((m=/^fy(\d+)$/.exec(p))) return "FY"+m[1]+(+m[1]===FY_NOW?" đến nay":"");
    if((m=/^q(\d+)-(\d)$/.exec(p))) return "Q"+m[2]+" FY"+m[1]+(short?"":" · "+qShort(+m[1],+m[2]));
    if((m=/^m(\d{6})$/.exec(p))) return "Tháng "+(+m[1]%100)+"/"+Math.floor(+m[1]/100);
    if(s0[2]==="w") return (s0[0]===monOf(NOW)?"Tuần này":"Tuần")+" "+dm(s0[0])+" – "+dm(s0[1])+(short?"":"/"+s0[1].slice(0,4));
    return (s0[0].slice(0,4)===s0[1].slice(0,4) ? dm(s0[0]) : dmy(s0[0]))+" – "+dmy(s0[1]);
  }
  var PK={ w:"Tuần", m:"Tháng", q:"Quý", fy:"Năm (FY)", c:"Khoảng ngày" };
  function opts(k, o){
    var out=[], f, q, k0, F0=mf(o), D0=kS(fyStartK(F0));
    if(k==="w"){ var w=monOf(NOW); for(var i=0;i<12;i++){ if(addD(w,6)<D0) break; out.push(["w"+w, (i===0?"Tuần này · ":i===1?"Tuần trước · ":"")+dm(w)+" – "+dm(addD(w,6))]); w=addD(w,-7); } }
    if(k==="m"){ for(var k1=NOWK, n=0; k1>=fyStartK(F0) && n<36; k1=addK(k1,-1), n++) out.push(["m"+k1, MLM(k1%100,String(Math.floor(k1/100)).slice(2))+(k1===NOWK?" · tháng này":"")]); }
    if(k==="q"){ for(f=FY_NOW; f>=F0; f--) for(q=4;q>=1;q--){ k0=qStartK(f,q); if(k0<=NOWK) out.push(["q"+f+"-"+q, "Q"+q+" FY"+f+" · "+qShort(f,q)]); } }
    if(k==="fy"){ for(f=FY_NOW; f>=F0; f--) out.push(["fy"+f, "FY"+f+(f===FY_NOW?" (kỳ hiện tại)":"")+" · "+(fyStartK(f)%100)+"/"+Math.floor(fyStartK(f)/100)+" – "+(addK(fyStartK(f),11)%100)+"/"+Math.floor(addK(fyStartK(f),11)/100)]);
      if(o && o.extra) out.push(["all","Từ FY"+FY_FROM+" đến nay"],["every","Mọi năm (từ FY"+FY_MIN+")"]); }
    return out;
  }
  function pop(el, o){
    var p=o.get(), sp=span(p), cur=sp[2]==="all"?"fy":sp[2], tab=el._tab||cur;
    var h='<div class="seg ptab" role="tablist">'+o.kinds.map(function(k){ return '<button type="button" role="tab" data-ptab="'+k+'" class="'+(k===tab?"on":"")+'" aria-selected="'+(k===tab)+'">'+PK[k]+'</button>'; }).join("")+'</div>';
    if(tab==="c"){
      var a=cur==="c"?sp[0]:addD(NOW,-29), b=cur==="c"?sp[1]:NOW, D0=kS(fyStartK(mf(o)));
      h+='<div class="pcus"><label>Từ ngày<input type="date" class="pd0" value="'+a+'" min="'+D0+'" max="'+NOW+'"></label><label>Đến ngày<input type="date" class="pd1" value="'+b+'" min="'+D0+'"></label>'+
        '<button type="button" class="btn pri" data-pgo="1">Xem</button></div><div class="pq">'+[[7,"7 ngày qua"],[30,"30 ngày qua"],[90,"90 ngày qua"]].map(function(x){ return '<button type="button" data-per="c'+addD(NOW,1-x[0])+'~'+NOW+'">'+x[1]+'</button>'; }).join("")+
        '<button type="button" data-per="c'+kS(fyStartK(FY_NOW))+'~'+NOW+'">Từ đầu FY'+FY_NOW+'</button></div>';
    } else h+='<div class="pls p-'+tab+'">'+opts(tab,o).map(function(x){ return '<button type="button" data-per="'+x[0]+'" class="'+(x[0]===p?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>';
    return h;
  }
  var CHEV='<svg class="cv" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function popOpen(box, html){ var pp=box.querySelector(".pop"), b=box.querySelector(".pb"), was=!pp.hidden;
    document.querySelectorAll(".pick .pop").forEach(function(x){ x.hidden=true; var bb=x.parentNode.querySelector(".pb"); if(bb) bb.setAttribute("aria-expanded","false"); });
    if(was && html==null) return; pp.innerHTML=html||pp.innerHTML; pp.hidden=false; b.setAttribute("aria-expanded","true");
    pp.style.left=""; if(getComputedStyle(pp).position==="absolute"){ var rr=pp.getBoundingClientRect(), ov=rr.right-(window.innerWidth-8); if(ov>0) pp.style.left=(-ov)+"px"; } }
  function popClose(){ document.querySelectorAll(".pick .pop").forEach(function(x){ x.hidden=true; if(x.parentNode) x.parentNode._tab=""; }); document.querySelectorAll(".pick .pb").forEach(function(x){ x.setAttribute("aria-expanded","false"); }); }
  document.addEventListener("click",function(e){ if(!e.target.closest(".pick")) popClose(); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape" && document.querySelector(".pick .pop:not([hidden])")) popClose(); });
  /* o = { get(), set(p), kinds:[…], min:FY đầu, extra:bool (Từ FY67 / Mọi năm), title } — set() tự renderFilters + refresh */
  function render(el, o){
    var p=o.get(), prv=mv(p,-1,o), nxt=mv(p,1,o);
    el.innerHTML='<button type="button" class="pa" data-mv="-1" aria-label="Kỳ trước"'+(prv?'':' disabled')+'>‹</button>'+
      '<button type="button" class="pb" aria-haspopup="dialog" aria-expanded="false" title="'+esc(o.title||"Chọn kỳ: tuần · tháng · quý · năm tài chính (FY)")+'">'+esc(label(p,true))+CHEV+'</button>'+
      '<button type="button" class="pa" data-mv="1" aria-label="Kỳ sau"'+(nxt?'':' disabled')+'>›</button><div class="pop pper" hidden role="dialog" aria-label="Chọn kỳ"></div>';
    el.onclick=function(e){
      var b=e.target.closest("button"); if(!b) return; e.stopPropagation();
      if(b.dataset.mv){ var q=mv(o.get(),+b.dataset.mv,o); if(q) o.set(q); return; }
      if(b.classList.contains("pb")){ el._tab=""; popOpen(el, pop(el,o)); var on1=el.querySelector(".pls .on"); if(on1) on1.scrollIntoView({block:"nearest"}); return; }
      if(b.dataset.ptab){ el._tab=b.dataset.ptab; el.querySelector(".pop").innerHTML=pop(el,o); return; }
      if(b.dataset.per){ popClose(); o.set(b.dataset.per); return; }
      if(b.dataset.pgo){ var a=el.querySelector(".pd0").value, c=el.querySelector(".pd1").value; if(!a||!c) return; popClose(); o.set("c"+(a<=c?a+"~"+c:c+"~"+a)); }
    };
    el.onkeydown=function(e){ if(e.key==="Enter" && e.target.type==="date"){ e.preventDefault(); var g=el.querySelector("[data-pgo]"); if(g) g.click(); } };
  }
  return { span:span, mv:mv, label:label, opts:opts, render:render, popOpen:popOpen, popClose:popClose, kS:kS, kE:kE, addD:addD, monOf:monOf, dm:dm, dmy:dmy, isoD:isoD, CHEV:CHEV };
})();
/* Kết quả thầu / Theo dõi thầu: F.pk ⇒ F.fy / F.q (FY, quý: giữ cách tính cũ) hoặc F.fy = "rng" + F.rng = [từ, đến] (tuần, tháng, khoảng ngày) */
function setPk(p){
  var m; F.pk=p||("fy"+FY_NOW); F.rng=null;
  if(F.pk==="all"||F.pk==="every"){ F.fy=F.pk; F.q=0; return; }
  if((m=/^fy(\d+)$/.exec(F.pk))){ F.fy=m[1]; F.q=0; return; }
  if((m=/^q(\d+)-(\d)$/.exec(F.pk))){ F.fy=m[1]; F.q=+m[2]; return; }
  var sp=PERX.span(F.pk); F.fy="rng"; F.q=0; F.rng=[sp[0], sp[1]];
}
/* ngày của 1 gói để lọc theo tuần / tháng: ngày phê duyệt ⇒ tháng (ngày 01) ⇒ ngày ký */
function pDate(p){ return p.approve || (p.sk ? PERX.kS(p.sk) : "") || p.signed || ""; }
function seg(id, opts, key, cb){
  var el=document.getElementById(id);
  el.innerHTML=opts.map(function(o){ var on=String(F[key])===String(o[0]); return '<button type="button" data-v="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'">'+o[1]+'</button>'; }).join("");
  el.onclick=function(e){ var b=e.target.closest("button"); if(!b) return; F[key]=(key==="q")?+b.dataset.v:b.dataset.v; if(cb) cb(); renderFilters(); refresh(); };
}
var NPPL={NPP:"2 NPP",HUNGVI:"Hùng Vĩ",ICARE:"iCare",KQTT:DENT?"Kết quả thầu nha khoa":"Kết quả thầu thị trường"};
function activeFilters(){
  var a=[];
  if(F.npp!=="all") a.push(["npp","Nguồn",NPPL[F.npp]]);
  if(F.brand!=="all") a.push(["brand","Hãng",F.brand==="mani"?"MANI":"Hãng khác"]);
  if(F.type!=="all") a.push(["type","Sản phẩm",typeLabel()]);
  if(F.res!=="win") a.push(["res","Gói","mọi gói tham dự"]);
  if(F.color!=="mani") a.push(["color","Tô màu","theo nguồn"]);
  if(F.m==="q") a.push(["m","Thống kê","số lượng"]);   /* v53: Giá trị / Số lượng, VND / USD chuyển vào Bộ lọc — đang khác mặc định thì hiện nhãn */
  return a;
}
function ownChip(){ return (F.own==="all" ? [] : [["own","Cơ sở",F.own==="tn"?"tư nhân":"công lập"]]).concat(CUR==="usd" ? [["cur","Đơn vị tiền","USD"]] : []);
}
function resetF(k){
  var all=k==="*";
  if(all||k==="npp") F.npp="all";
  if(all||k==="brand") F.brand="all";
  if(all||k==="type") setType("all");
  if(all||k==="res") F.res="win";
  if(all||k==="color"){ F.color="mani"; try{ localStorage.setItem("tm_color","mani"); }catch(_){} }
  if(all||k==="own"){ F.own="all"; try{ localStorage.setItem("tm_own","all"); }catch(_){} }
  if(all||k==="m") F.m="v";
  if(all||k==="cur"){ CUR="vnd"; try{ localStorage.setItem("tm_cur","vnd"); }catch(_){} }
}
var ICON_F='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M2 3.5h12M4.5 8h7M7 12.5h2"/></svg>';
function fchips(){
  var box=document.getElementById("fchips"), fu=F.view==="fu", a=(F.view!=="win"?[]:activeFilters()).concat(ownChip()), b=document.getElementById("f-more");
  b.innerHTML=ICON_F+'<span class="tx">Bộ lọc</span>'+(a.length?'<span class="n">'+a.length+'</span>':'');
  b.classList.toggle("on", !!a.length); b.title = a.length ? a.length+" bộ lọc đang bật" : "Nguồn, hãng, loại sản phẩm, tô màu";
  var vn = MQ.matches ? [] : [VTXT[F.view]||VTXT.win];   /* v58: điện thoại có thanh chọn chế độ riêng ⇒ nhãn tóm tắt không lặp tên chế độ */
  var sum = (fu ? vn.concat(FU.sum()) : F.view==="act" ? vn.concat(ACT.sum()) : F.view==="pk" && typeof PKG!=="undefined" ? vn.concat(PKG.sum()) : vn.concat([periodLabel(), mLabel()])).concat(SCOPE.pic() && F.view!=="act" ? [SCOPE.pic()] : []);
  box.innerHTML='<button class="fc sum" type="button" data-fopen="1">'+esc(sum.join(" · "))+' ▾</button>'+
    a.map(function(x){ return '<span class="fc"><span>'+x[1]+': <b>'+esc(x[2])+'</b></span><button type="button" data-fx="'+x[0]+'" aria-label="Bỏ lọc '+x[1]+'" title="Bỏ lọc">×</button></span>'; }).join("")+
    (a.length>1?'<button class="lnk fcx" type="button" data-fx="*">Bỏ mọi bộ lọc</button>':'');
  box.hidden = !a.length && !MQ.matches;
  hdrH();
}
function hdrH(){ var t=document.getElementById("top"); if(t) document.documentElement.style.setProperty("--hdr", t.offsetHeight+"px"); }
function curSeg(hide){
  var el=document.getElementById("f-cur"); if(!el) return; el.hidden=!!hide; var fs=document.getElementById("fs-cur"); if(fs) fs.hidden=!!hide;
  el.title="Đơn vị tiền · tỷ giá 1 USD = "+nfmt(USD_RATE)+" VND";
  el.innerHTML=[["vnd","VND"],["usd","USD"]].map(function(o){ var on=CUR===o[0]; return '<button type="button" data-v="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'">'+o[1]+'</button>'; }).join("");
  el.onclick=function(e){ var b=e.target.closest("button"); if(!b || b.dataset.v===CUR) return; CUR=b.dataset.v; try{ localStorage.setItem("tm_cur",CUR); localStorage.setItem("mmh_cur",JSON.stringify({u:CUR,r:USD_RATE})); }catch(_){} renderFilters(); refresh(); };
}
/* nút chọn nhóm (30/11/2026): hiện khi đã đăng nhập; Sales Nha khoa chưa chọn lần nào ⇒ tự chuyển sang Nha khoa 1 lần */
/* v58 (06/12/2026, người dùng: "bỏ phần Gói thầu, giữ 3 chế độ, đặt tên khớp nội dung") — máy tính tên đủ, điện thoại tên ngắn */
var TIPP=null;
var VTXT={ win:"Bản đồ thị trường", fu:"Cơ hội Sales cập nhật", act:"Hoạt động Sales", pk:"Gói thầu (từ thông báo)" };
var VNAME={ win:'<span class="v58l">Bản đồ thị trường</span><span class="v58s">Bản đồ</span>', fu:'<span class="v58l">Cơ hội Sales cập nhật</span><span class="v58s">Cơ hội</span>',
  act:'<span class="v58l">Hoạt động Sales</span><span class="v58s">Hoạt động</span>', pk:'<span class="v58l">Gói thầu (từ thông báo)</span><span class="v58s">Gói thầu</span>' };
function TEAMUI(){
  var el=document.getElementById("f-team"); if(!el) return;
  var bt=document.querySelector(".brand .bt span"); if(bt) bt.textContent = DENT ? "Nha khoa · trâm, mũi khoan, vật liệu" : "Dao & chỉ khâu nhãn khoa";
  var a=(typeof FU!=="undefined" && FU.auth) ? FU.auth() : null, pic=a && a.user ? String(a.user.pic||"") : "";
  if(!a){ el.hidden=true; return; }
  if(!TEAM_SET && !DENT && DENT_PICS.indexOf(pic)>=0){ setTeam("dent"); return; }
  el.hidden=false;
  el.innerHTML=[["surg","Ngoại & Nhãn khoa"],["dent","Nha khoa"]].map(function(o){ var on=(DENT?"dent":"surg")===o[0]; return '<button type="button" data-v="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'" title="'+(o[0]==="dent"?"Dữ liệu nhóm Nha khoa: CRM Dental, kết quả thầu nha khoa":"Dữ liệu nhóm Ngoại & Nhãn khoa: CRM Surgical, nhà phân phối Hùng Vĩ và iCare, kết quả thầu dao")+'">'+o[1]+'</button>'; }).join("");
  el.onclick=function(e){ var b=e.target.closest("button"); if(!b || b.dataset.v===(DENT?"dent":"surg")) return; setTeam(b.dataset.v); };
}
function renderFilters(){
  var fu=F.view==="fu", act=F.view==="act", pk=F.view==="pk", win=!fu && !act && !pk;
  document.body.classList.toggle("fu", fu); document.body.classList.toggle("act", act); document.body.classList.toggle("pk", pk);
  var wn=FU.warnCount();
  seg("f-view", [["win",VNAME.win],["fu",VNAME.fu+(wn?'<span class="wb" title="'+wn+' hợp đồng MANI sắp hết hiệu lực, chưa cập nhật theo dõi">'+wn+'</span>':'')]].concat(pk?[["pk",VNAME.pk]]:[]).concat([["act",VNAME.act]]), "view", function(){ try{ localStorage.setItem("tm_view",F.view); }catch(_){} if(F.view==="fu") FU.ensure(); if(F.view==="act") ACT.ensure(); if(F.view==="pk") PKG.ensure(); });
  document.getElementById("f-period").hidden=true; document.getElementById("f-m").hidden=!win;
  SCOPE.ui();
  seg("f-own", [["all","Công lập + tư nhân"],["cl","Công lập"],["tn","Tư nhân"]], "own", function(){ try{ localStorage.setItem("tm_own",F.own); }catch(_){} });
  ACT.filters();
  document.getElementById("fu-add").hidden=true;                       /* rà soát 11/11/2026: nút Thêm gói nằm trong bảng bên (to, rõ) — bỏ nút trùng ở thanh trên */
  FU.filters();
  var pe=document.getElementById("va-per");                                     /* kỳ chung: Kết quả thầu + Theo dõi thầu (Hoạt động: ACT.filters) */
  if(!act){ pe.hidden=false; PERX.render(pe, { get:function(){ return F.pk; }, set:function(p){ setPk(p); renderFilters(); refresh(); }, kinds:["w","m","q","fy"], min:FY_MIN, extra:true,
    title:"Chọn kỳ: tuần · tháng · quý · năm tài chính (FY). Mặc định: kỳ hiện tại FY"+FY_NOW }); }
  seg("f-m", [["v","Giá trị"],["q","Số lượng"]], "m");
  curSeg(act);
  seg("f-npp", DENT ? [["all","Mọi nguồn"],["KQTT","Kết quả thầu nha khoa"]] : [["all","Mọi nguồn"],["NPP","2 NPP"],["HUNGVI","Hùng Vĩ"],["ICARE","iCare"],["KQTT","Kết quả thầu thị trường"]], "npp");
  TEAMUI();
  seg("f-brand", [["all","Mọi hãng"],["mani","MANI"],["other","Hãng khác"]], "brand");
  var ts=document.getElementById("f-type"), opts=[["all","Mọi sản phẩm",0],["dao",(DENT?"Dụng cụ":"Dao")+": tất cả",0]];
  GR.forEach(function(g){ if(g.top==="dao") opts.push([g.k,g.name+(g.sub?" ("+g.sub+")":""),1]); });
  opts.push(["chi",(DENT?"Vật liệu & chỉ khâu":"Chỉ khâu")+": tất cả",0]); GR.forEach(function(g){ if(g.top==="chi") opts.push([g.k,g.name,1]); });
  ts.innerHTML=opts.map(function(o){ return '<option value="'+o[0]+'"'+(F.type===o[0]?" selected":"")+'>'+(o[2]?"  · ":"")+o[1]+'</option>'; }).join("");
  ts.onchange=function(){ setType(ts.value); renderFilters(); refresh(); };
  seg("f-res", [["win","Chỉ gói trúng"],["all","Mọi gói tham dự"]], "res");
  seg("f-color", [["src","Theo nguồn"],["mani","Thị phần MANI"]], "color", function(){ try{ localStorage.setItem("tm_color",F.color); }catch(_){} });
  document.getElementById("f-color-h").textContent = F.color==="mani" ? "Tỉnh được tô theo % MANI trong gói trúng (MANI so với hãng khác, theo "+mLabel().toLowerCase()+"). Để so sánh đầy đủ, nguồn cần gồm Kết quả thầu thị trường." : "Hùng Vĩ · iCare · cả 2 nhà phân phối · kết quả thầu thị trường. Màu đậm hơn là "+mLabel().toLowerCase()+" cao hơn.";
  var ot=document.getElementById("oldtog"); if(ot && G.old) ot.checked=!G.old.classList.contains("off");
  fchips();
}

/* ═════════ BẢN ĐỒ ═════════ */
var svg=document.getElementById("map"), NS="http://www.w3.org/2000/svg";
var G = {}, PROV=[], OLDP=[], VB0, vb, sel=-1, selOld=null;
var LON0=102.0, LON1=117.8, LAT0=7.2, LAT1=23.5;
function my(lat){ return Math.log(Math.tan(Math.PI/4 + lat*Math.PI/360)); }
var SC = 1000/((LON1-LON0)*Math.PI/180), Y1=my(LAT1);
function px(lon){ return (lon-LON0)*Math.PI/180*SC; }
function py(lat){ return (Y1-my(lat))*SC; }
var W=1000, H=Math.round(py(LAT0));

function topoDecode(topo, name){
  var tf=topo.transform, arcs=topo.arcs.map(function(a){
    var x=0,y=0; return a.map(function(p){ x+=p[0]; y+=p[1]; return [x*tf.scale[0]+tf.translate[0], y*tf.scale[1]+tf.translate[1]]; });
  });
  function arc(i){ var a = i<0 ? arcs[~i].slice().reverse() : arcs[i]; return a; }
  function ring(ids){ var pts=[]; ids.forEach(function(i,k){ var a=arc(i); pts=pts.concat(k? a.slice(1):a); }); return pts; }
  return topo.objects[name].geometries.map(function(g){
    var polys = g.type==="Polygon" ? [g.arcs] : g.type==="MultiPolygon" ? g.arcs : [];
    return { props:g.properties||{}, polys:polys.map(function(p){ return p.map(ring); }) };
  });
}
function pathOf(polys){
  var d=""; polys.forEach(function(p){ p.forEach(function(r){
    r.forEach(function(pt,i){ d += (i?"L":"M") + px(pt[0]).toFixed(1)+","+py(pt[1]).toFixed(1); }); d+="Z"; }); });
  return d;
}
function geoInfo(polys){
  var best=null, bestA=0, x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;
  polys.forEach(function(p){
    var r=p[0], A=0, cx=0, cy=0;
    for(var i=0;i<r.length;i++){ var a=r[i], b=r[(i+1)%r.length]; var X0=px(a[0]),Y0=py(a[1]),X1=px(b[0]),Y1_=py(b[1]); var c=X0*Y1_-X1*Y0; A+=c; cx+=(X0+X1)*c; cy+=(Y0+Y1_)*c;
      x0=Math.min(x0,X0); y0=Math.min(y0,Y0); x1=Math.max(x1,X0); y1=Math.max(y1,Y0); }
    A/=2; if(Math.abs(A)>bestA){ bestA=Math.abs(A); best=[cx/(6*A), cy/(6*A)]; }
  });
  return { c:best, bb:[x0,y0,x1,y1], area:bestA };
}
function el(tag, attrs, parent){ var e=document.createElementNS(NS,tag); for(var k in attrs) e.setAttribute(k,attrs[k]); if(parent) parent.appendChild(e); return e; }

/* điểm neo nhãn tay cho tỉnh hẹp / đảo (lon, lat) */
var LBL_FIX = { "Hồ Chí Minh":[106.75,10.95], "Hải Phòng":[106.45,20.85], "Đà Nẵng":[107.95,15.75], "Khánh Hòa":[108.95,12.0], "Quảng Ninh":[107.3,21.25], "Hà Nội":[105.75,21.05], "Cà Mau":[105.1,9.1], "An Giang":[105.15,10.35] };
var ISL = [
  ["QĐ. Hoàng Sa","(Đà Nẵng)",[[112.34,16.83],[111.61,16.53],[111.20,15.78],[112.73,16.67],[111.51,16.45],[112.25,16.97],[111.75,16.45],[112.53,16.98],[111.90,16.55]]],
  ["QĐ. Trường Sa","(Khánh Hòa)",[[111.92,8.65],[114.33,11.43],[114.36,10.18],[114.33,9.88],[113.20,7.89],[114.48,10.38],[113.69,8.97],[113.30,8.18],[114.95,10.55],[115.80,10.40],[112.90,8.85],[114.65,11.05],[116.15,9.75],[115.35,8.45]]]
];

function buildMap(){
  var newG = topoDecode(window.VN_TOPO,"new"), oldG = topoDecode(window.VN_TOPO,"old");
  VB0 = homeBox(); vb = Object.assign({},VB0);
  svg.setAttribute("viewBox", vb.x+" "+vb.y+" "+vb.w+" "+vb.h);
  svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  var defs = el("defs",{},svg);
  defs.innerHTML='<pattern id="hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="#CFE2F3"/><line x1="0" y1="0" x2="0" y2="6" stroke="#9DB6D6" stroke-width="2"/></pattern>';
  G.root = el("g",{},svg);
  G.sea  = el("g",{},G.root);
  G.seaT = el("text",{x:px(111.6),y:py(13.6),"class":"sea"},G.sea); G.seaT.textContent="BIỂN ĐÔNG";
  G.prov = el("g",{},G.root);
  G.old  = el("g",{},G.root);
  G.isl  = el("g",{"class":"isl"},G.root);
  G.pulse= el("g",{},G.root);
  G.lbl  = el("g",{},G.root);
  G.bub  = el("g",{},G.root);
  G.hm   = el("g",{},G.root);

  newG.forEach(function(g){
    var i = NEWIDX[nk(g.props.n)]; if(i==null) return;
    var info = geoInfo(g.polys);
    var fix = LBL_FIX[NEW[i][0]]; if(fix) info.c=[px(fix[0]),py(fix[1])];
    var p = el("path",{d:pathOf(g.polys),"class":"prov","data-i":i,fill:"var(--land)"},G.prov);
    PROV[i] = { el:p, info:info };
  });
  oldG.forEach(function(g){
    var k = nk(g.props.o), info = geoInfo(g.polys);
    var pe=el("path",{d:pathOf(g.polys),"class":"old"},G.old);
    OLDP.push({ k:k, n:OLD2NEW[k], info:info, name:oldName(k), d:pe.getAttribute("d") });
  });
  ISL.forEach(function(s){
    var xs=0, ys=0;
    s[2].forEach(function(pt){ el("circle",{cx:px(pt[0]),cy:py(pt[1]),r:1.6},G.isl); xs+=px(pt[0]); ys+=py(pt[1]); });
    var cx=xs/s[2].length, cy=ys/s[2].length;
    var up=s[0].indexOf("Hoàng")>=0;
    var t=el("text",{x:cx,y:cy,"data-dy":up?-22:26},G.isl); t.textContent=s[0];
    var t2=el("text",{x:cx,y:cy,"data-dy":up?-9:39,"data-s":"1"},G.isl); t2.textContent=s[1];
    s.txt=[t,t2]; s.cy=cy;
  });
  wireMap();
}
/* phần bản đồ nhìn thấy: điện thoại trừ bảng chi tiết trượt từ dưới (khung đích, không phải lúc đang trượt) */
function visArea(){ var r=svg.getBoundingClientRect(), W0=r.width||800, H0=r.height||700, vh=H0; if(MQ.matches && SHEET) vh=Math.max(150, H0-SHEET.target()); return {w:W0, h:vh, H:H0}; }
function homeBox(){
  var bb=[px(102.1), py(23.45), px(116.4), py(7.6)], tb=SCOPE.bbox();
  if(tb) bb=[tb[0]-(tb[2]-tb[0])*0.06, tb[1]-(tb[3]-tb[1])*0.04, tb[2]+(tb[2]-tb[0])*0.06, tb[3]+(tb[3]-tb[1])*0.04];
  var v=visArea(), ar=v.w/Math.max(1,v.h);
  var w=bb[2]-bb[0], h=bb[3]-bb[1]; w*=1.04; h*=1.04;
  if(w/h < ar) w=h*ar; else h=w/ar;
  return { x:(bb[0]+bb[2])/2-w/2 - (ar>1.25 ? w*0.06 : 0), y:(bb[1]+bb[3])/2-h/2, w:w, h:h*v.H/v.h };
}
function oldName(k){ for(var i=0;i<NEW.length;i++) for(var j=0;j<NEW[i][2].length;j++) if(nk(NEW[i][2][j])===k) return NEW[i][2][j]; return k; }

/* ── màu ── */
function mix(hex, t){ // t 0..1: trộn từ nền nhạt tới màu đậm
  var a=[0xE9,0xEE,0xF4], b=[parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)];
  return "#"+a.map(function(v,i){ return Math.round(v+(b[i]-v)*t).toString(16).padStart(2,"0"); }).join("");
}
/* thị phần MANI — v43 (04/12/2026, người dùng chọn "vàng mật ong" theo màu vàng logo MANI, dịu, không chói): vàng kem nhạt (thấp) ⇒ vàng mật ong đậm (≥ 40%);
   có kết quả mà MANI 0% ⇒ be xám nhạt (khác tỉnh chưa có số liệu). */
var SH_HON=["#FDF6E3","#FAE9BC","#F5D78C","#EEC25C","#E2A834","#C98D1C"], SH_M="#C98D1C", SH_O="#ECE7DC", SH_MAX=0.4, SH_INK="#8C5F0A";
function shLerp(a,b,f){ var x=[1,3,5].map(function(i){ return Math.round(parseInt(a.substr(i,2),16)+(parseInt(b.substr(i,2),16)-parseInt(a.substr(i,2),16))*f).toString(16).padStart(2,"0"); }); return "#"+x.join(""); }
function shareCol(t){ t=+t||0; if(t<=0) return SH_O; var x=Math.min(1,t/SH_MAX)*(SH_HON.length-1), i=Math.floor(x); if(i>=SH_HON.length-1) return SH_HON[SH_HON.length-1]; return shLerp(SH_HON[i],SH_HON[i+1],x-i); }
function cmOn(){ return F.view==="win" && F.color==="mani"; }
var STAT = [];
var HS = {}, HSH = {}, TAB = "ov", SHQ = false;   /* SHQ: thị phần đang theo số lượng (kho Thị trường thầu) */
function shN(v){ return SHQ ? nfmt(Math.round(v))+" "+(F.cat==="all"&&!F.sub ? (DENT?"SP":"cái · sợi") : unitNow()) : fm(v); }
/* thị phần tách dao · chỉ khâu (không cộng cái với sợi) cho các tỉnh idx — "dao 20% · chỉ khâu 18%" */
function shSplit(idx){ var t={}; idx.forEach(function(i){ var k=STAT[i]&&STAT[i].sh&&STAT[i].sh.k; if(!k) return; for(var g in k){ var y=t[g]=t[g]||{m:0,t:0}; y.m+=k[g].m; y.t+=k[g].t; } });
  var o=["dao","chi"].filter(function(g){ return t[g] && t[g].t>0; }); if(!o.length) return "";
  return o.map(function(g){ return (g==="dao"?(DENT?"dụng cụ":"dao"):(DENT?"vật liệu":"chỉ khâu"))+' <b>'+Math.round(t[g].m/t[g].t*100)+'%</b>'; }).join(" · "); }
function shL(){ return SHQ ? "số lượng" : mLabel().toLowerCase(); }
/* màu theo nguồn: cả 2 NPP ⇒ tím · có NPP ⇒ màu NPP (trừ khi KQTT lớn hơn hẳn) · chỉ KQTT ⇒ màu KQTT */
function colOf(byN, by){
  if(byN.FU) return FU.color;
  by=by||{}; var hv=byN.HUNGVI||0, ic=byN.ICARE||0, kq=byN.KQTT||0;
  if(hv && ic) return BOTH;
  if(hv || ic){ if(kq && (by.KQTT||0) > (by.HUNGVI||0)+(by.ICARE||0)) return NPP.KQTT.color; return hv ? NPP.HUNGVI.color : NPP.ICARE.color; }
  return kq ? NPP.KQTT.color : "#94A3B8";
}
function srcLabel(){ if(DENT) return "Kết quả thầu nha khoa"; return {all:"Hùng Vĩ + iCare + kết quả thầu thị trường", NPP:"Hùng Vĩ + iCare"}[F.npp] || NPP[F.npp].name; }
function segBar(by, max){ return SRCS.map(function(k){ return by[k] ? '<i style="width:'+(by[k]/max*100)+'%;background:'+NPP[k].color+'"></i>' : ""; }).join(""); }
function computeStats(){
  if(F.view==="fu"){ FU.stats(); return; }
  if(F.view==="act"){ ACT.stats(); return; }
  if(F.view==="pk" && typeof PKG!=="undefined"){ PKG.stats(); return; }      /* Gói thầu (30/11/2026): số gói Báo Đấu Thầu theo tỉnh */
  STAT = NEW.map(function(){ return { n:0, v:0, val:0, qty:0, by:{}, byN:{}, hosp:{}, soon:0, list:[], q:{}, gv:{}, sh:{m:0,t:0} }; });
  HS = {}; HSH = {};
  PKGS.forEach(function(p){
    if(p.ni<0) return;
    if(p.res==="Win" && pass(p,false,{nb:1})){
      var s0=STAT[p.ni], hs=p.h ? (HSH[p.h.key]=HSH[p.h.key]||{m:0,t:0}) : null;
      p.items.forEach(function(it){ if(!itOk0(it) || it.result!=="Win") return; var v0=F.m==="q"?(+it.qty||0):(+it.value||0), mn=isMani(it);
        s0.sh.t+=v0; if(mn) s0.sh.m+=v0; if(hs){ hs.t+=v0; if(mn) hs.m+=v0; } });
    }
    if(!pass(p)) return;
    var s=STAT[p.ni], v=mv(p), x=HS[p.h.key]||(HS[p.h.key]={h:p.h, n:0, v:0, val:0, qty:0, q:{}, gv:{}, last:null, act:0, soon:0, list:[]});
    var pval=pkgValue(p), pq=pkgQty(p);
    s.n++; s.v+=v; s.val+=pval; s.qty+=pq; s.hosp[nk(p.hospital)]=1; s.list.push(p); x.val+=pval; x.qty+=pq;
    s.by[p.npp]=(s.by[p.npp]||0)+v; s.byN[p.npp]=(s.byN[p.npp]||0)+1;
    if(p.status==="warn") s.soon++;
    p.items.forEach(function(it){ if(!itOk(it) || (p.res==="Win" && it.result!=="Win")) return; s.q[it.g]=(s.q[it.g]||0)+it.qty; x.q[it.g]=(x.q[it.g]||0)+it.qty; s.gv[it.g]=(s.gv[it.g]||0)+it.value; x.gv[it.g]=(x.gv[it.g]||0)+it.value; });
    x.n++; x.v+=v; x.list.push(p);
    if(p.res==="Win" && (!x.last || (p.approve||String(p.sk)) > (x.last.approve||String(x.last.sk)))) x.last=p;
    if(p.status==="ok"||p.status==="warn") x.act++; if(p.status==="warn") x.soon++;
  });
  /* v40 (03/12/2026): thị phần MANI theo tỉnh = kho Thị trường thầu (mọi hãng, dao + chỉ khâu) — số cũ chỉ có hàng MANI của file NPP ⇒ ~100% */
  var PS=(typeof COV!=="undefined" && COV.provShare) ? COV.provShare() : null;
  if(PS){ STAT.forEach(function(x,i){ x.sh=PS[i]||{m:0,t:0}; }); var HSS=COV.hospShare(); if(HSS) HSH=HSS; }
  SHQ=!!PS;
  Object.keys(HS).forEach(function(k){ var x=HS[k]; x.dao=0; x.chi=0; GR.forEach(function(g){ var q=x.q[g.k]||0; if(g.top==="dao") x.dao+=q; else if(g.top==="chi") x.chi+=q; }); });
}
function tabVal(x,t){ return x.v; }
function tabUnit(t){ return t==="value" ? "" : t==="dao" ? "cái" : t==="chi" ? "sợi" : (GK[t]?GK[t].u:""); }
function rankList(){ return Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.v>0; }).sort(function(a,b){ return b.v-a.v || b.n-a.n; }); }
function paintMap(){
  var vals = STAT.map(function(s){ return s.v; }).filter(function(v){ return v>0; });
  var max = Math.max.apply(null, vals.concat([1])), min = Math.min.apply(null, vals.concat([max]));
  var lmin=Math.log(min), lspan=Math.max(1e-9, Math.log(max)-lmin);
  var cm=cmOn();
  PROV.forEach(function(P,i){
    if(!P) return;
    var s=STAT[i], fill="var(--land)";
    if(cm){ if(s.sh.t>0) fill=shareCol(s.sh.m/s.sh.t); }
    else if(s.n && F.view==="fu") fill = mix(FU.pcol(s), 0.8);                     /* Theo dõi thầu: màu = tiến độ (giai đoạn) */
    else if(ACT.cov()){ if(s.ct) fill=ACT.covCol(s.cv/s.ct); }                    /* Độ phủ: % cơ sở trúng thầu được chăm sóc */
    else if(s.n){
      var col = F.view==="act" ? ACT.pcol(s) : F.view==="pk" ? PKG.col : colOf(s.byN, s.by);       /* Hoạt động: màu PIC (nhiều lượt nhất ở tỉnh), đậm / nhạt theo số lượt */
      var t = s.v ? 0.34 + 0.6*(vals.length>1 ? (Math.log(s.v)-lmin)/lspan : 1) : 0.34;
      fill = mix(col, Math.min(t,0.95));
    }
    P.el.setAttribute("fill", fill);
    P.el.classList.toggle("sel", i===sel);
    P.el.classList.toggle("dim", sel>=0 && i!==sel);
    P.el.classList.toggle("out", !SCOPE.inProv(i) && !(F.view==="act" && s.n));      /* Hoạt động: tỉnh ngoài địa bàn mà PIC có lượt viếng thăm ⇒ không làm mờ */
  });
  // nhãn (huy hiệu số gói) + vòng nhắc hết hạn — cỡ tính theo điểm ảnh màn hình
  G.lbl.innerHTML=""; G.pulse.innerHTML="";
  var u0 = unitPx();
  G.seaT.setAttribute("font-size",(15*u0).toFixed(2)); G.seaT.setAttribute("letter-spacing",(5*u0).toFixed(2));
  [].forEach.call(G.isl.querySelectorAll("text"),function(t){ t.setAttribute("font-size",((t.dataset.s?10:11.5)*u0).toFixed(2)); t.setAttribute("stroke-width",(3*u0).toFixed(2));
    t.setAttribute("y",(ISL[t.textContent.indexOf("Hoàng")>=0||t.textContent==="(Đà Nẵng)"?0:1].cy+ (+t.dataset.dy)*u0).toFixed(2)); });
  [].forEach.call(G.isl.querySelectorAll("circle"),function(c){ c.setAttribute("r",(2*u0).toFixed(2)); });
  var u = u0, k = VB0.w/vb.w, motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  PROV.forEach(function(P,i){
    if(!P || !P.info.c) return;
    var s=STAT[i], c=P.info.c, showName = k>1.7 || i===sel;
    if(i===sel){ if(!s.n && showName){ var z=el("text",{x:c[0],y:c[1],"class":"lbl mute","font-size":(12*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.lbl); z.textContent=NEW[i][0]; } return; }
    var fuv = F.view==="fu";
    if(cm ? s.sh.t>0 : (s.n || (fuv && s.warn))){
      var cov=ACT.cov(), col = cm ? shareCol(s.sh.m/s.sh.t) : cov ? ACT.covCol(s.cv/s.ct) : fuv ? (s.n ? FU.pcol(s) : "#B42318") : F.view==="act" ? ACT.pcol(s) : F.view==="pk" ? PKG.col : colOf(s.byN, s.by), lab = cm ? Math.round(s.sh.m/s.sh.t*100)+"%" : cov ? s.cv+"/"+s.ct : s.n ? String(s.n) : "!";
      var r = (cm ? 13 : s.n>=10? 12 : 10)*u;
      if(s.soon && motion && !cm) el("circle",{cx:c[0],cy:c[1],r:r.toFixed(2),"class":"pulse"+(fuv?" wr":"")},G.pulse);
      var g=el("g",{"class":"bdg"},G.lbl);
      el("circle",{cx:c[0],cy:c[1],r:r.toFixed(2),stroke:col},g);
      var t=el("text",{x:c[0],y:(c[1]+(lab.length>3?3.4:4)*u).toFixed(2),"font-size":((lab.length>3?9:lab.length>2?10:11.5)*u).toFixed(2)},g); t.textContent=lab;
      if(showName){ var n=el("text",{x:c[0],y:(c[1]+r+15*u).toFixed(2),"class":"lbl","font-size":(12*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.lbl); n.textContent=NEW[i][0]; }
    } else if(k>2.2 && (sel<0 || i===sel)){
      var m=el("text",{x:c[0],y:c[1],"class":"lbl mute","font-size":(11.5*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.lbl); m.textContent=NEW[i][0];
    }
  });
  paintBubbles();
  paintLegend();
}
function paintBubbles(){
  G.bub.innerHTML=""; G.hm.innerHTML=""; svg.parentNode.classList.toggle("zoomed", sel>=0);
  if(sel<0) return;
  var u = unitPx();
  if(NEW[sel][2].length>1) OLDP.forEach(function(o){
    if(o.n!==sel || !o.info.c) return;
    var t=el("text",{x:o.info.c[0],y:o.info.c[1],"class":"oldlbl","font-size":(11*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.bub); t.textContent=o.name+" (cũ)";
  });
  var xs=Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.h.ni===sel && x.h.xy && (!selOld || x.h.oi===selOld); });
  if(selH && selH.ni===sel && selH.xy && !HS[selH.key]) xs.push({h:selH, v:0, n:0, top:0, fu:[]});   // cơ sở đang xem chưa có gói trong bộ lọc
  /* chấm xám = cơ sở y tế công lập (danh mục csyt.js, có toạ độ) chưa có gói trong bộ lọc — bấm để xem thông tin */
  var have={}; xs.forEach(function(x){ have[x.h.key]=1; });
  if(F.view!=="act" && F.view!=="pk") (FBYP[sel]||[]).forEach(function(f){
    if(!f.ll || (selOld && f.oi && f.oi!==selOld) || (f.h && have[f.h.key]) || !ownOk(isPv(f))) return;
    var g=el("g",{"class":"fd"+(isPv(f)?" pv":""),"data-f":f.id},G.hm); el("circle",{cx:px(f.ll[0]).toFixed(2),cy:py(f.ll[1]).toFixed(2),r:((MQ.matches?4.2:3.4)*u).toFixed(2)},g);
  });
  if(!xs.length) return;
  var mx=Math.max.apply(null, xs.map(function(x){ return x.v; }).concat([1])), rk={};
  if(F.view!=="fu" && !ACT.cov()) rankList().slice(0,10).forEach(function(y,i){ rk[y.h.key]=i+1; });
  xs.sort(function(a,b){ return a.v-b.v; });                       // nhỏ vẽ trước, lớn đè lên
  var boxes=[], lab=xs.slice().sort(function(a,b){ return (selH&&b.h===selH?1e18:0)-(selH&&a.h===selH?1e18:0) || b.v-a.v; });
  var fs=11.5*u, showN=lab.length<=14?lab.length:Math.max(8, Math.round(14*Math.min(2, (VB0.w/vb.w)/8)));
  var place={};
  lab.forEach(function(x,i){
    if(i>=showN && !(selH&&x.h===selH)) return;
    var r=(6.5+9*Math.sqrt(x.v/mx))*u, nm=short(x.h.name), w=nm.length*fs*0.56, hgt=fs*1.2;
    var bx=[x.h.xy[0]+r+3*u, x.h.xy[1]-hgt/2, x.h.xy[0]+r+3*u+w, x.h.xy[1]+hgt/2];
    if(bx[2]>vb.x+vb.w) bx=[x.h.xy[0]-r-3*u-w, bx[1], x.h.xy[0]-r-3*u, bx[3]];
    for(var j=0;j<boxes.length;j++){ var o=boxes[j]; if(!(bx[2]<o[0]||bx[0]>o[2]||bx[3]<o[1]||bx[1]>o[3])) return; }
    boxes.push(bx); place[x.h.key]=bx;
  });
  xs.forEach(function(x){
    var r=(F.view==="act" && !x.v ? (x.cov===false?5.4:4.2) : 6.5+9*Math.sqrt(x.v/mx))*u, h=x.h, hs=HSH[h.key], col=F.view==="act" ? ACT.col(x) : F.view==="fu" ? FU.col(x) : (cmOn() && hs && hs.t>0) ? shareCol(hs.m/hs.t) : colOf(h.npps);
    var g=el("g",{"class":"hm"+(rk[h.key]?" top":"")+(selH&&selH===h?" on":""),"data-h":h.key},G.hm);
    if(rk[h.key] || (selH&&selH===h)) el("circle",{cx:h.xy[0],cy:h.xy[1],r:(r+4*u).toFixed(2),"class":"ring"},g);
    if(F.view==="fu" && x.warn) el("circle",{cx:h.xy[0],cy:h.xy[1],r:(r+(selH===h?7.5:4)*u).toFixed(2),"class":"wr"},g);
    el("circle",{cx:h.xy[0],cy:h.xy[1],r:r.toFixed(2),"class":"c",stroke:col},g);
    el("circle",{cx:h.xy[0],cy:h.xy[1],r:(r*0.45).toFixed(2),fill:col,stroke:"none"},g);
    var bx=place[h.key];
    if(bx){ var t=el("text",{x:bx[0].toFixed(2),y:(h.xy[1]+fs*0.36).toFixed(2),"font-size":fs.toFixed(2),"stroke-width":(3*u).toFixed(2)},g);
      t.textContent=(rk[h.key]?"#"+rk[h.key]+" ":"")+short(h.name); }
  });
}
function short(n){ n=String(n||""); n=n.replace(/^bệnh viện\s+/i,"BV ").replace(/^trung tâm y tế\s+/i,"TTYT ").replace(/đa khoa/ig,"ĐK"); return n.length>30?n.slice(0,28)+"…":n; }
/* chú giải: thu gọn được; tự thu gọn khi phóng to vào 1 tỉnh (không che chấm bệnh viện), bấm "Chú giải" để mở */
var LG={ user:null, tmp:null,
  eff:function(){ if(LG.user==null){ var v=null; try{ v=localStorage.getItem("tm_legend"); }catch(_){} LG.user = v ? v==="1" : !MQ.matches; }
    return LG.tmp!=null ? LG.tmp : (sel<0 && F.view!=="fu" ? LG.user : false); },
  toggle:function(){ var now=!LG.eff(); if(sel<0){ LG.user=now; LG.tmp=null; try{ localStorage.setItem("tm_legend", now?"1":"0"); }catch(_){} } else LG.tmp=now; paintLegend(); } };
function lgWrap(L, inner){
  var open=LG.eff();
  L.className="legend"+(open?"":" min");
  L.innerHTML='<button class="lgt" type="button" id="lg-t" aria-expanded="'+open+'">Chú giải <i aria-hidden="true">▾</i></button><div class="lgb">'+inner+'</div>';
  document.getElementById("lg-t").onclick=LG.toggle;
}
function paintLegend(){
  var L=document.getElementById("legend");
  var dotRow = sel>=0 ? (F.own!=="tn"?'<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="3.6" fill="#A3AFBF" stroke="#fff"/></svg> Cơ sở công lập chưa có gói (trong bộ lọc)</div>':'')+
    (F.own!=="cl"?'<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="3.6" fill="#fff" stroke="'+PVCOL+'" stroke-width="1.8"/></svg> Cơ sở tư nhân · mua sắm theo hợp đồng</div>':'') : '';
  if(F.view==="fu") return lgWrap(L, FU.legend()+dotRow);
  if(F.view==="act") return lgWrap(L, ACT.legend());
  if(F.view==="pk") return lgWrap(L, PKG.legend());
  var ramp=function(c){ return '<span class="ramp">'+[0.3,0.48,0.66,0.84,0.95].map(function(t){ return '<i style="background:'+mix(c,t)+'"></i>'; }).join("")+'</span>'; };
  var bub = sel>=0 ? '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="#fff" stroke="'+NPP.HUNGVI.color+'" stroke-width="2.5"/><circle cx="9" cy="9" r="2.6" fill="'+NPP.HUNGVI.color+'"/></svg> Bệnh viện (to = '+(F.m==="q"?"số lượng lớn":"giá trị lớn")+', vòng vàng = top 10)</div>'+dotRow : '';
  if(cmOn()){
    var warn = (F.npp!=="all" && F.npp!=="KQTT") ? '<div class="row" style="color:var(--warn)">Nguồn đang lọc chỉ có nhà phân phối (= MANI). Bấm Mọi nguồn để so với hãng khác.</div>'
      : F.cat==="chi" && !DENT ? '<div class="row" style="color:var(--warn)">Kết quả thầu thị trường hiện chỉ có dao. Chưa so sánh được chỉ khâu.</div>' : '';
    return lgWrap(L,
      '<div class="row"><span class="ramp" style="width:150px">'+[0,0.04,0.12,0.2,0.28,0.36,0.4].map(function(t){ return '<i style="background:'+shareCol(t)+'"></i>'; }).join("")+'</span></div>'+
      '<div class="row" style="justify-content:space-between;width:150px;margin-top:0"><span>0%</span><span>≥ 40%</span></div>'+
      '<div class="row">Số trên tỉnh = % MANI theo '+shL()+' trúng</div>'+warn+bub);
  }
  lgWrap(L,
    '<div class="row">'+ramp(NPP.HUNGVI.color)+' Hùng Vĩ</div>'+
    '<div class="row">'+ramp(NPP.ICARE.color)+' iCare</div>'+
    '<div class="row"><span class="ramp" style="width:18px"><i style="background:'+mix(BOTH,.7)+'"></i></span> Cả 2 nhà phân phối</div>'+
    '<div class="row">'+ramp(NPP.KQTT.color)+' Kết quả thầu thị trường</div>'+
    '<div class="row" style="color:var(--t3)">Đậm hơn = '+(F.m==="q"?"số lượng":"giá trị")+' cao hơn · số = số gói</div>'+
    '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="#FF1F5A" stroke-width="2.4"/></svg> Có hợp đồng còn ≤ '+SOON_MONTHS+' tháng</div>'+bub);
}

/* ── phóng to / kéo ── */
function unitPx(){ var r=svg.getBoundingClientRect(); var s=Math.min(r.width/vb.w, r.height/vb.h); return (s>0 ? 1/s : 1) * (r.width<600 ? 0.8 : 1); }
var anim=null;
function setVB(v){ if(!(v.w>0 && v.h>0 && isFinite(v.x) && isFinite(v.y))) return; vb=v; svg.setAttribute("viewBox", v.x+" "+v.y+" "+v.w+" "+v.h); }
function animateTo(t, ms){
  if(anim) cancelAnimationFrame(anim);
  var s=Object.assign({},vb), t0=performance.now(); ms = matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : (ms||650);
  (function step(now){
    var u=Math.max(0, Math.min(1,(now-t0)/ms)), e=   /* mốc khung hình đầu có thể sớm hơn t0 (máy chậm) ⇒ u âm ⇒ khung nhìn âm */
      u<.5? 4*u*u*u : 1-Math.pow(-2*u+2,3)/2;
    setVB({x:s.x+(t.x-s.x)*e, y:s.y+(t.y-s.y)*e, w:s.w+(t.w-s.w)*e, h:s.h+(t.h-s.h)*e});
    if(u<1) anim=requestAnimationFrame(step); else { anim=null; paintMap(); }
  })(t0);
}
function fitBox(bb, pad, minDiv){
  var v=visArea(), ar=v.w/Math.max(1,v.h);
  var w=bb[2]-bb[0], h=bb[3]-bb[1]; pad=pad||.18;
  w*= (1+pad*2); h*=(1+pad*2);
  if(w/h < ar) w=h*ar; else h=w/ar;
  var minW = VB0.w/(minDiv||10); if(w<minW){ h*=minW/w; w=minW; }
  return { x:(bb[0]+bb[2])/2-w/2, y:(bb[1]+bb[3])/2-h/2, w:w, h:h*v.H/v.h };   // phần dưới (bị bảng trượt che) để trống
}
function zoomBy(f, cx, cy){
  var nw=Math.max(VB0.w/14, Math.min(VB0.w*1.2, vb.w*f)), nh=vb.h*nw/vb.w;
  if(cx==null){ cx=vb.x+vb.w/2; cy=vb.y+vb.h/2; }
  var nx=cx-(cx-vb.x)*nw/vb.w, ny=cy-(cy-vb.y)*nh/vb.h;
  setVB({x:nx,y:ny,w:nw,h:nh}); schedPaint();
}
var pt=null; function schedPaint(){ if(pt) return; pt=requestAnimationFrame(function(){ pt=null; paintMap(); }); }
function svgPt(e){ var r=svg.getBoundingClientRect(); var sx=vb.w/r.width, sy=vb.h/r.height, s=Math.max(sx,sy);
  var ox=(r.width*s-vb.w)/2, oy=(r.height*s-vb.h)/2; return { x:vb.x+(e.clientX-r.left)*s-ox, y:vb.y+(e.clientY-r.top)*s-oy, s:s }; }

function wireMap(){
  var tip=document.getElementById("tip"), card=svg.parentNode, drag=null, moved=false;
  svg.addEventListener("wheel",function(e){ e.preventDefault(); var p=svgPt(e); zoomBy(e.deltaY>0?1.18:1/1.18, p.x, p.y); },{passive:false});
  var pts={}, pinch=null;
  function npts(){ return Object.keys(pts).length; }
  svg.addEventListener("pointerdown",function(e){
    pts[e.pointerId]={x:e.clientX,y:e.clientY};
    if(npts()===2){ var k=Object.keys(pts), a=pts[k[0]], b=pts[k[1]]; pinch={d:Math.hypot(a.x-b.x,a.y-b.y)||1}; drag=null; moved=true; return; }
    drag={x:e.clientX,y:e.clientY,vb:Object.assign({},vb),s:svgPt(e).s}; moved=false; });
  window.addEventListener("pointermove",function(e){
    if(pts[e.pointerId]) pts[e.pointerId]={x:e.clientX,y:e.clientY};
    if(pinch && npts()===2){ var k=Object.keys(pts), a=pts[k[0]], b=pts[k[1]], d=Math.hypot(a.x-b.x,a.y-b.y)||1, m=svgPt({clientX:(a.x+b.x)/2,clientY:(a.y+b.y)/2});
      zoomBy(pinch.d/d, m.x, m.y); pinch.d=d; return; }
    if(drag){ var dx=e.clientX-drag.x, dy=e.clientY-drag.y; if(Math.abs(dx)+Math.abs(dy)>6){ moved=true; svg.classList.add("drag"); }
      if(moved) setVB({x:drag.vb.x-dx*drag.s, y:drag.vb.y-dy*drag.s, w:drag.vb.w, h:drag.vb.h}); }
  });
  function up(e){ delete pts[e.pointerId]; if(npts()<2) pinch=null; if(drag && moved) schedPaint(); drag=null; svg.classList.remove("drag"); if(!npts()) setTimeout(function(){ moved=false; },0); }
  window.addEventListener("pointerup",up); window.addEventListener("pointercancel",up);
  svg.addEventListener("mousemove",function(e){
    var hmk=e.target.closest(".hm");
    if(hmk && HOVER && !(drag&&moved)){ var x=HS[hmk.dataset.h], r0=card.getBoundingClientRect(), tk=F.view+(ACT.cov()?"c":"")+"|h|"+hmk.dataset.h;
      if(x && tip._k!==tk){ tip._k=tk;
        if(F.view==="act" && ACT.cov() && !x.h.acc) tip.innerHTML=ACT.tipCov(x);
        else if(F.view==="act" && x.h.acc) tip.innerHTML=ACT.tipH(x);
        else if(F.view==="fu") tip.innerHTML=FU.tipH(x)+ACT.tipFac(x.h.f);
        else { var btx=brandTxt(x.list&&x.list.length?x.list:x.h.pk); tip.innerHTML='<b>'+esc(x.h.name)+'</b><br><span class="m">'+esc(NEW[x.h.ni][0])+(isPv(x.h.f)?' · tư nhân':' · công lập')+'</span>'+(btx?'<br><span class="bm">'+btx+'</span>':'')+'<br>'+x.n+' gói · '+vnd(x.val)+' · '+nfmt(x.qty)+' '+unitNow()+(x.last?'<br><span class="m">Trúng gần nhất '+lastD(x.last)+'</span>':'')+ACT.tipFac(x.h.f)+'<div class="m">Bấm để xem chi tiết</div>'; }
        tip.classList.toggle("card", !!tip.querySelector(".pvc"));
        if(!x.h.acc){ CRMX.warm(x.h); MSCX.warm(x.h); }
      }
      if(x){
        var tw=tip.offsetWidth||260, th=tip.offsetHeight||110, tx=e.clientX-r0.left+14, ty=e.clientY-r0.top+14;
        if(tx+tw>r0.width-6) tx=e.clientX-r0.left-tw-14; if(ty+th>r0.height-6) ty=e.clientY-r0.top-th-14; tip.style.left=Math.max(6,tx)+"px"; tip.style.top=Math.max(6,ty)+"px"; tip.style.opacity=1; return; } }
    var fdk=e.target.closest(".fd");
    if(fdk && HOVER && !(drag&&moved) && FID[fdk.dataset.f]){ var ff=FID[fdk.dataset.f], r1=card.getBoundingClientRect();
      if(tip._k!=="f|"+ff.id){ tip._k="f|"+ff.id;
      tip.classList.remove("card"); tip.innerHTML='<b>'+esc(ff.name)+'</b><br><span class="m">'+esc(CT[ff.t]||"Cơ sở y tế")+(isPv(ff)?' · <b style="color:'+PVCOL+'">tư nhân</b>':(ff.lv?' · '+esc(ff.lv):'')+' · công lập')+'</span><br><span class="m">'+(isPv(ff)?'Mua sắm theo hợp đồng mua sắm (không đấu thầu). Bấm để xem.':'Chưa có gói thầu trong bộ lọc. Bấm để xem thông tin.')+'</span>'+ACT.tipFac(ff); }
      var tw1=tip.offsetWidth||260, th1=tip.offsetHeight||80, tx1=e.clientX-r1.left+14, ty1=e.clientY-r1.top+14;
      if(tx1+tw1>r1.width-6) tx1=e.clientX-r1.left-tw1-14; if(ty1+th1>r1.height-6) ty1=e.clientY-r1.top-th1-14; tip.style.left=Math.max(6,tx1)+"px"; tip.style.top=Math.max(6,ty1)+"px"; tip.style.opacity=1; return; }
    var t=e.target.closest(".prov"); if(!t || drag&&moved || !HOVER){ tip.style.opacity=0; tip._k=null; return; }
    var i=+t.dataset.i, s=STAT[i], r=card.getBoundingClientRect();
    if(tip._k===F.view+TAB+"|p|"+i){ var tw2=tip.offsetWidth||260, th2=tip.offsetHeight||110, x2=e.clientX-r.left+14, y2=e.clientY-r.top+14;
      if(x2+tw2>r.width-6) x2=e.clientX-r.left-tw2-14; if(y2+th2>r.height-6) y2=e.clientY-r.top-th2-14; tip.style.left=Math.max(6,x2)+"px"; tip.style.top=Math.max(6,y2)+"px"; tip.style.opacity=1; return; }
    tip._k=F.view+TAB+"|p|"+i;
    var tpx=(F.view==="win" && TIPP) ? TIPP(i) : "";      /* v58: chú thích tỉnh của tab Ưu tiên tiếp cận / Nhà thầu */
    if(F.view==="act") tip.innerHTML=ACT.tipP(i); else if(F.view==="fu") tip.innerHTML=FU.tipP(i); else if(F.view==="pk") tip.innerHTML=PKG.tipP(i); else if(tpx) tip.innerHTML=tpx; else
    tip.innerHTML='<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+REGION[NEW[i][1]]+'</span><br>'+
      (NEW[i][2].length>1||NEW[i][2][0]!==NEW[i][0] ? '<span class="m">Gồm: '+esc(NEW[i][2].join(", "))+'</span><br>' : '')+
      (s.n ? (F.res==="win"?'Gói trúng: ':'Gói tham dự: ')+'<b>'+s.n+'</b> · '+Object.keys(s.hosp).length+' bệnh viện<br>Giá trị: <b>'+vnd(s.val)+'</b> · Số lượng: <b>'+nfmt(s.qty)+' '+unitNow()+'</b>'+
        '<br><span class="m">'+SRCS.filter(function(k){ return s.byN[k]; }).map(function(k){ return NPP[k].name+" "+s.byN[k]; }).join(" · ")+'</span>'+(s.soon?'<br><span style="color:#FFD08A">'+s.soon+' hợp đồng sắp hết hạn</span>':'')
        : '<span class="m">Chưa có gói '+(F.res==="win"?"trúng":"tham dự")+' trong kỳ lọc</span>')+
      (s.sh.t>0 && (cmOn() || F.npp==="all" || F.npp==="KQTT") ? '<br>Thị phần MANI: <b>'+Math.round(s.sh.m/s.sh.t*100)+'%</b> <span class="m">('+shL()+' trúng)</span>' : '');
    tip.classList.toggle("card", !!tip.querySelector(".pvc"));
    var tw=tip.offsetWidth||260, th=tip.offsetHeight||110, x=e.clientX-r.left+14, y=e.clientY-r.top+14;
    if(x+tw>r.width-6) x=e.clientX-r.left-tw-14; if(y+th>r.height-6) y=e.clientY-r.top-th-14; x=Math.max(6,x); y=Math.max(6,y);
    tip.style.left=x+"px"; tip.style.top=y+"px"; tip.style.opacity=1;
  });
  svg.addEventListener("mouseleave",function(){ tip.style.opacity=0; tip._k=null; });
  svg.addEventListener("click",function(e){
    if(moved) return;
    if(ACT.picking()){ var pp=svgPt(e); tip.style.opacity=0; ACT.pickAt(pp.x, pp.y); return; }     /* đang ghim vị trí khách hàng */
    var hmk=e.target.closest(".hm"); if(hmk && HK[hmk.dataset.h]){ tip.style.opacity=0; selectHosp(HK[hmk.dataset.h]); return; }
    var fdk=e.target.closest(".fd"); if(fdk && FID[fdk.dataset.f]){ tip.style.opacity=0; selectHosp(hospOf(FID[fdk.dataset.f])); return; }
    tip.style.opacity=0;
    var t=e.target.closest(".prov"); if(!t){ if(sel>=0) goUp(); return; }   // bấm ra biển ⇒ lùi 1 cấp
    selectProv(+t.dataset.i);
  });
  document.getElementById("zin").onclick=function(){ zoomBy(1/1.4); };
  document.getElementById("zout").onclick=function(){ zoomBy(1.4); };
  document.getElementById("zhome").onclick=function(){ selectProv(-1); };
  window.addEventListener("resize",function(){ hdrH(); if(SHEET) SHEET.apply(); var was=(sel<0 && Math.abs(vb.w-VB0.w)<1); VB0=homeBox(); if(was) setVB(VB0); });
  window.addEventListener("keydown",function(e){ if(e.key==="Escape" && !e.target.matches("input")) goUp(); });
  window.addEventListener("resize",function(){ schedPaint(); });
}
function crumbSet(){
  var c=document.getElementById("crumb"), i=sel;
  var home=SCOPE.pic() ? "Địa bàn "+SCOPE.pic() : "Toàn quốc";
  if(i<0){ c.innerHTML="<b>"+esc(home)+"</b>"; return; }
  if(selH) c.innerHTML='<button class="bk" id="cr-up" type="button" title="Về '+esc(NEW[i][0])+' (Esc)">‹ '+esc(NEW[i][0])+'</button> <b>'+esc(selH.name.length>34?selH.name.slice(0,32)+"…":selH.name)+'</b>';
  else c.innerHTML='<button class="bk" id="cr-up" type="button" title="Về '+esc(home.toLowerCase())+' (Esc)">‹ '+esc(home)+'</button> <b>'+esc(NEW[i][0])+'</b>';
  document.getElementById("cr-up").onclick=goUp;
}
function goUp(){ if(selH) selectProv(sel); else if(sel>=0) selectProv(-1); }
function histSet(how){
  if(how==="none") return;
  try{ var url=sel<0 ? location.pathname+location.search : "#"+encodeURIComponent(NEW[sel][0])+(selH?"/"+encodeURIComponent(selH.name):""), st={wm:1,p:sel,h:selH?selH.key:null}, cur=history.state;
    if(how==="replace"||(cur&&cur.wm&&cur.p===st.p&&cur.h===st.h)) history.replaceState(st,"",url); else history.pushState(st,"",url); }catch(_){}
}
function provBox(i){   // khung: nơi có bệnh viện trúng (dễ đọc tên); không có ⇒ cả tỉnh
  var xs=Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.h.ni===i && x.h.xy; });
  if(xs.length<2) return {bb:PROV[i].info.bb.slice(), d:10};
  var b=[1e9,1e9,-1e9,-1e9]; xs.forEach(function(x){ b[0]=Math.min(b[0],x.h.xy[0]); b[1]=Math.min(b[1],x.h.xy[1]); b[2]=Math.max(b[2],x.h.xy[0]); b[3]=Math.max(b[3],x.h.xy[1]); });
  var pb=PROV[i].info.bb, cw=Math.max(b[2]-b[0],8), ch=Math.max(b[3]-b[1],6), cx=(b[0]+b[2])/2, cy=(b[1]+b[3])/2;
  if(cw>(pb[2]-pb[0])*0.55||ch>(pb[3]-pb[1])*0.55) return {bb:pb.slice(), d:10};      // bệnh viện rải khắp tỉnh ⇒ xem cả tỉnh
  return {bb:[cx-cw/2-6,cy-ch/2-4,cx+cw/2+12,cy+ch/2+4], d:18};
}
function mobScroll(){
  if(MQ.matches) return;               // điện thoại: bảng trượt đã mở sẵn (SHEET)
  if(window.innerWidth>980) return;
  var sd=document.querySelector(".side"), mc=document.querySelector(".mapcard"); if(!sd||!mc) return;
  var y=sd.getBoundingClientRect().top+window.scrollY-mc.offsetHeight-6;
  if(Math.abs(window.scrollY-y)>4) window.scrollTo({top:Math.max(0,y),behavior:"smooth"});
}
function selectProv(i,how){
  if(typeof NEWS!=="undefined") NEWS.close(true);
  var same = (i===sel && i>=0 && !selH);
  if(i!==sel) LG.tmp=null;
  sel=i; selOld=null; selH=null; query="";
  if(MQ.matches) SHEET.to(i<0 ? "peek" : "half");
  crumbSet();
  if(i<0){ VB0=homeBox(); animateTo(VB0); } else if(!same){ var pb=provBox(i); animateTo(fitBox(pb.bb,0.12,pb.d)); }
  paintMap(); renderSide(); SB.scrollTop=0; histSet(how);
  if(i>=0) mobScroll(); else if(window.innerWidth<=980 && !MQ.matches) window.scrollTo({top:0,behavior:"smooth"});
}
/* phóng vừa phải: thấy cơ sở + vài cơ sở gần (cùng tỉnh) để còn định hướng */
function hospBox(h){
  var bb=[h.xy[0]-4,h.xy[1]-3,h.xy[0]+4,h.xy[1]+3];
  Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.h!==h && x.h.ni===h.ni && x.h.xy; })
    .map(function(x){ return [Math.hypot(x.h.xy[0]-h.xy[0], x.h.xy[1]-h.xy[1]), x.h.xy]; }).filter(function(a){ return a[0]<22; })
    .sort(function(a,b){ return a[0]-b[0]; }).slice(0,4)
    .forEach(function(a){ bb[0]=Math.min(bb[0],a[1][0]); bb[1]=Math.min(bb[1],a[1][1]); bb[2]=Math.max(bb[2],a[1][0]); bb[3]=Math.max(bb[3],a[1][1]); });
  return bb;
}
function selectHosp(h,how){
  if(!h) return;
  if(typeof NEWS!=="undefined") NEWS.close(true);
  if(h.ni!==sel) LG.tmp=null;
  sel=h.ni; selH=h; selOld=null;
  if(MQ.matches) SHEET.to("half");
  crumbSet();
  if(h.xy) animateTo(fitBox(hospBox(h),0.3,16)); else { var pb=provBox(sel); animateTo(fitBox(pb.bb,0.12,pb.d)); }
  paintMap(); renderSide(); histSet(how); mobScroll();
}
/* ═════════ BẢNG TRƯỢT (điện thoại) ═════════ 3 mức: peek (tiêu đề + số tổng) · half · full; kéo thanh / tiêu đề, bấm thanh để đổi mức */
var SHEET=(function(){
  var side=document.querySelector(".side"), grab=document.getElementById("grab"), hd=side.querySelector(".sidehd"), st="peek", d=null;
  function avail(){ return window.innerHeight - document.getElementById("top").offsetHeight - 6; }
  function hOf(x){ var a=avail(); return x==="full" ? a : x==="half" ? Math.round(a*0.52) : Math.min(200, Math.round(a*0.3)); }
  function apply(){ if(!MQ.matches){ side.style.removeProperty("--sh"); return; } side.style.setProperty("--sh", hOf(st)+"px"); }
  function to(x){ st=x; apply(); }
  function target(){ return MQ.matches ? hOf(st) : 0; }
  function down(e){
    if(!MQ.matches || (e.target.closest("button,a,input,select") && e.target!==grab)) return;
    d={ y:e.clientY, h:side.offsetHeight, t:Date.now(), moved:false, id:e.pointerId };
    side.classList.add("drag"); try{ (e.currentTarget).setPointerCapture(e.pointerId); }catch(_){}
  }
  function move(e){
    if(!d || e.pointerId!==d.id) return;
    var dy=d.y-e.clientY; if(Math.abs(dy)>5) d.moved=true;
    if(d.moved){ var h=Math.max(hOf("peek")-40, Math.min(avail(), d.h+dy)); side.style.setProperty("--sh", h+"px"); }
  }
  function up(e){
    if(!d || e.pointerId!==d.id) return;
    side.classList.remove("drag");
    var h=side.offsetHeight, v=(d.y-e.clientY)/Math.max(1,Date.now()-d.t), was=st;
    if(!d.moved){ if(e.target===grab || e.target.closest(".sidehd")) st = st==="peek" ? "half" : st==="half" ? "full" : "half"; }
    else if(v>0.5) st = st==="peek" ? "half" : "full";
    else if(v<-0.5) st = st==="full" ? "half" : "peek";
    else { var c=["peek","half","full"].map(function(x){ return [Math.abs(hOf(x)-h), x]; }).sort(function(a,b){ return a[0]-b[0]; }); st=c[0][1]; }
    d=null; apply();
    if(was!==st && st==="peek") SB.scrollTop=0;
  }
  [grab, hd].forEach(function(n){ n.addEventListener("pointerdown",down); n.addEventListener("pointermove",move); n.addEventListener("pointerup",up); n.addEventListener("pointercancel",up); });
  grab.addEventListener("keydown",function(e){ if(e.key==="Enter"||e.key===" "){ e.preventDefault(); to(st==="peek"?"half":st==="half"?"full":"peek"); } });
  return { to:to, apply:apply, target:target, state:function(){ return st; } };
})();
window.addEventListener("popstate",function(e){ var st=e.state; if(st&&st.wm&&st.h&&HK[st.h]) selectHosp(HK[st.h],"none"); else selectProv(st&&st.wm?st.p:-1,"none"); });
try{ history.replaceState({wm:1,p:-1},"",location.href); }catch(_){}

/* ═════════ BẢNG BÊN ═════════ */
var SB=document.getElementById("sb"), openHosp={}, query="";
function statusTag(p){
  if(p.res!=="Win") return '<span class="st '+(p.res==="Fail"?"fail":p.res==="Cancel"?"mute":"pend")+'">'+({Fail:"Trượt",Cancel:"Hủy",Pending:"Chờ kết quả"}[p.res]||p.res||"—")+'</span>';
  var m={ok:["ok","Đang thực hiện"],warn:["warn","Sắp hết hạn"],bad:["bad","Đã hết hạn"],na:["mute","Chưa có ngày phê duyệt"]}[p.status];
  return '<span class="st '+m[0]+'">'+m[1]+'</span>';
}
function timeline(p){
  if(p.res!=="Win" || !p.approve) return "";
  var tot=monthsBetween(p.approve,p.end), done=Math.max(0,Math.min(tot,monthsBetween(p.approve,NOW)));
  var pct=tot>0? done/tot*100 : 100, col={ok:"var(--ok)",warn:"var(--warn)",bad:"var(--mute)"}[p.status]||"var(--sky)";
  var left=monthsBetween(NOW,p.end);
  return '<div class="tl" title="Đã thực hiện '+Math.round(pct)+'%"><i style="width:'+pct.toFixed(1)+'%;background:'+col+'"></i></div>'+
    '<div class="tld"><span>'+d2(p.approve)+'</span><span>'+(left>0? "còn "+(left>=1? Math.round(left)+" tháng" : Math.round(left*30.44)+" ngày") : "hết hạn "+Math.round(-left)+" tháng trước")+'</span><span>'+d2(p.end)+'</span></div>';
}
function pkgHtml(p, filt){
  var items=p.items.filter(filt||itOk);
  var rows=items.map(function(it){
    var g=GK[it.g]||GK.other, e=g.top==="chi"?sutOf(it.code):null;
    return '<tr><td'+(it.pname?' title="'+esc(it.pname)+'"':'')+'><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+g.c+';margin-right:5px"></i>'+esc(it.code||"—")+(p.npp==="KQTT"&&it.mfr?' <span class="it-mfr">'+esc(it.mfr)+(it.country?' · '+esc(MTR(it.country)):'')+'</span>':'')+' <span style="color:var(--t3)">'+(g.top==="dao"?(it.knife||g.name.replace("Dao ","")):((e?e[1]+" ":"")+g.name.replace("Chỉ ","")))+'</span>'+(it.result&&it.result!==p.res?' <span class="st '+(it.result==="Win"?"win":it.result==="Fail"?"fail":"pend")+'">'+esc({Win:"Trúng",Fail:"Trượt",Pending:"Chờ kết quả",Cancel:"Hủy"}[it.result]||it.result)+'</span>':'')+'</td>'+
      '<td class="r">'+nfmt(it.qty)+(it.unit?' '+esc(MTR(it.unit.toLowerCase())):'')+'</td><td class="r">'+(it.price?prn(it.price):"—")+'</td><td class="r">'+(it.value?vnd(it.value):"—")+'</td></tr>';
  }).join("");
  return '<div class="pkg">'+
    '<div class="t">'+esc(p.tender || ("Gói thầu "+(p.tbmtRaw[0]||p.tbmt||"")))+'</div>'+
    '<div class="meta"><span>'+statusTag(p)+'</span>'+
      '<span class="npp"><i class="dot" style="background:'+NPP[p.npp].color+'"></i>'+NPP[p.npp].name+'</span>'+
      (p.tbmtRaw.length?'<span>Số TBMT <b>'+esc(p.tbmtRaw.join(", "))+'</b></span>':'')+
      '<span>FY'+p.fy+(p.q?' · Q'+p.q:'')+'</span>'+
      (p.approve?'<span>Phê duyệt <b>'+d2(p.approve)+'</b></span>':'')+
      '<span>Thời hạn <b>'+p.dur+' tháng</b></span>'+
      (p.kq&&p.kq.method?'<span>'+esc(p.kq.method)+'</span>':'')+(p.kq&&p.kq.bidders?'<span>'+String(Math.round(p.kq.bidders*10)/10).replace(".",MDC)+' nhà thầu / mặt hàng</span>':'')+
      (p.end?'<span>Hết hạn <b>'+d2(p.end)+'</b></span>':'')+
    '</div>'+ timeline(p)+
    '<table class="pr"><thead><tr><th>Sản phẩm</th><th class="r">SL</th><th class="r">Đơn giá</th><th class="r">Thành tiền</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    (p.project && p.project!==p.tender ? '<div class="meta" style="margin-top:6px">Dự toán: '+esc(p.project)+'</div>':'')+
    (p.note?'<div class="meta" style="margin-top:4px">Ghi chú: '+esc(p.note)+'</div>':'')+
    (p.link?'<div class="meta" style="margin-top:4px"><a href="'+esc(p.link)+'" target="_blank" rel="noopener">Mở hồ sơ</a></div>':'')+
  '</div>';
}
function hospList(list){
  var q=String(query||"").trim(), keys={}, rk={};
  rankList().slice(0,10).forEach(function(y,i){ rk[y.h.key]=i+1; });
  list.forEach(function(p){ if(!q || SM.ok(q, p.hospital+" "+(p.h&&p.h.name||"")+" "+p.tender+" "+p.tbmtRaw.join(" ")+" "+p.items.map(function(i){return i.code+" "+(i.name||"");}).join(" ")+" "+(p.winner||""))) keys[p.h.key]=1; });
  var xs=Object.keys(keys).map(function(k){ return HS[k]; }).filter(Boolean).sort(function(a,b){ return b.v-a.v; });
  if(!xs.length) return '<div class="empty">Không có bệnh viện phù hợp bộ lọc.</div>';
  return xs.map(function(x){ return hcard(x, rk[x.h.key]); }).join("");
}
function kpiBlock(list){
  var v=0, qn=0, hosp={}, prov={}, ok=0, soon=0;
  list.forEach(function(p){ v+=pkgValue(p); qn+=pkgQty(p); hosp[nk(p.hospital)]=1; if(p.ni>=0) prov[p.ni]=1; if(p.status==="ok") ok++; if(p.status==="warn") soon++; });
  var win = F.res==="win";
  return '<div class="kpis">'+
    '<div class="kpi"><b>'+list.length+'</b><span>'+(win?"Gói trúng thầu":"Gói tham dự")+'</span></div>'+
    (F.m==="q" ? '<div class="kpi"><b>'+nfmt(qn)+'</b><span>Số lượng ('+unitNow()+') · '+vnd(v)+'</span></div>'
               : '<div class="kpi"><b>'+vnd(v)+'</b><span>Giá trị · '+nfmt(qn)+' '+unitNow()+'</span></div>')+
    '<div class="kpi"><b>'+Object.keys(hosp).length+'</b><span>Bệnh viện / cơ sở</span></div>'+
    (sel<0?'<div class="kpi"><b>'+Object.keys(prov).length+'<span style="font-size:13px;color:var(--t3)">/'+NEW.filter(function(x,i){ return SCOPE.inProv(i); }).length+'</span></b><span>Tỉnh / thành</span></div>':'')+
    '<div class="kpi"><b>'+ok+'</b><span>Hợp đồng còn hiệu lực</span></div>'+
    '<div class="kpi warn"><b>'+soon+'</b><span>Còn ≤ '+SOON_MONTHS+' tháng</span></div>'+
  '</div>';
}
function monthChart(list){
  var start = F.fy==="every" ? 202209 : F.fy==="rng" ? monKey(F.rng[0]) : (F.fy==="all" ? 202509 : (+F.fy+1958)*100+9);
  var ks=[]; var y=Math.floor(start/100), m=start%100; while(y*100+m <= Math.max(NOWK, 202508)){ ks.push(y*100+m); m++; if(m>12){m=1;y++;} }
  if(F.fy==="every"){ var first=list.reduce(function(a,p){ return p.sk && p.sk<a ? p.sk : a; }, NOWK); ks=ks.filter(function(k){ return k>=first; }); }
  if(F.fy==="rng"){ var e1=monKey(F.rng[1]); ks=ks.filter(function(k){ return k<=e1; }); }
  else if(F.fy!=="all" && F.fy!=="every"){ ks=ks.filter(function(k){ return fyOf(k)===+F.fy; }); }
  if(F.q){ ks=ks.filter(function(k){ return qOf(k)===F.q; }); }
  var d={}; ks.forEach(function(k){ d[k]={HUNGVI:0,ICARE:0,KQTT:0}; });
  list.forEach(function(p){ if(d[p.sk]) d[p.sk][p.npp]+=mv(p); });
  var tot=function(k){ return d[k].HUNGVI+d[k].ICARE+d[k].KQTT; };
  var max=Math.max.apply(null, ks.map(tot).concat([1])), many=ks.length>24;
  return '<div class="monwrap"><div class="mon" role="img" aria-label="Giá trị trúng thầu theo tháng">'+ks.map(function(k,i){
    var fy=(k%100)===9||i===0;
    var tt=String(k%100).padStart(2,"0")+"/"+Math.floor(k/100)+" — "+SRCS.map(function(s){ return NPP[s].name+" "+fm(d[k][s]); }).join(" · ");
    return '<div class="c'+(fy?" fy":"")+(k===NOWK?" now":"")+'" title="'+tt+'">'+
      ["KQTT","ICARE","HUNGVI"].map(function(s){ return d[k][s] ? '<i style="height:'+(d[k][s]/max*82).toFixed(1)+'%;background:'+NPP[s].color+'"></i>' : ""; }).join("")+
      '<span class="m">'+(many && (k%100)%3!==0 ? "" : (k%100))+'</span>'+(fy?'<span class="f">FY'+fyOf(k)+'</span>':'')+'</div>';
  }).join("")+'</div></div>';
}
/* thị phần theo hãng (SL dao trúng): MANI và các hãng khác — từ KQTT + NPP (NPP = MANI) */
/* v46 (04/12/2026, người dùng: "chỗ hãng trúng phải cho chọn loại sản phẩm để xem"): thị phần hãng tính RIÊNG từng loại sản phẩm (Slit, Stab, Nylon…),
   hàng nút chọn loại; mặc định = loại đang lọc (F.sub) hoặc loại có số lượng lớn nhất. Không cộng lẫn các loại. */
var BRG={g:(function(){ try{ return localStorage.getItem("tm_brg")||""; }catch(_){ return ""; } })()};
document.addEventListener("click",function(e){ var b=e.target.closest("[data-brg]"); if(!b) return; BRG.g=b.dataset.brg; try{ localStorage.setItem("tm_brg",BRG.g); }catch(_){} if(typeof refresh==="function") refresh(); });
function brItems(list, cb){ list.forEach(function(p){ p.items.forEach(function(it){ if(!itOk(it) || (p.res==="Win" && it.result!=="Win")) return; cb(it); }); }); }
function brandShare(list, g){
  var b={};
  brItems(list, function(it){ if(g && (it.g||"other")!==g) return;
    var k = isMani(it) ? "MANI" : (String(it.mfr||it.brand||"Khác").trim() || "Khác"); k = k.length>22 ? k.slice(0,20)+"…" : k;
    b[k]=(b[k]||0)+(F.m==="q" ? (+it.qty||0) : (+it.value||0)); });
  return Object.keys(b).map(function(k){ return [k,b[k]]; }).filter(function(x){ return x[1]>0; }).sort(function(a,c){ return c[1]-a[1]; });
}
var BRC=["#B4532A","#64748B","#0EA5E9","#A855F7","#10B981","#F59E0B","#EC4899","#84CC16"];
function brandHtml(list){
  var q={}; brItems(list, function(it){ var k=it.g||"other"; q[k]=(q[k]||0)+(+it.qty||0); });
  var gs=Object.keys(q).filter(function(k){ return q[k]>0; }).sort(function(a,b){ return q[b]-q[a]; });
  if(!gs.length) return '<div class="empty">Chưa có dữ liệu hãng trong bộ lọc.</div>';
  var g = F.sub && q[F.sub] ? F.sub : (q[BRG.g] ? BRG.g : gs[0]), G=GK[g]||GK.other;
  var a=brandShare(list, g); if(!a.length) return '<div class="empty">Chưa có dữ liệu hãng trong bộ lọc.</div>';
  var tot=a.reduce(function(s,x){ return s+x[1]; },0)||1, top=a.slice(0,7), rest=a.slice(7).reduce(function(s,x){ return s+x[1]; },0);
  if(rest) top.push(["Khác",rest]);
  var col=function(k,i){ return k==="MANI" ? "#003047" : BRC[i%BRC.length]; };
  var nm=function(k){ var x=GK[k]||GK.other; return x.name+(x.sub?' ('+x.sub+')':''); };
  return '<div class="psg brg" role="tablist" aria-label="Loại sản phẩm">'+gs.map(function(k){ return '<button type="button" data-brg="'+k+'" class="'+(k===g?"on":"")+'" aria-pressed="'+(k===g)+'"><i style="background:'+(GK[k]||GK.other).c+'"></i>'+esc(nm(k))+'</button>'; }).join("")+'</div>'+
    '<div class="brq">'+esc(nm(g))+' · '+(F.m==="q" ? nfmt(tot)+' '+(G.u||"") : vnd(tot))+'</div>'+
    '<div class="shr">'+top.map(function(x,i){ return '<i title="'+esc(x[0])+': '+fm(x[1])+'" style="width:'+(x[1]/tot*100).toFixed(2)+'%;background:'+col(x[0],i)+'"></i>'; }).join("")+'</div>'+
    '<div class="shl">'+top.map(function(x,i){ return '<span><i style="background:'+col(x[0],i)+'"></i>'+esc(x[0])+' <b>'+Math.round(x[1]/tot*100)+'%</b></span>'; }).join("")+'</div>';
}
function mixHtml(q, gv, click){
  gv=gv||{}; var M=F.m==="q"?q:gv;
  var gs=GR.filter(function(g){ return q[g.k]; }); if(!gs.length) return '<div class="empty">Không có sản phẩm trong bộ lọc.</div>';
  var out="", f=function(v){ return F.m==="q" ? nfmt(v) : vnd(v); };
  ["dao","chi","khac"].forEach(function(t){ var gg=gs.filter(function(g){ return g.top===t; }); if(!gg.length) return; var sum=gg.reduce(function(a,g){ return a+(M[g.k]||0); },0);
    out+='<div class="mixh"><span>'+TOPS[t].name+'</span><span>'+(F.m==="q"?nfmt(sum)+' '+TOPS[t].u:vnd(sum))+'</span></div><div class="mix">'+gg.map(function(g){ return '<i title="'+g.name+': '+f(M[g.k]||0)+'" style="width:'+((M[g.k]||0)/(sum||1)*100)+'%;background:'+g.c+'"></i>'; }).join("")+'</div>'+
      '<div class="mixl">'+gg.map(function(g){ return '<span class="g'+(F.sub===g.k?" on":"")+'"'+(click?' data-sub="'+g.k+'" role="button" tabindex="0" title="Bấm để chỉ xem '+g.name+'"':'')+'><i style="background:'+g.c+'"></i>'+g.name+(g.sub?' ('+g.sub+')':'')+'</span><b>'+f(M[g.k]||0)+'</b>'; }).join("")+'</div>'; });
  return out;
}
/* so sánh kỳ: FY / quý đang chọn ⇄ cùng kỳ năm trước (kỳ đang chạy: cùng số tháng); "Từ FY67" / "Mọi năm" ⇒ 12 tháng gần nhất ⇄ 12 tháng trước đó */
function cmpSpan(){
  var fy, q, a, b, ongoing;
  if(F.fy==="all"||F.fy==="every"){ b=NOWK; a=addK(b,-11); return {cur:[a,b], prev:[addK(a,-12),addK(b,-12)], lbl:"12 tháng gần nhất so với 12 tháng trước đó"}; }
  if(F.fy==="rng"){ a=monKey(F.rng[0]); b=Math.min(monKey(F.rng[1]), NOWK); return {cur:[a,b], prev:[addK(a,-12),addK(b,-12)], lbl:PERX.label(F.pk,true)+" so với cùng kỳ năm trước"}; }
  fy=+F.fy; q=F.q; a=q?qStartK(fy,q):fyStartK(fy); b=addK(a, q?2:11); ongoing=b>NOWK; if(ongoing) b=NOWK;
  var nm=(q?"Q"+q+" ":"")+"FY";
  return {cur:[a,b], prev:[a-100,b-100], lbl:nm+fy+(ongoing?" đến nay":"")+" so với "+(ongoing?"cùng kỳ ":"")+nm+(fy-1)};
}
function spanVals(a,b){ var o={}; PKGS.forEach(function(p){ if(p.ni<0 || !p.h || !p.sk || p.sk<a || p.sk>b || !pass(p,false,{np:1})) return; o[p.h.key]=(o[p.h.key]||0)+mv(p); }); return o; }
function rankHtml(){
  var rk=rankList().slice(0,10), mx=rk.length?rk[0].v:1, col=F.sub?GK[F.sub].c:F.cat==="dao"?"#0EA5E9":F.cat==="chi"?"#F59E0B":"var(--blue)";
  if(!rk.length) return '<div class="empty">Chưa có bệnh viện trong bộ lọc.</div>';
  var cs=cmpSpan(), cur=spanVals(cs.cur[0],cs.cur[1]), prev=spanVals(cs.prev[0],cs.prev[1]);
  function dl(k){ var c=cur[k]||0, p=prev[k]||0, tt=esc(cs.lbl+": "+fm(c)+" / "+fm(p));
    if(!c && !p) return "";
    if(!p) return '<span class="dl nw" title="'+tt+'">mới</span>';
    var d=(c-p)/p; if(Math.abs(d)<0.005) return '<span class="dl eq" title="'+tt+'">= kỳ trước</span>';
    return '<span class="dl '+(d>0?"up":"dn")+'" title="'+tt+'">'+(d>0?"▲":"▼")+' '+Math.min(999,Math.round(Math.abs(d)*100))+'%</span>'; }
  return '<div class="cmpn">▲▼ '+esc(cs.lbl)+'</div><ol class="rank">'+rk.map(function(x,i){
      return '<li data-h="'+esc(x.h.key)+'" data-pv="'+x.h.ni+'" role="button" tabindex="0"><span class="no">'+(i+1)+'</span><span class="nm">'+esc(x.h.name)+'</span><span class="q">'+(F.m==="q"?nfmt(x.v):vnd(x.v))+'<small>'+(F.m==="q"?unitNow()+" · "+vnd(x.val):x.n+" gói · "+nfmt(x.qty)+" "+unitNow())+'</small></span>'+
        '<span class="rb"><b style="width:'+(x.v/mx*100).toFixed(1)+'%;background:'+col+'"></b></span><span class="pv"><span>'+esc(NEW[x.h.ni][0])+' · '+brandTxt(x.list)+(x.last?' · trúng gần nhất '+lastD(x.last):'')+'</span>'+dl(x.h.key)+
        '<button class="fua" type="button" data-fu-new="'+esc(x.h.key)+'" title="Thêm gói theo dõi thầu ở cơ sở này">+ Theo dõi</button></span></li>'; }).join("")+'</ol>';
}
function lastD(p){ return p.approve ? d2(p.approve) : p.sk ? MLM(p.sk%100,Math.floor(p.sk/100)) : "—"; }
/* HÃNG trúng ở 1 cơ sở (người dùng 05/11/2026): theo SL trúng, mọi nguồn đã bỏ trùng TBMT — luôn nêu MANI + 1–2 hãng khác lớn nhất,
   thay cho tên nguồn (Hùng Vĩ / iCare / KQTT thị trường) */
function brandMix(list){ var by={}, t=0; list.forEach(function(p){ if(p.res!=="Win") return; p.items.forEach(function(it){ if(it.result!=="Win" || !itOk0(it)) return; var q=+it.qty||0; if(!q) return; var b=brandOf(it); by[b]=(by[b]||0)+q; t+=q; }); }); return { by:by, t:t }; }
function brandTxt(list, n){
  var m=brandMix(list||[]); if(!m.t) return "";
  var pct=function(b){ var v=m.by[b]/m.t*100; return v<1 ? "<1%" : Math.round(v)+"%"; };
  var o=Object.keys(m.by).filter(function(b){ return b!=="MANI"; }).sort(function(a,b){ return m.by[b]-m.by[a]; }).slice(0, n||2);
  return (m.by.MANI ? ['<b class="bm-m">MANI '+pct("MANI")+'</b>'] : ['<span class="bm-n">MANI chưa trúng</span>']).concat(o.map(function(b){ return esc(b)+' '+pct(b); })).join(" · ");
}
function hcard(x, rk){
  var h=x.h, gs=GR.filter(function(g){ return x.q[g.k]; }), tq=gs.reduce(function(a,g){ return a+x.q[g.k]; },0)||1;
  return '<div class="hcard" data-h="'+esc(h.key)+'" role="button" tabindex="0"><div class="top1"><span class="nm">'+(rk?'<span class="gold">#'+rk+'</span> ':'')+esc(h.name)+'</span><span class="v">'+fm(x.v)+'</span></div>'+
    (function(){ var b=brandTxt(x.list); return b?'<div class="bm">'+b+'</div>':''; })()+
    '<div class="meta"><span>'+x.n+' gói</span>'+(NEW[h.ni][2].length>1?'<span>'+esc(oldName(h.oi))+' (cũ)</span>':'')+(x.last?'<span>Trúng gần nhất <b>'+lastD(x.last)+'</b></span>'+statusTag(x.last):'')+'</div>'+
    '<div class="pchips">'+gs.map(function(g){ return '<span class="pc"><i style="background:'+g.c+'"></i>'+g.name.replace("Dao ","").replace("Chỉ ","")+' '+nfmt(x.q[g.k])+'</span>'; }).join("")+'</div>'+
    '<div class="minimix">'+gs.map(function(g){ return '<i style="width:'+(x.q[g.k]/tq*100)+'%;background:'+g.c+'"></i>'; }).join("")+'</div></div>';
}
var selH=null, showAllHist=false;
function facInfo(h){
  var f=h.f||{}, pv=isPv(f), html='<h3 data-sec="info">Thông tin cơ sở</h3><dl class="finfo">';
  var typ=(f.t==="tn"?"Cơ sở y tế":(CT[f.t]||"Cơ sở y tế"))+(f.sp&&CSP[f.sp]?' · chuyên khoa '+esc(CSP[f.sp]):'');
  html+='<dt>Loại</dt><dd>'+typ+'</dd>';
  html+='<dt>Công / tư</dt><dd>'+(pv?'<span class="own pv">Tư nhân</span> mua sắm theo <b>hợp đồng mua sắm</b> (không qua đấu thầu công)':'<span class="own cl">Công lập</span> mua sắm qua <b>đấu thầu</b> (có kết quả trúng thầu)')+'</dd>';
  if(!pv) html+='<dt>Tuyến</dt><dd>'+(f.lv?esc(f.lv):'<span class="na">chưa rõ</span>')+'</dd>';
  html+='<dt>Địa chỉ</dt><dd>'+(h.address?esc(addrFmt(h.address)):'<span class="na">chưa có</span>')+'</dd>';
  var olds=NEW[h.ni][2];
  html+='<dt>Tỉnh / thành</dt><dd>'+esc(NEW[h.ni][0])+(olds.length>1||olds[0]!==NEW[h.ni][0]?' <span class="na">(trước 07/2025: '+esc(oldName(h.oi))+')</span>':'')+' · '+REGION[NEW[h.ni][1]]+'</dd>';
  if(f.beds||f.rank) html+='<dt>Quy mô</dt><dd>'+[f.beds?esc(f.beds)+' giường':'', f.rank?'hạng '+esc(f.rank):''].filter(Boolean).join(' · ')+'</dd>';
  var by={}; h.pk.forEach(function(p){ if(p.res!=="Win") return; p.items.forEach(function(it){ if(it.result!=="Win") return; var c=it.cat; if(c!=="dao"&&c!=="chi") return; var o=by[p.fy]=by[p.fy]||{dao:0,chi:0}; o[c]+=+it.qty||0; }); });
  var fys=Object.keys(by).map(Number).filter(Boolean).sort(function(a,b){ return b-a; }).slice(0,3);
  if(pv){ var pcs=FU.byFac(f), sg=pcs.filter(function(c){ return c.stage===14||c.stage===15; }).length, op=pcs.filter(function(c){ return c.stage>=11&&c.stage<=13; }).length;
    html+='<dt>Hợp đồng mua sắm</dt><dd>'+(sg?sg+' đã ký':'<span class="na">chưa ký</span>')+(op?' · '+op+' cơ hội đang theo dõi':'')+'</dd>'; }
  if(!pv || fys.length) html+='<dt>Số lượng trúng</dt><dd>'+(fys.length?fys.map(function(y){ var o=by[y]; return 'FY'+y+': '+[o.dao?nfmt(o.dao)+(DENT?' dụng cụ':' dao'):'', o.chi?nfmt(o.chi)+(DENT?' vật liệu':' chỉ khâu'):''].filter(Boolean).join(' · '); }).join('<br>'):'<span class="na">chưa có gói trúng dao / chỉ khâu</span>')+'</dd>';
  var q = f.ll ? f.ll[1]+","+f.ll[0] : h.name+" "+NEW[h.ni][0];
  html+='<dt>Bản đồ</dt><dd><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q)+'" target="_blank" rel="noopener">Mở Google Maps</a>'+(f.ll?'':' <span class="na">(tìm theo tên)</span>')+'</dd>';
  return html+'</dl>';
}
/* gói trúng: phần MANI (NPP = MANI; KQTT theo hãng / mã M…) và phần hãng khác */
function winSide(p){ var o={m:0,o:0,ob:{}}; if(p.res!=="Win") return o; p.items.forEach(function(it){ if(it.result!=="Win") return; if(isMani(it)) o.m++; else { o.o++; var b=String(it.mfr||it.brand||"").trim()||"Hãng khác"; o.ob[b]=1; } }); return o; }
function byNewest(a,b){ return (b.approve||String(b.sk)).localeCompare(a.approve||String(a.sk)); }
function contractRibbon(list, mani){
  var latest=list[0], act=list.filter(function(p){ return p.status==="ok"||p.status==="warn"; });
  var endMax=act.reduce(function(a,p){ return p.end>a?p.end:a; },"");
  var brands={}; (act.length?act:[latest]).forEach(function(p){ Object.assign(brands, winSide(p).ob); });
  var bl=Object.keys(brands).slice(0,3).join(", ")+(Object.keys(brands).length>3?"…":"");
  if(!mani){
    return '<div class="ribbon comp"><b>'+(act.length?'Hãng khác đang cung cấp: ':'Hãng khác trúng gần nhất: ')+esc(bl||"—")+'</b><span>'+
      (act.length ? act.length+' gói còn hiệu lực · xa nhất đến '+d2(endMax) : lastD(latest)+(latest.end?' · '+(latest.end<NOW?'đã hết hạn ':'hết hạn ')+d2(latest.end):''))+'</span></div>';
  }
  var rst = act.length ? (act.some(function(p){ return p.status==="ok"; }) ? "ok" : "warn") : (latest.status||"mute");
  return '<div class="ribbon '+rst+'"><b>'+({ok:"MANI đang cung cấp, hợp đồng còn hiệu lực",warn:"Hợp đồng MANI sắp hết hạn",bad:"Hợp đồng MANI gần nhất đã hết hiệu lực",na:"Gói MANI trúng gần nhất chưa có ngày phê duyệt",mute:"—"}[rst])+'</b><span>'+
    (act.length ? act.length+' gói còn hiệu lực · xa nhất đến '+d2(endMax)+(rst==="warn"?' · nên chuẩn bị thầu lại':'') : latest.end ? 'Hết hạn '+d2(latest.end) : 'Cần bổ sung ngày phê duyệt trong file của nhà phân phối')+'</span></div>';
}
function renderHosp(){
  if(selH.acc) return ACT.accHtml(selH);
  /* v47 (04/12/2026, người dùng: "nút chọn ở trên chỉ đổi số liệu thống kê, không đổi chức năng — tìm 1 bệnh viện phải ra tất cả"):
     chi tiết cơ sở GIỐNG NHAU ở mọi chế độ (Kết quả thầu · Theo dõi thầu · Gói thầu · Hoạt động). Thứ tự:
     ① tiềm năng (sao) + đang cung cấp: ai đang trúng, thị phần hãng (V43, chèn đầu) ② GÓI THẦU ĐANG DIỄN RA — mỗi gói 1 thẻ đi qua 4 bước
     (kết quả ⇒ mở thầu ⇒ hồ sơ mời thầu ⇒ kế hoạch; PIPE trong #mscx) ③ lịch sử trúng thầu + thị phần hãng ④ theo dõi thầu của Sales ⑤ CRM ⑥ doanh số ước tính ⑦ thông tin cơ sở. */
  var h=selH, x=HS[h.key]||{q:{},gv:{},list:[],n:0,v:0}, t=document.getElementById("sh-t"), s=document.getElementById("sh-s");
  var rk={}; rankList().slice(0,10).forEach(function(y,i){ rk[y.h.key]=i+1; });
  var st0=(typeof V43!=="undefined") ? V43.starH(h) : 0;
  t.innerHTML='<button class="sbk" data-up="1" title="Về '+esc(NEW[h.ni][0])+'">‹</button>'+(rk[h.key]?'<span class="gold">#'+rk[h.key]+'</span> ':'')+esc(h.name)+(typeof HSUM!=="undefined" ? HSUM.prodH(h,{noQ:1,n:5}) : (st0?' <span class="v47st">'+V43.stars(st0,13)+'</span>':''));   /* v54: sao theo từng SP */
  if(h.ni!=null && h.ni>=0) t.innerHTML+=' <span class="hwq" id="hwq">'+MSCX.watchBtn(h)+'</span>';   /* v35 (03/12/2026, người dùng: "search bệnh viện sao không có nút Theo dõi") */
  var ad=addrFmt(h.address||oldName(h.oi)); if(ad.length>70) ad=ad.slice(0,68).replace(/[\s,·-]+\S*$/,"")+"…";   /* địa chỉ NPP đôi khi dính cả tên gói */
  s.textContent=ad+" · "+NEW[h.ni][0]; s.title=addrFmt(h.address||"");
  var pvF=isPv(h.f);
  try{ if(FU.auth()) FU.ensure(); }catch(_){}   /* v47: Theo dõi thầu của Sales đọc ở mọi chế độ (trước chỉ khi bật chế độ Theo dõi thầu) */
  var html='<div class="mscx" id="mscx"></div>';   /* ② gói thầu đang diễn ra (PIPE / MSCX.fill) */
  if(pvF && !h.pk.length) html+='<div class="ribbon pv"><b>Cơ sở tư nhân · mua sắm theo hợp đồng mua sắm</b><span>Không qua đấu thầu công nên không có trong dữ liệu thầu (2 nhà phân phối và kết quả trúng thầu). Theo dõi cơ hội và hợp đồng mua sắm ở mục "Theo dõi mua sắm" bên dưới.</span></div>';
  /* ③ LỊCH SỬ TRÚNG THẦU */
  var wins=h.pk.filter(function(p){ return p.res==="Win"; }).sort(byNewest);
  var mw=wins.filter(function(p){ return winSide(p).m; }), ow=wins.filter(function(p){ return winSide(p).o; });
  html+='<div class="v47sec"><h3 class="v47h">Lịch sử trúng thầu</h3>';
  if(!h.pk.length){ if(!pvF) html+='<div class="note">Chưa có gói trúng thầu dao hoặc chỉ khâu của cơ sở này trong dữ liệu 2 nhà phân phối và kết quả trúng thầu toàn quốc.</div>'; }
  else {
    html += mw.length ? contractRibbon(mw, true) : '<div class="ribbon mute"><b>MANI chưa có gói trúng ở cơ sở này</b><span>Trong dữ liệu 2 nhà phân phối và kết quả trúng thầu toàn quốc (từ 01/2023)</span></div>';
    if(ow.length) html += contractRibbon(ow, false);
    html+='<div class="kpis"><div class="kpi"><b>'+mw.length+'</b><span>Số lần MANI trúng (mọi năm)</span></div>'+
      (ow.length||h.npps.KQTT ? '<div class="kpi"><b>'+ow.length+'</b><span>Số lần hãng khác trúng</span></div>' : '<div class="kpi"><b>'+x.n+'</b><span>Gói trong kỳ lọc</span></div>')+
      '<div class="kpi"><b>'+(x.n?fm(F.m==="q"?(x.qty||0):(x.val||0)):"—")+'</b><span>'+mLabel()+' (kỳ lọc)</span></div></div>';
    if(h.npps.KQTT) html+='<h3>Thị phần hãng · mọi năm</h3>'+brandHtml(wins);
    var m0=mw[0], o0=ow[0];
    if(m0 && m0===o0) html+='<h3>Gói trúng gần nhất · MANI + hãng khác</h3><div class="hosp">'+pkgHtml(m0, function(){ return true; })+'</div>';
    else {
      if(m0) html+='<h3>Gói MANI trúng gần nhất</h3><div class="hosp">'+pkgHtml(m0, function(it){ return isMani(it); })+'</div>';
      if(o0) html+='<h3>Gói hãng khác trúng gần nhất</h3><div class="hosp">'+pkgHtml(o0, function(it){ return !isMani(it); })+'</div>';
    }
    if(x.n) html+='<h3>Sản phẩm trúng (kỳ lọc) · '+mLabel().toLowerCase()+'</h3>'+mixHtml(x.q,x.gv,false);
    var hist=h.pk.filter(function(p){ return showAllHist||p.res==="Win"; }).sort(byNewest);
    html+='<h3>Các lần '+(showAllHist?"tham dự":"trúng thầu")+' · dao &amp; chỉ khâu · <button class="lnk" id="hist-t">'+(showAllHist?"chỉ gói trúng":"hiện cả gói trượt / chờ kết quả")+'</button></h3>';
    if(hist.length){
      var cur=null; html+='<div class="hist">';
      hist.forEach(function(p){
        if(p.fy!==cur){ cur=p.fy; html+='<div class="fyh">FY'+(p.fy||"?")+(p.fy&&p.fy<FY_FROM?' · trước FY67':'')+'</div>'; }
        var its=p.items.filter(function(it){ return p.res!=="Win"||it.result==="Win"; }), val=its.reduce(function(a,it){ return a+it.value; },0), ws=winSide(p);
        var who = p.res!=="Win" ? '' : (ws.m?'<span class="tag2 m">MANI</span> ':'')+(ws.o?'<span class="tag2 o">'+esc(Object.keys(ws.ob).slice(0,2).join(", "))+'</span> ':'');
        html+='<div class="ev '+(p.res==="Win"?"win":p.res==="Fail"?"fail":"pend")+'" data-tb="'+esc(tbNorm(p.tbmt||""))+'"><div class="d">'+(p.approve?d2(p.approve):p.sk?MLM(p.sk%100,Math.floor(p.sk/100)):"—")+' · '+NPP[p.npp].name+' · '+statusTag(p)+'</div>'+
          '<div class="tt">'+who+esc(p.tender||("Gói "+(p.tbmtRaw[0]||"")))+'</div><div class="pchips">'+its.map(function(it){ var g=GK[it.g]||GK.other; return '<span class="pc"><i style="background:'+g.c+'"></i>'+esc(it.code)+(p.npp==="KQTT"&&it.mfr?' · '+esc(it.mfr):'')+' × '+nfmt(it.qty)+'</span>'; }).join("")+'</div>'+
          (p.res==="Win"?'<div class="meta"><span>'+vnd(val)+'</span><span>'+p.dur+' tháng</span>'+(p.end?'<span>đến '+d2(p.end)+'</span>':'')+'</div>':'')+'</div>';
      });
      html+='</div>';
    } else html+='<div class="empty">Chưa có lịch sử.</div>';
  }
  html+='</div>';
  /* ④ theo dõi thầu của Sales ⑤ CRM ⑥ doanh số ước tính ⑦ thông tin cơ sở */
  html+='<div class="v47sec">'+FU.hospHtml(h)+'</div><div class="crmx" id="crmx"></div>'+FA.hospHtml(h)+facInfo(h);
  SB.innerHTML=html;
  CRMX.fill(h); MSCX.fill(h);
  var ht=document.getElementById("hist-t"); if(ht) ht.onclick=function(){ showAllHist=!showAllHist; renderHosp(); };
  if(SB._hk!==h.key){ SB.scrollTop=0; SB._hk=h.key; }
}
/* TÓM TẮT ĐỊA BÀN (người dùng 05/11/2026) — đầu bảng bên, tab Tổng quan, cho tỉnh đang xem (hoặc toàn quốc / địa bàn PIC):
   ① số cơ sở theo danh mục (bệnh viện công lập, TTYT, PKĐK khu vực, tư nhân) ② thầu DAO mọi thời gian có dữ liệu (KQTT thị trường + 2 NPP, bỏ trùng TBMT):
   số cơ sở có gói trúng dao, cơ sở nhiều gói nhất (số gói, số dao) ③ hãng chiếm tỉ trọng lớn nhất theo SỐ LƯỢNG dao trúng trong kỳ đang lọc (bỏ qua bộ lọc nguồn / hãng). */
function monTxt(k){ return k ? "tháng "+(k%100)+"/"+Math.floor(k/100) : "—"; }
var PSG={g:(function(){ try{ return localStorage.getItem("tm_psg")||""; }catch(_){ return ""; } })()};
document.addEventListener("click",function(e){ var b=e.target.closest("[data-psg]"); if(!b) return; PSG.g=b.dataset.psg; try{ localStorage.setItem("tm_psg",PSG.g); }catch(_){} if(typeof refresh==="function") refresh(); });
function psumHtml(){
  var inP=function(ni, oi, nm){ return ni!=null && ni>=0 && SCOPE.inProv(ni, oi, nm) && (sel<0 || (ni===sel)); };
  var nb=0, nt=0, nk2=0, npv=0;
  FAC.forEach(function(f){ if(!inP(f.ni, f.oi, f.name) || (sel>=0 && selOld && f.oi && f.oi!==selOld)) return; if(isPv(f)) npv++; else if(f.t==="bv") nb++; else if(f.t==="ttyt") nt++; else if(f.t==="pkkv") nk2++; });
  var fr=function(k,v){ return '<div class="fr"><span class="fk">'+k+'</span><span class="fv">'+v+'</span></div>'; };
  var html='<div class="facts">'+fr("Cơ sở y tế", '<b>'+nfmt(nb)+'</b> bệnh viện công lập · <b>'+nfmt(nt)+'</b> trung tâm y tế'+(nk2?' · '+nfmt(nk2)+' phòng khám đa khoa khu vực':'')+(npv?' · <b>'+nfmt(npv)+'</b> tư nhân':''));
  /* v44 (04/12/2026, người dùng: "hãng dẫn đầu đang MANI 100% — sai; hãng / chủ đầu tư dẫn đầu phải theo sản phẩm, có nút chọn sản phẩm"):
     trước đây đọc gói 2 NPP + Data xử lý (FY68 chỉ có hàng MANI ⇒ 100%), chỉ dao. Nay cùng nguồn với khung "Số lượng trúng thầu · thị phần MANI":
     kho Thị trường thầu · MMH (wMkShare: rows tổng · hrows theo bệnh viện · brows theo hãng), KQTT muasamcong mọi hãng, theo SỐ LƯỢNG, kỳ + địa bàn + tỉnh đang xem. */
  var d=COV.ms(), GL=DENT ? [["dao",TOPS.dao.name,TOPS.dao.u],["chi",TOPS.chi.name,TOPS.chi.u]] : COV.G5.map(function(g){ return [g[0], g[1].replace(/ nhãn khoa$/,""), g[2]]; });
  if(!d) return html+fr("Thầu", '<span class="na">Đang đọc dữ liệu thị trường thầu…</span>')+'</div>';
  var okP=function(r, C){ var ym=+r[C.ym], y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return -1;
    var ni=COV.msNi(r[C.prov]); return (ni<0 || (sel>=0 && ni!==sel) || !SCOPE.inProv(ni, "", C.name!=null ? r[C.name] : "")) ? -1 : ni; };
  var ix=function(cols){ var C={}; (cols||[]).forEach(function(c,i){ C[c]=i; }); return C; }, C1=ix(d.cols), CH=ix(d.hcols), CB=ix(d.bcols);
  var T={}; COV.msRows().forEach(function(r){ var g=COV.msTop5(r[C1.spec]||"", r[C1.grp]||""); if(!g || okP(r, C1)<0) return; var x=T[g]=T[g]||{q:0,mq:0}; x.q+=+r[C1.q]||0; x.mq+=+r[C1.mq]||0; });
  var have=GL.filter(function(g){ return T[g[0]] && T[g[0]].q>0; });
  if(!have.length) return html+fr("Thầu", '<span class="na">Kỳ '+esc(periodLabel())+' chưa có kết quả trúng thầu</span>')+'</div>';
  var tg=window.TMG && TMG.on && TMG.g5 && !DENT ? TMG.g5 : "";   /* v72: đã chọn nhóm sản phẩm ở thanh trên ⇒ theo nhóm đó, không hỏi lại */
  if(tg && !have.some(function(g){ return g[0]===tg; })) return html+fr("Thầu", '<span class="na">Kỳ '+esc(periodLabel())+' chưa có kết quả trúng thầu của nhóm này</span>')+'</div>';
  var pg=tg||PSG.g; if(!have.some(function(g){ return g[0]===pg; })) pg=(F.cat!=="all" && have.some(function(g){ return g[0]===F.cat; })) ? F.cat : have[0][0];
  var G=GL.filter(function(g){ return g[0]===pg; })[0], u=G[2], tot=T[pg];
  if(!tg) html+='<div class="psg" role="tablist" aria-label="Xem theo sản phẩm">'+have.map(function(g){ return '<button type="button" data-psg="'+g[0]+'" class="'+(g[0]===pg?"on":"")+'" aria-pressed="'+(g[0]===pg)+'">'+esc(g[1])+'</button>'; }).join("")+'</div>';
  var pc=function(v){ var x=tot.q?v/tot.q*100:0; return x<1&&x>0?"<1%":Math.round(x)+"%"; };
  /* chủ đầu tư (bệnh viện) dẫn đầu theo số lượng */
  var H={}; (d.hrows||[]).forEach(function(r){ if(COV.msTop5(r[CH.spec]||"", r[CH.grp]||"")!==pg) return; var ni=okP(r, CH); if(ni<0) return;
    var k=ni+"|"+r[CH.name], x=H[k]=H[k]||{ni:ni, nm:r[CH.name], src:r[CH.src], q:0, mq:0}; x.q+=+r[CH.q]||0; x.mq+=+r[CH.mq]||0; });
  var hs=Object.keys(H).map(function(k){ return H[k]; }).sort(function(a,b){ return b.q-a.q; });
  html+=fr("Thầu "+esc(G[1].toLowerCase()), '<b>'+nfmt(hs.length)+'</b> chủ đầu tư có kết quả · <b>'+nfmt(tot.q)+'</b> '+u+' trúng · MANI <b>'+pc(tot.mq)+'</b>');
  if(hs.length){
    html+=fr("Chủ đầu tư dẫn đầu", hs.slice(0,3).map(function(x){ var h=COV.hospOf(x.ni, x.nm) || (x.src ? COV.hospOf(x.ni, x.src) : null);
      return (h ? '<button class="lnk" type="button" data-h="'+esc(h.key)+'">'+esc(x.nm)+'</button>' : esc(x.nm))+' · <b>'+nfmt(x.q)+'</b> '+u+' ('+pc(x.q)+(x.mq?', MANI '+Math.round(x.mq/x.q*100)+'%':'')+')'; }).join('<br>'));
  }
  /* hãng dẫn đầu theo số lượng */
  if(!d.brows) html+=fr("Hãng dẫn đầu", '<span class="na">Máy chủ đang cập nhật số liệu theo hãng. Vui lòng mở lại sau ít phút.</span>');
  else {
    var B={}; d.brows.forEach(function(r){ if(COV.msTop5(r[CB.spec]||"", r[CB.grp]||"")!==pg || okP(r, CB)<0) return; var b=r[CB.brand]||"Chưa rõ hãng"; B[b]=(B[b]||0)+(+r[CB.q]||0); });
    var bs=Object.keys(B).sort(function(a,b){ return B[b]-B[a]; }), ri=bs.indexOf("MANI");
    html+=fr("Hãng dẫn đầu", bs.slice(0,3).map(function(b,i){ return (i+1)+'. <b>'+esc(b)+'</b> '+pc(B[b])+' · '+nfmt(B[b])+' '+u; }).join('<br>')+
      (ri>2 ? '<br>MANI hạng '+(ri+1)+' · '+pc(B.MANI) : ri<0 ? '<br>MANI chưa trúng' : '')+'<br><span class="na">'+esc(periodLabel())+' · kết quả thầu muasamcong, mọi hãng · theo số lượng</span>');
  }
  return html+'</div>';
}
function renderSide(){
  if(typeof FA!=="undefined") setTimeout(FA.box, 0);                 /* khối doanh số ước tính theo tỉnh đang chọn */
  if(typeof NEWS!=="undefined" && NEWS.on()) return NEWS.side();     /* mục Mới cập nhật */
  if(selH && selH.acc && F.view!=="act"){ selH=null; crumbSet(); }        /* v47: đổi chế độ KHÔNG bỏ cơ sở đang xem (chi tiết cơ sở giống nhau mọi chế độ); chỉ chi tiết khách CRM (Hoạt động) mới bỏ */
  if(selH && sel===selH.ni) return renderHosp();
  if(F.view!=="pk" && sel>=0 && typeof PKG!=="undefined") setTimeout(function(){ if(selH || sel<0 || F.view==="pk" || SB.querySelector(".pkwb")) return; var wb=PKG.watchBar(sel); if(wb) SB.insertAdjacentHTML("afterbegin", wb); }, 0);   /* v47b: Theo dõi cả tỉnh ở mọi chế độ */
  if(F.view==="fu") return FU.side();
  if(F.view==="act") return ACT.side();
  if(F.view==="pk") return PKG.side();
  var t=document.getElementById("sh-t"), s=document.getElementById("sh-s");
  var all=PKGS.filter(function(p){ return pass(p); });
  var period = F.fy==="all" ? "Từ FY67 (09/2025) đến nay" : F.fy==="every" ? "Mọi năm (từ FY"+FY_MIN+")" : F.fy==="rng" ? PERX.label(F.pk) : ("FY"+F.fy+(F.q?" · Q"+F.q:"")+" ("+fyRange(+F.fy,F.q)+")");
  if(sel<0){
    t.textContent=SCOPE.pic() ? "Địa bàn "+SCOPE.pic() : "Toàn quốc";
    s.textContent=period+" · "+srcLabel()+(F.brand!=="all"?" · "+(F.brand==="mani"?"MANI":"hãng khác"):"");
    if(TAB!=="ov"){ SB.innerHTML=noteHtml()+tabsHtml()+panelHtml(); return; }
    /* v72: bỏ khối số gói trúng của riêng 2 file NPP + 7 mục Sản phẩm trúng · Bệnh viện · Theo tháng · Hãng · Miền · Tỉnh · Sắp hết hạn (đã có ở trang Thị trường sản phẩm và khối hợp đồng hết hạn, nguồn khác nên số lệch nhau) */
    SB.innerHTML = noteHtml() + tabsHtml() + psumHtml() +
      (cmOn() ? sec("ov-share", "Thị phần MANI theo tỉnh", shL()+" trúng · "+esc(typeLabel()), shareProvHtml(), true) : '') +
      (UNMAPPED.length? '<div class="note">'+UNMAPPED.length+' gói chưa xác định được tỉnh (cột City để trống hoặc không đúng tên): '+esc(UNMAPPED.slice(0,5).map(function(p){ return p.hospital+(p.city?" ("+p.city+")":""); }).join("; "))+(UNMAPPED.length>5?"…":"")+'</div>':'')+
      footHtml();
  } else {
    var st=STAT[sel], list=st.list.slice();
    t.textContent=NEW[sel][0];
    s.textContent=REGION[NEW[sel][1]]+(NEW[sel][2].length>1||NEW[sel][2][0]!==NEW[sel][0]?" · gồm "+NEW[sel][2].join(", "):"")+" · "+period;
    if(TAB!=="ov"){ SB.innerHTML=noteHtml()+tabsHtml()+panelHtml(); return; }
    var olds=NEW[sel][2].map(function(o){ var k=nk(o); return {k:k,name:o,n:list.filter(function(p){ return p.oi===k; }).length}; });
    var chips = olds.length>1 ? '<div class="chips">'+'<button class="chip'+(selOld?"":" on")+'" data-o="">Tất cả<em>'+list.length+'</em></button>'+
      olds.map(function(o){ return '<button class="chip'+(selOld===o.k?" on":"")+'" data-o="'+o.k+'">'+esc(o.name)+'<em>'+o.n+'</em></button>'; }).join("")+'</div>' : '';
    if(selOld) list=list.filter(function(p){ return p.oi===selOld; });
    var sh=st.sh, shr=sh.t>0 ? sh.m/sh.t : null;
    SB.innerHTML = (st.n ? "" : emptyPerHtml(NEW[sel][0])) + tabsHtml() + psumHtml() + (shr!=null && (cmOn() || F.npp==="all" || F.npp==="KQTT") ? '<h3>Thị phần MANI ở '+esc(NEW[sel][0])+' · '+shL()+' trúng'+(SHQ && F.cat==="all" && !F.sub && shSplit([sel]) ? ' · '+shSplit([sel]) : '')+'</h3><div class="shp"><span class="ms"><i style="width:'+(shr*100).toFixed(1)+'%"></i></span><b>'+Math.round(shr*100)+'%</b><span style="color:var(--t2)">/ '+shN(sh.t)+'</span></div>' : '') +
      sec("pv-hosp", "Gói thầu của nhà phân phối", Object.keys(st.hosp||{}).length+" cơ sở", chips +
        '<input class="search" id="q" type="search" placeholder="Tìm bệnh viện, mã sản phẩm, số TBMT…" value="'+esc(query)+'" aria-label="Tìm trong tỉnh">'+
        '<div id="hl">'+hospList(list)+'</div>', true)+
      "";
    var qi=document.getElementById("q");
    qi.oninput=function(){ query=qi.value; document.getElementById("hl").innerHTML=hospList(list); };
  }
}
/* MỤC THU GỌN ở bảng bên (người dùng 08/11/2026: bảng bên chỉ hiện số chính, xếp hạng / biểu đồ / danh sách phụ thu gọn) — nhớ mở / đóng theo id */
var SECS={}; try{ SECS=JSON.parse(localStorage.getItem("tm_secs")||"{}")||{}; }catch(_){ SECS={}; }
function sec(id, title, meta, body, def){
  var open = Object.prototype.hasOwnProperty.call(SECS, id) ? !!SECS[id] : !!def;
  return '<details class="sec" data-sec="'+id+'"'+(open?' open':'')+'><summary><span class="stt">'+title+'</span>'+(meta!==""&&meta!=null?'<span class="sm">'+meta+'</span>':'')+'</summary><div class="sb2">'+body+'</div></details>';
}
document.addEventListener("toggle",function(e){ var d=e.target; if(d && d.matches && d.matches("details.sec")){ SECS[d.dataset.sec]=d.open; try{ localStorage.setItem("tm_secs", JSON.stringify(SECS)); }catch(_){} } }, true);
/* ═════════ PHÂN TÍCH (tab trong bảng bên): Thầu lại · Giá trúng · Hiệu quả NPP · Dự báo ═════════ */
var TABS=[["ov","Tổng quan"],["re","Thầu lại"],["px","Giá trúng"],["npp","Hiệu quả nhà phân phối"],["fc","Dự báo"]];
function tabsHtml(){ if(!TABS.some(function(t){ return t[0]===TAB; })) TAB="ov";
  return '<div class="tabs stabs" role="tablist">'+TABS.map(function(t){ return '<button class="tab'+(TAB===t[0]?" on":"")+'" type="button" role="tab" aria-selected="'+(TAB===t[0])+'" data-tab="'+t[0]+'">'+t[1]+'</button>'; }).join("")+'</div>'; }
function panelHtml(){ return TAB==="re" ? reHtml() : TAB==="px" ? pxHtml() : TAB==="npp" ? nppHtml() : TAB==="fc" ? fcHtml() : ""; }
function inScope(p){ return SCOPE.inProv(p.ni, p.oi, p.h&&p.h.name) && (sel<0 || (p.ni===sel && (!selOld || p.oi===selOld))); }
function provOfP(p){ return p.ni>=0 ? NEW[p.ni][0] : (p.city||"—"); }
function monLbl(k){ return MLM(k%100,Math.floor(k/100)); }
function brandOf(it){ return isMani(it) ? "MANI" : (String(it.mfr||it.brand||"").trim()||"Hãng khác"); }
function itemsTxt(its){ var g={}, o=[]; its.forEach(function(it){ var k=it.cat==="dao" ? (it.knife||GK[it.g].name.replace("Dao ","")) : GK[it.g].name.replace("Chỉ ","Chỉ "); if(!(k in g)) o.push(k); g[k]=(g[k]||0)+(+it.qty||0); }); return o.map(function(k){ return k+" "+nfmt(g[k]); }).join(" · "); }
function scopeTxt(){ return sel>=0 ? " ở "+NEW[sel][0] : ""; }

/* ── Lịch thầu lại: hợp đồng (MANI / hãng khác) hết hạn trong 12 tháng tới + vừa hết hạn ≤ 3 tháng; mời thầu dự kiến ≈ hết hạn − 3 tháng ── */
var RE={ who:"all", last:[] };
function reList(){
  var lo=addMonths(NOW,-3), hi=addMonths(NOW,12), out=[];
  PKGS.forEach(function(p){
    if(p.res!=="Win" || !p.end || p.end<lo || p.end>hi || p.ni<0 || !p.h || !inScope(p) || !pass(p,false,{np:1,nb:1})) return;
    [true,false].forEach(function(mani){
      var its=p.items.filter(function(it){ return it.result==="Win" && itOk0(it) && isMani(it)===mani; }); if(!its.length) return;
      var bs={}; its.forEach(function(it){ bs[brandOf(it)]=1; });
      var op=addMonths(p.end,-3);
      out.push({ p:p, mani:mani, its:its, end:p.end, open:op<NOW?NOW:op, brands:Object.keys(bs),
        qty:its.reduce(function(a,it){ return a+(+it.qty||0); },0), val:its.reduce(function(a,it){ return a+(+it.value||0); },0) });
    });
  });
  return out.sort(function(a,b){ return a.end.localeCompare(b.end) || (b.mani-a.mani); });
}
function rePre(e){
  var p=e.p, nm=p.npp==="KQTT" ? "gói "+(p.tbmtRaw[0]||p.tbmt||"") : (p.tender||"gói "+(p.tbmtRaw[0]||""));
  return { pkg:"Thầu lại · "+nm, stage:1, due:e.open, value:e.mani?Math.round(e.val):"",
    lines:e.its.map(function(it){ return { code:e.mani?String(it.code||"").toUpperCase():"", qty:String(it.qty||""), kind:it.cat==="chi"?"chi":"dao" }; }),
    note: e.mani ? "Hợp đồng MANI ("+NPP[p.npp].name+(p.tbmtRaw.length?", số TBMT "+p.tbmtRaw.join(", "):"")+") hết hạn "+d2(p.end)+". Cần chuẩn bị thầu lại. Mời thầu dự kiến ~ "+monLbl(monKey(e.open))+"."
      : "Hãng khác đang cung cấp: "+e.its.map(function(it){ return brandOf(it)+" "+it.code+" × "+nfmt(it.qty)+(it.price?" ("+prc(it.price)+")":""); }).join("; ")+". Hợp đồng hết hạn "+d2(p.end)+". Đây là cơ hội chuyển sang MANI." };
}
function reHtml(){
  var all=reList(), L=all.filter(function(e){ return RE.who==="all" || (RE.who==="mani")===e.mani; });
  RE.last=L;
  var m=all.filter(function(e){ return e.mani && e.end>=NOW; }), o=all.filter(function(e){ return !e.mani && e.end>=NOW; }), ex=all.filter(function(e){ return e.end<NOW; });
  var html='<div class="kpis"><div class="kpi warn"><b>'+m.length+'</b><span>Hợp đồng MANI hết hạn trong 12 tháng</span></div>'+
    '<div class="kpi"><b>'+o.length+'</b><span>Hợp đồng hãng khác hết hạn, cơ hội chuyển sang MANI</span></div><div class="kpi"><b>'+ex.length+'</b><span>Vừa hết hạn (≤ 3 tháng)</span></div></div>';
  html+='<div class="cap">Mời thầu dự kiến ≈ 3 tháng trước khi hợp đồng hết hạn'+esc(scopeTxt())+'. Nút “+ Theo dõi thầu lại” tạo gói theo dõi, điền sẵn sản phẩm, số lượng và mốc dự kiến.</div>';
  html+='<div class="segs">'+[["all","Tất cả"],["mani","MANI"],["other","Hãng khác"]].map(function(x){ return '<button type="button" data-rew="'+x[0]+'" class="'+(RE.who===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>';
  if(!L.length) return html+'<div class="empty">Không có hợp đồng hết hạn trong 12 tháng tới (trong bộ lọc).</div>';
  var cur=null, logged=!!FU.auth();
  L.forEach(function(e,i){
    var g=e.end<NOW ? "exp" : e.end.slice(0,7);
    if(g!==cur){ cur=g; var n=L.filter(function(x){ return (x.end<NOW?"exp":x.end.slice(0,7))===g; }).length;
      html+='<div class="mg"><span>'+(g==="exp"?"Đã hết hạn (≤ 3 tháng)":"Hết hạn "+monLbl(monKey(e.end)))+'</span><span>'+n+' hợp đồng</span></div>'; }
    var cs=logged ? FU.byFac(e.p.h.f).filter(function(c){ return c.stage<=6; }) : [];
    html+='<div class="ri"><span class="a" data-h="'+esc(e.p.h.key)+'" role="button" tabindex="0">'+esc(e.p.h.name)+'</span><span class="st '+(e.end<NOW?"bad":"warn")+'">'+d2(e.end)+'</span>'+
      '<span class="b">'+(e.mani?'<span class="tag2 m">MANI</span>':'<span class="tag2 o">'+esc(e.brands.slice(0,2).join(", "))+'</span>')+'<span>'+esc(provOfP(e.p))+' · '+NPP[e.p.npp].name+'</span><span>'+esc(itemsTxt(e.its))+'</span><span>'+vnd(e.val)+'</span><span>Mời thầu dự kiến ~ <b>'+monLbl(monKey(e.open))+'</b></span></span>'+
      '<span class="act">'+(cs.length?'<span class="fuon">Đang theo dõi · '+esc(FU.ST[cs[0].stage])+'</span>':(logged && e.end<=addMonths(NOW,6)?'<span class="wtag">Chưa theo dõi</span>':''))+'<button class="fua" type="button" data-re="'+i+'">+ Theo dõi thầu lại</button></span></div>';
  });
  return html;
}

/* ── Giá trúng: dao MANI ⇄ hãng khác (giá TB có trọng số), theo hãng, theo FY, cơ sở chuyển sang hãng khác ── */
var PX={ k:"all" };
function pxRows(np){
  var out=[];
  PKGS.forEach(function(p){ if(p.res!=="Win" || p.ni<0 || !inScope(p) || !pass(p,false,{nb:1,np:np})) return;
    p.items.forEach(function(it){ if(it.result!=="Win" || it.cat!=="dao" || !itOk0(it) || !(+it.price>0) || !(+it.qty>0)) return; out.push({ p:p, it:it, m:isMani(it), b:brandOf(it) }); }); });
  return out;
}
function agg(rows){ var v=0,q=0,mn=Infinity,mx=0,pk={}; rows.forEach(function(r){ v+=r.it.price*r.it.qty; q+=+r.it.qty; mn=Math.min(mn,+r.it.price); mx=Math.max(mx,+r.it.price); pk[r.p.key]=1; });
  return { avg:q?v/q:0, q:q, mn:q?mn:0, mx:mx, n:Object.keys(pk).length }; }
function pct(a,b){ if(!a||!b) return ""; var d=(a-b)/b*100; return (d>0?"+":"")+Math.round(d)+"%"; }
function pctCls(d){ return d ? (d[0]==="+" ? "up2" : "dn2") : ""; }
function pxTypes(R){ return GR.filter(function(g){ return g.top==="dao"; }).map(function(g){ var r=R.filter(function(x){ return x.it.g===g.k; }); return { g:g, a:agg(r.filter(function(x){ return x.m; })), b:agg(r.filter(function(x){ return !x.m; })) }; }).filter(function(x){ return x.a.q||x.b.q; }); }
function pxBrands(R){ var by={}; R.forEach(function(x){ (by[x.b]=by[x.b]||[]).push(x); }); return Object.keys(by).map(function(b){ return [b, agg(by[b])]; }).sort(function(a,c){ return c[1].q-a[1].q; }); }
function pxHtml(){
  if(F.cat==="chi" && !DENT) return '<div class="note">Hiện chỉ so sánh được giá dao giữa các hãng (kết quả thầu thị trường chưa có chỉ khâu). Chọn Dao trong Bộ lọc ▸ Loại sản phẩm.</div>';
  var R=pxRows(false), html='<div class="cap">Giá bình quân gia quyền = tổng thành tiền ÷ tổng số lượng ('+curU()+' / cái), gói trúng trong kỳ '+esc(periodLabel())+esc(scopeTxt())+'. Chênh lệch = MANI so với hãng khác (đỏ = MANI cao hơn). Bấm 1 loại dao để xem theo hãng.</div>';
  if(!R.length) return html+'<div class="empty">Chưa có dòng dao trúng có đơn giá trong bộ lọc.</div>';
  html+='<table class="tb2"><thead><tr><th>Loại dao</th><th class="r">MANI</th><th class="r">Hãng khác</th><th class="r">Chênh lệch</th><th class="r">SL</th></tr></thead><tbody>'+pxTypes(R).map(function(x){ var d=pct(x.a.avg,x.b.avg);
    return '<tr class="click'+(PX.k===x.g.k?" m":"")+'" data-pxk="'+x.g.k+'"><td><i style="display:inline-block;width:8px;height:8px;border-radius:2px;background:'+x.g.c+';margin-right:5px"></i>'+esc(x.g.name.replace("Dao ",""))+'</td><td class="r">'+(x.a.q?prn(x.a.avg):"—")+'</td><td class="r">'+(x.b.q?prn(x.b.avg):"—")+'</td><td class="r '+pctCls(d)+'">'+(d||"—")+'</td><td class="r">'+nfmt(x.a.q+x.b.q)+'</td></tr>'; }).join("")+'</tbody></table>';
  var k=PX.k, kn=k==="all"?"mọi loại dao":GK[k].name, rk=k==="all"?R:R.filter(function(x){ return x.it.g===k; });
  html+='<h3>Theo hãng · '+esc(kn)+(k!=="all"?' · <button class="lnk" type="button" data-pxk="all">mọi loại</button>':'')+'</h3>';
  html+=rk.length ? '<table class="tb2"><thead><tr><th>Hãng</th><th class="r">Giá bình quân</th><th class="r">Thấp – cao</th><th class="r">SL</th><th class="r">Gói</th></tr></thead><tbody>'+pxBrands(rk).slice(0,12).map(function(x){ var a=x[1];
    return '<tr'+(x[0]==="MANI"?' class="m"':'')+'><td>'+esc(x[0])+'</td><td class="r">'+prn(a.avg)+'</td><td class="r">'+prn(a.mn)+' – '+prn(a.mx)+'</td><td class="r">'+nfmt(a.q)+'</td><td class="r">'+a.n+'</td></tr>'; }).join("")+'</tbody></table>' : '<div class="empty">Không có dữ liệu.</div>';
  var RA=pxRows(true).filter(function(x){ return k==="all" || x.it.g===k; }), fys={};
  RA.forEach(function(x){ if(x.p.fy>=FY_MIN) (fys[x.p.fy]=fys[x.p.fy]||[]).push(x); });
  var fl=Object.keys(fys).map(Number).sort(function(a,b){ return a-b; });
  if(fl.length) html+='<h3>Giá theo FY · '+esc(kn)+' · mọi năm</h3><table class="tb2"><thead><tr><th>FY</th><th class="r">MANI</th><th class="r">Hãng khác</th><th class="r">Chênh lệch</th></tr></thead><tbody>'+fl.map(function(f){
    var a=agg(fys[f].filter(function(x){ return x.m; })), b=agg(fys[f].filter(function(x){ return !x.m; })), d=pct(a.avg,b.avg);
    return '<tr><td>FY'+f+'</td><td class="r">'+(a.q?prn(a.avg):"—")+'</td><td class="r">'+(b.q?prn(b.avg):"—")+'</td><td class="r '+pctCls(d)+'">'+(d||"—")+'</td></tr>'; }).join("")+'</tbody></table>';
  html+='<h3>Cơ sở chuyển từ MANI sang hãng khác · mọi năm</h3>'+switchHtml();
  return html;
}
function switchList(){
  var out=[];
  HOSP.forEach(function(h){
    if(sel>=0 && h.ni!==sel) return;
    var w=h.pk.filter(function(p){ return p.res==="Win" && p.items.some(function(it){ return it.result==="Win" && it.cat==="dao"; }); }).sort(byNewest);
    if(w.length<2) return;
    var last=w[0], ls=winSide(last); if(ls.m || !ls.o) return;
    var prevM=w.filter(function(p){ return winSide(p).m; })[0]; if(!prevM) return;
    var its=last.items.filter(function(it){ return it.result==="Win" && !isMani(it) && it.cat==="dao"; }), q=its.reduce(function(a,it){ return a+(+it.qty||0); },0);
    out.push({ h:h, last:last, prevM:prevM, brands:Object.keys(ls.ob), price:q?Math.round(its.reduce(function(a,it){ return a+(+it.value||0); },0)/q):0 });
  });
  return out.sort(function(a,b){ return byNewest(a.last,b.last); });
}
function switchHtml(){
  var L=switchList(); if(!L.length) return '<div class="empty">Chưa có cơ sở nào trước đây MANI trúng dao mà gói gần nhất do hãng khác trúng.</div>';
  return L.slice(0,15).map(function(x){ return '<div class="ri"><span class="a" data-h="'+esc(x.h.key)+'" role="button" tabindex="0">'+esc(x.h.name)+'</span><span class="st bad">'+lastD(x.last)+'</span>'+
    '<span class="b"><span>'+esc(NEW[x.h.ni][0])+'</span><span>MANI trúng gần nhất '+lastD(x.prevM)+' → <b>'+esc(x.brands.slice(0,2).join(", "))+'</b>'+(x.price?' · '+prc(x.price)+' / cái':'')+'</span></span></div>'; }).join("");
}

/* ── Hiệu quả NPP: tỉ lệ trúng (trúng ÷ (trúng + trượt)) theo NPP, quý, tỉnh ── */
function nppPk(k){ return PKGS.filter(function(p){ return p.npp===k && inScope(p) && inPeriod(p) && p.items.some(itOk0); }); }
function wonVal(p){ return p.res!=="Win" ? 0 : p.items.reduce(function(a,it){ return a+(it.result==="Win" && itOk0(it) ? (+it.value||0) : 0); },0); }
function cnt(L){ var c={n:L.length,Win:0,Fail:0,Pending:0,Cancel:0,val:0}; L.forEach(function(p){ if(p.res in c) c[p.res]++; c.val+=wonVal(p); }); c.rt=(c.Win+c.Fail)?c.Win/(c.Win+c.Fail):null; return c; }
function rtTxt(c){ return c.rt==null ? "—" : Math.round(c.rt*100)+"%"; }
function nppQuarters(){ var qs=[]; for(var f=FY_MIN; f<=FY_NOW; f++) for(var q=1;q<=4;q++){ if(qStartK(f,q)>NOWK) continue; if(inPeriod({fy:f,q:q})) qs.push([f,q]); } return qs.reverse(); }
function nppHtml(){
  if(F.npp==="KQTT") return '<div class="note">Nguồn đang lọc là Kết quả thầu thị trường. Chọn Mọi nguồn hoặc 2 NPP trong Bộ lọc để xem hiệu quả nhà phân phối.</div>';
  var ks=NPPS.filter(function(k){ return F.npp==="all" || F.npp==="NPP" || F.npp===k; }), reg={HUNGVI:"B", ICARE:"N"}, P={};
  var html='<div class="cap">Theo file thầu của nhà phân phối, các gói tham dự trong kỳ '+esc(periodLabel())+esc(scopeTxt())+'. Tỷ lệ trúng = trúng ÷ (trúng + trượt), không tính gói chờ kết quả hoặc đã hủy.</div>';
  ks.forEach(function(k){
    var L=P[k]=nppPk(k), c=cnt(L), sm=0, st=0;
    var rix=[]; if(sel<0) STAT.forEach(function(x,i){ if(NEW[i][1]===reg[k]){ sm+=x.sh.m; st+=x.sh.t; rix.push(i); } });
    var w=function(v){ return (L.length?v/L.length*100:0).toFixed(1)+"%"; };
    html+='<div class="ncard"><div class="h"><b><i class="dot" style="background:'+NPP[k].color+'"></i> '+NPP[k].name+' <span style="font-weight:400;color:var(--t2);font-size:12px">· '+NPP[k].area+'</span></b><span class="rt" title="Tỷ lệ trúng">'+rtTxt(c)+'</span></div>'+
      '<div class="wr" aria-hidden="true"><i style="width:'+w(c.Win)+';background:var(--ok)"></i><i style="width:'+w(c.Fail)+';background:#E4A29B"></i><i style="width:'+w(c.Pending)+';background:#F3D19C"></i></div>'+
      '<div class="meta"><span><b>'+c.n+'</b> gói tham dự</span><span style="color:var(--ok)"><b>'+c.Win+'</b> trúng</span><span style="color:var(--bad)"><b>'+c.Fail+'</b> trượt</span><span><b>'+c.Pending+'</b> chờ kết quả</span>'+(c.Cancel?'<span><b>'+c.Cancel+'</b> hủy</span>':'')+
      '<span>Giá trị trúng <b>'+vnd(c.val)+'</b></span>'+(st>0 && F.npp==="all" ? '<span>Thị phần MANI '+REGION[reg[k]].toLowerCase()+' '+(SHQ && F.cat==="all" && !F.sub && shSplit(rix) ? shSplit(rix) : '<b>'+Math.round(sm/st*100)+'%</b>')+'</span>' : '')+'</div></div>';
  });
  var qs=nppQuarters().slice(0,8);
  if(qs.length>1) html+='<h3>Theo quý · trúng / tham dự</h3><table class="tb2"><thead><tr><th>Quý</th>'+ks.map(function(k){ return '<th class="r">'+NPP[k].name+'</th>'; }).join("")+'</tr></thead><tbody>'+qs.map(function(fq){
    return '<tr><td>Q'+fq[1]+' FY'+fq[0]+'</td>'+ks.map(function(k){ var c=cnt(P[k].filter(function(p){ return p.fy===fq[0] && p.q===fq[1]; })); return '<td class="r">'+(c.n?c.Win+' / '+c.n+' · <b>'+rtTxt(c)+'</b>':'—')+'</td>'; }).join("")+'</tr>'; }).join("")+'</tbody></table>';
  if(sel<0){
    var rows=[]; ks.forEach(function(k){ var by={}; P[k].forEach(function(p){ if(p.ni>=0) (by[p.ni]=by[p.ni]||[]).push(p); }); Object.keys(by).forEach(function(i){ rows.push([k,+i,cnt(by[i])]); }); });
    rows.sort(function(a,b){ return b[2].n-a[2].n; });
    if(rows.length) html+='<h3>Theo tỉnh / thành</h3><table class="tb2"><thead><tr><th>Tỉnh</th><th>NPP</th><th class="r">Tham dự</th><th class="r">Trúng</th><th class="r">Tỷ lệ</th><th class="r">Giá trị</th></tr></thead><tbody>'+rows.slice(0,14).map(function(r){ var c=r[2];
      return '<tr class="click" data-p="'+r[1]+'"><td>'+esc(NEW[r[1]][0])+'</td><td><i class="dot" style="background:'+NPP[r[0]].color+'"></i> '+NPP[r[0]].name+'</td><td class="r">'+c.n+'</td><td class="r">'+c.Win+'</td><td class="r"><b>'+rtTxt(c)+'</b></td><td class="r">'+vnd(c.val)+'</td></tr>'; }).join("")+'</tbody></table>';
  }
  return html;
}

/* ── Dự báo tiêu thụ: hợp đồng MANI còn hiệu lực, SL ÷ số tháng thực hiện, chia đều mỗi tháng ── */
function fcData(){
  var months=[], M={}, n=0; for(var i=0;i<12;i++){ var k=addK(NOWK,i); months.push(k); M[k]={dao:0,chi:0,src:{},g:{}}; }
  PKGS.forEach(function(p){
    if(p.res!=="Win" || !(p.status==="ok"||p.status==="warn") || !p.approve || !p.end || p.ni<0 || !inScope(p) || !pass(p,false,{np:1,nb:1})) return;
    var its=p.items.filter(function(it){ return it.result==="Win" && isMani(it) && itOk0(it) && +it.qty>0; }); if(!its.length) return;
    var a=monKey(p.approve), b=monKey(p.end), dur=Math.max(1,p.dur||12); n++;
    its.forEach(function(it){ var r=it.qty/dur, c=it.cat==="chi"?"chi":"dao";
      months.forEach(function(k){ if(k<a || k>b) return; var m=M[k]; m[c]+=r; m.src[p.npp+"|"+c]=(m.src[p.npp+"|"+c]||0)+r; m.g[it.g]=(m.g[it.g]||0)+r; }); });
  });
  return { months:months, M:M, n:n };
}
function fcHtml(){
  var d=fcData(), html='<div class="cap">Tính từ hợp đồng MANI còn hiệu lực'+esc(scopeTxt())+' (2 nhà phân phối và dòng MANI trong kết quả thầu): số lượng hợp đồng ÷ số tháng thực hiện, chia đều từng tháng tới khi hết hạn. Chưa trừ phần bệnh viện đã lấy. Dùng để đối chiếu với file Dự trù NPP.</div>';
  if(!d.n) return html+'<div class="empty">Không có hợp đồng MANI còn hiệu lực trong bộ lọc.</div>';
  var sum=function(f){ return d.months.reduce(function(a,k){ return a+f(d.M[k]); },0); }, r=function(v){ return nfmt(Math.round(v)); };
  var td=sum(function(m){ return m.dao; }), tc=sum(function(m){ return m.chi; }), mx=Math.max.apply(null,[1].concat(d.months.map(function(k){ return d.M[k].dao+d.M[k].chi; })));
  html+='<div class="kpis"><div class="kpi"><b>'+d.n+'</b><span>Hợp đồng MANI còn hiệu lực</span></div><div class="kpi"><b>'+r(td)+'</b><span>Dao · 12 tháng tới (cái)</span></div><div class="kpi"><b>'+r(tc)+'</b><span>Chỉ khâu · 12 tháng tới (sợi)</span></div></div>';
  html+='<table class="tb2"><thead><tr><th>Tháng</th><th class="r">Dao (cái)</th><th class="r">Chỉ khâu (sợi)</th><th style="width:34%"></th></tr></thead><tbody>'+d.months.map(function(k){ var m=d.M[k];
    return '<tr><td>'+monLbl(k)+'</td><td class="r">'+r(m.dao)+'</td><td class="r">'+r(m.chi)+'</td><td><span class="bar" style="display:flex"><i style="width:'+(m.dao/mx*100).toFixed(1)+'%;background:#0EA5E9"></i><i style="width:'+(m.chi/mx*100).toFixed(1)+'%;background:#F59E0B"></i></span></td></tr>'; }).join("")+'</tbody></table>';
  var srcs=[["HUNGVI","Hùng Vĩ"],["ICARE","iCare"],["KQTT","MANI trong kết quả thầu (nhà phân phối khác)"]];
  html+='<h3>Theo nguồn · 12 tháng tới</h3><table class="tb2"><thead><tr><th>Nguồn</th><th class="r">Dao</th><th class="r">Chỉ khâu</th><th class="r">Dao / tháng (3 tháng tới)</th></tr></thead><tbody>'+srcs.map(function(x){
    var a=sum(function(m){ return m.src[x[0]+"|dao"]||0; }), b=sum(function(m){ return m.src[x[0]+"|chi"]||0; }); if(!a && !b) return "";
    var a3=d.months.slice(0,3).reduce(function(s2,k){ return s2+(d.M[k].src[x[0]+"|dao"]||0); },0)/3;
    return '<tr><td><i class="dot" style="background:'+NPP[x[0]].color+'"></i> '+x[1]+'</td><td class="r">'+r(a)+'</td><td class="r">'+r(b)+'</td><td class="r">'+r(a3)+'</td></tr>'; }).join("")+'</tbody></table>';
  var gs=GR.map(function(g){ return [g, sum(function(m){ return m.g[g.k]||0; })]; }).filter(function(x){ return x[1]>0; });
  if(gs.length) html+='<h3>Theo nhóm sản phẩm · 12 tháng tới</h3><div class="mixl">'+gs.map(function(x){ return '<span class="g"><i style="background:'+x[0].c+'"></i>'+esc(x[0].name)+'</span><b>'+r(x[1])+' '+x[0].u+'</b>'; }).join("")+'</div>';
  return html;
}
function shareProvHtml(){
  var a=STAT.map(function(x,i){ return {i:i,s:x}; }).filter(function(o){ return o.s.sh.t>0; }).sort(function(x,y){ return y.s.sh.t-x.s.sh.t; }).slice(0,15);
  if(!a.length) return '<div class="empty">Chưa có dữ liệu thị phần trong bộ lọc (cần nguồn Kết quả thầu thị trường).</div>';
  return '<div class="bars shb">'+a.map(function(o){ var r=o.s.sh.m/o.s.sh.t;
    return '<div class="r click" data-p="'+o.i+'" role="button" tabindex="0"><span>'+esc(NEW[o.i][0])+'</span><span class="ms" title="MANI '+Math.round(r*100)+'% · hãng khác '+(100-Math.round(r*100))+'%"><i style="width:'+(r*100).toFixed(1)+'%"></i></span><span class="num">'+Math.round(r*100)+'% · '+shN(o.s.sh.t)+'</span></div>'; }).join("")+'</div>'+
    '<div class="shl" style="margin-top:4px"><span><i style="background:#E2A834"></i>MANI</span><span><i style="background:#E3E7ED"></i>Hãng khác</span><span style="color:var(--t3)">· số = % MANI · tổng thị trường</span></div>';
}
function fyRange(fy,q){
  var y0=fy+1958; // FY67 → 2025
  if(!q) return "09/"+y0+" – 08/"+(y0+1);
  var m0=[9,12,3,6][q-1], yA = m0>=9? y0 : y0+1, m1=m0+2, yB=yA; if(m1>12){ m1-=12; yB++; }
  return String(m0).padStart(2,"0")+"/"+yA+" – "+String(m1).padStart(2,"0")+"/"+yB;
}
SB.addEventListener("click",function(e){
  var rl=e.target.closest("[data-reload]"); if(rl){ LOADERR=""; renderSide(); load(true); if(FU.auth()){ FU.load(); ACT.load(); } return; }
  var ev=e.target.closest("[data-every]"); if(ev){ setPk("every"); renderFilters(); refresh(); return; }
  var sf=e.target.closest("[data-setfy]"); if(sf){ setPk("fy"+sf.dataset.setfy); renderFilters(); refresh(); return; }
  var ao=e.target.closest("[data-act-open]"); if(ao){ ACT.openCode(ao.dataset.actOpen); return; }
  var re=e.target.closest("[data-re]"); if(re){ var en=RE.last[+re.dataset.re]; if(en && en.p.h) FU.open({f:en.p.h.f, pre:rePre(en)}); return; }
  var rw=e.target.closest("[data-rew]"); if(rw){ RE.who=rw.dataset.rew; renderSide(); return; }
  var pk=e.target.closest("[data-pxk]"); if(pk){ PX.k=pk.dataset.pxk; renderSide(); return; }
  var fx=e.target.closest("[data-fx-all]"); if(fx){ resetF("*"); renderFilters(); refresh(); return; }
  var tb=e.target.closest("[data-tab]"); if(tb){ TAB=tb.dataset.tab; renderSide(); return; }
  var sb=e.target.closest("[data-sub]"); if(sb){ setType((!sb.dataset.sub || F.sub===sb.dataset.sub) ? "all" : sb.dataset.sub); renderFilters(); refresh(); return; }
  var hc=e.target.closest("[data-h]"); if(hc && HK[hc.dataset.h]){ selectHosp(HK[hc.dataset.h]); return; }
  var p=e.target.closest("[data-p]"); if(p && +p.dataset.p>=0){ selectProv(+p.dataset.p); return; }
  var c=e.target.closest(".chip[data-o]"); if(c){ selOld=c.dataset.o||null; paintBubbles(); renderSide(); }
});
SB.addEventListener("mouseover",function(e){ var r=e.target.closest(".rank li[data-pv]"); var i=r?+r.dataset.pv:-1; PROV.forEach(function(P,k){ if(P) P.el.classList.toggle("hl",k===i); }); });
SB.addEventListener("mouseleave",function(){ PROV.forEach(function(P){ if(P) P.el.classList.remove("hl"); }); });
document.getElementById("sh-t").addEventListener("click",function(e){ if(e.target.closest("[data-up]")) selectProv(sel); });
SB.addEventListener("keydown",function(e){ if((e.key==="Enter"||e.key===" ") && e.target.matches("[role=button]")){ e.preventDefault(); e.target.click(); } });

var LOADERR="";
/* kỳ đang xem chưa có gói (thường gặp đầu FY: KQTT toàn quốc cập nhật chậm) ⇒ nói rõ + nút xem kỳ trước / mọi năm (rà soát 11/11/2026) */
function emptyPerHtml(where){
  var last=""; PKGS.forEach(function(p){ if(p.npp==="KQTT"){ var d=pDate(p); if(d>last) last=d; } });
  var pf=/^\d+$/.test(String(F.fy)) ? (+F.fy-1) : 0;
  return '<div class="note empt"><b>'+esc(periodLabel())+' chưa có gói '+(F.res==="win"?"trúng":"tham dự")+' ở '+esc(where)+'.</b>'+(last?' Kết quả thầu toàn quốc mới cập nhật đến '+last.slice(5,7)+'/'+last.slice(0,4)+'.':'')+
    '<div class="eb">'+(pf>=FY_MIN?'<button class="btn sm" type="button" data-setfy="'+pf+'">Xem FY'+pf+'</button>':'')+'<button class="btn sm" type="button" data-every="1">Xem mọi năm</button></div></div>';
}
function noteHtml(){
  var n=[];
  if(LOADERR) n.push('<div class="note err">'+esc(LOADERR)+' <button class="lnk" type="button" data-reload="1">Thử lại</button></div>');
  var lite=NPPS.filter(function(k){ return META[k] && META[k].lite; });
  if(lite.length) n.push('<div class="note">'+lite.map(function(k){ return NPP[k].name; }).join(", ")+': máy chủ chưa có dữ liệu đầy đủ. Hiện chỉ có dao, chưa có chỉ khâu.</div>');
  if(META.cached) n.push('<div class="note">Đang hiện dữ liệu đã lưu lần trước ('+esc(META.cached)+'), đang tải dữ liệu mới…</div>');
  return n.join("");
}
function footHtml(){ return ""; }
function footHtmlOld(){
  var t=["HUNGVI","ICARE"].map(function(k){ return META[k] ? NPP[k].name+": "+(RAW[k]||[]).length+" dòng · đọc lúc "+esc(META[k].exported||"") : NPP[k].name+": chưa đọc được"; }).join("<br>");
  return '<div class="foot">Nguồn: file "Tender Authorization list" của 2 nhà phân phối (Google Sheet), FY67 bắt đầu 09/2025. Kỳ của gói thầu là tháng phê duyệt (chưa có thì theo tháng của giấy ủy quyền). Hiệu lực hợp đồng = ngày phê duyệt + thời gian thực hiện (để trống = 12 tháng). Ranh giới theo 34 tỉnh / thành từ 01/07/2025.<br>'+t+'</div>';
}

/* ═════════ TÌM CƠ SỞ Y TẾ (ô tìm ở thanh trên, Ctrl/⌘ + K) ═════════
   Bỏ dấu, hiểu viết tắt (bv, bvđk, ttyt, đk, tw, tp, hcm), mỗi từ gõ phải khớp đầu 1 từ trong tên / tỉnh mới / tỉnh cũ / địa chỉ. */
var QS=(function(){
  function idx(f){ if(!f._q) f._q=SM.hay(f.name+" "+f.alias.join(" ")+" "+NEW[f.ni][0]+" "+NEW[f.ni][2].join(" ")+" "+(f.addr||"")); return f._q; }
  function search(q, lim, pool){
    var t=SM.toks(q); if(!t.length) return [];
    var out=[];
    var sp=SCOPE.pic();
    (pool||FAC).forEach(function(f){
      if(!SCOPE.inProv(f.ni, f.oi, f.name) && !(sp && ((f.acc && (f.acc.pic===sp || f.acc.pic===SCOPE.own())) || ACT.byFac(f).some(function(a){ return a.pic===sp; })))) return;   /* ngoài địa bàn: chỉ khách CRM của chính PIC */
      var w=idx(f); if(!SM.okT(t, w)) return;
      var nm=" "+nw(f.name)+" ", sc=0;
      t.forEach(function(x){ if(nm.indexOf(" "+x)>=0) sc+=3; });
      if(nm.indexOf(" "+t.join(" "))>=0) sc+=6;
      if(f.h && f.h.pk && f.h.pk.length) sc+=2;
      if(FU.byFac(f).length) sc+=2;
      if(f.t==="bv") sc+=1; if(f.sp==="mat") sc+=1;
      out.push([sc,f]);
    });
    out.sort(function(a,b){ return b[0]-a[0] || a[1].name.length-b[1].name.length; });
    return out.slice(0, lim||12).map(function(x){ return x[1]; });
  }
  function mark(name, q){
    var t=SM.toks(q), words=String(name).split(/(\s+)/);
    return words.map(function(w){ var k=nw(w); return k && t.some(function(x){ return k.indexOf(x)===0; }) ? '<mark>'+esc(w)+'</mark>' : esc(w); }).join("");
  }
  function tags(f){
    var h=f.h, o=[];
    o.push(isPv(f) ? '<span class="tg1 pv">Tư nhân</span>' : '<span class="tg1 cl">Công lập</span>');
    if(f.acc || ACT.byFac(f).length) o.push('<span class="tg1 c">CRM</span>');
    if(h && h.pk && h.pk.length){ if(h.npps.HUNGVI||h.npps.ICARE) o.push('<span class="tg1 n">NPP</span>'); if(h.npps.KQTT) o.push('<span class="tg1 k">KQTT</span>'); }
    if(FU.byFac(f).length) o.push('<span class="tg1 f">Theo dõi</span>');
    return o.join("");
  }
  function itemHtml(f, q, i, on){
    return '<div class="it'+(on?" on":"")+'" role="option" data-i="'+i+'"><span class="nm">'+mark(f.name,q)+'</span><span class="tg">'+tags(f)+'</span>'+
      '<span class="sb">'+esc(CT[f.t]||"Cơ sở y tế")+(f.sp&&CSP[f.sp]&&f.t!=="ttyt"?' '+esc(CSP[f.sp].toLowerCase()):'')+' · '+esc(NEW[f.ni][0])+(f.addr?' · '+esc((function(a){ return a.length>60?a.slice(0,58)+"…":a; })(addrFmt(f.addr))):'')+'</span></div>';
  }
  /* gắn ô tìm: inp = <input>, box = khung kết quả, pick(f) khi chọn; extra = mục cuối (vd. "Thêm cơ sở mới") */
  function wire(inp, box, pick, extra, provPick){
    var res=[], on=0;
    function draw(){
      var q=inp.value.trim();
      if(q.length<2){ box.hidden=true; return; }
      /* v69: gõ tên tỉnh / địa bàn (cả tên cũ, viết tắt hn, hcm…) ⇒ tỉnh hiện đầu danh sách, chọn = mở cả tỉnh */
      var P=provPick ? SM.provs(q, 3).filter(function(x){ return SCOPE.inProv(x[0], ""); }) : [];
      res=P.map(function(x){ return {_prov:1, ni:x[0], name:x[1]}; }).concat(search(q, 12)); on=Math.min(on, Math.max(0,res.length-1));
      box.innerHTML=(res.length? '<div class="hd">'+(P.length?P.length+' tỉnh · ':'')+(res.length-P.length)+(res.length-P.length>=12?"+":"")+' cơ sở · '+FAC.length.toLocaleString(MLC)+' cơ sở trong danh mục</div>'+res.map(function(f,i){
          return f._prov ? '<div class="it pv'+(i===on?" on":"")+'" role="option" data-i="'+i+'"><span class="nm">'+mark(f.name,q)+'</span><span class="tg"><span class="tg1 k">Tỉnh</span></span><span class="sb">Xem cả tỉnh: thị phần, gói thầu, bệnh viện</span></div>' : itemHtml(f,q,i,i===on); }).join("")
        : '<div class="hd">Không thấy "'+esc(q)+'" trong danh mục.</div>')+(extra?'<div class="it add" data-x="1">'+extra(q)+'</div>':'');
      box.hidden=false;
    }
    inp.addEventListener("input",function(){ on=0; draw(); });
    inp.addEventListener("focus",draw);
    inp.addEventListener("keydown",function(e){
      if(box.hidden) return;
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); on=(on+(e.key==="ArrowDown"?1:-1)+res.length)%Math.max(1,res.length); draw(); }
      else if(e.key==="Enter"){ e.preventDefault(); if(res[on]){ box.hidden=true; if(res[on]._prov) provPick(res[on].ni); else pick(res[on]); } }
      else if(e.key==="Escape"){ box.hidden=true; inp.blur(); e.stopPropagation(); }
    });
    box.addEventListener("mousedown",function(e){ e.preventDefault(); });
    box.addEventListener("click",function(e){
      var it=e.target.closest(".it"); if(!it) return;
      if(it.dataset.x){ box.hidden=true; if(extra) extra(inp.value.trim(), true); return; }
      var f=res[+it.dataset.i]; if(f){ box.hidden=true; if(f._prov) provPick(f.ni); else pick(f); }
    });
    document.addEventListener("click",function(e){ if(!box.contains(e.target) && e.target!==inp) box.hidden=true; });
  }
  function open(f){
    if(F.view==="act"){ var ac=f.acc || ACT.byFac(f)[0]; if(ac && ac.h){ selectHosp(ac.h); return; } }
    var h=hospOf(f); selectHosp(h);
  }
  return { search:search, wire:wire, open:open, mark:mark };
})();

/* ═════════ THEO DÕI THẦU (sheet ẩn "FOLLOW UP TENDER" — backend CRM Surgical VN) ═════════
   Mỗi lần cập nhật = 1 dòng mới (không sửa / xoá dòng cũ). Gói = các dòng cùng "Mã theo dõi"; trạng thái = dòng mới nhất.
   Đăng nhập: phiên email công ty (localStorage.mmh_tk — dùng chung Report Hub / CRM cùng trang manimedicalhanoi.github.io).
   Ghi: hàng đợi trên máy (tm_fu_outbox_v1) — hiện ngay, gửi nền theo thứ tự, lỗi mạng tự thử lại cùng mã yêu cầu (rid). */
var FU=(function(){
  /* 1–9: thầu công lập · 11–19: mua sắm cơ sở TƯ NHÂN (Giới thiệu → Demo → Đề xuất từ chuyên môn → Ký hợp đồng → Sử dụng hàng) — backend MMH_TenderFU v1.5 */
  /* 09/11/2026 (backend v1.9): giai đoạn bán hàng theo file kế hoạch FY68 của NPP — 6 bỏ trống (dòng cũ máy chủ tự đổi số), 10 = Không tham dự */
  var ST=["","Chưa tiếp cận","Đã giới thiệu sản phẩm","Đang xây dựng cấu hình","Đã gửi báo giá","Đang dự thầu","Duy trì sau trúng thầu","Đã trúng thầu","Trượt thầu","Tạm dừng theo dõi","Không tham dự",
          "Giới thiệu","Demo","Đề xuất từ chuyên môn","Ký hợp đồng mua sắm","Sử dụng hàng","","","Không thành công","Dừng"];
  var SH=["","Chưa tiếp cận","Đã giới thiệu","Xây dựng cấu hình","Đã báo giá","Đang dự thầu","Duy trì","Đã trúng","Trượt thầu","Tạm dừng","Không tham dự",
          "Giới thiệu","Demo","Đề xuất chuyên môn","Ký hợp đồng","Sử dụng hàng","","","Không thành công","Dừng"];
  var SC=["","#B9CCE4","#8DB3E2","#5B8FCF","#2F68B3","#C77700","#0F766E","#2E7D32","#B42318","#98A2B3","#B7BFCA",
          "#C4B5FD","#A78BFA","#8B5CF6","#6D28D9","#2E7D32","","","#B42318","#98A2B3"];
  var TEND=[1,2,3,4,5,7,8,6,10,9], PRIV=[11,12,13,14,15,18,19], TBST={1:1,2:1,3:1,4:1,5:1,6:1,7:1,8:1,9:1,10:1}, AUTOST={5:1,7:1,8:1};
  function isOpen(st){ return (st>=1&&st<=6) || (st>=11&&st<=14); }
  function isWon(st){ return st===7 || st===15; }
  function isPriv(f){ return isPv(f); }
  var FUCOL="#2F68B3";
  var COLS=["at","id","rev","pic","mail","fid","hosp","prov","addr","pkg","tbmt","ptype","itemsTxt","qty","value","stage","stageName","due","note","items","rid","src","ll","own","fcStart","fcDur","join","why","jno","jk"];
  var LS_TK="mmh_tk", LS_MAIL="mmh_last_email", LS_DATA="tm_fu_v1"+TSUF, LS_OB="tm_fu_outbox_v1"+TSUF;
  var S={ rows:[], loaded:false, loading:false, err:"", me:null, who:"all", stf:"open", stage:0, at:"", ver:0, q:"", kind:"pub" };
  try{ S.kind=localStorage.getItem("tm_fu_kind")==="pv"?"pv":"pub"; }catch(_){}
  var CASES=null, BYF=null, OB=[], obBusy=false, obTimer=null, lg={step:"pw", email:"", busy:false, err:"", wait:0, pwTmp:""};
  try{ OB=JSON.parse(localStorage.getItem(LS_OB)||"[]")||[]; }catch(_){ OB=[]; }
  try{ var c0=JSON.parse(localStorage.getItem(LS_DATA)||"null"); if(c0 && c0.rows){ S.rows=c0.rows; S.at=c0.at; S.me=c0.me||null; } }catch(_){}

  /* ── đăng nhập (Training Hub): email + MẬT KHẨU (rhAuthPw, 11/11/2026) hoặc mã 6 số qua email (rhAuthStart / rhAuthVerify, như Report Hub / CRM).
     Trình duyệt / app nhớ mật khẩu (form có autocomplete username / current-password; Chrome / Android: PasswordCredential ⇒ tự đăng nhập lại khi phiên hết hạn).
     Đăng nhập bằng mã mà chưa có mật khẩu ⇒ mời đặt mật khẩu (PWD). Phiên còn < 25 ngày ⇒ tự gia hạn (rhAuthRenew) — dùng chung Report Hub / CRM. ── */
  function auth(){ try{ var o=JSON.parse(localStorage.getItem(LS_TK)||"null"); if(!o||!o.tk||!o.user||!o.user.pic) return null; if(o.exp && Date.now()>o.exp) return null; return o; }catch(_){ return null; } }
  function tk(){ var a=auth(); return a?a.tk:""; }
  /* máy chủ từ chối phiên: CHỈ xoá phiên (dùng chung Report Hub / CRM trên trình duyệt này) khi phiên thật sự hết hạn / không hợp lệ / bị khoá;
     lỗi khác ⇒ giữ phiên, hiện lý do (trước đây xoá ngay ⇒ quay lại ô nhập email, không rõ vì sao, và đăng xuất luôn Report Hub / CRM) */
  function authFail(msg){
    if(/hết hạn|không hợp lệ|đăng xuất|bị khoá|không có trong RH_Users/i.test(String(msg||""))){ try{ localStorage.removeItem(LS_TK); }catch(_){} lg.step="pw"; lg.err=msg; if((typeof GATE!=="undefined"&&GATE)) GATE.show(); }
    user();
  }
  function qs(o){ return Object.keys(o).map(function(k){ return encodeURIComponent(k)+"="+encodeURIComponent(o[k]==null?"":o[k]); }).join("&"); }
  /* đọc bằng fetch KHÔNG kèm cookie Google trước (getJSON): Chrome / điện thoại đăng nhập Gmail khác hoặc nhiều tài khoản thì thẻ <script>
     bị Google chuyển sang trang "chọn tài khoản" ⇒ "không tải được" (cùng lỗi Report Hub đã sửa ở v16.7) */
  function hub(action, params){ return getJSON(TRAINING_HUB+"?"+qs(Object.assign({action:action}, params||{}))); }
  /* lệnh có mật khẩu: POST (form) — mật khẩu không nằm trên URL */
  function hubPost(action, params){
    var ctl=window.AbortController?new AbortController():null, to=setTimeout(function(){ if(ctl) ctl.abort(); }, 30000);
    return fetch(TRAINING_HUB,{ method:"POST", body:new URLSearchParams(Object.assign({action:action}, params||{})), redirect:"follow", credentials:"omit", signal:ctl?ctl.signal:undefined })
      .then(function(r){ clearTimeout(to); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); }, function(e){ clearTimeout(to); throw e; });
  }
  function cleanEmail(v){ var e=String(v||"").trim().toLowerCase().replace(/\s+/g,""); if(e && e.indexOf("@")<0) e+="@manimedicalhanoi.com"; return e; }
  function okEmail(e){ return /^[a-z0-9._%+\-]+@(mani\.inc|manimedicalhanoi\.com)$/.test(e); }
  function pwKey(){ var a=auth(); return "tm_haspw:"+String((a&&a.user&&(a.user.local||a.user.email))||"").split("@")[0]; }
  function hasPw(){ try{ return localStorage.getItem(pwKey())==="1"; }catch(_){ return false; } }
  function setHasPw(v){ try{ if(v==null) return; localStorage.setItem(pwKey(), v?"1":"0"); }catch(_){} }
  function credOk(){ return !!(window.PasswordCredential && navigator.credentials && navigator.credentials.store); }
  function credStore(email, pw, u){ try{ if(credOk()) navigator.credentials.store(new PasswordCredential({id:email, password:pw, name:(u&&u.pic)||email})).catch(function(){}); }catch(_){} }
  function lgUi(){
    side(); if((typeof GATE!=="undefined"&&GATE)) GATE.paint();
    var pi=document.getElementById("lg-pw"); if(pi && lg.pwTmp && !pi.value) pi.value=lg.pwTmp;      /* vẽ lại khi báo lỗi: giữ mật khẩu vừa gõ */
  }
  /* đăng nhập xong (mật khẩu / mã / tự động) */
  function done(d, how){
    try{ localStorage.setItem(LS_TK, JSON.stringify({tk:d.token, exp:d.exp, user:d.user, at:Date.now()})); localStorage.setItem(LS_MAIL, lg.email); }catch(_){}
    setHasPw(how==="pw" ? true : d.hasPw);
    lg={step:"pw", email:lg.email, busy:false, err:"", wait:0, open:false, pwTmp:""}; user(); load(); obRun();
    if(PEND){ var o2=PEND; PEND=null; setTimeout(function(){ open(o2); }, 60); }
    if(JPEND){ var j2=JPEND; JPEND=null; setTimeout(function(){ if(j2.f) join(j2); else joinByName(j2); }, 60); }
    ONL.forEach(function(fn){ try{ fn(); }catch(_){} });
  }
  function lgPw(){
    if(lg.busy) return;
    var i=document.getElementById("lg-email"), pi=document.getElementById("lg-pw"), pw=pi?String(pi.value||""):"";
    if(i) lg.email=cleanEmail(i.value);
    if(!okEmail(lg.email)){ lg.err="Nhập email công ty: …@manimedicalhanoi.com hoặc …@mani.inc"; lg.pwTmp=pw; lgUi(); return; }
    if(!pw){ lg.err="Vui lòng nhập mật khẩu. Nếu chưa có hoặc quên mật khẩu, bấm \"Nhận mã qua email\"."; lgUi(); var p2=document.getElementById("lg-pw"); if(p2) p2.focus(); return; }
    try{ localStorage.setItem(LS_MAIL, lg.email); }catch(_){}
    lg.busy=true; lg.err=""; lg.pwTmp=pw; lgUi();
    hubPost("rhAuthPw",{email:lg.email, pw:pw}).then(function(d){
      lg.busy=false;
      if(d && d.ok && d.token && d.user){ credStore(lg.email, pw, d.user); done(d, "pw"); return; }
      lg.err=(d&&d.error)||"Chưa đăng nhập được."; if(d && /^(NOPW|PWLOCK)$/.test(d.code)) lg.pwTmp=""; lgUi();
    },function(e){ lg.busy=false; lg.err="Không kết nối được máy chủ đăng nhập ("+e.message+"). Kiểm tra mạng rồi thử lại."; lgUi(); });
  }
  function lgSend(again){
    if(lg.busy) return;
    var i=document.getElementById("lg-email"); if(i) lg.email=cleanEmail(i.value);
    if(!okEmail(lg.email)){ lg.err="Nhập email công ty (ô Email) rồi bấm Nhận mã: …@manimedicalhanoi.com hoặc …@mani.inc"; lgUi(); return; }
    try{ localStorage.setItem(LS_MAIL, lg.email); }catch(_){}
    lg.busy=true; lg.err=""; lg.pwTmp=""; lgUi();
    hub("rhAuthStart",{email:lg.email}).then(function(d){
      lg.busy=false;
      if(d && (d.ok || d.code==="WAIT")){ lg.step="code"; lg.err=d.ok?(again?"Đã gửi mã mới.":""):(d.error||""); }
      else lg.err=(d&&d.error)||"Chưa gửi được mã.";
      lgUi(); var c=document.getElementById("lg-code"); if(c) c.focus();
    },function(e){ lg.busy=false; lg.err="Không kết nối được máy chủ đăng nhập ("+e.message+"). Kiểm tra mạng rồi bấm Gửi mã lại."; lgUi(); });
  }
  function lgVerify(){
    if(lg.busy) return;
    var c=document.getElementById("lg-code"), code=c?String(c.value||"").replace(/\D/g,""):"";
    if(code.length!==6){ lg.err="Nhập đủ 6 số trong email."; lgUi(); return; }
    lg.busy=true; lg.err=""; lgUi();
    hub("rhAuthVerify",{email:lg.email, code:code}).then(function(d){
      lg.busy=false;
      if(d && d.ok && d.token && d.user){ done(d, "code"); return; }
      lg.err=(d&&d.error)||"Mã chưa đúng."; lgUi();
    },function(e){ lg.busy=false; lg.err=e.message; lgUi(); });
  }
  /* tự đăng nhập bằng mật khẩu trình duyệt đã lưu (Chrome / Edge / Android — 1 lần mỗi lần mở trang, không hỏi) */
  var autoTried=false;
  function autoLogin(){
    return;   /* 14/12/2026: bỏ đăng nhập bằng mật khẩu */
    if(autoTried || auth() || !(window.PasswordCredential && navigator.credentials && navigator.credentials.get)) return;
    autoTried=true;
    navigator.credentials.get({password:true, mediation:"silent"}).then(function(c){
      if(!c || !c.password || !okEmail(String(c.id||"").toLowerCase()) || auth()) return;
      lg.email=String(c.id).toLowerCase(); lg.busy=true; lg.auto=true; lg.err=""; lgUi();
      return hubPost("rhAuthPw",{email:lg.email, pw:c.password}).then(function(d){
        lg.busy=false; lg.auto=false;
        if(d && d.ok && d.token && d.user){ done(d, "pw"); return; }
        lg.err=d && d.code==="PW" ? "Mật khẩu đã lưu trên máy không còn đúng. Vui lòng nhập lại mật khẩu." : ((d&&d.error)||""); lgUi();
      });
    }).catch(function(){ lg.busy=false; lg.auto=false; lgUi(); });
  }
  /* gia hạn phiên: còn < 25 ngày ⇒ phiên mới 30 ngày (không đăng xuất giữa chừng; Report Hub / CRM dùng chung phiên mới) */
  var renewing=false;
  function renew(){
    var a=auth(); if(!a || renewing || (a.exp||0)-Date.now() > 25*864e5) return;
    renewing=true;
    hubPost("rhAuthRenew",{tk:a.tk}).then(function(d){
      renewing=false; var b=auth();
      if(d && d.ok && d.token && b && b.tk===a.tk){ try{ localStorage.setItem(LS_TK, JSON.stringify({tk:d.token, exp:d.exp, user:Object.assign({}, d.user, a.user), at:a.at||Date.now()})); }catch(_){} setHasPw(d.hasPw); }
      else if(d && d.code==="AUTH") authFail(d.error);
    }, function(){ renewing=false; });
  }
  var EYE='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  function loginHtml(compact){
    var gate=compact==="gate";
    if(!gate && (typeof GATE!=="undefined"&&GATE) && GATE.on()) return '<div class="note">Đăng nhập bằng email công ty ở màn hình đầu để xem.</div>';
    var em=lg.email; if(!em){ try{ em=localStorage.getItem(LS_MAIL)||""; }catch(_){} }
    var h='<div class="lgbox'+(gate?' lgg':'')+'"><h4>'+(gate?'Đăng nhập bằng email công ty':'Đăng nhập để '+(compact?'xem / cập nhật theo dõi thầu':'dùng Theo dõi thầu'))+'</h4>'+
      (compact?'':'<p>Dành cho nhân sự MMH. Dùng email công ty như Report Hub / CRM. Nếu đã đăng nhập ở 2 ứng dụng đó trên trình duyệt này thì không cần đăng nhập lại.</p>');
    if(lg.step==="code"){
      h+='<form class="lgf" data-lgf="verify" novalidate><p style="margin-bottom:6px">Mã 6 số đã gửi tới <b>'+esc(lg.email)+'</b>.</p>'+
        '<div class="row"><input class="inp" id="lg-code" name="otp" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="6 số"><button class="btn pri" type="submit"'+(lg.busy?" disabled":"")+'>'+(lg.busy?"Đang kiểm tra…":"Đăng nhập")+'</button></div></form>'+
        '<div class="lgalt"><button class="lnk" data-lg="resend" type="button">Gửi lại mã</button> · <button class="lnk" data-lg="back" type="button">Đổi email</button></div>';
    } else {
      /* 14/12/2026 (người dùng): bỏ mật khẩu — email ⇒ mã 6 số qua email, mỗi máy nhập 1 lần, sau tự nhớ (phiên 365 ngày, tự gia hạn) */
      h+='<form class="lgf" data-lgf="send" autocomplete="on" novalidate>'+
        '<label class="lgl" for="lg-email">Email</label><input class="inp" id="lg-email" name="username" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" placeholder="ten@manimedicalhanoi.com" value="'+esc(em)+'">'+
        '<button class="btn pri lgsub" type="submit"'+(lg.busy?" disabled":"")+'>'+(lg.busy?"Đang gửi mã…":"Gửi mã đăng nhập")+'</button></form>'+
        '<div class="lgalt">Mã 6 số được gửi về email công ty. Mỗi máy chỉ nhập mã 1 lần, các lần sau tự ghi nhớ.</div>';
    }
    return h+'<div class="lgerr" role="alert">'+esc(lg.err)+'</div></div>';
  }
  /* chip tên ở thanh trên ⇒ menu nhỏ: đặt / đổi mật khẩu · đăng xuất (xác nhận ngay trong menu, không dùng hộp confirm của trình duyệt) */
  var UM=null;
  function umClose(){ if(UM){ UM.remove(); UM=null; } }
  function user(){
    var u=document.getElementById("uchip"), a=auth();
    if(!a){ u.innerHTML=""; umClose(); return; }
    var n=a.user.pic||"", ini=n.split(/\s+/).map(function(w){ return w[0]; }).join("").slice(-2).toUpperCase();
    u.innerHTML='<button class="uchip" type="button" id="uc-b" aria-haspopup="menu" aria-expanded="false" title="'+esc(a.user.email||"")+'"><i>'+esc(ini)+'</i>'+esc(n)+'</button>';
    document.getElementById("uc-b").onclick=function(e){
      e.stopPropagation(); if(UM){ umClose(); return; }
      var b=e.currentTarget, r=b.getBoundingClientRect();
      UM=document.createElement("div"); UM.className="umenu"; UM.setAttribute("role","menu");
      UM.innerHTML='<div class="umh"><b>'+esc(n)+'</b><span>'+esc(a.user.email||"")+'</span></div>'+
        (typeof PUSH!=="undefined" && PUSH.can() ? '<button type="button" role="menuitem" data-um="push">'+(PUSH.on()?"Tắt thông báo thầu trên máy này":"Bật thông báo thầu trên máy này")+'</button>' : '')+
        '<button type="button" role="menuitem" data-um="out">Đăng xuất</button>';
      document.body.appendChild(UM);
      UM.style.top=(r.bottom+6)+"px"; UM.style.left=Math.max(8, Math.min(window.innerWidth-UM.offsetWidth-8, r.right-UM.offsetWidth))+"px";
      b.setAttribute("aria-expanded","true");
      UM.addEventListener("click",function(ev){
        var x=ev.target.closest("[data-um]"); if(!x) return; ev.stopPropagation();
        if(x.dataset.um==="pw"){ umClose(); PWD.open(); return; }
        if(x.dataset.um==="push"){ umClose(); if(PUSH.on()) PUSH.off(); else PUSH.enable(); return; }
        if(x.dataset.um==="out"){ x.dataset.um="out2"; x.classList.add("warn"); x.textContent="Bấm lần nữa để đăng xuất (Report Hub / CRM trên máy này cũng đăng xuất)"; return; }
        if(x.dataset.um==="out2"){
          umClose(); try{ localStorage.removeItem(LS_TK); }catch(_){}
          try{ if(navigator.credentials && navigator.credentials.preventSilentAccess) navigator.credentials.preventSilentAccess().catch(function(){}); }catch(_){}
          S.me=null; user(); renderFilters(); refresh(); if((typeof GATE!=="undefined"&&GATE)) GATE.show();
        }
      });
    };
  }
  document.addEventListener("click",function(e){ if(UM && !UM.contains(e.target)) umClose(); });
  window.addEventListener("keydown",function(e){ if(e.key==="Escape" && UM) umClose(); });
  /* hộp đặt / đổi mật khẩu (sau khi đăng nhập bằng mã, hoặc menu tên) */
  var PWD=(function(){
    var el=null, st={busy:false, err:"", mode:"set"};
    function close(){ if(el){ el.remove(); el=null; } }
    function paint(){
      var a=auth(); if(!a){ close(); return; }
      var em=(a.user.email||lg.email||""), chg=hasPw(), offer=st.mode==="offer";
      if(!el){ el=document.createElement("div"); el.className="pwdlg"; el.setAttribute("role","dialog"); el.setAttribute("aria-modal","true"); el.setAttribute("aria-labelledby","pwd-t"); document.body.appendChild(el);
        el.addEventListener("click",function(e){ if(e.target===el || e.target.closest("[data-pwd=x]")){ if(offer) try{ localStorage.setItem("tm_pw_later", String(Date.now())); }catch(_){} close(); } });
        el.addEventListener("submit",function(e){ e.preventDefault(); save(); }); }
      el.innerHTML='<form class="pwbox" autocomplete="on" novalidate><h3 id="pwd-t">'+(offer?"Đặt mật khẩu cho lần sau":(chg?"Đổi mật khẩu":"Đặt mật khẩu đăng nhập"))+'</h3>'+
        '<p>'+(offer?'Lần sau chỉ cần <b>email + mật khẩu</b>. Trình duyệt hoặc ứng dụng sẽ ghi nhớ, không phải chờ mã qua email.':'Dùng chung cho Tender Map, Report Hub, CRM (cùng tài khoản email công ty).')+'</p>'+
        '<input class="sr" type="email" name="username" autocomplete="username" value="'+esc(em)+'" readonly tabindex="-1" aria-hidden="true">'+
        '<div class="pwacc">Tài khoản: <b>'+esc(em)+'</b></div>'+
        (chg&&!offer?'<label class="lgl" for="pwd-old">Mật khẩu hiện tại</label><input class="inp" id="pwd-old" type="password" autocomplete="current-password">':'')+
        '<label class="lgl" for="pwd-n1">Mật khẩu mới <span>(ít nhất 8 ký tự)</span></label><input class="inp" id="pwd-n1" type="password" autocomplete="new-password" minlength="8">'+
        '<label class="lgl" for="pwd-n2">Nhập lại mật khẩu mới</label><input class="inp" id="pwd-n2" type="password" autocomplete="new-password" minlength="8">'+
        '<label class="pwshow"><input type="checkbox" id="pwd-sh"> Hiện mật khẩu</label>'+
        '<div class="lgerr" role="alert">'+esc(st.err)+'</div>'+
        '<div class="pwbtn"><button class="btn" type="button" data-pwd="x">'+(offer?"Để sau":"Đóng")+'</button><button class="btn pri" type="submit"'+(st.busy?" disabled":"")+'>'+(st.busy?"Đang lưu…":"Lưu mật khẩu")+'</button></div></form>';
      var sh=el.querySelector("#pwd-sh"); sh.onchange=function(){ el.querySelectorAll("input[type=password],input.pwv").forEach(function(i){ i.type=sh.checked?"text":"password"; i.classList.toggle("pwv", sh.checked); }); };
      var f=el.querySelector(chg&&!offer?"#pwd-old":"#pwd-n1"); if(f) f.focus();
    }
    function save(){
      if(st.busy || !el) return;
      var a=auth(); if(!a){ close(); return; }
      var v=function(id){ var i=el.querySelector("#"+id); return i?String(i.value||""):""; };
      var n1=v("pwd-n1"), n2=v("pwd-n2"), old=v("pwd-old");
      if(n1.length<8){ st.err="Mật khẩu cần ít nhất 8 ký tự."; return redo(); }
      if(n1!==n2){ st.err="Hai mật khẩu vừa nhập không giống nhau."; return redo(); }
      st.busy=true; st.err=""; redo(true);
      hubPost("rhAuthPwSet",{tk:a.tk, pw:n1, old:old}).then(function(d){
        st.busy=false;
        if(d && d.ok){ setHasPw(true); credStore(a.user.email||lg.email, n1, a.user); close(); toast(d.message||"Đã lưu mật khẩu."); return; }
        st.err=(d&&d.error)||"Chưa lưu được mật khẩu."; if(d && d.code==="AUTH") authFail(d.error); redo();
      }, function(e){ st.busy=false; st.err="Không kết nối được máy chủ ("+e.message+")."; redo(); });
    }
    function redo(keep){
      if(!el) return;
      if(keep){ var b=el.querySelector("button[type=submit]"); if(b){ b.disabled=true; b.textContent="Đang lưu…"; } return; }
      var e=el.querySelector(".lgerr"); if(e) e.textContent=st.err;
      var b2=el.querySelector("button[type=submit]"); if(b2){ b2.disabled=st.busy; b2.textContent=st.busy?"Đang lưu…":"Lưu mật khẩu"; }
    }
    function open(){ st={busy:false, err:"", mode:"set"}; close(); paint(); }
    function offer(){
      if(hasPw()) return;
      try{ var t=+localStorage.getItem("tm_pw_later")||0; if(Date.now()-t < 7*864e5) return; }catch(_){}
      st={busy:false, err:"", mode:"offer"}; close(); paint();
    }
    return { open:open, offer:offer, close:close, on:function(){ return !!el; } };
  })();
  function toast(m){ var t=document.createElement("div"); t.className="tmtoast"; t.setAttribute("role","status"); t.textContent=m; document.body.appendChild(t); setTimeout(function(){ t.classList.add("out"); }, 2600); setTimeout(function(){ t.remove(); }, 3200); }

  /* ── đọc dữ liệu ── */
  function rowObj(a){ var o={}; COLS.forEach(function(c,i){ o[c]=a[i]; }); try{ o.it=JSON.parse(o.items||"[]")||[]; }catch(_){ o.it=[]; } o.stage=+o.stage||0; o.rev=+o.rev||1; return o; }
  function load(){
    var t=tk(); if(!t){ side(); return Promise.resolve(); }
    if(S.loading) return Promise.resolve();
    S.loading=true; S.err="";
    return getJSON(CRM_SURG+"?action=fuList&tk="+encodeURIComponent(t)).then(function(d){
      S.loading=false;
      if(d && d.ok){ if(Array.isArray(d.cols)) COLS=d.cols; S.rows=d.rows||[]; S.me=d.me||null; S.loaded=true; S.at=new Date().toLocaleString(MLC);
        try{ localStorage.setItem(LS_DATA, JSON.stringify({rows:S.rows, at:S.at, me:S.me})); }catch(_){} }
      else if(d && d.code==="AUTH"){ S.err=d.error||"Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại."; authFail(S.err); }
      else S.err=(d&&d.error)||"Không đọc được dữ liệu theo dõi thầu.";
      inval(); renderFilters(); if(F.view==="fu"||selH) refresh();
    },function(e){ S.loading=false; S.err="Không đọc được dữ liệu theo dõi thầu ("+e.message+")."; if(F.view==="fu") refresh(); });
  }
  function inval(){ CASES=null; BYF=null; S.ver++; }
  function rowsAll(){
    var seen={}; S.rows.forEach(function(r){ if(r[COLS.indexOf("rid")]) seen[r[COLS.indexOf("rid")]]=1; });
    var out=S.rows.map(rowObj);
    OB.forEach(function(o){ if(!seen[o.rid]){ var r=rowObj(o.row); r.pend=o.err?"err":"wait"; r.pendErr=o.err||""; out.push(r); } });
    return out;
  }
  /* gói = các dòng cùng Mã theo dõi ⇒ nối với cơ sở y tế (mã cơ sở ⇒ tên + tỉnh ⇒ tạo cơ sở mới) */
  function cases(){
    if(CASES) return CASES;
    var g={}; rowsAll().forEach(function(r){ if(!r.id) return; (g[r.id]=g[r.id]||[]).push(r); });
    CASES=[]; BYF={};
    Object.keys(g).forEach(function(id){
      var rs=g[id].sort(function(a,b){ return a.rev-b.rev || String(a.at).localeCompare(String(b.at)); }), L=rs[rs.length-1];
      var f=facOfRow(L); if(!f) return;
      var c={ id:id, revs:rs, last:L, first:rs[0], f:f, stage:L.stage, pic:L.pic, at:L.at, pend:rs.some(function(r){ return r.pend; }) };
      CASES.push(c); (BYF[f.id]=BYF[f.id]||[]).push(c);
    });
    CASES.sort(function(a,b){ return String(b.at).localeCompare(String(a.at)); });
    return CASES;
  }
  function facOfRow(r){
    if(r.fid && FID[r.fid]) return FID[r.fid];
    var ni=NEWIDX[nk(r.prov)]; if(ni==null){ var pv=provOf(r.prov, r.addr); ni=pv?pv.n:null; }
    if(ni==null) return null;
    var f=(FBYP[ni]||[]).filter(function(x){ return hkey(x.name)===hkey(r.hosp) || sameName(x.name, r.hosp); })[0];
    if(f) return f;
    var uid="U:"+ni+"|"+hkey(r.hosp); if(FID[uid]) return FID[uid];
    var ll=null, m=/^(-?[\d.]+),(-?[\d.]+)$/.exec(String(r.ll||"")); if(m) ll=[+m[2],+m[1]];
    var oi=r.own ? (TERR.filter(function(t){ return t.pic===r.own; }).map(function(t){
        if((t.x||[]).some(function(x){ return x.ni===ni; })) return (provOf(r.prov, r.addr)||{}).o || t.x.filter(function(x){ return x.ni===ni; })[0].oi;   /* phụ trách thêm (Manipler Đà Nẵng cũ) */
        var v=t.ni[ni]; return v && typeof v==="object" ? Object.keys(v)[0] : ""; })[0]||"") : ((provOf(r.prov, r.addr)||{}).o||"");
    return facAdd({ id:uid, name:r.hosp, t:kindOf(r.hosp)==="tt"?"ttyt":kindOf(r.hosp)==="bv"?"bv":"khac", sp:"", lv:"", ni:ni, oi:oi, addr:r.addr||"", ll:ll, src:"fu", alias:[], h:null });
  }
  function byFac(f){ cases(); return (BYF && BYF[f.id]) || []; }
  function mine(c){ var a=auth(); return !!a && String(c.pic).toLowerCase()===String(a.user.pic).toLowerCase(); }
  /* ── KẾ HOẠCH FY68 (sheet Follow up by Account, 11/11/2026): dòng ② Duy trì · ③ Mở mới · Đang dự thầu · tư nhân gộp theo gói ⇒ "mục" giống gói theo dõi
        (cùng tô bản đồ / đếm theo giai đoạn). Bỏ dòng ① (hợp đồng đang chạy), dòng Sales S| (= gói Theo dõi thầu), dòng đã được thay.
        Mục chưa có giai đoạn (stage 0) chỉ hiện khi chọn nút "Chưa có giai đoạn" — không làm rối bản đồ. ── */
  var PLC=null;
  /* tên bước do MÁY CHỦ ghi (tiếng Việt, tên cũ + tên mới) ⇒ số bước; không dựng từ ST vì ST là tên hiển thị (đổi câu chữ, bản tiếng Anh) */
  var STNV={ "Chưa tiếp cận":1, "Đã giới thiệu tới chuyên môn":2, "Đã giới thiệu sản phẩm":2, "Đang xây cấu hình":3, "Đang xây dựng cấu hình":3, "Đã gửi báo giá":4, "Đang dự thầu":5, "Duy trì sau trúng thầu":6, "Đã trúng thầu":7, "Trượt thầu":8, "Tạm dừng theo dõi":9, "Không tham dự":10,
    "Giới thiệu":11, "Demo":12, "Đề xuất từ chuyên môn":13, "Ký hợp đồng mua sắm":14, "Sử dụng hàng":15, "Không thành công":18, "Dừng":19 };
  function stNum(nm){ return STNV[String(nm||"").trim()]||0; }
  function plans(){
    var fr=(typeof FA!=="undefined" && FA.rows) ? FA.rows() : [], key=S.ver+"|"+(FA.ver?FA.ver():0)+"|"+fr.length;
    if(PLC && PLC.k===key) return PLC.v;
    var g={}, order=[], out=[];
    fr.forEach(function(r){
      if(/^S\|/.test(r.id) || r.g==="①" || /Thay bằng|Gói đã thay/.test(r.inFc||"")) return;
      var k=r.caseId||r.id; if(!g[k]){ g[k]=[]; order.push(k); } g[k].push(r);
    });
    order.forEach(function(k){
      var rs=g[k], r0=rs[0], f=facOfRow({fid:r0.fid, hosp:r0.hosp, prov:r0.prov, addr:"", ll:""}); if(!f) return;
      var cnt={}; rs.forEach(function(r){ var n=stNum(r.stage); if(n) cnt[n]=(cnt[n]||0)+1; });
      var st=+(Object.keys(cnt).sort(function(a,b){ return cnt[b]-cnt[a] || b-a; })[0]||0), pv=r0.kenh==="Tư nhân";
      var at=rs.map(function(r){ return String(r.at||""); }).sort().pop()||"";
      out.push({ id:"P:"+k, plan:true, pv:pv, f:f, stage:st, pic:r0.pic||"", at:at, grp:r0.g, rows:rs, revs:[], first:{at:""},
        last:{ pkg:(FA.gname?FA.gname(r0.g):r0.grp)+(r0.npp?" · "+r0.npp:""), it:rs.map(function(r){ return {code:r.code, qty:r.qty, kind:r.kind||"dao"}; }), tbmt:r0.tbmt||"",
          note:rs.map(function(r){ return r.note; }).filter(Boolean)[0]||"", due:rs.map(function(r){ return r.due; }).filter(Boolean).sort()[0]||"", pic:r0.pic||"", at:at, value:0 } });
    });
    PLC={k:key, v:out}; return out;
  }
  function items(){ return cases().concat(plans()); }
  /* độ phủ theo dõi (COV): bệnh viện / tỉnh có gói theo dõi hoặc kế hoạch có giai đoạn (trong kỳ, địa bàn) ÷ thị trường */
  function covData(){
    if(!auth()) return null;
    var pv=S.kind==="pv", mk={}, fol={}, pF={}, pT={};
    if(!pv) PKGS.forEach(function(p){ if(p.res!=="Win" || !p.h || !SCOPE.inProv(p.ni, p.oi, p.h.name) || (sel>=0 && p.ni!==sel) || isPv(p.h.f)) return; mk[p.h.key]=1; });
    items().forEach(function(c){
      if(!c.f || (sel>=0 && c.f.ni!==sel) || !pass(c,true,{nf:1})) return;
      if(!c.stage || c.stage===8 || c.stage===9 || c.stage===10 || c.stage===18 || c.stage===19) return;
      var k=hospOf(c.f).key; fol[k]=1; if(!pv) mk[k]=1; pF[c.f.ni]=1;
    });
    NEW.forEach(function(x,i){ if((sel<0 || i===sel) && SCOPE.inProv(i, "")) pT[i]=1; });
    var nf=Object.keys(fol).length;
    if(pv){ var np=(typeof ACT!=="undefined" && ACT.privN) ? ACT.privN() : 0; return { pv:true, h:[nf, Math.max(nf, np)], p:[Object.keys(pF).length, Object.keys(pT).length] }; }
    return { pv:false, h:[nf, Object.keys(mk).length], p:[Object.keys(pF).length, Object.keys(pT).length] };
  }
  /* So sánh theo Sales (SCORE): theo PIC phụ trách địa bàn của cơ sở — gói đang theo dõi (kể cả kế hoạch có giai đoạn), lần cập nhật trong kỳ sp,
     gói đang mở mà > 30 ngày chưa cập nhật, gói chuyển "Đã trúng" trong kỳ */
  function picStats(sp){
    if(!auth()) return null;
    var o={}, t30=Date.now()-30*864e5;
    items().forEach(function(c){
      if(!c.f || (sel>=0 && c.f.ni!==sel)) return;
      var p=((c.last&&c.last.own)||c.own)||SCOPE.ownerOf(c.f.ni, c.f.oi, null, c.f.name)||c.pic, x=o[p]||(o[p]={open:0, upd:0, stale:0, won:0});
      if(isOpen(c.stage)) x.open++;
      if(c.plan) return;
      c.revs.forEach(function(r){ var d=String(r.at||"").slice(0,10); if(d>=sp[0] && d<=sp[1]) x.upd++; });
      if(isOpen(c.stage) && Date.parse(String(c.at).replace(" ","T"))<t30) x.stale++;
      var la=String(c.at).slice(0,10); if(isWon(c.stage) && la>=sp[0] && la<=sp[1]) x.won++;
    });
    return o;
  }
  function isPvItem(c){ return c.plan ? !!c.pv : (c.stage>=11 || isPriv(c.f)); }
  /* kỳ (F.pk, mặc định kỳ hiện tại): gói có cập nhật trong kỳ, hoặc gói còn đang theo dõi khi kỳ chưa kết thúc; kế hoạch FY68 = FY hiện tại */
  function inPer(c){
    if(F.fy==="all" || F.fy==="every") return true;
    var sp=PERX.span(F.pk);
    if(c.plan){ var a=PERX.kS(fyStartK(FY_NOW)), b=PERX.kE(addK(fyStartK(FY_NOW),11)); return !(b<sp[0] || a>sp[1]); }
    if(c.revs.some(function(r){ var d=String(r.at||"").slice(0,10); return d>=sp[0] && d<=sp[1]; })) return true;
    return isOpen(c.stage) && sp[1]>=NOW && String(c.first.at||"").slice(0,10)<=sp[1];
  }
  /* o.nk = bỏ qua Công lập / Tư nhân · o.nf = bỏ qua trạng thái (Đang theo dõi / Thành công…) — dùng để đếm cho hàng nút */
  function pass(c, noStage, o){
    o=o||{};
    if(c.f && !SCOPE.inProv(c.f.ni, c.f.oi, c.f.name) && !(SCOPE.locked() && mine(c))) return false;   /* địa bàn PIC (+ gói chính Sales đó tạo ngoài địa bàn) */
    if(c.f && F.own!=="all" && !ownOk(isPv(c.f))) return false;
    if(!o.nk && c.f && (S.kind==="pv")!==isPvItem(c)) return false;
    if(!inPer(c)) return false;
    var s=c.stage;
    if(c.plan && !s) return S.stage===-1;                                                     /* kế hoạch chưa có giai đoạn: chỉ khi chọn nút đó */
    if(!noStage && S.stage===-1) return false;
    if(!o.nf && !(!noStage && S.stage)){
      if(S.stf==="open" && !isOpen(s)) return false;
      if(S.stf==="won" && !isWon(s)) return false;
      if(S.stf==="lost" && !(s===8||s===9||s===10||s===18||s===19)) return false;
    }
    if(!noStage && S.stage>0 && s!==S.stage) return false;
    return true;
  }
  /* ── HÀNG NÚT GIAI ĐOẠN (người dùng 11/11/2026): Thầu công lập | Tư nhân + mỗi giai đoạn 1 nút có số — bấm ⇒ bản đồ + danh sách chỉ còn giai đoạn đó.
        Nằm ở ĐẦU BẢNG BÊN (máy tính + điện thoại) — người dùng: không để che bản đồ. ── */
  function barHtml(){
    var all=items(), cnt={}, n0=0, tot=0;
    all.forEach(function(c){
      if(sel>=0 && (!c.f || c.f.ni!==sel)) return;                                        /* đang xem 1 tỉnh ⇒ chỉ đếm tỉnh đó (trước đếm cả nước) */
      if(c.plan && !c.stage){ if(pass(Object.assign({},c,{stage:1}),true,{nf:1})) n0++; return; }
      if(!pass(c,true,{nf:1})) return; tot++; cnt[c.stage]=(cnt[c.stage]||0)+1; });
    var ks=S.kind==="pv"?PRIV:TEND, b=function(k,lab,n,col){ var on=S.stage===k; return '<button type="button" data-stc="'+k+'" class="stc'+(on?" on":"")+(n?"":" z")+'" aria-pressed="'+on+'">'+(col?'<i style="background:'+col+'"></i>':'')+esc(lab)+'<b>'+n+'</b></button>'; };
    return '<div class="seg stk" role="tablist" aria-label="Loại cơ sở">'+[["pub","Thầu công lập"],["pv","Tư nhân · mua sắm"]].map(function(o){ var on=S.kind===o[0]; return '<button type="button" data-stk="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'">'+o[1]+'</button>'; }).join("")+'</div>'+
      '<div class="stcs">'+b(0,"Tất cả",tot,"")+ks.map(function(k){ return b(k,SH[k],cnt[k]||0,SC[k]); }).join("")+b(-1,"Chưa có giai đoạn",n0,"#D0D5DD")+'</div>';
  }
  function bar(){
    var el=document.getElementById("stbar"); if(!el) return;
    el.hidden=true;                                                                          /* không nổi trên bản đồ nữa */
  }
  function barClick(e){
    var b=e.target.closest("[data-stk],[data-stc]"); if(!b) return false;
    if(b.dataset.stk){ if(S.kind===b.dataset.stk) return true; S.kind=b.dataset.stk; S.stage=0; try{ localStorage.setItem("tm_fu_kind",S.kind); }catch(_){} }
    else { var k=+b.dataset.stc; S.stage = (S.stage===k && k) ? 0 : k; }
    filters(); refresh(); return true;
  }
  document.addEventListener("click",function(e){ if(e.target.closest(".stbar")) barClick(e); });
  function qtyOf(c, kind){ return (c.last.it||[]).reduce(function(a,it){ return a+((it.kind||"dao")===kind ? (+it.qty||0) : 0); },0); }

  /* ── bộ lọc ở thanh trên ── */
  function segH(id, opts, cur, cb){
    var el=document.getElementById(id);
    el.innerHTML=opts.map(function(o){ return '<button type="button" data-v="'+o[0]+'" class="'+(cur===o[0]?"on":"")+'">'+o[1]+'</button>'; }).join("");
    el.onclick=function(e){ var b=e.target.closest("button"); if(!b) return; cb(b.dataset.v); renderFilters(); refresh(); };
  }
  function filters(){
    segH("fu-st", [["open","Đang theo dõi"],["won","Thành công"],["lost","Trượt / dừng"],["all","Tất cả"]], S.stf, function(v){ S.stf=v; S.stage=0; });
    document.getElementById("fu-add").onclick=function(){ open({}); };
    user(); obChip();
  }

  /* ── bản đồ: tỉnh tô theo số gói, chấm cơ sở theo giai đoạn ── */
  /* tiến độ tiêu biểu của 1 tỉnh: giai đoạn ĐANG theo dõi xa nhất (1–6); không còn gói đang theo dõi ⇒ Đã trúng > Đã trượt > Dừng */
  function srank(st){ return st>=1 && st<=6 ? 10+st : st>=11 && st<=14 ? 10+(st-10)*1.5 : isWon(st) ? 5 : (st===8||st===18) ? 4 : (st===9||st===10||st===19) ? 3 : 0; }
  function stats(){
    STAT = NEW.map(function(){ return { n:0, v:0, val:0, qty:0, by:{}, byN:{}, hosp:{}, soon:0, list:[], q:{}, gv:{}, sh:{m:0,t:0}, stg:0, ns:{}, warn:0 }; });
    HS={};
    if(!auth()) return;
    items().forEach(function(c){
      if(!pass(c)) return;
      var h=hospOf(c.f); if(!h || h.ni<0) return;
      var s=STAT[h.ni], x=HS[h.key]||(HS[h.key]={h:h, n:0, v:0, val:0, qty:0, q:{}, gv:{}, last:null, act:0, soon:0, list:[], fu:[], top:0});
      s.n++; s.v++; s.byN.FU=(s.byN.FU||0)+1; s.by.FU=(s.by.FU||0)+1; s.hosp[h.key]=1; s.qty+=KD.reduce(function(a,x){ return a+qtyOf(c,x.k); },0);
      s.ns[c.stage]=(s.ns[c.stage]||0)+1; if(srank(c.stage)>srank(s.stg)) s.stg=c.stage;
      x.n++; x.v++; x.fu.push(c); if(srank(c.stage)>srank(x.top)) x.top=c.stage;
    });
    /* cảnh báo: hợp đồng MANI sắp hết hiệu lực chưa có gói theo dõi được cập nhật ⇒ vòng đỏ nhấp nháy ở tỉnh, chấm viền đỏ nét đứt ở cơ sở */
    warns().filter(function(w){ return w.mani; }).forEach(function(w){
      var h=w.p.h, s=STAT[h.ni]; s.warn++; s.soon++;
      var x=HS[h.key]||(HS[h.key]={h:h, n:0, v:0, val:0, qty:0, q:{}, gv:{}, last:null, act:0, soon:0, list:[], fu:[], top:0, wonly:true});
      (x.warn=x.warn||[]).push(w);
    });
  }
  function col(x){ return x.wonly ? "#B42318" : (SC[x.top]||(S.stage===-1?"#98A2B3":FUCOL)); }
  function pcol(s){ return SC[s.stg]||(S.stage===-1?"#98A2B3":FUCOL); }
  /* ── cảnh báo: hợp đồng (gói trúng) hết hiệu lực trong WARN_M tháng tới / vừa hết ≤ 3 tháng mà cơ sở CHƯA có gói theo dõi đang chạy (giai đoạn 1–6)
        được cập nhật trong STALE_D ngày ⇒ dễ lỡ thầu lại. MANI = rủi ro mất hợp đồng; hãng khác = cơ hội chưa ai theo. ── */
  var WARN_M=6, STALE_D=30, WC=null, AUTO_TO="";
  /* v36 (03/12/2026, người dùng): hợp đồng hết hạn ≤ 3 tháng ⇒ hệ thống TỰ THEO DÕI bệnh viện (backend tender-info MMH_WatchAuto.gs: ưu tiên tải hồ sơ,
     tin thầu có sản phẩm MMH vào chuông + email sáng của PIC). Còn ≤ 6 tháng ⇒ nút "Cập nhật thông tin" = Sales ghi bước làm việc (2 vùng: trạng thái thầu tự động · hành động của Sales). */
  var AUTO_TIP="Hợp đồng hết hạn trong 3 tháng: hệ thống tự theo dõi bệnh viện, ưu tiên tải hồ sơ và gửi tin thầu có sản phẩm MMH vào chuông Mới cập nhật và email sáng của người phụ trách";
  function ageD(c){ var d=Date.parse(String(c.at||"").replace(" ","T")+"+07:00"); return isNaN(d) ? 999 : Math.floor((Date.now()-d)/864e5); }
  function warns(){
    if(!auth() || !S.loaded) return [];
    var key=S.ver+"|"+PKGS.length+"|"+SCOPE.pic()+"|"+(typeof FA!=="undefined"&&FA.ver?FA.ver():0); if(WC && WC.k===key) return WC.v;
    var PF={}; plans().forEach(function(c){ if(c.f && c.stage>=1 && c.stage<=5 && (!c.at || ageD(c)<STALE_D)) (PF[c.f.id]=PF[c.f.id]||[]).push(c); });
    var lo=addMonths(NOW,-3), hi=addMonths(NOW,WARN_M), out=[]; AUTO_TO=addMonths(NOW,3);
    PKGS.forEach(function(p){
      if(p.res!=="Win" || !p.end || p.end<lo || p.end>hi || p.ni<0 || !p.h || !p.h.f || !SCOPE.inProv(p.ni, p.oi, p.h.name)) return;
      var ws=winSide(p), cs=byFac(p.h.f).filter(function(c){ return c.stage>=1 && c.stage<=6; });
      if(cs.some(function(c){ return ageD(c)<STALE_D; })) return;                       /* đang được cập nhật ⇒ ổn */
      if(!cs.length && PF[p.h.f.id]) return;                                              /* kế hoạch FY68 đã có giai đoạn ⇒ đang theo dõi */
      cs.sort(function(a,b){ return String(b.at).localeCompare(String(a.at)); });
      [true,false].forEach(function(mani){
        if(mani ? !ws.m : !ws.o) return;
        var its=p.items.filter(function(it){ return it.result==="Win" && isMani(it)===mani; }), op=addMonths(p.end,-3);
        out.push({ p:p, mani:mani, its:its, end:p.end, open:op<NOW?NOW:op, val:its.reduce(function(a,it){ return a+(+it.value||0); },0),
          brands:mani?["MANI"]:Object.keys(ws.ob), c:cs[0]||null, auto:p.end<=AUTO_TO, lvl: cs.length ? "stale" : (p.end<addMonths(NOW,3) ? "high" : "mid") });
      });
    });
    out.sort(function(a,b){ return a.end.localeCompare(b.end); });
    WC={k:key, v:out}; return out;
  }
  function warnCount(){ return warns().filter(function(w){ return w.mani; }).length; }
  var WL=[];
  function warnItem(w,i){
    var left=monthsBetween(NOW,w.end), lt = left<0 ? "hết hạn "+Math.max(1,Math.round(-left))+" tháng trước" : left<1 ? "còn "+Math.max(1,Math.round(left*30.44))+" ngày" : "còn "+Math.round(left)+" tháng";
    return '<div class="ri"><span class="a" data-fh="'+esc(w.p.h.key)+'" role="button" tabindex="0">'+esc(w.p.h.name)+'</span><span class="st '+(w.lvl==="high"||w.end<NOW?"bad":"warn")+'">'+d2(w.end)+'</span>'+
      '<span class="b">'+(w.mani?'<span class="tag2 m">MANI</span>':'<span class="tag2 o">'+esc(w.brands.slice(0,2).join(", "))+'</span>')+'<span>'+esc(NEW[w.p.ni][0])+' · '+NPP[w.p.npp].name+'</span><span>'+esc(itemsTxt(w.its))+'</span><span><b>'+lt+'</b></span></span>'+
      '<span class="act"><span class="wtag">'+(w.c ? 'Bước “'+esc(SH[w.c.stage])+'” · '+ageD(w.c)+' ngày chưa cập nhật' : 'Sales chưa cập nhật bước làm việc')+'</span>'+
      (w.auto?'<span class="atag" title="'+esc(AUTO_TIP)+'">Tự theo dõi</span>':'')+
      (w.c && AUTOST[w.c.stage] ? '<span class="atag gr">'+esc(SH[w.c.stage])+' · tự động</span>' : w.c ? '<button class="fua" type="button" data-fu-up="'+esc(w.c.id)+'">Cập nhật thông tin</button>' : '<button class="fua" type="button" data-fu-warn="'+i+'">Cập nhật thông tin</button>')+'</span></div>';
  }
  var ICW='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.8l6.6 11.6H1.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8 6.2v3.4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="11.6" r=".9" fill="currentColor"/></svg>';
  /* 11/11/2026 (người dùng: phần gói chưa điền quá chi tiết, rối): mỗi hợp đồng 1 dòng, 3 dòng đầu + "Xem cả n" */
  function warnLine(w,i){
    var left=monthsBetween(NOW,w.end), lt = left<0 ? "hết hạn "+Math.max(1,Math.round(-left))+" th trước" : left<1 ? "còn "+Math.max(1,Math.round(left*30.44))+" ngày" : "còn "+Math.round(left)+" th";
    return '<div class="wl"><span class="a" data-fh="'+esc(w.p.h.key)+'" role="button" tabindex="0" title="'+esc(NEW[w.p.ni][0]+" · "+NPP[w.p.npp].name+" · "+itemsTxt(w.its))+'">'+esc(w.p.h.name)+'</span>'+
      '<span class="st '+(w.lvl==="high"||w.end<NOW?"bad":"warn")+'">'+lt+'</span>'+
      (w.auto?'<span class="atag" title="'+esc(AUTO_TIP)+'">Tự theo dõi</span>':'<span></span>')+
      (w.c && AUTOST[w.c.stage] ? '<span class="atag gr">'+esc(SH[w.c.stage])+'</span>' : w.c ? '<button class="fua" type="button" data-fu-up="'+esc(w.c.id)+'" title="Bước “'+esc(SH[w.c.stage])+'” · '+ageD(w.c)+' ngày chưa cập nhật">Cập nhật thông tin</button>' : '<button class="fua" type="button" data-fu-warn="'+i+'" title="Ghi bước làm việc của Sales với bệnh viện này">Cập nhật thông tin</button>')+'</div>';
  }
  function warnHtml(scope){
    var all=warns().filter(function(w){ return scope<0 || w.p.ni===scope; }), m=all.filter(function(w){ return w.mani; }), o=all.filter(function(w){ return !w.mani; }), html="", N=S.wAll?999:3;
    WL=[];
    if(m.length){
      html+='<div class="wbox"><h3 title="Hợp đồng hết hạn trong '+WARN_M+' tháng tới (hoặc vừa hết hạn ≤ 3 tháng) mà cơ sở chưa có gói theo dõi thầu lại hoặc kế hoạch FY68 có giai đoạn, hoặc gói theo dõi đã '+STALE_D+'+ ngày chưa cập nhật.">'+ICW+'Hợp đồng MANI sắp hết hạn · '+m.length+'</h3>'+
        m.slice(0,N).map(function(w){ WL.push(w); return warnLine(w, WL.length-1); }).join("")+(m.length>N?'<div class="cap" style="margin-top:4px"><button class="lnk" type="button" data-fu-wall="1">Xem cả '+m.length+' hợp đồng</button></div>':'')+'</div>';
    }
    if(o.length) html+='<details class="wbox opp"><summary style="cursor:pointer;font-size:13px;font-weight:600;color:var(--t2);padding:4px 0">Hợp đồng hãng khác sắp hết hạn (cơ hội) · '+o.length+'</summary>'+
      o.slice(0,10).map(function(w){ WL.push(w); return warnLine(w, WL.length-1); }).join("")+(o.length>10?'<div class="cap" style="margin-top:6px">Xem đầy đủ ở Kết quả thầu ▸ tab Thầu lại.</div>':'')+'</details>';
    if(all.some(function(w){ return w.auto; })) html+='<div class="cap atcap"><span class="atag">Tự theo dõi</span> hợp đồng hết hạn ≤ 3 tháng: hệ thống ưu tiên tải hồ sơ, gửi tin thầu có sản phẩm MMH vào chuông thông báo và email sáng. Bấm <b>Cập nhật thông tin</b> để ghi bước làm việc của Sales.</div>';
    return html;
  }
  function sum(){ return [periodLabel(), {open:"Đang theo dõi",won:"Đã trúng",lost:"Trượt / dừng",all:"Tất cả"}[S.stf]]; }
  function legend(){
    var stl=TEND.map(function(k){ return '<span><i style="background:'+mix(SC[k],.8)+'"></i>'+k+'. '+SH[k]+'</span>'; }).join("");
    var stp=PRIV.map(function(k){ return '<span><i style="background:'+mix(SC[k],.8)+'"></i>'+(k-10)+'. '+SH[k]+'</span>'; }).join("");
    return '<div class="row" style="font-weight:600;color:var(--navy)">Tô màu theo tiến độ · thầu công lập</div><div class="stl">'+stl+'</div>'+
      '<div class="row" style="font-weight:600;color:var(--navy);margin-top:6px">Mua sắm cơ sở tư nhân</div><div class="stl">'+stp+'</div>'+
      '<div class="row" style="color:var(--t3)">Tỉnh: giai đoạn đang theo dõi xa nhất · số = số gói</div>'+
      '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="none" stroke="#B42318" stroke-width="2"/></svg> Hợp đồng MANI sắp hết hiệu lực, chưa cập nhật theo dõi</div>'+
      (sel>=0?'<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="#B42318" stroke-width="2" stroke-dasharray="3 2"/><circle cx="9" cy="9" r="3" fill="#B42318"/></svg> Cơ sở cần xử lý</div>':'');
  }
  function tipP(i){
    var s=STAT[i];
    var by=TEND.concat(PRIV).filter(function(k){ return s.ns && s.ns[k]; }).map(function(k){ return SH[k]+" "+s.ns[k]; }).join(" · ");
    return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+REGION[NEW[i][1]]+'</span><br>'+(s.n?'<b>'+s.n+'</b> gói theo dõi · '+Object.keys(s.hosp).length+' cơ sở<br><span class="m">'+esc(by)+'</span>':'<span class="m">Chưa có gói theo dõi trong bộ lọc</span>')+
      (s.warn?'<br><span style="color:#FFB4A9">'+s.warn+' hợp đồng MANI sắp hết hiệu lực, chưa cập nhật theo dõi</span>':'');
  }
  function tipH(x){
    return '<b>'+esc(x.h.name)+'</b><br><span class="m">'+esc(NEW[x.h.ni][0])+'</span><br>'+x.fu.map(function(c){ return esc(SH[c.stage])+' · '+esc(c.last.pkg||c.id); }).slice(0,4).join("<br>")+
      (x.warn?(x.fu.length?'<br>':'')+x.warn.map(function(w){ return '<span style="color:#FFB4A9">Hợp đồng MANI hết hạn '+d2(w.end)+', '+(w.c?'gói theo dõi '+ageD(w.c)+' ngày chưa cập nhật':'chưa có gói theo dõi')+'</span>'; }).slice(0,3).join("<br>"):'')+
      '<br><span class="m">Bấm để xem chi tiết</span>';
  }

  /* ── khớp kết quả thầu (KQTT toàn quốc / file NPP) với gói đang theo dõi ── */
  function matchRes(c){
    if(!c || c.plan || c.stage>6) return null;
    var h=c.f && c.f.h; if(!h || !h.pk) return null;
    var wins=h.pk.filter(function(p){ return p.res==="Win"; }), tb=tbNorm(c.last.tbmt||""), how="tbmt";
    var f0=String(c.first.at||"").slice(0,10), lo=/^\d{4}-\d{2}-\d{2}$/.test(f0) ? new Date(Date.parse(f0+"T00:00:00Z")-60*864e5).toISOString().slice(0,10) : "";
    var m = tb ? wins.filter(function(p){ return p.tbmt && tbNorm(p.tbmt)===tb && !(lo && p.approve && p.approve<lo); }) : [];
    if(!m.length && !tb && c.stage>=4){ var t0=String(c.first.at||"").slice(0,10); m=wins.filter(function(p){ return p.approve && p.approve>=t0; }); how="time"; }
    if(!m.length) return null;
    var p=m.sort(byNewest)[0], ws=winSide(p), its=p.items.filter(function(it){ return it.result==="Win"; });
    return { p:p, mani:ws.m>0, brands:Object.keys(ws.ob), how:how, its:its };
  }
  function resTxt(r){ return (r.mani ? "MANI trúng" : (r.brands.slice(0,2).join(", ")||"Hãng khác")+" trúng")+" · "+NPP[r.p.npp].name+(r.p.tbmtRaw.length?" · số TBMT "+r.p.tbmtRaw[0]:"")+(r.p.approve?" · quyết định "+d2(r.p.approve):""); }
  function resHtml(c, r){
    return '<div class="kqm'+(r.mani?'':' lost')+'"><b>Đã có kết quả: '+esc(r.mani?"MANI trúng":(r.brands.slice(0,2).join(", ")||"hãng khác")+" trúng")+'</b>'+
      '<span>'+(r.how==="tbmt"?'Khớp số TBMT':'Cùng cơ sở, quyết định có sau ngày bắt đầu theo dõi. Cần kiểm tra lại.')+' · '+NPP[r.p.npp].name+(r.p.approve?' · '+d2(r.p.approve):'')+'</span><br>'+
      '<span>'+esc(r.its.slice(0,4).map(function(it){ return brandOf(it)+" "+it.code+" × "+nfmt(it.qty)+(it.price?" · "+prc(it.price):""); }).join("; "))+'</span>'+
      '<div class="autost">Hệ thống tự ghi kết quả '+(r.mani?"Đã trúng thầu":"Trượt thầu")+' ở lượt đồng bộ kế tiếp (mỗi giờ).</div></div>';
  }
  /* ── bảng bên ── */
  function stg(c){ return '<span class="sgt s'+c.stage+'">'+esc(ST[c.stage]||"—")+'</span>'; }
  function stepper(st){
    var pv=st>=11, base=pv?10:0, last=pv?5:7, s0=st-base, cl=isWon(st)?" win":(st===8||st===18)?" lost":(st===9||st===10||st===19)?" stop":"", n=s0>=last?last:s0;
    var o='<div class="stp'+cl+'" title="'+esc(ST[st]||"")+'">'; for(var k=1;k<=last;k++) o+='<i class="'+(k<=n?"on":"")+'"></i>'; return o+'</div>'; }
  function when(at){ if(!at) return ""; var m=/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/.exec(at); return m ? m[3]+"/"+m[2]+"/"+m[1]+(m[4]?" "+m[4]+":"+m[5]:"") : at; }
  function itemsHtml(it){ return (it||[]).length ? '<div class="pchips">'+it.map(function(x){ var g=KDK[x.kind]&&KDK[x.kind].c ? {c:KDK[x.kind].c} : x.kind==="chi"?GK[grpOf(x.code)]||GK.chi_o:GK[grpOf(x.code)]||GK.dao_o; return '<span class="pc"><i style="background:'+g.c+'"></i>'+esc(x.code)+' × '+(x.qty?nfmt(x.qty):"?")+'</span>'; }).join("")+'</div>' : ""; }
  function caseHtml(c, full){
    var L=c.last, a=auth();
    var head='<div class="t">'+esc(L.pkg||"Gói theo dõi "+c.id)+'</div>'+
      '<div class="mt">'+stg(c)+joinTx(L)+' · '+esc(MTR(L.pic||""))+' · cập nhật '+when(L.at)+(L.due?' · dự kiến '+d2(L.due):'')+(L.tbmt?' · số TBMT '+esc(L.tbmt):'')+
      (c.pend?' · <b style="color:'+(L.pend==="err"?"var(--bad)":"var(--warn)")+'">'+(L.pend==="err"?"chưa lưu được":"đang lưu…")+'</b>':'')+'</div>';
    var mr=matchRes(c);
    if(c.plan) return '<div class="fuc plan" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0"><div class="t">'+esc(c.f.name)+'</div>'+
      '<div class="mt">'+(c.stage?stg(c)+' · ':'<span class="sgt s0">Chưa có giai đoạn</span> · ')+esc(NEW[c.f.ni][0])+' · '+esc(L.pkg)+(L.pic?' · '+esc(MTR(L.pic)):'')+(L.due?' · mốc '+d2(L.due):'')+'</div>'+
      '<div class="mt">'+esc(L.it.slice(0,4).map(function(x){ return x.code+(x.qty?" × "+nfmt(x.qty):""); }).join(" · ")+(L.it.length>4?" …":""))+(L.note?' — '+esc(L.note.length>80?L.note.slice(0,78)+"…":L.note):'')+'</div></div>';
    if(!full) return '<div class="fuc'+(c.pend?" pend":"")+'" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0">'+head+'<div class="mt">'+esc(c.f.name)+' · '+esc(NEW[c.f.ni][0])+(mr?' · <b style="color:'+(mr.mani?"var(--ok)":"var(--bad)")+'">có kết quả: '+esc(mr.mani?"MANI trúng":"hãng khác trúng")+'</b>':'')+'</div>'+(c.stage===5&&bidTx(c)?'<div class="mt">'+bidTx(c)+'</div>':'')+stepper(c.stage)+'</div>';
    var log=c.revs.slice().reverse().map(function(r){
      return '<div class="ev"><div class="d">'+when(r.at)+' · '+esc(MTR(r.pic||""))+' · <b>'+esc(ST[r.stage]||"")+'</b>'+joinTx(r)+(r.pend?' · '+(r.pend==="err"?"chưa lưu được":"đang lưu…"):'')+'</div>'+
        (r.note?'<div class="x">'+esc(r.note)+'</div>':'')+itemsHtml(r.it)+(r.due?'<div class="d">Dự kiến: '+d2(r.due)+'</div>':'')+'</div>'; }).join("");
    return '<div class="fuc'+(c.pend?" pend":"")+'">'+head+(c.stage===5&&bidTx(c)?'<div class="mt">Mở thầu: '+bidTx(c)+'</div>':'')+stepper(c.stage)+(mr?resHtml(c,mr):'')+itemsHtml(L.it)+(L.value?'<div class="mt">Giá trị ước tính: <b>'+vnd(L.value)+'</b></div>':'')+
      (L.note?'<div class="nt">'+esc(L.note)+'</div>':'')+
      (AUTOST[c.stage] ? '<div class="autost">Hệ thống tự cập nhật trạng thái theo hồ sơ thầu (mời thầu, biên bản mở thầu, kết quả). Không cập nhật tay.</div>' : '<div class="acts">'+(a?'<button class="btn sm pri" type="button" data-fu-up="'+esc(c.id)+'">Cập nhật giai đoạn</button>':'')+'</div>')+
      '<details style="margin-top:6px"><summary style="cursor:pointer;font-size:12.5px;color:var(--blue)">Lịch sử: '+c.revs.length+' lần cập nhật</summary><div class="fulog">'+log+'</div></details></div>';
  }
  function hospHtml(h){
    var a=auth(), f=h.f||{id:""};
    var cs=a ? byFac(f) : [], pv=isPriv(f);
    /* rà soát 11/11/2026: nút hành động chính rõ ràng — 1 gói đang mở ⇒ "Cập nhật gói" (to) + "Thêm gói khác" (nhỏ); chưa có ⇒ "+ Thêm gói theo dõi" (to) */
    var op=cs.filter(function(c){ return isOpen(c.stage); });
    var html='<h3>'+(pv?'Theo dõi mua sắm · hợp đồng mua sắm':'Theo dõi thầu')+(cs.length?' · '+cs.length+(pv?' cơ hội':' gói'):'')+'</h3>';
    var op1=op.length===1 && AUTOST[op[0].stage];   /* v37: gói từ Đang dự thầu trở đi — không có nút cập nhật tay */
    if(a) html+='<div class="fuact">'+(op1 ? '<button class="btn" type="button" data-fu-new="'+esc(h.key)+'">+ Gói khác</button>'
      : op.length===1
      ? '<button class="btn pri" type="button" data-fu-up="'+esc(op[0].id)+'">Cập nhật gói: '+esc(SH[op[0].stage]||"")+' ›</button><button class="btn" type="button" data-fu-new="'+esc(h.key)+'">'+(pv?'+ Cơ hội khác':'+ Gói khác')+'</button>'
      : '<button class="btn pri" type="button" data-fu-new="'+esc(h.key)+'">'+(pv?'+ Thêm cơ hội mua sắm':'+ Thêm gói theo dõi')+'</button>')+'</div>';
    if(a && !pv){ var wf=warns().filter(function(w){ return w.p.h===h; }); if(wf.length){ WL=wf.slice(); html+='<div class="wbox"><h3>'+ICW+'Cần xử lý</h3>'+wf.map(function(w,i){ return warnItem(w,i); }).join("")+'</div>'; } }
    if(!a) return html+((lg.open || F.view==="fu") ? loginHtml(true) : '<div class="note">Gói theo dõi ở cơ sở này chỉ hiện khi đăng nhập bằng email công ty (@manimedicalhanoi.com, @mani.inc). <button class="lnk" type="button" data-lg="open">Đăng nhập</button></div>');
    if(S.loading && !S.loaded) html+='<div class="empty">Đang đọc dữ liệu theo dõi thầu…</div>';
    if(S.err) html+='<div class="note err">'+esc(S.err)+'</div>';
    if(!cs.length) return html+'<div class="empty">'+(pv?'Chưa có cơ hội mua sắm nào đang theo dõi ở cơ sở tư nhân này (Giới thiệu → Demo → Đề xuất từ chuyên môn → Ký hợp đồng mua sắm → Sử dụng hàng).':'Chưa có gói nào đang theo dõi ở cơ sở này.')+'</div>';
    return html+cs.slice().sort(function(x,y){ return (x.stage>=7)-(y.stage>=7) || String(y.at).localeCompare(String(x.at)); }).map(function(c){ return caseHtml(c,true); }).join("");
  }
  /* ═════ v46 (04/12/2026, người dùng) — THỐNG KÊ THEO DÕI THẦU ═════
     ① Đang theo dõi: doanh số ước tính (chưa chắc chắn) tách theo bước — Chưa tiếp cận · Đã giới thiệu · Xây cấu hình · Báo giá · Đang dự thầu;
        Đang dự thầu có thêm phân tích khả thi từ biên bản mở thầu đã đọc (tender-info wMeet ▸ bid: số nhà thầu, hạng giá NPP từng phần).
     ② Đã trúng / Trượt thầu: số lượng theo loại sản phẩm + doanh số (giá trị HĐ theo giá MANI → NPP); trúng thêm phần rơi vào FY hiện tại (Follow up by Account). */
  var MT2={ d:null, busy:false, at:0, err:"", bid:{}, nb:{} };
  function mtLoad(){
    if(MT2.busy || !tk() || (MT2.at && Date.now()-MT2.at<15*60000)) return; MT2.busy=true;
    var k0=fyStartK(FY_NOW), from=Math.floor(k0/100)+"-"+String(k0%100).padStart(2,"0")+"-01";
    getJSON(TENDER_INFO+"?action=wMeet&line="+(DENT?"dent":"surg")+"&from="+from+"&to="+NOW+"&tk="+encodeURIComponent(tk())).then(function(d){
      MT2.busy=false; MT2.at=Date.now();
      if(d && d.ok){ MT2.d=d; MT2.err=""; MT2.bid={}; MT2.nb={}; Object.keys(d.bid||{}).forEach(function(b){ MT2.bid[tbNorm(b)]=d.bid[b]; });
        var C={}; ((d.cols||{}).N||[]).forEach(function(c,i){ C[c]=i; });
        (d.N||[]).forEach(function(r){ var b=tbNorm(r[C.b]); (MT2.nb[b]=MT2.nb[b]||[]).push({ npp:r[C.npp], lot:r[C.lot], res:r[C.res], usd:+r[C.usd]||0, close:r[C.close], winner:r[C.winner], why:r[C.why] }); }); }
      else MT2.err=(d&&d.error)||"Chưa đọc được số liệu mở thầu.";
      if(F.view==="fu") side();
    }, function(e){ MT2.busy=false; MT2.at=Date.now(); MT2.err=e.message||"lỗi mạng"; });
  }
  /* khả thi theo biên bản mở thầu: hạng giá NPP của MMH ở từng phần */
  function bidOf(c){
    var b=tbNorm(c.last && c.last.tbmt || ""); if(!b) return null;
    var B=MT2.bid[b], N=MT2.nb[b]||[]; if(!B && !N.length) return null;
    var lots=B ? Object.keys(B.lots||{}) : [], nL=0, r1=0, r2=0, best=[];
    lots.forEach(function(k){ (B.lots[k].npp||[]).forEach(function(x){ nL++; if(x[1]===1) r1++; else if(x[1]===2) r2++; best.push(x[1]); }); });
    var close=N.map(function(x){ return x.close; }).filter(Boolean)[0]||"";
    var lv = !B ? (close && close<=NOW ? "wait" : "notyet") : !nL ? "none" : r1===nL ? "hi" : r1 ? "part" : r2 ? "mid" : "lo";
    return { n:B?B.n:0, nL:nL, r1:r1, r2:r2, close:close, lv:lv };
  }
  var BLV={ hi:["Khả năng trúng cao","ok"], part:["Khả năng trúng một phần","warn"], mid:["Cạnh tranh (NPP hạng 2)","warn"], lo:["Khó trúng (giá NPP không thấp)","bad"], none:["Biên bản không có NPP của MMH","bad"], wait:["Đã đóng thầu, chưa có biên bản","mute"], notyet:["Chưa mở thầu","mute"] };
  function bidTx(c){ var x=bidOf(c); if(!x) return ""; var L0=BLV[x.lv];
    return '<span class="st '+L0[1]+'">'+L0[0]+'</span>'+(x.nL?' · '+x.n+' nhà thầu · nhà phân phối giá thấp nhất '+x.r1+'/'+x.nL+' phần':(x.close?' · đóng thầu '+d2(x.close):'')); }
  /* doanh số của 1 gói: FY hiện tại (Follow up by Account: dòng kế hoạch / dòng Sales S| cùng mã gói) + giá trị HĐ (SL × giá MANI → NPP) */
  var FAC2={v:-1, m:{}};
  function faByCase(){ var v=FA.ver?FA.ver():0; if(FAC2.v===v) return FAC2.m; var m={}; (FA.rows?FA.rows():[]).forEach(function(r){ if(r.caseId) (m[r.caseId]=m[r.caseId]||[]).push(r); }); FAC2={v:v, m:m}; return m; }
  function rowsOfCase(c){ return c.plan ? (c.rows||[]) : (faByCase()[c.id]||[]); }
  function rowFy(r){ return r.qty>0 ? (r.inc?r.valFy:0) : (r.others&&r.dur&&r.n&&r.price ? r.others/r.dur*r.n*r.price : 0); }
  function fyOfCase(c){ return rowsOfCase(c).reduce(function(a,r){ return a+rowFy(r); },0); }
  function priceOf(code){ var P=(FA._S&&FA._S.prices)||{}, k=String(code||"").trim().toUpperCase(); if(P[k]) return +P[k][0]||0; var k0=k.split(/[\/,;+ ]/)[0]; return P[k0] ? +P[k0][0]||0 : 0; }
  function valOfCase(c){
    var v=(c.last.it||[]).reduce(function(a,it){ return a+(+it.qty||0)*priceOf(it.code); },0);
    if(!v) v=rowsOfCase(c).reduce(function(a,r){ return a+(r.qty||0)*(r.price||0); },0);
    if(!v && c.last.value) v=+c.last.value||0;
    return v;
  }
  function kindQ(L){ var q={}; L.forEach(function(c){ (c.last.it||[]).forEach(function(it){ var k=it.kind||"dao"; q[k]=(q[k]||0)+(+it.qty||0); }); }); return q; }
  function kindLine(q){ return KD.filter(function(x){ return q[x.k]; }).map(function(x){ return x.n.replace(/ \(.*\)$/,"")+' <b>'+nfmt(q[x.k])+'</b> '+x.u; }).join(" · ")||'<span class="na">chưa nhập số lượng</span>'; }
  function stepsHtml(L){
    mtLoad();
    var steps=(S.kind==="pv"?PRIV:TEND).filter(function(k){ return isOpen(k); }), tot=0, rowsH="", star=false;
    steps.forEach(function(k){
      var cs=L.filter(function(c){ return c.stage===k; }); if(!cs.length) return;
      var nf=0, v=cs.reduce(function(a,c){ var f=fyOfCase(c); if(!f){ f=valOfCase(c); if(f) nf++; } return a+f; },0), q=kindQ(cs); tot+=v; star=star||nf>0;
      var ex="";
      if(k===5){ var A={}, opened=0, hiV=0, nC=0; cs.forEach(function(c){ var x=bidOf(c); if(!c.last.tbmt) return; nC++; if(x && x.nL) opened++; var lv=x?x.lv:"notyet"; A[lv]=(A[lv]||0)+1; if(lv==="hi"||lv==="part") hiV+=fyOfCase(c)*(lv==="hi"?1:(x.r1/x.nL)); });
        ex='<tr class="sub"><td colspan="4">Biên bản mở thầu đã đọc: <b>'+opened+'</b>/'+nC+' gói có số TBMT · '+Object.keys(BLV).filter(function(l){ return A[l]; }).map(function(l){ return BLV[l][0]+' '+A[l]; }).join(" · ")+
          (hiV?' · có khả năng trúng theo giá ≈ <b>'+vnd(hiV)+'</b>':'')+(MT2.busy&&!MT2.d?' · đang đọc biên bản…':MT2.err?' · <span class="na">'+esc(MT2.err)+'</span>':'')+'</td></tr>'; }
      rowsH+='<tr><td><button class="lnk" type="button" data-fu-stage="'+k+'">'+esc(SH[k]||ST[k])+'</button></td><td class="r">'+cs.length+'</td><td>'+kindLine(q)+'</td><td class="r">'+(v?vnd(v)+(nf?'*':''):'—')+'</td></tr>'+ex;
    });
    if(!rowsH) return "";
    return '<h3>Doanh số ước tính theo bước · '+esc(FA.fyLbl?FA.fyLbl():"FY")+' (chưa chắc chắn)</h3><table class="fa3t fust"><thead><tr><th>Bước</th><th class="r">Gói</th><th>Số lượng</th><th class="r">Doanh số FY</th></tr></thead><tbody>'+rowsH+
      '<tr class="tot"><td>Tổng</td><td></td><td></td><td class="r"><b>'+vnd(tot)+'</b></td></tr></tbody></table>'+
      '<div class="cap">Doanh số FY theo Follow up by Account (số lượng Sales nhập × giá MMH bán cho nhà phân phối, từ khi hợp đồng hiện tại hết hạn đến hết FY). Đang dự thầu: khả năng trúng xét theo hạng giá của nhà phân phối trong biên bản mở thầu.'+(star?' * Gói chưa có tháng bắt đầu: tính cả giá trị gói (số lượng × giá MMH bán cho nhà phân phối).':'')+'</div>';
  }
  function resStatHtml(L, won){
    if(!L.length) return "";
    var by={}; L.forEach(function(c){ (c.last.it||[]).forEach(function(it){ var k=it.kind||"dao", x=by[k]=by[k]||{n:{}, q:0, v:0, fy:0}; x.n[c.id]=1; x.q+=(+it.qty||0); x.v+=(+it.qty||0)*priceOf(it.code); }); });
    var fyT=0, vT=0; L.forEach(function(c){ var f=won?fyOfCase(c):0; fyT+=f; vT+=valOfCase(c); var it=c.last.it||[], k=(it[0]&&it[0].kind)||"dao"; if(won && by[k]) by[k].fy+=f; });
    var ks=KD.filter(function(x){ return by[x.k]; });
    return '<h3>'+(won?"Đã trúng":"Trượt thầu")+' · thống kê theo loại sản phẩm</h3><table class="fa3t fust"><thead><tr><th>Sản phẩm</th><th class="r">Gói</th><th class="r">Số lượng</th><th class="r">Doanh số '+(won?"trúng":"trượt")+'</th>'+(won?'<th class="r">Ước tính '+esc(FA.fyLbl?FA.fyLbl():"FY")+'</th>':'')+'</tr></thead><tbody>'+
      ks.map(function(x){ var y=by[x.k]; return '<tr><td>'+esc(x.n.replace(/ \(.*\)$/,""))+'</td><td class="r">'+Object.keys(y.n).length+'</td><td class="r">'+nfmt(y.q)+' '+x.u+'</td><td class="r">'+(y.v?vnd(y.v):'—')+'</td>'+(won?'<td class="r">'+(y.fy?vnd(y.fy):'—')+'</td>':'')+'</tr>'; }).join("")+
      '<tr class="tot"><td>Tổng</td><td class="r">'+L.length+'</td><td></td><td class="r"><b>'+(vT?vnd(vT):'—')+'</b></td>'+(won?'<td class="r"><b>'+(fyT?vnd(fyT):'—')+'</b></td>':'')+'</tr></tbody></table>'+
      '<div class="cap">Doanh số = số lượng của gói × giá MMH bán cho nhà phân phối (cả hợp đồng).'+(won?' Ước tính FY = phần hợp đồng rơi vào FY hiện tại (Follow up by Account).':'')+'</div>';
  }
  /* v65 (14/12/2026, người dùng): "Việc ưu tiên của Sales" — địa bàn nào cần làm trước.
     Cần cập nhật ngay: gói đã có kết quả thầu mà Sales chưa cập nhật · gói đang theo dõi ≥ STALE_D ngày chưa cập nhật · đã quá mốc dự kiến · hợp đồng MANI sắp hết hạn chưa có gói theo dõi.
     Sắp đến mốc: mốc dự kiến trong 14 ngày tới. Nên mở theo dõi: hợp đồng hãng khác sắp hết hạn, chưa có gói theo dõi. */
  function prio(){
    var lim=new Date(Date.parse(NOW+"T00:00:00Z")+14*864e5).toISOString().slice(0,10), H={}, inS=function(ni){ return sel<0 || ni===sel; };
    function add(key, name, ni, k, why){ var h=H[key]||(H[key]={key:key, name:name, ni:ni, need:[], soon:[], open:[]}); if(h[k].indexOf(why)<0) h[k].push(why); }
    items().forEach(function(c){
      if(!c.f || !inS(c.f.ni) || !pass(c,true,{nf:1}) || !isOpen(c.stage)) return;
      var hk=hospOf(c.f).key, nm=c.f.name, r=matchRes(c), du=String(c.last.due||"").slice(0,10);
      if(r) add(hk,nm,c.f.ni,"need",r.mani?"Có kết quả: MANI trúng":"Có kết quả: hãng khác trúng");
      else if(!c.plan && ageD(c)>=STALE_D) add(hk,nm,c.f.ni,"need",ageD(c)+" ngày chưa cập nhật");
      if(du && du<NOW) add(hk,nm,c.f.ni,"need","Quá ngày dự kiến "+d2(du));
      else if(du && du<=lim) add(hk,nm,c.f.ni,"soon","Ngày dự kiến "+d2(du));
    });
    warns().forEach(function(w){
      if(!inS(w.p.ni) || w.c) return;
      add(w.p.h.key, w.p.h.name, w.p.ni, w.mani?"need":"open", (w.mani?"Hợp đồng MANI":"Hợp đồng "+(w.brands[0]||"hãng khác"))+" hết hạn "+d2(w.end));
    });
    return Object.keys(H).map(function(k){ return H[k]; }).filter(function(h){ return h.need.length||h.soon.length||h.open.length; });
  }
  function prioHtml(){
    var hs=prio(); if(!hs.length) return "";
    var n=function(k){ return hs.filter(function(h){ return h[k].length; }).length; };
    var head='<div class="kpis k3 prk"><div class="kpi bad"><b>'+n("need")+'</b><span>Cần cập nhật ngay</span></div><div class="kpi warn"><b>'+n("soon")+'</b><span>Sắp đến ngày dự kiến (14 ngày)</span></div><div class="kpi"><b>'+n("open")+'</b><span>Nên mở theo dõi</span></div></div>';
    var cmp=function(a,b){ return b.need.length-a.need.length || b.soon.length-a.soon.length || b.open.length-a.open.length; };
    if(sel<0){
      var P={}; hs.forEach(function(h){ var x=P[h.ni]||(P[h.ni]={ni:h.ni, need:0, soon:0, open:0}); ["need","soon","open"].forEach(function(k){ if(h[k].length) x[k]++; }); });
      var ps=Object.keys(P).map(function(k){ return P[k]; }).sort(function(a,b){ return b.need-a.need || b.soon-a.soon || b.open-a.open; });
      var td=function(v,c){ return '<td class="r">'+(v?'<span class="prn '+c+'">'+v+'</span>':'<span class="mut">—</span>')+'</td>'; };
      return sec("fu-prio","Việc ưu tiên của Sales",ps.length+" tỉnh",head+'<table class="fa3t prt"><thead><tr><th>Tỉnh / thành</th><th class="r">Cần cập nhật</th><th class="r">Sắp đến ngày</th><th class="r">Nên mở theo dõi</th></tr></thead><tbody>'+
        ps.slice(0,S.prAll?99:8).map(function(x){ return '<tr class="click" data-p="'+x.ni+'" role="button" tabindex="0"><td>'+esc(NEW[x.ni][0])+'</td>'+td(x.need,"bad")+td(x.soon,"warn")+td(x.open,"")+'</tr>'; }).join("")+'</tbody></table>'+
        (ps.length>8&&!S.prAll?'<div class="cap"><button class="lnk" type="button" data-fu-prall="1">Xem cả '+ps.length+' tỉnh</button></div>':''), true);
    }
    hs.sort(cmp);
    var tag=function(a,c){ return a.map(function(t){ return '<span class="prw '+c+'">'+esc(t)+'</span>'; }).join(""); };
    return sec("fu-prio","Việc ưu tiên của Sales",hs.length+" cơ sở",head+'<div class="exp">'+hs.slice(0,S.prAll?99:10).map(function(h){
      return '<div class="it" data-fh="'+esc(h.key)+'" role="button" tabindex="0"><span class="a">'+esc(h.name)+'</span><span></span><span class="b prb">'+tag(h.need,"bad")+tag(h.soon,"warn")+tag(h.open,"")+'</span></div>'; }).join("")+'</div>'+
      (hs.length>10&&!S.prAll?'<div class="cap"><button class="lnk" type="button" data-fu-prall="1">Xem cả '+hs.length+' cơ sở</button></div>':''), true);
  }
  function side(){
    if(F.view!=="fu") { if(selH) renderHosp(); else if(F.view==="act") ACT.side(); return; }
    if(selH && sel===selH.ni) return renderHosp();
    var t=document.getElementById("sh-t"), sub=document.getElementById("sh-s"), a=auth();
    t.textContent = "Theo dõi thầu · "+(sel>=0 ? NEW[sel][0] : SCOPE.place());
    sub.textContent = "Gói thầu / mua sắm đang theo dõi theo địa bàn"+(S.at?" · đọc lúc "+S.at:"");
    if(!a){ SB.innerHTML=loginHtml(false)+'<div class="note">Mỗi lần cập nhật được lưu thành 1 dòng mới (giữ đủ lịch sử từng giai đoạn) trong sheet ẩn "FOLLOW UP TENDER" của file CRM Surgical.</div>'; return; }
    var all=items(), inProv=function(c){ return sel<0 || c.f.ni===sel; };
    /* v44 (04/12/2026): đã chọn 1 nút giai đoạn ⇒ không lọc thêm Đang theo dõi / Thành công (trước: Đã trúng 7, Trượt 17 mà danh sách trống) */
    var base=all.filter(function(c){ return pass(c,true,{nf:S.stage?1:0}) && inProv(c); }), list=base.filter(function(c){ return pass(c); });
    var html='<div class="stbar in">'+barHtml()+'</div>'+(S.err?'<div class="note err">'+esc(S.err)+'</div>':'')+(S.loading&&!S.loaded?'<div class="note">Đang đọc dữ liệu theo dõi thầu…</div>':'');
    var fac={}, dao=0, chi=0, oth=0, wk=0, t7=Date.now()-7*864e5;
    list.forEach(function(c){ fac[c.f.id]=1; dao+=qtyOf(c,"dao"); chi+=qtyOf(c,"chi"); oth+=qtyOf(c,"ghim")+qtyOf(c,"hook")+qtyOf(c,"forcep"); });
    all.forEach(function(c){ if(!inProv(c) || !pass(c,true)) return; c.revs.forEach(function(r){ var d=Date.parse(String(r.at).replace(" ","T")); if(d>t7) wk++; }); });
    /* thứ tự (rà soát 11/11/2026): số chính + nút Thêm gói ⇒ việc cần làm ngay (gói đã có kết quả, hợp đồng sắp hết hạn) ⇒ so sánh theo Sales ⇒ chi tiết */
    if(!S.stage) html+='<div class="kpis k3"><div class="kpi"><b>'+list.length+'</b><span>Gói '+({open:"đang theo dõi",won:"đã trúng",lost:"trượt / dừng",all:"(mọi trạng thái)"}[S.stf])+'</span></div>'+
      '<div class="kpi"><b>'+Object.keys(fac).length+'</b><span>Cơ sở y tế</span></div><div class="kpi"><b>'+wk+'</b><span>Lần cập nhật 7 ngày qua</span></div></div>'+
      '<button class="btn pri fuaddw" type="button" data-fu-new="'+(sel>=0?"P|"+sel:"")+'">+ Thêm gói theo dõi'+(sel>=0?' ở '+esc(NEW[sel][0]):'')+'</button>';
    if(!S.stage) html+=prioHtml();
    var withRes=all.filter(function(c){ return inProv(c) && pass(c,true) && matchRes(c); });
    if(withRes.length) html+='<h3>Đã có kết quả thầu, cần cập nhật · '+withRes.length+'</h3><div class="exp">'+withRes.slice(0,10).map(function(c){ var r=matchRes(c);
      return '<div class="it" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0"><span class="a">'+esc(c.f.name)+'</span><span class="st '+(r.mani?"ok":"bad")+'">'+(r.mani?"MANI trúng":"Hãng khác trúng")+'</span><span class="b">'+esc(c.last.pkg||c.id)+' · '+esc(MTR(c.pic))+'</span><span class="b">'+esc(resTxt(r))+'</span></div>'; }).join("")+'</div>';
    var won0=S.stage===7||S.stage===15||(!S.stage&&S.stf==="won"), lost0=S.stage===8||S.stage===18||(!S.stage&&S.stf==="lost");
    if(won0||lost0) html+=resStatHtml(list, won0);
    else if(!S.stage && S.stf==="open") html+=stepsHtml(list);
    if(!S.stage) html+=warnHtml(sel);
    if(!S.stage && !SCOPE.pic()) html+=sec("fu-score","So sánh theo Sales","",SCORE.html(PERX.span(F.pk), periodLabel()), true);
    if(S.stage && sel<0){                                                                    /* đã chọn 1 nút giai đoạn ⇒ danh sách theo tỉnh */
      var byP={}; list.forEach(function(c){ (byP[c.f.ni]=byP[c.f.ni]||[]).push(c); });
      var ps=Object.keys(byP).sort(function(a,b){ return byP[b].length-byP[a].length; }), lab=S.stage===-1?"Chưa có giai đoạn":ST[S.stage];
      html+='<h3>'+esc(lab)+' · '+list.length+' · '+ps.length+' tỉnh · <button class="lnk" type="button" data-fu-stage="0">bỏ lọc</button></h3>'+(ps.length?ps.map(function(k){
        return '<div class="fpg"><div class="fph" data-p="'+k+'" role="button" tabindex="0">'+esc(NEW[k][0])+' <b>'+byP[k].length+'</b></div>'+byP[k].slice(0,25).map(function(c){ return caseHtml(c,false); }).join("")+(byP[k].length>25?'<div class="cap">… và '+(byP[k].length-25)+' mục. Bấm tên tỉnh để xem hết.</div>':'')+'</div>'; }).join(""):'<div class="empty">Không có mục nào ở giai đoạn này trong phạm vi đang xem.</div>');
    }
    if(sel<0 && !S.stage){
      var pv={}; list.forEach(function(c){ pv[c.f.ni]=(pv[c.f.ni]||0)+1; });
      var top=Object.keys(pv).map(function(k){ return [+k,pv[k]]; }).sort(function(x,y){ return y[1]-x[1]; }), tm=top.length?top[0][1]:1;
      html+=sec("fu-prov","Tỉnh / thành",top.length+" tỉnh",(top.length?'<div class="bars">'+top.slice(0,12).map(function(o){ return '<div class="r click" data-p="'+o[0]+'" role="button" tabindex="0"><span>'+esc(NEW[o[0]][0])+'</span><span class="bar"><i style="width:'+(o[1]/tm*100)+'%;background:'+FUCOL+'"></i></span><span class="num">'+o[1]+' gói</span></div>'; }).join("")+'</div>':'<div class="empty">Chưa có gói nào trong bộ lọc. Bấm "+ Thêm gói theo dõi" hoặc tìm bệnh viện ở ô tìm kiếm để bắt đầu.</div>'), false);
      var due=list.filter(function(c){ return c.last.due && isOpen(c.stage); }).sort(function(x,y){ return String(x.last.due).localeCompare(String(y.last.due)); }).slice(0,10);
      if(due.length) html+='<h3>Ngày dự kiến sắp tới</h3><div class="exp">'+due.map(function(c){ return '<div class="it" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0"><span class="a">'+esc(c.f.name)+'</span><span class="st '+(c.last.due<NOW?"bad":"warn")+'">'+d2(c.last.due)+'</span><span class="b">'+esc(SH[c.stage])+' · '+esc(c.last.pkg||c.id)+'</span><span class="b">'+esc(MTR(c.pic))+'</span></div>'; }).join("")+'</div>';
    } else if(sel>=0){
      html+='<input class="search" id="fu-q" type="search" placeholder="Lọc theo tên cơ sở, gói, mã sản phẩm, người phụ trách…" value="'+esc(S.q)+'" aria-label="Lọc gói theo dõi">';
    }
    var feed=[]; all.forEach(function(c){ if(!inProv(c) || !pass(c,true)) return; c.revs.forEach(function(r){ feed.push([r,c]); }); });
    feed.sort(function(x,y){ return String(y[0].at).localeCompare(String(x[0].at)) || (y[0].rev-x[0].rev); });
    if(sel>=0){
      var shown=list.filter(function(c){ return SM.ok(S.q, c.f.name+" "+(c.f.alias||[]).join(" ")+" "+(NEW[c.f.ni]?NEW[c.f.ni][0]:"")+" "+c.last.pkg+" "+c.last.itemsTxt+" "+c.pic+" "+c.last.tbmt); });
      html+='<h3>'+(S.stage?esc(S.stage===-1?"Chưa có giai đoạn":ST[S.stage]):'Gói theo dõi · kế hoạch FY68')+' · '+shown.length+'</h3><div id="fu-list">'+(shown.length?shown.map(function(c){ return caseHtml(c,false); }).join(""):'<div class="empty">Không có gói phù hợp.</div>')+'</div>';
    }
    html+=sec("fu-feed","Cập nhật gần đây",feed.length?Math.min(15,feed.length)+" lần gần nhất":"",(feed.length?'<div class="feed">'+feed.slice(0,15).map(function(o){ var r=o[0], c=o[1];
      return '<div class="it" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0"><span class="a">'+esc(c.f.name)+'</span><span>'+stg({stage:r.stage})+'</span><span class="b">'+when(r.at)+' · '+esc(MTR(r.pic))+' · '+esc(r.pkg||c.id)+(r.note?' — '+esc(r.note.length>90?r.note.slice(0,88)+"…":r.note):'')+'</span></div>'; }).join("")+'</div>':'<div class="empty">Chưa có cập nhật.</div>'), false);
    SB.innerHTML=html;
    var q=document.getElementById("fu-q"); if(q) q.oninput=function(){ S.q=q.value; var pos=q.selectionStart; side(); var q2=document.getElementById("fu-q"); if(q2){ q2.focus(); try{ q2.setSelectionRange(pos,pos); }catch(_){} } };
  }

  /* ── hộp Thêm / Cập nhật gói ── */
  var DLG=document.getElementById("fudlg"), FB=document.getElementById("fu-b"), M=null;
  var CODES=window.MANI_CODES||{dao:[],chi:[]}, CDESC={};
  /* loại sản phẩm Sales Surgical phụ trách — người dùng bổ sung 05/11/2026: ghim da (Manipler), Hook = móc mở vùng bè MANI (MTH-S), Micro Forceps = kìm vi phẫu MANI
     (tên chuẩn theo hồ sơ dịch catalogue S0017 / flyer S0038 trong MMH Library; backend MMH_TenderFU v1.8) */
  var KD=[{k:"dao", n:"Dao nhãn khoa", add:"Mã dao", ph:"Mã dao, vd. MSL28SH", u:"cái", pt:/*vi*/"Dao", re:/dao/i},
          {k:"chi", n:"Chỉ khâu", add:"Mã chỉ khâu", ph:"Mã chỉ khâu, vd. 1406", u:"sợi", pt:/*vi*/"Chỉ khâu", re:/chỉ|\bchi\b/i},
          {k:"ghim", n:"Ghim da (Manipler)", add:"Mã ghim da", ph:"Mã ghim da, vd. AZ35WS", u:"cái", pt:/*vi*/"Ghim da", re:/ghim|manipler/i, c:"#0F766E"},
          {k:"hook", n:"Móc mở vùng bè", add:"Mã móc mở vùng bè", ph:"Mã móc mở vùng bè, vd. MTH-S", u:"cái", pt:"Hook", re:/hook|móc mở/i, c:"#B45309"},
          {k:"forcep", n:"Kìm vi phẫu", add:"Mã kìm vi phẫu", ph:"Mã kìm vi phẫu, vd. MSQ25A28", u:"cái", pt:"Micro Forceps", re:/forcep|kẹp vi phẫu/i, c:"#7C3AED"}];
  /* Nha khoa (30/11/2026): nhóm sản phẩm = Working Map (tên trùng DM.KN của crm-dental MMH_DentMap.gs), mã không bắt buộc — nhập SL theo nhóm */
  if(DENT) KD=[["diaburs","DIA-BURS","#2563EB",/dia|kim cương|khoan/i],["handfile","Trâm tay","#0EA5E9",/trâm tay|file/i],["jizai","JIZAI","#6366F1",/jizai/i],
    ["rotary","Trâm máy khác","#A855F7",/trâm máy|rotary/i],["obt","Dụng cụ trám bít","#06B6D4",/trám bít|lentulo|paste carrier/i],["carbide","Carbide & Surgical burs","#0891B2",/carbide|surgical/i],["suture","Chỉ khâu nha khoa","#F59E0B",/chỉ|suture/i],
    ["composite","Composite","#10B981",/composite/i],["bond","Bond","#EC4899",/bond/i],["bleach","Tẩy trắng","#F97316",/tẩy trắng|bleach/i]].map(function(x){
      return {k:x[0], n:x[1], add:x[1], ph:"Mã (nếu có), vd. "+({diaburs:"TR-13",handfile:"K-File 25",jizai:"JIZAI #1",composite:"Flow V A2"}[x[0]]||"bỏ trống = cả nhóm"), u:"SP", pt:({handfile:/*vi*/"Trâm tay",rotary:/*vi*/"Trâm máy khác",obt:/*vi*/"Dụng cụ trám bít",suture:/*vi*/"Chỉ khâu nha khoa",bleach:/*vi*/"Tẩy trắng"})[x[0]]||x[1], re:x[3], c:x[2]}; });
  var KDK={}; KD.forEach(function(x){ KDK[x.k]=x; CODES[x.k]=CODES[x.k]||[]; CODES[x.k].forEach(function(r){ CDESC[r[0]]=r[1]; }); });
  function kdOf(k){ return KDK[k]||KD[0]; }
  /* mô tả dưới ô mã: theo danh mục; loại chưa có danh mục mã (Hook) ⇒ để trống */
  function dscOf(code, kd){ var c=String(code||"").trim().toUpperCase(); return CDESC[c] || (c && CODES[kd] && CODES[kd].length ? "Mã ngoài danh mục MMH Library" : ""); }
  var PEND=null, ONL=[];
  function open(o){
    if(!auth()){ PEND=o; F.view="fu"; try{ localStorage.setItem("tm_view","fu"); }catch(_){} renderFilters(); refresh(); return; }
    var c=o.caseId ? cases().filter(function(x){ return x.id===o.caseId; })[0] : null, L=c?c.last:null;
    var f=o.f || (c?c.f:null);
    var kinds={}; ((L&&L.it)||[]).forEach(function(it){ kinds[it.kind||"dao"]=1; });
    if(!Object.keys(kinds).length && L && L.ptype) KD.forEach(function(x){ if(x.re.test(L.ptype)) kinds[x.k]=1; });
    if(!Object.keys(kinds).length) kinds[KD[0].k]=1;
    M={ c:c, f:f, newFac:null, prov:o.prov!=null?o.prov:-1, pkg:L?L.pkg:"", tbmt:L?L.tbmt:"", kinds:kinds,
        lines:((L&&L.it)||[]).map(function(it){ return {code:it.code, qty:it.qty||"", kind:it.kind||"dao"}; }),
        stage:c ? (c.stage<5 ? c.stage+1 : (c.stage>=11 && c.stage<14) ? c.stage+1 : c.stage) : (isPriv(f)?11:1), due:"", value:L&&L.value?L.value:"", note:"", err:"",
        start:L&&L.fcStart?String(L.fcStart).slice(0,7):"", dur:L&&+L.fcDur?String(L.fcDur):"12" };
    if(o.pre){ var P=o.pre; if(P.pkg && !c) M.pkg=P.pkg; if(P.tbmt) M.tbmt=P.tbmt; if(P.stage) M.stage=P.stage; if(P.due) M.due=P.due; if(P.value) M.value=String(P.value); if(P.note) M.note=P.note;
      if(P.lines && P.lines.length){ M.lines=P.lines.map(function(l){ return {code:l.code||"", qty:l.qty||"", kind:l.kind||"dao"}; }); M.kinds={}; M.lines.forEach(function(l){ M.kinds[l.kind]=1; }); } }
    if(!M.lines.length) M.lines=[{code:"",qty:"",kind:Object.keys(kinds)[0]}];
    document.getElementById("fu-t").textContent = isPriv(f) ? (c ? "Cập nhật cơ hội mua sắm (tư nhân)" : "Thêm cơ hội mua sắm · cơ sở tư nhân") : (c ? "Cập nhật thông tin · gói đang theo dõi" : "Cập nhật thông tin · bước làm việc với bệnh viện");
    draw(); DLG.hidden=false;
    var first=DLG.querySelector(c?'#fm-note':(f?'#fm-pkg':'#fm-fq')); if(first) setTimeout(function(){ first.focus(); },30);
  }
  function close(){ DLG.hidden=true; M=null; }
  function provOpts(cur){ return '<option value="">— Chọn tỉnh / thành —</option>'+NEW.map(function(p,i){ return '<option value="'+i+'"'+(+cur===i?" selected":"")+'>'+esc(p[0])+'</option>'; }).join(""); }
  function draw(){
    var c=M.c, f=M.f, L=c?c.last:null, html='<div class="fm">';
    if(f) html+='<div><label class="l">Cơ sở y tế</label><div class="fsel"><div><b>'+esc(f.name)+'</b><br><span>'+esc(NEW[f.ni][0])+(f.addr?' · '+esc(addrFmt(f.addr)):'')+'</span></div>'+(c?'':'<button class="lnk" type="button" data-fm="chg">Đổi</button>')+'</div></div>';
    else if(M.newFac) html+='<div><label class="l">Cơ sở y tế mới (chưa có trong danh mục)</label><input class="inp" id="fm-nn" placeholder="Tên đầy đủ, vd. Bệnh viện Đa khoa tỉnh …" value="'+esc(M.newFac.name)+'">'+
      '<div class="two" style="margin-top:6px"><select class="inp" id="fm-np">'+provOpts(M.newFac.ni)+'</select><input class="inp" id="fm-na" placeholder="Địa chỉ (nếu biết)" value="'+esc(M.newFac.addr)+'"></div>'+
      '<div class="hint"><button class="lnk" type="button" data-fm="pick">‹ Chọn trong danh mục</button></div></div>';
    else html+='<div class="fmq"><label class="l" for="fm-fq">Cơ sở y tế</label><input class="inp" id="fm-fq" type="search" autocomplete="off" placeholder="Gõ tên bệnh viện / trung tâm y tế, vd. mat nghe an"><div class="qsr" id="fm-fr" hidden></div>'+
      '<div class="hint">Tìm trong '+FAC.length.toLocaleString(MLC)+' cơ sở. Không thấy? Bấm dòng "Thêm cơ sở mới" ở cuối danh sách.</div></div>';
    /* 11/11/2026 (người dùng): chống nhập trùng — cơ sở đã có gói cùng loại sản phẩm đang theo dõi / cùng số TBMT ⇒ báo ngay, mời cập nhật gói có sẵn */
    var DU=!c ? dups(f) : [];
    if(DU.length) html+='<div class="fdup" id="fm-dup"><b>Cơ sở này đã có '+DU.length+' gói '+(DU.some(function(x){ return isOpen(x.stage); })?'đang theo dõi':'gần đây')+':</b>'+DU.slice(0,4).map(function(x){
        return '<div class="it"><span>'+esc(x.last.pkg||x.id)+' · <b>'+esc(SH[x.stage]||ST[x.stage]||"")+'</b> · '+esc(String(x.at).slice(8,10)+"/"+String(x.at).slice(5,7)+"/"+String(x.at).slice(0,4))+' · '+esc(MTR(x.pic||""))+'</span><button class="btn sm pri" type="button" data-fm-dup="'+esc(x.id)+'">Cập nhật gói này</button></div>'; }).join("")+
      '<label class="dupok"><input type="checkbox" id="fm-dupok"'+(M.dupOk?" checked":"")+'> Đây là gói khác, vẫn tạo gói mới</label></div>';
    var pv=isPriv(f) || (c && c.stage>=11), ZPH='\u0001ZONES\u0001';
    html+=ZPH;   /* v36: vùng trạng thái thầu + hành động Sales đặt ngay dưới cơ sở (ghép ở cuối draw) */
    /* 11/11/2026 (người dùng): số TBMT chỉ hỏi khi gói đã nộp hồ sơ (Đang dự thầu) — bắt buộc — hoặc đã có kết quả (không bắt buộc); các giai đoạn trước không hiện */
    var tbOn=!pv && TBST[M.stage];
    /* v36 (03/12/2026, người dùng): tên gói thầu + số TBMT do HỆ THỐNG lấy từ muasamcong (khớp gói) — Sales không nhập tay; chỉ cơ sở tư nhân ghi nội dung mua sắm */
    if(pv) html+='<div><label class="l" for="fm-pkg">Nội dung mua sắm <span class="opt">(không bắt buộc)</span></label><input class="inp" id="fm-pkg" placeholder="vd. Dao Slit + chỉ Nylon cho phòng mổ phaco" value="'+esc(M.pkg)+'"></div>';
    html+='<div><label class="l">Loại sản phẩm</label><div class="kd">'+KD.map(function(x){ return '<button type="button" data-kind="'+x.k+'" class="'+(M.kinds[x.k]?"on":"")+'">'+x.n+'</button>'; }).join("")+'</div></div>';
    var lockL=!pv && c && AUTOST[c.stage] && M.stage===c.stage;   /* v56: chuyển sang Duy trì ⇒ mở ô SL (nhu cầu thêm) */
    if(lockL) html+='<div class="lines"><label class="l">Sản phẩm · số lượng theo hồ sơ thầu <span class="opt">(hệ thống tự cập nhật)</span></label><div class="fzc">'+M.lines.filter(function(l){ return l.code; }).map(function(l){ return '<b>'+esc(l.code)+'</b> × '+esc(String(l.qty||"?")); }).join(' · ')+'</div></div>';
    else html+='<div class="lines"><label class="l">'+(pv?'Mã sản phẩm · số lượng ước tính':M.stage===6?'Nhu cầu thêm sau khi trúng thầu: mã sản phẩm · số lượng':'Doanh số kỳ vọng: mã sản phẩm · số lượng ước tính')+'</label>'+(pv?'':'<div class="hint" style="margin:-2px 0 6px">Đây là ước tính trước khi ra thầu. Khi gói ra thầu, hệ thống thay bằng mã và số lượng theo hồ sơ (dao, chỉ khâu… tương ứng).</div>')+M.lines.map(function(ln,i){
      var kd=M.kinds[ln.kind]?ln.kind:Object.keys(M.kinds)[0];
      return '<div class="ln"><input class="inp" data-ln="code" data-i="'+i+'" list="dl-'+kd+'" placeholder="'+esc(kdOf(kd).ph)+'" value="'+esc(ln.code)+'">'+
        '<input class="inp" data-ln="qty" data-i="'+i+'" inputmode="numeric" placeholder="SL ('+kdOf(kd).u+')" value="'+esc(ln.qty)+'">'+
        '<button class="x" type="button" data-rm="'+i+'" title="Bỏ dòng" aria-label="Bỏ dòng">×</button>'+
        '<div class="dsc">'+esc(dscOf(ln.code, kd))+'</div></div>'; }).join("")+
      '<div style="display:flex;gap:8px;flex-wrap:wrap">'+Object.keys(M.kinds).map(function(k){ return '<button class="btn sm" type="button" data-add="'+k+'">+ '+kdOf(k).add+'</button>'; }).join("")+'</div></div>';
    if(pv && M.stage<11) M.stage=11; else if(!pv && M.stage>=11) M.stage=1;
    /* v32 (01/12/2026, người dùng): Đang dự thầu · Đã trúng · Trượt do HỆ THỐNG tự cập nhật khi có TBMT / mở thầu / kết quả — Sales chỉ cập nhật các bước trước */
    function stBtn(k, lock){
      var au=lock || (!pv && AUTOST[k] && !(c && c.stage===k));
      if(k===6 && !pv && c && c.stage>=1 && c.stage<=5) return '<button type="button" data-st="6" class="auto" disabled title="Mở sau khi gói có kết quả trúng thầu"><span class="n">6</span>'+esc(ST[6])+'<span class="au">sau kết quả</span></button>';   /* v56 */
      return '<button type="button" data-st="'+k+'" class="'+(M.stage===k?"on":"")+(c&&k<c.stage&&isOpen(k)&&k!==6?" done":"")+(au?" auto":"")+'"'+(au?' disabled title="'+(lock?'Gói đang ở bước do hệ thống tự cập nhật':'Hệ thống tự cập nhật khi có thông báo mời thầu / mở thầu / kết quả')+'"':'')+'><span class="n">'+(k>10?k-10:k)+'</span>'+esc(ST[k])+(au&&!lock?'<span class="au">tự động</span>':'')+'</button>'; }
    var hz=html; html="";
    if(pv) html+='<div><label class="l">Giai đoạn · mua sắm cơ sở tư nhân'+(c?' <span style="font-weight:400;color:var(--t3)">· hiện tại: '+esc(ST[c.stage])+'</span>':'')+'</label><div class="stg">'+PRIV.map(function(k){ return stBtn(k); }).join("")+'</div></div>';
    else {
      /* v36 (03/12/2026, người dùng): 2 vùng — ① trạng thái thầu do HỆ THỐNG cập nhật (mời thầu · NPP dự · trúng / trượt) · ② hành động của Sales.
         Gói đang dự thầu / đã có kết quả ⇒ vùng ② khoá (chỉ ghi thêm tình hình). */
      var aNow=!!(c && AUTOST[c.stage]), W0=f ? warns().filter(function(w){ return w.p.h && w.p.h.f===f; }) : [];
      var ctx=W0.length ? W0.slice(0,3).map(function(w){ return (w.mani?'MANI':esc(w.brands.slice(0,2).join(", ")))+' · '+esc(itemsTxt(w.its))+' · hết hạn <b>'+d2(w.end)+'</b>'+(w.auto?' <span class="atag" title="'+esc(AUTO_TIP)+'">Tự theo dõi</span>':''); }).join('<br>') : '';
      html+='<div class="fz"><div class="fzh"><b>① Trạng thái thầu</b><span>hệ thống tự cập nhật từ mời thầu, biên bản mở thầu, kết quả</span></div>'+
        (ctx?'<div class="fzc">Hợp đồng hiện tại: '+ctx+'</div>':'')+
        '<div class="fzc">'+(M.tbmt ? 'Gói thầu: <b>'+esc(M.pkg||"")+'</b> · '+esc(M.tbmt) : 'Gói thầu mới: <i>hệ thống tự gắn tên gói và số TBMT khi muasamcong có kế hoạch / mời thầu ở bệnh viện này</i>')+'</div>'+
        '<div class="stg">'+TEND.filter(function(k){ return AUTOST[k]; }).map(function(k){ return stBtn(k); }).join("")+'</div>'+
        '</div>';
      html+='<div class="fz"><div class="fzh"><b>② Hành động của Sales</b>'+(c?'<span>bước gần nhất: '+esc(ST[c.stage])+'</span>':'')+'</div>'+
        (aNow ? '<div class="hint">Gói đang ở bước <b>'+esc(ST[c.stage])+'</b>. Hệ thống tự cập nhật trạng thái này nên không chọn lại bước. Bạn vẫn ghi thêm được tình hình ở ô bên dưới.'+(c.stage===7?' Đã trúng thầu: bấm <b>Duy trì</b> để ghi phản hồi sử dụng và nhu cầu thêm.':'')+'</div>'+(c.stage===7?'<div class="stg">'+stBtn(6)+'</div>':'')
              : '<div class="stg">'+TEND.filter(function(k){ return !AUTOST[k]; }).map(function(k){ return stBtn(k); }).join("")+'</div>')+'</div>';
    }
    html=hz.replace(ZPH, html);
    html+='<div class="two"><div><label class="l" for="fm-start">'+(pv?'Bắt đầu sử dụng (tháng)':'Hợp đồng dự kiến bắt đầu (tháng)')+'</label><input class="inp" id="fm-start" type="month" value="'+esc(M.start)+'"></div>'+
      '<div><label class="l" for="fm-dur">'+(pv?'Thời gian dùng số lượng trên (tháng)':'Hiệu lực hợp đồng (tháng)')+'</label><input class="inp" id="fm-dur" inputmode="numeric" value="'+esc(M.dur)+'"></div></div>'+
      '<div class="hint" style="margin-top:-4px">Dùng để tính <b>doanh số ước tính</b> (sheet Follow up by Account): số lượng ÷ số tháng × giá MMH bán cho nhà phân phối × số tháng nằm trong FY.</div>';
    html+='<div class="two"><div><label class="l" for="fm-due">Ngày dự kiến tiếp theo</label><input class="inp" id="fm-due" type="date" value="'+esc(M.due)+'"></div>'+
      '<div><label class="l" for="fm-val">Giá trị ước tính (VND, nếu có)</label><input class="inp" id="fm-val" inputmode="numeric" placeholder="vd. 250000000" value="'+esc(M.value)+'"></div></div>';
    html+='<div><label class="l" for="fm-note">Tình hình</label><textarea class="inp" id="fm-note" rows="4" placeholder="Đã gặp ai, kết quả, khó khăn, đối thủ, bước tiếp theo…">'+esc(M.note)+'</textarea>'+
      '<div class="hint">Lưu thành 1 lần cập nhật mới kèm thời gian. Các lần trước vẫn giữ nguyên.</div></div>';
    html+='</div><div class="ft2"><span class="er">'+esc(M.err)+'</span><button class="btn" type="button" data-fm="cancel">Hủy</button><button class="btn pri" type="button" data-fm="save">Lưu</button></div>';
    html+=KD.map(function(x){ return '<datalist id="dl-'+x.k+'">'+CODES[x.k].map(function(r){ return '<option value="'+esc(r[0])+'">'+esc(r[1])+'</option>'; }).join("")+'</datalist>'; }).join("");
    FB.innerHTML=html;
    var fq=document.getElementById("fm-fq");
    if(fq) QS.wire(fq, document.getElementById("fm-fr"), function(x){ grab(); M.f=x; draw(); var p=document.getElementById("fm-pkg"); if(p) p.focus(); },
      function(q, go){ if(go){ grab(); M.newFac={name:q, ni:M.prov>=0?M.prov:"", addr:""}; draw(); var n=document.getElementById("fm-nn"); if(n) n.focus(); return; } return '+ Thêm cơ sở mới'+(q?' "'+esc(q)+'"':'')+' (chưa có trong danh mục)'; });
  }
  /* gói có sẵn ở cùng cơ sở: cùng số TBMT, hoặc trùng loại sản phẩm mà đang theo dõi / cập nhật trong 12 tháng */
  function kindsOf(c){ var k={}; (c.last.it||[]).forEach(function(it){ k[it.kind||"dao"]=1; }); if(!Object.keys(k).length) k[KD[0].k]=1; return k; }
  function tbn(v){ return String(v||"").replace(/\s+/g,"").toUpperCase(); }
  function dups(f){
    if(!f || !M) return [];
    var tb=tbn(M.tbmt), yr=Date.now()-365*864e5;
    return byFac(f).filter(function(x){
      var ck=kindsOf(x), ov=Object.keys(M.kinds).some(function(k){ return ck[k]; });
      return (tb && tbn(x.last.tbmt)===tb) || (ov && (isOpen(x.stage) || Date.parse(String(x.at).replace(" ","T"))>yr));
    });
  }
  /* lần cập nhật giống hệt lần trước (giai đoạn, ghi chú, mã + SL) ⇒ không lưu lại (bấm Lưu 2 lần / gửi lại) */
  function sameAsLast(c, stage, note, lines){
    var L=c.last, li=(L.it||[]).map(function(x){ return x.code+"×"+(+x.qty||0); }).sort().join(","), ni=lines.map(function(x){ return x.code+"×"+x.qty; }).sort().join(",");
    return L.stage===stage && String(L.note||"").trim()===note && li===ni;
  }
  function grab(){
    if(!M) return;
    var dk=document.getElementById("fm-dupok"); if(dk) M.dupOk=dk.checked;
    var v=function(id){ var e=document.getElementById(id); return e?e.value:null; };
    if(v("fm-pkg")!=null) M.pkg=v("fm-pkg").trim(); if(v("fm-tb")!=null) M.tbmt=v("fm-tb").trim();
    if(v("fm-start")!=null) M.start=v("fm-start"); if(v("fm-dur")!=null) M.dur=v("fm-dur").replace(/[^\d]/g,"");
    if(v("fm-due")!=null) M.due=v("fm-due"); if(v("fm-val")!=null) M.value=v("fm-val").replace(/[^\d]/g,""); if(v("fm-note")!=null) M.note=v("fm-note");
    if(M.newFac){ if(v("fm-nn")!=null) M.newFac.name=v("fm-nn").trim(); if(v("fm-np")!=null) M.newFac.ni=v("fm-np"); if(v("fm-na")!=null) M.newFac.addr=v("fm-na").trim(); }
    [].forEach.call(FB.querySelectorAll("[data-ln]"),function(e){ var ln=M.lines[+e.dataset.i]; if(!ln) return; if(e.dataset.ln==="code") ln.code=e.value.trim().toUpperCase(); else ln.qty=e.value.replace(/[^\d]/g,""); });
  }
  FB.addEventListener("input",function(e){
    var t=e.target;
    if(t.id==="fm-tb"){ var b5=FB.querySelector('[data-st="5"]'); if(b5 && b5.classList.contains("auto")!==!/^IB\d{8,}/i.test(t.value.replace(/\s+/g,""))){ grab(); draw(); var tb=document.getElementById("fm-tb"); if(tb){ tb.focus(); tb.setSelectionRange(tb.value.length,tb.value.length); } return; } } if(t.dataset && t.dataset.ln==="code"){ var d=t.parentNode.querySelector(".dsc"); var k=t.value.trim().toUpperCase(); if(d) d.textContent=dscOf(k, String(t.getAttribute("list")||"").slice(3)); }
  });
  FB.addEventListener("click",function(e){
    var b=e.target.closest("button"); if(!b || !M) return;
    if(b.dataset.kind){ grab(); var k=b.dataset.kind; if(M.kinds[k] && Object.keys(M.kinds).length>1){ delete M.kinds[k]; M.lines=M.lines.filter(function(l){ return l.kind!==k; }); } else M.kinds[k]=1;
      if(!M.lines.some(function(l){ return l.kind===k; }) && M.kinds[k]) M.lines.push({code:"",qty:"",kind:k}); if(!M.lines.length) M.lines.push({code:"",qty:"",kind:Object.keys(M.kinds)[0]}); draw(); return; }
    if(b.dataset.add){ grab(); M.lines.push({code:"",qty:"",kind:b.dataset.add}); draw(); var ins=FB.querySelectorAll('[data-ln="code"]'); if(ins.length) ins[ins.length-1].focus(); return; }
    if(b.dataset.rm!=null){ grab(); M.lines.splice(+b.dataset.rm,1); if(!M.lines.length) M.lines.push({code:"",qty:"",kind:Object.keys(M.kinds)[0]}); draw(); return; }
    if(b.dataset.st){ if(b.disabled) return; grab(); M.stage=+b.dataset.st; draw(); return; }
    if(b.dataset.fmDup){ grab(); var keep={ note:M.note, due:M.due, value:M.value, tbmt:M.tbmt, lines:M.lines.filter(function(l){ return l.code; }) };
      if(!keep.lines.length) delete keep.lines; open({caseId:b.dataset.fmDup, pre:keep}); return; }
    var a=b.dataset.fm;
    if(a==="cancel") close();
    else if(a==="chg"){ grab(); M.f=null; draw(); }
    else if(a==="pick"){ grab(); M.newFac=null; draw(); }
    else if(a==="save") save();
  });
  DLG.addEventListener("click",function(e){ if(e.target===DLG) close(); });
  DLG.addEventListener("keydown",function(e){ if(e.key==="Escape"){ e.stopPropagation(); close(); } });
  function rid(){ return "fu"+Date.now().toString(36)+Math.random().toString(36).slice(2,7); }
  function save(){
    grab(); M.err="";
    var a=auth(); if(!a){ M.err="Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại."; draw(); return; }
    var f=M.f, hosp, ni, addr, fid="", ll="";
    if(f){ hosp=f.name; ni=f.ni; addr=f.addr||""; fid=/^U:/.test(f.id)?"":f.id; if(f.ll) ll=f.ll[1].toFixed(5)+","+f.ll[0].toFixed(5); }
    else if(M.newFac){ hosp=M.newFac.name; ni=M.newFac.ni===""?-1:+M.newFac.ni; addr=M.newFac.addr; if(!hosp){ M.err="Nhập tên cơ sở y tế."; draw(); return; } if(!(ni>=0)){ M.err="Chọn tỉnh / thành của cơ sở."; draw(); return; } }
    else { M.err="Chọn cơ sở y tế."; draw(); return; }
    var lines=M.lines.filter(function(l){ return l.code || (DENT && +l.qty); }).map(function(l){ var kk=M.kinds[l.kind]?l.kind:Object.keys(M.kinds)[0]; return {code:l.code || kdOf(kk).n, qty:+l.qty||0, kind:kk, name:CDESC[l.code]||""}; });
    if(!lines.length){ M.err="Chọn ít nhất 1 mã sản phẩm và số lượng ước tính."; draw(); return; }
    if(lines.some(function(l){ return !l.qty; })){ M.err="Nhập số lượng ước tính cho mọi mã."; draw(); return; }
    var pvS=M.stage>=11, ptype=KD.filter(function(x){ return M.kinds[x.k]; }).map(function(x){ return x.pt; }).join(" + ");
    if(false && !pvS && M.stage===5 && !M.tbmt){ M.err="Gói đã nộp hồ sơ (Đang dự thầu): nhập số TBMT."; draw(); var tbi=document.getElementById("fm-tb"); if(tbi) tbi.focus(); return; }
    if(!M.c && f && dups(f).length && !M.dupOk){ M.err="Cơ sở này đã có gói đang theo dõi: bấm \"Cập nhật gói này\", hoặc đánh dấu \"Đây là gói khác\" nếu đúng là gói mới."; draw(); var dp=document.getElementById("fm-dup"); if(dp) dp.scrollIntoView({block:"center"}); return; }
    if(M.c && sameAsLast(M.c, M.stage, M.note.trim(), lines)){ M.err="Nội dung giống hệt lần cập nhật trước ("+String(M.c.at).slice(0,16)+"), không cần lưu lại. Hãy sửa ghi chú / giai đoạn nếu có thay đổi."; draw(); return; }
    if(!M.c && !M.pkg) M.pkg=(pvS?"Mua sắm ":"Gói ")+ptype.toLowerCase()+" "+(M.start?M.start.slice(0,4):new Date().getFullYear());
    var r=rid(), now=new Date(), at=now.getFullYear()+"-"+String(now.getMonth()+1).padStart(2,"0")+"-"+String(now.getDate()).padStart(2,"0")+" "+String(now.getHours()).padStart(2,"0")+":"+String(now.getMinutes()).padStart(2,"0")+":"+String(now.getSeconds()).padStart(2,"0");
    var cid=M.c?M.c.id:"tmp-"+r, rev=M.c?M.c.revs.length+1:1, qty=lines.reduce(function(s2,l){ return s2+l.qty; },0);
    var body={ action:"fuSave", rid:r, "case":M.c?M.c.id:"", fid:fid, hosp:hosp, prov:NEW[ni][0], addr:addr, own:SCOPE.ownerOf(ni, (f&&f.oi) || ((provOf(NEW[ni][0], addr)||{}).o) || "", lines.map(function(l){ return l.kind; }), hosp), pkg:M.pkg, tbmt:M.tbmt, ptype:ptype, items:lines,
               value:M.value||"", stage:M.stage, due:M.due, note:M.note.trim(), ll:ll, src:"Tender Map", start:M.start||"", dur:M.dur||"", force:(!M.c && M.dupOk)?1:"" };
    var row=[at, cid, rev, a.user.pic, "", fid, hosp, NEW[ni][0], addr, M.pkg, M.tbmt, ptype, lines.map(function(l){ return l.code+" × "+l.qty; }).join("; "), qty, +M.value||0, M.stage, ST[M.stage], M.due, M.note.trim(), JSON.stringify(lines), r, "Tender Map", ll];
    OB.push({rid:r, body:body, row:row, tmp:M.c?"":cid, tries:0, err:""}); obSave();
    var fx=f || null; close(); inval();
    if(!fx){ var cs=cases().filter(function(x){ return x.id===cid; })[0]; fx=cs?cs.f:null; }
    computeStats();
    if(fx) selectHosp(hospOf(fx)); else refresh();
    obRun();
  }

  /* ═════ v93 (28/12/2026, người dùng: Sales nhận email KHLCNT / mời thầu ⇒ cập nhật Có thể tham dự · Không tham dự + nguyên nhân ngắn, link email mở Tender Map trong Tender Result) ═════
     Hộp #jndlg: 2 nút + nguyên nhân bấm chọn + ghi chú 1 dòng, KHÔNG cần mã sản phẩm. Lưu qua hàng đợi OB như form đầy đủ (máy chủ: fuSave ▸ join, why, jno, jk — crm-surgical MMH_TenderFU v1.16,
     crm-dental MMH_DentMap v1.2). Gói nào: cùng số TBMT / KHLCNT ⇒ ghi tiếp; bệnh viện đang có gói mở cùng nhóm hàng, chưa gắn số ⇒ dùng gói đó; còn lại ⇒ gói mới. Chữ lưu luôn là tiếng Việt. */
  var JV={ yes:/*vi*/"Có thể tham dự", no:/*vi*/"Không tham dự" }, JL={ yes:"Có thể tham dự", no:"Không tham dự" }, JOTHER=/*vi*/"Khác", J=null, JPEND=null, JD=document.getElementById("jndlg"), JB=document.getElementById("jn-b"),
      JW={ no:[/*vi*/"Giá kế hoạch thấp", /*vi*/"Cấu hình mở", /*vi*/"NPP không tham dự", /*vi*/"Cấu hình không phù hợp", JOTHER], yes:[/*vi*/"Cấu hình phù hợp", /*vi*/"Cấu hình mở", /*vi*/"Giá kế hoạch phù hợp", /*vi*/"NPP sẽ tham dự"] },
      JG=DENT ? { "NK-MUI-KHOAN":"diaburs", "NK-TRAM-TAY":"handfile", "NK-TRAM-MAY":"rotary", "NK-TRAM-BIT":"obt", "NK-CHI":"suture", "NK-COMPOSITE":"composite", "NK-KEO-DAN":"bond", "NK-TAY-TRANG":"bleach" }
              : { "MK-DAO":"dao", "MK-CHI":"chi", "NG-MANIPLER":"ghim", "MK-KEP":"forcep", "MK-MOC-BE":"hook" };
  function jNo(v){ return String(v||"").replace(/\s+/g,"").toUpperCase().replace(/-\d{1,2}$/,""); }
  function jWhy(w){ return String(w||"").split(", ").map(function(x){ return MTR(x); }).join(", "); }
  function joinTx(L){
    if(L.join===JV.yes) return ' <span class="jnp y">'+esc(JL.yes)+(L.why?': '+esc(jWhy(L.why)):'')+'</span>';
    return +L.stage===10 && L.why ? ' <span class="jnp n">'+esc(jWhy(L.why))+'</span>' : ''; }
  function jKinds(c){
    var k={}; ((c.last&&c.last.it)||[]).forEach(function(x){ k[x.kind||"dao"]=1; });
    if(!Object.keys(k).length) String((c.last&&c.last.jk)||"").split(",").forEach(function(x){ if(KDK[x]) k[x]=1; });
    if(!Object.keys(k).length && c.last && c.last.ptype) KD.forEach(function(x){ if(x.re.test(c.last.ptype)) k[x.k]=1; });
    return k; }
  /* gói đang theo dõi của đúng số này (để hiện trạng thái ở thẻ gói thầu) */
  function joinOf(f, nos){ nos=[].concat(nos).map(jNo).filter(Boolean); return f ? byFac(f).filter(function(c){ return nos.indexOf(jNo(c.last.jno))>=0 || nos.indexOf(jNo(c.last.tbmt))>=0; })[0]||null : null; }
  function jCase(f, no, ks, yes){
    var a=joinOf(f, no); if(a) return a;
    var old=Date.now()-240*864e5, over=function(c){ var ck=Object.keys(jKinds(c)); return yes ? (!ck.length || ck.some(function(k){ return ks[k]; })) : (ck.length>0 && ck.every(function(k){ return ks[k]; })); };
    return byFac(f).filter(function(c){ var j=jNo(c.last.jno);
      if(jNo(c.last.tbmt) || !over(c)) return false;
      if(/^PL/.test(j) && /^IB/.test(no) && (c.stage===10 || (c.stage>=1 && c.stage<=4))) return Date.parse(String(c.at).replace(" ","T"))>old;      /* đã đánh giá lúc ra kế hoạch, nay có mời thầu */
      return !j && c.stage>=1 && c.stage<=4; })[0]||null;
  }
  function join(o){
    if(!auth()){ JPEND=o; F.view="fu"; renderFilters(); refresh(); return; }
    J={ o:o, f:o.f, no:jNo(o.no), v:"", why:{}, ks:{}, st:0, note:"", err:"", wait:!S.loaded };
    (o.kinds||[]).forEach(function(k){ k=JG[k]||k; if(KDK[k]) J.ks[k]=1; });
    jInit(); jDraw(); JD.hidden=false; var b=JD.querySelector("[data-jv]"); if(b) setTimeout(function(){ b.focus(); }, 30);
    if(J.wait){ var j0=J; (S.loading ? new Promise(function(r){ var n=0, t=setInterval(function(){ if(!S.loading || ++n>100){ clearInterval(t); r(); } }, 200); }) : load()).then(function(){ if(J!==j0) return; J.wait=false; if(!S.loaded) J.err=S.err||"Không đọc được dữ liệu theo dõi thầu."; jInit(); jDraw(); }); }
  }
  function jInit(){ var c=joinOf(J.f, J.no); J.c=c;
    if(!Object.keys(J.ks).length && c) J.ks=jKinds(c);
    if(c && !J.v && !J.touched){ if(c.stage===10) J.v="no"; else if(c.last.join===JV.yes) J.v="yes";
      if(J.v) String(c.last.why||"").split(", ").forEach(function(w){ if(JW[J.v].indexOf(w)>=0) J.why[w]=1; else if(w && J.v==="no"){ J.why[JOTHER]=1; J.note=w; } }); } }
  function jClose(){ JD.hidden=true; J=null; }
  function jChip(at, v, on, tx){ return '<button type="button" '+at+'="'+esc(v)+'" class="'+(on?"on":"")+'" aria-pressed="'+!!on+'">'+esc(tx)+'</button>'; }
  function jDraw(){
    var o=J.o, f=J.f, c=J.c, ib=/^IB/.test(J.no), done=c && c.stage>=6 && c.stage<=8, cp=c&&(c.last.join||c.stage===10) ? c : null, pc=J.v && !J.wait ? jCase(f, J.no, J.ks, J.v==="yes") : null;
    var h='<div class="fm jn"><div class="fsel"><div><b>'+esc(f.name)+'</b><br><span>'+esc([(NEW[f.ni]||[])[0], ib?"Đang mời thầu":"Kế hoạch lựa chọn nhà thầu", J.no, o.close?"đóng thầu "+d2(o.close):""].filter(Boolean).join(" · "))+'</span>'+(o.pkg?'<br><span class="jnk">'+esc(o.pkg)+'</span>':'')+'</div></div>';
    if(cp) h+='<div class="hint jnl">Lần cập nhật gần nhất: <b>'+esc(cp.stage===10?JL.no:JL.yes)+'</b>'+(cp.last.why?', '+esc(jWhy(cp.last.why)):'')+' ('+esc(MTR(cp.pic||""))+', '+when(cp.at).slice(0,10)+')</div>';
    if(done) h+='<div class="jnw">Gói này đã có kết quả: '+esc(ST[c.stage])+'. Không cập nhật tham dự nữa.</div>';
    else {
      h+='<div class="jn2" role="group" aria-label="Tham dự gói thầu">'+["yes","no"].map(function(k){ return '<button type="button" data-jv="'+k+'" class="'+k+(J.v===k?" on":"")+'" aria-pressed="'+(J.v===k)+'">'+esc(JL[k])+'</button>'; }).join("")+'</div>';
      if(J.v){
        h+='<div><label class="l">'+(J.v==="no"?'Nguyên nhân <span class="req">*</span>':'Lý do <span class="opt">(không bắt buộc)</span>')+'</label><div class="kd">'+JW[J.v].map(function(w){ return jChip("data-jw", w, J.why[w], MTR(w)); }).join("")+'</div></div>';
        h+='<div><label class="l" for="jn-note">Ghi chú ngắn <span class="opt">(không bắt buộc)</span></label><input class="inp" id="jn-note" maxlength="300" autocomplete="off" placeholder="vd. chờ nhà phân phối báo giá" value="'+esc(J.note)+'"></div>';
        if(J.v==="yes" && !ib && !(pc && pc.stage>=1 && pc.stage<=4)) h+='<div><label class="l">Bước làm việc với bệnh viện</label><div class="kd">'+[1,2,3,4].map(function(k){ return jChip("data-js", k, (J.st||1)===k, SH[k]); }).join("")+'</div></div>';
      }
      h+='<div><label class="l">Nhóm sản phẩm trong gói</label><div class="kd">'+KD.map(function(x){ return jChip("data-jk", x.k, J.ks[x.k], x.n); }).join("")+'</div></div>';
      if(J.v==="no") h+='<div class="hint">Doanh số dự kiến của bệnh viện này với nhóm sản phẩm đã chọn sẽ không được tính trong kỳ thầu này.</div>';
    }
    h+='</div><div class="ft2"><span class="er" role="alert">'+esc(J.err)+'</span><button class="btn" type="button" data-jf="x">'+(done?'Đóng':'Hủy')+'</button>'+(done?'':'<button class="btn pri" type="button" data-jf="save"'+(J.v&&!J.wait?'':' disabled')+'>'+(J.wait?'Đang đọc dữ liệu…':'Lưu')+'</button>')+'</div>';
    JB.innerHTML=h;
  }
  JD.addEventListener("click", function(e){
    if(e.target===JD){ return; }
    var b=e.target.closest("button"); if(!b) return; if(!J){ if(b.dataset.jf==="x"){ e.stopPropagation(); jClose(); } return; } e.stopPropagation(); var D=b.dataset, n=document.getElementById("jn-note"); if(n) J.note=n.value; J.err="";
    if(D.jf==="x"){ jClose(); return; } if(D.jf==="save"){ jSave(); return; }
    J.touched=1;
    if(D.jv){ if(J.v!==D.jv) J.why={}; J.v=D.jv; } else if(D.jw){ if(J.why[D.jw]) delete J.why[D.jw]; else J.why[D.jw]=1; }
    else if(D.jk){ if(J.ks[D.jk]) delete J.ks[D.jk]; else J.ks[D.jk]=1; } else if(D.js) J.st=+D.js;
    var at=["jv","jw","jk","js"].filter(function(k){ return D[k]; })[0], vl=at&&D[at]; jDraw();
    if(at){ var q=[].slice.call(JB.querySelectorAll("[data-"+at+"]")).filter(function(x){ return x.dataset[at]===vl; })[0]; if(q) q.focus(); }
    if(D.jw===JOTHER && J.why[JOTHER]){ var i2=document.getElementById("jn-note"); if(i2) i2.focus(); }
  });
  JD.addEventListener("keydown", function(e){ if(e.key==="Escape"){ e.stopPropagation(); jClose(); } else if(e.key==="Enter" && e.target.id==="jn-note"){ e.preventDefault(); J.note=e.target.value; J.err=""; jSave(); } });
  function jSave(){
    var a=auth(), f=J.f, o=J.o, yes=J.v==="yes", ib=/^IB/.test(J.no), ks=KD.filter(function(x){ return J.ks[x.k]; }), note=J.note.trim(), W=JW[J.v].filter(function(w){ return J.why[w]; });
    if(!a){ J.err="Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại."; jDraw(); return; }
    if(!yes && !W.length){ J.err="Chọn ít nhất 1 nguyên nhân."; jDraw(); return; }
    if(!yes && J.why[JOTHER] && !note){ J.err="Ghi ngắn gọn nguyên nhân khác vào ô ghi chú."; jDraw(); var n=document.getElementById("jn-note"); if(n) n.focus(); return; }
    if(!ks.length){ J.err="Chọn nhóm sản phẩm trong gói."; jDraw(); return; }
    var why=W.map(function(w){ return w===JOTHER ? note.slice(0,120) : w; }).join(", "); if(!yes && J.why[JOTHER]) note="";
    var c=jCase(f, J.no, J.ks, yes), L=c?c.last:null, r=rid(), now=new Date(), z=function(x){ return String(x).padStart(2,"0"); }, at=now.getFullYear()+"-"+z(now.getMonth()+1)+"-"+z(now.getDate())+" "+z(now.getHours())+":"+z(now.getMinutes())+":"+z(now.getSeconds());
    var ni=f.ni, st=yes ? (ib ? 5 : c && c.stage>=1 && c.stage<=4 ? c.stage : J.st||1) : 10, cid=c?c.id:"tmp-"+r, addr=f.addr||"", ll=f.ll?f.ll[1].toFixed(5)+","+f.ll[0].toFixed(5):"", jk=ks.map(function(x){ return x.k; }),
        ptype=ks.map(function(x){ return x.pt; }).join(" + "), pkg=(L&&!ib&&L.pkg)||o.pkg||(L&&L.pkg)||"", tb=ib?J.no:(L?L.tbmt||"":""), fid=/^U:/.test(f.id)?"":f.id, own=SCOPE.ownerOf(ni, f.oi||((provOf(NEW[ni][0], addr)||{}).o)||"", jk, f.name), due=ib&&o.close?o.close:"";
    var body={ action:"fuSave", rid:r, "case":c?c.id:"", join:J.v, why:why, jno:J.no, jk:jk.join(","), fid:fid, hosp:L?L.hosp:f.name, prov:NEW[ni][0], addr:addr, own:own, ll:ll, pkg:pkg, tbmt:tb, ptype:ptype, items:[], stage:st, due:due, note:note, src:"Tender Map" };
    var R=Object.assign({}, L||{}, { at:at, id:cid, rev:L?L.rev+1:1, pic:a.user.pic, mail:"", fid:(L&&L.fid)||fid, hosp:body.hosp, prov:body.prov, addr:(L&&L.addr)||addr, pkg:pkg, tbmt:tb, ptype:(L&&L.ptype)||ptype, stage:st, stageName:"", due:(L&&L.due)||due,
      note:[note, L&&L.note].filter(Boolean).join(" | "), items:(L&&L.items)||"[]", rid:r, src:"Tender Map", ll:(L&&L.ll)||ll, own:(L&&L.own)||own, join:JV[J.v], why:why, jno:J.no, jk:jk.join(",") });
    OB.push({ rid:r, body:body, row:COLS.map(function(k){ return R[k]==null?"":R[k]; }), tmp:c?"":cid, tries:0, err:"" }); obSave();
    var lab=JL[J.v]; jClose(); inval(); computeStats(); selectHosp(hospOf(f)); toast("Đã ghi: "+lab+". "+f.name); obRun();
  }
  /* mở từ link email (Tender Result ▸ postMessage {tm:'join'}) hoặc nút ở thẻ gói thầu */
  /* tin thầu để trống tỉnh ⇒ tỉnh ghi trong tên chủ đầu tư, không có ⇒ tìm tên trên cả nước, chỉ nhận khi đúng 1 cơ sở */
  function facAny(hosp){ var h=hkey(hosp), a=nk(hosp), w=" "+nw(hosp)+" ", L=[], p=-1, t=null;
    Object.keys(FBYP).forEach(function(i){ (FBYP[i]||[]).forEach(function(x){ if(hkey(x.name)===h || nk(x.name)===a || (x.alias||[]).some(function(y){ return nk(y)===a; })) L.push(x); }); });
    /* tên không có địa danh (Bệnh viện Mắt, Bệnh viện Phục hồi chức năng…) ở tỉnh nào cũng có ⇒ không đoán */
    if(L.length===1 && nw(hosp).replace(/\b(benh vien|trung tam|vien|y te|da khoa|chuyen khoa|mat|rang ham mat|da lieu|noi tiet|ung buou|tam than|lao|phoi|benh|va|san|nhi|phu san|tim mach|truyen nhiem|nhiet doi|y hoc co truyen|y duoc|phuc hoi chuc nang|lao khoa|tinh|khu vuc|huyen|thanh pho|so)\b/g,"").trim()) return L[0];
    NEW.forEach(function(x){ [x[0]].concat(x[2]).forEach(function(n){ var k=nw(n), j=w.lastIndexOf(" "+k+" "); if(j>p){ p=j; t=n; } }); });
    return t ? facOfRow({ hosp:hosp, prov:t, addr:"", fid:"", own:"", ll:"" }) : null; }
  /* không xác định được nơi (tin để trống tỉnh) ⇒ hỏi tỉnh ngay trong hộp */
  function jAsk(q){ if(!auth()){ JPEND=q; F.view="fu"; renderFilters(); refresh(); return; } J=null;
    JB.innerHTML='<div class="fm jn"><div class="fsel"><div><b>'+esc(q.hosp||"")+'</b><br><span>'+esc(jNo(q.no))+'</span>'+(q.pkg?'<br><span class="jnk">'+esc(q.pkg)+'</span>':'')+'</div></div>'+
      '<div><label class="l" for="jn-pv">Bệnh viện thuộc tỉnh nào? <span class="opt">Tin thầu không ghi tỉnh</span></label><select class="inp" id="jn-pv"><option value="">Chọn tỉnh, thành phố</option>'+
      NEW.map(function(x){ return x[0]; }).sort(function(a,b){ return a.localeCompare(b,"vi"); }).map(function(n){ return '<option value="'+esc(n)+'">'+esc(n)+'</option>'; }).join("")+'</select></div></div>'+
      '<div class="ft2"><span class="er"></span><button class="btn" type="button" data-jf="x">Hủy</button></div>';
    JD.hidden=false; var s=document.getElementById("jn-pv"); setTimeout(function(){ s.focus(); }, 30);
    s.addEventListener("change", function(){ var f=s.value && facOfRow({ hosp:q.hosp, prov:s.value, addr:"", fid:"", own:"", ll:"" }); if(!f) return; jClose(); joinByName(Object.assign({}, q, { f:f, prov:s.value })); }); }
  function joinByName(q){ var f=q.f||facOfRow({ hosp:q.hosp, prov:q.prov, addr:"", fid:"", own:"", ll:"" })||facAny(q.hosp);
    if(!f){ jAsk(q); return; }
    selectHosp(hospOf(f)); join(Object.assign({}, q, { f:f })); }
  /* dòng trạng thái ở thẻ gói thầu (kế hoạch, đang mời thầu) */
  var JE={};
  function joinRow(f, e){
    if(!auth() || !f || !/^(IB|PL)\d/.test(e.b)) return "";
    var c=joinOf(f, [e.b, e.kh&&e.kh.no]), on=(e.stage==="kh"||e.stage==="tb") && !(e.tb&&e.tb.close&&e.tb.close<today0()), j=c && (c.last.join===JV.yes || c.stage===10);
    if(!on && !j) return ""; JE[e.b]={ f:f, e:e };
    return '<div class="jnr"><span>'+(j ? 'Sales: '+(c.stage===10?'<span class="sgt s10">'+esc(JL.no)+'</span>':'')+joinTx(c.last)+' <span class="cap">'+esc(MTR(c.pic||""))+', '+when(c.at).slice(0,10)+'</span>' : '<span class="cap">Sales chưa cập nhật tham dự</span>')+'</span>'+
      (on?'<button type="button" class="btn sm'+(j?'':' pri')+'" data-jn="'+esc(e.b)+'">Cập nhật tham dự</button>':'')+'</div>'; }
  /* tab Tiến trình: lần cập nhật tham dự mới nhất của bệnh viện × nhóm sản phẩm */
  function joinLine(f, k){ if(!auth() || !f) return "";
    var c=byFac(f).filter(function(x){ return (x.last.join===JV.yes || x.stage===10) && jKinds(x)[k]; })[0]; if(!c) return "";
    return '<div class="v56ex jnx"><span>Đánh giá tham dự</span> '+(c.stage===10?'<span class="sgt s10">'+esc(JL.no)+'</span>':'')+joinTx(c.last)+' <span class="cap">'+esc([jNo(c.last.jno)||jNo(c.last.tbmt), MTR(c.pic||""), when(c.at).slice(0,10)].filter(Boolean).join(" · "))+'</span></div>'; }
  function today0(){ var d=new Date(); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); }
  document.addEventListener("click", function(ev){ var b=ev.target.closest && ev.target.closest("[data-jn]"); if(!b) return; ev.preventDefault(); ev.stopPropagation(); var x=JE[b.dataset.jn]; if(!x) return;
    var ks=[], add=function(t){ var k=MSCX.gKey(t); if(k && ks.indexOf(k)<0) ks.push(k); }; (x.e.lines||[]).forEach(function(l){ add(l.g+" "+(l.it||"")); });
    join({ f:x.f, no:x.e.b, kinds:ks, pkg:x.e.name||"", close:x.e.tb&&x.e.tb.close||"" }); }, true);

  /* ── hàng đợi ghi ── */
  function obSave(){ try{ localStorage.setItem(LS_OB, JSON.stringify(OB)); }catch(_){} obChip(); }
  function obChip(){
    var b=document.getElementById("obx"); if(!b) return;
    var err=OB.filter(function(o){ return o.err; }).length, n=OB.length;
    if(!n){ b.hidden=true; obPanel(false); return; }
    b.hidden=false; b.className="obx"+(err?" err":"");
    b.textContent = err ? err+" cập nhật chưa lưu được. Bấm để xử lý" : "Đang lưu "+n+" cập nhật…";
    b.onclick=function(e){ e.stopPropagation(); if(err) obPanel(true); };
  }
  /* bảng xử lý cập nhật lỗi (thay hộp confirm của trình duyệt — app cài / điện thoại hay chặn hộp này) */
  function obPanel(show){
    var P=document.getElementById("obp"); if(P) P.remove(); if(!show) return;
    var o=OB.filter(function(x){ return x.err; })[0]; if(!o) return;
    P=document.createElement("div"); P.id="obp"; P.className="obp"; P.setAttribute("role","dialog"); P.setAttribute("aria-label","Cập nhật chưa lưu được");
    P.innerHTML='<b>'+esc(o.body.hosp||"")+'</b><p>'+esc(o.err)+'</p><div class="obb">'+
      (o.dup ? '<button class="btn pri" type="button" data-ob="merge">Gộp vào gói có sẵn</button><button class="btn" type="button" data-ob="force">Vẫn tạo gói mới</button>'
             : '<button class="btn pri" type="button" data-ob="retry">Thử lại</button>')+
      '<button class="btn" type="button" data-ob="drop">Bỏ cập nhật này</button><button class="btn" type="button" data-ob="x">Đóng</button></div>';
    document.body.appendChild(P);
    P.addEventListener("click",function(e){
      var k=e.target.closest("[data-ob]"); if(!k) return; e.stopPropagation(); var a=k.dataset.ob;
      if(a==="merge"){ var old=o.tmp; o.body["case"]=o.dup; o.row[1]=o.dup; o.tmp=""; OB.forEach(function(x){ if(old && x.body["case"]===old){ x.body["case"]=o.dup; x.row[1]=o.dup; } }); o.dup=""; o.err=""; o.tries=0; }
      else if(a==="force"){ o.body.force=1; o.dup=""; o.err=""; o.tries=0; }
      else if(a==="retry"){ OB.forEach(function(x){ if(!x.dup){ x.err=""; x.tries=0; } }); }
      else if(a==="drop"){ OB=OB.filter(function(x){ return x!==o; }); }
      P.remove(); obSave(); inval(); refresh(); if(a!=="x" && a!=="drop") obRun();
    });
  }
  document.addEventListener("click",function(e){ var P=document.getElementById("obp"); if(P && !P.contains(e.target)) P.remove(); });
  function post(body){
    return fetch(CRM_SURG,{ method:"POST", body:JSON.stringify(body), headers:{"Content-Type":"text/plain;charset=utf-8"}, redirect:"follow", credentials:"omit" })
      .then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .catch(function(e){
        var url=CRM_SURG+"?"+qs(Object.assign({}, body, {items:JSON.stringify(body.items)}));
        if(url.length<7500) return jsonp(url, 40000);
        throw e;
      });
  }
  function obRun(){
    if(obBusy || !OB.length) return;
    var o=null;
    for(var i=0;i<OB.length;i++){ var x=OB[i], cs=x.body["case"]; if(x.err) continue;
      if(/^tmp-/.test(cs) && OB.some(function(y){ return y!==x && y.tmp===cs; })) continue;   // chờ dòng tạo gói được lưu trước
      o=x; break; }
    if(!o) return;
    var t=tk(); if(!t){ o.err="Cần đăng nhập lại để lưu."; obSave(); inval(); refresh(); return; }
    obBusy=true;
    var body=Object.assign({}, o.body, {tk:t});
    if(/^tmp-/.test(body["case"])){ body["case"]=""; }
    post(body).then(function(d){
      obBusy=false;
      if(d && d.ok && d.rec){
        S.rows.push(d.rec); OB=OB.filter(function(x){ return x!==o; });
        if(o.tmp){ OB.forEach(function(x){ if(x.body["case"]===o.tmp){ x.body["case"]=d.rec[1]; x.row[1]=d.rec[1]; } }); }
        try{ localStorage.setItem(LS_DATA, JSON.stringify({rows:S.rows, at:S.at, me:S.me})); }catch(_){}
        obSave(); inval(); refresh(); obRun(); if(typeof FA!=="undefined") setTimeout(FA.load, 400); return;
      }
      if(d && d.code==="AUTH"){ o.err=d.error||"Phiên đăng nhập hết hạn."; authFail(o.err); }
      else { o.err=(d&&d.error)||"Máy chủ chưa nhận cập nhật."; o.dup = d && d.code==="DUP" && d["case"] ? d["case"] : ""; }
      obSave(); inval(); refresh();
    },function(e){
      obBusy=false; o.tries++;
      if(o.tries>=6){ o.err="Mạng / máy chủ không phản hồi ("+e.message+")."; obSave(); inval(); refresh(); return; }
      clearTimeout(obTimer); obTimer=setTimeout(obRun, Math.min(60000, 3000*Math.pow(2,o.tries)));
    });
  }
  /* nút bấm trong bảng bên (data-fu-*, data-lg) */
  SB.addEventListener("click",function(e){
    var b=e.target.closest("[data-lg],[data-fu-up],[data-fu-new],[data-fu-stage],[data-fu-res],[data-fu-warn],[data-fu-wall],[data-fu-prall],[data-fh]"); if(!b) return;
    if(b.dataset.fuPrall){ S.prAll=1; side(); return; }
    e.stopPropagation();
    if(b.dataset.lg){ var k=b.dataset.lg; if(k==="open"){ lg.open=true; side(); var ie=document.getElementById("lg-email"); if(ie) ie.focus(); return; } lgAct(k, b); return; }
    if(b.dataset.fuUp){ open({caseId:b.dataset.fuUp}); return; }
    if(b.dataset.fuWarn!=null){ var w0=WL[+b.dataset.fuWarn]; if(w0) open({f:w0.p.h.f, pre:rePre(w0)}); return; }
    if(b.dataset.fuWall){ S.wAll=true; side(); return; }
    if(b.dataset.fuRes){ var cr=cases().filter(function(x){ return x.id===b.dataset.fuRes; })[0], rr=cr&&matchRes(cr);
      if(rr) open({caseId:cr.id, pre:{ stage:rr.mani?7:8, tbmt:cr.last.tbmt||(rr.p.tbmtRaw[0]||""), note:"Kết quả: "+resTxt(rr)+". "+rr.its.slice(0,6).map(function(it){ return brandOf(it)+" "+it.code+" × "+nfmt(it.qty)+(it.price?" ("+nfmt(it.price)+" đ)":""); }).join("; ") }}); return; }
    if(b.dataset.fuNew!=null){ var v=b.dataset.fuNew; if(/^P\|/.test(v)) open({prov:+v.slice(2)}); else if(v && HK[v]) open({f:HK[v].f}); else open({}); return; }
    if(b.dataset.fuStage!=null){ var s2=+b.dataset.fuStage; S.stage = S.stage===s2 ? 0 : s2; if(s2 && S.stf!=="all" && !pass({stage:s2,pic:""},true)) S.stf="all"; filters(); refresh(); return; }
    if(b.dataset.fh && HK[b.dataset.fh]) selectHosp(HK[b.dataset.fh]);
  }, true);
  /* form đăng nhập (bảng bên + màn hình đầu): Enter / nút Đăng nhập = submit của form ⇒ trình duyệt nhận ra để lưu mật khẩu */
  document.addEventListener("submit",function(e){ var f=e.target.closest && e.target.closest("form[data-lgf]"); if(!f) return; e.preventDefault(); lgAct(f.dataset.lgf); });
  window.addEventListener("online", obRun);
  setTimeout(obRun, 1500);
  setInterval(function(){ if(F.view==="fu" && auth() && !S.loading && document.visibilityState==="visible") load(); }, 5*60000);
  function ensure(){ if(auth() && !S.loaded && !S.loading) load(); }
  function lgAct(k, b){
    if(k==="pw") lgPw(); else if(k==="send") lgSend(); else if(k==="resend") lgSend(true); else if(k==="verify") lgVerify();
    else if(k==="back"){ lg.step="pw"; lg.err=""; lgUi(); var ie=document.getElementById("lg-email"); if(ie) ie.focus(); }
    else if(k==="eye"){ var pi=document.getElementById("lg-pw"); if(pi){ pi.type = pi.type==="password" ? "text" : "password"; if(b) b.classList.toggle("on", pi.type==="text"); pi.focus(); } }
  }
  setTimeout(renew, 4000); setInterval(renew, 6*3600*1000);
  return { ST:ST, SC:SC, sum:sum, tk:tk, toast:toast, hub:hub, loginHtml:loginHtml, lgAct:lgAct, lgStep:function(){ return lg.step; }, autoLogin:autoLogin, pwd:function(){ return PWD; }, renew:renew, onLogin:function(fn){ ONL.push(fn); }, isPriv:isPriv, mine:mine, pcol:pcol, warns:warns, warnCount:warnCount, ensure:ensure, load:load, filters:filters, stats:stats, col:col, legend:legend, tipP:tipP, tipH:tipH, side:side, hospHtml:hospHtml,
           byFac:byFac, open:open, join:join, joinByName:joinByName, joinRow:joinRow, joinLine:joinLine, KD:function(){ return KD; }, SH:SH, isOpen:isOpen, inval:inval, cases:cases, items:items, plans:plans, bar:bar, auth:auth, color:FUCOL, _S:S, _OB:function(){ return OB; },
           fac:facOfRow, resTxt:resTxt, covData:covData, picStats:picStats,
           results:function(){ return cases().filter(function(c){ return c.f && SCOPE.inProv(c.f.ni, c.f.oi, c.f.name) && matchRes(c); }).map(function(c){ return {c:c, r:matchRes(c)}; }); },
           feed:function(d){ var t0=Date.now()-d*864e5, out=[]; cases().forEach(function(c){ if(!c.f || !SCOPE.inProv(c.f.ni, c.f.oi, c.f.name)) return; c.revs.forEach(function(r){ var x=Date.parse(String(r.at).replace(" ","T")); if(x>t0) out.push([r,c]); }); });
             return out.sort(function(a,b){ return String(b[0].at).localeCompare(String(a[0].at)); }); } };
})();

/* ═════════ DOANH SỐ ƯỚC TÍNH (09/11/2026) — sheet "Follow up by Account" của CRM Surgical (backend MMH_FcAccount.gs) ═════════
   Mỗi dòng = 1 mã SP ở 1 cơ sở: ① Existing (gói MANI đang chạy) · ② Duy trì (gói kế tiếp) · ③ Mở mới (hãng khác đang giữ) · Đang dự thầu · Tư nhân.
   Doanh số FY = SL ÷ hiệu lực × giá MANI → NPP theo mã × số tháng nằm trong FY (máy chủ tính, app cộng theo phạm vi đang xem).
   Khối tóm tắt nằm trong khung bản đồ (#fabox): Kênh thầu · Tư nhân · Tất cả; theo tỉnh đang chọn + địa bàn PIC. Sales sửa SL / mốc / giai đoạn ở chi tiết cơ sở. */
var FA=(function(){
  var S={ cols:[], rows:[], loaded:false, loading:false, err:"", at:"", fy:null, prices:{}, stages:[], priv:[], lists:{}, sync:{}, ch:"all", min:null, saving:false };
  try{ S.ch=localStorage.getItem("tm_fa_ch")||"all"; var mn=localStorage.getItem("tm_fa_min"); S.min = mn==null ? null : mn==="1"; }catch(_){}
  var R=[], BYK={}, BOX=null, DL=null, E=null;
  var GN={ "①":"① MANI đang cung cấp", "②":"② Duy trì", "③":"③ Mở mới", bid:"Đang dự thầu", tn:"Tư nhân" }, GS={ "①":"MANI", "②":"Duy trì", "③":"Mở mới", bid:"Dự thầu", tn:"Tư nhân" }, GC={ "①":"#1E7B4F", "②":"#3A5CAA", "③":"#C77700", bid:"#B45309", tn:"#7C3AED" };
  var KN={ dao:["Dao","cái"], chi:["Chỉ khâu","sợi"], ghim:["Ghim da","cái"], forcep:["Kìm vi phẫu","cái"], hook:["Móc mở vùng bè","cái"] };
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(_){} }
  function obj(a){
    var o={}; S.cols.forEach(function(c,i){ o[c]=a[i]; });
    ["qty","dur","price","n","qtyFy","valFy","others"].forEach(function(k){ o[k]=+o[k]||0; });
    o.inc=/^Có/.test(o.inFc||""); var pv=provOf(o.prov,""); o.ni=pv?pv.n:-1; o.hk=hkey(o.hosp);
    o.g = o.kenh==="Tư nhân" ? "tn" : (o.stage==="Đang dự thầu" && String(o.grp).charAt(0)!=="①") ? "bid" : String(o.grp).charAt(0);
    if(!GN[o.g]) o.g="③";
    /* 30/11/2026 (người dùng: "không đếm từ back end kế hoạch Hùng Vĩ nữa"): giai đoạn điền sẵn từ file kế hoạch FY68 của NPP
       (src "file FY68", Sales chưa tự chọn — 'stage' không có trong man) KHÔNG tính là giai đoạn theo dõi ⇒ coi như chưa có giai đoạn.
       Gói NPP đang dự thầu (theo file thầu NPP) vẫn giữ. */
    if(o.stage && o.stage!=="Đang dự thầu" && /file FY68/.test(o.src||"") && !/,(stage|join\d*),/.test(","+(o.man||"")+",")){ o.stSeed=o.stage; o.stage=""; }
    return o;
  }
  function index(){ S.ver=(S.ver||0)+1; R=S.rows.map(obj); BYK={}; R.forEach(function(r){ (BYK[r.ni+"|"+r.hk]=BYK[r.ni+"|"+r.hk]||[]).push(r); }); }
  function apply(d, cached){
    S.cols=d.cols||[]; S.rows=d.rows||[]; S.fy=d.fy||null; S.prices=d.prices||{}; S.stages=d.stages||[]; S.priv=d.priv||[]; S.lists=d.lists||{}; S.sync=d.sync||{};
    S.loaded=true; S.cached=!!cached; index();
  }
  /* đang đọc mà lại cần đọc (vừa lưu / xoá 1 dòng) ⇒ đọc lại ngay khi lượt đang chạy xong — trước đây bỏ qua ⇒ lượt đang chạy (bắt đầu TRƯỚC khi lưu)
     trả dữ liệu cũ, màn hình vẫn hiện số cũ đến lần tải sau (11/11/2026) */
  function load(){
    var t=FU.tk(); if(!t){ box(); return Promise.resolve(); }
    if(S.loading){ S.again=true; return S.lp || Promise.resolve(); }
    S.loading=true; S.again=false; S.err=""; box();
    if(!S.loaded) IDB.get("fa"+TSUF).then(function(c){ if(c && c.d && !S.loaded){ apply(c.d, true); S.at=c.at; after(); } });
    function next(){ if(S.again){ S.again=false; load(); } }
    S.lp=getJSON(CRM_SURG+"?action=fuFcList&tk="+encodeURIComponent(t)).then(function(d){
      S.loading=false;
      if(d && d.ok){ apply(d); S.at=new Date().toLocaleString(MLC); IDB.set("fa"+TSUF, {at:S.at, d:d}); }
      else if(d && d.code==="AUTH") S.err=d.error||"Phiên đăng nhập hết hạn.";
      else S.err=(d&&d.error)||"Không đọc được dữ liệu dự báo (Follow up by Account).";
      after(); next();
    },function(e){ S.loading=false; S.err="Không đọc được dữ liệu dự báo ("+e.message+")."; box(); next(); });
    return S.lp;
  }
  function ensure(){ if(FU.auth() && !S.loaded && !S.loading) load(); else box(); }
  /* dữ liệu kế hoạch đổi ⇒ Theo dõi thầu (hàng nút giai đoạn, bản đồ) vẽ lại */
  function after(){ if(F.view==="fu") refresh(); else { box(); if(selH) renderSide(); } }
  /* phạm vi đang xem: kênh · tỉnh đang chọn · địa bàn PIC (Sales chỉ thấy địa bàn của mình) */
  function scoped(){
    var pic=SCOPE.own();
    return R.filter(function(r){
      if(S.ch==="thau" && r.kenh==="Tư nhân") return false;
      if(S.ch==="tn" && r.kenh!=="Tư nhân") return false;
      if(pic && r.pic && r.pic!==pic) return false;
      if(sel>=0 && r.ni!==sel) return false;
      if(window.TMG && TMG.fa && (r.kind||"dao")!==TMG.fa) return false;   /* v71: nhóm sản phẩm chọn ở Tender Result */
      return true;
    });
  }
  function sum(L){
    var o={ val:0, n:0, ex:0, q:{}, by:{} };
    L.forEach(function(r){ if(!r.inc){ o.ex++; return; } o.n++; o.val+=r.valFy; var k=r.kind||"dao"; o.q[k]=(o.q[k]||0)+r.qtyFy; o.by[r.g]=(o.by[r.g]||0)+r.valFy; });
    return o;
  }
  /* v36 (03/12/2026, người dùng): DOANH SỐ ƯỚC TÍNH tách 3 con số, theo nhóm sản phẩm
       · Khả thi · đã trúng = gói MANI đang chạy trong FY (① Existing — gói vừa có kết quả trúng tự vào sau lượt đồng bộ mỗi giờ); "trong đó trúng mới" = hợp đồng bắt đầu trong FY
       · Đang dự thầu = gói NPP chưa có kết quả, tính nếu trúng (bắt đầu tháng sau)
       · Kỳ vọng = bệnh viện Sales đã cập nhật bước làm việc (giai đoạn ở dự báo / gói Theo dõi thầu đang mở bước 1–4): từ tháng sau khi hợp đồng hiện tại hết hạn
         tới hết FY; SL = SL Sales nhập, chưa nhập ⇒ SL gói cũ (Duy trì) / SL hãng khác đang giữ (Mở mới) */
  var OUTST={ "Trượt thầu":1, "Không tham dự":1, "Tạm dừng theo dõi":1, "Không thành công":1, "Dừng theo dõi":1 };
  function fuHosp(){
    var o={}; FU.items().forEach(function(c){ if(!c.f || !((c.stage>=1 && c.stage<=4) || (c.stage>=11 && c.stage<=14) || (c.stage===5 && c.last.join))) return;
      o[c.f.ni+"|"+hkey(c.f.name)]=1; (c.f.alias||[]).forEach(function(a){ o[c.f.ni+"|"+hkey(a)]=1; }); });
    return o;
  }
  function expOf(r){
    if(/Thay bằng|Gói đã thay/.test(r.inFc||"")) return 0;   /* 28/12/2026: dòng đã thay bằng gói Sales đang theo dõi — dòng ③ chỉ có SL hãng khác trước đây vẫn cộng (tính 2 lần) */
    if(r.qty>0) return r.inc ? r.valFy : 0;
    return r.others && r.dur && r.n && r.price ? r.others/r.dur*r.n*r.price : 0;
  }
  function split(L){
    /* v71 (22/12/2026, người dùng): thêm o.sg = 3 nhóm Existing (E, gói MANI đang chạy trong FY, kể cả trúng từ FY trước) · Renew (R, gói MANI hết hạn ⇒ thầu lại, dòng ②)
       · New (N, hãng khác đang giữ, dòng ③ + tư nhân), mỗi nhóm R / N tách Đang dự thầu (b) · Kỳ vọng (e) · Chưa cập nhật (n) */
    var H=fuHosp(), m0=S.fy&&S.fy.m0 ? S.fy.m0 : 0, o={ won:0, nw:0, bid:0, exp:0, no:0, k:{}, nExp:0, nNo:0, q:{}, sg:{ E:0, Rb:0, Re:0, Rn:0, Nb:0, Ne:0, Nn:0 }, sk:{} };
    function add(k, f, v, sg){ var x=o.k[k]=o.k[k]||{won:0,bid:0,exp:0,no:0}; x[f]+=v; o[f]+=v; if(sg){ o.sg[sg]+=v; var y=o.sk[k]=o.sk[k]||{ E:0, Rb:0, Re:0, Rn:0, Nb:0, Ne:0, Nn:0 }; y[sg]+=v; } }
    L.forEach(function(r){
      var k=KN[r.kind] ? r.kind : "dao", R2=String(r.grp||"").charAt(0)==="②" ? "R" : "N";
      if(r.g==="①"){ if(r.inc){ add(k,"won",r.valFy,"E"); if(m0 && mi(r.start)>=m0) o.nw+=r.valFy; } return; }
      if(r.g==="bid"){ if(r.valFy) add(k,"bid",r.valFy,R2+"b"); return; }
      if(OUTST[r.stage]) return;
      var upd=(r.stage && r.stage!=="Đang dự thầu") || H[r.ni+"|"+r.hk];
      /* v43 (04/12/2026, người dùng duyệt): tầng thứ 4 "Chưa cập nhật" = HĐ hết hạn trong FY (② Duy trì / ③ Mở mới) mà Sales chưa cập nhật bước làm việc */
      if(!upd){ var v0=expOf(r); if(v0){ add(k,"no",v0,R2+"n"); o.nNo++; } return; }
      var v=expOf(r); if(v){ add(k,"exp",v,R2+"e"); o.nExp++; var qq=r.qty>0 ? (r.qtyFy||r.qty) : (r.others||0); o.q[k]=(o.q[k]||0)+qq; }
    });
    return o;
  }
  /* v74 (22/12/2026, người dùng: "Tender Map nha khoa đang rỗng, không hiện dữ liệu trúng thầu hiện nay của hàng nha khoa"): nha khoa KHÔNG có sheet Follow up by Account
     ⇒ doanh số lấy từ kho thị trường thầu (tender-info wSum line=dent: mọi hợp đồng hàng MANI còn phát sinh trong FY × giá MMH bán NPP; đang giao hồ sơ; kỳ vọng Sales), USD ⇒ VND.
     Theo nhóm sản phẩm chọn ở Tender Result · theo PIC · theo tỉnh (tỉnh: đã trúng từ kho, kỳ vọng từ cơ hội Sales đang mở ở tỉnh đó). */
  var DR={ d:null, busy:false, err:"", at:0 }, DGN={ "NK-TRAM-TAY":"Trâm tay", "NK-TRAM-MAY":"Trâm máy", "NK-TRAM-BIT":"Trâm bít ống tủy", "NK-MUI-KHOAN":"Mũi khoan", "NK-CHI":"Chỉ khâu nha khoa", "NK-COMPOSITE":"Composite", "NK-KEO-DAN":"Keo dán", "NK-TAY-TRANG":"Tẩy trắng" };
  if(DENT){ KN={}; Object.keys(DGN).forEach(function(k){ KN[k]=[DGN[k],""]; }); }
  function dLoad(){
    var t=FU.tk(); if(!t || DR.busy || (DR.at && Date.now()-DR.at<(DR.d?18e5:6e4))) return; DR.busy=true; DR.at=Date.now();
    if(!DR.d) IDB.get("fadr"+TSUF).then(function(c){ if(c && c.d && !DR.d){ DR.d=c.d; after(); } });
    getJSON(TENDER_INFO+"?action=wSum&line="+(DENT?"dent":"surg")+"&stages=0&tk="+encodeURIComponent(t)).then(function(d){ DR.busy=false;
      if(d && d.ok && d.rev && d.rev.tot){ DR.d=d.rev; DR.err=""; IDB.set("fadr"+TSUF,{ d:d.rev }); } else DR.err=(d&&d.error)||"Không đọc được doanh số từ kho hợp đồng."; after(); },
      function(e){ DR.busy=false; DR.err="Không đọc được doanh số từ kho hợp đồng ("+e.message+")."; rv(); });
  }
  /* v75 (22/12/2026, người dùng chốt cách chia): EXISTING TENDER = từ FY trước (cf) · FY này New, chuyển từ hãng khác (nc) · FY này Remaining, đã dùng MANI trúng lại (nr) · chưa có lịch sử thầu (nf);
     POTENTIAL = Pending Tender (bid, xem pend()) · Expected, Sales đã cập nhật (exp) · Not Yet Updated (no). Nguồn = rev.cells [tỉnh, PIC, nhóm SP, loại, USD, số BV] (mmh-backend ▸ tools/market/build.mjs mục 9),
     GIỐNG bảng trong email từng Sales. Ngoại & Nhãn khoa: phần Potential tính trực tiếp từ Follow up by Account ⇒ Sales vừa cập nhật là đổi ngay. */
  var G2FA={ "MK-DAO":"dao", "MK-CHI":"chi", "NG-MANIPLER":"ghim", "MK-KEP":"forcep", "MK-MOC-BE":"hook" }, PNI={};
  function niOfP(p){ if(PNI[p]==null){ var v=provOf(p,""); PNI[p]=v?v.n:-1; } return PNI[p]; }
  function cellsOf(pic, ni){ return ((DR.d||{}).cells||[]).filter(function(c){ return (!pic || c[1]===pic) && (ni==null || ni<0 || niOfP(c[0])===ni); }); }
  /* v76 (22/12/2026, người dùng: "Đã nộp hồ sơ, chờ kết quả = Pending Tender, áp dụng khi gói đang mở / chấm, không chỉ gói NPP của MMH dự"):
     PENDING TENDER = NPP của MMH đang dự (bid) + đang mời thầu (po) + đang chấm, chưa có danh sách nhà thầu (pu); px = đang chấm mà NPP của MMH không dự ⇒ chỉ ghi, không cộng.
     v86 (người dùng: "NPP dự chỉ là tập con của một bước, không tách riêng"): chia theo BƯỚC, phần tử thứ 7 của cells: m đang mời thầu · c đang chấm thầu; NPP dự (bid) và chưa rõ danh mục (pd) nằm trong bước.
     Ngoại & Nhãn khoa: cộng po / pu vào tầng bid, trừ phần đã chuyển khỏi Expected (me) / Not Yet Updated (mn) để không đếm 2 lần. */
  function pend(x, pic, ni){
    if(!x || x.pn) return x; var P=x.pn={ npp:0, po:0, pu:0, pd:0, px:0, npx:0, nm:0, dm:0 }, bm=0, b0=0, d1=0, U=USD_RATE, B={}, g1=window.TMG&&TMG.on ? (DENT ? (TMG.dk?TMG.g:"") : TMG.fa) : "";
    if(!((DR.d||{}).cells) || S.ch==="tn"){ P.npp=x.bid||0; return x; }   /* nm · dm = phần của npp · pd còn đang mời thầu */
    cellsOf(pic, ni).forEach(function(c){ var t=c[3]; if(!/^(bid|po|pu|pd|px|me|mn|nx)$/.test(t)) return; var g=DENT ? c[2] : G2FA[c[2]]; if(!g || (g1 && g!==g1)) return; var v=c[4]*U, sm=c[6] ? c[6]==="m" : t==="pd"; if(t==="bid"){ b0+=v; if(sm) bm+=v; } if(t==="pd" && sm) d1+=v;
      if(t==="px"){ P.px+=v; P.npx+=c[5]||0; return; } if(DENT){ if(/^(bid|po|pu|pd)$/.test(t)) P[t==="bid"?"npp":t]+=v; return; }
      var y=B[g]=B[g]||{ bid:0, po:0, pu:0, pd:0, me:0, mn:0, nx:0 }; y[t]+=v; });
    if(!DENT) Object.keys(B).forEach(function(g){ var y=B[g], k=x.k[g]=x.k[g]||{won:0,bid:0,exp:0,no:0}, nb=Math.max(k.bid||0, y.bid), de=Math.min(k.exp||0, y.me), dn=Math.min(k.no||0, y.mn);
      x.bid+=nb+y.po+y.pu+y.pd-(k.bid||0); k.bid=nb+y.po+y.pu+y.pd; k.exp-=de; x.exp-=de; k.no+=y.nx-dn; x.no+=y.nx-dn;   /* nx = hợp đồng hết hạn trong FY mà Follow up by Account chưa có dòng (kho thị trường) */ P.po+=y.po; P.pu+=y.pu; P.pd+=y.pd; });
    P.npp=Math.max(0, (x.bid||0)-P.po-P.pu-P.pd); P.nm=b0>0 ? P.npp*bm/b0 : 0; P.dm=Math.min(P.pd, d1);
    return x;
  }
  function flOf(x, pic, ni){
    pend(x, pic, ni);
    var o={ cf:0, nc:0, nr:0, nf:0, nw:0, pn:x.pn, bid:x.bid||0, exp:x.exp||0, no:x.no||0 }, has=!!((DR.d||{}).cells), g1=window.TMG&&TMG.on ? (DENT ? (TMG.dk?TMG.g:"") : TMG.fa) : "";
    if(has){ cellsOf(pic, ni).forEach(function(c){ if(o[c[3]]==null || /^(bid|exp|no)$/.test(c[3])) return; if(g1 && (DENT ? c[2] : G2FA[c[2]])!==g1) return; o[c[3]]+=c[4]*USD_RATE; }); }
    var cs=o.cf+o.nc+o.nr+o.nf;
    /* tổng = hợp đồng đang tính trên bản đồ (Follow up by Account, đồng bộ mỗi giờ); kho dựng 6 lượt / ngày chỉ cho TỈ LỆ từng loại ⇒ mọi khối cùng một tổng */
    if(cs>0){ var kf=(x.won||0)/cs; o.cf*=kf; o.nc*=kf; o.nr*=kf; o.nf*=kf; }
    else { has=false; o.nw=x.nw||0; o.cf=Math.max(0,(x.won||0)-o.nw); }
    o.ex=o.cf+o.nc+o.nr+o.nf+o.nw; o.po=o.bid+o.exp+o.no; o.has=has;
    var nh=(DR.d||{}).nh, k=pic||"*"; o.nh=(has && nh && !g1 && !(ni>=0) && (DENT || S.ch==="all")) ? function(c){ return nh[k+"|"+c]||0; } : function(){ return 0; };
    return o;
  }
  function fyPrev(){ return "FY"+((+String(fyLbl()).replace(/\D/g,"")||0)-1); }
  var FLC=[["cf","Chuyển tiếp từ {p}","hợp đồng từ năm trước, còn hiệu lực"],["nc","{f} · Chuyển từ hãng khác","lần thầu trước dùng hãng khác"],["nr","{f} · MANI trúng lại","đã dùng MANI, trúng lại"],["nf","{f} · Chưa có lịch sử thầu","không rõ trước đó dùng hãng nào"],["nw","Trúng trong {f}",""],
    ["bid","Đã ra hồ sơ","gói đang mời thầu hoặc đang chấm, chờ kết quả"],["exp","Sales đã cập nhật","chưa có gói thầu, Sales đã ghi bước và số lượng"],["no","Sales chưa cập nhật","hợp đồng hết hạn trong {f}, Sales chưa cập nhật"]];
  function flRows(o, po){ var f=fyLbl(), p=fyPrev(); return FLC.filter(function(c){ return po===/^(bid|exp|no)$/.test(c[0]) && !(/^(nf|nw)$/.test(c[0]) && !o[c[0]]) && !(/^(nc|nr)$/.test(c[0]) && !o.has); }).map(function(c){ return { k:c[0], n:c[1].replace("{p}",p).replace("{f}",f), t:c[2].replace("{f}",f), v:o[c[0]], h:o[c[0]] ? o.nh(c[0]==="bid"?"pend":c[0]) : 0, s:"" }; }); }
  /* v85: 3 nhóm giống Tổng thị trường: Existing (2 màu) · Đã ra hồ sơ · Chưa ra hồ sơ (Sales đã / chưa cập nhật) */
  function fl3(o){ var f=fyLbl(), p=fyPrev(), nw=o.nc+o.nr+o.nf+o.nw, sm=[["chuyển từ hãng khác",o.nc],["MANI trúng lại",o.nr],["chưa có lịch sử thầu",o.nf+(o.has?o.nw:0)]].filter(function(x){ return x[1]>0; }).map(function(x){ return '<em>'+x[0]+' '+vnd(x[1])+'</em>'; }).join("");
    return [{ k:"E", n:"MANI đang cung cấp", t:"đã có kết quả", v:o.ex, h:o.nh("ex"), r:[{ k:"cf", n:"Chuyển tiếp từ "+p, v:o.cf, h:o.nh("cf") },{ k:"nc", n:"Trúng trong "+f, v:nw, h:o.nh("nw"), s:sm }] },
      { k:"P", n:"Đã ra hồ sơ", t:"chờ kết quả", v:o.bid, h:o.nh("pend"), r:pnRows(o.pn, o.bid, o.nh) },
      { k:"N", n:"Chưa ra hồ sơ", t:"chưa có gói thầu mới", v:o.exp+o.no, h:o.nh("nout"), r:[{ k:"exp", n:"Sales đã cập nhật", v:o.exp, h:o.nh("exp") },{ k:"no", n:"Sales chưa cập nhật", v:o.no, h:o.nh("no") }] }]; }
  var FLD={ E:"ex", P:"pd", N:"nt", cf:"cf", nc:"wn", pm:"pm", bid:"pc", exp:"sx", no:"su" };
  function fl3Row(c){ return '<div><i class="f-'+c.k+'"></i><span>'+esc(c.n)+MDI(FLD[c.k])+(c.h?'<small>'+nfmt(c.h)+' BV</small>':'')+(c.s?'<span class="v76s">'+c.s+'</span>':'')+'</span><b>'+(c.v?vnd(c.v):'—')+'</b></div>'; }
  function pnRows(P, tot, nh){ if(!P) return [];
    var sub=function(n, d){ return [["trong đó nhà phân phối của MMH tham dự",n],["trong đó chưa rõ danh mục",d]].filter(function(c){ return c[1]>0; }).map(function(c){ return '<em>'+c[0]+' '+vnd(c[1])+'</em>'; }).join(""); };
    var m=P.po+P.nm+P.dm, c=Math.max(0, tot-m);
    return [{ k:"pm", n:"Đang mời thầu", v:m, h:nh("st_m"), s:sub(P.nm, P.dm) },
      { k:"bid", n:"Đang chấm thầu", v:c, h:nh("st_c"), s:sub(P.npp-P.nm, P.pd-P.dm)+(P.px>0 ? '<em class="x">không cộng: '+nfmt(P.npx)+' bệnh viện, nhà phân phối của MMH không tham dự</em>' : '') }]; }
  function dX(pic, ni){
    var D=DR.d; if(!D) return null; var U=USD_RATE, g1=window.TMG&&TMG.on&&TMG.dk?TMG.g:"", z=function(){ return { E:0, Rb:0, Re:0, Rn:0, Nb:0, Ne:0, Nn:0 }; };
    var o={ won:0, nw:0, bid:0, exp:0, no:0, k:{}, nExp:0, nNo:0, q:{}, sg:z(), sk:{} };
    var put=function(k,f,v,sg){ if(!v || !KN[k] || (g1 && k!==g1)) return; v*=U; var x=o.k[k]=o.k[k]||{won:0,bid:0,exp:0,no:0}, y=o.sk[k]=o.sk[k]||z(); x[f]+=v; o[f]+=v; y[sg]+=v; o.sg[sg]+=v; };
    if(D.cells){   /* v75: cùng nguồn với email từng Sales */
      var CT={ cf:["won","E"], nc:["won","E"], nr:["won","E"], nf:["won","E"], bid:["bid","Nb"], po:["bid","Nb"], pu:["bid","Nb"], pd:["bid","Nb"], exp:["exp","Ne"], no:["no","Nn"], nx:["no","Nn"] };
      cellsOf(pic, ni).forEach(function(c){ var t=CT[c[3]]; if(!t) return; put(c[2], t[0], c[4], t[1]); if(/^n[crf]$/.test(c[3]) && (!g1 || c[2]===g1)) o.nw+=c[4]*U; });
      return o;
    }
    if(ni!=null && ni>=0){
      Object.keys(D.provs||{}).forEach(function(p){ var pv=provOf(p,""); if(!pv || pv.n!==ni) return; var v=D.provs[p]; Object.keys(v.g||{}).forEach(function(k){ put(k,"won",v.g[k],"E"); }); if(!g1) o.nw+=(v.nw||0)*U; });
      FU.cases().forEach(function(c){ if(!c.f || c.f.ni!==ni || !((c.stage>=1&&c.stage<=4)||(c.stage>=11&&c.stage<=14))) return; var v=+c.last.value||0; if(!v || g1) return; o.exp+=v; o.sg.Ne+=v; o.nExp++; });
      return o;
    }
    var t=pic ? (D.pics||{})[pic] : D.tot; if(!t) return o;
    var sg=t.sg||{}, fe=(sg.Re||0)+(sg.Ne||0), fb=(sg.Rb||0)+(sg.Nb||0), re=fe?(sg.Re||0)/fe:0, rb=fb?(sg.Rb||0)/fb:0;
    Object.keys(t.g||{}).forEach(function(k){ var y=t.g[k]; put(k,"won",y.won,"E"); put(k,"exp",y.exp*re,"Re"); put(k,"exp",y.exp*(1-re),"Ne"); put(k,"bid",y.bid*rb,"Rb"); put(k,"bid",y.bid*(1-rb),"Nb"); });
    if(!g1) o.nw=(t.nw||0)*U;
    return o;
  }
  function splitHtml(x, small){
    var ks=Object.keys(KN).filter(function(k){ var y=x.k[k]; return y && (y.won||y.bid||y.exp); });
    var h='<div class="fa3"><div class="w"><span>Chắc chắn · đã trúng</span><b>'+vnd(x.won)+'</b>'+(x.nw?'<small>trong đó trúng mới '+fyLbl()+': '+vnd(x.nw)+'</small>':'<small>hợp đồng MANI đang chạy trong '+fyLbl()+'</small>')+'</div>'+
      '<div class="b"><span>Đang dự thầu · nếu trúng</span><b>'+vnd(x.bid)+'</b><small>gói nhà phân phối dự, chờ kết quả</small></div>'+
      '<div class="e"><span>Kỳ vọng · theo cập nhật Sales</span><b>'+vnd(x.exp)+'</b><small>từ khi hợp đồng hiện tại hết hạn đến hết '+fyLbl()+'</small></div></div>';
    if(ks.length>1 || (ks.length && !small)) h+='<table class="fa3t"><thead><tr><th>Nhóm sản phẩm</th><th class="r">Đã trúng</th><th class="r">Dự thầu</th><th class="r">Kỳ vọng</th></tr></thead><tbody>'+
      ks.map(function(k){ var y=x.k[k]; return '<tr><td>'+esc(KN[k][0])+'</td><td class="r">'+(y.won?vnd(y.won):'—')+'</td><td class="r">'+(y.bid?vnd(y.bid):'—')+'</td><td class="r">'+(y.exp?vnd(y.exp):'—')+'</td></tr>'; }).join("")+'</tbody></table>';
    return h;
  }
  function fyLbl(){ if(S.fy) return "FY"+S.fy.fy; var n=new Date(); return "FY"+(n.getFullYear()-(n.getMonth()>=8?0:1)-1958); }
  function fyRange(){ return S.fy ? MLS(S.fy.from)+" – "+MLS(S.fy.to) : ""; }
  /* ── khối tóm tắt trong khung bản đồ ── */
  /* thẻ chung trên bản đồ (người dùng 11/11/2026: gọn, không thêm khối nổi): ĐỘ PHỦ theo tab (biểu đồ tròn, COV) + DOANH SỐ ƯỚC TÍNH (Kết quả / Theo dõi thầu).
     Thu gọn = 1 viên: "Độ phủ x% · DS FY68 y" */
  function box(){
    BOX=BOX||document.getElementById("fabox"); if(!BOX) return;
    var on=!!FU.auth(), cv=(typeof COV!=="undefined") ? COV.get() : null;
    rv();
    BOX.hidden=!on || !cv; if(BOX.hidden) return;
    var mob=MQ.matches, min = S.min==null ? mob : S.min;
    BOX.classList.toggle("min", min);
    /* v37 (03/12/2026, người dùng): doanh số ước tính chuyển ra khung riêng PHÍA TRÊN bản đồ (#rvbar) — thẻ trên bản đồ chỉ còn độ phủ */
    if(min){ BOX.innerHTML='<button class="fapill" type="button" data-fa="min" title="Mở chi tiết"><span>'+(cv.pill || esc(cv.short)+' <b>'+Math.round(cv.main*100)+'%</b>')+'</span><i>▾</i></button>'; return; }
    BOX.innerHTML='<button class="fax" type="button" data-fa="min" title="Thu gọn" aria-label="Thu gọn">–</button>'+COV.html(cv);
  }
  /* ── khung DOANH SỐ ƯỚC TÍNH phía trên bản đồ (không đè bản đồ): 3 số + bảng theo nhóm sản phẩm ── */
  var RV=null;
  function rvH(){ var h=RV && !RV.hidden ? RV.offsetHeight : 0; document.documentElement.style.setProperty("--rvh", h+"px"); }
  function c64split(t){ t=String(t); var i=t.lastIndexOf(" "); return i>0 ? '<b>'+t.slice(0,i)+'</b><small>'+t.slice(i+1)+'</small>' : '<b>'+t+'</b>'; }
  function c64(x, ks, place){
    /* v85: 3 khối Existing Tender · Đã ra hồ sơ · Chưa ra hồ sơ (fl3), cùng cách chia với Tổng thị trường */
    var o=flOf(x, SCOPE.own(), sel), chs=[["thau","Kênh thầu"],["tn","Tư nhân"],["all","Tất cả"]], op=!!S.c64g;
    var G3=fl3(o), tt=(o.ex+o.bid+o.exp+o.no)||1;
    var blk=function(q){ return '<div class="v71g '+q.k+'" data-v71seg="'+({ E:"E", P:"D", N:"N" })[q.k]+'" role="button" tabindex="0"><span class="v71h"><span>'+q.n+MDI(FLD[q.k])+(q.h?'<small>'+nfmt(q.h)+' BV</small>':'')+'</span><b>'+(q.v?vnd(q.v):'—')+'</b></span>'+
        (q.r.length?'<div class="v75r">'+q.r.map(fl3Row).join("")+'</div>':'')+(q.s?'<span class="v76s">'+q.s+'</span>':'')+'</div>'; };
    var h='<div class="c64s v71"><div class="c64l">Doanh số ước tính '+fyLbl()+'<span>'+esc(place)+'</span></div>'+
      '<div class="c64k v85c">'+[["cf",o.cf],["nc",o.nc+o.nr+o.nf+o.nw],["pm",o.pn?Math.min(o.bid,o.pn.po+o.pn.nm+o.pn.dm):0],["bid",o.pn?Math.max(0,o.bid-o.pn.po-o.pn.nm-o.pn.dm):o.bid],["exp",o.exp],["no",o.no]].map(function(c){ return c[1]>0?'<i class="f-'+c[0]+'" style="flex:'+(c[1]/tt*100).toFixed(2)+'"></i>':''; }).join("")+'</div>'+blk(G3[0])+'<div class="v89l"><span>Cơ hội thầu'+MDI("op")+'</span><b>'+(G3[1].v+G3[2].v ? vnd(G3[1].v+G3[2].v) : '—')+'</b></div>'+blk(G3[1])+blk(G3[2])+
      (DENT?'':'<div class="seg c64ch">'+chs.map(function(c){ return '<button type="button" data-rv-ch="'+c[0]+'" class="'+(S.ch===c[0]?"on":"")+'">'+c[1]+'</button>'; }).join("")+'</div>')+
      (ks.length?'<button type="button" class="c64t" data-c64g="1">Theo nhóm sản phẩm '+(op?'▴':'▾')+'</button>':'')+
      (op?'<div class="c64g v71gp">'+ks.map(function(k){ var y=x.k[k], pt=(y.exp||0)+(y.no||0);
        return '<div><span>'+esc(KN[k][0])+'</span><b>'+vnd((y.won||0)+(y.bid||0)+pt)+'</b><p class="v71m">MANI đang cung cấp '+(y.won?vnd(y.won):'—')+' · đã ra hồ sơ '+(y.bid?vnd(y.bid):'—')+' · chưa ra hồ sơ '+(pt?vnd(pt):'—')+'</p></div>'; }).join("")+'</div>':'')+
      '</div>';
    var cv=(typeof COV!=="undefined") ? COV.get() : null;
    if(cv && cv.kind==="sh"){
      var it=cv.it.filter(function(y){ return !y.ex && y.b>0; });
      if(it.length){
        h+='<div class="c64s"><div class="c64l">Thị phần MANI<span>theo số lượng trúng</span></div><div class="c64sh">'+it.slice(0,2).map(function(y){ var p=Math.round(y.a/y.b*100);
          return '<button type="button" data-v43g="'+y.g+'" title="'+esc(y.t)+'"><div class="c64n"><b>'+p+'%</b></div><p class="sb"><i style="width:'+p+'%"></i></p><span>'+esc(y.nm)+'</span><small>'+nfmt(y.a)+' / '+nfmt(y.b)+' '+esc(y.u)+'</small></button>'; }).join("")+'</div>'+
          (it.length>2?'<div class="c64r c64m">'+it.slice(2).map(function(y){ return '<div data-v43g="'+y.g+'" role="button" tabindex="0"><span>'+esc(y.nm)+'</span><b>'+Math.round(y.a/y.b*100)+'%</b></div>'; }).join("")+'</div>':'')+'</div>';
      }
    } else if(cv && cv.it && cv.it.length){
      h+='<div class="c64s"><div class="c64l">'+esc(cv.h)+'<span>'+esc(cv.sub||"")+'</span></div><div class="c64sh">'+cv.it.slice(0,2).map(function(y){ var p=y.b?Math.round(y.a/y.b*100):0;
        return '<div title="'+esc(y.t||"")+'"><div class="c64n"><b>'+nfmt(y.a)+'</b><small>/ '+nfmt(y.b)+'</small></div><p class="sb"><i style="width:'+p+'%"></i></p><span>'+esc(y.l||y.sh||"")+'</span><small>'+p+'%</small></div>'; }).join("")+'</div></div>';
    }
    document.body.classList.toggle("v64sh", !!cv);
    return h;
  }
  function rv(){
    RV=RV||document.getElementById("rvbar"); if(!RV) return;
    var on=!!FU.auth() && F.view!=="act" && F.view!=="pk";
    RV.hidden=!on; document.body.classList.toggle("rvon", on);
    if(!on){ document.body.classList.remove("v64sh"); rvH(); return; }
    var mob=MQ.matches, open=S.rvOpen==null ? !mob : S.rvOpen;
    var L=S.loaded ? scoped() : [], s=sum(L), place = sel>=0 ? NEW[sel][0] : (SCOPE.pic() ? "địa bàn "+SCOPE.pic() : "toàn quốc");
    var chs=[["thau","Kênh thầu"],["tn","Tư nhân"],["all","Tất cả"]];
    var html='<div class="rvh"><b>Doanh số ước tính '+fyLbl()+'</b><span>'+esc(fyRange())+' · '+esc(place)+'</span><button type="button" class="lnk rvx" data-rv="min" title="Thu gọn thành 1 dòng">Thu gọn ▴</button>'+
      (DENT?'':'<div class="seg rvch" role="tablist">'+chs.map(function(c){ return '<button type="button" data-rv-ch="'+c[0]+'" class="'+(S.ch===c[0]?"on":"")+'">'+c[1]+'</button>'; }).join("")+'</div>')+'</div>';
    dLoad();
    var rdy = DENT ? !!DR.d : S.loaded, bsy = DENT ? DR.busy : S.loading, er0 = DENT ? DR.err : S.err;
    if(!rdy && !mob){ RV.classList.add("c64"); RV.classList.remove("rvmin"); RV.innerHTML='<div class="c64s"><div class="c64l">Doanh số ước tính '+fyLbl()+'<span>'+esc(place)+'</span></div><div class="c64c">'+(bsy?'Đang đọc doanh số…':(er0?esc(er0):''))+'</div></div>'; rvH(); return; }
    if(!rdy){ RV.innerHTML=html+'<div class="rvf">'+(bsy?'Đang đọc doanh số…':(er0?'<span class="er">'+esc(er0)+'</span>':''))+'</div>'; rvH(); return; }
    var x=pend(DENT ? dX(SCOPE.own(), sel) : split(L), SCOPE.own(), sel), ks=Object.keys(KN).filter(function(k){ var y=x.k[k]; return y && (y.won||y.bid||y.exp||y.no); });
    var cell=function(v){ return v ? vnd(v) : '<span class="z">—</span>'; };
    /* v64b (13/12/2026, người dùng: "giống các tab khác của Tender Result, không liệt kê ô hàng ngang, số rõ, bản đồ nhỏ lại"):
       máy tính ⇒ cột số chính bên trái (kiểu "Dung lượng thị trường / Thị phần MANI" của Tender Result) */
    if(!mob){ RV.classList.remove("rvmin"); RV.classList.add("c64"); RV.innerHTML=c64(x, ks, place); rvH(); return; }
    RV.classList.remove("c64");
    /* v53 (05/12/2026, người dùng: khung doanh số làm bản đồ thấp đi): mặc định 1 dòng số tổng, bấm ▾ mới mở bảng (nhớ tm_rv_min) */
    var rmin = S.rvMin==null ? (function(){ try{ return localStorage.getItem("tm_rv_min")!=="0"; }catch(_){ return true; } })() : S.rvMin;
    if(rmin){
      RV.classList.add("rvmin");
      /* v64 (13/12/2026, người dùng: số liệu phải nổi bật, chiếm chỗ nhiều hơn bản đồ): 4 ô doanh số + ô thị phần MANI từng nhóm (thay thẻ đè trên bản đồ) */
      var cv0=(typeof COV!=="undefined") ? COV.get() : null, shs=(cv0 && cv0.kind==="sh") ? cv0.it.filter(function(y){ return !y.ex && y.b>0; }).slice(0,3) : [];
      document.body.classList.toggle("v64sh", shs.length>0 && !mob);
      RV.innerHTML='<div class="v64b"><button type="button" class="v64h" data-rv="min" title="Mở bảng doanh số theo nhóm sản phẩm"><b>Doanh số ước tính '+fyLbl()+'</b><span>'+esc(place)+'</span><span class="ar">Chi tiết ▾</span></button>'+
        (function(){ var o=flOf(x, SCOPE.own(), sel), z=function(v){ return v?vnd(v):"—"; }; return [["w","MANI đang cung cấp",o.ex,"từ "+fyPrev()+" "+z(o.cf)+" · trúng trong "+fyLbl()+" "+z(o.nc+o.nr+o.nf+o.nw)],["b","Đã ra hồ sơ",o.bid,"đang mời thầu hoặc đang chấm thầu"],["e","Chưa ra hồ sơ",o.exp+o.no,"Sales đã cập nhật "+z(o.exp)+" · chưa cập nhật "+z(o.no)]]; })().map(function(c){
          return '<button type="button" class="v64t '+c[0]+' v75t" data-rv="min"><span class="l">'+c[1]+'</span><b>'+(c[2]?vnd(c[2]):'—')+'</b><small>'+c[3]+'</small></button>'; }).join("")+
        shs.map(function(y){ var p=Math.round(y.a/y.b*100);
          return '<button type="button" class="v64t sh" data-v43g="'+y.g+'" title="'+esc(y.t)+'"><span class="l">Thị phần MANI · '+esc(y.nm.split(" ")[0])+'</span><b>'+p+'%</b><small>'+nfmt(y.a)+' / '+nfmt(y.b)+' '+esc(y.u)+'</small><i class="pb"><i style="width:'+p+'%"></i></i></button>'; }).join("")+'</div>';
      rvH(); return;
    }
    RV.classList.remove("rvmin"); document.body.classList.remove("v64sh");
    /* v43 (04/12/2026, người dùng duyệt ảnh mẫu): 4 tầng Chắc chắn · Đang dự thầu · Kỳ vọng · Chưa cập nhật, đủ 5 nhóm sản phẩm */
    html+='<table class="rvt"><thead><tr><th>Nhóm sản phẩm</th><th class="r w">MANI đang cung cấp'+MDI("ex")+'</th><th class="r b">Đã ra hồ sơ'+MDI("pd")+'</th><th class="r e">Sales đã cập nhật'+MDI("sx")+'</th><th class="r">Sales chưa cập nhật'+MDI("su")+'</th></tr></thead><tbody>'+
      (open ? ks.map(function(k){ var y=x.k[k]; return '<tr><td>'+esc(KN[k][0])+'</td><td class="r">'+cell(y.won)+'</td><td class="r">'+cell(y.bid)+'</td><td class="r">'+cell(y.exp)+'</td><td class="r">'+cell(y.no)+'</td></tr>'; }).join("") : '')+
      '<tr class="tot"><td>'+(ks.length>1||!open ? 'Tổng'+(ks.length?' <button class="lnk" type="button" data-rv="t">'+(open?'thu gọn ▴':ks.length+' nhóm sản phẩm ▾')+'</button>':'') : 'Tổng')+'</td><td class="r">'+cell(x.won)+'</td><td class="r">'+cell(x.bid)+'</td><td class="r">'+cell(x.exp)+'</td><td class="r">'+cell(x.no)+'</td></tr></tbody></table>'+
      '<div class="rvf">'+(function(){ var o=flOf(x, SCOPE.own(), sel); return flRows(o,false).map(function(c){ return esc(c.n)+' <b>'+(c.v?vnd(c.v):'—')+'</b>'; }).join(' · '); })()+(S.cached||S.loading?' · đang cập nhật…':'')+(S.err?' · <span class="er">'+esc(S.err)+'</span>':'')+'</div>';
    RV.innerHTML=html; rvH();
  }
  document.addEventListener("click",function(e){
    var g=e.target.closest("#rvbar [data-c64g]"); if(g){ S.c64g=!S.c64g; rv(); return; }
    var b=e.target.closest("#rvbar [data-rv-ch], #rvbar [data-rv]"); if(!b) return;
    if(b.dataset.rvCh){ S.ch=b.dataset.rvCh; lsSet("tm_fa_ch",S.ch); rv(); if(selH) renderSide(); return; }
    if(b.dataset.rv==="min"){ var cur0 = S.rvMin==null ? (function(){ try{ return localStorage.getItem("tm_rv_min")!=="0"; }catch(_){ return true; } })() : S.rvMin;
      S.rvMin=!cur0; lsSet("tm_rv_min", S.rvMin?"1":"0"); rv(); return; }
    var mob=MQ.matches; S.rvOpen=!(S.rvOpen==null ? !mob : S.rvOpen); rv();
  });
  window.addEventListener("resize", function(){ rvH(); });
  document.addEventListener("click",function(e){
    var b=e.target.closest("#fabox [data-fa], #fabox [data-fa-ch]"); if(!b) return;
    if(b.dataset.faCh){ S.ch=b.dataset.faCh; lsSet("tm_fa_ch",S.ch); box(); if(selH) renderSide(); return; }
    var mob=MQ.matches, min = S.min==null ? mob : S.min; S.min=!min; lsSet("tm_fa_min", S.min?"1":"0");
    if(!S.loaded && !S.loading) load(); box();
    if(mob && !S.min && SHEET.state()==="peek") SHEET.to("half");
  });
  /* ── chi tiết cơ sở: các mã dự báo + sửa ── */
  function rowsOf(h){
    if(!h) return [];
    var f=h.f||null, k=hkey(h.name), out=BYK[h.ni+"|"+k] ? BYK[h.ni+"|"+k].slice() : [];
    R.forEach(function(r){ if(out.indexOf(r)>=0) return;
      if((f && r.fid && r.fid===f.id) || (r.ni===h.ni && (sameName(r.hosp, h.name) || (f && f.alias && f.alias.some(function(a){ return hkey(a)===r.hk; }))))) out.push(r); });
    return out;
  }
  function fmtStart(s){ return s ? MLS(s) : "—"; }
  function hospHtml(h){
    if(!FU.auth()) return "";
    if(!S.loaded) return S.loading ? '<div class="empty">Đang đọc dự báo doanh số…</div>' : "";
    var L=rowsOf(h), s=sum(L), pv=isPv(h.f);
    var html='<h3>Doanh số ước tính '+fyLbl()+' · <button class="lnk" type="button" data-fa-add="'+esc(h.key)+'">+ Thêm mã</button></h3>'+(L.length?splitHtml(split(L), true):'');
    if(!L.length) return html+'<div class="empty">Chưa có mã nào trong sheet Follow up by Account cho cơ sở này'+(pv?' (cơ sở tư nhân: thêm mã và số lượng ước tính sử dụng)':'')+'.</div>';
    var ord={"①":0,"②":1,"bid":2,"③":3,"tn":4};
    L.sort(function(a,b){ return (ord[a.g]-ord[b.g]) || String(a.type).localeCompare(String(b.type)) || String(a.code).localeCompare(String(b.code)); });
    /* 11/11/2026 (người dùng: dòng chưa điền làm rối): dòng chưa tính + chưa có giai đoạn / ghi chú gom vào 1 dòng thu gọn */
    var emp=function(r){ return !r.inc && !r.stage && !r.note; }, L1=L.filter(function(r){ return !emp(r); }), L0=L.filter(emp);
    var head='<thead><tr><th>Nhóm</th><th>Mã</th><th class="r">SL / tháng</th><th class="r">Tháng</th><th class="r">Doanh số</th><th>Giai đoạn</th></tr></thead>';
    return html+(L1.length?'<div class="tbl-wrap"><table class="fat">'+head+'<tbody>'+rowsH(L1)+'</tbody></table></div>':'')+
      (L0.length?'<details class="faoff"'+(L1.length?'':' open')+'><summary>'+L0.length+' mã chưa có số lượng / tháng bắt đầu'+(L0.some(function(r){ return r.g==="③"; })?' (hãng khác đang cung cấp)':'')+'. Bấm để xem và điền</summary><div class="tbl-wrap"><table class="fat">'+head+'<tbody>'+rowsH(L0)+'</tbody></table></div></details>':'')+
      '<div class="fahint">Bấm 1 dòng để sửa số lượng, tháng bắt đầu, giai đoạn, ghi chú. Dòng mờ là dòng chưa tính vào dự báo (thiếu số lượng / tháng bắt đầu, hoặc trượt / dừng).</div>';
  }
  function rowsH(L){
    return L.map(function(r){ var per=r.dur?r.qty/r.dur:0;
        return '<tr class="'+(r.inc?"":"off")+'" data-fa-edit="'+esc(r.id)+'" role="button" tabindex="0" title="'+esc((r.inFc||"")+(r.note?" · "+r.note:""))+'">'+
          '<td class="g" title="'+esc(GN[r.g])+'"><i class="fadot" style="background:'+GC[r.g]+'"></i>'+esc(GS[r.g])+'</td><td><b>'+esc(r.code)+'</b>'+(r.npp?'<small>'+esc(r.npp)+'</small>':'')+'</td>'+
          '<td class="r">'+(per?nfmt(Math.round(per*10)/10):"—")+'</td><td class="r">'+(r.n||"—")+'<small>'+esc(fmtStart(r.start))+'</small></td>'+
          '<td class="r">'+(r.inc?vnd(r.valFy):'<span class="na">—</span>')+'</td><td>'+(r.stage?esc(MTR(r.stage)):r.stSeed?'<span class="na" title="Theo file kế hoạch FY68 của nhà phân phối, chưa tính. Bấm để chọn giai đoạn.">'+esc(r.stSeed)+' (file KH)</span>':'—')+'</td></tr>'; }).join("");
  }
  /* ── hộp sửa / thêm ── */
  function dlg(){
    if(DL) return DL;
    DL=document.createElement("div"); DL.className="dlg"; DL.id="fa-dlg"; DL.hidden=true;
    DL.innerHTML='<div class="box wide" role="dialog" aria-modal="true" aria-labelledby="fa-t"><h4 id="fa-t"></h4><div id="fa-b"></div></div>';
    document.body.appendChild(DL);
    DL.addEventListener("click",function(e){ if(e.target===DL){ close(); return; } var b=e.target.closest("button"); if(!b) return; if(b.dataset.fd==="cancel") close(); else if(b.dataset.fd==="save") save(); else if(b.dataset.fd==="del") del(); else if(b.dataset.fd==="del2") del(true); });
    DL.addEventListener("input",function(){ est(); });
    DL.addEventListener("keydown",function(e){ if(e.key==="Escape"){ e.stopPropagation(); close(); } });
    return DL;
  }
  function close(){ if(DL) DL.hidden=true; E=null; }
  /* v34 (02/12/2026): giai đoạn / tiến độ từ TBMT trở đi do hệ thống tự chuyển ⇒ ô chọn khoá (trừ giá trị đang có) — khớp máy chủ fuFcSave AUTO_STAGE */
  var FA_AUTO={ "Đang dự thầu":1, "Đã trúng thầu":1, "Trượt thầu":1, "Đã ra HSMT":1, "Đang chấm thầu":1, "Đã có KQLCNT":1 };
  function opts(list, cur, blank){ return (blank?'<option value="">'+blank+'</option>':'')+(list||[]).map(function(x){ var au=FA_AUTO[x] && x!==cur; return '<option value="'+esc(x)+'"'+(x===cur?" selected":"")+(au?" disabled":"")+'>'+esc(MTR(x))+(au?" · tự động":"")+'</option>'; }).join(""); }
  function mi(s){ var m=/^(\d{1,2})\/(\d{4})$/.exec(s||""); return m ? (+m[2])*12+(+m[1]-1) : 0; }
  function monthVal(s){ var m=/^(\d{1,2})\/(\d{4})$/.exec(s||""); return m ? m[2]+"-"+String(m[1]).padStart(2,"0") : ""; }
  function open(id, h){
    var r=id ? R.filter(function(x){ return x.id===id; })[0] : null; if(id && !r) return;
    dlg(); var pv=r ? r.kenh==="Tư nhân" : isPv(h && h.f);
    E={ r:r, h:h, pv:pv, err:"" };
    var lock=r && r.g==="①", hn=r ? r.hosp : h.name;
    document.getElementById("fa-t").textContent = r ? (lock ? "Hợp đồng đang chạy · "+r.code : "Sửa dự báo · "+r.code) : "Thêm mã dự báo"+(pv?" · cơ sở tư nhân":"");
    var st=pv ? S.priv : S.stages, L=S.lists||{};
    var html='<div class="fm"><div class="fsel"><div><b>'+esc(hn)+'</b><br><span>'+esc(r ? [r.grp||"Tư nhân", r.npp, r.tbmt?"Số TBMT "+r.tbmt:""].filter(Boolean).join(" · ") : (NEW[h.ni]?NEW[h.ni][0]:""))+'</span></div></div>';
    if(r && r.now) html+='<div class="hint" style="white-space:pre-line">'+esc(r.now)+'</div>';
    if(lock) html+='<div class="note">Dòng ① là hợp đồng MANI đang chạy (theo dữ liệu thầu của nhà phân phối / kết quả trúng thầu). Số lượng và hiệu lực lấy theo hợp đồng, không sửa. Ghi chú / tiến độ vẫn sửa được.</div>';
    else {
      if(!r && !pv) html+='<div><label class="l" for="fa-g">Nhóm</label><select class="inp" id="fa-g"><option value="③ Mở mới">③ Mở mới</option><option value="② Duy trì">② Duy trì</option></select></div>';
      html+='<div class="two"><div><label class="l" for="fa-code">Mã sản phẩm</label><input class="inp" id="fa-code" list="fa-codes" autocomplete="off" placeholder="vd. MSL28SH" value="'+esc(r?r.code:"")+'"></div>'+
        '<div><label class="l" for="fa-qty">Số lượng '+(pv?'ước tính sử dụng':'cả gói')+' (cái / sợi)</label><input class="inp" id="fa-qty" inputmode="numeric" value="'+esc(r&&r.qty?r.qty:"")+'"></div></div>'+
        '<div class="two"><div><label class="l" for="fa-start">Bắt đầu (tháng)</label><input class="inp" id="fa-start" type="month" value="'+esc(r?monthVal(r.start):"")+'"></div>'+
        '<div><label class="l" for="fa-dur">Hiệu lực / thời gian dùng (tháng)</label><input class="inp" id="fa-dur" inputmode="numeric" value="'+esc(r&&r.dur?r.dur:12)+'"></div></div>'+
        '<div class="faest" id="fa-est"></div>';
    }
    html+='<div class="two"><div><label class="l" for="fa-st">Giai đoạn bán hàng</label><select class="inp" id="fa-st">'+opts(st, r?r.stage:"", "—")+'</select></div>'+
      (pv ? '<div><label class="l" for="fa-due">Ngày dự kiến tiếp theo</label><input class="inp" id="fa-due" type="date" value="'+esc(r?r.due:"")+'"></div>' :
      '<div><label class="l" for="fa-pr">Tiến độ (phía bệnh viện)</label><select class="inp" id="fa-pr">'+opts(L.prog, r?r.prog:"", "—")+'</select></div>')+'</div>';
    if(!pv) html+='<div class="two"><div><label class="l" for="fa-co">Cơ hội</label><select class="inp" id="fa-co">'+opts(L.chance, r?r.chance:"", "—")+'</select></div>'+
      '<div><label class="l" for="fa-cf">Cấu hình</label><select class="inp" id="fa-cf">'+opts(L.cfg, r?r.cfg:"", "—")+'</select></div></div>'+
      '<div class="two"><div><label class="l" for="fa-br">Hãng đề xuất</label><input class="inp" id="fa-br" list="fa-brands" value="'+esc(r?r.brand:"")+'"></div>'+
      '<div><label class="l" for="fa-cr">Tiêu chí ưu tiên</label><select class="inp" id="fa-cr">'+opts(L.crit, r?r.crit:"", "—")+'</select></div></div>'+
      '<div><label class="l" for="fa-due">Ngày dự kiến tiếp theo</label><input class="inp" id="fa-due" type="date" value="'+esc(r?r.due:"")+'"></div>';
    html+='<div><label class="l" for="fa-note">Ghi chú</label><textarea class="inp" id="fa-note" rows="3" placeholder="Rào cản, người ủng hộ, việc cần làm tiếp…">'+esc(r?r.note:"")+'</textarea></div></div>'+
      '<div class="ft2"><span class="er" id="fa-er"></span>'+(r && /^S\|/.test(r.id)?'<button class="btn" type="button" data-fd="del">Xóa dòng</button>':'')+'<button class="btn" type="button" data-fd="cancel">Hủy</button><button class="btn pri" type="button" data-fd="save">Lưu</button></div>'+
      '<datalist id="fa-codes">'+Object.keys(S.prices).sort().map(function(c){ return '<option value="'+esc(c)+'">'; }).join("")+'</datalist>'+
      '<datalist id="fa-brands">'+(L.brand||[]).map(function(c){ return '<option value="'+esc(c)+'">'; }).join("")+'</datalist>';
    document.getElementById("fa-b").innerHTML=html; DL.hidden=false; est();
    var f0=DL.querySelector(lock?"#fa-note":"#fa-code, #fa-qty"); if(f0) setTimeout(function(){ f0.focus(); },30);
  }
  function v(id){ var e=document.getElementById(id); return e ? e.value : null; }
  /* ước tính ngay trên máy: SL / tháng × số tháng trong FY × giá */
  function est(){
    var box2=document.getElementById("fa-est"); if(!box2 || !S.fy) return;
    var code=String(v("fa-code")||"").trim().toUpperCase(), q=+String(v("fa-qty")||"").replace(/[^\d]/g,"")||0, d=+v("fa-dur")||12, st=v("fa-start")||"";
    var p=S.prices[code] ? S.prices[code][0] : 0;
    if(!p){ var c0=code.split(/[\/,;+]/)[0]; if(S.prices[c0]) p=S.prices[c0][0]; }
    var s0=st ? (+st.slice(0,4))*12+(+st.slice(5,7)-1) : 0, a=Math.max(s0, S.fy.m0), b=Math.min(s0+d-1, S.fy.m0+11), n=s0 && b>=a ? b-a+1 : 0;
    var per=d?q/d:0;
    box2.innerHTML = (q && s0) ? 'Số lượng / tháng <b>'+nfmt(Math.round(per*10)/10)+'</b> · <b>'+n+'</b> tháng trong '+fyLbl()+' · giá MMH '+(p?'<b>'+prc(p)+'</b>':'<span class="na">chưa có giá mã này</span>')+' ⇒ <b>'+vnd(per*n*p)+'</b>'
      : '<span class="na">Nhập số lượng và tháng bắt đầu để tính doanh số '+fyLbl()+'.</span>';
  }
  function post(body){
    return fetch(CRM_SURG,{ method:"POST", body:JSON.stringify(body), headers:{"Content-Type":"text/plain;charset=utf-8"}, redirect:"follow", credentials:"omit" })
      .then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .catch(function(e){ var url=CRM_SURG+"?"+Object.keys(body).map(function(k){ return encodeURIComponent(k)+"="+encodeURIComponent(body[k]==null?"":body[k]); }).join("&"); if(url.length<7500) return jsonp(url, 40000); throw e; });
  }
  function err(m){ var e=document.getElementById("fa-er"); if(e) e.textContent=m||""; }
  function save(){
    if(!E || S.saving) return;
    var t=FU.tk(); if(!t){ err("Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại."); return; }
    var r=E.r, h=E.h, body={ action:"fuFcSave", tk:t, rid:"fa"+Date.now().toString(36)+Math.random().toString(36).slice(2,6) };
    if(r) body.id=r.id; else { body.hosp=h.name; body.prov=NEW[h.ni]?NEW[h.ni][0]:""; body.fid=h.f && !/^U:/.test(h.f.id) ? h.f.id : ""; body.kenh=E.pv?/*vi*/"Tư nhân":/*vi*/"Thầu"; if(v("fa-g")) body.grp=v("fa-g"); }
    var lock=r && r.g==="①";
    if(!lock){
      var code=String(v("fa-code")||"").trim().toUpperCase(), q=String(v("fa-qty")||"").replace(/[^\d]/g,"");
      if(!code){ err("Nhập mã sản phẩm."); return; }
      if(!r && !q){ err("Nhập số lượng."); return; }
      body.code=code; body.qty=q; body.start=v("fa-start")||""; body.dur=v("fa-dur")||12;
    }
    ["st:stage","pr:prog","co:chance","cf:cfg","br:brand","cr:crit","due:due","note:note"].forEach(function(x){ var p=x.split(":"), val=v("fa-"+p[0]); if(val!=null) body[p[1]]=val; });
    S.saving=true; err("Đang lưu…");
    post(body).then(function(d){
      S.saving=false;
      if(d && d.ok){ close(); load(); return; }
      err((d&&d.error)||"Máy chủ chưa nhận cập nhật.");
    },function(e){ S.saving=false; err("Không lưu được ("+e.message+"). Thử lại."); });
  }
  function del(sure){
    if(!E || !E.r) return;
    if(!sure){ var b=DL.querySelector('[data-fd="del"]'); if(b){ b.textContent="Bấm lần nữa để xóa"; b.dataset.fd="del2"; } return; }
    var t=FU.tk(); S.saving=true; err("Đang xóa…");
    post({ action:"fuFcDel", tk:t, id:E.r.id, rid:"fd"+Date.now().toString(36) }).then(function(d){ S.saving=false; if(d && d.ok){ close(); load(); } else err((d&&d.error)||"Không xóa được."); },
      function(e){ S.saving=false; err("Không xóa được ("+e.message+")."); });
  }
  SB.addEventListener("click",function(e){
    var a=e.target.closest("[data-fa-add]"); if(a){ var h=HK[a.dataset.faAdd]||selH; if(h) open(null, h); return; }
    var r=e.target.closest("[data-fa-edit]"); if(r) open(r.dataset.faEdit, selH);
  });
  SB.addEventListener("keydown",function(e){ if(e.key!=="Enter") return; var r=e.target.closest("[data-fa-edit]"); if(r) open(r.dataset.faEdit, selH); });
  /* v43: Sales ước tính theo loại SP (dùng cho nhóm chưa có kết quả trúng thầu, vd. móc mở vùng bè) */
  function kindExp(){ if(!S.loaded) return {}; var x=split(scoped()), o={}; Object.keys(x.k).forEach(function(k){ o[k]={ v:x.k[k].exp, q:Math.round(x.q[k]||0) }; }); return o; }
  return { ensure:ensure, load:load, box:box, hospHtml:hospHtml, rowsOf:rowsOf, rows:function(){ return R; }, split:split, kindExp:kindExp, KN:KN, dX:dX, dLoad:dLoad, fl:flOf, flRows:flRows, fl3:fl3, fl3Row:fl3Row, pend:pend, loaded:function(){ return DENT ? !!DR.d : S.loaded; }, ver:function(){ return S.ver||0; }, gname:function(g){ return GN[g]||g||""; }, sum:sum, scoped:scoped, open:open, fyLbl:function(){ return fyLbl(); }, _S:S };
})();

/* ═════════ MỚI CẬP NHẬT (11/11/2026, người dùng: "thầu mới cập nhật không được hiển thị, không biết lúc nào gói đang theo dõi ra kết quả") ═════════
   Nguồn: backend crm-surgical ▸ fuNews (sổ TENDER MAP · GÓI MỚI — mỗi lượt đồng bộ mỗi giờ ghi gói lần đầu thấy / gói NPP đổi kết quả) + gói theo dõi đã khớp
   kết quả thầu (FU.results) + lần cập nhật của Sales 7 ngày. Nút chuông ở thanh trên: số = mục mới từ lần mở trước + gói theo dõi có kết quả chưa ghi.
   Bảng bên chế độ riêng (‹ để đóng); link thông báo ?new=1 mở thẳng. */
/* ═════════ THÔNG BÁO ĐẨY (03/12/2026, người dùng: "cập nhật thông báo ra ngoài màn hình") ═════════
   Tin thầu của tài khoản (gói / chủ đầu tư / tỉnh đang theo dõi, tự theo dõi HĐ hết hạn) + cập nhật trạng thái MỌI gói Theo dõi thầu có số TBMT (v55: theo hồ sơ đã tải, không chỉ gói NPP của MANI dự)
   = đúng các dòng "Thông báo của bạn" (RH_Notify) ⇒ Training Hub v3.62 (RH_TenderPush.gs) gửi Web Push 5 phút / lần, 06:30–21:30 (ngoài giờ gộp sáng hôm sau).
   Bật: Mới cập nhật ▸ thẻ "Thông báo trên máy này" hoặc menu tên ▸ Bật thông báo thầu. iPhone / iPad: phải mở bằng app đã cài (Thêm vào MH chính). */
var PUSH=(function(){
  var VAPID="BI6HyiX5a_bjysyRhpTXX02o0AWqCxtMVGcr3LKhxJUvRStnbGEM_-PYlSwUYMpcnlr8xWxh_MbhZcZ6_5Btnlw", LS="tm_push", S={busy:false, msg:""};
  function ios(){ return /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1); }
  function standalone(){ return (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone===true; }
  function supported(){ return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && window.isSecureContext; }
  function can(){ return !!FU.auth() && (supported() || ios()); }
  function on(){ try{ return localStorage.getItem(LS)==="1" && window.Notification && Notification.permission==="granted"; }catch(_){ return false; } }
  function key(){ var b=VAPID.replace(/-/g,"+").replace(/_/g,"/"), pad="=".repeat((4-b.length%4)%4), raw=atob(b+pad), a=new Uint8Array(raw.length); for(var i=0;i<raw.length;i++) a[i]=raw.charCodeAt(i); return a; }
  function reg(){ return navigator.serviceWorker.register("sw.js").then(function(){ return navigator.serviceWorker.ready; }); }
  function send(sub, op){ return FU.hub("rhPush",{tk:FU.tk(), sub:JSON.stringify(sub), op:op, app:"tender"}); }
  function toast(m){ var t=document.createElement("div"); t.className="tmtoast"; t.setAttribute("role","status"); t.textContent=m; document.body.appendChild(t); setTimeout(function(){ t.classList.add("out"); }, 4200); setTimeout(function(){ t.remove(); }, 4800); }
  function done(m){ S.busy=false; S.msg=m||""; if(m) toast(m); if(typeof NEWS!=="undefined" && NEWS.on()) renderSide(); }
  function enable(){
    if(S.busy) return;
    if(!supported()){ done(ios() && !standalone() ? "iPhone / iPad: bấm Chia sẻ ▸ Thêm vào MH chính, mở Tender Map từ biểu tượng đó rồi bật thông báo." : "Trình duyệt này không hỗ trợ thông báo. Hãy dùng Chrome / Edge / Safari bản mới."); return; }
    S.busy=true; if(typeof NEWS!=="undefined" && NEWS.on()) renderSide();
    Notification.requestPermission().then(function(p){
      if(p!=="granted"){ done("Trình duyệt chưa cho phép hiện thông báo. Mở cài đặt trang (biểu tượng ổ khóa cạnh địa chỉ) ▸ Thông báo ▸ Cho phép, rồi bật lại."); return; }
      return reg().then(function(r){ return r.pushManager.getSubscription().then(function(o){ return o || r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:key()}); }); })
        .then(function(sub){ return send(sub,"on"); })
        .then(function(d){ if(d && d.ok){ try{ localStorage.setItem(LS,"1"); }catch(_){} done("Đã bật thông báo thầu trên máy này."); } else done((d&&d.error)||"Chưa bật được thông báo."); });
    }).catch(function(e){ done("Chưa bật được thông báo ("+(e&&e.message||e)+")."); });
  }
  function off(){
    try{ localStorage.removeItem(LS); }catch(_){}
    if(!supported()){ done(""); return; }
    navigator.serviceWorker.getRegistration().then(function(r){ return r && r.pushManager.getSubscription(); })
      .then(function(sub){ if(sub){ send(sub,"off").catch(function(){}); return sub.unsubscribe(); } })
      .then(function(){ done("Đã tắt thông báo thầu trên máy này."); }, function(){ done("Đã tắt thông báo thầu trên máy này."); });
  }
  /* đăng ký còn trên máy ⇒ báo lại máy chủ 1 lần / phiên (đổi người đăng nhập, máy chủ đã gỡ, đăng ký mới của trình duyệt) */
  function resync(){
    if(!on() || !supported() || !FU.tk()) return;
    try{ if(sessionStorage.getItem("tm_push_sync")===FU.tk()) return; }catch(_){}
    reg().then(function(r){ return r.pushManager.getSubscription().then(function(o){ return o || r.pushManager.subscribe({userVisibleOnly:true, applicationServerKey:key()}); }); })
      .then(function(sub){ return send(sub,"on"); }).then(function(d){ if(d && d.ok) try{ sessionStorage.setItem("tm_push_sync", FU.tk()); }catch(_){} }, function(){});
  }
  function card(){
    if(!can()) return "";
    var o=on(), ip=ios() && !standalone();
    return '<div class="pshc'+(o?" on":"")+'"><div><b>Thông báo trên máy này</b><span>'+(o?"Đang bật (06:30–21:30). Màn hình hiện thông báo khi có tin thầu bạn theo dõi, hoặc khi gói đang theo dõi (có số TBMT) đổi trạng thái: đóng thầu, mở thầu, kết quả."
      : ip ? "iPhone / iPad: Chia sẻ ▸ Thêm vào MH chính, mở Tender Map từ biểu tượng đó rồi bật."
      : "Hiện thông báo trên màn hình khi gói bạn theo dõi có tin mới hoặc đổi trạng thái: đóng thầu, mở thầu, kết quả.")+'</span></div>'+
      '<button type="button" class="btn'+(o?"":" pri")+'" data-push="'+(o?"off":"on")+'"'+(S.busy?" disabled":"")+'>'+(S.busy?"Đang bật…":o?"Tắt":"Bật")+'</button></div>';
  }
  /* lời mời 1 lần / máy sau khi đăng nhập (không dùng confirm) */
  function nudge(){
    try{ if(on() || localStorage.getItem("tm_push_ask") || !can() || (window.Notification && Notification.permission==="denied") || document.getElementById("pshn") || (typeof GATE!=="undefined" && GATE.on())) return; }catch(_){ return; }
    var d=document.createElement("div"); d.id="pshn"; d.className="pshn"; d.setAttribute("role","dialog"); d.setAttribute("aria-label","Bật thông báo thầu");
    d.innerHTML='<b>Bật thông báo thầu trên máy này?</b><span>Khi gói bạn theo dõi có tin mới hoặc đổi trạng thái (đóng thầu, mở thầu, kết quả), thông báo hiện ra màn hình như tin nhắn.</span>'+
      '<div><button type="button" class="btn pri" data-pn="on">Bật</button><button type="button" class="btn" data-pn="later">Để sau</button></div>';
    document.body.appendChild(d);
    d.addEventListener("click",function(e){ var b=e.target.closest("[data-pn]"); if(!b) return; try{ localStorage.setItem("tm_push_ask", String(Date.now())); }catch(_){} d.remove(); if(b.dataset.pn==="on") enable(); });
  }
  document.addEventListener("click",function(e){ var b=e.target.closest("[data-push]"); if(!b) return; if(b.dataset.push==="on") enable(); else off(); });
  return { can:can, on:on, enable:enable, off:off, resync:resync, card:card, nudge:nudge };
})();
var NEWS=(function(){
  var S={ cols:[], rows:[], loaded:false, loading:false, err:"", base:"", last:"", on:false, f:"all", rh:[], rhLoading:false };
  /* 29/11/2026: thông báo thầu của chính người đăng nhập (hộp RH_Notify — cùng nội dung email sáng "Cập nhật thầu" + nút Nhắc tôi của Report Hub / CRM) */
  var RH_APPS=[/*vi*/"Theo dõi thầu",/*vi*/"Thông tin thầu MANI",/*vi*/"Theo dõi gói thầu"];
  function loadRh(){
    var t=FU.tk(); if(!t || S.rhLoading) return;
    S.rhLoading=true;
    FU.hub("rhNotifyList",{tk:t}).then(function(d){ S.rhLoading=false; if(d && d.ok){ S.rh=(d.items||[]).filter(function(n){ return RH_APPS.indexOf(n.app)>=0; }); S.rhOk=true; if(S.on) markRh(); } badge(); if(S.on) renderSide(); },
      function(){ S.rhLoading=false; });
  }
  function rhUnseen(){ return S.rh.filter(function(n){ return !n.seen; }); }
  function markRh(){ var L=rhUnseen(); if(!L.length) return; var ids=L.map(function(n){ return n.id; }); S.rhNew=ids.slice(); L.forEach(function(n){ n.seen=true; });
    FU.hub("rhNotifySeen",{tk:FU.tk(), ids:ids.join(",")}).then(function(){},function(){}); }

  var LS="tm_news_seen", SRC={HV:"Hùng Vĩ", IC:"iCare", KQ:"KQTT"}, TBI=null;
  function seen(){ try{ return localStorage.getItem(LS)||""; }catch(_){ return ""; } }
  function obj(a){ var o={}; S.cols.forEach(function(c,i){ o[c]=a[i]; }); o.t=String(o.chg||o.seen||""); var pv=provOf(o.prov,""); o.ni=pv?pv.n:-1; o.oi=pv?pv.o:""; o.mani=+o.mani===1; return o; }
  function load(){
    var t=FU.tk(); if(!t || S.loading) return Promise.resolve();
    loadRh();
    S.loading=true;
    return getJSON(CRM_SURG+"?action=fuNews&days=45&tk="+encodeURIComponent(t)).then(function(d){
      S.loading=false;
      if(d && d.ok){ S.cols=d.cols||[]; S.rows=(d.rows||[]).map(obj); S.base=d.base||""; S.last=d.last||""; S.loaded=true; S.err=""; if(S.on) markSeen(); }
      else S.err=(d&&d.error)||"Không đọc được mục Mới cập nhật.";
      badge(); if(S.on) renderSide();
    },function(e){ S.loading=false; S.err="Không đọc được mục Mới cập nhật ("+e.message+")."; badge(); if(S.on) renderSide(); });
  }
  function inScope(o){ if(o.ni>=0) return SCOPE.inProv(o.ni, o.oi, o.hosp); var p=SCOPE.own(); return !p || o.pic===p; }
  function rows(){ return S.rows.filter(inScope); }
  function hOf(o){
    if(o._h!==undefined) return o._h;
    if(!TBI || TBI.n!==PKGS.length){ TBI={n:PKGS.length, m:{}}; PKGS.forEach(function(p){ if(p.h && p.tbmt) TBI.m[tbNorm(p.tbmt)]=p.h; }); }
    var h=o.tbmt ? TBI.m[tbNorm(o.tbmt)]||null : null;
    if(!h){ var f=FU.fac({fid:"", hosp:o.hosp, prov:o.prov, addr:"", ll:""}); if(f) h=hospOf(f); }
    o._h=h; return h;
  }
  function followed(h){ return !!h && !!h.f && FU.items().some(function(c){ return c.f && c.f.id===h.f.id && ((c.stage>=1&&c.stage<=6)||(c.stage>=11&&c.stage<=14)); }); }
  function count(){ var sn=seen(); return rows().filter(function(o){ return o.t>sn; }).length + FU.results().length + rhUnseen().length; }
  function badge(){
    var b=document.getElementById("news"); if(!b) return; var a=FU.auth(); b.hidden=!a; if(!a) return;
    var n=count(), e=b.querySelector(".n"); e.textContent=n>99?"99+":String(n); e.hidden=!n;
    b.classList.toggle("on", S.on); b.setAttribute("aria-pressed", S.on?"true":"false"); b.title="Mới cập nhật"+(n?" · "+n+" mục mới":"");
  }
  function markSeen(){ var mx=S.rows.reduce(function(a,o){ return o.t>a?o.t:a; }, seen()); try{ localStorage.setItem(LS, mx); }catch(_){} }
  function open(){ S.on=true; S.prev=seen(); S.rhNew=[]; markRh(); if(!S.loaded && !S.loading) load(); else markSeen(); if(MQ.matches) SHEET.to("full"); renderSide(); SB.scrollTop=0; badge(); }
  function close(quiet){ if(!S.on) return; S.on=false; badge(); if(!quiet) renderSide(); }
  function rt(o){
    if(o.res==="Pending") return [(SRC[o.src]||o.src)+" đang dự thầu","warn"];
    if(o.src==="KQ") return o.mani ? ["MANI trúng","ok"] : ["Hãng khác trúng","bad"];
    return o.res==="Win" ? ["MANI trúng · "+(SRC[o.src]||o.src),"ok"] : [(SRC[o.src]||o.src)+" trượt","bad"];
  }
  function dayLbl(t){ var d=String(t).slice(0,10), n=new Date(), iso=function(x){ return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0"); };
    var td=iso(n); n.setDate(n.getDate()-1); var yd=iso(n); return d===td?"Hôm nay":d===yd?"Hôm qua":d2(d); }
  /* v63 (13/12/2026, người dùng: "bố cục lại cho gọn, clear hơn"): thẻ thông báo = nhãn loại + giờ · tiêu đề · nội dung theo GÓI THẦU
     (bệnh viện · số TBMT ⇒ mỗi NPP 1 dòng: trúng / không trúng / dự thầu n phần + tên phần), dòng khác gọn ≤ 3 + "Xem thêm". */
  var RHST={"TRÚNG":["Trúng","ok"],"không trúng":["Không trúng","bad"],"dự thầu":["Đang dự thầu","warn"]};
  function rhParse(l){
    l=String(l).replace(/^•\s*/,"");
    var m=/^(Hùng Vĩ|I-Care|Meci|S\.P\.I|Nam Dũng|Việt Thái) (TRÚNG|không trúng|dự thầu) · (.+?) · (IB\d{8,12})(?: phần (PP\d+))?(?: · (.+))?$/.exec(l);
    if(m) return {k:"npp", npp:m[1], st:m[2], inv:m[3], no:m[4], lot:m[5]||"", ln:m[6]||""};
    m=/^Trúng thầu MANI · (.+?) · (.+)$/.exec(l); if(m) return {k:"win", inv:m[1], t:m[2]};
    m=/^Mời thầu có (.+?) · (.+?) · đóng thầu (.+)$/.exec(l); if(m) return {k:"open", inv:m[2], t:m[1], close:m[3]};
    return {k:"txt", t:l};
  }
  function rhHosp(inv, no){
    var h=null; try{ h=hOf({tbmt:no||"", hosp:inv, prov:""}); }catch(_){}
    if(!h && inv){ var k=nk(inv), c=HOSP.filter(function(x){ return nk(x.name)===k; }); if(c.length===1) h=c[0]; }
    return h ? ' data-fh="'+esc(h.key)+'" role="button" tabindex="0" title="Mở bệnh viện trên bản đồ"' : ''; }
  function rhCard(n, KL, isNew){
    var lk=n.url ? (n.url.indexOf(location.origin+location.pathname)===0 ? ' href="'+esc(n.url)+'"' : ' href="'+esc(n.url)+'" target="_blank" rel="noopener"') : '';
    var at=String(n.at||""), when=at.slice(8,10)+"/"+at.slice(5,7)+" "+at.slice(11,16);
    var title=String(n.title||"").replace(/^Thông tin thầu MANI:\s*/,"");
    var L=String(n.text||"").split("\n").filter(Boolean), more="", body="";
    if(L.length && /^… và \d+/.test(L[L.length-1])) more=L.pop().replace(/^…\s*/,"");
    var P=L.map(rhParse), G={}, order=[], rest=[];
    P.forEach(function(x){ if(x.k==="txt"){ rest.push(x.t); return; } var key=x.inv+"|"+(x.no||""); if(!G[key]){ G[key]={inv:x.inv, no:x.no||"", it:[]}; order.push(key); } G[key].it.push(x); });
    order.forEach(function(key){
      var g=G[key], by={}, nn=[];
      g.it.forEach(function(x){ if(x.k==="npp"){ if(!by[x.npp]){ by[x.npp]={}; nn.push(x.npp); } (by[x.npp][x.st]=by[x.npp][x.st]||[]).push(x.ln||x.lot); } });
      var rows=[];
      nn.forEach(function(np){ ["TRÚNG","không trúng","dự thầu"].forEach(function(st){ var a=by[np][st]; if(!a) return; var S2=RHST[st];
        var nm=a.filter(Boolean), sh=nm.slice(0,4);
        rows.push('<div class="rr"><span class="st '+S2[1]+'">'+S2[0]+'</span><b>'+esc(np)+'</b><span class="rl">'+a.length+' phần</span></div>'+
          (sh.length?'<ul class="rls">'+sh.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join("")+(nm.length>4?'<li class="mut">+ '+(nm.length-4)+' phần khác</li>':'')+'</ul>':'')); }); });
      g.it.forEach(function(x){
        if(x.k==="win") rows.push('<div class="rr"><span class="st ok">MANI trúng</span><span class="rl">'+esc(x.t)+'</span></div>');
        if(x.k==="open") rows.push('<div class="rr"><span class="st warn">Mời thầu</span><span class="rl">'+esc(x.t)+' · đóng thầu '+esc(x.close)+'</span></div>');
      });
      body+='<div class="rg"><div class="rgh"><span class="a"'+rhHosp(g.inv, g.no)+'>'+esc(g.inv)+'</span>'+(g.no?'<span class="no">'+esc(g.no)+'</span>':'')+'</div>'+rows.join("")+'</div>';
    });
    if(rest.length){
      var vis=rest.slice(0,3), hid=rest.slice(3);
      body+='<ul class="rl2">'+vis.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join("")+'</ul>'+
        (hid.length?'<details class="rmore"><summary>Xem thêm '+hid.length+' dòng</summary><ul class="rl2">'+hid.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join("")+'</ul></details>':'');
    }
    if(more) body+='<div class="nwb mut">'+esc(more)+(lk?' · <a'+lk+'>mở file</a>':'')+'</div>';
    return '<div class="nwi rhc'+(isNew?" nu":"")+'"><div class="rht"><span class="tg">'+esc(KL[n.kind]||n.app)+'</span><span class="mut">'+esc(when)+'</span></div>'+
      '<div class="rti">'+(lk?'<a'+lk+'>'+esc(title)+'</a>':esc(title))+'</div>'+body+'</div>';
  }
  function side(){
    var t=document.getElementById("sh-t"), s=document.getElementById("sh-s"), sn=S.prev!=null?S.prev:seen();
    t.innerHTML='<button class="sbk" data-nx="1" title="Đóng mục Mới cập nhật">‹</button>Mới cập nhật';
    s.textContent=(SCOPE.pic()?"Địa bàn "+SCOPE.pic()+" · ":"")+"45 ngày gần nhất"+(S.last?" · dữ liệu thầu đồng bộ lúc "+S.last.slice(11,16)+" "+d2(S.last.slice(0,10)):"");
    var html=(typeof PUSH!=="undefined" ? PUSH.card() : '')+(S.err?'<div class="note err">'+esc(S.err)+'</div>':'');
    /* ⓪ thông báo thầu của bạn (RH_Notify) — đúng nội dung email sáng "Cập nhật thầu" */
    if(S.rh.length){
      var nw=S.rhNew||[], KL={area:"Gói thầu đang theo dõi",snap:"Gửi email ngay",early:"Báo trước",stage:"Đổi nhóm khách hàng",auto:"Tự cập nhật",result:"Có kết quả",remind:"Nhắc ngày dự kiến",news:"Gói mới",week:"Tổng hợp tuần",book:"Thông tin thầu MANI","new":"Tin mới",digest:"Gói đã tải"};
      html+=sec("nw-rh","Thông báo của bạn",S.rh.length+" mục · 60 ngày",S.rh.slice(0,30).map(function(n){ return rhCard(n, KL, nw.indexOf(n.id)>=0); }).join(""), true);
    }
    /* ① gói đang theo dõi đã có kết quả (khớp số TBMT / cùng cơ sở sau ngày bắt đầu theo dõi) */
    var R=FU.results();
    if(R.length) html+='<h3>Gói đang theo dõi đã có kết quả · '+R.length+'</h3>'+R.map(function(x){ var c=x.c, r=x.r;
      return '<div class="nwi"><div class="nwh"><span class="a" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0">'+esc(c.f.name)+'</span><span class="st '+(r.mani?"ok":"bad")+'">'+(r.mani?"MANI trúng":"Hãng khác trúng")+'</span></div>'+
        '<div class="nwb">'+esc(NEW[c.f.ni][0])+' · '+esc(c.last.pkg||c.id)+' · '+esc(MTR(c.pic))+'</div><div class="nwb">'+esc(FU.resTxt(r))+'</div>'+
        '<div class="autost">Hệ thống tự ghi kết quả '+(r.mani?"Đã trúng thầu":"Trượt thầu")+' ở lượt đồng bộ kế tiếp (mỗi giờ).</div></div>'; }).join("");
    /* ② kết quả thầu mới (sổ gói mới của backend) */
    var L=rows(), cnt={all:L.length, ok:0, bad:0, warn:0};
    L.forEach(function(o){ cnt[rt(o)[1]]++; });
    var Lf=S.f==="all" ? L : L.filter(function(o){ return rt(o)[1]===S.f; });
    html+='<h3>Kết quả thầu mới · '+L.length+'</h3>';
    if(L.length) html+='<div class="seg nwf">'+[["all","Tất cả"],["ok","MANI trúng"],["bad","Hãng khác / trượt"],["warn","NPP dự thầu"]].map(function(o){ return '<button type="button" data-nf="'+o[0]+'" class="'+(S.f===o[0]?"on":"")+'">'+o[1]+' <b>'+cnt[o[0]]+'</b></button>'; }).join("")+'</div>';
    if(!S.loaded && S.loading) html+='<div class="empty">Đang đọc…</div>';
    else if(!L.length) html+='<div class="note">'+(S.base ? 'Hệ thống bắt đầu ghi nhận gói thầu mới từ <b>'+d2(S.base)+'</b> (mỗi giờ đối chiếu file Hùng Vĩ, iCare và kết quả trúng thầu toàn quốc). Chưa có gói mới trong 45 ngày ở phạm vi đang xem.' : 'Chưa có dữ liệu gói mới. Hệ thống ghi nhận từ lần đồng bộ kế tiếp (mỗi giờ).')+'</div>';
    var cur="";
    Lf.slice(0,80).forEach(function(o){
      var dl=dayLbl(o.t); if(dl!==cur){ cur=dl; html+='<div class="nwd">'+esc(dl)+'</div>'; }
      var h=hOf(o), r=rt(o), fol=followed(h), nu=o.t>sn;
      html+='<div class="nwi'+(nu?" nu":"")+'"><div class="nwh"><span class="a"'+(h?' data-fh="'+esc(h.key)+'" role="button" tabindex="0"':'')+'>'+esc(o.hosp)+'</span><span class="st '+r[1]+'">'+esc(r[0])+'</span></div>'+
        '<div class="nwb">'+esc(o.prov)+' · '+esc(SRC[o.src]||o.src)+(o.tbmt?' · '+esc(o.tbmt):'')+(o.mon?' · '+esc(MLS(o.mon)):'')+(o.prev?' · trước: '+esc(o.prev==="Pending"?"đang dự thầu":o.prev):'')+(fol?' · <b class="fol">Đang theo dõi</b>':'')+'</div>'+
        (o.sum?'<div class="nwb mut">'+esc(o.sum)+'</div>':'')+'</div>';
    });
    if(Lf.length>80) html+='<div class="cap">… và '+(Lf.length-80)+' gói khác.</div>';
    /* ③ Sales vừa cập nhật (7 ngày) */
    var F7=FU.feed(7);
    if(F7.length) html+=sec("nw-feed","Sales vừa cập nhật · 7 ngày",F7.length+" lần",'<div class="feed">'+F7.slice(0,15).map(function(o){ var r=o[0], c=o[1];
      return '<div class="it" data-fh="'+esc(hospOf(c.f).key)+'" role="button" tabindex="0"><span class="a">'+esc(c.f.name)+'</span><span><span class="sgt s'+r.stage+'">'+esc(FU.ST[r.stage]||"")+'</span></span><span class="b">'+esc(String(r.at).slice(8,10)+"/"+String(r.at).slice(5,7)+" "+String(r.at).slice(11,16))+' · '+esc(MTR(r.pic))+(r.note?' — '+esc(r.note.length>90?r.note.slice(0,88)+"…":r.note):'')+'</span></div>'; }).join("")+'</div>', false);
    SB.innerHTML=html;
  }
  document.addEventListener("click",function(e){
    var x=e.target.closest("#sh-t [data-nx]"); if(x){ close(); return; }
    var f=e.target.closest("#sb [data-nf]"); if(f && S.on){ S.f=f.dataset.nf; renderSide(); }
  });
  var bt=document.getElementById("news"); if(bt) bt.addEventListener("click",function(){ if(S.on) close(); else open(); });
  setInterval(function(){ if(FU.auth() && document.visibilityState==="visible") load(); }, 10*60000);
  return { load:load, open:open, close:close, badge:badge, side:side, on:function(){ return S.on; }, _S:S };
})();

/* ═════════ ĐỘ PHỦ (người dùng 11/11/2026) — biểu đồ tròn trong thẻ trên bản đồ, đổi theo tab ═════════
   Kết quả thầu: NPP theo địa bàn (Hùng Vĩ = địa bàn Viet Ha, iCare = địa bàn Khang; chọn PIC ⇒ 1 NPP)
     · Tỉnh  = tỉnh có ≥ 1 kết quả trúng của NPP (file NPP, trong kỳ) ÷ tỉnh NPP phụ trách
     · Bệnh viện = bệnh viện NPP trúng (file NPP, trong kỳ) ÷ bệnh viện có kết quả trúng ở KQTT toàn quốc (mọi năm, trong địa bàn; cộng bệnh viện NPP trúng mà KQTT chưa có)
   Theo dõi thầu: bệnh viện / tỉnh có gói theo dõi hoặc kế hoạch FY68 có giai đoạn ÷ bệnh viện có kết quả trúng (thị trường) / tỉnh trong địa bàn; tab Tư nhân ÷ khách tư nhân trong customer list
   Hoạt động: khách hàng đã chăm sóc trong kỳ (customer visiting, theo loại lượt đang chọn) ÷ khách trong customer list (1. CUSTOMER CODE) của PIC — công lập + tư nhân, bỏ NPP */
var COV=(function(){
  var NPPN={HUNGVI:"Hùng Vĩ", ICARE:"iCare"};
  function n(o){ return Object.keys(o).length; }
  function inT(t, ni, oi){ if(ni==null || ni<0) return false; var v=t.ni[ni]; return !!v && (v===1 || !oi || !!v[oi]); }
  /* v38 (03/12/2026, người dùng: "tỉnh đã trúng không cần lắm — hiển thị số lượng và thị phần, gọn"):
     Kết quả thầu ⇒ SỐ LƯỢNG TRÚNG THẦU theo nhóm lớn (dao cái · chỉ sợi) + THỊ PHẦN MANI theo số lượng; cùng kỳ, địa bàn, tỉnh đang chọn.
     v39 (người dùng: "thị phần sai, sao cứ 100%"): số liệu lấy từ kho Thị trường thầu · MMH (tender-info wMkShare — KQTT muasamcong MỌI HÃNG,
     dao + chỉ khâu) thay vì "Data xử lý" (chỉ dao, chưa có FY68) + file NPP (chỉ hàng MANI) ⇒ trước đây luôn 100%. */
  var MS={d:null, busy:false, at:0, err:""};
  try{ var ms0=JSON.parse(localStorage.getItem("tm_mks1")||"null"); if(ms0 && ms0.rows) MS.d=ms0; }catch(_){}
  function msLoad(){
    if(MS.busy || !FU.tk() || (MS.at && Date.now()-MS.at<30*60000)) return;
    MS.busy=true;
    getJSON(TENDER_INFO+"?action=wMkShare&tk="+encodeURIComponent(FU.tk())).then(function(d){
      MS.busy=false; MS.at=Date.now();
      if(d && d.ok && d.rows){ MS.d=d; MS.err=""; try{ localStorage.setItem("tm_mks1", JSON.stringify(d)); }catch(_){} }
      else MS.err=(d&&d.error)||"Chưa đọc được kho thị trường.";
      if(typeof refresh==="function") refresh();
    }, function(e){ MS.busy=false; MS.at=Date.now(); MS.err=e.message||"lỗi mạng"; if(typeof FA!=="undefined" && FA.box) FA.box(); });
  }
  function msTop(spec, grp){
    if(DENT){ if(!/nha khoa/i.test(spec)) return ""; return /trâm|khoan|dụng cụ|bít/i.test(grp) ? "dao" : "chi"; }
    if(/nha khoa/i.test(spec)) return "";
    return /^dao/i.test(grp) ? "dao" : /^chỉ/i.test(grp) ? "chi" : "";
  }
  /* v43 (04/12/2026, người dùng): thống kê đủ 5 nhóm ngoại khoa / nhãn khoa — dao · chỉ khâu · ghim da · kìm vi phẫu · móc mở vùng bè.
     Tô màu bản đồ (provShare / hospShare) vẫn theo dao + chỉ khâu như cũ. */
  var G5=[["dao","Dao nhãn khoa","cái",/^dao/i,"dao"],["chi","Chỉ khâu nhãn khoa","sợi",/^chỉ/i,"chi"],["ghim","Ghim da Manipler","cái",/ghim|đính da/i,"ghim"],
    ["kep","Kìm vi phẫu","cái",/kìm vi phẫu|kẹp vi phẫu/i,"forcep"],["moc","Móc mở vùng bè","cái",/móc/i,"hook"]];
  var SHN={ dao:MTR("dao"), chi:"chỉ khâu", ghim:"ghim da", kep:"kìm vi phẫu", moc:"móc mở vùng bè" };
  function msTop5(spec, grp){ if(DENT) return msTop(spec, grp); if(/nha khoa/i.test(spec)) return ""; for(var i=0;i<G5.length;i++) if(G5[i][3].test(grp||"")) return G5[i][0]; return ""; }
  function msNi(pv){ var k=nk(pv); return (k in NEWIDX) ? NEWIDX[k] : (k in OLD2NEW) ? OLD2NEW[k] : -1; }
  /* thị phần MANI theo tỉnh (STAT[i].sh) — cùng nguồn kho thị trường: mọi chỗ hiện "Thị phần MANI" (bản đồ màu, tỉnh, miền ở Hiệu quả NPP, Excel)
     đều đọc STAT ⇒ thay số cũ (Data xử lý + file NPP, luôn ~100%). Chưa đọc được kho ⇒ null (giữ cách cũ). Lọc nhóm con (Slit, Nylon…) theo tên nhóm. */
  function msSubOk(grp){ if(!F.sub) return true; var g=GK[F.sub]; if(!g) return true; var w=g.vi.replace(/^(Dao|Chỉ)\s+/i,"").split(/\s+/)[0]; return new RegExp(w,"i").test(grp); }
  /* dòng tỉnh × nhóm sản phẩm (rows) trong phạm vi đang xem: tỉnh chia theo bệnh viện (Hà Nội) ⇒ chỉ lấy phần của người đó, tính theo tỉ lệ số lượng ở các bệnh viện (hrows) */
  var MR={};
  function msRows(){
    var d=MS.d, h=SCOPE.part(); if(!d) return []; if(h<0 || !d.hrows) return d.rows;
    if(MR.d===d && MR.p===SCOPE.pic()) return MR.v;
    var C={}, H={}, X={}; d.cols.forEach(function(c,i){ C[c]=i; }); d.hcols.forEach(function(c,i){ H[c]=i; });
    d.hrows.forEach(function(r){ if(msNi(r[H.prov])!==h) return; var k=r[H.ym]+"|"+r[H.prov]+"|"+r[H.spec]+"|"+r[H.grp], x=X[k]=X[k]||[0,0,0], q=+r[H.q]||0; x[0]+=q; if(SCOPE.inProv(h, "", r[H.name])){ x[1]+=q; x[2]+=+r[H.mq]||0; } });
    var out=[]; d.rows.forEach(function(r){ if(msNi(r[C.prov])!==h){ out.push(r); return; } var x=X[r[C.ym]+"|"+r[C.prov]+"|"+r[C.spec]+"|"+r[C.grp]]; if(!x || !x[0]){ out.push(r); return; } if(!x[1]) return;
      var o=r.slice(), t=x[1]/x[0], m=+r[C.mq]||0; o[C.q]=(+r[C.q]||0)*t; o[C.mq]=x[2]; o[C.v]=(+r[C.v]||0)*t; o[C.mv]=m ? (+r[C.mv]||0)*Math.min(1, x[2]/m) : 0; out.push(o); });
    MR={ d:d, p:SCOPE.pic(), v:out }; return out;
  }
  function provShare(){
    msLoad(); var d=MS.d; if(!d) return null;
    var C={}, out=[]; d.cols.forEach(function(c,i){ C[c]=i; });
    msRows().forEach(function(r){
      var ym=+r[C.ym], top=msTop(r[C.spec]||"", r[C.grp]||""); if(!top || (F.cat!=="all" && F.cat!==top) || !msSubOk(r[C.grp]||"")) return;
      var y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return;
      var ni=msNi(r[C.prov]); if(ni<0 || !SCOPE.inProv(ni, "")) return;
      var x=out[ni]=out[ni]||{m:0,t:0,k:{}}, y=x.k[top]=x.k[top]||{m:0,t:0}; x.t+=+r[C.q]||0; x.m+=+r[C.mq]||0; y.t+=+r[C.q]||0; y.m+=+r[C.mq]||0;   /* người dùng 03/12/2026: thị phần theo SỐ LƯỢNG (cái · sợi), không theo giá trị */
    });
    return out;
  }
  /* thị phần MANI từng bệnh viện (HSH) theo số lượng — hrows của kho (tên bệnh viện mới nhất / tên trong nguồn) khớp bệnh viện trên bản đồ: cùng tỉnh + cùng tên (hkey) hoặc tên gần đúng */
  var HMATCH={};
  function hospOf(ni, nm){
    var k=ni+"|"+hkey(nm); if(k in HMATCH) return HMATCH[k];
    var h=HK[k] || (HBYP[ni]||[]).filter(function(x){ return sameName(x.name, nm); })[0] || null;
    return (HMATCH[k]=h);
  }
  function hospShare(){
    var d=MS.d; if(!d || !d.hrows) return null;
    var C={}, out={}; d.hcols.forEach(function(c,i){ C[c]=i; });
    d.hrows.forEach(function(r){
      var ym=+r[C.ym], top=msTop(r[C.spec]||"", r[C.grp]||""); if(!top || (F.cat!=="all" && F.cat!==top) || !msSubOk(r[C.grp]||"")) return;
      var y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return;
      var ni=msNi(r[C.prov]); if(ni<0 || !SCOPE.inProv(ni, "", r[C.name])) return;
      var h=hospOf(ni, r[C.name]) || (r[C.src] ? hospOf(ni, r[C.src]) : null); if(!h) return;
      var x=out[h.key]=out[h.key]||{m:0,t:0}; x.t+=+r[C.q]||0; x.m+=+r[C.mq]||0;
    });
    return out;
  }
  /* v69 (17/12/2026, người dùng: "vào 1 bệnh viện mà thị phần vẫn theo tỉnh — sai; tìm theo tỉnh thì theo tỉnh, xem cơ sở thì theo cơ sở"):
     đang mở chi tiết 1 cơ sở ⇒ số lượng trúng + thị phần MANI CHỈ của cơ sở đó (hrows của kho khớp tên / tên cũ của cơ sở). */
  function winH(d, h){
    var T={}, CH={}; (d.hcols||[]).forEach(function(c,i){ CH[c]=i; });
    (d.hrows||[]).forEach(function(r){
      var ym=+r[CH.ym], top=msTop5(r[CH.spec]||"", r[CH.grp]||""); if(!top || (F.cat!=="all" && F.cat!==top)) return;
      var y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return;
      var ni=msNi(r[CH.prov]); if(ni!==h.ni) return;
      var x=hospOf(ni, r[CH.name]) || (r[CH.src] ? hospOf(ni, r[CH.src]) : null); if(!x || x.key!==h.key) return;
      var t=T[top]=T[top]||{q:0, mq:0}; t.q+=+r[CH.q]||0; t.mq+=+r[CH.mq]||0;
    });
    var GL = DENT ? [["dao",TOPS.dao.name,TOPS.dao.u],["chi",TOPS.chi.name,TOPS.chi.u]] : G5.filter(function(g){ return F.cat==="all" || F.cat===g[0]; });
    var it=GL.filter(function(g){ return T[g[0]] && T[g[0]].q>0; }).map(function(g){ var k=g[0], x=T[k], nm=g[1].replace(/ nhãn khoa$/,"");
      return {g:k, a:x.mq, b:x.q, sh:1, nm:nm, u:g[2], t:nm+" · "+h.name+": trúng "+nfmt(x.q)+" "+g[2]+", MANI "+nfmt(x.mq)+" ("+Math.round(x.mq/x.q*100)+"% số lượng)"}; });
    var pk2=it.filter(function(x){ return x.g==="dao"||x.g==="chi"; }); if(!pk2.length) pk2=it;
    return { h:"Số lượng trúng thầu · thị phần MANI", sub:periodLabel()+' · '+h.name+' · kết quả trúng thầu muasamcong, mọi hãng'+(it.length?"":" (cơ sở chưa có kết quả trúng thầu trong kỳ)"), it:it, kind:"sh", hosp:1,
      pill: pk2.length ? "Thị phần MANI ở cơ sở "+pk2.slice(0,2).map(function(x){ return esc(DENT ? (x.g==="dao"?"dụng cụ":"vật liệu") : SHN[x.g]||x.nm)+' <b>'+Math.round(x.b?x.a/x.b*100:0)+'%</b>'; }).join(" · ") : "Thị phần MANI ở cơ sở —" };
  }
  function win(){
    msLoad();
    var d=MS.d, T={}, place = sel>=0 ? NEW[sel][0] : (SCOPE.pic() ? "địa bàn "+SCOPE.pic() : "toàn quốc");
    if(d && selH && !selH.acc && selH.ni!=null && selH.ni>=0) return winH(d, selH);
    if(!d) return { h:"Số lượng trúng thầu · thị phần MANI", sub:MS.busy?"Đang đọc dữ liệu thị trường thầu…":(MS.err||"Chưa có số liệu"), it:[], kind:"sh", pill:"Thị phần MANI…" };
    var C={}; d.cols.forEach(function(c,i){ C[c]=i; });
    msRows().forEach(function(r){
      var ym=+r[C.ym], top=msTop5(r[C.spec]||"", r[C.grp]||""); if(!top || (F.cat!=="all" && F.cat!==top)) return;
      var y=Math.floor(ym/100), mo=ym%100, pk={ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" };
      if(!inPeriod(pk)) return;
      var ni=msNi(r[C.prov]); if(ni<0 || (sel>=0 && ni!==sel) || !SCOPE.inProv(ni, "")) return;
      var x=T[top]=T[top]||{q:0, mq:0, v:0, mv:0}; x.q+=+r[C.q]||0; x.mq+=+r[C.mq]||0; x.v+=+r[C.v]||0; x.mv+=+r[C.mv]||0;
    });
    var GL = DENT ? [["dao",TOPS.dao.name,TOPS.dao.u],["chi",TOPS.chi.name,TOPS.chi.u]] : G5.filter(function(g){ return F.cat==="all" || F.cat===g[0]; });
    var ex = (!DENT && typeof FA!=="undefined" && FA.kindExp) ? FA.kindExp() : {};
    var it=GL.filter(function(g){ return (T[g[0]] && T[g[0]].q>0) || (ex[g[4]] && ex[g[4]].v>0); }).map(function(g){ var k=g[0], x=T[k]||{q:0,mq:0,v:0,mv:0}, nm=g[1].replace(/ nhãn khoa$/,""), e=ex[g[4]]||null;
      return {g:k, a:x.mq, b:x.q, sh:1, nm:nm, u:g[2], ex:x.q>0 ? null : e,
        t: x.q>0 ? nm+": trúng "+nfmt(x.q)+" "+g[2]+", MANI "+nfmt(x.mq)+" ("+Math.round(x.q?x.mq/x.q*100:0)+"% số lượng · "+Math.round(x.v?x.mv/x.v*100:0)+"% giá trị "+vnd(x.mv)+" / "+vnd(x.v)+")"
          : nm+': chưa có kết quả trúng thầu trong kỳ. Sales ước tính '+(e&&e.q?nfmt(e.q)+" "+g[2]+" · ":"")+vnd(e?e.v:0)}; });
    var pk2=it.filter(function(x){ return x.b>0 && (x.g==="dao"||x.g==="chi"); }); if(!pk2.length) pk2=it.filter(function(x){ return x.b>0; });
    return { h:"Số lượng trúng thầu · thị phần MANI", sub:periodLabel()+' · '+place+' · kết quả trúng thầu muasamcong, mọi hãng'+(it.length?"":" (chưa có kết quả trong kỳ)"), it:it, kind:"sh",
      pill: pk2.length ? "Thị phần MANI "+pk2.slice(0,2).map(function(x){ return esc(DENT ? (x.g==="dao"?"dụng cụ":"vật liệu") : SHN[x.g]||x.nm)+' <b>'+Math.round(x.b?x.a/x.b*100:0)+'%</b>'; }).join(" · ") : "Thị phần MANI —" };
  }
  function fu(){
    var d=FU.covData(); if(!d) return null;
    var it=[]; if(d.pv) it.push({a:d.h[0], b:d.h[1], l:"cơ sở tư nhân đang theo dõi", sh:"Cơ sở tư nhân theo dõi", t:"Số cơ sở tư nhân có cơ hội mua sắm đang theo dõi / số cơ sở tư nhân trong danh sách phụ trách"});
    else { it.push({a:d.h[0], b:d.h[1], l:"bệnh viện đang theo dõi", sh:"BV đang theo dõi", t:"Số bệnh viện có gói đang theo dõi (hoặc kế hoạch FY"+FY_NOW+" đã có giai đoạn) / số bệnh viện có mua qua thầu trong địa bàn"});
      if(sel<0) it.push({a:d.p[0], b:d.p[1], l:"tỉnh có gói theo dõi", sh:"Tỉnh có gói theo dõi", t:"Số tỉnh có gói đang theo dõi / số tỉnh trong địa bàn"}); }
    return { h:"Độ phủ theo dõi"+(d.pv?" · tư nhân":""), sub:(SCOPE.pic()?"Địa bàn "+SCOPE.pic():"Cả nhóm")+" · "+periodLabel(), it:it };
  }
  function act(){
    var d=ACT.cov2(); if(!d) return null;
    return { h:"Cơ sở đã gặp trong kỳ", sub:d.who+" · "+d.per, totSh:"Cơ sở đã gặp",
      it:[{a:d.pub[0], b:d.pub[1], l:"cơ sở công lập", t:"Số cơ sở công lập đã được chăm sóc trong kỳ / số cơ sở công lập trong danh sách phụ trách (CRM)"}, {a:d.pv[0], b:d.pv[1], l:"cơ sở tư nhân", t:"Số cơ sở tư nhân đã được chăm sóc trong kỳ / số cơ sở tư nhân trong danh sách phụ trách (CRM)"}],
      tot:d.all };
  }
  function get(){
    var o = F.view==="act" ? act() : F.view==="fu" ? fu() : (PKGS.length ? win() : null); if(!o) return null;
    var a=0, b=0; (o.tot ? [ {a:o.tot[0], b:o.tot[1]} ] : o.it.slice(0,1)).forEach(function(x){ a+=x.a; b+=x.b; });
    o.main = b ? a/b : 0; o.short = o.tot ? o.totSh : (o.it[0] ? o.it[0].sh : ""); return o;
  }
  function donut(v, sh){
    v=Math.max(0, Math.min(1, v||0)); var c=2*Math.PI*17, col = sh ? shareCol(Math.max(v,0.55)) : v>=0.7 ? "#1E7B4F" : v>=0.4 ? "#3A5CAA" : v>=0.2 ? "#C77700" : "#B42318";
    return '<svg class="dn" viewBox="0 0 44 44" width="44" height="44" aria-hidden="true"><circle cx="22" cy="22" r="17" fill="none" stroke="#E6EAEF" stroke-width="6"/>'+
      (v>0 ? '<circle cx="22" cy="22" r="17" fill="none" stroke="'+col+'" stroke-width="6" stroke-linecap="'+(v<1?"round":"butt")+'" stroke-dasharray="'+(c*v).toFixed(1)+' '+c.toFixed(1)+'" transform="rotate(-90 22 22)"/>' : '')+
      '<text x="22" y="25.5" text-anchor="middle"'+(v>=0.995?' style="font-size:9px"':'')+'>'+Math.round(v*100)+'%</text></svg>';
  }
  function html(o){
    /* v43: mỗi nhóm 1 dòng bấm được ⇒ danh sách bệnh viện (đang trúng · đang dự thầu · HĐ sắp hết) — V43.drill */
    if(o.kind==="sh") return '<div class="cov sh v43"><div class="fah"><b>'+esc(o.h)+'</b></div><div class="cvs">'+esc(o.sub)+'</div><div class="cvl">'+o.it.map(function(x){
      if(x.ex) return '<button class="cvx" type="button" data-v43g="'+x.g+'" title="'+esc(x.t)+'"><span class="nm">'+esc(x.nm)+'</span><span class="ex">chưa có kết quả trúng thầu · Sales ước tính '+(x.ex.q?nfmt(x.ex.q)+' '+esc(x.u)+' · ':'')+vnd(x.ex.v)+'</span></button>';
      var p=x.b ? x.a/x.b : 0;
      return '<button class="cvx" type="button" data-v43g="'+x.g+'" title="'+esc(x.t)+'"><span class="nm">'+esc(x.nm)+'</span><b class="q">'+nfmt(x.b)+' '+esc(x.u)+'</b>'+
        '<span class="ms"><i style="width:'+(p*100).toFixed(1)+'%"></i></span><b class="p">MANI '+Math.round(p*100)+'%</b></button>'; }).join("")+'</div></div>';
    return '<div class="cov"><div class="fah"><b>'+esc(o.h)+'</b></div><div class="cvs">'+esc(o.sub)+(o.tot?' · tổng <b>'+o.tot[0]+'/'+o.tot[1]+'</b> cơ sở phụ trách':'')+'</div><div class="cvr">'+o.it.map(function(x){
      return '<div class="cvi" title="'+esc(x.t)+'">'+donut(x.b ? x.a/x.b : 0)+'<div><b>'+nfmt(x.a)+'<span>/'+nfmt(x.b)+'</span></b><span>'+esc(x.l)+'</span></div></div>'; }).join("")+'</div></div>';
  }
  return { get:get, html:html, donut:donut, provShare:provShare, hospShare:hospShare, resetMatch:function(){ HMATCH={}; },
    ms:function(){ msLoad(); return MS.d; }, msTop5:msTop5, msRows:msRows, msNi:msNi, hospOf:hospOf, G5:G5 };
})();

/* ═════════ SO SÁNH THEO SALES (rà soát 11/11/2026 — quản lý xem hoạt động + hiệu quả từng Sales theo địa bàn phụ trách) ═════════
   Cột = PIC (TERR), dòng = chỉ số trong kỳ sp: Gặp khách (lượt viếng thăm · khách phụ trách đã gặp) · Theo dõi thầu (gói đang theo dõi · lần cập nhật ·
   gói > 30 ngày chưa cập nhật) · Kết quả (NPP trúng ở địa bàn · doanh số ước tính FY). Đang xem 1 tỉnh ⇒ chỉ tỉnh đó; đã chọn 1 PIC ⇒ chỉ cột đó.
   Dùng ở Hoạt động (kỳ của Hoạt động) và Theo dõi thầu (kỳ đang chọn). Bấm tên PIC ⇒ xem địa bàn PIC đó (quản lý). */
var SCORE=(function(){
  function colOf(p){ var t=TERR.filter(function(x){ return x.pic===p; })[0]; return t ? t.col : "#98A2B3"; }
  function html(sp, perLab){
    if(!FU.auth()) return "";
    var P=TERR.map(function(t){ return t.pic; }).filter(function(p){ return !SCOPE.pic() || p===SCOPE.pic(); });
    var a=ACT.loaded() ? ACT.picStats(sp) : null, f=FU.picStats(sp)||{}, w={}, ds={}, fr=(typeof FA!=="undefined" && FA.rows) ? FA.rows() : [];
    P.forEach(function(p){ w[p]={n:0, v:0}; ds[p]=0; });
    PKGS.forEach(function(p){ if(p.res!=="Win" || p.npp==="KQTT" || (sel>=0 && p.ni!==sel)) return; var d=pDate(p); if(!d || d<sp[0] || d>sp[1]) return;
      var o=SCOPE.ownerOf(p.ni, p.oi, null, p.h&&p.h.name); P.forEach(function(q){ if(SCOPE.ownOf(q)===o){ w[q].n++; w[q].v+=wonVal(p); } }); });
    fr.forEach(function(r){ if(!r.inc || (sel>=0 && r.ni!==sel)) return; var o=r.pic || (r.ni>=0 ? SCOPE.ownerOf(r.ni, "", null, r.hosp) : ""); P.forEach(function(q){ if(SCOPE.ownOf(q)===o) ds[q]+=r.valFy; }); });
    var n=P.length+1, g=function(t){ return '<tr class="g"><td colspan="'+n+'">'+t+'</td></tr>'; };
    var row=function(lab, fn, tip){ return '<tr><td'+(tip?' title="'+esc(tip)+'"':'')+'>'+lab+'</td>'+P.map(function(p){ return '<td class="r">'+fn(p)+'</td>'; }).join("")+'</tr>'; };
    var pct=function(x,y){ return y ? Math.round(x/y*100)+'%' : '—'; };
    return '<table class="tb2 scb"><thead><tr><th></th>'+P.map(function(p){ return '<th class="r'+(SCOPE.locked()?'':' click')+'" data-sc-pic="'+esc(p)+'" title="'+(SCOPE.locked()?'':'Bấm để xem riêng địa bàn '+esc(p))+'"><i class="dot" style="background:'+colOf(p)+'"></i> '+esc(p)+'</th>'; }).join("")+'</tr></thead><tbody>'+
      g('Gặp khách')+
      row('Lượt gặp khách', function(p){ return a&&a[p] ? nfmt(a[p].vis) : '—'; }, 'Lượt gặp khách đã thực hiện trong kỳ (CRM Surgical)')+
      row('Cơ sở phụ trách đã gặp', function(p){ var x=a&&a[p]; return x ? '<b>'+pct(x.met,x.tot)+'</b> <small>'+x.met+'/'+x.tot+'</small>' : '—'; }, 'Cơ sở trong danh sách phụ trách (không gồm nhà phân phối) đã có lượt gặp trong kỳ')+
      g('Theo dõi thầu / mua sắm')+
      row('Gói đang theo dõi', function(p){ return nfmt((f[SCOPE.ownOf(p)]||{}).open||0); }, 'Gói theo dõi + kế hoạch FY đã có giai đoạn, còn đang mở, ở địa bàn phụ trách')+
      row('Lần cập nhật trong kỳ', function(p){ return nfmt((f[SCOPE.ownOf(p)]||{}).upd||0); })+
      row('Gói &gt; 30 ngày chưa cập nhật', function(p){ var k=(f[SCOPE.ownOf(p)]||{}).stale||0; return k ? '<span class="st warn">'+k+'</span>' : '0'; }, 'Gói đang mở mà lần cập nhật cuối cách đây hơn 30 ngày')+
      g('Kết quả')+
      row('Nhà phân phối trúng ở địa bàn', function(p){ return w[p].n ? w[p].n+' gói · '+vnd(w[p].v) : '0'; }, 'Gói Hùng Vĩ / iCare trúng (theo ngày phê duyệt) trong kỳ ở địa bàn phụ trách')+
      row('Doanh số ước tính '+FA.fyLbl(), function(p){ return ds[p] ? '<b>'+vnd(ds[p])+'</b>' : '—'; }, 'Follow up by Account: doanh số nhà phân phối dự kiến trong FY')+
      '</tbody></table><div class="cap">'+esc(perLab)+' · theo địa bàn phụ trách'+(sel>=0?' · '+esc(NEW[sel][0]):'')+'</div>';
  }
  document.addEventListener("click",function(e){ var b=e.target.closest("[data-sc-pic]"); if(!b || SCOPE.locked()) return; e.stopPropagation(); SCOPE.set(SCOPE.pic()===b.dataset.scPic ? "" : b.dataset.scPic); }, true);
  return { html:html };
})();

/* ═════════ ĐỌC DỮ LIỆU ═════════ */
function jsonp(url, ms){
  return new Promise(function(res, rej){
    var cb="__wm"+Math.random().toString(36).slice(2), s=document.createElement("script"), done=false;
    var to=setTimeout(function(){ fin(); rej(new Error("hết giờ")); }, ms||30000);
    function fin(){ done=true; clearTimeout(to); try{ delete window[cb]; }catch(_){ window[cb]=undefined; } s.remove(); }
    window[cb]=function(d){ if(done) return; fin(); res(d); };
    s.onerror=function(){ if(done) return; fin(); rej(new Error("không tải được")); };
    s.src=url+(url.indexOf("?")<0?"?":"&")+"callback="+cb; document.head.appendChild(s);
  });
}
function getJSON(url){
  var pre=window.__PRE && window.__PRE[url];                                 /* đã tải sớm từ index.html ⇒ dùng lại (1 lần) */
  if(pre){ delete window.__PRE[url]; return pre.catch(function(){ return getJSON(url); }); }
  var ctl = window.AbortController ? new AbortController() : null, to = setTimeout(function(){ if(ctl) ctl.abort(); }, 30000);
  return fetch(url,{redirect:"follow", credentials:"omit", signal: ctl? ctl.signal : undefined}).then(function(r){ clearTimeout(to); if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
    .catch(function(){ clearTimeout(to); return jsonp(url, 30000); });
}
function loadOne(k, force){
  var fr = force ? "&fresh=1" : "";                                         /* nút Tải lại ⇒ máy chủ bỏ bản đệm 10 phút (MMH_WinMap v1.1) */
  if(k==="KQTT" && DENT){
    var tk0=(typeof FU!=="undefined" && FU.tk) ? FU.tk() : "";
    if(!tk0) return Promise.reject(new Error("đăng nhập để xem kết quả thầu nha khoa"));
    return getJSON(TENDER_INFO+"?action=wDentMap&tk="+encodeURIComponent(tk0)).then(function(d){
      if(d && d.ok && Array.isArray(d.cols) && Array.isArray(d.rows)) return { rows:{cols:d.cols, rows:d.rows}, meta:{exported:d.at, sheet:"SP liên quan · Nha khoa", n:d.rows.length} };
      throw new Error((d&&d.error)||"máy chủ chưa có kết quả thầu nha khoa");
    });
  }
  if(k==="KQTT") return getJSON(NPP.KQTT.url+"?action=kqttMap&from=202209"+fr).then(function(d){
    if(d && d.ok && Array.isArray(d.cols) && Array.isArray(d.rows)) return { rows:{cols:d.cols, rows:d.rows}, meta:{exported:d.exported, sheet:d.sheet, n:d.n} };
    throw new Error((d&&d.error)||"máy chủ chưa có dữ liệu kết quả trúng thầu");
  });
  return getJSON(NPP[k].url+"?action=winMap&from=202209"+fr).then(function(d){
    if(d && d.ok && d.v && Array.isArray(d.rows)) return { rows:d.rows, meta:{exported:d.exported, sheet:d.sheet} };
    // máy chủ chưa có action=winMap ⇒ trả feed mặc định (chỉ dao)
    if(d && Array.isArray(d.rows)) return { rows:d.rows, meta:{exported:(d.meta&&d.meta.exported)||"", lite:true} };
    throw new Error((d&&d.error)||"dữ liệu không đúng định dạng");
  });
}
function load(force){
  var ld=document.getElementById("load"); if(!PKGS.length){ ld.style.display=""; ld.textContent=DENT?"Đang đọc kết quả thầu nha khoa…":"Đang đọc dữ liệu 2 nhà phân phối và kết quả trúng thầu toàn quốc…"; }
  var errs=[];
  if(force && F.view==="fu") FU.load();
  return Promise.all(SRCS.map(function(k){
    return loadOne(k, force).then(function(r){ RAW[k]=r.rows; META[k]=r.meta; }).catch(function(e){ errs.push(NPP[k].name+" ("+e.message+")"); });
  })).then(function(){
    META.cached=null;
    LOADERR = errs.length ? "Không đọc được: "+errs.join(", ")+"." : "";
    if(errs.length<SRCS.length) IDB.set(LS_KEY, {at:new Date().toLocaleString(MLC), RAW:RAW, META:{HUNGVI:META.HUNGVI,ICARE:META.ICARE,KQTT:META.KQTT}});
    NETDONE=true; ld.style.display="none";
    rebuild();
  });
}
function rebuild(){
  buildPackages(); FU.inval();
  if(ACT.loaded()) ACT.build();
  if(selH){ var k=selH.key; selH=HK[k] || (/^F\|/.test(k) && FID[k.slice(2)] ? hospOf(FID[k.slice(2)]) : null); }
  refresh();
}
function refresh(){ var tp=document.getElementById("tip"); if(tp){ tp.style.opacity=0; tp._k=null; } computeStats(); paintMap(); renderSide(); if(typeof FA!=="undefined") FA.box(); FU.bar(); }

/* ═════════ THANH TRÊN · BỘ LỌC · ĐIỆN THOẠI ═════════
   Máy tính: chế độ · kỳ · Giá trị/SL ở thanh trên, nguồn / hãng / loại / gói / tô màu trong "Bộ lọc" (bảng thả xuống), bộ lọc đang bật = nhãn có ×.
   Điện thoại (≤ 820px): thanh trên chỉ còn logo · ô tìm · Bộ lọc; chế độ, kỳ, chỉ số, tiện ích chuyển vào bảng Bộ lọc (trượt từ dưới). */
function placeCtl(){
  var mob=MQ.matches, top=document.getElementById("top"), c=document.getElementById("hctl"), tl=document.getElementById("tools"), slot=document.getElementById("fslot");
  document.documentElement.classList.toggle("mob", mob);
  if(mob){ if(c.parentNode!==slot){ slot.appendChild(c); slot.appendChild(tl); } }
  else if(c.parentNode!==top){ top.insertBefore(c, document.getElementById("f-more")); top.insertBefore(tl, document.getElementById("fchips")); }
  var nb=document.getElementById("news");                                  /* chuông Mới cập nhật luôn ở thanh trên (điện thoại không giấu vào bảng Bộ lọc) */
  if(nb){ if(mob){ if(nb.parentNode!==top) top.insertBefore(nb, document.getElementById("f-more")); } else if(nb.parentNode!==tl) tl.insertBefore(nb, document.getElementById("reload")); }
  document.getElementById("fdrw-t").textContent = mob ? "Chế độ xem · bộ lọc" : "Bộ lọc";
  /* thẻ tỷ lệ / doanh số: máy tính nổi góc phải bản đồ; điện thoại nằm đầu bảng trượt (không che bản đồ — người dùng 11/11/2026) */
  var fb=document.getElementById("fabox"), sd=document.querySelector(".side");
  if(fb && sd){ if(mob){ if(fb.parentNode!==sd) sd.insertBefore(fb, document.getElementById("sb")); }
    else if(fb.parentNode!==document.querySelector(".mapcard")) document.querySelector(".mapcard").insertBefore(fb, document.getElementById("tip")); }
  fchips(); hdrH(); SHEET.apply();
}
var FD=(function(){
  var D=document.getElementById("fdrw"), B=D.querySelector(".fbox"), btn=document.getElementById("f-more");
  function place(){ if(MQ.matches){ B.style.left=""; B.style.top=""; return; } var r=btn.getBoundingClientRect(), w=B.offsetWidth||390; B.style.top=(r.bottom+8)+"px"; B.style.left=Math.max(12, Math.min(window.innerWidth-w-12, r.right-w))+"px"; }
  function open(){ D.hidden=false; place(); btn.setAttribute("aria-expanded","true"); var f=B.querySelector(".seg button.on, select, button"); if(f) f.focus(); }
  function close(){ if(D.hidden) return; D.hidden=true; btn.setAttribute("aria-expanded","false"); }
  btn.addEventListener("click",function(){ if(D.hidden) open(); else close(); });
  D.addEventListener("click",function(e){ if(e.target===D) close(); });
  document.getElementById("fdrw-x").onclick=close; document.getElementById("fdrw-ok").onclick=close;
  document.getElementById("f-reset").onclick=function(){ resetF("*"); renderFilters(); refresh(); };
  window.addEventListener("keydown",function(e){ if(e.key==="Escape" && !D.hidden){ close(); btn.focus(); e.stopImmediatePropagation(); } }, true);
  window.addEventListener("resize",function(){ if(!D.hidden) place(); });
  return { open:open, close:close };
})();
document.getElementById("fchips").addEventListener("click",function(e){
  if(e.target.closest("[data-fopen]")){ FD.open(); return; }
  var x=e.target.closest("[data-fx]"); if(!x) return; resetF(x.dataset.fx); renderFilters(); refresh();
});
document.getElementById("oldtog").addEventListener("change",function(e){ G.old.classList.toggle("off", !e.target.checked); try{ localStorage.setItem(LS_KEY+"_old", e.target.checked?"1":"0"); }catch(_){} });
if(MQ.addEventListener) MQ.addEventListener("change", placeCtl); else if(MQ.addListener) MQ.addListener(placeCtl);
if(window.ResizeObserver) new ResizeObserver(hdrH).observe(document.getElementById("top"));

/* ═════════ BẢN ĐỒ HOẠT ĐỘNG SALES (chế độ "Hoạt động") — CRM Surgical ▸ fuVisits / fuVisitLog / fuLocSave ═════════
   Customer visiting của nhóm Surgical (Viet Ha, Khang…) theo kỳ / quý / tháng. Mọi phiên email công ty xem được dữ liệu cả nhóm.
   Định vị địa bàn (1. CUSTOMER CODE): vị trí đã ghim (sheet TENDER MAP · VỊ TRÍ ĐỊA BÀN) ⇒ cơ sở trùng tên trong danh mục (csyt.js, toạ độ OSM)
   ⇒ cụm GPS ảnh viếng thăm (≥ 50% điểm trong 1,5 km) ⇒ cơ sở gần trùng tên ⇒ phường / quận trong địa chỉ ⇒ tâm tỉnh. Sai ⇒ "Ghim trên bản đồ" / "Gắn cơ sở". */
var ACT=(function(){
  var GREY="#A3AFBF";
  var SRC={ ghim:"đã ghim trên bản đồ", danhmuc:"cơ sở trong danh mục (tọa độ OpenStreetMap)", gps:"GPS của ảnh thăm bệnh viện", diachi:"phường / quận trong địa chỉ", tinh:"tâm tỉnh (chưa rõ vị trí)" };
  var S={ loaded:false, loading:false, err:"", d:null, pic:"all", per:"", type:"visit", st:"done", q:"", logs:{}, logBusy:{}, logAt:{}, pick:null, at:"", open:"", cov:"" };
  var A=[], R=[], BYF={};
  try{ S.srt=localStorage.getItem("tm_act_srt")||""; var pv0=localStorage.getItem("tm_act_pot"); S.pot = pv0==null ? true : pv0==="1"; }catch(_){}
  try{ S.per=""; S.type=localStorage.getItem("tm_act_type")||"visit"; S.st=localStorage.getItem("tm_act_st")||"done"; S.cov=localStorage.getItem("tm_act_cov")||""; }catch(_){}
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(_){} }
  function auth(){ return FU.auth(); }
  function load(){
    var t=FU.tk(); if(!t || S.loading) return;
    S.loading=true; S.err="";
    getJSON(CRM_SURG+"?action=fuVisits&from=2025-09-01&tk="+encodeURIComponent(t)).then(function(d){
      S.loading=false;
      if(d && d.ok){ S.d=d; S.loaded=true; S.cached=false; S.at=new Date().toLocaleString(MLC); build(); FU.inval(); IDB.set("act"+TSUF, {at:S.at, d:d});
        if(F.view!=="act" && !(document.activeElement && SB.contains(document.activeElement))) refresh(); }
      else if(d && d.code==="AUTH") S.err=d.error||"Cần đăng nhập email công ty.";
      else S.err=(d&&d.error)||"Không đọc được dữ liệu hoạt động từ CRM Surgical.";
      if(F.view==="act"){ renderFilters(); refresh(); if(S.open){ var h=HK["A|"+S.open]; S.open=""; if(h) selectHosp(h); } }
    },function(e){ S.loading=false; S.err="Không kết nối được CRM Surgical ("+e.message+")."; if(F.view==="act") refresh(); });
  }
  function ensure(){ if(auth() && (!S.loaded || S.cached) && !S.loading) load(); }
  function picCol(n){ for(var t=0;t<TERR.length;t++) if(TERR[t].pic===n) return TERR[t].col; return GREY; }
  /* Hoạt động chỉ tính PIC Sales phụ trách địa bàn (Viet Ha, Khang, Thang) — người dùng chốt 05/11/2026: bỏ lượt của quản lý / Admin / tài khoản TEST */
  function PICS(){ return TERR.map(function(t){ return t.pic; }); }
  function isSales(n){ return PICS().indexOf(n)>=0; }
  var TESTP=/^test\b/i;
  CACHE_ACT.then(function(c){ if(c && c.d && !S.loaded && auth()){ S.d=c.d; S.loaded=true; S.cached=true; S.at=c.at; build(); FU.inval(); refresh(); } });
  function isVisit(act){ return /^visit/i.test(act||""); }
  /* tên chuẩn: người dùng sửa (sheet) / bảng VM_STD ⇒ chuẩn hoá tự động (mở viết tắt, viết hoa đầu từ) */
  var ABBR=[[/^bvđk\s*/i,"Bệnh viện Đa khoa "],[/^bvdk\s*/i,"Bệnh viện Đa khoa "],[/^bvm\s+/i,"Bệnh viện Mắt "],[/^bv\.?\s*/i,"Bệnh viện "],[/^pkđk\s*/i,"Phòng khám Đa khoa "],[/^pkdk\s*/i,"Phòng khám Đa khoa "],
    [/^pkm\s+/i,"Phòng khám Mắt "],[/^pk\.?\s*/i,"Phòng khám "],[/^ttyt\s*/i,"Trung tâm Y tế "],[/^tt\.?\s+/i,"Trung tâm "]];
  function autoName(n){
    n=String(n||"").replace(/\s+/g," ").trim(); if(!n) return n;
    /* viết hoa đầu từ TRƯỚC (tên gõ toàn chữ hoa / thường), rồi mới mở viết tắt ⇒ "PK MẮT SÀI GÒN" thành "Phòng khám Mắt Sài Gòn" */
    if(n===n.toUpperCase() || n===n.toLowerCase()) n=n.toLowerCase().replace(/(^|[\s(\-\/])(\S)/g,function(m,a,b){ return a+b.toUpperCase(); });
    ABBR.forEach(function(x){ n=n.replace(x[0], x[1]); });
    n=n.replace(/\b(đk|dk)\b/gi,"Đa khoa").replace(/\btw\b/gi,"Trung ương").replace(/\btp\.?\s*hcm\b/gi,"TP. Hồ Chí Minh").replace(/\bhcm\b/gi,"Hồ Chí Minh");
    return n.replace(/^(\S)/,function(m){ return m.toUpperCase(); });
  }
  function nameOf(a){ return a.std || autoName(a.name); }
  /* công lập hay tư nhân: đã khớp cơ sở trong danh mục công lập ⇒ công lập; tên kiểu cơ quan nhà nước ⇒ công lập; còn lại ⇒ tư nhân */
  var PUB=/^(bệnh viện|trung tâm y tế|ttyt|bv)\b.*\b(tỉnh|trung ương|tw|thành phố|tp\.?|quận|huyện|thị xã|khu vực|quân y|quân đội|công an|bộ quốc phòng|đại học y|nhân dân)\b|\b(108|175|103|bạch mai|chợ rẫy|việt đức|hữu nghị|thống nhất|nhân dân gia định|nhân dân 115|đà nẵng|huế)\b|sở y tế|trung tâm y tế/i;
  var NOTFAC=/distributor|dealer|npp|đại lý|công ty|cty|bqp/i;
  function isDone(st){ return /^complete/i.test(st||""); }

  /* ── định vị 1 địa bàn ── */
  function locate(a){
    var pv=provOf(a.prov, a.addr); a.ni=pv?pv.n:null; a.oi=pv?pv.o:"";
    a.f=null; a.ll=null; a.src="tinh";
    if(a.ni==null) return;
    var L=a.loc, f=null, ll=null, src="";
    if(L && L[2] && FID[L[2]]){ f=FID[L[2]]; how="ghim"; }
    /* chỉ ghép vào cơ sở cùng loại công lập / tư nhân với bảng tên chuẩn (VM_STD): khách tư nhân "Mắt Thanh Bình" không được ghép vào "Mắt tỉnh Ninh Bình" */
    var own=function(x){ return x.src!=="crm"; }, same=function(x){ return !a.kind || a.kind==="npp" || (a.kind==="tn")===!!x.pv0; }, how="";
    if(L && L[0] && L[1]){ ll=[+L[1], +L[0]]; src="ghim"; }
    else if(f && f.ll){ ll=f.ll; src="danhmuc"; }
    var NM=[a.disp, a.name].concat(a.alt||[]).filter(function(x,i,arr){ return x && arr.indexOf(x)===i; });
    if(!f) NM.some(function(nm){ var k=fkey(nm), P=FBYP[a.ni]||[], fx=P.filter(function(x){ return own(x) && fkey(x.name)===k; })[0], h2="ten";
      if(!fx){ fx=P.filter(function(x){ return own(x) && same(x) && x.alias.some(function(al){ return fkey(al)===k; }); })[0]; h2="tenphu"; }
      if(fx){ f=fx; how=h2; if(!ll && fx.ll){ ll=fx.ll; src="danhmuc"; } } return !!fx; });
    if(!ll && a.gps && a.gps[3]>=1 && a.gps[3]/a.gps[2]>=0.5){ ll=[a.gps[1], a.gps[0]]; src="gps"; }
    if(!f) NM.some(function(nm){ var fz=(FBYP[a.ni]||[]).filter(function(x){ return own(x) && same(x) && sameName(x.name, nm); })[0]; if(fz){ f=fz; how="gan"; if(!ll && fz.ll){ ll=fz.ll; src="danhmuc"; } } return !!fz; });
    if(!ll && a.addr){ var an=anchorOf({name:a.name, address:a.addr, ni:a.ni, oi:a.oi}); if(an.ll){ ll=an.ll; src="diachi"; if(an.o) a.oi=an.o; } }
    if(!ll && a.gps){ ll=[a.gps[1], a.gps[0]]; src="gps"; }
    a.f=f; a.fhow=how; a.ll=ll; a.src=src||"tinh";
    a.xy = ll ? [px(ll[0]), py(ll[1])] : (PROV[a.ni] && PROV[a.ni].info.c ? PROV[a.ni].info.c.slice() : [500,500]);
  }
  function build(){
    var d=S.d; if(!d) return;
    var ix={}; d.accCols.forEach(function(c,i){ ix[c]=i; });
    var ci={}; d.cols.forEach(function(c,i){ ci[c]=i; });
    A=[]; BYF={}; var spots={};
    /* dựng lại: bỏ cơ sở tư nhân đã thêm từ lần trước (danh mục buildFac giữ nguyên) */
    FAC=FAC.filter(function(f){ if(f.src==="crm"){ delete FID[f.id]; return false; } return true; });
    FAC.forEach(function(f){ if(f.pv0!=null) f.pv=f.pv0; });     /* loại gốc của danh mục, trước khi bảng tên chuẩn ghi đè */
    Object.keys(FBYP).forEach(function(k){ FBYP[k]=FBYP[k].filter(function(f){ return f.src!=="crm"; }); });
    d.acc.forEach(function(r,i){
      var a={ i:i, code:r[ix.code]||"", name:r[ix.name]||"", type:r[ix.type]||"", prov:r[ix.province]||"", area:r[ix.area]||"", pic:r[ix.pic]||"", addr:r[ix.address]||"", gps:r[ix.gps]||null, loc:r[ix.loc]||null, std:(ix.std!=null&&r[ix.std])||"", kind:(ix.kind!=null&&r[ix.kind])||"", last:"", lastAll:"",
        lv:((ix.last!=null&&r[ix.last])||[]).filter(function(v){ return !TESTP.test(v[1]||"") && isSales(v[1]); }), ph:(ix.ph!=null&&r[ix.ph])||null, alt:(ix.alt!=null&&r[ix.alt])||[] };      /* v1.1: ≤ 3 lượt gần nhất + ảnh gần nhất (hiện ngay, không chờ fuVisitLog) */
      a.disp=nameOf(a); locate(a); A.push(a);
      if(TESTP.test(a.pic) || TESTP.test(a.name)){ a.ni=null; return; }
      /* cơ sở tư nhân từ CRM (chưa có trong danh mục công lập) ⇒ thêm vào danh mục: tìm được ở ô tìm, theo dõi mua sắm (Giới thiệu → Demo → Đề xuất → Ký HĐ → Sử dụng hàng) */
      /* công lập / tư nhân: theo bảng tên chuẩn của backend (VM_STD: cl · tn · npp); khách mới chưa có trong bảng ⇒ đoán theo danh mục / tên */
      a.pub = a.kind ? a.kind==="cl" : (a.f && a.f.src!=="crm") ? !a.f.pv : PUB.test(a.disp);
      /* bảng tên chuẩn CRM (VM_STD, đã soát tay) ưu tiên hơn cột own của danh mục: khách tư nhân ⇒ cơ sở khớp là tư nhân, khách công lập ⇒ công lập */
      /* chỉ khi khớp ĐÚNG tên chính / Sales đã ghim (khớp gần đúng không được đổi loại của cơ sở) */
      if(a.f && a.f.src!=="crm" && (a.fhow==="ten" || a.fhow==="ghim") && (a.kind==="tn" || a.kind==="cl")) a.f.pv = a.kind==="tn" ? 1 : 0;
      if(a.code && a.ni!=null && !a.f && a.kind!=="npp" && !NOTFAC.test(a.type+" "+a.disp)){
        a.f=facAdd({ id:"C:"+a.code, name:a.disp, t:a.pub?"bv":"tn", sp:"", lv:a.pub?"":/*vi*/"Tư nhân", ni:a.ni, oi:a.oi, addr:a.addr, ll:a.ll, src:"crm", alias:a.disp!==a.name?[a.name]:[], h:null, acc:a });
      }
      if(a.ni==null) return;
      var key=a.xy[0].toFixed(2)+","+a.xy[1].toFixed(2); (spots[key]=spots[key]||[]).push(a);
      if(a.f) (BYF[a.f.id]=BYF[a.f.id]||[]).push(a);
    });
    Object.keys(spots).forEach(function(k){ var L=spots[k]; if(L.length<2) return; var c=L[0].xy.slice(); L.forEach(function(a,j){ var r=1.1*Math.sqrt(j+0.6), t=j*2.39996; a.xy=[c[0]+r*Math.cos(t), c[1]+r*Math.sin(t)]; }); });
    A.forEach(function(a){ if(a.ni==null) return; a.h={ key:"A|"+(a.code||("x"+a.i)), name:a.disp, ni:a.ni, oi:a.oi, xy:a.xy, address:a.addr, pk:[], npps:{}, acc:a, f:a.f }; HK[a.h.key]=a.h; });
    R=d.rows.filter(function(r){ return isSales(d.pics[r[ci.pic]]); }).map(function(r){ var a=A[r[ci.acc]], o={ d:r[ci.d], k:monKey(r[ci.d]), pic:d.pics[r[ci.pic]]||"—", a:a, act:d.acts[r[ci.act]]||"", st:d.sts[r[ci.st]]||"", photo:!!r[ci.photo], gps:r[ci.lat]!=="" && r[ci.lat]!=null, task:(d.tasks||[])[r[ci.task]]||"" };
      o.visit=isVisit(o.act); o.done=isDone(o.st);
      if(a && o.visit && o.done && o.d<=NOW && o.d>a.last) a.last=o.d;
      if(a && o.d<=NOW && o.d>a.lastAll) a.lastAll=o.d;
      return o; });
    if(!S.per) S.per="fy"+FY_NOW;
  }

  /* ── kỳ (người dùng 09/11/2026): tuần · tháng · quý · FY · khoảng ngày tuỳ chọn ──
     S.per = "fy68" · "q68-1" · "m202611" · "w2026-11-09" (thứ Hai) · "c2026-10-01~2026-11-09"; lọc theo NGÀY của lượt (r.d) */
  function p2(n){ return (n<10?"0":"")+n; }
  function isoD(d){ return d.getFullYear()+"-"+p2(d.getMonth()+1)+"-"+p2(d.getDate()); }
  function kS(k){ return Math.floor(k/100)+"-"+p2(k%100)+"-01"; }
  function kE(k){ return isoD(new Date(Math.floor(k/100), k%100, 0)); }
  function addD(s0,n){ var d=new Date(s0+"T00:00:00"); d.setDate(d.getDate()+n); return isoD(d); }
  function monOf(s0){ var d=new Date(s0+"T00:00:00"); return addD(s0, -((d.getDay()+6)%7)); }
  function dm(s0){ return s0.slice(8,10)+"/"+s0.slice(5,7); }
  function dmy(s0){ return dm(s0)+"/"+s0.slice(0,4); }
  var D0=kS(fyStartK(FY_FROM));
  function span(p){ return PERX.span(p||S.per||("fy"+FY_NOW)); }
  function range(){ var s0=span(); return [monKey(s0[0]), monKey(s0[1])]; }
  /* kỳ liền trước / sau cùng loại (nút ‹ ›); không đi quá FY đầu, không quá kỳ hiện tại (tuần: cho xem tuần sau ⇒ kế hoạch) */
  function perMv(p, dir){ return PERX.mv(p, dir); }
  function perLabel(short){ return PERX.label(S.per||("fy"+FY_NOW), short); }
  function setPer(p){ if(!p) return; S.per=p; }
  function cp(){ return SCOPE.pic()||"all"; }
  function picLabel(){ return cp()==="all" ? "cả nhóm" : cp(); }
  function typeLabel(){ return S.type==="visit" ? "gặp khách" : "mọi việc khách hàng"; }
  function rowsF(noPer){
    var sp=span();
    return R.filter(function(r){
      if(!noPer && (r.d<sp[0] || r.d>sp[1])) return false;
      if(cp()!=="all" && r.pic!==cp()) return false;
      if(S.type==="visit" && !r.visit) return false;
      if(S.st==="done" && !r.done) return false;
      return !!r.a && (F.own==="all" || ownOk(!r.a.pub));
    });
  }

  /* ── thanh trên (chỉ hiện ở chế độ Hoạt động): [‹ kỳ ▾ ›] + [loại lượt ▾] — mỗi nút mở 1 bảng chọn nhỏ ── */
  function typePop(){
    return '<div class="ptl">Loại hoạt động</div><div class="seg">'+[["visit","Gặp khách"],["all","Mọi việc khách hàng"]].map(function(x){ return '<button type="button" data-t="'+x[0]+'" class="'+(S.type===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>'+
      '<div class="ptl">Trạng thái</div><div class="seg">'+[["done","Đã thực hiện"],["all","Gồm cả kế hoạch"]].map(function(x){ return '<button type="button" data-s="'+x[0]+'" class="'+(S.st===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>';
  }
  var CHEV='<svg class="cv" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  function popOpen(box, html){ var pop=box.querySelector(".pop"), b=box.querySelector(".pb"), was=!pop.hidden;
    document.querySelectorAll(".pick .pop").forEach(function(x){ x.hidden=true; var bb=x.parentNode.querySelector(".pb"); if(bb) bb.setAttribute("aria-expanded","false"); });
    if(was && html==null) return; pop.innerHTML=html||pop.innerHTML; pop.hidden=false; b.setAttribute("aria-expanded","true");
    pop.style.left=""; if(getComputedStyle(pop).position==="absolute"){ var rr=pop.getBoundingClientRect(), ov=rr.right-(window.innerWidth-8); if(ov>0) pop.style.left=(-ov)+"px"; } }
  function popClose(){ document.querySelectorAll(".pick .pop").forEach(function(x){ x.hidden=true; }); document.querySelectorAll(".pick .pb").forEach(function(x){ x.setAttribute("aria-expanded","false"); }); S.ptab=""; }
  document.addEventListener("click",function(e){ if(!e.target.closest(".pick")) popClose(); });
  document.addEventListener("keydown",function(e){ if(e.key==="Escape" && document.querySelector(".pick .pop:not([hidden])")) popClose(); });
  function filters(){
    var on=F.view==="act";
    var te0=document.getElementById("va-type"); if(te0) te0.hidden=!on;
    if(!on){ popClose(); return; }
    if(!S.per) S.per="fy"+FY_NOW;
    var pe=document.getElementById("va-per"), te=document.getElementById("va-type"); pe.hidden=false;
    PERX.render(pe, { get:function(){ return S.per; }, set:function(p){ setPer(p); renderFilters(); refresh(); }, kinds:["w","m","q","fy","c"], min:FY_FROM, title:"Chọn kỳ: tuần · tháng · quý · năm tài chính (FY) · khoảng ngày. Mặc định: kỳ hiện tại (FY"+FY_NOW+")" });
    te.innerHTML='<button type="button" class="pb" aria-haspopup="dialog" aria-expanded="false" title="Loại hoạt động / trạng thái">'+(S.type==="visit"?"Gặp khách":"Mọi việc")+' · '+(S.st==="done"?"đã làm":"gồm cả kế hoạch")+CHEV+'</button><div class="pop ptype" hidden role="dialog" aria-label="Loại hoạt động"></div>';
    te.onclick=function(e){
      var b=e.target.closest("button"); if(!b) return; e.stopPropagation();
      if(b.classList.contains("pb")){ popOpen(te, typePop()); return; }
      if(b.dataset.t){ S.type=b.dataset.t; lsSet("tm_act_type",S.type); }
      else if(b.dataset.s){ S.st=b.dataset.s; lsSet("tm_act_st",S.st); } else return;
      renderFilters(); refresh(); popOpen(te, typePop());
    };
  }
  function sum(){ return [perLabel(), picLabel(), typeLabel()]; }
  /* độ phủ chăm sóc (COV): khách trong customer list (bỏ NPP, theo PIC / tỉnh đang xem) có ≥ 1 lượt trong kỳ (loại lượt đang chọn) */
  function cov2(){
    if(!S.loaded || !auth()) return null;
    var met={}; rowsF().forEach(function(r){ if(r.a && (sel<0 || r.a.ni===sel)) met[r.a.i]=1; });
    var o={ all:[0,0], pub:[0,0], pv:[0,0], per:perLabel(true), who:(cp()==="all"?"Cả nhóm":cp())+" · lượt "+typeLabel() };
    A.forEach(function(a){
      if(!a.code || a.ni==null || a.kind==="npp" || (cp()!=="all" && a.pic!==cp() && a.pic!==SCOPE.own()) || !ownOk(!a.pub) || (sel>=0 && a.ni!==sel)) return;
      var k=a.pub?"pub":"pv", m=met[a.i]?1:0; o.all[1]++; o[k][1]++; o.all[0]+=m; o[k][0]+=m;
    });
    return o;
  }
  /* So sánh theo Sales (SCORE): lượt viếng thăm đã làm + khách phụ trách (bỏ NPP) đã được chính PIC đó gặp trong kỳ sp; tỉnh đang chọn ⇒ chỉ tỉnh đó */
  function picStats(sp){
    if(!S.loaded) return null;
    var o={}; PICS().forEach(function(p){ o[p]={vis:0, mk:{}, met:0, tot:0}; });
    R.forEach(function(r){ var x=o[r.pic]; if(!x || !r.a || !r.visit || !r.done || r.d<sp[0] || r.d>sp[1] || (sel>=0 && r.a.ni!==sel)) return; x.vis++; if((r.a.pic===r.pic || r.a.pic===SCOPE.ownOf(r.pic)) && r.a.kind!=="npp") x.mk[r.a.i]=1; });
    A.forEach(function(a){ if(!a.code || a.ni==null || a.kind==="npp" || (sel>=0 && a.ni!==sel)) return; PICS().forEach(function(q){ if(a.pic!==q && a.pic!==SCOPE.ownOf(q)) return; var x=o[q]; x.tot++; if(x.mk[a.i]) x.met++; }); });
    return o;
  }
  function privN(){ return A.filter(function(a){ return a.code && a.ni!=null && a.kind!=="npp" && !a.pub && (cp()==="all" || a.pic===cp() || a.pic===SCOPE.own()) && (sel<0 || a.ni===sel); }).length; }

  /* ── thống kê cho bản đồ ── */
  function hs(a){ return HS[a.h.key]||(HS[a.h.key]={h:a.h, n:0, v:0, val:0, qty:0, q:{}, gv:{}, last:null, act:0, soon:0, list:[], fu:[], top:0, pc:{}, lastD:""}); }
  function stats(){
    STAT=NEW.map(function(){ return { n:0, v:0, val:0, qty:0, by:{}, byN:{}, hosp:{}, soon:0, list:[], q:{}, gv:{}, sh:{m:0,t:0}, stg:0, ns:{}, warn:0, pc:{}, acc:0, ct:0, cv:0 }; });
    HS={};
    if(!S.loaded || !auth()) return;
    if(S.cov) return covStats();
    rowsF().forEach(function(r){ var a=r.a; if(a.ni==null || !a.h) return; var s=STAT[a.ni], x=hs(a);
      s.n++; s.v++; s.hosp[a.h.key]=1; s.pc[r.pic]=(s.pc[r.pic]||0)+1; x.n++; x.v++; x.pc[r.pic]=(x.pc[r.pic]||0)+1; if(r.d>x.lastD) x.lastD=r.d; });
    A.forEach(function(a){ if(!a.code || a.ni==null || !a.h || (cp()!=="all" && a.pic!==cp() && a.pic!==SCOPE.own()) || !ownOk(!a.pub)) return; STAT[a.ni].acc++; hs(a); });   /* khách chưa gặp ⇒ chấm xám */
  }
  /* ── ĐỘ PHỦ (người dùng 08/11/2026): Sales đã chăm sóc (lại) các cơ sở MANI từng trúng thầu / có KQTT dao, chỉ khâu chưa ──
     tập cần phủ = cơ sở trong dữ liệu thầu (2 NPP + KQTT, mọi năm) có gói trúng của MANI (S.cov "mani") hoặc của bất kỳ hãng nào ("all"),
     trong địa bàn đang xem; "đã chăm sóc" = có lượt (theo kỳ / loại / trạng thái đang lọc) ở khách CRM gắn với cơ sở đó */
  function covIs(h){
    if(!h || h.ni==null || h.ni<0 || !h.xy || !SCOPE.inProv(h.ni, h.oi, h.name) || !ownOk(isPv(h.f))) return false;
    return h.pk.some(function(p){ return p.res==="Win" && p.items.some(function(it){ return it.result==="Win" && (S.cov==="all" || isMani(it)); }); });
  }
  function winOf(h, mani){
    var w=h.pk.filter(function(p){ return p.res==="Win" && p.items.some(function(it){ return it.result==="Win" && (!mani || isMani(it)); }); }).sort(byNewest), q=0;
    w.forEach(function(p){ p.items.forEach(function(it){ if(it.result==="Win" && (!mani || isMani(it))) q+=+it.qty||0; }); });
    return { n:w.length, last:w[0]||null, qty:q };
  }
  function everLast(f){ var d=""; accsOf(f).forEach(function(a){ if(a.last && a.last>d) d=a.last; }); return d; }
  function covStats(){
    var vis={};
    rowsF().forEach(function(r){ var f=r.a.f; if(!f) return; var o=vis[f.id]||(vis[f.id]={n:0,pc:{},last:""}); o.n++; o.pc[r.pic]=(o.pc[r.pic]||0)+1; if(r.d>o.last) o.last=r.d; });
    HOSP.forEach(function(h){ if(!covIs(h)) return;
      var o=h.f && vis[h.f.id], s=STAT[h.ni];
      s.ct++; s.n=s.ct; if(o){ s.cv++; for(var k in o.pc) s.pc[k]=(s.pc[k]||0)+o.pc[k]; }
      HS[h.key]={ h:h, n:o?o.n:0, v:o?o.n:0, pc:o?o.pc:{}, lastD:o?o.last:"", cov:!!o, ever:everLast(h.f), nacc:accsOf(h.f).length, w:winOf(h, S.cov!=="all"), q:{}, gv:{}, list:[], fu:[], top:0 };
    });
  }
  function covCol(t){ var d=t-0.5; return d>=0 ? mix("#1E7B4F", 0.3+1.26*d) : mix("#C2410C", 0.3+1.26*(-d)); }
  var COVRED="#B42318";
  function covWhat(){ return S.cov==="all" ? "cơ sở có kết quả thầu dao / chỉ khâu" : "cơ sở MANI đã trúng thầu"; }
  /* ưu tiên chăm sóc: hợp đồng sắp hết hạn ⇒ đang chạy ⇒ vừa hết hạn; cùng nhóm ⇒ số lượng trúng lớn trước */
  function covRank(x){ var p=x.w.last, st=p?p.status:"", o={warn:0, ok:1, bad:2, na:3}[st]; return o==null?4:o; }
  function covSort(a,b){ return covRank(a)-covRank(b) || (covRank(a)===2 ? String((b.w.last||{}).end||"").localeCompare(String((a.w.last||{}).end||"")) : 0) || b.w.qty-a.w.qty; }
  function contractTxt(p){ if(!p) return ""; return p.end ? (p.status==="bad"?"HĐ hết hạn ":"HĐ đến ")+d2(p.end) : "Trúng "+lastD(p); }
  function tipCov(x){
    var h=x.h, p=x.w.last;
    return '<b>'+esc(h.name)+'</b><br><span class="m">'+esc(NEW[h.ni][0])+' · người phụ trách '+esc(SCOPE.ownerOf(h.ni, h.oi, null, h.name)||"—")+'</span><br>'+(S.cov==="all"?'Gói trúng (mọi hãng): ':'MANI trúng: ')+'<b>'+x.w.n+'</b> gói · '+nfmt(x.w.qty)+' sản phẩm'+(p?'<br><span class="m">'+esc(contractTxt(p))+(S.cov==="all"?' · '+esc(brandTxt([p])||""):'')+'</span>':'')+'<br>'+(x.cov ? '<b style="color:#9BE3B9">Đã chăm sóc trong kỳ</b> · '+x.v+' lượt · gần nhất '+d2(x.lastD) : '<b style="color:#FFB4A8">Chưa chăm sóc trong kỳ</b>'+(x.ever?' · lần gặp gần nhất '+d2(x.ever):x.nacc?' · chưa có lượt gặp khách':' · chưa có trong danh sách khách CRM'))+
      tipFac(h.f)+'<div class="m">Bấm để xem chi tiết</div>';
  }
  function domPic(pc){ var b="", n=-1; for(var k in pc) if(pc[k]>n){ n=pc[k]; b=k; } return b; }
  function col(x){ return x.cov===false ? COVRED : x.v ? picCol(domPic(x.pc)) : GREY; }
  function pcol(s){ return picCol(domPic(s.pc)); }
  function legend(){
    if(S.cov){ var cr='<span class="ramp">'+[0,0.25,0.5,0.75,1].map(function(t){ return '<i style="background:'+covCol(t)+'"></i>'; }).join("")+'</span>';
      return '<div class="row">'+cr+' 0% → 100% '+esc(covWhat())+' được chăm sóc</div><div class="row" style="color:var(--t3)">Số trên tỉnh = đã chăm sóc / tổng · kỳ '+esc(perLabel())+'</div>'+
        '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="#fff" stroke="'+TERR[0].col+'" stroke-width="3"/></svg> Đã chăm sóc (màu theo người phụ trách)</div>'+
        '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="5" fill="#fff" stroke="'+COVRED+'" stroke-width="3"/></svg> Chưa chăm sóc trong kỳ</div>'; }
    var ramp=function(c){ return '<span class="ramp">'+[0.3,0.48,0.66,0.84,0.95].map(function(t){ return '<i style="background:'+mix(c,t)+'"></i>'; }).join("")+'</span>'; };
    var pics=PICS().filter(function(p){ return cp()==="all" || p===cp(); });
    return pics.map(function(p){ return '<div class="row">'+ramp(picCol(p))+' '+esc(p)+'</div>'; }).join("")+
      '<div class="row" style="color:var(--t3)">Đậm hơn = nhiều lượt '+typeLabel()+' hơn · số = số lượt</div>'+
      '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="4" fill="'+GREY+'" stroke="#fff"/></svg> Cơ sở trong danh sách chưa gặp trong kỳ</div>'+
      '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="7" fill="none" stroke="#E0A100" stroke-width="2"/></svg> 10 cơ sở được gặp nhiều nhất</div>';
  }
  function tipP(i){
    var s=STAT[i];
    if(S.cov){ var un=Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.h.ni===i && !x.cov; }).sort(covSort);
      return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+REGION[NEW[i][1]]+'</span><br>'+(s.ct ? '<b>'+s.cv+'/'+s.ct+'</b> '+esc(covWhat())+' được chăm sóc ('+Math.round(s.cv/s.ct*100)+'%)'+
        (un.length?'<br><span class="m">Chưa chăm sóc: '+esc(un.slice(0,3).map(function(x){ return x.h.name; }).join(" · "))+(un.length>3?' +'+(un.length-3):'')+'</span>':'') : '<span class="m">Không có '+esc(covWhat())+' trong địa bàn</span>'); }
    var bst=provBest(i), chips=[];
    if(s.n){ chips.push('<b>'+s.n+'</b> lượt '+typeLabel()); chips.push(Object.keys(s.hosp).length+'/'+s.acc+' cơ sở đã gặp'); Object.keys(s.pc).forEach(function(p){ chips.push('<i style="background:'+picCol(p)+'"></i>'+esc(p)+' '+s.pc[p]); }); }
    else chips.push('Chưa có lượt '+typeLabel()+' trong kỳ'+(s.acc?' · '+s.acc+' cơ sở':''));
    if(!s.n && !s.acc) return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+REGION[NEW[i][1]]+'</span><br><span class="m">Không có cơ sở trong danh sách</span>';
    return '<div class="pvc">'+(bst.p ? pvPhoto(bst.p.p, bst.p.a.disp) : "")+'<div class="pvb"><div class="pvt">'+esc(NEW[i][0])+' <small>· '+REGION[NEW[i][1]]+'</small></div>'+
      '<div class="pvs">'+esc(perLabel())+' · '+esc(picLabel())+'</div><div class="pvk">'+chips.map(function(c){ return '<span>'+c+'</span>'; }).join("")+'</div>'+
      (bst.v ? pvLast(bst.v.v, bst.v.a.disp) : "")+'<div class="pvf">Bấm để xem chi tiết tỉnh</div></div></div>';
  }
  /* ảnh đi địa bàn (Drive, CRM chia sẻ "ai có link") + lần gặp gần nhất — dữ liệu có sẵn trong fuVisits v1.1 */
  function thumb(id, w){ return "https://drive.google.com/thumbnail?id="+encodeURIComponent(id)+"&sz=w"+(w||320); }
  function dview(id){ return "https://drive.google.com/file/d/"+encodeURIComponent(id)+"/view"; }
  function driveId(u){ var m=/[-\w]{25,}/.exec(String(u||"")); return m?m[0]:""; }
  function lastOf(a){ var v=a && a.lv && a.lv[0]; return v ? {d:v[0], pic:v[1], act:v[2], st:v[3], res:v[4], fb:v[5], next:v[6], ids:v[7]||[]} : null; }
  function photoOf(a){ return a && a.ph && a.ph[1] && a.ph[1].length ? {d:a.ph[0], ids:a.ph[1]} : null; }
  function tipVisit(a){
    var p=photoOf(a), v=lastOf(a), o="";
    if(p) o+='<div class="tph"><img src="'+thumb(p.ids[0],400)+'" alt="" referrerpolicy="no-referrer"><span>Ảnh thăm bệnh viện '+d2(p.d)+(p.ids.length>1?' · '+p.ids.length+' ảnh':'')+'</span></div>';
    if(v) o+='<div class="tlv"><span class="m">Lần gặp gần nhất · '+d2(v.d)+' · '+esc(v.pic)+' · '+esc(MTR(v.act))+(v.st?' · '+esc(v.st):'')+'</span>'+(v.res?'<div class="tx">'+esc(v.res)+'</div>':'')+(v.next?'<div class="m tx1">Tiếp theo: '+esc(v.next)+'</div>':'')+'</div>';
    return o;
  }
  /* cơ sở y tế ⇒ khách CRM đã gắn: khách có lượt gần nhất / có ảnh gần nhất */
  function accsOf(f){ return (f && BYF[f.id]) || []; }
  function bestAcc(f, ph){ return accsOf(f).slice().sort(function(x,y){ var a1=ph?((photoOf(x)||{}).d||""):((lastOf(x)||{}).d||""), b1=ph?((photoOf(y)||{}).d||""):((lastOf(y)||{}).d||""); return b1.localeCompare(a1); })[0]||null; }
  function tipFac(f){ if(!S.loaded || !auth() || !f) return ""; var a=bestAcc(f); return a ? tipVisit(a) : ""; }
  function strip(a){ var p=photoOf(a); if(!p) return "";
    return '<div class="phs">'+p.ids.map(function(id){ return '<a href="'+dview(id)+'" target="_blank" rel="noopener" title="Mở ảnh"><img src="'+thumb(id,320)+'" alt="Ảnh thăm bệnh viện '+d2(p.d)+'" loading="lazy" referrerpolicy="no-referrer"></a>'; }).join("")+'</div>'; }
  /* thẻ "lần gặp gần nhất": ảnh + kết quả + bước tiếp theo, gọn ở đầu chi tiết khách / cơ sở */
  function lastCard(a, title){
    var v=lastOf(a), p=photoOf(a); if(!v && !p) return "";
    return '<div class="lvc">'+strip(a)+(p?'<div class="cap">Ảnh thăm bệnh viện gần nhất · '+d2(p.d)+'</div>':'')+
      (v?'<div class="lvh"><b>'+esc(title||"Lần gặp gần nhất")+'</b><span>'+d2(v.d)+' · <i class="dot" style="background:'+picCol(v.pic)+'"></i> '+esc(v.pic)+' · '+esc(MTR(v.act))+(v.st?' · <span class="st '+(isDone(v.st)?"ok":"mute")+'">'+esc(v.st)+'</span>':'')+'</span></div>'+
        (v.res?'<div class="lvr">'+esc(v.res)+'</div>':'')+(v.fb||v.next?'<div class="lvn">'+(v.fb?'<span><b>Phản hồi</b> '+esc(v.fb)+'</span>':'')+(v.next?'<span><b>Bước tiếp theo</b> '+esc(v.next)+'</span>':'')+'</div>':''):'')+'</div>';
  }
  function cardFac(f){ if(!S.loaded || !auth() || !f) return ""; var a=bestAcc(f); return a ? lastCard(a, "Lần gặp gần nhất · "+a.disp) : ""; }
  /* thẻ xem trước khi rê chuột (người dùng 09/11/2026): ảnh đi địa bàn cỡ lớn + kết quả gần nhất tóm tắt */
  function pvPhoto(p, cap){
    if(!p) return '<div class="pvi none"><span>Chưa có ảnh thăm bệnh viện</span></div>';
    return '<div class="pvi"><img src="'+thumb(p.ids[0],760)+'" alt="" referrerpolicy="no-referrer"><span class="pvd">'+(cap?esc(cap)+' · ':'')+d2(p.d)+(p.ids.length>1?' · '+p.ids.length+' ảnh':'')+'</span></div>';
  }
  function pvLast(v, who){
    if(!v) return '<div class="pvl"><span class="pvh">Chưa có lượt gặp khách</span></div>';
    var row=function(lb, t, c){ return t ? '<p class="'+c+'"><span>'+lb+'</span> '+esc(t)+'</p>' : ""; };
    return '<div class="pvl"><span class="pvh">Kết quả gần nhất'+(who?' · '+esc(who):'')+'</span><span class="pvm">'+d2(v.d)+' · '+esc(v.pic)+' · '+esc(MTR(v.act))+(v.st?' · '+esc(v.st):'')+'</span>'+
      (v.res?'<p class="c4">'+esc(v.res)+'</p>':'<p class="c1 na">Chưa ghi kết quả</p>')+row("Phản hồi:", v.fb, "c2")+row("Tiếp theo:", v.next, "c2")+'</div>';
  }
  function tipH(x){
    var a=x.h.acc, v=lastOf(a), chips=[];
    if(x.v){ chips.push('<b>'+x.v+'</b> lượt trong kỳ'); Object.keys(x.pc).forEach(function(p){ chips.push('<i style="background:'+picCol(p)+'"></i>'+esc(p)+' '+x.pc[p]); }); }
    else chips.push('Chưa gặp trong kỳ'+(a.last?' · lần cuối '+d2(a.last):''));
    return '<div class="pvc">'+pvPhoto(photoOf(a))+'<div class="pvb"><div class="pvt">'+esc(a.disp)+'</div>'+
      '<div class="pvs">'+esc([a.type, NEW[a.ni][0], "người phụ trách "+(a.pic||"—"), a.pub?"công lập":"tư nhân"].filter(Boolean).join(" · "))+'</div>'+
      '<div class="pvk">'+chips.map(function(c){ return '<span>'+c+'</span>'; }).join("")+'</div>'+pvLast(v)+'<div class="pvf">Bấm để xem nhật ký</div></div></div>';
  }
  /* tỉnh: ảnh mới nhất trong kỳ (khách trong địa bàn đang xem) + lượt gần nhất */
  function provBest(i){
    var sp=span(), L=A.filter(function(a){ return a.ni===i && a.code && (cp()==="all" || a.pic===cp()) && ownOk(!a.pub); }), bp=null, bv=null;
    L.forEach(function(a){ var p=photoOf(a), v=lastOf(a);
      if(p && p.d>=sp[0] && p.d<=sp[1] && (!bp || p.d>bp.p.d)) bp={a:a, p:p};
      if(v && v.d>=sp[0] && v.d<=sp[1] && (S.type!=="visit" || isVisit(v.act)) && (!bv || v.d>bv.v.d)) bv={a:a, v:v}; });
    return { p:bp, v:bv };
  }
  /* ── bảng bên ── */
  function months(rg){ var o=[], k=rg[0]; while(k<=rg[1] && o.length<24){ o.push(k); k=addK(k,1); } return o; }
  /* cột theo ngày (kỳ ≤ 14 ngày) · tuần (≤ 10 tuần) · tháng; mỗi cột chồng màu theo PIC */
  function chartMode(){ var sp=span(), n=days(sp[0],sp[1])+1; return n<=14 ? "ngày" : n<=70 ? "tuần" : "tháng"; }
  function chart(L){
    var pics=PICS(), sp=span(), md=chartMode(), keys=[], lab, tl, bk, now;
    if(md==="ngày"){ for(var x=sp[0]; x<=sp[1] && keys.length<14; x=addD(x,1)) keys.push(x); lab=function(k){ return k.slice(8,10); }; tl=dmy; bk=function(r){ return r.d; }; now=NOW; }
    else if(md==="tuần"){ for(var w=monOf(sp[0]); w<=sp[1] && keys.length<11; w=addD(w,7)) keys.push(w); lab=dm; tl=function(k){ return "Tuần "+dm(k)+" – "+dmy(addD(k,6)); }; bk=function(r){ return monOf(r.d); }; now=monOf(NOW); }
    else { keys=months(range()); lab=function(k){ return String(k%100); }; tl=function(k){ return MLM(k%100,Math.floor(k/100)); }; bk=function(r){ return r.k; }; now=NOWK; }
    var d={}; keys.forEach(function(k){ d[k]={}; });
    L.forEach(function(r){ var k=bk(r); if(d[k]) d[k][r.pic]=(d[k][r.pic]||0)+1; });
    var tot=function(k){ var s0=0; for(var p in d[k]) s0+=d[k][p]; return s0; }, mx=Math.max.apply(null, keys.map(tot).concat([1]));
    return '<div class="monwrap"><div class="mon" role="img" aria-label="Lượt theo '+md+'">'+keys.map(function(k){
      return '<div class="c'+(k===now?" now":"")+'" title="'+esc(tl(k)+" — "+(Object.keys(d[k]).map(function(p){ return p+" "+d[k][p]; }).join(" · ")||"0"))+'">'+
        pics.map(function(p){ return d[k][p] ? '<i style="height:'+(d[k][p]/mx*82).toFixed(1)+'%;background:'+picCol(p)+'"></i>' : ""; }).join("")+'<span class="m">'+lab(k)+'</span></div>'; }).join("")+'</div></div>';
  }
  function days(a,b){ return Math.round((new Date(b+"T00:00:00")-new Date(a+"T00:00:00"))/864e5); }
  /* v45 (04/12/2026, người dùng): sao tiềm năng 1–5 (kho Bệnh viện × sản phẩm, V43) ở mọi danh sách / chi tiết khách của trang Hoạt động; sắp 5 ⇒ 1 sao */
  function starOf(h){ if(typeof V43==="undefined" || !h) return 0; V43.load(); try{ return V43.starH(h)||0; }catch(_){ return 0; } }
  function starH(n){ return n ? ' '+V43.stars(n,11) : ''; }
  /* v52 (người dùng: "ở các tab Hoạt động, cạnh tên + sao phải thấy ngay dung lượng thị trường của bệnh viện"): nhu cầu / năm theo dòng SP (kho Bệnh viện × sản phẩm) */
  function capH(h){ return (typeof HSUM!=="undefined" && h) ? HSUM.prodH(h) : ''; }   /* v54: "Chỉ ★★★★★ 1.792 · Dao ★★ 4" — sao + nhu cầu theo từng SP */
  function facH(a){ return a && a.f ? hospOf(a.f) : (a ? a.h : null); }
  function srtBar(){ return '<div class="v53srt"><span>Xếp theo</span><button type="button" data-srt="star" class="'+(S.srt!=="cap"?"on":"")+'">Mức ưu tiên</button><button type="button" data-srt="cap" class="'+(S.srt==="cap"?"on":"")+'">Dung lượng thị trường giảm dần</button></div>'; }
  function covBar(){
    /* v53: thêm "Tiềm năng & hoạt động" (POT, cuối file) — dung lượng địa bàn + lượt Sales theo nhóm khách hàng trên cùng 1 màn hình */
    return '<div class="vsw v53vsw" role="group" aria-label="Cách xem bản đồ"><button type="button" data-pot="1" class="'+(S.pot?"on":"")+'">Tiềm năng &amp; hoạt động</button><button type="button" data-cov="" class="'+(!S.cov&&!S.pot?"on":"")+'">Lượt chăm sóc</button><button type="button" data-cov="'+(S.cov||"mani")+'" class="'+(S.cov&&!S.pot?"on":"")+'">Cơ sở đã tiếp cận</button></div>'+
      (S.cov&&!S.pot?'<div class="chips"><button type="button" class="chip'+(S.cov==="mani"?" on":"")+'" data-cov="mani">MANI đã trúng</button><button type="button" class="chip'+(S.cov==="all"?" on":"")+'" data-cov="all">Có kết quả thầu dao / chỉ khâu (mọi hãng)</button></div>':'');
  }
  function side(){
    var t=document.getElementById("sh-t"), sub=document.getElementById("sh-s");
    if(S.cov && S.loaded && auth()) return covSide();
    t.textContent = "Hoạt động Sales · "+(sel>=0 ? NEW[sel][0] : SCOPE.place());
    sub.textContent = perLabel()+" · "+picLabel()+" · lượt "+typeLabel()+(S.st==="done"?" đã thực hiện":" (gồm cả kế hoạch)")+" · CRM Surgical"+(S.at?" · đọc lúc "+S.at:"")+(S.loading?" · đang cập nhật…":"");
    if(!auth()){ SB.innerHTML=FU.loginHtml(false)+'<div class="note">Bản đồ hoạt động lấy dữ liệu trực tiếp từ CRM Surgical (Customer visiting của Viet Ha, Khang…). Chỉ tài khoản email công ty xem được.</div>'; return; }
    if(!S.loaded){ ensure(); SB.innerHTML=S.err?'<div class="note err">'+esc(S.err)+' <button class="lnk" type="button" data-act-reload="1">Thử lại</button></div>':'<div class="empty">Đang đọc dữ liệu hoạt động từ CRM Surgical…</div>'; return; }
    var rg=range(), L=rowsF().filter(function(r){ return sel<0 || r.a.ni===sel; }), html=(S.err?'<div class="note err">'+esc(S.err)+'</div>':'')+covBar();
    var accs=A.filter(function(a){ return a.code && a.ni!=null && (cp()==="all"||a.pic===cp()) && ownOk(!a.pub) && (sel<0||a.ni===sel); });
    var met={}, prov={}, ph=0, vis=0; L.forEach(function(r){ met[r.a.h?r.a.h.key:r.a.i]=1; prov[r.a.ni]=1; if(r.visit){ vis++; if(r.photo) ph++; } });
    var cv=cov2()||{all:[0,0]}, nMet=cv.all[0], nTot=cv.all[1];                     /* cùng cách tính với thẻ "Khách đã gặp trong kỳ" trên bản đồ (bỏ NPP) */
    html+='<div class="kpis k4"><div class="kpi"><b>'+L.length+'</b><span>Lượt '+typeLabel()+'</span></div>'+
      '<div class="kpi"><b>'+nMet+'<span style="font-size:13px;color:var(--t3)">/'+nTot+'</span></b><span>Cơ sở phụ trách đã gặp ('+(nTot?Math.round(nMet/nTot*100):0)+'%)</span></div>'+
      (sel<0?'<div class="kpi"><b>'+Object.keys(prov).length+'</b><span>Tỉnh / thành có hoạt động</span></div>':'<div class="kpi"><b>'+Object.keys(met).length+'</b><span>Cơ sở đã gặp (cả ngoài danh sách)</span></div>')+
      '<div class="kpi"><b>'+(vis?Math.round(ph/vis*100):0)+'%</b><span>Lượt thăm có ảnh</span></div></div>';
    var pics=PICS().filter(function(p){ return cp()==="all" || p===cp(); });
    html+=sec("act-pic", SCOPE.pic()?"Kết quả của "+SCOPE.pic():"So sánh theo Sales", "", SCORE.html(span(), perLabel()), true);
    html+=sec("act-mon","Lượt theo "+chartMode(),L.length+" lượt",chart(L)+'<div style="display:flex;gap:14px;flex-wrap:wrap">'+pics.map(function(p){ return '<span class="npp"><i class="dot" style="background:'+picCol(p)+'"></i>'+esc(p)+'</span>'; }).join("")+'</div>', false);
    if(sel>=0){
      html+=sec("act-acc","Cơ sở ở "+esc(NEW[sel][0]),accs.length+" cơ sở",srtBar()+'<input class="search" id="act-q" type="search" placeholder="Lọc theo tên cơ sở, người phụ trách…" value="'+esc(S.q)+'" aria-label="Lọc cơ sở"><div id="act-list">'+accList(accs, met)+'</div>', true);
    } else {
      var top=Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return x.v>0; }).sort(function(a,b){ return b.v-a.v; }).slice(0,10), mx=top.length?top[0].v:1;
      html+=sec("act-top","Cơ sở được gặp nhiều nhất","top 10",(top.length?'<ol class="rank">'+top.map(function(x,i){ var a=x.h.acc;
        return '<li data-h="'+esc(x.h.key)+'" role="button" tabindex="0"><span class="no">'+(i+1)+'</span><span class="nm">'+esc(a.disp)+capH(facH(a))+'</span><span class="q">'+x.v+'<small>lượt</small></span><span class="rb"><b style="width:'+(x.v/mx*100).toFixed(1)+'%;background:'+picCol(domPic(x.pc))+'"></b></span><span class="pv"><span>'+esc(NEW[a.ni][0])+' · '+esc(Object.keys(x.pc).join(", "))+' · gần nhất '+d2(x.lastD)+'</span></span></li>'; }).join("")+'</ol>':'<div class="empty">Chưa có lượt gặp nào trong kỳ.</div>'), false);
    }
    var old=accs.filter(function(a){ return !a.last || days(a.last, NOW)>=90; }).sort(function(a,b){ return (a.last||"0").localeCompare(b.last||"0"); });
    html+=sec("act-old","Cơ sở lâu chưa gặp · ≥ 90 ngày",old.length+" cơ sở",(old.length?'<div class="exp">'+old.slice(0,15).map(function(a){
      return '<div class="it" data-h="'+esc(a.h.key)+'" role="button" tabindex="0"><span class="a">'+esc(a.disp)+capH(facH(a))+'</span><span class="st '+(a.last?"warn":"bad")+'">'+(a.last?days(a.last,NOW)+" ngày":"chưa gặp")+'</span><span class="b">'+esc(NEW[a.ni][0])+' · phụ trách: '+esc(a.pic||"—")+(a.last?' · lần thăm gần nhất '+d2(a.last):' · chưa có lượt viếng thăm từ 09/2025')+'</span></div>'; }).join("")+(old.length>15?'<div class="cap" style="margin-top:6px">… và '+(old.length-15)+' cơ sở khác'+(sel<0?' (bấm 1 tỉnh để xem đủ)':'')+'</div>':'')+'</div>'
      :'<div class="empty">Mọi cơ sở trong danh sách đều đã được gặp trong 90 ngày qua.</div>'), false);
    var rec=L.filter(function(r){ return r.d<=NOW; }).slice(-15).reverse();
    html+=sec("act-rec","Gần đây",rec.length+" lượt",(rec.length?'<div class="feed">'+rec.map(function(r){
      return '<div class="it" data-h="'+esc(r.a.h?r.a.h.key:"")+'" role="button" tabindex="0"><span class="a">'+esc(r.a.name)+'</span><span><span class="st '+(r.done?"ok":"mute")+'">'+esc(r.st||"—")+'</span></span><span class="b"><i class="dot" style="background:'+picCol(r.pic)+'"></i> '+d2(r.d)+' · '+esc(r.pic)+' · '+esc(MTR(r.act))+(r.a.ni!=null?' · '+esc(NEW[r.a.ni][0]):'')+(r.photo?' · có ảnh':'')+'</span></div>'; }).join("")+'</div>':'<div class="empty">Chưa có lượt gặp nào.</div>'), false);
    var unl=A.filter(function(a){ return a.ni==null && (cp()==="all"||a.pic===cp()); }).length;
    if(unl && sel<0) html+='<div class="note">'+unl+' cơ sở chưa xác định được tỉnh (cột Province trong 1. CUSTOMER CODE để trống hoặc không nhận ra) nên chưa hiện trên bản đồ.</div>';
    SB.innerHTML=html;
    var q=document.getElementById("act-q"); if(q) q.oninput=function(){ S.q=q.value; document.getElementById("act-list").innerHTML=accList(accs, met); };
  }
  /* bảng bên chế độ Độ phủ: số chính ⇒ theo tỉnh ⇒ cơ sở chưa chăm sóc (ưu tiên) ⇒ đã chăm sóc */
  function covSide(){
    var t=document.getElementById("sh-t"), sub=document.getElementById("sh-s");
    t.textContent="Cơ sở đã tiếp cận · "+(sel>=0 ? NEW[sel][0] : SCOPE.place());
    sub.textContent=perLabel()+" · "+picLabel()+" · lượt "+typeLabel()+(S.st==="done"?" đã thực hiện":" (gồm cả kế hoạch)")+" · "+covWhat()+" (dữ liệu thầu mọi năm)";
    var T=Object.keys(HS).map(function(k){ return HS[k]; }).filter(function(x){ return sel<0 || x.h.ni===sel; });
    var ct=T.length, cv=T.filter(function(x){ return x.cov; }).length, never=T.filter(function(x){ return !x.cov && !x.ever; }).length, pc=ct?Math.round(cv/ct*100):0;
    var html=(S.err?'<div class="note err">'+esc(S.err)+'</div>':'')+covBar();
    html+='<div class="kpis k4"><div class="kpi"><b>'+ct+'</b><span>'+(S.cov==="all"?"Cơ sở có kết quả thầu dao / chỉ khâu":"Cơ sở MANI đã trúng thầu")+'</span></div>'+
      '<div class="kpi ok"><b>'+cv+'<small> · '+pc+'%</small></b><span>Đã chăm sóc trong kỳ</span></div>'+
      '<div class="kpi warn"><b>'+(ct-cv)+'</b><span>Chưa chăm sóc trong kỳ</span></div>'+
      '<div class="kpi"><b>'+never+'</b><span>Chưa từng gặp (CRM)</span></div></div>';
    if(!ct){ SB.innerHTML=html+'<div class="empty">Không có '+esc(covWhat())+' trong địa bàn đang xem.</div>'; return; }
    html+='<div class="cbar" title="'+cv+'/'+ct+'"><i style="width:'+pc+'%"></i></div>';
    if(sel<0){
      var P=NEW.map(function(x,i){ return {i:i, s:STAT[i]}; }).filter(function(o){ return o.s.ct; }).sort(function(a,b){ return (b.s.ct-b.s.cv)-(a.s.ct-a.s.cv) || b.s.ct-a.s.ct; });
      html+=sec("cov-prov", "Theo tỉnh / thành", P.length+" tỉnh", '<div class="bars">'+P.map(function(o){ var r=o.s.cv/o.s.ct;
        return '<div class="r click" data-p="'+o.i+'" role="button" tabindex="0"><span>'+esc(NEW[o.i][0])+'</span><span class="cvb" title="'+Math.round(r*100)+'%"><i style="width:'+(r*100).toFixed(1)+'%"></i></span><span class="num">'+o.s.cv+'/'+o.s.ct+'</span></div>'; }).join("")+'</div>', true);
    }
    T.forEach(function(x){ x.star=starOf(x.h); });
    var byCap=S.srt==="cap", cv0=function(h){ return typeof HSUM!=="undefined" ? HSUM.capV(h) : 0; };   /* v53: xếp theo dung lượng thị trường */
    var un=T.filter(function(x){ return !x.cov; }).sort(function(a,b){ return byCap ? cv0(b.h)-cv0(a.h) || b.star-a.star : b.star-a.star || covSort(a,b); }), ok=T.filter(function(x){ return x.cov; }).sort(function(a,b){ return byCap ? cv0(b.h)-cv0(a.h) : b.star-a.star || b.v-a.v; });
    html+=srtBar();
    var row=function(x){ var h=x.h, p=x.w.last;
      return '<div class="it" data-h="'+esc(h.key)+'" role="button" tabindex="0"><span class="a">'+esc(h.name)+capH(h)+'</span>'+(p?'<span class="st '+({ok:"ok",warn:"warn",bad:"bad"}[p.status]||"mute")+'">'+esc(contractTxt(p))+'</span>':'<span></span>')+
        '<span class="b">'+esc(NEW[h.ni][0])+' · '+(S.cov==="all"?x.w.n+' gói trúng':'MANI '+x.w.n+' gói · '+nfmt(x.w.qty)+' sản phẩm')+' · phụ trách: '+esc(SCOPE.ownerOf(h.ni, h.oi, null, h.name)||"—")+'</span>'+
        '<span class="b">'+(x.cov ? '<i class="dot" style="background:'+picCol(domPic(x.pc))+'"></i> '+x.v+' lượt · gần nhất '+d2(x.lastD) : x.ever ? 'Lần gặp gần nhất '+d2(x.ever)+' ('+days(x.ever, NOW)+' ngày trước)' : x.nacc ? 'Chưa có lượt viếng thăm' : 'Chưa có trong danh sách khách CRM')+'</span></div>'; };
    html+=sec("cov-un", "Chưa chăm sóc trong kỳ", (ct-cv)+" cơ sở · "+(byCap?"xếp theo dung lượng thị trường từ lớn đến nhỏ":"xếp theo mức ưu tiên (hạn hợp đồng), rồi đến nhu cầu"), un.length?'<div class="exp">'+un.slice(0,60).map(row).join("")+'</div>'+(un.length>60?'<div class="cap">+'+(un.length-60)+' cơ sở. Bấm 1 tỉnh để xem đủ</div>':''):'<div class="empty">Mọi cơ sở đều đã được chăm sóc trong kỳ.</div>', true);
    html+=sec("cov-ok", "Đã chăm sóc trong kỳ", cv+" cơ sở · xếp theo mức ưu tiên", ok.length?'<div class="exp">'+ok.map(row).join("")+'</div>':'<div class="empty">Chưa có cơ sở nào được chăm sóc trong kỳ.</div>', false);
    SB.innerHTML=html;
  }
  function accList(accs, met){
    var L=accs.filter(function(a){ return SM.ok(S.q, a.disp+" "+a.name+" "+a.pic+" "+a.type+" "+a.addr); })
      .map(function(a){ return [a, (HS[a.h.key]||{v:0}).v, a.pub?starOf(a.f?hospOf(a.f):a.h):0, (S.srt==="cap"&&typeof HSUM!=="undefined")?HSUM.capV(facH(a)):0]; }).sort(function(x,y){ return y[3]-x[3] || y[2]-x[2] || y[1]-x[1] || (y[0].last||"").localeCompare(x[0].last||""); });
    if(!L.length) return '<div class="empty">Không có cơ sở phù hợp.</div>';
    return '<div class="exp">'+L.map(function(o){ var a=o[0];
      return '<div class="it" data-h="'+esc(a.h.key)+'" role="button" tabindex="0"><span class="a"><i class="dot" style="background:'+(o[1]?picCol(a.pic):GREY)+'"></i> '+esc(a.disp)+capH(facH(a))+'</span><span class="'+(o[1]?"st ok":"st mute")+'">'+(o[1]?o[1]+" lượt":"chưa gặp")+'</span><span class="b">'+esc([a.type, "người phụ trách "+(a.pic||"—"), a.last?"lần thăm gần nhất "+d2(a.last):""].filter(Boolean).join(" · "))+'</span></div>'; }).join("")+'</div>';
  }

  /* ── chi tiết 1 khách hàng: vị trí, liên kết cơ sở thầu, nhật ký viếng thăm ── */
  function lkey(a){ return a.code || ("x"+a.i); }
  function accHtml(h){
    var a=h.acc, x=HS[h.key]||{v:0,pc:{}}, t=document.getElementById("sh-t"), sub=document.getElementById("sh-s");
    t.innerHTML='<button class="sbk" data-up="1" title="Về '+esc(NEW[a.ni][0])+'">‹</button>'+esc(a.disp);
    sub.textContent=[a.type, NEW[a.ni][0], "người phụ trách "+(a.pic||"—")].filter(Boolean).join(" · ");
    var gm = a.ll ? a.ll[1]+","+a.ll[0] : a.disp+" "+NEW[a.ni][0];
    /* v45 (04/12/2026, người dùng): khi xem 1 khách ⇒ Doanh số ước tính + Lịch sử thầu (bệnh viện công) lên ĐẦU, rồi mới tới lần gặp / thông tin / nhật ký;
       sao tiềm năng 1–5 (kho Bệnh viện × sản phẩm) cạnh tên */
    var sth=a.pub ? starOf(a.f ? hospOf(a.f) : h) : 0; if(sth) t.innerHTML+=starH(sth);
    var top='';
    if(a.f) top+=FA.hospHtml({ name:a.f.name, ni:a.ni, f:a.f, key:h.key });
    var th=a.f && a.f.h && a.f.h.pk ? a.f.h.pk.filter(function(p){ return p.res==="Win" || p.npp!=="KQTT"; }).sort(byNewest) : [];
    if(th.length) top+='<h3>Lịch sử thầu · '+th.length+' gói · <button class="lnk" type="button" data-act-tender="1">xem đầy đủ</button></h3><div class="hist">'+th.slice(0,8).map(function(p){ var ws=winSide(p);
      return '<div class="ev '+(p.res==="Win"?"win":p.res==="Fail"?"fail":"pend")+'" data-tb="'+esc(tbNorm(p.tbmt||""))+'"><div class="d">'+lastD(p)+' · '+NPP[p.npp].name+' · '+statusTag(p)+'</div><div class="tt">'+(ws.m?'<span class="tag2 m">MANI</span> ':'')+(ws.o?'<span class="tag2 o">'+esc(Object.keys(ws.ob).slice(0,2).join(", "))+'</span> ':'')+esc(p.tender||("Gói "+(p.tbmtRaw[0]||"")))+'</div>'+
        '<div class="meta"><span>'+esc(itemsTxt(p.items.filter(function(it){ return p.res!=="Win"||it.result==="Win"; })))+'</span>'+(p.end?'<span>đến '+d2(p.end)+'</span>':'')+'</div></div>'; }).join("")+'</div>';
    else if(a.f && a.pub) top+='<div class="note">Chưa có gói thầu dao / chỉ khâu của cơ sở này trong dữ liệu của 2 nhà phân phối và kết quả trúng thầu toàn quốc.</div>';
    if(a.f && !a.pub) top+='<div class="note">Cơ sở tư nhân: theo dõi mua sắm ở <b>Theo dõi thầu</b> (Giới thiệu → Demo → Đề xuất từ chuyên môn → Ký hợp đồng mua sắm → Sử dụng hàng). <button class="lnk" type="button" data-act-fu="1">+ Thêm cơ hội mua sắm</button></div>';
    var html=top+lastCard(a)+(S.pick && S.pick===a ? '<div class="note" style="border-color:var(--blue)"><b>Bấm vào đúng vị trí của cơ sở trên bản đồ</b> để ghim. <button class="lnk" type="button" data-act-pick="0">Hủy</button></div>' : '');
    html+=sec("acc-info","Thông tin & vị trí",(a.code?esc(a.code)+" · ":"")+(a.pub?"công lập":"tư nhân"),'<dl class="finfo"><dt>Mã khách hàng</dt><dd>'+(a.code?esc(a.code):'<span class="na">chưa có trong 1. CUSTOMER CODE</span>')+(a.pub?' · công lập':' · tư nhân')+'</dd>'+
      '<dt>Tên chuẩn</dt><dd>'+esc(a.disp)+(a.disp!==a.name?' <span class="na">(trên CRM: '+esc(a.name)+')</span>':'')+(a.code?'<div class="stn" style="margin-top:4px" id="act-stn" hidden><input class="inp" id="act-std" value="'+esc(a.disp)+'" style="flex:1;min-width:180px"><button class="btn sm pri" type="button" data-act-std="1">Lưu</button></div> <button class="lnk" type="button" data-act-stdo="1">Sửa tên chuẩn</button>':'')+'</dd>'+
      '<dt>Loại</dt><dd>'+esc(a.type||"—")+(a.area?' · '+esc(a.area):'')+'</dd><dt>Người phụ trách</dt><dd><i class="dot" style="background:'+picCol(a.pic)+'"></i> '+esc(a.pic||"—")+'</dd>'+
      '<dt>Địa chỉ</dt><dd>'+(a.addr?esc(addrFmt(a.addr)):'<span class="na">chưa có</span>')+'</dd>'+
      '<dt>Vị trí</dt><dd>'+esc(SRC[a.src])+(a.src==="ghim"&&a.loc&&a.loc[5]?' <span class="na">('+esc(a.loc[5])+(a.loc[6]?' · '+esc(a.loc[6].slice(0,10)):'')+')</span>':'')+(a.src==="gps"&&a.gps?' <span class="na">('+a.gps[3]+'/'+a.gps[2]+' ảnh gần nhau)</span>':'')+
        '<br><a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(gm)+'" target="_blank" rel="noopener">Google Maps</a>'+
        (a.code?' · <button class="lnk" type="button" data-act-pick="1">Ghim trên bản đồ</button>'+(a.loc?' · <button class="lnk" type="button" data-act-unpin="1">Bỏ ghim</button>':''):'')+'</dd>'+
      '<dt>Cơ sở trên Tender Map</dt><dd>'+(a.f ? esc(a.f.name)+(a.f.h&&a.f.h.pk&&a.f.h.pk.length?' · '+a.f.h.pk.length+' gói thầu':' · chưa có gói thầu')+' · <button class="lnk" type="button" data-act-tender="1">Xem thông tin thầu</button>' : '<span class="na">chưa gắn</span>')+
        (a.code?'<div class="fmq" style="margin-top:6px"><input class="inp" id="act-fq" type="search" autocomplete="off" placeholder="'+(a.f?"Gắn cơ sở khác…":"Gắn với cơ sở y tế trong danh mục…")+'"><div class="qsr" id="act-fr" hidden></div></div>':'')+'</dd></dl>', !!S.pick);
    html+='<div class="kpis"><div class="kpi"><b>'+x.v+'</b><span>Lượt '+typeLabel()+' trong kỳ</span></div><div class="kpi"><b>'+(a.last?d2(a.last):"—")+'</b><span>Lần thăm gần nhất</span></div><div class="kpi"><b>'+(a.last?days(a.last,NOW):"—")+'</b><span>Số ngày từ lần gần nhất</span></div></div>';
    html+='<h3>Lịch sử chăm sóc · CRM Surgical</h3><div id="actlog">'+logHtml(a)+'</div>';
    SB.innerHTML=html; if(SB._hk!==h.key){ SB.scrollTop=0; SB._hk=h.key; }
    var fq=document.getElementById("act-fq");
    if(fq) QS.wire(fq, document.getElementById("act-fr"), function(f){ link(a, f); });
    var lk=lkey(a);
    if(!S.logs[lk]) IDB.get("log:"+lk).then(function(c){ if(c && c.ok && !S.logs[lk]){ c._old=1; S.logs[lk]=c; if(selH && selH.acc===a){ var b0=document.getElementById("actlog"); if(b0) b0.innerHTML=logHtml(a); } } });
    if(!S.logs[lk] || S.logs[lk]._old || Date.now()-(S.logAt[lk]||0)>120000) loadLog(a);      /* luôn đọc lại ở nền (≤ 2 phút / lần) */
  }
  function loadLog(a){
    var k=lkey(a); if(S.logBusy[k]) return; S.logBusy[k]=1; S.logAt[k]=Date.now();
    var q=a.code ? "&code="+encodeURIComponent(a.code) : "&name="+encodeURIComponent(a.name)+"&prov="+encodeURIComponent(a.prov);
    getJSON(CRM_SURG+"?action=fuVisitLog&tk="+encodeURIComponent(FU.tk())+q).then(function(d){ return d; },function(e){ return {ok:false, error:e.message}; }).then(function(d){
      delete S.logBusy[k]; d=d||{ok:false};
      if(d.ok){ S.logs[k]=d; IDB.set("log:"+k, d); } else if(!S.logs[k] || !S.logs[k].ok) S.logs[k]=d; else S.logs[k]._err=d.error||"Chưa đọc lại được nhật ký.";
      if(selH && selH.acc===a){ var b=document.getElementById("actlog"); if(b) b.innerHTML=logHtml(a); }
    });
  }
  function logHtml(a){
    var d=S.logs[lkey(a)], busy=S.logBusy[lkey(a)];
    if(!d || !d.ok){                                                     /* chưa có nhật ký đủ ⇒ 3 lượt gần nhất có sẵn */
      var pre=(a.lv||[]).map(function(v){ return {d:v[0], pic:v[1], act:v[2], st:v[3], res:v[4], fb:v[5], next:v[6], ids:v[7]||[]}; });
      if(!pre.length) return d ? '<div class="note err">'+esc(d.error||"Chưa đọc được nhật ký.")+'</div>' : '<div class="empty">Đang đọc nhật ký từ CRM Surgical…</div>';
      return logRows(pre)+'<div class="cap">'+(d?esc(d.error||"Chưa đọc được đầy đủ nhật ký."):'3 lượt gần nhất · đang đọc toàn bộ nhật ký…')+'</div>';
    }
    if(!d.rows || !d.rows.length) return '<div class="empty">Chưa có lượt gặp nào trong CRM.</div>';
    return logRows(d.rows)+(d._old && busy?'<div class="cap">Bản đã lưu trên máy · đang cập nhật…</div>':d._err?'<div class="cap">'+esc(d._err)+'</div>':'');
  }
  function logRows(rows){
    return '<div class="fulog alog">'+rows.filter(function(r){ return !TESTP.test(r.pic||""); }).map(function(r){
      var ids=r.ids || (r.photo ? [driveId(r.photo)].filter(Boolean) : []);
      return '<div class="ev'+(isDone(r.st)?"":" pl")+'"><div class="d">'+d2(r.d)+(r.f&&r.f!==r.d?' → '+d2(r.f):'')+' · <i class="dot" style="background:'+picCol(r.pic)+'"></i> '+esc(r.pic)+' · <b>'+esc(r.act||r.task||"—")+'</b> · <span class="st '+(isDone(r.st)?"ok":"mute")+'">'+esc(r.st||"—")+'</span>'+(r.proc?' · '+esc(r.proc):'')+'</div>'+
        (r.res?'<div class="x">'+esc(r.res)+'</div>':(r.plan?'<div class="x" style="color:var(--t2)">Kế hoạch: '+esc(r.plan)+'</div>':''))+
        (r.fb||r.next?'<div class="d">'+(r.fb?'Phản hồi: '+esc(r.fb):'')+(r.fb&&r.next?' · ':'')+(r.next?'Bước tiếp theo: '+esc(r.next):'')+'</div>':'')+
        (r.stop?'<div class="d">Lý do dừng: '+esc(r.stop)+'</div>':'')+
        (ids.length?'<div class="lph">'+ids.slice(0,4).map(function(id){ return '<a href="'+dview(id)+'" target="_blank" rel="noopener" title="Mở ảnh"><img src="'+thumb(id,200)+'" alt="Ảnh '+d2(r.d)+'" loading="lazy" referrerpolicy="no-referrer"></a>'; }).join("")+'</div>':'')+
        (r.photo&&!ids.length||r.gps?'<div class="d">'+(r.photo&&!ids.length?'<a href="'+esc(r.photo)+'" target="_blank" rel="noopener">Ảnh</a>':'')+(r.photo&&!ids.length&&r.gps?' · ':'')+(r.gps?'<a href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.gps)+'" target="_blank" rel="noopener">Nơi chụp</a>'+(r.addr?' ('+esc(r.addr)+')':''):'')+'</div>':'')+'</div>'; }).join("")+'</div>';
  }
  /* ── ghim vị trí / gắn cơ sở (ghi sheet TENDER MAP · VỊ TRÍ ĐỊA BÀN) ── */
  function post(body){
    body.tk=FU.tk(); body.rid="lc"+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
    return fetch(CRM_SURG,{ method:"POST", body:JSON.stringify(body), headers:{"Content-Type":"text/plain;charset=utf-8"}, redirect:"follow", credentials:"omit" }).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); });
  }
  function saveLoc(a, loc, body){
    var old=a.loc; a.loc=loc; relocate(a);
    post(Object.assign({ action:"fuLocSave", code:a.code, name:a.name, prov:a.prov }, body)).then(function(d){
      if(!d || !d.ok){ throw new Error((d&&d.error)||"máy chủ chưa ghi nhận"); }
      if(d.loc!==undefined){ a.loc=d.loc; relocate(a); }
      XP.toast(body.op==="clear"?"Đã bỏ ghim vị trí":"Đã lưu vị trí của "+a.name);
    }).catch(function(e){ a.loc=old; relocate(a); XP.toast("Chưa lưu được vị trí: "+e.message, true); });
  }
  function relocate(a){
    var cf=a.f && a.f.src==="crm" ? a.f : null;
    locate(a); if(!a.f && cf){ a.f=cf; cf.ll=a.ll; }
    if(a.h){ a.h.xy=a.xy; a.h.f=a.f; a.h.oi=a.oi; }
    BYF={}; A.forEach(function(b){ if(b.f) (BYF[b.f.id]=BYF[b.f.id]||[]).push(b); });
    refresh();
  }
  function link(a, f){
    var lat=f.ll?f.ll[1]:"", lng=f.ll?f.ll[0]:"";
    saveLoc(a, [lat, lng, f.id, f.name, "danhmuc", (FU.auth()||{user:{}}).user.pic||"", ""], { lat:lat, lng:lng, fid:/^U:/.test(f.id)?"":f.id, fname:f.name, src:"danhmuc" });
  }
  function pickAt(x, y){
    var a=S.pick; if(!a) return; S.pick=null; document.getElementById("map").classList.remove("pickm");
    var lon=x/SC*180/Math.PI+LON0, m=Y1-y/SC, lat=(2*Math.atan(Math.exp(m))-Math.PI/2)*180/Math.PI;
    lat=Math.round(lat*1e6)/1e6; lon=Math.round(lon*1e6)/1e6;
    saveLoc(a, [lat, lon, a.f?a.f.id:"", a.f?a.f.name:"", "tay", (FU.auth()||{user:{}}).user.pic||"", ""], { lat:lat, lng:lon, fid:a.f&&!/^U:/.test(a.f.id)?a.f.id:"", fname:a.f?a.f.name:"", src:"tay" });
  }
  SB.addEventListener("click",function(e){
    if(F.view!=="act") return;
    var cb=e.target.closest("[data-cov]"); if(cb){ S.cov=cb.dataset.cov; lsSet("tm_act_cov",S.cov); if(selH && !selH.acc && !S.cov){ selH=null; crumbSet(); } LG.tmp=null; refresh(); return; }
    var b=e.target.closest("[data-act-pick],[data-act-unpin],[data-act-tender],[data-act-pic],[data-act-reload],[data-act-std],[data-act-stdo],[data-act-fu]"); if(!b) return;
    var a=selH && selH.acc;
    if(b.dataset.actReload){ S.err=""; load(); side(); return; }
    if(b.dataset.actPic){ if(!SCOPE.locked()) SCOPE.set(cp()===b.dataset.actPic ? "" : b.dataset.actPic); return; }
    if(!a) return;
    if(b.dataset.actPick){ S.pick = b.dataset.actPick==="1" ? a : null; document.getElementById("map").classList.toggle("pickm", !!S.pick); if(S.pick && MQ.matches) SHEET.to("peek"); accHtml(selH); return; }
    if(b.dataset.actUnpin){ saveLoc(a, null, { op:"clear" }); return; }
    if(b.dataset.actStdo){ var st=document.getElementById("act-stn"); if(st){ st.hidden=false; b.hidden=true; document.getElementById("act-std").focus(); } return; }
    if(b.dataset.actStd){ var v=String(document.getElementById("act-std").value||"").replace(/\s+/g," ").trim(); if(!v) return;
      var old=a.std; a.std=v; a.disp=v; if(a.h) a.h.name=v; if(a.f && a.f.src==="crm"){ a.f.name=v; a.f._q=null; } accHtml(selH);
      post({ action:"fuLocSave", op:"name", code:a.code, name:a.name, prov:a.prov, std:v }).then(function(d){ if(!d||!d.ok) throw new Error((d&&d.error)||"máy chủ chưa ghi nhận"); XP.toast("Đã lưu tên chuẩn"); })
        .catch(function(e){ a.std=old; a.disp=nameOf(a); if(a.h) a.h.name=a.disp; XP.toast("Chưa lưu được tên: "+e.message, true); if(selH&&selH.acc===a) accHtml(selH); });
      return; }
    if(b.dataset.actFu && a.f){ FU.open({ f:a.f }); return; }
    if(b.dataset.actTender && a.f){ F.view="win"; lsSet("tm_view","win"); renderFilters(); selectHosp(hospOf(a.f)); }
  });
  function openCode(code){ F.view="act"; lsSet("tm_view","act"); renderFilters(); var h=HK["A|"+code]; if(h && S.loaded){ refresh(); selectHosp(h); } else { S.open=code; ensure(); refresh(); } }
  FU.onLogin(function(){ if(F.view==="act" || S.open) load(); });
  /* bảng tính cho nút Xuất */
  function sheet(){
    if(!S.loaded) return null;
    var out=[["Ngày","PIC","Khách hàng","Mã khách hàng","Loại khách hàng","Tỉnh / thành","Loại việc","Hoạt động","Trạng thái","Có ảnh","Người phụ trách","Nguồn vị trí"]];
    rowsF().forEach(function(r){ var a=r.a; if(sel>=0 && a.ni!==sel) return; out.push([r.d, r.pic, a.name, a.code, a.type, a.ni!=null?NEW[a.ni][0]:a.prov, r.task, r.act, r.st, r.photo?"có":"", a.pic, SRC[a.src]||""]); });
    return ["Hoạt động Sales", out];
  }
  return { _S:S, _covBar:covBar, rows:function(){ return R; }, rowsP:function(){ return rowsF(); }, perLabel:perLabel, typeLabel:typeLabel, cp:cp, picCol:picCol, cov2:cov2, privN:privN, picStats:picStats, ensure:ensure, load:load, loaded:function(){ return S.loaded; }, build:build, filters:filters, sum:sum, stats:stats, col:col, pcol:pcol, legend:legend, tipP:tipP, tipH:tipH,
           side:side, accHtml:accHtml, tipFac:tipFac, tipCov:tipCov, covCol:covCol, covWhat:covWhat, cardFac:cardFac, cov:function(){ return F.view==="act" && !!S.cov && S.loaded && !!auth(); }, picking:function(){ return !!S.pick; }, pickAt:pickAt, openCode:openCode, byFac:function(f){ return (f && BYF[f.id]) || []; }, sheet:sheet, _A:function(){ return A; } };
})();

/* ═════════ CRM SURGICAL trong chi tiết cơ sở (backend crm-surgical ▸ fuCrm, chỉ phiên email công ty) ═════════
   Địa bàn khớp tên + tỉnh ⇒ mã, PIC, lượt gặp 12 tháng, người liên hệ (CBC, không SĐT), đơn hàng 12 tháng. Đệm trên máy theo phiên. */
var CRMX=(function(){
  var C={}, busy={};
  function url(h){ return CRM_SURG+"?action=fuCrm&tk="+encodeURIComponent(FU.tk())+"&hosp="+encodeURIComponent(h.name)+"&prov="+encodeURIComponent(NEW[h.ni][0])+"&olds="+encodeURIComponent(NEW[h.ni][2].join("|"))+(h.f&&h.f.id&&!/^[UH]:/.test(h.f.id)?"&fid="+encodeURIComponent(h.f.id):""); }
  function body(d){
    if(!d.ok) return '<div class="note'+(d.code==="AUTH"?"":" err")+'">'+esc(d.error||"Chưa đọc được CRM Surgical.")+'</div>';
    if(!d.acc) return '<div class="empty">Chưa thấy cơ sở này trong danh sách khách hàng của CRM Surgical (đối chiếu theo tên và tỉnh).</div>';
    var a=d.acc, v=d.visits||{}, o=d.orders||{}, html='<div class="acc"><span>Mã <b>'+esc(a.code)+'</b></span><span>Phụ trách <b>'+esc(a.pic||"—")+'</b></span>'+(a.type?'<span>'+esc(a.type)+'</span>':'')+(d.alt?'<span>+'+d.alt+' cơ sở tên gần giống</span>':'')+'</div>';
    html+='<div class="kpis"><div class="kpi"><b>'+(v.n12||0)+'</b><span>Lượt gặp khách 12 tháng'+(v.n12?' · '+(v.done12||0)+' hoàn thành':'')+'</span></div><div class="kpi"><b>'+(o.n||0)+'</b><span>Đơn hàng 12 tháng'+(o.amount?' · '+vnd(o.amount):'')+'</span></div><div class="kpi"><b>'+((d.cbc||[]).length)+'</b><span>Người liên hệ (CBC)</span></div></div>';
    var li=function(x){ return '<li><div class="d">'+d2(x.d)+' · '+esc(x.pic)+' · '+esc(x.act||"")+(x.st?' · '+esc(x.st):'')+'</div>'+(x.res?esc(x.res):'')+(x.fb||x.next?'<div class="d">'+(x.fb?'Phản hồi: '+esc(x.fb):'')+(x.fb&&x.next?' · ':'')+(x.next?'Bước tiếp theo: '+esc(x.next):'')+'</div>':'')+'</li>'; };
    if(v.last && v.last.length) html+='<ul>'+v.last.slice(0,5).map(li).join("")+'</ul>'+(v.last.length>5?'<details><summary style="cursor:pointer;font-size:12.5px;color:var(--blue)">Xem thêm '+(v.last.length-5)+' lượt gặp</summary><ul>'+v.last.slice(5).map(li).join("")+'</ul></details>':'');
    if(d.cbc && d.cbc.length) html+='<div class="ppl">'+d.cbc.map(function(x){ return '<span title="'+esc([x.spec,x.role,x.inf?"mức ảnh hưởng "+x.inf:""].filter(Boolean).join(" · "))+'"><b>'+esc(x.name)+'</b>'+(x.title?' · '+esc(x.title):'')+'</span>'; }).join("")+'</div>';
    if(o.prods && o.prods.length) html+='<div class="cap">Đơn hàng 12 tháng: '+esc(o.prods.map(function(x){ return x[0]+" "+nfmt(x[1]); }).join(" · "))+(o.last?' · gần nhất '+d2(o.last):'')+'</div>';
    return html+'<div class="cap"><button class="lnk" type="button" data-act-open="'+esc(a.code)+'">Xem trên bản đồ hoạt động</button> · <a href="https://manimedicalhanoi.github.io/MMH-CRM/" target="_blank" rel="noopener">Mở MMH CRM</a></div>';
  }
  var AT={}, WT=null;
  function paint(h){
    var b=document.getElementById("crmx"); if(!b || selH!==h) return;
    var d=C[h.key], head='<h3>CRM Surgical · cơ sở'+(d && d._old && busy[h.key]?' <span class="cap" style="text-transform:none;letter-spacing:0">· đang cập nhật</span>':'')+'</h3>';
    b.innerHTML=ACT.cardFac(h.f)+head+(d ? body(d) : '<div class="empty">Đang đọc CRM Surgical…</div>');
  }
  function fetchH(h){
    if(busy[h.key]) return; busy[h.key]=1; AT[h.key]=Date.now();
    getJSON(url(h)).then(function(r){ return r; },function(e){ return {ok:false, error:"Không kết nối được CRM Surgical ("+e.message+")."}; }).then(function(r){
      delete busy[h.key]; r=r||{ok:false};
      if(r.ok || r.code==="AUTH" || !C[h.key] || !C[h.key].ok){ C[h.key]=r; if(r.ok) IDB.set("crm:"+h.key, r); }
      paint(h);
    });
  }
  function fill(h){
    var box=document.getElementById("crmx"); if(!box) return;
    if(!FU.auth()){ box.innerHTML=""; return; }
    if(!C[h.key]) IDB.get("crm:"+h.key).then(function(c){ if(c && c.ok && !C[h.key]){ c._old=1; C[h.key]=c; paint(h); } });
    if(!C[h.key] || C[h.key]._old || Date.now()-(AT[h.key]||0)>120000) fetchH(h);       /* luôn đọc lại ở nền (≤ 2 phút / lần) */
    paint(h);
  }
  /* rê chuột ≥ 0,35 giây vào cơ sở ⇒ đọc trước, bấm vào là có ngay */
  function warm(h){ if(!FU.auth() || !h || h.ni==null || h.ni<0 || C[h.key] || busy[h.key]) return; clearTimeout(WT); WT=setTimeout(function(){ fetchH(h); }, 350); }
  return { fill:fill, warm:warm, clear:function(){ C={}; } };
})();

/* ═════════ GÓI THẦU TRÊN MUASAMCONG trong chi tiết cơ sở (29/11/2026, người dùng chốt: Tender Map là app duy nhất của Sales cho thầu + mua sắm) ═════════
   Backend tender-info ▸ wFac (MMH_WatchFac.gs): chủ đầu tư khớp tên cơ sở (bảng TÊN CHUNG · ĐỐI CHIẾU) ⇒ số gói đang mời thầu / kết quả / kế hoạch 12 tháng,
   dòng Thông tin thầu MANI (MANI trúng · NPP của MMH dự · đang mời thầu có hàng MANI), gói gần đây + hồ sơ đã tải, nút đăng ký theo dõi chủ đầu tư (wWatch).
   Sales không cần mở app Theo dõi gói thầu. Chỉ phiên email công ty; đệm trên máy theo cơ sở, đọc lại ở nền ≤ 2 phút / lần. */
/* ═════════ GỬI EMAIL NGAY (30/11/2026, người dùng: theo dõi 1 bệnh viện / TTYT / tỉnh mới ⇒ email ngay tình hình thầu gần nhất, sau đó email khi mở thầu / có kết quả)
   tender-info wNotifyNow (soát 12 tháng: đang mời thầu · đã mở thầu · kết quả · kế hoạch ⇒ RH_Notify của người bấm) ⇒ Training Hub rhNotifyNow ⇒ workflow GitHub gửi 1 email
   từ mmh.notify (~1–2 phút). Các email sau đó: bấm Theo dõi ⇒ tin mới / mở thầu / kết quả vào email sáng "Cập nhật thầu". ═════════ */
var SENDNOW=(function(){
  var busy={};
  function q2(o){ return Object.keys(o).map(function(k){ return "&"+k+"="+encodeURIComponent(o[k]==null?"":o[k]); }).join(""); }
  function send(key, q, btn){
    var t=FU.tk(); if(!t){ FU.toast("Đăng nhập để gửi email."); return; }
    if(busy[key]) return; busy[key]=1;
    var lb=btn?btn.textContent:""; if(btn){ btn.disabled=true; btn.textContent="Đang kiểm tra dữ liệu…"; }
    var done=function(msg){ delete busy[key]; if(btn){ btn.disabled=false; btn.textContent=lb; } if(msg) FU.toast(msg); };
    getJSON(TENDER_INFO+"?action=wNotifyNow&tk="+encodeURIComponent(t)+q2(Object.assign({line:DENT?"dent":"surg"}, q))).then(function(r){
      if(!r || !r.ok){ done((r&&r.error)||"Chưa kiểm tra được dữ liệu. Vui lòng thử lại."); return; }
      if(btn) btn.textContent="Đang gửi email…";
      return getJSON(TRAINING_HUB+"?action=rhNotifyNow&tk="+encodeURIComponent(t)+"&ref="+encodeURIComponent(r.ref)).then(function(m){
        if(m && m.ok) done("Đã kiểm tra "+r.total+" gói ("+(r.cnt?r.cnt.tb+" đang mời thầu · "+r.cnt.mo+" đã mở thầu · "+r.cnt.kq+" có kết quả":"")+"). Email sẽ tới hộp thư của bạn sau khoảng 1–2 phút.");
        else done((m&&m.error)||"Chưa gửi được email. Vui lòng thử lại.");
      });
    }).catch(function(e){ done("Không kết nối được máy chủ ("+e.message+")."); });
  }
  return { send:send };
})();

var MSCX=(function(){
  var C={}, busy={}, AT={}, WT=null, TL={khmt:"Kế hoạch", tbmt:"Mời thầu", kqdt:"Kết quả"};
  function args(h){
    var f=h.f||{}, id=f.id && !/^[UH]:/.test(f.id) ? f.id : "";
    return { src: id?"csyt":"", code:id, name:h.name, prov:NEW[h.ni][0], alt:(f.alias&&f.alias[0])||"" };
  }
  function url(action, q){ return TENDER_INFO+"?action="+action+"&tk="+encodeURIComponent(FU.tk())+Object.keys(q).map(function(k){ return "&"+k+"="+encodeURIComponent(q[k]==null?"":q[k]); }).join(""); }
  function money(v){ v=+v||0; return v ? vnd(v) : ""; }
  function dd(s){ s=String(s||""); var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s); return m ? m[3]+"/"+m[2]+"/"+m[1] : s; }
  function left(s){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||"")); if(!m) return null; return Math.ceil((new Date(+m[1],+m[2]-1,+m[3])-new Date(today()+"T00:00:00"))/864e5); }
  function pkgRow(d, x, docs){
    var c={}; (d.cols||[]).forEach(function(k,i){ c[k]=x[i]; });
    var t=c.type, k=t+":"+String(c.no||""), lf=t==="tbmt"?left(c.close):null, doc=docs[String(c.no||"").replace(/\s+/g,"").toUpperCase()];
    var tag='<span class="mt '+(t==="kqdt"?"k":t==="tbmt"?(lf!=null&&lf>=0?"o":"t"):"p")+'">'+(TL[t]||t)+'</span>';
    var meta=[dd(c.date), c.no, c.price?"Giá gói "+money(c.price):"", t==="kqdt"&&c.win?"Trúng "+money(c.win):"", t==="kqdt"&&c.winner?c.winner:"", t==="tbmt"&&c.close?(lf!=null&&lf>=0?"đóng thầu "+dd(c.close)+" · còn "+lf+" ngày":"đã đóng thầu "+dd(c.close)):""].filter(Boolean).map(esc).join(" · ");
    var files=doc&&doc.f&&doc.f.length ? '<div class="pchips">'+doc.f.map(function(f){ return '<a class="pc" href="'+esc(f.u)+'" target="_blank" rel="noopener" title="'+esc(f.n)+'">'+esc(f.d||f.n)+'</a>'; }).join("")+(doc.ag?'<span class="pc mut">'+doc.ag+' tài liệu chờ máy có VNeGP Agent tải</span>':'')+'</div>' : "";
    return '<li><div>'+tag+' <a href="'+esc((d.app||"")+"#g="+encodeURIComponent(k))+'" target="_blank" rel="noopener">'+esc(c.name)+'</a></div><div class="d">'+meta+'</div>'+files+'</li>';
  }
  function bookHtml(d){
    var B=d.book; if(!B) return "";
    var col=function(k){ var o={}; (B.cols[k]||[]).forEach(function(h,i){ o[h]=i; }); return o; }, html="";
    if(B.open && B.open.length){ var o=col("open");
      html+='<div class="msb"><b>Đang mời thầu · có hàng MANI</b><ul>'+B.open.slice(0,6).map(function(r){ return '<li><a href="'+esc(r[o["Trang gói"]]||"#")+'" target="_blank" rel="noopener">'+esc(r[o["Tên gói thầu"]])+'</a><div class="d">'+esc([r[o["Số TBMT"]], r[o["Nhóm sản phẩm MMH"]], r[o["Đóng thầu"]]?"đóng thầu "+dd(r[o["Đóng thầu"]]):"", r[o["NPP của MMH đã dự"]]?"Nhà phân phối đã tham dự: "+r[o["NPP của MMH đã dự"]]:""].filter(Boolean).join(" · "))+'</div>'+(r[o["Đoạn trích HSMT / tên hàng"]]?'<div class="d mut">'+esc(String(r[o["Đoạn trích HSMT / tên hàng"]]).slice(0,160))+'</div>':'')+'</li>'; }).join("")+'</ul></div>'; }
    if(B.npp && B.npp.length){ var n=col("npp"), seen={};
      var L=B.npp.filter(function(r){ var k=r[n["Số TBMT"]]+"|"+r[n["Tên phần/lô"]]+"|"+r[n["NPP của MMH"]]; if(seen[k]) return false; seen[k]=1; return true; });
      html+='<div class="msb"><b>Nhà phân phối của MMH tham dự thầu</b><ul>'+L.slice(0,8).map(function(r){ var kq=String(r[n["Kết quả"]]||""), cl=/win|trúng/i.test(kq)?"ok":/fail|trượt|không/i.test(kq)?"bad":"warn";
        return '<li><span class="st '+cl+'">'+esc(kq||"Chờ kết quả")+'</span> <b>'+esc(r[n["NPP của MMH"]])+'</b> · '+esc(r[n["Tên phần/lô"]]||r[n["Tên gói thầu"]])+'<div class="d">'+esc([r[n["Số TBMT"]], r[n["Giá dự thầu (VND)"]]?"giá dự thầu "+money(r[n["Giá dự thầu (VND)"]]):"", cl==="bad"&&r[n["Nhà thầu trúng phần này"]]?"trúng: "+r[n["Nhà thầu trúng phần này"]]:"", r[n["Lý do không đáp ứng"]]].filter(Boolean).join(" · "))+'</div></li>'; }).join("")+'</ul></div>'; }
    if(B.win && B.win.length){ var w=col("win"), by={};
      B.win.forEach(function(r){ var k=r[w["Số TBMT"]]; (by[k]=by[k]||[]).push(r); });
      html+='<div class="msb"><b>MANI trúng (từ 01/09/2026)</b><ul>'+Object.keys(by).slice(0,6).map(function(k){ var L=by[k], r=L[0];
        return '<li><a href="'+esc(r[w["Trang gói"]]||"#")+'" target="_blank" rel="noopener">'+esc(r[w["Tên gói thầu"]])+'</a><div class="d">'+esc([k, L.length+" mặt hàng", r[w["NPP của MMH"]]||r[w["Nhà thầu trúng"]], r[w["Hiệu lực HĐ đến (ước tính)"]]?"hiệu lực đến "+dd(r[w["Hiệu lực HĐ đến (ước tính)"]]):""].filter(Boolean).join(" · "))+'</div><div class="pchips">'+L.slice(0,6).map(function(x){ return '<span class="pc">'+esc((x[w["Ký mã hiệu"]]||String(x[w["Danh mục hàng hóa"]]).slice(0,40)))+(x[w["Số lượng"]]?' × '+nfmt(x[w["Số lượng"]]):'')+'</span>'; }).join("")+'</div></li>'; }).join("")+'</ul></div>'; }
    return html;
  }
  /* ═════ v47 (04/12/2026) — GÓI THẦU ĐANG DIỄN RA: mỗi gói 1 thẻ, 4 bước Kế hoạch ⇒ Hồ sơ mời thầu ⇒ Mở thầu ⇒ Kết quả, thông tin bước sau cộng dồn.
     Nguồn: tender-info wFac ▸ pipe (muasamcong: bước, dòng hàng MANI trong HSMT + đánh giá cấu hình, NPP dự / trúng từ Thông tin thầu MANI)
     + wPipe (nhà thầu, hạng giá NPP từng phần) + file thầu NPP (Hùng Vĩ / iCare: NPP của MMH đang dự, mã chào × SL) + Theo dõi thầu của Sales.
     Thứ tự: có kết quả ⇒ đã mở thầu ⇒ đang mời thầu (HSMT) ⇒ kế hoạch; gói có sản phẩm MANI trước. Doanh số: HSMT / mở thầu = ước tính nếu trúng; kết quả = doanh số thực. ═════ */
  var BID={}, BIDQ={}, STO={kh:0, tb:1, mo:2, kq:3}, STN=["Kế hoạch thầu","Hồ sơ mời thầu","Mở thầu","Kết quả"];
  function bare(t){ return String(t||"").replace(/\s+/g,"").toUpperCase().replace(/-\d{1,2}$/,""); }
  function priceOf(code){ var P=(FA._S&&FA._S.prices)||{}, k=String(code||"").trim().toUpperCase(); if(P[k]) return +P[k][0]||0; var k0=k.split(/[\/,;+ ]/)[0]; return P[k0] ? +P[k0][0]||0 : 0; }
  function short(n){ return String(n||"").replace(/^(công ty|cty)\s+(tnhh|cổ phần|cp)?\s*(một thành viên|mtv)?\s*/i,"").slice(0,40); }
  function entries(d, h){
    var E={}, today0=today();
    ((d&&d.pipe)||[]).forEach(function(p){ E[p.b]=Object.assign({}, p); });
    var cs=[]; try{ cs=FU.auth() ? FU.byFac(h.f||{id:""}) : []; }catch(_){}
    cs.forEach(function(c){ var b=bare(c.last&&c.last.tbmt); if(!b) return; var e=E[b]=E[b]||{ b:b, name:c.last.pkg||"", stage:c.stage>=7?"kq":"tb", lines:[], npp:[], win:[], hs:"", ev:{n:0}, rel:true, date:String(c.at||"").slice(0,10) }; e.fu=c; e.rel=true; });
    (h.pk||[]).forEach(function(p){ if(p.npp==="KQTT") return; var b=bare(p.tbmt); if(!b) return;
      var e=E[b]=E[b]||{ b:b, name:p.tender||"", stage:p.res==="Win"||p.res==="Fail"?"kq":"tb", lines:[], npp:[], win:[], hs:"", ev:{n:0}, rel:true, date:p.approve||"" };
      (e.nf=e.nf||[]).push(p); e.rel=true; if((p.res==="Win"||p.res==="Fail") && e.stage!=="kq" && !e.tb) e.stage="kq"; });
    var L=Object.keys(E).map(function(k){ return E[k]; });
    var cut=new Date(Date.now()-150*864e5).toISOString().slice(0,10);
    /* gói chỉ có ở file NPP / Theo dõi thầu (không thấy trên muasamcong) mà cũ hơn 150 ngày ⇒ không coi là đang diễn ra (file NPP hay để Pending) */
    L.forEach(function(e){ var dt=String((e.kq&&e.kq.date)||(e.tb&&e.tb.date)||(e.kh&&e.kh.date)||e.date||""), msc=!!(e.tb||e.kq||e.kh);
      e.msc=msc; e.cur = !msc ? (e.stage==="kq" ? dt>=cut : (!dt || dt>=cut)) : e.stage!=="kq" ? (e.stage!=="kh" || e.rel || dt>=cut) : dt>=cut; });
    L.forEach(function(e){ e._f=h.f; });
    L.sort(function(a,b){ return (b.rel-a.rel) || (STO[b.stage]-STO[a.stage]) || ((b.msc?1:0)-(a.msc?1:0)) || String(b.date||"").localeCompare(String(a.date||"")); });
    return L;
  }
  function needBids(L){
    var t=FU.tk(), nos=L.filter(function(e){ return (e.stage==="mo"||e.stage==="kq") && /^IB/.test(e.b) && !BID[e.b] && !BIDQ[e.b]; }).map(function(e){ return e.b; }).slice(0,10);
    if(!t || !nos.length) return;
    nos.forEach(function(b){ BIDQ[b]=1; });
    getJSON(TENDER_INFO+"?action=wPipe&tk="+encodeURIComponent(t)+"&nos="+encodeURIComponent(nos.join(","))).then(function(r){
      nos.forEach(function(b){ BID[b]=(r&&r.ok&&r.bid&&r.bid[b]) || {n:0, lots:{}}; });
      if(selH) paint(selH);
    }, function(){ nos.forEach(function(b){ delete BIDQ[b]; }); });
  }
  function bidEval(e){
    var B=BID[e.b]; if(!B) return BIDQ[e.b] ? {lv:"load"} : null;
    var lots=B.lots||{}, rows=[], ranks=[];
    Object.keys(lots).sort().forEach(function(k){ var L=lots[k]; (L.npp||[]).forEach(function(z){ ranks.push(z[1]);
      rows.push(esc(z[0])+(k?' · phần '+esc(k):'')+': hạng <b>'+(z[1]||"?")+'</b>/'+L.n+(L.min&&z[2]&&z[1]!==1?' · +'+((z[2]/L.min-1)*100).toFixed(1).replace(".",MDC)+'% so với giá thấp nhất':(z[1]===1?' · giá thấp nhất':''))); }); });
    if(!Object.keys(lots).length) return {lv:"none0", n:0};
    var r1=ranks.filter(function(r){ return r===1; }).length, lv=!ranks.length?"out":r1===ranks.length?"hi":r1?"part":ranks.indexOf(2)>=0?"mid":"lo";
    var top=[]; Object.keys(lots).forEach(function(k){ (lots[k].top||[]).forEach(function(x){ if(top.length<4 && !top.some(function(y){ return y[0]===x[0]; })) top.push(x); }); });
    return {lv:lv, n:B.n, rows:rows, top:top};
  }
  var BLV={ hi:["Khả năng trúng cao — nhà phân phối có giá thấp nhất","ok"], part:["Khả năng trúng một phần","warn"], mid:["Cạnh tranh — nhà phân phối xếp hạng 2","warn"], lo:["Khó trúng — giá nhà phân phối không thấp","bad"], out:["Nhà phân phối của MMH không có tên trong biên bản","bad"] };
  function evHtml(e){
    var E=(e.lines||[]).map(function(l){ return l.ev; }).filter(Boolean);
    if(!E.length) return "";
    var ok=E.filter(function(x){ return x.v==="ok"; }), no=E.filter(function(x){ return x.v==="no"; }), gen=E.filter(function(x){ return x.v==="gen"; }), codes=[];
    ok.forEach(function(x){ (x.c||[]).forEach(function(c){ if(codes.indexOf(c)<0) codes.push(c); }); });
    var out=[];
    if(ok.length) out.push('<span class="st ok">Cấu hình mở · MANI đáp ứng '+ok.length+'/'+E.length+' mặt hàng</span>'+(codes.length?' <span class="cap">mã '+esc(codes.slice(0,6).join(", "))+(codes.length>6?"…":"")+'</span>':''));
    if(no.length) out.push('<span class="st bad">MANI không đáp ứng '+no.length+' mặt hàng</span> <span class="cap">'+esc(no.slice(0,2).map(function(x){ return x.w; }).join("; "))+'</span>');
    if(gen.length && !ok.length && !no.length) out.push('<span class="st info">Mô tả chung, MANI tham dự được</span>');
    var oq=[]; E.forEach(function(x){ (x.o||[]).concat(x.ql||[]).forEach(function(y){ if(oq.indexOf(y)<0) oq.push(y); }); });
    if(oq.length) out.push('<span class="cap">Yêu cầu: '+esc(oq.slice(0,5).join(" · "))+'</span>');
    return '<div class="v47r"><span class="k">Cấu hình</span><div>'+out.join("<br>")+'</div></div>';
  }
  function linesHtml(e){
    var L=e.lines||[]; if(!L.length) return "";
    return '<div class="v47r"><span class="k">Mặt hàng MANI</span><div>'+L.slice(0,5).map(function(l){ var x=l.ev||{};
      return '<b>'+esc(l.g)+'</b>'+(l.it?' · '+esc(l.it):'')+(x.q?' · <b>'+nfmt(x.q)+'</b> '+esc(x.u||""):'')+(x.pu?' <span class="cap">· giá kế hoạch '+vnd(x.pu)+'</span>':''); }).join("<br>")+(L.length>5?'<br><span class="cap">+'+(L.length-5)+' dòng</span>':'')+'</div></div>';
  }
  var HS={ none:"Chưa tải được hồ sơ mời thầu", agent:"Hồ sơ mời thầu chờ máy có VNeGP Agent tải (chưa đọc được yêu cầu kỹ thuật)", unread:"HSMT đã tải, đang chờ đọc", read0:"HSMT đã đọc, không có mặt hàng MANI" };
  /* v51 (04/12/2026, người dùng: "1 view, chuyển tab theo tiến độ: kế hoạch · mời thầu · mở thầu · kết quả; đến đâu phân tích đến đấy —
     mở thầu ⇒ doanh số DỰ KIẾN, đã trúng ⇒ doanh số CHẮC CHẮN"). Mỗi gói 1 khung, 4 tab; tab đã có dữ liệu bấm được, tab chưa tới mờ;
     mặc định mở tab của bước mới nhất. Tab chỉ đổi nội dung trong khung (không vẽ lại cả trang), nhớ tab đã chọn theo số TBMT. */
  var TAB={};
  function estOf(e, from){   /* doanh số MMH: from "hs" = SL HSMT × giá MANI → NPP (mã MANI đáp ứng); "npp" = mã NPP chào (file NPP / biên bản) × giá MANI → NPP */
    var v=0, src="";
    var npp=function(){ (e.nf||[]).forEach(function(p){ if(p.res==="Fail") return; p.items.forEach(function(it){ if(p.res==="Win" && it.result!=="Win") return; var pr=priceOf(it.code||it.offer); if(pr) { v+=(+it.qty||0)*pr; src="mã nhà phân phối chào × giá MMH"; } }); }); };
    var hs=function(){ (e.lines||[]).forEach(function(l){ var x=l.ev; if(!x || x.v!=="ok" || !x.q) return; var pr=0; (x.c||[]).some(function(c){ pr=priceOf(c); return pr>0; }); if(pr){ v+=x.q*pr; src="số lượng trong HSMT × giá MMH"; } }); };
    if(from==="hs"){ hs(); if(!v) npp(); } else { npp(); if(!v) hs(); }
    return {v:v, src:src};
  }
  function partHtml(e){
    var part=[];
    (e.nf||[]).forEach(function(p){ part.push('<b>'+esc(NPP[p.npp]?NPP[p.npp].name:p.npp)+'</b> chào '+esc(p.items.slice(0,4).map(function(it){ return (it.offer||it.code)+(it.qty?" × "+nfmt(it.qty):""); }).join(", "))+(p.items.length>4?"…":"")); });
    if(!part.length && e.open && e.open.npp) part.push('<b>'+esc(e.open.npp)+'</b> đã tham dự');
    if(!part.length && (e.npp||[]).length) part.push((e.npp||[]).map(function(r){ return '<b>'+esc(r.npp)+'</b>'+(r.lot?' · '+esc(r.lot.slice(0,50)):''); }).filter(function(x,i,a){ return a.indexOf(x)===i; }).slice(0,3).join("<br>"));
    if(!part.length && e.fu) part.push('Sales đang theo dõi · '+esc((FU.ST&&FU.ST[e.fu.stage])||""));
    return '<div class="v47r"><span class="k">MANI tham dự</span><div>'+(part.length?'<span class="st ok">Có</span> '+part.join("<br>"):'<span class="cap">Chưa ghi nhận nhà phân phối của MMH tham dự gói này</span>')+'</div></div>';
  }

  /* ═════ v56 (05/12/2026, người dùng: "bước nào có thông tin rồi, bước nào đang tải — có biểu tượng"; "kế hoạch / HSMT ra bao nhiêu dao bao nhiêu chỉ";
     "gói tham dự phải thấy SL tham dự + giá dự thầu, so với hồ sơ mời thầu") ═════
     stIc(e,i) = trạng thái dữ liệu từng bước: ok (đã có, đã đọc) · wait (hệ thống đang tải / đang đọc) · agent (cần máy có VNeGP Agent) · no (chưa tới bước)
     grpSum(e) = tổng SL theo loại sản phẩm đọc được trong QĐ KHLCNT / HSMT (không cần mã) · cmpHtml(e) = NPP chào so với HSMT theo loại sản phẩm. */
  var IC={ ok:'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.3l2.3 2.3 4.7-5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    wait:'<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h6M3 10.5h6M3.6 1.5c0 2.6 4.8 2.6 4.8 4.5S3.6 8 3.6 10.5M8.4 1.5c0 2.6-4.8 2.6-4.8 4.5s4.8 2 4.8 4.5" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    agent:'<svg viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="2" width="9" height="6" rx="1" fill="none" stroke="currentColor" stroke-width="1.2"/><path d="M4 10.5h4M6 8v2.5" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/></svg>',
    no:'<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="6" cy="6" r="3.6" fill="none" stroke="currentColor" stroke-width="1.2" stroke-dasharray="2 1.6"/></svg>' };
  function icH(st){ return '<span class="v56ic '+st[0]+'" title="'+esc(st[1])+'" aria-label="'+esc(st[1])+'">'+IC[st[0]]+'</span>'; }
  function stIc(e, i){
    var L=e.lines||[];
    if(i===0){ if(!e.kh) return ["no","Gói không có kế hoạch lựa chọn nhà thầu riêng (hoặc chưa thấy trên muasamcong)"];
      if(L.some(function(l){ return /kế hoạch|khlcnt/i.test(l.k||""); }) || (e.stage==="kh" && L.length)) return ["ok","Đã đọc danh mục trong quyết định phê duyệt kế hoạch thầu"];
      if(docsOf(e,"kh").length) return [e.stage==="kh"?"wait":"ok", e.stage==="kh"?"Đã tải quyết định phê duyệt kế hoạch thầu, đang chờ đọc nội dung":"Đã tải quyết định phê duyệt kế hoạch thầu"];
      return e.stage==="kh" ? ["wait","Có kế hoạch thầu, hệ thống đang chờ tải quyết định phê duyệt"] : ["ok","Đã có số kế hoạch thầu, giá gói"]; }
    if(i===1){ if(!e.tb && !(e.nf||[]).length) return STO[e.stage]>=1 ? ["ok","Không có HSMT riêng (gói từ dữ liệu nhà phân phối / kết quả thầu)"] : ["no","Chưa có thông báo mời thầu"];
      var n=L.filter(function(l){ return !/kế hoạch|khlcnt/i.test(l.k||""); }).length;
      if(e.hs==="read") return ["ok","Đã đọc HSMT: "+(n||L.length)+" mặt hàng MANI"];
      if(e.hs==="read0") return ["ok","Đã đọc HSMT, không có mặt hàng MANI"];
      if(e.hs==="unread") return ["wait","HSMT đã tải, hệ thống đang đọc nội dung và xác nhận từng mặt hàng"];
      if(e.hs==="agent") return ["agent","HSMT chỉ tải được qua máy có VNeGP Agent (tiện ích MMH Tải hồ sơ thầu)"+(e.ag?" · "+e.ag+" tài liệu chờ":"")];
      return ["wait","Hệ thống đang chờ tải hồ sơ mời thầu"]; }
    if(i===2){ var T=e.tb||{}, lf=T.close?left(T.close):null;
      if(e.stage==="tb" || e.stage==="kh") return ["no", lf!=null&&lf>=0 ? "Đóng thầu "+dd(T.close)+" (còn "+lf+" ngày)" : "Chưa mở thầu"];
      var B=BID[e.b];
      if(B && B.lots && Object.keys(B.lots).length) return ["ok","Đã đọc biên bản: "+B.n+" nhà thầu tham dự"];
      if(BIDQ[e.b] && !B) return ["wait","Đang đọc bảng nhà thầu tham dự"];
      return ["wait","Đã đóng thầu, hệ thống đang chờ tải biên bản mở thầu / bảng nhà thầu"]; }
    if(e.stage!=="kq") return ["no","Chưa có kết quả"];
    if((e.win||[]).length || docsOf(e,"kq").length || (e.npp||[]).some(function(r){ return r.res && !/pend/i.test(r.res); }) || (e.nf||[]).some(function(p){ return p.res==="Win"||p.res==="Fail"; })) return ["ok","Đã có kết quả lựa chọn nhà thầu"];
    return ["wait","Có kết quả, hệ thống đang chờ tải danh sách hàng hóa trúng thầu"];
  }
  /* loại sản phẩm của 1 dòng chữ (tên nhóm / tên phần / mã) — dùng chung P8 */
  function gKey(t){ t=String(t||"");
    if(DENT){ var d=dentGrp("", "", t); return FU.KD().some(function(x){ return x.k===d; }) ? d : ""; }
    if(/kìm vi|kẹp vi|forcep/i.test(t)) return "forcep"; if(/móc|hook/i.test(t)) return "hook"; if(/ghim|đính da|manipler|stapler/i.test(t)) return "ghim";
    if(/chỉ|\bchi\b|suture|nylon|polyester|vicryl|pga/i.test(t)) return "chi"; if(/dao|knife|slit|keratome|crescent|\bm(sl|st|cu|rs|gl|dp)/i.test(t)) return "dao"; return ""; }
  function gName(k){ var x=FU.KD().filter(function(y){ return y.k===k; })[0]; return x ? x.n.replace(/ \(.*\)$/,"") : (k||"Khác"); }
  function gUnit(k){ return ({chi:"sợi"})[k] || (DENT?"SP":"cái"); }
  function grpAgg(e){
    var o={}, L=(e.lines||[]);
    L.forEach(function(l){ var k=gKey(l.g+" "+l.it)||"x", x=o[k]=o[k]||{k:k, q:0, n:0, pt:0, u:"", nq:0}, ev=l.ev||{};
      x.n++; if(ev.q){ x.q+=+ev.q||0; x.nq++; } if(ev.u && !x.u) x.u=ev.u; x.pt+=(+ev.pt||0) || ((+ev.q||0)*(+ev.pu||0)); });
    return o;
  }
  function grpSum(e, lb){
    var o=grpAgg(e), ks=Object.keys(o); if(!ks.length) return "";
    return '<div class="v47r v56gs"><span class="k">'+(lb||"Tổng hợp")+'</span><div>'+ks.map(function(k){ var x=o[k];
      return '<span class="v56g"><b>'+esc(k==="x"?"Khác":gName(k))+'</b> '+(x.q?'<b class="q">'+nfmt(x.q)+'</b> '+esc(x.u||gUnit(k)):'<span class="cap">chưa đọc được số lượng</span>')+
        ' <span class="cap">· '+x.n+' mặt hàng'+(x.nq&&x.nq<x.n?' ('+x.nq+' có số lượng)':'')+(x.pt?' · giá kế hoạch '+vnd(x.pt):'')+'</span></span>'; }).join("")+
      ((e.lines||[]).length>=12?'<span class="cap">Đọc được 12 dòng đầu. Xem đầy đủ trong hồ sơ</span>':'')+'</div></div>';
  }
  function cmpHtml(e){
    var H=grpAgg(e), N={}, has=false;
    (e.nf||[]).forEach(function(p){ p.items.forEach(function(it){ var k=gKey([it.cat, GK&&GK[it.g]?GK[it.g].vi:it.g, it.code].join(" "))||"x", x=N[k]=N[k]||{q:0, v:0, who:{}};
      x.q+=+it.qty||0; x.v+=(+it.value||((+it.qty||0)*(+it.price||0))); x.who[NPP[p.npp]?NPP[p.npp].name:p.npp]=1; has=true; }); });
    if(!has) (e.npp||[]).forEach(function(r){ var k=gKey(r.lot)||Object.keys(H)[0]||"x", x=N[k]=N[k]||{q:0, v:0, who:{}}; x.v+=+r.bid||0; x.who[r.npp]=1; has=true; });
    if(!has) return "";
    var ks=Object.keys(H).concat(Object.keys(N)).filter(function(k,i,A){ return A.indexOf(k)===i; });
    return '<div class="v47r v56cmp"><span class="k">So với HSMT</span><div><table><thead><tr><th>Loại</th><th class="r">HSMT</th><th class="r">NPP chào</th><th class="r">Giá dự thầu</th></tr></thead><tbody>'+
      ks.map(function(k){ var h=H[k]||{}, n=N[k]||{}, u=h.u||gUnit(k), pc=h.q&&n.q?Math.round(n.q/h.q*100):0;
        return '<tr><td><b>'+esc(k==="x"?"Khác":gName(k))+'</b>'+(n.who?'<div class="cap">'+esc(Object.keys(n.who).join(", "))+'</div>':'')+'</td>'+
          '<td class="r">'+(h.q?nfmt(h.q)+' '+esc(u):h.n?'<span class="cap">'+h.n+' mặt hàng</span>':'<span class="cap">—</span>')+(h.pt?'<div class="cap">KH '+vnd(h.pt)+'</div>':'')+'</td>'+
          '<td class="r">'+(n.q?'<b>'+nfmt(n.q)+'</b> '+esc(u)+(pc?'<div class="cap'+(pc<80?' w':'')+'">'+pc+'% số lượng HSMT</div>':''):'<span class="cap">—</span>')+'</td>'+
          '<td class="r">'+(n.v?'<b>'+vnd(n.v)+'</b>'+(h.pt?'<div class="cap'+(n.v>h.pt?' w':'')+'">'+Math.round(n.v/h.pt*100)+'% giá kế hoạch</div>':''):'<span class="cap">—</span>')+'</td></tr>'; }).join("")+
      '</tbody></table></div></div>';
  }
  function revRow(lb, v, note, cls){ return '<div class="v47r v51rev'+(cls?' '+cls:'')+'"><span class="k">'+lb+'</span><div><b>'+vnd(v)+'</b> <span class="cap">'+note+'</span></div></div>'; }
  function paneKh(e){
    var K=e.kh||{}, h='';
    if(K.date || K.price) h+='<div class="v47r"><span class="k">Kế hoạch</span><div>'+esc([K.no||"", K.date?"phê duyệt "+dd(K.date):"", K.price?"giá gói "+money(K.price):""].filter(Boolean).join(" · "))+'</div></div>';
    if(!e.kh) h+='<div class="v47r"><span class="k">Kế hoạch</span><div class="cap">Gói không có kế hoạch lựa chọn nhà thầu riêng trên muasamcong (hoặc chưa tải)</div></div>';
    if(e.stage==="kh" || (e.lines||[]).some(function(l){ return /kế hoạch|khlcnt/i.test(l.k||""); })) h+=grpSum(e, "Danh mục kế hoạch");   /* v56 */
    if(e.stage==="kh"){ h+=linesHtml(e); if(!(e.lines||[]).length) h+='<div class="v47r"><span class="k">Sản phẩm</span><div class="cap">Chưa đọc được danh mục trong quyết định phê duyệt kế hoạch thầu</div></div>'; }
    return h;
  }
  function paneTb(e){
    var T=e.tb||{}, lf=T.close ? left(T.close) : null, h='';
    if(T.date || T.close) h+='<div class="v47r"><span class="k">Thông báo</span><div>'+esc([T.date?"đăng "+dd(T.date):"", T.close?"đóng thầu "+dd(T.close)+(lf!=null&&lf>=0?" · còn "+lf+" ngày":""):"", T.price?"giá gói "+money(T.price):""].filter(Boolean).join(" · "))+'</div></div>';
    h+=grpSum(e)+linesHtml(e)+evHtml(e);
    if(!(e.lines||[]).length && e.hs && HS[e.hs]) h+='<div class="v47r"><span class="k">HSMT</span><div class="cap">'+esc(HS[e.hs])+(e.ag?' · '+e.ag+' tài liệu chờ máy có VNeGP Agent':'')+'</div></div>';
    h+=partHtml(e)+cmpHtml(e);
    var es=estOf(e, "hs"); if(es.v) h+=revRow('Doanh số ước tính', es.v, 'nếu trúng · '+esc(es.src), 'est');
    return h;
  }
  function paneMo(e){
    var be=bidEval(e), h='';
    if(!be) h+='<div class="v47r"><span class="k">Biên bản</span><div class="cap">Đã đóng thầu, chưa đọc biên bản mở thầu</div></div>';
    else if(be.lv==="load") h+='<div class="v47r"><span class="k">Biên bản</span><div class="cap">Đang đọc biên bản…</div></div>';
    else if(be.lv==="none0") h+='<div class="v47r"><span class="k">Biên bản</span><div class="cap">Chưa có bảng nhà thầu tham dự (đang tải bổ sung)</div></div>';
    else h+='<div class="v47r"><span class="k">Biên bản</span><div>'+(BLV[be.lv]?'<span class="st '+BLV[be.lv][1]+'">'+BLV[be.lv][0]+'</span><br>':'')+'<b>'+be.n+'</b> nhà thầu'+(be.rows.length?'<br>'+be.rows.slice(0,4).join("<br>"):'')+
      (be.top.length?'<br><span class="cap">Giá thấp nhất: '+be.top.map(function(x){ return esc(short(x[0]))+(x[1]?' '+money(x[1]):''); }).join(" · ")+'</span>':'')+'</div></div>';
    h+=partHtml(e)+cmpHtml(e);
    var es=estOf(e, "npp");
    if(es.v && !(be && be.lv==="out")) h+=revRow('Doanh số ước tính', es.v, (be&&BLV[be.lv]?esc(BLV[be.lv][0].split(" — ")[0])+' · ':'')+'nếu trúng · '+esc(es.src), 'est');
    else if(be && be.lv==="out") h+=revRow('Doanh số ước tính', 0, 'Nhà phân phối của MMH không tham dự gói này', 'est');
    return h;
  }
  function paneKq(e){
    var rs=[], h='';
    if(e.kq && e.kq.winner) rs.push('Nhà thầu trúng: <b>'+esc(short(e.kq.winner))+'</b>'+(e.kq.win?' · '+money(e.kq.win):''));
    var nW=(e.npp||[]).filter(function(r){ return /^w|trúng/i.test(r.res) && !/không/i.test(r.res); }), nF=(e.npp||[]).filter(function(r){ return /^f|trượt|không/i.test(r.res); });
    (e.nf||[]).forEach(function(p){ if(p.res==="Win") rs.push('<span class="st ok">'+esc(NPP[p.npp].name)+' trúng</span> '+esc(p.items.filter(function(it){ return it.result==="Win"; }).slice(0,4).map(function(it){ return it.code+" × "+nfmt(it.qty); }).join(", ")));
      else if(p.res==="Fail") rs.push('<span class="st bad">'+esc(NPP[p.npp].name)+' trượt</span>'+(p.note?' <span class="cap">'+esc(p.note.slice(0,120))+'</span>':'')); });
    if(!(e.nf||[]).length){ nW.slice(0,3).forEach(function(r){ rs.push('<span class="st ok">'+esc(r.npp)+' trúng</span>'+(r.lot?' '+esc(r.lot.slice(0,60)):'')); });
      nF.slice(0,3).forEach(function(r){ rs.push('<span class="st bad">'+esc(r.npp)+' trượt</span>'+(r.lot?' '+esc(r.lot.slice(0,50)):'')+(r.winner?' · trúng: '+esc(short(r.winner)):'')+(r.why?' <span class="cap">'+esc(r.why.slice(0,100))+'</span>':'')); }); }
    /* v54 (05/12/2026, người dùng: "MANI trúng sản phẩm gì?"): tách hàng MANI ⇄ hàng hãng khác do NPP của MMH trúng; ghi tên mặt hàng + mã + SL */
    var wl=function(L){ return L.slice(0,4).map(function(w){ var nm=String(w.item||"").slice(0,48), cd=w.code&&nm.indexOf(w.code)<0?' ('+w.code+')':'';
      return '<div class="v54w">'+esc(nm||w.code||"")+esc(cd)+(w.qty?' × <b>'+nfmt(w.qty)+'</b>'+(w.unit?' '+esc(MTR(w.unit)):''):'')+(w.mani!==1&&w.brand?' <span class="cap">· hãng '+esc(w.brand)+'</span>':'')+'</div>'; }).join("")+(L.length>4?'<span class="cap">+'+(L.length-4)+' mặt hàng</span>':''); };
    var wM=(e.win||[]).filter(function(w){ return w.mani===1; }), wN=(e.win||[]).filter(function(w){ return w.mani!==1; });
    if(wM.length) rs.push('<span class="st ok">MANI trúng</span>'+wl(wM)+(wM[0].end?'<span class="cap">hiệu lực đến '+dd(wM[0].end)+'</span>':''));
    if(wN.length) rs.push('<span class="st info">'+esc(wN[0].npp||"Nhà phân phối của MMH")+' trúng (không phải hàng MANI)</span>'+wl(wN));
    if(!rs.length) rs.push('<span class="cap">Chưa có chi tiết kết quả</span>');
    h+='<div class="v47r"><span class="k">Kết quả</span><div>'+rs.join("<br>")+'</div></div>';
    var act=0; (e.win||[]).forEach(function(w){ if(w.mani===1) act+=(+w.usd||0)*USD_RATE; });   /* v54: doanh số MMH chỉ hàng MANI */
    if(!act && (e.nf||[]).some(function(p){ return p.res==="Win"; })) act=estOf(e, "npp").v;
    var lost=!act && ((e.nf||[]).some(function(p){ return p.res==="Fail"; }) || nF.length);
    if(act) h+=revRow('Doanh số MMH', act, 'chắc chắn · theo kết quả trúng thầu', 'won');
    else if(lost) h+=revRow('Doanh số MMH', 0, 'Nhà phân phối của MMH không trúng', 'lost');
    return h;
  }
  /* v52 (05/12/2026, người dùng: "có HSMT ⇒ hyperlink luôn, có KQTT ⇒ link, KHLCNT ⇒ link"): tài liệu đã tải của gói xếp đúng bước
     (backend MMH_WatchPipe v1.1 gửi phần s = kh · tbmt · mo · kq + trang gói pg; bản cũ chưa có s ⇒ đoán theo tên tài liệu) */
  function docSec(f){
    var s=String(f.s||""), n=String(f.n||"").toLowerCase();
    if(s==="kh"||s==="tbmt"||s==="mo"||s==="kq") return s==="tbmt"?"tb":s;
    if(/kế hoạch|khlcnt/.test(n)) return "kh";
    if(/biên bản mở|nhà thầu tham dự/.test(n)) return "mo";
    if(/kết quả|kqlcnt|danh sách hàng hóa|danh sách nhà thầu|báo cáo đánh giá|phê duyệt kết quả|quyết định/.test(n)) return "kq";
    return "tb";
  }
  function docsOf(e, k){ return (e.docs||[]).filter(function(f){ return f.u && docSec(f)===k; }); }
  var PGK={ kh:"khmt", tb:"tbmt", mo:"tbmt", kq:"kqdt" }, DOCLB={ kh:"Kế hoạch thầu", tb:"Hồ sơ mời thầu", mo:"Biên bản mở thầu", kq:"Kết quả" };
  function docRow(e, k){
    var L=docsOf(e, k), pg=(e.pg||{})[PGK[k]];
    if(!L.length && !pg) return "";
    return '<div class="v47r v52doc"><span class="k">Tài liệu</span><div>'+L.slice(0,6).map(function(f){ return '<a class="v52a" href="'+esc(f.u)+'" target="_blank" rel="noopener" title="Mở '+esc(f.n)+'">'+esc(f.n.replace(/^(IB|PL)\d+[-\d]*\s*-\s*/,""))+'</a>'; }).join("")+
      (pg?'<a class="v52a pg" href="'+esc(pg)+'" target="_blank" rel="noopener" title="Mở trang gói trên muasamcong">Trang gói ↗</a>':'')+'</div></div>';
  }
  function hasDoc(e, k){ return docsOf(e, k).length>0; }
  var PANES=[["kh","Kế hoạch",function(e){ return docRow(e,"kh")+paneKh(e); }],["tb","Mời thầu",function(e){ return docRow(e,"tb")+paneTb(e); }],["mo","Mở thầu",function(e){ return docRow(e,"mo")+paneMo(e); }],["kq","Kết quả",function(e){ return docRow(e,"kq")+paneKq(e); }]];
  function card(e, d){
    var k=STO[e.stage]||0, P=e.tb||e.kq||e.kh||{};
    var tag=!e.msc && e.stage==="tb" ? '<span class="mt o">NPP đang tham dự</span>' : {kq:'<span class="mt k">Kết quả</span>', mo:'<span class="mt t">Đã mở thầu</span>', tb:'<span class="mt o">Đang mời thầu</span>', kh:'<span class="mt p">Kế hoạch thầu</span>'}[e.stage];
    var meta=[e.b, P.price?"giá gói "+money(P.price):""].filter(Boolean).map(esc).join(" · ");
    var url=(d&&d.app?d.app+"#g="+encodeURIComponent((e.stage==="kh"?"khmt:":"tbmt:")+(P.no||e.b)):"");
    var cur=TAB[e.b]!=null && TAB[e.b]<=k ? TAB[e.b] : k;
    var tabs='<div class="v51tabs" role="tablist">'+PANES.map(function(x,i){ var on=i<=k;
      return '<button type="button" role="tab" class="'+(i===cur?"on ":"")+(on?(i<k?"d":"c"):"no")+'"'+(on?' data-v51tab="'+esc(e.b)+'|'+i+'"':' disabled')+' aria-selected="'+(i===cur)+'"><i>'+(i+1)+'</i>'+x[1]+icH(stIc(e,i))+(on&&hasDoc(e,x[0])?'<b class="v52d" title="Có tài liệu đã tải"></b>':'')+'</button>'; }).join("")+'</div>';
    var panes=PANES.map(function(x,i){ return i<=k ? '<div class="v51pane'+(i===cur?" on":"")+'" data-i="'+i+'">'+x[2](e)+'</div>' : ''; }).join("");
    var html='<div class="v47c v51c'+(e.rel?'':' mute')+'" data-b="'+esc(e.b)+'"><div class="v47t">'+tag+' '+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(e.name||P.name||e.b)+'</a>':esc(e.name||e.b))+'</div><div class="cap">'+meta+'</div>'+(e.rel?FU.joinRow(e._f, e):"")+tabs+panes;
    /* v52: tài liệu đã nằm trong tab từng bước; dải "Hồ sơ" dưới thẻ = mở nhanh bản mới nhất của mỗi bước, không cần bấm tab */
    var qk=["kh","tb","mo","kq"].filter(function(x){ return hasDoc(e,x) || (e.pg||{})[PGK[x]]; });
    if(qk.length) html+='<div class="v52q"><span>Hồ sơ</span>'+qk.map(function(x){ var f=docsOf(e,x)[0], u=f?f.u:(e.pg||{})[PGK[x]];
      return '<a href="'+esc(u)+'" target="_blank" rel="noopener" title="'+esc(f?f.n:"Trang gói trên muasamcong")+'">'+DOCLB[x]+(f?'':' ↗')+'</a>'; }).join("")+'</div>';
    return html+'</div>';
  }
  document.addEventListener("click", function(ev){
    var b=ev.target.closest("[data-v51tab]"); if(!b) return;
    ev.preventDefault(); ev.stopPropagation();
    var p=b.dataset.v51tab.split("|"), i=+p[1], c=b.closest(".v51c"); TAB[p[0]]=i; if(!c) return;
    c.querySelectorAll(".v51tabs button").forEach(function(x,j){ x.classList.toggle("on", j===i); x.setAttribute("aria-selected", j===i); });
    c.querySelectorAll(".v51pane").forEach(function(x){ x.classList.toggle("on", +x.dataset.i===i); });
  }, true);
  function pipeHtml(d, h){
    var L=entries(d, h), main=L.filter(function(e){ return e.cur && (e.rel || e.stage!=="kq"); }), rest=L.filter(function(e){ return main.indexOf(e)<0; });
    var mainR=main.filter(function(e){ return e.rel; }), mainO=main.filter(function(e){ return !e.rel; });
    needBids(mainR.concat(mainO.slice(0,4)));
    var html=L.length?'<div class="v56lg">'+icH(["ok","Đã có thông tin"])+'đã có'+icH(["wait","Hệ thống đang tải / đang đọc"])+'đang tải, đang đọc'+icH(["agent","Cần máy có VNeGP Agent"])+'cần máy Agent'+icH(["no","Chưa tới bước này"])+'chưa tới</div>':'';
    if(mainR.length) html+=mainR.slice(0,10).map(function(e){ return card(e, d); }).join("");
    else html+='<div class="empty">Cơ sở này chưa có gói đang diễn ra có sản phẩm MANI'+(d&&d.pipe?'':' (đang đọc dữ liệu muasamcong)')+'.</div>';
    if(mainO.length) html+='<details class="v47more"><summary>'+mainO.length+' gói khác đang diễn ra (chưa thấy sản phẩm MANI trong hồ sơ)</summary>'+mainO.slice(0,15).map(function(e){ return card(e, d); }).join("")+'</details>';
    if(rest.length) html+='<details class="v47more"><summary>'+rest.length+' gói cũ hơn của chủ đầu tư</summary><ul class="v47old">'+rest.slice(0,40).map(function(e){ var P=e.tb||e.kq||e.kh||{};
      return '<li><span class="mt '+(e.stage==="kq"?"k":e.stage==="kh"?"p":"t")+'">'+({kq:"Kết quả",mo:"Mở thầu",tb:"Mời thầu",kh:"Kế hoạch"})[e.stage]+'</span> '+esc(e.name||e.b)+'<div class="d">'+esc([e.b, P.date?dd(P.date):"", P.price?"giá gói "+money(P.price):"", e.kq&&e.kq.winner?"trúng: "+short(e.kq.winner):""].filter(Boolean).join(" · "))+'</div>'+
        (function(){ var q=["kh","tb","mo","kq"].map(function(x){ var f=docsOf(e,x)[0], u=f?f.u:(e.pg||{})[PGK[x]]; return u ? '<a href="'+esc(u)+'" target="_blank" rel="noopener">'+DOCLB[x]+'</a>' : ''; }).filter(Boolean); return q.length ? '<div class="v52q sm">'+q.join("")+'</div>' : ''; })()+'</li>'; }).join("")+'</ul></details>';
    return html;
  }
  function body(d, h){
    if(!d.ok) return '<div class="note'+(d.code==="AUTH"?"":" err")+'">'+esc(d.error||"Chưa đọc được dữ liệu muasamcong.")+(d.code==="AUTH"?'':' <button class="lnk" type="button" data-msc-retry="1">Thử lại</button>')+'</div>'+pipeHtml(null, h);
    if(!d.inv){
      var a=args(h), html=pipeHtml(d, h)+'<div class="empty">Chưa xác định được chủ đầu tư trên muasamcong trùng tên cơ sở này.</div>';
      if(d.st==="ask" && d.cands && d.cands.length) html+='<div class="cap" id="mcand-h">Chọn đúng tên chủ đầu tư'+(WANT[h.key]?' để theo dõi':'')+':</div><div class="mcand'+(WANT[h.key]?' want':'')+'">'+d.cands.map(function(c){ return '<button class="btn sm" type="button" data-msc-set="'+esc(c.name)+'">'+esc(c.name)+(c.prov?' · '+esc(c.prov):'')+(c.n?' · '+c.n+' gói':'')+'</button>'; }).join("")+'<button class="btn sm" type="button" data-msc-no="1">Không có trong danh sách</button></div>';
      return html;
    }
    var n=d.n||{}, W=d.watch;
    var html=pipeHtml(d, h);
    html+='<div class="v47inv"><div class="acc"><span>Chủ đầu tư <b>'+esc(d.inv)+'</b> · '+(n.open||0)+' đang mời thầu · '+(n.kq||0)+' kết quả · '+(n.kh||0)+' kế hoạch (12 tháng)</span>'+(d.st==="auto"&&d.id?' <button class="lnk" type="button" data-msc-wrong="1">Không phải?</button>':'')+'</div>';
    html+='<div class="mwat">'+(W ? '<span class="st ok">Đang theo dõi chủ đầu tư này</span> <button class="lnk" type="button" data-msc-watch="0">Bỏ theo dõi</button>'
      : '<button class="btn sm pri" type="button" data-msc-watch="1">Theo dõi chủ đầu tư này</button>')+
      ' <button class="btn sm" type="button" data-msc-now="1" title="Kiểm tra dữ liệu hệ thống đang có (12 tháng) và gửi ngay cho bạn 1 email về tình hình thầu của cơ sở này">Gửi email ngay</button></div>';
    html+='<div class="cap">'+(d.book&&d.book.url?'<a href="'+esc(d.book.url)+'" target="_blank" rel="noopener">Mở Thông tin thầu MANI</a> · ':'')+'<a href="'+esc((d.app||"")+"#inv="+encodeURIComponent(d.inv))+'" target="_blank" rel="noopener">Công cụ Theo dõi gói thầu</a></div></div>';
    return html;
  }
  /* v35: nút Theo dõi trên tiêu đề cơ sở — luôn hiện (chưa đăng nhập ⇒ mời đăng nhập; chưa khớp tên chủ đầu tư ⇒ chỉ chỗ chọn / theo dõi theo tên cơ sở) */
  function watchBtn(h){
    var d=C[h.key];
    if(d && d.ok && d.watch) return '<button class="btn sm hwq-on" type="button" data-hw="0" title="Đang theo dõi '+esc(d.inv||h.name)+'. Bấm để bỏ theo dõi">✓ Đang theo dõi</button>';
    return '<button class="btn sm pri" type="button" data-hw="1" title="Nhận tin kế hoạch, mời thầu, mở thầu, kết quả của cơ sở này ở nút Mới cập nhật và trong email sáng; hệ thống tự tải hồ sơ">Theo dõi</button>';
  }
  function hdr(h){ var w=document.getElementById("hwq"); if(w && selH===h) w.innerHTML=watchBtn(h); }
  function quickWatch(h, btn){
    if(!FU.auth()){ FU.toast("Đăng nhập email công ty để theo dõi cơ sở này."); var bx=document.getElementById("mscx"); if(bx){ bx.innerHTML=FU.loginHtml(true); bx.scrollIntoView({behavior:"smooth",block:"center"}); } return; }
    var d=C[h.key];
    if(btn && btn.dataset.hw==="0"){ setWatch(h, false, btn); return; }
    if(!d || d._old && !d.inv){ if(btn){ btn.disabled=true; btn.textContent="Đang tìm chủ đầu tư…"; } PEND[h.key]=1; fetchH(h); return; }
    if(d.ok && d.inv){ setWatch(h, true, btn); return; }
    if(d.ok && d.st==="ask" && d.cands && d.cands.length){ WANT[h.key]=1; paint(h);
      var tb=SB.querySelector('.v53tabs [data-dtab="goi"]'); if(tb && !tb.classList.contains("on")) tb.click();   /* v54: khung chọn tên nằm ở tab Gói thầu */
      FU.toast("Có "+d.cands.length+" tên chủ đầu tư gần giống trên muasamcong. Bấm đúng tên (đang tô vàng) để theo dõi.");
      var b2=document.querySelector("#mscx .mcand") || document.getElementById("mscx"); if(b2) b2.scrollIntoView({behavior:"smooth",block:"center"}); return; }
    /* chưa khớp được tên chủ đầu tư ⇒ theo dõi theo đúng tên cơ sở (tin có tên chủ đầu tư trùng tên này sẽ vào) */
    if(btn) btn.disabled=true;
    getJSON(url("wWatch", {inv:h.name, on:1})).then(function(r){
      if(r && r.ok){ C[h.key]=Object.assign({}, d||{ok:true}, {watch:r.watch, inv:(d&&d.inv)||""}); FU.toast("Đã theo dõi theo tên \""+h.name+"\" (chưa khớp được tên chủ đầu tư trên muasamcong)."); }
      else FU.toast((r&&r.error)||"Chưa lưu được. Vui lòng thử lại.");
      paint(h);
    },function(e){ FU.toast("Không kết nối được máy chủ ("+e.message+")."); paint(h); });
  }
  var PEND={}, WANT={};
  function paint(h){
    hdr(h);
    var b=document.getElementById("mscx"); if(!b || selH!==h) return;
    var d=C[h.key];
    b.innerHTML='<h3 class="v47h">Gói thầu đang diễn ra'+(d && d._old && busy[h.key]?' <span class="cap" style="text-transform:none;letter-spacing:0">· đang cập nhật</span>':'')+'</h3>'+(d ? body(d, h) : pipeHtml(null, h)+'<div class="empty">Đang đọc gói thầu của cơ sở trên muasamcong…</div>');
    if(typeof HSUM!=="undefined") HSUM.hist(h);   /* v53: link hồ sơ vào Lịch sử trúng thầu khi dữ liệu muasamcong về */
  }
  /* 22/12/2026: 1 lệnh, chờ tới 75 giây (trước: 30 giây chưa xong thì huỷ rồi gọi lại từ đầu ⇒ máy chủ làm 2 lần, màn hình cứ "đang đọc gói thầu…").
     Lỗi mạng ngay (không phải hết giờ) ⇒ thử lại 1 lần bằng JSONP như cũ. */
  function getFac(u){
    var ctl=window.AbortController ? new AbortController() : null, late=0, to=setTimeout(function(){ late=1; if(ctl) ctl.abort(); }, 75000);
    return fetch(u,{redirect:"follow", credentials:"omit", signal: ctl?ctl.signal:undefined}).then(function(r){ if(!r.ok) throw new Error("HTTP "+r.status); return r.json(); })
      .then(function(j){ clearTimeout(to); return j; }, function(e){ clearTimeout(to); if(late) throw new Error("hết giờ"); return jsonp(u, 60000); });
  }
  function fetchH(h){
    if(busy[h.key]) return; busy[h.key]=1; AT[h.key]=Date.now();
    getFac(url("wFac", args(h))).then(function(r){ return r; },function(e){ return {ok:false, error:"Không kết nối được máy chủ Theo dõi gói thầu ("+e.message+")."}; }).then(function(r){
      delete busy[h.key]; r=r||{ok:false};
      if(r.ok || r.code==="AUTH" || !C[h.key] || !C[h.key].ok){ C[h.key]=r; if(r.ok) IDB.set("msc:"+TSUF+h.key, r); }
      paint(h);
      if(PEND[h.key]){ delete PEND[h.key]; if(selH===h) quickWatch(h, document.querySelector("#hwq [data-hw]")); }
    });
  }
  function fill(h){
    var box=document.getElementById("mscx"); if(!box) return;
    if(!FU.auth() || h.ni==null || h.ni<0){ box.innerHTML=""; return; }
    if(!C[h.key]) IDB.get("msc:"+TSUF+h.key).then(function(c){ if(c && c.ok && !C[h.key]){ c._old=1; C[h.key]=c; paint(h); } });
    if(!C[h.key] || C[h.key]._old || Date.now()-(AT[h.key]||0)>120000) fetchH(h);
    paint(h);
  }
  function setWatch(h, on, btn){
    var d=C[h.key]; if(!d || !d.inv) return; if(btn) btn.disabled=true;
    getJSON(url("wWatch", {inv:d.inv, on:on?1:0})).then(function(r){
      if(r && r.ok){ d.watch=r.watch; IDB.set("msc:"+TSUF+h.key, d); FU.toast(on?"Đã theo dõi "+d.inv+". Đang gửi email tình hình thầu của chủ đầu tư này cho bạn…":"Đã bỏ theo dõi "+d.inv+".");
        if(on) setTimeout(function(){ SENDNOW.send("f:"+h.key, args(h)); }, 400); }   /* v32: bấm theo dõi ⇒ gửi ngay email các gói liên quan */
      else FU.toast((r&&r.error)||"Chưa lưu được. Vui lòng thử lại.");
      paint(h);
    },function(e){ FU.toast("Không kết nối được máy chủ ("+e.message+")."); paint(h); });
  }
  function setName(h, inv, no){
    var a=args(h);
    /* v54 (05/12/2026, người dùng: bấm Theo dõi báo "chọn tên ở khung bên dưới" mà không có khung): cơ sở không có mã danh mục (không ghi được TÊN CHUNG)
       ⇒ vẫn hiện danh sách tên, chọn 1 tên = theo dõi thẳng tên chủ đầu tư đó */
    if(!a.code){ if(no){ FU.toast("Đã ghi nhận."); return; }
      getJSON(url("wWatch", {inv:inv, on:1})).then(function(r){ if(r && r.ok){ C[h.key]=Object.assign({}, C[h.key]||{ok:true}, {watch:r.watch||{active:true}, inv:inv, st:"ok"}); delete WANT[h.key]; FU.toast("Đã theo dõi "+inv+"."); }
        else FU.toast((r&&r.error)||"Chưa lưu được. Vui lòng thử lại."); paint(h); }, function(e){ FU.toast("Không kết nối được máy chủ ("+e.message+")."); });
      return; }
    var q={op:"set", src:a.src, code:a.code, name:a.name, prov:a.prov}; if(no) q.st="no"; else q.inv=inv;
    getJSON(url("wName", q)).then(function(r){ if(r && r.ok){ FU.toast(no?"Đã ghi nhận: không phải chủ đầu tư này.":"Đã xác nhận chủ đầu tư."); AT[h.key]=0; if(WANT[h.key] && !no){ delete WANT[h.key]; PEND[h.key]=1; } fetchH(h); } else FU.toast((r&&r.error)||"Chưa lưu được."); },
      function(e){ FU.toast("Không kết nối được máy chủ ("+e.message+")."); });
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest("#mscx [data-msc-watch],#mscx [data-msc-set],#mscx [data-msc-no],#mscx [data-msc-wrong],#mscx [data-msc-now],#mscx [data-msc-retry]"); if(!b || !selH) return;
    var h=selH;
    if(b.dataset.mscRetry){ AT[h.key]=0; fetchH(h); paint(h); return; }
    if(b.dataset.mscNow){ SENDNOW.send("f:"+h.key, args(h), b); return; }
    if(b.dataset.mscWatch!=null) setWatch(h, b.dataset.mscWatch==="1", b);
    else if(b.dataset.mscSet) setName(h, b.dataset.mscSet, false);
    else if(b.dataset.mscNo || b.dataset.mscWrong) setName(h, "", true);
  });
  function warm(h){ if(!FU.auth() || !h || h.ni==null || h.ni<0 || C[h.key] || busy[h.key]) return; clearTimeout(WT); WT=setTimeout(function(){ fetchH(h); }, 450); }
  document.addEventListener("click",function(e){ var b=e.target.closest("#hwq [data-hw]"); if(!b || !selH) return; e.stopPropagation(); quickWatch(selH, b); });
  return { fill:fill, warm:warm, watchBtn:watchBtn, _C:C, isBusy:function(k){ return !!busy[k]; }, refetch:function(h){ AT[h.key]=0; fetchH(h); },
    pane:function(e, i){ try{ if(i>=2 && (e.stage==="mo"||e.stage==="kq")) needBids([e]); return PANES[i][2](e); }catch(err){ console.warn("v69 pane", err); return ""; } }, entries:entries, stIc:stIc, icH:icH, gKey:gKey, grpAgg:grpAgg, priceOf:priceOf, docsOf:docsOf, PGK:PGK, bare:bare, BID:BID, needBids:needBids };
})();

/* ═════════ XUẤT: Excel (SheetJS từ cdnjs, tải khi cần) · ảnh PNG bản đồ ═════════ */
var XP=(function(){
  var menu=document.getElementById("xmenu"), btn=document.getElementById("xbtn"), tt=null, tEl=null;
  function toast(msg, err){ if(!tEl){ tEl=document.createElement("div"); tEl.className="toast"; tEl.setAttribute("role","status"); document.body.appendChild(tEl); }
    tEl.textContent=msg; tEl.className="toast"+(err?" err":""); tEl.hidden=false; clearTimeout(tt); tt=setTimeout(function(){ tEl.hidden=true; }, err?6000:3500); }
  function place(){ var r=btn.getBoundingClientRect(), w=menu.offsetWidth||260; menu.style.top=(r.bottom+6)+"px"; menu.style.left=Math.max(8, Math.min(window.innerWidth-w-8, r.right-w))+"px"; }
  btn.addEventListener("click",function(e){ e.stopPropagation(); if(menu.hidden){ menu.hidden=false; place(); var f=menu.querySelector("button"); if(f) f.focus(); } else menu.hidden=true; });
  document.addEventListener("click",function(e){ if(!menu.hidden && !menu.contains(e.target) && e.target!==btn) menu.hidden=true; });
  menu.addEventListener("keydown",function(e){ if(e.key==="Escape"){ menu.hidden=true; btn.focus(); e.stopPropagation(); } });
  menu.addEventListener("click",function(e){ var b=e.target.closest("[data-x]"); if(!b) return; menu.hidden=true; FD.close(); if(b.dataset.x==="xlsx") xlsx(); else png(); });
  function lib(){ if(window.XLSX) return Promise.resolve(window.XLSX);
    return new Promise(function(res,rej){ var sc=document.createElement("script"); sc.src="https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js";
      sc.onload=function(){ if(window.XLSX) res(window.XLSX); else rej(new Error("không tải được thư viện Excel")); }; sc.onerror=function(){ rej(new Error("không tải được thư viện Excel, vui lòng kiểm tra kết nối mạng")); }; document.head.appendChild(sc); }); }
  function slug(t){ return String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\u0111/g,"d").replace(/\u0110/g,"D").replace(/[^A-Za-z0-9]+/g,""); }
  function fname(ext){ return "TenderMap_"+(sel>=0?slug(NEW[sel][0])+"_":"")+slug(periodLabel())+"_"+NOW.replace(/-/g,"")+"."+ext; }
  function save(blob, name){ var a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=name; document.body.appendChild(a); a.click(); setTimeout(function(){ URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
  var RESV={Win:"Trúng",Fail:"Trượt",Pending:"Chờ kết quả",Cancel:"Hủy"}, STV={ok:"Đang thực hiện",warn:"Sắp hết hạn",bad:"Đã hết hạn",na:"Chưa có ngày phê duyệt"};
  /* các sheet (mảng 2 chiều) theo bộ lọc + phạm vi đang xem */
  function sheets(){
    var out=[], r0=function(v){ return Math.round(v); };
    out.push(["Bộ lọc", [["Tender Map · số liệu theo bộ lọc",""],["Xuất lúc", new Date().toLocaleString(MLC)],["Phạm vi", sel>=0?NEW[sel][0]:"Toàn quốc"],["Kỳ", periodLabel()],
      ["Nguồn", srcLabel()],["Hãng", F.brand==="all"?"Mọi hãng":F.brand==="mani"?"MANI":"Hãng khác"],["Sản phẩm", typeLabel()],["Gói", F.res==="win"?"Chỉ gói trúng":"Mọi gói tham dự"],["Chỉ số", mLabel()],
      ["Ghi chú","Giá trị = số lượng × đơn giá trúng (thiếu thì lấy phần chào thầu). Kỳ của gói = tháng phê duyệt (chưa có thì lấy tháng của giấy ủy quyền / ngày ký). FY67 = 09/2025 – 08/2026."]]]);
    var pk=[["Nguồn","Số TBMT","Cơ sở","Tỉnh / thành","Miền","FY","Quý","Ngày phê duyệt","Hết hạn","Thời hạn (tháng)","Kết quả gói","Tình trạng hợp đồng","Mã sản phẩm","Nhóm sản phẩm","Hãng","Kết quả mặt hàng","SL","Đơn vị","Đơn giá (đ)","Thành tiền (đ)"]];
    PKGS.forEach(function(p){ if(!pass(p) || (sel>=0 && !inScope(p))) return; p.items.forEach(function(it){ if(!itOk(it)) return;
      pk.push([NPP[p.npp].name, p.tbmtRaw.join(", "), p.hospital, provOfP(p), p.reg?REGION[p.reg]:"", p.fy?"FY"+p.fy:"", p.q?"Q"+p.q:"", p.approve||"", p.end||"", p.dur||"",
        RESV[p.res]||p.res||"", STV[p.status]||"", it.code||"", (GK[it.g]||GK.other).name, brandOf(it), RESV[it.result]||it.result||"", +it.qty||0, MTR(it.unit||""), +it.price||0, r0(+it.value||0)]); }); });
    out.push(["Gói thầu (từng sản phẩm)", pk]);
    var hs=[["Cơ sở","Tỉnh / thành","Nguồn","Số gói","Giá trị (đ)","Số lượng","Trúng gần nhất","Thị phần MANI (%)"]];
    rankList().filter(function(x){ return sel<0 || x.h.ni===sel; }).forEach(function(x){ var sh=HSH[x.h.key];
      hs.push([x.h.name, NEW[x.h.ni][0], Object.keys(x.h.npps).map(function(n){ return NPP[n].name; }).join(", "), x.n, r0(x.val), x.qty, x.last?lastD(x.last):"", sh&&sh.t?Math.round(sh.m/sh.t*100):""]); });
    out.push(["Bệnh viện", hs]);
    var pv=[["Tỉnh / thành","Miền","Số gói","Giá trị (đ)","Số lượng","Số cơ sở","Hợp đồng còn ≤ 6 tháng","Thị phần MANI (%)"]];
    STAT.forEach(function(x,i){ if(!x.n && !x.sh.t) return; if(sel>=0 && i!==sel) return; pv.push([NEW[i][0], REGION[NEW[i][1]], x.n, r0(x.val), x.qty, Object.keys(x.hosp).length, x.soon, x.sh.t?Math.round(x.sh.m/x.sh.t*100):""]); });
    out.push(["Tỉnh", pv]);
    var re=[["Hết hạn","Cơ sở","Tỉnh / thành","Bên đang có hợp đồng","Nguồn","Sản phẩm","SL","Giá trị (đ)","Mời thầu dự kiến","Số TBMT"]];
    reList().forEach(function(e){ re.push([e.end, e.p.h.name, provOfP(e.p), e.brands.join(", "), NPP[e.p.npp].name, itemsTxt(e.its), e.qty, r0(e.val), monLbl(monKey(e.open)), e.p.tbmtRaw.join(", ")]); });
    out.push(["Thầu lại", re]);
    if(F.cat!=="chi"){ var R=pxRows(false), px=[["Loại dao","Hãng","Giá bình quân (đ/cái)","Thấp","Cao","SL","Số gói"]];
      GR.filter(function(g){ return g.top==="dao"; }).forEach(function(g){ pxBrands(R.filter(function(x){ return x.it.g===g.k; })).forEach(function(b){ px.push([g.name, b[0], r0(b[1].avg), b[1].mn, b[1].mx, b[1].q, b[1].n]); }); });
      out.push(["Giá trúng thầu dao", px]);
      var sw=[["Cơ sở","Tỉnh / thành","MANI trúng gần nhất","Hãng khác trúng gần nhất","Hãng","Giá hãng khác (đ/cái)"]];
      switchList().forEach(function(x){ sw.push([x.h.name, NEW[x.h.ni][0], lastD(x.prevM), lastD(x.last), x.brands.join(", "), x.price||""]); });
      out.push(["Chuyển sang hãng khác", sw]); }
    if(F.npp!=="KQTT"){ var np=[["NPP","Quý","Tham dự","Trúng","Trượt","Chờ kết quả","Hủy","Tỷ lệ trúng (%)","Giá trị trúng (đ)"]];
      NPPS.forEach(function(k){ var L=nppPk(k); nppQuarters().forEach(function(fq){ var c=cnt(L.filter(function(p){ return p.fy===fq[0] && p.q===fq[1]; })); if(!c.n) return;
        np.push([NPP[k].name, "Q"+fq[1]+" FY"+fq[0], c.n, c.Win, c.Fail, c.Pending, c.Cancel, c.rt==null?"":Math.round(c.rt*100), r0(c.val)]); }); });
      out.push(["Hiệu quả nhà phân phối", np]); }
    var d=fcData(), fc=[["Tháng","Dao (cái)","Chỉ khâu (sợi)","Hùng Vĩ · dao","Hùng Vĩ · chỉ khâu","iCare · dao","iCare · chỉ khâu","MANI theo kết quả thầu · dao"]];
    d.months.forEach(function(k){ var m=d.M[k], g=function(x){ return r0(m.src[x]||0); }; fc.push([monLbl(k), r0(m.dao), r0(m.chi), g("HUNGVI|dao"), g("HUNGVI|chi"), g("ICARE|dao"), g("ICARE|chi"), g("KQTT|dao")]); });
    out.push(["Dự báo số lượng", fc]);
    var ash=ACT.sheet(); if(ash) out.push(ash);
    return out;
  }
  function xlsx(){
    toast("Đang tạo file Excel…");
    lib().then(function(X){
      var wb=X.utils.book_new();
      sheets().forEach(function(sh){ var ws=X.utils.aoa_to_sheet(sh[1]);
        ws["!cols"]=sh[1][0].map(function(_,ci){ var w=8; sh[1].slice(0,200).forEach(function(r){ var v=r[ci]; if(v!=null) w=Math.max(w, String(v).length+2); }); return {wch:Math.min(46,w)}; });
        X.utils.book_append_sheet(wb, ws, sh[0].slice(0,31)); });
      var name=fname("xlsx"), buf=X.write(wb,{bookType:"xlsx", type:"array"});
      save(new Blob([buf],{type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"}), name); toast("Đã tải "+name);
    }).catch(function(e){ toast("Chưa xuất được Excel: "+e.message, true); });
  }
  var SVG_CSS=".prov{stroke:#fff;stroke-width:.9;vector-effect:non-scaling-stroke}.prov.dim{opacity:.45}.prov.sel{stroke:#003047;stroke-width:2}"+
    ".old{fill:none;stroke:#fff;stroke-opacity:.85;stroke-width:.6;stroke-dasharray:2 2;vector-effect:non-scaling-stroke}.old.off{display:none}"+
    "text{font-family:Aptos,'Segoe UI',Arial,sans-serif}.lbl{font-weight:600;fill:#003047;paint-order:stroke;stroke:#fff;stroke-linejoin:round;text-anchor:middle}.lbl.mute{fill:#7A889C;font-weight:500}"+
    ".bdg circle{fill:#fff;vector-effect:non-scaling-stroke;stroke-width:2}.bdg text{font-weight:800;fill:#003047;text-anchor:middle}.isl circle{fill:#9FB2C8}.isl text{fill:#5B6E8C;font-style:italic;text-anchor:middle;paint-order:stroke;stroke:#EAF2FB}"+
    ".sea{fill:#7F96B2;font-style:italic;text-anchor:middle;opacity:.55}.pulse{display:none}.hm circle{vector-effect:non-scaling-stroke}.hm circle.c{fill:#fff;stroke-width:3}.hm circle.ring{fill:none;stroke:#E0A100;stroke-width:2.4}"+
    ".hm.on circle.c{fill:#FFF4D6}.hm.on circle.ring{stroke:#003047;stroke-width:3.4}.hm text{fill:#003047;font-weight:600;paint-order:stroke;stroke:#fff;stroke-linejoin:round}"+
    ".oldlbl{fill:#7F8EA3;font-style:italic;text-anchor:middle;paint-order:stroke;stroke:#fff;stroke-linejoin:round}.fd circle{fill:#A3AFBF;stroke:#fff;stroke-width:1.2;vector-effect:non-scaling-stroke}";
  function png(){
    try{
      var r=svg.getBoundingClientRect(), W=Math.round(r.width), Hh=Math.round(MQ.matches ? Math.max(200, r.height-SHEET.target()) : r.height), sc=2, top=64;
      var cl=svg.cloneNode(true); cl.setAttribute("xmlns",NS); cl.setAttribute("width",W); cl.setAttribute("height",Math.round(r.height));
      var st=document.createElementNS(NS,"style"); st.textContent=SVG_CSS; cl.insertBefore(st, cl.firstChild);
      [].forEach.call(cl.querySelectorAll("[fill^='var(']"),function(e){ e.setAttribute("fill","#E9EEF4"); });
      var img=new Image();
      img.onload=function(){
        var c=document.createElement("canvas"); c.width=W*sc; c.height=(Hh+top)*sc; var x=c.getContext("2d"); x.scale(sc,sc);
        x.fillStyle="#fff"; x.fillRect(0,0,W,top);
        var g=x.createLinearGradient(0,top,W,Hh+top); g.addColorStop(0,"#EAF2FB"); g.addColorStop(1,"#DCE8F5"); x.fillStyle=g; x.fillRect(0,top,W,Hh);
        x.save(); x.beginPath(); x.rect(0,top,W,Hh); x.clip(); x.drawImage(img,0,top,W,Math.round(r.height)); x.restore();
        x.fillStyle="#003047"; x.font="600 18px Aptos, 'Segoe UI', Arial, sans-serif"; x.fillText("Tender Map · "+(sel>=0?NEW[sel][0]:"Toàn quốc")+(selH?" · "+selH.name:""), 16, 26);
        x.fillStyle="#55667D"; x.font="13px Aptos, 'Segoe UI', Arial, sans-serif";
        x.fillText([F.view==="fu"?"Cơ hội Sales cập nhật":"Bản đồ thị trường", periodLabel(), srcLabel(), mLabel(), typeLabel()].concat(cmOn()?["tô màu: thị phần MANI"]:[]).join(" · ")+" · xuất "+d2(NOW), 16, 48);
        var lx=W-16; if(F.view!=="fu"){ var items=cmOn() ? [["MANI 0%",SH_O],["MANI ≥ 40%",SH_M]] : [["Kết quả thầu thị trường",NPP.KQTT.color],["Cả 2 nhà phân phối",BOTH],["iCare",NPP.ICARE.color],["Hùng Vĩ",NPP.HUNGVI.color]];
          x.font="12px Aptos, 'Segoe UI', Arial, sans-serif"; items.forEach(function(it){ var w=x.measureText(it[0]).width; lx-=w; x.fillStyle="#55667D"; x.fillText(it[0], lx, 26); lx-=16; x.fillStyle=it[1]; x.fillRect(lx, 16, 11, 11); lx-=14; }); }
        x.strokeStyle="#E6EAEF"; x.beginPath(); x.moveTo(0,top-.5); x.lineTo(W,top-.5); x.stroke();
        c.toBlob(function(b){ if(!b){ toast("Chưa tạo được ảnh bản đồ.", true); return; } var name=fname("png"); save(b, name); toast("Đã tải "+name); }, "image/png");
      };
      img.onerror=function(){ toast("Chưa tạo được ảnh bản đồ.", true); };
      img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(new XMLSerializer().serializeToString(cl));
    }catch(e){ toast("Chưa tạo được ảnh bản đồ: "+e.message, true); }
  }
  return { sheets:sheets, xlsx:xlsx, png:png, toast:toast };
})();

/* ═════════ HƯỚNG DẪN LẦN ĐẦU (nút ? để xem lại) ═════════ */
var TOUR=(function(){
  var K="tm_tour_v1", i=0, L=[], root=null;
  function vis(n){ if(!n) return false; var r=n.getBoundingClientRect(); return r.width>0 && r.height>0 && getComputedStyle(n).visibility!=="hidden"; }
  function steps(){
    var mob=MQ.matches;
    return [
      {el:"#qs", t:"Tìm bệnh viện, trung tâm y tế", x:"Gõ tên không dấu hoặc viết tắt (vd. bv mat nghe an, ttyt anh son)"+(mob?"":" (nhấn Ctrl / ⌘ + K để tìm nhanh)")+". Bấm 1 cơ sở để xem hợp đồng MANI, hãng khác đang cung cấp, lịch sử thầu."},
      {el:"#map", t:"Bản đồ trúng thầu", x:"Số trên tỉnh = số gói, màu đậm = giá trị / số lượng cao hơn. Bấm 1 tỉnh để phóng to và xem từng bệnh viện (chấm xám = cơ sở công lập chưa có gói). Quay lại: nút ‹, phím Esc hoặc bấm ra biển."},
      mob ? null : {el:"#va-per", t:"Kỳ và chỉ số", x:"Mặc định là kỳ hiện tại (FY"+FY_NOW+"); bấm để xem theo tuần, tháng, quý hoặc kỳ trước (‹ › chuyển nhanh). Giá trị / Số lượng và VND / USD ở ngay cạnh."},
      {el:"#f-more", t:"Bộ lọc", x: mob ? "Nhóm (Ngoại & Nhãn khoa · Nha khoa), kỳ FY / quý, Giá trị / Số lượng, nguồn, hãng, loại sản phẩm và tô màu theo thị phần MANI đều ở đây."
        : "Nguồn (Hùng Vĩ · iCare · kết quả thầu thị trường), hãng, loại sản phẩm, gói trúng / mọi gói, tô màu theo thị phần MANI. Bộ lọc đang bật hiện thành nhãn dưới thanh này, bấm × để bỏ."},
      FU.auth() ? {el:"#news", t:"Mới cập nhật", x:"Số trên chuông = kết quả thầu mới (đối chiếu mỗi giờ với file Hùng Vĩ, iCare và kết quả trúng thầu toàn quốc) và gói bạn đang theo dõi vừa có kết quả. Bấm để xem theo ngày, mở cơ sở, ghi kết quả."} : null,
      mob ? null : {el:"#f-pic", t:"Địa bàn", x: SCOPE.locked() ? "Bạn đang xem địa bàn phụ trách của mình ("+SCOPE.place()+"): bản đồ, gói thầu, theo dõi và hoạt động chỉ trong địa bàn này." : "Cả nhóm · Viet Ha (miền Bắc → Đà Nẵng cũ) · Khang (Quảng Nam cũ → miền Nam): bấm 1 người phụ trách để chỉ xem địa bàn và hoạt động của người đó."},
      {el:".side", t:"Bảng chi tiết", x: mob ? "Kéo thanh trên cùng của bảng lên / xuống (hoặc bấm vào) để xem thêm: sản phẩm trúng, bệnh viện dẫn đầu, hợp đồng sắp hết hạn."
        : "Số liệu theo bộ lọc: sản phẩm trúng, bệnh viện dẫn đầu (▲▼ so với kỳ trước, + Theo dõi), hãng trúng, hợp đồng sắp hết hạn."+(FU.auth() && !SCOPE.locked() ? " Ở Theo dõi thầu / Hoạt động có mục So sánh theo Sales: lượt gặp khách, cơ sở đã gặp, gói đang theo dõi, gói lâu chưa cập nhật, kết quả trúng và doanh số ước tính của từng Sales." : "")},
      {el:".stabs", t:"Phân tích", x:"Theo dõi bệnh viện: MANI đang cung cấp · MANI đến kỳ thầu lại · hãng khác đang cung cấp · đã ra hồ sơ, xếp theo giá trị mỗi năm. Sales cập nhật: mọi gói đang theo dõi, thêm gói mới, cập nhật bước làm việc. Tổng quan: giá trị hợp đồng hết hạn 12 tháng tới. Hiệu quả nhà phân phối: tỷ lệ trúng theo quý, tỉnh. Dự báo số lượng: lượng dao / chỉ khâu mỗi tháng từ hợp đồng còn hiệu lực."},
      mob ? null : {el:"#xbtn", t:"Xuất số liệu", x:"Tải file Excel (số liệu theo đúng bộ lọc đang chọn) hoặc ảnh bản đồ PNG để gửi hoặc đưa vào báo cáo."},
      {el:mob?"#f-more":"#help", t:"Xem lại hướng dẫn", x: mob ? "Mở Bộ lọc ▸ nút ? để xem lại hướng dẫn này bất cứ lúc nào." : "Bấm ? để xem lại hướng dẫn này bất cứ lúc nào."}
    ].filter(function(x){ return x && vis(document.querySelector(x.el)); });
  }
  function build(){
    end(true);
    root=document.createElement("div"); root.className="tr";
    root.innerHTML='<div class="tr-hl"></div><div class="tr-card" role="dialog" aria-modal="true" aria-labelledby="tr-t"><span class="n" id="tr-n"></span><b id="tr-t"></b><p id="tr-x"></p>'+
      '<div class="ft"><button class="lnk" type="button" data-tr="skip">Bỏ qua</button><span><button class="btn sm" type="button" data-tr="prev">‹ Trước</button> <button class="btn sm pri" type="button" data-tr="next">Tiếp ›</button></span></div></div>';
    document.body.appendChild(root);
    root.addEventListener("click",function(e){ var b=e.target.closest("[data-tr]"); if(!b) return; var k=b.dataset.tr;
      if(k==="skip") end(); else if(k==="prev"){ if(i>0){ i--; show(); } } else if(i<L.length-1){ i++; show(); } else end(); });
  }
  function show(){
    var st=L[i], n=document.querySelector(st.el); if(!root || !n) return end();
    var r=n.getBoundingClientRect(), W=window.innerWidth, H=window.innerHeight, pad=6;
    var x0=Math.max(4,r.left-pad), y0=Math.max(4,r.top-pad), x1=Math.min(W-4,r.right+pad), y1=Math.min(H-4,r.bottom+pad);
    var hl=root.querySelector(".tr-hl"), cd=root.querySelector(".tr-card");
    hl.style.left=x0+"px"; hl.style.top=y0+"px"; hl.style.width=(x1-x0)+"px"; hl.style.height=(y1-y0)+"px";
    root.querySelector("#tr-n").textContent=(i+1)+" / "+L.length; root.querySelector("#tr-t").textContent=st.t; root.querySelector("#tr-x").textContent=st.x;
    root.querySelector('[data-tr="prev"]').disabled = i===0;
    root.querySelector('[data-tr="next"]').textContent = i===L.length-1 ? "Xong" : "Tiếp ›";
    var cw=cd.offsetWidth, ch=cd.offsetHeight, top;
    if(y1+12+ch < H) top=y1+12; else if(y0-12-ch > 0) top=y0-12-ch; else top=Math.max(12, Math.min(H-ch-12, y0+24));
    cd.style.top=top+"px"; cd.style.left=Math.max(12, Math.min(W-cw-12, (x0+x1)/2-cw/2))+"px";
    root.querySelector('[data-tr="next"]').focus();
  }
  function start(){ FD.close(); L=steps(); if(!L.length) return; i=0; build(); show(); }
  function end(silent){ if(root){ root.remove(); root=null; } if(!silent){ try{ localStorage.setItem(K,"1"); }catch(_){} } }
  function auto(){ var seen=null; try{ seen=localStorage.getItem(K); }catch(_){} if(!seen) setTimeout(function(){ if(!root && document.getElementById("fudlg").hidden && !((typeof GATE!=="undefined"&&GATE) && GATE.on())) start(); }, 900); }
  window.addEventListener("resize",function(){ if(root) show(); });
  window.addEventListener("keydown",function(e){ if(!root) return; if(e.key==="Escape"){ end(); e.stopImmediatePropagation(); } else if(e.key==="ArrowRight"){ if(i<L.length-1){ i++; show(); } } else if(e.key==="ArrowLeft"){ if(i>0){ i--; show(); } } }, true);
  return { start:start, auto:auto, end:end, on:function(){ return !!root; } };
})();
document.getElementById("help").onclick=function(){ TOUR.start(); };

/* ═════════ KHỞI ĐỘNG ═════════ */
renderFilters();
placeCtl();
buildMap();
try{ if(localStorage.getItem(LS_KEY+"_old")==="0") G.old.classList.add("off"); }catch(_){}
function useCache(c){ RAW.HUNGVI=c.RAW.HUNGVI||null; RAW.ICARE=c.RAW.ICARE||null; RAW.KQTT=c.RAW.KQTT||null; META.HUNGVI=c.META.HUNGVI; META.ICARE=c.META.ICARE; META.KQTT=c.META.KQTT||null; META.cached=c.at; document.getElementById("load").style.display="none"; }
try{   /* bản đệm cũ ở localStorage (trước 05/11/2026) ⇒ dùng 1 lần, chuyển sang IndexedDB, xoá khỏi localStorage */
  var c=JSON.parse(localStorage.getItem(LS_KEY)||"null");
  if(c && c.RAW){ useCache(c); IDB.set(LS_KEY, c); }
  localStorage.removeItem(LS_KEY);
}catch(_){}
rebuild();
CACHE_NPP.then(function(c){ if(c && c.RAW && !NETDONE && !PKGS.length){ useCache(c); rebuild(); } });
/* ═════════ MÀN HÌNH ĐĂNG NHẬP (người dùng 05/11/2026: đăng nhập ngay khi mở app) ═════════
   Chưa có phiên email công ty ⇒ phủ toàn trang: ảnh bản đồ minh hoạ (tô theo địa bàn 2 PIC, chấm bệnh viện công / tư, vòng cảnh báo)
   + 3 tính năng + ô email / mã 6 số (FU.loginHtml("gate"), Training Hub rhAuthStart / rhAuthVerify).
   Phiên dùng chung Report Hub / CRM (localStorage.mmh_tk) ⇒ đã đăng nhập ở đó thì vào thẳng. Phiên hết hạn / đăng xuất ⇒ hiện lại. */
var GATE=(function(){
  var el=document.getElementById("gate"), on=false;
  function art(){
    var g=document.getElementById("gate-map"); if(!g || g.dataset.done==="1" || !PROV.length) return;
    var x0=px(102.05), x1=px(109.8), y0=py(23.45), y1=py(8.35), h='';
    g.setAttribute("viewBox", x0.toFixed(1)+" "+y0.toFixed(1)+" "+(x1-x0).toFixed(1)+" "+(y1-y0).toFixed(1));
    PROV.forEach(function(P,i){ if(!P) return; var t=TERR.filter(function(x){ return x.ni[i]; })[0]||TERR[0], k=[0.2,0.32,0.44,0.27,0.38][(i*7)%5];
      h+='<path d="'+P.el.getAttribute("d")+'" fill="'+mix(t.col,k)+'" stroke="#fff" stroke-width="0.7" vector-effect="non-scaling-stroke"/>'; });
    OLDP.forEach(function(o){ var t=TERR.filter(function(x){ var v=x.ni[o.n]; return v && typeof v==="object" && v[o.k]; })[0]; if(t && o.d) h+='<path d="'+o.d+'" fill="'+mix(t.col,0.38)+'" stroke="#fff" stroke-width="0.7" vector-effect="non-scaling-stroke"/>'; });
    var u=(x1-x0)/420, eye=FAC.filter(function(f){ return f.ll && f.sp==="mat"; });
    eye.forEach(function(f,i){ if(i%2) return; var cx=px(f.ll[0]), cy=py(f.ll[1]), pv=isPv(f);
      h+='<circle cx="'+cx.toFixed(1)+'" cy="'+cy.toFixed(1)+'" r="'+(5*u).toFixed(2)+'" fill="#fff" stroke="'+(pv?PVCOL:"#003047")+'" stroke-width="'+(1.8*u).toFixed(2)+'"/>'; });
    [["Hà Nội",14],["Nghệ An",6],["Đà Nẵng",5],["Hồ Chí Minh",18],["Cần Thơ",7]].forEach(function(o,j){
      var i=NEWIDX[nk(o[0])], P=PROV[i]; if(!P || !P.info.c) return; var c=P.info.c, r=13*u;
      if(j===1||j===4) h+='<circle class="gpl" cx="'+c[0].toFixed(1)+'" cy="'+c[1].toFixed(1)+'" r="'+(r*1.15).toFixed(2)+'" fill="none" stroke="#FF1F5A" stroke-width="'+(2.6*u).toFixed(2)+'"/>';
      h+='<circle cx="'+c[0].toFixed(1)+'" cy="'+c[1].toFixed(1)+'" r="'+r.toFixed(2)+'" fill="#fff" stroke="#003047" stroke-width="'+(2*u).toFixed(2)+'"/>'+
         '<text x="'+c[0].toFixed(1)+'" y="'+(c[1]+4.2*u).toFixed(1)+'" text-anchor="middle" font-size="'+(12*u).toFixed(2)+'" font-weight="700" fill="#003047">'+o[1]+'</text>'; });
    g.innerHTML=h; g.dataset.done="1";
  }
  function paint(){
    if(!on) return;
    var f=document.getElementById("gate-f"); if(!f) return;
    var ae=document.activeElement, keep=ae && f.contains(ae) ? ae.id : "";
    /* v38 (03/12/2026, người dùng: trình duyệt không lưu mật khẩu, không thấy nút Đăng nhập): KHÔNG vẽ lại khung khi chỉ đổi trạng thái
       (đang đăng nhập / báo lỗi) — vẽ lại thay ô mật khẩu bằng ô mới ⇒ trình duyệt / app mất dấu ô người dùng vừa gõ, không hỏi lưu mật khẩu.
       Cùng bước (pw / code) ⇒ chỉ sửa nút + dòng lỗi tại chỗ. */
    var st=FU.lgStep(), cur=f.querySelector("form[data-lgf]");
    if(cur && f.dataset.st===st){
      var tmp=document.createElement("div"); tmp.innerHTML=FU.loginHtml("gate");
      var nb=tmp.querySelector("form[data-lgf] button[type=submit]"), ob=cur.querySelector("button[type=submit]");
      if(nb && ob){ ob.disabled=nb.disabled; ob.textContent=nb.textContent; }
      var ne=tmp.querySelector(".lgerr"), oe=f.querySelector(".lgerr"); if(ne && oe) oe.textContent=ne.textContent;
      return;
    }
    f.dataset.st=st;
    f.innerHTML=FU.loginHtml("gate");
    if(keep){ var k2=document.getElementById(keep); if(k2){ k2.focus(); return; } }
    var em=document.getElementById("lg-email"), nx = FU.lgStep()==="code" ? document.getElementById("lg-code") : em;
    if(nx && (!ae || ae===document.body || keep)) nx.focus();
  }
  function show(){ on=true; el.hidden=false; document.body.classList.add("gated"); art(); paint(); FU.autoLogin(); }
  function hide(){ if(!on) return; on=false; el.hidden=true; document.body.classList.remove("gated"); }
  function check(){ if(FU.auth()) hide(); else show(); }
  el.addEventListener("click",function(e){ var b=e.target.closest("[data-lg]"); if(!b) return; e.preventDefault(); FU.lgAct(b.dataset.lg, b); });
  /* điện thoại: bấm vào ô nhập ⇒ cuộn để thấy cả nút Đăng nhập phía trên bàn phím */
  el.addEventListener("focusin",function(e){ if(!MQ.matches || !e.target.matches || !e.target.matches("#gate-f input")) return;
    setTimeout(function(){ var b=document.querySelector("#gate-f form button[type=submit]"); if(b) b.scrollIntoView({block:"nearest", behavior:"smooth"}); }, 350); });
  FU.onLogin(function(){ hide(); ACT.ensure(); FA.ensure(); NEWS.load(); SCOPE.apply(); TOUR.auto(); PUSH.resync(); setTimeout(PUSH.nudge, 6000); });
  return { show:show, hide:hide, check:check, paint:paint, art:art, on:function(){ return on; } };
})();
/* ô tìm cơ sở y tế (Ctrl/⌘ + K) */
(function(){
  var qi=document.getElementById("qs");
  QS.wire(qi, document.getElementById("qsr"), function(f){ qi.value=""; qi.blur(); QS.open(f); }, null, function(i){ qi.value=""; qi.blur(); selectProv(i,"push"); });
  window.addEventListener("keydown",function(e){ if((e.ctrlKey||e.metaKey) && (e.key==="k"||e.key==="K")){ e.preventDefault(); qi.focus(); qi.select(); } });
})();
FU.filters();
GATE.check();
if(FU.auth() && SCOPE.terr()){ VB0=homeBox(); setVB(VB0); crumbSet(); renderFilters(); refresh(); }   /* đã có phiên: mở thẳng khung địa bàn */
if(F.view==="fu" || FU.auth()) FU.ensure();
if(F.view==="act" || FU.auth()) ACT.ensure();
FA.ensure();
if(FU.auth()) NEWS.load(); NEWS.badge();
/* mở 1 tỉnh / bệnh viện theo tên (neo URL hoặc lệnh của Tender Result khi nhúng) — tên bệnh viện không khớp ⇒ mở tỉnh + điền ô tìm */
function tmFind(pv, hn){
  if(!pv || !(nk(pv) in NEWIDX) || !hn) return null;
  var i=NEWIDX[nk(pv)], k=nk(hn), hh=HOSP.filter(function(x){ return x.ni===i && nk(x.name)===k; })[0];
  if(!hh){ var ff=(FBYP[i]||[]).filter(function(x){ return nk(x.name)===k || (x.alias||[]).some(function(a){ return nk(a)===k; }); })[0]; if(ff) hh=hospOf(ff); }
  return hh||null;
}
function tmOpenName(pv, hn){
  if(!pv || !(nk(pv) in NEWIDX)){ if(hn){ var q=document.getElementById("qs"); if(q){ q.value=hn; q.dispatchEvent(new Event("input",{bubbles:true})); q.focus(); } } return false; }
  var i=NEWIDX[nk(pv)], k=nk(hn||""), hh=k&&HOSP.filter(function(x){ return x.ni===i && nk(x.name)===k; })[0];
  if(!hh && k){ var ff=(FBYP[i]||[]).filter(function(x){ return nk(x.name)===k; })[0]; if(ff) hh=hospOf(ff); }
  if(!hh && k.length>=6){ hh=HOSP.filter(function(x){ var a=nk(x.name); return x.ni===i && (a.indexOf(k)>=0 || k.indexOf(a)>=0); })[0]; }
  if(hh) selectHosp(hh,"push"); else { selectProv(i,"push"); if(hn){ var q2=document.getElementById("qs"); if(q2){ q2.value=hn; q2.dispatchEvent(new Event("input",{bubbles:true})); } } }
  return true;
}
var TMLP=load();
window.addEventListener("message",function(e){ if(e.origin!==location.origin) return; var d=e.data||{};
  if(d.tm==="join"){ TMLP.then(function(){ var hh=tmFind(d.prov||"", d.hosp||""); FU.joinByName({ f:hh&&hh.f||null, no:d.no, hosp:d.hosp||"", prov:d.prov||"", kinds:d.kinds||[], pkg:d.pkg||"", close:d.close||"" }); }); return; }   /* link "Cập nhật tham dự" trong email thầu */
  if(d.tm==="cur"){ curLoad(); try{ renderFilters(); refresh(); }catch(_){} return; } if(d.tm==="open") TMLP.then(function(){ tmOpenName(d.prov||"", d.hosp||""); }); });
TMLP.then(function(){
  var hp=decodeURIComponent(location.hash.slice(1)).split("/"), h=hp[0], nwq=false;
  try{ nwq=new URLSearchParams(location.search).get("new")==="1" || new URLSearchParams(location.search).get("nt")==="1";   /* ?nt=1 = bấm thông báo đẩy nhiều tin */ }catch(_){}
  if(h && nk(h) in NEWIDX){
    var i=NEWIDX[nk(h)], hh=hp[1]&&HOSP.filter(function(x){ return x.ni===i && nk(x.name)===nk(hp[1]); })[0];
    if(!hh && hp[1]){ var ff=(FBYP[i]||[]).filter(function(x){ return nk(x.name)===nk(hp[1]); })[0]; if(ff) hh=hospOf(ff); }
    if(hh) selectHosp(hh,"replace"); else selectProv(i,"replace");
  } else if(nwq && FU.auth()) NEWS.open();                                    /* link thông báo "Mới cập nhật" (?new=1) */
  NEWS.badge();
  TOUR.auto();
});
/* ═════════ CÀI APP (PWA) ═════════ */
(function(){
  var btn=document.getElementById("install"), dlg=document.getElementById("instdlg"), ev=null;
  var standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  var ua=navigator.userAgent, ios=/iphone|ipad|ipod/i.test(ua) || (navigator.platform==="MacIntel" && navigator.maxTouchPoints>1);
  var inApp=/FBAN|FBAV|Zalo|Instagram|Line\/|; wv\)/i.test(ua);
  if("serviceWorker" in navigator && location.protocol==="https:") navigator.serviceWorker.register("sw.js").catch(function(){});
  setTimeout(function(){ if(typeof PUSH!=="undefined" && FU.auth()){ PUSH.resync(); PUSH.nudge(); } }, 6000);   /* thông báo đẩy: báo lại máy chủ + lời mời 1 lần */
  if(standalone) return;
  btn.hidden=false;
  window.addEventListener("beforeinstallprompt",function(e){ e.preventDefault(); ev=e; btn.hidden=false; });
  window.addEventListener("appinstalled",function(){ btn.hidden=true; dlg.hidden=true; });
  function help(){
    var b=document.getElementById("inst-b");
    if(ios) b.innerHTML='<ol><li>Mở trang này bằng <b>Safari</b>.</li><li>Bấm nút <b>Chia sẻ</b> (ô vuông có mũi tên lên) ở thanh dưới.</li><li>Bấm <b>Thêm vào MH chính</b> ▸ <b>Thêm</b>.</li></ol>';
    else b.innerHTML=(inApp?'<p style="margin:0 0 6px">Đang mở trong trình duyệt của ứng dụng khác (Zalo, Facebook…): bấm <b>⋮</b> ▸ <b>Mở bằng Chrome</b> trước.</p>':'')+
      '<ol><li>Bấm <b>⋮</b> ở góc trên bên phải Chrome.</li><li>Bấm <b>Cài đặt ứng dụng</b> (hoặc <b>Thêm vào màn hình chính</b>).</li><li>Bấm <b>Cài đặt</b>. Biểu tượng bản đồ Việt Nam xuất hiện trên màn hình chính.</li></ol>';
    dlg.hidden=false; document.getElementById("inst-x").focus();
  }
  btn.onclick=function(){ if(ev){ ev.prompt(); ev.userChoice.then(function(c){ if(c&&c.outcome==="accepted") btn.hidden=true; ev=null; }); } else help(); };
  document.getElementById("inst-x").onclick=function(){ dlg.hidden=true; };
  dlg.addEventListener("click",function(e){ if(e.target===dlg) dlg.hidden=true; });
})();
document.getElementById("reload").onclick=function(){ load(true); if(FU.auth()) ACT.load(); };
/* TỰ CẬP NHẬT: Sales sửa CRM Surgical / NPP cập nhật file thầu / file KQTT đổi ⇒ trang tự đọc lại 5 phút / lần (khi đang mở) và khi quay lại trang sau ≥ 2 phút.
   Không chen ngang khi đang gõ trong bảng bên, đang mở hộp cập nhật hay đang ghim vị trí. */
(function(){
  var last=Date.now();
  function busy(){ var ae=document.activeElement; return (ae && SB.contains(ae) && /INPUT|TEXTAREA|SELECT/.test(ae.tagName)) || !document.getElementById("fudlg").hidden || ACT.picking() || TOUR.on(); }
  function tick(force){
    if(document.visibilityState!=="visible" || busy()) return;
    if(!force && Date.now()-last<4.5*60000) return;
    last=Date.now(); load(); if(FU.auth()){ FU.load(); ACT.load(); }
  }
  setInterval(function(){ tick(false); }, 60000);
  document.addEventListener("visibilitychange",function(){ if(document.visibilityState==="visible" && Date.now()-last>2*60000) tick(true); });
})();
window.WINMAP={ hsh:function(){ return HSH; }, hospList:function(){ return HOSP; }, act:ACT, tour:TOUR, scope:SCOPE, gate:GATE, sheet:SHEET, filters:FD, xp:XP, re:function(){ return reList(); }, fc:function(){ return fcData(); }, sw:function(){ return switchList(); }, setF:function(o){ for(var k in o){ if(k==="type") setType(o[k]); else if(k==="period") setPeriod(o[k]); else F[k]=o[k]; } renderFilters(); refresh(); }, stat:function(i){ return STAT[i]; }, provIx:function(n){ return NEW.map(function(x){ return x[0]; }).indexOf(n); },
  pkgs:function(){ return PKGS; }, fac:function(){ return FAC; }, fu:FU, fa:FA, news:NEWS, qs:QS, hospOf:hospOf, view:function(v){ F.view=v; renderFilters(); if(v==="fu") FU.ensure(); refresh(); }, select:selectProv, hosp:function(n){ var h=HOSP.filter(function(x){ return nk(x.name).indexOf(nk(n))>=0; })[0]; selectHosp(h); return !!h; }, tab:function(t){ TAB=t; renderSide(); }, F:F, refresh:refresh };

/* ═════════ GÓI THẦU THEO TỈNH (30/11/2026, người dùng: "Tender Map và Follow up tender chưa thực sự merge — Sales muốn nhận tin thầu ở 1 hoặc nhiều địa bàn
   mình phụ trách thì làm thế nào, có xem được lịch sử thầu ở các địa bàn này không?") — chế độ thứ 4 "Gói thầu" (F.view = "pk"):
   · bản đồ tô theo SỐ GÓI trên Báo Đấu Thầu (kế hoạch · mời thầu · kết quả) trong kỳ đang chọn — tender-info wAll (mọi gói, dạng gọn, đệm trên máy)
   · bấm tỉnh ⇒ lịch sử gói của tỉnh (tender-info wProv: tên mới + tên tỉnh cũ, mới nhất trước) lọc loại tin / chỉ gói có sản phẩm liên quan nhóm SP của mình / tìm;
     nút Tải hồ sơ (wGrab) · Hồ sơ đã tải · Theo dõi tỉnh này (wWatch prov) — tin mới của tỉnh vào email sáng + nút chuông như địa bàn của mình
   · không chọn tỉnh ⇒ địa bàn tự nhận tin (tender-info wArea), tỉnh theo dõi thêm, tỉnh nhiều gói nhất. Link ?pk=<số>&pv=<tỉnh> (thông báo) mở đúng gói. ═════════ */
var PKG=(function(){
  var COL="#5A84A6", TY=["khmt","tbmt","kqdt"], TL={khmt:"Kế hoạch", tbmt:"Mời thầu", kqdt:"Kết quả"};
  var S={ all:null, allLoading:false, allErr:"", area:null, areaLoading:false, prov:{}, provBusy:{}, type:"all", rel:"rel", q:"", n:60, focus:"", watchBusy:false,
    fol:null, folLoading:false, folBusy:{}, askFol:false, iq:"", ivBusy:{} };   /* v31: gói "Theo dõi đến khi có kết quả" của tôi (tender-info wFollows / wFollow) */
  try{ S.type=localStorage.getItem("tm_pk_type")||"all"; S.rel=localStorage.getItem("tm_pk_rel2")||"all"; }catch(_){}
  function lsSet(k,v){ try{ localStorage.setItem(k,v); }catch(_){} }
  function url(action, q){ return TENDER_INFO+"?action="+action+"&tk="+encodeURIComponent(FU.tk())+Object.keys(q||{}).map(function(k){ return "&"+k+"="+encodeURIComponent(q[k]==null?"":q[k]); }).join(""); }
  function auth(){ return FU.auth(); }
  function span(){ return PERX.span(F.pk); }
  function d8(s){ return +String(s||"").replace(/-/g,"") || 0; }
  function dd(s){ var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||"")); return m ? m[3]+"/"+m[2]+"/"+m[1] : String(s||""); }
  function line(){ return DENT ? "d" : "s"; }   /* 30/11/2026: theo nhóm đang xem (Nha khoa / Ngoại & Nhãn khoa) */
  function lineName(){ var a=S.area && S.area.me; return a ? a.lineName : ""; }
  /* ── dữ liệu: mọi gói (đếm theo tỉnh) ── */
  var NI=null;
  function niOf(ip, iv){
    if(!NI) NI={p:{}, v:{}};
    if(ip){ if(!(ip in NI.p)){ var r=provOf(S.all.provs[ip]||"",""); NI.p[ip]=r?r.n:-1; } if(NI.p[ip]>=0) return NI.p[ip]; }
    if(!(iv in NI.v)){ var r2=provOf("", S.all.invs[iv]||""); NI.v[iv]=r2?r2.n:-1; }
    return NI.v[iv];
  }
  function ensureAll(){
    if(S.all || S.allLoading || !auth()) return;
    S.allLoading=true; S.allErr="";
    IDB.get("pkall").then(function(c){ if(c && c.rows && !S.all){ S.all=c; NI=null; if(F.view==="pk") refresh(); } }).catch(function(){});
    var since=(S.all&&S.all.v)||"";
    getJSON(url("wAll", {since:since})).then(function(d){
      S.allLoading=false;
      if(d && d.ok && d.same) return;
      if(d && d.ok && d.rows){ S.all=d; NI=null; IDB.set("pkall", d); if(F.view==="pk") refresh(); }
      else { S.allErr=(d&&d.error)||"Chưa đọc được danh sách gói thầu."; if(F.view==="pk") refresh(); }
    },function(e){ S.allLoading=false; S.allErr="Không kết nối được máy chủ Theo dõi gói thầu ("+e.message+")."; if(F.view==="pk") refresh(); });
  }
  function ensureArea(force){
    if((S.area && !force) || S.areaLoading || !auth()) return;
    S.areaLoading=true;
    getJSON(url("wArea")).then(function(d){ S.areaLoading=false; if(d && d.ok){ S.area=d; if(F.view==="pk" || (sel>=0 && !selH)) renderSide(); } },function(){ S.areaLoading=false; });
  }
  /* ── v31 (30/11/2026, người dùng): THEO DÕI 1 GÓI ĐẾN KHI CÓ KẾT QUẢ — email CHỈ người tích (mmh.notify): mở thầu (NPP / đại lý MMH có dự không,
     giá, doanh số ước tính) ⇒ kết quả (trúng / trượt + lý do, doanh số) trả lời cùng luồng thư. Máy chủ: tender-info MMH_WatchFollow.gs ── */
  function bareNo(s){ return String(s||"").toUpperCase().replace(/\s+/g,"").replace(/-\d+$/,""); }
  function ensureFol(force){
    if((S.fol && !force) || S.folLoading || !auth()) return;
    S.folLoading=true;
    getJSON(url("wFollows")).then(function(d){ S.folLoading=false; if(d && d.ok){ S.fol={}; (d.items||[]).forEach(function(x){ S.fol[x.no]=x; }); if(F.view==="pk") renderSide(); } },function(){ S.folLoading=false; });
  }
  function folStep(x){ var st=(x&&x.st)||{}; return st.kq ? "Đã gửi kết quả" : st.mo ? (st.none ? "Đã gửi tin mở thầu · nhà phân phối của MMH không tham dự" : "Đã gửi phân tích mở thầu · chờ kết quả") : "Chờ mở thầu"; }
  function follow(o, on, b){
    var no=bareNo(o.no); if(!/^IB\d{8,12}$/.test(no) || S.folBusy[no]) return;
    S.folBusy[no]=1; if(b){ b.disabled=true; b.textContent="Đang lưu…"; }
    var grp=[]; if(/d/.test(o.rel||"")) grp.push("Nha khoa"); if(/s/.test(o.rel||"")) grp.push("Ngoại & Nhãn khoa");
    getJSON(url("wFollow", {no:no, on:on?1:0, name:o.name||"", inv:o.inv||"", prov:(sel>=0?NEW[sel][0]:""), grp:grp.join(", ")})).then(function(d){
      delete S.folBusy[no];
      if(!d || !d.ok){ toast((d&&d.error)||"Chưa lưu được. Vui lòng thử lại.", true); renderSide(); return; }
      S.fol=S.fol||{};
      if(on) S.fol[no]={no:no, name:d.name||o.name, inv:d.inv||o.inv, st:d.state||{}}; else delete S.fol[no];
      toast(on ? "Đang theo dõi gói "+no+". Khi mở thầu và khi có kết quả, hệ thống gửi email phân tích riêng cho bạn." : "Đã bỏ theo dõi gói "+no+".");
      renderSide();
    },function(e){ delete S.folBusy[no]; toast("Không kết nối được máy chủ ("+e.message+").", true); renderSide(); });
  }
  function ensure(){ ensureAll(); ensureArea(); ensureFol(); }
  function ivWatched(n){ var A=S.area; return !!(A && (A.invs||[]).some(function(x){ return nk(x.inv)===nk(n); })); }
  function ivHtml(){
    var h='<div class="pkiv"><input class="search" id="pk-iv" type="search" placeholder="Tìm chủ đầu tư (bệnh viện, trung tâm y tế…) để theo dõi" value="'+esc(S.iq)+'" aria-label="Tìm chủ đầu tư để theo dõi">';
    var q=nw(S.iq);
    if(q.length>=2 && S.all && S.all.invs){
      var hits=[]; S.all.invs.forEach(function(n,i){ if(n && hits.length<10 && SM.ok(S.iq, n)) hits.push([n,i]); });
      h+=hits.length ? '<ul class="pkivl">'+hits.map(function(x){ var w=ivWatched(x[0]);
          return '<li><span>'+esc(x[0])+'</span>'+(w?'<span class="st ok">Đang theo dõi</span>':'<button class="btn sm pri" type="button" data-pk-iv="'+x[1]+'"'+(S.ivBusy[x[0]]?' disabled':'')+'>'+(S.ivBusy[x[0]]?'Đang lưu…':'Theo dõi')+'</button>')+'</li>'; }).join("")+'</ul>'
        : '<div class="cap">Không thấy chủ đầu tư nào có chữ này trên muasamcong.</div>';
    } else h+='<div class="cap">Bấm Theo dõi: hệ thống lưu lại và gửi ngay cho bạn email các gói thầu của chủ đầu tư đó. Tin mới sau đó có trong email sáng.</div>';
    return h+'</div>';
  }
  function ivWatch(name, on){
    if(S.ivBusy[name]) return; S.ivBusy[name]=1; renderSide();
    getJSON(url("wWatch", {inv:name, on:on?1:0})).then(function(d){
      delete S.ivBusy[name];
      if(!d || !d.ok){ toast((d&&d.error)||"Chưa lưu được. Vui lòng thử lại.", true); renderSide(); return; }
      var A=S.area||(S.area={provs:[], invs:[]}); A.invs=(A.invs||[]).filter(function(x){ return nk(x.inv)!==nk(name); });
      if(on){ A.invs.unshift({inv:name, id:(d.watch&&d.watch.id)||""}); toast("Đã theo dõi "+name+". Đang gửi email các gói thầu liên quan cho bạn…"); SENDNOW.send("i:"+name, {inv:name}); }
      else toast("Đã bỏ theo dõi "+name+".");
      renderSide(); setTimeout(function(){ ensureArea(true); }, 4000);
    },function(e){ delete S.ivBusy[name]; toast("Không kết nối được máy chủ ("+e.message+").", true); renderSide(); });
  }
  function stats(){
    STAT=NEW.map(function(){ return { n:0, v:0, val:0, qty:0, by:{}, byN:{}, hosp:{}, soon:0, list:[], q:{}, gv:{}, sh:{m:0,t:0}, k:[0,0,0] }; });
    HS={}; HSH={};
    if(!auth()) return;
    ensure();
    if(!S.all) return;
    var sp=span(), a=d8(sp[0]), b=d8(sp[1]), ti=TY.indexOf(S.type);
    S.all.rows.forEach(function(r){
      if(ti>=0 && r[0]!==ti) return;
      if(r[2] && (r[2]<a || r[2]>b)) return;
      if(!r[2]) return;
      var ni=niOf(r[6], r[1]); if(ni==null || ni<0) return;
      var s=STAT[ni]; s.n++; s.v++; s.val+=(+r[3]||0)*1000; s.k[r[0]]++;
    });
  }
  function legend(){
    var ramp='<span class="ramp">'+[0.3,0.48,0.66,0.84,0.95].map(function(t){ return '<i style="background:'+mix(COL,t)+'"></i>'; }).join("")+'</span>';
    return '<div class="row">'+ramp+' Số gói thầu trên muasamcong ('+esc(typeLabel())+')</div><div class="row" style="color:var(--t3)">Kỳ '+esc(periodLabel())+' · bấm 1 tỉnh để xem từng gói</div>';
  }
  function typeLabel(){ return S.type==="all" ? "kế hoạch, mời thầu, kết quả" : TL[S.type].toLowerCase(); }
  function tipP(i){
    var s=STAT[i], k=s.k||[0,0,0];
    return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+REGION[NEW[i][1]]+'</span><br>'+(NEW[i][2].length>1 ? '<span class="m">Gồm: '+esc(NEW[i][2].join(", "))+'</span><br>' : '')+
      (s.n ? '<b>'+s.n+'</b> gói · '+k[2]+' kết quả · '+k[1]+' mời thầu · '+k[0]+' kế hoạch'+(s.val?'<br>Giá gói: <b>'+vnd(s.val)+'</b>':'') : '<span class="m">Chưa có gói trong kỳ</span>')+
      (watched(i)?'<br><span class="m">Bạn đang theo dõi tỉnh này</span>':'')+'<div class="m">Bấm để xem từng gói</div>';
  }
  /* ── địa bàn / theo dõi ── */
  function watched(i){ var A=S.area; if(!A || i<0) return false; var nm=NEW[i][0]; return (A.provs||[]).some(function(x){ return nk(x.prov)===nk(nm); }); }
  function inArea(i){
    var A=S.area, me=A&&A.me; if(!me || i<0) return false;
    var p=String(me.pic||"").toLowerCase(), t=TERR.filter(function(x){ return x.pic.toLowerCase()===p; })[0]; return !!t && !!t.ni[i];
  }
  function watch(i, on){
    if(S.watchBusy || i<0) return; S.watchBusy=true; renderSide();
    getJSON(url("wWatch", {prov:NEW[i][0], alias:NEW[i][2].join(";"), on:on?1:0})).then(function(d){
      S.watchBusy=false;
      if(!d || !d.ok){ toast((d&&d.error)||"Chưa lưu được. Vui lòng thử lại.", true); renderSide(); return; }
      var A=S.area||(S.area={provs:[], invs:[]}); A.provs=(A.provs||[]).filter(function(x){ return nk(x.prov)!==nk(NEW[i][0]); });
      if(on) A.provs.push({prov:NEW[i][0], alias:NEW[i][2], id:(d.watch&&d.watch.id)||"", pending:!!d.pending});
      toast(on ? "Đã theo dõi "+NEW[i][0]+". Tin mới có trong email sáng và ở nút chuông." : "Đã bỏ theo dõi "+NEW[i][0]+".");
      renderSide(); setTimeout(function(){ ensureArea(true); }, 4000);
    },function(e){ S.watchBusy=false; toast("Không kết nối được máy chủ ("+e.message+").", true); renderSide(); });
  }
  /* ── lịch sử gói 1 tỉnh ── */
  function pkey(i){ return i+"|"+span()[0]; }
  function loadProv(i, force){
    var k=pkey(i); if(S.provBusy[k] || (S.prov[k] && !force)) return;
    S.provBusy[k]=1;
    var from=span()[0];
    getJSON(url("wProv", {prov:NEW[i][0], alias:NEW[i][2].join(";"), from:from})).then(function(d){
      delete S.provBusy[k]; S.prov[k]=d&&d.ok ? d : {ok:false, error:(d&&d.error)||"Chưa đọc được danh sách gói của tỉnh."};
      if(F.view==="pk" && sel===i) renderSide();
    },function(e){ delete S.provBusy[k]; S.prov[k]={ok:false, error:"Không kết nối được máy chủ ("+e.message+")."}; if(F.view==="pk" && sel===i) renderSide(); });
  }
  function provRows(d){
    var C={}; (d.cols||[]).forEach(function(c,i){ C[c]=i; });
    var to=span()[1], L=d.rows.map(function(x){ var o={}; for(var k in C) o[k]=x[C[k]]; return o; }).filter(function(o){ return !o.date || o.date<=to; });
    return L;
  }
  function relOk(o){ if(S.rel==="all") return true; var l=line(); return l ? String(o.rel||"").indexOf(l)>=0 : !!o.rel; }
  function rowHtml(o, i){
    var t=o.type, lf=null; if(t==="tbmt" && o.close){ lf=Math.ceil((new Date(o.close+"T00:00:00")-new Date(NOW+"T00:00:00"))/864e5); }
    var tag='<span class="mt '+(t==="kqdt"?"k":t==="tbmt"?(lf!=null&&lf>=0?"o":"t"):"p")+'">'+(TL[t]||t)+'</span>';
    var chips=[];
    if(/d/.test(o.rel)) chips.push('<span class="pkr" title="Hồ sơ mời thầu có mặt hàng thuộc nhóm sản phẩm MMH">HSMT · Nha khoa</span>'); if(/s/.test(o.rel)) chips.push('<span class="pkr" title="Hồ sơ mời thầu có mặt hàng thuộc nhóm sản phẩm MMH">HSMT · Ngoại & Nhãn khoa</span>');
    if(o.npp) chips.push('<span class="st ok">'+esc(o.npp)+' trúng</span>');
    var meta=[dd(o.date), o.no, o.price?"Giá gói "+vnd(o.price):"", t==="kqdt"&&o.win?"Trúng "+vnd(o.win):"", t==="kqdt"&&o.winner?o.winner:"", t==="tbmt"&&o.close?(lf!=null&&lf>=0?"đóng thầu "+dd(o.close)+" · còn "+lf+" ngày":"đã đóng thầu "+dd(o.close)):""].filter(String).map(esc).join(" · ");
    var act = o.doc ? '<a class="lnk" href="'+esc(o.doc.length>4?o.doc:"#")+'" target="_blank" rel="noopener">Hồ sơ đã tải</a>'
      : (t!=="khmt" && o.no ? '<button class="lnk" type="button" data-pk-dl="'+i+'">Tải hồ sơ</button>' : '');
    var fx=S.fol && S.fol[bareNo(o.no)];
    if(t==="tbmt" && /^IB/i.test(String(o.no||""))) act += fx
      ? ' <span class="st ok" title="'+esc(folStep(fx))+'">Đang theo dõi đến khi có kết quả</span> <button class="lnk" type="button" data-pk-fol="0" data-i="'+i+'">Bỏ</button>'
      : ' <button class="btn sm pri" type="button" data-pk-fol="1" data-i="'+i+'" title="Email riêng cho bạn khi mở thầu (nhà phân phối / đại lý của MMH có tham dự không, giá, doanh số ước tính) và khi có kết quả (trúng / trượt, lý do)">Theo dõi gói này</button>';
    return '<li'+(S.focus && String(o.no).toUpperCase()===S.focus?' class="pkf"':'')+'><div>'+tag+' <b>'+esc(o.name)+'</b></div><div class="d">'+esc(o.inv)+'</div><div class="d">'+meta+'</div>'+
      ((chips.length||act)?'<div class="pkc">'+chips.join("")+(act?' '+act:'')+'</div>':'')+'</li>';
  }
  var VIEW=[];
  function provSide(){
    var i=sel, html="", d=S.prov[pkey(i)];
    var me=S.area&&S.area.me, ina=inArea(i), w=watched(i);
    html+='<div class="mwat">'+(ina ? '<span class="st ok">Thuộc địa bàn của bạn</span> <span class="cap">tin mới có sản phẩm liên quan tự động có trong email sáng và ở nút chuông</span>'
      : w ? '<span class="st ok">Đang theo dõi tỉnh này</span> <span class="cap">tin mới có trong email sáng và ở nút chuông</span> <button class="lnk" type="button" data-pk-watch="0">Bỏ theo dõi</button>'
      : '<button class="btn sm pri" type="button" data-pk-watch="1"'+(S.watchBusy?' disabled':'')+'>'+(S.watchBusy?'Đang lưu…':'Theo dõi cả tỉnh')+'</button> <span class="cap">mọi bệnh viện, trung tâm y tế của '+esc(NEW[i][0])+'. Tin thầu có sản phẩm liên quan gửi về email sáng</span>')+
      ' <button class="btn sm" type="button" data-pk-now="1" title="Kiểm tra dữ liệu hệ thống đang có (12 tháng) và gửi ngay cho bạn 1 email về tình hình thầu của tỉnh này">Gửi email ngay</button></div>';
    if(!d){ loadProv(i); return html+'<div class="empty">Đang đọc lịch sử gói thầu của '+esc(NEW[i][0])+'…</div>'; }
    if(!d.ok) return html+'<div class="note err">'+esc(d.error)+' <button class="lnk" type="button" data-pk-reload="1">Thử lại</button></div>';
    var L=provRows(d), cnt={all:L.length, khmt:0, tbmt:0, kqdt:0}, rel=0;
    L.forEach(function(o){ cnt[o.type]=(cnt[o.type]||0)+1; if(relOk(o)) rel++; });
    var q=nw(S.q);
    VIEW=L.filter(function(o){ return (S.type==="all"||o.type===S.type) && relOk(o) && (!q || SM.ok(S.q, [o.name,o.inv,o.no,o.winner].join(" "))); });
    var open=L.filter(function(o){ return o.type==="tbmt" && o.close && o.close>=NOW; }).length;
    html+='<div class="kpis k4"><div class="kpi"><b>'+cnt.all+(d.total>L.length?'<span style="font-size:13px;color:var(--t3)">+</span>':'')+'</b><span>Gói trong kỳ</span></div>'+
      '<div class="kpi"><b>'+rel+'</b><span>HSMT có sản phẩm MMH'+(lineName()?' · '+esc(lineName()):'')+'</span></div><div class="kpi"><b>'+open+'</b><span>Đang mời thầu</span></div><div class="kpi"><b>'+(cnt.kqdt||0)+'</b><span>Kết quả</span></div></div>';
    html+='<div class="pkf2"><div class="seg sm" id="pk-ty">'+[["all","Tất cả"],["khmt","Kế hoạch"],["tbmt","Mời thầu"],["kqdt","Kết quả"]].map(function(o){ var on=S.type===o[0]; return '<button type="button" data-pk-ty="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'">'+o[1]+'</button>'; }).join("")+'</div>'+
      '<div class="seg sm" id="pk-rel">'+[["rel","HSMT có sản phẩm MMH"],["all","Mọi gói"]].map(function(o){ var on=S.rel===o[0]; return '<button type="button" data-pk-rel="'+o[0]+'" class="'+(on?"on":"")+'" aria-pressed="'+on+'">'+o[1]+'</button>'; }).join("")+'</div>'+
      '<input class="search" id="pk-q" type="search" placeholder="Tìm tên gói, chủ đầu tư, số TBMT, nhà thầu…" value="'+esc(S.q)+'" aria-label="Tìm gói thầu"></div>';
    html+=VIEW.length ? '<ul class="pkl">'+VIEW.slice(0,S.n).map(rowHtml).join("")+'</ul>'+(VIEW.length>S.n?'<button class="btn sm" type="button" data-pk-more="1">Xem thêm ('+(VIEW.length-S.n)+')</button>':'')
      : '<div class="empty">Không có gói nào '+(S.rel==="rel"?'có sản phẩm MMH trong HSMT ':'')+'trong kỳ '+esc(periodLabel())+(S.rel==="rel"?' (bấm "Mọi gói" để xem tất cả).':'.')+'</div>';
    if(d.total>L.length) html+='<div class="cap">Hiện '+L.length+' gói mới nhất / '+d.total+' gói. Chọn kỳ ngắn hơn để xem đủ.</div>';
    return html;
  }
  function homeSide(){
    var html="", A=S.area, me=A&&A.me;
    html+='<div class="msb"><b>Tin thầu tự động của bạn</b>'+(me ? '<div class="d">Địa bàn <b>'+esc(me.area)+'</b> · nhóm <b>'+esc(me.lineName)+'</b>: gói có sản phẩm liên quan <b>đọc được trong hồ sơ mời thầu / danh sách hàng hóa</b> (mời thầu, mở thầu, kết quả) tự động có trong <b>email sáng "Cập nhật thầu"</b> và ở nút chuông, không cần cài đặt.</div>'
      : '<div class="d">Theo dõi thêm tỉnh (bấm 1 tỉnh ▸ Theo dõi cả tỉnh) hoặc chủ đầu tư (chi tiết 1 cơ sở ▸ Theo dõi chủ đầu tư này) để nhận tin mới mỗi sáng.</div>');
    var P=(A&&A.provs)||[];
    html+='<div class="d" style="margin-top:6px">Tỉnh theo dõi thêm: '+(P.length ? P.map(function(x){ var i=NEWIDX[nk(x.prov)]; return '<span class="pkp"'+(i!=null?' data-pv="'+i+'" role="button" tabindex="0"':'')+'>'+esc(x.prov)+(x.pending?' · đang lưu':'')+'</span>'; }).join(" ") : '<span class="cap">chưa có. Bấm 1 tỉnh ▸ Theo dõi cả tỉnh</span>')+'</div>';
    /* v32 (01/12/2026, người dùng): tìm chủ đầu tư ⇒ Theo dõi ⇒ lưu + gửi NGAY email các gói liên quan */
    html+=ivHtml();
    var FL=S.fol?Object.keys(S.fol).map(function(k){ return S.fol[k]; }):[];
    html+='<div class="d" style="margin-top:6px">Gói theo dõi đến khi có kết quả: '+(FL.length ? '<ul class="pkfl">'+FL.slice(0,12).map(function(x){ return '<li><b>'+esc(x.no)+'</b> · '+esc(x.inv||"")+' — '+esc(String(x.name||"").slice(0,90))+'<br><span class="cap">'+esc(folStep(x))+'</span></li>'; }).join("")+'</ul>'+(FL.length>12?'<span class="cap">+'+(FL.length-12)+' gói</span>':'')
      : '<span class="cap">chưa có. Trong danh sách gói của 1 tỉnh, bấm "Theo dõi gói này" ở gói mời thầu</span>')+'</div>';
    if(A&&A.invs&&A.invs.length) html+='<div class="d">Chủ đầu tư theo dõi: '+A.invs.slice(0,12).map(function(x){ return '<span class="pkp">'+esc(x.inv)+' <button class="lnk" type="button" data-pk-iv0="'+esc(x.inv)+'" title="Bỏ theo dõi">×</button></span>'; }).join(" ")+(A.invs.length>12?' +'+(A.invs.length-12):'')+'</div>';
    html+='</div>';
    if(!S.all){ return html+(S.allErr?'<div class="note err">'+esc(S.allErr)+'</div>':'<div class="empty">Đang đọc danh sách gói thầu…</div>'); }
    var tot=[0,0,0], val=0, rk=[];
    STAT.forEach(function(s,i){ if(!s || !s.n) return; tot[0]+=s.k[0]; tot[1]+=s.k[1]; tot[2]+=s.k[2]; val+=s.val; if(SCOPE.inProv(i)) rk.push([i,s.n,s.val]); });
    html+='<div class="kpis k4"><div class="kpi"><b>'+(tot[0]+tot[1]+tot[2])+'</b><span>Gói trong kỳ</span></div><div class="kpi"><b>'+tot[2]+'</b><span>Kết quả</span></div><div class="kpi"><b>'+tot[1]+'</b><span>Mời thầu</span></div><div class="kpi"><b>'+tot[0]+'</b><span>Kế hoạch</span></div></div>';
    rk.sort(function(a,b){ return b[1]-a[1]; });
    var mx=rk.length?rk[0][1]:1;
    html+=sec("pk-top","Tỉnh nhiều gói nhất","bấm để xem từng gói",rk.length?'<ol class="rank">'+rk.slice(0,12).map(function(x,j){ return '<li data-pv="'+x[0]+'" role="button" tabindex="0"><span class="no">'+(j+1)+'</span><span class="nm">'+esc(NEW[x[0]][0])+(watched(x[0])?' <small>· đang theo dõi</small>':'')+'</span><span class="q">'+x[1]+'<small>gói</small></span><span class="rb"><b style="width:'+(x[1]/mx*100).toFixed(1)+'%"></b></span></li>'; }).join("")+'</ol>':'<div class="empty">Chưa có gói trong kỳ.</div>', true);
    return html;
  }
  function side(){
    var t=document.getElementById("sh-t"), sub=document.getElementById("sh-s");
    t.textContent="Gói thầu · "+(sel>=0 ? NEW[sel][0] : SCOPE.place());
    sub.textContent=periodLabel()+" · Báo Đấu Thầu / muasamcong"+(S.all&&S.all.v?" · dữ liệu lúc "+S.all.v:"");
    if(!auth()){ SB.innerHTML=FU.loginHtml(false)+'<div class="note">Gói thầu trên muasamcong theo tỉnh. Chỉ tài khoản email công ty xem được.</div>'; return; }
    ensure();
    SB.innerHTML = '<div class="mscx pkx">'+(sel>=0 ? provSide() : homeSide())+'</div>';
  }
  function grab(o, b){
    if(b){ b.disabled=true; b.textContent="Đang gửi yêu cầu tải…"; }
    getJSON(url("wGrab", {inv:o.inv, items:JSON.stringify([{type:o.type, no:o.no, inv:o.inv}])})).then(function(d){
      if(d && d.ok){ var sk=(d.skipped||[])[0]; toast(sk ? (sk.why==="done"?"Gói này đã tải hồ sơ.":"Gói này đang chờ tải hoặc đang tải.") : "Đã gửi yêu cầu tải hồ sơ. Khi tải xong sẽ báo ở nút chuông."); if(b) b.textContent=sk&&sk.why==="done"?"Đã tải":"Đã yêu cầu tải"; }
      else { toast((d&&d.error)||"Chưa gửi được yêu cầu tải.", true); if(b){ b.disabled=false; b.textContent="Tải hồ sơ"; } }
    },function(e){ toast("Không kết nối được máy chủ ("+e.message+").", true); if(b){ b.disabled=false; b.textContent="Tải hồ sơ"; } });
  }
  var tEl=null;
  function toast(msg, err){ if(!tEl){ tEl=document.createElement("div"); tEl.className="toast"; tEl.setAttribute("role","status"); document.body.appendChild(tEl); }
    tEl.textContent=msg; tEl.classList.toggle("err", !!err); tEl.classList.add("on"); clearTimeout(tEl._t); tEl._t=setTimeout(function(){ tEl.classList.remove("on"); }, 3200); }
  SB.addEventListener("click",function(e){
    if(F.view!=="pk") return;
    var b=e.target.closest("[data-pk-watch],[data-pk-ty],[data-pk-rel],[data-pk-more],[data-pk-dl],[data-pk-reload],[data-pv],[data-pk-now],[data-pk-fol],[data-pk-iv],[data-pk-iv0]"); if(!b) return;
    if(b.dataset.pkIv!=null){ var nm=S.all&&S.all.invs[+b.dataset.pkIv]; if(nm) ivWatch(nm, true); return; }
    if(b.dataset.pkIv0!=null){ ivWatch(b.dataset.pkIv0, false); return; }
    if(b.dataset.pkFol!=null){ var of=VIEW[+b.dataset.i]; if(of) follow(of, b.dataset.pkFol==="1", b); return; }
    if(b.dataset.pkNow && sel>=0){ SENDNOW.send("p:"+sel, {prov:NEW[sel][0], alias:NEW[sel][2].join(";")}, b); return; }
    if(b.dataset.pkWatch!=null){ watch(sel, b.dataset.pkWatch==="1"); return; }
    if(b.dataset.pkTy){ S.type=b.dataset.pkTy; S.n=60; lsSet("tm_pk_type",S.type); refresh(); return; }
    if(b.dataset.pkRel){ S.rel=b.dataset.pkRel; S.n=60; lsSet("tm_pk_rel2",S.rel); renderSide(); return; }
    if(b.dataset.pkMore){ S.n+=100; renderSide(); return; }
    if(b.dataset.pkDl!=null){ var o=VIEW[+b.dataset.pkDl]; if(o) grab(o, b); return; }
    if(b.dataset.pkReload){ loadProv(sel, true); renderSide(); return; }
    if(b.dataset.pv!=null){ selectProv(+b.dataset.pv); return; }
  });
  SB.addEventListener("input",function(e){ if(F.view!=="pk" || e.target.id!=="pk-iv") return; S.iq=e.target.value; clearTimeout(S.it); S.it=setTimeout(function(){ var p=e.target.selectionStart; renderSide(); var q=document.getElementById("pk-iv"); if(q){ q.focus(); try{ q.setSelectionRange(p,p); }catch(_){} } }, 250); });
  SB.addEventListener("input",function(e){ if(F.view!=="pk" || e.target.id!=="pk-q") return; S.q=e.target.value; S.n=60; clearTimeout(S.qt); S.qt=setTimeout(function(){ var p=e.target.selectionStart; renderSide(); var q=document.getElementById("pk-q"); if(q){ q.focus(); try{ q.setSelectionRange(p,p); }catch(_){} } }, 250); });
  /* link từ thông báo / email: ?pk=<số>&pv=<tỉnh> ⇒ chế độ Gói thầu, đúng tỉnh, lọc đúng số */
  function deep(){
    try{ var u=new URLSearchParams(location.search), pk=u.get("pk"), pv=u.get("pv"); if(!pk && !pv) return;
      F.view="pk"; S.focus=String(pk||"").toUpperCase(); S.q=pk||""; S.rel="all"; S.type="all"; S.askFol=u.get("fl")==="1";
      if(S.askFol) setTimeout(function(){ toast('Bấm "Theo dõi gói này" để nhận email phân tích khi mở thầu và khi có kết quả.'); }, 2500);
      var r=pv ? provOf(pv,"") : null;
      renderFilters(); refresh();
      if(r && r.n!=null) setTimeout(function(){ selectProv(r.n); }, 600);
    }catch(_){}
  }
  /* v47b (05/12/2026, người dùng: "theo dõi một lúc theo tỉnh — mọi bệnh viện trong tỉnh — và tổng hợp gửi về theo lịch"): khối Theo dõi cả tỉnh
     hiện ở MỌI chế độ khi chọn 1 tỉnh (trước chỉ chế độ Gói thầu). Máy chủ: wWatch {prov} ⇒ mọi chủ đầu tư (bệnh viện, TTYT, sở y tế) ghi tên tỉnh mới / cũ
     ⇒ tin thầu có sản phẩm liên quan vào email sáng "Cập nhật thầu" (T2–T7) + nút chuông. */
  function watchBar(i){
    if(i==null || i<0 || !FU.auth()) return "";
    ensureArea();
    var ina=inArea(i), w=watched(i), nm=NEW[i][0];
    return '<div class="mwat pkwb">'+(ina ? '<span class="st ok">'+esc(nm)+' thuộc địa bàn của bạn</span> <span class="cap">mọi bệnh viện trong tỉnh đã được tự động theo dõi. Tin mới có trong email sáng và ở nút chuông</span>'
      : w ? '<span class="st ok">Đang theo dõi cả tỉnh '+esc(nm)+'</span> <span class="cap">mọi bệnh viện, trung tâm y tế trong tỉnh. Tin mới có trong email sáng (T2–T7) và ở nút chuông</span> <button class="lnk" type="button" data-pkw="0">Bỏ theo dõi</button>'
      : '<button class="btn sm pri" type="button" data-pkw="1"'+(S.watchBusy?' disabled':'')+'>'+(S.watchBusy?'Đang lưu…':'Theo dõi cả tỉnh '+esc(nm))+'</button> <span class="cap">mọi bệnh viện, trung tâm y tế trong tỉnh. Tin thầu có sản phẩm liên quan gửi về email sáng</span>')+
      ' <button class="btn sm" type="button" data-pkw-now="1" title="Kiểm tra dữ liệu hệ thống đang có (12 tháng) và gửi ngay cho bạn 1 email về tình hình thầu của tỉnh này">Gửi email ngay</button></div>';
  }
  document.addEventListener("click",function(e){
    var b=e.target.closest("[data-pkw],[data-pkw-now]"); if(!b || sel<0) return;
    e.preventDefault();
    if(b.dataset.pkwNow){ SENDNOW.send("p:"+sel, {prov:NEW[sel][0], alias:NEW[sel][2].join(";")}, b); return; }
    watch(sel, b.dataset.pkw==="1");
  });
  return { watchBar:watchBar, stats:stats, legend:legend, tipP:tipP, side:side, ensure:ensure, col:COL, deep:deep, sel:function(i){ selectProv(i); }, sum:function(){ return [periodLabel(), S.type==="all"?"mọi loại tin":TL[S.type]]; } };
})();
if(F.view==="pk"){ renderFilters(); refresh(); }
PKG.deep();
if(window.WINMAP) WINMAP.pkg=PKG;
/* ═════════ Tender Map v43 (04/12/2026, người dùng duyệt ảnh mẫu) ═════════
   ① Bấm số lượng trúng thầu (dao · chỉ khâu · ghim da · kìm vi phẫu · móc mở vùng bè) ⇒ danh sách bệnh viện: đang trúng · đang dự thầu / mời thầu · HĐ sắp hết,
      mỗi dòng: số lượng, thị phần MANI, hãng khác, hạn hợp đồng, mức ưu tiên 1–5 sao.
   ② Bấm 1 tỉnh ⇒ khối tóm tắt: số bệnh viện đang có HĐ / đang dự thầu / chưa có KQ, thị phần MANI theo từng nhóm, bệnh viện theo nhóm.
   ③ Bấm 1 bệnh viện ⇒ "Tình hình theo sản phẩm" (ai đang trúng, thị phần theo hãng, hạn HĐ, nhu cầu / năm, cơ hội cho MANI) + "Tiếp cận của Sales".
   ④ Trang "Hoạt động Sales": doanh số 4 tầng theo sản phẩm, khách hàng 1–5 sao (đã cập nhật · đã tiếp cận · chưa cập nhật, chưa tiếp cận),
      tiếp cận 8 tuần, cần chú ý, so sánh Sales + theo tỉnh (quản lý), "Việc của tôi" trên điện thoại.
   Nguồn: kho Thị trường thầu · MMH (tender-info wMkShare + wMkFac), Follow up by Account / Theo dõi thầu (FA / FU), CRM Surgical (ACT).
   Từ ngữ (người dùng chốt): "đã cập nhật / chưa cập nhật" (Sales đã điền giai đoạn + ước tính), "đã tiếp cận / chưa tiếp cận" (gặp khách ≤ 60 ngày); không dùng "chưa động tới". */
var V43=(function(){
  var REACH_D=60;
  var G=COV.G5.map(function(g){ return { k:g[0], n:g[1], u:g[2], fa:g[4] }; }), GKV={}; G.forEach(function(g){ GKV[g.k]=g; });
  var ST_N={ A:"MANI đang cung cấp", M:"Đang mời thầu", B:"Đang dự thầu", K:"Có kế hoạch thầu mới", C:"NPP trượt gói gần nhất", D:"NPP không tham dự gói gần nhất", E:"Hợp đồng đã hết, chưa ra hồ sơ" };
  /* v69 (17/12/2026, người dùng: "gói đang ra hồ sơ thì để thành phần follow up kết quả, không đánh Gấp / Sớm nữa"): mức 6 = Theo dõi kết quả —
     đã có thông báo mời thầu (HSMT đã ra: Mã nhóm M, hoặc K có tín hiệu TBMT) hoặc NPP của MMH đang dự / đã mở thầu, chờ kết quả (B). Gấp chỉ còn: có kế hoạch LCNT mới,
     HĐ đã hết / hết trong 3 tháng mà chưa ra hồ sơ. */
  var STAR_TXT={6:"Đã ra hồ sơ mời thầu hoặc đã mở thầu, chờ kết quả",5:"Có kế hoạch thầu mới, hợp đồng đã hết hoặc hết trong 3 tháng (chưa ra hồ sơ)",4:"Hợp đồng hết trong 3–6 tháng",3:"Hợp đồng hết trong 6–12 tháng",2:"Hợp đồng còn trên 12 tháng",1:"Chưa rõ hạn hợp đồng"};
  /* v57 (06/12/2026, người dùng: "xếp hạng không ghi theo số sao — theo hiệu lực và demand, dùng từ dễ hiểu"): mức 1–5 vẫn tính như cũ (theo hạn HĐ),
     nhưng hiện bằng CHỮ: Gấp · Sớm · Chuẩn bị · Còn xa · Chưa rõ hạn; trong cùng mức xếp theo nhu cầu / năm. */
  var PRL={6:"Chờ kết quả",5:"Gấp",4:"Sớm",3:"Chuẩn bị",2:"Còn xa",1:"Chưa rõ hạn"};
  /* + Theo dõi thầu của dòng hàng đang ở "Đang dự thầu" (hệ thống tự ghi khi thấy TBMT / biên bản — cột fu của kho: "bước · ngày · người") */
  function isFk(o){ return o.st==="M" || o.st==="B" || (o.st==="K" && /^TBMT\b/.test(String(o.sig||""))) || /^Đang dự thầu\b/.test(String(o.fu||"")); }
  function rk(n){ return n===6 ? 4.5 : (n||0); }
  function mx(a,b){ a=a||0; b=b||0; return rk(b)>rk(a) ? b : a; }   /* mức cao hơn theo thứ tự rk (không dùng Math.max: 6 không cao hơn Gấp) */   /* thứ tự: Gấp ⇒ Theo dõi KQ ⇒ Sớm ⇒ … */
  function nmG(k){ return GKV[k] ? GKV[k].n : (k||""); }
  function uG(k){ return GKV[k] ? GKV[k].u : "SP"; }
  function stars(n, sz){ n=Math.max(0,Math.min(6,n||0)); if(!n) return ''; return '<span class="v57pr p'+n+'" title="'+esc(PRL[n]+': '+(STAR_TXT[n]||""))+'"'+(sz&&sz<11?' data-s="1"':'')+'>'+PRL[n]+'</span>'; }
  function starOf(pr){ var m=/^(\d)/.exec(pr||""), n=m?+m[1]:6; return n===1?5:n===2?4:n===3?3:n===4?2:n===5?5:1; }
  function pct(a,b){ return b ? Math.round(a/b*100) : 0; }
  function addD(iso, n){ var d=new Date(iso+"T00:00:00Z"); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
  function daysBetween(a,b){ return Math.round((new Date(b+"T00:00:00Z")-new Date(a+"T00:00:00Z"))/864e5); }
  function mEnd(iso){ if(!iso) return ""; var p=String(iso).split("-"); return p.length>=2 ? p[1]+"/"+p[0] : iso; }
  function niOf(pv){ return COV.msNi(pv); }
  /* v58: nhóm SP nha khoa của 1 dòng kho (tên nhóm MMH ở tools/market/build.mjs) ⇒ khoá loại SP của Theo dõi thầu nha khoa (FU.KD) */
  function dkOf(gr){ var s=nw(gr);
    if(/tram may/.test(s)) return "jizai"; if(/tram bit/.test(s)) return "obt"; if(/tram|file/.test(s)) return "handfile";
    if(/khoan/.test(s)) return /carbide|phau thuat/.test(s) ? "carbide" : "diaburs"; if(/chi khau/.test(s)) return "suture";
    if(/composite/.test(s)) return "composite"; if(/keo dan|bond/.test(s)) return "bond"; if(/tay trang/.test(s)) return "bleach"; return ""; }

  /* ── kho Bệnh viện × sản phẩm (wMkFac) ── */
  var MK={ d:null, busy:false, at:0, err:"", idx:null };
  IDB.get("mkf1"+TSUF).then(function(c){ if(c && c.rows && !MK.d){ MK.d=c; MK.idx=null; repaint(); } });
  function load(force){
    if(MK.busy || !FU.tk() || (!force && MK.at && Date.now()-MK.at<30*60000)) return;
    MK.busy=true;
    getJSON(TENDER_INFO+"?action=wMkFac&spec="+(DENT?"dent":"surg")+"&tk="+encodeURIComponent(FU.tk())).then(function(d){
      MK.busy=false; MK.at=Date.now();
      if(d && d.ok && d.rows){ MK.d=d; MK.idx=null; MK.err=""; IDB.set("mkf1"+TSUF, d); repaint(); }
      else MK.err=(d&&d.error)||"Chưa đọc được kho thị trường.";
    }, function(e){ MK.busy=false; MK.at=Date.now(); MK.err=e.message||"lỗi mạng"; });
  }
  /* v72 (22/12/2026, người dùng: "trị giá bao giờ cũng có hai phần: theo giá trúng thầu và theo giá bán của MMH"): một công tắc Tính theo cho mọi số tiền / năm của bảng bên.
     o.opp · o.rev · o.needV (USD) luôn theo cách đang chọn ⇒ mọi chỗ cộng / xếp hạng tự đổi theo; số gốc giá MMH ở o.oM · o.rM · o.nM, giá trúng thầu (VND) ở o.wN = nhu cầu / năm × đơn giá trúng TB
     (gói chưa có đơn giá ⇒ giá giữa của cùng nhóm hàng), chia phần MANI / hãng khác theo cùng tỷ lệ như giá MMH. */
  var VM={ v:"w", k:"" }; try{ VM.v=localStorage.getItem("tm_vm")==="m"?"m":"w"; }catch(_){}
  function vmApply(I){
    if(!I) return I; var k=VM.v+"|"+USD_RATE; if(I._vm===k) return I;
    if(!I._w){ var a={}, md={}; I.rows.forEach(function(o){ if(o.up>0) (a[o.gr]=a[o.gr]||[]).push(o.up); }); Object.keys(a).forEach(function(g){ var L=a[g].sort(function(x,y){ return x-y; }); md[g]=L[Math.floor(L.length/2)]; });
      I.rows.forEach(function(o){ var nd=o.need||0, cl=function(x){ return x<0?0:x>1?1:x; }; o.wN=nd*(o.up||md[o.gr]||0);
        o.fO=o.nM>0 ? cl(o.oM/o.nM) : nd>0 ? cl(o.other/nd) : 0; o.fR=o.nM>0 ? cl(o.rM/o.nM) : (nd>0 && isMo(o)) ? cl(1-o.other/nd) : 0; }); I._w=1; }
    I.rows.forEach(function(o){ if(VM.v==="m"){ o.opp=o.oM; o.rev=o.rM; o.needV=o.nM; } else { var n=o.wN/USD_RATE; o.needV=n; o.opp=n*o.fO; o.rev=n*o.fR; } });
    I._vm=k; return I; }
  /* cả 2 cách tính (VND / năm) của 1 dòng: phần cần giữ của MANI / phần hãng khác / tất cả */
  function val2(o, part){ var m=part==="r"?o.rM:part==="o"?o.oM:o.oM+o.rM, f=part==="r"?o.fR:part==="o"?o.fO:Math.min(1,(o.fO||0)+(o.fR||0)); return { w:(o.wN||0)*(f||0), m:(m||0)*USD_RATE }; }
  function vmN(v){ return (v||VM.v)==="m" ? "giá MMH bán cho nhà phân phối" : "giá trị trúng thầu"; }
  function vmSeg(){ return '<div class="v72vm" role="group" aria-label="Tính giá trị theo"><span>Tính theo</span><div class="seg sm">'+[["w","Giá trúng thầu"],["m","Giá MMH"]].map(function(x){ return '<button type="button" data-v72vm="'+x[0]+'" class="'+(VM.v===x[0]?"on":"")+'" aria-pressed="'+(VM.v===x[0])+'">'+x[1]+'</button>'; }).join("")+'</div></div>'; }
  function vmOther(r){ var v=VM.v==="m"?r.w:r.m; return v>0 ? (VM.v==="m"?"trúng thầu ":"giá MMH ")+vnd(v) : ""; }
  document.addEventListener("click", function(e){ var b=e.target.closest("[data-v72vm]"); if(!b) return; e.preventDefault(); e.stopPropagation(); if(VM.v===b.dataset.v72vm) return; VM.v=b.dataset.v72vm; try{ localStorage.setItem("tm_vm",VM.v); }catch(_){} vmApply(MK.idx); var t=SB.scrollTop; renderSide(); SB.scrollTop=t; }, true);
  function idx(){
    if(MK.idx || !MK.d) return vmApply(MK.idx);
    var C={}; MK.d.cols.forEach(function(c,i){ C[c]=i; });
    var rows=[], byH={}, byP={};
    MK.d.rows.forEach(function(r){
      var g=COV.msTop5(r[C.spec]||"", r[C.grp]||""); if(!g) return;
      var ni=niOf(r[C.prov]); if(ni<0) return;
      var o={ id:r[C.id]||"", name:r[C.name]||"", prov:r[C.prov]||"", ni:ni, hk:hkey(r[C.name]||""), pic:r[C.pic]||"", g:g, gr:r[C.grp]||"", dk:DENT?dkOf(r[C.grp]):"", st:r[C.st]||"", pr:r[C.pr]||"", star:starOf(r[C.pr]),
        need:+r[C.need]||0, other:+r[C.other]||0, end:r[C.end]||"", left:r[C.left]===""||r[C.left]==null?null:+r[C.left], holder:r[C.holder]||"", winner:r[C.winner]||"",
        fu:r[C.fu]||"", rev:+r[C.rev]||0, last:r[C.last]||"", lastB:r[C.lastB]||"", qAct:+r[C.qAct]||0, qMani:+r[C.qMani]||0, q12:+r[C.q12]||0, dur:+r[C.dur]||0,
        open:r[C.open]||"", pend:r[C.pend]||"", sig:r[C.sig]||"", brands:r[C.brands]||[], up:+r[C.up]||0,
        /* v54: SL + thị phần theo MỌI gói còn hiệu lực (MMH_WatchMkFac v1.1; chưa có ngày hết hạn ⇒ 12 tháng từ ngày phê duyệt) */
        brA:(C.brA!=null&&r[C.brA])||[], qA:C.qA!=null?(+r[C.qA]||0):0, qAM:C.qAM!=null?(+r[C.qAM]||0):0, aEst:C.aEst!=null?+r[C.aEst]||0:0, aEnd:C.aEnd!=null?r[C.aEnd]||"":"", nA:C.nA!=null?+r[C.nA]||0:0,
        ty:C.ty!=null?String(r[C.ty]||""):"", oM:C.opp!=null?+r[C.opp]||0:0, rM:+r[C.rev]||0, nM:C.needV!=null?+r[C.needV]||0:0 };
      if(o.st==="M"||o.st==="K"||o.st==="E") o.star=5;
      if(isFk(o)){ o.fk=1; o.star=6; }
      rows.push(o); var k=ni+"|"+o.hk; (byH[k]=byH[k]||[]).push(o); (byP[ni]=byP[ni]||[]).push(o);
    });
    MK.idx={ rows:rows, byH:byH, byP:byP };
    return vmApply(MK.idx);
  }
  function facOf(h){
    var I=idx(); if(!I || !h || h.ni==null) return [];
    var L=I.byH[h.ni+"|"+hkey(h.name)];
    if(L) return L;
    var names=[h.name].concat((h.f&&h.f.alias)||[]);
    return (I.byP[h.ni]||[]).filter(function(o){ return names.some(function(n){ return sameName(o.name, n); }); });
  }
  /* bệnh viện trên bản đồ của 1 dòng kho (tên + tỉnh) ⇒ đối tượng h dùng được với selectHosp */
  function hOf(ni, name){
    var h=COV.hospOf(ni, name); if(h) return h;
    var f=(FBYP[ni]||[]).filter(function(x){ return hkey(x.name)===hkey(name) || sameName(x.name, name); })[0];
    if(!f){ var id="MK:"+ni+"|"+hkey(name); f=FID[id] || facAdd({ id:id, name:name, t:/^trung tâm y tế|^ttyt/i.test(name)?"ttyt":"bv", sp:"", lv:"", ni:ni, oi:"", addr:"", ll:null, src:"mk", alias:[], h:null }); }
    return hospOf(f);
  }

  /* ── Sales đã cập nhật (Theo dõi thầu / Follow up by Account) · đã tiếp cận (CRM, lượt hoàn thành ≤ 60 ngày) ── */
  var UPD={ v:"", m:{} }, RCH={ v:"", m:{} };
  function updIdx(){
    var v=(FU._S&&FU._S.ver||0)+"|"+(FA._S&&FA._S.at||"")+"|"+((FA.rows&&FA.rows()||[]).length);
    if(UPD.v===v) return UPD.m;
    var m={};
    function put(ni, name, o){ if(ni==null || ni<0) return; var k=ni+"|"+hkey(name); if(!m[k] || String(o.at||"")>String(m[k].at||"")) m[k]=o; }
    /* chỉ tính lần cập nhật CỦA SALES: bỏ dòng hệ thống tự ghi (Đang dự thầu · Đã trúng · Trượt — MMH_TenderAuto, người "Hệ thống") và bước "Chưa tiếp cận" */
    var AUTO=/^(Đang dự thầu|Đã trúng thầu|Trượt thầu|Chưa tiếp cận)$/;
    try{ FU.cases().forEach(function(c){ if(!c.f) return;
      var rv=(c.revs||[c.last||c]).slice().reverse().filter(function(r){ return r.stage>0 && !/^hệ thống$/i.test(String(r.pic||"").trim()) && [1,5,7,8].indexOf(+r.stage)<0; })[0]; if(!rv) return;
      var o={ at:String(rv.at||"").slice(0,10), st:(FU.ST&&FU.ST[rv.stage])||("bước "+rv.stage), who:rv.pic||"" };
      put(c.f.ni, c.f.name, o); (c.f.alias||[]).forEach(function(a){ put(c.f.ni, a, o); }); }); }catch(_){}
    try{ (FA.rows()||[]).forEach(function(r){ if(!r.stage || r.g==="①" || r.g==="bid" || AUTO.test(r.stage)) return; put(r.ni, r.hosp, { at:"", st:r.stage, who:r.pic||"" }); }); }catch(_){}
    UPD={ v:v, m:m }; return m;
  }
  function updOf(ni, name){ var m=updIdx(), k=ni+"|"+hkey(name); if(m[k]) return m[k];
    for(var kk in m){ if(kk.indexOf(ni+"|")===0 && sameName(kk.slice(String(ni).length+1), hkey(name))) return m[kk]; } return null; }
  function rchIdx(){
    var R=ACT.rows ? ACT.rows() : [];
    if(RCH.v===R) return RCH.m;
    var m={};
    R.forEach(function(o){ var a=o.a; if(!a || a.ni==null || !o.done || o.d>NOW) return;
      [a.disp, a.f&&a.f.name].forEach(function(n){ if(!n) return; var k=a.ni+"|"+hkey(n); if(!m[k] || o.d>m[k].d) m[k]={ d:o.d, pic:o.pic, act:o.act }; }); });
    RCH={ v:R, m:m }; return m;
  }
  function rchOf(ni, name){ var m=rchIdx(), k=ni+"|"+hkey(name); return m[k] || null; }
  function rchOk(r){ return !!r && daysBetween(r.d, NOW)<=REACH_D; }

  /* ── số lượng trúng thầu theo bệnh viện trong kỳ (kho wMkShare ▸ hrows) ── */
  function hospQty(g){
    var d=COV.ms(); if(!d || !d.hrows) return [];
    var C={}; d.hcols.forEach(function(c,i){ C[c]=i; });
    var out={};
    d.hrows.forEach(function(r){
      if(COV.msTop5(r[C.spec]||"", r[C.grp]||"")!==g) return;
      var ym=+r[C.ym], y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return;
      var ni=niOf(r[C.prov]); if(ni<0 || (sel>=0 && ni!==sel) || !SCOPE.inProv(ni,"",r[C.name])) return;
      var k=ni+"|"+hkey(r[C.name]), x=out[k]=out[k]||{ ni:ni, name:r[C.name], q:0, mq:0 }; x.q+=+r[C.q]||0; x.mq+=+r[C.mq]||0;
    });
    return Object.keys(out).map(function(k){ return out[k]; });
  }
  /* tổng số lượng trúng thầu của nhóm (cấp tỉnh, đúng con số người dùng vừa bấm ở khối Số lượng trúng thầu) */
  function totQty(g){
    var d=COV.ms(), o={ q:0, mq:0 }; if(!d || !d.rows) return o;
    var C={}; d.cols.forEach(function(c,i){ C[c]=i; });
    COV.msRows().forEach(function(r){
      if(COV.msTop5(r[C.spec]||"", r[C.grp]||"")!==g) return;
      var ym=+r[C.ym], y=Math.floor(ym/100), mo=ym%100; if(!inPeriod({ sk:ym, fy:fyOf(ym), q:qOf(ym), approve:y+"-"+String(mo).padStart(2,"0")+"-15" })) return;
      var ni=niOf(r[C.prov]); if(ni<0 || (sel>=0 && ni!==sel) || !SCOPE.inProv(ni,"")) return;
      o.q+=+r[C.q]||0; o.mq+=+r[C.mq]||0;
    });
    return o;
  }
  function scopeRows(g){
    var I=idx(); if(!I) return [];
    return I.rows.filter(function(o){ return (!g || o.g===g) && (sel<0 || o.ni===sel) && SCOPE.inProv(o.ni,"",o.name); });
  }
  function brandBar(brands, u, big){
    if(!brands || !brands.length) return '';
    var t=brands.reduce(function(a,b){ return a+b[1]; },0); if(!t) return '';
    return '<div class="v43bb'+(big?' big':'')+'">'+brands.slice(0,4).map(function(b,i){ var p=b[1]/t*100, mn=/^mani$/i.test(b[0]);
      return '<i class="'+(mn?'m':'o'+i)+'" style="flex:'+b[1]+'" title="'+esc(b[0]+' · '+nfmt(b[1])+' '+u+' · '+Math.round(p)+'%')+'">'+(p>=18?esc(b[0].slice(0,14))+' '+Math.round(p)+'%':'')+'</i>'; }).join("")+'</div>';
  }
  function topOther(brands){ var o=(brands||[]).filter(function(b){ return !/^mani$/i.test(b[0]); })[0], t=(brands||[]).reduce(function(a,b){ return a+b[1]; },0); return o && t ? o[0]+' '+Math.round(o[1]/t*100)+'%' : ''; }

  /* ═════ ① DANH SÁCH THEO NHÓM SẢN PHẨM (bảng bên / bảng trượt) ═════ */
  var D=null;   /* { g, tab: win|bid|exp, sort: q|sh|end|no } */
  /* v71c (22/12/2026, người dùng: "BV đang trúng · Đang dự thầu · HĐ sắp hết không minh bạch — phải phủ hết các loại địa bàn, xếp theo tiềm năng"):
     mỗi bệnh viện có mua nhóm hàng thuộc đúng 1 mục theo tình trạng hợp đồng: MANI đang cung cấp (HĐ còn hiệu lực) · Hãng khác đang cung cấp (HĐ còn hiệu lực)
     · Đang thầu lại (đã có kế hoạch / mời thầu / NPP đang dự) · HĐ đã hết, chưa ra thầu. Mặc định xếp theo tiềm năng = tiền / năm (MANI cần giữ + cơ hội hãng khác). */
  /* v71d (22/12/2026, người dùng: "dùng đúng Existing / Renew / New như bên trái; tiến độ gói thì gắn thêm nhãn"):
     mỗi dòng hàng thuộc 1 nhóm — Existing (MANI đang cung cấp, HĐ còn > 12 tháng / chưa rõ hạn) · Renew (HĐ MANI hết ≤ 12 tháng / đã hết / đang thầu lại) · New (hãng khác đang giữ);
     mỗi bệnh viện có 3 nhãn: ① Sales đã / chưa cập nhật ② số hoạt động trong kỳ đang chọn (lượt gặp khách + lần Sales cập nhật) ③ hồ sơ thầu: chưa ra hồ sơ / có kế hoạch / đang mời thầu / đã đóng thầu / NPP đang dự. */
  function isMo(o){ return (o.qMani||0)>0 || /\bmani\b/i.test(String(o.holder||"")); }
  function segRow(o){ if(!isMo(o)) return "N"; return (/^[MKBE]$/.test(o.st) || (o.left!=null && o.left<=12)) ? "R" : "E"; }
  var CATS=[["all","Tất cả"],["E","MANI đang cung cấp"],["R","MANI đến kỳ thầu lại"],["N","Hãng khác đang cung cấp"]];
  var CATT={ E:"MANI đang cung cấp, hợp đồng còn trên 12 tháng hoặc chưa rõ hạn", R:"Hợp đồng MANI hết hạn trong 12 tháng tới, đã hết hoặc đang thầu lại", N:"Hãng khác đang cung cấp, cơ hội chuyển sang MANI" };
  function pIso(iso){ var k=+String(iso).slice(0,7).replace("-",""); return { sk:k, fy:fyOf(k), q:qOf(k), approve:String(iso).slice(0,10), d:String(iso).slice(0,10) }; }
  var ACTI={ v:"", m:{} };
  function actIdx(){
    var R=ACT.rows ? ACT.rows() : [], v=R.length+"|"+(FU._S&&FU._S.ver||0)+"|"+F.fy+"|"+F.q+"|"+(F.rng?F.rng.join(","):"");
    if(ACTI.v===v) return ACTI.m; var m={};
    function add(ni, n){ if(ni==null || ni<0 || !n) return; var k=ni+"|"+hkey(n); m[k]=(m[k]||0)+1; }
    R.forEach(function(o){ var a=o.a; if(!a || !o.done || !o.d || o.d>NOW) return; try{ if(!inPeriod(pIso(o.d))) return; }catch(_){ return; } add(a.ni, a.disp || (a.f&&a.f.name)); });
    try{ FU.cases().forEach(function(c){ if(!c.f) return; (c.revs||[c.last||c]).forEach(function(r){ if(!r.at || /^hệ thống$/i.test(String(r.pic||"").trim())) return; try{ if(!inPeriod(pIso(r.at))) return; }catch(_){ return; } add(c.f.ni, c.f.name); }); }); }catch(_){}
    ACTI={ v:v, m:m }; return m;
  }
  function actN(ni, name){ var m=actIdx(), k=ni+"|"+hkey(name); if(m[k]!=null) return m[k];
    for(var kk in m){ if(kk.indexOf(ni+"|")===0 && sameName(kk.slice(String(ni).length+1), hkey(name))) return m[kk]; } return 0; }
  function procOf(rows){
    var cl=function(o){ var m=/đóng ([0-9-]{10})/.exec(String(o.open||"")); return m?m[1]:""; }, d2=function(x){ var q=String(x).split("-"); return q.length===3?q[2]+"/"+q[1]:x; };
    var B=rows.filter(function(o){ return o.st==="B"; })[0]; if(B) return ["b","Nhà phân phối của MMH đang dự thầu"];
    var M=rows.filter(function(o){ return o.st==="M"; })[0]; if(M){ var c=cl(M); return c && c<NOW ? ["c","Đã đóng thầu "+d2(c)+" · chờ kết quả"] : ["m","Đang mời thầu"+(c?" · đóng "+d2(c):"")]; }
    var K=rows.filter(function(o){ return o.st==="K"; })[0]; if(K) return /^TBMT\b/.test(String(K.sig||"")) ? ["m","Đã ra hồ sơ"] : ["k","Có kế hoạch thầu"];
    if(rows.every(function(o){ return segRow(o)==="E"; })) return ["e","MANI đang cung cấp · chưa đến kỳ thầu lại"];
    return ["n","Chưa ra hồ sơ"];
  }
  function tagsHtml(ni, name, rows){
    var u=updOf(ni, name), n=actN(ni, name), p=procOf(rows||[]);
    return '<span class="v71tg"><span class="tg '+(u?'ok':'no')+'" title="Cập nhật của Sales trên Tender Map">'+(u?'Sales đã cập nhật · '+esc(u.st):'Sales chưa cập nhật')+'</span>'+
      '<span class="tg '+(n?'ac':'mu')+'" title="Lượt gặp khách (CRM) + lần Sales cập nhật, trong kỳ đang chọn ở thanh trên">'+(n?n+' hoạt động trong kỳ':'Chưa có hoạt động trong kỳ')+'</span>'+
      '<span class="tg p'+p[0]+'" title="Tiến độ thầu (hệ thống tự cập nhật từ muasamcong)">'+esc(p[1])+'</span></span>'; }
  /* v72: MỘT cách tính cho mọi nơi — Existing / Renew = phần MANI đang cung cấp (tiền cần giữ), New = phần hãng khác đang giữ (cơ hội); khớp khối hợp đồng hết hạn + Follow up */
  function partOf(o){ return segRow(o)==="N" ? "o" : "r"; }
  function potOf(o){ return partOf(o)==="o" ? (o.opp||0) : (o.rev||0); }
  function drillRows(){
    var g=D.g, tab=/^(all|E|R|N)$/.test(D.tab) ? D.tab : "all";
    var rows=scopeRows(g).filter(function(o){ return tab==="all" || segRow(o)===tab; })
      .map(function(o){ return { ni:o.ni, name:o.name, q:o.qA||o.qAct||o.need||0, mq:o.qAM||o.qMani||0, need:o.need||0, pot:potOf(o), o:o }; });
    if(D.sort==="no") rows=rows.filter(function(r){ return !r.mq; });
    rows.sort(D.sort==="sh" ? function(a,b){ return (b.q?b.mq/b.q:0)-(a.q?a.mq/a.q:0) || b.q-a.q; }
      : D.sort==="end" ? function(a,b){ return ((a.o&&a.o.left!=null)?a.o.left:999)-((b.o&&b.o.left!=null)?b.o.left:999); }
      : D.sort==="q" ? function(a,b){ return b.need-a.need || b.q-a.q; }
      : function(a,b){ return b.pot-a.pot || b.need-a.need; });
    return rows;
  }
  function counts(){
    var c={ all:0, E:0, R:0, N:0 }; scopeRows(D.g).forEach(function(o){ c.all++; c[segRow(o)]++; }); return c;
  }
  function rowHtml(r){
    var o=r.o, p=r.q?r.mq/r.q:0, u=uG(D.g), oth=o?topOther(o.brands):"", left=o&&o.left!=null?o.left:null;
    var meta=[sel<0?NEW[r.ni][0]:"", o&&o.end?"HĐ đến "+mEnd(o.end):"", o&&o.holder&&!isMo(o) ? "Hãng đang cung cấp: "+o.holder : ""].filter(Boolean).join(" · ");
    return '<button class="v43r" type="button" data-v43h="'+r.ni+'|'+esc(r.name)+'"><div class="w"><div class="nm">'+esc(short(r.name))+(o?' '+stars(o.star,11):'')+'</div>'+
      '<div class="mt">'+esc(meta)+(left!=null && left<=3 ? ' <span class="v43pl w">'+(left<0?'đã hết':'sắp hết')+'</span>' : '')+'</div>'+(o?tagsHtml(r.ni, r.name, [o]):'')+
      (r.q ? '<span class="ms"><i style="width:'+(p*100).toFixed(1)+'%"></i></span><div class="mt">'+(r.mq ? '<b class="mn">MANI '+Math.round(p*100)+'%</b>' : '<b class="no">Chưa có MANI</b>')+(oth?' · '+esc(oth):'')+'</div>' : '')+
      '</div><div class="q">'+(r.pot?'<b>'+vnd(r.pot*USD_RATE)+'</b><small>/ năm</small>':'')+(vmOther(val2(o,partOf(o)))?'<small>'+vmOther(val2(o,partOf(o)))+'</small>':'')+(r.need?'<small>'+nfmt(Math.round(r.need))+' '+esc(u)+'/năm</small>':'')+'</div><span class="chev">›</span></button>';
  }
  function drill(){
    var t=document.getElementById("sh-t"), s=document.getElementById("sh-s"), g=D.g, place=sel>=0 ? NEW[sel][0] : (SCOPE.pic() ? "Địa bàn "+SCOPE.pic() : "Toàn quốc");
    t.innerHTML='<button class="sbk" type="button" data-v43x="1" title="Quay lại">‹</button>'+esc(g ? nmG(g) : 'Tất cả hàng hóa');
    s.textContent=place+" · "+periodLabel();
    load();
    var tt=totQty(g), tq=tt.q, tm=tt.mq;
    var c=counts(), rows=drillRows(), p=tq?tm/tq:0;
    var html='<div class="v43dh"><div class="big"><b>'+nfmt(Math.round(tq))+'</b><span>'+esc(uG(g))+' trúng thầu</span></div><div class="pp"><b>'+(tq?Math.round(p*100)+'%':'—')+'</b><span>thị phần MANI</span></div></div>'+
      (tq ? '<span class="ms v43ms"><i style="width:'+(p*100).toFixed(1)+'%"></i></span><div class="v43lg"><span><i class="m"></i>MANI '+nfmt(Math.round(tm))+' '+esc(uG(g))+'</span><span><i></i>Hãng khác '+nfmt(Math.round(tq-tm))+'</span></div>' : '')+
      '<div class="v43seg v71seg" role="tablist">'+CATS.map(function(x){
        return '<button type="button" role="tab" data-v43tab="'+x[0]+'" class="'+(D.tab===x[0]?"on":"")+'" aria-selected="'+(D.tab===x[0])+'" title="'+esc(CATT[x[0]]||"Mọi bệnh viện có mua nhóm hàng này")+'"><em>'+c[x[0]]+'</em>'+x[1]+'</button>'; }).join("")+'</div>'+vmSeg()+
      '<div class="v43chips"><span class="v71so">Xếp theo</span>'+[["pot","Tiềm năng (giá trị / năm) ↓"],["q","Nhu cầu / năm ↓"],["sh","Thị phần MANI"],["end","Ngày hết hợp đồng"],["no","Chưa có MANI"]].map(function(x){ return '<button type="button" data-v43sort="'+x[0]+'" class="'+(D.sort===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>';
    if(!MK.d) html+='<div class="empty">'+(MK.busy?'Đang đọc dữ liệu thị trường thầu…':esc(MK.err||'Chưa có dữ liệu.'))+'</div>';
    else if(!rows.length) html+='<div class="empty">Không có bệnh viện nào ở mục này.</div>';
    else html+='<div class="v43list">'+rows.slice(0,D.n||60).map(rowHtml).join("")+'</div>'+(rows.length>(D.n||60)?'<button class="lnk v43more" type="button" data-v43more="1">Xem thêm '+(rows.length-(D.n||60))+' bệnh viện</button>':'');
    SB.innerHTML=html;
  }
  function openDrill(g, tab){ D={ g:g, tab:/^(all|E|R|N)$/.test(tab||"") ? tab : "all", sort:"pot", n:60, sel:sel }; if(MQ.matches) SHEET.to("full"); renderSide(); SB.scrollTop=0; }

  /* ═════ ② KHỐI TỈNH ═════ */
  function provBlock(){
    var I=idx(); if(!I) { load(); return ''; }
    var L=(I.byP[sel]||[]).filter(function(o){ return SCOPE.inProv(o.ni,"",o.name); }); if(!L.length) return '';
    var H={}; L.forEach(function(o){ var x=H[o.hk]=H[o.hk]||{ name:o.name, ni:o.ni, rows:[], st:"", star:0 }; x.rows.push(o); x.star=mx(x.star,o.star); });
    var order="ABMKCDE", hs=Object.keys(H).map(function(k){ var x=H[k]; x.st=x.rows.map(function(o){ return o.st; }).sort(function(a,b){ return order.indexOf(a)-order.indexOf(b); })[0]||""; return x; });
    /* v72: mỗi DÒNG HÀNG thuộc đúng 1 nhóm (như danh sách khi bấm vào ô) ⇒ số ở ô = số ở danh sách; 1 bệnh viện mua nhiều loại hàng có thể có mặt ở 2 nhóm với loại hàng khác nhau */
    var by=function(k){ return hs.map(function(x){ var r=x.rows.filter(function(o){ return segRow(o)===k; }); if(!r.length) return null; return { name:x.name, ni:x.ni, rows:r, star:r.reduce(function(a,o){ return mx(a,o.star); },0), pot:r.reduce(function(a,o){ return a+potOf(o); },0) }; }).filter(Boolean); }, cE=by("E"), cR=by("R"), cN=by("N");
    var rings=G.map(function(g){ var q=0, m=0; hospQty(g.k).forEach(function(x){ q+=x.q; m+=x.mq; }); return { g:g, q:q, m:m }; }).filter(function(x){ return x.q>0; });
    var grp=function(title, cls, list){ if(!list.length) return '';
      return '<div class="v43gh"><i class="'+cls+'"></i>'+title+' · '+list.length+' <small>xếp theo tiềm năng</small></div>'+list.sort(function(a,b){ return b.pot-a.pot || V43.rk(b.star)-V43.rk(a.star); }).slice(0,8).map(function(x){
        var gs=x.rows.map(function(o){ return nmG(o.g).split(" ")[0]+" "+nfmt(o.qAct||o.need||0); }).join(" · "), sh=x.rows.reduce(function(a,o){ return a+o.qMani; },0), tt=x.rows.reduce(function(a,o){ return a+o.qAct; },0);
        var end=x.rows.map(function(o){ return o.end; }).filter(Boolean).sort()[0];
        return '<button class="v43r" type="button" data-v43h="'+x.ni+'|'+esc(x.name)+'"><div class="w"><div class="nm">'+esc(short(x.name))+' '+stars(x.star,11)+'</div><div class="mt">'+esc(gs)+(end?' · HĐ đến '+mEnd(end):'')+'</div>'+tagsHtml(x.ni, x.name, x.rows)+'</div>'+
          '<div class="q">'+(x.pot?'<b>'+vnd(x.pot*USD_RATE)+'</b><small>/ năm</small>':'')+(function(){ var t2=x.rows.reduce(function(a,o){ var r=val2(o,partOf(o)); a.w+=r.w; a.m+=r.m; return a; },{w:0,m:0}), z=vmOther(t2); return z?'<small>'+z+'</small>':''; })()+(tt ? (sh ? '<span class="v43pl m">MANI '+pct(sh,tt)+'%</span>' : '<span class="v43pl o">Chưa có MANI</span>') : '')+'</div><span class="chev">›</span></button>'; }).join("")+(list.length>8?'<div class="cap">+ '+(list.length-8)+' bệnh viện khác</div>':'');
    };
    return '<div class="v43prov"><div class="v43tiles v71pt">'+[["E","MANI đang cung cấp",cE],["R","MANI đến kỳ thầu lại",cR],["N","Hãng khác đang cung cấp",cN]].map(function(t){ return '<button type="button" data-v43pt="'+t[0]+'" title="'+esc(CATT[t[0]])+'"><b>'+t[2].length+' <small>bệnh viện</small></b><span>'+t[1]+'</span><small>'+(function(v){ return v>0?vnd(v)+' / năm':'chưa có'; })(t[2].reduce(function(a,x){ return a+x.pot; },0)*USD_RATE)+'</small></button>'; }).join("")+'</div>'+
      (rings.length ? '<div class="v43rings">'+rings.map(function(x){ return '<button type="button" class="rg" data-v43g="'+x.g.k+'">'+COV.donut(x.m/x.q,1)+'<div><span>'+esc(x.g.n.replace(/ nhãn khoa$/,""))+'</span><b>MANI '+pct(x.m,x.q)+'%</b><small>'+nfmt(Math.round(x.m))+' / '+nfmt(Math.round(x.q))+' '+esc(x.g.u)+'</small></div></button>'; }).join("")+'</div>' : '')+
      grp("MANI đến kỳ thầu lại","b",cR)+grp("Hãng khác đang cung cấp","o",cN)+grp("MANI đang cung cấp","a",cE)+'</div>';
  }

  /* ═════ ③ KHỐI BỆNH VIỆN ═════ */
  function hospBlock(h){
    var L=facOf(h); load();
    var u=updOf(h.ni, h.name), r=rchOf(h.ni, h.name);
    if(!L.length && !u && !r) return '';
    var star=L.reduce(function(a,o){ return mx(a,o.star); },0), mani=L.some(function(o){ return o.st==="A" || o.qMani>0; });
    var end=L.map(function(o){ return o.end; }).filter(Boolean).sort()[0], left=L.map(function(o){ return o.left; }).filter(function(v){ return v!=null; }).sort(function(a,b){ return a-b; })[0];
    var chips=(L.length ? (mani ? '<span class="v43pl g">MANI đang cung cấp</span>' : '<span class="v43pl o">Chưa có MANI</span>') : '')+
      (end ? '<span class="v43pl '+(left!=null&&left<=3?'w':'gr')+'">HĐ '+(left!=null&&left<0?'đã hết ':'đến ')+mEnd(end)+(left!=null&&left>=0?' · còn '+left+' tháng':'')+'</span>' : '')+(star && !selH?'<span class="v43pl s">'+stars(star,12)+'</span>':'');   /* v47: sao tổng đã ở tiêu đề cơ sở */
    var html='<div class="v43h"><div class="v43chipsb">'+chips+'</div>';
    if(L.length){
      /* v47: "Đang cung cấp" — mỗi sản phẩm: ai đang trúng, bao nhiêu, thị phần hãng + sao tiềm năng của riêng sản phẩm đó */
      html+='<div class="v43sec">Đang cung cấp · hãng đang trúng thầu, thị phần theo số lượng</div>'+L.sort(function(a,b){ return G.indexOf(GKV[a.g])-G.indexOf(GKV[b.g]); }).map(function(o){
        var q=o.qAct||o.qLast||o.need||0;
        return '<div class="v43g"><div class="t">'+stars(o.star,11)+' <b>'+esc(nmG(o.g))+'</b>'+(q?' · '+nfmt(Math.round(q))+' '+esc(uG(o.g))+(o.qAct?'':' (gói gần nhất)'):'')+' <span class="v43pl gr">'+esc(ST_N[o.st]||o.st||"")+'</span></div>'+
          (brandBar(o.brands, uG(o.g), 1) || (o.holder ? '<div class="mt">Hãng đang cung cấp: <b>'+esc(o.holder)+'</b></div>' : ''))+
          '<div class="mt">'+[o.winner?'Nhà thầu trúng: '+esc(o.winner.slice(0,70)):'', o.up?'Đơn giá trúng bình quân '+nfmt(o.up)+' đ / '+esc(uG(o.g)):'', o.last?'Gói gần nhất '+mEnd(o.last)+(o.dur?' · '+o.dur+' tháng':''):'' ].filter(Boolean).join(' · ')+'</div>'+
          (o.st!=="A" && o.other ? '<div class="mt op">Cơ hội cho MANI: hãng khác đang cung cấp ≈ <b>'+nfmt(Math.round(o.other))+' '+esc(uG(o.g))+' / năm</b></div>' : '')+'</div>'; }).join("");
    }
    html+='<div class="v43sec">Tiếp cận của Sales'+(L[0]&&L[0].pic?' · '+esc(L[0].pic):'')+'</div>';
    var ok=!!u, rc=rchOk(r);
    html+='<div class="v43acc '+(ok&&rc?'ok':ok||rc?'mid':'no')+'"><div><b>'+(ok?'Đã cập nhật':'Chưa cập nhật')+'</b>'+(ok?' · '+esc(u.st)+(u.at?' · '+d2(u.at):''):' · chưa có giai đoạn, chưa có ước tính')+'</div>'+
      '<div>'+(r ? (rc?'Đã tiếp cận':'Chưa tiếp cận')+' · lượt gần nhất '+d2(r.d)+' ('+daysBetween(r.d,NOW)+' ngày trước'+(r.pic?' · '+esc(r.pic):'')+')' : 'Chưa tiếp cận, chưa có lượt gặp khách trong CRM')+'</div></div>'+
      '<div class="v43btns"><button class="btn" type="button" data-v43crm="'+esc(h.name)+'">Ghi lượt gặp khách</button><button class="btn pri" type="button" data-fu-new="'+esc(h.key)+'">Cập nhật thông tin</button></div></div>';
    return html;
  }

  /* ═════ ④ TRANG HOẠT ĐỘNG SALES ═════ */
  var P={ on:false, pic:null, n:8 };
  function picsAll(){ return TERR.map(function(t){ return t.pic; }); }
  function hospAgg(pic){
    var I=idx(); if(!I) return [];
    var H={};
    I.rows.forEach(function(o){ if(pic && o.pic!==SCOPE.ownOf(pic)) return; if(!pic && picsAll().indexOf(o.pic)<0) return;
      var k=o.ni+"|"+o.hk, x=H[k]=H[k]||{ ni:o.ni, name:o.name, pic:o.pic, star:0, rows:[], left:null, end:"" }; x.rows.push(o); x.star=mx(x.star,o.star);
      if(o.left!=null && (x.left==null || o.left<x.left)){ x.left=o.left; x.end=o.end; } });
    return Object.keys(H).map(function(k){ var x=H[k], u=updOf(x.ni,x.name), r=rchOf(x.ni,x.name); x.u=u; x.r=r; x.rc=rchOk(r); return x; });
  }
  function revOf(pic){ pic=SCOPE.ownOf(pic); if(!FA.loaded || !FA.loaded()){ if(DENT && FA.dLoad) FA.dLoad(); return null; } if(DENT) return FA.dX(pic, -1); return FA.pend(FA.split(FA.rows().filter(function(r){ return pic ? r.pic===pic : true; })), pic, -1); }
  function revHtml(x, small){
    if(!x) return '<div class="v43card"><div class="v43ct">Doanh số MMH '+esc(FA.fyLbl())+' · ước tính</div><div class="empty">'+(FU.tk()?'Đang đọc doanh số…':'Cần đăng nhập.')+'</div></div>';
    var o=FA.fl(x, SCOPE.ownOf(P.pic||""), -1), tot=o.ex+o.po||1;
    var KN=FA.KN, ks=Object.keys(KN).filter(function(k){ var y=x.k[k]; return y && (y.won||y.bid||y.exp||y.no); });
    return '<div class="v43card"><div class="v43ct">Doanh số MMH '+esc(FA.fyLbl())+' · ước tính</div>'+
      '<div class="v43rev">'+[["cf",o.cf],["nc",o.nc+o.nr+o.nf+o.nw],["pm",o.pn?Math.min(o.bid,o.pn.po+o.pn.nm+o.pn.dm):0],["bid",o.pn?Math.max(0,o.bid-o.pn.po-o.pn.nm-o.pn.dm):o.bid],["exp",o.exp],["no",o.no]].map(function(t){ return t[1]>0?'<i class="f-'+t[0]+'" style="flex:'+(t[1]/tot*100).toFixed(2)+'"></i>':''; }).join("")+'</div>'+
      '<div class="v75o">'+FA.fl3(o).map(function(q){ return '<div><div class="v71h"><span>'+q.n+MDI(({ E:"ex", P:"pd", N:"nt" })[q.k])+(q.h?'<small>'+nfmt(q.h)+' BV</small>':'')+'</span><b>'+(q.v?vnd(q.v):'—')+'</b></div>'+(q.r.length?'<div class="v75r">'+q.r.map(FA.fl3Row).join("")+'</div>':'')+(q.s?'<span class="v76s">'+q.s+'</span>':'')+'</div>'; }).join("")+'</div>'+
      (small ? '' : '<table class="rvt v43pt"><thead><tr><th>Sản phẩm</th><th class="r w">MANI đang cung cấp'+MDI("ex")+'</th><th class="r b">Đã ra hồ sơ'+MDI("pd")+'</th><th class="r e">Sales đã cập nhật'+MDI("sx")+'</th><th class="r">Sales chưa cập nhật'+MDI("su")+'</th></tr></thead><tbody>'+
        ks.map(function(k){ var y=x.k[k], c=function(v){ return v?vnd(v):'<span class="z">—</span>'; }; return '<tr><td>'+esc(KN[k][0])+'</td><td class="r">'+c(y.won)+'</td><td class="r">'+c(y.bid)+'</td><td class="r">'+c(y.exp)+'</td><td class="r">'+c(y.no)+'</td></tr>'; }).join("")+'</tbody></table>')+
      '</div>';
  }
  function mbar(a,b,cls){ return '<div class="v43mb"><span><i class="'+cls+'" style="width:'+pct(a,b)+'%"></i></span><b>'+a+'/'+b+'</b></div>'; }
  function priHtml(H){
    var lv=[5,6,4,3,2,1].map(function(n){ var L=H.filter(function(x){ return x.star===n; }); return { n:n, L:L, u:L.filter(function(x){ return x.u; }).length, r:L.filter(function(x){ return x.rc; }).length, no:L.filter(function(x){ return !x.u && !x.rc; }).length }; }).filter(function(x){ return x.L.length; });
    return '<div class="v43card"><div class="v43ct">Bệnh viện ưu tiên · mức độ tiếp cận<span>bấm số để xem bệnh viện</span></div>'+
      '<table class="v43tb"><thead><tr><th>Mức ưu tiên</th><th>Số BV</th><th>Đã cập nhật<small>có giai đoạn + ước tính</small></th><th>Đã tiếp cận<small>gặp khách ≤ '+REACH_D+' ngày</small></th><th>Chưa cập nhật<small>chưa tiếp cận</small></th></tr></thead><tbody>'+
      lv.map(function(x){ return '<tr><td>'+stars(x.n,14)+'<div class="mt">'+STAR_TXT[x.n]+'</div></td><td><button class="lnk" type="button" data-v43lv="'+x.n+'">'+x.L.length+'</button></td><td>'+mbar(x.u,x.L.length,"u")+'</td><td>'+mbar(x.r,x.L.length,"r")+'</td><td>'+(x.no?'<button class="v43pl rd" type="button" data-v43lv="'+x.n+'" data-v43no="1">'+x.no+' BV</button>':'<span class="v43pl g">0</span>')+'</td></tr>'; }).join("")+'</tbody></table></div>';
  }
  function weeks(pic, pri){
    var R=ACT.rows ? ACT.rows() : [], mon=PERX.monOf(NOW), W=[];
    for(var i=7;i>=0;i--){ var a=addD(mon,-7*i); W.push({ a:a, b:addD(a,6), p:0, o:0 }); }
    R.forEach(function(o){ if(!o.done || o.d>NOW || o.d<W[0].a) return; if(pic && o.pic!==pic) return;
      var w=W.filter(function(x){ return o.d>=x.a && o.d<=x.b; })[0]; if(!w) return; var a=o.a, k=a&&a.ni!=null ? (pri[a.ni+"|"+hkey(a.disp)] || (a.f && pri[a.ni+"|"+hkey(a.f.name)])) : 0; if(k) w.p++; else w.o++; });
    return W;
  }
  function weekHtml(W){
    var mx=Math.max.apply(null, W.map(function(w){ return w.p+w.o; }).concat([4])), tot=W.reduce(function(a,w){ return a+w.p+w.o; },0), tp=W.reduce(function(a,w){ return a+w.p; },0);
    return '<div class="v43card"><div class="v43ct">Lượt gặp khách · 8 tuần gần nhất</div><div class="v43wk"><div class="bars">'+W.map(function(w){
      return '<div class="c" title="'+esc(PERX.dm(w.a)+' – '+PERX.dm(w.b)+': '+(w.p+w.o)+' lượt gặp ('+w.p+' lượt ở bệnh viện gấp + sớm)')+'"><span><i class="o" style="height:'+(w.o/mx*100)+'%"></i><i class="p" style="height:'+(w.p/mx*100)+'%"></i></span><em>'+PERX.dm(w.a)+'</em></div>'; }).join("")+'</div>'+
      '<div class="sum"><b>'+(tot/8).toFixed(1).replace(".",MDC)+'</b><span>lượt / tuần</span><p><b class="mn">'+pct(tp,tot)+'%</b> lượt gặp ở bệnh viện gấp + sớm</p><div class="v43lg col"><span><i class="m"></i>Bệnh viện gấp + sớm</span><span><i></i>Khách khác</span></div></div></div></div>';
  }
  function attHtml(H, n){
    var L=H.filter(function(x){ return x.star>=4 && (!x.u || !x.rc); }).sort(function(a,b){ return V43.rk(b.star)-V43.rk(a.star) || ((a.left==null?99:a.left)-(b.left==null?99:b.left)); });
    if(!L.length) return '<div class="v43card"><div class="v43ct">Cần xử lý · bệnh viện gấp + sớm chưa cập nhật / chưa tiếp cận</div><div class="empty">Mọi bệnh viện gấp + sớm đều đã cập nhật và đã tiếp cận.</div></div>';
    return '<div class="v43card"><div class="v43ct">Cần xử lý · bệnh viện gấp + sớm chưa cập nhật / chưa tiếp cận<span>'+L.length+' BV</span></div><div class="v43list">'+L.slice(0,n).map(function(x){
      var why=[!x.u?'Chưa cập nhật':'', !x.r?'chưa tiếp cận':!x.rc?'lượt gặp gần nhất '+daysBetween(x.r.d,NOW)+' ngày trước':''].filter(Boolean).join(' · ');
      var st=x.rows.map(function(o){ return o.st; }), info=st.indexOf("M")>=0 ? "Đang mời thầu" : st.indexOf("B")>=0 ? "Đang dự thầu" : st.indexOf("K")>=0 ? "Có kế hoạch thầu mới" : x.end ? "Hợp đồng "+(x.rows.filter(function(o){ return o.end===x.end; })[0].holder||"")+" hết "+mEnd(x.end) : "";
      var meta=[NEW[x.ni][0], info.replace(/\s+/g," "), P.pic?"":x.pic].filter(Boolean).map(esc).join(" · ");
      return '<button class="v43r" type="button" data-v43h="'+x.ni+'|'+esc(x.name)+'"><div class="w"><div class="nm">'+esc(short(x.name))+' '+stars(x.star,11)+'</div><div class="mt">'+meta+' · <span class="rd">'+esc(why)+'</span></div></div><span class="chev">›</span></button>'; }).join("")+'</div>'+
      (L.length>n?'<button class="lnk v43more" type="button" data-v43att="1">Xem thêm '+(L.length-n)+' bệnh viện</button>':'')+'</div>';
  }
  function cmpHtml(){
    var rows=picsAll().map(function(p){ var H=hospAgg(p), hi=H.filter(function(x){ return x.star>=4; }), W=weeks(p, priMap(H)), tot=W.reduce(function(a,w){ return a+w.p+w.o; },0), tp=W.reduce(function(a,w){ return a+w.p; },0);
      return { p:p, t:TERR.filter(function(t){ return t.pic===p; })[0]||{}, hi:hi, u:hi.filter(function(x){ return x.u; }).length, r:hi.filter(function(x){ return x.rc; }).length, wk:tot/8, pr:pct(tp,tot), rev:revOf(p), n:H.length }; });
    return '<div class="v43card"><div class="v43ct">So sánh Sales · mức độ tiếp cận bệnh viện gấp + sớm<span>gấp + sớm = đang mời thầu / hợp đồng hết trong 6 tháng</span></div><div class="v43scroll"><table class="v43tb cmp"><thead><tr><th>Sales · địa bàn</th><th>Bệnh viện gấp + sớm</th><th>Đã cập nhật</th><th>Đã tiếp cận</th><th>Lượt gặp / tuần</th><th>% ở bệnh viện gấp + sớm</th><th>Doanh số: chắc chắn · đang dự thầu · kỳ vọng · chưa cập nhật</th></tr></thead><tbody>'+
      rows.map(function(x){ var v=x.rev, t=v?(v.won+v.bid+v.exp+v.no)||1:1;
        return '<tr><td><button class="lnk" type="button" data-v43pic="'+esc(x.p)+'"><b>'+esc(x.p)+'</b></button><div class="mt">'+esc(x.t.lbl||"")+'</div></td><td><b>'+x.hi.length+'</b><div class="mt">/ '+x.n+' BV</div></td><td>'+mbar(x.u,x.hi.length,"u")+'</td><td>'+mbar(x.r,x.hi.length,"r")+'</td><td><b class="big">'+x.wk.toFixed(1).replace(".",MDC)+'</b></td><td><b class="big mn">'+x.pr+'%</b></td>'+
          '<td>'+(v?'<div class="v43rev sm">'+[["w",v.won],["b",v.bid],["e",v.exp],["n",v.no]].map(function(y){ return '<i class="'+y[0]+'" style="flex:'+(y[1]/t*100).toFixed(2)+'"></i>'; }).join("")+'</div><div class="mt">'+vnd(v.won)+' · '+vnd(v.bid)+' · '+vnd(v.exp)+' · <span>'+vnd(v.no)+' chưa cập nhật</span></div>':'<span class="mt">—</span>')+'</td></tr>'; }).join("")+'</tbody></table></div></div>';
  }
  function provHtml(H){
    var by={}; H.filter(function(x){ return x.star>=4; }).forEach(function(x){ var p=by[x.ni]=by[x.ni]||{ ni:x.ni, n:0, u:0, r:0, no:0 }; p.n++; if(x.u) p.u++; if(x.rc) p.r++; if(!x.u && !x.rc) p.no++; });
    var L=Object.keys(by).map(function(k){ return by[k]; }).sort(function(a,b){ return b.no-a.no || b.n-a.n; }); if(!L.length) return '';
    var cell=function(a,b,c){ return '<span class="v43hm '+(a>=b*0.7?c:'w')+'">'+a+'/'+b+'</span>'; };
    return '<div class="v43card"><div class="v43ct">'+(P.pic?esc(P.pic)+' · ':'')+'theo từng tỉnh<span>ô đỏ nhạt = còn bệnh viện gấp + sớm chưa cập nhật, chưa tiếp cận</span></div><table class="v43tb"><thead><tr><th>Tỉnh</th><th>Bệnh viện gấp + sớm</th><th>Đã cập nhật</th><th>Đã tiếp cận</th><th>Chưa cập nhật, chưa tiếp cận</th></tr></thead><tbody>'+
      L.map(function(p){ return '<tr><td><button class="lnk" type="button" data-v43prov="'+p.ni+'"><b>'+esc(NEW[p.ni][0])+'</b></button></td><td>'+p.n+'</td><td>'+cell(p.u,p.n,"g")+'</td><td>'+cell(p.r,p.n,"b")+'</td><td>'+(p.no?'<span class="v43hm rd">'+p.no+'</span>':'<span class="v43hm z">0</span>')+'</td></tr>'; }).join("")+'</tbody></table></div>';
  }
  function priMap(H){ var m={}; H.forEach(function(x){ if(x.star>=4) m[x.ni+"|"+hkey(x.name)]=1; }); return m; }
  function mgr(){ return !SCOPE.locked(); }
  function page(){
    var box=document.getElementById("v43p"); if(!box) return;
    var I=idx(), H=hospAgg(P.pic), W=weeks(P.pic, priMap(H)), mob=MQ.matches;
    var head='<div class="v43ph"><button class="ibtn" type="button" data-v43close="1" aria-label="Đóng">‹</button><b>'+(mob?'Việc của tôi':'Tổng hợp Sales')+'</b>'+
      (mgr() ? '<div class="seg v43pics">'+[["","Cả nhóm"]].concat(picsAll().map(function(p){ return [p,p]; })).map(function(x){ return '<button type="button" data-v43pic="'+esc(x[0])+'" class="'+((P.pic||"")===x[0]?"on":"")+'">'+esc(x[1])+'</button>'; }).join("")+'</div>' : '<span class="v43me">'+esc(P.pic||"")+'</span>')+'</div>';
    var body;
    if(!FU.tk()) body='<div class="empty">Cần đăng nhập email công ty.</div>';
    else if(!I) body='<div class="empty">'+(MK.busy?'Đang đọc dữ liệu thị trường thầu…':esc(MK.err||'Đang đọc dữ liệu…'))+'</div>';
    else body = mob
      ? revHtml(revOf(P.pic), true)+priMob(H)+topHtml(H)+attHtml(H, P.n)+weekHtml(W)+(!P.pic&&mgr()?cmpHtml():'')+provHtml(H)
      : '<div class="v43grid"><div>'+revHtml(revOf(P.pic))+priHtml(H)+topHtml(H)+'<div class="v43two">'+weekHtml(W)+attHtml(H, P.n)+'</div>'+(!P.pic&&mgr()?cmpHtml():'')+provHtml(H)+'</div></div>';
    box.innerHTML=head+'<div class="v43pb">'+body+(ACT.loaded&&!ACT.loaded()?'<div class="v43cap">Đang đọc lượt gặp khách từ CRM…</div>':'')+'</div>';
  }
  function priMob(H){
    var hi=H.filter(function(x){ return x.star>=4; }), u=hi.filter(function(x){ return x.u; }).length, r=hi.filter(function(x){ return x.rc; }).length, no=hi.filter(function(x){ return !x.u && !x.rc; }).length;
    return '<div class="v43card"><div class="v43ct">Bệnh viện gấp + sớm · '+hi.length+'</div><div class="v43tiles m"><button type="button" data-v43lv="45"><b class="g">'+u+'</b><span>đã cập nhật</span></button><button type="button" data-v43lv="45"><b class="b">'+r+'</b><span>đã tiếp cận ≤ '+REACH_D+' ngày</span></button><button type="button" class="rd" data-v43lv="45" data-v43no="1"><b>'+no+'</b><span>chưa cập nhật, chưa tiếp cận</span></button></div></div>';
  }
  /* v50 (04/12/2026, người dùng: "nhìn nhanh top khách 5 sao + số lượng thị trường" — bản v49 gộp dao + chỉ + 4–5 sao thành 1 giá trị ⇒ khó hiểu)
     Thẻ "Khách hàng tiềm năng lớn nhất": chọn 1 nhóm sản phẩm + 5 sao hoặc 4 sao (không gộp) ⇒ bệnh viện xếp theo SỐ LƯỢNG mua mỗi năm (cùng đơn vị),
     hãng đang dùng (tỷ lệ), hợp đồng hết, lần Sales gặp gần nhất (CRM). 1 câu tóm tắt: đã gặp bao nhiêu bệnh viện, chiếm bao nhiêu % số lượng. */
  function gOf(k){ if(typeof DENT!=="undefined" && DENT && typeof TOPS!=="undefined" && TOPS[k]) return [TOPS[k].name, TOPS[k].u]; var G=(COV.G5||[]).filter(function(x){ return x[0]===k; })[0]; return G ? [G[1].replace(/\s+nhãn khoa$/i,"").replace(/^Ghim da Manipler$/,"Ghim da"), G[2]] : [k, ""]; }
  function topRows(H, lv, g){
    var out=[];
    H.forEach(function(x){
      var R=x.rows.filter(function(o){ return o.g===g && o.star===+lv; }); if(!R.length) return;
      var q=0, br={}, end="", left=null;
      R.forEach(function(o){ q+=o.need||o.q12||o.qAct||0; (o.brands&&o.brands.length?o.brands:o.holder?[[o.holder,o.qAct||1]]:[]).forEach(function(b){ br[b[0]]=(br[b[0]]||0)+(+b[1]||0); });
        if(o.left!=null && (left==null || o.left<left)){ left=o.left; end=o.end; } });
      var bt=Object.keys(br).reduce(function(a,k){ return a+br[k]; },0), bs=Object.keys(br).sort(function(a,c){ return br[c]-br[a]; }).slice(0,2).map(function(k){ return [k, bt?Math.round(br[k]/bt*100):0]; });
      out.push({ x:x, q:q, br:bs, end:end, left:left, days:x.r ? daysBetween(x.r.d, NOW) : null });
    });
    return out.sort(function(a,c){ return c.q-a.q; });
  }
  function topHtml(H, full){
    var lv=P.top==="4"?"4":"5", cnt={};
    H.forEach(function(x){ x.rows.forEach(function(o){ if(o.star===+lv) (cnt[o.g]=cnt[o.g]||{})[x.ni+"|"+x.name]=1; }); });
    var gs=(COV.G5||[]).map(function(x){ return x[0]; }).concat(Object.keys(cnt)).filter(function(k,i,A){ return A.indexOf(k)===i && cnt[k]; });
    var g=gs.indexOf(P.tg)>=0 ? P.tg : gs.slice().sort(function(a,c){ return Object.keys(cnt[c]).length-Object.keys(cnt[a]).length; })[0];
    var star='<div class="seg v49seg">'+[["5","Mức Gấp"],["4","Mức Sớm"]].map(function(t){ return '<button type="button" data-v43top="'+t[0]+'" class="'+(lv===t[0]?"on":"")+'">'+t[1]+'</button>'; }).join("")+'</div>';
    var head='<div class="v43ct">'+(full?'<button class="lnk" type="button" data-v43back="1">‹ Quay lại</button>&nbsp;':'')+'Bệnh viện tiềm năng lớn nhất'+star+'</div>'+
      '<div class="v50sub">'+(lv==="5"?'Gấp = đang mời thầu, hợp đồng đã hết hoặc hết trong 3 tháng':'Sớm = hợp đồng hết trong 3–6 tháng')+'</div>';
    if(!g) return '<div class="v43card v49">'+head+'<div class="empty">Chưa có bệnh viện mức '+(lv==="5"?"gấp":"sớm")+' trong phạm vi đang xem.</div></div>';
    var tabs='<div class="v50tabs">'+gs.map(function(k){ return '<button type="button" data-v43tg="'+esc(k)+'" class="'+(k===g?"on":"")+'">'+esc(gOf(k)[0])+' <span>'+Object.keys(cnt[k]).length+'</span></button>'; }).join("")+'</div>';
    var L=topRows(H, lv, g), u=gOf(g)[1], fq=function(v){ return Math.round(v).toLocaleString(MLC); },
      tq=L.reduce(function(a,y){ return a+y.q; },0), met=L.filter(function(y){ return y.x.rc; }), mq=met.reduce(function(a,y){ return a+y.q; },0), n=full ? L.length : Math.min(L.length, 10);
    var sum='<p class="v50sum"><b>'+L.length+' bệnh viện</b> mua khoảng <b>'+fq(tq)+' '+esc(u)+' '+esc(gOf(g)[0].toLowerCase())+'</b> mỗi năm. '+
      'Sales đã gặp <b class="'+(mq>=tq*0.7?'g':'rd')+'">'+met.length+' bệnh viện</b> trong '+REACH_D+' ngày qua'+(tq?' · chiếm <b class="'+(mq>=tq*0.7?'g':'rd')+'">'+pct(mq,tq)+'%</b> số lượng.':'.')+'</p>';
    var rows=L.slice(0,n).map(function(y,i){ var x=y.x;
      var care=x.r ? '<span class="'+(x.rc?'g':'rd')+'">'+mEndD(x.r.d)+'</span><div class="mt">'+y.days+' ngày trước</div>' : '<span class="rd">Chưa gặp</span>';
      return '<tr data-v43h="'+x.ni+'|'+esc(x.name)+'" class="v49r"><td class="n">'+(i+1)+'</td><td><b>'+esc(short(x.name))+'</b><div class="mt">'+esc(NEW[x.ni][0])+(P.pic?'':' · '+esc(x.pic||''))+'</div></td>'+
        '<td class="r"><b>'+fq(y.q)+'</b> '+esc(u)+'</td>'+
        '<td>'+(y.br.length?y.br.map(function(b){ return '<span class="'+(/^mani$/i.test(b[0])?'v50m':'')+'">'+esc(b[0])+(b[1]?' '+b[1]+'%':'')+'</span>'; }).join(' · '):'<span class="z">—</span>')+'</td>'+
        '<td>'+(y.end?mEnd(y.end):'<span class="z">—</span>')+'</td><td>'+care+'</td></tr>'; }).join("");
    return '<div class="v43card v49">'+head+tabs+sum+'<div class="v43scroll"><table class="v43tb v49tb"><thead><tr><th>#</th><th>Bệnh viện</th><th class="r">Mua mỗi năm</th><th>Hãng đang cung cấp</th><th>Hợp đồng hết</th><th>Sales gặp gần nhất</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      (!full && L.length>n ? '<button class="lnk v43more" type="button" data-v43topall="1">Xem cả '+L.length+' bệnh viện</button>' : '')+'</div>';
  }
  function mEndD(iso){ var p=String(iso||"").split("-"); return p.length===3 ? p[2]+"/"+p[1] : iso; }
  function openPage(){
    P.on=true; if(P.pic==null) P.pic=SCOPE.pic()||(mgr()?"":(FU.auth()&&FU.auth().user&&FU.auth().user.pic)||"");
    var box=document.getElementById("v43p");
    if(!box){ box=document.createElement("div"); box.id="v43p"; box.className="v43p"; box.setAttribute("role","dialog"); box.setAttribute("aria-label","Tổng hợp Sales"); document.body.appendChild(box); }
    box.hidden=false; document.body.classList.add("v43on");
    load(); try{ FA.ensure(); }catch(_){} try{ ACT.ensure(); }catch(_){} try{ if(!FU._S.loaded) FU.load(); }catch(_){}
    page();
  }
  function closePage(){ P.on=false; var box=document.getElementById("v43p"); if(box) box.hidden=true; document.body.classList.remove("v43on"); }
  /* danh sách bệnh viện theo mức sao (bấm số trong bảng) — mở trong trang, gọn */
  function lvList(n, onlyNo){
    var H=hospAgg(P.pic).filter(function(x){ return (n==="45" ? x.star>=4 : x.star===+n) && (!onlyNo || (!x.u && !x.rc)); }).sort(function(a,b){ return (a.left==null?99:a.left)-(b.left==null?99:b.left); });
    var box=document.getElementById("v43p"); if(!box) return;
    box.querySelector(".v43pb").innerHTML='<div class="v43card"><div class="v43ct"><button class="lnk" type="button" data-v43back="1">‹ Quay lại</button>&nbsp;'+(n==="45"?'Bệnh viện gấp + sớm':stars(+n,14))+(onlyNo?' · chưa cập nhật, chưa tiếp cận':'')+'<span>'+H.length+' BV</span></div><div class="v43list">'+H.map(function(x){
      return '<button class="v43r" type="button" data-v43h="'+x.ni+'|'+esc(x.name)+'"><div class="w"><div class="nm">'+esc(short(x.name))+' '+stars(x.star,11)+'</div><div class="mt">'+esc(NEW[x.ni][0])+(x.end?' · HĐ đến '+mEnd(x.end):'')+' · '+(x.u?'Đã cập nhật':'<span class="rd">Chưa cập nhật</span>')+' · '+(x.rc?'Đã tiếp cận':'<span class="rd">Chưa tiếp cận</span>')+'</div></div><span class="chev">›</span></button>'; }).join("")+'</div></div>';
  }

  /* ═════ móc vào app ═════ */
  function repaint(){ if(P.on) page(); else if(typeof renderSide==="function" && (D || selH || sel>=0)) renderSide(); }
  var _rs=renderSide;
  renderSide=function(){
    if(D && D.sel!==sel) D=null;     /* WINMAP.select / bấm bản đồ đổi tỉnh ⇒ bỏ danh sách đang mở */
    if(D && !selH && F.view==="win" && !(typeof NEWS!=="undefined" && NEWS.on())) return drill();
    var r=_rs.apply(this, arguments);
    try{
      if(F.view==="win" && sel>=0 && !selH && TAB==="ov" && !(typeof NEWS!=="undefined" && NEWS.on())){ var b=provBlock(); if(b){ var tb=SB.querySelector(".stabs"); if(tb) tb.insertAdjacentHTML("afterend", b); else SB.insertAdjacentHTML("afterbegin", b); } }
    }catch(e){ console.warn("v43 prov", e); }
    return r;
  };
  var _rh=renderHosp;
  renderHosp=function(){
    var r=_rh.apply(this, arguments);
    try{ if(selH && !selH.acc){ var b=hospBlock(selH); if(b) SB.insertAdjacentHTML("afterbegin", b); } }catch(e){ console.warn("v43 hosp", e); }
    return r;
  };
  var _sp=selectProv;
  selectProv=function(i, how){ if(!D || !D.keep) D=null; else D.keep=false; return _sp.apply(this, arguments); };
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-v43g],[data-v43tab],[data-v43sort],[data-v43x],[data-v43h],[data-v43more],[data-v43pt],[data-v43crm],[data-v43close],[data-v43pic],[data-v43lv],[data-v43top],[data-v43tg],[data-v43topall],[data-v43back],[data-v43att],[data-v43prov],#v43-btn");
    if(!b) return;
    if(b.id==="v43-btn"){ openPage(); return; }
    e.preventDefault(); e.stopPropagation();
    var ds=b.dataset;
    if(ds.v43g){ if(P.on) closePage(); openDrill(ds.v43g); return; }
    if(ds.v43tab){ D.tab=ds.v43tab; D.n=60; drill(); return; }
    if(ds.v43sort){ D.sort=D.sort===ds.v43sort && ds.v43sort==="no" ? "pot" : ds.v43sort; drill(); return; }
    if(ds.v43more){ D.n=(D.n||60)+60; drill(); return; }
    if(ds.v43x){ D=null; renderSide(); return; }
    if(ds.v43pt){ openDrill((window.TMG && TMG.g5) || "", ds.v43pt); return; }
    if(ds.v43h){ var p=ds.v43h.indexOf("|"), ni=+ds.v43h.slice(0,p), nm=ds.v43h.slice(p+1); if(P.on) closePage(); selectHosp(hOf(ni, nm)); return; }
    if(ds.v43crm){ window.open("https://manimedicalhanoi.github.io/MMH-CRM/#wm=surgical", "_blank", "noopener"); return; }
    if(ds.v43close){ closePage(); return; }
    if(ds.v43pic!=null){ if(P.on){ P.pic=ds.v43pic; P.n=8; page(); } return; }
    if(ds.v43lv){ lvList(ds.v43lv, !!ds.v43no); return; }
    if(ds.v43top){ P.top=ds.v43top; var bx3=document.querySelector('#v43p .v49'); if(bx3){ bx3.outerHTML=topHtml(hospAgg(P.pic), !!bx3.querySelector('[data-v43back]')); } else page(); return; }
    if(ds.v43tg){ P.tg=ds.v43tg; var bx2=document.querySelector('#v43p .v49'); if(bx2){ var full=!!bx2.querySelector('[data-v43back]'); bx2.outerHTML=topHtml(hospAgg(P.pic), full); } return; }
    if(ds.v43topall){ var bx=document.querySelector('#v43p .v43pb'); if(bx){ bx.innerHTML=topHtml(hospAgg(P.pic), true); bx.scrollTop=0; } return; }
    if(ds.v43back){ page(); return; }
    if(ds.v43att){ P.n+=20; page(); return; }
    if(ds.v43prov){ closePage(); selectProv(+ds.v43prov); return; }
  }, true);
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && P.on){ closePage(); } });
  /* nút mở trang */
  (function(){
    var tools=document.getElementById("tools"); if(!tools || document.getElementById("v43-btn")) return;
    var bt=document.createElement("button"); bt.className="btn v43btn"; bt.id="v43-btn"; bt.type="button"; bt.title="Tổng hợp Sales: 4 nhóm doanh số, bệnh viện ưu tiên, mức độ tiếp cận";
    bt.innerHTML='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 13.5h11M4 11V7.5M7 11V4.5M10 11V8M13 11V6"/></svg><span>Tổng hợp Sales</span>';
    tools.insertBefore(bt, tools.firstChild.nextSibling);
    /* điện thoại: nút nằm ngay thanh trên (giống chuông Mới cập nhật), không giấu trong bảng Bộ lọc */
    function place(){ var top=document.getElementById("top"), fm=document.getElementById("f-more");
      if(MQ.matches){ if(bt.parentNode!==top && fm) top.insertBefore(bt, fm); }
      else if(bt.parentNode!==tools) tools.insertBefore(bt, tools.firstChild.nextSibling); }
    place(); if(MQ.addEventListener) MQ.addEventListener("change", function(){ setTimeout(place, 0); });
  })();
  return { partOf:partOf, potOf:potOf, vmSeg:vmSeg, vmN:vmN, val2:val2, vmOther:vmOther, vm:function(){ return VM.v; }, isMo:isMo, nmG:nmG, uG:uG, segRow:segRow, tagsHtml:tagsHtml, dkOf:dkOf, PRL:PRL, PRT:STAR_TXT, isFk:isFk, rk:rk, mx:mx, starH:function(h){ return facOf(h).reduce(function(a,o){ return mx(a,o.star||0); },0); }, stars:stars, open:openPage, close:closePage, drill:openDrill, load:load, idx:idx, facOf:facOf, hOf:hOf, updOf:updOf, rchOf:rchOf, D:function(){ return D; }, P:P, _MK:MK };
})();
if(window.WINMAP) WINMAP.v43=V43;
/* ═════════ v52 (05/12/2026) — THẺ TÓM TẮT BỆNH VIỆN TRÊN BẢN ĐỒ (người dùng: "không đẩy hết sang bên phải") ═════════
   Chọn 1 bệnh viện ⇒ máy tính: thẻ nổi góc dưới-trái bản đồ; điện thoại: đầu bảng trượt. Gồm:
   ① ảnh địa bàn Sales chụp gần nhất (CRM ▸ fuVisits `ph`); chưa có ảnh ⇒ ảnh bản đồ quanh cơ sở (OpenStreetMap / CARTO) hoặc hình tỉnh có ghim
   ② bảng dung lượng theo từng dòng SP: nhu cầu / năm · đang hiệu lực · MANI % · thị phần các hãng · HĐ đến (kho Bệnh viện × sản phẩm, V43.facOf)
   ③ lượt gặp khách (12 tháng, cả kỳ dữ liệu) + lần gặp gần nhất (ngày · PIC · loại việc · kết quả · phản hồi · bước tiếp theo) + tình trạng Sales cập nhật.
   Khối "Đang cung cấp / Tiếp cận của Sales" cũ (V43 .v43h) không còn ở bảng bên phải — chuyển vào thẻ này. HSUM.cap(h) = chữ dung lượng gọn cho các danh sách. */
var HSUM=(function(){
  var V=function(){ return (window.WINMAP && WINMAP.v43) || null; };
  var GN={}, GU={}, GS=DENT ? { dao:"Dụng cụ", chi:"Vật liệu" } : { dao:"Dao", chi:"Chỉ", ghim:"Ghim", kep:"Kìm vi phẫu", moc:"Móc mở vùng bè" };
  (COV.G5||[]).forEach(function(g){ GN[g[0]]=g[1]; GU[g[0]]=g[2]; });
  if(DENT) Object.keys(TOPS).forEach(function(k){ GN[k]=TOPS[k].name; GU[k]=TOPS[k].u||"SP"; });   /* nhóm Nha khoa: dụng cụ · vật liệu */
  var LSK="tm_hsum_min", min=false; try{ min=localStorage.getItem(LSK)==="1"; }catch(_){}
  var mc=document.querySelector(".mapcard"), box=document.createElement("div");
  box.className="hsum"; box.id="hsum"; box.hidden=true; box.setAttribute("aria-label","Tóm tắt bệnh viện"); mc.appendChild(box);
  var ST_N={ A:"MANI đang cung cấp", M:"Đang mời thầu", B:"Đang dự thầu", K:"Có kế hoạch thầu mới", C:"NPP trượt gói gần nhất", D:"NPP không tham dự gói gần nhất", E:"Hợp đồng đã hết, chưa ra hồ sơ" };
  function nf(v){ return Math.round(+v||0).toLocaleString(MLC); }
  function mEnd(iso){ var p=String(iso||"").split("-"); return p.length>=2 ? p[1]+"/"+p[0] : (iso||""); }
  function days(a){ return Math.round((new Date(NOW+"T00:00:00Z")-new Date(a+"T00:00:00Z"))/864e5); }
  function rows(h){ var v=V(); if(!v || !h) return []; try{ return v.facOf(h)||[]; }catch(_){ return []; } }
  function need(o){ return o.need||o.q12||o.qAct||0; }
  /* chữ dung lượng gọn: "Dao 4.040 · Chỉ 20" (nhu cầu / năm) */
  function cap(h){
    var L=rows(h).filter(function(o){ return need(o)>0; }); if(!L.length) return '';
    var by={}; L.forEach(function(o){ by[o.g]=(by[o.g]||0)+need(o); });
    var ks=Object.keys(by).sort(function(a,b){ return (COV.G5||[]).map(function(g){ return g[0]; }).indexOf(a)-(COV.G5||[]).map(function(g){ return g[0]; }).indexOf(b); });
    return ' <span class="capq" title="Dung lượng thị trường / năm: '+esc(ks.map(function(k){ return (GN[k]||k)+' '+nf(by[k])+' '+(GU[k]||''); }).join(" · "))+'">'+ks.slice(0,3).map(function(k){ return (GS[k]||GN[k]||k)+' <b>'+nf(by[k])+'</b>'; }).join(" · ")+(ks.length>3?' …':'')+'</span>';
  }
  /* ── dữ liệu lượt gặp: các khách CRM gắn với cơ sở ── */
  function accsOf(h){ if(!h) return []; if(h.acc) return [h.acc]; try{ return h.f ? (ACT.byFac(h.f)||[]) : []; }catch(_){ return []; } }
  function visits(h){
    var A=accsOf(h), o={ A:A, n12:0, nAll:0, last:null, ph:null, ll:null };
    if(!A.length || !ACT.loaded()) return o;
    var from12=new Date(Date.now()-365*864e5).toISOString().slice(0,10);
    (ACT.rows()||[]).forEach(function(r){ if(A.indexOf(r.a)<0 || !r.visit || !r.done || r.d>NOW) return; o.nAll++; if(r.d>=from12) o.n12++; });
    A.forEach(function(a){
      var v=a.lv && a.lv[0]; if(v && (!o.last || v[0]>o.last.d)) o.last={ d:v[0], pic:v[1], act:v[2], st:v[3], res:v[4], fb:v[5], next:v[6], acc:a };
      if(a.ph && a.ph[1] && a.ph[1].length && (!o.ph || a.ph[0]>o.ph.d)) o.ph={ d:a.ph[0], ids:a.ph[1] };
      if(!o.ll && a.ll && (a.src==="ghim"||a.src==="danhmuc"||a.src==="gps")) o.ll=a.ll;
    });
    return o;
  }
  /* ── ① ảnh ── */
  function thumb(id, w){ return "https://drive.google.com/thumbnail?id="+encodeURIComponent(id)+"&sz=w"+(w||640); }
  function dview(id){ return "https://drive.google.com/file/d/"+encodeURIComponent(id)+"/view"; }
  function tiles(ll, W, H){   /* bản đồ thật quanh toạ độ (lon, lat): ghép ô 256 px của CARTO Voyager (dữ liệu OpenStreetMap) */
    var z=15, n=256*Math.pow(2,z), lon=ll[0], lat=ll[1], s=Math.sin(lat*Math.PI/180);
    var X=(lon+180)/360*n, Y=(0.5-Math.log((1+s)/(1-s))/(4*Math.PI))*n, x0=X-W/2, y0=Y-H/2, out="";
    for(var tx=Math.floor(x0/256); tx<=Math.floor((x0+W)/256); tx++) for(var ty=Math.floor(y0/256); ty<=Math.floor((y0+H)/256); ty++)
      out+='<img src="https://'+"abcd"[(tx+ty)&3]+'.basemaps.cartocdn.com/rastertiles/voyager/'+z+'/'+tx+'/'+ty+'.png" alt="" loading="lazy" style="left:'+Math.round(tx*256-x0)+'px;top:'+Math.round(ty*256-y0)+'px">';
    return out;
  }
  function provMini(h){   /* không có toạ độ ⇒ hình tỉnh + ghim vị trí ước tính */
    var P=PROV[h.ni]; if(!P) return '';
    var bb=P.info.bb, w=bb[2]-bb[0], hh=bb[3]-bb[1], pad=Math.max(w,hh)*0.08, xy=h.xy||P.info.c;
    return '<svg viewBox="'+(bb[0]-pad)+' '+(bb[1]-pad)+' '+(w+2*pad)+' '+(hh+2*pad)+'" preserveAspectRatio="xMidYMid meet"><path d="'+P.el.getAttribute("d")+'" fill="#E3E7ED" stroke="#B9C3D0" stroke-width="'+(Math.max(w,hh)/160)+'"/>'+
      '<circle cx="'+xy[0]+'" cy="'+xy[1]+'" r="'+(Math.max(w,hh)/28)+'" fill="#3A5CAA" stroke="#fff" stroke-width="'+(Math.max(w,hh)/90)+'"/></svg>';
  }
  function photo(h, vs, big){
    var W=big?320:208, H=big?190:156;
    if(vs.ph){ var p=vs.ph;
      return '<a class="hsph" href="'+dview(p.ids[0])+'" target="_blank" rel="noopener" title="Mở ảnh gốc"><img src="'+thumb(p.ids[0], big?760:520)+'" alt="Ảnh thăm bệnh viện '+d2(p.d)+'" referrerpolicy="no-referrer" loading="lazy">'+
        '<span class="cap">Ảnh Sales chụp · '+d2(p.d)+(p.ids.length>1?' · '+p.ids.length+' ảnh':'')+'</span></a>'; }
    var f=h.f||{}, ll=vs.ll||f.ll||null, gm="https://www.google.com/maps/search/?api=1&query="+encodeURIComponent(ll ? ll[1]+","+ll[0] : h.name+" "+NEW[h.ni][0]);
    if(ll) return '<a class="hsph map" href="'+gm+'" target="_blank" rel="noopener" title="Mở Google Maps" style="--w:'+W+'px;--h:'+H+'px"><span class="tl">'+tiles(ll, W, H)+'</span><i class="pin"></i>'+
      '<span class="cap">Chưa có ảnh Sales chụp · bản đồ</span><span class="attr">© OpenStreetMap · CARTO</span></a>';
    return '<a class="hsph mini" href="'+gm+'" target="_blank" rel="noopener" title="Mở Google Maps">'+provMini(h)+'<span class="cap">Chưa có ảnh · vị trí ước tính trong tỉnh</span></a>';
  }
  /* ── ② bảng dung lượng + thị phần ── */
  function share(br, u){
    var t=(br||[]).reduce(function(a,b){ return a+(+b[1]||0); },0); if(!t) return '';
    return '<div class="hsbar">'+br.slice(0,5).map(function(b,i){ var p=b[1]/t*100, m=/^mani$/i.test(b[0]);
      return '<i class="'+(m?'m':'o'+Math.min(i,3))+'" style="flex:'+b[1]+'" title="'+esc(b[0]+' · '+nf(b[1])+' '+u+' · '+Math.round(p)+'%')+'">'+(p>=16?esc(String(b[0]).slice(0,12))+' '+Math.round(p)+'%':'')+'</i>'; }).join("")+'</div>';
  }
  function table(L){
    var G=(COV.G5||[]).map(function(g){ return g[0]; });
    L=L.slice().sort(function(a,b){ return G.indexOf(a.g)-G.indexOf(b.g); });
    return '<table class="hstb"><thead><tr><th>Sản phẩm</th><th class="r" title="Nhu cầu ước tính mỗi năm">Nhu cầu / năm</th><th class="r" title="Cộng mọi gói còn hiệu lực (theo số lượng)">Đang hiệu lực</th><th class="r">MANI</th><th>HĐ đến</th></tr></thead><tbody>'+
      L.map(function(o){ var u=GU[o.g]||"SP", V0=V();
        /* v54 (người dùng: "thị phần phải xét MỌI gói đang hiệu lực, theo SL từng hãng"): ưu tiên tập gói còn hiệu lực (brA / qA), không có mới dùng gói gần nhất */
        var act=o.qA>0, q=act ? o.qA : (o.qAct||0), qm=act ? o.qAM : (o.qMani||0), mp=q?Math.round(qm/q*100):(qm?100:0);
        var br=act && o.brA.length ? o.brA : (o.brands&&o.brands.length)?o.brands:(o.holder?[[o.holder,q||1]]:[]);
        var lf=o.left, endC=lf!=null && lf<=3 ? 'w' : '', nd=need(o)||q;
        var shCap=act ? 'Thị phần '+(o.nA>1?o.nA+' gói':'gói')+' đang hiệu lực'+(o.aEst?' (gói chưa rõ ngày hết hạn được tính 12 tháng)':'') : 'Thị phần gói gần nhất';
        return '<tr class="g"><td><span class="nm">'+esc(GN[o.g]||o.g)+'</span>'+(V0?' '+V0.stars(o.star,10):'')+'<div class="s2">'+esc(ST_N[o.st]||o.st||"")+'</div></td>'+
          '<td class="r"><b>'+(nd?nf(nd):'—')+'</b> <small>'+esc(u)+'</small></td><td class="r" title="'+esc(shCap)+'">'+(q?nf(q)+(act&&o.aEst?'<sup>~</sup>':''):'—')+(act&&o.nA>1?'<div class="s2">'+o.nA+' gói</div>':'')+'</td>'+
          '<td class="r">'+(q||qm ? '<span class="mp'+(mp?'':' no')+'">'+mp+'%</span>' : '<span class="z">—</span>')+'</td>'+
          '<td class="'+endC+'">'+(o.end?mEnd(o.end)+(lf!=null?'<div class="s2">'+(lf<0?'đã hết':'còn '+lf+' tháng')+'</div>':''):o.aEnd?'<span title="ước tính">~'+mEnd(o.aEnd)+'</span>':'<span class="z">—</span>')+'</td></tr>'+
          '<tr class="b"><td colspan="5">'+(share(br, u)||'<span class="z">Chưa rõ hãng đang cung cấp</span>')+
            '<div class="mt"><span class="z">'+esc(shCap)+'</span>'+[o.winner?'nhà thầu trúng gói gần nhất: '+esc(String(o.winner).slice(0,60)):'', o.up?'giá trúng bình quân '+nf(o.up)+' đ':'', o.st!=="A"&&o.other?'<b class="op">cơ hội ≈ '+nf(o.other)+' '+esc(u)+' / năm</b>':''].filter(Boolean).map(function(x){ return ' · '+x; }).join('')+'</div></td></tr>'; }).join("")+'</tbody></table>';
  }
  /* v54 (người dùng: "1 địa bàn 5 sao với SP này nhưng 1 sao với SP khác ⇒ sao theo SP, ghi rõ Product type"): "Chỉ ★★★★★ 1.792 · Dao ★★ 4" */
  function prodH(h, o){
    o=o||{}; var L=rows(h).filter(function(x){ return x.star || need(x); }); if(!L.length) return '';
    var by={}; L.forEach(function(x){ var y=by[x.g]=by[x.g]||{ g:x.g, s:0, q:0 }; y.s=V43.mx(y.s, x.star||0); y.q+=need(x)||x.qA||0; });
    var ks=Object.keys(by).map(function(k){ return by[k]; }).sort(function(a,b){ return b.s-a.s || b.q-a.q; }), V0=V();
    return ' <span class="v54ps'+(o.big?' big':'')+'">'+ks.slice(0, o.n||3).map(function(y){ return '<span class="v54p" title="'+esc((GN[y.g]||y.g)+' · '+(V0&&V0.PRL[y.s]?V0.PRL[y.s]:"")+(y.q?' · nhu cầu '+nf(y.q)+' '+(GU[y.g]||'')+' / năm':''))+'"><b>'+esc(GS[y.g]||GN[y.g]||y.g)+'</b>'+(V0?V0.stars(y.s, o.big?11:9):'')+(o.noQ||!y.q?'':' '+nf(y.q))+'</span>'; }).join("")+(ks.length>(o.n||3)?'<span class="v54p z">+'+(ks.length-(o.n||3))+'</span>':'')+'</span>';
  }
  /* v54 (người dùng: đang xem 1 địa bàn ⇒ sổ ra các địa bàn khác cùng tỉnh có nhu cầu cao + sắp hết hạn, theo từng nhóm SP) */
  var NG=(function(){ try{ return localStorage.getItem("tm_near_g")||""; }catch(_){ return ""; } })(), NMIN=(function(){ try{ return localStorage.getItem("tm_near_min")==="1"; }catch(_){ return false; } })();
  function near(h, inCard){
    var v=V(), I=v && v.idx(); if(!I || !h || h.ni==null || h.ni<0) return '';
    var me=hkey(h.name), L=(I.byP[h.ni]||[]).filter(function(o){ return o.hk!==me && !sameName(o.name, h.name); });
    if(!L.length) return '';
    var cnt={}; L.forEach(function(o){ if(o.star>=4 || (o.left!=null && o.left<=6)) cnt[o.g]=(cnt[o.g]||0)+1; });
    var gs=(COV.G5||[]).map(function(g){ return g[0]; }).filter(function(k){ return L.some(function(o){ return o.g===k; }); });
    var g=gs.indexOf(NG)>=0 ? NG : gs.slice().sort(function(a,b){ return (cnt[b]||0)-(cnt[a]||0); })[0];
    var R=L.filter(function(o){ return o.g===g; }).sort(function(a,b){ return V43.rk(b.star)-V43.rk(a.star) || ((a.left!=null?a.left:99)-(b.left!=null?b.left:99)) || need(b)-need(a); }).slice(0, inCard?6:9);
    var u=GU[g]||"SP";
    var head='<div class="hnh"><b>Bệnh viện khác ở '+esc(NEW[h.ni][0])+'</b>'+(inCard?'':'<span class="sp"></span><button type="button" class="hsb" data-near="min" title="Thu gọn" aria-label="Thu gọn">–</button>')+'</div>'+
      '<div class="hnt">'+gs.map(function(k){ return '<button type="button" data-near-g="'+k+'" class="'+(k===g?"on":"")+'"'+(cnt[k]?' title="'+cnt[k]+' bệnh viện khác cần theo dõi ở mức Gấp / Sớm với '+esc((GN[k]||k).toLowerCase())+': đang mời thầu, có kế hoạch lựa chọn nhà thầu hoặc hợp đồng hết trong 6 tháng"':'')+'>'+esc(GS[k]||GN[k]||k)+(cnt[k]?' <span>'+cnt[k]+'</span>':'')+'</button>'; }).join("")+'</div>';
    return head+'<div class="hnl">'+R.map(function(o){ var lf=o.left;
      return '<button type="button" class="hnr" data-near-h="'+o.ni+'|'+esc(o.name)+'"><span class="n">'+esc(short(o.name))+'</span><span class="s">'+v.stars(o.star,9)+'</span>'+
        '<span class="q">'+(need(o)?nf(need(o))+' <small>'+esc(u)+'</small>':'—')+'</span><span class="e'+(lf!=null&&lf<=6?' w':'')+'">'+(o.end?(lf!=null&&lf<0?'hết ':'')+mEnd(o.end):'—')+'</span></button>'; }).join("")+'</div>'+
      '<div class="hnf">Mức ưu tiên, nhu cầu mỗi năm và hạn hợp đồng của '+esc((GN[g]||g).toLowerCase())+'. Số cạnh Dao / Chỉ… = số bệnh viện khác trong tỉnh cần theo dõi ở mức Gấp / Sớm (đang mời thầu, có kế hoạch lựa chọn nhà thầu, hợp đồng đã hết hoặc hết trong 6 tháng)</div>';
  }
  var nb=document.createElement("div"); nb.className="hnear"; nb.id="hnear"; nb.hidden=true; mc.appendChild(nb);
  function paintNear(h){
    if(!h || MQ.matches || box.hidden){ nb.hidden=true; return; }
    var x=near(h, false); if(!x){ nb.hidden=true; return; }
    nb.hidden=false; nb.classList.toggle("min", NMIN);
    nb.innerHTML = NMIN ? '<button type="button" class="hspill" data-near="max"><b>Bệnh viện khác ở '+esc(NEW[h.ni][0])+'</b><i>▾</i></button>' : x;
  }
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-near],[data-near-g],[data-near-h]"); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    if(b.dataset.near){ NMIN=b.dataset.near==="min"; try{ localStorage.setItem("tm_near_min", NMIN?"1":"0"); }catch(_){} paintNear(selH); return; }
    if(b.dataset.nearG){ NG=b.dataset.nearG; try{ localStorage.setItem("tm_near_g", NG); }catch(_){} if(MQ.matches) sync(); else paintNear(selH); return; }
    if(b.dataset.nearH){ var p=b.dataset.nearH.indexOf("|"), v=V(); if(v) selectHosp(v.hOf(+b.dataset.nearH.slice(0,p), b.dataset.nearH.slice(p+1))); }
  }, true);
  /* ── ③ lượt gặp ── */
  function visitHtml(h, hh, vs){
    var v=vs.last, V0=V(), u=V0 && hh ? V0.updOf(hh.ni, hh.name) : null;
    var head='<div class="hsvk"><div><b>'+vs.n12+'</b><span>lượt gặp khách trong 12 tháng</span></div><div><b>'+(v?d2(v.d):'—')+'</b><span>'+(v?'lần gặp gần nhất · '+days(v.d)+' ngày trước':'chưa có lượt gặp')+'</span></div>'+
      '<div><b class="'+(u?'g':'rd')+'">'+(u?'Đã cập nhật':'Chưa cập nhật')+'</b><span>'+(u?esc(u.st)+(u.at?' · '+d2(u.at):''):'giai đoạn / ước tính của Sales')+'</span></div></div>';
    var last='';
    if(v) last='<div class="hslv"><div class="m">'+d2(v.d)+' · '+esc(v.pic)+' · '+esc(MTR(v.act))+(v.st?' · '+esc(v.st):'')+(vs.A.length>1?' · '+esc(v.acc.disp):'')+'</div>'+
      (v.res?'<p>'+esc(v.res)+'</p>':'<p class="z">Chưa ghi kết quả</p>')+(v.fb?'<p class="s"><b>Phản hồi</b> '+esc(v.fb)+'</p>':'')+(v.next?'<p class="s"><b>Bước tiếp theo</b> '+esc(v.next)+'</p>':'')+'</div>';
    else if(!vs.A.length) last='<div class="hslv"><p class="z">Cơ sở chưa có trong danh sách khách hàng trên CRM.</p></div>';
    else if(!ACT.loaded()) last='<div class="hslv"><p class="z">Đang đọc lượt gặp khách từ CRM…</p></div>';
    return head+last;
  }
  function html(h, big){
    try{ if(FU.auth() && !ACT.loaded()) ACT.ensure(); }catch(_){}   /* lượt gặp CRM: chế độ Kết quả thầu chưa đọc fuVisits ⇒ đọc nền, xong tự vẽ lại */
    var hh=h.acc ? (h.acc.f ? hospOf(h.acc.f) : null) : h, L=rows(hh), vs=visits(h), V0=V();
    if(V0) V0.load();
    var st=L.reduce(function(a,o){ return V43.mx(a,o.star||0); },0);
    var tb=L.length ? table(L) : '<div class="z hsno">'+(V0 && V0._MK && V0._MK.d ? (DENT ? 'Chưa có dữ liệu thầu hàng nha khoa của cơ sở này trong kho thị trường.' : 'Chưa có dữ liệu thầu dao, chỉ khâu, ghim da, kìm vi phẫu, móc mở vùng bè của cơ sở này trong kho thị trường.') : 'Đang đọc dữ liệu thị trường thầu…')+'</div>';
    return '<div class="hshd"><b title="'+esc(h.name)+'">'+esc(h.name)+'</b>'+(hh?prodH(hh,{noQ:1,n:5}):'')+
        (big?'':'<span class="sp"></span><button type="button" class="hsb" data-hsum="min" title="Thu gọn" aria-label="Thu gọn">–</button><button type="button" class="hsb" data-hsum="x" title="Đóng" aria-label="Đóng">×</button>')+'</div>'+
      '<div class="hsbd"><div class="hsl">'+photo(h, vs, big)+'</div><div class="hsr"><div class="hsc">Dung lượng thị trường · thị phần theo số lượng</div>'+tb+'</div></div>'+
      '<div class="hsc">Lượt gặp khách'+(L[0]&&L[0].pic?' · người phụ trách '+esc(L[0].pic):'')+'</div>'+visitHtml(h, hh, vs)+
      '<div class="hsbt"><button class="btn sm" type="button" data-hsum="crm">Ghi lượt gặp khách</button>'+(hh&&hh.f?'<button class="btn sm pri" type="button" data-hsum="upd">Cập nhật thông tin</button>':'')+'</div>'+
      (big && hh ? (function(){ var x=near(hh, true); return x ? '<div class="hnear in">'+x+'</div>' : ''; })() : '');   /* điện thoại: địa bàn khác cùng tỉnh nằm cuối thẻ */
  }
  /* ── v53: giá trị dung lượng / năm (VND) = nhu cầu × giá trúng TB (thiếu giá ⇒ giá TB của nhóm SP trong kho) — để xếp hạng / cộng nhiều nhóm SP ── */
  var UPG={ v:null, m:{} };
  function upOf(g){
    var I=V() && V().idx(); if(!I) return 0;
    if(UPG.v!==I){ var a={}; I.rows.forEach(function(o){ if(o.up>0) (a[o.g]=a[o.g]||[]).push(o.up); });
      UPG={ v:I, m:{} }; Object.keys(a).forEach(function(k){ var L=a[k].sort(function(x,y){ return x-y; }); UPG.m[k]=L[Math.floor(L.length/2)]; }); }
    return UPG.m[g]||0;
  }
  function rowV(o){ return need(o)*(o.up||upOf(o.g)); }
  function capV(h){ return rows(h).reduce(function(a,o){ return a+rowV(o); },0); }
  /* ── v53: link hồ sơ đã tải vào "Lịch sử trúng thầu" (nối theo số TBMT với dữ liệu muasamcong của cơ sở) ── */
  var SECL={ kh:"KHLCNT", tbmt:"HSMT", tb:"HSMT", mo:"Biên bản", kq:"Kết quả" };
  function docIx(h){
    var d=(MSCX._C||{})[h.key], m={}; if(!d || !d.ok) return m;
    var add=function(no, f, pgU){ var b=tbNorm(no); if(!b) return; var L=m[b]=m[b]||{ f:[], pg:"" }; if(f && f.u && !L.f.some(function(x){ return x.u===f.u; })) L.f.push(f); if(pgU && !L.pg) L.pg=pgU; };
    (d.docs||[]).forEach(function(r){ (r.f||[]).forEach(function(f){ add(r.no, { n:f.d||f.n, u:f.u, s:f.s }); }); });
    (d.pipe||[]).forEach(function(e){ (e.docs||[]).forEach(function(f){ add(e.b, f); }); var pg=e.pg||{}; add(e.b, null, pg.kqdt||pg.tbmt||pg.khmt||""); });
    return m;
  }
  function hist(h){
    if(!h || selH!==h) return; var m=docIx(h);
    SB.querySelectorAll(".hist .ev[data-tb]").forEach(function(ev){
      if(ev.querySelector(".v52q")) return; var L=m[ev.dataset.tb]; if(!L) return;
      var lk=L.f.slice(0,4).map(function(f){ var sec=SECL[f.s]||""; return '<a href="'+esc(f.u)+'" target="_blank" rel="noopener" title="'+esc(f.n)+'">'+esc(sec ? sec+' · '+String(f.n).replace(/^(IB|PL)\d+[-\d]*\s*-\s*/,"").slice(0,26) : String(f.n).slice(0,30))+'</a>'; });
      if(L.pg) lk.push('<a href="'+esc(L.pg)+'" target="_blank" rel="noopener">Trang gói ↗</a>');
      if(lk.length) ev.insertAdjacentHTML("beforeend", '<div class="v52q sm"><span>Hồ sơ</span>'+lk.join("")+'</div>');
    });
  }
  /* ── v53: chi tiết cơ sở chia tab (người dùng: bảng bên phải dài) — Gói thầu · Lịch sử trúng thầu · Sales & doanh số · Thông tin ── */
  var DT=(function(){ try{ return sessionStorage.getItem("tm_dtab")||"tt"; }catch(_){ return "tt"; } })();
  var DTL=[["tt","Tiến trình"],["goi","Gói thầu"],["ls","Lịch sử trúng thầu"],["sales","Sales & doanh số"],["info","Thông tin"]];
  var DTK=null;
  function tabs(){
    if(SB.querySelector(".v53tabs") || !SB.querySelector("#mscx")) return;
    if(selH && DTK!==selH.key){ DTK=selH.key; if(!window.__dtabKeep) DT="tt"; }   /* v58 (người dùng): bấm 1 bệnh viện ⇒ luôn mở tab Tiến trình trước */
    var P={ tt:[], goi:[], ls:[], sales:[], info:[] }, st="goi", nls=0;
    [].slice.call(SB.children).forEach(function(n){
      if(n.classList.contains("hsum")) return;
      if(n.id==="v56tt"){ P.tt.push(n); return; }   /* v56: tab đầu "Tiến trình" — 8 bước theo dòng hàng */
      if(n.id==="mscx" || n.classList.contains("ribbon")) st="goi";
      else if(n.classList.contains("v47sec")){ nls++; st = nls===1 ? "ls" : "sales"; }
      else if(n.id==="crmx") st="sales";
      else if(n.tagName==="H3" && n.getAttribute("data-sec")==="info") st="info";
      P[st].push(n);
    });
    var bar=document.createElement("div"); bar.className="v53tabs"; bar.setAttribute("role","tablist");
    if(!P[DT].length) DT=P.tt.length?"tt":"goi";
    bar.innerHTML=DTL.filter(function(t){ return P[t[0]].length; }).map(function(t){ return '<button type="button" role="tab" data-dtab="'+t[0]+'" class="'+(t[0]===DT?"on":"")+'" aria-selected="'+(t[0]===DT)+'">'+t[1]+'</button>'; }).join("");
    var first=P.tt[0]||P.goi[0]||P.ls[0]||P.sales[0]||P.info[0]; if(!first) return;
    SB.insertBefore(bar, first);
    DTL.forEach(function(t){ if(!P[t[0]].length) return; var w=document.createElement("div"); w.className="v53pane"+(t[0]===DT?" on":""); w.dataset.dtab=t[0];
      SB.insertBefore(w, P[t[0]][0]); P[t[0]].forEach(function(n){ w.appendChild(n); }); });
  }
  document.addEventListener("click", function(e){
    var b=e.target.closest(".v53tabs [data-dtab]"); if(!b) return;
    DT=b.dataset.dtab; try{ sessionStorage.setItem("tm_dtab", DT); }catch(_){}
    SB.querySelectorAll(".v53tabs button").forEach(function(x){ x.classList.toggle("on", x.dataset.dtab===DT); x.setAttribute("aria-selected", x.dataset.dtab===DT); });
    SB.querySelectorAll(".v53pane").forEach(function(x){ x.classList.toggle("on", x.dataset.dtab===DT); });
    var bar=SB.querySelector(".v53tabs"); if(bar && SB.scrollTop>bar.offsetTop) SB.scrollTop=bar.offsetTop;
  });
  /* ── v53: thẻ che chấm bệnh viện ⇒ dịch bản đồ cho chấm nằm ở phần còn trống ── */
  var shifted=null;
  function shift(h){
    if(!h || !h.xy || MQ.matches || box.hidden || min) return;
    var r=svg.getBoundingClientRect(), c=box.getBoundingClientRect(); if(!r.width) return;
    var sc=Math.min(r.width/vb.w, r.height/vb.h), ox=(r.width-vb.w*sc)/2, oy=(r.height-vb.h*sc)/2;
    var sx=r.left+ox+(h.xy[0]-vb.x)*sc, sy=r.top+oy+(h.xy[1]-vb.y)*sc;
    if(!(sx>c.left-30 && sx<c.right+30 && sy>c.top-30 && sy<c.bottom+30)) return;
    var tx, ty;
    if(c.top-r.top>=150){ tx=r.left+r.width/2; ty=r.top+(c.top-r.top)/2; } else { tx=(c.right+r.right)/2; ty=r.top+r.height/2; }
    animateTo({ x:vb.x+(sx-tx)/sc, y:vb.y+(sy-ty)/sc, w:vb.w, h:vb.h }, 380);
  }
  var cur=null, hid=null;   /* hid = cơ sở người dùng bấm × (ẩn tới khi chọn cơ sở khác) */
  function sync(){
    var h=selH, news=typeof NEWS!=="undefined" && NEWS.on && NEWS.on();
    document.body.classList.toggle("hsum-on", false);
    if(!h || news){ box.hidden=true; cur=null; nb.hidden=true; return; }
    cur=h;
    var oldB=SB.querySelector(".v43h"); if(oldB) oldB.remove();
    if(!h.acc){ try{ tabs(); hist(h); }catch(err){ console.warn("v53 tabs", err); } }
    if(MQ.matches){   /* điện thoại: đầu bảng trượt */
      box.hidden=true; nb.hidden=true;
      var x=SB.querySelector(".hsum.in"); if(x) x.remove();
      if(h.acc){ var lv=SB.querySelector(".lvc"); if(lv) lv.remove(); }
      var op58=(function(){ try{ return localStorage.getItem("tm_hsum_mob")==="1"; }catch(_){ return false; } })();
      SB.insertAdjacentHTML("afterbegin", '<details class="hsum in v58hs"'+(op58?' open':'')+'><summary><b>Tóm tắt bệnh viện</b><span>dung lượng · thị phần · lượt gặp</span></summary>'+html(h, true)+'</details>');
      var dd=SB.querySelector("details.v58hs"); if(dd) dd.addEventListener("toggle", function(){ try{ localStorage.setItem("tm_hsum_mob", dd.open?"1":"0"); }catch(_){} });
      return;
    }
    if(h.acc){ var lv2=SB.querySelector(".lvc"); if(lv2) lv2.remove(); }
    if(hid===h.key){ box.hidden=true; nb.hidden=true; return; }
    box.hidden=false; box.classList.toggle("min", min);
    document.body.classList.toggle("hsum-on", !min);
    box.innerHTML = min ? '<button type="button" class="hspill" data-hsum="max" title="Mở thẻ tóm tắt"><b>'+esc(h.name)+'</b><span>Dung lượng · thị phần · lượt gặp</span><i>▴</i></button>' : html(h, false);
    try{ paintNear(h.acc ? (h.acc.f ? hospOf(h.acc.f) : null) : h); }catch(err){ console.warn("v54 near", err); }
    if(shifted!==h.key){ shifted=h.key; setTimeout(function(){ if(selH===h) shift(h); }, 700); }   /* sau khi bản đồ phóng tới cơ sở (650 ms) */
  }
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-hsum]"); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    var k=b.dataset.hsum, h=cur;
    if(k==="min"||k==="max"){ min=k==="min"; try{ localStorage.setItem(LSK, min?"1":"0"); }catch(_){} sync(); return; }
    if(k==="x"){ if(h) hid=h.key; sync(); return; }
    if(k==="crm"){ window.open("https://manimedicalhanoi.github.io/MMH-CRM/#wm="+(DENT?"dental":"surgical"), "_blank", "noopener"); return; }
    if(k==="upd" && h){ var hh=h.acc ? (h.acc.f ? hospOf(h.acc.f) : null) : h; if(hh && hh.f) FU.open({f:hh.f}); return; }
  }, true);
  /* bọc renderSide (đã bọc bởi V43): mọi lần vẽ lại bảng bên ⇒ vẽ lại thẻ */
  var _rs=renderSide;
  renderSide=function(){ var r=_rs.apply(this, arguments); try{ if(cur!==selH) hid=null; sync(); }catch(err){ console.warn("v52 hsum", err); } return r; };
  if(MQ.addEventListener) MQ.addEventListener("change", function(){ if(selH) renderSide(); });
  return { cap:cap, prodH:prodH, near:near, capV:capV, rowV:rowV, sync:sync, html:html, visits:visits, hist:hist };
})();

/* ═════════ v53 (05/12/2026) — HOẠT ĐỘNG ▸ "TIỀM NĂNG & HOẠT ĐỘNG" (người dùng: "không có cách nào thấy tiềm năng các địa bàn khi xem tổng quan
   và hoạt động của Sales đang vào nhóm khách hàng nào — trên cùng 1 màn hình") ═════════
   Bản đồ: tỉnh tô theo DUNG LƯỢNG THỊ TRƯỜNG / năm (giá trị = nhu cầu × giá trúng TB, kho Bệnh viện × sản phẩm), số trên tỉnh = % dung lượng đã được Sales gặp trong kỳ.
   Bảng bên: ① 4 số chính ② lượt Sales theo nhóm khách hàng (sao tiềm năng 5 ⇒ 1 hoặc tình trạng thầu) — so tỉ trọng lượt với tỉ trọng dung lượng
   ③ tỉnh: dung lượng + phần đã tiếp cận, xếp theo phần chưa tiếp cận ④ (chọn tỉnh) bệnh viện lớn nhất + đã / chưa gặp.
   Lượt = ACT.rowsP() (đúng kỳ, loại lượt, PIC đang chọn ở thanh trên). Khách CRM không có trong kho thầu (tư nhân, NPP…) ⇒ nhóm "Ngoài kho thầu". */
var POT=(function(){
  var S0=ACT._S, GRP="star", PG="";
  try{ GRP=localStorage.getItem("tm_pot_grp")||"star"; PG=localStorage.getItem("tm_pot_pg")||""; }catch(_){}
  var STN={ A:"MANI đang cung cấp", M:"Đang mời thầu", B:"Đang dự thầu", K:"Có kế hoạch thầu mới", C:"NPP trượt gói gần nhất", D:"NPP không tham dự gói gần nhất", E:"Hợp đồng đã hết, chưa ra hồ sơ" }, ORD="MEKBCDA";
  function on(){ return F.view==="act" && !!S0.pot && ACT.loaded() && !!FU.auth(); }
  function V(){ return (window.WINMAP && WINMAP.v43) || null; }
  function pct(a,b){ return b ? Math.round(a/b*100) : 0; }
  var CK={ v:null, d:null };
  function data(){
    var v=V(), I=v && v.idx(); if(!I) { if(v) v.load(); return null; }
    var R=ACT.rowsP(), key=I.rows.length+"|"+R.length+"|"+(R[0]&&R[0].d)+"|"+(R.length&&R[R.length-1].d)+"|"+SCOPE.pic()+"|"+F.own+"|"+PG;
    if(CK.v===key && CK.I===I) return CK.d;
    var H={}, byNi={};
    I.rows.forEach(function(o){ if(!SCOPE.inProv(o.ni,"",o.name) || (PG && o.g!==PG)) return;   /* v54: chọn 1 sản phẩm ⇒ sao, dung lượng chỉ của SP đó */
      var k=o.ni+"|"+o.hk, x=H[k]=H[k]||{ k:k, ni:o.ni, name:o.name, star:0, T:0, st:"", rows:[], v:0, met:false, last:"" };
      x.rows.push(o); x.star=V43.mx(x.star,o.star||0); x.T+=HSUM.rowV(o);
      if(!x.st || ORD.indexOf(o.st)>=0 && ORD.indexOf(o.st)<ORD.indexOf(x.st)) x.st=o.st||x.st; });
    Object.keys(H).forEach(function(k){ var x=H[k]; (byNi[x.ni]=byNi[x.ni]||[]).push(x); });
    /* lượt ⇒ bệnh viện trong kho (tên cơ sở đã gắn, tên chuẩn, tên CRM; khớp gần đúng trong cùng tỉnh) */
    var out={ n:0, v:0, list:[] };
    function hOfAcc(a){
      if(a._pot!==undefined && a._potI===I) return a._pot;
      var r=null, names=[a.f&&a.f.name, a.disp, a.name].concat((a.f&&a.f.alias)||[]).filter(Boolean);
      for(var i=0;i<names.length && !r;i++) r=H[a.ni+"|"+hkey(names[i])]||null;
      if(!r) (byNi[a.ni]||[]).some(function(x){ if(names.some(function(n){ return sameName(x.name, n); })){ r=x; return true; } return false; });
      a._pot=r; a._potI=I; return r;
    }
    var vis=0;
    R.forEach(function(r){ var a=r.a; if(!a || a.ni==null || r.d>NOW) return; vis++;
      var x=hOfAcc(a);
      if(x){ x.v++; x.met=true; if(r.d>x.last) x.last=r.d; } else { out.v++; out.list.push(a); } });
    var all=Object.keys(H).map(function(k){ return H[k]; });
    var d={ H:all, byNi:byNi, out:out, vis:vis, T:all.reduce(function(a,x){ return a+x.T; },0) };
    d.Tm=all.reduce(function(a,x){ return a+(x.met?x.T:0); },0);
    d.prov=NEW.map(function(n,i){ var L=byNi[i]||[]; return { i:i, n:L.length, T:L.reduce(function(a,x){ return a+x.T; },0), Tm:L.reduce(function(a,x){ return a+(x.met?x.T:0); },0), m:L.filter(function(x){ return x.met; }).length, v:L.reduce(function(a,x){ return a+x.v; },0) }; });
    CK={ v:key, I:I, d:d };
    return d;
  }
  function scoped(d){ return sel>=0 ? (d.byNi[sel]||[]) : d.H; }
  /* ── màu bản đồ ── */
  function potCol(t){ return mix("#C98D1C", 0.18+0.72*t); }
  function covC(r){ return r>=0.6 ? "#1E7B4F" : r>=0.3 ? "#C77700" : "#B42318"; }
  function paint(){
    var d=data(); if(!d) return;
    var vals=d.prov.filter(function(p){ return p.T>0; }).map(function(p){ return p.T; }), mx=Math.max.apply(null, vals.concat([1])), mn=Math.min.apply(null, vals.concat([mx]));
    var lmin=Math.log(mn), lsp=Math.max(1e-9, Math.log(mx)-lmin);
    PROV.forEach(function(P,i){ if(!P) return; var p=d.prov[i]; P.el.setAttribute("fill", p.T>0 ? potCol(vals.length>1 ? (Math.log(p.T)-lmin)/lsp : 1) : "var(--land)"); });
    G.lbl.innerHTML=""; G.pulse.innerHTML="";
    var u=unitPx(), k=VB0.w/vb.w;
    PROV.forEach(function(P,i){ if(!P || !P.info.c) return; var p=d.prov[i], c=P.info.c; if(!(p.T>0)) return;
      if(sel>=0 && i!==sel && k>3) return;
      var r=p.Tm/p.T, lab=Math.round(r*100)+"%", rr=(lab.length>3?13.5:11.5)*u, g=el("g",{"class":"bdg"},G.lbl);
      el("circle",{cx:c[0],cy:c[1],r:rr.toFixed(2),stroke:covC(r)},g);
      var t=el("text",{x:c[0],y:(c[1]+3.4*u).toFixed(2),"font-size":((lab.length>3?9:10)*u).toFixed(2)},g); t.textContent=lab;
      if(k>1.7 || i===sel){ var n=el("text",{x:c[0],y:(c[1]+rr+14*u).toFixed(2),"class":"lbl","font-size":(12*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.lbl); n.textContent=NEW[i][0]; }
    });
  }
  function legend(){
    var ramp='<span class="ramp">'+[0.05,0.3,0.55,0.8,1].map(function(t){ return '<i style="background:'+potCol(t)+'"></i>'; }).join("")+'</span>';
    return '<div class="row">'+ramp+' Dung lượng thị trường / năm</div><div class="row"><svg width="16" height="16"><circle cx="8" cy="8" r="6.5" fill="#fff" stroke="#1E7B4F" stroke-width="2"/></svg> % dung lượng của bệnh viện Sales đã gặp trong kỳ</div>'+
      '<div class="row" style="color:var(--t3)">≥ 60% xanh · 30–60% cam · &lt; 30% đỏ</div>';
  }
  function tipP(i){
    var d=data(), p=d && d.prov[i]; if(!p) return '<b>'+esc(NEW[i][0])+'</b>';
    return '<b>'+esc(NEW[i][0])+'</b><br>'+(p.T ? 'Dung lượng thị trường / năm: <b>'+vnd(p.T)+'</b><br>Sales đã gặp: <b>'+pct(p.Tm,p.T)+'%</b> dung lượng · '+p.m+'/'+p.n+' bệnh viện<br>'+p.v+' lượt gặp trong kỳ' : '<span class="m">Chưa có dữ liệu thầu</span>')+'<div class="m">Bấm để xem bệnh viện</div>';
  }
  /* ── bảng bên ── */
  function groups(L, d){
    var G0 = GRP==="st" ? ORD.split("").map(function(c){ return { k:c, n:STN[c] }; }) : [5,6,4,3,2,1].map(function(n){ return { k:n, n:V43.PRL[n], s:n }; });
    var rows=G0.map(function(g){ var X=L.filter(function(x){ return GRP==="st" ? x.st===g.k : x.star===g.k; });
      return { g:g, n:X.length, T:X.reduce(function(a,x){ return a+x.T; },0), m:X.filter(function(x){ return x.met; }).length, Tm:X.reduce(function(a,x){ return a+(x.met?x.T:0); },0), v:X.reduce(function(a,x){ return a+x.v; },0) }; }).filter(function(r){ return r.n; });
    var oV=sel>=0 ? d.out.list.filter(function(a){ return a.ni===sel; }).length : d.out.v;
    return { rows:rows, oV:oV };
  }
  function side(){
    var t=document.getElementById("sh-t"), sub=document.getElementById("sh-s");
    t.textContent="Tiềm năng & hoạt động · "+(sel>=0 ? NEW[sel][0] : SCOPE.place());
    sub.textContent=ACT.perLabel()+" · "+(SCOPE.pic()||"cả nhóm")+" · lượt "+ACT.typeLabel()+" · dung lượng = nhu cầu mỗi năm × giá trúng thầu bình quân";
    var d=data(), bar=ACT._covBar ? ACT._covBar() : "";
    if(!d){ SB.innerHTML=bar+'<div class="empty">Đang đọc dữ liệu thị trường thầu…</div>'; return; }
    var L=scoped(d), T=L.reduce(function(a,x){ return a+x.T; },0), Tm=L.reduce(function(a,x){ return a+(x.met?x.T:0); },0), gp=groups(L, d);
    var vIn=gp.rows.reduce(function(a,r){ return a+r.v; },0), vAll=vIn+gp.oV;
    var hi=L.filter(function(x){ return x.star>=4; }), hiNo=hi.filter(function(x){ return !x.met; }), vHi=hi.reduce(function(a,x){ return a+x.v; },0), THi=hi.reduce(function(a,x){ return a+x.T; },0);
    var GS0=DENT ? { dao:"Dụng cụ", chi:"Vật liệu" } : { dao:"Dao", chi:"Chỉ khâu", ghim:"Ghim da", kep:"Kìm vi phẫu", moc:"Móc mở vùng bè" };
    var pgs=Object.keys(GS0).filter(function(k){ return V().idx().rows.some(function(o){ return o.g===k; }); });
    var html=bar+'<div class="v54pg"><span>Sản phẩm</span><button type="button" data-potp="" class="'+(!PG?"on":"")+'">Tất cả</button>'+pgs.map(function(k){ return '<button type="button" data-potp="'+k+'" class="'+(PG===k?"on":"")+'">'+GS0[k]+'</button>'; }).join("")+'</div>'+
      '<div class="kpis k4"><div class="kpi"><b>'+vnd(T)+'</b><span>Dung lượng thị trường / năm · '+L.length+' bệnh viện</span></div>'+
      '<div class="kpi '+(pct(Tm,T)>=60?'ok':'warn')+'"><b>'+pct(Tm,T)+'%</b><span>Dung lượng của bệnh viện Sales đã gặp trong kỳ</span></div>'+
      '<div class="kpi warn"><b>'+hiNo.length+'</b><span>Bệnh viện gấp + sớm chưa gặp trong kỳ</span></div>'+
      '<div class="kpi"><b>'+vAll+'</b><span>Lượt gặp trong kỳ · '+pct(vHi,vAll)+'% ở bệnh viện gấp + sớm</span></div></div>';
    if(vAll) html+='<p class="v53ins">Bệnh viện gấp + sớm chiếm <b>'+pct(THi,T)+'%</b> dung lượng, nhận <b class="'+(pct(vHi,vAll)>=pct(THi,T)*0.8?'g':'rd')+'">'+pct(vHi,vAll)+'%</b> lượt gặp'+(gp.oV?' · '+pct(gp.oV,vAll)+'% lượt gặp ở khách ngoài kho thầu (tư nhân, nhà phân phối…)':'')+'.</p>';
    /* ② theo nhóm khách hàng */
    var seg='<div class="seg v53seg"><button type="button" data-potg="star" class="'+(GRP!=="st"?"on":"")+'">Theo mức ưu tiên</button><button type="button" data-potg="st" class="'+(GRP==="st"?"on":"")+'">Theo tình trạng thầu</button></div>';
    var mxT=Math.max.apply(null, gp.rows.map(function(r){ return r.T/(T||1); }).concat(gp.rows.map(function(r){ return r.v/(vAll||1); })).concat([0.01]));
    var tb='<table class="v53mx"><thead><tr><th>'+(PG?'Nhóm khách':'Bệnh viện theo mức ưu tiên cao nhất')+'</th><th class="r">BV</th><th class="r">Đã gặp</th><th>Tỷ trọng dung lượng ⇄ lượt gặp</th><th class="r">Lượt gặp</th></tr></thead><tbody>'+
      gp.rows.map(function(r){ var a=r.T/(T||1), b=r.v/(vAll||1);
        return '<tr><td>'+(r.g.s ? V().stars(r.g.s,11) : esc(r.g.n))+'</td><td class="r">'+r.n+'</td><td class="r"><b class="'+(r.m/r.n>=0.6?'g':r.m/r.n>=0.3?'o':'rd')+'">'+r.m+'</b><small>/'+r.n+'</small></td>'+
          '<td><div class="v53b"><i class="t" style="width:'+(a/mxT*78).toFixed(1)+'%"></i><span>'+Math.round(a*100)+'%</span></div><div class="v53b"><i class="v" style="width:'+(b/mxT*78).toFixed(1)+'%"></i><span>'+Math.round(b*100)+'%</span></div></td><td class="r"><b>'+r.v+'</b></td></tr>'; }).join("")+
      (gp.oV?'<tr class="out"><td>Ngoài kho thầu</td><td class="r">—</td><td class="r">—</td><td><div class="v53b"><i class="t" style="width:0"></i><span>—</span></div><div class="v53b"><i class="v" style="width:'+(gp.oV/(vAll||1)/mxT*78).toFixed(1)+'%"></i><span>'+pct(gp.oV,vAll)+'%</span></div></td><td class="r"><b>'+gp.oV+'</b></td></tr>':'')+'</tbody></table>'+
      '<div class="v53lg"><span><i class="t"></i>Tỷ trọng dung lượng thị trường</span><span><i class="v"></i>Tỷ trọng lượt gặp của Sales trong kỳ</span></div>';
    html+='<div class="v53card"><div class="v53h">Sales gặp nhóm khách hàng nào'+seg+'</div>'+tb+'</div>';
    /* ③ theo tỉnh / ④ bệnh viện */
    if(sel<0){
      var P=d.prov.filter(function(p){ return p.T>0; }).sort(function(a,b){ return (b.T-b.Tm)-(a.T-a.Tm); }), mx=Math.max.apply(null, P.map(function(p){ return p.T; }).concat([1]));
      html+=sec("pot-prov","Tiềm năng theo tỉnh · xếp theo phần chưa tiếp cận",P.length+" tỉnh",'<div class="v53pl">'+P.slice(0,40).map(function(p){
        return '<div class="r click" data-p="'+p.i+'" role="button" tabindex="0"><span class="n">'+esc(NEW[p.i][0])+'</span><span class="bb" title="Dung lượng '+vnd(p.T)+' · đã gặp '+pct(p.Tm,p.T)+'%"><i style="width:'+(p.T/mx*100).toFixed(1)+'%"><b style="width:'+pct(p.Tm,p.T)+'%"></b></i></span><span class="v">'+vnd(p.T)+'</span><span class="c" style="color:'+covC(p.Tm/p.T)+'">'+pct(p.Tm,p.T)+'%</span></div>'; }).join("")+'</div>', true);
    }
    var top=L.slice().sort(function(a,b){ return b.T-a.T; }), un=top.filter(function(x){ return !x.met; });
    var hrow=function(x){ var h=V().hOf(x.ni, x.name);
      return '<div class="it" data-h="'+esc(h.key)+'" role="button" tabindex="0"><span class="a">'+esc(x.name)+HSUM.prodH(h)+'</span><span class="st '+(x.met?'ok':'bad')+'">'+(x.met?x.v+' lượt':'chưa gặp')+'</span>'+
        '<span class="b">'+(sel<0?esc(NEW[x.ni][0])+' · ':'')+esc(STN[x.st]||"")+' · dung lượng '+vnd(x.T)+' / năm'+(x.last?' · gặp gần nhất '+d2(x.last):'')+'</span></div>'; };
    html+=sec("pot-un","Bệnh viện lớn chưa gặp trong kỳ",un.length+" bệnh viện · xếp theo dung lượng", un.length?'<div class="exp">'+un.slice(0,sel>=0?60:15).map(hrow).join("")+'</div>':'<div class="empty">Mọi bệnh viện đều đã được gặp trong kỳ.</div>', true);
    if(sel>=0) html+=sec("pot-ok","Đã gặp trong kỳ",(top.length-un.length)+" BV",'<div class="exp">'+top.filter(function(x){ return x.met; }).map(hrow).join("")+'</div>', false);
    SB.innerHTML=html;
  }
  document.addEventListener("click", function(e){
    var p=e.target.closest("[data-pot],[data-potg],[data-potp],[data-srt]"), c=e.target.closest("#sb [data-cov]");
    if(c && !p){ S0.pot=false; try{ localStorage.setItem("tm_act_pot","0"); }catch(_){} return; }   /* để ACT xử lý tiếp data-cov */
    if(!p) return;
    e.preventDefault(); e.stopPropagation();
    if(p.dataset.pot){ S0.pot=true; S0.cov=""; try{ localStorage.setItem("tm_act_pot","1"); localStorage.setItem("tm_act_cov",""); }catch(_){} if(selH && !selH.acc){ selH=null; crumbSet(); } refresh(); return; }
    if(p.dataset.potp!=null){ PG=p.dataset.potp; try{ localStorage.setItem("tm_pot_pg",PG); }catch(_){} refresh(); return; }
    if(p.dataset.potg){ GRP=p.dataset.potg; try{ localStorage.setItem("tm_pot_grp",GRP); }catch(_){} renderSide(); return; }
    if(p.dataset.srt){ S0.srt=p.dataset.srt; try{ localStorage.setItem("tm_act_srt",S0.srt); }catch(_){} renderSide(); return; }
  }, true);
  /* bọc ACT (bảng bên, chú giải, chú thích tỉnh) + bản đồ */
  var _side=ACT.side, _lg=ACT.legend, _tp=ACT.tipP;
  ACT.side=function(){ if(on()) return side(); return _side.apply(this, arguments); };
  ACT.legend=function(){ return on() ? legend() : _lg.apply(this, arguments); };
  ACT.tipP=function(i){ return on() ? tipP(i) : _tp.apply(this, arguments); };
  var _pm=paintMap;
  paintMap=function(){ var r=_pm.apply(this, arguments); try{ var o=on(); document.body.classList.toggle("pot-on", o); if(o) paint(); }catch(err){ console.warn("v53 pot", err); } return r; };
  return { on:on, data:data, side:side };
})();
/* ═════════ v56 (05/12/2026) — TIẾN TRÌNH 8 BƯỚC THEO DÒNG HÀNG + TRANG XẾP HẠNG BỆNH VIỆN ═════════
   Người dùng: "mỗi bệnh viện có các gói thầu theo từng sản phẩm — trước 4 bước có hồ sơ (KHLCNT · HSMT · mở thầu · kết quả) là các bước Sales điền
   (giới thiệu · xây danh mục · báo giá) kèm doanh số kỳ vọng; sau kết quả là bước Duy trì (phản hồi sử dụng, nhu cầu thêm). Sales chỉ cập nhật bước trước và sau,
   4 bước hồ sơ hệ thống tự cập nhật. Gộp phần Sales nhập + thông tin địa bàn thành 1 trang; trang xếp hạng bệnh viện theo từng dòng hàng (sao, nhu cầu, hạn HĐ),
   tìm theo tỉnh, top toàn quốc, nút chuyển mức ưu tiên, đếm bao nhiêu BV đã có bước / kỳ vọng, kỳ vọng bao nhiêu dao, chỉ, ghim, hook, kìm — nhập ở đâu."
   ① Chi tiết bệnh viện ▸ tab đầu "Tiến trình": mỗi dòng hàng 1 thẻ — 8 bước (3 Sales · 4 hệ thống · Duy trì), bước hệ thống có biểu tượng dữ liệu
      (đã có · đang tải / đang đọc · cần máy Agent), dung lượng (sao, nhu cầu / năm, hạn HĐ, MANI %), kỳ vọng Sales (SL · giá trị), cảnh báo "có kết quả — Sales chưa cập nhật".
   ② Trang "Xếp hạng BV" (#v56r): theo dòng hàng · tỉnh (tìm nhanh) · mức sao · chỉ BV chưa cập nhật; thẻ số + kỳ vọng theo 5 dòng hàng; bảng xếp hạng.
   Nguồn: kho Bệnh viện × sản phẩm (V43, wMkFac) · Theo dõi thầu (FU, backend crm-surgical / crm-dental — bước 6 "Duy trì sau trúng thầu" từ 05/12/2026)
   · gói thầu muasamcong (MSCX ▸ wFac pipe). */
var P8=(function(){
  var STEPS=[["Giới thiệu sản phẩm","s"],["Xây dựng cấu hình","s"],["Gửi báo giá","s"],["Kế hoạch thầu","a"],["Mời thầu (HSMT)","a"],["Mở thầu","a"],["Kết quả","a"],["Duy trì sau trúng thầu","m"]];
  /* v57 (06/12/2026, người dùng): 3 giai đoạn, mỗi giai đoạn 1 màu — Tiếp cận & thuyết phục (Sales) · Chuyển đổi (4 bước, hệ thống tự cập nhật từ hồ sơ thầu) · Duy trì (Sales) */
  var PH=[{a:0,b:3,n:"Tiếp cận & thuyết phục",s:"Tiếp cận",w:"Sales",c:"e"},{a:3,b:7,n:"Chuyển đổi",s:"Chuyển đổi",w:"tự cập nhật",c:"v"},{a:7,b:8,n:"Duy trì",s:"Duy trì",w:"Sales",c:"m"}];
  function phOf(step){ return step<=0 ? -1 : step<=3 ? 0 : step<=7 ? 1 : 2; }
  var F2S={1:0,2:1,3:2,4:3,5:6,6:8,7:7,8:7,11:1,12:1,13:2,14:3,15:8};       /* bước Theo dõi thầu ⇒ bước 0–8 */
  var PAUSE={9:"Tạm dừng theo dõi",10:"Không tham dự",18:"Không thành công",19:"Dừng"};
  var MK2S={K:4,M:5,B:6,A:7,C:7,D:7,E:0};                                      /* nhóm khách hàng của kho thị trường ⇒ bước */
  var G2K={dao:"dao",chi:"chi",ghim:"ghim",kep:"forcep",moc:"hook"};
  function LN(){
    if(!DENT) return [["dao","Dao nhãn khoa","cái","dao","Dao"],["chi","Chỉ khâu nhãn khoa","sợi","chi","Chỉ"],["ghim","Ghim da Manipler","cái","ghim","Ghim"],["hook","Móc mở vùng bè","cái","moc","Hook"],["forcep","Kìm vi phẫu","cái","kep","Kìm vi phẫu"]]
      .map(function(x){ return {k:x[0], n:x[1], u:x[2], g:x[3], s:x[4]}; });
    var U={suture:"sợi", composite:"tuýp", bond:"lọ", bleach:"bộ"};
    return FU.KD().map(function(x){ return {k:x.k, n:x.n, u:U[x.k]||"cái", g:(GK[x.k]&&GK[x.k].top)||"dao", s:x.n}; });
  }
  function lnOf(k){ return LN().filter(function(x){ return x.k===k; })[0] || {k:k, n:k, u:"", g:"", s:k}; }
  function sysPic(p){ return /^hệ thống$/i.test(String(p||"").trim()); }
  function priceOf(code){ try{ return MSCX.priceOf(code); }catch(_){ return 0; } }
  function stars(n,sz){ return (V43&&V43.stars) ? V43.stars(n,sz) : ""; }
  function mEnd(iso){ var p=String(iso||"").split("-"); return p.length>=2 ? p[1]+"/"+p[0] : (iso||""); }
  function dm(iso){ var p=String(iso||"").slice(0,10).split("-"); return p.length===3 ? p[2]+"/"+p[1] : ""; }

  /* ── kỳ vọng + bước Sales theo cơ sở × dòng hàng (từ gói Theo dõi thầu) ── */
  function caseLine(c, k){
    var it=((c.last&&c.last.it)||[]).filter(function(x){ return (x.kind||"dao")===k; });
    /* v93: gói chỉ mới cập nhật tham dự (chưa nhập mã) ⇒ vẫn tính bước Sales 1–4; Không tham dự / Đang dự thầu hiện ở dòng "Tham dự" riêng (có thể là gói khác với gói đang chạy) */
    if(!it.length && !(c.stage>=1 && c.stage<=4 && (","+(c.last&&c.last.jk||"")+",").indexOf(","+k+",")>=0)) return null;
    var q=0, v=0; it.forEach(function(x){ q+=+x.qty||0; v+=(+x.qty||0)*priceOf(x.code); });
    /* lần cập nhật gần nhất của SALES (không tính dòng hệ thống tự ghi) */
    var sr=(c.revs||[c.last]).slice().reverse().filter(function(r){ return !sysPic(r.pic); })[0]||null;
    /* v59: bước Tiếp cận & thuyết phục cao nhất Sales THỰC SỰ đã ghi (giới thiệu · danh mục · báo giá) trong lịch sử — ghi thẳng "Đang dự thầu" không tính là đã làm 3 bước này */
    var ap=0; (c.revs||[c.last]).forEach(function(r){ var s0=F2S[r&&r.stage]; if(s0>=1 && s0<=3 && !sysPic(r.pic)) ap=Math.max(ap, s0); });
    return { c:c, stage:c.stage, q:q, v:v, codes:it.map(function(x){ return x.code; }), salesAt:sr?isoD(sr.at):"", at:isoD(c.at), ap:ap };
  }
  function bestCase(L){   /* gói đang mở trước, rồi mới nhất */
    return L.sort(function(a,b){ return ((FU.isOpen(b.stage)||b.stage===7)?1:0)-((FU.isOpen(a.stage)||a.stage===7)?1:0) || String(b.c.at).localeCompare(String(a.c.at)); })[0]||null;
  }
  var FIX=null;
  function fuIdx(){
    var v=(FU._S&&FU._S.ver)||0, n=(FU._OB&&FU._OB().length)||0, key=v+"|"+n+"|"+(FU._S&&FU._S.rows?FU._S.rows.length:0);
    if(FIX && FIX.k===key) return FIX.m;
    var m={};
    try{ if(FU.auth()) FU.cases().forEach(function(c){ if(!c.f || /^TEST/i.test(c.pic||"")) return;
      var ks={}; ((c.last&&c.last.it)||[]).forEach(function(x){ ks[x.kind||"dao"]=1; }); if(!Object.keys(ks).length) String((c.last&&c.last.jk)||"").split(",").forEach(function(x){ if(x) ks[x]=1; });
      Object.keys(ks).forEach(function(k){ var o=caseLine(c,k); if(!o) return; [c.f.name].concat(c.f.alias||[]).forEach(function(nm){ var kk=c.f.ni+"|"+hkey(nm)+"|"+k; (m[kk]=m[kk]||[]).push(o); }); }); }); }catch(err){ console.warn("v56 fu", err); }
    Object.keys(m).forEach(function(k){ m[k]=bestCase(m[k]); });
    FIX={k:key, m:m}; return m;
  }
  function fuOf(ni, name, k){ return fuIdx()[ni+"|"+hkey(name)+"|"+k] || null; }

  /* ── gói muasamcong của cơ sở theo dòng hàng (MSCX pipe) ── */
  function pipeOf(h){
    var d=(MSCX._C||{})[h.key]; if(!d || !d.ok) return {loaded:!!d, by:{}};
    var L=[]; try{ L=MSCX.entries(d, h); }catch(_){ L=(d.pipe||[]); }
    var cut=new Date(Date.now()-400*864e5).toISOString().slice(0,10), by={}, SO={kh:4, tb:5, mo:6, kq:7};
    L.forEach(function(e){
      var dt=String((e.kq&&e.kq.date)||(e.tb&&e.tb.date)||(e.kh&&e.kh.date)||e.date||""); if(dt && dt<cut) return;
      var ks={};
      (e.lines||[]).forEach(function(l){ var k=MSCX.gKey(l.g+" "+l.it); if(k) ks[k]=1; });
      (e.win||[]).forEach(function(w){ var k=MSCX.gKey(w.grp+" "+w.item); if(k) ks[k]=1; });
      (e.npp||[]).forEach(function(r){ var k=MSCX.gKey(r.lot); if(k) ks[k]=1; });
      if(e.open){ var k0=MSCX.gKey(e.open.grp+" "+e.open.ex); if(k0) ks[k0]=1; }
      (e.nf||[]).forEach(function(p){ p.items.forEach(function(it){ var k=MSCX.gKey([it.cat, GK[it.g]?GK[it.g].name:it.g, it.code].join(" ")); if(k) ks[k]=1; }); });
      if(e.fu) ((e.fu.last&&e.fu.last.it)||[]).forEach(function(x){ ks[x.kind||"dao"]=1; });
      var s=SO[e.stage]||0, fk={}, sd=String((e.kh&&e.kh.date)||(e.tb&&e.tb.date)||dt||"").slice(0,10);
      if(e.fu) ((e.fu.last&&e.fu.last.it)||[]).forEach(function(x){ fk[x.kind||"dao"]=1; });
      Object.keys(ks).forEach(function(k){ var x=by[k], mine=!!fk[k];   /* gói Sales đang theo dõi (cùng số TBMT) của dòng hàng này được ưu tiên */
        /* v69: gói MỚI hơn (chu kỳ thầu mới: TBMT / KH đăng sau kết quả gói cũ) được ưu tiên — trước đây gói cũ đã có kết quả luôn thắng gói mới đang mời thầu */
        var nw=0; if(x && (s<7)!==(x.s<7)){ var o0=s<7 ? sd : x.sd, k0=s<7 ? x.sd : sd; nw=(o0 && k0 && o0>=k0) ? (s<7?1:-1) : 0; }   /* gói đang chạy bắt đầu sau / cùng lúc gói đã có kết quả ⇒ chu kỳ mới */
        if(!x || (mine && !x.mine) || (mine===x.mine && (nw>0 || (nw===0 && (s>x.s || (s===x.s && dt>x.dt)))))) by[k]={ s:s, e:e, dt:dt, sd:sd, mine:mine }; });
    });
    return {loaded:true, by:by};
  }

  /* ── 1 dòng hàng của 1 cơ sở: bước hiện tại + dữ liệu từng bước ── */
  function lineState(h, ln, mk, pp){
    var fu=fuOf(h.ni, h.name, ln.k);
    if(!fu && h.f && h.f.alias) (h.f.alias||[]).some(function(a){ fu=fuOf(h.ni, a, ln.k); return !!fu; });
    var p=pp.by[ln.k]||null, sStep=fu && F2S[fu.stage]!=null ? F2S[fu.stage] : 0, pause=fu && PAUSE[fu.stage] ? PAUSE[fu.stage] : "";
    /* chu kỳ mới: Sales đang ở bước 1–3 và bắt đầu SAU kết quả gói trước ⇒ bước hiện tại theo Sales, gói cũ chỉ ghi tham khảo */
    var first=fu ? String(fu.salesAt||fu.at||"").slice(0,10) : "", prev=null;   /* lần Sales cập nhật bước 1–3 gần nhất sau kết quả gói trước */
    if(fu && sStep>=1 && sStep<=3){
      if(p && p.s===7 && String((p.e.kq&&p.e.kq.date)||p.dt||"").slice(0,10)<=first){ prev=p; p=null; }
      if(mk && /^[ACDE]$/.test(mk.st)) mk=Object.assign({}, mk, { st:"_" });
    }
    var aStep=p ? p.s : 0, mStep=mk && MK2S[mk.st]!=null ? MK2S[mk.st] : 0;
    var step=Math.max(sStep, aStep, mStep);
    if(fu && (fu.stage===6 || fu.stage===15)) step=8;
    /* trúng / trượt theo ĐÚNG dòng hàng này (gói có nhiều loại SP: chỉ tính mặt hàng cùng loại) */
    var e=p&&p.e, kk=function(t){ return MSCX.gKey(t)===ln.k; };
    var pWin=e && ((e.win||[]).some(function(w){ return w.mani===1 && kk(w.grp+" "+w.item); }) || (e.nf||[]).some(function(x){ return x.res==="Win" && x.items.some(function(it){ return it.result==="Win" && kk([it.cat, GK[it.g]?GK[it.g].vi:it.g, it.code].join(" ")); }); })
      || (e.npp||[]).some(function(r){ return /^w|trúng/i.test(r.res) && !/không/i.test(r.res) && kk(r.lot); }));
    var pLost=e && ((e.nf||[]).some(function(x){ return x.res==="Fail"; }) || (e.npp||[]).some(function(r){ return /^f|trượt|không/i.test(r.res) && kk(r.lot); }));
    var won=(fu && (fu.stage===7||fu.stage===6||fu.stage===15)) || (mk && mk.st==="A" && mk.qMani>0) || !!pWin;
    /* v60 (10/12/2026, người dùng — Sở Y tế Quảng Ngãi IB2600565515: 3 dòng dao nằm trong phần Thủy tinh thể, nhà thầu duy nhất không đạt kỹ thuật):
       gói có kết quả, có phần (lô) KHÔNG nhà thầu nào trúng (wPipe ▸ lots[].w = 0) và không có hàng cùng dòng này trúng ⇒ "trượt cả lô, không nhà thầu nào trúng — chờ thầu lại, tiếp tục theo dõi" */
    var nowin=null;
    if(e && p.s===7 && e.b && !won){
      var B=MSCX.BID&&MSCX.BID[e.b]; if(!B && MSCX.needBids) try{ MSCX.needBids([e]); }catch(_){}
      var hasW=(e.win||[]).some(function(w){ return kk(w.grp+" "+w.item); });
      var NW=B&&B.lots ? Object.keys(B.lots).map(function(k){ var l=B.lots[k]; return l && l.w===0 ? {lot:k, nm:l.nm||"", n:l.n||0, why:l.why||""} : null; }).filter(Boolean) : [];
      if(NW.length && !hasW) nowin=NW;
    }
    var lost=!won && ((fu && fu.stage===8) || (mk && (mk.st==="C"||mk.st==="D")) || !!pLost);
    /* có kết quả mà Sales chưa cập nhật sau đó (kết quả mới nhất: hồ sơ muasamcong hoặc hệ thống ghi vào Theo dõi thầu) */
    var r1=p && p.s===7 ? String((e.kq&&e.kq.date)||p.dt||"").slice(0,10) : "", r2=fu && (fu.stage===7||fu.stage===8) ? String(fu.at||"").slice(0,10) : "";
    var resAt=r1>r2 ? r1 : r2;
    var stale=step===7 && resAt && (!fu || !fu.salesAt || fu.salesAt<resAt);
    var ap=Math.max(fu&&fu.ap||0, sStep<=3?sStep:0);
    if(nowin) lost=true;
    return { ln:ln, mk:mk, fu:fu, p:p, prev:prev, sStep:sStep, ap:ap, step:step, pause:pause, won:won, lost:lost, nowin:nowin, stale:!!stale, resAt:resAt,
      exp:fu && (FU.isOpen(fu.stage)||fu.stage===6) ? { q:fu.q, v:fu.v } : null };
  }
  function hospState(h){
    var mkL=[]; try{ mkL=V43.facOf(h)||[]; }catch(_){}
    var pp=pipeOf(h), out=[];
    LN().forEach(function(ln){
      var mk=mkL.filter(function(o){ return DENT ? o.dk===ln.k : o.g===ln.g; }).sort(function(a,b){ return V43.rk(b.star)-V43.rk(a.star); })[0]||null;
      var st=lineState(h, ln, mk, pp);
      st.any=!!(mk || st.fu || st.p);
      out.push(st);
    });
    return { L:out, pp:pp, mkL:mkL };
  }

  /* ── vẽ 1 thẻ dòng hàng ── */
  function stepIcon(st, i){
    if(i<3 || i===7) return "";
    var e=st.p&&st.p.e; if(!e || !MSCX.stIc) return "";
    var s=MSCX.stIc(e, i-3); return s[0]==="no" ? "" : MSCX.icH(s);
  }
  function nodeCls(st, i){
    var n=i+1;
    if(st.pause && n>st.step) return "x";
    if(!st.pause && !st.step && n===1) return "c nx";   /* v59b: chưa có bước nào ⇒ bước 1 sáng lên = "bắt đầu từ đây" */
    if(n<st.step) return (n<=3 && (st.ap!=null?st.ap:st.sStep)<n) ? "k" : "d";   /* v59: theo bước Sales đã ghi thật (ap) */   /* bước Sales chưa làm mà hồ sơ đã đi qua ⇒ "bỏ qua" (k) */
    if(n===st.step) return "c"+(n===7&&st.lost?" lost":n===7&&st.won?" won":""); return "";
  }
  /* v59 (07/12/2026, người dùng): ① bước Sales (Tiếp cận & thuyết phục) chưa điền mà hồ sơ đã đi qua ⇒ dấu "?" (không đánh dấu ✓ như đã làm);
     ② bước Chuyển đổi: mọi dữ liệu đang có ⇒ link thẳng tài liệu gốc (QĐ KHLCNT · HSMT / yêu cầu kỹ thuật · biên bản mở thầu · danh sách hàng hóa / nhà thầu…),
     bước đã tới mà chưa có file ⇒ biểu tượng đang tải (hoặc chờ máy Agent). */
  var DK=["kh","tb","mo","kq"];
  var DLB=[[/danh sách hàng hóa|hàng hoá/,"Hàng hóa trúng"],[/danh sách nhà thầu|nhà thầu tham dự/,"Danh sách nhà thầu"],[/biên bản mở/,"Biên bản mở thầu"],[/chương v\b|yêu cầu kỹ thuật|ycKt/i,"HSMT · yêu cầu kỹ thuật"],
    [/hồ sơ mời thầu|hsmt|e-hsmt/,"HSMT"],[/thông báo mời thầu|tbmt/,"Thông báo mời thầu"],[/kế hoạch|khlcnt/,"Quyết định kế hoạch thầu"],[/báo cáo đánh giá/,"Báo cáo đánh giá"],[/phê duyệt kết quả|quyết định|qđ/,"Quyết định kết quả"],[/kết quả|kqlcnt/,"Kết quả thầu"]];
  function dLabel(f){
    var n=String(f.n||"").toLowerCase(), u=String(f.u||""), lb="";
    DLB.some(function(x){ if(x[0].test(n)){ lb=x[1]; return true; } return false; });
    if(!lb) lb=String(f.n||"Tài liệu").replace(/^(IB|PL)\d+[-\d]*\s*-\s*/i,"").slice(0,18);
    var t=/spreadsheets/.test(u) ? "Sheet" : /\/document\//.test(u) ? "Doc" : /\.pdf\b/i.test(n) ? "PDF" : /\.xlsx?\b/i.test(n) ? "Excel" : /\.(rar|zip|7z)\b/i.test(n) ? "Tệp nén" : "";
    return { lb:lb, t:t, o:DLB.map(function(x){ return x[1]; }).indexOf(lb) };
  }
  var SPIN='<span class="v59sp" aria-hidden="true"></span>';
  /* gói của bước Chuyển đổi: gói muasamcong của dòng hàng (pipe) ⇒ gói gần nhất trong kho thị trường / số TBMT Sales ghi (tìm trong pipe, không giới hạn ngày) */
  function stepPkg(h, st){
    if(st.p && st.p.e) return { e:st.p.e, loaded:true };
    var no=(st.mk&&st.mk.lastB) || (st.fu&&st.fu.c&&st.fu.c.last&&st.fu.c.last.tbmt) || "", b=no?MSCX.bare(no):"";
    var d=(MSCX._C||{})[h.key];
    var e=b && d && d.pipe ? d.pipe.filter(function(x){ return x.b===b; })[0] : null;
    return { e:e||null, no:no, app:d&&d.app||"", loaded:!!(d&&d.ok), busy:MSCX.isBusy(h.key) && !(d&&d.ok), err:!!(d && !d.ok && d.code!=="AUTH" && !MSCX.isBusy(h.key)) };
  }
  /* ô hồ sơ của 1 bước Chuyển đổi (i = 3..6).
     v69 (17/12/2026, người dùng: "phần chuyển đổi cứ quay dữ liệu không hiểu thế nào; phải bấm vào xem được hồ sơ, thông tin từng giai đoạn đã tải về"):
     vòng quay CHỈ khi app đang đọc dữ liệu gói thầu; hết đọc mà chưa có file ⇒ ghi rõ tình trạng (chờ tải biên bản, chờ máy Agent, chưa thấy gói, lỗi đọc + Thử lại)
     và luôn kèm link trang gói muasamcong. Tên bước là nút ⇒ mở khung chi tiết của bước (tài liệu + thông tin đã đọc: KH, HSMT, nhà thầu, kết quả). */
  function docCell(h, st, i, reached, P){
    if(!reached) return "";
    var k=DK[i-3], e=P.e, out=[], ic=null;
    var L=e ? MSCX.docsOf(e, k).map(function(f){ var x=dLabel(f); x.f=f; return x; }).sort(function(a,b){ return (a.o<0?99:a.o)-(b.o<0?99:b.o); }) : [];
    var seen={}; L=L.filter(function(x){ var kk=x.lb+"|"+x.f.u; if(seen[kk]) return false; seen[kk]=1; return true; });
    L.slice(0,4).forEach(function(x){ out.push('<a class="v59a" href="'+esc(x.f.u)+'" target="_blank" rel="noopener" title="Mở '+esc(x.f.n)+'">'+esc(x.lb)+(x.t?'<i>'+esc(x.t)+'</i>':'')+'</a>'); });
    if(L.length>4) out.push('<span class="v59m" title="'+esc(L.slice(4).map(function(x){ return x.f.n; }).join("\n"))+'">+'+(L.length-4)+'</span>');
    var pg=e && (e.pg||{})[MSCX.PGK[k]], w="";
    if(!L.length){
      if(e){ ic=MSCX.stIc ? MSCX.stIc(e, i-3) : null;
        if(ic && ic[0]==="ok") out.push('<span class="v69t ok">'+MSCX.icH(ic)+esc(ic[1])+'</span>');
        else if(ic && ic[0]==="agent"){ w="agent"; out.push('<span class="v69t ag">'+MSCX.icH(ic)+'Chờ máy có Agent tải hồ sơ mời thầu</span>'); }
        else if(ic && ic[0]==="no") out.push('<span class="v69t">'+esc(i===6 ? "Đã ghi nhận kết quả (Theo dõi thầu / file của nhà phân phối), chưa tải hồ sơ kết quả" : i===5 ? "Đã qua mở thầu, chưa tải biên bản" : ic[1])+'</span>');
        else { w="wait"; out.push('<span class="v69t w">'+MSCX.icH(["wait", ic?ic[1]:""])+esc(ic?ic[1]:"Chưa có file gốc, đã đặt tải trên muasamcong")+'</span>'); } }
      else if(P.busy){ w="load"; out.push('<span class="v59w">'+SPIN+'đang đọc gói thầu…</span>'); }
      else if(P.err){ w="err"; if(i===st.step-1 || i===3) out.push('<span class="v69t er">Chưa đọc được dữ liệu gói thầu</span><button type="button" class="v69rt" data-p8retry="1">Thử lại</button>'); }
      else if(i===st.step-1) out.push('<span class="v69t">'+esc(P.no ? "Chưa tải được hồ sơ của gói "+P.no+"" : "Chưa thấy gói thầu của dòng hàng này trên muasamcong")+'</span>');
    }
    if(pg) out.push('<a class="v59a pg" href="'+esc(pg)+'" target="_blank" rel="noopener" title="Mở trang gói trên muasamcong">Trang gói ↗</a>');
    else if(!e && P.no && P.app && i===st.step-1) out.push('<a class="v59a pg" href="'+esc(P.app+"#g="+encodeURIComponent((i===6?"kqdt:":"tbmt:")+P.no))+'" target="_blank" rel="noopener" title="Mở gói '+esc(P.no)+' trong Theo dõi gói thầu">'+esc(P.no)+' ↗</a>');
    docCell.last={ n:L.length, w:w };
    return out.join("");
  }
  /* khung chi tiết 1 bước Chuyển đổi: thông tin đã đọc từ hồ sơ (MSCX) — chưa có gói muasamcong ⇒ thông tin kho thị trường / Theo dõi thầu */
  var PV={};
  function stepPane(h, st, i, P){
    var e=P.e, nm=STEPS[i][0], body="";
    if(e) body=MSCX.pane(e, i-3);
    if(!body){ var mk=st.mk||{}, r=[];
      if(i===4 && mk.open) r.push(['Đang mời thầu', mk.open]);
      if(i===5 && mk.pend) r.push(['NPP đang tham dự', tbNos(mk.pend)||'chưa có số TBMT']);
      if(mk.sig && i<=4) r.push(['Tin mới', String(mk.sig).split("\n")[0]]);
      if(mk.lastB) r.push(['Số gói', mk.lastB]);
      if(st.fu && st.fu.c && st.fu.c.last && st.fu.c.last.tbmt) r.push(['Sales ghi', st.fu.c.last.tbmt+(st.fu.c.last.pkg?' · '+st.fu.c.last.pkg:'')]);
      body=r.map(function(x){ return '<div class="v47r"><span class="k">'+esc(x[0])+'</span><div>'+esc(x[1])+'</div></div>'; }).join("")
        || '<div class="cap">'+(P.busy?'Đang đọc gói thầu của cơ sở trên muasamcong…':P.err?'Chưa đọc được dữ liệu gói thầu. Bấm Thử lại.':'Chưa có thông tin của bước này.')+'</div>';
    }
    var t=e ? (e.name||e.b) : "";
    return '<div class="v69pv"><div class="v69ph"><b>'+esc(nm)+'</b>'+(t?'<span class="cap">'+esc(String(t).slice(0,120))+(e.b?' · '+esc(e.b):'')+'</span>':'')+'</div>'+body+'</div>';
  }
  var DOCI='<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5h4l2 2v7H3z M7 1.5v2h2" fill="none" stroke="currentColor" stroke-width="1.1" stroke-linejoin="round"/></svg>';
  function stepper(st, h){
    var cp=st.pause ? -1 : st.step ? phOf(st.step) : 0, cur=st.step, tick='<svg viewBox="0 0 12 12"><path d="M2.6 6.2l2.2 2.2 4.6-4.8" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var P=h ? stepPkg(h, st) : {e:null}, strip=[];
    var html='<div class="v57sp v59on'+(cp<0?' np':'')+'">'+PH.map(function(g, gi){
      var cls=STEPS.slice(g.a,g.b).map(function(x, j){ return nodeCls(st, g.a+j); });
      var miss=gi===0 && cls.some(function(c){ return c==="k"; });   /* bước Sales chưa điền mà tiến trình đã đi qua */
      var done=!miss && (cp>gi || (gi===1 && cp===1 && cur===7 && (st.won||st.lost))), here=gi===cp;
      var mark=miss ? '<span class="v59q" title="Sales chưa cập nhật bước '+esc(g.n)+'">?</span>' : done ? '<span class="ck">'+tick+'</span>' : here ? '<span class="hr">'+(cur?'đang ở đây':'bắt đầu từ đây')+'</span>' : '';
      return '<div class="v57ph '+g.c+(miss?' miss':(done?' done':'')+(here?' cur':''))+'"><div class="lb"><i>'+(gi+1)+'</i><b>'+esc(g.n)+'</b>'+mark+'<small>'+esc(miss?g.w+' chưa cập nhật':g.w)+'</small></div><div class="ns">'+
        STEPS.slice(g.a,g.b).map(function(x, j){ var i=g.a+j, c=cls[j], reached=c.charAt(0)==="d"||c.charAt(0)==="c";
          var dc=(gi===1 && h) ? docCell(h, st, i, reached, P) : "", lt=dc ? docCell.last : null;
          if(gi===1 && h && reached){ var pk=h.key+"|"+st.ln.k+"|"+i; strip.push('<div class="'+(PV.cur===pk?'on':'')+'"><button type="button" class="v69sb" data-p8step="'+esc(st.ln.k)+'|'+i+'" aria-expanded="'+(PV.cur===pk)+'" title="Xem hồ sơ, thông tin bước '+esc(x[0])+'">'+esc(x[0])+'<span aria-hidden="true">▾</span></button>'+(dc||'<span class="v69t">—</span>')+'</div>'); }
          var ind=!lt ? "" : lt.n ? '<span class="v59ni" title="'+lt.n+' tài liệu gốc. Bấm tên bước ở dải Hồ sơ bên dưới để xem">'+DOCI+lt.n+'</span>' : lt.w==="load" ? '<span class="v59ni w" title="Đang đọc gói thầu">'+SPIN+'</span>' : lt.w==="wait" ? '<span class="v59ni" title="Chưa có file, đã đặt tải">'+MSCX.icH(["wait","Chưa có file, đã đặt tải"])+'</span>' : lt.w==="agent" ? '<span class="v59ni" title="Chờ máy có VNeGP Agent tải">'+MSCX.icH(["agent","Cần máy có Agent"])+'</span>' : "";
          var dot=c==="k" ? '?' : (c.charAt(0)==="d"||c.charAt(0)==="c") ? tick : (i+1);
          var now=c.charAt(0)==="c" ? '<b class="v59now">'+(c.indexOf("nx")>=0?'bắt đầu':'đang ở đây')+'</b>' : '';
          if(c.indexOf("nx")>=0) dot=(i+1);
          return '<div class="v56n '+c+'" title="'+esc((i+1)+'. '+x[0]+(c==="k"?' · Sales chưa cập nhật':c.charAt(0)==="c"?' · đang ở bước này':''))+'"><span class="dot">'+dot+'</span><em>'+esc(x[0])+'</em>'+now+(gi===1 && h ? ind : stepIcon(st,i))+'</div>'; }).join("")+'</div></div>'; }).join("")+'</div>';
    if(strip.length){
      var cu=PV.cur && PV.cur.indexOf(h.key+"|"+st.ln.k+"|")===0 ? +PV.cur.split("|").pop() : -1;
      html+='<div class="v59hs"><span>Hồ sơ gốc · Chuyển đổi <small>bấm tên bước để xem tài liệu, thông tin</small></span>'+strip.join("")+(cu>=3?stepPane(h, st, cu, P):'')+'</div>';
    }
    return html;
  }
  function curTxt(st){
    var e=st.p&&st.p.e, T=e&&(e.tb||{}), lf=T&&T.close?Math.ceil((new Date(T.close+"T00:00:00")-new Date(today()+"T00:00:00"))/864e5):null, s=st.step;
    if(st.pause) return st.pause;
    if(s===0) return st.mk&&st.mk.st==="E" ? "Hợp đồng đã hết, chưa ra hồ sơ. Chưa có bước làm việc" : "Chưa có bước làm việc";
    var t="Đang ở: "+PH[phOf(s)].n+" · bước "+s+"/8 "+STEPS[s-1][0];
    if(s===5 && T && T.close) t+=" · đóng thầu "+dm(T.close)+(lf!=null&&lf>=0?" (còn "+lf+" ngày)":"");
    if(s===6) t+=(e && e.npp && e.npp.length) ? " · nhà phân phối của MMH đang tham dự" : "";
    if(s===7) t+=st.won ? " · MANI / nhà phân phối của MMH trúng" : st.nowin ? " · không trúng: trượt cả lô, không nhà thầu nào trúng" : st.lost ? " · nhà phân phối của MMH không trúng" : "";
    if(e && e.b && s>=4 && s<=7) t+=" · "+e.b;
    if(st.prev && st.prev.e) t+=" · gói trước "+st.prev.e.b+" đã có kết quả";
    return t;
  }
  function lineCard(h, st){
    var ln=st.ln, mk=st.mk, u=ln.u;
    var meta=[];
    if(mk){ if(mk.need) meta.push('nhu cầu <b>'+nfmt(Math.round(mk.need))+'</b> '+esc(u)+' / năm');
      var qa=mk.qA||mk.qAct, qm=mk.qA?mk.qAM:mk.qMani; if(qa) meta.push('MANI <b>'+Math.round((qm||0)/qa*100)+'%</b>');
      if(mk.end) meta.push('HĐ '+(mk.left!=null&&mk.left<0?'đã hết ':'đến ')+mEnd(mk.end)+(mk.left!=null&&mk.left>=0?' · còn '+mk.left+' tháng':''));
      if(mk.holder && !/^mani$/i.test(mk.holder)) meta.push('hãng đang cung cấp: '+esc(mk.holder)); }
    /* v69: mức theo tiến trình thật — gói đã ra HSMT / đang mở thầu ⇒ Theo dõi KQ; đã có kết quả ⇒ không gắn mức của gói đó */
    var lvl=mk ? mk.star : 0; if(st.step===5 || st.step===6) lvl=6; else if(st.step>=7 && lvl===6) lvl=0;
    var ex=st.exp;
    var expH=ex && ex.q ? '<div class="v56ex ok"><span>'+(st.fu&&st.fu.stage===6?'Nhu cầu thêm':'Kỳ vọng Sales')+'</span><b>'+nfmt(ex.q)+' '+esc(u)+'</b>'+(ex.v?' <b class="v">≈ '+vnd(ex.v)+'</b>':'')+(st.fu.salesAt?' <span class="cap">cập nhật '+d2(st.fu.salesAt)+(st.fu.c.pic?' · '+esc(MTR(st.fu.c.pic)):'')+'</span>':'')+'</div>'
      : '<div class="v56ex no"><span>Kỳ vọng Sales</span><span class="cap">chưa nhập số lượng kỳ vọng</span></div>';
    expH=FU.joinLine(h.f, st.ln.k)+expH;   /* v93 */
    var nwT=st.nowin ? st.nowin.slice(0,2).map(function(z){ return 'phần '+(z.nm||z.lot)+' ('+z.n+' nhà thầu tham dự'+(z.why?', '+z.why:', chưa rõ lý do')+')'; }).join('; ') : '';
    var flag=st.nowin ? '<div class="v56fl'+(st.stale?'':' i')+'">Kết quả'+(st.resAt?' '+d2(String(st.resAt).slice(0,10)):'')+': trượt cả lô, không nhà thầu nào trúng. Chi tiết: '+esc(nwT)+'. Chờ thầu lại, tiếp tục theo dõi'+(st.stale?': bấm Cập nhật, chọn 1 bước Tiếp cận & thuyết phục (giới thiệu sản phẩm · xây dựng cấu hình · gửi báo giá) cho lần thầu lại':'')+'</div>'
      : st.stale ? '<div class="v56fl">Có kết quả'+(st.resAt?' ('+d2(String(st.resAt).slice(0,10))+')':'')+', Sales chưa cập nhật sau kết quả</div>'
      : (st.step===7 && st.won && !(st.fu&&st.fu.stage===6)) ? '<div class="v56fl i">Đã trúng, chuyển sang bước Duy trì: ghi phản hồi sử dụng, nhu cầu thêm</div>' : '';
    var btn=FU.auth() ? '<button class="btn sm'+(st.stale||!ex?' pri':'')+'" type="button" data-p8up="'+esc(ln.k)+'"'+(st.fu?' data-case="'+esc(st.fu.c.id)+'"':'')+'>'+(st.fu?'Cập nhật':'Bắt đầu theo dõi')+'</button>' : '';
    return '<div class="v56c'+(st.stale?' v57stale':'')+'" data-k="'+esc(ln.k)+'"><div class="hd"><b>'+esc(ln.n)+'</b>'+(lvl?' '+stars(lvl,12):'')+'<span class="cur">'+esc(curTxt(st))+'</span>'+btn+'</div>'+
      (meta.length?'<div class="mt">'+meta.join(' · ')+'</div>':'')+stepper(st, h)+expH+flag+'</div>';
  }
  /* v58 (06/12/2026, người dùng: "tiến trình làm việc theo loại sản phẩm — có nút chọn loại SP cho nhanh, không liệt kê từ trên xuống"):
     hàng nút loại SP (có số bước / cảnh báo) ⇒ chỉ hiện 1 thẻ. Lựa chọn nhớ theo từng cơ sở trong phiên. */
  var PSEL={};
  function chipSt(st){ if(st.stale) return "Có kết quả, chưa cập nhật"; if(st.pause) return st.pause; if(!st.step) return st.mk ? "Chưa có bước" : "Chưa theo dõi"; return PH[phOf(st.step)].s+" · "+st.step+"/8"; }
  function block(h){
    var S=hospState(h), on=S.L.filter(function(x){ return x.any; });
    var n=on.length, nU=on.filter(function(x){ return x.fu; }).length, nE=on.filter(function(x){ return x.exp && x.exp.q; }).length, nS=on.filter(function(x){ return x.stale; }).length;
    var rank=function(a,b){ return (b.any?1:0)-(a.any?1:0) || (b.stale?1:0)-(a.stale?1:0) || V43.rk((b.mk&&b.mk.star)||0)-V43.rk((a.mk&&a.mk.star)||0) || b.step-a.step || ((b.mk&&b.mk.need)||0)-((a.mk&&a.mk.need)||0); };
    var L=S.L.slice().sort(rank), k=PSEL[h.key], cur=L.filter(function(x){ return x.ln.k===k; })[0] || L[0];
    if(!cur) return '';
    var html='<div id="v56tt" class="v56tt"><div class="v56h"><b>Tiến trình làm việc theo loại sản phẩm</b><span class="cap">'+(n?n+' loại có dữ liệu · '+nU+' đã có bước Sales · '+nE+' có kỳ vọng':'chưa có dữ liệu')+(nS?' · <b class="rd">'+nS+' chưa cập nhật sau kết quả</b>':'')+'</span></div>';
    html+='<div class="v58pc" role="tablist" aria-label="Chọn loại sản phẩm">'+L.map(function(st){ var on1=st===cur;
      return '<button type="button" role="tab" aria-selected="'+on1+'" data-p8sel="'+esc(st.ln.k)+'" class="'+(on1?'on ':'')+(st.any?'':'z ')+(st.stale?'w':'')+'"><b>'+esc(st.ln.s)+'</b><small>'+esc(chipSt(st))+'</small></button>'; }).join("")+'</div>';
    if(!FU.auth()) html+='<div class="note">Đăng nhập email công ty để xem và cập nhật bước làm việc.</div>';
    html+=lineCard(h, cur);
    html+='<div class="v56lg"><span class="v59q" aria-hidden="true">?</span> Sales chưa cập nhật · <span class="v59a lg">Tên tài liệu</span> bấm mở file gốc · <span class="v59w">'+MSCX.icH(["wait","Chưa có file"])+'</span> chưa có file, đã đặt tải'+MSCX.icH(["agent","Cần máy có Agent"])+'cần máy có Agent · Sales cập nhật Tiếp cận & thuyết phục và Duy trì; Chuyển đổi tự cập nhật từ hồ sơ thầu</div>';
    if(!S.pp.loaded) html+='<div class="cap v56ld">Đang đọc gói thầu trên muasamcong…</div>';
    return html+'</div>';
  }
  function openUp(h, k, caseId){
    if(!h) return;
    if(caseId) FU.open({caseId:caseId});
    else FU.open({f:h.f, pre:{lines:[{kind:k, code:"", qty:""}]}});
  }

  /* ── móc vào chi tiết cơ sở ── */
  var _rh=renderHosp;
  renderHosp=function(){
    var r=_rh.apply(this, arguments);
    try{ if(selH && !selH.acc && selH.f){ var old=document.getElementById("v56tt"); if(old) old.remove(); SB.insertAdjacentHTML("afterbegin", block(selH)); } }catch(err){ console.warn("v56 tt", err); }
    return r;
  };
  /* dữ liệu muasamcong / Theo dõi thầu về sau ⇒ vẽ lại riêng khối Tiến trình */
  function refreshBlock(){ var b=document.getElementById("v56tt"); if(!b || !selH) return; var w=document.createElement("div"); w.innerHTML=block(selH); b.replaceWith(w.firstChild); }
  var RT=0; function soon(){ clearTimeout(RT); RT=setTimeout(function(){ try{ refreshBlock(); if(R.on) page(); }catch(err){ console.warn("v56 re", err); } }, 250); }
  setInterval(function(){ var d=selH && (MSCX._C||{})[selH.key]; var sig=(d?(d.pipe||[]).length+":"+(d._t||""):"0")+"|"+((FU._S&&FU._S.ver)||0); if(sig!==soon.sig){ soon.sig=sig; soon(); } }, 1200);

  /* ═════ ② TRANG XẾP HẠNG BỆNH VIỆN ═════ */
  var R={ on:false, k:"", pv:-1, lv:"all", no:false, sort:"pri", n:50, q:"" };
  try{ var r0=JSON.parse(localStorage.getItem("tm_v56r")||"null"); if(r0){ R.k=r0.k||""; R.lv=r0.lv||"all"; R.sort=r0.sort||"pri"; } }catch(_){}
  function save(){ try{ localStorage.setItem("tm_v56r", JSON.stringify({k:R.k, lv:R.lv, sort:R.sort})); }catch(_){} }
  function rowsFor(k){
    var I=V43.idx(); if(!I) return [];
    var ln=lnOf(k), H={};
    I.rows.forEach(function(o){
      if(DENT ? o.dk!==ln.k : o.g!==ln.g) return;
      if(R.pv>=0 && o.ni!==R.pv) return;
      if(!SCOPE.inProv(o.ni,"",o.name)) return;
      var key=o.ni+"|"+o.hk, x=H[key];
      if(!x || o.star>x.o.star || (o.star===x.o.star && (o.need||0)>(x.o.need||0))) H[key]={ o:o };
    });
    return Object.keys(H).map(function(key){ var o=H[key].o, fu=fuOf(o.ni, o.name, k);
      var step=Math.max(fu && F2S[fu.stage]!=null ? F2S[fu.stage] : 0, MK2S[o.st]!=null ? MK2S[o.st] : 0); if(fu && (fu.stage===6||fu.stage===15)) step=8;
      var exp=fu && (FU.isOpen(fu.stage)||fu.stage===6) && fu.q ? fu : null;
      var resAt=fu && (fu.stage===7||fu.stage===8) ? fu.at : (o.st==="A"||o.st==="C"||o.st==="D") && o.last ? String(o.last) : "";
      var stale=step===7 && resAt && (!fu || !fu.salesAt || fu.salesAt<String(resAt).slice(0,10));
      return { o:o, fu:fu, step:step, exp:exp, stale:!!stale, pause:fu&&PAUSE[fu.stage]||"" }; });
  }
  function lvWhy(o){ return o.st==="M" ? "đang mời thầu" : o.st==="K" ? "có kế hoạch thầu" : o.st==="E" ? "Hợp đồng đã hết, chưa ra hồ sơ" : o.left!=null ? (o.left<0 ? "Hợp đồng đã hết" : "Hợp đồng còn "+o.left+" tháng") : "chưa rõ hạn hợp đồng"; }
  function lvOk(x){ var s=x.o.star; return R.lv==="all" || (R.lv==="12" ? s<=2 : s===+R.lv); }
  function sorted(L){
    var f=R.sort==="need" ? function(a,b){ return (b.o.need||0)-(a.o.need||0); }
      : R.sort==="end" ? function(a,b){ return ((a.o.left==null)?999:a.o.left)-((b.o.left==null)?999:b.o.left) || (b.o.need||0)-(a.o.need||0); }
      : function(a,b){ return V43.rk(b.o.star)-V43.rk(a.o.star) || (b.o.need||0)-(a.o.need||0); };
    return L.slice().sort(f);
  }
  function expAll(){   /* kỳ vọng theo 5 dòng hàng trong phạm vi tỉnh đang xem (mọi gói Theo dõi thầu đang mở, kể cả cơ sở ngoài kho thị trường) */
    var o={}; LN().forEach(function(ln){ o[ln.k]={ q:0, v:0, n:0 }; });
    var seen={};
    try{ if(FU.auth()) FU.cases().forEach(function(c){ if(!c.f || /^TEST/i.test(c.pic||"") || !(FU.isOpen(c.stage)||c.stage===6)) return; if(R.pv>=0 && c.f.ni!==R.pv) return; if(!SCOPE.inProv(c.f.ni, c.f.oi, c.f.name)) return;
      ((c.last&&c.last.it)||[]).forEach(function(it){ var k=it.kind||"dao", x=o[k]; if(!x) return; x.q+=+it.qty||0; x.v+=(+it.qty||0)*priceOf(it.code); var sk=c.f.id+"|"+k; if(!seen[sk]){ seen[sk]=1; x.n++; } }); }); }catch(_){}
    return o;
  }
  function stepChip(x){
    if(x.pause) return '<span class="v56st x">'+esc(x.pause)+'</span>';
    if(!x.step) return '<span class="v56st z">Chưa có bước</span>';
    var s=x.step, p=PH[phOf(s)];
    return '<span class="v56st '+(p.c==="e"?"s":p.c==="v"?"a":"m")+'" title="'+esc(p.n+' · bước '+s+'/8')+'"><i>'+s+'</i>'+esc(p.s)+' · '+esc(STEPS[s-1][0])+'</span>';
  }
  function page(){
    var box=document.getElementById("v56r"); if(!box) return;
    var I=V43.idx(), LNs=LN(); if(!R.k || !LNs.some(function(x){ return x.k===R.k; })) R.k=LNs[0].k;
    var ln=lnOf(R.k), all=I?rowsFor(R.k):[], L=sorted(all.filter(lvOk).filter(function(x){ return !R.no || (!x.fu && !x.exp) || x.stale; }));
    var head='<div class="v43ph v56rh"><button class="ibtn" type="button" data-p8close="1" aria-label="Đóng">‹</button><b>Xếp hạng bệnh viện</b>'+
      '<div class="v56pv"><input class="inp" id="v56q" type="search" list="v56pl" placeholder="Toàn quốc, gõ tên tỉnh để lọc" value="'+esc(R.pv>=0?NEW[R.pv][0]:"")+'" autocomplete="off"><datalist id="v56pl">'+NEW.map(function(p){ return '<option value="'+esc(p[0])+'">'; }).join("")+'</datalist>'+(R.pv>=0?'<button class="lnk" type="button" data-p8pv="-1">Toàn quốc</button>':'')+'</div></div>';
    if(!FU.auth()){ box.innerHTML=head+'<div class="v43pb v56rb"><div class="empty">Cần đăng nhập email công ty.</div></div>'; return; }
    if(!I){ box.innerHTML=head+'<div class="v43pb v56rb"><div class="empty">Đang đọc dữ liệu thị trường thầu…</div></div>'; V43.load(); return; }
    /* đếm số BV có dữ liệu ở từng dòng hàng (để tab hiện số) */
    var tabs='<div class="v56tabs" role="tablist">'+LNs.map(function(x){ var n=rowsFor(x.k).length; return '<button type="button" role="tab" data-p8k="'+esc(x.k)+'" class="'+(x.k===R.k?"on":"")+'">'+esc(x.s)+' <span>'+n+'</span></button>'; }).join("")+'</div>';
    var lvB=[["all","Tất cả"],["5","Gấp · kế hoạch mới / hợp đồng hết ≤ 3 tháng"],["6","Chờ kết quả · đã ra HSMT / mở thầu"],["4","Sớm · 3–6 tháng"],["3","Chuẩn bị · 6–12 tháng"],["12","Còn xa / chưa rõ hạn"]].map(function(t){ var n=t[0]==="all"?all.length:all.filter(function(x){ var s=x.o.star; return t[0]==="12"?s<=2:s===+t[0]; }).length;
      return '<button type="button" data-p8lv="'+t[0]+'" class="'+(R.lv===t[0]?"on":"")+'">'+t[1]+' <span>'+n+'</span></button>'; }).join("");
    var ctl='<div class="v56ctl"><div class="seg v56lv">'+lvB+'</div><label class="v56no"><input type="checkbox" data-p8no="1"'+(R.no?" checked":"")+'> Chỉ bệnh viện chưa cập nhật</label>'+
      '<select class="inp" data-p8sort="1">'+[["pri","Xếp theo mức ưu tiên, rồi nhu cầu"],["need","Xếp theo nhu cầu mỗi năm (lớn đến nhỏ)"],["end","Xếp theo hạn hợp đồng (gần đến xa)"]].map(function(o){ return '<option value="'+o[0]+'"'+(R.sort===o[0]?" selected":"")+'>'+o[1]+'</option>'; }).join("")+'</select></div>';
    var sc=all.filter(lvOk), nU=sc.filter(function(x){ return x.fu; }).length, nE=sc.filter(function(x){ return x.exp; }).length, nS=sc.filter(function(x){ return x.stale; }).length,
      need=sc.reduce(function(a,x){ return a+(x.o.need||0); },0), eq=sc.reduce(function(a,x){ return a+(x.exp?x.exp.q:0); },0), ev=sc.reduce(function(a,x){ return a+(x.exp?x.exp.v:0); },0);
    var pc=function(a){ return sc.length ? Math.round(a/sc.length*100) : 0; };
    var kpi='<div class="v56k">'+
      '<div><span>Bệnh viện mua '+esc(ln.s.toLowerCase())+'</span><b>'+sc.length+'</b><small>'+(R.pv>=0?esc(NEW[R.pv][0]):'toàn quốc')+(R.lv!=="all"?' · '+(R.lv==="12"?'còn xa / chưa rõ hạn':V43.PRL[+R.lv].toLowerCase()):'')+'</small></div>'+
      '<div><span>Đã có bước Sales</span><b>'+nU+'</b><small><i class="bar"><i style="width:'+pc(nU)+'%"></i></i>'+pc(nU)+'%</small></div>'+
      '<div><span>Đã nhập kỳ vọng</span><b>'+nE+'</b><small><i class="bar"><i style="width:'+pc(nE)+'%"></i></i>'+pc(nE)+'%</small></div>'+
      '<div><span>Nhu cầu / năm</span><b>'+nfmt(Math.round(need))+'</b><small>'+esc(ln.u)+' · kỳ vọng '+nfmt(eq)+(eq&&need?' ('+Math.round(eq/need*100)+'%)':'')+'</small></div>'+
      '<div class="'+(nS?'w':'')+'"><span>Có kết quả, chưa cập nhật</span><b>'+nS+'</b><small>bệnh viện cần Sales cập nhật</small></div></div>';
    var E=expAll(), eT=0; LNs.forEach(function(x){ eT+=E[x.k].v; });
    var expS='<div class="v56es"><div class="t"><b>Doanh số kỳ vọng do Sales nhập</b><span class="cap">'+(R.pv>=0?esc(NEW[R.pv][0]):'toàn quốc')+' · gói đang theo dõi'+(eT?' · tổng ≈ <b>'+vnd(eT)+'</b>':'')+'</span></div><div class="g">'+
      LNs.map(function(x){ var y=E[x.k]; return '<button type="button" data-p8k="'+esc(x.k)+'" class="'+(x.k===R.k?"on ":"")+(y.q?"":"z")+'"><span>'+esc(x.s)+'</span><b>'+(y.q?nfmt(y.q):'—')+'</b><small>'+esc(x.u)+(y.n?' · '+y.n+' BV':'')+(y.v?' · '+vnd(y.v):'')+'</small></button>'; }).join("")+
      '</div><div class="cap how">Nơi nhập: bấm 1 bệnh viện trong bảng, mở tab <b>Tiến trình</b>, bấm <b>Cập nhật</b> ở đúng loại sản phẩm, chọn bước (Giới thiệu sản phẩm · Xây dựng cấu hình · Gửi báo giá · Duy trì) rồi nhập mã, số lượng.</div></div>';
    var rows=L.slice(0,R.n).map(function(x,i){ var o=x.o, qa=o.qA||o.qAct, qm=o.qA?o.qAM:o.qMani, sh=qa?Math.round((qm||0)/qa*100):null;
      return '<tr data-p8h="'+o.ni+'|'+esc(o.name)+'"'+(x.stale?' class="v57stale"':'')+'><td class="n">'+(i+1)+'</td><td><b>'+esc(short(o.name))+'</b><div class="mt">'+esc(NEW[o.ni][0])+(o.pic?' · '+esc(o.pic):'')+'</div></td>'+
        '<td>'+stars(o.star,12)+'<div class="mt">'+esc(lvWhy(o))+'</div></td><td class="r"><b>'+(o.need?nfmt(Math.round(o.need)):'—')+'</b></td>'+
        '<td class="r">'+(sh==null?'<span class="z">—</span>':sh?'<b class="mn">'+sh+'%</b>':'<span class="no">0%</span>')+'</td>'+
        '<td>'+(o.holder&&!/^mani$/i.test(o.holder)?esc(o.holder):'<span class="z">—</span>')+'</td>'+
        '<td>'+(o.end?mEnd(o.end)+(o.left!=null?'<div class="mt'+(o.left<=3?' rd':'')+'">'+(o.left<0?'đã hết':'còn '+o.left+' th')+'</div>':''):'<span class="z">—</span>')+'</td>'+
        '<td>'+stepChip(x)+(x.stale?'<div class="mt rd">có kết quả, chưa cập nhật</div>':'')+'</td>'+
        '<td class="r">'+(x.exp?'<b>'+nfmt(x.exp.q)+'</b>'+(x.exp.v?'<div class="mt">'+vnd(x.exp.v)+'</div>':''):'<span class="z">—</span>')+'</td></tr>'; }).join("");
    var tbl=L.length ? '<div class="v43scroll"><table class="v43tb v56tb"><thead><tr><th>#</th><th>Bệnh viện</th><th>Mức ưu tiên</th><th class="r">Nhu cầu / năm ('+esc(ln.u)+')</th><th class="r">MANI</th><th>Hãng đang cung cấp</th><th>HĐ hết</th><th>Bước hiện tại</th><th class="r">Kỳ vọng</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
      (L.length>R.n?'<button class="lnk v43more" type="button" data-p8more="1">Xem thêm '+Math.min(50, L.length-R.n)+' bệnh viện (còn '+(L.length-R.n)+')</button>':'')
      : '<div class="empty">Không có bệnh viện nào theo bộ lọc.</div>';
    box.innerHTML=head+'<div class="v43pb v56rb">'+tabs+ctl+kpi+expS+'<div class="v43card"><div class="v43ct">'+(R.pv>=0?'Bệnh viện hàng đầu ở '+esc(NEW[R.pv][0]):'Bệnh viện hàng đầu toàn quốc')+' · '+esc(ln.n)+'<span>'+L.length+' BV</span></div>'+tbl+'</div></div>';
  }
  function openPage(){
    R.on=true; R.n=50; if(R.pv<0 && sel>=0) R.pv=sel;
    var box=document.getElementById("v56r");
    if(!box){ box=document.createElement("div"); box.id="v56r"; box.className="v43p v56r"; box.setAttribute("role","dialog"); box.setAttribute("aria-label","Xếp hạng bệnh viện"); document.body.appendChild(box); }
    box.hidden=false; document.body.classList.add("v43on");
    V43.load(); try{ if(!FU._S.loaded) FU.load(); }catch(_){}
    page();
  }
  function closePage(){ R.on=false; var b=document.getElementById("v56r"); if(b) b.hidden=true; if(!(document.getElementById("v43p")&&!document.getElementById("v43p").hidden)) document.body.classList.remove("v43on"); }
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-p8up],[data-p8close],[data-p8k],[data-p8lv],[data-p8h],[data-p8more],[data-p8pv],[data-p8sel],[data-p8step],[data-p8retry],#v56-btn"); if(!b) return;
    if(b.id==="v56-btn"){ openPage(); return; }
    e.preventDefault(); e.stopPropagation();
    var ds=b.dataset;
    if(ds.p8sel){ if(selH){ PSEL[selH.key]=ds.p8sel; refreshBlock(); } return; }
    if(ds.p8step){ if(selH){ var pk=selH.key+"|"+ds.p8step; PV.cur=PV.cur===pk?"":pk; refreshBlock(); } return; }
    if(ds.p8retry){ if(selH){ MSCX.refetch(selH); refreshBlock(); } return; }
    if(ds.p8up){ if(!FU.auth()){ FU.toast("Đăng nhập email công ty để cập nhật."); return; } openUp(selH, ds.p8up, ds.case); return; }
    if(ds.p8close){ closePage(); return; }
    if(ds.p8k){ R.k=ds.p8k; R.n=50; save(); page(); return; }
    if(ds.p8lv){ R.lv=ds.p8lv; R.n=50; save(); page(); return; }
    if(ds.p8more){ R.n+=50; page(); return; }
    if(ds.p8pv!=null){ R.pv=+ds.p8pv; R.n=50; page(); return; }
    if(ds.p8h){ var p=ds.p8h.indexOf("|"), ni=+ds.p8h.slice(0,p), nm=ds.p8h.slice(p+1); closePage(); try{ sessionStorage.setItem("tm_dtab","tt"); }catch(_){} selectHosp(V43.hOf(ni, nm)); return; }
  }, true);
  document.addEventListener("change", function(e){
    var t=e.target; if(!t.closest || !t.closest("#v56r")) return;
    if(t.dataset.p8no){ R.no=t.checked; R.n=50; page(); return; }
    if(t.dataset.p8sort){ R.sort=t.value; save(); page(); return; }
    if(t.id==="v56q"){ var v=nk(t.value), i=NEW.map(function(p){ return nk(p[0]); }).indexOf(v); if(i<0 && t.value.trim()){ var sp=SM.provs(t.value,1)[0]; if(sp) i=sp[0]; } R.pv=i; R.n=50; page(); var q=document.getElementById("v56q"); if(q && i<0) q.value=""; }
  });
  document.addEventListener("keydown", function(e){ if(e.key==="Escape" && R.on) closePage(); });
  (function(){
    var tools=document.getElementById("tools"); if(!tools || document.getElementById("v56-btn")) return;
    var bt=document.createElement("button"); bt.className="btn v43btn"; bt.id="v56-btn"; bt.type="button"; bt.title="Xếp hạng bệnh viện theo loại sản phẩm: mức ưu tiên (hạn hợp đồng), nhu cầu mỗi năm, bước làm việc, số lượng kỳ vọng";
    bt.innerHTML='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 13.5V9M8 13.5V3M13 13.5V6.5M1.5 13.5h13"/></svg><span>Xếp hạng bệnh viện</span>';
    var v43b=document.getElementById("v43-btn");
    if(v43b && v43b.parentNode===tools) tools.insertBefore(bt, v43b.nextSibling); else tools.insertBefore(bt, tools.firstChild);
    function place(){ var top=document.getElementById("top"), fm=document.getElementById("f-more");
      if(MQ.matches){ if(bt.parentNode!==top && fm) top.insertBefore(bt, fm); }
      else if(bt.parentNode!==tools){ var vb=document.getElementById("v43-btn"); if(vb && vb.parentNode===tools) tools.insertBefore(bt, vb.nextSibling); else tools.insertBefore(bt, tools.firstChild); } }
    place(); if(MQ.addEventListener) MQ.addEventListener("change", function(){ setTimeout(place, 0); });
  })();
  return { hospState:hospState, block:block, open:openPage, close:closePage, rowsFor:rowsFor, _R:R, F2S:F2S, LN:LN, lnOf:lnOf, PH:PH, phOf:phOf, STEPS:STEPS, save:save };
})();
if(window.WINMAP) WINMAP.p8=P8;

/* ═════════ v58 (06/12/2026, người dùng) — CHUYỂN NHÓM MƯỢT · 3 CHẾ ĐỘ · ƯU TIÊN TIẾP CẬN (cả 2 nhóm) · NHÀ THẦU TRÚNG THẦU (nha khoa) ═════════
   ① Bấm Ngoại & Nhãn khoa | Nha khoa: hiện ngay màn "Đang chuyển…"; dữ liệu nhóm kia được tải sẵn ngầm vào bộ nhớ máy (IndexedDB) sau khi trang mở
      ⇒ lần chuyển sau mở tức thì. index.html chỉ tải sớm dữ liệu của nhóm đang mở.
   ② Điện thoại: thanh chọn chế độ (Thị trường · Cơ hội · Hoạt động) nằm ngay dưới ô tìm, không phải mở Bộ lọc.
   ③ Tab "Ưu tiên tiếp cận" (Thị trường thầu): chọn loại sản phẩm + mức (Gấp · Sớm…) ⇒ bản đồ tô tỉnh theo nhu cầu cần tiếp cận, danh sách tỉnh xếp hạng;
      bấm tỉnh ⇒ bệnh viện xếp hạng trong tỉnh (chấm màu theo mức trên bản đồ). Tổng quan có thẻ nhỏ "Địa bàn nên tiếp cận trước". Nguồn: kho Bệnh viện × sản phẩm (V43 / P8).
   ④ Nha khoa — tab "Nhà thầu": nhà thầu trúng thầu toàn quốc / theo tỉnh / theo loại SP, miền dẫn đầu; bản đồ tô tỉnh theo nhà thầu dẫn đầu.
      Bấm 1 nhà thầu ⇒ bản đồ + số liệu chỉ còn gói của nhà thầu đó; chi tiết: đã trúng hàng MANI chưa, hàng hãng khác tương đương MANI, tỉnh, bệnh viện, gói gần đây.
      Nguồn: KQTT nha khoa (tender-info wDentMap — cột nhà thầu trúng). */
var V58=(function(){
  /* ── ① CHUYỂN NHÓM ── */
  var OTK = DENT ? "mmh_winmap_v1" : "mmh_winmap_v1_dent", OSUF = DENT ? "" : "_dent", OC=null, PF=false;
  IDB.get(OTK).then(function(c){ OC=c; });
  var _st=setTeam;
  setTeam=function(t){
    var ov=document.getElementById("v58sw");
    if(!ov){ ov=document.createElement("div"); ov.id="v58sw"; ov.setAttribute("role","status"); ov.setAttribute("aria-live","polite"); document.body.appendChild(ov); }
    ov.innerHTML='<div class="bx"><i class="spn" aria-hidden="true"></i><b>Đang chuyển sang nhóm '+(t==="dent"?"Nha khoa":"Ngoại &amp; Nhãn khoa")+'…</b><span>'+
      (OC && OC.RAW ? "Dữ liệu nhóm này đã có sẵn trên máy, mở ngay." : "Lần đầu mở nhóm này: đọc dữ liệu từ máy chủ, có thể mất 10–30 giây.")+'</span></div>';
    ov.hidden=false;
    var el=document.getElementById("f-team"); if(el) [].forEach.call(el.querySelectorAll("button"), function(b){ var on=b.dataset.v===t; b.classList.toggle("on",on); b.setAttribute("aria-pressed",on); });
    /* LỖI CŨ (người dùng: "bấm tab chuyển nhóm không thấy hiển thị gì"): setTeam dùng location.replace(chính URL đang mở) — khi đang xem 1 tỉnh / bệnh viện,
       URL có "#Tỉnh/Cơ sở" ⇒ trình duyệt coi là đổi neo trong trang, KHÔNG tải lại ⇒ nhóm không đổi. setTeam (gốc) nay bỏ neo rồi reload thật. */
    requestAnimationFrame(function(){ setTimeout(function(){ _st(t); }, 40); });
  };
  function pack(R, M){ return { at:new Date().toLocaleString(MLC), t:Date.now(), RAW:{ HUNGVI:R.HUNGVI||null, ICARE:R.ICARE||null, KQTT:R.KQTT||null }, META:{ HUNGVI:M.HUNGVI||null, ICARE:M.ICARE||null, KQTT:M.KQTT||null } }; }
  function prefetch(){
    if(PF || !FU.auth() || !FU.tk()) return;
    if(OC && OC.t && Date.now()-OC.t<3*3600e3) return;
    PF=true;
    var tk=encodeURIComponent(FU.tk()), R={}, M={}, nop=function(){};
    var jobs = !DENT ? [ getJSON(TENDER_INFO+"?action=wDentMap&tk="+tk).then(function(d){ if(d && d.ok && Array.isArray(d.cols) && Array.isArray(d.rows)){ R.KQTT={cols:d.cols, rows:d.rows}; M.KQTT={exported:d.at, sheet:"SP liên quan · Nha khoa", n:d.rows.length}; } }, nop) ]
      : [ getJSON(NPP.HUNGVI.url+"?action=winMap&from=202209").then(function(d){ if(d && Array.isArray(d.rows)){ R.HUNGVI=d.rows; M.HUNGVI={exported:d.exported||"", sheet:d.sheet}; } }, nop),
          getJSON(NPP.ICARE.url+"?action=winMap&from=202209").then(function(d){ if(d && Array.isArray(d.rows)){ R.ICARE=d.rows; M.ICARE={exported:d.exported||"", sheet:d.sheet}; } }, nop),
          getJSON(NPP.HUNGVI.url+"?action=kqttMap&from=202209").then(function(d){ if(d && d.ok && Array.isArray(d.cols)){ R.KQTT={cols:d.cols, rows:d.rows}; M.KQTT={exported:d.exported, sheet:d.sheet, n:d.n}; } }, nop) ];
    Promise.all(jobs).then(function(){ if(R.HUNGVI || R.ICARE || R.KQTT){ OC=pack(R, M); IDB.set(OTK, OC); } PF=false; });
    getJSON(TENDER_INFO+"?action=wMkFac&spec="+(DENT?"surg":"dent")+"&tk="+tk).then(function(d){ if(d && d.ok && d.rows) IDB.set("mkf1"+OSUF, d); }, nop);
  }
  /* tải sẵn nhóm kia khi trang đã đọc xong dữ liệu nhóm đang xem (≥ 8 giây sau) hoặc ngay khi rê chuột / chạm vào nút nhóm */
  (function(){ var n=0, iv=setInterval(function(){ n++; if(NETDONE && FU.auth()){ clearInterval(iv); setTimeout(prefetch, 8000); } else if(n>120) clearInterval(iv); }, 2000); })();
  document.addEventListener("pointerover", function(e){ if(e.target.closest && e.target.closest("#f-team")) prefetch(); }, true);

  /* ── ② ĐIỆN THOẠI: thanh chọn chế độ ngay dưới ô tìm ── */
  var vEl=document.getElementById("f-view");
  function placeV(){
    var top=document.getElementById("top"), hc=document.getElementById("hctl"), fc=document.getElementById("fchips");
    if(!vEl || !top || !hc) return;
    if(MQ.matches){ if(vEl.parentNode!==top) top.insertBefore(vEl, fc); vEl.classList.add("v58mv"); }
    else { vEl.classList.remove("v58mv"); if(vEl.parentNode!==hc) hc.insertBefore(vEl, document.getElementById("f-pic")); }
    hdrH();
  }
  placeV(); if(MQ.addEventListener) MQ.addEventListener("change", function(){ setTimeout(placeV, 0); }); else if(MQ.addListener) MQ.addListener(function(){ setTimeout(placeV, 0); });

  /* ── TAB của Thị trường thầu ── */
  (function(){ var i=-1; TABS.forEach(function(t,j){ if(t[0]==="npp") i=j; });
    if(DENT && i>=0) TABS.splice(i, 1);
    TABS.splice(1, 0, ["pri","Ưu tiên tiếp cận"]);
    if(DENT) TABS.splice(2, 0, ["nt","Nhà thầu"]); })();
  function winOn(){ return F.view==="win" && !(typeof NEWS!=="undefined" && NEWS.on && NEWS.on()); }
  function priOn(){ return winOn() && TAB==="pri"; }

  /* ── ③ ƯU TIÊN TIẾP CẬN ── */
  var PR={ k:"", lv:"45", n:40 };
  try{ var p0=JSON.parse(localStorage.getItem("tm_v58pr")||"null"); if(p0){ PR.k=p0.k||""; PR.lv=p0.lv||"45"; } }catch(_){}
  function prSave(){ try{ localStorage.setItem("tm_v58pr", JSON.stringify({k:PR.k, lv:PR.lv})); }catch(_){} }
  var LVS=[["5","Gấp"],["45","Gấp + Sớm"],["345","Đến 12 tháng"],["all","Tất cả"]];
  var LVT={ "5":"Hợp đồng đã hết / hết trong 3 tháng / đang mời thầu", "45":"Hợp đồng hết trong 6 tháng (gồm mức Gấp)", "345":"Hợp đồng hết trong 12 tháng", "all":"mọi bệnh viện có dữ liệu" };
  var W={5:1, 4:0.7, 3:0.4, 2:0.15, 1:0.1};
  function lvOk(s){ return PR.lv==="all" || PR.lv.indexOf(String(s))>=0; }
  function LN(){ try{ return P8.LN(); }catch(_){ return []; } }
  function curK(){ var L=LN(); if(!L.some(function(x){ return x.k===PR.k; })) PR.k=(L[0]||{}).k||""; return PR.k; }
  var MEMO={};
  function rowsAll(k){
    var I=V43.idx(); if(!I) return [];
    var sig=k+"|"+I.rows.length+"|"+((FU._S&&FU._S.ver)||0)+"|"+(SCOPE.pic()||"")+"|"+((FU._S&&FU._S.rows)?FU._S.rows.length:0);
    if(MEMO[k] && MEMO[k].sig===sig) return MEMO[k].L;
    var R=P8._R, o=R.pv, L=[]; R.pv=-1; try{ L=P8.rowsFor(k); }catch(err){ console.warn("v58 rows", err); } R.pv=o;
    MEMO[k]={ sig:sig, L:L }; return L;
  }
  function qOf(o){ return { a:o.qA||o.qAct||0, m:o.qA?(o.qAM||0):(o.qMani||0) }; }
  function provAgg(k){
    var P={};
    rowsAll(k).forEach(function(x){ var o=x.o, s=o.star, a=P[o.ni]=P[o.ni]||{ ni:o.ni, n:0, nq:0, n5:0, n4:0, n3:0, need:0, score:0, qa:0, qm:0, upd:0, stale:0, pics:{}, top:[] };
      var q=qOf(o); a.n++; a.qa+=q.a; a.qm+=q.m;
      if(!lvOk(s)) return;
      a.nq++; if(s===5) a.n5++; else if(s===4) a.n4++; else if(s===3) a.n3++;
      a.need+=o.need||0; a.score+=(o.need||0)*(W[s]||0.1)+0.01; if(x.fu||x.exp) a.upd++; if(x.stale) a.stale++; if(o.pic) a.pics[o.pic]=1; a.top.push(x); });
    return Object.keys(P).map(function(k2){ return P[k2]; }).filter(function(a){ return a.nq>0; }).sort(function(a,b){ return b.score-a.score || b.n5-a.n5 || b.nq-a.nq; });
  }
  function hospRank(k, ni){
    return rowsAll(k).filter(function(x){ return x.o.ni===ni && lvOk(x.o.star); })
      .sort(function(a,b){ return V43.rk(b.o.star)-V43.rk(a.o.star) || (b.o.need||0)-(a.o.need||0); });
  }
  function stepTxt(x){ if(x.pause) return x.pause; if(!x.step) return "Chưa có bước"; return P8.PH[P8.phOf(x.step)].s+" · bước "+x.step+"/8"; }
  function mEnd(iso){ var p=String(iso||"").split("-"); return p.length>=2 ? p[1]+"/"+p[0] : (iso||""); }
  function priHead(){
    var L=LN(), k=curK();
    var kc='<div class="v58kc" role="tablist" aria-label="Loại sản phẩm">'+L.map(function(x){
      var n=0; if(V43.idx()) rowsAll(x.k).forEach(function(y){ if((sel<0 || y.o.ni===sel) && lvOk(y.o.star)) n++; });
      return '<button type="button" role="tab" aria-selected="'+(x.k===k)+'" data-v58k="'+esc(x.k)+'" class="'+(x.k===k?"on":"")+(n?"":" z")+'">'+esc(x.s)+(n?' <span>'+n+'</span>':'')+'</button>'; }).join("")+'</div>';
    var lv='<div class="seg v58lv">'+LVS.map(function(t){ return '<button type="button" data-v58lv="'+t[0]+'" class="'+(PR.lv===t[0]?"on":"")+'" aria-pressed="'+(PR.lv===t[0])+'" title="'+esc(LVT[t[0]])+'">'+t[1]+'</button>'; }).join("")+'</div>';
    return kc+lv;
  }
  function needNote(){ return '<div class="cap v58how">Mức ưu tiên theo hạn hợp đồng: <b>Gấp</b> = đang mời thầu, hợp đồng đã hết hoặc hết trong 3 tháng · <b>Sớm</b> = hết trong 3–6 tháng · <b>Chuẩn bị</b> = 6–12 tháng. Tỉnh xếp theo nhu cầu mỗi năm: bệnh viện gấp trước, bệnh viện sớm sau.</div>'; }
  function priHtml(){
    if(!FU.auth()) return '<div class="empty">Đăng nhập email công ty để xem mức ưu tiên.</div>';
    var I=V43.idx(); if(!I){ V43.load(); return priHead()+'<div class="empty">Đang đọc dữ liệu Bệnh viện × sản phẩm…</div>'; }
    var k=curK(), ln=P8.lnOf(k), u=ln.u||"";
    if(sel<0){
      var A=provAgg(k), nH=0, n5=0, n4=0, need=0; A.forEach(function(a){ nH+=a.nq; n5+=a.n5; n4+=a.n4; need+=a.need; });
      var mx=A.length ? A[0].score : 1;
      var rows=A.slice(0, PR.n).map(function(a,i){ var sh=a.qa?Math.round(a.qm/a.qa*100):null, pics=Object.keys(a.pics);
        return '<tr data-p="'+a.ni+'" role="button" tabindex="0"><td class="n">'+(i+1)+'</td><td><b>'+esc(NEW[a.ni][0])+'</b><div class="mt">'+esc(REGION[NEW[a.ni][1]])+(pics.length?' · '+esc(pics.slice(0,2).join(", ")):'')+'</div><i class="v58bar"><i style="width:'+Math.max(4, Math.round(a.score/mx*100))+'%"></i></i></td>'+
          '<td class="r">'+(a.n5?'<b class="g5">'+a.n5+'</b>':'<span class="z">0</span>')+'</td><td class="r">'+(a.n4?'<b class="g4">'+a.n4+'</b>':'<span class="z">0</span>')+'</td>'+
          '<td class="r"><b>'+nfmt(Math.round(a.need))+'</b></td><td class="r">'+(sh==null?'<span class="z">—</span>':sh?sh+'%':'<span class="no">0%</span>')+'</td>'+
          '<td class="r">'+a.upd+'/'+a.nq+(a.stale?'<div class="mt rd">'+a.stale+' chưa cập nhật kết quả</div>':'')+'</td></tr>'; }).join("");
      return priHead()+
        '<div class="v58sum"><div><b>'+A.length+'</b><span>tỉnh cần tiếp cận</span></div><div><b class="g5">'+n5+'</b><span>bệnh viện gấp</span></div><div><b class="g4">'+n4+'</b><span>bệnh viện sớm</span></div><div><b>'+nfmt(Math.round(need))+'</b><span>nhu cầu ('+esc(u)+' / năm)</span></div></div>'+
        (A.length ? '<div class="v58tw"><table class="v58tb"><thead><tr><th>#</th><th>Tỉnh · '+esc(ln.n)+'</th><th class="r">Gấp</th><th class="r">Sớm</th><th class="r">Nhu cầu / năm</th><th class="r">MANI</th><th class="r" title="Số bệnh viện Sales đã nhập bước hoặc kỳ vọng ÷ số bệnh viện cần tiếp cận">Đã theo dõi</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
          (A.length>PR.n?'<button class="lnk" type="button" data-v58more="1">Xem thêm '+(A.length-PR.n)+' tỉnh</button>':'')
          : '<div class="empty">Không có bệnh viện nào ở mức này. Chọn "Tất cả" để xem mọi bệnh viện.</div>')+
        '<div class="v58ft"><button class="btn sm" type="button" data-v58full="1">Bảng xếp hạng bệnh viện đầy đủ</button></div>'+needNote();
    }
    var H=hospRank(k, sel);
    var list=H.slice(0, 30).map(function(x,i){ var o=x.o, q=qOf(o), sh=q.a?Math.round(q.m/q.a*100):null;
      return '<button type="button" class="v58hr'+(x.stale?' w':'')+'" data-v58h="'+o.ni+'|'+esc(o.name)+'"><span class="n">'+(i+1)+'</span><span class="w"><b>'+esc(short(o.name))+'</b> '+V43.stars(o.star,11)+
        '<span class="mt">'+(o.need?'nhu cầu <b>'+nfmt(Math.round(o.need))+'</b> '+esc(u)+' / năm · ':'')+(o.end?'hợp đồng '+(o.left!=null&&o.left<0?'đã hết ':'đến ')+mEnd(o.end)+' · ':'')+(o.holder&&!/^mani$/i.test(o.holder)?'hãng đang cung cấp: '+esc(o.holder)+' · ':'')+(sh!=null?'MANI '+sh+'%':'')+'</span>'+
        '<span class="mt v58st">'+esc(stepTxt(x))+(x.stale?' · <b class="rd">có kết quả, chưa cập nhật</b>':'')+(o.pic?' · '+esc(o.pic):'')+'</span></span><span class="chev">›</span></button>'; }).join("");
    return priHead()+'<div class="v58pv"><b>'+H.length+'</b> bệnh viện mua '+esc(ln.n.toLowerCase())+' ở '+esc(NEW[sel][0])+' · '+esc(LVS.filter(function(t){ return t[0]===PR.lv; })[0][1].toLowerCase())+' <button class="lnk" type="button" data-v58home="1">‹ Toàn quốc</button></div>'+
      (H.length ? '<div class="v58hl">'+list+'</div>'+(H.length>30?'<div class="cap">+ '+(H.length-30)+' bệnh viện khác. Mở bảng xếp hạng đầy đủ để xem</div>':'')
        : '<div class="empty">Không có bệnh viện nào ở mức này trong tỉnh. Chọn "Tất cả" hoặc loại sản phẩm khác.</div>')+
      '<div class="v58ft"><button class="btn sm" type="button" data-v58full="1">Bảng xếp hạng bệnh viện đầy đủ</button></div>';
  }
  /* thẻ nhỏ ở Tổng quan / Hoạt động Sales: 5 địa bàn (hoặc bệnh viện trong tỉnh) nên tiếp cận trước */
  function priMini(){
    if(!FU.auth()) return '';
    var I=V43.idx(); if(!I){ V43.load(); return ''; }
    var k=curK(), ln=P8.lnOf(k), u=ln.u||"", body='';
    if(sel<0){
      var A=provAgg(k).slice(0,5), mx=A.length?A[0].score:1; if(!A.length) return '';
      body=A.map(function(a,i){ return '<button type="button" class="v58mr" data-v58go="'+a.ni+'"><span class="n">'+(i+1)+'</span><span class="nm">'+esc(NEW[a.ni][0])+'</span><i class="v58bar"><i style="width:'+Math.max(5,Math.round(a.score/mx*100))+'%"></i></i><span class="q">'+(a.n5?'<b class="g5">'+a.n5+' gấp</b> · ':'')+(a.n4?a.n4+' sớm · ':'')+nfmt(Math.round(a.need))+' '+esc(u)+'</span></button>'; }).join("");
    } else {
      var H=hospRank(k, sel).slice(0,5); if(!H.length) return '';
      body=H.map(function(x,i){ var o=x.o; return '<button type="button" class="v58mr" data-v58h="'+o.ni+'|'+esc(o.name)+'"><span class="n">'+(i+1)+'</span><span class="nm">'+esc(short(o.name))+'</span>'+V43.stars(o.star,10)+'<span class="q">'+(o.need?nfmt(Math.round(o.need))+' '+esc(u):'—')+'</span></button>'; }).join("");
    }
    var kc=LN().map(function(x){ return '<button type="button" data-v58k="'+esc(x.k)+'" class="'+(x.k===k?"on":"")+'">'+esc(x.s)+'</button>'; }).join("");
    return '<div class="v58mini"><div class="hd"><b>'+(sel<0?'Tỉnh nên tiếp cận trước':'Bệnh viện nên tiếp cận trước ở '+esc(NEW[sel][0]))+'</b><button class="lnk" type="button" data-v58tab="pri">Xem tất cả ›</button></div>'+
      '<div class="v58kc sm">'+kc+'</div>'+body+'<div class="cap">'+esc(ln.n)+' · '+esc(LVS.filter(function(t){ return t[0]===PR.lv; })[0][1])+' · nhu cầu / năm</div></div>';
  }
  var PRC=["#FDF1EA","#FAD3BF","#F4AC89","#E57F57","#C9532F"];
  function priCol(t){ t=Math.max(0,Math.min(1,t)); var x=Math.sqrt(t)*(PRC.length-1), i=Math.min(PRC.length-2, Math.floor(x)); return shLerp(PRC[i], PRC[i+1], x-i); }
  var LVC={6:"#2C4A5E",5:"#C2410C",4:"#D97706",3:"#CA8A04",2:"#94A3B8",1:"#B6C0CC"};
  function badge(c, lab, col, u){
    var r=(lab.length>2?12:10.5)*u, g=el("g",{"class":"bdg"},G.lbl);
    el("circle",{cx:c[0],cy:c[1],r:r.toFixed(2),stroke:col},g);
    var t=el("text",{x:c[0],y:(c[1]+4*u).toFixed(2),"font-size":((lab.length>2?10:11.5)*u).toFixed(2)},g); t.textContent=lab; return r;
  }
  function names(i, c, r, u, force){ var k=VB0.w/vb.w; if(!(force || k>1.7)) return; var n=el("text",{x:c[0],y:(c[1]+r+15*u).toFixed(2),"class":"lbl","font-size":(12*u).toFixed(2),"stroke-width":(3*u).toFixed(2)},G.lbl); n.textContent=NEW[i][0]; }
  function priPaint(){
    var A=provAgg(curK()), m={}, mx=1e-9; A.forEach(function(a){ m[a.ni]=a; mx=Math.max(mx, a.score); });
    var u=unitPx();
    PROV.forEach(function(P,i){ if(!P) return; var a=m[i]; P.el.setAttribute("fill", a ? priCol(i===sel ? Math.min(0.12, a.score/mx) : a.score/mx) : "var(--land)"); P.el.classList.toggle("out", !SCOPE.inProv(i)); });
    G.lbl.innerHTML=""; G.pulse.innerHTML="";
    PROV.forEach(function(P,i){ if(!P || !P.info.c) return; var a=m[i], c=P.info.c;
      if(i===sel) return;
      if(!a) return; var r=badge(c, String(a.n5+a.n4 || a.nq), a.n5 ? LVC[5] : LVC[4], u); names(i, c, r, u, false); });
  }
  function priDots(){
    if(sel<0) return;
    G.hm.innerHTML="";
    var k=curK(), ln=P8.lnOf(k), H=rowsAll(k).filter(function(x){ return x.o.ni===sel; }), mx=1, u=unitPx(), fs=11.5*u, boxes=[];
    H.forEach(function(x){ mx=Math.max(mx, x.o.need||0); });
    H.sort(function(a,b){ return V43.rk(a.o.star)-V43.rk(b.o.star) || (a.o.need||0)-(b.o.need||0); });
    var lab=H.filter(function(x){ return lvOk(x.o.star); }).slice().sort(function(a,b){ return V43.rk(b.o.star)-V43.rk(a.o.star) || (b.o.need||0)-(a.o.need||0); }).slice(0,10), LB={};
    lab.forEach(function(x){ LB[x.o.ni+"|"+x.o.hk]=1; });
    H.forEach(function(x){
      var o=x.o, h=V43.hOf(o.ni, o.name); if(!h || !h.xy) return;
      var on=lvOk(o.star), r=((on?5.5:3.6)+(on?8:3)*Math.sqrt((o.need||0)/mx))*u, col=on?LVC[o.star]||LVC[1]:"#B6C0CC";
      var g=el("g",{"class":"hm v58d"+(on?"":" off")+(selH&&selH===h?" on":""),"data-h":h.key},G.hm);
      var tt=el("title",{},g); tt.textContent=o.name+" · "+(V43.PRL[o.star]||"")+(o.need?" · nhu cầu "+nfmt(Math.round(o.need))+" "+ln.u+" / năm":"")+(o.end?" · HĐ đến "+mEnd(o.end):"");
      if(selH===h) el("circle",{cx:h.xy[0],cy:h.xy[1],r:(r+4*u).toFixed(2),"class":"ring"},g);
      el("circle",{cx:h.xy[0],cy:h.xy[1],r:r.toFixed(2),"class":"c",stroke:col},g);
      el("circle",{cx:h.xy[0],cy:h.xy[1],r:(r*0.5).toFixed(2),fill:col,stroke:"none"},g);
      if(LB[o.ni+"|"+o.hk]){ var nm=short(o.name), w=nm.length*fs*0.56, hg=fs*1.2, bx=[h.xy[0]+r+3*u, h.xy[1]-hg/2, h.xy[0]+r+3*u+w, h.xy[1]+hg/2];
        if(!boxes.some(function(b){ return !(bx[2]<b[0]||bx[0]>b[2]||bx[3]<b[1]||bx[1]>b[3]); })){ boxes.push(bx);
          var t=el("text",{x:bx[0].toFixed(2),y:(h.xy[1]+fs*0.36).toFixed(2),"font-size":fs.toFixed(2),"stroke-width":(3*u).toFixed(2)},g); t.textContent=nm; } }
    });
  }
  function priLegend(L){
    var ramp='<span class="ramp" style="width:150px">'+[0.02,0.12,0.3,0.6,1].map(function(t){ return '<i style="background:'+priCol(t)+'"></i>'; }).join("")+'</span>';
    var dots=[5,4,3].map(function(s){ return '<div class="row"><svg width="18" height="18" aria-hidden="true"><circle cx="9" cy="9" r="6" fill="#fff" stroke="'+LVC[s]+'" stroke-width="2.5"/><circle cx="9" cy="9" r="3" fill="'+LVC[s]+'"/></svg> '+V43.PRL[s]+'</div>'; }).join("");
    lgWrap(L, '<div class="row"><b>Ưu tiên tiếp cận · '+esc(P8.lnOf(curK()).n)+'</b></div><div class="row">'+ramp+'</div><div class="row" style="color:var(--t3)">Đậm hơn = nhu cầu cần tiếp cận lớn hơn · số = bệnh viện gấp + sớm</div>'+(sel>=0?dots:''));
  }
  TIPP=function(i){
    if(TAB==="pri" && V43.idx()){ var a=provAgg(curK()).filter(function(x){ return x.ni===i; })[0], ln=P8.lnOf(curK());
      if(!a) return '<b>'+esc(NEW[i][0])+'</b><br><span class="m">Không có bệnh viện mua '+esc(ln.n.toLowerCase())+' ở mức đang chọn</span>';
      var tp=a.top.slice().sort(function(x,y){ return V43.rk(y.o.star)-V43.rk(x.o.star) || (y.o.need||0)-(x.o.need||0); }).slice(0,3);
      return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+esc(ln.n)+'</span><br>Gấp <b>'+a.n5+'</b> · Sớm <b>'+a.n4+'</b> · nhu cầu <b>'+nfmt(Math.round(a.need))+'</b> '+esc(ln.u)+' / năm'+
        tp.map(function(x){ return '<br><span class="m">'+esc(short(x.o.name))+' · '+(V43.PRL[x.o.star]||"")+'</span>'; }).join("")+'<div class="m">Bấm để xem xếp hạng bệnh viện</div>'; }
    if(TAB==="nt" && DENT){ return NT.tip(i); }
    return "";
  };

  /* ── ④ NHÀ THẦU TRÚNG THẦU (nha khoa) ── */
  var NT=(function(){
    var LEGAL=/\b(cong ty|cty|tnhh|trach nhiem huu han|co phan|cp|mtv|mot thanh vien|thuong mai|tm|dich vu|dv|xuat nhap khau|xnk|san xuat|sx|va|vn)\b/g;
    var BK={};
    function bk(nm){ var s=String(nm||""); if(s in BK) return BK[s]; var k=nw(s).replace(LEGAL," ").replace(/\s+/g," ").trim(); BK[s]=k||nw(s)||"?"; return BK[s]; }
    function shortB(nm){ var s0=String(nm||""), s1=s0.replace(/^\s*(công ty|cty)\s+((trách nhiệm hữu hạn|tnhh|cổ phần|cp)\s*)?((một thành viên|mtv)\s*)?/i,"").trim(); return s1.length>=3 ? s1 : s0; }
    var NPPRE=[[/\bmeci\b/,"Meci"],[/\b(spi|s p i)\b/,"S.P.I"],[/\bnam dung\b/,"Nam Dũng"],[/\bviet thai\b/,"Việt Thái"]];
    function mmh(k){ for(var i=0;i<NPPRE.length;i++) if(NPPRE[i][0].test(k)) return NPPRE[i][1]; return ""; }
    var MANI_LINE={ handfile:"Trâm tay MANI (K-Files, H-Files, Reamers)", jizai:"Trâm máy JIZAI", rotary:"Trâm máy JIZAI", obt:"Lentulo / dụng cụ trám bít MANI", diaburs:"Mũi khoan kim cương DIA-BURS",
      carbide:"Mũi khoan Carbide / Surgical burs MANI", suture:"Chỉ khâu nha khoa MANI", composite:"Composite MMG", bond:"Mani Bond", bleach:"Tẩy trắng Mani Bleach" };
    var PAL=["#2563EB","#0E8C7E","#B4532A","#7C3AED","#C2410C","#0891B2","#BE185D","#4D7C0F"];
    var S={ k:"", q:"", n:30 };   /* k = nhà thầu đang xem (khoá) */
    var _io0=itOk0;
    itOk0=function(it){ return _io0(it) && (!S.k || F.view!=="win" || bk(it.winner)===S.k); };
    function agg(o){
      o=o||{}; var B={}, PB={}, T={ v:0, q:0 };
      PKGS.forEach(function(p){
        if(p.npp!=="KQTT" || p.res!=="Win" || p.ni<0 || !SCOPE.inProv(p.ni, p.oi, p.h&&p.h.name)) return;
        if(F.own!=="all" && !ownOk(isPv(p.h&&p.h.f))) return;
        if(!o.all && !inPeriod(p)) return;
        if(o.ni!=null && o.ni>=0 && p.ni!==o.ni) return;
        p.items.forEach(function(it){
          if(it.result!=="Win" || !_io0(it) || !String(it.winner||"").trim()) return;
          var k=bk(it.winner); if(o.k && k!==o.k) return;
          var v=+it.value||0, q=+it.qty||0, mn=isMani(it);
          var b=B[k]=B[k]||{ k:k, nm:{}, v:0, q:0, pk:{}, pv:{}, h:{}, g:{}, mv:0, mi:[], ev:0, eg:{}, reg:{B:0,T:0,N:0}, last:"", its:[] };
          b.nm[it.winner]=(b.nm[it.winner]||0)+1; b.v+=v; b.q+=q; b.pk[p.key]=1; b.pv[p.ni]=(b.pv[p.ni]||0)+v;
          if(p.h){ var hh=b.h[p.h.key]=b.h[p.h.key]||{ h:p.h, v:0, n:{} }; hh.v+=v; hh.n[p.key]=1; }
          var gg=b.g[it.g]=b.g[it.g]||{ v:0, q:0, m:0 }; gg.v+=v; gg.q+=q; if(mn) gg.m+=v;
          b.reg[NEW[p.ni][1]]=(b.reg[NEW[p.ni][1]]||0)+v;
          if(mn){ b.mv+=v; b.mi.push({ p:p, it:it }); }
          else if(it.g!=="other"){ b.ev+=v; var e=b.eg[it.g]=b.eg[it.g]||{ v:0, q:0, br:{} }; e.v+=v; e.q+=q; var br=String(it.brand||it.mfr||"Chưa rõ hãng").trim()||"Chưa rõ hãng"; e.br[br]=(e.br[br]||0)+v; }
          var d=p.approve||(p.sk?String(p.sk):""); if(d>b.last) b.last=d;
          if(o.k) b.its.push({ p:p, it:it, d:d });
          var pb=PB[p.ni]=PB[p.ni]||{}; pb[k]=(pb[k]||0)+v;
          T.v+=v; T.q+=q;
        });
      });
      var L=Object.keys(B).map(function(k){ var b=B[k]; var caps=function(x){ return x===x.toUpperCase() ? 1 : 0; }; b.name=Object.keys(b.nm).sort(function(x,y){ return caps(x)-caps(y) || b.nm[y]-b.nm[x] || x.length-y.length; })[0]; b.npk=Object.keys(b.pk).length; b.npv=Object.keys(b.pv).length; b.nh=Object.keys(b.h).length; b.mmh=mmh(k); return b; })
        .sort(function(a,b){ return b.v-a.v || b.npk-a.npk; });
      return { L:L, PB:PB, T:T };
    }
    var AC={ sig:"", d:null };
    function nat(){   /* toàn quốc trong kỳ + bộ lọc loại SP (đệm theo bộ lọc) */
      var sig=[F.pk, F.type, F.own, SCOPE.pic(), PKGS.length].join("|");
      if(AC.sig!==sig){ AC.sig=sig; AC.d=agg({}); }
      return AC.d;
    }
    function colors(){ var D=nat(), m={}; D.L.slice(0, PAL.length).forEach(function(b,i){ m[b.k]=PAL[i]; }); return m; }
    function leaderOf(i){ var pb=nat().PB[i]; if(!pb) return null; var t=0, best=null; Object.keys(pb).forEach(function(k){ t+=pb[k]; if(!best || pb[k]>pb[best]) best=k; }); return best ? { k:best, v:pb[best], t:t, n:Object.keys(pb).length } : null; }
    function byK(){ var m={}; nat().L.forEach(function(b){ m[b.k]=b; }); return m; }
    function tag(b){ return b.mmh ? '<span class="v58tg m" title="Nhà phân phối / đại lý của MMH">NPP của MMH · '+esc(b.mmh)+'</span>' : ''; }
    function grpChips(){
      var D=agg({ ni:sel, all:false }), have={};
      PKGS.forEach(function(p){ if(p.npp!=="KQTT" || p.res!=="Win" || !inPeriod(p) || (sel>=0 && p.ni!==sel)) return; p.items.forEach(function(it){ if(it.winner) have[it.g]=1; }); });
      var opts=[["all","Mọi sản phẩm"]].concat(GR.filter(function(g){ return have[g.k] && g.k!=="other"; }).map(function(g){ return [g.k, g.name]; }));
      return '<div class="v58kc" role="tablist" aria-label="Loại sản phẩm">'+opts.map(function(o){ var on=(F.type===o[0]) || (o[0]==="all" && (F.type==="all"||F.type==="dao"||F.type==="chi"));
        return '<button type="button" data-v58g="'+o[0]+'" class="'+(on?"on":"")+'">'+esc(o[1])+'</button>'; }).join("")+'</div>';
    }
    function listHtml(){
      var D=agg({ ni:sel }), C=colors(), q=nw(S.q), L=D.L.filter(function(b){ return !q || SM.ok(S.q, b.name) || b.k.indexOf(q)>=0; });
      var top3=D.L.slice(0,3).reduce(function(a,b){ return a+b.v; },0);
      var head=grpChips()+'<div class="v58sum"><div><b>'+D.L.length+'</b><span>nhà thầu trúng</span></div><div><b>'+vnd(D.T.v)+'</b><span>giá trị trúng</span></div><div><b>'+(D.T.v?Math.round(top3/D.T.v*100):0)+'%</b><span>3 nhà thầu dẫn đầu</span></div><div><b>'+D.L.filter(function(b){ return b.mv>0; }).length+'</b><span>đã trúng hàng MANI</span></div></div>';
      var reg='';
      if(sel<0){
        reg='<div class="v58rg">'+["B","T","N"].map(function(r){ var L3=D.L.filter(function(b){ return b.reg[r]>0; }).sort(function(a,b){ return b.reg[r]-a.reg[r]; }).slice(0,3), t=D.L.reduce(function(a,b){ return a+(b.reg[r]||0); },0);
          return '<div><span class="t">'+REGION[r]+'</span>'+(L3.length?L3.map(function(b,i){ return '<button type="button" data-v58b="'+esc(b.k)+'"><i style="background:'+(C[b.k]||"#94A3B8")+'"></i><span class="nm">'+(i+1)+'. '+esc(shortB(b.name))+'</span><span class="q">'+(t?Math.round(b.reg[r]/t*100):0)+'%</span></button>'; }).join(""):'<span class="z">—</span>')+'</div>'; }).join("")+'</div>';
      }
      var rows=L.slice(0, S.n).map(function(b,i){ var sh=D.T.v?Math.round(b.v/D.T.v*100):0, eq=b.v?Math.round(b.ev/b.v*100):0;
        return '<tr data-v58b="'+esc(b.k)+'" role="button" tabindex="0"><td class="n"><i class="v58sw2" style="background:'+(C[b.k]||"#CBD5E1")+'"></i>'+(D.L.indexOf(b)+1)+'</td><td><b title="'+esc(b.name)+'">'+esc(shortB(b.name))+'</b> '+tag(b)+'<div class="mt">'+b.npv+' tỉnh · '+b.nh+' bệnh viện · '+b.npk+' gói</div></td>'+
          '<td class="r"><b>'+vnd(b.v)+'</b><div class="mt">'+sh+'%</div></td><td class="r">'+(b.mv?'<b class="mn">'+vnd(b.mv)+'</b>':'<span class="z">chưa</span>')+'</td><td class="r">'+(b.ev?vnd(b.ev)+'<div class="mt">'+eq+'% giá trị</div>':'<span class="z">—</span>')+'</td></tr>'; }).join("");
      var tb=L.length ? '<div class="v58tw"><table class="v58tb"><thead><tr><th>#</th><th>Nhà thầu</th><th class="r">Giá trị trúng</th><th class="r">Hàng MANI</th><th class="r" title="Hàng hãng khác thuộc nhóm sản phẩm MANI / MMG đang bán">Tương đương</th></tr></thead><tbody>'+rows+'</tbody></table></div>'+
        (L.length>S.n?'<button class="lnk" type="button" data-v58ntmore="1">Xem thêm '+(L.length-S.n)+' nhà thầu</button>':'') : '<div class="empty">Không có nhà thầu nào'+(q?' khớp "'+esc(S.q)+'"':' trúng thầu trong kỳ / bộ lọc')+'.</div>';
      return head+reg+'<input class="search" id="v58ntq" type="search" placeholder="Tìm nhà thầu…" value="'+esc(S.q)+'" aria-label="Tìm nhà thầu">'+
        '<div class="cap v58how">Bấm 1 nhà thầu: bản đồ chỉ hiện gói nhà thầu đó trúng, cho biết đã trúng hàng MANI chưa và đã trúng hàng nào tương đương MANI. Trên bản đồ, mỗi tỉnh tô màu theo nhà thầu dẫn đầu (giá trị trúng thầu).</div>'+tb;
    }
    function detailHtml(){
      var all=agg({ k:S.k, all:true }).L[0], D=agg({ k:S.k, ni:sel }), b=D.L[0], natL=nat().L, rk=0;
      natL.forEach(function(x,i){ if(x.k===S.k) rk=i+1; });
      var nm=(b||all||{}).name||S.k;
      var head='<div class="v58bh"><button class="lnk" type="button" data-v58b="">‹ Danh sách nhà thầu</button></div><h3 class="v58bn" title="'+esc(nm)+'">'+esc(nm)+'</h3>'+
        '<div class="v58bt">'+((b||all)&&(b||all).mmh?tag(b||all):'<span class="v58tg">Chưa là nhà phân phối của MMH</span>')+(rk?'<span class="v58tg">Hạng '+rk+' toàn quốc trong kỳ</span>':'')+(sel>=0?'<span class="v58tg">'+esc(NEW[sel][0])+' <button type="button" data-v58home="1" aria-label="Xem toàn quốc">×</button></span>':'')+'</div>';
      if(!b) return head+'<div class="empty">Nhà thầu này không có gói trúng trong kỳ / bộ lọc đang chọn'+(sel>=0?' ở '+esc(NEW[sel][0]):'')+'. Đổi kỳ sang "Mọi năm" để xem lịch sử.</div>';
      var kp='<div class="v58sum"><div><b>'+vnd(b.v)+'</b><span>giá trị trúng</span></div><div><b>'+b.npk+'</b><span>gói</span></div><div><b>'+b.nh+'</b><span>bệnh viện</span></div><div><b>'+b.npv+'</b><span>tỉnh</span></div></div>';
      /* quan hệ với MANI */
      var mani;
      if(b.mv>0){ var mL={}; b.mi.forEach(function(x){ var key=x.it.g; var y=mL[key]=mL[key]||{ v:0, q:0, nm:{} }; y.v+=+x.it.value||0; y.q+=+x.it.qty||0; y.nm[x.it.pname||x.it.code]=1; });
        mani='<div class="v58box ok"><b>Đã trúng hàng MANI: '+vnd(b.mv)+'</b> <span class="cap">('+Math.round(b.mv/b.v*100)+'% giá trị trúng thầu)</span><ul>'+Object.keys(mL).map(function(g){ var y=mL[g]; return '<li>'+esc(GK[g]?GK[g].name:g)+' · '+nfmt(y.q)+' · '+vnd(y.v)+'<div class="mt">'+esc(Object.keys(y.nm).slice(0,3).join(" · "))+'</div></li>'; }).join("")+'</ul></div>'; }
      else if(all && all.mv>0) mani='<div class="v58box mid"><b>Kỳ này chưa trúng hàng MANI</b>, nhưng đã từng trúng hàng MANI (mọi năm): '+vnd(all.mv)+'.</div>';
      else mani='<div class="v58box no"><b>Chưa từng trúng hàng MANI</b> (trong dữ liệu kết quả trúng thầu nha khoa mọi năm).</div>';
      var eqk=Object.keys(b.eg).sort(function(x,y){ return b.eg[y].v-b.eg[x].v; });
      var eq=eqk.length ? '<h4>Hàng hãng khác tương đương sản phẩm MANI / MMG</h4><div class="v58tw"><table class="v58tb"><thead><tr><th>Nhóm</th><th>Hãng nhà thầu đã trúng</th><th class="r">SL</th><th class="r">Giá trị</th></tr></thead><tbody>'+eqk.map(function(g){ var e=b.eg[g], br=Object.keys(e.br).sort(function(x,y){ return e.br[y]-e.br[x]; });
        return '<tr><td><b>'+esc(GK[g]?GK[g].name:g)+'</b><div class="mt">MANI có: '+esc(MANI_LINE[g]||"—")+'</div></td><td>'+esc(br.slice(0,3).join(", "))+(br.length>3?' +'+(br.length-3):'')+'</td><td class="r">'+nfmt(e.q)+'</td><td class="r"><b>'+vnd(e.v)+'</b></td></tr>'; }).join("")+'</tbody></table></div>' : '';
      var tips=[];
      if(b.mmh) tips.push("Đang là nhà phân phối / đại lý của MMH. Theo dõi để chuyển phần hàng hãng khác sang hàng MANI.");
      else if(b.ev>0) tips.push("Chưa là nhà phân phối của MMH, trúng "+vnd(b.ev)+" hàng hãng khác thuộc nhóm MANI có. Có thể mời làm đại lý hoặc chào hàng MANI tương đương.");
      if(b.npv>=3) tips.push("Trúng ở "+b.npv+" tỉnh ("+["B","T","N"].filter(function(r){ return b.reg[r]>0; }).map(function(r){ return REGION[r]; }).join(", ")+").");
      var adv=tips.length ? '<div class="v58box tip"><b>Gợi ý</b><ul>'+tips.map(function(t){ return '<li>'+esc(t)+'</li>'; }).join("")+'</ul></div>' : '';
      var pv=Object.keys(b.pv).map(function(i){ return { i:+i, v:b.pv[i] }; }).sort(function(x,y){ return y.v-x.v; }), pmx=pv.length?pv[0].v:1;
      var pvH='<h4>Tỉnh trúng thầu</h4><div class="bars">'+pv.slice(0,12).map(function(x){ return '<div class="r click" data-p="'+x.i+'" role="button" tabindex="0"><span>'+esc(NEW[x.i][0])+'</span><span class="bar"><i style="width:'+(x.v/pmx*100)+'%;background:'+NPP.KQTT.color+'"></i></span><span class="num">'+vnd(x.v)+'</span></div>'; }).join("")+'</div>';
      var hs=Object.keys(b.h).map(function(k){ return b.h[k]; }).sort(function(x,y){ return y.v-x.v; });
      var hH='<h4>Bệnh viện ('+hs.length+')</h4><div class="v58hl">'+hs.slice(0,15).map(function(x){ return '<button type="button" class="v58hr" data-h="'+esc(x.h.key)+'"><span class="w"><b>'+esc(short(x.h.name))+'</b><span class="mt">'+esc(NEW[x.h.ni][0])+' · '+Object.keys(x.n).length+' gói</span></span><span class="q">'+vnd(x.v)+'</span><span class="chev">›</span></button>'; }).join("")+'</div>'+(hs.length>15?'<div class="cap">+ '+(hs.length-15)+' bệnh viện khác</div>':'');
      var its=b.its.slice().sort(function(x,y){ return String(y.d).localeCompare(String(x.d)); }).slice(0,10);
      var rec='<h4>Mặt hàng trúng gần đây</h4><div class="v58hl">'+its.map(function(x){ var it=x.it, mn=isMani(it);
        return '<div class="v58it"><b>'+esc(String(it.pname||it.code).slice(0,70))+'</b>'+(mn?' <span class="v58tg mn">MANI</span>':'')+'<div class="mt">'+esc(short(x.p.hospital))+' · '+(x.p.approve?d2(x.p.approve):'')+' · '+esc(it.brand||it.mfr||"")+' · '+nfmt(it.qty)+' × '+vnd(it.price)+'</div></div>'; }).join("")+'</div>';
      return head+kp+mani+eq+adv+pvH+hH+rec;
    }
    function html(){ return S.k ? detailHtml() : listHtml(); }
    function paint(){   /* chưa chọn nhà thầu: tô tỉnh theo nhà thầu dẫn đầu */
      if(S.k) return;
      var C=colors(), u=unitPx();
      PROV.forEach(function(P,i){ if(!P) return; var l=leaderOf(i); P.el.setAttribute("fill", l ? mix(C[l.k]||"#94A3B8", 0.35+0.5*(l.t?l.v/l.t:0)) : "var(--land)"); });
      G.lbl.innerHTML=""; G.pulse.innerHTML="";
      PROV.forEach(function(P,i){ if(!P || !P.info.c) return; var c=P.info.c, l=leaderOf(i);
        if(i===sel) return;
        if(!l) return; var r=badge(c, String(l.n), C[l.k]||"#94A3B8", u); names(i, c, r, u, false); });
    }
    function legend(L){
      if(S.k){ var b=byK()[S.k]; lgWrap(L, '<div class="row"><b>Nhà thầu: '+esc(shortB(b?b.name:S.k))+'</b></div><div class="row" style="color:var(--t3)">Tỉnh / bệnh viện nhà thầu này trúng · đậm hơn = giá trị cao hơn</div>'); return; }
      var C=colors(), D=nat();
      lgWrap(L, '<div class="row"><b>Nhà thầu dẫn đầu từng tỉnh</b></div>'+D.L.slice(0, PAL.length).map(function(b){ return '<div class="row"><span class="ramp" style="width:16px"><i style="background:'+C[b.k]+'"></i></span> '+esc(shortB(b.name)).slice(0,34)+'</div>'; }).join("")+
        '<div class="row"><span class="ramp" style="width:16px"><i style="background:#94A3B8"></i></span> Nhà thầu khác</div><div class="row" style="color:var(--t3)">Đậm hơn = dẫn đầu rõ hơn · số = số nhà thầu trúng ở tỉnh</div>');
    }
    function tip(i){
      if(S.k) return "";
      var pb=nat().PB[i]; if(!pb) return '<b>'+esc(NEW[i][0])+'</b><br><span class="m">Chưa có gói trúng nha khoa trong kỳ</span>';
      var M=byK(), t=0, L=Object.keys(pb).map(function(k){ t+=pb[k]; return { k:k, v:pb[k] }; }).sort(function(a,b){ return b.v-a.v; });
      return '<b>'+esc(NEW[i][0])+'</b> <span class="m">· '+L.length+' nhà thầu trúng · '+vnd(t)+'</span>'+L.slice(0,4).map(function(x,j){ var b=M[x.k]; return '<br>'+(j+1)+'. '+esc(shortB(b?b.name:x.k)).slice(0,40)+' <b>'+Math.round(x.v/t*100)+'%</b>'+(b&&b.mmh?' <span class="m">(NPP của MMH)</span>':''); }).join("")+'<div class="m">Bấm để xem nhà thầu ở tỉnh này</div>';
    }
    function mini(){
      var D=agg({ ni:sel }); if(!D.L.length) return '';
      return '<div class="v58mini"><div class="hd"><b>Nhà thầu trúng nhiều nhất'+(sel>=0?' ở '+esc(NEW[sel][0]):'')+'</b><button class="lnk" type="button" data-v58tab="nt">Xem tất cả ›</button></div>'+
        D.L.slice(0,5).map(function(b,i){ return '<button type="button" class="v58mr" data-v58b="'+esc(b.k)+'"><span class="n">'+(i+1)+'</span><span class="nm">'+esc(shortB(b.name))+(b.mmh?' <span class="v58tg m">NPP của MMH</span>':b.mv?' <span class="v58tg mn">có MANI</span>':'')+'</span><span class="q">'+vnd(b.v)+'</span></button>'; }).join("")+'</div>';
    }
    function focus(k){ S.k=k||""; S.n=30; if(S.k) TAB="nt"; AC.sig=""; refresh(); fchips(); if(S.k){ SB.scrollTop=0; if(MQ.matches) SHEET.to("half"); } }
    return { html:html, paint:paint, legend:legend, tip:tip, mini:mini, focus:focus, S:S, bk:bk, agg:agg, nat:nat, on:function(){ return !!S.k; } };
  })();

  /* ── MÓC VÀO APP ── */
  var _cm=cmOn;
  cmOn=function(){ return _cm() && !(TAB==="pri" || (DENT && (TAB==="nt" || NT.on()))); };
  var _ph=panelHtml;
  panelHtml=function(){ if(TAB==="pri") return priHtml(); if(TAB==="nt") return DENT ? NT.html() : ""; return _ph.apply(this, arguments); };
  var _pb=paintBubbles;
  paintBubbles=function(){ var r=_pb.apply(this, arguments); try{ if(priOn()) priDots(); }catch(err){ console.warn("v58 dots", err); } return r; };
  var _pm=paintMap;
  paintMap=function(){ document.body.classList.toggle("v58tab", F.view==="win" && (TAB==="pri" || (DENT && (TAB==="nt" || NT.on())))); var r=_pm.apply(this, arguments); try{ if(priOn() && V43.idx()) priPaint(); else if(DENT && winOn() && TAB==="nt") NT.paint(); }catch(err){ console.warn("v58 map", err); } return r; };
  var _pl=paintLegend;
  paintLegend=function(){ var L=document.getElementById("legend");
    try{ if(priOn() && V43.idx()) return priLegend(L); if(DENT && winOn() && (TAB==="nt" || NT.on())) return NT.legend(L); }catch(err){ console.warn("v58 lg", err); }
    return _pl.apply(this, arguments); };
  var _fc=fchips;
  fchips=function(){ var r=_fc.apply(this, arguments);
    try{ if(DENT && NT.on() && F.view==="win"){ var box=document.getElementById("fchips"), b=NT.agg({ k:NT.S.k, all:true }).L[0];
      box.insertAdjacentHTML("beforeend", '<span class="fc v58fc"><span>Nhà thầu: <b>'+esc(b?String(b.name).replace(/^\s*công ty\s+(tnhh|cổ phần|cp)\s*/i,""):NT.S.k).slice(0,40)+'</b></span><button type="button" data-v58b="" aria-label="Bỏ lọc nhà thầu" title="Bỏ lọc">×</button></span>'); box.hidden=false; hdrH(); } }catch(_){}
    return r; };
  var _rs=renderSide;
  renderSide=function(){
    var r=_rs.apply(this, arguments);
    try{
      if(F.view==="win" && !selH && TAB==="ov" && !(typeof NEWS!=="undefined" && NEWS.on())){
        var tb=SB.querySelector(".stabs"), mh="";
        if(mh){ if(tb) tb.insertAdjacentHTML("afterend", mh); else SB.insertAdjacentHTML("afterbegin", mh); }
      }
      if(F.view==="act" && !selH && !(typeof NEWS!=="undefined" && NEWS.on()) && !SB.querySelector(".v58mini")){
        var mh2=priMini(); if(mh2) SB.insertAdjacentHTML("afterbegin", mh2);
      }
    }catch(err){ console.warn("v58 side", err); }
    return r;
  };
  /* kho Bệnh viện × sản phẩm / Theo dõi thầu về sau ⇒ vẽ lại tab Ưu tiên, thẻ nhỏ */
  var SIG="";
  setInterval(function(){
    var I=V43.idx(), sig=(I?I.rows.length:0)+"|"+((FU._S&&FU._S.ver)||0);
    if(sig===SIG) return; var first=!SIG; SIG=sig; if(first && !I) return;
    if((F.view==="win" && (TAB==="pri" || TAB==="ov")) || F.view==="act"){ if(!selH){ var st=SB.scrollTop; renderSide(); SB.scrollTop=st; } if(priOn()) paintMap(); }
  }, 1500);
  function goTab(t){ TAB=t; if(t==="pri") V43.load(); computeStats(); paintMap(); renderSide(); fchips(); SB.scrollTop=0; }
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-v58k],[data-v58lv],[data-v58more],[data-v58full],[data-v58home],[data-v58h],[data-v58go],[data-v58tab],[data-v58b],[data-v58g],[data-v58ntmore]"); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    var d=b.dataset;
    if(d.v58k){ PR.k=d.v58k; PR.n=40; prSave(); if(TAB!=="pri" && TAB!=="ov" && F.view!=="act") TAB="pri"; paintMap(); renderSide(); return; }
    if(d.v58lv){ PR.lv=d.v58lv; PR.n=40; prSave(); paintMap(); renderSide(); return; }
    if(d.v58more){ PR.n+=40; renderSide(); return; }
    if(d.v58full){ try{ P8._R.k=curK(); P8._R.lv=PR.lv==="5"?"5":"all"; P8.save(); }catch(_){} P8.open(); return; }
    if(d.v58home){ selectProv(-1); return; }
    if(d.v58go){ if(F.view==="win") TAB="pri"; selectProv(+d.v58go); return; }
    if(d.v58h){ var p=d.v58h.indexOf("|"); try{ sessionStorage.setItem("tm_dtab","tt"); }catch(_){} selectHosp(V43.hOf(+d.v58h.slice(0,p), d.v58h.slice(p+1))); return; }
    if(d.v58tab){ if(F.view!=="win"){ F.view="win"; try{ localStorage.setItem("tm_view","win"); }catch(_){} renderFilters(); } goTab(d.v58tab); return; }
    if(d.v58b!=null){ if(F.view!=="win"){ F.view="win"; renderFilters(); } NT.focus(d.v58b); return; }
    if(d.v58g){ setType(d.v58g); renderFilters(); refresh(); return; }
    if(d.v58ntmore){ NT.S.n+=30; renderSide(); return; }
  }, true);
  /* đổi tab Thị trường thầu ⇒ bản đồ đổi theo (tab cũ chỉ vẽ lại bảng bên) */
  SB.addEventListener("click", function(e){ var t=e.target.closest(".stabs [data-tab]"); if(!t) return; setTimeout(function(){ if(t.dataset.tab==="pri") V43.load(); paintMap(); fchips(); }, 0); });
  SB.addEventListener("input", function(e){ if(e.target.id!=="v58ntq") return; NT.S.q=e.target.value; clearTimeout(NT.S.t); NT.S.t=setTimeout(function(){ var pos=e.target.selectionStart; renderSide(); var q=document.getElementById("v58ntq"); if(q){ q.focus(); try{ q.setSelectionRange(pos,pos); }catch(_){} } }, 250); });
  return { NT:NT, pri:{ html:priHtml, agg:provAgg, rank:hospRank, S:PR, mini:priMini }, prefetch:prefetch, placeV:placeV };
})();
/* ═════════ v66 (14/12/2026, người dùng: "phần giữa phải đập vào mắt: địa bàn nào cần follow up sát sườn, mang lại bao nhiêu tiền, cơ hội nằm ở đâu;
   bỏ Tổng hợp Sales / Xếp hạng BV, gộp vào phần giữa; bản đồ thu nhỏ, bấm tỉnh ra danh sách cùng tỉnh; có Smart Search")
   Tab đầu tiên "Cần follow up" (mặc định) ở Bản đồ thị trường: mỗi chủ đầu tư 1 dòng — mức gấp (theo hạn hợp đồng / mời thầu / kế hoạch), tiền / năm theo giá MMH
   (cơ hội = phần hãng khác giữ, đang có = doanh số MANI), lý do, dòng hàng + nhu cầu, tình trạng Sales (đã cập nhật · đã tiếp cận). Nguồn: V43 (kho Bệnh viện × sản phẩm, wMkFac v1.2 opp / needV),
   Theo dõi thầu (updOf), CRM (rchOf). Tìm thông minh: bỏ dấu, viết tắt (bv, ttyt, hcm…), khớp tên · tỉnh · PIC · hãng đang giữ. */
var V66=(function(){
  var FL={ q:"", g:"", lv:"hot", only:false, n:40 }; try{ var sv=JSON.parse(localStorage.getItem("tm_v66"+(DENT?"d":""))||"null"); if(sv){ FL.g=sv.g||""; FL.lv=sv.lv||"hot"; FL.only=!!sv.only; } }catch(_){}
  function save(){ try{ localStorage.setItem("tm_v66"+(DENT?"d":""), JSON.stringify({ g:FL.g, lv:FL.lv, only:FL.only })); }catch(_){} }
  /* v69 (17/12/2026): gói đã ra hồ sơ mời thầu / đã mở thầu ⇒ mục riêng "Theo dõi KQ" (b6), không còn tính Gấp / Sớm */
  var BAND=[[5,"Gấp","Có kế hoạch lựa chọn nhà thầu mới · hợp đồng đã hết hoặc hết trong 3 tháng (chưa ra hồ sơ)","b5"],[6,"Chờ kết quả","Đã ra hồ sơ mời thầu hoặc đã mở thầu, chờ kết quả","b6"],[4,"Sớm","Hợp đồng hết trong 3–6 tháng","b4"],[3,"Chuẩn bị","Hợp đồng hết trong 6–12 tháng","b3"],[2,"Còn xa","Hợp đồng còn trên 12 tháng","b2"],[1,"Chưa rõ hạn","Chưa rõ thời hạn hợp đồng","b1"]];
  var AB={ bv:"benh vien", bvdk:"benh vien da khoa", tp:"thanh pho", hcm:"ho chi minh", tphcm:"thanh pho ho chi minh", sg:"ho chi minh", hn:"ha noi", rhm:"rang ham mat", ttyt:"trung tam y te", dk:"da khoa", tw:"trung uong", dn:"da nang", syt:"so y te" };
  function fo(s){ return String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").replace(/[đĐ]/g,"d").toLowerCase(); }
  function toks(q){ return fo(q).replace(/[^a-z0-9 ]+/g," ").split(/\s+/).filter(Boolean).reduce(function(a,t){ return a.concat((AB[t]||t).split(" ")); },[]); }
  function hay(s){ return " "+fo(s).replace(/[^a-z0-9]+/g," ").trim()+" "; }
  function match(T, h){ if(T.indexOf("ham")<0) h=h.replace(/ ham mat /g," hammat "); return T.every(function(t){ return h.indexOf(" "+t)>=0; }); }
  function money(usd){ return usd ? vnd(usd*USD_RATE) : "—"; }
  function mEnd(iso){ var p=String(iso||"").split("-"); return p.length>=2 ? p[1]+"/"+p[0] : (iso||""); }
  function dd(iso){ var p=String(iso||"").slice(0,10).split("-"); return p.length===3 ? p[2]+"/"+p[1] : ""; }
  function daysAgo(iso){ return iso ? Math.round((Date.parse(NOW+"T00:00:00Z")-Date.parse(String(iso).slice(0,10)+"T00:00:00Z"))/864e5) : null; }
  function gName(k){ if(DENT) return MTR(k); try{ return (COV.G5.filter(function(g){ return g[0]===k; })[0]||[])[1]||k; }catch(_){ return k; } }
  function gk(o){ return DENT ? (o.gr||o.g) : o.g; }
  function gUnit(k){ if(DENT) return /chỉ/i.test(k)?'sợi':/composite/i.test(k)?'tuýp':/keo|bond/i.test(k)?'lọ':'cái'; try{ return (COV.G5.filter(function(g){ return g[0]===k; })[0]||[])[2]||""; }catch(_){ return ""; } }
  function rawRows(){ var I=V43.idx(); if(!I) return null;
    return I.rows; }
  function hosps(){
    var R=rawRows(); if(!R) return null;
    var H={};
    R.forEach(function(o){ if(!SCOPE.inProv(o.ni,"",o.name)) return; if(SCOPE.pic() && o.pic && o.pic!==SCOPE.own()) return; if(window.TMG && TMG.on){ if(DENT ? (TMG.dk && TMG.dk.indexOf(o.dk)<0) : (TMG.g5 && o.g!==TMG.g5)) return; } else if(FL.g && gk(o)!==FL.g) return;
      var k=o.ni+"|"+o.hk, x=H[k]||(H[k]={ k:k, ni:o.ni, name:o.name, pic:o.pic, rows:[], star:0, opp:0, rev:0, needV:0 });
      x.rows.push(o); x.star=V43.mx(x.star, o.star||0); x.opp+=o.opp||0; x.rev+=o.rev||0; x.needV+=o.needV||0; });
    return Object.keys(H).map(function(k){ var x=H[k];
      x.fk=x.rows.filter(function(o){ return o.star===6; }); x.sG=x.rows.reduce(function(a,o){ return o.star===6 ? a : Math.max(a, o.star||0); },0);
      x.u=V43.updOf(x.ni, x.name); x.r=V43.rchOf(x.ni, x.name); x.ra=x.r ? daysAgo(x.r.d) : null; x.rc=x.ra!=null && x.ra<=60;
      var gR=x.rows.filter(function(o){ return o.star!==6; }), st=gR.map(function(o){ return o.st; }), lf=gR.filter(function(o){ return o.left!=null; }).sort(function(a,b){ return a.left-b.left; })[0];
      x.whyK=fkWhy(x.fk);
      x.why = st.indexOf("M")>=0 ? ["m","Đang mời thầu"+(function(){ var o=x.rows.filter(function(r){ return r.st==="M"; })[0]; var m=/đóng ([0-9-]{10})/.exec(o&&o.open||""); return m?" · đóng "+dd(m[1]):""; })()]
        : st.indexOf("K")>=0 ? ["k","Có kế hoạch thầu mới · chưa ra HSMT"]
        : st.indexOf("B")>=0 ? ["b","Nhà phân phối của MMH đang dự thầu"]
        : st.indexOf("E")>=0 ? ["e","Hợp đồng đã hết"+(lf&&lf.end?" "+mEnd(lf.end):"")+", chưa ra hồ sơ"]
        : lf ? ["h", "Hợp đồng "+(lf.holder||"hãng khác")+(lf.left<=0?" đã hết ":" hết ")+mEnd(lf.end)+(lf.left>0?" · còn "+String(lf.left).replace(".",MDC)+" tháng":"")] : ["n","Chưa rõ hạn hợp đồng"];
      if(!gR.length && x.whyK) x.why=x.whyK;
      x.mani=x.rows.some(function(o){ return o.st==="A" && o.qMani>0; });
      x.val=x.opp+(x.star>=4 ? x.rev : 0);   /* tiền cần follow: cơ hội hãng khác + (HĐ sắp hết) doanh số MANI cần giữ */
      return x; });
  }
  /* lý do của các dòng "Theo dõi KQ": mở thầu / đang mời thầu (đóng thầu) / NPP đang dự */
  function fkWhy(R){ if(!R || !R.length) return null;
    var M=R.filter(function(o){ return o.st==="M"; })[0], B=R.filter(function(o){ return o.st==="B"; })[0], K=R.filter(function(o){ return o.st==="K"; })[0];
    var cl=M ? /đóng ([0-9-]{10})/.exec(M.open||"") : null, c=cl ? cl[1] : "";
    if(M) return ["f", (c && c<NOW ? "Đã đóng thầu "+dd(c)+" · chờ mở thầu / kết quả" : "Đã ra HSMT"+(c?" · đóng thầu "+dd(c):""))];
    if(B) return ["f","Nhà phân phối của MMH đang dự thầu · chờ kết quả"+(tbNos(B.pend)?" · "+tbNos(B.pend).split(",")[0]:"")];
    var t=/^TBMT\s+(\S+)\s*·\s*([0-9/]+)/.exec(String(K&&K.sig||""));
    return ["f","Đã có thông báo mời thầu mới"+(t?" "+t[1]+" ("+t[2]+")":"")+" · theo dõi kết quả"]; }
  /* ═ v70 (18/12/2026, người dùng: "các giai đoạn có bị lặp nhau không? phân loại dễ hiểu hơn: Chưa ra hồ sơ (xếp theo nhu cầu + hạn hết HĐ) / Đã ra hồ sơ…")
     Trước: Gấp · Theo dõi KQ · Sớm · Chuẩn bị tính theo BỆNH VIỆN ⇒ 1 bệnh viện có dòng hàng Gấp + dòng hàng Theo dõi KQ nằm ở CẢ 2 ô, tiền cộng 2 lần.
     Nay mỗi DÒNG HÀNG (bệnh viện × loại SP) thuộc đúng 1 giai đoạn theo hồ sơ thầu thật: ① Đang mời thầu (đã ra HSMT, chưa đóng thầu) ② Chờ kết quả (đã đóng / mở thầu, NPP của MMH đang dự)
     ③ Có kế hoạch LCNT (chưa ra HSMT) ④ Chưa ra hồ sơ — chia theo hạn hợp đồng (đã hết · ≤ 3 · 3–6 · 6–12 · > 12 tháng · chưa rõ), xếp theo hạn rồi nhu cầu / năm.
     1 bệnh viện có thể hiện ở 2 giai đoạn nhưng mỗi lần chỉ với dòng hàng của giai đoạn đó ⇒ số cơ sở / tiền các ô không chồng nhau. */
  var STG=[["tb","Đang mời thầu","Đã ra hồ sơ mời thầu, chưa đóng thầu","b5"],["kq","Chờ kết quả","Đã đóng / mở thầu hoặc nhà phân phối của MMH đang tham dự, chờ kết quả","b6"],["kh","Có kế hoạch thầu","Đã có kế hoạch lựa chọn nhà thầu, chưa ra hồ sơ","b4"],["pre","Chưa ra hồ sơ","Chưa có gói đang mời thầu, xếp theo hạn hợp đồng rồi nhu cầu mỗi năm","b3"]];
  var EXP=[["0","Hợp đồng đã hết"],["3","Hết ≤ 3 tháng"],["6","Hết 3–6 tháng"],["12","Hết 6–12 tháng"],["x","Còn > 12 tháng"],["u","Chưa rõ hạn"]], EXO={"0":0,"3":1,"6":2,"12":3,"x":4,"u":5};
  if(!/^(all|tb|kq|kh|pre)$/.test(FL.lv)) FL.lv="all"; if(!FL.ex) FL.ex="all"; if(!FL.so) FL.so="exp";
  try{ var sv7=JSON.parse(localStorage.getItem("tm_v70"+(DENT?"d":""))||"null"); if(sv7){ if(/^(all|tb|kq|kh|pre)$/.test(sv7.lv)) FL.lv=sv7.lv; FL.ex=sv7.ex||"all"; FL.so=sv7.so||"exp"; } }catch(_){}
  function save7(){ try{ localStorage.setItem("tm_v70"+(DENT?"d":""), JSON.stringify({ lv:FL.lv, ex:FL.ex, so:FL.so })); }catch(_){} save(); }
  function closeOf(o){ var m=/đóng ([0-9-]{10})/.exec(String(o.open||"")); return m ? m[1] : ""; }
  function stgOf(o){
    if(o.st==="B" || /^Đang dự thầu\b/.test(String(o.fu||""))) return "kq";
    if(o.st==="M"){ var c=closeOf(o); return c && c<NOW ? "kq" : "tb"; }
    if(o.st==="K") return /^TBMT\b/.test(String(o.sig||"")) ? "tb" : "kh";
    return "pre"; }
  function expOf(o){ if(o.st==="E") return "0"; var l=o.left; if(l==null) return "u"; return l<=0 ? "0" : l<=3 ? "3" : l<=6 ? "6" : l<=12 ? "12" : "x"; }
  /* tiền / năm cần follow của 1 dòng: cơ hội (hãng khác giữ) + doanh số MANI cần giữ khi gói sắp ra lại (đang trong quy trình thầu / HĐ hết ≤ 6 tháng) */
  function valOf(o){ return V43.potOf(o); }
  function items(all){
    var out=[];
    all.forEach(function(x){ var by={};
      x.rows.forEach(function(o){ var st=stgOf(o); (by[st]=by[st]||[]).push(o); });
      Object.keys(by).forEach(function(st){ var R=by[st], ex="u", lf=null;
        if(st==="pre"){ ex=R.map(expOf).sort(function(a,b){ return EXO[a]-EXO[b]; })[0]; lf=R.filter(function(o){ return o.left!=null; }).sort(function(a,b){ return a.left-b.left; })[0]||null; }
        var v=R.reduce(function(a,o){ return a+valOf(o, st, st==="pre"?expOf(o):""); },0), need=R.reduce(function(a,o){ return a+(o.needV||0); },0);
        out.push({ x:x, st:st, rows:R, ex:ex, lf:lf, val:v, needV:need, why:whyOf(st, R, ex, lf) }); }); });
    return out; }
  function whyOf(st, R, ex, lf){
    if(st==="tb"){ var M=R.filter(function(o){ return o.st==="M"; })[0], c=M?closeOf(M):"", K=R.filter(function(o){ return o.st==="K"; })[0], t=/^TBMT\s+(\S+)\s*·\s*([0-9/]+)/.exec(String(K&&K.sig||""));
      return ["m", "Đã ra HSMT"+(c?" · đóng thầu "+dd(c):t?" · số TBMT "+t[1]+" ("+t[2]+")":"")]; }
    if(st==="kq"){ var B=R.filter(function(o){ return o.st==="B"; })[0], M2=R.filter(function(o){ return o.st==="M"; })[0], c2=M2?closeOf(M2):"";
      return ["f", B ? "Nhà phân phối của MMH đang dự thầu · chờ kết quả"+(tbNos(B.pend)?" · "+tbNos(B.pend).split(",")[0]:"") : "Đã đóng thầu"+(c2?" "+dd(c2):"")+" · chờ mở thầu / kết quả"]; }
    if(st==="kh") return ["k","Có kế hoạch thầu mới · chưa ra HSMT"];
    if(ex==="0") return ["e","Hợp đồng đã hết"+(lf&&lf.end?" "+mEnd(lf.end):"")+(lf&&lf.holder?" ("+(V43.isMo(lf)?"MANI":lf.holder)+")":"")+" · chưa ra hồ sơ"];
    if(lf) return ["h","Hợp đồng "+(V43.isMo(lf)?"MANI":lf.holder||"hãng khác")+" hết "+mEnd(lf.end)+" · còn "+String(lf.left).replace(".",MDC)+" tháng"];
    return ["n","Chưa rõ hạn hợp đồng"]; }
  function filt(L){
    var T=toks(FL.q);
    return L.filter(function(it){ var x=it.x;
      if(sel>=0 && x.ni!==sel) return false;
      if(FL.only && (x.u || AUTO[it.st])) return false;
      if(FL.lv!=="all" && it.st!==FL.lv) return false;
      if(FL.ex!=="all" && it.st==="pre" && (FL.ex==="6" ? EXO[it.ex]>2 : it.ex!==FL.ex)) return false;
      if(T.length && !match(T, hay([x.name, NEW[x.ni]&&NEW[x.ni][0], x.pic, it.rows.map(function(o){ return o.holder+" "+gName(gk(o)); }).join(" ")].join(" ")))) return false;
      return true; });
  }
  var SO={ tb:0, kq:1, kh:2, pre:3 }, AUTO={ tb:1, kq:1 };
  function cmp(a,b){ return SO[a.st]-SO[b.st] || (a.st==="pre" && FL.so==="exp" ? EXO[a.ex]-EXO[b.ex] : 0) || (FL.so==="need" ? b.needV-a.needV || b.val-a.val : b.val-a.val || b.needV-a.needV); }
  function badge(it){ var S=STG.filter(function(t){ return t[0]===it.st; })[0];
    if(it.st!=="pre") return [S[1], S[3]];
    var e=EXP.filter(function(t){ return t[0]===it.ex; })[0]; return [e[1], it.ex==="0"||it.ex==="3" ? "b5" : it.ex==="6" ? "b4" : it.ex==="12" ? "b3" : "b1"]; }
  function rowHtml(it){
    var x=it.x, B=badge(it), why=it.why;
    var lines=it.rows.slice().sort(function(a,b){ return (b.opp||0)-(a.opp||0) || b.need-a.need; }).map(function(o){ var ex=it.st==="pre"?expOf(o):"";
      return '<span class="ln">'+esc(gName(gk(o)).replace(/ nhãn khoa| nha khoa/,""))+' <b>'+nfmt(Math.round(o.need||0))+'</b> '+esc(gUnit(gk(o)))+'/năm'+(o.st==="A"&&o.qMani?' · <i class="mn">MANI</i>':'')+(ex&&ex!==it.ex?' · <i class="gt">'+esc((EXP.filter(function(t){ return t[0]===ex; })[0]||[])[1]||"")+'</i>':'')+'</span>'; }).join("");
    var oth=x.rows.length>it.rows.length ? '<span class="ln o7">+ '+(x.rows.length-it.rows.length)+' dòng hàng ở giai đoạn khác</span>' : '';
    /* v70b (18/12/2026, người dùng: "mấy cái này là sales cập nhật à, tưởng luồng auto rồi?"): Đang mời thầu · Chờ kết quả = hệ thống tự cập nhật từ muasamcong
       (Sales không chuyển được bước dự thầu / trúng / trượt — MMH_TenderAuto) ⇒ không báo "Chưa cập nhật"; Có kế hoạch LCNT · Chưa ra hồ sơ vẫn cần Sales tiếp cận + ghi bước. */
    var sal = AUTO[it.st] ? '<span class="sx au">Hệ thống tự cập nhật</span>' : x.u ? '<span class="sx ok">Đã cập nhật · '+esc(x.u.st)+(x.u.at?' · '+dd(x.u.at):'')+'</span>' : '<span class="sx no">Chưa cập nhật</span>';
    var up73='';
    if(!AUTO[it.st] && FU.tk()) up73 = '<span class="v73up" role="button" tabindex="0" data-v73up="'+x.ni+'|'+esc(x.name)+'">Cập nhật</span>';   /* v73: Sales cập nhật ngay từ danh sách */
    var rch = x.r ? '<span class="sx '+(x.rc?'ok2':'')+'">Gặp khách '+(x.ra===0?'hôm nay':x.ra+' ngày trước')+(x.r.pic&&!SCOPE.pic()?' · '+esc(x.r.pic):'')+'</span>' : '<span class="sx mu">Chưa có lượt gặp khách</span>';
    var t2=it.rows.reduce(function(a,o){ var r=V43.val2(o, V43.partOf(o)); a.w+=r.w; a.m+=r.m; if(V43.partOf(o)==="r") a.o+=o.opp||0; return a; },{w:0,m:0,o:0}), z=V43.vmOther(t2);
    return '<button type="button" class="v66r '+B[1]+'" data-v66h="'+x.ni+'|'+esc(x.name)+'"><span class="bd">'+esc(B[0])+'</span>'+
      '<span class="mn1"><b class="nm">'+esc(x.name)+'</b><span class="pv">'+esc(NEW[x.ni]?NEW[x.ni][0]:"")+(x.pic&&!SCOPE.pic()?' · '+esc(x.pic):'')+'</span>'+
      '<span class="why w-'+why[0]+'">'+esc(why[1])+'</span><span class="lns">'+lines+oth+'</span>'+V43.tagsHtml(x.ni, x.name, it.rows)+'</span>'+
      '<span class="mo"><b>'+money(it.val)+'</b><small>/ năm'+(z?' · '+z:'')+'</small>'+(t2.o>0?'<small>thêm '+money(t2.o)+' hãng khác đang cung cấp</small>':'')+up73+'</span>'+
      '</button>';
  }
  function html0(){
    var all=hosps();
    if(!FU.tk()) return '<div class="empty">Cần đăng nhập email công ty để xem danh sách bệnh viện cần theo dõi.</div>';
    if(!all){ V43.load(); return '<div class="empty">Đang đọc dữ liệu thị trường thầu…</div>'; }
    var IT=items(all.filter(function(x){ return sel<0 || x.ni===sel; }));
    var tiles=STG.map(function(t){ var l=IT.filter(function(it){ return it.st===t[0]; }), v=l.reduce(function(a,it){ return a+it.val; },0), no=AUTO[t[0]] ? 0 : l.filter(function(it){ return !it.x.u; }).length,
        sub=t[0]==="pre" ? l.filter(function(it){ return EXO[it.ex]<=2; }).length : -1;
      return '<button type="button" class="v66t '+t[3]+(FL.lv===t[0]?' on':'')+'" data-v66lv="'+(FL.lv===t[0]?"all":t[0])+'" title="'+esc(t[2])+'"><span class="l">'+t[1]+'</span><b>'+money(v)+'</b><small>'+l.length+' cơ sở'+(sub>=0?' · '+sub+' hợp đồng hết ≤ 6 tháng':'')+(AUTO[t[0]]?' · tự cập nhật':no?' · <em>'+no+' Sales chưa cập nhật</em>':'')+'</small></button>'; }).join("");
    var G=[["","Tất cả"]].concat(DENT ? Object.keys((rawRows()||[]).reduce(function(a,o){ a[gk(o)]=1; return a; },{})).sort().map(function(k){ return [k, MTR(k).replace(/ nha khoa/,"")]; })
      : (COV.G5||[]).map(function(g){ return [g[0], g[1].replace(/ nhãn khoa| nha khoa/,"")]; }));
    var showEx=FL.lv==="pre"||FL.lv==="all";
    var head='<div class="v66hd"><div class="v66q"><input id="v66q" type="search" autocomplete="off" placeholder="Tìm bệnh viện, tỉnh, người phụ trách, hãng · vd. bv mắt hcm" value="'+esc(FL.q)+'" aria-label="Tìm bệnh viện"><div class="v66sg" id="v66sg" hidden></div></div>'+
      '<div class="v66tl">'+tiles+'</div>'+
      '<div class="v66f"><div class="seg sm" role="group" aria-label="Dòng hàng">'+G.map(function(g){ return '<button type="button" data-v66g="'+g[0]+'" class="'+(FL.g===g[0]?"on":"")+'">'+esc(g[1])+'</button>'; }).join("")+'</div>'+
      '<div class="seg sm" role="group" aria-label="Giai đoạn">'+[["all","Tất cả giai đoạn"]].concat(STG.map(function(t){ return [t[0],t[1]]; })).map(function(x){ return '<button type="button" data-v66lv="'+x[0]+'" class="'+(FL.lv===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div>'+
      '<label class="v66ck"><input type="checkbox" id="v66only"'+(FL.only?' checked':'')+'> Chỉ chưa cập nhật</label></div>'+
      (showEx?'<div class="v66f v70x"><span class="v70l">Chưa ra hồ sơ · hạn hợp đồng</span><div class="seg sm" role="group" aria-label="Hạn hợp đồng">'+[["all","Tất cả"],["6","≤ 6 tháng"]].concat(EXP).map(function(x){ return '<button type="button" data-v70ex="'+x[0]+'" class="'+(FL.ex===x[0]?"on":"")+'">'+esc(x[1])+'</button>'; }).join("")+'</div>'+
        '<span class="v70l">Xếp theo</span><div class="seg sm" role="group" aria-label="Xếp theo">'+[["exp","Hạn hợp đồng gần trước"],["need","Nhu cầu / năm"]].map(function(x){ return '<button type="button" data-v70so="'+x[0]+'" class="'+(FL.so===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div></div>':'')+
      '</div>';
    var L=filt(IT).sort(cmp), tot=L.reduce(function(a,it){ return a+it.val; },0), body;
    if(!L.length) body='<div class="empty">'+(FL.q?'Không có cơ sở nào khớp “'+esc(FL.q)+'”.':'Không có cơ sở nào ở giai đoạn này.')+'</div>';
    else { var n=0, cur="", h='';
      L.slice(0,FL.n).forEach(function(it){ if(FL.lv==="all" && it.st!==cur){ cur=it.st; var S=STG.filter(function(t){ return t[0]===cur; })[0], c=L.filter(function(z){ return z.st===cur; });
          h+='<div class="v70sec">'+esc(S[1])+' <span>'+c.length+' cơ sở · '+money(c.reduce(function(a,z){ return a+z.val; },0))+' / năm · '+esc(S[2])+'</span></div>'; }
        h+=rowHtml(it); n++; });
      body='<div class="v66cap">'+L.length+' dòng (bệnh viện × giai đoạn)'+(sel>=0?' ở '+esc(NEW[sel][0]):'')+' · tổng <b>'+money(tot)+'</b> / năm · '+(FL.so==="need"?'xếp theo nhu cầu mỗi năm':'phần chưa ra hồ sơ xếp theo hạn hợp đồng gần trước, rồi số tiền')+'</div><div class="v66l">'+h+'</div>'+
        (L.length>FL.n?'<button type="button" class="lnk v66more" data-v66more="1">Xem thêm '+Math.min(40,L.length-FL.n)+' cơ sở (còn '+(L.length-FL.n)+')</button>':''); }
    return head+picHtml(IT)+'<div id="v66body">'+body+'</div>'+'<div class="v66nt">Tiền / năm tính theo giá MMH bán cho nhà phân phối. Cơ hội = phần hãng khác đang cung cấp. MANI cần giữ = doanh số MANI của dòng hàng đang trong quy trình thầu hoặc hợp đồng hết ≤ 6 tháng. Giai đoạn tự xác định từ muasamcong (kế hoạch lựa chọn nhà thầu, hồ sơ mời thầu, biên bản mở thầu, kết quả). Đang mời thầu và Chờ kết quả: hệ thống tự cập nhật. Có kế hoạch thầu và Chưa ra hồ sơ: Sales tiếp cận rồi ghi bước trên Tender Map (Đã cập nhật / Chưa cập nhật).</div>';
  }
  /* ═ v71 (22/12/2026, người dùng): bảng bên = 4 mục theo vòng đời khách hàng của 1 dòng hàng (bệnh viện × loại SP):
       Existing  — MANI đang cung cấp (hợp đồng còn hiệu lực): theo miền, tỉnh, độ phủ (bao nhiêu bệnh viện / tỉnh có mua đã dùng MANI)
       Renew     — hợp đồng MANI hết hạn ≤ 12 tháng / đã hết / đang thầu lại: Đang dự thầu · Đã nhập kỳ vọng · Cần follow up
       New       — hãng khác đang giữ: cùng 3 trạng thái, xếp theo tiềm năng
       Đang dự thầu — mọi dòng hàng đã ra HSMT / đã đóng, mở thầu / NPP của MMH đang dự, chia theo bước. */
  function isM(o){ return (o.qMani||0)>0 || /\bmani\b/i.test(String(o.holder||"")); }
  function supOf(o){ return isM(o) && o.st!=="E" && !(o.left!=null && o.left<=0); }
  function renOf(o){ return isM(o) && (/^[MKBE]$/.test(o.st) || (o.left!=null && o.left<=12)); }
  function newOf(o){ return !isM(o); }
  function subX(x, f){ var r=x.rows.filter(f); if(!r.length) return null; var y=Object.create(x); y.rows=r; return y; }
  function subOf(it){ return AUTO[it.st] ? "b" : it.x.u ? "e" : "n"; }
  var SUB=[["all","Tất cả"],["b","Đã ra hồ sơ"],["e","Sales đã cập nhật"],["n","Sales chưa cập nhật"]], SUBT={ b:"Hệ thống tự cập nhật từ muasamcong (đã ra hồ sơ mời thầu, đã đóng / mở thầu, nhà phân phối của MMH đang tham dự)", e:"Sales đã nhập bước làm việc và số lượng kỳ vọng", n:"Chưa có thông tin của Sales" };
  if(!/^(E|R|N|D)$/.test(FL.seg||"")) FL.seg="R"; if(!FL.sub) FL.sub="all"; if(!FL.so2) FL.so2="pot";
  try{ var sv71=JSON.parse(localStorage.getItem("tm_v71"+(DENT?"d":""))||"null"); if(sv71){ if(/^(E|R|N|D)$/.test(sv71.seg)) FL.seg=sv71.seg; FL.sub=sv71.sub||"all"; FL.so2=sv71.so2||"pot"; } }catch(_){}
  function save71(){ try{ localStorage.setItem("tm_v71"+(DENT?"d":""), JSON.stringify({ seg:FL.seg, sub:FL.sub, so2:FL.so2 })); }catch(_){} }
  function regOf(ni){ return (typeof REGION!=="undefined" && NEW[ni]) ? (REGION[NEW[ni][1]]||"") : ""; }
  function tile(k, lb, big, sm, cls){ return '<button type="button" class="v71t '+cls+(FL.seg===k?' on':'')+'" data-v71s="'+k+'"><span class="l">'+lb+MDI(({ E:"fe", R:"fr1", N:"fn", D:"pd" })[k])+'</span><b>'+big+'</b><small>'+sm+'</small></button>'; }
  function exHtml(A){
    var S=A.map(function(x){ return subX(x, supOf); }).filter(Boolean), H=A.length, nS=S.length;
    if(!H) return '<div class="empty">Chưa có dữ liệu bệnh viện mua nhóm hàng này.</div>';
    var rv=function(x){ return x.rows.reduce(function(a,o){ return a+(o.rev||0); },0); };
    var R={}, P={};
    A.forEach(function(x){ var rg=regOf(x.ni)||"Khác", r=R[rg]=R[rg]||{ k:rg, h:0, m:0, v:0 }, p=P[x.ni]=P[x.ni]||{ ni:x.ni, h:0, m:0, v:0, need:0 }; r.h++; p.h++; p.need+=x.rows.reduce(function(a,o){ return a+(o.needV||0); },0); });
    S.forEach(function(x){ var rg=regOf(x.ni)||"Khác", v=rv(x); R[rg].m++; R[rg].v+=v; P[x.ni].m++; P[x.ni].v+=v; });
    var PL=Object.keys(P).map(function(k){ return P[k]; }), pM=PL.filter(function(p){ return p.m; }).length, gap=PL.filter(function(p){ return !p.m; }).sort(function(a,b){ return b.need-a.need || b.h-a.h; });
    var cov=function(m,h){ var p=h?Math.round(m/h*100):0; return '<span class="v71cv"><i style="width:'+p+'%"></i></span> '+p+'%'; };
    var h='<div class="v71k3"><div><b>'+nS+'</b><span>bệnh viện đang dùng MANI</span><small>trên '+H+' bệnh viện có mua</small></div><div><b>'+money(S.reduce(function(a,x){ return a+rv(x); },0))+'</b><span>doanh số MANI / năm</span><small>theo '+V43.vmN()+'</small></div><div><b>'+pM+' / '+PL.length+'</b><span>tỉnh có MANI</span><small>'+gap.length+' tỉnh có mua nhưng chưa có MANI</small></div></div>';
    h+='<h4 class="v71h4">Theo miền</h4><table class="v71tb"><thead><tr><th>Miền</th><th class="r">BV có mua</th><th class="r">BV dùng MANI</th><th>Độ phủ</th><th class="r">Doanh số / năm</th></tr></thead><tbody>'+
      Object.keys(R).map(function(k){ return R[k]; }).sort(function(a,b){ return b.v-a.v; }).map(function(r){ return '<tr><td><b>'+esc(r.k)+'</b></td><td class="r">'+r.h+'</td><td class="r">'+r.m+'</td><td>'+cov(r.m,r.h)+'</td><td class="r">'+money(r.v)+'</td></tr>'; }).join("")+'</tbody></table>';
    h+='<h4 class="v71h4">Tỉnh có doanh số MANI lớn nhất</h4><table class="v71tb"><thead><tr><th>Tỉnh</th><th class="r">BV có mua</th><th class="r">BV dùng MANI</th><th>Độ phủ</th><th class="r">Doanh số / năm</th></tr></thead><tbody>'+
      PL.filter(function(p){ return p.m; }).sort(function(a,b){ return b.v-a.v; }).slice(0,12).map(function(p){ return '<tr data-v66p="'+p.ni+'" class="lk"><td><b>'+esc(NEW[p.ni][0])+'</b></td><td class="r">'+p.h+'</td><td class="r">'+p.m+'</td><td>'+cov(p.m,p.h)+'</td><td class="r">'+money(p.v)+'</td></tr>'; }).join("")+'</tbody></table>';
    if(gap.length) h+='<h4 class="v71h4">Tỉnh có mua nhưng chưa dùng MANI <span>xếp theo nhu cầu mỗi năm</span></h4><div class="v71gap">'+gap.slice(0,16).map(function(p){ return '<button type="button" data-v66p="'+p.ni+'">'+esc(NEW[p.ni][0])+' <small>'+p.h+' BV · '+money(p.need)+'</small></button>'; }).join("")+'</div>';
    h+='<h4 class="v71h4">Bệnh viện đang dùng MANI <span>'+nS+' bệnh viện</span></h4><div class="v66l">'+S.sort(function(a,b){ return rv(b)-rv(a); }).slice(0,FL.n).map(function(x){
        var lf=x.rows.filter(function(o){ return o.left!=null; }).sort(function(a,b){ return a.left-b.left; })[0];
        return '<button type="button" class="v66r b1 v71ex" data-v66h="'+x.ni+'|'+esc(x.name)+'"><span class="bd">MANI đang cung cấp</span><span class="mn1"><b class="nm">'+esc(x.name)+'</b><span class="pv">'+esc(NEW[x.ni][0])+(x.pic&&!SCOPE.pic()?' · '+esc(x.pic):'')+'</span>'+
          '<span class="lns">'+x.rows.map(function(o){ return '<span class="ln">'+esc(gName(gk(o)).replace(/ nhãn khoa| nha khoa/,""))+' <b>'+nfmt(Math.round(o.need||0))+'</b> '+esc(gUnit(gk(o)))+'/năm</span>'; }).join("")+'</span>'+
          (lf&&lf.end?'<span class="why w-h">Hợp đồng đến '+mEnd(lf.end)+(lf.left<=12?' · còn '+String(lf.left).replace(".",MDC)+' tháng, đến kỳ thầu lại':'')+'</span>':'')+'</span>'+
          '<span class="mo"><b>'+money(rv(x))+'</b><small>doanh số MANI / năm</small></span></button>'; }).join("")+'</div>'+
      (S.length>FL.n?'<button type="button" class="lnk v66more" data-v66more="1">Xem thêm (còn '+(S.length-FL.n)+')</button>':'');
    return h;
  }
  function dHtml(IT){
    var D=IT.filter(function(it){ return AUTO[it.st]; });
    var kind=function(it){ if(it.st==="tb") return "tb"; return it.rows.some(function(o){ return o.st==="B"; }) ? "npp" : "cl"; };
    var K=[["tb","Đang mời thầu","Đã ra hồ sơ mời thầu, chưa đóng thầu"],["cl","Đã đóng / mở thầu","Chờ kết quả lựa chọn nhà thầu"],["npp","Nhà phân phối của MMH đang tham dự","Đã nộp hồ sơ, chờ kết quả"]];
    if(!D.length) return '<div class="empty">Không có gói nào đang trong quá trình thầu.</div>';
    var h='<div class="v71k3">'+K.map(function(k){ var l=D.filter(function(it){ return kind(it)===k[0]; }); return '<div><b>'+l.length+'</b><span>'+k[1]+'</span><small>'+money(l.reduce(function(a,it){ return a+it.val; },0))+' / năm</small></div>'; }).join("")+'</div>';
    K.forEach(function(k){ var l=D.filter(function(it){ return kind(it)===k[0]; }).sort(function(a,b){ return b.val-a.val; }); if(!l.length) return;
      h+='<div class="v70sec">'+esc(k[1])+' <span>'+l.length+' cơ sở · '+esc(k[2])+'</span></div><div class="v66l">'+l.slice(0,FL.n).map(rowHtml).join("")+'</div>'; });
    return h;
  }
  function html(){
    var all=hosps();
    if(!FU.tk()) return '<div class="empty">Cần đăng nhập email công ty để xem danh sách bệnh viện cần theo dõi.</div>';
    if(!all){ V43.load(); return '<div class="empty">Đang đọc dữ liệu thị trường thầu…</div>'; }
    var A=all.filter(function(x){ return sel<0 || x.ni===sel; });
    var AR=A.map(function(x){ return subX(x, renOf); }).filter(Boolean), AN=A.map(function(x){ return subX(x, newOf); }).filter(Boolean), AE=A.map(function(x){ return subX(x, function(o){ return V43.segRow(o)==="E"; }); }).filter(Boolean);   /* v71d: Existing = HĐ MANI còn > 12 tháng / chưa rõ hạn (không trùng Renew) */
    var IR=items(AR), IN=items(AN), IA=items(A);
    var sm=function(L){ var b=0,e=0,n=0; L.forEach(function(it){ var s=subOf(it); if(s==="b") b++; else if(s==="e") e++; else n++; }); return b+' đang dự thầu · '+e+' Sales đã cập nhật · <em>'+n+' chưa cập nhật</em>'; };
    var cnt=function(L){ var o={}; L.forEach(function(it){ o[it.x.k]=1; }); return Object.keys(o).length; }, vs=function(L){ return L.reduce(function(a,it){ return a+it.val; },0); };
    var ID=IA.filter(function(it){ return AUTO[it.st]; });
    var tiles=tile("E","MANI đang cung cấp · còn trên 12 tháng", money(AE.reduce(function(a,x){ return a+x.rows.reduce(function(s,o){ return s+(o.rev||0); },0); },0))+'<small> / năm</small>', AE.length+' bệnh viện đang dùng MANI',"e")+
      tile("R","MANI đến kỳ thầu lại", money(vs(IR))+'<small> / năm</small>', cnt(IR)+' BV · '+sm(IR),"r")+
      tile("N","Hãng khác đang cung cấp", money(vs(IN))+'<small> / năm</small>', cnt(IN)+' BV · '+sm(IN),"n")+
      tile("D","Đã ra hồ sơ", money(vs(ID))+'<small> / năm</small>', cnt(ID)+' bệnh viện · tự cập nhật từ muasamcong',"d");
    var G=[["","Tất cả"]].concat(DENT ? Object.keys((rawRows()||[]).reduce(function(a,o){ a[gk(o)]=1; return a; },{})).sort().map(function(k){ return [k, MTR(k).replace(/ nha khoa/,"")]; })
      : (COV.G5||[]).map(function(g){ return [g[0], g[1].replace(/ nhãn khoa| nha khoa/,"")]; }));
    var head='<div class="v66hd"><div class="v66q"><input id="v66q" type="search" autocomplete="off" placeholder="Tìm bệnh viện, tỉnh, người phụ trách, hãng · vd. bv mắt hcm" value="'+esc(FL.q)+'" aria-label="Tìm bệnh viện"><div class="v66sg" id="v66sg" hidden></div></div>'+
      V43.vmSeg()+'<div class="v71tl">'+tiles+'</div>'+
      '<div class="v66f v71g5"><div class="seg sm" role="group" aria-label="Dòng hàng">'+G.map(function(g){ return '<button type="button" data-v66g="'+g[0]+'" class="'+(FL.g===g[0]?"on":"")+'">'+esc(g[1])+'</button>'; }).join("")+'</div></div>';
    var body;
    if(FL.seg==="E") body=exHtml(A);
    else if(FL.seg==="D") body=dHtml(IA.filter(function(it){ return filt1(it); }));
    else {
      var L0=(FL.seg==="R" ? IR : IN).filter(filt1), L=L0.filter(function(it){ return FL.sub==="all" || subOf(it)===FL.sub; });
      var nOf=function(k){ return k==="all" ? L0.length : L0.filter(function(it){ return subOf(it)===k; }).length; };
      L.sort(function(a,b){ return FL.so2==="exp" ? (EXO[a.ex]-EXO[b.ex] || b.val-a.val) : (b.val-a.val || b.needV-a.needV); });
      body='<div class="v66f"><div class="seg sm" role="group" aria-label="Trạng thái">'+SUB.map(function(x){ return '<button type="button" data-v71b="'+x[0]+'" class="'+(FL.sub===x[0]?"on":"")+'" title="'+esc(SUBT[x[0]]||"")+'">'+x[1]+' <small>'+nOf(x[0])+'</small></button>'; }).join("")+'</div>'+
        '<span class="v70l">Xếp theo</span><div class="seg sm" role="group" aria-label="Xếp theo">'+[["pot","Tiềm năng (tiền / năm)"],["exp","Hạn hợp đồng gần trước"]].map(function(x){ return '<button type="button" data-v71o="'+x[0]+'" class="'+(FL.so2===x[0]?"on":"")+'">'+x[1]+'</button>'; }).join("")+'</div></div>';
      if(!L.length) body+='<div class="empty">'+(FL.q?'Không có cơ sở nào khớp “'+esc(FL.q)+'”.':'Không có cơ sở nào ở mục này.')+'</div>';
      else body+='<div class="v66cap">'+L.length+' dòng (bệnh viện × giai đoạn)'+(sel>=0?' ở '+esc(NEW[sel][0]):'')+' · tổng <b>'+money(vs(L))+'</b> / năm</div><div class="v66l">'+L.slice(0,FL.n).map(rowHtml).join("")+'</div>'+
        (L.length>FL.n?'<button type="button" class="lnk v66more" data-v66more="1">Xem thêm '+Math.min(40,L.length-FL.n)+' cơ sở (còn '+(L.length-FL.n)+')</button>':'');
      body+=picHtml(FL.seg==="R" ? IR : IN);
    }
    return head+'<div id="v66body">'+body+'</div>'+'<div class="v66nt">Tiền / năm = số lượng mỗi năm × '+(V43.vm()==="m"?'giá MMH bán cho nhà phân phối':'đơn giá trúng thầu bình quân của bệnh viện')+'. MANI đang cung cấp = hợp đồng MANI còn trên 12 tháng hoặc chưa rõ hạn. MANI đến kỳ thầu lại = hợp đồng hết trong 12 tháng tới, đã hết hoặc đang thầu lại. Đã ra hồ sơ = gói đang mời thầu hoặc đang chấm thầu, hệ thống tự cập nhật từ muasamcong. Sales cập nhật các bước trước đó.</div>';
  }
  function filt1(it){ var x=it.x, T=toks(FL.q);
    if(FL.only && (x.u || AUTO[it.st])) return false;
    if(T.length && !match(T, hay([x.name, NEW[x.ni]&&NEW[x.ni][0], x.pic, it.rows.map(function(o){ return o.holder+" "+gName(gk(o)); }).join(" ")].join(" ")))) return false;
    return true; }
  /* quản lý: theo Sales — khách cần follow up = đang mời thầu · chờ kết quả · có kế hoạch · HĐ hết ≤ 6 tháng (đếm theo bệnh viện, không trùng) */
  function picHtml(IT){
    if(SCOPE.pic() || sel>=0) return '';
    var P={}, seen={}; IT.filter(function(it){ return it.st!=="pre" || EXO[it.ex]<=2; }).forEach(function(it){ var x=it.x, p=P[x.pic||"—"]=P[x.pic||"—"]||{ p:x.pic||"—", n:0, no:0, nr:0, v:0 }; p.v+=it.val; if(!AUTO[it.st] && !x.u && !seen["u"+x.k]){ seen["u"+x.k]=1; p.no++; } if(seen[x.k]) return; seen[x.k]=1; p.n++; if(!x.rc) p.nr++; });
    var L=Object.keys(P).map(function(k){ return P[k]; }).sort(function(a,b){ return b.v-a.v; }); if(L.length<2) return '';
    return '<details class="v66pic"'+(localStorage.getItem("tm_v66pic")==="0"?'':' open')+'><summary>Theo Sales · đang mời thầu, chờ kết quả, có kế hoạch, hợp đồng hết ≤ 6 tháng</summary><table><thead><tr><th>Sales</th><th class="r">Cơ sở</th><th class="r">Chưa cập nhật</th><th class="r">Chưa gặp trong 60 ngày</th><th class="r">Tiền / năm</th></tr></thead><tbody>'+
      L.map(function(p){ return '<tr><td><b>'+esc(p.p)+'</b></td><td class="r">'+p.n+'</td><td class="r'+(p.no?' rd':'')+'">'+p.no+'</td><td class="r">'+p.nr+'</td><td class="r"><b>'+money(p.v)+'</b></td></tr>'; }).join("")+'</tbody></table></details>';
  }
  function paintBody(){ var el=document.getElementById("v66body"); if(!el) return renderSide();
    var tmp=document.createElement("div"); tmp.innerHTML=html(); var nb=tmp.querySelector("#v66body"); if(nb) el.innerHTML=nb.innerHTML; }
  /* gợi ý: tỉnh khớp ⇒ chọn tỉnh */
  function sugg(){ var box=document.getElementById("v66sg"); if(!box) return; var T=toks(FL.q); if(!T.length){ box.hidden=true; return; }
    var P=NEW.map(function(p,i){ return [i,p[0]]; }).filter(function(x){ return match(T, hay(x[1]+" "+(NEW[x[0]][2]||[]).join(" "))); }).slice(0,4);
    if(!P.length){ box.hidden=true; return; }
    box.innerHTML=P.map(function(x){ return '<button type="button" data-v66p="'+x[0]+'"><span class="k">Tỉnh</span>'+esc(x[1])+'</button>'; }).join(""); box.hidden=false; }
  document.addEventListener("input", function(e){ if(!e.target || e.target.id!=="v66q") return; FL.q=e.target.value; FL.n=40; clearTimeout(FL.t); FL.t=setTimeout(function(){ paintBody(); sugg(); }, 150); });
  document.addEventListener("change", function(e){ if(e.target && e.target.id==="v66only"){ FL.only=e.target.checked; save(); paintBody(); } });
  document.addEventListener("click", function(e){
    var b=e.target.closest("[data-v66h],[data-v66g],[data-v66lv],[data-v66more],[data-v66p],[data-v70ex],[data-v70so],[data-v71s],[data-v71b],[data-v71o]"); if(!b) return;
    e.preventDefault(); e.stopPropagation(); var d=b.dataset;
    if(d.v71s){ FL.seg=d.v71s; FL.n=40; save71(); renderSide(); return; }
    if(d.v71b){ FL.sub=d.v71b; FL.n=40; save71(); paintBody(); return; }
    if(d.v71o){ FL.so2=d.v71o; FL.n=40; save71(); paintBody(); return; }
    if(d.v66h){ var p=d.v66h.indexOf("|"); try{ sessionStorage.setItem("tm_dtab","tt"); }catch(_){} selectHosp(V43.hOf(+d.v66h.slice(0,p), d.v66h.slice(p+1))); return; }
    if(d.v66g!=null){ FL.g=d.v66g; FL.n=40; save7(); renderSide(); return; }
    if(d.v66lv){ FL.lv=d.v66lv; FL.n=40; save7(); renderSide(); return; }
    if(d.v70ex){ FL.ex=d.v70ex; if(FL.ex!=="all") FL.lv="pre"; FL.n=40; save7(); renderSide(); return; }
    if(d.v70so){ FL.so=d.v70so; FL.n=40; save7(); renderSide(); return; }
    if(d.v66more){ FL.n+=40; paintBody(); return; }
    if(d.v66p){ FL.q=""; selectProv(+d.v66p); return; }
  }, true);
  document.addEventListener("toggle", function(e){ var d=e.target; if(d && d.classList && d.classList.contains("v66pic")) try{ localStorage.setItem("tm_v66pic", d.open?"1":"0"); }catch(_){} }, true);
  return { html:html, FL:FL, seg:function(k){ if(/^(E|R|N|D)$/.test(k)){ FL.seg=k; FL.n=40; save71(); } } };
})();
(function(){
  if(!TABS.some(function(t){ return t[0]==="fl"; })) TABS.unshift(["fl","Theo dõi bệnh viện"]);
  TAB="ov";   /* v77 (22/12/2026, người dùng): vào Tender Map là mở Tổng quan */
  var _ph=panelHtml; panelHtml=function(){ if(TAB==="fl") return V66.html(); return _ph.apply(this, arguments); };
  var _cm=cmOn; cmOn=function(){ return TAB!=="fl" && _cm(); };
  document.addEventListener("click", function(e){ var t=e.target.closest(".stabs [data-tab]"); if(t) try{ sessionStorage.setItem("tm_v66tab", t.dataset.tab); }catch(_){} if(t && t.dataset.tab==="fl") V43.load(); }, true);
  V43.load();
  /* kho về sau ⇒ vẽ lại danh sách */
  var SG="";
  setInterval(function(){ var I=V43.idx(), s=(I?I.rows.length:0)+"|"+((FU._S&&FU._S.ver)||0); if(s===SG) return; SG=s; if(F.view==="win" && TAB==="fl" && !selH){ var a=document.activeElement, st=SB.scrollTop; if(a && a.id==="v66q") return; renderSide(); SB.scrollTop=st; } }, 1500);
})();
/* v70 (18/12/2026, người dùng: "bấm vào 1 địa bàn thì có nút back, hiện cứ phải bấm bên phần bản đồ để back lại"): nút ‹ ngay đầu khung danh sách
   (đang xem tỉnh ⇒ về Toàn quốc / Địa bàn <PIC>; đang xem bệnh viện ⇒ về tỉnh) — cùng goUp() như nút trên bản đồ / phím Esc. */
(function(){
  function bk(){ var hd=document.querySelector(".sidehd"); if(!hd) return; var b=document.getElementById("v70bk");
    if(sel<0){ if(b) b.remove(); return; }
    var home=SCOPE.pic() ? "Địa bàn "+SCOPE.pic() : "Toàn quốc", lb=selH ? NEW[sel][0] : home;
    if(!b){ b=document.createElement("button"); b.type="button"; b.id="v70bk"; b.className="v70bk"; b.onclick=function(e){ e.preventDefault(); goUp(); }; hd.insertBefore(b, hd.firstChild); }
    var t="‹ "+lb; if(b.textContent!==t){ b.textContent=t; b.title="Về "+lb+" (Esc)"; } }
  var _rs=renderSide; renderSide=function(){ var r=_rs.apply(this, arguments); bk(); return r; };
  var _sp=selectProv; selectProv=function(){ var r=_sp.apply(this, arguments); bk(); return r; };
  var t=document.getElementById("sh-t"); if(t && window.MutationObserver) new MutationObserver(bk).observe(t, { childList:true, characterData:true, subtree:true });
  setTimeout(bk, 0);
})();
if(window.WINMAP){ WINMAP.v58=V58; WINMAP.goTab=function(t){ TAB=t; paintMap(); renderSide(); }; }
/* ═════════ Tender Map v71 (22/12/2026, người dùng) ═════════
   ① Một chế độ xem duy nhất (bỏ 3 tab Bản đồ thị trường · Cơ hội Sales cập nhật · Hoạt động Sales — hoạt động đã có trong CRM); bỏ nút phóng to / thu nhỏ bản đồ.
   ② Nhúng trong Tender Result: chọn nhóm sản phẩm ở thanh của Tender Result (giống trang Thị trường sản phẩm) ⇒ postMessage {tm:'prod', g, sp} ⇒ TMG;
      bỏ nút Thông báo / Đọc lại dữ liệu trùng với thanh trên của Tender Result.
   ③ Hợp đồng hết hạn 12 tháng tới (chuyển từ Thị trường sản phẩm sang đây): theo tháng, MANI đang giữ / hãng khác đang giữ.
   ④ Khối doanh số bên trái + bảng bên = Existing · Renew · New (app.js ▸ FA.split ▸ sg, V66 v71). */
(function(){
  var MAP5={ "MK-DAO":["dao","dao"], "MK-CHI":["chi","chi"], "MK-KEP":["kep","forcep"], "MK-MOC-BE":["moc","hook"], "NG-MANIPLER":["ghim","ghim"] };
  var MAPD={ "NK-TRAM-TAY":["handfile"], "NK-TRAM-MAY":["jizai"], "NK-TRAM-BIT":["obt"], "NK-MUI-KHOAN":["diaburs","carbide"], "NK-CHI":["suture"], "NK-COMPOSITE":["composite"], "NK-KEO-DAN":["bond"], "NK-TAY-TRANG":["bleach"] };
  window.TMG={ on:false, g:"", g5:"", fa:"", dk:null, name:"" };
  function setG(g, name){
    g=String(g||""); var m=MAP5[g], d=MAPD[g];
    TMG.on=!!g; TMG.g=g; TMG.name=name||""; TMG.g5=m?m[0]:""; TMG.fa=m?m[1]:""; TMG.dk=d||null;
    /* nhóm liên quan (không phải hàng MMH) / "Tất cả" ⇒ xem mọi dòng hàng MMH */
    if(!m && !d){ TMG.g5=""; TMG.fa=""; TMG.dk=null; }
  }
  try{ var q=new URLSearchParams(location.search); if(q.get("g")) setG(q.get("g"), q.get("gn")||""); }catch(_){}
  /* ① một chế độ xem */
  try{ if(F.view!=="win") F.view="win"; localStorage.setItem("tm_view","win"); }catch(_){}   /* v71b (người dùng 22/12/2026): 1 chế độ xem cả khi mở Tender Map riêng */
  /* ② sự kiện từ Tender Result */
  window.addEventListener("message", function(e){ if(e.origin!==location.origin) return; var d=e.data||{};
    if(d.tm==="prod"){ setG(d.g, d.name); try{ refresh(); }catch(_){ try{ renderSide(); }catch(__){} } }
    if(d.tm==="reload"){ var b=document.getElementById("reload"); if(b) b.click(); }
  });
  /* ③ hợp đồng hết hạn 12 tháng tới (kho Thị trường thầu ▸ Bệnh viện × sản phẩm: ngày hết hạn hợp đồng hiện tại, hãng đang giữ) */
  function isM(o){ return (o.qMani||0)>0 || /\bmani\b/i.test(String(o.holder||"")); }
  function mi(iso){ var p=String(iso||"").split("-"); return p.length>=2 ? (+p[0])*12+(+p[1]-1) : null; }
  /* v71c (22/12/2026, người dùng: "hợp đồng hết hạn ở bên trái khó nhìn — đưa sang phần tổng quan như trước, có tab MANI · hãng khác · tổng cộng, biểu đồ đổi theo tab"):
     khối lớn đầu tab Tổng quan: 12 cột theo tháng hết hạn; tab MANI đang giữ (Renew) · Hãng khác đang giữ (New) · Tất cả; bấm cột ⇒ danh sách tháng đó, xếp theo tiềm năng (tiền / năm). */
  var EX={ t:"all", m:-1 };
  function exRows(){
    var I=(typeof V43!=="undefined" && V43.idx) ? V43.idx() : null; if(!I) return null;
    var now=new Date(), m0=now.getFullYear()*12+now.getMonth(), pic=SCOPE.own(), out=[];
    I.rows.forEach(function(o){
      if(sel>=0 && o.ni!==sel) return; if(!SCOPE.inProv(o.ni,"",o.name)) return; if(pic && o.pic && o.pic!==pic) return;
      if(TMG.on){ if(DENT ? (TMG.dk && TMG.dk.indexOf(o.dk)<0) : (TMG.g5 && o.g!==TMG.g5)) return; }
      var e=mi(o.end); if(e==null || e<m0 || e>m0+11) return;
      out.push({ o:o, i:e-m0, m:e, M:isM(o), v:isM(o) ? (o.rev||0) : (o.opp||0), t:V43.val2(o, isM(o)?"r":"o") });
    });
    return { m0:m0, R:out };
  }
  function money(v){ return v ? vnd(v*USD_RATE) : "—"; }
  function expPanel(){
    var X=exRows(); if(!X) return '<div class="v71e" id="v71exp"><div class="v71eh"><b>Hợp đồng hết hạn trong 12 tháng tới</b></div><div class="empty">Đang đọc dữ liệu thị trường thầu…</div></div>';
    var sel1=function(r){ return EX.t==="all" || (EX.t==="m" ? r.M : !r.M); }, L=X.R.filter(sel1), B=[], i;
    for(i=0;i<12;i++) B.push({ m:X.m0+i, nM:0, nO:0, vM:0, vO:0 });
    X.R.forEach(function(r){ var b=B[r.i]; if(r.M){ b.nM++; b.vM+=r.v; } else { b.nO++; b.vO+=r.v; } });
    /* v72 (người dùng: "hết hạn thống kê theo giá tiền, không theo số gói; trị giá có 2 phần: giá trúng thầu và giá bán của MMH"): cột = tiền / năm hết hạn trong tháng */
    var val=function(b){ return EX.t==="m" ? b.vM : EX.t==="o" ? b.vO : b.vM+b.vO; }, mx=Math.max.apply(null, B.map(val).concat([1e-9]));
    var tM=X.R.filter(function(r){ return r.M; }), tO=X.R.filter(function(r){ return !r.M; }), sum=function(a){ return a.reduce(function(s,r){ return s+r.v; },0); }, two=function(a){ return a.reduce(function(s,r){ s.w+=r.t.w; s.m+=r.t.m; return s; },{w:0,m:0}); };
    var hN=function(a){ var o={}; a.forEach(function(r){ o[r.o.ni+"|"+r.o.hk]=1; }); return Object.keys(o).length; };
    var lb=function(m){ return MLM(m%12+1,String(Math.floor(m/12)).slice(2)); };
    var tabs=[["m","MANI đến kỳ thầu lại", tM],["o","Hãng khác đang cung cấp", tO],["all","Tất cả", X.R]];
    var h='<div class="v71e" id="v71exp"><div class="v71eh"><b>Giá trị hợp đồng hết hạn trong 12 tháng tới</b><span>'+esc(sel>=0?NEW[sel][0]:(SCOPE.pic()?"địa bàn "+SCOPE.pic():"toàn quốc"))+' · tiền / năm theo '+V43.vmN()+'</span></div>'+V43.vmSeg()+
      '<div class="v71et">'+tabs.map(function(t){ var z=V43.vmOther(two(t[2])); return '<button type="button" data-v71et="'+t[0]+'" class="'+t[0]+(EX.t===t[0]?' on':'')+'"><span>'+t[1]+'</span><b>'+money(sum(t[2]))+'<em> / năm</em></b><small>'+(z?z+' · ':'')+hN(t[2])+' bệnh viện</small></button>'; }).join("")+'</div>'+
      '<div class="v71ec">'+B.map(function(b,j){ var v=val(b), hM=EX.t!=="o" ? b.vM/mx*100 : 0, hO=EX.t!=="m" ? b.vO/mx*100 : 0;
        return '<button type="button" class="c'+(EX.m===j?' on':'')+'" data-v71em="'+j+'" title="'+lb(b.m)+' · Hàng MANI '+money(b.vM)+' ('+b.nM+' hợp đồng) · Hãng khác '+money(b.vO)+' ('+b.nO+' hợp đồng)"><span class="t">'+(v?money(v):"")+'</span><span class="s"><i class="o" style="height:'+hO.toFixed(1)+'%"></i><i class="m" style="height:'+hM.toFixed(1)+'%"></i></span><span class="x">'+lb(b.m).replace(/(\/| ’)(\d+)$/,"<em>$1$2</em>")+'</span></button>'; }).join("")+'</div>'+
      (EX.t==="all"?'<div class="v71l"><span><i class="m"></i>Hàng MANI</span><span><i class="o"></i>Hãng khác</span></div>':'');
    var LL=L.filter(function(r){ return EX.m<0 || r.i===EX.m; }).sort(function(a,b){ return b.v-a.v || a.i-b.i; });
    h+='<div class="v71ecap">'+(EX.m>=0 ? 'Hết hạn '+lb(B[EX.m].m)+' · <b>'+money(sum(LL))+'</b> / năm · <button type="button" class="lnk" data-v71em="-1">xem cả 12 tháng</button>' : 'Cả 12 tháng · bấm 1 cột để xem riêng tháng đó')+' · xếp theo giá trị</div>';
    h+='<div class="v71el">'+(LL.length ? LL.slice(0,EX.n||25).map(function(r){ var o=r.o, z=V43.vmOther(r.t);
        return '<button type="button" class="v71er'+(r.M?' m':'')+'" data-v66h="'+o.ni+'|'+esc(o.name)+'"><span class="a"><b>'+esc(o.name)+'</b><small>'+esc(NEW[o.ni]?NEW[o.ni][0]:"")+(o.pic&&!SCOPE.pic()?' · '+esc(o.pic):'')+' · '+esc(dmG(o))+' · nhu cầu '+nfmt(Math.round(o.need||0))+' '+esc(dmU(o))+'/năm</small>'+
          V43.tagsHtml(o.ni, o.name, [o])+'</span><span class="h">'+(r.M?'MANI':esc(o.holder||'Hãng khác'))+'<small>HĐ đến '+lb(r.m)+'</small></span><span class="v"><b>'+money(r.v)+'</b><small>/ năm'+(z?' · '+z:'')+'</small></span></button>'; }).join("") : '<div class="empty">Không có hợp đồng nào.</div>')+'</div>'+
      (LL.length>(EX.n||25)?'<button type="button" class="lnk" data-v71emore="1">Xem thêm '+(LL.length-(EX.n||25))+' dòng</button>':'')+'</div>';
    return h;
  }
  function exPaint(){ var el=document.getElementById("v71exp"); if(el) el.outerHTML=expPanel(); }
  /* ═ v77 (22/12/2026, người dùng: "1 cái thống kê là tổng thị trường, sau đó là Demand theo các type account vừa nói, nhìn rõ type nào nhiều hơn, có cả số lượng, không chỉ giá trị"):
     nhu cầu / năm của MỌI hãng; mỗi bệnh viện × nhóm hàng thuộc đúng 1 loại (cột ty của kho — mmh-backend ▸ tools/market/build.mjs mục 9, cùng cách chia với khối bên trái và email).
     Bản dữ liệu cũ chưa có ty ⇒ tự xếp theo trạng thái gói + hạn hợp đồng. */
  var DM={ q:0, g:"", ty:"", tg:"", n:15 }; try{ DM.q=localStorage.getItem("tm_dm_q")==="1"?1:0; }catch(_){}
  function fyEnd(){ var y=1958+(+String(FA.fyLbl()).replace(/\D/g,"")||68); return (y+1)*12+7; }   /* tháng 8 cuối FY */
  function tyOf(o){
    var t=o.ty; if(t) return /^(bidm?|po|pu|pdc?)$/.test(t) ? "bid" : /^k[mo]$/.test(t) ? "kr" : t;
    if(V43.isFk(o)) return "bid"; var e=mi(o.end); if(e==null) return "kr"; return e>fyEnd() ? (isM(o)?"cf":"oa") : "no";
  }
  function dmRows(){
    var I=(typeof V43!=="undefined" && V43.idx) ? V43.idx() : null; if(!I) return null; var pic=SCOPE.own();
    return I.rows.filter(function(o){ if(!(o.need>0) && !dmPen(o)) return false; if(sel>=0 && o.ni!==sel) return false; if(!SCOPE.inProv(o.ni,"",o.name)) return false; if(pic && o.pic && o.pic!==pic) return false;
      if(TMG.on){ if(DENT ? (TMG.dk && TMG.dk.indexOf(o.dk)<0) : (TMG.g5 && o.g!==TMG.g5)) return false; } return true; });
  }
  function dmU(o){ if(!DENT) return V43.uG(o.g); var n=nk(o.gr); return /chi khau/.test(n)?"sợi":/composite/.test(n)?"tuýp":/keo dan/.test(n)?"lọ":/tay trang/.test(n)?"bộ":"cái"; }
  function dmG(o){ return DENT ? MTR(String(o.gr||"")).replace(/ nha khoa$/,"") : V43.nmG(o.g).replace(/ nhãn khoa$/,""); }
  function dmPanel(){
    var R0=dmRows(), place=sel>=0?NEW[sel][0]:(SCOPE.pic()?"địa bàn "+SCOPE.pic():"toàn quốc");
    if(!R0) return '<div class="v71e v77" id="v77"><div class="v71eh"><b>Tổng thị trường</b></div><div class="empty">Đang đọc dữ liệu thị trường thầu…</div></div>';
    var by={}, gs, nB=function(L){ var o={}; L.forEach(function(x){ o[x.ni+"|"+x.hk]=1; }); return Object.keys(o).length; }, unit="";
    var V=function(o){ return DM.q ? o.need : (o.needV||0); }, S=function(L,f){ return L.reduce(function(a,o){ return a+f(o); },0); };
    R0.forEach(function(o){ var g=dmG(o); (by[g]=by[g]||[]).push(o); });
    gs=Object.keys(by).sort(function(a,b){ return S(by[b],function(o){ return o.needV||0; })-S(by[a],function(o){ return o.needV||0; }); });
    var g=by[DM.g] ? DM.g : ""; if(DM.q && !g) g=gs[0]||"";   /* số lượng: cái và sợi không cộng chung được ⇒ luôn xem theo 1 nhóm hàng */
    var R=g ? by[g] : R0; unit=g && by[g][0] ? dmU(by[g][0]) : "";
    var fm=function(v){ return v>0 ? (DM.q ? nfmt(Math.round(v))+' '+esc(unit) : vnd(v*USD_RATE)) : "—"; }, pc=function(a,b){ var x=b?a/b*100:0; return x>0 && x<1 ? "<1%" : Math.round(x)+"%"; };
    var tot=S(R,V);
    var h='<div class="v71e v77" id="v77"><div class="v71eh"><b>Tổng thị trường</b><span>'+esc(place)+' · nhu cầu mỗi năm của mọi hãng'+(DM.q?'':', theo '+V43.vmN())+'</span></div>'+
      '<div class="v77c"><div class="seg sm" role="group" aria-label="Xem theo">'+[[0,"Giá trị"],[1,"Số lượng"]].map(function(x){ return '<button type="button" data-v77q="'+x[0]+'" class="'+(DM.q===x[0]?"on":"")+'" aria-pressed="'+(DM.q===x[0])+'">'+x[1]+'</button>'; }).join("")+'</div>'+(DM.q?'':V43.vmSeg())+'</div>'+
      (gs.length>1 ? '<div class="v77g">'+(DM.q?[]:[["","Tất cả"]]).concat(gs.map(function(k){ return [k,k]; })).map(function(x){ return '<button type="button" data-v77g="'+esc(x[0])+'" class="'+(g===x[0]?"on":"")+'">'+esc(x[1])+'</button>'; }).join("")+'</div>' : '');
    if(!(tot>0)) return h+'<div class="empty">Chưa có số nhu cầu ở phạm vi này.</div></div>';
    /* v85: cả thị trường = 3 nhóm, cộng đủ 100% */
    var C=dmCut4(R,V), f=FA.fyLbl(), pf="FY"+((+String(f).replace(/\D/g,"")||0)-1), SG=dmSeg(C), pq=pct100(SG.map(function(x){ return x[1]; })), PT=function(v){ for(var i=1,n=0;i<arguments.length;i++) n+=pq[arguments[i]]; return v>0 && n===0 ? "<1%" : n+"%"; };
    var bar=function(X,t){ return dmSeg(X).map(function(x){ return x[1]>0 ? '<i class="z-'+x[0]+'" style="flex:'+(x[1]/t*100).toFixed(2)+'"></i>' : ''; }).join(""); };
    h+='<div class="v77t"><div><b>'+fm(tot)+'</b><small>/ năm · '+nfmt(nB(R))+' bệnh viện'+(g?' · '+esc(g):'')+'</small></div>'+
      '<div class="v85b" role="img" aria-label="MANI đang cung cấp '+(pq[0]+pq[1])+'%, đã ra hồ sơ '+(pq[2]+pq[3])+'%, chưa ra hồ sơ '+(pq[4]+pq[5])+'%">'+SG.map(function(x,i){ return x[1]>0 ? '<i class="z-'+x[0]+'" style="flex:'+(x[1]/tot*100).toFixed(2)+'">'+(pq[i]>=4?pq[i]+'%':'')+'</i>' : ''; }).join("")+'</div></div>';
    var card=function(k,nm,sub,v,p,L,more){ var on=DM.ty===k; return '<button type="button" data-v77t="'+k+'" class="k-'+k+(on?' on':'')+'" aria-expanded="'+on+'"><span class="t">'+nm+MDI(({ e:"ex", p:"pd", n:"nt" })[k])+'</span><b>'+p+'</b><span class="m">'+fm(v)+'<small> · '+nfmt(nB(L))+' BV</small></span><small>'+sub+'</small>'+(more||'')+'</button>'; };
    /* v89 (người dùng: khối ô treemap "nhìn xấu quá" ⇒ bỏ; "đã ra hồ sơ và chưa ra hồ sơ thuộc một nhóm"): 2 nhóm lớn = Existing Tender · Cơ hội thầu (đã ra + chưa ra hồ sơ; gồm cả khách MANI đến kỳ thầu lại nên không gọi là khách mới) */
    var ov=C.p.v+C.n.v, oL=C.p.L.concat(C.n.L);
    h+='<div class="v85k v89k">'+
      card("e","MANI đang cung cấp","đã trúng thầu, hợp đồng còn hiệu lực",C.c.v+C.w.v,PT(C.c.v+C.w.v,0,1),C.c.L.concat(C.w.L),
        '<span class="y"><i class="z-c"></i><em>Chuyển tiếp từ '+pf+MDI("cf")+'</em><b>'+fm(C.c.v)+'</b></span><span class="y"><i class="z-w"></i><em>Trúng trong '+f+MDI("wn")+'</em><b>'+fm(C.w.v)+'</b></span>')+
      '<div class="v89o"><div class="v89h"><span class="t">Cơ hội thầu'+MDI("op")+'</span><b>'+PT(ov,2,3,4,5)+'</b><span class="m">'+fm(ov)+'<small> · '+nfmt(nB(oL))+' BV</small></span></div><div class="v89i">'+card("p","Đã ra hồ sơ","đã phát hành hồ sơ, chờ kết quả",C.p.v,PT(C.p.v,2,3),C.p.L,(function(){ var m=SG[2][1]; return '<span class="y"><i class="z-pm"></i><em>Đang mời thầu'+MDI("pm")+'</em><b>'+fm(m)+'</b></span><span class="y"><i class="z-p"></i><em>Đang chấm thầu'+MDI("pc")+'</em><b>'+fm(C.p.v-m)+'</b></span>'; })())+
      card("n","Chưa ra hồ sơ","chưa có gói thầu mới",C.n.v,PT(C.n.v,4,5),C.n.L,'<span class="y"><i class="z-n"></i><em>Đến kỳ thầu lại'+MDI("du")+'</em><b>'+fm(SG[4][1])+'</b></span><span class="y"><i class="z-far"></i><em>Còn hạn sau '+f+MDI("fr")+'</em><b>'+fm(SG[5][1])+'</b></span>')+'</div></div></div>';
    if(/^[epn]$/.test(DM.ty)) h+=dmList(DM.ty==="e"?C.c.P.concat(C.w.P):C[DM.ty].P,fm);
    if(!g && gs.length>1){ var mxg=Math.max.apply(null, gs.map(function(k){ return S(by[k],V); }).concat([1e-9]));
      h+='<div class="v77h"><b>Theo nhóm sản phẩm</b></div><div class="v77p">'+gs.map(function(k){ var a=S(by[k],V), c=dmCut4(by[k],V); return '<button type="button" data-v77g="'+esc(k)+'"><span>'+esc(k)+'</span><em><u style="width:'+(a/mxg*100).toFixed(1)+'%">'+(a>0?bar(c,a):'')+'</u></em><b>'+fm(a)+'</b><small>MANI '+pc(c.c.v+c.w.v,a)+'</small></button>'; }).join("")+'</div>'; }
    return h+'</div>';
  }
  /* v85 (22/12/2026, người dùng: "cơ bản chỉ có Existing (từ trước + có kết quả trong năm nay, 2 màu), Pending Tender (đã ra hồ sơ) và chưa ra hồ sơ là phủ hết thị trường; dự hay không, renew hay không là tag"):
     mỗi dòng bệnh viện × nhóm hàng ⇒ phần MANI đang cung cấp vào Existing, phần còn lại vào Chưa ra hồ sơ; đang có gói mở hoặc đang chấm ⇒ cả dòng vào Đã ra hồ sơ. Tổng 3 nhóm = tổng thị trường. */
  /* v87 (rà độ phủ): còn hiệu lực xét theo NGÀY hết hạn (cột "Còn (tháng)" làm tròn về 0 khi hết trong tháng này ⇒ trước đó coi là đã hết); hợp đồng MANI chưa rõ hạn ⇒ tính 12 tháng từ ngày có kết quả */
  function dmLive(o){ if(o.end) return String(o.end)>=NOW; if(o.left!=null) return o.left>0; var l=mi(o.last); return isM(o) ? (l!=null && l+12>=mi(NOW)) : null; }
  function dmPen(o){ return /^(bidm?|po|pu|pdc?|px)$/.test(o.ty||"") || V43.isFk(o); }
  function dmCut(o){
    var t=o.ty||tyOf(o), fy0=fyEnd()-11, e=mi(o.end), won=/^n[crf]$/.test(t), ex=won||t==="cf"||(t==="kr"&&isM(o))||(o.ty==="km"), f, lv=dmLive(o);
    if(/^(bidm?|po|pu|pdc?|px)$/.test(t) || V43.isFk(o)) return [["p",1]];
    if(lv===false) f=0; else { f=(o.nM>0||o.fR>0) ? (o.fR||0) : 0; if(!(f>0) && ex) f=o.qA>0 && o.qAM>0 ? o.qAM/o.qA : 1; }
    f=Math.max(0,Math.min(1,f)); if(f>0.995) f=1;
    var nw=won || (t!=="cf" && e!=null && o.dur>0 && e-o.dur+1>=fy0), a=[]; if(f>0) a.push([nw?"w":"c",f]); if(f<1) a.push(["n",1-f]); return a;
  }
  /* bước thầu của dòng Đã ra hồ sơ: m đang mời · c đang chấm (NPP của MMH dự là nhãn, nằm trong bước) */
  function dmStep(o){ var t=o.ty||""; return /^(po|pd|bidm)$/.test(t) || (!/^(bid|pu|pdc|px)$/.test(t) && o.st==="M" && !((/đóng (\d{4}-\d\d-\d\d)/.exec(o.open||"")||[])[1]<NOW)) ? "m" : "c"; }
  function dmFar(x){ var o=x.o, e=mi(o.end); return e!=null && e>fyEnd() && dmLive(o)!==false; }   /* hợp đồng hiện tại (hãng khác) còn hạn sau FY này ⇒ chưa tới kỳ thầu lại */
  function dmSeg(C){ var r=C.n.P.reduce(function(s,x){ return s+(dmFar(x)?x.v:0); },0), m=C.p.P.reduce(function(s,x){ return s+(dmStep(x.o)==="m"?x.v:0); },0); return [["c",C.c.v],["w",C.w.v],["pm",m],["p",Math.max(0,C.p.v-m)],["n",Math.max(0,C.n.v-r)],["far",r]]; }
  function dmCut4(R,V){ var C={}; ["c","w","p","n"].forEach(function(k){ C[k]={ v:0, L:[], P:[] }; });
    R.forEach(function(o){ dmCut(o).forEach(function(x){ var v=V(o)*x[1]; if(!(v>0) && x[0]!=="p") return; v=v||0; var c=C[x[0]]; c.v+=v; c.L.push(o); c.P.push({ o:o, k:x[0], f:x[1], v:v }); }); }); return C; }
  function pct100(a){ var t=a.reduce(function(s,x){ return s+x; },0)||1, r=a.map(function(x){ return x/t*100; }), q=r.map(Math.floor), d=100-q.reduce(function(s,x){ return s+x; },0);
    r.map(function(x,i){ return [x-q[i],i]; }).sort(function(x,y){ return y[0]-x[0]; }).slice(0,Math.max(0,d)).forEach(function(x){ q[x[1]]++; }); return q; }
  /* nhãn của 1 dòng: chỉ để lọc và đọc thêm, không tạo nhóm mới */
  var TGN={ mt:"Đang mời thầu", ct:"Đang chấm thầu", npp:"NPP của MMH tham dự", xnpp:"NPP của MMH không tham dự", up:"Sales đã cập nhật", rn:"MANI thầu lại", nw:"Đang dùng hãng khác", c:"Chuyển tiếp từ {p}", w:"Trúng trong {f}", due:"Đến hạn trong {f}", gone:"Hợp đồng đã hết", far:"Còn hạn sau {f}", unk:"Chưa rõ hạn" };
  function tgN(k){ var f=FA.fyLbl(); return TGN[k].replace("{f}",f).replace("{p}","FY"+((+String(f).replace(/\D/g,"")||0)-1)); }
  function dmTags(x){ var o=x.o, t=o.ty||tyOf(o), e=mi(o.end), a=[], M=isM(o);
    if(x.k==="c"||x.k==="w"){ a.push(x.k); if(e!=null && e<=fyEnd()) a.push("due"); return a; }
    if(x.k==="p"){ a.push(dmStep(o)==="m"?"mt":"ct"); if(/^bid/.test(t)||o.st==="B") a.push("npp"); else if(t==="px") a.push("xnpp"); }
    else { if(t==="exp") a.push("up"); a.push(e==null && dmLive(o)==null ? "unk" : dmLive(o)===false ? "gone" : e<=fyEnd() ? "due" : "far"); }
    a.push(M && !(x.k==="n" && x.f<1) ? "rn" : "nw"); return a; }
  setTimeout(function(){ try{ if(MQ.matches && TAB==="ov" && !selH && sel<0 && SHEET.state()==="peek") SHEET.to("half"); }catch(_){} }, 900);   /* điện thoại: vào là thấy Tổng quan */
  function dmList(L,fm){ var N={}, A; L.forEach(function(x){ x.t=dmTags(x); x.t.forEach(function(k){ var n=N[k]=N[k]||{ v:0, n:0 }; n.v+=x.v; n.n++; }); });
    if(DM.tg && !N[DM.tg]) DM.tg=""; A=L.filter(function(x){ return !DM.tg || x.t.indexOf(DM.tg)>=0; }).sort(function(a,b){ return b.v-a.v; });
    return '<div class="v77l"><div class="v77g v85t">'+[""].concat(Object.keys(TGN).filter(function(k){ return N[k]; })).map(function(k){ return '<button type="button" data-v85g="'+k+'" class="'+(DM.tg===k?"on":"")+'" aria-pressed="'+(DM.tg===k)+'"'+(k==="rn"?' title="MANI đã hoặc đang cung cấp"':k==="nw"?' title="Hãng khác đang cung cấp"':'')+'>'+esc(k?tgN(k):"Tất cả")+(k?' <small>'+fm(N[k].v)+'</small>':'')+'</button>'; }).join("")+'</div>'+
      A.slice(0,DM.n).map(function(x){ var o=x.o; return '<button type="button" class="v71er q-'+x.k+'" data-v66h="'+o.ni+'|'+esc(o.name)+'"><span class="a"><b>'+esc(o.name)+'</b><small>'+esc(NEW[o.ni]?NEW[o.ni][0]:"")+(o.pic&&!SCOPE.pic()?' · '+esc(o.pic):'')+' · '+esc(dmG(o))+(o.need>0 ? ' '+nfmt(Math.round(o.need*x.f))+' '+esc(dmU(o))+'/năm' : ', hồ sơ chưa rõ số lượng')+'</small><small class="v85g">'+x.t.map(function(k){ return '<em class="g-'+k+'">'+esc(tgN(k))+'</em>'; }).join("")+'</small></span><span class="h">'+esc(x.k==="n" && x.f<1 ? 'Hãng khác, cùng gói với MANI' : isM(o) ? 'MANI' : !o.holder||/^[?\s]+$/.test(o.holder) ? 'Chưa rõ hãng' : o.holder)+(o.end?'<small>HĐ đến '+esc(String(o.end).slice(5,7)+"/"+String(o.end).slice(0,4))+'</small>':'')+'</span><span class="v"><b>'+fm(x.v)+'</b><small>/ năm</small></span></button>'; }).join("")+
      (A.length>DM.n?'<button type="button" class="lnk" data-v77more="1">Xem thêm '+Math.min(25,A.length-DM.n)+' dòng (còn '+(A.length-DM.n)+')</button>':'')+'</div>'; }
  document.addEventListener("click", function(e){ var b=e.target.closest("[data-v77q],[data-v77g],[data-v77t],[data-v77more],[data-v85g]"); if(!b) return; e.preventDefault(); e.stopPropagation(); var d=b.dataset;
    if(d.v77q!=null){ DM.q=+d.v77q; DM.ty=""; try{ localStorage.setItem("tm_dm_q",String(DM.q)); }catch(_){} } else if(d.v77g!=null){ DM.g=d.v77g; DM.ty=""; } else if(d.v77t){ DM.ty=DM.ty===d.v77t?"":d.v77t; DM.tg=""; DM.n=15; } else if(d.v85g!=null){ DM.tg=d.v85g; DM.n=15; } else DM.n+=25;
    var el=document.getElementById("v77"); if(el) el.outerHTML=dmPanel(); }, true);
  var _rs71=renderSide; renderSide=function(){ var r=_rs71.apply(this, arguments);
    try{ if(F.view==="win" && !selH && TAB==="ov" && !(V43.D && V43.D()) && !(typeof NEWS!=="undefined" && NEWS.on()) && !SB.querySelector("#v71exp")){ var P7=dmPanel()+expPanel(); var tb=SB.querySelector(".stabs"); if(tb) tb.insertAdjacentHTML("afterend", P7); else SB.insertAdjacentHTML("afterbegin", P7); } }catch(_){}
    return r; };
  document.addEventListener("click", function(e){ var b=e.target.closest("[data-v71et],[data-v71em],[data-v71emore]"); if(!b) return; e.preventDefault(); e.stopPropagation(); var d=b.dataset;
    if(d.v71et){ EX.t=d.v71et; EX.n=25; } else if(d.v71em!=null){ var m=+d.v71em; EX.m=(EX.m===m||m<0) ? -1 : m; EX.n=25; } else EX.n=(EX.n||25)+25;
    exPaint(); }, true);
  /* v72 (22/12/2026, người dùng: "xem lại các tab khác có bị trùng lặp, có mạch lạc không"): bỏ tab nói lại nội dung đã có —
     Ưu tiên tiếp cận (= Follow up ▸ Renew / New xếp theo tiền), Thầu lại (= hợp đồng hết hạn 12 tháng tới ở Tổng quan; trước đây đọc nguồn khác nên ra số khác),
     Giá trúng (= Thị trường sản phẩm ▸ Theo khoảng giá, Đối thủ), Nhà thầu nha khoa (= trang Nhà thầu). */
  var DROP={ pri:1, re:1, px:1, nt:1 };
  for(var ti=TABS.length-1;ti>=0;ti--){ if(DROP[TABS[ti][0]]) TABS.splice(ti,1); else if(TABS[ti][0]==="fc") TABS[ti][1]="Dự báo số lượng"; }
  if(DROP[TAB]) TAB="fl";
  /* ═ v73 (22/12/2026, người dùng: "Sales có phần nào để cập nhật thông tin các gói thầu ở bệnh viện không, hay bị xoá mất — vẫn phải giữ"):
     trang "Sales cập nhật" = MỌI gói / cơ hội Sales đang theo dõi (kể cả phòng khám tư nhân không có trong kho thầu) + nút "+ Thêm gói theo dõi" (trước ở chế độ Cơ hội Sales đã bỏ).
     Form cập nhật dùng nguyên của FU.open; bước Đang dự thầu · Đã trúng · Trượt do hệ thống ghi (MMH_TenderAuto) ⇒ không có nút. */
  var SC={ f:"op", q:"", n:40 }, AUTO5={ 5:1, 7:1, 8:1 };
  function scDays(at){ var d=Date.parse(String(at||"").replace(" ","T")); return isNaN(d) ? null : Math.floor((Date.now()-d)/864e5); }
  function scAll(){ return FU.cases().filter(function(c){ return c.f && (sel<0 ? SCOPE.inProv(c.f.ni, c.f.oi, c.f.name) : c.f.ni===sel); }); }
  function scKind(c){ return FU.isOpen(c.stage) || c.stage===6 ? "op" : c.stage===7 || c.stage===15 ? "won" : "end"; }
  function scList(){
    var A=scAll(), K=[["op","Đang theo dõi"],["won","Đã trúng"],["end","Trượt, tạm dừng"],["all","Tất cả"]], T=nk(SC.q).split(" ").filter(Boolean);
    var L=A.filter(function(c){ return SC.f==="all" || scKind(c)===SC.f; }).filter(function(c){ if(!T.length) return true; var h=nk([c.f.name, NEW[c.f.ni]&&NEW[c.f.ni][0], c.last.pkg, c.last.tbmt, c.pic, (c.last.it||[]).map(function(i){ return i.code; }).join(" ")].join(" ")); return T.every(function(t){ return h.indexOf(t)>=0; }); });
    L.sort(function(a,b){ return String(b.at).localeCompare(String(a.at)); });
    var h='<div class="v66f"><div class="seg sm" role="group" aria-label="Trạng thái">'+K.map(function(k){ return '<button type="button" data-v73f="'+k[0]+'" class="'+(SC.f===k[0]?"on":"")+'">'+k[1]+' <small>'+A.filter(function(c){ return k[0]==="all" || scKind(c)===k[0]; }).length+'</small></button>'; }).join("")+'</div></div>';
    if(!L.length) return h+'<div class="empty">'+(SC.q?'Không có gói nào khớp “'+esc(SC.q)+'”.':'Chưa có gói nào ở mục này. Bấm "+ Thêm gói theo dõi" để bắt đầu.')+'</div>';
    h+='<div class="v73l">'+L.slice(0,SC.n).map(function(c){ var l=c.last, dd0=scDays(c.at), old=dd0!=null && dd0>30 && scKind(c)==="op" && !AUTO5[c.stage], it=(l.it||[]).filter(function(i){ return i.code||i.kind; });
      var kn=function(i){ var k=FU.KD().filter(function(x){ return x.k===i.kind; })[0]; return i.code || (k?k.n:""); };
      return '<div class="v73r"><div class="a"><button type="button" class="nm" data-v66h="'+c.f.ni+'|'+esc(c.f.name)+'">'+esc(c.f.name)+'</button><small>'+esc([NEW[c.f.ni]?NEW[c.f.ni][0]:"", l.pkg, l.tbmt?"Số TBMT "+l.tbmt:""].filter(Boolean).join(" · "))+'</small>'+
        (it.length?'<small>'+esc(it.slice(0,4).map(function(i){ return kn(i)+(i.qty?" × "+nfmt(i.qty):""); }).join(" · "))+(it.length>4?" …":"")+'</small>':'')+'</div>'+
        '<div class="s"><b>'+esc(FU.SH[c.stage]||"Chưa có bước")+'</b><small'+(old?' class="old"':'')+'>'+esc(MTR(c.pic||""))+(dd0!=null?' · '+(dd0<=0?'hôm nay':dd0+' ngày trước'):'')+'</small></div>'+
        '<div class="u">'+(AUTO5[c.stage]?'<span class="au">Hệ thống tự cập nhật</span>':'<button type="button" class="btn sm pri" data-fu-up="'+esc(c.id)+'">Cập nhật</button>')+'</div></div>'; }).join("")+'</div>'+
      (L.length>SC.n?'<button type="button" class="lnk v66more" data-v73more="1">Xem thêm '+Math.min(40,L.length-SC.n)+' gói (còn '+(L.length-SC.n)+')</button>':'');
    return h;
  }
  function scHtml(){
    if(!FU.tk()) return '<div class="empty">Cần đăng nhập email công ty để xem và cập nhật gói theo dõi.</div>';
    if(!FU._S.loaded){ FU.ensure(); return '<div class="empty">Đang đọc danh sách gói theo dõi…</div>'; }
    return '<div class="v73hd"><input id="v73q" type="search" autocomplete="off" placeholder="Tìm bệnh viện, phòng khám, tên gói, số TBMT, mã sản phẩm" value="'+esc(SC.q)+'" aria-label="Tìm gói theo dõi"><button type="button" class="btn pri" data-fu-new="'+(sel>=0?'P|'+sel:'')+'">+ Thêm gói theo dõi</button></div><div id="v73b">'+scList()+'</div>';
  }
  function scPaint(){ var el=document.getElementById("v73b"); if(el) el.innerHTML=scList(); }
  if(!TABS.some(function(t){ return t[0]==="sc"; })) TABS.splice(1, 0, ["sc","Sales cập nhật"]);
  (function(){ var i=TABS.map(function(t){ return t[0]; }).indexOf("ov"); if(i>0) TABS.unshift(TABS.splice(i,1)[0]); })();
  var _ph73=panelHtml; panelHtml=function(){ return TAB==="sc" ? scHtml() : _ph73.apply(this, arguments); };
  var _cm73=cmOn; cmOn=function(){ return TAB!=="sc" && _cm73(); };
  document.addEventListener("input", function(e){ if(!e.target || e.target.id!=="v73q") return; SC.q=e.target.value; SC.n=40; clearTimeout(SC.t); SC.t=setTimeout(scPaint, 150); });
  /* capture ở window: chạy trước bộ bắt [data-v66h] của dòng Follow up */
  function up73(e){ var b=e.target.closest && e.target.closest("[data-v73up],[data-v73f],[data-v73more]"); if(!b) return; if(e.type==="keydown" && e.key!=="Enter" && e.key!==" ") return;
    e.preventDefault(); e.stopPropagation(); var d=b.dataset;
    if(d.v73f){ SC.f=d.v73f; SC.n=40; scPaint(); return; }
    if(d.v73more){ SC.n+=40; scPaint(); return; }
    var p=d.v73up.indexOf("|"), h=V43.hOf(+d.v73up.slice(0,p), d.v73up.slice(p+1)); if(!h || !h.f) return;
    var op=FU.byFac(h.f).filter(function(c){ return FU.isOpen(c.stage) && !AUTO5[c.stage]; });
    FU.open(op.length===1 ? {caseId:op[0].id} : {f:h.f});
    setTimeout(function(){ var g=document.getElementById("fudlg"); if(g && !g.hidden && !g.contains(document.activeElement)){ var i=g.querySelector("button,select,input,textarea"); if(i) i.focus(); } }, 60); }
  window.addEventListener("click", up73, true); window.addEventListener("keydown", function(e){ if(e.target && e.target.dataset && e.target.dataset.v73up) up73(e); }, true);
  var SG73=""; setInterval(function(){ var s=(FU._S.loaded?1:0)+"|"+((FU._S.rows||[]).length)+"|"+(FU._S.ver||0); if(s===SG73) return; SG73=s;
    if(F.view==="win" && TAB==="sc" && !selH){ var a=document.activeElement; if(a && a.id==="v73q") scPaint(); else renderSide(); } }, 1500);
  window.V71={ expPanel:expPanel, setG:setG };
  if(window.WINMAP){ WINMAP.vnd=vnd; WINMAP.fa4=function(){ var x=DENT ? (FA.dX(SCOPE.own(), sel)||{won:0,bid:0,exp:0,no:0}) : FA.split(FA.scoped()); FA.pend(x, SCOPE.own(), sel); return [x.won,x.bid,x.exp,x.no]; }; }
  /* khối doanh số bên trái: bấm Existing / Renew / New ⇒ mở đúng mục ở bảng bên */
  document.addEventListener("click", function(e){ var b=e.target.closest("[data-v71seg]"); if(!b) return; e.preventDefault();
    try{ V66.seg(b.dataset.v71seg); if(typeof TAB!=="undefined") TAB="fl"; renderSide(); }catch(_){} });
})();
})();

/* ═════════ v60 (07/12/2026, người dùng: "ấn refresh trên app thì app phải cập nhật thay đổi ngay") ═════════
   ① sw.js: bấm tải lại ⇒ luôn lấy trang mới từ máy chủ (không dùng bộ nhớ đệm), chỉ dùng bản lưu khi mất mạng.
   ② Trang tự hỏi máy chủ có bản mới chưa (khi mở, khi quay lại app từ nền, 5 phút / lần): so số ?v= của app.js trong index.html mới
      với bản đang chạy ⇒ khác ⇒ thanh "Đã có bản mới của Tender Map · Tải lại" (bấm ⇒ cập nhật service worker rồi tải lại). */
(function(){
  var me=document.querySelector('script[src*="app.js?v="], script[src*="app.en.js?v="]'), cur=me ? (/[?&]v=([^&]+)/.exec(me.getAttribute("src"))||[])[1] : "";
  if(!cur || location.protocol==="file:") return;
  var busy=false, shown=false, last=0;
  function bar(nv){
    if(shown) return; shown=true;
    var b=document.createElement("div"); b.id="v60up"; b.setAttribute("role","status");
    b.innerHTML='<span>Đã có bản mới của Tender Map (v'+String(nv).replace(/[^0-9A-Za-z.\-]/g,"")+')</span><button type="button" class="btn sm pri">Tải lại</button><button type="button" class="x" aria-label="Để sau">×</button>';
    b.querySelector(".pri").onclick=function(){ go(); };
    b.querySelector(".x").onclick=function(){ b.remove(); };
    document.body.appendChild(b);
  }
  function go(){
    var done=function(){ location.reload(); };
    if(!("serviceWorker" in navigator)) return done();
    navigator.serviceWorker.getRegistration().then(function(r){ return r ? r.update().catch(function(){}) : null; }).then(done, done);
    setTimeout(done, 2500);
  }
  function check(){
    var t=Date.now(); if(busy || t-last<60000) return; busy=true; last=t;
    fetch("index.html?_=" + t, { cache:"no-store", credentials:"same-origin" }).then(function(r){ return r.ok ? r.text() : ""; }).then(function(h){
      busy=false; var m=/app(?:\.en)?\.js\?v=([^"'&]+)/.exec(h||""); if(m && m[1]!==cur) bar(m[1]);
    }, function(){ busy=false; });
  }
  window.TM_VER={ cur:cur, check:function(){ last=0; check(); } };
  setTimeout(check, 8000);
  setInterval(check, 5*60000);
  document.addEventListener("visibilitychange", function(){ if(document.visibilityState==="visible") check(); });
})();
