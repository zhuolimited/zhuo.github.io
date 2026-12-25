// Generated file. Geometry is redrawn from published reports.
const SCENES={};
const PEOPLE=(U,push)=>{const V3=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot3=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function cone(a,b,r1,r2){const ba=V3(b,a),l2=dot3(ba,ba),rr=r1-r2,a2=l2-rr*rr,il=1/l2;
 return p=>{const pa=V3(p,a),y=dot3(pa,ba),z=y-l2,q=[pa[0]*l2-ba[0]*y,pa[1]*l2-ba[1]*y,pa[2]*l2-ba[2]*y],x2=dot3(q,q),y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr)*rr*rr*x2;
  if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il-r2;if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il-r1;return(Math.sqrt(x2*a2*il)+y*rr)*il-r1}}
function ell(c,r,t=0){const C=Math.cos(t),S=Math.sin(t);return p=>{const x=p[0]-c[0],y0=p[1]-c[1],z0=p[2]-c[2],y=y0*C+z0*S,z=z0*C-y0*S;
  const k0=Math.hypot(x/r[0],y/r[1],z/r[2]),k1=Math.hypot(x/r[0]/r[0],y/r[1]/r[1],z/r[2]/r[2]);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1}}
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
function body(J){const T=[],B=[];
 T.push([ell(J.pelvis,[158,118,112],J.lean||0),70],[ell(J.waist,[128,150,92],J.lean||0),80],[ell(J.chest,[158,200,112],J.lean||0),80],[cone(J.armL[0],J.armR[0],52,52),70],[cone(J.neck,J.head,54,48),40]);
 T.push([ell([J.head[0],J.head[1]+34,J.head[2]+4],[76,100,94],J.nod||0),24],[ell([J.head[0],J.head[1]-26,J.head[2]+30],[52,62,58],J.nod||0),36],[ell([J.head[0],J.head[1]-2,J.head[2]+94],[11,20,16]),16]);
 for(const l of[J.legL,J.legR])B.push([cone(l[0],l[1],88,58),50],[cone(l[1],l[2],58,38),20],[cone([l[2][0],l[2][1]-28,l[2][2]-22].map((v,i)=>v),l[3],40,27),24]);
 for(const a of[J.armL,J.armR])B.push([cone(a[0],a[1],50,40),46],[cone(a[1],a[2],39,27),14],[cone(a[2],a[3],30,19),14]);
 const A=[...T,...B];return p=>{let d=1e9;for(const[f,k]of A)d=d>1e8?f(p):smin(d,f(p),k);return d}}
function nets(f,lo,hi,h){const n=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/h)+1),[a,b,c]=n,D=new Float32Array(a*b*c),I=(i,j,k)=>i+a*(j+b*k);
 for(let k=0;k<c;k++)for(let j=0;j<b;j++)for(let i=0;i<a;i++)D[I(i,j,k)]=f([lo[0]+i*h,lo[1]+j*h,lo[2]+k*h]);
 const vs=new Map(),P=[];const vert=(i,j,k)=>{const id=I(i,j,k);if(vs.has(id))return vs.get(id);let s=[0,0,0],m=0;
  for(const[p,q]of[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]]){const o=[p&1,p>>1&1,p>>2],e=[q&1,q>>1&1,q>>2],u=D[I(i+o[0],j+o[1],k+o[2])],w=D[I(i+e[0],j+e[1],k+e[2])];if(u<0!=w<0){const t=u/(u-w);for(let x=0;x<3;x++)s[x]+=o[x]+(e[x]-o[x])*t;m++}}
  const v=[lo[0]+(i+s[0]/m)*h,lo[1]+(j+s[1]/m)*h,lo[2]+(k+s[2]/m)*h];vs.set(id,v);return v};
 const quad=(p,q,r,s,fl)=>P.push(...(fl?[p,r,q,p,s,r]:[p,q,r,p,r,s]));
 for(let k=1;k<c-1;k++)for(let j=1;j<b-1;j++)for(let i=1;i<a-1;i++){const s=D[I(i,j,k)]<0;
  if(s!=D[I(i+1,j,k)]<0)quad(vert(i,j-1,k-1),vert(i,j,k-1),vert(i,j,k),vert(i,j-1,k),!s);
  if(s!=D[I(i,j+1,k)]<0)quad(vert(i-1,j,k-1),vert(i-1,j,k),vert(i,j,k),vert(i,j,k-1),!s);
  if(s!=D[I(i,j,k+1)]<0)quad(vert(i-1,j-1,k),vert(i,j-1,k),vert(i,j,k),vert(i-1,j,k),!s)}
 return P}
function person(J,at,yaw,lo=[-480,-20,-650],hi=[480,1780,650]){const t=yaw*Math.PI/180,C=Math.cos(t),S=Math.sin(t);
 const w=([s,u,f])=>[(at[0]+s*C-f*S)*U,(at[1]+u)*U,(at[2]+s*S+f*C)*U];
 const tri=nets(body(J),lo,hi,18),A=new Float32Array(tri.length*3);tri.forEach((v,i)=>A.set(w(v),i*3));
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(A,3));push('man',g,false);return w}
const prop=(c,w,b)=>{const g=new THREE.BoxGeometry(1,1,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const v=[0,1,2].map(k=>b[k]+(b[k+3]-b[k])*([a.getX(i),a.getY(i),a.getZ(i)][k]+.5));a.setXYZ(i,...w(v))}push(c,g)};

return{person,prop}};
SCENES.tower=(q,$T,part)=>{
const PANELS=[[-0.625, 0.35, 7.375, 3.2], [7.375, 0.35, 15.375, 3.2], [15.375, 0.35, 23.375, 3.2], [23.375, 0.35, 31.375, 3.2], [31.375, 0.35, 39.375, 3.2], [39.375, 0.35, 47.375, 3.2], [47.375, 0.35, 55.375, 3.2], [-0.625, 3.2, 11.375, 6.05], [11.375, 3.2, 19.375, 6.05], [19.375, 3.2, 27.375, 6.05], [27.375, 3.2, 35.375, 6.05], [35.375, 3.2, 43.375, 6.05], [43.375, 3.2, 55.375, 6.05], [-0.625, 6.05, 7.375, 8.9], [7.375, 6.05, 15.375, 8.9], [15.375, 6.05, 23.375, 8.9], [23.375, 6.05, 31.375, 8.9], [31.375, 6.05, 39.375, 8.9], [39.375, 6.05, 47.375, 8.9], [47.375, 6.05, 55.375, 8.9], [-0.625, 8.9, 11.375, 11.75], [17.375, 8.9, 23.375, 11.75], [23.375, 8.9, 31.375, 11.75], [31.375, 8.9, 37.375, 11.75], [43.375, 8.9, 55.375, 11.75], [-0.625, 11.75, 11.375, 14.6], [17.375, 11.75, 27.375, 14.6], [27.375, 11.75, 37.375, 14.6], [43.375, 11.75, 55.375, 14.6]];

const Q=q, num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',32)*Math.PI/180,EL=num('el',18)*Math.PI/180,S=num('s',37.5),CX=num('cx',0),CY=num('cy',0),N=num('n',160);
const X0=12.15,XE=55.67,H1=5,HF=2.81,FL=n=>n==1?0:H1+(n-2)*HF,ROOF=54,CTOP=57.9,CLT=.169,TOP=.04;
const XG=[0,3.375,7.375,11.375,15.375,19.375,23.375,27.375,31.375,35.375,39.375,43.375,47.375,51.375,54.75],YG=[.8,3.2,6.05,8.9,11.75,14.15];
const CORES=[[11.47,17.38],[37.33,43.27]],CZ=[8.98,15.44],T=.45;
const COL={white:0xf6f6f4,conc:0xe6e6e5,wood:0xe9cc9c,cutC:0xa4a6a8,cutW:0xd09a4e,steel:0xb5b8ba,glass:0xc9ced1,earth:0xf1f1f0,cutE:0xdcdcda,blue:0xa9d6ee,dark:0x2a2a2c};
if(Q.has('st'))COL.wood=0xf3e7d1;
if(Q.has('dark'))Object.assign(COL,{white:0x34373a,conc:0x3b3e42,wood:0x6b543a,cutC:0x8b9095,cutW:0xc79452,steel:0x565b60,glass:0x2a2d30,earth:0x2a2c2f,cutE:0x303236});
const ST=Q.has('st'),DK=Q.has('dark');
const ZA=ST?.35:.17,ZB=ST?14.6:14.78,XB=ST?55.375:55.5;
const G=$T.g,L=$T.l,LW=$T.lw;const LL=c=>c=='wood'||c=='cutW'?LW:L;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)LL(c).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
function box(c,x0,y0,z0,x1,y1,z1,edge=true){const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);push(c,g,edge)}
const cut=(c,y0,z0,y1,z1,edge=true)=>box(c,X0-.02,y0,z0,X0-.004,y1,z1,edge);
const line=(...p)=>L.push(new Float32Array(p));
function slab(c,pts,y0,y1,edge=true){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1,0);push(c,g,edge)}
function prof(c,pts,x0,x1){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false});
  const a=g.attributes.position;for(let i=0;i<a.count;i++){const z=a.getX(i),y=a.getY(i),x=a.getZ(i);a.setXYZ(i,x0+x,y,z)}
  if(g.index){const k=g.index.array;for(let i=0;i<k.length;i+=3){const t=k[i];k[i]=k[i+1];k[i+1]=t}}else{const p=a.array;for(let i=0;i<p.length;i+=9)for(let j=0;j<3;j++){const t=p[i+j];p[i+j]=p[i+3+j];p[i+3+j]=t}}push(c,g)}
