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
const dm=s=>s.slice(8,10)+'.'+s.slice(5,7)+'.'+s.slice(0,4);
const act=data.objects.filter(o=>o.status==='active').sort((a,b)=>(b.ord||0)-(a.ord||0));
let all=0,out=[],tot=[];
for(const o of act){
  const it=o.items||[],di=it.filter(i=>i.d===day),ds=di.reduce((s,i)=>s+i.a,0);all+=ds;
  if(di.length){out.push('*'+o.name+'* — '+money(ds));
    di.slice().sort((a,b)=>b.a-a.a).slice(0,4).forEach(i=>out.push('▫️ '+(i.n.length>36?i.n.slice(0,35)+'…':i.n)+': '+money(i.a)));
    if(di.length>4)out.push('…и ещё '+(di.length-4)+' поз.');out.push('')}
  const sum=it.reduce((s,i)=>s+i.a,0),est=(o.deal||{}).repairEst;
  const c0=(o.contracts&&o.contracts[0])||null,csum=c0?c0.sum:o.contract,subs=c0?c0.subs:['Ремонтная бригада','Под ключ'];
  let l='*'+o.name+'*: '+mln(sum)+(est?' из '+mln(est)+' ('+Math.round(sum/est*100)+'%)':'');
  if(csum){const paid=it.filter(i=>subs.includes(i.s)).reduce((s,i)=>s+i.a,0);l+='\n   бригада: '+mln(paid)+' из '+mln(csum)+(paid>=csum?' ✅':', остаток '+mln(csum-paid))}
  tot.push(l);
}
const msg=['*📊 Flip Ledger · '+dm(day)+'*','Расходы за день: *'+money(all)+'*','',
  ...(out.length?out:['Расходов за этот день нет.','']),'*Ремонт: итого и бригада*',...tot].join('\n');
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
