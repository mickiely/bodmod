import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const root=path.resolve(process.argv[2]||'.');
const html=fs.readFileSync(path.join(root,'body-guide.html'),'utf8');
const scripts=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x=>x[1]).join('\n');
for(const search of ['?app=bodmod','?app=raymond&marker=creatinine']){
 const nodes={},storage=new Map(),listeners={};
 const element=()=>({textContent:'',value:'',children:[],dataset:{},checked:false,loaded:true,attrs:{src:'models/ggt.glb'},listeners:{},classList:{toggle(){}},append(x){this.children.push(x)},replaceChildren(...x){this.children=x},setAttribute(k,v){this.attrs[k]=v},getAttribute(k){return this.attrs[k]},addEventListener(k,fn){this.listeners[k]=fn},click(){}});
 for(const [,id] of html.matchAll(/id="([^"]+)"/g))nodes[id]=element();
 vm.runInNewContext(scripts+`
 for(const m of markers){choose(m.id);assert.equal(nodes.name.textContent,m.name);assert.equal(nodes.anatomy.attrs.src,'models/'+m.id+'.glb');assert.ok(nodes['care-questions'].children.length>=3);}
 // Synthetic fixture only; never a patient record.
 const d={logs:[[0,'2026-12-01',90],[0,'2026-12-18',120],[10,'2026-12-18',75]],limits:[50,...Array(9).fill(null),100]};
 readings=validRecords(fromHealth(d));reportOrigin='Synthetic test';choose('ggt');
 assert.equal(nodes.reading.textContent,'120 U/L · 2026-12-18');assert.match(nodes.interpretation.textContent,/Above the supplied upper limit/);assert.equal(nodes.flags.children.length,1);
 assert.ok(!nodes.other.href.includes('120'));assert.ok(!arUrl().includes('120'));assert.ok(arUrl().startsWith('https://example.test/body-guide.html?app='));assert.ok(arUrl().endsWith('&marker=ggt&ar=1'));
 choose('creatinine');assert.match(nodes.interpretation.textContent,/does not establish a normal result/);
 choose('alt');assert.match(nodes.reading.textContent,/No ALT reading/);choose('ggt');
 assert.equal(makeCarePlan(false).schema,'bodmod.care-handoff.v1');assert.equal(makeCarePlan(false).connectionStatus,'unverified');assert.ok(makeCarePlan(false).items.every(i=>!('reading' in i)));assert.equal(makeCarePlan(true).items[0].reading.value,120);
 const before=readings;
 listeners.message({origin:'https://other.test',source:parent,data:{type:'bodmod-health-readings',records:[]}});assert.equal(readings,before);
 listeners.message({origin:location.origin,source:{},data:{type:'bodmod-health-readings',records:[]}});assert.equal(readings,before);
 listeners.message({origin:location.origin,source:parent,data:{type:'bodmod-health-readings',records:[]}});assert.equal(readings.length,0);
 assert.equal(validRecords([{index:99,date:'2026-12-18',value:1,upper:2}]).length,0);choose('unknown');assert.equal(nodes.marker.value,'ggt');
 `,{assert,URLSearchParams,URL,Blob,Date,Set,Map,Math,JSON,Number,console,setTimeout,clearTimeout,nodes,listeners,location:{search,pathname:'/body-guide.html',origin:'https://example.test'},history:{replaceState(){}},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},parent:{},addEventListener:(k,fn)=>{listeners[k]=fn},customElements:{whenDefined:()=>Promise.resolve()},document:{getElementById:id=>nodes[id],createElement:element,querySelectorAll:()=>[]}});
}
const files=fs.readdirSync(path.join(root,'models')).filter(f=>f.endsWith('.glb'));
assert.equal(files.length,13);
for(const file of files){
 const b=fs.readFileSync(path.join(root,'models',file));assert.equal(b.readUInt32LE(0),0x46546c67);assert.equal(b.readUInt32LE(4),2);assert.equal(b.readUInt32LE(8),b.length);
 const json=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());assert.ok(json.meshes.length>10);assert.ok(json.materials.some(m=>m.name==='liver'));assert.ok(json.buffers.every(b=>!b.uri));
}
const usdz=fs.readdirSync(path.join(root,'models')).filter(f=>f.endsWith('.usdz'));assert.equal(usdz.length,13);
for(const f of usdz){const b=fs.readFileSync(path.join(root,'models',f));assert.equal(b.readUInt32LE(0),0x04034b50);assert.ok(b.length>2000);}
console.log('PASS:13 GLBs + 13 USDZ; report/model/care mappings; private handoff; message source/origin guards; invalid input.');