const GS=.13,ZT=-2.25;
if(!ST){prof('earth',[[-5.5,-4.2],[18.5,-4.2],[18.5,-GS],[ZT,-GS],[ZT,-.5],[-5.5,-.5]],X0,XE+3);
 prof('cutE',[[-5.5,-4.2],[18.5,-4.2],[18.5,-GS],[ZT,-GS],[ZT,-.5],[-5.5,-.5]],X0-.012,X0-.002);
 box('white',X0,-GS,ZT,XE+3,0,18.5);box('white',X0,-.5,ZT,XE+3,.3,ZT+.25);
 cut('cutC',-1.15,ZT,.3,ZT+.25);cut('cutC',-1.4,ZT-.2,-1.15,ZT+.45)}
else{box('conc',X0,-.35,.08,XE-.1,0,.33);box('conc',X0,-.65,-.1,XE,-.35,.5);
 for(const[a,b]of[[CORES[0][1],CORES[1][0]],[CORES[1][1],XE-.1]]){box('conc',a,-.35,14.6,b,0,14.85);box('conc',a,-.65,14.45,b,-.35,15.05)}
 box('conc',XE-.35,-.35,.33,XE-.1,0,14.6);box('conc',XE-.5,-.65,.5,XE+.1,-.35,14.45);box('conc',X0,-GS,CZ[0]+T,CORES[0][1],0,CZ[1]-T)}
cut('cutC',-.35,.08,-(ST?0:GS),.33);cut('cutC',-.65,-.1,-.35,.5);
cut('cutC',-GS,ST?CZ[0]+T:ZT+.25,0,ST?CZ[1]-T:16.95);
cut('cutC',-3.5,7.4,-2,16.85);cut('cutC',-2,CZ[0],-GS,CZ[0]+T);cut('cutC',-2,CZ[1]-T,-GS,CZ[1]);
if(ST){box('conc',X0,-3.5,7.4,18.9,-2,16.85);box('conc',35.8,-3.5,7.4,44.8,-2,16.85);
 for(const[a,b]of CORES){box('conc',Math.max(a,X0),-2,CZ[0],b,0,CZ[0]+T);box('conc',Math.max(a,X0),-2,CZ[1]-T,b,0,CZ[1]);box('conc',b-T,-2,CZ[0],b,0,CZ[1]);const m=a<20?14.3:40.1;box('conc',m,-2,CZ[0]+T,m+T,0,CZ[1]-T)}
}
const plate=(z0,z1,x1,g=.05)=>[[X0,z0],[x1,z0],[x1,z1],[CORES[1][1]+g,z1],[CORES[1][1]+g,CZ[0]-g],[CORES[1][0]-g,CZ[0]-g],[CORES[1][0]-g,z1],[CORES[0][1]+g,z1],[CORES[0][1]+g,CZ[0]-g],[X0,CZ[0]-g]];
slab('conc',plate(0,14.95,XE),H1-.6,H1);cut('cutC',H1-.6,0,H1,CZ[0]);
const inCore=(x,z)=>z>CZ[0]-.3&&CORES.some(c=>x>c[0]-.3&&x<c[1]+.3);
for(let x=X0+.6+1.2;x<XE;x+=5)for(const z of[.75,4.8,9.6,14.2])if(!inCore(x,z)){if(ST){box('conc',x-1.4,-1.05,z-1.4,x+1.4,-.35,z+1.4);box('conc',x-.27,-.35,z-.27,x+.27,0,z+.27,false)}box('conc',x-.27,0,z-.27,x+.27,H1-.6,z+.27)}
for(let n=3;n<=18;n++){const y=FL(n);
  slab('wood',plate(ZA,ZB,XB),y-TOP-CLT,y-TOP);if(!ST)slab(n==18&&!DK?'blue':'white',plate(ZA,ZB,XB),y-TOP,y);
  if(ST){const e=y-TOP+.004;for(const p of PANELS){const a=Math.max(p[0],X0);if(p[2]<=X0)continue;for(const[u,v,w,q]of[[a,p[1],p[2],p[1]],[p[2],p[1],p[2],p[3]]])LW.push(new Float32Array([u,e,v,w,e,q]))}}
  cut('cutW',y-TOP-CLT,ZA,y-TOP,CZ[0]-.05);if(!ST)cut('cutC',y-TOP,.17,y,CZ[0]-.05,false);
  if(Q.has('ply'))for(const a of[.032,.067,.102,.137])line(X0-.03,y-TOP-CLT+a,.17,X0-.03,y-TOP-CLT+a,CZ[0]-.05);
  prof('steel',[[CZ[0],y-TOP-CLT],[CZ[0]-.13,y-TOP-CLT],[CZ[0],y-TOP-CLT-.13]],X0,CORES[0][1])}
for(let n=2;n<=18;n++)for(const x of XG)if(x>X0)for(const z of YG)if(!inCore(x,z)){const d=n>=10?.1075:.1325;box('wood',x-.1325,FL(n),z-d,x+.1325,n<18?FL(n+1)-TOP-CLT:ROOF-.45,z+d)}
if(!ST){const s=new THREE.Shape();const yb=H1-.6,yt=ROOF+.75;[[X0,yb],[XE,yb],[XE,yt],[X0,yt]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));
 const win=[[1106,1139],[1175,1194],[1243,1261],[1289,1308],[1356,1374],[1402,1420],[1470,1488],[1516,1534],[1583,1601],[1629,1647],[1696,1714],[1742,1760],[1810,1828],[1863,1898]].map(([a,b])=>[XE-(b-1103)/14.08,XE-(a-1103)/14.08]);
 for(let n=2;n<=18;n++)for(let[a,b]of win){if(b<=X0+.2)continue;a=Math.max(a,X0+.12);const y0=FL(n)+.4,y1=FL(n)+2.4;const h=new THREE.Path();h.moveTo(a,y0);h.lineTo(a,y1);h.lineTo(b,y1);h.lineTo(b,y0);h.closePath();s.holes.push(h);
   if(b-.62>a+.2)line(b-.62,y0,.1,b-.62,y1,.1)}
 const g=new THREE.ExtrudeGeometry(s,{depth:.17,bevelEnabled:false});push('white',g);
 box('glass',X0,H1,.11,XE,ROOF,.13,false);
 for(let n=3;n<=18;n++)line(X0,FL(n)-.35,-.01,XE,FL(n)-.35,-.01);line(X0,FL(18)+2.46,-.01,XE,FL(18)+2.46,-.01);
 for(let i=1;XE-8*i>X0;i++)line(XE-8*i,yb,-.01,XE-8*i,yt,-.01);
 for(let n=2;n<=18;n++)cut('white',FL(n)-(n>2?.35:.6),0,FL(n)+.4,.17);cut('white',ROOF-1.1,0,yt,.17)}
