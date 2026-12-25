'use strict';
const $=s=>document.querySelector(s),root=document.documentElement;
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
const S={page:'overview',tab:{},step:{},swap:0,mark:null,playing:0,move:!still};
const dark=()=>root.dataset.theme==='dark',page=()=>PAGES.find(p=>p.id===S.page);
const side=()=>{const p=page();return p.list?p:dark()?p.dark:p.light};
const tab=()=>{const t=side().tabs;return t.find(x=>x.k===S.tab[S.page])||t[0]};
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;');
let pinSig='',ok=null,loading=null;
// 3D code loads only when a page needs it, so the overview opens light
const E3=()=>typeof Engine==='undefined'?null:Engine;
function need3d(){if(!loading)loading=(async()=>{if(!E3())for(const f of['../../assets/three.min.js','scenes.js','back-scene.js','engine.js'])await new Promise((y,n)=>{const s=document.createElement('script');s.src=f;s.onload=y;s.onerror=n;document.head.append(s)});ok=Engine.init($('#view'),overlay)})().catch(()=>{ok=false});return loading}
function cover(t){const k=t.cover,L=[...pins()];return`<svg viewBox="0 0 720 720" role="img" aria-label="${esc(t.note)}"><image href="${typeof IMG==='undefined'?`overview-${k}.webp`:IMG[k]}" width="720" height="720"/>${L.map((p,i)=>{const[x,y]=COVER[k][i];return`<g class="pin" data-n="${p[0]}" tabindex="0" role="link" aria-label="${p[0]}: ${p[2]}" transform="translate(${x} ${y})"><circle class="hit" r="20"/><circle r="13.5"/><text class="n" y="5.6">${p[0]}</text><g class="tag"><rect x="19" y="-16" height="32" rx="5" width="10"/><text x="29" y="5.6">${p[2]}</text></g></g>`}).join('')}</svg>`}

