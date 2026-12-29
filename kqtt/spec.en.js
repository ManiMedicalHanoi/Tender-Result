/* TỰ DỰNG bởi tools/i18n/build.cjs từ spec.js + tools/i18n/en.json — KHÔNG sửa tay */
/* Tender Result — hai màn hình Thông số kỹ thuật · Địa bàn (dao + chỉ khâu nhãn khoa).
   Dữ liệu: gói kho thông số (mmh-backend ▸ tools/spec, Training Hub hsData kind=ts), tải sau khi đăng nhập (core.js ▸ KQ_TS_DATA). Kho này không chứa dữ liệu.
   Khung (tiêu đề, chọn sản phẩm, thời gian từ ngày đến ngày, dòng "Đang xem") dùng chung với app.js qua window.KQ_UI. */
(function(){'use strict';
let DRAW=null,BUSY=null;
let PEND=null,OPENH=null,PENDP=null,OPENP=null;
window.KQ_TS={openProv(p){const UI=window.KQ_UI;if(OPENP)return OPENP(p);PENDP=p;if(UI.nav)UI.nav();UI.go('cd')},openHosp(n,p){const UI=window.KQ_UI;if(OPENH)return OPENH(n,p);PEND=[n,p];if(UI.nav)UI.nav();UI.go('cd')},render(mode){if(DRAW)return DRAW(mode);const UI=window.KQ_UI,$=s=>document.querySelector(s),ttl=mode==='tc'?'Specifications':'Hospitals';
  $('#bar').innerHTML=UI.TT(ttl);const fl=$('#flt');if(fl){fl.innerHTML='';fl.hidden=true}$('#main').className='main';$('#main').innerHTML='<div class="colx"><div class="note">Loading data…</div></div>';$('#foot').innerHTML='';
  if(!BUSY)BUSY=window.KQ_TS_DATA().then(D=>window.KQ_SEAL?KQ_SEAL(D):D).then(D=>{if(window.KQ_TR)KQ_TR(D);DRAW=boot(D);if(PEND){const x=PEND;PEND=null;OPENH(x[0],x[1],1)}else if(PENDP){const x=PENDP;PENDP=null;OPENP(x,1)}else UI.render()}).catch(e=>{BUSY=null;const m=$('#main');if(m&&(UI.mode()==='tc'||UI.mode()==='cd'))m.innerHTML='<div class="colx"><div class="note" title="'+KQ_ERRT(e)+'">Could not load the specification data: '+KQ_ERR(e)+'. Click Refresh to try again.</div></div>'})}};
function boot(D){
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=n=>Math.round(n||0).toLocaleString(window.MLC||'vi-VN'),pc=(a,b)=>b?Math.round(a/b*100):0,P=(a,b)=>pc(a,b)+'%';
const CUR=window.KQ_CUR,fmtV=v=>CUR.num(v),PZ=v=>CUR.price(v);
const dmy=d=>{d=String(d);return d.slice(6,8)+'/'+d.slice(4,6)+'/'+d.slice(0,4)},yr=d=>Math.floor(d/10000);
const iso=d=>{d=String(d);return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8)},unIso=s=>+String(s).replace(/-/g,'');
const fo=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
/* 14/12/2026 Smart Search địa bàn: bỏ dấu, khớp đầu từ, hiểu viết tắt (bv, tp, hcm, rhm, ttyt, dk…) */
const SAB={bv:'benh vien',bvdk:'benh vien da khoa',bvm:'benh vien mat',tp:'thanh pho',hcm:'ho chi minh',tphcm:'thanh pho ho chi minh',sg:'ho chi minh',hn:'ha noi',rhm:'rang ham mat',ttyt:'trung tam y te',dk:'da khoa',dhyd:'dai hoc y duoc',tw:'trung uong',syt:'so y te',dn:'da nang'};
const smTok=q=>fo(q).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(Boolean).flatMap(t=>(SAB[t]||t).split(' '));
const smHay=s=>' '+fo(s).replace(/[^a-z0-9]+/g,' ').trim()+' ';
function smMatch(q){const T=smTok(q);if(!T.length)return null;const rhm=T.includes('ham');return h=>{if(!rhm)h=h.replace(/ ham mat /g,' hammat ');return T.every(t=>h.includes(' '+t))}}
const cut=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
let PR={lo:0,hi:1e9};const UI=window.KQ_UI;
/* 22/12/2026 (rà soát: "Dữ liệu đến 21/12" mà Địa bàn · Thông số kỹ thuật dừng ở 09/12, cùng 1 kỳ mà thị phần MANI 47% và 38%): kho thông số (kind=ts) dựng riêng, không chạy hằng ngày
   ⇒ MẶT HÀNG TRÚNG THẦU lấy từ gói kết quả thầu (kind=kq) mà các trang khác đang dùng; kho thông số chỉ còn giữ phần nghiên cứu (thông số từng hãng, tiêu chí cấu hình, lý do trượt, mã đã trúng).
   Đổi chỉ số địa bàn / loại / hãng của kho thông số sang chỉ số của gói kết quả thầu: loại + tên trùng tên, địa bàn theo số gói rồi tên, hãng theo dòng hàng trùng (gói · nhóm · loại · số lượng). */
(function(){const K=UI.data&&UI.data();if(!K||!K.rows||!K.rows.length)return;
  const bare=s=>{const m=/IB\d{8,}/i.exec(String(s||''));return m?m[0].toUpperCase():''},key=s=>fo(s).replace(/[^a-z0-9]+/g,' ').trim(),gT=new Map(D.G.map((g,i)=>[g.id,i])),kg=K.groups.map(g=>gT.has(g.id)?gT.get(g.id):-1);
  const vote=(m,k,v)=>{let o=m.get(k);if(!o)m.set(k,o=new Map());o.set(v,(o.get(v)||0)+1)},top=o=>o?[...o].sort((a,b)=>b[1]-a[1])[0][0]:undefined;
  const R=[],pkH=new Map(),J=new Map();
  for(const a of K.rows){const g=kg[a[1]];if(g<0)continue;const b=bare(K.pkgs[a[9]]),r=[a[0],g,a[2],a[3],a[4],a[5],a[6],a[7],a[8],a[9],'',0,'',0];r[18]=1;R.push(r);if(b){vote(pkH,b,a[7]);const k=b+'|'+g+'|'+key(K.types[a[2]])+'|'+a[4];if(!J.has(k))J.set(k,[]);J.get(k).push(r)}}
  if(R.length<D.items.length*.8)return;   /* gói kết quả thiếu bất thường ⇒ giữ số cũ */
  const hV=new Map(),bV=new Map();
  for(const r of D.items){const b=bare(D.pkgs[r[9]]);if(!b)continue;const h=top(pkH.get(b));if(h!=null)vote(hV,r[7],h);
    const L=J.get(b+'|'+r[1]+'|'+key(D.types[r[2]])+'|'+r[4]);if(!L)continue;const bk=key(D.brands[r[3]]),x=L.find(y=>!y.u&&key(K.brands[y[3]])===bk)||L.find(y=>!y.u);if(!x)continue;x.u=1;x[10]=r[10]||'';x[12]=r[12]||'';vote(bV,D.brands[r[3]],K.brands[x[3]])}
  const kn=new Map();K.hosps.forEach((h,i)=>{const k=key(h[0]);if(!kn.has(k))kn.set(k,i)});const hM=i=>{const v=top(hV.get(i));if(v!=null)return v;const n=kn.get(key(D.hosps[i][1]));return n==null?-1:n};
  const tn=new Map(K.types.map((t,i)=>[key(t),i])),tM=i=>{const v=tn.get(key(D.types[i]));return v==null?-1:v},all=new Set(K.brands),bM=b=>all.has(b)?b:top(bV.get(b))||b;
  for(const b of Object.keys(D.store)){const n=bM(b);if(n!==b&&!D.store[n])D.store[n]=D.store[b]}
  const cf={};for(const k in D.cfgs){const[h,g,t]=k.split('|'),h2=hM(+h),t2=tM(+t);if(h2<0||t2<0)continue;const k2=h2+'|'+g+'|'+t2,c=D.cfgs[k];c.b=bM(c.b);if(!cf[k2]||cf[k2].d<c.d)cf[k2]=c}
  for(const k in D.lots){const L=D.lots[k];L.h=hM(L.h);L.wb=(L.wb||[]).map(bM);for(const x of L.bids||[])for(const y of x.br||[])y[0]=bM(y[0])}
  const sg={};for(const t in D.seg){const v=tM(+t);if(v>=0)sg[v]=D.seg[t]}
  const nice=s=>{s=String(s||'');return s!==s.toUpperCase()?s:s.toLowerCase().replace(/(^|\s|\()(\p{L})/gu,(m,a,b)=>a+b.toUpperCase())};
  D.items=R;D.cfgs=cf;D.seg=sg;D.types=K.types;D.brands=K.brands;D.wins=K.wins.concat(['Unknown bidder']);D.pkgs=K.pkgs;D.provs=K.provs;D.hosps=K.hosps.map(h=>['',nice(h[0]),h[1],h[2],h[3]]);
  for(const r of R)if(r[8]<0)r[8]=K.wins.length;
  D.to=K.rows.reduce((m,r)=>Math.max(m,r[0]),0);
})();
const ST={view:'sp',sv:'m',all:0,g:'MK-DAO',sel:new Set(),cf:'',bf:'',q:'',reg:'',prov:'',grp:'',by:'q',hs:-1,opp:'',n:30,jump:0,av:'y'};
const GI=g=>D.G.findIndex(x=>x.id===g),I=D.items,bn=i=>D.brands[i],GS={'MK-DAO':'Knives','MK-CHI':'Sutures','NG-MANIPLER':'Skin staplers','NK-TRAM-TAY':'Hand files','NK-TRAM-MAY':'Rotary files','NK-TRAM-BIT':'Obturation','NK-MUI-KHOAN':'Burs','NK-COMPOSITE':'Composite','NK-KEO-DAN':'Bonding agents','NK-TAY-TRANG':'Whitening'};
const inP=d=>d>PR.lo&&d<=PR.hi;
/* LÀM SẠCH số lượng (14/12/2026, người dùng: composite BV Việt - Hàn Đà Nẵng ra 370 nghìn tuýp) — GIỐNG HỆT mmh-backend ▸ tools/kqtt/build3.mjs (gói kq của các tab khác), vì gói thông số (kind=ts) dựng riêng, chưa qua bước này:
   ① composite ghi đơn vị mg (giá trị ÷ SL < 1.500 đ) ⇒ quy về tuýp (2 g lỏng · 4 g đặc) · ② giá / đơn vị < 1/20 mức thấp nhất của nhóm ⇒ giữ số lượng, bỏ giá + giá trị. Thị phần luôn tính theo số lượng. */
{const LO={'MK-DAO':4e4,'MK-CHI':15e3,'NG-MANIPLER':6e4,'NK-TRAM-TAY':6e3,'NK-TRAM-MAY':15e3,'NK-TRAM-BIT':12e3,'NK-MUI-KHOAN':12e3,'NK-CHI':5e3,'NK-COMPOSITE':7e4,'NK-KEO-DAN':2e5,'NK-TAY-TRANG':8e4};
  for(const r of I){if(r[18])continue;const G=D.G[r[1]],g=G&&G.id,lo=LO[g],q=r[4],v=r[6];if(!lo||!(q>0&&v>0))continue;const u=v/q;
    if(g==='NK-COMPOSITE'&&u<1500){const per=/long|flow/.test(fo(D.types[r[2]]))?2:4;r[4]=Math.max(1,Math.round(q/1000/per));r[5]=Math.round(v/r[4])}
    else if(u<lo/20){r[5]=0;r[6]=0}r[18]=1}}
/* Trung bình 1 năm (tab Địa bàn): số lượng, giá trị ÷ số năm hợp đồng — thời hạn lấy theo số TBMT từ gói kết quả thầu; chưa rõ hoặc dưới 12 tháng ⇒ giữ nguyên */
let AV=0;for(const r of I){const du=UI.durOf?UI.durOf(r[10]||D.pkgs[r[9]]):0;r[14]=du>12?12/du:1;r[15]=du||0}
const q4=r=>AV?r[4]*r[14]:r[4],v6=r=>AV?r[6]*r[14]:r[6],kDur=a=>new Set(a.filter(r=>r[15]>0).map(r=>r[9])).size;
function gItems(g){const gi=GI(g);return I.filter(r=>r[1]===gi&&inP(r[0]))}
function gLots(g){const gi=GI(g);return Object.values(D.lots).filter(L=>L.g===gi&&inP(L.d))}
function agg(a,key){const m=new Map();for(const r of a){const k=key(r);let o=m.get(k);if(!o)m.set(k,o={k,q:0,v:0,n:0,a:[]});o.q+=q4(r);o.v+=v6(r);o.n++;o.a.push(r)}return[...m.values()].sort((x,y)=>y.q-x.q)}
const sumQ=a=>a.reduce((s,r)=>s+q4(r),0),sumV=a=>a.reduce((s,r)=>s+v6(r),0);
const UNK='Unknown brand';
function colorOf(g){const gi=GI(g),tb=agg(I.filter(r=>r[1]===gi),r=>bn(r[3])).map(o=>o.k).filter(b=>b!=='MANI'&&b!==UNK),m=new Map([['MANI','var(--mani)'],[UNK,'var(--unk)']]);tb.slice(0,3).forEach((b,i)=>m.set(b,'var(--c'+(i+1)+')'));return b=>m.get(b)||'var(--oth)'}
function lgdOf(g){const gi=GI(g),tb=agg(I.filter(r=>r[1]===gi),r=>bn(r[3])).map(o=>o.k).filter(b=>b!=='MANI'&&b!==UNK).slice(0,3),col=colorOf(g);return `<small class="lgd">${['MANI',...tb].map(b=>`<span><i style="background:${col(b)}"></i>${esc(b)}</span>`).join('')}<span><i style="background:var(--oth)"></i>Other brands</span></small>`}
/* kho thông số */
const critOf=g=>D.crit[g].concat(D.crit.common);
const NP={s:'u',v:''};
function st(b,id,g){const S=D.store[b];if(!S)return NP;if(id[0]==='X'){const F=S.g&&S.g[g]&&S.g[g].f;return(F&&F[id])||(S.c&&S.c[id])||NP}const G=S.g&&S.g[g];return(G&&G.f&&G.f[id])||NP}
const SL={y:'Meets',n:'Does not meet',p:'Partly meets',u:'Not disclosed'},SO={n:0,p:1,u:2,y:3};
const CAT={gia:['Price','g'],gia_vuot:['Over planned price','g'],ky_thuat:['Technical','k'],ho_so:['Documents','h'],bao_cao:['Per evaluation report','h'],khac:['Unknown','g']};
function lossOf(b,g){const out=[];for(const L of gLots(g))for(const x of L.bids){if(x.win)continue;if((x.br||[]).length&&x.br[0][0]===b&&x.br[0][2]>=.6)out.push({L,x})}return out.sort((x,y)=>y.L.d-x.L.d)}
function suggest(b,g){const out=[];for(const c of critOf(g)){if(st('MANI',c.id,g).s!=='y')continue;const s=st(b,c.id,g).s;if(s==='n')out.push({id:c.id,c,s,w:2});else if(s==='u'||s==='p')out.push({id:c.id,c,s,w:1})}const S=D.store[b]||{};return out.filter(o=>!(o.id==='X01'&&S.vn)).sort((a,b)=>b.w-a.w)}
function preset(b,g){const s=suggest(b,g),n=s.filter(o=>o.s==='n'),u=s.filter(o=>o.s!=='n');return n.concat(u.slice(0,n.length?2:4))}
const CKT={v:['','Source page opened and this content confirmed (checked 14/12/2026)'],g:['page asks for healthcare professional confirmation','The brand page asks "Are you healthcare professional?". Click Yes to view. A screenshot of the page is available.'],w:['not checked automatically','The source page opens, but the content is in an image or scanned PDF, so it could not be checked automatically.'],b:['page blocks automated access','The source page blocks automated access, so the content could not be verified automatically.']};
const srcA=(u,ctx,br,o)=>{const l=String(u||'').split(/\s+\|\s+/).map(x=>window.KQ_SRCFIX?window.KQ_SRCFIX(x,ctx,br):(String(x).match(/https?:\/\/[^\s|)]+/)||[''])[0]).filter(Boolean);const ck=o&&o.ck,t=CKT[ck];
  return l.map((x,i)=>`<a href="${esc(x)}" target="_blank" rel="noopener"${t?` title="${esc(t[1])}"`:''}>${l.length>1?'Source '+(i+1):'Source'}</a>`).join(' ')+(o&&o.sh&&D.shots&&D.shots[o.sh]?` <button type="button" class="shb" data-sh="${esc(o.sh)}" title="${esc(CKT.g[1])}">Source page image</button>`:'')+(t&&t[0]&&ck!=='g'?` <small class="ckt ${ck}" title="${esc(t[1])}">${t[0]}</small>`:'')};
const val=s=>s.s==='u'&&!s.v?'<span class="mu">Not disclosed</span>':esc(cut(s.vi||s.v,190));
function seg(el,items,cur,on){el.innerHTML=items.map(([k,n])=>`<button aria-pressed="${k===cur}" data-k="${esc(k)}">${esc(n)}</button>`).join('');$$('button',el).forEach(b=>b.onclick=()=>on(b.dataset.k))}
/* thanh điều khiển chung */
function bar(title,ph,extra){
  $('#bar').innerHTML=UI.TT(title)+UI.prodBar()+`<input class="tq" id="q" type="search" placeholder="${ph}" aria-label="${ph}" value="${esc(ST.q)}"><div class="sp"></div>${extra||''}`+UI.timeCtl();
  UI.prodBarWire();UI.timeWire();const fl=$('#flt');if(fl){fl.innerHTML='';fl.hidden=true}
  let t=0;$('#q').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{ST.q=e.target.value;ST.n=30;render();const q=$('#q');q.focus();q.setSelectionRange(q.value.length,q.value.length)},220)}}
