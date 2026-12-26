'use strict';
/* Three pages added 2026-12-26: Making the arch, Thrust and uplift, Fire.
   Lengths m unless noted, forces kN. */
const small=()=>W<560;
const dimH=(a,b,t,c='var(--text)')=>line(a,b,'var(--mute)',.9)+circ(a,2,'var(--mute)')+circ(b,2,'var(--mute)')+label((a[0]+b[0])/2,(a[1]+b[1])/2+4,t,c);
const box4=(x,y,w,h,f,s='var(--line)',k=.9,x2='')=>poly([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],f,s,k,x2);

/* ---- making the arch ---- */
const HALF={len:13.8,wide:2.8,right:[11.7,2.3]},ROAD=[2.55,4];
function boardsDraw(){const sm=small(),cw=W/4,top=H*(sm?.5:.56),n=8,t=sm?2.4:Math.min(5,cw*.024),w=cw-(sm?8:24)-1.12*n*(t+1),rise=w*.15;let s='';
 const cut=x=>{const a=Math.abs(2*x/w);return n*t*.42*a*a;};
 const board=(cx,cy,r,o,f='var(--timber)',saw=0,o2=o+t)=>{const R=r?(w*w/4+r*r)/(2*r):0,q=e=>[...Array(25)].map((_,i)=>{const x=-w/2+w*i/24,y=R?Math.sqrt(R*R-x*x)-(R-r):0,l=R?Math.hypot(x,y+R-r):1,u=R?[x/l,(y+R-r)/l]:[0,1];return[cx+x+u[0]*e,cy-y-u[1]*e];});if(!saw)return poly(q(o).concat(q(o2).reverse()),f,'var(--timberline)',.8);const a=[],b=[];for(let i=0;i<=80;i++){const x=-w/2+w*i/80,c=cut(x);if(c>=o2-.05)continue;const l=Math.hypot(x,Math.sqrt(R*R-x*x)),e=(k)=>{const v=[x/l,Math.sqrt(R*R-x*x)/l];return[cx+x+v[0]*k,cy-(Math.sqrt(R*R-x*x)-(R-r))-v[1]*k];};a.push(e(Math.max(o,c)));b.push(e(o2));}return poly(a.concat(b.reverse()),f,'var(--timberline)',.8);};
 const cap=sm?['1 Boards','2 Bend, glue','3 Even depth','4 Saw']:['1. Thin flat boards','2. Bend over a form, with glue','3. Glue sets: even depth','4. Saw one edge: depth varies'],cy=top*.68;
 for(let j=0;j<4;j++){const cx=cw*(j+.5);if(j===3)s+=board(cx,cy,rise,0,'none',0,n*t).replace('/>',' stroke-dasharray="4 3"/>');if(j===0)for(let i=0;i<n;i++)s+=board(cx,cy+(sm?6:10),0,i*(t+(sm?3:4.5)));
  else{if(j===1){const R=(w*w/4+rise*rise)/(2*rise),a=[...Array(25)].map((_,i)=>{const x=-w/2+w*i/24;return[cx+x,cy-(Math.sqrt(R*R-x*x)-(R-rise))];});s+=poly(a.concat([[cx+w/2,cy+(sm?12:18)],[cx-w/2,cy+(sm?12:18)]]),'var(--conc)','var(--line)',.8);}
   for(let i=0;i<n;i++)s+=board(cx,cy,rise,i*(t+(j===1?1:0)),'var(--timber)',j===3?1:0);if(j===1)for(const k of[-.3,0,.3])s+=arrow([cx+w*k,cy-rise-n*(t+1)-(sm?34:52)],[cx+w*k,cy-rise*(1-k*k*3.4)-n*(t+1)-4],'var(--ink)',1.4);}
  s+=txt(cx,top-(sm?8:22),cap[j],'var(--text)');if(j<3)s+=arrow([cw*(j+1)-(sm?5:12),top-(sm?28:52)],[cw*(j+1)+(sm?6:14),top-(sm?28:52)],'var(--text)',1.3);}
 s+=line([sm?8:20,top],[W-(sm?8:20),top],'var(--soft)',1);
 const m=sm?W-32:Math.min(620,W-60);return s+bars((W-m)/2,top+(sm?26:36),m,H-top-(sm?30:44),sm?'Bending one board to a 6 m radius':'How hard the wood is stretched when one board is bent to a 6 m radius',[['Board 15 mm thick, as drawn for this arch',15.8,'16 MPa','var(--line)'],['Board 40 mm thick, a common size for straight beams',42,'42 MPa','var(--hot)']],42,sm);}
