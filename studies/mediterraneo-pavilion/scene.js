'use strict';
/* Convex solids -> BSP tree -> SVG, so every view has correct occlusion. */
const V={sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit:a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];}};
/* face = {p:points, n:normal, e:edge flags (1 draw, 0 hide, [normal] draw as silhouette), m:material, two:two-sided} */
function face(p,m,e,two=false){return {p,n:V.unit(V.cross(V.sub(p[1],p[0]),V.sub(p[2],p[0]))),e:e||p.map(()=>1),m,two};}
function prism(poly,axis,m,round=false){ // poly: ordered 3D loop, axis: extrusion vector
 const c=poly.reduce((s,p)=>V.add(s,p),[0,0,0]).map(v=>v/poly.length);
 const n=V.cross(V.sub(poly[1],poly[0]),V.sub(poly[2],poly[0]));if(V.dot(n,axis)>0)poly=[...poly].reverse();
 const top=poly.map(p=>V.add(p,axis)),fs=[face(poly,m),face([...top].reverse(),m)],k=poly.length,sides=[];
 for(let i=0;i<k;i++){const j=(i+1)%k;sides.push(face([poly[j],poly[i],top[i],top[j]],m));}
 if(round)sides.forEach((f,i)=>{f.e=[0,[sides[(i+k-1)%k].n],0,[sides[(i+1)%k].n]];});
 return fs.concat(sides);
}
function box(c,h,m){const [x,y,z]=c,[a,b,d]=h;return prism([[x-a,y-b,z-d],[x+a,y-b,z-d],[x+a,y+b,z-d],[x-a,y+b,z-d]],[0,0,2*d],m);}
function rod(a,b,r,m,k=10){const u=V.unit(V.sub(b,a)),s=V.unit(V.cross(u,Math.abs(u[2])<.9?[0,0,1]:[1,0,0])),t=V.cross(u,s),loop=[];for(let i=0;i<k;i++){const g=i/k*2*Math.PI;loop.push(V.add(a,V.add(V.mul(s,r*Math.cos(g)),V.mul(t,r*Math.sin(g)))));}return prism(loop,V.sub(b,a),m,true);}
function shift(fs,o){return fs.map(f=>({...f,p:f.p.map(p=>V.add(p,o))}));}
/* straight member: depth in the vertical plane of the member, width across it; layers splits the width into boards */
function member(a,b,width,depth,m,layers=1){
 const u=V.unit(V.sub(b,a)),side=Math.abs(u[1])>.8?[1,0,0]:[0,1,0],d=V.unit(V.cross(u,side)),ax=V.sub(b,a);let out=[];
 for(let i=0;i<layers;i++){const w0=-width/2+width*i/layers,w1=w0+width/layers,q=(w,e)=>V.add(a,V.add(V.mul(side,w),V.mul(d,e*depth/2)));
  let fs=prism([q(w0,-1),q(w1,-1),q(w1,1),q(w0,1)],ax,m);
  if(layers>1)fs=fs.filter(f=>{const s=V.dot(f.n,side);return !(s<-.9&&i>0||s>.9&&i<layers-1);});out=out.concat(fs);}
 return out;
}
function boulder(c,r,seed){ // squashed icosahedron, shape only
 let s=seed*7919+13;const rnd=()=>(s=(s*16807)%2147483647)/2147483647,g=(1+Math.sqrt(5))/2,vs=[];
 for(const a of [-1,1])for(const b of [-g,g]){vs.push([0,a,b],[a,b,0],[b,0,a]);}
 const sc=vs.map(()=>.82+.3*rnd()),turn=rnd()*3,pts=vs.map((v,i)=>{const k=sc[i]/1.9,x=v[0]*k,y=v[1]*k;return [c[0]+r[0]*(x*Math.cos(turn)-y*Math.sin(turn)),c[1]+r[1]*(x*Math.sin(turn)+y*Math.cos(turn)),c[2]+r[2]*v[2]*k];}),fs=[];
 for(let i=0;i<12;i++)for(let j=i+1;j<12;j++)for(let k=j+1;k<12;k++){const d=(a,b)=>Math.hypot(...V.sub(vs[a],vs[b]));if(Math.abs(d(i,j)-2)<.01&&Math.abs(d(j,k)-2)<.01&&Math.abs(d(i,k)-2)<.01){let t=[pts[i],pts[j],pts[k]];const n=V.cross(V.sub(t[1],t[0]),V.sub(t[2],t[0]));if(V.dot(n,V.sub(t[0],c))<0)t=[t[0],t[2],t[1]];fs.push(face(t,'stone'));}}
 return fs;
}
function bspBuild(items){
 const EPS=1e-5;
 const classify=(f,pl)=>{let a=0,b=0;for(const p of f.p){const d=V.dot(pl.n,p)-pl.d;if(d>EPS)a++;else if(d<-EPS)b++;}return a&&b?2:a?1:b?-1:0;};
 function split(f,pl){const F=[],B=[],fe=[],be=[],k=f.p.length;
  for(let i=0;i<k;i++){const p=f.p[i],q=f.p[(i+1)%k],e=f.e[i],dp=V.dot(pl.n,p)-pl.d,dq=V.dot(pl.n,q)-pl.d;
   if(dp>=-EPS){F.push(p);fe.push(dp<=EPS&&dq<-EPS?0:e);}if(dp<=EPS){B.push(p);be.push(dp>=-EPS&&dq>EPS?0:e);}
   if(dp>EPS&&dq<-EPS||dp<-EPS&&dq>EPS){const x=V.add(p,V.mul(V.sub(q,p),dp/(dp-dq)));F.push(x);B.push(x);if(dp>0){fe.push(0);be.push(e);}else{fe.push(e);be.push(0);}}}
  return [{...f,p:F,e:fe},{...f,p:B,e:be}].filter(x=>x.p.length>2);}
 function build(list){if(!list.length)return null;let best=null,score=1e9;const step=Math.max(1,Math.floor(list.length/14));
  for(let i=0;i<list.length;i+=step){const f=list[i],pl={n:f.n,d:V.dot(f.n,f.p[0])};let cut=0,a=0,b=0;for(const g of list){const c=classify(g,pl);if(c===2)cut++;else if(c===1)a++;else if(c===-1)b++;}const s=cut*6+Math.abs(a-b);if(s<score){score=s;best=pl;}}
  const on=[],F=[],B=[];for(const g of list){const c=classify(g,best);if(c===0)on.push(g);else if(c===1)F.push(g);else if(c===-1)B.push(g);else{const [x,y]=split(g,best);if(x)F.push(x);if(y)B.push(y);}}
  if(!on.length){return {pl:best,on:list,F:null,B:null};}
  return {pl:best,on,F:build(F),B:build(B)};}
 return build(items);
}
const greys={light:{timber:[208,250],wood:[[196,170,134],[246,231,207]],steel:[120,196],stone:[176,226],blind:[164,196],board:[190,226],deck:[206,232],grout:[196,226],earth:[226,240],pull:[[138,66,48],[196,120,98]],push:[[44,44,48],[104,104,110]]},dark:{timber:[52,84],wood:[[84,70,52],[150,128,98]],steel:[92,150],stone:[52,80],blind:[84,112],board:[56,78],deck:[40,62],grout:[70,96],earth:[38,48],pull:[[138,82,64],[210,138,114]],push:[[150,152,154],[214,215,217]]}};
const alpha={grout:.42,earth:.55};
function shade(m,n,dark){const L=V.unit([.45,.35,.82]),t=Math.max(0,Math.min(1,.5+.5*V.dot(n,L))),g=greys[dark?'dark':'light'][m];const c=Array.isArray(g[0])?g[0].map((v,i)=>v+(g[1][i]-v)*t):[1,1,.985].map(k=>(g[0]+(g[1]-g[0])*t)*k);return `rgb(${c.map(Math.round).join(',')})`;}
function bspSVG(tree,F,eye,dark,lineW=.6,remap=null){ // F.pt projects, eye = unit vector towards the viewer
 const out=[],edge=dark?'#C9CBCD':'#77777A',soft=dark?'#7E8185':'#97979A';
 const draw=f=>{let n=f.n,s=V.dot(n,eye);if(s<=0){if(!f.two)return;n=V.mul(n,-1);}
  const p=f.p.map(F.pt),col=shade(remap?remap(f):f.m,n,dark),op=alpha[f.m]||1,q=p.map(v=>v[0].toFixed(1)+','+v[1].toFixed(1)).join(' ');
  out.push(`<polygon points="${q}" fill="${col}"${op<1?` fill-opacity="${op}"`:` stroke="${col}" stroke-width=".5"`}/>`);
  let d='';f.e.forEach((e,i)=>{if(!e||Array.isArray(e)&&V.dot(e[0],eye)>0)return;const a=p[i],b=p[(i+1)%p.length];d+=`M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`;});
  if(d)out.push(`<path d="${d}" stroke="${f.m==='blind'||f.m==='stone'||f.m==='earth'?soft:edge}" stroke-width="${f.m==='blind'||f.m==='stone'?lineW*.5:lineW}" fill="none" stroke-linecap="round"/>`);};
 const walk=t=>{if(!t)return;const s=V.dot(t.pl.n,eye);walk(s>0?t.B:t.F);t.on.forEach(draw);walk(s>0?t.F:t.B);};
 walk(tree);return out.join('');
}

