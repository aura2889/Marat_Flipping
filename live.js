/* Живой дашборд для Flip Ledger (режим ✦). Чистый JS + Canvas + один WebGL-шейдер. */
(function(){
'use strict';
const A=window.FLAPI;if(!A)return;
const {S,money,esc,num,fdate,GCOL,TAX_RATE}=A;
const H=document.documentElement,RM=matchMedia('(prefers-reduced-motion:reduce)');
const f=(x,n=1)=>x.toFixed(n).replace('.',',');
const mm=x=>f(x/1e6,1),sg=x=>(x>=0?'+':'−')+f(Math.abs(x)/1e6,1);
const word=(n,a,b,c)=>{const m=Math.abs(n)%100,k=m%10;return m>10&&m<20?c:k==1?a:k>1&&k<5?b:c};
const sum=(a,g)=>a.reduce((s,v)=>s+g(v),0);
const U={x3:(()=>{try{return localStorage.getItem('fl.x3')||'3d'}catch(_){return '3d'}})()};
let scenes=[],raf=0,yaw=-.35,drag=null,dragged=false;
const css=v=>getComputedStyle(H).getPropertyValue(v).trim();
/* ---------- метрики ---------- */
function proj(o,c,price){
  if(c.buy==null||!price)return null;const d=o.deal||{},bD=c.bD!=null?c.bD:c.buy,est=num(d.repairEst),R=Math.max(est||0,c.total)+(c.extra||0);
  const rl=A.rlFor(price),tax=num(d.tax)!=null?num(d.tax):Math.max(0,Math.round(TAX_RATE*(price-bD))),cost=c.buy+R+rl+tax;
  return {cost,mg:price-cost,roi:cost?(price-cost)/cost:null,rl,tax,R};
}
function M(r){
  const o=r.o,c=r.c,plan=num((o.deal||{}).sellPlan),now=(c.buy||0)+c.total;
  if(c.sell!=null&&c.margin!=null)return {o,c,V:c.sell,cost:c.costs,mg:c.margin,roi:c.roi,kind:c.partial?'part':'fact',now};
  if(plan&&c.buy!=null){const p=proj(o,c,plan);return {o,c,V:plan,cost:p.cost,mg:p.mg,roi:p.roi,kind:'plan',now}}
  return {o,c,V:null,cost:now,mg:null,roi:null,kind:'none',now};
}
const ZC={sold:'#38bdf8',active:'#a78bfa',listed:'#f59e0b',unknown:'#94a3b8',personal:'#94a3b8'};
const list=()=>A.rowsFlip().map(M);
/* ---------- движок холстов ---------- */
function scene(cv,draw){const g=cv.getContext('2d'),s={cv,g,draw,w:0,h:0};scenes.push(s);return s}
function fit(s){const w=s.cv.offsetWidth,h=s.cv.offsetHeight,d=Math.min(devicePixelRatio||1,2),k=h>2500?1:d;if(w==s.w&&h==s.h)return;s.w=w;s.h=h;s.cv.width=w*k;s.cv.height=h*k;s.g.setTransform(k,0,0,k,0,0)}
function loop(t){scenes=scenes.filter(s=>s.cv.isConnected);if(!scenes.length||H.dataset.ui!=='live'){raf=0;return}
const T=RM.matches?0:t/1000;for(const s of scenes){fit(s);const r=s.cv.getBoundingClientRect();if(r.bottom<-50||r.top>innerHeight+50)continue;s.g.clearRect(0,0,s.w,s.h);s.draw(s.g,T,s.w,s.h)}raf=requestAnimationFrame(loop)}
const run=()=>{if(!raf&&scenes.length)raf=requestAnimationFrame(loop)};
const bez=(p,t)=>{const u=1-t,a=u*u*u,b=3*u*u*t,c=3*u*t*t,d=t*t*t;return[a*p[0]+b*p[2]+c*p[4]+d*p[6],a*p[1]+b*p[3]+c*p[5]+d*p[7]]};
function cable(g,p,width,color,T,count,speed,seed=0){
g.lineCap='round';g.strokeStyle=color;
const path=()=>{g.beginPath();g.moveTo(p[0],p[1]);g.bezierCurveTo(p[2],p[3],p[4],p[5],p[6],p[7]);g.stroke()};
g.globalAlpha=.13;g.lineWidth=width*2.6;path();g.globalAlpha=.42;g.lineWidth=width;path();
g.fillStyle=color;const r=Math.max(1.6,width*.32);
for(let i=0;i<count;i++){const t=(T*speed+i/count+seed)%1;
for(let j=0;j<4;j++){const tt=t-j*.018;if(tt<0)break;const[x,y]=bez(p,tt);g.globalAlpha=(1-j*.26)*.95;g.beginPath();g.arc(x,y,r*(1-j*.17),0,7);g.fill()}
const[x,y]=bez(p,t);g.globalAlpha=.16;g.beginPath();g.arc(x,y,r*3,0,7);g.fill()}
g.globalAlpha=1}
/* ---------- фон ---------- */
let bgc,bgl,bgu,bgt=0;
function background(){
  if(bgc===null)return;
  if(!bgc){const c=document.createElement('canvas');c.className='x-bg';c.setAttribute('aria-hidden','true');const gl=c.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});if(!gl){bgc=null;return}
  const sh=(t,src)=>{const o=gl.createShader(t);gl.shaderSource(o,src);gl.compileShader(o);return o},pr=gl.createProgram();
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'));
  gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,'precision mediump float;uniform vec2 r;uniform float t;uniform vec3 a,b,c,d;void main(){vec2 u=gl_FragCoord.xy/r;vec2 q=u;q.x+=.18*sin(u.y*3.+t*.23)+.08*sin(u.y*7.-t*.31);q.y+=.16*cos(u.x*2.6-t*.19)+.07*cos(u.x*6.+t*.27);float m=smoothstep(.75,0.,distance(q,vec2(.85+.1*sin(t*.11),.9)));float n=smoothstep(.7,0.,distance(q,vec2(.05,.45+.2*cos(t*.13))));float o=smoothstep(.65,0.,distance(q,vec2(.6+.25*sin(t*.09),.02)));vec3 col=a;col=mix(col,b,m);col=mix(col,c,n);col=mix(col,d,o);col+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/180.;gl_FragColor=vec4(col,1.);}'));
  gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){bgc=null;return}gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
  bgc=c;bgl=gl;bgu=Object.fromEntries(['r','t','a','b','c','d'].map(k=>[k,gl.getUniformLocation(pr,k)]));
  c.step=t=>{if(!c.isConnected)return;requestAnimationFrame(c.step);if(t-bgt<50)return;bgt=t;bgPaint(t/1000)}}
  if(!bgc.isConnected){document.body.prepend(bgc);requestAnimationFrame(bgc.step)}
  const th=H.dataset.th||'m',pal={l:['#eef3f6','#c4ece4','#d9ddfb','#fdeccd'],m:['#0b1117','#0d3b3b','#1d1e4a','#2b2012'],d:['#03060a','#08282a','#13143a','#1d1508']}[th];
  bgc.width=Math.max(2,innerWidth>>2);bgc.height=Math.max(2,innerHeight>>2);bgl.viewport(0,0,bgc.width,bgc.height);
  pal.forEach((h,i)=>bgl.uniform3fv(bgu['abcd'[i]],[1,3,5].map(j=>parseInt(h.slice(j,j+2),16)/255)));bgPaint(performance.now()/1000)}