function travelDraw(){const sm=small(),h1=H*(sm?.42:.5);let s='';
 /* one half, turned into its narrowest box */
 const X=E.X.slice(0,61),o=off(E.X,i=>-E.h[i]/2).slice(0,61),n=off(E.X,i=>E.h[i]/2).slice(0,61),P=o.concat([...n].reverse());let best=null;
 for(let d=0;d<180;d+=.5){const a=d*Math.PI/180,c=Math.cos(a),k=Math.sin(a),u=P.map(p=>p[0]*c+p[1]*k),v=P.map(p=>-p[0]*k+p[1]*c),wd=Math.max(...v)-Math.min(...v);if(!best||wd<best.wd)best={wd,c,k,u0:Math.min(...u),u1:Math.max(...u),v0:Math.min(...v),v1:Math.max(...v)};}
 const L=best.u1-best.u0,D_=best.wd,T0=fitIn(W,h1,[0,L,0,D_],sm?[34,58,26,44]:[40,90,34,70]);const flip=best.v0+best.v1,mid=P[30],vm=-mid[0]*best.k+mid[1]*best.c,up=vm>flip/2;
 const T=p=>{const u=p[0]*best.c+p[1]*best.k,v=-p[0]*best.k+p[1]*best.c;return T0([u-best.u0,up?v-best.v0:best.v1-v]);};
 s+=box4(...T0([0,D_]),L*T0.s,D_*T0.s,'none','var(--mute)',1,'stroke-dasharray="5 4"')+poly(P.map(T),'var(--timber)','var(--timberline)',1.1);
 s+=dimH([T0([0,0])[0],T0([0,0])[1]+16],[T0([L,0])[0],T0([0,0])[1]+16],`${f1(HALF.len)} m`)+line(...[[L,0],[L,D_]].map(p=>[T0(p)[0]+12,T0(p)[1]]),'var(--mute)',.9)+label(T0([L,0])[0]+18,T0([0,D_/2])[1]+4,`${f1(HALF.wide)} m`,'var(--text)','start');
 {const y=T0([0,0])[1]+(sm?26:32),x=T0([0,0])[0];s+=box4(x,y,13.6*T0.s,sm?4:6,'var(--steel)')+txt(x,y+(sm?18:22),sm?'13.6 m trailer bed: 0.2 m sticks out':'Common trailer bed, 13.6 m. The timber sticks out 0.2 m; up to 1.5 m at the back is allowed.','var(--text)','start');}
 s+=txt(sm?14:22,sm?18:24,'One half of an arch, seen from the side','var(--ink)','start','class="big"')+line([sm?8:20,h1+8],[W-(sm?8:20),h1+8],'var(--soft)',1);
 /* seen from behind the lorry, true proportions */
 const h2=H-h1-8,sc=Math.min((h2-(sm?74:78))/4.05,W/3/4.4),base=H-(sm?34:32),gy=z=>base-z*sc;
 s+=txt(sm?14:22,h1+(sm?28:34),sm?'Seen from behind the lorry':'Seen from behind the lorry: German limit without a permit, 2.55 m wide and 4.0 m high','var(--ink)','start','class="big"');
 [sm?'Flat: too wide':'Lying flat: 2.8 m, too wide',sm?'Upright: tight':'Upright: just fits, bed below 1.2 m',sm?'Leaning: fits':'Leaning 30°: fits'].forEach((c,m)=>{const cx=W*(m*2+1)/6,bx=z=>cx+z*sc,deck=1.15;
  s+=box4(bx(-1.05),gy(.95),.32*sc,.95*sc,'var(--compression)','none')+box4(bx(.73),gy(.95),.32*sc,.95*sc,'var(--compression)','none')+box4(bx(-1.27),gy(deck),2.54*sc,.18*sc,'var(--steel)');
  if(m===0){for(let i=0;i<6;i++)s+=box4(bx(-1.4),gy(deck+.2+i*.2),2.8*sc,.12*sc,'var(--timber)','var(--timberline)',.8);for(const k of[-1,1])s+=box4(k<0?bx(-1.4):bx(1.275),gy(deck+1.2),.125*sc,1.12*sc,'var(--hot)','none');}
  if(m===1)for(const x of[-.75,-.45,-.15,.15,.45,.75])s+=box4(bx(x-.06),gy(deck+2.8),.12*sc,2.8*sc,'var(--timber)','var(--timberline)',.8);
  if(m===2){const q=(x,z)=>[bx(x),gy(deck+z)],S=.5,C=.866;s+=poly([q(-.26,0),q(1.12,0),q(1.12,2.36)],'none','var(--compression)',1.6);for(let i=0;i<6;i++){const x=-1.1+i*.139,z=.06;s+=poly([q(x,z),q(x+.12*C,z-.12*S),q(x+.12*C+2.8*S,z-.12*S+2.8*C),q(x+2.8*S,z+2.8*C)],'var(--timber)','var(--timberline)',.8);}}
  s+=box4(bx(-1.275),gy(4),2.55*sc,4*sc,'none','var(--ink)',1.2,'stroke-dasharray="5 4"')+line([bx(-2),base],[bx(2),base],'var(--soft)',1)+txt(cx,base+20,c,m?'var(--text)':'var(--hot)');});
 return s;}