/* ---------- Overview: my model's frame lines + redrawn blinds, decks and stones ---------- */
/* a leg as drawn in the original: two full-height boards, the middle layer open */
const twin=(a,b,m)=>[-.09,.09].flatMap(y=>shift(member(a,b,.09,.27,m),[0,y,0]));
function overviewSolids(edges,skin=true,bay=null){
 let S=[];const legs=e=>e.id!=='brace'&&Math.abs(e.a[1]-e.b[1])<.01&&Math.abs(e.a[2]-e.b[2])>1.5;
 for(const e of edges){
  if(['cable','tie'].includes(e.id))S=S.concat(rod(e.a,e.b,e.id==='cable'?.02:.014,'steel',4).slice(2));
  else if(e.id==='brace')S=S.concat(rod(e.a,e.b,.014,'steel',4).slice(2));
  else if(e.id==='clamp')S=S.concat(rod(e.a,e.b,.035,'steel',6));
  else if(legs(e)){const m=bay&&e.a[0]>12.9&&bay.includes(e.a[1])?'wood':'timber';S=S.concat(e.a[0]===16&&e.b[0]===14.5||e.b[0]===16&&e.a[0]===14.5?member(e.a,e.b,.09,.27,m):twin(e.a,e.b,m));}
  else if(e.a[2]>.1)S=S.concat(member(e.a,e.b,.09,.27,'timber'));
 }
 if(!skin)return {faces:S};
 const ys=[...new Set(edges.filter(e=>e.id==='cable').map(e=>e.a[1]))].sort((a,b)=>a-b);
 const line=edges.filter(e=>e.id==='cable'&&Math.abs(e.a[1]-ys[0])<.01).flatMap(e=>[e.a,e.b]).sort((a,b)=>a[0]-b[0]).filter((p,i,l)=>!i||p[0]-l[i-1][0]>1e-4);
 const slats=(path,y0,y1,pitch,wide,cut)=>{ // path: [x,z] polyline
  const len=[0];for(let i=1;i<path.length;i++)len.push(len[i-1]+Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1]));
  const at=s=>{let i=1;while(i<path.length-1&&len[i]<s)i++;const t=(s-len[i-1])/(len[i]-len[i-1]);return [0,1].map(k=>path[i-1][k]+(path[i][k]-path[i-1][k])*t);};
  for(let s=pitch*.3;s+wide<len.at(-1);s+=pitch){const a=at(s),b=at(s+wide),xm=(a[0]+b[0])/2;let runs=[[y0,y1]];
   if(cut&&Math.abs(xm-cut.x)<cut.r){const h=Math.sqrt(cut.r**2-(xm-cut.x)**2);runs=runs.flatMap(([p,q])=>[[p,Math.min(q,cut.y-h)],[Math.max(p,cut.y+h),q]]).filter(([p,q])=>q-p>.05);}
   for(const [p,q] of runs)S.push(face([[a[0],p,a[1]],[b[0],p,b[1]],[b[0],q,b[1]],[a[0],q,a[1]]],'blind',null,true));}
 };
 const roof=line.map(p=>[p[0],p[2]+.05]),hole={x:6.4,y:8.3,r:2};
 for(let i=0;i<ys.length-1;i++){const a=ys[i],b=ys[i+1],m=(a+b)/2;
  slats(roof,a+.05,m-.03,.27,.2,hole);slats(roof,m+.03,b-.05,.27,.2,hole);
  slats([[16,8.4],[16,6.3],[15.88,6.02],[15.65,5.9],[15.42,6.02],[15.3,6.4]],a+.17,b-.17,.2,.15);
  slats([[-.1,4.3],[-.5,3.05],[-.42,2.9],[-.3,2.95]],a+.17,b-.17,.2,.15);
  S.push(face([[.1,a+.14,4.42],[.33,a+.14,3.75],[.33,b-.14,3.75],[.1,b-.14,4.42]],'board',null,true));
  S.push(face([[15.88,a+.14,8.5],[15.6,a+.14,7.75],[15.6,b-.14,7.75],[15.88,b-.14,8.5]],'board',null,true));
  for(const [k,x,y] of [[0,-.65,.7],[1,.45,1.5],[2,-.6,2.35]]){S=S.concat(boulder([x,a+y,.42],[.5,.46,.3],i*3+k+1),boulder([14.5-x,a+y,.42],[.5,.46,.3],i*3+k+40));}
 }
 for(const [x0,x1] of [[-1.35,1.35],[13.15,15.85]])S=S.concat(box([(x0+x1)/2,6,.13],[(x1-x0)/2,5.85,.07],'deck'));
 return {faces:S,hole,roof};
}

