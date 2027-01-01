/* Flip Ledger — «Новый» вид: доска сделок (светлая, модульная, без 3D). */
(function(){
'use strict';
const A=window.FLAPI;if(!A)return;
const {S,money,esc,num,fdate,GCOL,TAX_RATE}=A;
const f=(x,n=1)=>x.toFixed(n).replace('.',',');
const mm=x=>f(x/1e6,1),sg=x=>(x>=0?'+':'−')+f(Math.abs(x)/1e6,1);
const word=(n,a,b,c)=>{const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k==1?a:k>1&&k<5?b:c};
const sum=(a,g)=>a.reduce((s,v)=>s+g(v),0);
const short=n=>n.replace(/\s*40-3-174$/,'').slice(0,22);
const STN={sold:'Продан',active:'В ремонте',listed:'В продаже',unknown:'Уточнить',personal:'Личный'};
/* ---------- метрики (формулы те же, что в приложении) ---------- */
function proj(o,c,price){
  if(c.buy==null||!price)return null;const d=o.deal||{},bD=c.bD!=null?c.bD:c.buy,est=num(d.repairEst),R=Math.max(est||0,c.total)+(c.extra||0);
  const rl=A.rlFor(price),tax=num(d.tax)!=null?num(d.tax):Math.max(0,Math.round(TAX_RATE*(price-bD))),cost=c.buy+R+rl+tax;
  return {cost,mg:price-cost,roi:cost?(price-cost)/cost:null,rl,tax,R};
}
function M(r){
  const o=r.o,c=r.c,plan=num((o.deal||{}).sellPlan),now=(c.buy||0)+c.total;
  if(c.sell!=null&&c.margin!=null)return {o,c,V:c.sell,cost:c.costs,mg:c.margin,roi:c.roi,kind:c.partial?'part':'fact',now,buy:c.buy||0,rep:c.total+(c.extra||0),fee:c.realtor+(c.tax||0)};
  if(plan&&c.buy!=null){const p=proj(o,c,plan);return {o,c,V:plan,cost:p.cost,mg:p.mg,roi:p.roi,kind:'plan',now,buy:c.buy,rep:p.R,fee:p.rl+p.tax}}
  return {o,c,V:null,cost:now,mg:null,roi:null,kind:'none',now,buy:c.buy||0,rep:c.total,fee:0};
}
const list=()=>A.rowsFlip().map(M);
const cls=m=>m.mg==null?'':m.mg<0?'neg':'pos';
/* ---------- кирпичики ---------- */
function spark(vals){
  if(vals.length<2)return '';const w=100,h=44,mx=Math.max(...vals),mn=Math.min(0,...vals),r=mx-mn||1;
  const pts=vals.map((v,i)=>[i/(vals.length-1)*w,h-4-(v-mn)/r*(h-10)]);
  const d='M'+pts.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join('L');
  return `<svg class="sp" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="spg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs><path d="${d}L${w},${h}L0,${h}Z" fill="url(#spg)"/><path d="${d}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
function ring(p,label,sub){
  const r=44,c=2*Math.PI*r,v=Math.max(0,Math.min(1,p));
  return `<div class="ring"><svg viewBox="0 0 110 110"><circle cx="55" cy="55" r="${r}" class="rt"/><circle cx="55" cy="55" r="${r}" class="rv" stroke-dasharray="${(c*v).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 55 55)"/></svg><div><b>${label}</b><span>${sub}</span></div></div>`;
}
function stage(o){
  const st=o.status,idx={active:1,listed:2,sold:3}[st];const d=o.deal||{};
  const steps=[['Покупка',d.buyDate],['Ремонт',o.start],['Продажа',null],['Продан',d.sellDate]];
  if(idx==null)return '';
  const cur={active:1,listed:2,sold:3}[st];
  return `<div class="stg">${['Куплен','Ремонт','В продаже','Продан'].map((t,i)=>`<span class="${i<cur?'done':i===cur?'now':''}"><i>${i<cur?'✓':i+1}</i>${t}</span>`).join('')}</div>`;
}
const LEG=[['buy','Покупка'],['rep','Ремонт'],['fee','Налог и риелтор'],['mg','Прибыль']];
function stack(m,scale,withLegend){
  const tot=Math.max(scale,1),w=x=>Math.max(0,x/tot*100).toFixed(2)+'%',plan=m.kind==='plan'?' plan':'';
  const loss=m.mg!=null&&m.mg<0;
  let segs=`<i class="s buy" style="width:${w(m.buy)}"></i><i class="s rep" style="width:${w(m.rep)}"></i>${m.fee>0?`<i class="s fee" style="width:${w(m.fee)}"></i>`:''}`;
  if(m.mg!=null)segs+=`<i class="s ${loss?'loss':'mg'}${plan}" style="width:${w(Math.abs(m.mg))}"></i>`;
  return `<div class="stk">${segs}</div>`+(withLegend?`<div class="leg">${LEG.map(([k,t])=>{const v=k==='mg'?m.mg:m[k];if(v==null||(k==='fee'&&!v))return '';return `<div><i class="s ${k==='mg'&&loss?'loss':k}${k==='mg'?plan:''}"></i><span>${k==='mg'?(loss?'Убыток':m.kind==='plan'?'Прогноз прибыли':'Прибыль'):t}</span><b class="num">${k==='mg'?sg(v)+' млн':mm(v)+' млн'}</b></div>`}).join('')}</div>`:'');
}
function ranked(map,attrf,limit=8){
  const ks=Object.keys(map).filter(k=>map[k]>0).sort((a,b)=>map[b]-map[a]),tot=sum(ks,k=>map[k]),mx=map[ks[0]]||1;
  return `<div class="rkd">${ks.slice(0,limit).map(k=>`<button class="rk1" ${attrf(k)}><div class="r1"><i style="background:${GCOL[k]||'#94a3b8'}"></i><span>${esc(k)}</span><b class="num">${money(map[k])}</b></div><div class="r2"><div style="width:${Math.max(2,map[k]/mx*100)}%;background:${GCOL[k]||'#94a3b8'}"></div><em>${Math.round(map[k]/tot*100)}%</em></div></button>`).join('')}${ks.length>limit?`<div class="hint" style="margin-top:6px">и ещё ${ks.length-limit} — на вкладке «Расходы»</div>`:''}</div>`;
}
function dealCard(m){
  const o=m.o,c=m.c,d=o.deal||{},est=num(d.repairEst),over=o.status==='active'&&est&&c.total>est,cb=A.contractBlock(o);
  const sub=[o.area?o.area+' м²':'',o.status==='sold'&&d.sellDate?'продан '+fdate(d.sellDate):(o.start?'ремонт с '+fdate(o.start):'')].filter(Boolean).join(' · ');
  return `<div class="dc" data-act="open" data-id="${esc(o.id)}"><div class="dc-h"><div class="grow"><div class="dc-n">${esc(o.name)}</div><div class="sub">${esc(sub)}</div></div><span class="chip ${o.status}">${STN[o.status]||o.status}</span></div>
  ${stage(o)}
  <div class="dc-g"><div><span>Куплено</span><b class="num">${c.buy!=null?mm(c.buy):'—'}</b></div><div><span>Потрачено</span><b class="num">${mm(c.total)}</b></div><div><span>${m.kind==='plan'?'Продажа (план)':'Продажа'}</span><b class="num">${m.V?mm(m.V):'—'}</b></div><div class="${cls(m)}"><span>${m.kind==='plan'?'Прогноз прибыли':'Прибыль'}</span><b class="num">${m.mg==null?'—':sg(m.mg)}</b></div></div>
  ${est?`<div class="bud"><div class="row"><span>Ремонт: смета ${money(est)}</span><b class="${over?'bad':''}">${over?'▲ ':''}${Math.round(c.total/est*100)}%</b></div><div class="pb"><div class="${over?'over':''}" style="width:${Math.min(100,c.total/est*100)}%"></div></div></div>`:''}
  ${o.status==='active'?cb:''}</div>`;
}
/* ---------- ОБЗОР ---------- */
function dealsChart(ms,title,ln){
  const rows=ms.filter(m=>m.V!=null||m.cost>0),mx=Math.max(...rows.map(m=>Math.max(m.V||0,m.cost)),1);
  rows.sort((a,b)=>{const ka=a.o.status==='sold'?1:0,kb=b.o.status==='sold'?1:0;if(ka!==kb)return ka-kb;return ((b.o.deal||{}).sellDate||'')>((a.o.deal||{}).sellDate||'')?1:-1});
  return `<div class="card"><h3>${title}</h3><div class="leg top">${LEG.map(([k,t])=>`<div><i class="s ${k}"></i><span>${t}</span></div>`).join('')}<div><i class="s mg plan"></i><span>прогноз</span></div></div>
  <div class="dch">${rows.map(m=>`<button class="dr" data-act="open" data-id="${esc(m.o.id)}"><div class="dr-h"><span class="nm">${esc(short(m.o.name))}</span><b class="num ${cls(m)}">${m.mg==null?'—':(m.kind==='plan'?'≈ ':'')+sg(m.mg)}</b></div>${stack(m,mx,false)}</button>`).join('')}</div><div class="hint" style="margin-top:8px">Длина — цена продажи (факт или ваш план), сегменты — из чего она состоит. Шкала одна для всех сделок.</div></div>`;
}
function home(){
  const s=A.stats(),ms=list(),act=ms.filter(m=>m.o.status==='active'),lst=ms.filter(m=>m.o.status==='listed');
  const fact=ms.filter(m=>m.kind==='fact'&&m.o.status==='sold'),pl=act.filter(m=>m.kind==='plan'),noPlan=act.filter(m=>m.kind!=='plan');
  const inv=sum(act,m=>m.now),planSum=sum(pl,m=>m.V),projP=sum(pl,m=>m.mg);
  const over=act.filter(m=>{const e=num((m.o.deal||{}).repairEst);return e&&m.c.total>e});
  const cum=[];let acc=0;s.val.filter(r=>r.o.deal.sellDate).sort((a,b)=>a.o.deal.sellDate<b.o.deal.sellDate?-1:1).forEach(r=>{acc+=r.c.margin;cum.push(acc)});
  const mo=s.val.filter(r=>r.c.months),avgM=s.val.length?s.earned/s.val.length:null;
  const warn=[noPlan.length&&pl.length?`Нет цены продажи: ${noPlan.map(m=>esc(m.o.name)).join(', ')}`:'',over.length?`Расходы выше сметы: ${over.map(m=>esc(m.o.name)).join(', ')}`:''].filter(Boolean);
  let h=`<div class="top"><div><div class="brand">Flip Ledger</div><div class="sub">${ms.length} ${word(ms.length,'объект','объекта','объектов')} · Актау</div></div><button class="btn ghost small" data-act="lock">Закрыть</button></div>${A.uiSw()}<div class="nv">`;
  if(warn.length)h+=`<div class="wrn">${warn.map(w=>`<span>⚠ ${w}</span>`).join('')}</div>`;
  h+=`<div class="bento"><div class="bx big" data-act="go" data-t="ana" data-sub="dyn"><div class="k">Чистая прибыль · все сделки</div><div class="v pos num">${s.val.length?sg(s.earned):'—'}<small> млн ₸</small></div><div class="d">${s.val.length} ${word(s.val.length,'сделка','сделки','сделок')}${s.avgRoi!=null?' · средний ROI '+f(s.avgRoi*100,1)+'%':''}</div>${spark(cum)}</div>
   <div class="bx work"><div class="k">Сейчас в работе</div>${ring(planSum?inv/planSum:0,mm(inv)+' млн',planSum?'из '+mm(planSum)+' млн после продажи':act.length+' '+word(act.length,'объект','объекта','объектов'))}${pl.length?`<div class="d">Прогноз прибыли <b class="pos">${sg(projP)} млн</b></div>`:''}</div>
   <div class="bx"><div class="k">Маржа на сделку</div><div class="v num">${avgM!=null?mm(avgM):'—'}<small> млн</small></div><div class="d">в среднем по проданным</div></div>
   <div class="bx"><div class="k">Срок сделки</div><div class="v num">${mo.length?f(sum(mo,r=>r.c.months)/mo.length,1):'—'}<small> мес.</small></div><div class="d">от ремонта до продажи</div></div></div>`;
  h+=`<div class="pipe"><div><b>${act.length}</b><span>в ремонте</span><em>${mm(inv)} млн</em></div><i>›</i><div><b>${lst.length}</b><span>в продаже</span><em>${mm(sum(lst,m=>m.now))} млн</em></div><i>›</i><div class="done"><b>${fact.length}</b><span>продано</span><em>${mm(sum(fact,m=>m.V))} млн</em></div></div>`;
  if(act.length)h+=`<div class="h2">Сделки в работе</div>${act.map(dealCard).join('')}`;
  h+=dealsChart(ms,'Все сделки на одной шкале');
  const gm={};s.rows.forEach(r=>{for(const g in r.c.byG)gm[g]=(gm[g]||0)+r.c.byG[g]});
  h+=`<div class="card"><h3>Куда уходят деньги · ${mm(s.spent)} млн</h3>${ranked(gm,k=>`data-act="expgo" data-id="all" data-b="g" data-k="${esc(k)}"`,7)}</div>`;
  h+=A.homeExtra(s,2)+A.dataBlock();
  return h+`</div>`;
}
function objects(){
  let ms=A.rowsAll().filter(r=>r.o.status!=='personal').map(M);
  const cnt={all:ms.length,active:ms.filter(m=>m.o.status==='active').length,sold:ms.filter(m=>m.o.status==='sold').length};
  if(S.ofl==='active')ms=ms.filter(m=>m.o.status==='active');else if(S.ofl==='sold')ms=ms.filter(m=>m.o.status==='sold');
  return `<div class="top"><div><div class="brand">Объекты</div><div class="sub">${cnt.all} в портфеле</div></div><button class="btn small" data-act="newobj">+ Объект</button></div>
  <div class="tabs">${[['all','Все'],['active','В ремонте'],['sold','Проданные']].map(t=>`<button class="tab ${S.ofl===t[0]?'on':''}" data-act="ofl" data-f="${t[0]}">${t[1]} · ${cnt[t[0]]}</button>`).join('')}</div>
  <div class="nv">${ms.map(dealCard).join('')||'<div class="card mut">Пусто</div>'}${ms.length>1?dealsChart(ms,'Сравнение на одной шкале'):''}</div>`;
}
/* ---------- ОБЪЕКТ ---------- */
function objTop(o,c){
  const m=M({o,c}),d=o.deal||{},est=num(d.repairEst),over=est&&o.status==='active'&&c.total>est;
  const big=m.mg!=null?sg(m.mg):mm(m.now);
  let h=`<div class="nv"><div class="ohero ${cls(m)}"><div class="row"><span class="k">${m.mg==null?'Вложено в объект':m.kind==='plan'?'Прогноз прибыли при продаже за '+mm(m.V)+' млн':m.mg<0?'Убыток по сделке':'Чистая прибыль'}</span><span class="chip ${o.status}">${STN[o.status]||o.status}</span></div>
   <div class="v num">${big}<small> млн ₸</small></div>
   <div class="d">${m.roi!=null?'ROI '+f(m.roi*100,1)+'%':'ROI — нет данных'}${c.area&&m.mg!=null?' · '+money(m.mg/c.area)+' за м²':''}${m.kind==='plan'?' · по вашему плану продажи':''}</div>${stage(o)}</div>`;
  if(over)h+=`<div class="wrn"><span>⚠ Расходы ${money(c.total)} выше сметы ${money(est)}</span></div>`;
  if(m.kind==='part')h+=`<div class="wrn"><span>⚠ Расходы на ремонт не привязаны — прибыль завышена</span></div>`;
  if(m.V||m.buy){h+=`<div class="card"><h3>Из чего состоит сделка</h3>${stack(m,Math.max(m.V||0,m.cost),true)}${m.mg==null?'<div class="hint" style="margin-top:8px">Цена продажи не указана — вкладка «Сделка», поле «Ожидаемая цена продажи».</div>':m.kind==='plan'?`<div class="hint" style="margin-top:8px">Ремонт в прогнозе: ${money(m.rep)} (смета или факт — что больше). Налог и риелтор по шкале приложения.</div>`:''}</div>`}
  if(est)h+=`<div class="card"><h3>План и факт по ремонту</h3><div class="row"><span class="hint">Смета</span><b class="num">${money(est)}</b></div><div class="row"><span class="hint">Потрачено</span><b class="num">${money(c.total)}</b></div><div class="pb thick"><div class="${over?'over':''}" style="width:${Math.min(100,c.total/est*100)}%"></div></div><div class="row"><b class="${over?'bad':'good'}">${over?'▲ Перерасход':'✓ Остаток бюджета'}</b><b class="num ${over?'bad':'good'}">${money(Math.abs(est-c.total))} · ${Math.round(c.total/est*100)}%</b></div></div>`;
  if(c.total)h+=`<div class="card"><h3>На что ушли деньги · ${mm(c.total)} млн</h3>${ranked(c.byG,k=>`data-act="itemgo" data-id="${esc(o.id)}" data-g="${esc(k)}" data-s=""`,9)}</div>`;
  return h+`</div>`;
}
/* ---------- вставки в остальные вкладки ---------- */
function pre(tab){
  if(tab==='exp'){
    const E=S.exp,all=A.allObjects();let objs=all.filter(o=>E.personal||o.status!=='personal');if(E.scope!=='all')objs=objs.filter(o=>o.id===E.scope);
    const map={};let cnt=0;objs.forEach(o=>o.items.forEach(i=>{if(!i.x){map[i.g]=(map[i.g]||0)+i.a;cnt++}}));const tot=sum(Object.values(map),x=>x);if(!tot)return '';
    return `<div class="nv"><div class="card"><h3>Структура расходов · ${mm(tot)} млн · ${cnt} поз.</h3>${ranked(map,k=>`data-act="expgo" data-id="${esc(E.scope)}" data-b="g" data-k="${esc(k)}"`,8)}</div></div>`;
  }
  if(tab==='ana'){const ms=list().filter(m=>m.kind==='fact'&&m.o.status==='sold');return ms.length?`<div class="nv">${dealsChart(ms,'Структура каждой сделки')}</div>`:''}
  if(tab==='tax'){
    const rows=A.rowsFlip().filter(r=>r.o.status==='sold'&&r.o.deal.sellDate),y=S.tax.y,ys=[...new Set(rows.map(r=>r.o.deal.sellDate.slice(0,4)))];
    const use=y==='all'?ys:[y],acc=sum(use,yy=>sum(rows.filter(r=>r.o.deal.sellDate.slice(0,4)===yy),r=>r.c.tax||0)),paid=sum(use,yy=>A.taxPaid(yy)),left=acc-paid;
    return `<div class="nv"><div class="bento three"><div class="bx"><div class="k">Начислено</div><div class="v num">${mm(acc)}<small> млн</small></div></div><div class="bx"><div class="k">Уплачено</div><div class="v num pos">${mm(paid)}<small> млн</small></div></div><div class="bx"><div class="k">${left>0?'К уплате':'Переплата'}</div><div class="v num ${left>0?'neg':'pos'}">${mm(Math.abs(left))}<small> млн</small></div></div></div></div>`;
  }
  if(tab==='mat'){
    const its=[];A.rowsAll().forEach(r=>r.o.items.forEach(i=>{if(!i.x&&i.y==='material')its.push(i)}));const names=new Set(its.map(i=>(i.t||i.n).toLowerCase()));
    return `<div class="nv"><div class="bento three"><div class="bx"><div class="k">Закупок материалов</div><div class="v num">${its.length}</div></div><div class="bx"><div class="k">Наименований</div><div class="v num">${names.size}</div></div><div class="bx"><div class="k">На сумму</div><div class="v num">${mm(sum(its,i=>i.a))}<small> млн</small></div></div></div></div>`;
  }
  return '';
}
function after(tab){
  if(tab!=='home'&&tab!=='objects'){const p=pre(tab);if(p){const top=document.querySelector('#app .top');if(top)top.insertAdjacentHTML('afterend',p)}}
}
window.FLL={home,objects,objTop,after,off(){},bg(){}};
})();