pages.make={title:'Making the arch',
 take:()=>[['Thin boards are glued while bent, so they hold the curve. Then one edge is sawn to shape.',dark()?'The tightest radius sets the largest board thickness.':'Find the tightest curve first. It decides how thin the boards must be.'],['Half an arch is not too long for a normal lorry. Lying flat, it is too wide.',dark()?'Rear overhang 0.2 m, limit 1.5 m. Width 2.8 m, limit 2.55 m.':'Check the height of the curve as well as the length when you choose where to split.']][st.view],
 draw:()=>st.view?travelDraw():boardsDraw(),
 aside(){const go=`<p><button data-page="bent">See how the glass is bent</button></p>`;
  if(st.view===0)return dark()?table(['Board','Stress at R 6 m','R / t'],[15,33,40].map(t=>row(t===15,`${t} mm`,`${f0(12600*t/12000)} MPa`,f0(6000/t))))+seg('','<p class="note">One board bent dry and elastic: Et / 2R, E = 12.6 GPa mean. Before creep and relaxation, so an upper value. Average radius about 6 m in the upper part, about 4 m at the crown.</p>')+seg('Layers','<dl><dt>Board, measured</dt><dd>about 15 mm</dd><dt>Depth, published</dt><dd>160 to 530 mm</dd><dt>Depth, measured</dt><dd>380 to 530 mm</dd><dt>Boards in the depth</dt><dd>about 25 to 35</dd></dl><p>Glue makes 30 boards about 30² = 900 times as stiff as the same boards loose, so the stack hardly springs back.</p>')+seg('The sawn edge','<p>It meets the grain at up to about 3°. EN 1995-1-1, 6.4.2 then lowers bending strength at that edge: about 4% in compression, 14% in tension, for GL28h. Not in my other checks.</p>')+seg('Not found','<p>Glue, press, strength class, which edge was sawn, and where the depth is 160 mm.</p>')+go
   :metric('about 30','boards','in the depth, each about 15 mm thick.')+seg('Same idea as the glass','<p>Loose boards slide and bend easily. Glue locks them in the curve. Laminated glass works the same way.</p>')+seg('Why saw it','<p>Pressing gives an even depth. This arch is deepest at its shoulders, where it bends most.</p>')+go;
  return dark()?table(['One half','Length','Width','Weight'],[row(1,'Level foot','13.8 m','2.8 m','410–500 kg'),row(0,'Raised foot','11.7 m','2.3 m','360–430 kg')])+seg('','<p class="note">Smallest box around each half, timber only. Density assumed 500 to 600 kg/m³.</p>')+seg('Whole hall','<dl><dt>Halves</dt><dd>39 × 2 = 78</dd><dt>Timber in the arches</dt><dd>about 62 m³</dd></dl><p class="note">The glass maker counts 78 timber members. That these are halves is my reading.</p>')+seg('Road limit','<p>§ 22 StVO, vehicle with load: 2.55 m wide, 4.0 m high, 20.75 m long, 1.5 m past the back. A 16.5 m lorry with 0.2 m overhang is 16.7 m.</p><p>Leaning at 30°, six halves take 2.2 m of width and 2.5 m of height.</p>')+seg('Not found','<p>Actual route, trailer, packing and lifting points.</p>')
   :metric('13.8 m','long','That is 0.2 m more than a common trailer bed. German rules allow this without a permit.')+seg('Width decides','<p>Flat, it needs a permit. Upright or leaning, it can fit, but needs support along its length.</p>')+seg('','<p>I think there are 78 halves, two per arch. I found no record of how they travelled.</p>');},
 legend:()=>st.view?legend(['var(--timber)','Timber',';border-top-width:8px'],['var(--ink)','Road limit without a permit',';border-top-style:dashed'],['var(--hot)','Over the limit',';border-top-width:8px']):legend(['var(--timber)','Timber board',';border-top-width:8px'],['var(--conc)','Form',';border-top-width:8px']),
 extreme:()=>st.view?'Lorries drawn to scale, loading is my sketch':'Steps not to scale, fewer boards shown',
 status:()=>st.view?'Sizes worked out from an arch shape measured on a small-scale drawing. Weights use an assumed timber density.':'A common way to make curved timber with a changing depth, not a record of this job. Board thickness measured on the published 1:5 detail.',
 bar:()=>['Bending the boards','Moving the halves'].map((t,i)=>btn(t,'view',i,st.view===i)).join('')};

