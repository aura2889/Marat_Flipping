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
const sh=n=>n>=1e6?mln(n):(Math.round(n/1000)+' тыс ₸');
const WD=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
const MN=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
const D0=new Date(day+'T00:00:00Z');
const dm=s=>s.slice(8,10)+'.'+s.slice(5,7);
const T0=new Date(D0);T0.setUTCDate(T0.getUTCDate()+1);
const hdr=WD[T0.getUTCDay()]+', '+T0.getUTCDate()+' '+MN[T0.getUTCMonth()]+' '+T0.getUTCFullYear();
const bar=(p,n=10)=>{const f=Math.max(0,Math.min(n,Math.round(p*n)));return '▰'.repeat(f)+'▱'.repeat(n-f)};
const SEP='━━━━━━━━━━━━━━━';
const act=data.objects.filter(o=>o.status==='active').sort((a,b)=>(b.ord||0)-(a.ord||0));
const sumBy=(arr,f)=>arr.filter(f).reduce((s,i)=>s+i.a,0);
let spent=0,estT=0,paidT=0,contT=0;const head=[],yd=[],blocks=[];
for(const o of act){
  const it=o.items||[],sum=it.reduce((s,i)=>s+i.a,0),est=(o.deal||{}).repairEst||0;spent+=sum;estT+=est;
  head.push('• '+o.name+' — '+mln(sum));
  const m={};it.filter(i=>i.d===day).forEach(i=>m[i.g]=(m[i.g]||0)+i.a);
  Object.entries(m).forEach(([g,v])=>yd.push([o.name,g,v]));
  const c0=(o.contracts&&o.contracts[0])||null,csum=c0?c0.sum:(o.contract||0),subs=c0?c0.subs:['Ремонтная бригада','Под ключ'];
  const paid=csum?sumBy(it,i=>subs.includes(i.s)):0;paidT+=paid;contT+=csum;
  const dn=o.start?Math.max(1,Math.round((D0-new Date(o.start+'T00:00:00Z'))/864e5)+2):null,pc=est?sum/est:0;
  const work=sumBy(it,i=>i.y==='work'),rest=sum-work;
  const L=['*🏠 '+o.name+'*'+(dn?' · день '+dn:''),'Всего: *'+mln(sum)+'*'+(est?' из сметы '+mln(est)+' ('+Math.round(pc*100)+'%)'+(pc>1?' 🔴':''):'')];
  if(est)L.push(bar(pc));
  L.push('• Работа: '+mln(work),'• Материалы и прочее: '+mln(rest),'_Отдельно по категориям:_');
  const cat=[['Встроенная мебель',sumBy(it,i=>i.g==='Встроенная мебель')],['Мебель и техника',sumBy(it,i=>i.g==='Мебель и техника')],['Шторы и ковры',sumBy(it,i=>i.g==='Шторы'||i.g==='Ковры')]];
  cat.forEach(([n,v])=>{if(v>0)L.push('• '+n+': '+sh(v))});
  if(csum)L.push('• Бригада: '+mln(paid)+' из '+mln(csum)+(paid>=csum?' ✅':' · к выплате '+mln(csum-paid)));
  blocks.push(L.join('\n'));
}
yd.sort((a,b)=>b[2]-a[2]);const dayTot=yd.reduce((s,x)=>s+x[2],0);
let ylines=yd.slice(0,5).map(x=>'• '+x[0]+' · '+x[1]+': '+money(x[2]));
if(yd.length>5){const r=yd.slice(4);ylines=yd.slice(0,4).map(x=>'• '+x[0]+' · '+x[1]+': '+money(x[2]));ylines.push('• Прочее ('+r.length+' статей): '+money(r.reduce((s,x)=>s+x[2],0)))}
const msg=['*📊 ОТЧЁТ ПО ОБЪЕКТАМ*','_'+hdr+'_',SEP,'',
 '*💼 Всего потрачено на ремонты: '+mln(spent)+'*',...head,'',SEP,'',
 '*🧾 Расходы за вчера ('+dm(day)+'): '+(dayTot?money(dayTot):'не было')+'*',...ylines,'',SEP,'',
 blocks.join('\n\n'),'',SEP,'_Flip Ledger_'].join('\n').replace(/\n\n\n+/g,'\n\n');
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