/* ---------- Connection sketches: local coordinates in m, x = in the frame, y = along the row ---------- */
const XZ=(pts,y0,y1,m)=>prism(pts.map(([x,z])=>[x,y0,z]),[0,y1-y0,0],m);
const bolt=(x,z,y=.17)=>[...rod([x,-y,z],[x,y,z],.008,'steel',8),...rod([x,-y-.012,z],[x,-y,z],.02,'steel',6),...rod([x,y,z],[x,y+.012,z],.02,'steel',6)];
/* parts: {f: faces, o: offset when taken apart}; marks: [name, point, part index] */
const joints={
 cable(){ // two neighbouring cable lines, 1.5 m apart; the blind spans between them
  const d=[.881,0,-.472],n=[.472,0,.881],at=(t,y=0,h=0)=>[.08+d[0]*t+n[0]*h,y,.27+d[2]*t+n[2]*h],P=[];
  const strip=(t0,t1,y0,y1,h0,h1,m)=>prism([at(t0,y0,h0),at(t1,y0,h0),at(t1,y0,h1),at(t0,y0,h1)],[0,y1-y0,0],m);
  const right=[[0,-.045],[.157,-.045],[.508,-1.1],[.224,-1.1],[0,-.427]],left=right.map(([x,z])=>[-x,z]),legs=[];
  for(let i=0;i<3;i++){const y=-.135+.09*i;legs.push(...XZ(right,y,y+.09,'wood'),...XZ(left,y,y+.09,'wood'));}
  P.push({f:legs,o:[0,0,-.34]});
  P.push({f:box([0,.75,0],[.135,1.2,.045],'wood'),o:[0,0,0]});
  const seat=[],turn=[],rope=[];
  for(const y0 of [0,1.5]){
   for(const y of [-.17,.17]){seat.push(...box([0,y0+y,.053],[.13,.075,.008],'steel'));for(const x of [-.08,.08])seat.push(...rod([x,y0+y,.061],[x,y0+y,.08],.018,'steel',6));}
   for(const y of [-.09,.08])seat.push(...XZ([[-.12,.045],[.12,.045],[.1,.235],[-.06,.32]],y0+y,y0+y+.01,'steel'));
   seat.push(...strip(-.2,.13,y0-.1,y0+.1,-.012,.0,'steel'));
   for(const y of [-.07,.07]){turn.push(...rod(at(.02,y0+y,.02),at(.17,y0+y,.02),.009,'steel',6),...rod(at(.17,y0+y,.02),at(.39,y0+y,.02),.019,'steel',8));rope.push(...rod(at(.39,y0+y,.02),at(2.1,y0+y,.02),.006,'steel',6));}
  }
  P.push({f:seat,o:[0,0,.26]},{f:turn,o:[.24,0,.2]},{f:rope,o:[.36,0,.14]});
  const bl=[];for(let t=.62;t<1.98;t+=.062)bl.push(face([at(t,.065,.034),at(t+.042,.065,.034),at(t+.042,1.435,.034),at(t,1.435,.034)],'blind',null,true));
  P.push({f:bl,o:[.52,0,.42]});
  P.push({f:[...strip(.56,2.08,.715,.785,.04,.052,'board'),...strip(1.24,1.31,.03,1.47,.053,.065,'board')],o:[.66,0,.68]});
  P.push({f:prism([[.17,-.4,-.03],[.21,-.4,-.03],[.431,-.4,-.69],[.391,-.4,-.69]],[0,2.3,0],'board'),o:[.3,0,-.16]});
  return {parts:P,marks:[['beam',[-.06,1.85,.045],1],['seat',at(-.1,1.5,0),2],['turnbuckle',at(.28,-.07,.039),3],['rope',at(1.75,1.57,.026),4],['blind',at(1.62,.3,.034),5],['osb',at(1.0,.75,.052),6],['board',[.33,1.75,-.36],7]],arrow:[at(1.75,-.07,.02),at(2.25,-.07,.02),4,'rust']};},
 blind(){ // lower part of the roof: cable pairs, blind, cross tube, tie-down
  const P=[],zc=x=>.10*(x-.9)*(x-.9),pts=[];for(let i=0;i<=10;i++)pts.push(-1+.26*i);
  const seg=(x0,x1,y0,y1,h,k,m)=>prism([[x0,y0,zc(x0)+h],[x1,y0,zc(x1)+h],[x1,y0,zc(x1)+h+k],[x0,y0,zc(x0)+h+k]],[0,y1-y0,0],m);
  const rope=[];for(const y0 of [0,1.5])for(const y of [-.07,.07])for(let i=0;i<10;i++)rope.push(...rod([pts[i],y0+y,zc(pts[i])],[pts[i+1],y0+y,zc(pts[i+1])],.006,'steel',6));
  P.push({f:rope,o:[0,0,0]});
  const bl=[];for(let x=-.9;x<1.2;x+=.062)bl.push(face([[x,.065,zc(x)+.012],[x+.042,.065,zc(x+.042)+.012],[x+.042,1.435,zc(x+.042)+.012],[x,1.435,zc(x)+.012]],'blind',null,true));
  P.push({f:bl,o:[0,0,.36]});
  const osb=[...seg(-.45,-.38,.03,1.47,.03,.012,'board')];for(let i=0;i<9;i++)osb.push(...seg(pts[i],Math.min(1.24,pts[i+1]),.715,.785,.017,.012,'board'));
  P.push({f:osb,o:[0,0,.66]});
  const tx=1.0,tz=zc(tx)-.036;
  P.push({f:rod([tx,-.4,tz],[tx,1.9,tz],.03,'steel',14),o:[0,0,-.3]});
  const cl=[];for(const y0 of [0,1.5])for(const y of [-.07,.07])cl.push(...rod([tx,y0+y-.022,tz],[tx,y0+y+.022,tz],.04,'steel',14),...box([tx,y0+y,tz+.05],[.03,.02,.008],'steel'));
  P.push({f:cl,o:[0,0,-.3]});
  const tie=[];for(const y0 of [0,1.5])tie.push(...rod([tx-.03,y0,tz-.025],[tx-1.15,y0,tz-.36],.006,'steel',6),...rod([tx-.06,y0,tz-.034],[tx-.24,y0,tz-.088],.016,'steel',8));
  P.push({f:tie,o:[-.1,0,-.5]});
  return {parts:P,marks:[['rope',[-.85,1.57,zc(-.85)],0],['blind',[-.1,.36,zc(-.1)+.012],1],['osb',[.35,.75,zc(.35)+.03],2],['tube',[tx,-.36,tz+.03],3],['clamp',[tx,1.43,tz+.055],4],['tie',[.35,1.5,tz-.2],5]]};},
 leg(){const P=[],w=.135,seg=(y,z0,z1,o)=>P.push({f:XZ([[-w,z0],[w,z0],[w,z1],[-w,z1]],y,y+.09,'wood'),o});
  seg(-.135,-1.25,0,[0,-.42,-.08]);seg(-.135,0,1.25,[0,-.42,.08]);seg(-.045,-.83,.83,[0,0,0]);seg(.045,-1.25,0,[0,.42,-.08]);seg(.045,0,1.25,[0,.42,.08]);
  const b=[];for(const z of [-.68,-.5,-.3,-.12,.12,.3,.5,.68])for(const x of [-.07,.07])b.push(...bolt(x,z));P.push({f:b,o:[0,0,0],long:1});
  return {parts:P,marks:[['layer',[.135,.09,1.05],4],['outer',[.135,.12,0],4],['middle',[.135,0,-.6],2],['gap',[.135,0,-1.05],0],['fix',[.07,.18,-.3],5]]};},
 foot(){const P=[],strip=(z0,z1)=>[[-.142+z0*.3333,z0],[.142+z0*.3333,z0],[.142+z1*.3333,z1],[-.142+z1*.3333,z1]];
  P.push({f:XZ(strip(0,.95),-.135,-.045,'wood'),o:[0,-.34,0]},{f:XZ(strip(0,.95),.045,.135,'wood'),o:[0,.34,0]},{f:[],o:[0,0,0]});
  P.push({f:[...XZ([[.17,.03],[1.15,.03],[1.15,.3],[.22,.3]],-.045,-.0075,'wood'),...XZ([[.17,.03],[1.15,.03],[1.15,.3],[.22,.3]],.0075,.045,'wood')],o:[.5,0,0]});
  P.push({f:[...XZ([[-.12,0],[.55,.05],[.55,.24],[-.04,.24]],-.0075,.0075,'steel'),...box([0,0,-.0085],[.18,.16,.0085],'steel'),...rod([0,0,-.055],[0,0,-.017],.03,'steel',6)],o:[0,0,-.2]});
  const b=[];for(const [x,z] of [[-.05,.08],[.07,.08],[-.01,.19],[.11,.19]])b.push(...bolt(x,z));for(const x of [.36,.48])for(const z of [.1,.2])b.push(...bolt(x,z,.055));P.push({f:b,o:[0,.0,0],long:1});
  P.push({f:rod([0,0,-.9],[0,0,-.055],.012,'steel'),o:[0,0,-.34]},{f:rod([0,0,-.97],[0,0,-.121],.175,'grout',22),o:[0,0,-.34]});
  return {parts:P,ground:-.12,marks:[['layer',[.27,.135,.62],1],['base',[.95,.045,.2],3],['plate',[-.17,.16,-.004],4],['bolts',[-.05,.18,.08],5],['bar',[0,.012,-.5],6],['grout',[.145,-.097,-.8],7]],arrow:[[.33,0,1.0],[.43,0,1.3],2,'rust']};}
};

