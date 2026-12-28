// Ежедневная сводка расходов в WhatsApp (Green API).
// node tools/digest.js [--dry] [--date=YYYY-MM-DD]   (дата отчёта; по умолчанию — вчера по времени Актау)
// Секреты (переменные окружения): FLIP_PIN, GREEN_ID, GREEN_TOKEN, WA_TO ("77716792267,77016515653"), необязательно GREEN_API_URL
const cp=require('child_process'),path=require('path');
const dry=process.argv.includes('--dry');
const dArg=(process.argv.find(a=>a.startsWith('--date='))||'').slice(7)||process.env.DIGEST_DATE||'';
const PIN=process.env.FLIP_PIN;if(!PIN){console.error('Нет FLIP_PIN');process.exit(1)}
const data=JSON.parse(cp.execFileSync('node',[path.join(__dirname,'enc.js'),'dec',path.join(__dirname,'..','data.enc.js'),PIN],{maxBuffer:1<<28}).toString());
const tz=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Aqtau'}).format(new Date());
const dt=new Date(tz+'T00:00:00Z');dt.setUTCDate(dt.getUTCDate()-1);
const day=/^\d{4}-\d{2}-\d{2}$/.test(dArg)?dArg:dt.toISOString().slice(0,10);
const money=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' ₸';
const mln=n=>(n/1e6).toFixed(2).replace('.',',')+' млн';
const WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const MN=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const D0=new Date(day+'T00:00:00Z');
const longDate=WD[D0.getUTCDay()]+', '+D0.getUTCDate()+' '+MN[D0.getUTCMonth()]+' '+D0.getUTCFullYear();
const iso=k=>{const x=new Date(D0);x.setUTCDate(x.getUTCDate()-k);return x.toISOString().slice(0,10)};
const last7=[6,5,4,3,2,1,0].map(iso);
const bar=(p,n=10)=>{const f=Math.max(0,Math.min(n,Math.round(p*n)));return '▰'.repeat(f)+'▱'.repeat(n-f)};
const spark=a=>{const m=Math.max(...a,1);return a.map(v=>'▁▂▃▄▅▆▇█'[v?Math.max(1,Math.min(7,Math.round(v/m*7))):0]).join('')};
const SEP='━━━━━━━━━━━━━━━';
const act=data.objects.filter(o=>o.status==='active').sort((a,b)=>(b.ord||0)-(a.ord||0));
const gsum=(arr)=>{const m={};arr.forEach(i=>m[i.g]=(m[i.g]||0)+i.a);return Object.entries(m).sort((a,b)=>b[1]-a[1])};
let dayTot=0,dayCnt=0,objsToday=0,wkTot=0,spent=0,estT=0,paidT=0,contT=0;const daily=last7.map(()=>0),movs=[],port=[],wkItems=[];
for(const o of act){
  const it=o.items||[],di=it.filter(i=>i.d===day),ds=di.reduce((s,i)=>s+i.a,0);
  dayTot+=ds;dayCnt+=di.length;if(di.length)objsToday++;
  const w=it.filter(i=>last7.includes(i.d));w.forEach(i=>{daily[last7.indexOf(i.d)]+=i.a;wkItems.push(i)});const ws=w.reduce((s,i)=>s+i.a,0);wkTot+=ws;
  if(di.length){const g=gsum(di).slice(0,3),big=di.slice().sort((a,b)=>b.a-a.a)[0];
    movs.push('*'+o.name+'* — '+money(ds)+' · '+di.length+' поз.');
    g.forEach(([n,v])=>movs.push('   ▫️ '+n+' · '+money(v)));
    movs.push('   ▸ _крупнее всего:_ '+(big.n.length>34?big.n.slice(0,33)+'…':big.n)+' — '+money(big.a));movs.push('')}
  const sum=it.reduce((s,i)=>s+i.a,0),est=(o.deal||{}).repairEst||0;spent+=sum;estT+=est;
  const c0=(o.contracts&&o.contracts[0])||null,csum=c0?c0.sum:(o.contract||0),subs=c0?c0.subs:['Ремонтная бригада','Под ключ'];
  const paid=csum?it.filter(i=>subs.includes(i.s)).reduce((s,i)=>s+i.a,0):0;paidT+=paid;contT+=csum;
  const dn=o.start?Math.max(1,Math.round((D0-new Date(o.start+'T00:00:00Z'))/864e5)+1):null,pc=est?sum/est:0;
  const L=['🏠 *'+o.name+'*'+(dn?' · день '+dn:''),
   bar(pc)+' *'+Math.round(pc*100)+'%*'+(pc>1?' 🔴':''),
   'Потрачено '+mln(sum)+(est?' из '+mln(est)+' · остаток '+mln(Math.max(0,est-sum)):'')];
  if(csum)L.push('Бригада: '+bar(paid/csum)+' '+mln(paid)+' из '+mln(csum)+(paid>=csum?' ✅':' · к выплате '+mln(csum-paid)));
  const tail=[];if(o.area)tail.push(money(sum/o.area)+'/м²');tail.push('7 дн.: '+money(ws));L.push(tail.join(' · '));
  port.push(L.join('\n'));
}
const wk=[];
if(new Date(tz+'T00:00:00Z').getUTCDay()===1&&!dArg){const g=gsum(wkItems).slice(0,5);wk.push('*📅 ИТОГИ НЕДЕЛИ*','За 7 дней: *'+money(wkTot)+'* (≈'+money(wkTot/7)+'/день)','Топ статей:');g.forEach(([n,v],k)=>wk.push((k+1)+'. '+n+' — '+money(v)+' ('+Math.round(v/wkTot*100)+'%)'));wk.push('',SEP)}
const msg=['*📊 FLIP LEDGER*','_Ежедневный отчёт · '+longDate+'_',SEP,'',
 '*💰 РАСХОДЫ ЗА ДЕНЬ*','*'+money(dayTot)+'*'+(dayCnt?' · '+objsToday+' '+(objsToday===1?'объект':'объекта')+' · '+dayCnt+' поз.':' · расходов не было'),
 '7 дней: '+money(wkTot)+' (≈'+money(wkTot/7)+'/день)','Динамика: '+spark(daily),'',SEP,'',
 ...(movs.length?['*🧾 ДВИЖЕНИЕ ПО ОБЪЕКТАМ*','',...movs,SEP,'']:[]),
 ...(wk.length?[...wk,'']:[]),
 '*📈 ПОРТФЕЛЬ РЕМОНТОВ*','',port.join('\n\n'),'',SEP,'',
 '*Σ ВСЕГО В РАБОТЕ*','Потрачено *'+mln(spent)+'* из сметы '+mln(estT)+' ('+Math.round(spent/(estT||1)*100)+'%)',
 'Остаток бюджета: '+mln(Math.max(0,estT-spent)),'Бригады: выплачено '+mln(paidT)+' из '+mln(contT)+' · к выплате '+mln(contT-paidT),'',
 '_Данные: журнал расходов Flip Ledger_'].join('\n');
console.log(msg);
if(dry)process.exit(0);
const {GREEN_ID:id,GREEN_TOKEN:tok,WA_TO:to}=process.env;
if(!id||!tok||!to){console.error('Нет GREEN_ID / GREEN_TOKEN / WA_TO');process.exit(1)}
const base=process.env.GREEN_API_URL||('https://'+id.slice(0,4)+'.api.green-api.com');
(async()=>{let bad=0;
 for(let n of to.split(/[\s,;]+/).filter(Boolean)){n=n.replace(/\D/g,'');if(n.length===11&&n[0]==='8')n='7'+n.slice(1);
  const r=await fetch(base+'/waInstance'+id+'/sendMessage/'+tok,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({chatId:n+'@c.us',message:msg})});
  const t=await r.text();console.log('→ '+n.slice(0,4)+'***'+n.slice(-2)+': '+r.status+' '+t.slice(0,120));if(!r.ok)bad++;
  await new Promise(z=>setTimeout(z,3000))}
 process.exit(bad?1:0)})();