if(!ST){box('white',XE-.17,H1-.6,0,XE,ROOF+.75,14.95);box('white',CORES[0][1],H1-.6,14.78,CORES[1][0],ROOF+.75,14.95);box('white',CORES[1][1],H1-.6,14.78,XE,ROOF+.75,14.95);}
for(const x of XG)if(x>X0)box('steel',x-.08,ROOF-.45,.2,x+.08,ROOF-.12,inCore(x,12)?CZ[0]:14.7);
if(!ST){slab('white',[[X0,.17],[55.5,.17],[55.5,14.78],[CORES[0][1]+.05,14.78],[CORES[0][1]+.05,CZ[0]-.05],[X0,CZ[0]-.05]],ROOF-.12,ROOF+.1);cut('steel',ROOF-.45,.17,ROOF+.1,CZ[0]);
box('white',X0,ROOF+.95,-.8,XE+.8,ROOF+1.03,.5);for(let x=X0+.5;x<XE;x+=1.33)box('steel',x-.03,ROOF+.75,.03,x+.03,ROOF+.95,.1,false);
box('white',X0,3.65,-3.2,XE,3.8,-.1);for(let x=X0+2;x<XE;x+=5)line(x,3.8,-3,x,H1-.3,0);}
function core(i,top){const[a,b]=CORES[i],m=i?40.1:14.3,cap=top;top-=.25;
 const x0=i?a:X0;
 box('conc',m,0,CZ[0],m+T,top,CZ[1]);
 if(i){box('conc',b-T,0,CZ[0],b,top,CZ[1]);box('conc',a,0,CZ[0],b,top,CZ[0]+T);box('conc',a,0,CZ[1]-T,b,top,CZ[1]);box('conc',a,0,CZ[0]+T,a+.35,top,CZ[0]+1);box('conc',a,0,CZ[1]-1,a+.35,top,CZ[1]-T);for(let n=2;n<=19;n++){const y=n<19?FL(n):top;box('conc',a,y-.6,CZ[0]+1,a+.35,y,CZ[1]-1)}
   box('conc',a,top,CZ[0],b,cap,CZ[1]);return}
 box('conc',13.3,0,CZ[0],b,top,CZ[0]+T);box('conc',13.0,0,CZ[1]-T,b,top,CZ[1]);
 box('conc',b-.35,0,CZ[0],b,top,CZ[1]);
 box('conc',X0,0,CZ[0],12.35,top,CZ[0]+T);box('conc',X0,0,CZ[1]-T,12.6,top,CZ[1]);
 for(let n=1;n<=19;n++){const y=n<19?FL(n):ROOF+.1,hd=n==1?2.4:2.15,nx=n<18?FL(n+1):n==18?ROOF+.1:top;box('conc',12.35,y+hd,CZ[0],13.3,nx,CZ[0]+T);
   box('conc',12.6,n==1?0:y-1.0,CZ[1]-T,13.0,n==19?top:y+.4,CZ[1])}
 box('conc',X0,top,CZ[0],b,cap,CZ[1]);
 cut('cutC',-.0,CZ[0],top,CZ[0]+T);cut('cutC',0,CZ[1]-T,top,CZ[1]);cut('cutC',top,CZ[0],cap,CZ[1]);
 for(let n=2;n<=18;n++)line(m-.004,FL(n),CZ[0]+T,m-.004,FL(n),CZ[1]-T)}
core(0,CTOP);core(1,ROOF-.13);if(!ST)box('white',CORES[1][0],ROOF-.13,14.78,CORES[1][1],ROOF+.75,CZ[1]);
{const xs=13.1,xe=14.3,A=11,B=13.25,zi=CZ[0]+T,zo=CZ[1]-T;
 const fl=(z0,y0,z1,y1,k)=>{const dz=(z1-z0)/k,dy=(y1-y0)/k,p=[[z0,y0]];for(let i=0;i<k;i++)p.push([z0+dz*i,y0+dy*(i+1)],[z0+dz*(i+1),y0+dy*(i+1)]);p.push([z1,y1-.17],[z0,y0-.17]);return p};
 const near=(...a)=>{prof('conc',fl(...a),X0,xs);prof('cutC',fl(...a),X0-.02,X0-.004)},far=(...a)=>prof('conc',fl(...a),xs,xe);
 const land=(y,z0,z1)=>{box('conc',X0,y-.17,z0,xe,y,z1);cut('cutC',y-.17,z0,y,z1)};
 for(let n=2;n<18;n++){const y0=FL(n),y1=FL(n+1),m=(y0+y1)/2;far(A,y0,B,m,8);near(B,m,A,y1,8);land(m,B,zo);land(y1,zi,A)}
 const m=FL(18)+1.95,r=ROOF+.1;far(A,FL(18),13.75,m,11);near(13.75,m,10.4,r,12);land(m,13.75,zo);land(r,zi,10.4);
 const h=H1-1.45,q=h-1.15;near(13.85,0,10.4,q,13);far(11.9,q,13.45,h,6);near(13.45,h,11.25,H1,8);land(q,zi,10.4);box('conc',xs,q-.17,10.4,xe,q,11.9);land(h,13.45,zo);land(H1,zi,11.25)}
if(!ST){const x=13.1,z=4.6,y=FL(18);const add=(g,dx,dy,dz)=>{g.translate(x+dx,y+dy,z+dz);push('dark',g,false)};
 add(new THREE.SphereGeometry(.125,20,14),0,1.6,0);add(new THREE.CylinderGeometry(.19,.13,.66,16),0,1.1,0);for(const s of[-1,1])add(new THREE.CylinderGeometry(.085,.06,.8,12),0,.4,s*.085)}


function timber(c){return new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide})}
return{COL,timber}};
SCENES.sway=(q,$T,part)=>{
const PANELS=[[-0.625, 0.35, 7.375, 3.2], [7.375, 0.35, 15.375, 3.2], [15.375, 0.35, 23.375, 3.2], [23.375, 0.35, 31.375, 3.2], [31.375, 0.35, 39.375, 3.2], [39.375, 0.35, 47.375, 3.2], [47.375, 0.35, 55.375, 3.2], [-0.625, 3.2, 11.375, 6.05], [11.375, 3.2, 19.375, 6.05], [19.375, 3.2, 27.375, 6.05], [27.375, 3.2, 35.375, 6.05], [35.375, 3.2, 43.375, 6.05], [43.375, 3.2, 55.375, 6.05], [-0.625, 6.05, 7.375, 8.9], [7.375, 6.05, 15.375, 8.9], [15.375, 6.05, 23.375, 8.9], [23.375, 6.05, 31.375, 8.9], [31.375, 6.05, 39.375, 8.9], [39.375, 6.05, 47.375, 8.9], [47.375, 6.05, 55.375, 8.9], [-0.625, 8.9, 11.375, 11.75], [17.375, 8.9, 23.375, 11.75], [23.375, 8.9, 31.375, 11.75], [31.375, 8.9, 37.375, 11.75], [43.375, 8.9, 55.375, 11.75], [-0.625, 11.75, 11.375, 14.6], [17.375, 11.75, 27.375, 14.6], [27.375, 11.75, 37.375, 14.6], [43.375, 11.75, 55.375, 14.6]];

const Q=q, num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',-60)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',44),CX=num('cx',0),CY=num('cy',0),N=num('n',160);
const DK=false,H1=5,HF=2.81,FL=n=>n==1?0:H1+(n-2)*HF,CLT=.169,TOP=.04,XE=55.375;
const XG=[0.15,3.375,7.375,11.375,15.375,19.375,23.375,27.375,31.375,35.375,39.375,43.375,47.375,51.375,54.75],YG=[.8,3.2,6.05,8.9,11.75,14.15];
const CORES=[[11.47,17.38,57.9],[37.33,43.27,54]],CZ=[8.98,15.44];
const COL={conc:0xc3c6c9,wood:0xe0b67c};
const G=$T.g,L=$T.l,LW=$T.lw;const LL=c=>c=='wood'||c=='cutW'?LW:L;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)LL(c).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
function box(c,x0,y0,z0,x1,y1,z1,edge=true){const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);push(c,g,edge)}
function slab(c,pts,y0,y1,edge=true){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1,0);push(c,g,edge)}
const g0=.05,plate=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[CORES[1][1]+g0,z1],[CORES[1][1]+g0,CZ[0]-g0],[CORES[1][0]-g0,CZ[0]-g0],[CORES[1][0]-g0,z1],[CORES[0][1]+g0,z1],[CORES[0][1]+g0,CZ[0]-g0],[CORES[0][0]-g0,CZ[0]-g0],[CORES[0][0]-g0,z1],[x0,z1]];
slab('conc',plate(-.3,0,XE+.3,14.95),H1-.6,H1);
const inCore=(x,z)=>z>CZ[0]-.3&&CORES.some(c=>x>c[0]-.3&&x<c[1]+.3);
for(let x=.6;x<XE;x+=5)for(const z of[.75,4.8,9.6,14.2])if(!inCore(x,z))box('conc',x-.27,0,z-.27,x+.27,H1-.6,z+.27);
for(let n=3;n<=18;n++){const y=FL(n);slab('wood',plate(-.6,.35,XE,14.6),y-TOP-CLT,y-TOP);
 for(const p of PANELS)for(const[u,v,w,q]of[[p[0],p[1],p[2],p[1]],[p[2],p[1],p[2],p[3]]])LW.push(new Float32Array([u,y-TOP+.004,v,w,y-TOP+.004,q]))}
for(let n=2;n<18;n++)for(const x of XG)for(const z of YG)if(!inCore(x,z)){const d=n>=10?.1075:.1325;box('wood',x-.1325,FL(n),z-d,x+.1325,FL(n+1)-TOP-CLT,z+d)}
for(const[a,b,t]of CORES)box('conc',a,0,CZ[0],b,t,CZ[1]);

