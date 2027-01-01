// Papeles del viaje: se cifran con una clave y quedan solo en este navegador. Nada se envía.
const Papeles=(()=>{
const TIPOS=[['pasaporte','Pasaportes'],['tiquete','Tiquetes'],['hotel','Hoteles'],['entrada','Entradas'],['seguro','Seguro y cartas'],['otro','Otros']];
let db=null,key=null,docs=[],cb=()=>{},reloj=0;
const te=new TextEncoder(),td=new TextDecoder(),azar=n=>crypto.getRandomValues(new Uint8Array(n));
const abreDB=()=>db?Promise.resolve(db):new Promise((ok,no)=>{const r=indexedDB.open('nuestra-ruta-papeles',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs',{keyPath:'id'});r.result.createObjectStore('meta',{keyPath:'id'})};r.onsuccess=()=>{db=r.result;db.onversionchange=()=>{db.close();db=null};ok(db)};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))});
const op=async(t,m,f)=>{const d=await abreDB();return new Promise((ok,no)=>{const x=d.transaction(t,m),r=f(x.objectStore(t));x.oncomplete=()=>ok(r?.result);x.onerror=x.onabort=()=>no(x.error)})};
const deriva=async(c,sal)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:600000},await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const cif=async b=>{const iv=azar(12);return{iv,ct:await crypto.subtle.encrypt({name:'AES-GCM',iv},key,b)}},des=x=>crypto.subtle.decrypt({name:'AES-GCM',iv:x.iv},key,x.ct);
const existe=()=>op('meta','readonly',s=>s.get('clave'));
async function entra(c){const m=await existe();if(!m){const sal=azar(16);key=await deriva(c,sal);await op('meta','readwrite',s=>s.put({id:'clave',sal,p:null}));const p=await cif(te.encode('ok'));await op('meta','readwrite',s=>s.put({id:'clave',sal,p}))}
  else{const k=await deriva(c,m.sal);key=k;if(m.p)try{await des(m.p)}catch{key=null;return false}else{const p=await cif(te.encode('ok'));await op('meta','readwrite',s=>s.put({...m,p}))}}
  await carga();toca();return true}
async function carga(){const l=await op('docs','readonly',s=>s.getAll());docs=[];for(const x of l)try{docs.push({id:x.id,...JSON.parse(td.decode(await des(x.m)))})}catch{}}
const cierra=()=>{key=null;docs=[];clearTimeout(reloj);cb()},toca=()=>{clearTimeout(reloj);if(key)reloj=setTimeout(cierra,5*60e3)};
addEventListener('pointerdown',toca,{passive:true});let oc=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)oc=Date.now();else if(key&&oc&&Date.now()-oc>60e3)cierra()});
async function guarda(file,meta){navigator.storage?.persist?.().catch(()=>{});if(file.size>15e6)throw Object.assign(new Error(),{dice:'Ese archivo pesa más de 15 MB. Súbanlo más liviano.'});const b=await file.arrayBuffer(),h=new Uint8Array(b.slice(0,5)),pdf=td.decode(h)==='%PDF-';
  if(!pdf){const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode()}catch{throw Object.assign(new Error(),{dice:'No pude abrir ese archivo. Sirven fotos JPG o PNG y documentos PDF.'})}finally{URL.revokeObjectURL(u)}}
  const d={id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),n:meta.n||file.name.replace(/\.\w+$/,'').slice(0,80),t:meta.t||'otro',p:meta.p||'',v:'',pdf,mime:pdf?'application/pdf':file.type};const{id,...r}=d;await op('docs','readwrite',pon({id,m:await cif(te.encode(JSON.stringify(r))),f:await cif(b)}));docs.push(d);cb();return d}
const pon=x=>s=>s.put(x);
async function cambia(id,c){const d=docs.find(x=>x.id===id),a=await op('docs','readonly',s=>s.get(id));Object.assign(d,c);const{id:_,...r}=d;const m=await cif(te.encode(JSON.stringify(r)));await op('docs','readwrite',s=>s.put({...a,m}));cb()}
const borra=async id=>{await op('docs','readwrite',s=>s.delete(id));docs=docs.filter(x=>x.id!==id);cb()};
const reinicia=async()=>{await op('docs','readwrite',s=>s.clear());await op('meta','readwrite',s=>s.clear());cierra()};
const bytes=async id=>des((await op('docs','readonly',s=>s.get(id))).f);
async function pinta(d,caja){const b=await bytes(d.id);caja.textContent='';if(!d.pdf){const i=new Image(),u=URL.createObjectURL(new Blob([b],{type:d.mime}));i.alt=d.n;i.onload=()=>URL.revokeObjectURL(u);i.src=u;caja.append(i);return}
  if(!window.pdfjsLib)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='pdf.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';
  const p=await pdfjsLib.getDocument({data:b,isEvalSupported:false}).promise;for(let i=1;i<=Math.min(p.numPages,20);i++){const g=await p.getPage(i),w=Math.min(1600,caja.clientWidth*Math.min(2.5,devicePixelRatio||1)*1.3),v=g.getViewport({scale:w/g.getViewport({scale:1}).width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;caja.append(c);await g.render({canvasContext:c.getContext('2d'),viewport:v}).promise}if(p.numPages>20)caja.append(`Mostré las primeras 20 páginas de ${p.numPages}.`)}
return{TIPOS,existe,entra,cierra,guarda,cambia,borra,reinicia,pinta,abierta:()=>!!key,docs:()=>docs,alCambiar(f){cb=f}}})();
