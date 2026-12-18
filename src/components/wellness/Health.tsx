import React,{useState,useRef,useEffect} from 'react';
import {Activity,ArrowRight,Upload,Plus,Check,Download,Printer,HeartPulse,Scale,BookOpen} from 'lucide-react';
import {Card} from '../ui/card';
import {useGame} from '../context/GameContext';
import {Drinks} from './Drinks';
import {dayOf} from './oiJournal.mjs';
const metrics=[["GGT", "U/L"], ["Ferritin", "\u00b5g/L"], ["ALT", "U/L"], ["AST", "U/L"], ["Iron saturation", "%"], ["LDL", "mmol/L"], ["Total cholesterol", "mmol/L"], ["Fasting glucose", "mmol/L"], ["HbA1c", "%"], ["PSA", "\u00b5g/L"], ["Creatinine", "\u00b5mol/L"], ["Bilirubin", "\u00b5mol/L"], ["Triglycerides", "mmol/L"], ["Weight", "kg"], ["Waist", "cm"], ["Sleep", "hours"], ["Tension after work", "/ 10"]];
const tasks=[[10,'Book a GP review if the results still need follow-up.'],[10,'Agree on a safe plan to stop drinking with your GP.'],[8,'Review ultrasound and repeat liver and iron tests. Ask about HFE testing and FibroScan.'],[6,'Review blood pressure, five-year heart risk and fasting glucose.'],[4,'Review ADHD medicine timing and after-work tension with your prescriber.']] as const;
type Log=[number,string,number];
type HealthData={logs:Log[],done:number[],height?:number,summary?:number[],month?:string,limits?:(number|null)[]};
const key='bodmod.health.v1';
const groups=['Kidneys & salts','Blood count','Clotting','Lipids','Liver','Glucose','Iron'];
const totals=[8,14,5,6,8,2,4];
const empty:HealthData={logs:[],done:[]};
const today=()=>dayOf(new Date());
const label=(d:string)=>new Date(d+'T12:00').toLocaleDateString('en-AU',{day:'numeric',month:'short',year:'numeric'});
const maximum=(i:number)=>i===13?700:i===15?24:i===16?10:100000;
const dateOK=(d:string)=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&dayOf(d+'T12:00')===d&&d<=today();
function valid(x:HealthData){
 return x&&Array.isArray(x.logs)&&Array.isArray(x.done)&&x.done.every(i=>Number.isInteger(i)&&tasks[i])&&
 x.logs.every(r=>Array.isArray(r)&&r.length===3&&Number.isInteger(r[0])&&metrics[r[0]]&&dateOK(r[1])&&Number.isFinite(r[2])&&r[2]>=(r[0]===13?1:0)&&r[2]<=maximum(r[0]))&&
 (x.height==null||Number.isFinite(x.height)&&x.height>0&&x.height<=300)&&
 (x.limits==null||Array.isArray(x.limits)&&x.limits.every(v=>v===null||Number.isFinite(v)&&v>0))&&
 (x.summary==null||Array.isArray(x.summary)&&x.summary.length===7&&x.summary.every((v,i)=>Number.isInteger(v)&&v>=0&&v<=totals[i])&&typeof x.month==='string'&&/^\d{4}-\d\d$/.test(x.month))
}
function merge(old:HealthData,x:HealthData):HealthData{
 return {height:old.height??x.height,summary:old.summary??x.summary,month:old.month??x.month,
 done:[...new Set([...old.done,...x.done])],logs:[...new Map([...x.logs,...old.logs].map(r=>[r[0]+':'+r[1],r])).values()],
 limits:Array.from({length:13},(_,i)=>old.limits?.[i]??x.limits?.[i]??null)}
}
function read(){const data=JSON.parse(localStorage.getItem(key)||'null')??empty;if(!valid(data))throw Error();return data as HealthData}
const btn='inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 font-bold border border-slate-200 hover:border-indigo-500';
const primary=btn+' bg-indigo-600 text-white border-transparent hover:bg-indigo-700';
const field='block min-w-0 w-full mt-1 bg-white border border-slate-300 rounded-xl p-3 text-base';
const title='text-xl font-black uppercase italic tracking-tight';
const box='p-5 gap-4 border-slate-200 shadow-sm min-w-0';
const tabs=['Today','Blood','Log','Journal','More'];
export function Health({demo,start=0}:{demo:boolean,start?:number}){
 const {profile,updateProfile}=useGame();
 const [initial]=useState(()=>{try{return read()}catch{return null}});
 const [data,setData]=useState(initial||empty);
 const [page,setPage]=useState(start),[metric,select]=useState(0),[msg,say]=useState(''),[offset,skip]=useState(0);
 const [large,size]=useState(()=>{try{return !demo&&localStorage.getItem(key+'.large')==='true'}catch{return false}});
 const picker=useRef<HTMLInputElement>(null);
 const anchor=useRef<HTMLDivElement>(null);
 const bodyFrame=useRef<HTMLIFrameElement>(null);
 const height=data.height||profile.bodyGoal?.heightCm||0;
 const bmi=(w:number)=>height&&w?(w/(height/100)**2).toFixed(1):'—';
 const [age,setAge]=useState(65);
 function go(n:number,i=metric){say('');setPage(n);select(i);anchor.current?.scrollIntoView({block:'start'})}
 function save(next:HealthData){
  if(!valid(next)){say('Check the date, value and units.');return false}
  if(!demo)try{
    if(!initial||JSON.stringify(read())!==JSON.stringify(data)){say('Health data changed or could not be read. Reload before saving.');return false}
    localStorage.setItem(key,JSON.stringify(next))
  }catch{say('Unable to save. Check browser storage.');return false}
  setData(next);say(demo?'Preview only. No data saved.':'Saved on this device.');return true
 }
 async function importFile(e:React.ChangeEvent<HTMLInputElement>){
  const file=e.target.files?.[0];e.target.value='';if(!file)return;
  try{const x=JSON.parse(await file.text());if(!valid(x))throw Error();
   if(confirm('Import locally and keep existing readings on matching dates?')&&save(merge(data,x))){go(1);say('Health report imported.')}
  }catch{say('Choose a BODMOD health JSON file. No readings changed.')}
 }
 function backup(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));a.download='BODMOD-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 const maps=metrics.map(()=>new Map<string,number>());
 try{for(const r of JSON.parse(localStorage.getItem('bodmod.drinks.v1')||'[]').sort((a:any,b:any)=>a.date.localeCompare(b.date))){
  if(dateOK(r.localDay)){if(Number.isFinite(r.weight)&&r.weight>0)maps[13].set(r.localDay,r.weight);if(Number.isFinite(r.sleep))maps[15].set(r.localDay,r.sleep)}
 }}catch{}
 for(const [i,d,v] of data.logs)maps[i].set(d,v);
 const series=maps.map(m=>[...m].sort(([a],[b])=>a.localeCompare(b)));
 const latest=series.map(a=>a.at(-1));

 function sendBodyReadings(){
  const records=latest.slice(0,13).flatMap((r,index)=>r?[{index,date:r[0],value:r[1],upper:data.limits?.[index]??null}]:[]);
  bodyFrame.current?.contentWindow?.postMessage({type:'bodmod-health-readings',records,demo},window.location.origin);
 }
 useEffect(()=>{if(page===1)sendBodyReadings()},[page,data,demo]);
 const weight=latest[13]?.[1]||profile.bodyGoal?.currentWeightKg||0;
 const open=tasks.map((_,i)=>i).filter(i=>!data.done.includes(i));
 const idx=open[offset%open.length],points=tasks.reduce((n,[v],i)=>n+(data.done.includes(i)?v:0),0);
 const ratios=latest.slice(0,13).map((r,i)=>r&&data.limits?.[i]?r[1]/data.limits[i]!:null);
 const scale=Math.max(1.25,...ratios.map(r=>r||0));
 const history=series[metric],vals=history.map(r=>r[1]),lo=Math.min(...vals),hi=Math.max(...vals);
 function toggle(i:number){save({...data,done:data.done.includes(i)?data.done.filter(j=>i!==j):[...data.done,i]});skip(0)}
 function add(e:React.FormEvent<HTMLFormElement>){
  e.preventDefault();const form=e.currentTarget,f=new FormData(form),d=String(f.get('date')),v=Number(f.get('value'));
  if(maps[metric].has(d)&&!confirm('Use this reading for the selected date?'))return;
  const limits=[...(data.limits||[])];if(metric<13)limits[metric]=Number(f.get('limit'))||null;
  const logs=data.logs.filter(([i,k])=>i!==metric||k!==d);
  if(save({...data,logs:[...logs,[metric,d,v]],limits:Array.from({length:13},(_,i)=>limits[i]??null)}))form.reset()
 }
 return <div ref={anchor} className={'space-y-5 pb-10 '+(large?'health-large':'')}>
 <div className="flex flex-wrap justify-between items-center gap-3">
 <h1 className="flex items-center gap-3 text-3xl font-black tracking-tight uppercase italic"><span className="bg-indigo-600 text-white rounded-xl p-2.5"><HeartPulse/></span>Health</h1>
 <button className={btn} aria-pressed={large} onClick={()=>{size(!large);if(!demo)try{localStorage.setItem(key+'.large',String(!large))}catch{}}}>Aa · {large?'Standard':'Larger'}</button></div>
 <nav aria-label="Health" className="flex flex-wrap rounded-2xl p-1 bg-slate-200 gap-1 print:hidden">{tabs.map((t,i)=><button key={t} className={'grow rounded-xl px-3 py-3 font-bold '+(page===i?'bg-slate-950 text-white':'text-slate-700 hover:bg-white')} aria-pressed={page===i} onClick={()=>go(i)}>{t}</button>)}</nav>
 <p className="text-sm text-slate-600">{demo?'Demo · Showing this browser’s saved details. Changes here are temporary.':'Private device only · Entries are unencrypted in this browser. Clearing site data removes them.'}</p>
 {!demo&&page!==3&&<div className="flex gap-2 flex-wrap print:hidden"><input hidden type="file" accept=".json" aria-label="Health JSON" ref={picker} onChange={importFile}/><button className={page===1&&!data.logs.length?primary:btn} onClick={()=>picker.current?.click()}><Upload size={17}/>Import health JSON</button><button className={btn} onClick={backup}><Download size={17}/>Backup</button>{page===1&&<button className={btn} onClick={()=>window.print()}><Printer size={17}/>Print</button>}</div>}
 {(!initial||msg)&&<p role="status" className="p-3 bg-indigo-100 rounded-xl text-indigo-950">{initial?msg:'Health storage unreadable. Saving disabled to protect your data.'}</p>}
 {page===0&&<>
 {demo&&<Card className={box}><h2 className={title}>{profile.displayName==='Player 1'?'Your local profile':profile.displayName}</h2><p>{profile.bodyGoal.age?profile.bodyGoal.age+' years · ':''}{height||'—'} cm · {weight||'—'} kg · BMI {bmi(weight)}</p><p className="text-sm text-slate-600">Showing data already saved on this device. Other visitors use their own browser data.</p></Card>}
 {!demo&&<details className="bg-white border border-slate-200 rounded-2xl p-4">
 <summary className="cursor-pointer font-bold">{profile.displayName==='Player 1'?'My profile':profile.displayName} · {profile.bodyGoal.age?profile.bodyGoal.age+' years · ':''}Edit profile</summary>
 <form className="grid gap-3 mt-4 sm:grid-cols-2" onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),name=String(f.get('nickname')).trim(),age=Number(f.get('age'));
 if(!name)return say('Enter your preferred name.');
 updateProfile({displayName:name,bodyGoal:{...profile.bodyGoal,age,heightCm:height,currentWeightKg:weight}});
 say('Profile updated in this browser.');e.currentTarget.closest('details')?.removeAttribute('open')
 }}>
 <label>Preferred name<input name="nickname" className={field} required maxLength={60} defaultValue={profile.displayName==='Player 1'?'':profile.displayName}/></label>
 <label>Age in years<input type="number" name="age" className={field} required min={1} max={125} defaultValue={profile.bodyGoal.age||''}/></label>
 <p className="sm:col-span-2">Use current Health measurements for your profile · {height||'—'} cm · {weight||'—'} kg. Goals stay unchanged.</p>
 <button className={primary}>Save profile</button></form></details>}
 <div className="grid gap-4 lg:grid-cols-3">
 <section className="lg:col-span-2 rounded-3xl bg-slate-950 text-white p-6 space-y-4">
 <div className="flex justify-between text-indigo-300 font-black tracking-widest text-xs"><span>LIVER LITTLE</span><span>{points} / 38 PTS</span></div>
 <div className="rounded-full h-2 bg-slate-700"><div className="bg-indigo-400 h-full rounded-full" style={{width:points/38*100+'%'}}/></div>
 <h2 className="text-3xl font-black italic uppercase">{open.length?'Your next move':'Plan complete'}</h2>
 {!!open.length&&<><p className="text-lg">{tasks[idx][1]}</p><div className="flex gap-2 flex-wrap"><button className={primary} onClick={()=>toggle(idx)}><Check size={18}/>Done +{tasks[idx][0]}</button>{open.length>1&&<button className="p-3 font-bold" onClick={()=>skip(offset+1)}>Pick another</button>}</div></>}
 <details><summary className="cursor-pointer text-indigo-200">Review or undo · points track actions only</summary>{tasks.map(([,t],i)=><label className="flex items-start gap-2 py-2" key={t}><input type="checkbox" className="mt-1 size-5 shrink-0" checked={data.done.includes(i)} onChange={()=>toggle(i)}/>{t}</label>)}</details></section>
 <Card className={box}><Scale className="text-indigo-600"/><h2 className={title}>Body</h2><div className="text-3xl font-black">{weight||'—'} kg</div><div className="font-bold text-indigo-700">BMI {bmi(weight)}</div>
 <form key={height} onSubmit={e=>{e.preventDefault();save({...data,height:Number(new FormData(e.currentTarget).get('height'))})}}><label>Height (cm)<input className={field} name="height" type="number" min="1" max="300" step="any" defaultValue={height||''} required/></label><button className="py-2 font-bold text-indigo-700">Save height</button></form>
 <button className={btn} onClick={()=>go(2,13)}>Log weight</button></Card></div>
 <div className="grid gap-4 sm:grid-cols-2">{['Blood results','Drinks & journal'].map((t,i)=><button key={t} onClick={()=>go(i?3:1)} className="bg-white border border-slate-200 rounded-2xl text-left p-5 hover:border-indigo-500">{i?<BookOpen className="text-indigo-600"/>:<Activity className="text-indigo-600"/>}<span className="flex justify-between mt-4 items-center font-black uppercase italic text-lg">{t}<ArrowRight size={20}/></span><span className="text-slate-600">{i?'Log drinks, sleep or a reflection':ratios.filter(x=>x!==null).length+' markers with a comparison'}</span></button>)}</div>
 <p>If you drink heavily or have withdrawal symptoms, get medical advice before stopping suddenly. NSW ADIS 1800 250 015. Call 000 for seizures, hallucinations or severe confusion.</p></>}
 {page===1&&<><Card className={box}><h2 className={title}>Your report in 3D</h2><p>Explore flagged results, related body systems, everyday care and questions for your doctor with Raymond.</p><iframe ref={bodyFrame} onLoad={sendBodyReadings} allow="xr-spatial-tracking; fullscreen" allowFullScreen title="Raymond 3D health report and care guide" src="/body-guide.html?app=bodmod" className="w-full rounded-xl border border-slate-200" style={{height:1150}} sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads"/><a className="underline font-bold" href="/body-guide.html?app=bodmod" target="_blank" rel="noopener noreferrer">Open the guide full screen ↗</a></Card><Card className={box}><h2 className={title}>Blood results</h2><p>Each line marks 100% of your saved upper limit. These percentages compare values with limits. They cannot measure organ function. Lower is not always better.</p>
 {metrics.slice(0,13).map(([name,unit],i)=>{const r=latest[i],ratio=ratios[i];return <button key={name} className="text-left border-t border-slate-200 pt-4 break-inside-avoid" onClick={()=>go(2,i)}>
 <span className="flex justify-between gap-2 font-bold flex-wrap"><span>{name} ↗<span className="block text-sm font-normal text-slate-600">{["Gamma-glutamyl transferase · Liver and bile ducts","Iron-storage protein · Iron stores throughout the body","Alanine aminotransferase · Mainly liver cells","Aspartate aminotransferase · Liver and muscles","Transferrin saturation · Iron transport in the bloodstream","Low-density lipoprotein cholesterol · Blood vessels and cardiovascular risk","Total blood cholesterol · Blood vessels and cardiovascular risk","Blood sugar after fasting · Blood sugar regulation","Glycated haemoglobin · Red blood cells and blood sugar","Prostate-specific antigen · Prostate gland","Muscle waste product · Kidney filtering and muscle metabolism","Pigment from red blood cell breakdown · Liver, bile flow and red blood cells","A type of fat in the blood · Blood fats and cardiovascular risk"][i]}</span></span><span>{r?r[1]+' '+unit:'＋ Add reading'}</span></span>
 {r&&<span className="text-sm text-slate-600">{label(r[0])} · {ratio===null?'Add upper limit':Math.round(ratio*100)+'% of '+data.limits![i]+(ratio>1?' · Above limit':'')}</span>}
 {ratio!==null&&<span className="relative block rounded-full h-2 bg-slate-100 mt-2"><span className={'block h-full rounded-full '+(ratio>1?'bg-orange-500':'bg-indigo-600')} style={{width:ratio/scale*100+'%'}}/><span className="absolute h-4 w-0.5 bg-slate-900 -top-1" style={{left:100/scale+'%'}}/></span>}</button>})}</Card>
 {data.summary&&<Card className={box}><h2 className={title}>In range · {data.month}</h2>{groups.map((name,i)=><div className="flex justify-between" key={name}>{name}<b>{data.summary![i]}/{totals[i]}</b></div>)}<p>Report snapshot. Individual readings do not update these counts.</p></Card>}
 <details className="bg-white border border-slate-200 p-5 rounded-xl print:hidden">
 <summary className="cursor-pointer font-bold">Edit seven-system summary</summary>
 <p className="my-3">Enter the number of tests in range in each group for one report. These counts are not health scores.</p>
 <form className="grid gap-4 sm:grid-cols-2" onSubmit={e=>{
 e.preventDefault();const f=new FormData(e.currentTarget),month=String(f.get('month')),summary=groups.map((_,i)=>Number(f.get('group'+i)));
 if(data.summary&&!confirm('Replace your existing summary? Individual readings are kept.'))return;
 if(save({...data,month,summary})){e.currentTarget.closest('details')?.removeAttribute('open');go(1);say('Summary saved for '+month)}
 }}>
 <label>Report month<input className={field} type="month" name="month" placeholder="YYYY-MM" required max={today().slice(0,7)} defaultValue={data.month}/></label>
 {groups.map((g,i)=><label key={g}>{g} (of {totals[i]})<input type="number" className={field} name={'group'+i} required min={0} max={totals[i]} defaultValue={data.summary?.[i]}/></label>)}
 <button className={primary}>Save summary</button></form></details></>}
 {page===2&&<div className="grid gap-5 lg:grid-cols-2"><Card className={box}><h2 className={title}>Log a reading</h2>{metric<13&&<a className="underline text-indigo-700 font-bold" target="_blank" rel="noopener noreferrer" href={"/body-guide.html?app=bodmod&marker="+["ggt","ferritin","alt","ast","iron-saturation","ldl","total-cholesterol","fasting-glucose","hba1c","psa","creatinine","bilirubin","triglycerides"][metric]}>What does {metrics[metric][0]} mean? View body guide ↗</a>}
 <select aria-label="Marker" className={field} value={metric} onChange={e=>go(2,+e.target.value)}>{metrics.map(([n],i)=><option key={n} value={i}>{n}</option>)}</select>
 <form className="grid gap-4" key={metric} onSubmit={add}>
 <label>Date<input className={field} name="date" type="date" defaultValue={today()} max={today()} required/></label>
 <label>Value ({metrics[metric][1]})<input name="value" inputMode="decimal" type="number" step="any" min={metric===13?1:0} max={maximum(metric)} className={field} required/></label>
 {metric<13&&<label>Lab upper limit (optional)<input type="number" step="any" min=".000001" name="limit" defaultValue={data.limits?.[metric]??''} className={field}/></label>}
 <button className={primary}><Plus size={18}/>Save reading</button></form><small>One reading per date. Health readings override journal entries for the same date.</small></Card>
 <Card className={box}><h2 className={title}>{metrics[metric][0]} history</h2>
 {history.length>1?<><svg viewBox="0 0 320 120" aria-label="Trend from oldest to latest"><polyline fill="none" stroke="#4f46e5" strokeWidth={4} points={vals.map((n,i)=>[10+300*i/(vals.length-1),105-90*(n-lo)/(hi-lo||1)].join(',')).join(' ')}/>{vals.map((n,i)=><circle key={i} fill="#4f46e5" cx={10+300*i/(vals.length-1)} cy={105-90*(n-lo)/(hi-lo||1)} r={5}/>)}</svg><small>Oldest to latest · readings evenly spaced</small></>:<p>Two readings unlock the chart.</p>}
 {history.slice().reverse().map(([d,v])=><div key={d} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">{label(d)}<b>{v} {metrics[metric][1]} {metric===13&&' · BMI '+bmi(v)}</b>{data.logs.some(([i,k])=>i===metric&&k===d)?<button className="text-indigo-700 font-bold" onClick={()=>confirm('Remove this reading?')&&save({...data,logs:data.logs.filter(([i,k])=>i!==metric||k!==d)})}>Remove</button>:'Journal'}</div>)}</Card></div>}
 <div hidden={page!==3}><Drinks demo={demo}/></div>
 {page===4&&<>
 <Card className={box}><h2 className={title}>Life scale</h2><p>Australian men aged 45 had 37.7 years remaining on average under 2022–24 mortality rates. This is a population benchmark, not a prediction.</p><label>Planning age {age} · {age-45} years from 45<input className="block w-full accent-indigo-600 my-4" type="range" min="45" max="100" value={age} onChange={e=>setAge(+e.target.value)}/></label>
 <a href="https://acerfs.com/research/life-expectancy/" target="_blank" rel="noreferrer" className="font-bold text-indigo-700">Life table ↗</a></Card>
 <Card className={box}><h2 className={title}>My apps</h2>{[['PERCHANT','perchant.netlify.app'],['CHECKIT','checkit.esoes.com.au'],['RIPPLE','ripple.esoes.com.au'],['ESO ES','esoes.com.au']].map(([name,url])=><a className={btn} key={name} href={'https://'+url} target="_blank" rel="noreferrer">{name} ↗</a>)}</Card></>}
 </div>
}