const perTxt=()=>UI.perTxt(),SRC=()=>`<span class="nt">Source: muasamcong, up to ${dmy(D.to)}</span>`;
function render(){UI.go(ST.view==='sp'?'tc':'cd')}
function draw(mode){const g=UI.g();if(g!==ST.g){ST.g=g;ST.sel=new Set();ST.cf=ST.bf='';ST.hs=-1;ST.opp='';ST.n=30}
  const v=mode==='tc'?'sp':'cdt';if(v!==ST.view){ST.view=v;ST.q='';ST.n=30}
  PR=UI.perRange();
  if(GI(ST.g)<0){bar(mode==='tc'?'Specifications':'Hospitals','Search','');$('#main').className='main';$('#main').innerHTML=`<div class="colx"><div class="note">No technical criteria data for this product group yet. Available data: ${D.G.map(x=>`<button class="tl" data-g="${x.id}">${esc(x.name)}</button>`).join(' ')}</div></div>`;$$('#main [data-g]').forEach(b=>b.onclick=()=>UI.setG(b.dataset.g));$('#foot').innerHTML='';return}
  AV=ST.view==='sp'||ST.av==='y'?1:0;   /* Thông số kỹ thuật: số lượng trung bình 1 năm như Thị trường, Đối thủ (trước là cả hợp đồng ⇒ thị phần lệch giữa các trang) */
  const key=ST.view+ST.sv,L0=$('#L'),sl=L0&&L0.dataset.k===key?L0.scrollTop:0,sy=scrollY;
  (ST.view==='sp'?(ST.sv==='b'?spBrand:spMx):cdt)();
  const L=$('#L');if(L){L.dataset.k=key;L.scrollTop=sl}
  $$('.bk2').forEach(b=>b.onclick=()=>UI.toList?UI.toList():scrollTo({top:0,behavior:'smooth'}));
  if(ST.jump){ST.jump=0;const R=$('#R');if(innerWidth<1160&&R){if(UI.jump)UI.jump(R,sy);else R.scrollIntoView({block:'start'})}else{if(R)R.scrollTop=0;scrollTo(0,sy)}}else scrollTo(0,sy)}