function pins(){const t=tab();if(t.swap)return t.swap[S.swap][2];const st=E3()&&Engine.state||{};return typeof t.pins==='function'?t.pins(st):t.pins||[]}
function stop(){clearInterval(S.playing);S.playing=0}
function go(id,push=true){if(!PAGES.some(p=>p.id===id))id='overview';stop();S.page=id;S.swap=0;S.mark=null;if(push&&location.hash!=='#'+id)history.pushState(null,'','#'+id);render();if(innerWidth<900)scrollTo(0,0)}
function menu(){let g='';$('#menu').innerHTML=PAGES.map(p=>{const h=p.group&&p.group!==g?`<h2>${p.group}</h2>`:'';g=p.group;return h+`<button data-page="${p.id}">${p.name}</button>`}).join('');$('#menu').onclick=e=>{const b=e.target.closest('button');if(b)go(b.dataset.page)}}
function render(){
 const p=page(),d=side(),src=!!p.list;document.querySelectorAll('#menu button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===p.id));
 $('#theme').textContent=dark()?'Light view':'Dark view';$('#theme').setAttribute('aria-pressed',dark());$('#kind').textContent=dark()?'For engineers':'';
 $('#src').hidden=!src;$('#aside').hidden=src;$('.under').hidden=src;
 if(src){$('#take').textContent=p.take;$('#src').innerHTML=p.list.map(r=>`<dt>${esc(r[0])}</dt><dd>${r[2]?`<a href="${r[2]}" rel="noopener">${esc(r[1])}</a>`:esc(r[1])}</dd>`).join('');$('#view').hidden=$('#fig').hidden=true;$('#tabs').innerHTML='';$('#bar').innerHTML='';return}
 const t=tab(),v0=t.swap?t.swap[S.swap][1]:t.view,v=v0;if(v&&ok===null){need3d().then(render)}$('#take').textContent=t.take||d.take;
 $('#tabs').innerHTML=d.tabs.length>1?d.tabs.map(x=>`<button data-k="${x.k}" aria-pressed="${x===t}">${x.name}</button>`).join(''):'';
 $('#view').hidden=!v;$('#fig').hidden=!!v;
 if(v&&ok===null){$('#aside').innerHTML=$('#bar').innerHTML=$('#legend').innerHTML='';$('#note').textContent='Loading the model';return}
 if(v){if(ok){Engine.show(v,dark(),(t.take||d.take)+' Drag to turn.');const c=t.steps||t.choose;if(t.steps)Engine.set(t.steps.items[step()][1],true);}else $('#view').textContent='This drawing needs WebGL.'}
 else if(t.cover){$('#fig').innerHTML=cover(t);$('#fig').querySelectorAll('.pin').forEach((g,i)=>{const p=pins()[i],w=g.querySelector('.tag text').getComputedTextLength()+20;g.querySelector('.tag rect').setAttribute('width',w);g.onpointerenter=()=>mark(p[0],1);g.onpointerleave=()=>mark(null,1);g.onclick=()=>go(p[3]);g.onkeydown=e=>{if(e.key==='Enter')go(p[3])}})}
 else{$('#fig').innerHTML=FIGS[t.fig];if(t.steps)$('#fig').dataset.step=step();$('#fig svg').setAttribute('aria-label',t.take||d.take);$('#fig').querySelectorAll('.bd').forEach(b=>{b.onclick=()=>mark(b.dataset.n);b.onpointerenter=()=>mark(b.dataset.n,1);b.onpointerleave=()=>mark(null,1)})}
 $('#legend').innerHTML=(t.legend||[]).map(l=>`<span><i style="background:${l[0]}"></i>${l[1]}</span>`).join('');$('#note').textContent=t.swap?t.swap[S.swap][3]:t.note||'';
 pinSig='';aside();bar()}
function step(){const t=tab(),k=S.page+t.k;return S.step[k]??(t.steps||t.choose).at??0}
function aside(){const p=page(),d=side(),t=tab(),rows=t.rows||d.rows,notes=t.notes||d.notes||[],srcs=t.src||d.src;
 const list=rows?rows.map(r=>[r[0],r[1],r[2]]):pins().filter((q,i,a)=>a.findIndex(x=>x[0]===q[0])===i).map(q=>[q[0],q[2]]).sort((a,b)=>a[0]<b[0]?-1:1);
 $('#aside').innerHTML=(d.facts?`<dl class="facts">${d.facts.map(f=>`<dt>${f[0]}</dt><dd>${f[1]}</dd>`).join('')}</dl>`:'')
 +(list.length?`<ul class="parts">${list.map(r=>`<li data-n="${r[0]}"><button><b>${r[0]}</b><span>${r[1]}${r[2]?`<small>${r[2]}</small>`:''}</span></button></li>`).join('')}</ul>`:'')
 +(t.table?`<table>${t.table.map((r,i)=>`<tr>${r.map(c=>i?`<td>${c}</td>`:`<th>${c}</th>`).join('')}</tr>`).join('')}</table>`:'')
 +(d.bars?`<div class="bars"><span>Concrete tower</span><i style="width:93.5%"></i><span>100</span><span>This building</span><div class="x"><i style="width:93.5%"></i><i style="width:6.5%"></i></div><span>107</span></div>`:'')
 +`<div class="notes">${notes.map(n=>`<div><h3>${n[0]}</h3><p>${n[1]}</p></div>`).join('')}</div>`
 +(srcs?`<details><summary>Where this comes from</summary><p>${srcs}</p></details>`:'')
 +(p.next?`<button id="next"><span>${p.next}</span><span aria-hidden="true">→</span></button>`:'');
 $('#aside').querySelectorAll('.parts li').forEach(li=>{li.onpointerenter=()=>mark(li.dataset.n,1);li.onpointerleave=()=>mark(null,1);li.firstChild.onclick=()=>{const q=pins().find(x=>x[0]===li.dataset.n);if(q&&q[3])go(q[3]);else mark(li.dataset.n)}});
 if(p.next)$('#next').onclick=()=>go(PAGES[PAGES.indexOf(p)+1].id);lit()}
let hover=null;
function mark(n,h){if(h)hover=n;else S.mark=S.mark===n?null:n;lit()}
function lit(){const on=n=>n===hover||n===S.mark;document.querySelectorAll('.parts li').forEach(e=>e.classList.toggle('on',on(e.dataset.n)));document.querySelectorAll('.pin,.bd').forEach(e=>e.classList.toggle('on',on(e.dataset.n)));if(ok&&tab()&&tab().over==='months')Engine.wake()}
function setStep(i,jump){const t=tab(),c=t.steps||t.choose;S.step[S.page+t.k]=t.choose?c.items[i][1]:i;if(t.fig)$('#fig').dataset.step=i;else if(t.steps&&ok)Engine.set(c.items[i][1],jump);bar();aside();pinSig='';if(ok)Engine.wake()}
function play(){const c=tab().steps;if(S.playing){stop();bar();return}let i=step();const f=()=>{if(c.from&&ok&&i>=0&&S.playing&&Object.keys(c.from).some(k=>Math.abs(Engine.state[k]-Engine.goal[k])>.01))return;i=(i+1)%c.items.length;setStep(i);if(i===c.items.length-1){stop();bar()}};if(i===c.items.length-1)i=-1;if(i<0&&c.from&&ok)Engine.set(c.from,true);S.playing=setInterval(f,c.from?900:c.play);f()}
function bar(){const t=tab(),b=[],c=t.steps||t.choose,add=(h,f,p)=>b.push([h,f,p]);
 if(t.steps&&t.steps.play)add(S.playing?'Pause':'Play',play);
 if(c)c.items.forEach((x,i)=>add(x[0],()=>{stop();setStep(i)},t.choose?step()===x[1]:step()===i));
 if(t.swap)t.swap.forEach((x,i)=>add(x[0],()=>{S.swap=i;S.mark=null;render()},S.swap===i));
 if(t.play)add(S.run?t.play[1]:t.play[0],()=>{S.run=!S.run;if(ok)Engine.set({run:S.run?1:0});bar()},!!S.run);
 if(['rain','sound'].includes(t.over)&&!still&&ok)add(S.move?'Pause '+(t.over==='rain'?'rain':'waves'):'Start '+(t.over==='rain'?'rain':'waves'),()=>{S.move=!S.move;bar();Engine.wake()});
 const el=$('#bar');el.innerHTML=(t.steps&&t.steps.label?`<span>${t.steps.label}</span>`:'')+b.map((x,i)=>`<button data-i="${i}"${x[2]!==undefined?` aria-pressed="${x[2]}"`:''}>${x[0]}</button>`).join('')+(t.slide?`<label>${t.slide[0]}<input type="range" min="0" max="1" step=".01" value="${ok&&Engine.state?Engine.state[t.slide[1]]:0}"></label>`:'')+(t.fig||t.cover?'':`${b.length||t.slide?'<span class="sep"></span>':''}<button data-r>Reset view</button>`);
 el.querySelectorAll('[data-i]').forEach(x=>x.onclick=()=>b[x.dataset.i][1]());const r=el.querySelector('[data-r]');if(r)r.onclick=()=>ok&&Engine.reset();const s=el.querySelector('input');if(s)s.oninput=()=>ok&&Engine.set({[t.slide[1]]:+s.value},true)}

// —— drawing on top of the model ——
const n1=v=>v.toFixed(1),ln=(a,b,w=2,x='')=>`<path d="M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}" stroke="var(--ink)" stroke-width="${w}" fill="none" ${x}/>`;
function arr(a,b,w=2){const d=Math.hypot(b[0]-a[0],b[1]-a[1]);if(d<4)return'';const u=(b[0]-a[0])/d,v=(b[1]-a[1])/d,h=Math.min(11,d*.6),q=[b[0]-u*h,b[1]-v*h];return ln(a,q,w)+`<path d="M${n1(b[0])} ${n1(b[1])}L${n1(q[0]-v*h*.42)} ${n1(q[1]+u*h*.42)}L${n1(q[0]+v*h*.42)} ${n1(q[1]-u*h*.42)}Z" fill="var(--ink)"/>`}
const tx=(p,s,a='start',x=0,y=0)=>`<text x="${n1(p[0]+x)}" y="${n1(p[1]+y)}" text-anchor="${a}" paint-order="stroke" stroke="var(--bg)" stroke-width="4" stroke-linejoin="round">${s}</text>`;
const rnd=i=>{const x=Math.sin(i*127.1+3.7)*43758.5453;return x-Math.floor(x)};
const J=(...p)=>Engine.project(p),M=(k,x,y,z,part)=>Engine.project([x/k,y/k,z/k],part);
const OVER={
 path(st){if(st.a>.04)return'';let o=arr(M(20,0,520,0),M(20,0,-250,0),3);for(const s of[-1,1]){const a=[M(20,0,84,s*215),M(20,0,84,s*88)];o+=ln(...a,2)+arr(a[1],M(20,0,18,s*88),2)}return o},
 wind(st){let o='';for(const n of[17,12,7])o+=arr(J(-13,FL(n),1),J(-3.4,FL(n),1));o+=tx(J(-13,FL(17),1),'Wind','start',0,-10);for(const m of[14.4,40.3])o+=arr(J(m,43,15.44),J(m,3,15.44));return o},
 sound(st,t){const v=step()==='v',s=Engine.size[2]/125,p=v?M(125,1050,4408,4790):M(125,1060,2814,1700),dir=v?180:90;let o='';for(let i=0;i<4;i++){const k=S.move?((t*.55+i/4)%1):(i+.6)/4,r=(v?170:60)*s+k*(v?1500:1000)*s,a=(dir-24)*Math.PI/180,b=(dir+24)*Math.PI/180;o+=`<path d="M${n1(p[0]+r*Math.cos(a))} ${n1(p[1]+r*Math.sin(a))}A${n1(r)} ${n1(r)} 0 0 1 ${n1(p[0]+r*Math.cos(b))} ${n1(p[1]+r*Math.sin(b))}" fill="none" stroke="var(--ink)" stroke-width="2" stroke-linecap="round" opacity="${n1((1-k)*Math.min(1,k*6))}"/>`}
  return o+tx(M(125,1530,1290,1480),'You','middle',0,-14)},
 rain(st,t){let o='';const T=RAIN,q=S.move?t:.35,L=(a,b,w)=>`M${n1(a[0])} ${n1(a[1])}L${n1(b[0])} ${n1(b[1])}`;let d='',e='';
  for(let i=0;i<90;i++){const k=(rnd(i)+q*.9)%1,p=M(125,rnd(i+200)*2900,T.top,rnd(i+400)*5700),y=p[1]-(1-k)*150,x=p[0]+(1-k)*24;d+=L([x,y],[x+2.2,y-14])}
  const drip=(y0,y1,z0,z1,n,s)=>{for(let i=0;i<n;i++){const k=(rnd(i+s)+q*.8)%1,z=z0+(z1-z0)*rnd(i+s+50),x=40+380*rnd(i+s+90),y=y0+(y1-y0)*k*k,a=M(125,x,y,z);e+=L(a,[a[0],a[1]+8])}};
  drip(T.b1,T.f1,300,5300,26,600);if(st.t<.5)drip(T.b2,T.f2,300,5300,20,900);
  return`<path d="${d}" stroke="#3F6F87" stroke-width="1.3" stroke-opacity=".6" stroke-linecap="round"/><path d="${e}" stroke="#2F6F93" stroke-width="1.8" stroke-linecap="round"/>`+tx(M(125,0,T.top,0),'Rain','end',-14,-60)},
 why(st){const h=10-2*ease(st.a)-2*ease(st.c),a=J(0,10,-3),b=J(0,10,4.6),c=J(0,h,3.6),e=J(0,10,3.6);return ln(a,b,1.5,'stroke-dasharray="6 5"')+arr(e,c,2.5)+tx(b,'Level as designed','start',8,4)},
 gap(st){const z=8.6+4.2,top=17*HT,y=lev(19,ease(st.d),ease(st.s)),a=J(0,top,5),b=J(0,top,z+3.4),c=J(0,y,z),e=J(0,y,z+3.4),m=J(0,top,z+2.3),n=J(0,y,z+2.3);const g=(top-y)*10;return ln(a,b,1.5,'stroke-dasharray="6 5"')+(g>1?ln(c,e,1.5)+arr(m,n,2.5)+tx([b[0],(m[1]+n[1])/2],`${g>24.5&&g<47.5?'':'about '}${Math.round(g)} mm`,'start',5,5):'')+tx(b,'Planned roof level','start',5,-6)}};
const RAIN={top:5580,b1:5411,f1:2810,b2:2601,f2:0};
let layer=null,pl=null;
function overlay(t){const v=$('#ov');if($('#view').hidden)return false;const T=tab(),st=Engine.state;if(!layer){v.innerHTML='<g></g><g></g>';[layer,pl]=v.children}
 layer.innerHTML=OVER[T.over]&&(!T.swap)?OVER[T.over](st,t):'';
 const P=pins(),sig=S.page+T.k+S.swap+dark()+P.map(p=>p[0]+p[2]).join();
 if(sig!==pinSig){pinSig=sig;pl.innerHTML=P.map((p,i)=>`<g class="pin" data-n="${p[0]}" tabindex="0" role="button" aria-label="${p[0]}: ${p[2]}"><circle class="hit" r="16"/><circle r="11"/><text class="n" y="4.6">${p[0]}</text><g class="tag"><rect x="16" y="-13" height="26" rx="4" width="10"/><text x="24" y="4.6">${p[2]}</text></g></g>`).join('');
  [...pl.children].forEach((g,i)=>{const p=P[i];g.onpointerenter=()=>mark(p[0],1);g.onpointerleave=()=>mark(null,1);g.onclick=()=>p[3]?go(p[3]):mark(p[0]);g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();g.onclick()}};const w=g.querySelector('.tag text').getComputedTextLength()+16;g._w=w;g.querySelector('.tag rect').setAttribute('width',w)});
  aside();lit()}
 const pick=T.choose&&S.page==='settle'?step():'';
 [...pl.children].forEach((g,i)=>{const p=P[i],q=Engine.project(p[1],p[4]);g.setAttribute('transform',`translate(${n1(q[0])} ${n1(q[1])})`);const flip=q[0]+g._w+20>Engine.size[0];g.querySelector('.tag').setAttribute('transform',flip?`translate(${-g._w-32} 0)`:'');g.classList.toggle('dim',!!pick&&!pick.includes(p[0]))});
 return S.move&&['rain','sound'].includes(T.over)}
$('#tabs').onclick=e=>{const b=e.target.closest('button');if(b){stop();S.tab[S.page]=b.dataset.k;S.swap=0;S.mark=null;render()}};
$('#theme').onclick=()=>{stop();S.mark=null;root.dataset.theme=dark()?'light':'dark';render()};
