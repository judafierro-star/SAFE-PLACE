// Papeles del viaje: se cifran en el celular con una clave. A la nube de los dos solo llega lo cifrado; la clave nunca sale de aquí.
const Papeles=(()=>{
const TIPOS=[['pasaporte','Pasaportes'],['tiquete','Tiquetes'],['hotel','Hoteles'],['entrada','Entradas'],['seguro','Seguro y cartas'],['otro','Otros']];
let db=null,key=null,docs=[],cb=()=>{},reloj=0;
const te=new TextEncoder(),td=new TextDecoder(),azar=n=>crypto.getRandomValues(new Uint8Array(n));
const abreDB=()=>db?Promise.resolve(db):new Promise((ok,no)=>{const r=indexedDB.open('nuestra-ruta-papeles',1);r.onupgradeneeded=()=>{r.result.createObjectStore('docs',{keyPath:'id'});r.result.createObjectStore('meta',{keyPath:'id'})};r.onsuccess=()=>{db=r.result;db.onversionchange=()=>{db.close();db=null};ok(db)};r.onerror=()=>no(r.error);r.onblocked=()=>no(new Error('blocked'))});
const op=async(t,m,f)=>{const d=await abreDB();return new Promise((ok,no)=>{const x=d.transaction(t,m),r=f(x.objectStore(t));x.oncomplete=()=>ok(r?.result);x.onerror=x.onabort=()=>no(x.error)})};
const deriva=async(c,sal)=>crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:600000},await crypto.subtle.importKey('raw',te.encode(c),'PBKDF2',false,['deriveKey']),{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
const cif=async b=>{const iv=azar(12);return{iv,ct:await crypto.subtle.encrypt({name:'AES-GCM',iv},key,b)}},des=x=>crypto.subtle.decrypt({name:'AES-GCM',iv:x.iv},key,x.ct);
// --- nube compartida (src/firebase/papeles.ts). Recibe todo cifrado; sin cuenta, los papeles quedan solo en este celular.
const N=(()=>{try{return parent!==window&&parent.RUTA?.papeles||null}catch{return null}})(),hayN=()=>!!N&&N.hay();
const b64=u=>{u=new Uint8Array(u);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s)},de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const em=x=>({iv:b64(x.iv),ct:b64(x.ct)}),dm_=x=>({iv:de64(x.iv),ct:de64(x.ct).buffer}),mal=t=>Object.assign(new Error(),{dice:t});
let ix=null,firme=false,para=null,cola=Promise.resolve(),esp=[],otra=0,baja={};
function oye(){if(para||!hayN())return;para=N.escucha((i,f)=>{ix=i;firme=f;esp.splice(0).forEach(x=>x());if(key)sinc();else cb()},()=>{para=null;esp.splice(0).forEach(x=>x())});addEventListener('pagehide',()=>{para?.();para=null},{once:true})}
const indice=async()=>{oye();if(hayN()&&!firme)await new Promise(r=>{const t=setTimeout(r,navigator.onLine===false?300:7000),m=()=>{if(firme||!para){clearTimeout(t);r()}else esp.push(m)};esp.push(m)});return ix};
const local=()=>op('meta','readonly',s=>s.get('clave'));
// La clave de los dos manda. Si en este celular había otra, sus papeles quedan aparte hasta escribirla.
async function existe(){await indice();let m=await local();if(ix?.r&&firme&&m?.n&&m.n<ix.r){for(const x of await op('docs','readonly',s=>s.getAll()))if(x.up)await op('docs','readwrite',s=>s.delete(x.id));await op('meta','readwrite',s=>s.delete('clave'));m=null}
  if(!ix?.clave)return m;const sal=de64(ix.clave.sal);if(m&&b64(m.sal)===ix.clave.sal)return m;
  if(m){await op('meta','readwrite',s=>s.put({...m,id:'vieja'}));for(const x of await op('docs','readonly',s=>s.getAll()))if(!x.viejo)await op('docs','readwrite',s=>s.put({...x,viejo:1,up:0}))}
  m={id:'clave',sal,p:dm_(ix.clave.p),n:Date.now()};await op('meta','readwrite',s=>s.put(m));return m}
async function entra(c){let m=await existe();if(!m){if(hayN()&&!firme)throw mal('Para crear la clave de los dos necesitan internet. Intenten otra vez.');const sal=azar(16);key=await deriva(c,sal);m={id:'clave',sal,p:await cif(te.encode('ok')),n:Date.now()};if(hayN()){const q=await N.clave({sal:b64(sal),p:em(m.p)});if(q.sal!==b64(sal)){key=null;ix={...ix,clave:q};await existe();throw mal('La otra persona acaba de crear la clave. Escriban esa.')}}await op('meta','readwrite',s=>s.put(m))}
  else{const k=await deriva(c,m.sal);key=k;if(m.p)try{await des(m.p)}catch{key=null;return false}else{m.p=await cif(te.encode('ok'));await op('meta','readwrite',s=>s.put(m))}
    if(hayN()&&firme&&!ix?.clave){const q=await N.clave({sal:b64(m.sal),p:em(m.p)});if(q.sal!==b64(m.sal)){key=null;ix={...ix,clave:q};await existe();throw mal('La otra persona acaba de crear la clave. Escriban esa.')}await op('meta','readwrite',s=>s.put({...m,n:Date.now()}))}}
  await viejos(c);await carga();toca();sinc();return true}
// Pasa a la clave de los dos lo que estaba con la clave anterior de este celular.
async function viejos(c){const v=await op('meta','readonly',s=>s.get('vieja')),l=(await op('docs','readonly',s=>s.getAll())).filter(x=>x.viejo);otra=l.length;if(!v||!l.length)return true;const k=await deriva(c,v.sal),ab=x=>crypto.subtle.decrypt({name:'AES-GCM',iv:x.iv},k,x.ct);let ok=0;
  for(const x of l)try{const m=await ab(x.m),f=await ab(x.f),n={id:x.id,m:await cif(m),f:await cif(f),ts:Date.now(),up:0};await op('docs','readwrite',s=>s.put(n));ok++}catch{}otra=l.length-ok;if(!otra)await op('meta','readwrite',s=>s.delete('vieja'));if(ok){await carga();sinc();cb()}return!!ok}
// Junta lo de este celular con lo de la nube: sube lo nuevo, baja lo del otro y quita lo borrado.
function sinc(){cola=cola.then(junta).catch(()=>{});return cola}
async function junta(){if(!key||!hayN()||!firme||!ix)return;const m=await local();if(!m||ix.clave?.sal!==b64(m.sal))return;const k=key,d=ix.d||{},l=(await op('docs','readonly',s=>s.getAll())).filter(x=>!x.viejo);let hay=0;
  for(const x of l){const n=d[x.id];if(!n){if(x.up){await op('docs','readwrite',s=>s.delete(x.id));hay=1}else if(x.f){await N.sube(x.id,em(x.m),empaca(x.f),x.ts||1);await marca(x.id,{up:1});hay=1}}
    else if((x.ts||1)>n.ts){await N.cambia(x.id,em(x.m),x.ts)}else if(n.ts>(x.ts||1)){await marca(x.id,{m:dm_(n.m),ts:n.ts,up:1});hay=1}else if(!x.up){await marca(x.id,{up:1});hay=1}}
  for(const id in d)if(d[id].f&&!l.some(x=>x.id===id)&&key===k&&d===(ix.d||d)){await op('docs','readwrite',s=>s.put({id,m:dm_(d[id].m),ts:d[id].ts,up:1}));hay=1}
  if(hay){await carga();cb()}
  for(const x of await op('docs','readonly',s=>s.getAll()))if(!x.f&&x.up&&d[x.id])try{await trae(x.id)}catch{}}
const empaca=f=>{const r=new Uint8Array(12+f.ct.byteLength);r.set(new Uint8Array(f.iv));r.set(new Uint8Array(f.ct),12);return r};
const marca=async(id,c)=>{const a=await op('docs','readonly',s=>s.get(id));if(a)await op('docs','readwrite',s=>s.put({...a,...c}))};
const trae=id=>baja[id]??=(async()=>{try{const n=ix?.d?.[id];if(!n)throw mal('Este papel todavía no ha bajado a este celular. Ábranlo con internet.');const b=await N.baja(n.f,n.n),f={iv:b.slice(0,12),ct:b.slice(12).buffer};await marca(id,{f});return f}finally{delete baja[id]}})();
async function carga(){const l=await op('docs','readonly',s=>s.getAll());const nv=[];for(const x of l)if(!x.viejo)try{nv.push({id:x.id,up:!!x.up,...JSON.parse(td.decode(await des(x.m)))})}catch{}docs=nv}
const cierra=()=>{key=null;docs=[];clearTimeout(reloj);cb()},toca=()=>{clearTimeout(reloj);if(key)reloj=setTimeout(cierra,5*60e3)};
addEventListener('pointerdown',toca,{passive:true});let oc=0;document.addEventListener('visibilitychange',()=>{if(document.hidden)oc=Date.now();else if(key&&oc&&Date.now()-oc>60e3)cierra()});
async function guarda(file,meta){navigator.storage?.persist?.().catch(()=>{});if(file.size>15e6)throw Object.assign(new Error(),{dice:'Ese archivo pesa más de 15 MB. Súbanlo más liviano.'});let b=await file.arrayBuffer();const h=new Uint8Array(b.slice(0,5)),pdf=td.decode(h)==='%PDF-';
  let tipo=file.type;if(!pdf){const u=URL.createObjectURL(file),i=new Image();i.src=u;try{await i.decode();const e=Math.min(1,2400/Math.max(i.naturalWidth,i.naturalHeight));if(b.byteLength>9e5){const c=document.createElement('canvas');c.width=i.naturalWidth*e;c.height=i.naturalHeight*e;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(i,0,0,c.width,c.height);const q=await new Promise(r=>c.toBlob(r,'image/jpeg',.86));if(q&&q.size<b.byteLength){b=await q.arrayBuffer();tipo='image/jpeg'}}}catch{throw Object.assign(new Error(),{dice:'No pude abrir ese archivo. Sirven fotos JPG o PNG y documentos PDF.'})}finally{URL.revokeObjectURL(u)}}
  const d={id:'d'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),n:meta.n||file.name.replace(/\.\w+$/,'').slice(0,80),t:meta.t||'otro',p:meta.p||'',v:'',pdf,mime:pdf?'application/pdf':tipo};const{id,...r}=d;await op('docs','readwrite',pon({id,m:await cif(te.encode(JSON.stringify(r))),f:await cif(b),ts:Date.now(),up:0}));docs.push(d);cb();sinc();return d}