const goBrand=b=>{ST.view='sp';ST.sv='b';ST.bf=b;ST.q='';ST.jump=1;render()};
const goHosp=h=>{ST.view='cdt';ST.hs=h;ST.q='';ST.reg=ST.prov=ST.grp=ST.opp='';ST.jump=1;render()};
/* mở hồ sơ 1 bệnh viện từ tab khác (tên + tỉnh, gói kết quả thầu) — tên viết hoa khác nhau ⇒ so sau khi bỏ dấu; không có trong gói này ⇒ bảng mọi gói thầu của địa bàn */
const hk=s=>fo(s).replace(/[^a-z0-9]+/g,' ').trim();
OPENH=(n,p,pushed)=>{const g=UI.g();if(GI(g)>=0&&g!==ST.g){ST.g=g;ST.sel=new Set();ST.cf=ST.bf='';ST.opp='';ST.n=30}const gi=GI(ST.g),has=new Set(I.filter(r=>r[1]===gi).map(r=>r[7])),k=hk(n),pk=hk(p),c=D.hosps.map((h,i)=>[h,i]).filter(([h,i])=>hk(h[1])===k&&has.has(i)),x=c.find(([h])=>hk(D.provs[h[2]])===pk)||c[0];
  if(!x){UI.hsOpen(n,p);return}if(!pushed&&UI.nav&&UI.mode()!=='cd')UI.nav();goHosp(x[1])};
OPENP=(p,pushed)=>{const i=D.provs.findIndex(x=>hk(x)===hk(p));const g=UI.g();if(GI(g)>=0)ST.g=g;if(!pushed&&UI.nav&&UI.mode()!=='cd')UI.nav();ST.view='cdt';ST.hs=-1;ST.q='';ST.reg='';ST.prov=i>=0?String(i):'';ST.n=30;UI.mode()==='cd'?render():UI.go('cd')};
const BK='<div><button class="tl bk2">‹ List</button></div>';
const barL=(l,T,col,attr)=>{const mx=Math.max(1,...l.map(x=>x.v));return l.map(x=>{const at=attr?attr(x):'';return `<div class="ntr${at?' ck':''}"${at?' '+at:''}><span title="${esc(x.n)}">${esc(x.n)}</span><i><u style="width:${Math.max(2,pc(x.v,mx))}%;background:${col?col(x):'var(--b3)'}"></u></i><b>${P(x.v,T)}</b><em>${nf(x.v)}</em></div>`}).join('')||'<div class="note">No data yet.</div>'};
const yBars=(rows,g)=>{const col=colorOf(g),by=agg(rows,r=>yr(r[0])).sort((x,y)=>x.k-y.k),mx=Math.max(1,...by.map(x=>x.q));return by.map(x=>{const b=agg(x.a,r=>bn(r[3]));return `<div class="ntr yb"><span>${x.k}</span><i>${b.map(o=>`<u style="width:${(o.q/mx*100).toFixed(1)}%;background:${col(o.k)};border-radius:0" title="${esc(o.k)} ${nf(o.q)}"></u>`).join('')}</i><b>${nf(x.q)}</b><em title="${esc(b.slice(0,3).map(o=>o.k+' '+P(o.q,x.q)).join(' · '))}">${esc(b[0].k)} ${P(b[0].q,x.q)}</em></div>`}).join('')};
/* ═════ THÔNG SỐ KỸ THUẬT · bảng so sánh thông số MANI với từng hãng trúng thầu ═════ */
const MKW={y:'Meets',n:'Does not meet',p:'Partly meets',u:'Not disclosed'};
function spBar(){bar('Specifications','Search brands','<div class="ctl">View <div class="seg" id="sV"></div></div>');seg($('#sV'),[['m','Comparison table'],['b','By brand']],ST.sv,k=>{ST.sv=k;ST.n=30;render()})}
function spMx(){const g=ST.g,G=D.G[GI(g)],crit=critOf(g),a=gItems(g),tq=sumQ(a),TB=agg(a,r=>bn(r[3])).filter(o=>o.k!==UNK),oth=TB.filter(o=>o.k!=='MANI'),mn=TB.find(o=>o.k==='MANI');
  spBar();$('#selb').classList.remove('on');document.body.classList.remove('hasselb');
  const f=fo(ST.q),flt=oth.filter(o=>!f||(M0=>!M0||M0(smHay(o.k+' '+((D.store[o.k]||{}).country||''))))(smMatch(ST.q))),NC=6,cols=ST.all||f?flt:flt.slice(0,NC);
  const hit={};for(const X of gLots(g))for(const x of X.bids)if(!x.win)for(const c of (x.rc||[]))hit[c]=(hit[c]||0)+1;
  const nNo=b=>crit.filter(c=>st('MANI',c.id,g).s==='y'&&st(b,c.id,g).s==='n').length;
  const head=`<tr><th class="k">Parameter</th><th class="m"><b>MANI</b><small>${mn?nf(mn.q)+' '+G.unit+' · '+P(mn.q,tq):'No awards in the period'}</small></th><th class="x">Brands not meeting</th>${cols.map(o=>{const S=D.store[o.k]||{},n=nNo(o.k);return `<th><button class="mxh" data-b="${esc(o.k)}"><b>${esc(o.k)}</b><small>${esc(S.country||'Country of origin unknown')}</small><small>${nf(o.q)} ${G.unit} · ${P(o.q,tq)}</small><small class="${n?'no':''}">Does not meet: ${n}</small></button></th>`}).join('')}</tr>`;
  let body='',sec='';for(const c of crit){const s2=c.id[0]==='X'?'Origin and certification':'Specifications';if(s2!==sec){sec=s2;body+=`<tr class="gh"><td colspan="${3+cols.length}"><span>${sec}</span></td></tr>`}
    const m=st('MANI',c.id,g),cn={y:0,n:0,p:0,u:0};for(const o of oth)cn[st(o.k,c.id,g).s]++;
    body+=`<tr><td class="k">${esc(c.name)}${hit[c.id]?`<em>ruled out ${hit[c.id]} bids</em>`:''}</td><td class="m">${esc(cut(c.id[0]==='X'?(m.v||c.mani):c.mani,120))}</td><td class="x">${cn.n?`<b>${cn.n}</b> / ${oth.length}`:`0 / ${oth.length}`}${cn.u?`<small>${cn.u} not disclosed / not verified</small>`:''}</td>${cols.map(o=>{const s=st(o.k,c.id,g),t=s.vi||s.v||'';return `<td class="c ${s.s}"${t?` title="${esc(t)}"`:''}><span class="mk">${s.ck==="x"?"Not verified":MKW[s.s]}</span>${t&&s.s!=='u'?`<span class="vv">${esc(cut(t,70))}</span>`:''}</td>`}).join('')}</tr>`}
  $('#main').className='main';
  $('#main').innerHTML=`<div class="colx"><div class="sec"><h2>Specifications of MANI and winning brands<small>${cols.length} of ${oth.length} brands</small></h2>${cols.length?`<div class="tw mxw"><table class="tbl mx" style="width:calc(var(--mk) + var(--mm) + var(--mxx) + ${cols.length}*var(--mb))"><colgroup><col class="ck"><col class="cm"><col class="cx">${cols.map(()=>'<col class="cb">').join('')}</colgroup><thead>${head}</thead><tbody>${body}</tbody></table></div>`:'<div class="note">No matching brands.</div>'}${!f&&flt.length>NC?`<div style="margin-top:10px"><button class="tl" id="mxAll">${ST.all?'Show only the top '+NC+' winning brands':'Show all '+flt.length+' brands'}</button></div>`:''}</div></div>`;
  $$('.mxh').forEach(b=>b.onclick=()=>goBrand(b.dataset.b));const ma=$('#mxAll');if(ma)ma.onclick=()=>{ST.all=!ST.all;render()};
  $('#foot').innerHTML=`<span>Showing: <b>${esc(G.name)}</b> · <b>${crit.length}</b> parameters · <b>${oth.length}</b> brands besides MANI · <b>${nf(tq)}</b> ${G.unit} · ${perTxt()}</span>${SRC()}`}