function bgPaint(t){bgl.uniform2f(bgu.r,bgc.width,bgc.height);bgl.uniform1f(bgu.t,RM.matches?3:t);bgl.drawArrays(bgl.TRIANGLES,0,3)}
function bgOff(){if(bgc&&bgc.isConnected)bgc.remove()}
/* ---------- счётчики ---------- */
function counts(){document.querySelectorAll('.xr [data-count]').forEach(el=>{const v=+el.dataset.count,d=+el.dataset.d,sgn=el.dataset.sg,fmt=x=>(sgn&&x>=0?'+':x<0?'−':'')+f(Math.abs(x),d);if(RM.matches){el.textContent=fmt(v);return}const t0=performance.now();el.textContent=fmt(0);const step=t=>{const k=Math.min(1,(t-t0)/900);el.textContent=fmt(v*(1-Math.pow(1-k,4)));if(k<1&&el.isConnected)requestAnimationFrame(step)};requestAnimationFrame(step);setTimeout(()=>{if(el.isConnected)el.textContent=fmt(v)},1100)})}
/* ---------- плитка-карта ---------- */
function treemap(l,x,y,w,h,out){if(!l.length)return out;if(l.length==1){out.push({...l[0],x,y,w,h});return out}
const tot=sum(l,a=>a.v);let acc=0,i=0;while(i<l.length-1&&acc+l[i].v/2<tot/2)acc+=l[i++].v;if(!i)acc=l[i++].v;const k=acc/tot;
if(w>=h){treemap(l.slice(0,i),x,y,w*k,h,out);treemap(l.slice(i),x+w*k,y,w*(1-k),h,out)}else{treemap(l.slice(0,i),x,y,w,h*k,out);treemap(l.slice(i),x,y+h*k,w,h*(1-k),out)}return out}
function tiles(map,attrf){
  const l=Object.keys(map).filter(k=>map[k]>0).map(k=>({k,v:map[k]})).sort((a,b)=>b.v-a.v);if(!l.length)return '';
  const tot=sum(l,a=>a.v),mob=innerWidth<=600,W=mob?100:200,Hh=mob?125:100;
  return `<div class="x-map">${treemap(l,0,0,W,Hh,[]).map((a,i)=>{const px=a.w/W*100,py=a.h/Hh*100,tiny=px<13||py<9;return `<button class="x-tile ${tiny?'tiny':''}" ${attrf(a.k)} title="${esc(a.k)}: ${money(a.v)}" style="left:${a.x/W*100}%;top:${a.y/Hh*100}%;width:${px}%;height:${py}%;--c:${GCOL[a.k]||'#94a3b8'};--i:${i}"><b>${mm(a.v)}</b><span>${esc(a.k)} · ${Math.round(a.v/tot*100)}%</span></button>`}).join('')}</div>`;
}
/* ---------- 3D-башни ---------- */
function heroHtml(items,total,label){
  const mode=U.x3;
  return `<div class="x-hero"><div class="x-mode">${[['3d','3D'],['orb','Орбита']].map(([v,l])=>`<button data-xm="${v}" class="${mode==v?'on':''}">${l}</button>`).join('')}</div>${mode=='3d'?cityHtml(items,total,label):starHtml(items,total,label)}</div>`;
}
const store=items=>esc(JSON.stringify(items.map(m=>({id:m.o.id,n:short(m.o.name),V:m.V,cost:m.cost,mg:m.mg,kind:m.kind,st:m.o.status})))).replace(/'/g,'&#39;');
const short=n=>n.replace(/\s*40-3-174$/,'').replace(/^Самал\s+/,'Самал ').slice(0,18);
function cityHtml(items,total,label){
  return `<div class="x-city"><canvas data-items='${store(items)}' role="img" aria-label="3D-модель портфеля: башни — объекты"></canvas><div class="x-total"><b class="${total<0?'neg':''}"><span data-count="${total/1e6}" data-d="1" data-sg="1">${sg(total)}</span> <small style="font-size:.4em">млн</small></b><span>${label}</span></div><small>крутите пальцем · нажмите на башню</small></div>`;
}
function cityScene(){
  const cv=document.querySelector('.x-city canvas');if(!cv)return;
  const its=JSON.parse(cv.dataset.items).map(o=>({...o,top:Math.max(o.V||0,o.cost),low:Math.min(o.V==null?o.cost:o.V,o.cost),c:ZC[o.st]||'#94a3b8'})).sort((a,b)=>b.top-a.top);
  const max=its[0]?.top||1,n=its.length,born=performance.now()/1000;let hits=[],last=0;
  const s=scene(cv,(g,T,w,h)=>{
    if(!drag&&T)yaw+=Math.min(.05,T-last)*.09;last=T;
    const k=Math.min(w/620,h/470),cx=w/2,cy=h*.64,cos=Math.cos(yaw),sin=Math.sin(yaw),R=225,tilt=.5;
    const P=(x,y,z)=>{const xr=x*cos-z*sin,zr=x*sin+z*cos,q=1100/(1100-zr);return[cx+xr*k*q,cy+(zr*tilt-y*.86)*k*q,zr]};
    const poly=(pts,fill,a=1,stroke)=>{g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.globalAlpha=a;g.fillStyle=fill;g.fill();if(stroke){g.globalAlpha=1;g.strokeStyle=stroke;g.lineWidth=1;g.stroke()}g.globalAlpha=1};
    const ring=(r,y)=>Array.from({length:48},(_,i)=>P(r*Math.cos(i*Math.PI/24),y,r*Math.sin(i*Math.PI/24)));
    for(const r of[90,165,R+55])poly(ring(r,0),'transparent',1,css('--x-line'));
    const em=css('--x-em'),red=css('--x-red');
    const items=its.map((o,i)=>{const a=i*2*Math.PI/n+(i%2?.12:0),x=R*Math.cos(a),z=R*Math.sin(a),grow=T?1-Math.pow(1-Math.min(1,Math.max(0,(T-born-i*.07)/.8)),3):1,H=(34+170*o.top/max)*(grow||.01);return{...o,i,x,z,H,hb:H*o.low/o.top,d:P(x,0,z)[2]}});
    items.forEach(o=>{const p0=P(0,0,0),p1=P(o.x,0,o.z),m=P(o.x*.5-o.z*.16,0,o.z*.5+o.x*.16);const loss=o.mg!=null&&o.mg<0;
      cable(g,[p0[0],p0[1],m[0],m[1],m[0],m[1],p1[0],p1[1]],(1.5+6*o.cost/max)*k,loss?red:o.c,T,Math.max(1,Math.round(2+4*o.cost/max)),.14+.2*o.cost/max,o.i*.137)});
    const box=(x,z,r,y0,y1,col,alpha,lit)=>{const c=[[-r,-r],[r,-r],[r,r],[-r,r]],lo=c.map(([a,b])=>P(x+a,y0,z+b)),up=c.map(([a,b])=>P(x+a,y1,z+b));
      [0,1,2,3].map(i=>({i,j:(i+1)%4,d:(lo[i][2]+lo[(i+1)%4][2])/2})).sort((a,b)=>a.d-b.d).slice(2).forEach((q,m)=>{const face=[lo[q.i],lo[q.j],up[q.j],up[q.i]];
      const gr=g.createLinearGradient(0,up[q.i][1],0,lo[q.i][1]);gr.addColorStop(0,col);gr.addColorStop(1,css('--x-card'));poly(face,gr,alpha*(m?1:.72))});
      poly(up,col,alpha);if(lit)poly(up,'#ffffff',.3*alpha)};
    hits=[];
    [...items,{core:1,d:0}].sort((a,b)=>a.d-b.d).forEach(o=>{
      const base=P(o.core?0:o.x,0,o.core?0:o.z),rad=(o.core?90:62)*k,col=o.core?em:o.c;
      const gl=g.createRadialGradient(base[0],base[1],0,base[0],base[1],rad);gl.addColorStop(0,col);gl.addColorStop(1,'transparent');
      g.save();g.translate(base[0],base[1]);g.scale(1,.5);g.translate(-base[0],-base[1]);g.globalAlpha=.32+(o.core&&T?.12*Math.sin(T*2):0);g.fillStyle=gl;g.fillRect(base[0]-rad,base[1]-rad,rad*2,rad*2);g.restore();g.globalAlpha=1;
      if(o.core){box(0,0,30,0,26,em,.95,1);box(0,0,14,34+(T?5*Math.sin(T*2):0),60+(T?5*Math.sin(T*2):0),em,.9,1);return}
      if(o.hb>1)box(o.x,o.z,23,0,o.hb,o.c,.93,1);
      if(o.H-o.hb>1){const loss=o.mg!=null&&o.mg<0,plan=o.kind==='plan';box(o.x,o.z,23,o.hb,o.H,loss?red:em,plan?.42:.95,!plan)}
      const top=P(o.x,o.H,o.z);hits.push({o,x:top[0],y0:top[1]-46*k,y1:base[1]+18*k,r:34*k,top})});
    const ink=css('--x-ink'),bg=css('--x-bg'),used=[];g.textAlign='center';g.lineJoin='round';
    [...hits].reverse().forEach(({o,top})=>{const fs=Math.max(11,Math.min(15,15*k)),x=Math.max(46,Math.min(w-46,top[0]));let y=top[1]-fs-12*k;
      for(let t=0;t<8&&used.some(u=>Math.abs(u[0]-x)<92&&Math.abs(u[1]-y)<fs*2.3);t++)y-=fs*.8;used.push([x,y]);
      const text=(s,dy,size,col)=>{g.font=`800 ${size}px Manrope,sans-serif`;g.strokeStyle=bg;g.lineWidth=4;g.strokeText(s,x,y+dy);g.fillStyle=col;g.fillText(s,x,y+dy)};
      const t1=o.mg==null?mm(o.cost)+' млн':(o.kind==='plan'?'≈ ':'')+sg(o.mg);
      text(t1,0,fs+2,o.mg!=null&&o.mg<0?red:ink);text(o.n,fs+1,fs-2,o.c)})});
  const at=e=>{const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)*s.w/r.width,y=(e.clientY-r.top)*s.h/r.height;return[...hits].reverse().find(h=>Math.abs(x-h.x)<h.r&&y>h.y0&&y<h.y1)};
  cv.onpointerdown=e=>{drag={x:e.clientX,yaw};dragged=false};
  cv.onpointermove=e=>{if(drag){const d=e.clientX-drag.x;if(Math.abs(d)>6){dragged=true;cv.setPointerCapture(e.pointerId)}if(dragged)yaw=drag.yaw+d*.01}else cv.style.cursor=at(e)?'pointer':'grab'};
  cv.onpointerup=e=>{const h=!dragged&&at(e);drag=null;if(h)A.open(h.o.id)};
  cv.onpointercancel=()=>drag=null;
}
/* ---------- орбита ---------- */
function starHtml(items,total,label){
  const l=items.slice().sort((a,b)=>Math.max(b.V||0,b.cost)-Math.max(a.V||0,a.cost)),max=Math.max(l[0].V||0,l[0].cost,1),n=l.length,ord=[];
  l.forEach((x,i)=>i%2?ord.push(x):ord.unshift(x));
  return `<div class="x-star"><canvas></canvas><div class="x-core"><b>${sg(total)}</b><span>${label}</span></div>${ord.map((m,i)=>{const a=-Math.PI/2+(i+.5)*2*Math.PI/n,top=Math.max(m.V||0,m.cost),size=Math.round(54+46*Math.sqrt(top/max)),share=m.V?Math.min(100,m.cost/m.V*100):100;
  return `<button class="x-orb ${m.mg!=null&&m.mg<0?'neg':''}" data-act="open" data-id="${esc(m.o.id)}" data-w="${top}" style="--a:${a};--s:${size}px;--c:${ZC[m.o.status]||'#94a3b8'};--i:${i}"><i style="--p:${share.toFixed(1)}%"></i><b>${m.mg==null?mm(m.cost):sg(m.mg)}</b><span>${esc(short(m.o.name))}</span></button>`}).join('')}</div>`;
}
function starScene(){
  const el=document.querySelector('.x-star');if(!el)return;const cv=el.querySelector('canvas'),orbs=[...el.querySelectorAll('.x-orb')],max=Math.max(...orbs.map(o=>+o.dataset.w),1);
  scene(cv,(g,T,w,h)=>{const cx=w/2,cy=h/2;g.strokeStyle=css('--x-line');g.lineWidth=1;for(const k of[.34,.66,1]){g.beginPath();g.ellipse(cx,cy,(w/2-62)*k,(h/2-58)*k,0,0,7);g.stroke()}
  orbs.forEach((o,i)=>{const x=o.offsetLeft+o.offsetWidth/2,y=o.offsetTop+o.offsetHeight/2,v=+o.dataset.w,dx=x-cx,dy=y-cy;
  const p=[cx,cy,cx+dx*.45-dy*.16,cy+dy*.45+dx*.16,cx+dx*.72-dy*.08,cy+dy*.72+dx*.08,x,y];
  cable(g,p,2+9*v/max,o.classList.contains('neg')?css('--x-red'):o.style.getPropertyValue('--c'),T,Math.max(1,Math.round(2+5*v/max)),.12+.2*v/max,i*.137)})})}
