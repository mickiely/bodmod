// Reproducible original procedural teaching model. Approximate anatomy; not a scan.
import * as T from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { USDZExporter } from 'three/addons/exporters/USDZExporter.js';
import fs from 'node:fs/promises';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const output=path.resolve(process.argv[2]||'.');
await fs.mkdir(path.join(output,'models'),{recursive:true});
await fs.mkdir(path.join(output,'vendor'),{recursive:true});
const modelViewerRoot=path.resolve(path.dirname(require.resolve('@google/model-viewer')),'..');
await fs.copyFile(path.join(modelViewerRoot,'dist/model-viewer.min.js'),path.join(output,'vendor/model-viewer.min.js'));
await fs.copyFile(path.join(modelViewerRoot,'LICENSE'),path.join(output,'vendor/model-viewer.LICENSE'));
// QR code for desktop → phone AR handoff (MIT, header retained in file).
const qrRoot=path.dirname(require.resolve('qrcode-generator/package.json'));
await fs.copyFile(path.join(qrRoot,'qrcode.js'),path.join(output,'vendor/qrcode.js'));
const threeRoot=path.resolve(path.dirname(require.resolve('three')),'..');
await fs.copyFile(path.join(threeRoot,'LICENSE'),path.join(output,'vendor/three.LICENSE'));
globalThis.FileReader=class {
 readAsArrayBuffer(blob){blob.arrayBuffer().then(value=>{this.result=value;this.onloadend?.();});}
 readAsDataURL(blob){blob.arrayBuffer().then(value=>{this.result='data:application/octet-stream;base64,'+Buffer.from(value).toString('base64');this.onloadend?.();});}
};
const groups={ggt:['liver','bile'],ferritin:['liver','blood'],alt:['liver'],ast:['liver','muscle'],'iron-saturation':['blood'],ldl:['heart','blood'],'total-cholesterol':['heart','blood'],'fasting-glucose':['pancreas','blood'],hba1c:['blood'],psa:['prostate'],creatinine:['kidneys','muscle'],bilirubin:['liver','bile','blood'],triglycerides:['heart','blood']};
const sphere=new T.SphereGeometry(1,24,16);
for(const [marker,active] of Object.entries(groups)){
 const scene=new T.Scene();scene.name='Raymond educational anatomy';const mats=new Map();
 function material(name,kind='organ'){
  const key=name+kind;if(mats.has(key))return mats.get(key);
  const selected=active.includes(name);
  const m=new T.MeshStandardMaterial({name,color:kind==='shell'?0x78c7dc:selected?0x39e9ff:kind==='bone'?0x547989:0x965c50,metalness:.12,roughness:.55,transparent:kind==='shell',opacity:kind==='shell'?.10:1,depthWrite:kind!=='shell',side:T.DoubleSide,emissive:selected?0x097b9d:0,emissiveIntensity:selected?.6:0});
  mats.set(key,m);return m;
 }
 function ell(name,x,y,z,sx,sy,sz,kind='organ',rot=0){const m=new T.Mesh(sphere,material(name,kind));m.name=name;m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.rotation.z=rot;scene.add(m);return m;}
 function tube(name,points,r=.008,kind='organ'){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));const m=new T.Mesh(new T.TubeGeometry(curve,Math.max(12,points.length*5),r,6,false),material(name,kind));m.name=name;scene.add(m);}
 // Front faces +Z; anatomical right is negative X.
 ell('body',0,1.66,0,.095,.125,.09,'shell');ell('body',0,1.49,0,.055,.065,.055,'shell');
 ell('body',0,1.27,0,.205,.235,.115,'shell');ell('body',0,1.02,0,.15,.14,.10,'shell');ell('body',0,.86,0,.17,.12,.105,'shell');
 for(const s of [-1,1]){
  ell('body',s*.095,.57,0,.073,.23,.075,'shell',-s*.04);ell('body',s*.106,.23,.01,.052,.19,.058,'shell');ell('body',s*.106,.035,.06,.055,.035,.105,'shell');
  ell('body',s*.26,1.22,0,.056,.20,.058,'shell',s*.15);ell('body',s*.31,.94,.015,.04,.13,.04,'shell',s*.1);ell('body',s*.33,.77,.02,.043,.065,.023,'shell');
  ell('muscle',s*.25,1.25,.015,.033,.13,.032);ell('muscle',s*.10,.57,.015,.038,.17,.039);
  tube('skeleton',[[s*.11,.95,-.04],[s*.10,.65,-.04],[s*.106,.38,-.04],[s*.106,.09,-.04]],.012,'bone');
  tube('skeleton',[[s*.13,1.43,-.035],[s*.25,1.4,-.035],[s*.30,1.08,-.035],[s*.33,.84,-.035]],.008,'bone');
 }
 tube('skeleton',[[0,.88,-.075],[0,1.1,-.075],[0,1.32,-.075],[0,1.48,-.035]],.014,'bone');
 for(let i=0;i<7;i++){const y=1.17+i*.034;for(const s of [-1,1])tube('skeleton',[[0,y,-.065],[s*.12,y+.01,-.025],[s*.16,y,.04],[s*.08,y-.025,.095]],.003,'bone');}
 ell('brain',0,1.69,0,.075,.074,.067);ell('lungs',-.088,1.31,.015,.068,.116,.065);ell('lungs',.088,1.31,.015,.068,.106,.065);
 const heart=new T.Shape();heart.moveTo(0,-.07);heart.bezierCurveTo(-.12,.01,-.07,.105,0,.052);heart.bezierCurveTo(.07,.105,.12,.01,0,-.07);
 const hg=new T.ExtrudeGeometry(heart,{depth:.04,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.01,bevelThickness:.01});
 const hm=new T.Mesh(hg,material('heart'));hm.name='heart';hm.scale.set(.54,.65,.8);hm.position.set(.024,1.28,.055);hm.rotation.z=.22;scene.add(hm);
 ell('liver',-.061,1.148,.048,.122,.057,.068,'organ',-.13);ell('liver',.055,1.15,.04,.069,.032,.05,'organ',.10);
 ell('stomach',.075,1.086,.045,.047,.069,.045,'organ',-.38);
 ell('kidneys',-.086,1.055,-.038,.03,.051,.025,'organ',-.25);ell('kidneys',.086,1.065,-.038,.03,.051,.025,'organ',.25);
 ell('pancreas',.015,1.079,.006,.083,.018,.019,'organ',.1);ell('bile',-.06,1.104,.08,.013,.028,.011);
 tube('bile',[[-.055,1.14,.08],[-.025,1.117,.082],[-.025,1.063,.081],[.01,1.045,.065]],.004);
 const bowel=[];for(let i=0;i<55;i++){const t=i/54;bowel.push([Math.sin(t*Math.PI*10)*(.085-t*.025),1.01-t*.15,.05+Math.cos(t*Math.PI*10)*.008]);}tube('intestines',bowel,.011);
 ell('bladder',0,.826,.04,.035,.035,.025);ell('prostate',0,.784,.04,.021,.015,.019);
 tube('blood',[[0,.85,.085],[0,1.04,.09],[0,1.22,.10],[.025,1.30,.105],[0,1.39,.075],[0,1.48,.04]],.006);
 for(const s of [-1,1]){tube('blood',[[0,1.40,.065],[s*.18,1.38,.055],[s*.26,1.21,.055],[s*.31,.91,.05]],.004);tube('blood',[[0,.90,.085],[s*.08,.77,.075],[s*.10,.47,.07],[s*.106,.12,.07]],.004);}
 scene.updateMatrixWorld(true);
 const glb=await new GLTFExporter().parseAsync(scene,{binary:true,onlyVisible:true});
 await fs.writeFile(path.join(output,'models',marker+'.glb'),Buffer.from(glb));
 // iPhone/iPad AR Quick Look needs USDZ; prebuilt so iOS never depends on runtime conversion.
 const usdz=await new USDZExporter().parseAsync(scene,{quickLookCompatible:true});
 await fs.writeFile(path.join(output,'models',marker+'.usdz'),Buffer.from(usdz));
 for(const mesh of scene.children)if(mesh.geometry!==sphere)mesh.geometry?.dispose();
 for(const material of mats.values())material.dispose();
}
console.log('Generated13 marker-highlighted GLB + USDZ pairs and self-hosted 3D viewer assets.');