function lossTbl(T,g,brandCol){return `<div class="tw"><table class="tbl"><thead><tr><th class="l">Date</th><th class="l">Hospitals</th><th class="l">Bidders</th>${brandCol?'<th class="l">Usual brand</th>':''}<th>vs. awarded price</th><th class="l">Reason</th></tr></thead><tbody>${T.map(({L,x})=>`<tr><td>${dmy(L.d)}</td><td class="l"><button class="nta" data-h="${L.h}">${esc(cut(L.inv,46))}</button></td><td class="l"><button class="nta" data-nt="${esc(x.n)}">${esc(cut(x.n,44))}</button></td>${brandCol?`<td class="l">${esc(((x.br||[])[0]||[''])[0])}</td>`:''}<td>${x.pct==null?'':(x.pct>0?'+':'')+nf(x.pct)+'%'}</td><td class="w"><span class="rs ${CAT[x.cat||'khac'][1]}">${CAT[x.cat||'khac'][0]}</span> ${esc(cut(x.why,170))}</td></tr>`).join('')}</tbody></table></div>`}
/* ═════ TIÊU CHÍ KỸ THUẬT · theo hãng ═════ */
function spBrand(){const g=ST.g,G=D.G[GI(g)],crit=critOf(g),a=gItems(g),tq=sumQ(a),TB=agg(a,r=>bn(r[3])).filter(o=>o.k!==UNK);TB.forEach((o,i)=>o.rank=i+1);
  spBar();$('#selb').classList.remove('on');document.body.classList.remove('hasselb');const f=fo(ST.q),Lst=TB.filter(o=>!f||(M0=>!M0||M0(smHay(o.k+' '+((D.store[o.k]||{}).country||''))))(smMatch(ST.q)));if(!Lst.some(o=>o.k===ST.bf))ST.bf=Lst[0]?Lst[0].k:'';
  const mx=Math.max(1,...Lst.map(o=>o.q)),top=Lst.slice(0,ST.n),sel=Lst.find(o=>o.k===ST.bf);if(sel&&!top.includes(sel))top.push(sel);const GT='grid-template-columns:1.6em minmax(0,1fr) 30px 4.6em 3.4em';
  $('#main').className='main g2 g4';
  $('#main').innerHTML=`<div class="colx" id="L"><div class="sec"><h2>Brand ranking<small>${nf(Lst.length)} brands</small></h2><div class="rk br" id="bL"><div class="hd" style="${GT}"><span>#</span><span>Brand</span><span></span><span>Quantity</span><span>Market share</span></div>${top.map(o=>`<button style="${GT}" aria-pressed="${o.k===ST.bf}" data-k="${esc(o.k)}"><span class="p" style="text-align:left">${o.rank}</span><span class="n ntn"><i class="dot" style="background:${o.k==='MANI'?'var(--mani)':'transparent'}"></i><span>${esc(o.k)}</span></span><span class="tr"><i style="width:${pc(o.q,mx)}%;background:${o.k==='MANI'?'var(--mani)':'var(--oth)'}"></i></span><span class="v">${nf(o.q)}</span><span class="p">${P(o.q,tq)}</span></button>`).join('')}${Lst.length>ST.n?`<button id="more" style="grid-template-columns:1fr;justify-items:center;color:var(--steel)">Show ${Math.min(30,Lst.length-ST.n)} more brands</button>`:''}${Lst.length?'':'<div class="note">No matching brands.</div>'}</div></div></div><div class="colx" id="R"></div>`;
  $$('#bL button[data-k]').forEach(b=>b.onclick=()=>{ST.bf=b.dataset.k;ST.jump=1;render()});const mo=$('#more');if(mo)mo.onclick=()=>{ST.n+=30;render()};
  $('#foot').innerHTML=`<span>Showing: <b>${esc(G.name)}</b> · <b>${nf(Lst.length)}</b> brands · <b>${nf(tq)}</b> ${G.unit} · ${perTxt()}</span>${SRC()}`;
  if(!sel){$('#R').innerHTML='';return}
  const b=sel.k,S=D.store[b]||{},ba=sel.a,isM=b==='MANI',sug=isM?[]:suggest(b,g),nN=sug.filter(o=>o.s==='n').length,nU=sug.length-nN,loss=isM?[]:lossOf(b,g),lk=loss.filter(o=>o.x.cat==='ky_thuat').length,lg=loss.filter(o=>/^gia/.test(o.x.cat)).length;
  const ps=ba.filter(r=>r[5]>0).map(r=>r[5]).sort((x,y)=>x-y),med=ps[ps.length>>1]||0,hs=agg(ba,r=>r[7]),ws=agg(ba,r=>r[8]),bt=agg(ba,r=>r[2]);
  const codes=new Map();for(const r of ba)for(const c of String(r[12]||'').split('·').map(x=>x.trim()).filter(Boolean))codes.set(c,(codes.get(c)||0)+r[4]);const cl=[...codes.entries()].sort((x,y)=>y[1]-x[1]);
  const rows=crit.map(c=>({c,m:st('MANI',c.id,g),s:st(b,c.id,g)})),ord=isM?rows:rows.slice().sort((x,y)=>SO[x.s.s]-SO[y.s.s]);
  let h=BK+`<div class="sec"><div class="nth"><div><div class="hnm">${esc(b)}</div><div class="hs2">${esc(S.country||'Country of origin unknown')}${S.vn?' · made in Vietnam':S.g7?' · G7':S.country?' · outside G7':''} · Ranked ${sel.rank} of ${TB.length}${S.site?` · <a href="${esc(S.site)}" target="_blank" rel="noopener">Brand website</a>`:''}</div></div></div>
    <div class="ntk"><div><span>Awarded qty</span><b>${nf(sel.q)} ${G.unit}</b></div><div><span>Market share</span><b>${P(sel.q,tq)}</b></div><div><span>Hospitals</span><b>${hs.length}</b></div><div><span>Typical price</span><b>${med?PZ(med)+' '+CUR.su():'—'}</b></div>${isM?'':`<div><span>MANI specifications not met</span><b>${nN} parameters</b></div><div><span>Not disclosed</span><b>${nU} parameters</b></div>`}</div></div>`;
  h+=`<div class="sec"><h2>${isM?'Specifications published by MANI':'Compared with MANI specifications'}<small>${crit.length} parameters</small></h2><div class="cmp ${isM?'c2':'c4'}"><div class="hd"><span>Parameter</span><span>MANI</span>${isM?'':`<span>${esc(b)}</span>`}</div>${ord.map(({c,m,s})=>`<div class="row"><span class="k">${isM?'':`<i class="sd ${s.s}" title="${SL[s.s]}"></i>`}${esc(c.name)}</span><span class="t" data-l="MANI">${esc(c.id[0]==='X'&&isM?cut(m.v||c.mani,190):c.mani)} ${isM?srcA(m.src,m.v,'MANI',m):''}</span>${isM?'':`<span class="t" data-l="${esc(b)}"><em class="mk ${s.s}">${s.ck==="x"?"Not verified":MKW[s.s]}</em>${s.s==='u'&&!s.v?'':val(s)} ${srcA(s.src,s.v,b,s)}</span>`}</div>`).join('')}</div></div>`;
  if(loss.length)h+=`<div class="sec"><h2>Not awarded<small>${loss.length} bids · ${lk} on technical grounds · ${lg} on price</small></h2>${lossTbl(loss.slice(0,30),g,0)}</div>`;
  const byY=agg(ba,r=>yr(r[0])).sort((x,y)=>x.k-y.k),mxY=Math.max(1,...byY.map(x=>x.q));
  h+=`<div class="sec"><div class="ntg"><div><h4>By year</h4>${byY.map(x=>`<div class="ntr t3"><span>${x.k}</span><i><u style="width:${pc(x.q,mxY)}%;background:${isM?'var(--mani)':'var(--b3)'}"></u></i><em>${nf(x.q)}</em></div>`).join('')}</div>
    <div><h4>Types won</h4>${barL(bt.slice(0,7).map(o=>({n:D.types[o.k],v:o.q})),sel.q)}</div>
    <div><h4>Top buying hospitals</h4>${barL(hs.slice(0,7).map(o=>({n:D.hosps[o.k][1],v:o.q,h:o.k})),sel.q,null,x=>`data-h="${x.h}"`)}</div>
    <div><h4>Winning bidder</h4>${barL(ws.slice(0,7).map(o=>({n:D.wins[o.k],v:o.q})),sel.q,null,x=>/^(chưa rõ|unknown)/i.test(x.n)?'':`data-nt="${esc(x.n)}" title="View bidder profile"`)}</div></div></div>`;
  if(cl.length)h+=`<div class="sec"><h2>Codes won<small>${cl.length} codes</small></h2><div class="cps">${cl.slice(0,48).map(([c,q])=>`<span class="cp">${esc(cut(c,40))}<small>${nf(q)}</small></span>`).join('')}</div></div>`;
  if((S.docs||[]).length)h+=`<div class="sec"><h2>Brand documents<small>${S.docs.length} documents</small></h2><div class="lk">${S.docs.slice(0,10).map(d=>`<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title||d.name||d.url)}</a>`).join('')}</div></div>`;
  $('#R').innerHTML=h;$$('#R [data-h]').forEach(e=>e.onclick=()=>goHosp(+e.dataset.h));
  }