/* ---------- шина со строками ---------- */
function busScene(){
  const el=document.querySelector('.x-bus');if(!el)return;const cv=el.querySelector('canvas'),rows=[...el.querySelectorAll('.x-row')];if(!rows.length)return;
  const max=Math.max(...rows.map(r=>+r.dataset.w),1);
  scene(cv,(g,T,w)=>{const tx=12,end=w,ys=rows.map(r=>r.offsetTop+r.offsetHeight/2),last=ys[ys.length-1],em=css('--x-em');
  cable(g,[tx,0,tx,last/3,tx,last*2/3,tx,last],6,em,T,Math.max(3,Math.round(last/130)),60/Math.max(last,200));
  rows.forEach((r,i)=>{const y=ys[i],v=+r.dataset.w,p=[tx,y-26,tx,y,tx+4,y,end,y];cable(g,p,1.5+6*v/max,r.classList.contains('crit')?css('--x-amber'):(r.dataset.neg?css('--x-red'):em),T,1+Math.round(2*v/max),.35+.55*v/max,i*.213)})})}
function rowHtml(m,i,maxCost){
  const o=m.o,c=m.c,d=o.deal||{},est=num(d.repairEst),over=o.status==='active'&&est&&c.total>est;
  const sub=[ST(o.status),o.area?o.area+' м²':'',o.status==='sold'&&d.sellDate?'продан '+fdate(d.sellDate):(o.start?'с '+fdate(o.start):'')].filter(Boolean).join(' · ');
  const neg=m.mg!=null&&m.mg<0;
  return `<button class="x-row ${over?'crit':''}" data-act="open" data-id="${esc(o.id)}" data-w="${m.cost}" ${neg?'data-neg="1"':''} style="--i:${i}"><div class="x-rn"><strong>${esc(o.name)}${over?'<u>выше сметы</u>':''}</strong><small>${esc(sub)}</small></div>
   <div class="x-ro"><b>${mm(m.cost)}</b><small>${m.kind==='none'?'вложено':'себестоимость'}, млн</small><i style="width:${Math.max(3,m.cost/maxCost*100)}%"></i></div>
   <div class="x-rm ${neg?'neg':m.mg==null?'none':''}"><b>${m.mg==null?'—':sg(m.mg)}</b><small>${m.mg==null?'цена продажи не указана':m.kind==='plan'?'прогноз, млн':'прибыль, млн'}${m.roi!=null?' · ROI '+Math.round(m.roi*100)+'%':''}</small><i style="width:${m.mg==null?0:Math.max(3,Math.min(100,Math.abs(m.mg)/5e6*100))}%"></i></div><span class="x-go">›</span></button>`;
}
const ST=s=>({sold:'Продан',active:'В ремонте',listed:'В продаже',unknown:'Уточнить статус',personal:'Личный'}[s]||s);
function bus(ms){const mx=Math.max(...ms.map(m=>m.cost),1);return `<div class="x-bus"><canvas></canvas>${ms.map((m,i)=>rowHtml(m,i,mx)).join('')}</div>`}
const stat=(v,d,unit,label,cls='',sgn)=>`<div class="x-stat ${cls}"><b><span data-count="${v}" data-d="${d}"${sgn?' data-sg="1"':''}></span><em>${unit}</em></b><small>${label}</small></div>`;
/* ---------- ОБЗОР ---------- */
function home(){
  const s=A.stats(),ms=list(),act=ms.filter(m=>m.o.status==='active'),sold=ms.filter(m=>m.kind==='fact'&&m.o.status==='sold');
  const inv=sum(act,m=>m.now),pl=act.filter(m=>m.kind==='plan'),planSum=sum(pl,m=>m.V),projP=sum(pl,m=>m.mg),noPlan=act.filter(m=>m.kind!=='plan');
  const n=s.val.length,over=act.filter(m=>{const e=num((m.o.deal||{}).repairEst);return e&&m.c.total>e});
  let story=`Заработано <mark>${mm(s.earned)} млн ₸</mark> на <mark>${n} ${word(n,'сделке','сделках','сделках')}</mark>${s.avgRoi!=null?`, средний ROI <mark class="oil">${f(s.avgRoi*100,1)}%</mark>`:''}.`;
  if(act.length)story+=` В ремонте <mark>${act.length} ${word(act.length,'объект','объекта','объектов')}</mark>, вложено <mark>${mm(inv)} млн</mark>.`;
  if(pl.length)story+=` Если продать по вашим ценам, выручка будет <mark class="oil">${mm(planSum)} млн</mark>, а прибыль — около <mark>${sg(projP)} млн</mark>.`;
  const warn=[noPlan.length&&pl.length?`Нет цены продажи: ${noPlan.map(m=>esc(m.o.name)).join(', ')}.`:'',over.length?`Выше сметы ремонта: ${over.map(m=>esc(m.o.name)).join(', ')}.`:''].filter(Boolean);
  const towers=ms.filter(m=>m.kind!=='none'||m.o.status==='active').filter(m=>m.cost>0);
  let h=`<div class="top"><div><div class="brand">Flip <b>Ledger</b></div><div class="sub">Портфель недвижимости · Актау</div></div><button class="btn ghost small" data-act="lock">Закрыть</button></div>${A.uiSw()}
  <div class="xr fresh"><section class="x-head">${heroHtml(towers,s.earned+projP,'прибыль: факт + прогноз')}<div class="x-say"><p class="x-story">${story}</p><div class="x-stats">${stat(s.earned/1e6,1,'млн','заработано','',1)}${stat(inv/1e6,1,'млн','сейчас в работе','oil')}${stat(pl.length?planSum/1e6:0,1,'млн',pl.length?'после продажи':'нет цен продажи','oil')}</div>${warn.map(w=>`<span class="x-warn">⚠ ${w}</span>`).join('')}</div></section>`;
  if(act.length)h+=`<h2>Сейчас в ремонте</h2>${bus(act)}`;
  const gm={};s.rows.forEach(r=>{for(const g in r.c.byG)gm[g]=(gm[g]||0)+r.c.byG[g]});
  h+=`<h2>Куда уходят деньги · ${mm(s.spent)} млн</h2><div class="x-panel">${tiles(gm,k=>`data-act="expgo" data-id="all" data-b="g" data-k="${esc(k)}"`)}</div>`;
  h+=A.homeExtra(s,2);
  h+=A.dataBlock();
  return h+`</div>`;
}
function objects(){
  let ms=A.rowsAll().filter(r=>r.o.status!=='personal').map(M);
  const cnt={all:ms.length,active:ms.filter(m=>m.o.status==='active').length,sold:ms.filter(m=>m.o.status==='sold').length};
  if(S.ofl==='active')ms=ms.filter(m=>m.o.status==='active');else if(S.ofl==='sold')ms=ms.filter(m=>m.o.status==='sold');
  const tot=sum(ms,m=>m.mg||0);
  return `<div class="top"><div><div class="brand">Объекты</div><div class="sub">${cnt.all} в портфеле</div></div><button class="btn small" data-act="newobj">+ Объект</button></div>
  <div class="tabs">${[['all','Все'],['active','В ремонте'],['sold','Проданные']].map(t=>`<button class="tab ${S.ofl===t[0]?'on':''}" data-act="ofl" data-f="${t[0]}">${t[1]} · ${cnt[t[0]]}</button>`).join('')}</div>
  <div class="xr fresh"><p class="x-story">${ms.length} ${word(ms.length,'объект','объекта','объектов')}: суммарная прибыль <mark>${sg(tot)} млн ₸</mark>. Нажмите на строку — откроется объект.</p>${bus(ms)}</div>`;
}
/* ---------- ОБЪЕКТ ---------- */
function objTop(o,c){
  const m=M({o,c}),d=o.deal||{},est=num(d.repairEst),over=est&&o.status==='active'&&c.total>est;
  let story;
  if(m.kind==='fact')story=`Вложено <mark class="oil">${mm(m.cost)} млн</mark>, продано за <mark>${mm(m.V)} млн</mark>: ${m.mg>=0?'прибыль':'убыток'} <mark class="${m.mg<0?'red':''}">${sg(m.mg)} млн ₸</mark>${m.roi!=null?`, ROI <mark class="oil">${f(m.roi*100,1)}%</mark>`:''}.`;
  else if(m.kind==='plan')story=`Сейчас вложено <mark class="oil">${mm(m.now)} млн</mark>. Если продать за <mark>${mm(m.V)} млн</mark> (ваш план), прибыль составит около <mark class="${m.mg<0?'red':''}">${sg(m.mg)} млн ₸</mark>${m.roi!=null?` (ROI ${f(m.roi*100,1)}%)`:''}. Ремонт в расчёте ${mm(m.c.total>(est||0)?m.c.total:est)} млн.`;
  else story=`Вложено <mark class="oil">${mm(m.now)} млн</mark>. Цена продажи не указана — поле «Ожидаемая цена продажи» во вкладке «Сделка».`;
  let h=`<div class="xr fresh"><section class="x-head" style="grid-template-columns:1fr"><div class="x-say"><p class="x-story">${story}</p><div class="x-stats">${stat(m.cost/1e6,1,'млн',m.kind==='none'?'вложено':m.kind==='plan'?'себестоимость с ремонтом по смете':'себестоимость','oil')}${stat((m.V||0)/1e6,1,'млн',m.kind==='plan'?'продажа (план)':m.V?'продажа':'нет цены')}${m.mg==null?stat(0,1,'млн','прибыль: нет данных','red'):stat(m.mg/1e6,1,'млн',m.kind==='plan'?'прогноз прибыли':'прибыль',m.mg<0?'red':'',1)}</div>${over?`<span class="x-warn">⚠ Расходы ${money(c.total)} выше сметы ${money(est)}</span>`:''}${m.kind==='part'?'<span class="x-warn">⚠ Расходы на ремонт не привязаны — прибыль завышена</span>':''}</div></section>`;
  h+=`<h2>Путь денег</h2><div class="x-panel">${A.waterfall(o,c)}</div>`;
  if(c.total)h+=`<h2>На что ушли деньги · ${mm(c.total)} млн</h2><div class="x-panel">${tiles(c.byG,k=>`data-act="itemgo" data-id="${esc(o.id)}" data-g="${esc(k)}" data-s=""`)}</div>`;
  return h+`</div>`;
}
/* ---------- вставки в остальные вкладки ---------- */
function pre(tab){
  if(tab==='exp'){
    const E=S.exp,all=A.allObjects();let objs=all.filter(o=>E.personal||o.status!=='personal');if(E.scope!=='all')objs=objs.filter(o=>o.id===E.scope);
    const map={};let cnt=0;objs.forEach(o=>o.items.forEach(i=>{if(!i.x){map[i.g]=(map[i.g]||0)+i.a;cnt++}}));const tot=sum(Object.values(map),x=>x);if(!tot)return '';
    const top=Object.keys(map).sort((a,b)=>map[b]-map[a])[0];
    return `<div class="xr fresh"><p class="x-story">Потрачено <mark class="oil">${mm(tot)} млн ₸</mark> на <mark>${cnt} ${word(cnt,'позицию','позиции','позиций')}</mark>. Больше всего — <mark>${esc(top)}</mark> (${Math.round(map[top]/tot*100)}%).</p><div class="x-panel">${tiles(map,k=>`data-act="expgo" data-id="${esc(E.scope)}" data-b="g" data-k="${esc(k)}"`)}</div></div>`;
  }
  if(tab==='ana'){
    const ms=list().filter(m=>m.kind==='fact'&&m.o.status==='sold'&&!m.c.partial),pts=ms.filter(m=>m.c.months&&m.roi!=null);if(!ms.length)return '';
    const best=ms.reduce((a,b)=>b.roi>a.roi?b:a),worst=ms.reduce((a,b)=>b.roi<a.roi?b:a),mx=Math.max(...pts.map(m=>m.c.months),1),my=Math.max(...pts.map(m=>m.roi),.01),mc=Math.max(...pts.map(m=>m.cost),1);
    return `<div class="xr fresh"><p class="x-story">Лучшая сделка по ROI — <mark>${esc(best.o.name)}</mark> (${f(best.roi*100,0)}%), слабая — <mark class="red">${esc(worst.o.name)}</mark> (${f(worst.roi*100,0)}%). Пузырь: чем выше — тем больший ROI, правее — тем дольше сделка, крупнее — больше вложено.</p>
    <div class="x-panel"><div class="x-bub">${pts.map((m,i)=>{const sz=Math.round(34+30*Math.sqrt(m.cost/mc));return `<button class="x-b" data-act="open" data-id="${esc(m.o.id)}" style="left:${6+88*m.c.months/mx}%;bottom:${6+82*m.roi/my}%;width:${sz}px;height:${sz}px;--c:${m.mg<0?'#ff6b63':'#2fd3c0'};--i:${i}" title="${esc(m.o.name)}: ${sg(m.mg)} млн, ROI ${f(m.roi*100,0)}%, ${f(m.c.months,1)} мес."><b>${Math.round(m.roi*100)}%</b><span>${esc(short(m.o.name))}</span></button>`}).join('')}<em class="ax">срок сделки, мес. →</em><em class="ay">ROI →</em></div>${ms.length>pts.length?`<div class="hint">У ${ms.length-pts.length} ${word(ms.length-pts.length,'сделки','сделок','сделок')} нет дат — на графике не показаны.</div>`:''}</div></div>`;
  }
  if(tab==='tax'){
    const rows=A.rowsFlip().filter(r=>r.o.status==='sold'&&r.o.deal.sellDate),y=S.tax.y,ys=[...new Set(rows.map(r=>r.o.deal.sellDate.slice(0,4)))];
    const use=y==='all'?ys:[y],acc=sum(use,yy=>sum(rows.filter(r=>r.o.deal.sellDate.slice(0,4)===yy),r=>r.c.tax||0)),paid=sum(use,yy=>A.taxPaid(yy));
    return `<div class="xr fresh"><p class="x-story">${y==='all'?'За всё время':'За '+y+' год'} начислено <mark class="oil">${mm(acc)} млн ₸</mark>, уплачено <mark>${mm(paid)} млн</mark>, ${acc-paid>0?'осталось заплатить':'переплата'} <mark class="${acc-paid>0?'red':''}">${mm(Math.abs(acc-paid))} млн</mark>.</p></div>`;
  }
  if(tab==='mat'){
    const its=[];A.rowsAll().forEach(r=>r.o.items.forEach(i=>{if(!i.x&&i.y==='material')its.push(i)}));const names=new Set(its.map(i=>(i.t||i.n).toLowerCase()));
    return `<div class="xr fresh"><p class="x-story">В истории <mark>${its.length}</mark> закупок материалов, <mark class="oil">${names.size}</mark> разных наименований. Найдите материал — увидите, за сколько брали раньше.</p></div>`;
  }
  return '';
}
/* ---------- вход/выход ---------- */
function after(tab){
  scenes=[];
  const xr=document.querySelector('#app .xr');
  if(tab!=='home'&&!(tab==='objects')&&tab!=='obj'){const p=pre(tab);if(p){const top=document.querySelector('#app .top');if(top)top.insertAdjacentHTML('afterend',p)}}
  if(tab==='obj'){/* objTop уже во HTML */}
  cityScene();starScene();busScene();counts();run();background();
  document.querySelectorAll('[data-xm]').forEach(b=>b.onclick=e=>{e.stopPropagation();U.x3=b.dataset.xm;try{localStorage.setItem('fl.x3',U.x3)}catch(_){}A.render(true)});
  setTimeout(()=>document.querySelectorAll('.xr.fresh').forEach(x=>x.classList.remove('fresh')),1500);
}
addEventListener('resize',()=>{if(H.dataset.ui==='live')background()});
window.FLL={home,objects,objTop,after,off:bgOff,bg:background};
})();
