// El mapa: países y calles dibujados aquí mismo, sin servicios de afuera.
const CALLES={};
const Mapa=(()=>{
const cv=document.getElementById('cv'),g=cv.getContext('2d'),box=document.getElementById('map'),pinsEl=document.getElementById('pins');
const mx=lo=>(lo+180)/360,my=la=>(1-Math.log(Math.tan(Math.PI/4+la*Math.PI/360))/Math.PI)/2;
const V={x:mx(6),y:my(46),z:3.6};let W=1,A=1,R=1,sucio=true,anim=null,pins=[],ruta=[],avion=null,cb=()=>{};
const quieto=matchMedia('(prefers-reduced-motion: reduce)').matches;
const esc=()=>256*2**V.z,X=x=>(x-V.x)*esc()+W/2,Y=y=>(y-V.y)*esc()+A/2;
const TIN=['#ffd166','#ff9d76','#ffb3cf','#c5e86c','#ffe08a','#bda6f5','#8be3b0'];
const PA=PAISES.map(([c,n,m,ps])=>{const p=new Path2D();for(const a of ps){let x=a[0],y=a[1];p.moveTo(x,y);for(let i=2;i<a.length;i+=2)p.lineTo(x+=a[i],y+=a[i+1]);p.closePath()}return{c,p,t:TIN[(c==='ES'?1:c==='PT'?4:c==='FR'?6:c==='IT'?4:c==='DE'?0:c==='GB'?2:c==='CH'?2:m)%7]}});
const NOM=[['España',42,-4.6],['Francia',46.9,2.4],['Italia',43.1,12.4],['Alemania',50.9,10.2],['Reino Unido',53,-1.6],['Polonia',52.2,19.4],['Grecia',39.5,22],['Suecia',60,15],['Noruega',61.3,9],['Irlanda',53.2,-8],['Rumania',45.9,25],['Turquía',39.2,32],['Marruecos',32.3,-6.3],['Argelia',33.5,2.5],['Ucrania',49.2,31]];
const hecho={};
const ruta2=a=>{const p=new Path2D();for(const l of a){let x=l[0],y=l[1];p.moveTo(x,y);for(let i=2;i<l.length;i+=2)p.lineTo(x+=l[i],y+=l[i+1])}return p};
function calles(id){if(hecho[id]!==undefined)return hecho[id];hecho[id]=null;const s=document.createElement('script');s.src='c/'+id+'.js';s.onload=()=>{const d=CALLES[id];if(!d)return;
  const o={x:d.x/2**d.z,y:d.y/2**d.z,w:d.w/2**d.z,k:1/(d.q*2**d.z)};for(const q of['g','m','c','v'])o[q]=ruta2(d[q]);for(const q of['a','p'])o[q]=ruta2(d[q].flat());hecho[id]=o;delete CALLES[id];pide()};s.onerror=()=>{delete hecho[id]};document.head.append(s);return null}
const pide=()=>{sucio=true};
const mezcla=(a,b,t)=>{const h=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)),p=h(a),q=h(b);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*t)).join()})`};
const arco=(a,b)=>{const x1=mx(a.lo),y1=my(a.la),x2=mx(b.lo),y2=my(b.la),d=Math.hypot(x2-x1,y2-y1);return[x1,y1,(x1+x2)/2+(y2-y1)*.16,(y1+y2)/2-Math.abs(x2-x1)*.1-d*.1,x2,y2]};
const en=(q,t)=>{const u=1-t;return[u*u*q[0]+2*u*t*q[2]+t*t*q[4],u*u*q[1]+2*u*t*q[3]+t*t*q[5]]};
function pinta(){
  const s=esc(),t=Math.min(1,Math.max(0,(V.z-8.5)/2));
  g.setTransform(R,0,0,R,0,0);g.fillStyle='#45c4d6';g.fillRect(0,0,W,A);
  const k=s*1e-5;g.setTransform(R*k,0,0,R*k,R*X(.43),R*Y(.2));g.lineJoin='round';
  for(const p of PA){g.fillStyle=t?mezcla(p.t,'#f4effd',t):p.t;g.fill(p.p,'evenodd')}
  g.strokeStyle='#fff';g.lineWidth=(V.z<5?1.3:2)/k;g.globalAlpha=1-t*.6;for(const p of PA)g.stroke(p.p);g.globalAlpha=1;
  g.setTransform(R,0,0,R,0,0);
  if(V.z>10)for(const c of[...CIUDADES,...(window.BARRIOS||[])]){const d=.00022;if(Math.abs(mx(c.lo)-V.x)>d+W/2/s||Math.abs(my(c.la)-V.y)>d+A/2/s)continue;const o=c.calles===0?null:calles(c.id);if(!o)continue;
    const e=s*o.k;g.save();g.globalAlpha=Math.min(1,(V.z-10)/1.2);g.beginPath();g.rect(X(o.x),Y(o.y),o.w*s,o.w*s);g.clip();g.fillStyle='#f4effd';g.fill();
    g.transform(e,0,0,e,X(o.x),Y(o.y));const l=(c,w)=>{g.strokeStyle=c;g.lineWidth=w/e},f=2**((V.z-13.5)*.75);g.lineCap='round';
    g.fillStyle='#b5e68d';g.fill(o.p,'evenodd');g.fillStyle='#45c4d6';g.fill(o.a,'evenodd');
    if(V.z>12.3){l('#ddd2f3',4.4*f);g.stroke(o.c);l('#fff',2.8*f);g.stroke(o.c)}
    l('#cdbfe9',1.6*f);g.stroke(o.v);l('#d8ccf1',8*f);g.stroke(o.m);l('#fff',6*f);g.stroke(o.m);l('#f0b13c',10*f);g.stroke(o.g);l('#ffd975',7.5*f);g.stroke(o.g);g.restore()}
  if(V.z<6.6){g.font='700 15px Gabarito,sans-serif';g.textAlign='center';g.fillStyle='#2b105599';for(const[n,la,lo]of NOM){const x=X(mx(lo)),y=Y(my(la)),w=n.length*4.2;if(!tapa.some(q=>x+w>q[0]&&x-w<q[2]&&y+4>q[1]&&y-14<q[3]))g.fillText(n,x,y)}}
  if(ruta.length&&V.z<10.5){g.lineCap='round';for(const q of ruta){g.beginPath();g.moveTo(X(q[0]),Y(q[1]));g.quadraticCurveTo(X(q[2]),Y(q[3]),X(q[4]),Y(q[5]));g.setLineDash([]);g.strokeStyle='#fff';g.lineWidth=8;g.stroke();g.strokeStyle='#e0224f';g.lineWidth=3.6;g.setLineDash([2,8]);g.stroke()}g.setLineDash([])}
  if(tra.length>1){g.lineJoin=g.lineCap='round';g.beginPath();tra.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.setLineDash([]);g.strokeStyle='#fff';g.lineWidth=11;g.stroke();g.strokeStyle='#e0224f';g.lineWidth=5;g.stroke()}
  if(avion){const[x,y]=en(avion.q,avion.t),[a,b]=en(avion.q,Math.min(1,avion.t+.02)),[c,d]=en(avion.q,Math.max(0,avion.t-.02));g.save();g.translate(X(x),Y(y));g.rotate(Math.atan2(b-d,a-c));const z=1+Math.sin(avion.t*Math.PI)*.9;g.scale(z,z);g.fillStyle='#fff';g.strokeStyle='#2b1055';g.lineWidth=2;g.lineJoin='round';g.beginPath();g.moveTo(18,0);g.quadraticCurveTo(14,-4,6,-4);g.lineTo(-3,-16);g.lineTo(-8,-16);g.lineTo(-4,-4);g.lineTo(-11,-3.4);g.lineTo(-15,-8);g.lineTo(-18,-8);g.lineTo(-16,0);g.lineTo(-18,8);g.lineTo(-15,8);g.lineTo(-11,3.4);g.lineTo(-4,4);g.lineTo(-8,16);g.lineTo(-3,16);g.lineTo(6,4);g.quadraticCurveTo(14,4,18,0);g.closePath();g.fill();g.stroke();g.restore()}
}
let coli=0;
let tapa=[],tra=[];
const interfaz=()=>{const b=box.getBoundingClientRect();return[...document.querySelectorAll('.bus,.chips,.zo,.tit,.mazo,nav')].filter(e=>e.offsetWidth).map(e=>{const r=e.getBoundingClientRect();return[r.left-b.left,r.top-b.top,r.right-b.left,r.bottom-b.top]})};
function coloca(){const s=esc(),ch=performance.now()-coli>110,ui=ch?interfaz():0,ya=ch?[...ui]:0,ch2=[];if(ch)coli=performance.now();
  for(const p of pins){const x=(p.x-V.x)*s+W/2,y=(p.y-V.y)*s+A/2,fu=x<-50||y<-30||x>W+50||y>A+70;if(fu!==p.fu){p.fu=fu;p.el.style.display=fu?'none':''}if(fu)continue;
    p.el.style.transform=`translate(${x}px,${y}px)`;if(!ch)continue;if(!p.w){const b=p.el.firstChild;p.w=b.offsetWidth;p.a=b.offsetHeight}const m=p.w/2+2,r=[x-m,y-54,x+m,y-52+p.a];
    const no=!p.sel&&(p.fijo?ya.slice(ui.length):ya).some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]);if(no!==p.chi){p.chi=no;p.el.classList.toggle('chi',no)}if(no)ch2.push([p,x,y]);else ya.push(r)}
  if(ch){for(const[p,x,y]of ch2){const n=ya.some(q=>x>q[0]-4&&x<q[2]+4&&y>q[1]-4&&y<q[3]+4);p.el.classList.toggle('nada',n);if(!n)ya.push([x-7,y-7,x+7,y+7])}tapa=ya}}
let ult=0,pend=0,uc=0;
function paso(t){if(anim){const a=anim,e=Math.min(1,(t-a.t0)/a.ms),k=e<.5?4*e**3:1-(-2*e+2)**3/2;V.z=a.z0+(a.z1-a.z0)*k-a.h*Math.sin(Math.PI*k);
    const f=a.h||Math.abs(a.z1-a.z0)>1?(()=>{const s0=2**a.z0,s1=2**V.z,sf=2**a.z1;return a.h?k:Math.abs(s1-s0)<1e-9?0:(1/s0-1/s1)/(1/s0-1/sf)})():k;V.x=a.x0+(a.x1-a.x0)*f;V.y=a.y0+(a.y1-a.y0)*f;sucio=true;if(e>=1){anim=null;a.fin?.();pend=1}}
  if(avion){avion.t=Math.min(1,(t-avion.t0)/2000);sucio=true;if(avion.t>=1){const f=avion.fin;avion=null;f?.()}}
  if(iner&&!anim){V.x-=iner.x/esc();V.y-=iner.y/esc();iner.x*=.93;iner.y*=.93;sucio=true;if(Math.hypot(iner.x,iner.y)<.3){iner=null;pend=1}}
  if(sucio){sucio=false;lim();pinta();coloca();ult=t;pend=1;if(t-uc>220){uc=t;cb(V)}}else if(pend&&t-ult>130){pend=0;coli=0;coloca();cb(V)}
  requestAnimationFrame(paso)}
const lim=()=>{V.z=Math.min(17,Math.max(3.1,V.z));V.x=Math.min(mx(40),Math.max(mx(-20),V.x));V.y=Math.min(my(32),Math.max(my(68),V.y))};
// borde: espacio tapado por la interfaz, para centrar en lo que se ve
let pad={t:130,b:290,r:0};
function vuela(la,lo,z,ms=1300,fin){iner=null;z=Math.min(17,z);const s=256*2**z,x1=mx(lo)+pad.r/2/s,y1=my(la)+(pad.b-pad.t)/2/s;if(quieto)ms=1;
  const d=Math.hypot(x1-V.x,y1-V.y)*256*2**Math.min(V.z,z),h=Math.abs(z-V.z)<1.5&&d>900?Math.min(5,Math.log2(d/500)):0;anim={t0:performance.now(),ms:ms+(h||Math.abs(z-V.z)>5?500:0),x0:V.x,y0:V.y,z0:V.z,x1,y1,z1:z,h,fin}}
function encaja(ps,ms,mz=12.9){const x=ps.map(p=>mx(p.lo)),y=ps.map(p=>my(p.la)),a=Math.min(...x),b=Math.max(...x),c=Math.min(...y),d=Math.max(...y),w=W-pad.r-90,h=Math.max(140,A-pad.t-pad.b-50),z=Math.min(mz,Math.log2(Math.min(w/Math.max(b-a,1e-7),h/Math.max(d-c,1e-7))/256));const Yc=(c+d)/2,la=Math.atan(Math.sinh(Math.PI*(1-2*Yc)))*180/Math.PI;vuela(la,(a+b)/2*360-180,z,ms)}
/* gestos */
const ded=new Map();let iner=null,base=null,mov=0,tap=0;
const at=(px,py,dz)=>{const s=esc(),x=V.x+(px-W/2)/s,y=V.y+(py-A/2)/s;V.z=Math.min(17,Math.max(3.1,V.z+dz));const n=esc();V.x=x-(px-W/2)/n;V.y=y-(py-A/2)/n;sucio=true};
box.addEventListener('pointerdown',e=>{if(e.target.closest('.zo'))return;ded.set(e.pointerId,{x:e.clientX,y:e.clientY});anim=null;iner=null;mov=0;base=null});
addEventListener('pointermove',e=>{const d=ded.get(e.pointerId);if(!d)return;const dx=e.clientX-d.x,dy=e.clientY-d.y;if(ded.size===1){mov+=Math.hypot(dx,dy);if(mov>4){V.x-=dx/esc();V.y-=dy/esc();base={x:dx,y:dy,t:e.timeStamp};sucio=true}d.x=e.clientX;d.y=e.clientY}
  else{const[a,b]=[...ded.values()],l0=Math.hypot(a.x-b.x,a.y-b.y),m0=[(a.x+b.x)/2,(a.y+b.y)/2];d.x=e.clientX;d.y=e.clientY;const l1=Math.hypot(a.x-b.x,a.y-b.y),m1=[(a.x+b.x)/2,(a.y+b.y)/2];V.x-=(m1[0]-m0[0])/esc();V.y-=(m1[1]-m0[1])/esc();const r=box.getBoundingClientRect();at(m1[0]-r.left,m1[1]-r.top,Math.log2(l1/Math.max(20,l0)));mov=99}});
const sube=e=>{if(!ded.delete(e.pointerId))return;if(!ded.size&&base&&e.timeStamp-base.t<60&&!quieto)iner=base;base=null};addEventListener('pointerup',sube);addEventListener('pointercancel',sube);
box.addEventListener('click',e=>{if(mov>8){e.stopPropagation();e.preventDefault()}},true);
box.addEventListener('dblclick',e=>{if(!e.target.closest('button'))vuelaRel(1.4)});
box.addEventListener('wheel',e=>{e.preventDefault();anim=null;const r=box.getBoundingClientRect();at(e.clientX-r.left,e.clientY-r.top,-e.deltaY*(e.ctrlKey?.012:.0028))},{passive:false});
const vuelaRel=dz=>{anim={t0:performance.now(),ms:quieto?1:320,x0:V.x,y0:V.y,z0:V.z,x1:V.x,y1:V.y,z1:Math.min(17,Math.max(3.1,V.z+dz)),h:0}};
const mide=()=>{const r=box.getBoundingClientRect();W=r.width;A=r.height;R=Math.min(2.5,devicePixelRatio||1);cv.width=W*R;cv.height=A*R;pide()};new ResizeObserver(mide).observe(box);mide();requestAnimationFrame(paso);document.fonts?.ready.then(pide);
return{V,vuela,encaja,zoom:vuelaRel,pide,pad,
  pines(l){const vi=new Map(pins.map(p=>[p.id,p]));pins=l.map((q,i)=>{let p=vi.get(q.id);if(p&&p.h!==q.h){p.el.remove();p=null}if(!p){const el=document.createElement('div');el.className='pin';el.innerHTML=q.h;el.style.setProperty('--i',Math.min(i,14));p={id:q.id,h:q.h,el};pinsEl.append(el)}vi.delete(q.id);p.x=mx(q.lo);p.y=my(q.la);p.g=q.g;p.fijo=q.fijo;p.sel=q.sel;p.el.classList.toggle('sel',!!q.sel);p.fu=p.chi=undefined;return p});for(const p of vi.values())p.el.remove();coli=0;pide()},
  ruta(l){ruta=l.map(([a,b])=>arco(a,b));pide()},
  traza(l){tra=l.map(p=>[mx(p.lo),my(p.la)]);pide()},
  avion(a,b,fin){if(quieto)return fin?.();avion={q:arco(a,b),t:0,t0:performance.now(),fin}},
  alMover(f){cb=f},tam:()=>[W,A]}
})();