/* ═════ CHỦ ĐẦU TƯ ═════ */
function segOf(p,t){const s=D.seg[t];if(!s||!p)return -1;return p<=s[0]?0:p<=s[1]?1:2}const SEG=['Low','Mid','High'];
const _bs={};function bSeg(b,g){const k=b+'|'+g;if(k in _bs)return _bs[k];const gi=GI(g),a=I.filter(r=>r[1]===gi&&bn(r[3])===b&&r[5]>0);let lo=0,sa=0,hi=0;for(const r of a){const s=D.seg[r[2]];if(!s||!s[2])continue;const x=r[5]/s[2];x<.75?lo+=r[4]:x>1.25?hi+=r[4]:sa+=r[4]}const t=lo+sa+hi;return _bs[k]=!t?-1:lo/t>=.5?0:hi/t>=.5?2:1}
const BSEG=['priced below MANI','same segment as MANI','priced above MANI'];
function hStat(h,a){const ly=Math.max(...a.map(r=>yr(r[0]))),la=a.filter(r=>yr(r[0])===ly),lq=sumQ(la),mq=sumQ(la.filter(r=>bn(r[3])==='MANI')),inc=agg(la,r=>bn(r[3])),by=agg(a,r=>yr(r[0])).sort((x,y)=>x.k-y.k).map(x=>({y:x.k,q:x.q,b:agg(x.a,r=>bn(r[3]))}));
  const ha=hAll(h).filter(r=>yr(r[0])<=ly),byH=agg(ha,r=>yr(r[0])).sort((x,y)=>x.k-y.k).map(x=>({y:x.k,q:x.q,b:agg(x.a,r=>bn(r[3])).filter(o=>o.k!==UNK)})).filter(x=>x.b.length);
  let chg='';if(byH.length>1){const p=byH[byH.length-2].b[0],c=byH[byH.length-1].b[0];if(p&&c&&p.k!==c.k&&byH[byH.length-1].y===ly)chg=p.k+' '+byH[byH.length-2].y+' → '+c.k+' '+ly}return{h,a,la,ly,tq:sumQ(a),tv:sumV(a),lq,ms:pc(mq,lq),inc,by,byH,chg,pk:new Set(a.map(r=>r[9])).size}}
/* toàn bộ lịch sử (mọi năm) của 1 địa bàn × nhóm SP đang xem — dùng cho chuỗi hãng qua các năm */
const _ha={};function hAll(h){const k=h+'|'+ST.g;if(_ha[k])return _ha[k];const gi=GI(ST.g);return _ha[k]=I.filter(r=>r[7]===h&&r[1]===gi)}
function sigOfH(h,g){const out=[];for(const k in D.cfgs){const[hh,gg,t]=k.split('|');if(+hh!==h||+gg!==GI(g))continue;const c=D.cfgs[k];if(inP(c.d))out.push({t:+t,c})}return out.sort((a,b)=>b.c.d-a.c.d)}
function sigEval(b,sg,g){const S=D.store[b];if(!S)return{s:'u'};const x=D.sig[sg];if(x.crit==='G7')return{s:S.g7||S.vn?'y':S.country?'n':'u'};if(!x.crit)return{s:'y'};return st(b,x.crit,g)}
const OPP={m:['g','Existing Tender'],k:['r','Held by low-price brand · open specification'],c:['o','Held by low-price brand · specification with requirements'],s:['o','Held by same-segment brand'],h:['o','Held by higher-priced brand'],u:['','Unknown brand']};
function opp(S,g){const inc=S.inc.filter(o=>o.k!==UNK),top=inc[0];if(!top)return{k:'u'};const riv=inc.filter(o=>o.k!=='MANI')[0];if(S.ms>=50||!riv)return{k:'m',riv:riv&&riv.k};
  const sgAll=[...new Set(sigOfH(S.h,g).flatMap(s=>s.c.sg))],nd=sgAll.filter(i=>D.sig[i].disc).length,bs=bSeg(riv.k,g);return{k:bs===0?(nd<=1?'k':'c'):bs===2?'h':'s',riv:riv.k,rq:riv.q}}
function cdt(){const g=ST.g,G=D.G[GI(g)],a0=gItems(g);$('#selb').classList.remove('on');document.body.classList.remove('hasselb');
  const provs=[...new Set(a0.map(r=>D.hosps[r[7]][2]))].map(i=>[i,D.provs[i]]).filter(x=>x[1]&&(!ST.reg||D.hosps.some(H=>H[2]===x[0]&&H[3]===ST.reg))).sort((x,y)=>x[1].localeCompare(y[1],'vi'));
  bar('Hospitals','Search hospital, province · e.g. bv mắt hcm',`<div class="ctl">Region <div class="seg" id="sR"></div></div><div class="ctl">Province <select id="sP" aria-label="Province"><option value="">All</option>${provs.map(([i,n])=>`<option value="${i}" ${String(i)===ST.prov?'selected':''}>${esc(n)}</option>`).join('')}</select></div><div class="ctl">Group <div class="seg" id="sN"></div></div><div class="ctl">Sort by <div class="seg" id="sB"></div></div><div class="ctl">Based on <div class="seg" id="sA"></div></div>`);
  seg($('#sA'),[['y','Annual average'],['t','Full contract']],ST.av,k=>{ST.av=k;render()});
  seg($('#sR'),[['','Nationwide'],['North','North'],['Central','Central'],['South','South']],ST.reg,k=>{ST.reg=k;ST.prov='';ST.hs=-1;ST.n=30;render()});$('#sP').onchange=e=>{ST.prov=e.target.value;ST.hs=-1;ST.n=30;render()};
  seg($('#sN'),[['','All'],['m','Existing Tender'],['o','Supplied by other brands']],ST.grp,k=>{ST.grp=k;ST.opp='';ST.n=30;render()});seg($('#sB'),[['q','Quantity'],['v','Value'],['k','Tenders']],ST.by,k=>{ST.by=k;render()});
  const a=a0.filter(r=>{const H=D.hosps[r[7]];return(!ST.reg||H[3]===ST.reg)&&(!ST.prov||String(H[2])===ST.prov)});
  const f=fo(ST.q),all=agg(a,r=>r[7]).map(o=>{const S=hStat(o.k,o.a),O=opp(S,g);return{k:o.k,S,O,q:S.tq,v:S.tv,pk:S.pk,mq:sumQ(o.a.filter(r=>bn(r[3])==='MANI'))}});
  const M=smMatch(ST.q),Lst=all.filter(o=>(!M||M(smHay(D.hosps[o.k][1]+' '+(D.provs[D.hosps[o.k][2]]||''))))&&(ST.grp==='m'?o.O.k==='m':ST.grp==='o'?o.O.k!=='m'&&o.O.k!=='u':true)&&(!ST.opp||o.O.k===ST.opp)).sort((x,y)=>ST.by==='v'?y.v-x.v:ST.by==='k'?y.pk-x.pk||y.q-x.q:y.q-x.q);
  Lst.forEach((o,i)=>o.rank=i+1);if(ST.hs>=0&&!Lst.some(o=>o.k===ST.hs))ST.hs=-1;
  const X=o=>ST.by==='v'?o.v:ST.by==='k'?o.pk:o.q,mx=Math.max(1,...Lst.map(X)),top=Lst.slice(0,ST.n),sel=Lst.find(o=>o.k===ST.hs);if(sel&&!top.includes(sel))top.push(sel);const GT='grid-template-columns:1.6em minmax(0,1fr) 30px 4.6em 3.4em';
  $('#main').className='main g2 g4';
  $('#main').innerHTML=`<div class="colx" id="L"><div class="sec"><h2>Hospital ranking<small>${nf(Lst.length)} hospitals</small></h2><div class="rk br" id="hL"><div class="hd" style="${GT}"><span>#</span><span>Hospitals</span><span></span><span>${ST.by==='v'?'Value':ST.by==='k'?'Tenders':'Quantity'}</span><span>MANI</span></div>
    <button class="all" style="grid-template-columns:1fr" aria-pressed="${ST.hs<0}" data-k="-1"><span class="n">All hospitals</span></button>${top.map(o=>{const x=X(o),wm=pc(o.mq,o.q||1);return `<button style="${GT}" aria-pressed="${o.k===ST.hs}" data-k="${o.k}"><span class="p" style="text-align:left">${o.rank}</span><span class="n ntn"><i class="dot" style="background:${o.O.k==='m'?'var(--mani)':'transparent'}"></i><span>${esc(D.hosps[o.k][1])}${chainMini(hAll(o.k))}</span></span><span class="tr"><i style="width:${pc(x,mx)}%;background:linear-gradient(90deg,var(--mani) ${wm}%,var(--oth) ${wm}%)"></i></span><span class="v">${ST.by==='v'?fmtV(x):nf(x)}</span><span class="p">${P(o.mq,o.q)}</span></button>`}).join('')}
    ${Lst.length>ST.n?`<button id="more" style="grid-template-columns:1fr;justify-items:center;color:var(--steel)">Show ${Math.min(30,Lst.length-ST.n)} more hospitals</button>`:''}${Lst.length?`<div class="note"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--mani);margin-right:5px"></i>Held by MANI · MANI column is market share by quantity${AV?' · quantity and value divided by contract years':''}</div>`:'<div class="note">No matching hospitals.</div>'}</div></div></div><div class="colx" id="R"></div>`;
  $$('#hL button[data-k]').forEach(b=>b.onclick=()=>{ST.hs=+b.dataset.k;ST.jump=1;render()});const mo=$('#more');if(mo)mo.onclick=()=>{ST.n+=30;render()};
  sgWire(all,Lst);
  const la=Lst.flatMap(o=>o.S.a),tq=sumQ(la),tv=sumV(la),mq=Lst.reduce((s,o)=>s+o.mq,0);
  $('#foot').innerHTML=`<span>Viewing: <b>${esc(G.name)}</b> · <b>${nf(Lst.length)}</b> hospitals · <b>${nf(tq)}</b> ${G.unit} · value <b>${fmtV(tv)}</b> ${CUR.unit()} · MANI <b>${P(mq,tq)}</b> · ${perTxt()}</span>${SRC()}`;
  if(sel)cdtOne(sel,Lst.length,g);else cdtAll(Lst,la,g)}