/* ---- thrust and uplift ---- */
const FLOOR=-.89,UP=[[12.4,8.1],[9.8,9.1]];
function feetDraw(){const v=st.view,up=v>0,s_=up?Uv:E,sm=small(),T=fit([-10.4,up?13.6:10.4,-2.7,13.1],sm?[8,6,8,6]:[10,10,10,10]);let s='';const c=(q)=>poly(q.map(T),'var(--conc)','var(--line)',.9);
 const z=FLOOR;s+=line(T([-10.4,z]),T([-7.45,z]),'var(--line)',1)+line(T([up?8.35:7.45,z]),T([up?13.6:10.4,z]),'var(--line)',1);
 const base=[[-7.45,z+.81],[-7.05,z+.81],[-7.05,z],[-4.6,z],[-4.6,z-.65],[4.6,z-.65],[4.6,z]];s+=c(up?base.concat([[8.05,z],[8.05,1.73],[6.9,1.73],[6.9,2.36],[7.35,2.36],[7.35,2.06],[13.3,2.06],[13.3,1.73],[8.35,1.73],[8.35,z-.33],[5,z-.33],[5,z-1],[-5,z-1],[-5,z-.33],[-7.45,z-.33]]):base.concat([[7.05,z],[7.05,z+.81],[7.45,z+.81],[7.45,z-.33],[5,z-.33],[5,z-1],[-5,z-1],[-5,z-.33],[-7.45,z-.33]]));
 s+=timber(s_.X,s_.h,T);const A=s_.X[0],B=s_.X.at(-1);
 if(v<2){const R=s_.cases.fullG.R,X=s_.X;for(let i=4;i<X.length-2;i+=5){const q=nrm(X,i);if(Math.abs(q[0])>.866)continue;const u=.15+s_.h[i]/2/Math.abs(q[1]);s+=arrow(T([X[i][0],X[i][1]+u+1.1]),T([X[i][0],X[i][1]+u]),'var(--line)',1.3);}
  const k=.062;[[A,-R[0],R[1],-1],[B,-R[2],R[3],1]].forEach(([p,h,w,d])=>{const Hh=Math.abs(h)*k*2,a=T(p);s+=arrow([a[0]+d*7,a[1]],T([p[0]+d*Hh+d*.4,p[1]]),'var(--hot)',3);const e=T([p[0]+d*(Hh+.4),p[1]]);s+=sm?label(e[0],e[1]+(d>0&&up?-14:-14),`${f0(Math.abs(h))} kN`,'var(--hot)'):label(e[0],e[1]-16,`${f0(Math.abs(h))} kN out`,'var(--hot)');});
  if(v===0){const y=z-.17,y2=z-.83;s+=path([[-7.25,z+.6],[-7.25,y],[-4.8,y],[-4.8,y2],[4.8,y2],[4.8,y],[7.25,y],[7.25,z+.6]].map(T),'var(--rust)',2,'stroke-dasharray="6 4"')+label(...T([0,z-1.45]),sm?'Possible tie':'The base could tie both feet together','var(--rust)');}
  else{const r=-R[2]/R[3],e=[B[0]+(B[1]-z)*r,z];s+=path([[B[0]-r*2.2,B[1]+2.2],B].map(T),'var(--compression)',1.3,'stroke-dasharray="6 4"')+arrow(T(B),T(e),'var(--compression)',2.6)+line(T([e[0]+.05,z-.1]),T([e[0]+.5,-1.75]),'var(--mute)',.9)+label(T([13.5,0])[0],T([0,-1.9])[1]+4,sm?'Aims here':'Weight and push together aim here','var(--ink)','end');}}
 else{for(let i=5;i<s_.X.length-2;i+=7){const p=s_.X[i],n=nrm(s_.X,i),a=s_.h[i]/2+.25;s+=arrow(T([p[0]-n[0]*a,p[1]-n[1]*a]),T([p[0]-n[0]*(a+1.15),p[1]-n[1]*(a+1.15)]),'var(--line)',1.6);}
  s+=label(...T([0,6.2]),T.s*10.4<330?'Wind blows in':'Wind blows in through the open end and pushes outward','var(--text)');
  [[A,UP[0],-1],[B,UP[1],1]].forEach(([p,[g,w],d])=>{const k=.24,x=d<0?-9.35:8.9,y0=p[1]+(d<0?.3:.6);s+=arrow(T([x,y0+g*k]),T([x,y0]),'var(--compression)',3)+arrow(T([x+d*.75,y0]),T([x+d*.75,y0+w*k]),'var(--hot)',3);const a=T([x+d*.4,y0+g*k]);s+=sm?label(a[0],a[1]-10,`${f0(g)} / ${f0(w)}`):label(a[0]+(d<0?14:0),a[1]-32,`Weight ${f0(g)} kN`,'var(--ink)')+label(a[0]+(d<0?14:0),a[1]-10,`Wind ${f0(w)} kN`,'var(--hot)');});}
 for(const p of[A,B,s_.X[s_.k]])s+=hinge(T,p);return s;}
