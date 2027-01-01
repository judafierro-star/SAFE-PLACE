// Une la ruta con los datos compartidos de la app (src/screens/Ruta.tsx pone window.RUTA). Sin app, todo queda en el navegador.
const RutaDoc={
  // Las listas van como mapas para que dos personas puedan agregar a la vez; los sitios propios van en texto porque la base no acepta listas dentro de listas.
  sale:S=>{const m=(l,f=x=>x)=>Object.fromEntries((l||[]).map(x=>[x.id,f(x)])),u=l=>Object.fromEntries((l||[]).map(x=>[x,1]));return{ini:S.ini,noc:S.noc,niv:S.niv,eur:S.eur,vue:S.vue,casa:S.casa||'',tope:S.tope||0,est:S.est||0,vo:S.vo||{},pe:S.pe||{},av:S.av||{},st:m(S.st),cu:m(S.cu,JSON.stringify),cc:m(S.cc,JSON.stringify),no:u(S.no),gu:u(S.gu),he:u(S.he)}},
  entra:d=>{const S={};for(const k of['ini','noc','niv','eur','vue','casa','tope','est'])if(d?.[k]!==undefined)S[k]=d[k];const o=k=>Object.entries(d?.[k]||{}).sort(([a],[b])=>a<b?-1:1);S.st=o('st').map(x=>x[1]);for(const k of['cu','cc'])S[k]=o(k).flatMap(x=>{try{return[JSON.parse(x[1])]}catch{return[]}});for(const k of['no','gu','he'])S[k]=o(k).map(x=>x[0]);
    S.vo=d?.vo||{};S.pe=d?.pe||{};S.av=d?.av||{};S.ac=d?.ac||{};S.rv=d?.rv||0;const c=new Set(S.cu.map(x=>x.id)),v=new Set(S.cc.map(x=>x.id));S.st=S.st.filter(x=>x&&x.id&&x.p&&x.d&&!(/^c[a-z0-9]{9,}$/.test(x.p)&&!c.has(x.p))&&!(/^v:c[a-z0-9]{9,}v$/.test(x.p)&&!v.has(x.p.slice(2))));return S}};
const NUBE=(()=>{let R=null;try{R=typeof parent!=='undefined'&&parent!==window&&parent.RUTA||null}catch{}if(!R)return null;
  let ult={};const marca=d=>{ult=Object.fromEntries(Object.entries(d).map(([k,v])=>[k,JSON.stringify(v)]))};
  return{R,lee(){return RutaDoc.entra(R.lee())},
    // solo viaja lo que cambió, para no pisar lo del otro con valores viejos
    escribe(S){const d=RutaDoc.sale(S),c={};for(const k in d)if(JSON.stringify(d[k])!==ult[k])c[k]=d[k];marca(d);if(Object.keys(c).length)R.escribe(c)},
    empieza(S){marca(RutaDoc.sale(S))},
    escucha(f){R.escucha(d=>{const n=RutaDoc.entra(d),k=Object.fromEntries(Object.entries(RutaDoc.sale({...JSON.parse(JSON.stringify(this.S)),...n})).map(([a,v])=>[a,JSON.stringify(v)]));const sv=JSON.stringify([n.ac,n.rv]);if(Object.keys(k).every(x=>k[x]===ult[x])&&sv===this.sv)return;this.sv=sv;ult=k;f(n)})}}})();