/* gợi ý khi gõ: tỉnh · địa bàn của nhóm đang xem (xếp theo số lượng) · địa bàn chỉ có ở nhóm sản phẩm khác (mở bảng mọi gói thầu của địa bàn) */
function sgWire(all,Lst){const q=$('#q');if(!q)return;let box=$('#sgx');if(!box){box=document.createElement('div');box.id='sgx';box.className='sgx';box.setAttribute('role','listbox');box.hidden=true;document.body.appendChild(box)}
  const hide=()=>{box.hidden=true;box.textContent='';box._it=null;ST.sgi=-1};
  const pos=()=>{const r=q.getBoundingClientRect();box.style.left=Math.max(8,Math.min(r.left,innerWidth-8-Math.min(innerWidth-16,Math.max(r.width,440))))+'px';box.style.top=(r.bottom+4)+'px';box.style.width=Math.min(innerWidth-16,Math.max(r.width,440))+'px'};
  const U=D.G[GI(ST.g)].unit,GN=D.G[GI(ST.g)].name.toLowerCase();
  const paint=()=>{const v=q.value.trim(),M=smMatch(v);if(!M||document.activeElement!==q){hide();return}
    const inG=new Set(all.map(o=>o.k)),rk=new Map(Lst.map(o=>[o.k,o])),hay=i=>smHay(D.hosps[i][1]+' '+(D.provs[D.hosps[i][2]]||''));
    const pv=new Map();for(const o of all){const P=D.hosps[o.k][2];if(D.provs[P]&&M(smHay(D.provs[P]))){const x=pv.get(P)||{n:0,q:0};x.n++;x.q+=o.q;pv.set(P,x)}}
    const H=all.filter(o=>M(hay(o.k))).sort((x,y)=>y.q-x.q).slice(0,8);
    const O=[];for(let i=0;i<D.hosps.length&&O.length<4;i++)if(!inG.has(i)&&D.hosps[i][1]&&M(hay(i)))O.push(i);
    const it=[...[...pv].sort((x,y)=>y[1].q-x[1].q).slice(0,3).map(([P,x])=>({k:'p',P,h:`<span class="sk">Province</span><b>${esc(D.provs[P])}</b><em>${nf(x.n)} hospitals · ${nf(x.q)} ${U}</em>`})),
      ...H.map(o=>({k:'h',i:o.k,h:`<span class="sk${o.O.k==='m'?' m':''}">${o.O.k==='m'?'Uses MANI':'Hospitals'}</span><b>${esc(D.hosps[o.k][1])}</b><em>${esc(D.provs[D.hosps[o.k][2]]||'')} · ${nf(o.q)} ${U}${rk.has(o.k)?' · rank '+rk.get(o.k).rank:''}</em>`})),
      ...O.map(i=>({k:'o',i,h:`<span class="sk o">Other groups</span><b>${esc(D.hosps[i][1])}</b><em>${esc(D.provs[D.hosps[i][2]]||'')} · no ${esc(GN)} results yet · view tenders</em>`}))];
    box._it=it;
    if(!it.length){box.innerHTML='<div class="sgn">No province or hospital matches “'+esc(v)+'”.</div>';box.hidden=false;pos();return}
    if(ST.sgi==null||ST.sgi>=it.length)ST.sgi=-1;
    box.innerHTML=it.map((x,i)=>`<button type="button" role="option" data-i="${i}" aria-selected="${i===ST.sgi}">${x.h}</button>`).join('')+'<div class="sgf">↑ ↓ select · Enter open · Esc close</div>';box.hidden=false;pos();
    $$('button',box).forEach(b=>{b.onmousedown=e=>e.preventDefault();b.onclick=()=>pick(it[+b.dataset.i])})};
  const pick=x=>{hide();if(x.k==='p'){ST.prov=String(x.P);ST.reg='';ST.hs=-1;ST.q='';ST.n=30;render()}else if(x.k==='h'){ST.q='';goHosp(x.i)}else{ST.q='';render();UI.hsOpen(D.hosps[x.i][1],D.provs[D.hosps[x.i][2]]||'')}};
  q.onfocus=paint;q.onblur=()=>setTimeout(()=>{const n=$('#q');if(!n||document.activeElement!==n)hide()},150);q.addEventListener('input',()=>{ST.sgi=-1;paint()});
  q.onkeydown=e=>{const it=box._it||[];if(box.hidden||!it.length)return;
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const n=it.length+1;ST.sgi=(((ST.sgi==null?-1:ST.sgi)+1+(e.key==='ArrowDown'?1:-1))%n+n)%n-1;$$('button',box).forEach((b,i)=>b.setAttribute('aria-selected',i===ST.sgi));const s=$('button[aria-selected=true]',box);if(s)s.scrollIntoView({block:'nearest'})}
    else if(e.key==='Enter'){const x=it[ST.sgi>=0?ST.sgi:0];if(x){e.preventDefault();pick(x)}}else if(e.key==='Escape')hide()};
  if(!sgWire.on){sgWire.on=1;addEventListener('scroll',()=>{const b=$('#sgx'),qq=$('#q');if(b&&!b.hidden&&qq){const r=qq.getBoundingClientRect();b.style.top=(r.bottom+4)+'px'}},{passive:true});addEventListener('resize',()=>{const b=$('#sgx');if(b){b.hidden=true}})}
  if(document.activeElement===q)paint()}