/* ---------- Layered legs, the building story: boards, leg, workshop bay (tower, sizes of my model) ---------- */
const POST=[[16,0,0],[16,0,8.6]],LEAN=[[13,0,0],[15.72,0,8.6]],CUTS=[0,.4,.6,1],LAPS=[[.32,.485],[.515,.68]];
const along=(m,t)=>V.add(m[0],V.mul(V.sub(m[1],m[0]),t));
function towerFrame(y=0,open=0,range=[0,1]){let S=[];
 const board=(m,t0,t1,layer,o)=>{t0=Math.max(t0,range[0]);t1=Math.min(t1,range[1]);if(t1>t0)S.push(...shift(member(along(m,t0),along(m,t1),.09,.27,'wood'),V.add([0,y+layer*(.09+open),0],o)));};
 for(const m of [POST,LEAN]){const u=V.unit(V.sub(m[1],m[0]));for(const l of [-1,1])for(let i=0;i<3;i++)board(m,CUTS[i],CUTS[i+1],l,V.mul(u,(i-1)*.3*Math.min(1,open)));for(const [a,b] of LAPS)board(m,a,b,0,V.mul(u,(a<.4?-1:1)*.15*Math.min(1,open)));}
 S.push(...shift(member([14.2,0,4.3],[16.13,0,4.3],.09,.27,'timber'),[0,y,0]));
 if(range[0]===0)S.push(...shift(member([12.95,0,.15],[16.05,0,.15],.09,.27,'timber'),[0,y,0]));
 const k=range[0]*8.6/4.3;S.push(...shift(member([15.85-1.4*k,0,.3+3.85*k],[14.45,0,4.15],.09,.27,'timber'),[0,y,0]));
 return S;}
function towerBay(){let S=[...towerFrame(0),...towerFrame(3)];
 for(const [x,z] of [[15.9,8.65],[16,4.3],[14.36,4.3],[13.1,.15],[16,.15]])S.push(...member([x,.18,z],[x,2.82,z],.09,.27,'timber'));
 S.push(...box([14.55,1.5,.34],[1.25,1.3,.05],'deck'),...rod([16,0,4.4],[16,3,8.4],.02,'steel',4).slice(2),...rod([16,3,4.4],[16,0,8.4],.02,'steel',4).slice(2));
 for(const y of [0,3])S.push(...rod([15.9,y,8.75],[15.3,1.5,10.6],.02,'steel',4).slice(2));return S;}
