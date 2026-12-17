import React, {useState} from 'react';
import {dayOf, findEntries} from './oiJournal.mjs';

const key='bodmod.drinks.v1';
type Entry={id:string,localDay:string,date:string,title:string,text:string,units:number|null,messages:never[],cost?:number,sleep?:number,mood?:number,weight?:number};
const field='mt-1 block w-full min-w-0 rounded-xl border border-slate-600 bg-slate-900 p-3 text-base text-white';
const btn='rounded-xl border border-slate-600 px-4 py-3 font-bold hover:border-indigo-300';
const fmt=(v:number)=>Number(v.toFixed(2));
function read(){
 const rows=JSON.parse(localStorage.getItem(key)||'[]');
 if(!Array.isArray(rows)||!rows.every(r=>typeof r?.text==='string'&&typeof r.localDay==='string'&&(r.units===null||Number.isFinite(r.units))))throw Error();
 return rows as Entry[];
}
export function Drinks({demo}:{demo:boolean}){
 const [initial]=useState(()=>{try{return demo?[]:read()}catch{return null}});
 const [rows,setRows]=useState<Entry[]>(initial||[]);
 const [day,setDay]=useState(dayOf(new Date()));
 const [kind,setKind]=useState('Drink');
 const [label,setLabel]=useState(''),[qty,setQty]=useState('1'),[ml,setMl]=useState(''),[abv,setAbv]=useState('');
 const [note,setNote]=useState(''),[search,setSearch]=useState(''),[status,setStatus]=useState('');
 const [cost,setCost]=useState(''),[sleep,setSleep]=useState(''),[mood,setMood]=useState(''),[weight,setWeight]=useState('');
 const [revision,bump]=useState(0);
 const [page,setPage]=useState('Log');
 const health=!demo && location.protocol==='file:' && document.getElementById('private-health')?.textContent;
 const [edit,setEdit]=useState('');
 const today=dayOf(new Date()),start=new Date(today+'T12:00');
 start.setDate(start.getDate()-6);
 const week=rows.filter(x=>x.localDay>=dayOf(start)&&x.localDay<=today);
 const logged=week.filter(x=>x.units!==null);
 const sum=(rs:Entry[])=>fmt(rs.reduce((total,r)=>total+(r.units||0),0));
 const daily=rows.filter(x=>x.localDay===day&&x.units!==null);
 const drink=kind==='Drink',calc=drink&&!label;
 const units=drink?Number(qty)*(calc?Number(ml)*Number(abv)*0.000789:Number(label)):kind==='Alcohol-free'?0:null;
 function persist(next:Entry[]){
   if(!demo)try{
     if(!initial||JSON.stringify(read())!==JSON.stringify(rows)){setStatus('Storage changed or unreadable. Reopen before saving.');return false}
     localStorage.setItem(key,JSON.stringify(next))
   }catch{setStatus('Could not save on this device. Keep this page open.');return false}
   setRows(next);bump(x=>x+1);return true
 }
 function clear(){setCost('');setSleep('');setMood('');setWeight('');setEdit('');setLabel('');setQty('1');setMl('');setAbv('');setNote('');setKind('Drink')}
 function save(e:React.FormEvent){
   e.preventDefault();
   if(units===null&&!note.trim()&&!weight&&!sleep&&!mood){setStatus('Write a reflection or add sleep, mood or weight.');return}
   if(drink&&(!units||!Number.isFinite(units)||units<0)){setStatus('Check the amount.');return}
   const other=rows.filter(r=>r.id!==edit);
   if(units!==null&&other.some(r=>r.localDay===day&&r.units!==null&&(units===0||r.units===0))){
     setStatus('This date already has a drink or an alcohol-free record. Review that entry first.');return
   }
   const entry:Entry={id:edit||crypto.randomUUID(),date:day+'T'+new Date().toTimeString().slice(0,8),localDay:day,
     title:drink?fmt(units!)+' Australian standard drinks':kind,text:note.trim(),units,messages:[],...(drink&&cost?{cost:+cost}:{}),...(sleep?{sleep:+sleep}:{}),...(mood?{mood:+mood}:{}),...(weight?{weight:+weight}:{})};
   if(persist([...other,entry])){clear();setSearch('');setStatus(demo?'Preview only. Nothing saved.':'Saved here for '+day)}
 }
 function exportNotes(){
   const entries=rows.filter(r=>r.text).map(({id,title,date,localDay,text,messages})=>({id,title,date,localDay,text,messages,journal:'BODMOD',tags:['BODMOD']}));
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'oime-v1',entries})],{type:'application/json'}));
   a.download='OI-ME-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 return <div className="mx-auto max-w-2xl space-y-5 rounded-3xl bg-slate-950 p-4 text-white sm:p-7">
 <div className="text-xs font-bold tracking-widest text-indigo-300">BODMOD / OI ME</div>
 <h1 className="text-3xl font-black">My check-in</h1>
 <nav className="flex flex-wrap gap-2">{['Log','History','Patterns',...(!demo?['Health']:[])].map(x=><button key={x} className={btn+(page===x?' bg-indigo-600':'')} aria-pressed={page===x} onClick={()=>setPage(x)}>{x}</button>)}</nav>
 {!demo&&<div hidden={page!=='Health'}><iframe key={revision} title="Private health dashboard" className="w-full rounded-xl bg-white" style={{height:'75vh'}} src={health?undefined:'/health.html'} srcDoc={health||undefined}/></div>}
 <div hidden={page==='Health'} className="space-y-4">
 <p className="text-sm text-slate-300">{demo?'Demo only. Use fictional details. Entries disappear on leaving.':'This browser only. Entries are unencrypted and visible to others using this browser. Clearing site data removes them.'}</p>
 <div className="grid grid-cols-2 gap-3">
 <div className="rounded-2xl bg-indigo-600 p-4"><div>{day===today?'Today':day}</div><strong className="text-3xl">{daily.length?sum(daily):'—'}</strong><div>standard drinks</div></div>
 <div className="rounded-2xl bg-slate-800 p-4">Last 7 days<div className="text-3xl font-bold">{logged.length?sum(logged):'—'}</div>{new Set(logged.map(r=>r.localDay)).size} of 7 days logged</div></div>
 {page==='Patterns'&&<div className="space-y-4">
 <h2 className="text-xl font-bold">Seven days at a glance</h2>
 <p>{week.some(r=>r.cost!=null)?'A$'+week.reduce((a,r)=>a+(r.cost??0),0).toFixed(2)+' recorded spend':'No costs entered'} · {logged.filter(r=>r.units===0).length} alcohol-free days logged</p>
 {Array.from({length:7},(_,i)=>{
 const d=new Date(start);d.setDate(d.getDate()+i);
 const group=week.filter(r=>r.localDay===dayOf(d)).sort((a,b)=>b.date.localeCompare(a.date));
 const value=(k:'sleep'|'mood'|'weight')=>group.find(r=>r[k]!=null)?.[k]??'—';
 return <div key={i} className="rounded-xl bg-slate-800 p-3"><div className="flex flex-wrap justify-between gap-2"><b>{d.toLocaleDateString('en-AU',{weekday:'short',day:'numeric',month:'short'})}</b><span>{group.some(r=>r.units!==null)?sum(group)+' std drinks':'No drink log'}</span></div>
 <div className="mt-2 h-2 rounded bg-slate-700"><div className="h-full rounded bg-indigo-400" style={{width:100*sum(group)/Math.max(1,sum(week))+'%'}}/></div>
 <p className="mt-2 text-sm">Sleep {value('sleep')} h · Mood {value('mood')}/10 · {value('weight')} kg</p></div>
 })}
 <p className="text-sm">Bars show each day’s share of the recorded week. Daily measures use the latest entry for that date. Blanks mean unknown. These are observations, not evidence of cause.</p></div>}
 <div hidden={page!=='Log'}>
 <form id="drinks-top" onSubmit={save} className="space-y-4">
 <div className="flex flex-wrap gap-2">{['Drink','Alcohol-free','Journal'].map(k=><button type="button" className={btn+(kind===k?' bg-indigo-600':'')} key={k} aria-pressed={kind===k} onClick={()=>{setKind(k);setStatus('')}}>{k}</button>)}</div>
 <label className="block">Date<input className={field} type="date" value={day} required max={today} onChange={e=>setDay(e.target.value)}/></label>
 {drink&&<>
 <label className="block">Standard drinks per serve from label<input className={field} type="number" min="0.000001" step="any" placeholder="Enter label value or calculate below" value={label} onChange={e=>setLabel(e.target.value)}/></label>
 {calc&&<div className="grid grid-cols-2 gap-3"><label>Volume (mL)<input className={field} type="number" step="any" required min="1" value={ml} onChange={e=>setMl(e.target.value)}/></label><label>Alcohol (% ABV)<input className={field} type="number" required min="0.01" max="100" step="any" value={abv} onChange={e=>setAbv(e.target.value)}/></label></div>}
 <label className="block">Serves consumed<input className={field} type="number" required min="0.01" step="any" value={qty} onChange={e=>setQty(e.target.value)}/></label>
 <p aria-live="polite">{units&&units>0?(calc?'Estimated ':'')+fmt(units)+' standard drinks':'One Australian standard drink contains 10 g of alcohol.'}</p></>}
 <label className="block">OI ME journal {kind==='Journal'?'':'· optional'}<textarea rows={3} className={field} placeholder="What was happening? What helped? What do I need next?" value={note} onChange={e=>setNote(e.target.value)}/></label>
 <details className="rounded-xl bg-slate-800 p-3"><summary className="cursor-pointer font-bold">Add cost, sleep, mood or weight</summary>
 {drink&&<label className="block">Total paid for these drinks (A$)<input className={field} type="number" min="0" step=".01" value={cost} onChange={e=>setCost(e.target.value)}/></label>}
 <label className="block">Sleep last night (hours)<input className={field} type="number" min="0" max="24" step="any" value={sleep} onChange={e=>setSleep(e.target.value)}/></label>
 <label className="block">Mood (1 low to 10 great)<input className={field} type="number" min="1" max="10" value={mood} onChange={e=>setMood(e.target.value)}/></label>
 <label className="block">Weight (kg)<input className={field} type="number" min="1" max="700" step="any" value={weight} onChange={e=>setWeight(e.target.value)}/></label>
 </details>
 <button disabled={!initial} className="w-full rounded-xl bg-indigo-600 p-4 font-bold">{edit?'Update entry':demo?'Preview entry':'Save entry'}</button>
 {edit&&<button type="button" className={btn} onClick={clear}>Cancel edit</button>}
 <div role="status">{initial?status:'Storage unavailable. Saving disabled to protect existing entries.'}</div></form>
 </div><div hidden={page!=='History'} className="space-y-4">
 <h2 className="text-xl font-bold">History</h2>
 <input aria-label="Search journal" placeholder="Search your reflections" className={field} value={search} onChange={e=>setSearch(e.target.value)}/>
 {!rows.length&&<p>No entries yet. Missing days are left blank.</p>}
 {findEntries(rows,{query:search}).map((r:Entry)=><article className="space-y-2 rounded-xl bg-slate-800 p-4" key={r.id}>
 <div>{r.localDay} · {r.title}</div><small>{[r.cost!=null&&'A$'+r.cost.toFixed(2),r.sleep!=null&&r.sleep+' h sleep',r.mood!=null&&'Mood '+r.mood+'/10',r.weight!=null&&r.weight+' kg'].filter(Boolean).join(' · ')}</small><p className="whitespace-pre-wrap break-words">{r.text}</p>
 <button className={btn} onClick={()=>{clear();setEdit(r.id);setDay(r.localDay);setNote(r.text);setKind(r.units===null?'Journal':r.units===0?'Alcohol-free':'Drink');if(r.units)setLabel(String(r.units));setCost(String(r.cost??""));setSleep(String(r.sleep??""));setMood(String(r.mood??""));setWeight(String(r.weight??""));setPage('Log');setStatus('Editing entry. Drink totals are shown as one serve.');document.querySelector('#drinks-top')?.scrollIntoView()}}>Edit</button>{' '}
 <button className={btn} onClick={()=>{if(confirm('Delete this entry?')&&persist(rows.filter(x=>x.id!==r.id))){if(edit===r.id)clear();setStatus('Deleted');setPage('Log')}}}>Delete</button></article>)}
 {!demo&&<details><summary className="cursor-pointer py-3">Back up or restore the drinks log</summary>
 <p>This unencrypted file includes all journal notes and check-in values. Keep it private. Health has a separate backup.</p>
 <button className={btn} onClick={()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'bodmod-drinks-1',rows})],{type:'application/json'}));a.download='Drinks-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}}>Download backup</button>
 <label className="block">Restore backup<input className={field} type="file" accept=".json" onChange={async e=>{
 const file=e.target.files?.[0];e.target.value='';if(!file)return;
 try{
 const x=JSON.parse(await file.text());
 if(x.format!=='bodmod-drinks-1'||!Array.isArray(x.rows)||!x.rows.every((r:Entry)=>typeof r.id==='string'&&typeof r.title==='string'&&typeof r.text==='string'&&typeof r.date==='string'&&Number.isFinite(Date.parse(r.date))&&typeof r.localDay==='string'&&dayOf(r.localDay+'T12:00')===r.localDay&&r.localDay<=today&&Array.isArray(r.messages)&&!r.messages.length&&(r.units===null||Number.isFinite(r.units)&&r.units>=0)&&[r.cost,r.weight,r.sleep,r.mood].every(n=>n===undefined||Number.isFinite(n)&&n>=0)))throw Error();
 if(confirm('Replace all current drinks and reflections with this backup?')){if(persist(x.rows)){clear();setStatus('Restored.')}setPage('Log')}
 }catch{alert('Invalid drinks backup. Existing entries were kept.')}
 }}/></label></details>}
 {!demo&&<details><summary className="cursor-pointer p-2">Take my reflections to OI ME</summary><p>Downloads all written entries, including any drink totals in their titles, as an unencrypted file. In OI ME choose Journal → Import journal entries. No automatic sync.</p><button className={btn} disabled={!rows.some(r=>r.text)} onClick={exportNotes}>Export reflections</button></details>}
 </div></div><p className="text-sm text-slate-300">If you drink heavily or have withdrawal symptoms, seek medical advice before stopping suddenly. NSW ADIS 1800 250 015.</p>
 <div className="flex flex-wrap gap-4 underline"><a href="https://www.health.gov.au/topics/alcohol/about-alcohol/standard-drinks-guide" target="_blank" rel="noreferrer">Australian guide</a><a href="https://perchant.netlify.app" target="_blank" rel="noreferrer">Open PERCHANT</a></div>
 </div>
}