function cdtAll(Lst,a,g){const G=D.G[GI(g)],col=colorOf(g),tq=sumQ(a),tv=sumV(a),mq=sumQ(a.filter(r=>bn(r[3])==='MANI')),hset=new Set(Lst.map(o=>o.k));
  const byB=agg(a,r=>bn(r[3])).slice(0,8),byP=agg(a,r=>D.hosps[r[7]][2]).slice(0,8),byT=agg(a,r=>r[2]).slice(0,8),sg=[0,0,0];for(const r of a){const s=segOf(r[5],r[2]);if(s>=0)sg[s]+=r[4]}const sgT=sg[0]+sg[1]+sg[2];
  const oc={};for(const o of Lst){const x=oc[o.O.k]||(oc[o.O.k]={k:o.O.k,n:0,q:0});x.n++;x.q+=o.q}const ol=Object.values(oc).sort((x,y)=>y.q-x.q);
  const lots=gLots(g).filter(L=>hset.has(L.h)),lose=lots.flatMap(L=>L.bids.filter(x=>!x.win)),rc={};for(const x of lose){const k=CAT[x.cat||'khac'][0];rc[k]=(rc[k]||0)+1}const rl=Object.entries(rc).sort((x,y)=>y[1]-x[1]);
  const chg=Lst.filter(o=>o.S.chg),scope=ST.prov?D.provs[+ST.prov]:ST.reg||'Nationwide';
  let h=BK+`<div class="sec"><div class="nth"><div><div class="hnm">All hospitals</div><div class="hs2">${esc(G.name)} · ${esc(scope)} · ${perTxt()}${AV?' · contract term known for '+nf(kDur(a))+' of '+nf(new Set(a.map(r=>r[9])).size)+' tenders':''}${ST.opp?` · ${esc(OPP[ST.opp][1])} <button class="tl" id="oppX">Clear filter</button>`:''}</div></div></div>
    <div class="ntk"><div><span>Hospitals</span><b>${nf(Lst.length)}</b></div><div><span>Tenders</span><b>${nf(new Set(a.map(r=>r[9])).size)}</b></div><div><span>${AV?'Annual quantity':'Awarded qty'}</span><b>${nf(tq)} ${G.unit}</b></div><div><span>${AV?'Annual value':'Awarded value'}</span><b>${fmtV(tv)} ${CUR.unit()}</b></div><div><span>MANI market share</span><b>${P(mq,tq)}</b></div><div><span>Existing Tender</span><b>${Lst.filter(o=>o.O.k==='m').length} hospitals</b></div></div></div>
   <div class="sec"><h2>Winning brands by year${lgdOf(g)}</h2>${yBars(a,g)||'<div class="note">No data yet.</div>'}</div>
   <div class="sec"><div class="ntg"><div><h4>Winning brands</h4>${barL(byB.map(o=>({n:o.k,v:o.q})),tq,x=>col(x.n),x=>x.n===UNK?'':`data-b="${esc(x.n)}"`)}</div>
    <div><h4>Province / city</h4>${barL(byP.map(o=>({n:D.provs[o.k]||'Unknown',v:o.q,p:o.k})),tq,null,x=>`data-pv="${x.p}"`)}</div>
    <div><h4>Product type</h4>${barL(byT.map(o=>({n:D.types[o.k],v:o.q})),tq)}</div>
    <div><h4>Awarded price segment</h4>${barL(SEG.map((n,i)=>({n,v:sg[i]})),sgT,x=>x.n==='Low'?'var(--oth)':x.n==='Mid'?'var(--b3)':'var(--b5)')}</div>
    <div><h4>Reasons not awarded · ${lots.length} lots with bidders</h4>${rl.length?rl.map(([k,n])=>`<div class="ntr t3"><span>${k}</span><i><u style="width:${pc(n,rl[0][1])}%;background:var(--b3)"></u></i><em>${n} bids</em></div>`).join(''):'<div class="note">No data yet.</div>'}</div></div></div>`;
  h+=`<div class="sec"><h2>MANI opportunities<small>${Lst.length} hospitals</small></h2>${ol.map(x=>`<div class="ntr ck op" data-opp="${x.k}"><span><span class="otag ${OPP[x.k][0]}">${OPP[x.k][1]}</span></span><i><u style="width:${pc(x.q,ol[0].q)}%;background:var(--b3)"></u></i><b>${x.n}</b><em>${nf(x.q)}</em></div>`).join('')}</div>`;
  if(chg.length)h+=`<div class="sec"><h2>Hospitals that switched to another brand vs last year<small>${chg.length} hospitals · click a row to see tenders and reasons</small></h2><div class="tw"><table class="tbl"><thead><tr><th>Hospitals</th><th class="l">Province</th><th class="l">Top winning brand: last year → this year</th><th>Year</th><th>Quantity</th></tr></thead><tbody>${chg.slice(0,12).map(o=>`<tr class="r" data-chg="${o.k}" title="Click to see the tenders and why the brand changed"><td>${esc(D.hosps[o.k][1])}</td><td class="l">${esc(D.provs[D.hosps[o.k][2]]||'')}</td><td class="l">${esc(o.S.chg)}</td><td>${o.S.ly}</td><td>${nf(o.q)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#R').innerHTML=h;$$('#R [data-b]').forEach(e=>e.onclick=()=>goBrand(e.dataset.b));$$('#R [data-pv]').forEach(e=>e.onclick=()=>{ST.prov=e.dataset.pv;ST.reg='';ST.n=30;render()});
  $$('#R [data-opp]').forEach(e=>e.onclick=()=>{ST.opp=e.dataset.opp;ST.grp='';ST.n=30;render()});$$('#R [data-h]').forEach(e=>e.onclick=()=>{ST.hs=+e.dataset.h;ST.jump=1;render()});$$('#R [data-chg]').forEach(e=>e.onclick=()=>{const o=chg.find(x=>x.k===+e.dataset.chg);if(o)chgModal(o)});const ox=$('#oppX');if(ox)ox.onclick=()=>{ST.opp='';render()}}
function cdtOne(o,total,g){const h=o.k,H=D.hosps[h],S=o.S,O=o.O,G=D.G[GI(g)],inc=S.inc[0];
  let b=BK+`<div class="sec"><div class="nth"><div><div class="hnm">${esc(H[1])}</div><div class="hs2">${[D.provs[H[2]],H[3],H[4]].filter(Boolean).map(esc).join(' · ')} · Ranked ${o.rank} of ${total}${AV?' · contract term known for '+kDur(S.a)+' of '+S.pk+' tenders':''}</div></div><span class="rpb"><span class="otag ${OPP[O.k][0]}">${OPP[O.k][1]}</span><button class="open" id="rpHs">Download PDF report</button></span></div>
    ${chainHtml(hAll(h),H[1])}
    <div class="ntk"><div><span>${AV?'Annual quantity':'Awarded qty'}</span><b>${nf(S.tq)} ${G.unit}</b></div><div><span>${AV?'Annual value':'Awarded value'}</span><b>${fmtV(S.tv)} ${CUR.unit()}</b></div><div><span>Tenders</span><b>${S.pk}</b></div><div><span>Current brand · ${S.ly}</span><b>${inc?esc(inc.k)+' '+P(inc.q,S.lq):'—'}</b></div><div><span>MANI market share · ${S.ly}</span><b>${S.ms}%</b></div>${S.chg?`<div><span>Change of top winning brand</span><b style="font-size:14px">${esc(S.chg)}</b></div>`:''}</div></div>
   <div class="sec"><h2>Winning brands by year${lgdOf(g)}</h2>${yBars(S.a,g)}</div>`;
  /* giá theo loại */
  const byT=agg(S.a,r=>r[2]);
  b+=`<div class="sec"><h2>Awarded price by type<small>${CUR.su()} / ${G.unit}</small></h2><div class="tw"><table class="tbl"><thead><tr><th>Type</th><th class="l">Year · brand</th><th>Quantity</th><th>Awarded price</th><th class="l">Segment</th><th>vs MANI price</th></tr></thead><tbody>${byT.map(t=>agg(t.a,r=>yr(r[0])+'|'+bn(r[3])).sort((x,y)=>x.k<y.k?1:-1).map((x,i)=>{const[y,br]=x.k.split('|'),pr=x.a.filter(r=>r[5]>0),p=pr.length?pr.reduce((s,r)=>s+r[5]*q4(r),0)/Math.max(1,sumQ(pr)):0,sg=segOf(p,t.k),mm=(D.seg[t.k]||[])[2];return `<tr><td>${i?'':esc(D.types[t.k])}</td><td class="l">${y} · <span style="${br==='MANI'?'color:var(--mani);font-weight:700':''}">${esc(br)}</span></td><td>${nf(x.q)}</td><td>${p?PZ(p):''}</td><td class="l">${sg<0?'':SEG[sg]}</td><td>${p&&mm&&br!=='MANI'?(p/mm>=1?'+':'')+Math.round((p/mm-1)*100)+'%':''}</td></tr>`}).join('')).join('')}</tbody></table></div></div>`;
  /* gói thầu */
  const pk=agg(S.a,r=>r[9]);const PH=pkHtml(S.a,14);
  b+=`<div class="sec"><h2>Tenders<small>${pk.length} tenders · ${PH.nl} lots with unsuccessful bidders</small></h2>${PH.h}</div>`;
  /* tiêu chí trong cấu hình */
  const sg=sigOfH(h,g),brands=agg(gItems(g),r=>bn(r[3])).map(x=>x.k).filter(x=>x!==UNK&&D.store[x]);
  if(sg.length){let ch='';for(const {t,c} of sg.slice(0,4)){const disc=c.sg.filter(i=>D.sig[i].disc),bad=[],okb=[],unk=[];for(const br of brands){const fl=disc.filter(i=>sigEval(br,i,g).s==='n'),u=disc.filter(i=>{const s=sigEval(br,i,g).s;return s==='u'||s==='p'});if(fl.length)bad.push([br,fl]);else if(u.length)unk.push([br,u]);else okb.push([br,[]])}
      const cp=([br,l])=>`<button class="cp${br==='MANI'?' m':''}" data-b="${esc(br)}" title="${esc(l.map(i=>D.sig[i].name).join(' · '))}">${esc(br)}${l.length?`<small>${l.length>2?l.length+' parameters':l.map(i=>esc(D.sig[i].name)).join(' · ')}</small>`:''}</button>`,no='<span class="note" style="margin:0">—</span>';
      ch+=`<div class="cfb"><b>${esc(D.types[t])}</b><small>${dmy(c.d)} · won by ${esc(c.b)}</small><div class="cps">${c.sg.map(i=>`<span class="cp${D.sig[i].disc?' on':''}">${esc(D.sig[i].name)}</span>`).join('')||'<span class="note" style="margin:0">The specification states no specific criteria.</span>'}</div>
       ${disc.length?`<div class="cfl"><span><i class="sd n"></i>Does not meet</span><div class="cps">${bad.map(cp).join('')||no}</div></div><div class="cfl"><span><i class="sd p"></i>Not disclosed</span><div class="cps">${unk.map(cp).join('')||no}</div></div><div class="cfl"><span><i class="sd y"></i>Meets</span><div class="cps">${okb.map(cp).join('')||no}</div></div>`:''}
       <details class="cfg"><summary>Published specs</summary>${esc(c.txt)}</details></div>`}
    b+=`<div class="sec"><h2>Criteria in the latest awarded specification<small>${sg.length} product types</small></h2>${ch}</div>`}
  /* so với hãng đang giữ */
  if(O.riv&&D.store[O.riv]){const sug=suggest(O.riv,g).slice(0,10);if(sug.length)b+=`<div class="sec"><h2>MANI vs. ${esc(O.riv)}<small>${BSEG[bSeg(O.riv,g)]||''} <button class="tl" data-b="${esc(O.riv)}">Brand profile</button></small></h2><div class="cmp c4"><div class="hd"><span>Parameter</span><span>MANI</span><span>${esc(O.riv)}</span></div>${sug.map(x=>{const s=st(O.riv,x.id,g);return `<div class="row"><span class="k"><i class="sd ${s.s}" title="${SL[s.s]}"></i>${esc(x.c.name)}</span><span class="t" data-l="MANI">${esc(x.c.mani)}</span><span class="t" data-l="${esc(O.riv)}">${val(s)} ${srcA(s.src,s.v,O.riv,s)}</span></div>`}).join('')}</div></div>`}
  $('#R').innerHTML=b;$('#rpHs').onclick=e=>window.KQ_UI.report(H[1],D.provs[H[2]]||'',e.currentTarget);$$('#R [data-b]').forEach(e=>e.onclick=()=>goBrand(e.dataset.b));chWire($('#R'))}
/* 14/12/2026 (người dùng yêu cầu) — Địa bàn: hãng trúng qua các năm theo từng loại (MANI 2024 → Feather 2025 → MANI 2026),
   bấm 1 mốc ⇒ cửa sổ nổi các gói của mốc đó; "Địa bàn đổi hãng đứng đầu" bấm ⇒ gói năm trước / năm sau + lý do đổi hãng khi đủ dữ liệu nhà thầu. */
function pkHtml(rows,max){const pk=agg(rows,r=>r[9]).map(p=>({p,d:Math.max(...p.a.map(r=>r[0]))})).sort((x,y)=>y.d-x.d);let nl=0,h='';
  for(const {p,d} of pk.slice(0,max||40)){const lk=[...new Set(p.a.map(r=>r[10]).filter(Boolean))];
    h+=`<div class="gk"><b>${dmy(d)} · ${esc(D.pkgs[p.k])}</b><small>${p.a.length} items${p.a[0][15]?' · '+p.a[0][15]+'-month contract':''}</small>${p.a.slice(0,12).map(r=>`<div class="ln"><span class="rs w">Won</span><span>${esc(D.types[r[2]])} · <b style="color:${bn(r[3])==='MANI'?'var(--mani)':'var(--ink)'}">${esc(bn(r[3]))}</b>${r[12]?' · '+esc(cut(r[12],34)):''} · ${esc(cut(D.wins[r[8]],48))}</span><em>${nf(r[4])}${r[5]?' × '+PZ(r[5])+' '+CUR.su():''}</em></div>`).join('')}`;
    for(const k of lk){const L=D.lots[k];if(!L)continue;const lo=L.bids.filter(x=>!x.win);if(!lo.length)continue;nl++;h+=`<div class="lt">${esc(cut(L.ln,90))} · ${L.nb} bidders</div>${lo.map(x=>`<div class="ln"><span class="rs ${CAT[x.cat||'khac'][1]}">Not awarded · ${CAT[x.cat||'khac'][0].toLowerCase()}</span><span><button class="nta" data-nt="${esc(x.n)}">${esc(cut(x.n,60))}</button>${(x.br||[]).length?' · '+esc(x.br[0][0]):''}</span><em>${x.pct==null?'':(x.pct>0?'+':'')+nf(x.pct)+'% vs awarded price'}</em>${x.why?`<span class="why">${esc(cut(x.why,260))}</span>`:''}</div>`).join('')}`}
    h+='</div>'}
  return{h:h||'<div class="note">No tenders.</div>',nl,n:pk.length}}
/* chuỗi hãng đứng đầu theo năm (gộp năm liền nhau cùng hãng); byType ⇒ mỗi loại 1 chuỗi */
function chainOf(a,byType){const m=new Map();for(const r of a){const k=byType?r[2]:-1;let l=m.get(k);if(!l)m.set(k,l=[]);l.push(r)}
  return[...m].map(([t,l])=>{const seg=[];for(const x of agg(l,r=>yr(r[0])).sort((p,q)=>p.k-q.k)){const top=agg(x.a,r=>bn(r[3])).filter(o=>o.k!==UNK)[0]||agg(x.a,r=>bn(r[3]))[0],p=seg[seg.length-1];
      if(p&&p.b===top.k){p.y2=x.k;p.a=p.a.concat(x.a)}else seg.push({b:top.k,y1:x.k,y2:x.k,a:x.a.slice(),sh:pc(top.q,x.q)})}const known=seg.some(s=>s.b!==UNK)?seg.filter(s=>s.b!==UNK):seg;return{t,q:sumQ(l),seg:known.reduce((a,s)=>{const p=a[a.length-1];if(p&&p.b===s.b){p.y2=s.y2;p.a=p.a.concat(s.a)}else a.push(s);return a},[])}}).sort((x,y)=>y.q-x.q)}
const CK=[];const yLb=s=>s.y1===s.y2?String(s.y1):s.y1+'–'+String(s.y2).slice(2);
function chainTags(c,title){return c.seg.map(s=>{if(CK.length>4000)CK.length=0;CK.push({t:title+' · '+(c.t<0?'all types':D.types[c.t])+' · '+s.b+' '+yLb(s),rows:s.a});
  return `<button type="button" class="chs${s.b==='MANI'?' m':''}" data-ck="${CK.length-1}" title="Click to see the tenders">${esc(s.b)} <small>${yLb(s)}</small></button>`}).join('<i class="cha">→</i>')}
function chainHtml(a,name){const L=chainOf(a,true);if(!L.length)return'';
  return `<div class="chb"><div class="chh">Winning brands over the years · click a point to see tenders</div>${L.slice(0,8).map(c=>`<div class="chr"><span class="cht">${esc(D.types[c.t]||'Unknown type')}</span><span class="chl">${chainTags(c,name)}</span></div>`).join('')}</div>`}
function chainMini(a){const c=chainOf(a,false)[0];if(!c||c.seg.length<2)return'';return `<small class="chm">${c.seg.slice(-2).map(s=>`<b class="${s.b==='MANI'?'m':''}">${esc(cut(s.b,14))}</b> ${String(s.y1).slice(2)}${s.y2!==s.y1?'–'+String(s.y2).slice(2):''}`).join(' → ')}</small>`}
function chWire(el){$$('[data-ck]',el).forEach(b=>b.onclick=e=>{e.stopPropagation();const x=CK[+b.dataset.ck];if(!x)return;const P=pkHtml(x.rows,40);modal(x.t,`${P.n} tenders · ${nf(sumQ(x.rows))} ${D.G[GI(ST.g)].unit}`,P.h)})}
/* lý do đổi hãng: gói năm mới có danh sách nhà thầu ⇒ hãng cũ có chào không, trượt vì sao */
function chgWhy(a,pb,nb,y){const la=a.filter(r=>yr(r[0])===y),lk=[...new Set(la.map(r=>r[10]).filter(Boolean))],out=[];let seen=0;
  for(const k of lk){const L=D.lots[k];if(!L)continue;seen++;const prev=L.bids.filter(x=>(x.br||[]).some(b=>b[0]===pb));
    if(!prev.length){out.push(`${esc(cut(L.ln,70))}: no bidder offered ${esc(pb)} (${L.nb} bidders)`);continue}
    for(const x of prev){if(x.win){out.push(`${esc(cut(L.ln,70))}: ${esc(pb)} still won this lot`);continue}
      const c=CAT[x.cat||'khac'][0];out.push(`${esc(cut(L.ln,70))}: ${esc(cut(x.n,50))} offered ${esc(pb)}, not awarded because of <b>${esc(c.toLowerCase())}</b>${x.pct!=null?` (price ${x.pct>0?'higher by':'lower by'} ${nf(Math.abs(x.pct))}% vs the awarded price)`:''}${x.why?': '+esc(cut(x.why,180)):''}`)}}
  return{seen,out}}
function chgModal(o){const a=hAll(o.k),by=o.S.byH,c=by[by.length-1],p=by[by.length-2];if(!c||!p)return;const pb=p.b[0].k,nb=c.b[0].k,W=chgWhy(a,pb,nb,c.y),H=D.hosps[o.k];
  const P1=pkHtml(a.filter(r=>yr(r[0])===p.y),20),P2=pkHtml(a.filter(r=>yr(r[0])===c.y),20);
  const why=W.out.length?`<ul class="chw">${W.out.slice(0,12).map(x=>`<li>${x}</li>`).join('')}</ul>`:`<div class="note">${W.seen?'The bidder list is available, but '+esc(pb)+' was not found in the lots read so far.':'Not enough data to analyse: the '+c.y+' tender has no bidder list or reasons for non-award yet.'}</div>`;
  modal(`${H[1]} · ${pb} → ${nb}`,`${p.y}: ${pb} ${nf(p.b[0].q)} / ${nf(p.q)} · ${c.y}: ${nb} ${nf(c.b[0].q)} / ${nf(c.q)} ${D.G[GI(ST.g)].unit}`,
    `<div class="chb" style="margin-top:6px">${chainOf(a,true).slice(0,8).map(cc=>`<div class="chr"><span class="cht">${esc(D.types[cc.t]||'Unknown type')}</span><span class="chl">${chainTags(cc,H[1])}</span></div>`).join('')}</div>
     <h4>Why the brand changed</h4>${why}<h4>${c.y} tenders · ${esc(nb)} won the most</h4>${P2.h}<h4>${p.y} tenders · ${esc(pb)} won the most</h4>${P1.h}
     <div style="margin-top:12px"><button class="tl" id="mdH">View full hospital details</button></div>`);
  const bh=$('#mdH');if(bh)bh.onclick=()=>{mClose();ST.hs=o.k;ST.jump=1;render()}}
function modal(t,sub,html){mClose();const m=document.createElement('div');m.className='nwm';m.id='mdM';
  m.innerHTML=`<div class="nwp" role="dialog" aria-modal="true"><header><div><h2>${esc(t)}</h2><span>${esc(sub||'')}</span></div><button class="x" id="mdX" aria-label="Close">×</button></header><div class="nwl md">${html}</div></div>`;
  document.body.appendChild(m);document.body.classList.add('nwo');m.onclick=e=>{if(e.target===m)mClose()};$('#mdX').onclick=mClose;chWire(m)}
function mClose(){const m=$('#mdM');if(m){m.remove();document.body.classList.remove('nwo')}}
addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#mdM'))mClose()});
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('[data-sh]');if(!b||!D.shots)return;e.preventDefault();modal('Source page screenshot','Captured on '+(D.srcChk||'')+', after confirming healthcare professional status',`<img src="${D.shots[b.dataset.sh]}" alt="Source page image" style="width:100%;border:1px solid #E6EAEF;border-radius:8px;margin-top:8px">`)});
return draw;
}
})();