pages.feet={title:'Thrust and uplift',
 take:()=>[['In full snow each foot pushes about 13 kN outward. The concrete has to hold it.',dark()?'Along the hall that is 10.6 kN per metre of footing on each side.':'An arch always needs something to push against. Draw the base together with the arch.'],
  ['A raised foot pushes 14 kN outward. The wall stands close to where that push reaches the floor.','Work out where the push reaches the ground before placing the wall.'],
  ['Wind blowing into the open hall could cancel most of the weight on a raised foot.',dark()?'With 0.9 self-weight and 1.5 wind, a raised foot sees about 5 kN of net uplift.':'Design the foot to hold the arch down as well as up.']][st.view],
 draw:feetDraw,
 aside(){const v=st.view,a=E.cases.fullG.R,b=Uv.cases.fullG.R;
  if(dark()){const t=table(['Self + full snow, kN','Out','Down'],[row(v===0,'Level foot',f1(a[0]),f1(a[1])),row(0,'Raised arch, low foot',f1(b[0]),f1(b[1])),row(v===1,'Raised arch, high foot',f1(-b[2]),f1(b[3]))]);
   if(v===0)return t+seg('Where it can go','<p>The published section shows one unbroken base from side to side. It could act as a tie and close the 12.7 kN within itself. Friction and soil could also help. Which one the engineers used is not published.</p>')+seg('Not checked','<p>Reinforcement, the step down into the pit, sliding, soil.</p>');
   if(v===1)return t+seg('Line of thrust','<p>Slope 14.0 / 34.4. It meets the floor 1.4 m outside the hinge, within about 0.3 m of the wall centreline. In self-weight alone, 0.9 m.</p><p>The thrust alone would put 47 kNm per arch at floor level. The vertical load, about 1.1 m inside the wall, bends it the other way.</p>')+seg('Other help','<p>The foot stands on the edge of a roof slab. Walls square to the hall below it could take the push too.</p>')+seg('Not checked','<p>Slab edge, wall, reinforcement. Section read to about ± 0.1 m.</p>');
   return table(['Net foot force, kN','1.0 G + W','0.9 G + 1.5 W'],[row(0,'Side wind, nothing inside','6.1','3.2'),row(0,'Side wind, inside +0.7','1.8','−3.2'),row(1,'Along the hall, inside +0.7','0.7','−4.9')])+seg('','<p class="note">Lowest foot of both arch types. Minus means uplift. G is self-weight with glass, W is wind.</p>')+seg('Assumed pressures','<p>q<sub>p</sub> 0.67 kN/m². Along the hall: 0.8 suction outside plus 0.7 pressure inside, even over the arch. Meant as a high value.</p>')+seg('Why it is only a guess','<p>With two sides open, EN 1991-1-4, 7.2.9 (2) says its internal pressure rules do not apply. A real project needs its own wind study.</p>');}
  if(v===0)return metric(f0(a[0]),'kN outward','at each foot, in full snow and self-weight.',1)+seg('Why it pushes','<p>Lean two cards against each other and their feet slide apart. The two halves of an arch do the same.</p>')+seg('What can hold it','<p>The drawn base runs unbroken from one side to the other, so it could work as a tie. This is my reading.</p>');
  if(v===1)return metric(f0(-b[2]),'kN outward','at each raised foot, in full snow and self-weight.',1)+seg('A simple move','<p>The wall is not under the foot. It stands about 1 m further out, where the slanted push comes down.</p>')+seg('','<p>Other loads slant differently, so the wall and the slab still have to bend a little.</p>');
  return metric('10 against 9','kN','A raised foot carries about 10 kN of weight. Strong wind could lift with about 9 kN.',1)+seg('Why the open ends matter','<p>Wind sucks on the outside of the glass. Blowing in through the open end, it also pushes from inside.</p>')+seg('','<p>I assumed high wind values. A real project needs its own wind study.</p>');},
 legend:()=>[legend(['var(--hot)','Outward push',';border-top-width:4px'],['var(--rust)','Possible tie',';border-top-style:dashed'],['var(--line)','Snow']),legend(['var(--hot)','Outward push',';border-top-width:4px'],['var(--compression)','Weight and push together',';border-top-width:4px'],['var(--line)','Snow']),legend(['var(--compression)','Weight, down',';border-top-width:4px'],['var(--hot)','Wind, up',';border-top-width:4px'],['var(--line)','Wind on the glass'])][st.view],
 extreme:()=>st.view===2?'Forces at the feet, one arch, unfactored':'Forces on the concrete, one arch, unfactored',
 status:()=>'Assumed: ground snow 5.0 kN/m², peak wind pressure 0.67 kN/m². Arch and concrete measured from small-scale sections. Concrete, anchors and soil not checked.',
 bar:()=>['Level feet','Raised foot','Wind lifts'].map((t,i)=>btn(t,'view',i,st.view===i)).join('')};