const wc=new THREE.Color(COL.wood),GRAIN=new THREE.ShaderMaterial({uniforms:{c:{value:wc}},vertexShader:'attribute vec3 op;varying vec3 p,n;void main(){p=op;n=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform vec3 c;varying vec3 p,n;float h(vec2 a){return fract(sin(dot(a,vec2(12.98,78.23)))*43758.5);}
 float f(vec2 a){vec2 i=floor(a),d=fract(a);d=d*d*(3.-2.*d);return mix(mix(h(i),h(i+vec2(1,0)),d.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),d.x),d.y);}
 void main(){vec2 q=abs(n.y)>.5?vec2(p.x*.22+floor(p.z/2.85)*7.,p.z):vec2(p.y*.4,(p.x+p.z)*1.6);float g=f(q*vec2(1.,3.2)*1.)*.5+f(q*vec2(1.7,8.5))*.5;gl_FragColor=vec4(c*(.86+.24*g),1.);}`});
function timber(c){return c=='wood'?GRAIN:new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide})}
return{COL,timber}};
SCENES.fire=(q,$T,part)=>{
const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/20;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
Object.assign(COL,{conc:0xc9cbcd,cutK:0xb2b5b7,gyp:0xf4f3f0,cutG:0xe0ddd5,head:0x8d9194});
const Z0=-700,Z1=700,XB=1500,XC=330,YB=-num('hc',900);
const face=(c,x,z0,y0,z1,y1)=>box(c,x-.5,y0,z0,x-.1,y1,z1);
{const Y=[0,32,67,102,137,T];for(let i=0;i<5;i++){const c=i%2;box(c?'cltX':'clt',0,Y[i],Z0,XB,Y[i+1],Z1);face(c?'cutX':'cutC',0,Z0,Y[i],Z1,Y[i+1]);box(c?'cutX':'cutC',0,Y[i],Z0-.4,XB,Y[i+1],Z0-.1)}}
box('conc',0,T,Z0,XB,T+40,Z1);face('cutK',0,Z0,T,Z1,T+40);
for(const[x,y]of[[640,-16],[880,-89],[1080,-105]]){part('b'+(x==640?0:x==880?1:2));box('gyp',x,y,Z0,XB,y+16,Z1);face('cutG',x,Z0,y,Z1,y+16)}
part('');box('wood',XC-B,YB,-B,XC+B,0,B);box('cutW',XC-B,YB-.5,-B,XC+B,YB-.1,B);
for(let i=0;i<3;i++){part('s'+i);const r=B+16*i,q=r+16;for(const[x0,z0,x1,z1]of[[-q,-q,-r,q],[r,-q,q,q],[-r,-q,r,-r],[-r,r,r,q]]){box('gyp',XC+x0,YB,z0,XC+x1,0,z1,false);box('cutG',XC+x0,YB-.5,z0,XC+x1,YB-.1,z1,false)}
 for(const p of[r,q])for(const[a,b,c,d]of[[-p,-p,-p,p],[-p,p,p,p],[p,p,p,-p],[p,-p,-p,-p]])line(L,XC+a,YB-1,b,XC+c,YB-1,d)}
{const q=B+48;for(const[a,b]of[[-q,-q],[-q,q],[q,-q]])line(L,XC+a-.6,YB,b,XC+a-.6,0,b);line(L,XC-q-.8,-.8,-q,XC-q-.8,-.8,q);line(L,XC-q,-.8,-q-.8,XC+q,-.8,-q-.8)}
part('k');{const g=new THREE.CylinderGeometry(38*U,38*U,8*U,48);g.translate(1290*U,-109*U,-330*U);push('head',g);const h=new THREE.CylinderGeometry(13*U,13*U,26*U,32);h.translate(1290*U,-124*U,-330*U);push('head',h)}

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*20.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+300.)/140.)+ly*7.;p=mod(w+300.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.cost=(q,$T,part)=>{
const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/20;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
Object.assign(COL,{conc:0xc9cbcd,cutK:0xb2b5b7,gyp:0xf4f3f0,cutG:0xe6e4df});
const Z0=-620,Z1=620,XB=1000,GAP=46,PEEL=190,XC=470,XF=190;
const face=(c,x,z0,y0,z1,y1)=>box(c,x-.5,y0,z0,x-.1,y1,z1);
{const Y=[0,32,67,102,137,T];for(let i=0;i<5;i++){const c=i%2;box(c?'cltX':'clt',0,Y[i],Z0,XB,Y[i+1],Z1);face(c?'cutX':'cutC',0,Z0,Y[i],Z1,Y[i+1]);box(c?'cutX':'cutC',0,Y[i],Z0-.4,XB,Y[i+1],Z0-.1)}}
part('top');box('conc',XF,T,Z0,XB,T+40,Z1);face('cutK',XF,Z0,T,Z1,T+40);
for(let i=0;i<3;i++){part('b'+i);const y=-(i+1)*(GAP+16),x=-(i+1)*PEEL;box('gyp',x,y,Z0,XB,y+16,Z1);face('cutG',x,Z0,y,Z1,y+16)}
part('');const col=(y0,y1,r,c)=>box(c,XC-r,y0,-r,XC+r,y1,r);
for(const[a,b,c,d]of[[-B,-B,-B,B],[-B,-B,B,-B]])line(LW,XC+a-.8,T+40.5,b-.8,XC+c-.8,T+40.5,d-.8);
const lam=(y0,y1)=>{for(let i=1;i<7;i++){const z=-B+i*2*B/7;line(LW,XC-B-.8,y0,z,XC-B-.8,y1,z)}};
const YB=-1420,T0=T+330;col(T,T0,B,'wood');face('cutW',XC-B,-B,T,B,T0);lam(T,T0);
col(YB,-3*(GAP+16),B,'wood');face('cutW',XC-B,-B,YB,B,-3*(GAP+16));lam(YB,-3*(GAP+16));
for(let i=0;i<3;i++)part('s'+i),col(YB,-690-i*210,B+16*(i+1),'gyp');

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*20.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+300.)/140.)+ly*7.;p=mod(w+300.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.detail=(q,$T,part)=>{
const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/20;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
const wall2=(c,R,r,y0,y1)=>{for(const s of[-1,1])cut(c,Math.min(s*R,s*r),y0,Math.max(s*R,s*r),y1)};
const PART=Q.get('part')||'joint';
Object.assign(COL,{conc:0xe0e1e2,cutK:0xc6c8c9,grout:0xf0eee8,cutG:0xe9e5da,cutT:0x8fcbea});
if(PART=='joint'){
for(const[y0,y1]of[[-PT-HC,-PT],[YC,YC+HC]]){part(y0<0?'':'up');box('wood',0,y0,-B,B,y1,B);cut('cutW',-B,y0,B,y1);for(let i=1;i<7;i++){const z=-B+i*2*B/7;line(LW,-.7,y0,z,-.7,y1,z)}}
for(const y of[-PT,YP]){part(y<0?'':'up');box('steel',0,y,-B,B,y+PT,B);cut('cutS',-B,y,B,y+PT)}
part('clt');{const Y=[0,32,67,102,137,T];
 for(let i=0;i<5;i++){const c=i%2?'cutX':'cutC';slab(i%2?'cltX':'clt',[[0,-WC],[DC,-WC],[DC,WC],[0,WC],...arc(HOLE,90,-90)],Y[i],Y[i+1]);
  cut(c,-WC,Y[i],-HOLE,Y[i+1]);cut(c,HOLE,Y[i],WC,Y[i+1]);box(c,0,Y[i],-WC-.4,DC,Y[i+1],-WC-.1)}}
const wall=(c,R,r,y0,y1)=>{for(const s of[-1,1])cut(c,Math.min(s*R,s*r),y0,Math.max(s*R,s*r),y1)};
part('');ring('steel',RO,RI,0,HS);wall('cutS',RO,RI,0,HS);
part('shim');for(let i=0;i<NS;i++){ring('shim',RO,RI,HS+i*ST,HS+(i+1)*ST);wall('shim',RO,RI,HS+i*ST,HS+(i+1)*ST)}
part('up');ring('steel',ro,ri,45,YP);wall('cutS',ro,ri,45,YP);
disc('steel',ri,YP-14,YP-4);cut('cutS',-ri,YP-14,ri,YP-4);part('');disc('steel',RI,4,14);cut('cutS',-RI,4,RI,14);
for(const s of[-1,1]){for(const[y,z]of[[YP-22,20*s],[14,30*s]]){part(y>99?'up':'');slab('steel',[[0,z-9],[8,z-9],[8,z+9],[0,z+9]],y,y+8);cut('cutS',z-9,y,z+9,y+8)}}
part('clt');slab('steel',[[0,-150],[150,-150],[150,150],[0,150],...arc(67,90,-90)],T,T+3);cut('cutS',-150,T,-67,T+3);cut('cutS',67,T,150,T+3);
for(const z of[-118,118]){rod(118,z,14,T+3,T+16,6);rod(118,z,8,T+16,T+27)}

}else if(PART=='base'){
 const GR=38,P2=GR+25,H2=P2+150,P3=H2+25,XB=225,X1=185;
 box('wood',0,P3,-B,XB,P3+260,B);cut('cutW',-B,P3,B,P3+260);for(let i=1;i<7;i++){const z=-B+i*2*B/7;line(LW,-.7,P3,z,-.7,P3+260,z)}
 for(const y of[GR,H2]){box('steel',0,y,-B,XB,y+25,B);cut('cutS',-B,y,B,y+25)}
 rod(92.5,0,RO,P2,H2,64);
 box('conc',0,-260,-330,420,0,330);cut('cutK',-330,-260,330,0);box('grout',0,0,-B,XB,GR,B);cut('cutG',-B,0,B,GR);
 for(const z of[-92.5,92.5]){rod(X1,z,9.5,P2,P2+30);rod(X1,z,16,P2,P2+16,6);rod(0,z,9.5,-205,P2+30);rod(0,z,17,-218,-205,6);rod(0,z,16,P2,P2+16,6);rod(0,z,16,H2-14,H2,6);rod(0,z,8,H2-24,H2-14);
  const g=new THREE.CylinderGeometry(17*U,17*U,17*U,6);g.rotateY(.4);g.translate(0,(GR-8.5)*U,z*U);push('shim',g)}
}else{
 const SILL=221,DX=300;
 box('conc',0,-330,-450,DX,SILL,0);cut('cutK',-450,-330,0,SILL);
 {const Y=[0,32,67,102,137,T];for(let i=0;i<5;i++){box(i%2?'cltX':'clt',0,Y[i],37,DX,Y[i+1],700);cut(i%2?'cutX':'cutC',37,Y[i],700,Y[i+1]);box(i%2?'cutX':'cutC',0,Y[i],700.1,DX,Y[i+1],700.4)}}
 const prism=(c,x0,x1)=>{const s=new THREE.Shape([[0,0],[37,0],[37,T],[700,T],[700,T+42],[0,SILL]].map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(x1-x0)*U,bevelEnabled:false});g.rotateY(-Math.PI/2);g.translate(x1*U,0,0);push(c,g)};
 prism('conc',0,DX);prism('cutT',-.5,-.1);
 box('steel',0,-15,0,DX,0,203);cut('cutS',0,-15,203,0);box('steel',0,-150,0,DX,-15,15);cut('cutS',0,-150,15,-15);cut('cutS',-18,-172,0,22);
}

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*20.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+300.)/140.)+ly*7.;p=mod(w+300.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.rise=(q,$T,part)=>{const CUM=[0.0, 4.37, 8.535, 12.494, 16.248, 19.795, 23.136, 26.27, 29.197, 32.335, 35.216, 37.84, 40.205, 42.311, 44.154, 45.73, 47.015, 48.0];
const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=false,U=1;
const COL={shim:0x8fcbea,coil:0xc98f42,wood:0xe0b478,cutC:0xc98f42,clt:0xe6c795,conc:0xd3d4d5,cutK:0xa3a6a8,steel:0xb9bdc0};
const HT=2.81,T=.30,CW=.46,DZ=8.4,DX=4.6,MAG=100;
const G=$T.g,L=$T.l,LW=$T.lw;
const box=(c,x0,y0,z0,x1,y1,z1)=>{const g=new THREE.BoxGeometry(x1-x0,y1-y0,z1-z0);g.translate((x0+x1)/2,(y0+y1)/2,(z0+z1)/2);(G[c]=G[c]||[]).push(g.toNonIndexed().attributes.position.array);(c=='wood'||c[0]=='c'&&c!='conc'&&c!='cutK'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
function tower(z0,f){for(let n=2;n<19;n++){const a=f(n),b=f(n+1),r=n==18,t=r?.24:T;
  for(const x of[.55,3.4])for(const z of[-2.85,0,2.85])box('wood',x,a,z0+z-CW/2,x+CW,b-t,z0+z+CW/2);
  if(r)box('steel',0,b-t,z0-DZ/2,DX,b,z0+DZ/2);else{box('clt',0,b-t,z0-DZ/2,DX,b,z0+DZ/2);box('cutC',-.02,b-t,z0-DZ/2,0,b,z0+DZ/2)}}}
const ZL=-num('gap',9),ZR=num('gap',9);
function spring(z,x,y0,y1,R=1.05,r=.17,turns=5){class C extends THREE.Curve{getPoint(t){const e=.09,a=t*turns*2*Math.PI,k=t<e?0:t>1-e?1:(t-e)/(1-2*e);return new THREE.Vector3(x+R*Math.cos(a),y0+r+(y1-y0-2*r)*k,z+R*Math.sin(a))}}
  const g=new THREE.TubeGeometry(new C(),220,r,10);(G.coil=G.coil||[]).push(g.toNonIndexed().attributes.position.array)}
const core=(z0,w,top)=>{box('conc',0,0,z0-w,DX,top,z0+w);for(let n=3;n<20;n++){const y=(n-2)*HT;L.push(new Float32Array([-.03,y,z0-w,-.03,y,z0+w]))}};
if(Q.has('v2core')){for(let n=2;n<19;n++){const a=(n-2)*HT,b=a+HT,r=n==18,t=r?.24:T;part('s'+n);spring(8.6,DX/2,a,b-t);
  if([7,11,15].includes(n)){part('h'+n);const g=new THREE.CylinderGeometry(1.35,1.35,.8,48);g.translate(DX/2,a+.4,8.6);(G.shim=G.shim||[]).push(g.toNonIndexed().attributes.position.array);L.push(new THREE.EdgesGeometry(g,30).attributes.position.array)}
  part('p'+(n+1));if(r)box('steel',0,b-t,8.6-DZ/2,DX,b,8.6+DZ/2);else{box('clt',0,b-t,8.6-DZ/2,DX,b,8.6+DZ/2);box('cutC',-.02,b-t,8.6-DZ/2,0,b,8.6+DZ/2)}}
 part('');core(0,3.4,17*HT+1.6);box('conc',-.4,-1,-4.6,DX+.6,0,14);box('cutK',-.42,-1,-4.6,-.4,0,14);
}else if(Q.has('v2time')){const A=2.15;part('sp');spring(0,A,0,10,1.45,.26,6);part('fl');box('clt',0,10,-A,2*A,10.42,A);box('cutC',-.02,10,-A,0,10.42,A);
 for(let k=1;k<5;k++){part('l'+k);const y=10+k*.85;if(k<4){box('clt',0,y,-A,2*A,y+.42,A);box('cutC',-.02,y,-A,0,y+.42,A)}else box('steel',0,y,-A,2*A,y+.3,A);for(const zz of[-1.5,1.5])for(const x of[.3,3.6])box('wood',x,y-.43,zz-.2,x+.4,y,zz+.2)}
 part('');box('conc',-.6,-.9,-5,2*A+.6,0,5);box('cutK',-.62,-.9,-5,-.6,0,5);
}else if(Q.has('core')){const f=n=>(n-2)*HT-CUM[n-2]*MAG/1000,ns=n=>[7,11,15].filter(v=>n>v).length*.8;
 for(const[z0,k]of[[-8.6,0],[8.6,1]])for(let n=2;n<19;n++){const a=f(n)+k*ns(n),b=f(n+1)+k*ns(n+1),r=n==18,t=r?.24:T,sh=k&&[7,11,15].includes(n)?.8:0;
  if(sh){const g=new THREE.CylinderGeometry(1.35,1.35,.8,48);g.translate(DX/2,a+.4,z0);(G.shim=G.shim||[]).push(g.toNonIndexed().attributes.position.array);L.push(new THREE.EdgesGeometry(g,30).attributes.position.array)}
  spring(z0,DX/2,a+sh,b-t);
  if(r)box('steel',0,b-t,z0-DZ/2,DX,b,z0+DZ/2);else{box('clt',0,b-t,z0-DZ/2,DX,b,z0+DZ/2);box('cutC',-.02,b-t,z0-DZ/2,0,b,z0+DZ/2)}}
 core(0,3.4,17*HT+1.6);box('conc',-.4,-1,-14,DX+.6,0,14);box('cutK',-.42,-1,-14,-.4,0,14);
}else if(Q.has('site')){tower(8.6,n=>(n-2)*HT);for(const n of[7,11,15])for(const x of[.55,3.4])for(const z of[-2.85,0,2.85])box('shim',x-.12,(n-2)*HT,8.6+z-CW/2-.12,x+CW+.12,(n-2)*HT+.42,8.6+z+CW/2+.12);
 core(0,3.4,17*HT+1.6);box('conc',-.4,-1,-4.6,DX+.6,0,14);box('cutK',-.42,-1,-4.6,-.4,0,14);
}else if(Q.has('time')){const zs=[-8,0,8],top=[10,8,6],A=2.15;
 zs.forEach((z,i)=>{const h=top[i];spring(z,A,0,h,1.45,.26,6);box('clt',0,h,z-A,2*A,h+.42,z+A);box('cutC',-.02,h,z-A,0,h+.42,z+A);
  if(i)for(let k=1;k<5;k++){const y=h+k*.85;if(k<4){box('clt',0,y,z-A,2*A,y+.42,z+A);box('cutC',-.02,y,z-A,0,y+.42,z+A)}else box('steel',0,y,z-A,2*A,y+.3,z+A);
   for(const zz of[-1.5,1.5])for(const x of[.3,3.6])box('wood',x,y-.43,z+zz-.2,x+.4,y,z+zz+.2)}});
 box('conc',-.6,-.9,zs[0]-2.9,2*A+.6,0,zs[2]+2.9);box('cutK',-.62,-.9,zs[0]-2.9,-.6,0,zs[2]+2.9);
}else if(Q.has('spring')){const f=n=>(n-2)*HT-CUM[n-2]*MAG/1000;
 for(let n=2;n<19;n++){const a=f(n),b=f(n+1),r=n==18,t=r?.24:T;spring(0,DX/2,a,b-t);
  if(r)box('steel',0,b-t,-DZ/2,DX,b,DZ/2);else{box('clt',0,b-t,-DZ/2,DX,b,DZ/2);box('cutC',-.02,b-t,-DZ/2,0,b,DZ/2)}}
 box('conc',-.4,-1,-DZ/2-1.2,DX+.6,0,DZ/2+1.2);box('cutK',-.42,-1,-DZ/2-1.2,-.4,0,DZ/2+1.2);
}else{
tower(ZL,n=>(n-2)*HT);
tower(ZR,n=>(n-2)*HT-CUM[n-2]*MAG/1000);
box('conc',-.4,-1.0,ZL-DZ/2-1.2,DX+.6,0,ZR+DZ/2+1.2);box('cutK',-.42,-1.0,ZL-DZ/2-1.2,-.4,0,ZR+DZ/2+1.2);
}

function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(!['wood','clt','cutC'].includes(c))return m;const K=c=='wood'?0:c=='clt'?1:2;
 m.customProgramCacheKey=()=>'t'+K;
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{float k;if(${K}==0){k=1.04-.20*ns(vec2((wp.z+wp.x+40.)*16.,wp.y*.7));}
else if(${K}==1){float b=floor((wp.z+40.)/.7);k=1.03-.10*h1(b+floor(wp.y))-.10*ns(vec2((wp.z+40.)*9.,wp.x*.8+b*7.));}
else{k=1.04-.14*ns(vec2((wp.z+40.)*1.2,wp.y*22.));}
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.noise=(q,$T,part)=>{
const{person,prop}=PEOPLE(1/125,(...a)=>push(...a));const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/125;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
Object.assign(COL,{conc:0xc9cbcd,cutK:0xa9adb0,gyp:0xf4f3f0,cutG:0xe4e1d9,carp:0x7d8480,wall:0xf1f0ed,cutS:0x8f969b,steel:0xb4b9bd,man:0xf8f8f7,seat:0xd9dad8,book:0xeeeeec,insu:0xe9e4d6});
const WY=[],D1=2900,ZL=0,ZP=3500,WP=361,ZR=5450,FH=2810,TOPY=FH+2150,face=(c,z0,y0,z1,y1)=>box(c,-.6,y0,z0,-.1,y1,z1);
function floor(y,z0,z1){
 box('carp',0,y,z0,D1,y+8,z1);
 box('conc',0,y-40,z0,D1,y,z1);face('cutK',z0,y-40,z1,y);
 const c=y-209,P=[0,32,67,102,137,169];WY.push(c);
 for(let i=0;i<5;i++){const k=i%2;box(k?'cltX':'clt',0,c+P[i],z0,D1,c+P[i+1],z1);face(k?'cutX':'cutC',z0,c+P[i],z1,c+P[i+1])}
 const g=(a)=>{box('gyp',0,a,z0,D1,a+16,z1);face('cutG',z0,a,z1,a+16)};g(c-16);g(c-89);g(c-105);
 for(let z=z0+150;z<z1-60;z+=400)for(const[a,b,e,f]of[[z,c-54,z+3,c-16],[z+57,c-54,z+60,c-16],[z,c-54,z+60,c-51],[z-22,c-19,z+3,c-16],[z+57,c-19,z+82,c-16]])box('cutS',0,b,a,D1,f,e);
 for(let x=300;x<D1;x+=400){box('steel',x,c-57,z0,x+60,c-54,z1);box('steel',x+28,c-73,z0,x+31,c-54,z1);box('steel',x,c-73,z0,x+30,c-70,z1)}}
floor(0,ZL,ZP+WP);floor(FH,ZL,ZR);
function party(y0,y1){for(const z of[ZP,ZP+16,ZP+WP-32,ZP+WP-16]){box('gyp',0,y0,z,D1,y1,z+16);face('cutG',z,y0,z+16,y1)}
 box('insu',2,y0,ZP+WP-130,D1,y1,ZP+WP-32);face('insu',ZP+WP-130,y0,ZP+WP-32,y1);
 for(let x=0;x<D1;x+=400){box('steel',x,y0,ZP+32,x+3,y1,ZP+95)}
 box('wall',D1-5,y0,ZP+32,D1,y1,ZP+WP-32)}
party(8,FH-314);party(FH+8,TOPY);
function back(z0,z1,y0,y1,w0,w1,b,h){box('wall',D1,y0,z0,D1+120,b,z1);if(h<y1)box('wall',D1,h,z0,D1+120,y1,z1);box('wall',D1,b,z0,D1+120,Math.min(h,y1),w0);box('wall',D1,b,w1,D1+120,Math.min(h,y1),z1)}
back(ZL,ZP+WP,-314,FH-314,900,2500,800,2150);back(ZL,ZR,FH-314,TOPY,900,2500,FH+800,TOPY);
if(!Q.has('lens')){
person({pelvis:[0,945,0],waist:[0,1085,8],chest:[0,1270,14],neck:[0,1440,18],head:[0,1588,34],lean:.03,
 armL:[[178,1395,14],[222,1130,-95],[205,900,-40],[196,770,20]],armR:[[-178,1395,14],[-222,1130,85],[-192,960,255],[-182,888,345]],
 legL:[[88,900,0],[92,520,170],[88,70,335],[88,70,512]],legR:[[-88,900,0],[-90,500,-20],[-88,178,-300],[-88,30,-165]]},[1150,FH+8,1350],0);
{const w=person({pelvis:[0,950,0],waist:[0,1090,6],chest:[0,1275,6],neck:[0,1445,4],head:[0,1592,16],
 armR:[[178,1400,4],[262,1165,130],[150,1478,92],[112,1600,48]],armL:[[-178,1400,4],[-232,1140,60],[-215,1225,300],[-215,1275,420]],
 legL:[[-88,905,0],[-98,500,22],[-108,88,-20],[-135,30,150]],legR:[[88,905,0],[100,500,30],[118,88,30],[150,30,200]]},[1050,FH+8,4800],180);
 prop('cutS',w,[88,1530,18,100,1680,86])}
{const at=[1500,8,1500],yaw=52,w=person({pelvis:[0,545,-20],waist:[0,680,-55],chest:[0,860,-85],neck:[0,1030,-80],head:[0,1165,-38],lean:-.12,nod:-.3,
 armL:[[176,985,-85],[232,730,40],[120,745,262],[70,790,345]],armR:[[-176,985,-85],[-232,730,40],[-120,745,262],[-70,790,345]],
 legL:[[92,520,20],[120,520,440],[118,90,470],[128,30,640]],legR:[[-92,520,20],[-116,520,440],[-112,90,410],[-124,30,580]]},at,yaw,[-480,-20,-400],[480,1330,820]);
 prop('seat',w,[-300,120,-270,300,430,390]);prop('seat',w,[-300,120,-400,300,960,-235]);for(const s of[-1,1])prop('seat',w,[Math.min(s*300,s*400),0,-400,Math.max(s*300,s*400),610,380]);
 for(const s of[-1,1]){const g=new THREE.BoxGeometry(1,1,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=(a.getX(i)+.5)*150*s,h=(a.getY(i)+.5)*230,d=a.getZ(i)*14;a.setXYZ(i,...w([u,770+h*.8+d*.5,330+h*.55-Math.abs(u)*.25+d]))}push('book',g)}}}

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*125.;wp.y=wp.y>1500.?wp.y-2601.:wp.y+209.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+300.)/140.)+ly*7.;p=mod(w+300.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.leak=(q,$T,part)=>{
const{person,prop}=PEOPLE(1/125,(...a)=>push(...a));const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/125;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
Object.assign(COL,{conc:0xc9cbcd,cutK:0xa9adb0,wall:0xf1f0ed,cutG:0xe4e1d9,cutS:0x8f969b,steel:0xb4b9bd,man:0xf8f8f7,tape:0x7b8388,gap:0x4a3a22,ply:0xb98a4a,water:0xa3bac6,hose:0x76838c,hat:0xc3c8cb,glass:0xe3eaed});
const D1=2900,ZR=5700,FH=2810,JS=[1425,4275],face=(c,z0,y0,z1,y1)=>box(c,-.6,y0,z0,-.1,y1,z1);
function floor(y,top){const c=y-209,P=[0,32,67,102,137,169];
 if(top){const w=part();part(y?'top1':w);box('conc',0,y-40,0,D1,y,ZR);face('cutK',0,y-40,ZR,y);part(w)}
 for(let i=0;i<5;i++){const k=i%2;box(k?'cltX':'clt',0,c+P[i],0,D1,c+P[i+1],ZR);face(k?'cutX':'cutC',0,c+P[i],ZR,c+P[i+1])}
 for(const J of JS){box('gap',-1.2,c,J-1.5,-.7,c+144,J+1.5,false);box('ply',-1.2,c+144,J-70,-.7,c+169,J+70)}}
floor(0,1);floor(FH,1);floor(2*FH,0);
const TOP=2*FH-40;for(const J of JS)box('tape',-1,TOP,J-100,D1,TOP+3,J+100);
for(const z of[1425,4275])for(const y of[0,FH])box('wood',1768,y,z-132.5,2033,y+FH-209,z+132.5);
part('wall');
const y1=FH-209;for(const[z0,z1]of[[0,ZR/2],[ZR/2,ZR]]){const a=z0+650,b=z1-650;box('wall',D1,-209,z0,D1+160,750,z1);box('wall',D1,2150,z0,D1+160,FH-40,z1);box('wall',D1,750,z0,D1+160,2150,a);box('wall',D1,750,b,D1+160,2150,z1)}
box('wall',0,-209,ZR,D1+160,FH-40,ZR+160);face('cutG',ZR,-209,ZR+160,FH-40);
part('pool');
const pool=(x,z,rx,rz,y,k=1)=>{const p=[];for(let i=0;i<64;i++){const t=i/64*2*Math.PI,q=1+.09*Math.sin(3*t+k)+.06*Math.sin(5*t+2*k);p.push([Math.max(1,x+rx*q*Math.cos(t)),z+rz*q*Math.sin(t)])}slab('water',p,y,y+3,false)};
pool(420,4330,560,1000,FH);pool(120,1000,240,400,FH,2);part('');pool(600,2850,300,560,TOP,3);
const tube=(c,pts,r)=>push(c,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p.map(v=>v*U)))),60,r*U,14),false);
part('pool');slab('gap',arc(95,0,360).map(p=>[850+p[0],4700+p[1]]),FH+3,FH+7);
if(!Q.has('lens')){
tube('hose',[[850,FH-209,4700],[850,1700,4700],[840,700,4690],[780,130,4560],[560,45,4500],[260,45,4700],[2,45,4700]],42);
const ball=(c,w,[x,y,z],[a,b,d],t=Math.PI/2)=>{const g=new THREE.SphereGeometry(1,28,14,0,2*Math.PI,0,t),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setXYZ(i,...w([x+p.getX(i)*a,y+p.getY(i)*b,z+p.getZ(i)*d]));push(c,g,false)};
const hat=(w,[x,y,z])=>{ball('hat',w,[x,y+62,z+2],[92,88,112]);ball('hat',w,[x,y+60,z+16],[104,12,138])};
part('');
{const h=[0,985,330],w=person({pelvis:[0,470,-120],waist:[0,600,-40],chest:[0,755,95],neck:[0,890,215],head:h,lean:.65,nod:.45,
 armR:[[-172,820,130],[-222,540,250],[-150,280,410],[-110,70,520]],armL:[[172,820,130],[238,590,300],[165,300,440],[120,70,540]],
 legR:[[-88,440,-110],[-100,70,190],[-100,75,-240],[-100,40,-400]],legL:[[88,440,-100],[150,480,310],[150,95,300],[160,30,470]]},[1250,TOP,1995],180,[-480,-20,-650],[480,1250,700]);hat(w,h)}
part('p2');
{const h=[0,1560,150],w=person({pelvis:[0,940,-40],waist:[0,1075,0],chest:[0,1250,60],neck:[0,1415,105],head:h,lean:.25,nod:.3,
 armR:[[-176,1370,70],[-225,1110,170],[-110,960,370],[-50,930,440]],armL:[[176,1370,70],[230,1130,60],[90,1160,260],[20,1190,330]],
 legR:[[-88,895,-40],[-95,500,-90],[-95,130,-360],[-95,30,-220]],legL:[[88,895,-40],[100,500,170],[100,75,230],[105,30,400]]},[1150,FH,1900],0);hat(w,h);
 const a=w([0,1330,190]),b=w([0,45,1150]);tube('hose',[a,b].map(p=>p.map(v=>v/U)),15);prop('cutS',w,[-330,4,1120,330,75,1180])}
part('p3');
{const h=[0,1592,30],w=person({pelvis:[0,948,0],waist:[0,1088,4],chest:[0,1275,8],neck:[0,1445,10],head:h,nod:.15,
 armR:[[-178,1400,8],[-236,1160,120],[-120,1230,400],[-90,1250,500]],armL:[[178,1400,8],[232,1130,20],[205,960,190],[190,900,270]],
 legL:[[88,905,0],[96,500,24],[104,88,-10],[125,30,160]],legR:[[-88,905,0],[-100,500,24],[-112,88,20],[-135,30,190]]},[1820,0,2230],180);hat(w,h);
 prop('hose',w,[-125,1190,500,-55,1330,560]);prop('cutS',w,[-110,1300,560,-104,1306,672]);prop('cutS',w,[-76,1300,560,-70,1306,672])}
part('fan');
{const X=1250,Y=440,Z=3150,put=(c,g,e)=>{g.rotateZ(.0);g.rotateX(-.2);g.rotateY(.95);g.translate(X*U,Y*U,Z*U);push(c,g,e)};
 for(const z of[-70,70])put('cutS',new THREE.TorusGeometry(350*U,16*U,10,44).translate(0,0,z*U),false);
 put('wall',new THREE.CylinderGeometry(352*U,352*U,140*U,44,1,true).rotateX(Math.PI/2),false);
 for(let i=0;i<4;i++){const b=new THREE.CylinderGeometry(120*U,45*U,290*U,3,1);b.scale(1,1,.08);b.translate(0,185*U,0);b.rotateY(.35);b.rotateZ(i*Math.PI/2+.4);put('hose',b,false)}
 put('cutS',new THREE.CylinderGeometry(60*U,60*U,150*U,20).rotateX(Math.PI/2),false);
 for(let i=0;i<3;i++)put('cutS',new THREE.TorusGeometry((110+90*i)*U,5*U,6,40).translate(0,0,70*U),false);
 for(const d of[-1,1])box('cutS',X-20+d*170,0,Z-20-d*230,X+20+d*170,165,Z+20-d*230)}}

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*125.;wp.y=wp.y>4300.?wp.y-5411.:wp.y>1500.?wp.y-2601.:wp.y+209.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+135.)/140.)+ly*7.;p=mod(w+135.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
SCENES.settle=(q,$T,part)=>{
const{person,prop}=PEOPLE(1/125,(...a)=>push(...a));const Q=q,num=(k,d)=>Q.has(k)?+Q.get(k):d;
const W=num('w',4200),H=num('h',3000),AZ=num('az',20)*Math.PI/180,EL=num('el',20)*Math.PI/180,S=num('s',60),CX=num('cx',0),CY=num('cy',0),N=num('n',160),DK=Q.has('dark'),U=1/125;
const COL={wood:0xf3e7d1,cutW:0xd09a4e,cutX:0xdcae6c,cutC:0xd09a4e,steel:0xcfd2d4,cutS:0xa0a5a9,shim:0x8fcbea,clt:0xe0bd8a,cltX:0xe0bd8a};
if(!DK)COL.wood=0xe0bd8a;
if(DK)Object.assign(COL,{wood:0x6b543a,cutW:0xc79452,cutX:0xa5783f,cutC:0xc79452,steel:0x565b60,cutS:0x9aa1a7,shim:0x8fcbea,clt:0x6b543a,cltX:0x6b543a});
const B=132.5,PT=29,T=169,HS=220,RO=63.5,RI=50.5,NS=5,ST=1.6,SH=NS*ST,ro=44.5,ri=38.1,HOLE=69.5,HC=240,WC=290,DC=300,YP=HS+SH,YC=YP+PT;
const G=$T.g,L=$T.l,LW=$T.lw;
const push=(c,g,edge=true)=>{const n=g.index?g.toNonIndexed():g;(G[c]=G[c]||[]).push(n.attributes.position.array);if(edge)(c=='wood'||c[0]=='c'&&c!='cutS'?LW:L).push(new THREE.EdgesGeometry(g,20).attributes.position.array)};
const box=(c,x0,y0,z0,x1,y1,z1,e=true)=>{const g=new THREE.BoxGeometry((x1-x0)*U,(y1-y0)*U,(z1-z0)*U);g.translate((x0+x1)/2*U,(y0+y1)/2*U,(z0+z1)/2*U);push(c,g,e)};
const cut=(c,z0,y0,z1,y1,e=true)=>box(c,-.5,y0,z0,-.1,y1,z1,e);
const line=(l,...p)=>l.push(new Float32Array(p.map(v=>v*U)));
const slab=(c,pts,y0,y1,e=true)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0]*U,p[1]*U)));const g=new THREE.ExtrudeGeometry(s,{depth:(y1-y0)*U,bevelEnabled:false});g.rotateX(Math.PI/2);g.translate(0,y1*U,0);push(c,g,e)};
const arc=(r,a,b,n=48)=>Array.from({length:n+1},(_,i)=>{const t=(a+(b-a)*i/n)*Math.PI/180;return[r*Math.cos(t),r*Math.sin(t)]});
const ring=(c,R,r,y0,y1)=>slab(c,[...arc(R,-90,90),...arc(r,90,-90)],y0,y1);
const disc=(c,R,y0,y1)=>slab(c,arc(R,-90,90),y0,y1);
const vx=-Math.sin(AZ),vz=Math.cos(AZ);
function rod(x,z,r,y0,y1,k=28){const g=new THREE.CylinderGeometry(r*U,r*U,(y1-y0)*U,k);if(k==6)g.rotateY(.4);g.translate(x*U,(y0+y1)/2*U,z*U);push('steel',g);if(k>6)$T.sil.push([x*U,z*U,r*U,y0*U,y1*U,part()])}
Object.assign(COL,{conc:0xc9cbcd,cutK:0xa9adb0,gyp:0xf4f3f0,cutG:0xe4e1d9,wall:0xf1f0ed,cutS:0x8f969b,steel:0xb4b9bd,man:0xf8f8f7,book:0xeeeeec,water:0xa3bac6,shim:0x8fcbea,hole:0x4a4e52});
const D1=2900,ZR=4700,ZC=6500,WT=450,FH=2810,TOPY=FH+1250,face=(c,z0,y0,z1,y1)=>box(c,-.6,y0,z0,-.1,y1,z1);
function floor(y,zt,g2,g3){
 box('conc',0,y-40,zt,D1,y,ZR);face('cutK',zt,y-40,ZR,y);
 const c=y-209,P=[0,32,67,102,137,169];
 for(let i=0;i<5;i++){const k=i%2;box(k?'cltX':'clt',0,c+P[i],0,D1,c+P[i+1],ZR);face(k?'cutX':'cutC',0,c+P[i],ZR,c+P[i+1])}
 const g=(a,z)=>{box('gyp',0,a,z,D1,a+16,ZR);face('cutG',z,a,ZR,a+16)};g(c-16,0);g(c-89,g2);g(c-105,g3);
 for(let z=g2+150;z<ZR-60;z+=400)for(const[a,b,e,f]of[[z,c-54,z+3,c-16],[z+57,c-54,z+60,c-16],[z,c-54,z+60,c-51],[z-22,c-19,z+3,c-16],[z+57,c-19,z+82,c-16]])box('cutS',0,b,a,D1,f,e);
 for(let x=300;x<D1;x+=400){box('steel',x,c-57,g2,x+60,c-54,ZR);box('steel',x+28,c-73,g2,x+31,c-54,ZR);box('steel',x,c-73,g2,x+30,c-70,ZR)}}
floor(0,0,0,0);floor(FH,750,0,0);
const X0=900,Z0=1290,hb=132.5;box('wood',X0-hb,0,Z0-hb,X0+hb,FH-314,Z0+hb);
[[16,1650],[32,1400],[48,1150]].forEach(([t,h])=>box('gyp',X0-hb-t,0,Z0-hb-t,X0+hb+t,h,Z0+hb+t));
{box('steel',X0-hb-20,FH,Z0-hb-20,X0+hb+20,FH+8,Z0+hb+20);rod(X0,Z0,63.5,FH+8,FH+70);{const g=new THREE.CylinderGeometry(92*U,92*U,46*U,32);g.translate(X0*U,(FH+93)*U,Z0*U);push('shim',g)}
box('steel',X0-hb,FH+116,Z0-hb,X0+hb,FH+145,Z0+hb);box('wood',X0-hb,FH+145,Z0-hb,X0+hb,TOPY-150,Z0+hb)}
function back(z0,z1,y0,y1,w0,w1,b,h){box('wall',D1,y0,z0,D1+120,b,z1);if(h<y1)box('wall',D1,h,z0,D1+120,y1,z1);box('wall',D1,b,z0,D1+120,Math.min(h,y1),w0);box('wall',D1,b,w1,D1+120,Math.min(h,y1),z1)}
back(0,ZR,-314,FH-314,1850,3350,800,2150);
const CB=-520,CT=TOPY+250,DX=[1500,2450];
{const z=ZR,e=ZR+WT;box('conc',0,CB,z,DX[0],CT,e);box('conc',DX[1],CB,z,D1,CT,e);
 box('conc',DX[0],CB,z,DX[1],0,e);box('conc',DX[0],2100,z,DX[1],FH,e);face('cutK',z,CB,e,CT);
 box('conc',D1-WT,CB,e,D1,CT,ZC);
 for(const y of[0,FH]){box('conc',0,y-200,e,D1-WT,y,ZC);face('cutK',e,y-200,ZC,y)}}
const pool=(x,z,rx,rz,y,k=1)=>{const p=[];for(let i=0;i<64;i++){const t=i/64*2*Math.PI,q=1+.09*Math.sin(3*t+k)+.06*Math.sin(5*t+2*k);p.push([Math.max(1,x+rx*q*Math.cos(t)),z+rz*q*Math.sin(t)])}slab('water',p,y,y+3,false)};
pool(1250,3150,560,760,FH);
slab('hole',arc(95,0,360).map(p=>[1250+p[0],2900+p[1]]),FH+3,FH+7);
if(!Q.has('lens')){
{person({pelvis:[0,948,0],waist:[0,1088,4],chest:[0,1275,8],neck:[0,1445,10],head:[0,1592,26],nod:.05,
 armR:[[-178,1400,8],[-226,1230,180],[-150,1390,440],[-125,1440,610]],armL:[[178,1400,8],[232,1130,20],[210,925,110],[200,850,175]],
 legL:[[88,905,0],[96,500,24],[104,88,-10],[125,30,160]],legR:[[-88,905,0],[-100,500,24],[-112,88,20],[-135,30,190]]},[1000,0,2330],180)}
{const w=person({pelvis:[0,948,0],waist:[0,1088,4],chest:[0,1275,8],neck:[0,1445,10],head:[0,1592,28],nod:.1,
 armR:[[-176,1400,8],[-232,1150,60],[-190,1120,300],[-165,1130,385]],armL:[[176,1400,8],[232,1150,60],[190,1120,300],[165,1130,385]],
 legL:[[88,905,0],[96,500,24],[104,88,-10],[125,30,160]],legR:[[-88,905,0],[-100,500,10],[-112,88,-40],[-135,30,130]]},[1050,0,3600],138);
 const g=new THREE.BoxGeometry(1,1,1),a=g.attributes.position;for(let i=0;i<a.count;i++){const u=a.getX(i)*520,h=(a.getY(i)+.5)*360,d=a.getZ(i)*8;a.setXYZ(i,...w([u,1085+h*.62,350+h*.78+d]))}push('book',g)}}

const KIND={wood:0,cutW:0,clt:1,cutC:1,cltX:2,cutX:2};
function timber(c){const m=new THREE.MeshBasicMaterial({color:COL[c],side:THREE.DoubleSide});if(DK||!(c in KIND))return m;
 m.customProgramCacheKey=()=>'t'+KIND[c];
 m.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 wp;attribute vec3 op;').replace('#include <begin_vertex>','#include <begin_vertex>\nwp=op*125.;wp.y=wp.y>1500.?wp.y-2601.:wp.y+209.;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 wp;float h1(float n){return fract(sin(n*91.7)*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(h1(n),h1(n+1.),f.x),mix(h1(n+57.),h1(n+58.),f.x),f.y);}`)
  .replace('#include <color_fragment>',`#include <color_fragment>
{const int K=${KIND[c]};float a,p,q,id;
if(K==0){a=wp.y;q=mod(wp.z+132.5,37.857);id=floor((wp.z+132.5)/37.857)+(wp.y>0.?20.:0.);p=wp.x;}
else{float w=K==1?wp.z:wp.x;a=K==1?wp.x:wp.z;float ly=floor(wp.y/33.8);id=floor((w+300.)/140.)+ly*7.;p=mod(w+300.,140.)-70.;q=wp.y-ly*33.8;}
float r1=h1(id+3.),r2=h1(id+11.);vec2 cc=vec2((r1-.5)*90.,r2>.5?-25.-40.*r1:60.+40.*r1);
float d=length(vec2(p,q)-cc)+5.*ns(vec2(a*.008+id,p*.03))+2.*ns(vec2(a*.03,p*.12+id));
float g=.5+.5*sin(d*1.05);g=g*g*g;float f=ns(vec2(a*.05+id*9.,(p+q)*1.1));
float k=1.-(K==0?.085:.12)*g-.06*f+.10*(r2-.5);
if(K>0&&abs(p)>69.2)k*=.80;
diffuseColor.rgb*=vec3(k,mix(1.,k,1.12),mix(1.,k,1.3));}`)};return m}
return{COL,timber}};
