import React, {useState} from 'react';
import {dayOf, findEntries} from './oiJournal.mjs';

const key='bodmod.drinks.v1';
type Entry={id:string,localDay:string,date:string,title:string,text:string,units:number|null,messages:never[]};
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
   setRows(next);return true
 }
 function clear(){setEdit('');setLabel('');setQty('1');setMl('');setAbv('');setNote('');setKind('Drink')}
 function save(e:React.FormEvent){
   e.preventDefault();
   if(units===null&&!note.trim()){setStatus('Add a reflection first.');return}
   if(drink&&(!units||!Number.isFinite(units)||units<0)){setStatus('Check the amount.');return}
   const other=rows.filter(r=>r.id!==edit);
   if(units!==null&&other.some(r=>r.localDay===day&&r.units!==null&&(units===0||r.units===0))){
     setStatus('This date already has a drink or an alcohol-free record. Review that entry first.');return
   }
   const entry:Entry={id:edit||crypto.randomUUID(),date:day+'T'+new Date().toTimeString().slice(0,8),localDay:day,
     title:drink?fmt(units!)+' Australian standard drinks':kind,text:note.trim(),units,messages:[]};
   if(persist([...other,entry])){clear();setSearch('');setStatus(demo?'Preview only. Nothing saved.':'Saved here for '+day)}
 }
 function exportNotes(){
   const entries=rows.filter(r=>r.text).map(({units,...entry})=>({...entry,journal:'BODMOD',tags:['BODMOD']}));
   const a=document.createElement('a');
   a.href=URL.createObjectURL(new Blob([JSON.stringify({format:'oime-v1',entries})],{type:'application/json'}));
   a.download='OI-ME-'+today+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 }
 return <div className="mx-auto max-w-2xl space-y-5 rounded-3xl bg-slate-950 p-4 text-white sm:p-7">
 <div className="text-xs font-bold tracking-widest text-indigo-300">BODMOD / OI ME</div>
 <h1 className="text-3xl font-black">Drinks & journal</h1>
 <p className="text-sm text-slate-300">{demo?'Demo only. Use fictional details. Entries disappear on leaving.':'This browser only. Entries are unencrypted and visible to others using this browser. Clearing site data removes them.'}</p>
 <div className="grid grid-cols-2 gap-3">
 <div className="rounded-2xl bg-indigo-600 p-4"><div>{day===today?'Today':day}</div><strong className="text-3xl">{daily.length?sum(daily):'—'}</strong><div>standard drinks</div></div>
 <div className="rounded-2xl bg-slate-800 p-4">Last 7 days<div className="text-3xl font-bold">{logged.length?sum(logged):'—'}</div>{new Set(logged.map(r=>r.localDay)).size} of 7 days logged</div></div>
 <form id="drinks-top" onSubmit={save} className="space-y-4">
 <div className="flex flex-wrap gap-2">{['Drink','Alcohol-free','Journal'].map(k=><button type="button" className={btn+(kind===k?' bg-indigo-600':'')} key={k} aria-pressed={kind===k} onClick={()=>{setKind(k);setStatus('')}}>{k}</button>)}</div>
 <label className="block">Date<input className={field} type="date" value={day} required max={today} onChange={e=>setDay(e.target.value)}/></label>
 {drink&&<>
 <label className="block">Standard drinks per serve from label<input className={field} type="number" min="0.001" step="any" placeholder="Enter label value or calculate below" value={label} onChange={e=>setLabel(e.target.value)}/></label>
 {calc&&<div className="grid grid-cols-2 gap-3"><label>Volume (mL)<input className={field} type="number" step="any" required min="1" value={ml} onChange={e=>setMl(e.target.value)}/></label><label>Alcohol (% ABV)<input className={field} type="number" required min="0.01" max="100" step="any" value={abv} onChange={e=>setAbv(e.target.value)}/></label></div>}
 <label className="block">Serves consumed<input className={field} type="number" required min="0.01" step="any" value={qty} onChange={e=>setQty(e.target.value)}/></label>
 <p aria-live="polite">{units&&units>0?(calc?'Estimated ':'')+fmt(units)+' standard drinks':'One Australian standard drink contains 10 g of alcohol.'}</p></>}
 <label className="block">OI ME journal {kind==='Journal'?'':'· optional'}<textarea rows={3} className={field} placeholder="What was happening? What helped? What do I need next?" value={note} onChange={e=>setNote(e.target.value)}/></label>
 <button disabled={!initial} className="w-full rounded-xl bg-indigo-600 p-4 font-bold">{edit?'Update entry':demo?'Preview entry':'Save entry'}</button>
 {edit&&<button type="button" className={btn} onClick={clear}>Cancel edit</button>}
 <div role="status">{initial?status:'Storage unavailable. Saving disabled to protect existing entries.'}</div></form>
 <h2 className="text-xl font-bold">History</h2>
 <input aria-label="Search journal" placeholder="Search your reflections" className={field} value={search} onChange={e=>setSearch(e.target.value)}/>
 {!rows.length&&<p>No entries yet. Missing days are left blank.</p>}
 {findEntries(rows,{query:search}).map((r:Entry)=><article className="space-y-2 rounded-xl bg-slate-800 p-4" key={r.id}>
 <div>{r.localDay} · {r.title}</div><p className="whitespace-pre-wrap break-words">{r.text}</p>
 <button className={btn} onClick={()=>{clear();setEdit(r.id);setDay(r.localDay);setNote(r.text);setKind(r.units===null?'Journal':r.units===0?'Alcohol-free':'Drink');if(r.units)setLabel(String(r.units));setStatus('Editing total as one serve.');document.querySelector('#drinks-top')?.scrollIntoView()}}>Edit</button>{' '}
 <button className={btn} onClick={()=>{if(confirm('Delete this entry?')&&persist(rows.filter(x=>x.id!==r.id))){if(edit===r.id)clear();setStatus('Deleted')}}}>Delete</button></article>)}
 {!demo&&<details><summary className="cursor-pointer p-2">Take my reflections to OI ME</summary><p>Downloads all written entries, including any drink totals in their titles, as an unencrypted file. In OI ME choose Journal → Import journal entries. No automatic sync.</p><button className={btn} disabled={!rows.some(r=>r.text)} onClick={exportNotes}>Export reflections</button></details>}
 <p className="text-sm text-slate-300">If you drink heavily or have withdrawal symptoms, seek medical advice before stopping suddenly. NSW ADIS 1800 250 015.</p>
 <div className="flex flex-wrap gap-4 underline"><a href="https://www.health.gov.au/topics/alcohol/about-alcohol/standard-drinks-guide" target="_blank" rel="noreferrer">Australian guide</a><a href="https://perchant.netlify.app" target="_blank" rel="noreferrer">Open PERCHANT</a></div>
 </div>
}