/* ---- fire ---- */
/* Euler load of a straight strut, b x 400 mm, after t minutes of standard fire on four sides. */
const SQ=26.2,lost=t=>.7*t+7*Math.min(1,t/20),left=t=>Math.max(0,120-2*lost(t)),resist=(b,L,t)=>{const w=b-2*lost(t),h=400-2*lost(t);return w<=0?0:Math.PI**2*10.5e6*(t>0?1.15:1)*h*w**3/12*1e-12/L**2;},until=(b,L)=>{let t=0;while(resist(b,L,t+.1)>SQ)t+=.1;return t;};
const kn=v=>v<1?'below 1':f0(v);st.burn=30;
const FSPOT=[['Open ends','Wide openings let people walk out and hot smoke escape. They also let wind feed the fire.'],['Control room','Switch cabinets stand here. An automatic detector watches them.'],['Fire wall','Concrete, between the hall and the office building.'],['Steel struts','They keep the thin arches from bowing sideways. I found nothing published on how they are protected.']];
function burnDraw(){const sm=small(),t=st.burn,LW=sm?W:W*.4,LH=sm?H*.46:H,T=fitIn(LW,LH,[-150,150,-250,250],sm?[12,8,12,8]:[22,8,22,8]);let s='';
 const r=(b,h,f,k,w,x)=>poly([[-b/2,-h/2],[b/2,-h/2],[b/2,h/2],[-b/2,h/2]].map(T),f,k,w,x),c=.7*t,d=lost(t);
 for(const k of[-1,1])s+=poly([[k*60,-30],[k*146,-30],[k*146,30],[k*60,30]].map(T),'var(--steel)','var(--line)',.9);
 s+=label(T([66,0])[0],T([0,46])[1],'Steel strut','var(--text)','start');
 s+=r(120,400,t?'var(--rubber)':'var(--timber)',t?'none':'var(--timberline)',1);
 if(t)s+=r(120-2*c,400-2*c,'var(--moment)','none',0)+r(120-2*d,400-2*d,'var(--timber)','var(--timberline)',1)+r(120,400,'none','var(--line)',1,'stroke-dasharray="4 3"');
 for(let y=-185;y<200;y+=15)if(Math.abs(y)<196-d)s+=line(T([-60+d,y]),T([60-d,y]),'var(--timberline)',.45);
 const y1=T([0,226])[1],y2=T([0,-226])[1];s+=dimH([T([-60,0])[0],y1],[T([60,0])[0],y1],'120 mm');
 if(t){for(const k of[-1,1]){const x=T([k*(60-d),0])[0];s+=line([x,T([0,-200+d])[1]],[x,y2],'var(--mute)',.7);}s+=label(T([0,0])[0],y2+4,`${f0(120-2*d)} mm left`,'var(--ink)');}
 /* chart */
 const x0=sm?34:LW+48,x1=W-(sm?14:22),yT=sm?LH+38:H*.17,yB=H-(sm?38:H*.17),MX=100,px=m=>x0+(x1-x0)*m/60,py=v=>yB-(yB-yT)*Math.min(v,MX)/MX;
 s+=txt(sm?8:x0-26,yT-(sm?20:26),sm?'Squeeze it can take, kN':'Squeeze it can take before it bows, kN','var(--ink)','start','class="big"');
 for(const v of[0,50,100])s+=line([x0,py(v)],[x1,py(v)],'var(--grid)',1)+txt(x0-7,py(v)+4,String(v),'var(--mute)','end');
 for(const m of[0,15,30,45,60])s+=txt(px(m),yB+18,m===60&&!sm?'60 min':String(m),'var(--mute)',m===60?'end':'middle');
 s+=poly([[x0,py(0)],[x1,py(0)],[x1,py(SQ)],[x0,py(SQ)]],'var(--ground)','none',0)+line([x0,py(SQ)],[x1,py(SQ)],'var(--line)',1.6)+txt(x1-4,py(SQ)-7,sm?'Needed: 26':'Squeeze in the arch: 26','var(--text)','end');
 const curve=(L,col,x)=>{const q=[];for(let m=.01;m<=60;m+=.25){const v=resist(120,L,m);if(v<=MX)q.push([px(m),py(v)]);}return path(q,col,2.4,x);};
 s+=curve(4.85,'var(--ink)','')+curve(14.8,'var(--hot)','stroke-dasharray="6 4"');
 s+=txt(px(20.5),py(88),'Struts hold','var(--ink)','start')+txt(px(13),py(16),'Struts gone','var(--hot)','start');
 s+=line([px(t),yT-4],[px(t),yB],'var(--blue)',1.2);for(const[L,col]of[[4.85,'var(--ink)'],[14.8,'var(--hot)']]){const v=resist(120,L,t);if(v<=MX)s+=circ([px(t),py(v)],4.5,'var(--bg)',col,2);}
 return s;}