const pon=x=>s=>s.put(x);
async function cambia(id,c){const d=docs.find(x=>x.id===id),a=await op('docs','readonly',s=>s.get(id));Object.assign(d,c);const{id:_,up:_u,...r}=d;const m=await cif(te.encode(JSON.stringify(r)));await op('docs','readwrite',s=>s.put({...a,m,ts:Date.now()}));cb();sinc()}
const borra=async id=>{const a=await op('docs','readonly',s=>s.get(id)),n=ix?.d?.[id];if(hayN()&&(a?.up||n)){if(navigator.onLine===false||!n)throw mal('Para borrar un papel compartido necesitan internet.');await N.borra(id,n.f,n.n)}await op('docs','readwrite',s=>s.delete(id));docs=docs.filter(x=>x.id!==id);cb()};
const reinicia=async()=>{if(hayN()){await indice();if(!firme)throw mal('Para empezar de cero necesitan internet.');await N.vacia()}await op('docs','readwrite',s=>s.clear());await op('meta','readwrite',s=>s.clear());cierra()};
const bytes=async id=>des((await op('docs','readonly',s=>s.get(id))).f||await trae(id));
async function pinta(d,caja){const b=await bytes(d.id);caja.textContent='';if(!d.pdf){const i=new Image(),u=URL.createObjectURL(new Blob([b],{type:d.mime}));i.alt=d.n;i.onload=()=>URL.revokeObjectURL(u);i.src=u;caja.append(i);return}
  if(!window.pdfjsLib)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='pdf.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';
  const p=await pdfjsLib.getDocument({data:b,isEvalSupported:false}).promise;for(let i=1;i<=Math.min(p.numPages,20);i++){const g=await p.getPage(i),w=Math.min(1600,caja.clientWidth*Math.min(2.5,devicePixelRatio||1)*1.3),v=g.getViewport({scale:w/g.getViewport({scale:1}).width}),c=document.createElement('canvas');c.width=v.width;c.height=v.height;caja.append(c);await g.render({canvasContext:c.getContext('2d'),viewport:v}).promise}if(p.numPages>20)caja.append(`Mostré las primeras 20 páginas de ${p.numPages}.`)}
return{compartida:hayN,otra:()=>otra,viejos,TIPOS,existe,entra,cierra,guarda,cambia,borra,reinicia,pinta,abierta:()=>!!key,docs:()=>docs,alCambiar(f){cb=f}}})();
