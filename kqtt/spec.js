/* Tender Result — hai màn hình Tiêu chí kỹ thuật · Chủ đầu tư (dao + chỉ khâu nhãn khoa).
   Dữ liệu: gói kho thông số (mmh-backend ▸ tools/spec, Training Hub hsData kind=ts), tải sau khi đăng nhập (core.js ▸ KQ_TS_DATA). Kho này không chứa dữ liệu.
   Khung (tiêu đề, chọn sản phẩm, thời gian từ ngày đến ngày, dòng "Đang xem") dùng chung với app.js qua window.KQ_UI. */
(function(){'use strict';
let DRAW=null,BUSY=null;
window.KQ_TS={render(mode){if(DRAW)return DRAW(mode);const UI=window.KQ_UI,$=s=>document.querySelector(s),ttl=mode==='tc'?'Tiêu chí kỹ thuật':'Chủ đầu tư';
  $('#bar').innerHTML=UI.TT(ttl);const fl=$('#flt');if(fl){fl.innerHTML='';fl.hidden=true}$('#main').className='main';$('#main').innerHTML='<div class="colx"><div class="note">Đang tải dữ liệu…</div></div>';$('#foot').innerHTML='';
  if(!BUSY)BUSY=window.KQ_TS_DATA().then(D=>{DRAW=boot(D);UI.render()}).catch(e=>{BUSY=null;const m=$('#main');if(m&&(UI.mode()==='tc'||UI.mode()==='cd'))m.innerHTML='<div class="colx"><div class="note">Chưa tải được dữ liệu tiêu chí kỹ thuật. '+String(e&&e.message||'').replace(/[<>&]/g,'')+'</div></div>'})}};
function boot(D){
const $=(s,r)=>(r||document).querySelector(s),$$=(s,r)=>[...(r||document).querySelectorAll(s)];
const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const nf=n=>Math.round(n||0).toLocaleString('vi-VN'),pc=(a,b)=>b?Math.round(a/b*100):0,P=(a,b)=>pc(a,b)+'%';
const fmtV=v=>v>=1e9?(v/1e9).toLocaleString('vi-VN',{maximumFractionDigits:1})+' tỷ':v>=1e6?Math.round(v/1e6).toLocaleString('vi-VN')+' triệu':nf(v);
const dmy=d=>{d=String(d);return d.slice(6,8)+'/'+d.slice(4,6)+'/'+d.slice(0,4)},yr=d=>Math.floor(d/10000);
const iso=d=>{d=String(d);return d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6,8)},unIso=s=>+String(s).replace(/-/g,'');
const fo=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D').toLowerCase();
const cut=(s,n)=>{s=String(s||'');return s.length>n?s.slice(0,n-1).trimEnd()+'…':s};
let PR={lo:0,hi:1e9};const UI=window.KQ_UI;
const ST={view:'sp',sv:'c',g:'MK-DAO',sel:new Set(),cf:'',bf:'',q:'',reg:'',prov:'',grp:'',by:'q',hs:-1,opp:'',n:30,jump:0};
const GI=g=>D.G.findIndex(x=>x.id===g),I=D.items,bn=i=>D.brands[i],GS={'MK-DAO':'Dao','MK-CHI':'Chỉ khâu'};
const inP=d=>d>PR.lo&&d<=PR.hi;
function gItems(g){const gi=GI(g);return I.filter(r=>r[1]===gi&&inP(r[0]))}
function gLots(g){const gi=GI(g);return Object.values(D.lots).filter(L=>L.g===gi&&inP(L.d))}
function agg(a,key){const m=new Map();for(const r of a){const k=key(r);let o=m.get(k);if(!o)m.set(k,o={k,q:0,v:0,n:0,a:[]});o.q+=r[4];o.v+=r[6];o.n++;o.a.push(r)}return[...m.values()].sort((x,y)=>y.q-x.q)}
const sumQ=a=>a.reduce((s,r)=>s+r[4],0),sumV=a=>a.reduce((s,r)=>s+r[6],0);
const UNK='Chưa rõ hãng';
function colorOf(g){const gi=GI(g),tb=agg(I.filter(r=>r[1]===gi),r=>bn(r[3])).map(o=>o.k).filter(b=>b!=='MANI'&&b!==UNK),m=new Map([['MANI','var(--mani)'],[UNK,'var(--unk)']]);tb.slice(0,3).forEach((b,i)=>m.set(b,'var(--c'+(i+1)+')'));return b=>m.get(b)||'var(--oth)'}
function lgdOf(g){const gi=GI(g),tb=agg(I.filter(r=>r[1]===gi),r=>bn(r[3])).map(o=>o.k).filter(b=>b!=='MANI'&&b!==UNK).slice(0,3),col=colorOf(g);return `<small class="lgd">${['MANI',...tb].map(b=>`<span><i style="background:${col(b)}"></i>${esc(b)}</span>`).join('')}<span><i style="background:var(--oth)"></i>Hãng khác</span></small>`}
/* kho thông số */
const critOf=g=>D.crit[g].concat(D.crit.common);
const NP={s:'u',v:''};
function st(b,id,g){const S=D.store[b];if(!S)return NP;if(id[0]==='X')return(S.c&&S.c[id])||NP;const G=S.g&&S.g[g];return(G&&G.f&&G.f[id])||NP}
const SL={y:'Đáp ứng',n:'Không đáp ứng',p:'Một phần',u:'Không công bố'},SO={n:0,p:1,u:2,y:3};
const CAT={gia:['Giá','g'],gia_vuot:['Vượt giá kế hoạch','g'],ky_thuat:['Kỹ thuật','k'],ho_so:['Hồ sơ','h'],bao_cao:['Theo báo cáo đánh giá','h'],khac:['Chưa rõ','g']};
function lossOf(b,g){const out=[];for(const L of gLots(g))for(const x of L.bids){if(x.win)continue;if((x.br||[]).length&&x.br[0][0]===b&&x.br[0][2]>=.6)out.push({L,x})}return out.sort((x,y)=>y.L.d-x.L.d)}
function suggest(b,g){const out=[];for(const c of critOf(g)){if(st('MANI',c.id,g).s!=='y')continue;const s=st(b,c.id,g).s;if(s==='n')out.push({id:c.id,c,s,w:2});else if(s==='u'||s==='p')out.push({id:c.id,c,s,w:1})}const S=D.store[b]||{};return out.filter(o=>!(o.id==='X01'&&S.vn)).sort((a,b)=>b.w-a.w)}
function preset(b,g){const s=suggest(b,g),n=s.filter(o=>o.s==='n'),u=s.filter(o=>o.s!=='n');return n.concat(u.slice(0,n.length?2:4))}
const srcA=u=>{const m=String(u||'').match(/https?:\/\/[^\s|)]+/);return m?`<a href="${esc(m[0])}" target="_blank" rel="noopener">Nguồn</a>`:''};
const val=s=>s.s==='u'&&!s.v?'<span class="mu">Không công bố</span>':esc(cut(s.vi||s.v,190));
function seg(el,items,cur,on){el.innerHTML=items.map(([k,n])=>`<button aria-pressed="${k===cur}" data-k="${esc(k)}">${esc(n)}</button>`).join('');$$('button',el).forEach(b=>b.onclick=()=>on(b.dataset.k))}
/* thanh điều khiển chung */
function bar(title,ph,extra){
  $('#bar').innerHTML=UI.TT(title)+UI.prodBar()+`<input class="tq" id="q" type="search" placeholder="${ph}" aria-label="${ph}" value="${esc(ST.q)}"><div class="sp"></div>${extra||''}`+UI.timeCtl();
  UI.prodBarWire();UI.timeWire();const fl=$('#flt');if(fl){fl.innerHTML='';fl.hidden=true}
  let t=0;$('#q').oninput=e=>{clearTimeout(t);t=setTimeout(()=>{ST.q=e.target.value;ST.n=30;render();const q=$('#q');q.focus();q.setSelectionRange(q.value.length,q.value.length)},220)}}
const perTxt=()=>UI.perTxt(),SRC=()=>`<span class="nt">Nguồn: muasamcong, đến ${dmy(D.to)}</span>`;
function render(){UI.go(ST.view==='sp'?'tc':'cd')}
function draw(mode){const g=UI.g();if(g!==ST.g){ST.g=g;ST.sel=new Set();ST.cf=ST.bf='';ST.hs=-1;ST.opp='';ST.n=30}
  const v=mode==='tc'?'sp':'cdt';if(v!==ST.view){ST.view=v;ST.q='';ST.n=30}
  PR=UI.perRange();
  if(GI(ST.g)<0){bar(mode==='tc'?'Tiêu chí kỹ thuật':'Chủ đầu tư','Tìm','');$('#main').className='main';$('#main').innerHTML=`<div class="colx"><div class="note">Chưa có dữ liệu tiêu chí kỹ thuật cho nhóm sản phẩm này. Hiện có: ${D.G.map(x=>`<button class="tl" data-g="${x.id}">${esc(x.name)}</button>`).join(' ')}</div></div>`;$$('#main [data-g]').forEach(b=>b.onclick=()=>UI.setG(b.dataset.g));$('#foot').innerHTML='';return}
  const key=ST.view+ST.sv,L0=$('#L'),sl=L0&&L0.dataset.k===key?L0.scrollTop:0,sy=scrollY;
  (ST.view==='sp'?(ST.sv==='c'?spCrit:spBrand):cdt)();
  const L=$('#L');if(L){L.dataset.k=key;L.scrollTop=sl}
  $$('.bk2').forEach(b=>b.onclick=()=>scrollTo({top:0,behavior:'smooth'}));
  if(ST.jump){ST.jump=0;const R=$('#R');if(innerWidth<1160&&R)R.scrollIntoView({block:'start'});else if(R)R.scrollTop=0}else scrollTo(0,sy)}
const goBrand=b=>{ST.view='sp';ST.sv='b';ST.bf=b;ST.q='';ST.jump=1;render()};
const goHosp=h=>{ST.view='cdt';ST.hs=h;ST.q='';ST.reg=ST.prov=ST.grp=ST.opp='';ST.jump=1;render()};
const BK='<div><button class="tl bk2">‹ Danh sách</button></div>';
const barL=(l,T,col,attr)=>{const mx=Math.max(1,...l.map(x=>x.v));return l.map(x=>{const at=attr?attr(x):'';return `<div class="ntr${at?' ck':''}"${at?' '+at:''}><span title="${esc(x.n)}">${esc(x.n)}</span><i><u style="width:${Math.max(2,pc(x.v,mx))}%;background:${col?col(x):'var(--b3)'}"></u></i><b>${P(x.v,T)}</b><em>${nf(x.v)}</em></div>`}).join('')||'<div class="note">Chưa có dữ liệu.</div>'};
const yBars=(rows,g)=>{const col=colorOf(g),by=agg(rows,r=>yr(r[0])).sort((x,y)=>x.k-y.k),mx=Math.max(1,...by.map(x=>x.q));return by.map(x=>{const b=agg(x.a,r=>bn(r[3]));return `<div class="ntr yb"><span>${x.k}</span><i>${b.map(o=>`<u style="width:${(o.q/mx*100).toFixed(1)}%;background:${col(o.k)};border-radius:0" title="${esc(o.k)} ${nf(o.q)}"></u>`).join('')}</i><b>${nf(x.q)}</b><em title="${esc(b.slice(0,3).map(o=>o.k+' '+P(o.q,x.q)).join(' · '))}">${esc(b[0].k)} ${P(b[0].q,x.q)}</em></div>`}).join('')};
/* ═════ TIÊU CHÍ KỸ THUẬT · theo tiêu chí ═════ */
function spBar(){bar('Tiêu chí kỹ thuật',ST.sv==='c'?'Tìm tiêu chí':'Tìm hãng','<div class="ctl">Xem <div class="seg" id="sV"></div></div>');seg($('#sV'),[['c','Theo tiêu chí'],['b','Theo hãng']],ST.sv,k=>{ST.sv=k;ST.q='';ST.n=30;render()})}
function bucket(g,oth,sel){const ex=[],un=[],ok=[];for(const o of oth){const fn=sel.filter(id=>st(o.k,id,g).s==='n'),fu=sel.filter(id=>{const x=st(o.k,id,g).s;return x==='u'||x==='p'});if(fn.length)ex.push([o,fn]);else if(fu.length)un.push([o,fu]);else ok.push([o,[]])}return{ex,un,ok}}
function spCrit(){const g=ST.g,G=D.G[GI(g)],crit=critOf(g),a=gItems(g),tq=sumQ(a),TB=agg(a,r=>bn(r[3])).filter(o=>o.k!==UNK),oth=TB.filter(o=>o.k!=='MANI');
  const lots=gLots(g),hit={};for(const L of lots)for(const x of L.bids)if(!x.win)for(const c of (x.rc||[]))hit[c]=(hit[c]||0)+1;
  spBar();const f=fo(ST.q),list=crit.filter(c=>!f||fo(c.name+' '+c.mani).includes(f));if(!list.some(c=>c.id===ST.cf))ST.cf=list[0]?list[0].id:'';
  const cnt=c=>{const o={y:0,n:0,p:0,u:0};for(const b of oth)o[st(b.k,c.id,g).s]++;return o},CN={};crit.forEach(c=>CN[c.id]=cnt(c));
  let lh='',sec='';for(const c of list){const s2=c.id[0]==='X'?'Xuất xứ, chứng nhận':'Thông số kỹ thuật';if(s2!==sec){sec=s2;lh+=`<div class="ch">${sec}</div>`}const o=CN[c.id];
    lh+=`<div class="cr" aria-pressed="${c.id===ST.cf}" data-c="${c.id}"><input type="checkbox" aria-label="Chọn ${esc(c.name)}" ${ST.sel.has(c.id)?'checked':''}><button><span class="n"><b>${esc(c.name)}${hit[c.id]?`<em>đã loại ${hit[c.id]} lượt</em>`:''}</b><small>${esc(c.mani)}</small></span><span class="sb" title="Đáp ứng ${o.y} · Không ${o.n} · Một phần ${o.p} · Không công bố ${o.u}">${['y','n','p','u'].map(k=>o[k]?`<i class="${k}" style="flex:${o[k]}"></i>`:'').join('')}</span><span class="v">${o.n||''}</span></button></div>`}
  $('#main').className='main g2 gw';
  $('#main').innerHTML=`<div class="colx" id="L"><div class="sec"><h2>Tiêu chí<small class="lgd"><span><i style="background:var(--pos)"></i>Đáp ứng</span><span><i style="background:var(--neg)"></i>Không</span><span><i style="background:var(--warn)"></i>Một phần</span><span><i style="background:var(--oth)"></i>Không công bố</span></small></h2><div class="cl"><div class="hd"><span></span><span>Tiêu chí · MANI</span><span>${oth.length} hãng</span><span>Không</span></div>${lh||'<div class="note">Không có tiêu chí nào khớp.</div>'}</div></div></div><div class="colx" id="R"></div>`;
  $$('.cr').forEach(r=>{const id=r.dataset.c;$('input',r).onchange=e=>{e.target.checked?ST.sel.add(id):ST.sel.delete(id);render()};$('button',r).onclick=()=>{ST.cf=id;ST.jump=2;render()}});
  /* phải */
  const sel=crit.filter(c=>ST.sel.has(c.id)).map(c=>c.id),nm=id=>(crit.find(x=>x.id===id)||{}).name;let h=BK;
  if(sel.length){const B=bucket(g,oth,sel),mf=sel.filter(id=>st('MANI',id,g).s!=='y'),qx=B.ex.reduce((s,[o])=>s+o.q,0),qu=B.un.reduce((s,[o])=>s+o.q,0);
    const chip=([o,fl],i,l,k)=>`<button class="cp" data-b="${esc(o.k)}" title="${esc(fl.map(id=>nm(id)+': '+SL[st(o.k,id,g).s]).join('\n'))}">${esc(o.k)}${fl.length?`<small>${fl.length===sel.length&&sel.length>1?'cả '+sel.length+' tiêu chí':fl.map(id=>esc(nm(id))).join(' · ')}</small>`:''}</button>`;
    const blk=(k,t,l,q,extra)=>`<h4 class="nth4"><i class="sd ${k}"></i>${t} · ${l.length+(extra?1:0)} hãng${q!=null?' · '+P(q,tq)+' số lượng':''}</h4><div class="cps">${extra||''}${l.map(chip).join('')||(extra?'':'<span class="note" style="margin:0">Không có hãng nào.</span>')}</div>`;
    h+=`<div class="sec" id="setR"><div class="nth"><div><div class="hnm">Bộ tiêu chí đang chọn</div><div class="hs2">${sel.length} tiêu chí · ${esc(G.name)} · ${perTxt()}</div></div><button class="tl" id="clr">Bỏ chọn</button></div>
      <div class="cps">${sel.map(id=>`<button class="cp on" data-rm="${id}" title="Bỏ tiêu chí này">${esc(nm(id))} ×</button>`).join('')}</div>
      <div class="ntk"><div><span>Không đáp ứng</span><b>${B.ex.length} hãng</b></div><div><span>Không công bố</span><b>${B.un.length} hãng</b></div><div><span>Vẫn đáp ứng</span><b>${B.ok.length+(mf.length?0:1)} hãng</b></div><div><span>Số lượng của hãng không đáp ứng</span><b>${P(qx,tq)}</b></div><div><span>MANI</span><b style="color:${mf.length?'var(--neg)':'var(--pos)'}">${mf.length?'Thiếu '+mf.length+' tiêu chí':'Đáp ứng'}</b></div></div>
      ${mf.length?`<div class="cps">${mf.map(id=>`<span class="cp d">MANI · ${esc(nm(id))}: ${SL[st('MANI',id,g).s]}</span>`).join('')}</div>`:''}
      ${blk('n','Không đáp ứng',B.ex,qx)}${blk('p','Không công bố',B.un,qu)}${blk('y','Vẫn đáp ứng',B.ok,null,mf.length?'':'<span class="cp m">MANI</span>')}</div>`}
  const c=crit.find(x=>x.id===ST.cf);
  if(c){const o=CN[c.id],rows=oth.map(b=>({b,s:st(b.k,c.id,g)})).sort((x,y)=>SO[x.s.s]-SO[y.s.s]||y.b.q-x.b.q),T=[];for(const L of lots)for(const x of L.bids)if(!x.win&&(x.rc||[]).includes(c.id))T.push({L,x});T.sort((x,y)=>y.L.d-x.L.d);const ms=st('MANI',c.id,g);
    h+=`<div class="sec" id="critR"><div class="nth"><div><div class="hnm">${esc(c.name)}</div><div class="hs2"><b style="color:var(--mani)">MANI</b> · ${esc(c.mani)} ${srcA(ms.src)}</div></div><label class="ckl"><input type="checkbox" id="cfk" ${ST.sel.has(c.id)?'checked':''}>Đưa vào bộ tiêu chí</label></div>
      <div class="ntk"><div><span>Đáp ứng</span><b>${o.y} hãng</b></div><div><span>Không đáp ứng</span><b>${o.n} hãng</b></div><div><span>Một phần</span><b>${o.p} hãng</b></div><div><span>Không công bố</span><b>${o.u} hãng</b></div><div><span>Nhà thầu đã bị loại</span><b>${T.length} lượt</b></div></div></div>
      <div class="sec"><h2>Công bố của từng hãng<small>${oth.length} hãng trúng thầu ${perTxt()}</small></h2><div class="cmp c3"><div class="hd"><span>Hãng</span><span>Hãng công bố</span><span style="text-align:right">Số lượng trúng</span></div>${rows.map(({b,s})=>`<div class="row"><span class="k"><i class="sd ${s.s}" title="${SL[s.s]}"></i><button class="nta" data-b="${esc(b.k)}">${esc(b.k)}</button><small>${esc((D.store[b.k]||{}).cc||'')}</small></span><span class="t">${val(s)} ${srcA(s.src)}</span><span class="q">${nf(b.q)}</span></div>`).join('')}</div></div>`;
    if(T.length)h+=`<div class="sec"><h2>Nhà thầu bị loại vì tiêu chí này<small>${T.length} lượt</small></h2>${lossTbl(T.slice(0,30),g,1)}</div>`}
  $('#R').innerHTML=h;
  $$('#R [data-b]').forEach(e=>e.onclick=()=>goBrand(e.dataset.b));$$('#R [data-rm]').forEach(e=>e.onclick=()=>{ST.sel.delete(e.dataset.rm);render()});$$('#R [data-h]').forEach(e=>e.onclick=()=>goHosp(+e.dataset.h));
  const cl=$('#clr');if(cl)cl.onclick=()=>{ST.sel=new Set();render()};const ck=$('#cfk');if(ck)ck.onchange=e=>{e.target.checked?ST.sel.add(c.id):ST.sel.delete(c.id);render()};
  if(ST.jump===2){ST.jump=0;const t=$('#critR');if(t)t.scrollIntoView({block:'start'})}
  /* thanh dưới cùng trên điện thoại */
  const sk=$('#selb');if(sel.length){const B=bucket(g,oth,sel);sk.innerHTML=`<span>Đã chọn <b>${sel.length}</b> tiêu chí · <b>${B.ex.length}</b> hãng không đáp ứng</span><button id="sbGo">Xem</button>`;sk.classList.add('on');document.body.classList.add('hasselb');$('#sbGo').onclick=()=>$('#setR').scrollIntoView({block:'start',behavior:'smooth'})}else{sk.classList.remove('on');document.body.classList.remove('hasselb')}
  $('#foot').innerHTML=`<span>Đang xem: <b>${esc(G.name)}</b> · <b>${crit.length}</b> tiêu chí · <b>${oth.length}</b> hãng ngoài MANI · <b>${nf(tq)}</b> ${G.unit} · ${perTxt()}</span>${SRC()}`}
function lossTbl(T,g,brandCol){return `<div class="tw"><table class="tbl"><thead><tr><th class="l">Ngày</th><th class="l">Chủ đầu tư</th><th class="l">Nhà thầu</th>${brandCol?'<th class="l">Hãng thường chào</th>':''}<th>So giá trúng</th><th class="l">Lý do</th></tr></thead><tbody>${T.map(({L,x})=>`<tr><td>${dmy(L.d)}</td><td class="l"><button class="nta" data-h="${L.h}">${esc(cut(L.inv,46))}</button></td><td class="l">${esc(cut(x.n,44))}</td>${brandCol?`<td class="l">${esc(((x.br||[])[0]||[''])[0])}</td>`:''}<td>${x.pct==null?'':(x.pct>0?'+':'')+nf(x.pct)+'%'}</td><td class="w"><span class="rs ${CAT[x.cat||'khac'][1]}">${CAT[x.cat||'khac'][0]}</span> ${esc(cut(x.why,170))}</td></tr>`).join('')}</tbody></table></div>`}
/* ═════ TIÊU CHÍ KỸ THUẬT · theo hãng ═════ */
function spBrand(){const g=ST.g,G=D.G[GI(g)],crit=critOf(g),a=gItems(g),tq=sumQ(a),TB=agg(a,r=>bn(r[3])).filter(o=>o.k!==UNK);TB.forEach((o,i)=>o.rank=i+1);
  spBar();$('#selb').classList.remove('on');document.body.classList.remove('hasselb');const f=fo(ST.q),Lst=TB.filter(o=>!f||fo(o.k+' '+((D.store[o.k]||{}).country||'')).includes(f));if(!Lst.some(o=>o.k===ST.bf))ST.bf=Lst[0]?Lst[0].k:'';
  const mx=Math.max(1,...Lst.map(o=>o.q)),top=Lst.slice(0,ST.n),sel=Lst.find(o=>o.k===ST.bf);if(sel&&!top.includes(sel))top.push(sel);const GT='grid-template-columns:1.6em minmax(0,1fr) 30px 4.6em 3.4em';
  $('#main').className='main g2 g4';
  $('#main').innerHTML=`<div class="colx" id="L"><div class="sec"><h2>Xếp hạng hãng<small>${nf(Lst.length)} hãng</small></h2><div class="rk br" id="bL"><div class="hd" style="${GT}"><span>#</span><span>Hãng</span><span></span><span>Số lượng</span><span>Thị phần</span></div>${top.map(o=>`<button style="${GT}" aria-pressed="${o.k===ST.bf}" data-k="${esc(o.k)}"><span class="p" style="text-align:left">${o.rank}</span><span class="n ntn"><i class="dot" style="background:${o.k==='MANI'?'var(--mani)':'transparent'}"></i><span>${esc(o.k)}</span></span><span class="tr"><i style="width:${pc(o.q,mx)}%;background:${o.k==='MANI'?'var(--mani)':'var(--oth)'}"></i></span><span class="v">${nf(o.q)}</span><span class="p">${P(o.q,tq)}</span></button>`).join('')}${Lst.length>ST.n?`<button id="more" style="grid-template-columns:1fr;justify-items:center;color:var(--steel)">Xem thêm ${Math.min(30,Lst.length-ST.n)} hãng</button>`:''}${Lst.length?'':'<div class="note">Không có hãng nào khớp.</div>'}</div></div></div><div class="colx" id="R"></div>`;
  $$('#bL button[data-k]').forEach(b=>b.onclick=()=>{ST.bf=b.dataset.k;ST.jump=1;render()});const mo=$('#more');if(mo)mo.onclick=()=>{ST.n+=30;render()};
  $('#foot').innerHTML=`<span>Đang xem: <b>${esc(G.name)}</b> · <b>${nf(Lst.length)}</b> hãng · <b>${nf(tq)}</b> ${G.unit} · ${perTxt()}</span>${SRC()}`;
  if(!sel){$('#R').innerHTML='';return}
  const b=sel.k,S=D.store[b]||{},ba=sel.a,isM=b==='MANI',sug=isM?[]:suggest(b,g),nN=sug.filter(o=>o.s==='n').length,nU=sug.length-nN,loss=isM?[]:lossOf(b,g),lk=loss.filter(o=>o.x.cat==='ky_thuat').length,lg=loss.filter(o=>/^gia/.test(o.x.cat)).length;
  const ps=ba.filter(r=>r[5]>0).map(r=>r[5]).sort((x,y)=>x-y),med=ps[ps.length>>1]||0,hs=agg(ba,r=>r[7]),ws=agg(ba,r=>r[8]),bt=agg(ba,r=>r[2]);
  const codes=new Map();for(const r of ba)for(const c of String(r[12]||'').split('·').map(x=>x.trim()).filter(Boolean))codes.set(c,(codes.get(c)||0)+r[4]);const cl=[...codes.entries()].sort((x,y)=>y[1]-x[1]);
  const rows=crit.map(c=>({c,m:st('MANI',c.id,g),s:st(b,c.id,g)})),ord=isM?rows:rows.slice().sort((x,y)=>SO[x.s.s]-SO[y.s.s]);
  let h=BK+`<div class="sec"><div class="nth"><div><div class="hnm">${esc(b)}</div><div class="hs2">${esc(S.country||'Chưa rõ nước sản xuất')}${S.vn?' · sản xuất tại Việt Nam':S.g7?' · G7':S.country?' · ngoài G7':''} · Xếp hạng ${sel.rank} trên ${TB.length}${S.site?` · <a href="${esc(S.site)}" target="_blank" rel="noopener">Trang hãng</a>`:''}</div></div>${!isM&&sug.length?`<button class="open" id="useSet">Chọn ${preset(b,g).length} tiêu chí khác biệt</button>`:''}</div>
    <div class="ntk"><div><span>Số lượng trúng</span><b>${nf(sel.q)} ${G.unit}</b></div><div><span>Thị phần</span><b>${P(sel.q,tq)}</b></div><div><span>Chủ đầu tư</span><b>${hs.length}</b></div><div><span>Giá giữa</span><b>${med?nf(med)+' đ':'—'}</b></div>${isM?'':`<div><span>Không đáp ứng như MANI</span><b>${nN} tiêu chí</b></div><div><span>Không công bố</span><b>${nU} tiêu chí</b></div>`}</div></div>`;
  h+=`<div class="sec"><h2>${isM?'Thông số MANI công bố':'So với MANI theo tiêu chí'}<small>${crit.length} tiêu chí</small></h2><div class="cmp ${isM?'c2':'c4'}"><div class="hd"><span>Tiêu chí</span><span>MANI</span>${isM?'':`<span>${esc(b)}</span>`}</div>${ord.map(({c,m,s})=>`<div class="row"><span class="k">${isM?'':`<i class="sd ${s.s}" title="${SL[s.s]}"></i>`}${esc(c.name)}</span><span class="t" data-l="MANI">${esc(c.id[0]==='X'&&isM?cut(m.v||c.mani,190):c.mani)} ${isM?srcA(m.src):''}</span>${isM?'':`<span class="t" data-l="${esc(b)}">${val(s)} ${srcA(s.src)}</span>`}</div>`).join('')}</div></div>`;
  if(loss.length)h+=`<div class="sec"><h2>Không trúng thầu<small>${loss.length} lượt · ${lk} vì kỹ thuật · ${lg} vì giá</small></h2>${lossTbl(loss.slice(0,30),g,0)}</div>`;
  const byY=agg(ba,r=>yr(r[0])).sort((x,y)=>x.k-y.k),mxY=Math.max(1,...byY.map(x=>x.q));
  h+=`<div class="sec"><div class="ntg"><div><h4>Theo năm</h4>${byY.map(x=>`<div class="ntr t3"><span>${x.k}</span><i><u style="width:${pc(x.q,mxY)}%;background:${isM?'var(--mani)':'var(--b3)'}"></u></i><em>${nf(x.q)}</em></div>`).join('')}</div>
    <div><h4>Loại đã trúng</h4>${barL(bt.slice(0,7).map(o=>({n:D.types[o.k],v:o.q})),sel.q)}</div>
    <div><h4>Chủ đầu tư mua nhiều nhất</h4>${barL(hs.slice(0,7).map(o=>({n:D.hosps[o.k][1],v:o.q,h:o.k})),sel.q,null,x=>`data-h="${x.h}"`)}</div>
    <div><h4>Nhà thầu trúng</h4>${barL(ws.slice(0,7).map(o=>({n:D.wins[o.k],v:o.q})),sel.q)}</div></div></div>`;
  if(cl.length)h+=`<div class="sec"><h2>Mã đã trúng<small>${cl.length} mã</small></h2><div class="cps">${cl.slice(0,48).map(([c,q])=>`<span class="cp">${esc(cut(c,40))}<small>${nf(q)}</small></span>`).join('')}</div></div>`;
  if((S.docs||[]).length)h+=`<div class="sec"><h2>Tài liệu hãng<small>${S.docs.length} tài liệu</small></h2><div class="lk">${S.docs.slice(0,10).map(d=>`<a href="${esc(d.url)}" target="_blank" rel="noopener">${esc(d.title||d.name||d.url)}</a>`).join('')}</div></div>`;
  $('#R').innerHTML=h;$$('#R [data-h]').forEach(e=>e.onclick=()=>goHosp(+e.dataset.h));
  const us=$('#useSet');if(us)us.onclick=()=>{ST.sel=new Set(preset(b,g).map(x=>x.id));ST.sv='c';ST.q='';ST.jump=1;render()}}
/* ═════ CHỦ ĐẦU TƯ ═════ */
function segOf(p,t){const s=D.seg[t];if(!s||!p)return -1;return p<=s[0]?0:p<=s[1]?1:2}const SEG=['Thấp','Giữa','Cao'];
const _bs={};function bSeg(b,g){const k=b+'|'+g;if(k in _bs)return _bs[k];const gi=GI(g),a=I.filter(r=>r[1]===gi&&bn(r[3])===b&&r[5]>0);let lo=0,sa=0,hi=0;for(const r of a){const s=D.seg[r[2]];if(!s||!s[2])continue;const x=r[5]/s[2];x<.75?lo+=r[4]:x>1.25?hi+=r[4]:sa+=r[4]}const t=lo+sa+hi;return _bs[k]=!t?-1:lo/t>=.5?0:hi/t>=.5?2:1}
const BSEG=['giá thấp hơn MANI','cùng phân khúc MANI','giá cao hơn MANI'];
function hStat(h,a){const ly=Math.max(...a.map(r=>yr(r[0]))),la=a.filter(r=>yr(r[0])===ly),lq=sumQ(la),mq=sumQ(la.filter(r=>bn(r[3])==='MANI')),inc=agg(la,r=>bn(r[3])),by=agg(a,r=>yr(r[0])).sort((x,y)=>x.k-y.k).map(x=>({y:x.k,q:x.q,b:agg(x.a,r=>bn(r[3]))}));
  let chg='';if(by.length>1){const p=by[by.length-2].b[0],c=by[by.length-1].b[0];if(p&&c&&p.k!==c.k)chg=p.k+' → '+c.k}return{h,a,la,ly,tq:sumQ(a),tv:sumV(a),lq,ms:pc(mq,lq),inc,by,chg,pk:new Set(a.map(r=>r[9])).size}}
function sigOfH(h,g){const out=[];for(const k in D.cfgs){const[hh,gg,t]=k.split('|');if(+hh!==h||+gg!==GI(g))continue;const c=D.cfgs[k];if(inP(c.d))out.push({t:+t,c})}return out.sort((a,b)=>b.c.d-a.c.d)}
function sigEval(b,sg,g){const S=D.store[b];if(!S)return{s:'u'};const x=D.sig[sg];if(x.crit==='G7')return{s:S.g7||S.vn?'y':S.country?'n':'u'};if(!x.crit)return{s:'y'};return st(b,x.crit,g)}
const OPP={m:['g','MANI đang giữ'],k:['r','Hãng giá thấp giữ · cấu hình mở'],c:['o','Hãng giá thấp giữ · cấu hình có tiêu chí'],s:['o','Hãng cùng phân khúc giữ'],h:['o','Hãng giá cao hơn MANI giữ'],u:['','Chưa rõ hãng']};
function opp(S,g){const inc=S.inc.filter(o=>o.k!==UNK),top=inc[0];if(!top)return{k:'u'};const riv=inc.filter(o=>o.k!=='MANI')[0];if(S.ms>=50||!riv)return{k:'m',riv:riv&&riv.k};
  const sgAll=[...new Set(sigOfH(S.h,g).flatMap(s=>s.c.sg))],nd=sgAll.filter(i=>D.sig[i].disc).length,bs=bSeg(riv.k,g);return{k:bs===0?(nd<=1?'k':'c'):bs===2?'h':'s',riv:riv.k,rq:riv.q}}
function cdt(){const g=ST.g,G=D.G[GI(g)],a0=gItems(g);$('#selb').classList.remove('on');document.body.classList.remove('hasselb');
  const provs=[...new Set(a0.map(r=>D.hosps[r[7]][2]))].map(i=>[i,D.provs[i]]).filter(x=>x[1]&&(!ST.reg||D.hosps.some(H=>H[2]===x[0]&&H[3]===ST.reg))).sort((x,y)=>x[1].localeCompare(y[1],'vi'));
  bar('Chủ đầu tư','Tìm chủ đầu tư',`<div class="ctl">Miền <div class="seg" id="sR"></div></div><div class="ctl">Tỉnh <select id="sP" aria-label="Tỉnh"><option value="">Tất cả</option>${provs.map(([i,n])=>`<option value="${i}" ${String(i)===ST.prov?'selected':''}>${esc(n)}</option>`).join('')}</select></div><div class="ctl">Nhóm <div class="seg" id="sN"></div></div><div class="ctl">Xếp theo <div class="seg" id="sB"></div></div>`);
  seg($('#sR'),[['','Cả nước'],['Miền Bắc','Bắc'],['Miền Trung','Trung'],['Miền Nam','Nam']],ST.reg,k=>{ST.reg=k;ST.prov='';ST.hs=-1;ST.n=30;render()});$('#sP').onchange=e=>{ST.prov=e.target.value;ST.hs=-1;ST.n=30;render()};
  seg($('#sN'),[['','Tất cả'],['m','MANI đang giữ'],['o','Hãng khác giữ']],ST.grp,k=>{ST.grp=k;ST.opp='';ST.n=30;render()});seg($('#sB'),[['q','Số lượng'],['v','Giá trị'],['k','Số gói']],ST.by,k=>{ST.by=k;render()});
  const a=a0.filter(r=>{const H=D.hosps[r[7]];return(!ST.reg||H[3]===ST.reg)&&(!ST.prov||String(H[2])===ST.prov)});
  const f=fo(ST.q),all=agg(a,r=>r[7]).map(o=>{const S=hStat(o.k,o.a),O=opp(S,g);return{k:o.k,S,O,q:S.tq,v:S.tv,pk:S.pk,mq:sumQ(o.a.filter(r=>bn(r[3])==='MANI'))}});
  const Lst=all.filter(o=>(!f||fo(D.hosps[o.k][1]).includes(f))&&(ST.grp==='m'?o.O.k==='m':ST.grp==='o'?o.O.k!=='m'&&o.O.k!=='u':true)&&(!ST.opp||o.O.k===ST.opp)).sort((x,y)=>ST.by==='v'?y.v-x.v:ST.by==='k'?y.pk-x.pk||y.q-x.q:y.q-x.q);
  Lst.forEach((o,i)=>o.rank=i+1);if(ST.hs>=0&&!Lst.some(o=>o.k===ST.hs))ST.hs=-1;
  const X=o=>ST.by==='v'?o.v:ST.by==='k'?o.pk:o.q,mx=Math.max(1,...Lst.map(X)),top=Lst.slice(0,ST.n),sel=Lst.find(o=>o.k===ST.hs);if(sel&&!top.includes(sel))top.push(sel);const GT='grid-template-columns:1.6em minmax(0,1fr) 30px 4.6em 3.4em';
  $('#main').className='main g2 g4';
  $('#main').innerHTML=`<div class="colx" id="L"><div class="sec"><h2>Xếp hạng chủ đầu tư<small>${nf(Lst.length)} chủ đầu tư</small></h2><div class="rk br" id="hL"><div class="hd" style="${GT}"><span>#</span><span>Chủ đầu tư</span><span></span><span>${ST.by==='v'?'Giá trị':ST.by==='k'?'Số gói':'Số lượng'}</span><span>MANI</span></div>
    <button class="all" style="grid-template-columns:1fr" aria-pressed="${ST.hs<0}" data-k="-1"><span class="n">Tất cả chủ đầu tư</span></button>${top.map(o=>{const x=X(o),wm=pc(o.mq,o.q||1);return `<button style="${GT}" aria-pressed="${o.k===ST.hs}" data-k="${o.k}"><span class="p" style="text-align:left">${o.rank}</span><span class="n ntn"><i class="dot" style="background:${o.O.k==='m'?'var(--mani)':'transparent'}"></i><span>${esc(D.hosps[o.k][1])}</span></span><span class="tr"><i style="width:${pc(x,mx)}%;background:linear-gradient(90deg,var(--mani) ${wm}%,var(--oth) ${wm}%)"></i></span><span class="v">${ST.by==='v'?fmtV(x):nf(x)}</span><span class="p">${P(o.mq,o.q)}</span></button>`}).join('')}
    ${Lst.length>ST.n?`<button id="more" style="grid-template-columns:1fr;justify-items:center;color:var(--steel)">Xem thêm ${Math.min(30,Lst.length-ST.n)} chủ đầu tư</button>`:''}${Lst.length?`<div class="note"><i style="display:inline-block;width:9px;height:9px;border-radius:3px;background:var(--mani);margin-right:5px"></i>MANI đang giữ · cột MANI là thị phần theo số lượng</div>`:'<div class="note">Không có chủ đầu tư nào khớp.</div>'}</div></div></div><div class="colx" id="R"></div>`;
  $$('#hL button[data-k]').forEach(b=>b.onclick=()=>{ST.hs=+b.dataset.k;ST.jump=1;render()});const mo=$('#more');if(mo)mo.onclick=()=>{ST.n+=30;render()};
  const la=Lst.flatMap(o=>o.S.a),tq=sumQ(la),tv=sumV(la),mq=Lst.reduce((s,o)=>s+o.mq,0);
  $('#foot').innerHTML=`<span>Đang xem: <b>${esc(G.name)}</b> · <b>${nf(Lst.length)}</b> chủ đầu tư · <b>${nf(tq)}</b> ${G.unit} · giá trị <b>${fmtV(tv)}</b> đồng · MANI <b>${P(mq,tq)}</b> · ${perTxt()}</span>${SRC()}`;
  if(sel)cdtOne(sel,Lst.length,g);else cdtAll(Lst,la,g)}
function cdtAll(Lst,a,g){const G=D.G[GI(g)],col=colorOf(g),tq=sumQ(a),tv=sumV(a),mq=sumQ(a.filter(r=>bn(r[3])==='MANI')),hset=new Set(Lst.map(o=>o.k));
  const byB=agg(a,r=>bn(r[3])).slice(0,8),byP=agg(a,r=>D.hosps[r[7]][2]).slice(0,8),byT=agg(a,r=>r[2]).slice(0,8),sg=[0,0,0];for(const r of a){const s=segOf(r[5],r[2]);if(s>=0)sg[s]+=r[4]}const sgT=sg[0]+sg[1]+sg[2];
  const oc={};for(const o of Lst){const x=oc[o.O.k]||(oc[o.O.k]={k:o.O.k,n:0,q:0});x.n++;x.q+=o.q}const ol=Object.values(oc).sort((x,y)=>y.q-x.q);
  const lots=gLots(g).filter(L=>hset.has(L.h)),lose=lots.flatMap(L=>L.bids.filter(x=>!x.win)),rc={};for(const x of lose){const k=CAT[x.cat||'khac'][0];rc[k]=(rc[k]||0)+1}const rl=Object.entries(rc).sort((x,y)=>y[1]-x[1]);
  const chg=Lst.filter(o=>o.S.chg),scope=ST.prov?D.provs[+ST.prov]:ST.reg||'Cả nước';
  let h=BK+`<div class="sec"><div class="nth"><div><div class="hnm">Tất cả chủ đầu tư</div><div class="hs2">${esc(G.name)} · ${esc(scope)} · ${perTxt()}${ST.opp?` · ${esc(OPP[ST.opp][1])} <button class="tl" id="oppX">Bỏ lọc</button>`:''}</div></div></div>
    <div class="ntk"><div><span>Chủ đầu tư</span><b>${nf(Lst.length)}</b></div><div><span>Gói thầu</span><b>${nf(new Set(a.map(r=>r[9])).size)}</b></div><div><span>Số lượng trúng</span><b>${nf(tq)} ${G.unit}</b></div><div><span>Giá trị trúng</span><b>${fmtV(tv)} đồng</b></div><div><span>Thị phần MANI</span><b>${P(mq,tq)}</b></div><div><span>MANI đang giữ</span><b>${Lst.filter(o=>o.O.k==='m').length} chủ đầu tư</b></div></div></div>
   <div class="sec"><h2>Hãng trúng theo năm${lgdOf(g)}</h2>${yBars(a,g)||'<div class="note">Chưa có dữ liệu.</div>'}</div>
   <div class="sec"><div class="ntg"><div><h4>Hãng trúng</h4>${barL(byB.map(o=>({n:o.k,v:o.q})),tq,x=>col(x.n),x=>x.n===UNK?'':`data-b="${esc(x.n)}"`)}</div>
    <div><h4>Tỉnh, thành</h4>${barL(byP.map(o=>({n:D.provs[o.k]||'Chưa rõ',v:o.q,p:o.k})),tq,null,x=>`data-pv="${x.p}"`)}</div>
    <div><h4>Loại sản phẩm</h4>${barL(byT.map(o=>({n:D.types[o.k],v:o.q})),tq)}</div>
    <div><h4>Phân khúc giá trúng</h4>${barL(SEG.map((n,i)=>({n,v:sg[i]})),sgT,x=>x.n==='Thấp'?'var(--oth)':x.n==='Giữa'?'var(--b3)':'var(--b5)')}</div>
    <div><h4>Lý do không trúng · ${lots.length} phần có nhà thầu dự</h4>${rl.length?rl.map(([k,n])=>`<div class="ntr t3"><span>${k}</span><i><u style="width:${pc(n,rl[0][1])}%;background:var(--b3)"></u></i><em>${n} lượt</em></div>`).join(''):'<div class="note">Chưa có dữ liệu.</div>'}</div></div></div>`;
  h+=`<div class="sec"><h2>Cơ hội của MANI<small>${Lst.length} chủ đầu tư</small></h2>${ol.map(x=>`<div class="ntr ck op" data-opp="${x.k}"><span><span class="otag ${OPP[x.k][0]}">${OPP[x.k][1]}</span></span><i><u style="width:${pc(x.q,ol[0].q)}%;background:var(--b3)"></u></i><b>${x.n}</b><em>${nf(x.q)}</em></div>`).join('')}</div>`;
  if(chg.length)h+=`<div class="sec"><h2>Chủ đầu tư đổi hãng đứng đầu<small>${chg.length} chủ đầu tư</small></h2><div class="tw"><table class="tbl"><thead><tr><th>Chủ đầu tư</th><th class="l">Tỉnh</th><th class="l">Đổi hãng</th><th>Năm</th><th>Số lượng</th></tr></thead><tbody>${chg.slice(0,12).map(o=>`<tr class="r" data-h="${o.k}"><td>${esc(D.hosps[o.k][1])}</td><td class="l">${esc(D.provs[D.hosps[o.k][2]]||'')}</td><td class="l">${esc(o.S.chg)}</td><td>${o.S.ly}</td><td>${nf(o.q)}</td></tr>`).join('')}</tbody></table></div></div>`;
  $('#R').innerHTML=h;$$('#R [data-b]').forEach(e=>e.onclick=()=>goBrand(e.dataset.b));$$('#R [data-pv]').forEach(e=>e.onclick=()=>{ST.prov=e.dataset.pv;ST.reg='';ST.n=30;render()});
  $$('#R [data-opp]').forEach(e=>e.onclick=()=>{ST.opp=e.dataset.opp;ST.grp='';ST.n=30;render()});$$('#R [data-h]').forEach(e=>e.onclick=()=>{ST.hs=+e.dataset.h;ST.jump=1;render()});const ox=$('#oppX');if(ox)ox.onclick=()=>{ST.opp='';render()}}
function cdtOne(o,total,g){const h=o.k,H=D.hosps[h],S=o.S,O=o.O,G=D.G[GI(g)],inc=S.inc[0];
  let b=BK+`<div class="sec"><div class="nth"><div><div class="hnm">${esc(H[1])}</div><div class="hs2">${[D.provs[H[2]],H[3],H[4]].filter(Boolean).map(esc).join(' · ')} · Xếp hạng ${o.rank} trên ${total}</div></div><span class="otag ${OPP[O.k][0]}">${OPP[O.k][1]}</span></div>
    <div class="ntk"><div><span>Số lượng trúng</span><b>${nf(S.tq)} ${G.unit}</b></div><div><span>Giá trị trúng</span><b>${fmtV(S.tv)} đồng</b></div><div><span>Gói thầu</span><b>${S.pk}</b></div><div><span>Hãng đang giữ · ${S.ly}</span><b>${inc?esc(inc.k)+' '+P(inc.q,S.lq):'—'}</b></div><div><span>Thị phần MANI · ${S.ly}</span><b>${S.ms}%</b></div>${S.chg?`<div><span>Đổi hãng đứng đầu</span><b style="font-size:14px">${esc(S.chg)}</b></div>`:''}</div></div>
   <div class="sec"><h2>Hãng trúng theo năm${lgdOf(g)}</h2>${yBars(S.a,g)}</div>`;
  /* giá theo loại */
  const byT=agg(S.a,r=>r[2]);
  b+=`<div class="sec"><h2>Giá trúng theo loại<small>đồng / ${G.unit}</small></h2><div class="tw"><table class="tbl"><thead><tr><th>Loại</th><th class="l">Năm · hãng</th><th>Số lượng</th><th>Giá trúng</th><th class="l">Phân khúc</th><th>So giá MANI</th></tr></thead><tbody>${byT.map(t=>agg(t.a,r=>yr(r[0])+'|'+bn(r[3])).sort((x,y)=>x.k<y.k?1:-1).map((x,i)=>{const[y,br]=x.k.split('|'),pr=x.a.filter(r=>r[5]>0),p=pr.length?pr.reduce((s,r)=>s+r[5]*r[4],0)/Math.max(1,sumQ(pr)):0,sg=segOf(p,t.k),mm=(D.seg[t.k]||[])[2];return `<tr><td>${i?'':esc(D.types[t.k])}</td><td class="l">${y} · <span style="${br==='MANI'?'color:var(--mani);font-weight:700':''}">${esc(br)}</span></td><td>${nf(x.q)}</td><td>${p?nf(p):''}</td><td class="l">${sg<0?'':SEG[sg]}</td><td>${p&&mm&&br!=='MANI'?(p/mm>=1?'+':'')+Math.round((p/mm-1)*100)+'%':''}</td></tr>`}).join('')).join('')}</tbody></table></div></div>`;
  /* gói thầu */
  const pk=agg(S.a,r=>r[9]).map(p=>({p,d:Math.max(...p.a.map(r=>r[0]))})).sort((x,y)=>y.d-x.d);let nl=0,pkh='';
  for(const {p,d} of pk.slice(0,14)){const lk=[...new Set(p.a.map(r=>r[10]).filter(Boolean))];
    pkh+=`<div class="gk"><b>${dmy(d)} · ${esc(D.pkgs[p.k])}</b><small>${p.a.length} mặt hàng</small>${p.a.slice(0,8).map(r=>`<div class="ln"><span class="rs w">Trúng</span><span>${esc(D.types[r[2]])} · <b style="color:${bn(r[3])==='MANI'?'var(--mani)':'var(--ink)'}">${esc(bn(r[3]))}</b>${r[12]?' · '+esc(cut(r[12],34)):''} · ${esc(cut(D.wins[r[8]],48))}</span><em>${nf(r[4])}${r[5]?' × '+nf(r[5])+' đ':''}</em></div>`).join('')}`;
    for(const k of lk){const L=D.lots[k];if(!L)continue;const lo=L.bids.filter(x=>!x.win);if(!lo.length)continue;nl++;pkh+=`<div class="lt">${esc(cut(L.ln,90))} · ${L.nb} nhà thầu dự</div>${lo.map(x=>`<div class="ln"><span class="rs ${CAT[x.cat||'khac'][1]}">Không trúng · ${CAT[x.cat||'khac'][0].toLowerCase()}</span><span>${esc(cut(x.n,60))}${(x.br||[]).length?' · '+esc(x.br[0][0]):''}</span><em>${x.pct==null?'':(x.pct>0?'+':'')+nf(x.pct)+'% so giá trúng'}</em>${x.why?`<span class="why">${esc(cut(x.why,260))}</span>`:''}</div>`).join('')}`}
    pkh+='</div>'}
  b+=`<div class="sec"><h2>Gói thầu<small>${pk.length} gói · ${nl} phần có nhà thầu không trúng</small></h2>${pkh}</div>`;
  /* tiêu chí trong cấu hình */
  const sg=sigOfH(h,g),brands=agg(gItems(g),r=>bn(r[3])).map(x=>x.k).filter(x=>x!==UNK&&D.store[x]);
  if(sg.length){let ch='';for(const {t,c} of sg.slice(0,4)){const disc=c.sg.filter(i=>D.sig[i].disc),bad=[],okb=[],unk=[];for(const br of brands){const fl=disc.filter(i=>sigEval(br,i,g).s==='n'),u=disc.filter(i=>{const s=sigEval(br,i,g).s;return s==='u'||s==='p'});if(fl.length)bad.push([br,fl]);else if(u.length)unk.push([br,u]);else okb.push([br,[]])}
      const cp=([br,l])=>`<button class="cp${br==='MANI'?' m':''}" data-b="${esc(br)}" title="${esc(l.map(i=>D.sig[i].name).join(' · '))}">${esc(br)}${l.length?`<small>${l.length>2?l.length+' tiêu chí':l.map(i=>esc(D.sig[i].name)).join(' · ')}</small>`:''}</button>`,no='<span class="note" style="margin:0">—</span>';
      ch+=`<div class="cfb"><b>${esc(D.types[t])}</b><small>${dmy(c.d)} · hãng trúng ${esc(c.b)}</small><div class="cps">${c.sg.map(i=>`<span class="cp${D.sig[i].disc?' on':''}">${esc(D.sig[i].name)}</span>`).join('')||'<span class="note" style="margin:0">Cấu hình không nêu tiêu chí riêng.</span>'}</div>
       ${disc.length?`<div class="cfl"><span><i class="sd n"></i>Không đáp ứng</span><div class="cps">${bad.map(cp).join('')||no}</div></div><div class="cfl"><span><i class="sd p"></i>Không công bố</span><div class="cps">${unk.map(cp).join('')||no}</div></div><div class="cfl"><span><i class="sd y"></i>Đáp ứng</span><div class="cps">${okb.map(cp).join('')||no}</div></div>`:''}
       <details class="cfg"><summary>Cấu hình công bố</summary>${esc(c.txt)}</details></div>`}
    b+=`<div class="sec"><h2>Tiêu chí trong cấu hình trúng gần nhất<small>${sg.length} loại sản phẩm</small></h2>${ch}</div>`}
  /* so với hãng đang giữ */
  if(O.riv&&D.store[O.riv]){const sug=suggest(O.riv,g).slice(0,10);if(sug.length)b+=`<div class="sec"><h2>MANI so với ${esc(O.riv)}<small>${BSEG[bSeg(O.riv,g)]||''} <button class="tl" data-b="${esc(O.riv)}">Hồ sơ hãng</button></small></h2><div class="cmp c4"><div class="hd"><span>Tiêu chí</span><span>MANI</span><span>${esc(O.riv)}</span></div>${sug.map(x=>{const s=st(O.riv,x.id,g);return `<div class="row"><span class="k"><i class="sd ${s.s}" title="${SL[s.s]}"></i>${esc(x.c.name)}</span><span class="t" data-l="MANI">${esc(x.c.mani)}</span><span class="t" data-l="${esc(O.riv)}">${val(s)} ${srcA(s.src)}</span></div>`}).join('')}</div></div>`}
  $('#R').innerHTML=b;$$('#R [data-b]').forEach(e=>e.onclick=()=>goBrand(e.dataset.b))}
return draw;
}
})();