function hallFireDraw(){const F=camera(null,small()?[40,14,40,14]:[54,40,44,40]),near=F.near<0?-1.2:46.8,out=(y,k)=>[-5.5,5.5].map(x=>arrow(F([x,y-k*2,.2]),F([x,y+k*3.2,.2]),'var(--blue)',2.4)).join(''),ends=[[-1,-1],[46.6,1]];if(F.near>0)ends.reverse();let s=out(...ends[1])+hall(F,{struts:1});
 const wall=[[8.35,8,-.89],[8.35,31,-.89],[8.35,31,2.4],[8.35,8,2.4]],room=[[-2.3,39.9],[2.3,39.9],[2.3,43.5],[-2.3,43.5]];
 s+=poly(wall.map(F),'var(--blue)','var(--blue)',1.2,'fill-opacity=".28"')+poly(room.map(p=>F([...p,2.4])),'var(--blue)','var(--blue)',1.2,'fill-opacity=".28"')+poly([0,1,1,0].map((i,j)=>F([...room[F.near<0?i:3-i],j<2?-.89:2.4])),'var(--blue)','var(--blue)',1.2,'fill-opacity=".18"');
 s+=out(...ends[0]);
 const q=at(9.65,-1),A=[F([0,near,3]),F([0,41.7,2.4]),F([8.35,19.5,1.6]),F([q[0],Y(14)+.6,q[1]])],D_=small()?[[-26,40],[24,-46],[26,40],[-20,-44]]:[[-70,34],[36,-70],[54,44],[-46,-46]];
 return s+A.map((a,i)=>mark(a,[a[0]+D_[i][0],a[1]+D_[i][1]],i,FSPOT[i][0])).join('');}
const FOPT=[['As built: 120 mm wide',120,4.85],['Struts twice as close',120,2.425],['160 mm wide',160,4.85],['200 mm wide',200,4.85]];
function optionDraw(){const sm=small(),x0=sm?12:26,x1=W-(sm?16:40),yT=sm?46:H*.17,dy=(H-yT-(sm?34:H*.1))/4,sec=sm?0:92,bx=x0+sec,k=(x1-bx-70)/104;let s=txt(x0,sm?22:H*.08,sm?'Minutes before it bows sideways':'Minutes in the test fire before the arch bows sideways','var(--ink)','start','class="big"');
 for(const m of[30,60,90])s+=line([bx+m*k,yT-8],[bx+m*k,H-(sm?30:H*.1)],'var(--grid)',1)+txt(bx+m*k,H-(sm?14:H*.1-18),String(m),'var(--mute)');
 FOPT.forEach(([n,b,L],i)=>{const y=yT+dy*i,a=until(b,L),g=until(b,14.8),h=Math.min(18,dy*.2);
  if(!sm){const hh=dy*.78,w=b/400*hh;s+=box4(x0+24-w/2,y+2,w,hh,'var(--timber)','var(--timberline)',1);}
  s+=txt(bx,y+10,n,'var(--ink)','start');
  s+=box4(bx,y+17,a*k,h,'var(--compression)','none')+txt(bx+a*k+7,y+17+h/2+4.5,`${f0(a)}`,'var(--ink)','start');
  s+=box4(bx,y+21+h,Math.max(2,g*k),h,'var(--hot)','none')+txt(bx+g*k+7,y+21+h*1.5+4.5,`${f0(g)}`,'var(--hot)','start');});
 return s;}
