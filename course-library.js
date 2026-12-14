'use strict';
// Local course registry: raw file and a structurally validated catalogue. No network access.
const CourseLibrary=(()=>{
 let conn;
 function open(){if(!conn)conn=new Promise((resolve,reject)=>{let r=indexedDB.open('golf-caddie-evo-library',1);r.onupgradeneeded=()=>r.result.createObjectStore('files',{keyPath:'id'});r.onsuccess=()=>{r.result.onversionchange=()=>{r.result.close();conn=null};resolve(r.result)};r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('他のアプリ画面を閉じてください'))}).catch(e=>{conn=null;throw e});return conn}
 async function tx(mode,fn){let d=await open();return new Promise((resolve,reject)=>{let t=d.transaction('files',mode),r=fn(t.objectStore('files'));t.oncomplete=()=>resolve(r.result);t.onabort=t.onerror=()=>reject(t.error||Error('端末保存に失敗'))})}
 function inspect(raw,filename){const c=EvoReader.parse(raw);if(!c.id||!c.names[1]||/[\u0000-\u001f]/.test(c.names[1]))throw Error('コース名称・IDが不正です');const a=EvoReader.audit(c,raw);return {id:c.id,name:c.names[1],english:c.names[0],version:c.version,filename:String(filename).slice(0,200),size:c.bytes,sections:c.sections.map(s=>({number:s.number,name:s.names[1],group:s.names[0].includes(" / ")?s.names[0].split(" / ")[0]:null,start:s.start,holes:c.holes.filter(h=>h.section===s.number).map(h=>({number:h.localNumber,par:h.par}))})),audit:{holes:c.holes.length,range:a.filter(h=>h.range).length},raw,imported:new Date().toISOString()}}
 function layouts(c){let out=[],sections=c.sections;function make(parts){return {key:'evo-'+c.id+'-'+parts.map(s=>s.number).join('-'),name:c.name+' / '+parts.map(s=>s.name).join(' → '),holes:parts.flatMap(s=>s.holes.map(h=>({par:h.par,label:s.name+' '+h.number+'H'})))}}for(let a of sections){out.push(make([a]));for(let b of sections)if(a!==b&&(!a.group||!b.group||a.group===b.group))out.push(make([a,b]))}return out}
 return {inspect,layouts,list:()=>tx('readonly',s=>s.getAll()),save:c=>tx('readwrite',s=>s.put(c)),remove:id=>tx('readwrite',s=>s.delete(id))};
})();
if(typeof module!=='undefined')module.exports=CourseLibrary;