pages.fire={title:'Fire',
 take:()=>[['Half burnt with its struts, the arch resists more than an unburnt arch without them.',dark()?'Critical load at 30 minutes with struts 38 kN; cold and without struts 27 kN.':'Ask early how the steel struts are protected, not only how the timber chars.'],
  ['The timber arches stand right around the machinery, and people leave through the open ends.','Settle four things together: what can burn, who gets out, what is walled off, what holds the arches.'],
  ['Wider timber buys the most time. Closer struts help only while the steel lasts.',dark()?'From 120 to 160 mm: 35 to 62 minutes with struts, 3 to 20 without.':'If fire governs, choose the arch width for the fire first.']][st.view],
 draw:()=>[burnDraw,hallFireDraw,optionDraw][st.view](),
 aside(){const v=st.view,t=st.burn,src='<p><a href="https://www.baunetzwissen.de/brandschutz/objekte/weitere-bauten/talstation-der-nebelhornbahn-in-oberstdorf-7978065" target="_blank" rel="noopener">Fire article on this station, in German ↗</a></p>';
  if(v===1){const li=seg('',`<ol class="parts">${FSPOT.map((p,i)=>`<li data-row="${i}" class="${st.mark===i?'on':''}"><b class="number">${i+1}</b><div>${p[0]}${st.mark===i||(st.mark<0&&i===0)?`<br><span class="note">${p[1]}</span>`:''}</div></li>`).join('')}</ol>`);
   return li+(dark()?seg('Published','<p>Bavarian building code, the state’s cableway fire guide and EN 17064. Automatic alarms on drive motors, switch cabinets and technical rooms. Technical room walls F90, doors T30 or T90. Fire brigade just under 550 m away.</p>')+seg('Not found','<p>The plan sends the hall’s fire design to a separate document. No duration for the arches, no strut protection.</p>'):seg('','<p>The fire brigade is about 550 m away. The hall’s fire design is in a separate document I could not find.</p>'))+src;}
  if(v===2)return dark()?table(['Minutes to 26 kN','Struts','None'],FOPT.map((o,i)=>row(i===0,o[0].replace('As built: ',''),f0(until(o[1],o[2])),f0(until(o[1],14.8)))))+seg('Why width wins','<p>Critical load follows width cubed. Each side loses the same 28 mm in 30 minutes, whatever the width.</p>')+seg('Method','<p>Same strut estimate, 400 mm deep, compression kept at 26 kN. Bending is left out, so real times are shorter. Use the order, not the minutes.</p>')+seg('Not compared','<p>Encased struts, timber struts, cladding, sprinklers, joints, cost.</p>')
   :metric('+4 cm','of width','takes a third more timber, but in this comparison adds almost half an hour.')+seg('Other ways','<p>Cover the steel, or make the struts of timber. I have not worked these out.</p>')+seg('','<p>Use this to compare options. The minutes are not a fire rating.</p>');
  const a=resist(120,4.85,t),b=resist(120,14.8,t);
  if(dark())return table(['Minutes','0','30','60'],[row(0,'Lost each side, mm','0','28','49'),row(1,'Width left, mm','120','64','22'),row(0,'Largest stress, MPa','7','17','64'),row(0,'Critical, struts, kN','254','38','1'),row(0,'Critical, no struts, kN','27','4','0.1')])+seg('Method','<p>EN 1995-1-2: 0.7 mm/min notional charring plus 7 mm, four sides. Self-weight and half snow. Straight strut 120 × 400 mm, L 4.85 or 14.8 m, E<sub>05</sub> 10.5 GPa, × 1.15 in fire. Bending is left out of the critical load, so real times are shorter.</p>')+seg('Steel','<p>4.3.5 (1): bracing must last as long as the member relies on it. The standard fire curve reaches 842 °C at 30 minutes.</p>');
  return metric(f0(left(t)),'mm left',t<1?'The full width, before the fire.':`of 120 mm, after ${f0(t)} minutes.`)+seg('What it can still take',`<p>With struts: ${kn(a)} kN.<br>Without: ${kn(b)} kN.<br>Needed: about 26 kN.</p>`)+seg('Why','<p>Charcoal shields the core, so the wood stays strong. But the arch gets thinner, and a thin arch bows sideways. Bare steel softens quickly in a big fire.</p>');},
 legend:()=>[legend(['var(--timber)','Sound timber',';border-top-width:8px'],['var(--moment)','Too hot to count',';border-top-width:8px'],['var(--rubber)','Charcoal',';border-top-width:8px']),legend(['var(--timber)','Timber',';border-top-width:8px'],['var(--ink)','Steel struts'],['var(--blue)','Places to look at']),legend(['var(--compression)','Struts hold',';border-top-width:8px'],['var(--hot)','Struts gone',';border-top-width:8px'])][st.view],
 extreme:()=>['Drag the time to see it burn','Machinery left out of the drawing','All arches 400 mm deep'][st.view],
 status:()=>st.view===1?'Positions from published plans and photographs. Which parts can burn is my reading.':'General estimate: standard test fire on all four sides, assumed loads. It does not say whether this building is safe in a fire. Bending is left out, so real times would be shorter. Joints, glass and the steel itself not calculated.',
 rotate:()=>st.view===1,
 bar:()=>['Burning through','In the hall','What would help'].map((t,i)=>btn(t,'view',i,st.view===i)).join('')+(st.view===0?SEP+'<button data-burn="1">Play the fire</button>'+`<input id="burn" type="range" min="0" max="60" step="0.5" value="${st.burn}" aria-label="Minutes of fire">`:'')};
function burnSync(){paint();$('#aside').innerHTML=pages.fire.aside();const r=$('#burn');if(r)r.value=st.burn;}
document.addEventListener('input',e=>{if(e.target.id!=='burn')return;cancelAnimationFrame(raf);st.burn=+e.target.value;burnSync();});
document.addEventListener('click',e=>{if(!e.target.closest('[data-burn]'))return;cancelAnimationFrame(raf);st.burn=0;const t0=performance.now(),go_=t=>{st.burn=Math.min(60,Math.max(0,t-t0)/150);burnSync();if(st.burn<60)raf=requestAnimationFrame(go_);};raf=requestAnimationFrame(go_);});
