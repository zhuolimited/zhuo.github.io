'use strict';
/* Building sequence in 3D. x across the hall, y along it (0 = first arch at the river, 45.6 = last arch at the square), z = 0 at the lower foot pins. Metres.
   Concrete and equipment measured from the published long section and cross section; U, V read a pixel of those drawings. */
const makeBuild=()=>{
const FL=-.89,U=p=>45.6-(p-65)/14.43,V=p=>FL+(257-p)/14.43;
const START=[0,9.5,17,27.5,35.5],END=44,TOTAL=48,pieces=[],TB=[],LB=[];
/* ---- small mesh kit ---- */
let cur;const sub=(a,b)=>a.map((v,i)=>v-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function piece(o,make){cur={col:'conc',mode:'grow',t:[0,1],off:[0,0,0],alpha:1,z0:1e9,z1:-1e9,...o,t0:TB.length/6,l0:LB.length/8};make();cur.tn=TB.length/6-cur.t0;cur.ln=LB.length/8-cur.l0;pieces.push(cur);return cur;}
function tri(a,b,c){const n=cross(sub(b,a),sub(c,a)),l=Math.hypot(...n)||1;for(const p of[a,b,c]){TB.push(...p,n[0]/l,n[1]/l,n[2]/l);cur.z0=Math.min(cur.z0,p[2]);cur.z1=Math.max(cur.z1,p[2]);}}
const quad=(a,b,c,d)=>{tri(a,b,c);tri(a,c,d);};
function edge(a,b){for(const[e,s]of[[0,-1],[0,1],[1,1],[0,-1],[1,1],[1,-1]])LB.push(...a,...b,e,s);}
function ears(P){let ix=P.map((_,i)=>i);const A=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(P.reduce((s,p,i)=>{const q=P[(i+1)%P.length];return s+p[0]*q[1]-q[0]*p[1];},0)<0)ix.reverse();const out=[];let guard=5000;
 while(ix.length>3&&guard--){for(let i=0;i<ix.length;i++){const n=ix.length,a=ix[(i+n-1)%n],b=ix[i],c=ix[(i+1)%n];if(A(P[a],P[b],P[c])<=1e-9)continue;if(ix.some(k=>k!==a&&k!==b&&k!==c&&A(P[a],P[b],P[k])>=0&&A(P[b],P[c],P[k])>=0&&A(P[c],P[a],P[k])>=0))continue;out.push([a,b,c]);ix.splice(i,1);break;}}
 out.push(ix);return out;}
/* extrude a polygon; lift(point, end) gives the 3D corner. soft: corners without a cross edge */
function extrude(P,lift,soft=()=>false){for(const e of[0,1])for(const[a,b,c]of ears(P))tri(lift(P[a],e),lift(P[b],e),lift(P[c],e));P.forEach((p,i)=>{const q=P[(i+1)%P.length];quad(lift(p,0),lift(q,0),lift(q,1),lift(p,1));edge(lift(p,0),lift(q,0));edge(lift(p,1),lift(q,1));if(!soft(i))edge(lift(p,0),lift(p,1));});}
const box=(x0,x1,y0,y1,z0,z1)=>extrude([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],(p,e)=>[...p,e?z1:z0]);
const side=(P,x0,x1,soft)=>extrude(P,(p,e)=>[e?x1:x0,...p],soft); // polygon in the long section
const plan=(P,z0,z1,soft)=>extrude(P,(p,e)=>[...p,e?z1:z0],soft);
const px=l=>l.map(([a,b])=>[U(a),V(b)]);
const prof=l=>{const q=px(l).sort((a,b)=>a[0]-b[0]);return y=>{if(y<=q[0][0])return q[0][1];for(let i=1;i<q.length;i++)if(y<=q[i][0])return q[i-1][1]+(q[i][1]-q[i-1][1])*(y-q[i-1][0])/(q[i][0]-q[i-1][0]);return q.at(-1)[1];};};
/* ---- 1 concrete ---- */
const PIT=[U(378),U(202)],CY=29.65,RU=4.55,SQ=46.3,WALL=[5.9,31.3];
const terrain=prof([[330,257.6],[378,266],[430,269],[510,275.5],[577,279],[660,284],[720,285.5],[782,285.5],[815,278],[855,280]]),RIV=-11;
piece({t:[.3,1.5]},()=>side(px([[496,288],[796,288],[796,303],[700,303],[600,317.5],[496,317.5]]),-2.05,2.05));
piece({t:[.9,1.9]},()=>box(-2.05,2.05,27,30.6,FL-2,FL-1.05));
piece({t:[1.2,2]},()=>box(-2.3,2.3,U(148),U(95),FL-.9,FL-.5));
piece({col:'ground',mode:'ground',t:[2,3],alpha:.8},()=>{const g=(x0,x1,y0,y1,z)=>quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]),X=[-11,14.6],L=-7.46,R=7.46,z=FL-.03,zs=FL-.36;
 g(X[0],L,-.7,48.4,z);g(R,X[1],-.7,48.4,z);g(L,R,SQ,48.4,z);g(L,-5,PIT[0],SQ,zs);g(5,R,PIT[0],SQ,zs);g(-5,5,PIT[1],U(148),zs);g(-5,-2.3,U(148),SQ,zs);g(2.3,5,U(148),SQ,zs);g(-2.3,2.3,U(95),SQ,zs);
 const ys=[];for(let y=RIV;y<PIT[0];y+=1)ys.push(y);ys.push(-.7,PIT[0]);ys.sort((a,b)=>a-b);for(let i=1;i<ys.length;i++){const a=ys[i-1],b=ys[i],w=b<=-.5?X:[L,R];quad([w[0],a,terrain(a)],[w[1],a,terrain(a)],[w[1],b,terrain(b)],[w[0],b,terrain(b)]);}
 for(const[a,b]of[[X[0],L],[R,X[1]]]){quad([a,-.7,terrain(-.7)],[b,-.7,terrain(-.7)],[b,-.7,z],[a,-.7,z]);edge([a,-.7,z],[b,-.7,z]);}
 for(const[a,b]of[[[X[0],-.7,z],[X[0],48.4,z]],[[X[0],48.4,z],[X[1],48.4,z]],[[X[1],48.4,z],[X[1],-.7,z]],[[X[0],RIV,terrain(RIV)],[X[1],RIV,terrain(RIV)]]])edge(a,b);
 for(const x of X)for(let i=1;ys[i]<=-.5;i++)edge([x,ys[i-1],terrain(ys[i-1])],[x,ys[i],terrain(ys[i])]);});
for(const s of[-1,1])piece({t:[3,4.2]},()=>box(...[s*.58,s*1.12].sort((a,b)=>a-b),U(324),U(292),FL-1.05,FL+4.32));
piece({t:[3,4]},()=>box(-.65,.65,U(577),U(510.5),V(288),V(225)));
piece({t:[4,4.5]},()=>box(-2.6,2.6,U(598),U(495),V(225),V(212)));
piece({t:[4.5,4.9]},()=>box(-1.2,1.2,U(563),U(501),V(212),V(199)));
piece({t:[3.1,4.9]},()=>side(px([[718,288],[718,282],[676,218],[674,201],[692,200],[692,208],[745,267],[780,190],[779,182],[796,177],[799,190],[798,200],[775,280],[775,288]]),-.65,.65,i=>[2,8,11].includes(i)));
piece({t:[4.7,5.3]},()=>{box(-5,5,PIT[0],PIT[1],FL-1,FL-.65);for(const s of[-1,1])box(...[s*4.6,s*5].sort((a,b)=>a-b),26.2,PIT[1]-.4,FL-.65,FL-.31);box(-5,5,PIT[1]-.4,PIT[1],FL-.65,FL-.31);});
const strip=(x0,x1,y0,y1,top)=>{const P=[[y0,Math.min(FL-.36,terrain(y0)-.3)]];for(let y=Math.ceil(y0);y<Math.min(y1,PIT[0]);y+=2)if(y>y0)P.push([y,Math.min(FL-.36,terrain(y)-.3)]);P.push([y1,Math.min(FL-.36,terrain(y1)-.3)],[y1,top],[y0,top]);side(P,x0,x1,i=>i>0&&i<P.length-3);};
piece({t:[5.1,6]},()=>strip(-7.45,-7.05,-.6,46.2,FL+.81));
piece({t:[5.2,6]},()=>{strip(7.05,7.45,-.6,WALL[0],FL+.81);strip(7.05,7.45,WALL[1],46.2,FL+.81);});
piece({t:[5.2,6.4]},()=>{strip(8.05,8.35,WALL[0],WALL[1],FL+2.62);box(8.35,13.35,WALL[1]-.3,WALL[1],FL-.3,FL+2.62);box(8.35,13.35,13.6,13.9,FL-.3,FL+2.62);for(const y of[25.4,19.9])box(12.1,12.5,y-.2,y+.2,FL-.3,FL+2.62);});
piece({t:[6.4,6.9]},()=>box(7.05,13.35,WALL[0],WALL[1],FL+2.62,FL+2.95));
piece({t:[6.9,7.2]},()=>box(7.05,7.4,WALL[0],WALL[1],FL+2.95,FL+3.31));
piece({t:[7,7.8]},()=>{const P=[[-7.05,26.2],[-RU,26.2]];for(let i=0;i<=20;i++){const a=Math.PI*(1-i/20);P.push([RU*Math.cos(a),CY+RU*Math.sin(a)]);}P.push([RU,26.2],[7.05,26.2],[7.05,SQ],[-7.05,SQ]);plan(P,FL-.3,FL,i=>i>2&&i<22);box(7.05,8.05,WALL[0]+20.3,WALL[1],FL-.3,FL);});
piece({t:[7.8,8.7]},()=>{const y0=U(148),y1=U(95),y2=U(141);box(-2.3,2.3,y1-.42,y1,FL-.5,FL+3.05);for(const s of[-1,1])box(...[s*2,s*2.3].sort((a,b)=>a-b),y2,y1-.42,FL-.5,FL+3.05);box(-2.3,2.3,U(163),y2,FL,FL+.5);});
piece({t:[8.7,9.1]},()=>box(-2.3,2.3,U(148),U(95),FL+3.05,FL+3.5));
/* ---- 2 equipment ---- */
const top=prof([[244,176.5],[340,177],[430,179.5],[520,182.5],[583,182.5],[597,189.5],[680,189],[720,183],[760,174],[800,163],[843,155]]),bot=prof([[244,182.5],[330,183],[430,186.5],[500,188.5],[555,190],[597,202],[665,202],[700,199],[740,191],[780,181],[843,167]]);
const utop=prof([[253,141],[358,141.5],[430,146],[520,150.5],[548,152],[624,152]]),ubot=y=>utop(y)-.45,RR=3.1,RW=.24,Zs=(a,b,s)=>{const l=[];for(let y=a;y<b-1e-6;y+=s)l.push(y);l.push(b);return l;};
const beam=(x,w,y0,y1,t,b)=>{const ys=Zs(y0,y1,1);side(ys.map(y=>[y,b(y)]).concat([...ys].reverse().map(y=>[y,t(y)])),x-w,x+w,i=>i%ys.length!==0&&i%ys.length!==ys.length-1);},M={col:'steel',mode:'drop'},rod=(a,b,w=.09)=>{const d=sub(b,a),l=Math.hypot(...d),e=d.map(v=>v/l),s=Math.abs(e[0])<.9?[1,0,0]:[0,1,0],n=cross(e,s),m=Math.hypot(...n),q=n.map(v=>v/m*w),r=cross(e,q),c=k=>[1,-1,-1,1].map((u,i)=>a.map((v,j)=>v+d[j]*k+q[j]*u+r[j]*[1,1,-1,-1][i])),A=c(0),B=c(1);for(let i=0;i<4;i++){const j=(i+1)%4;quad(A[i],A[j],B[j],B[i]);edge(A[i],B[i]);}quad(...A);quad(...B);};
const PY=U(308),QY=U(589);
[[PY,FL+4.32,.55],[QY,V(212),.5],[U(683),V(201),.45],[U(788),V(180),.45]].forEach(([y,z,w],i)=>piece({...M,t:[9.8+i*.25,10.6+i*.25]},()=>{const t=bot(y);if(i<2)box(-1.12,1.12,y-w,y+w,z,t);box(-RR-RW,RR+RW,y-w,y+w,i<2?t:Math.max(t-.4,z-.2),i<2?top(y)-.04:t);}));
const cuts=[U(843),U(740),U(640),U(540),U(430),CY];cuts.slice(1).forEach((b,i)=>{for(const s of[-1,1])piece({...M,t:[11+i*.45,12+i*.45]},()=>beam(s*RR,RW,cuts[i],b,top,bot));});
piece({...M,t:[13.4,14.3]},()=>{const N=20,a=i=>Math.PI*i/N,q=(r,i,z)=>[r*Math.cos(a(i)),CY+r*Math.sin(a(i)),z],r0=RR-RW,r1=RR+RW,z0=bot(CY),z1=top(CY);for(let i=0;i<N;i++){quad(q(r0,i,z1),q(r1,i,z1),q(r1,i+1,z1),q(r0,i+1,z1));quad(q(r0,i,z0),q(r1,i,z0),q(r1,i+1,z0),q(r0,i+1,z0));for(const r of[r0,r1]){quad(q(r,i,z0),q(r,i+1,z0),q(r,i+1,z1),q(r,i,z1));edge(q(r,i,z0),q(r,i+1,z0));edge(q(r,i,z1),q(r,i+1,z1));}}});
const UX=1.5,UE=2.6;[[PY-.25,24],[QY+.03,24]].forEach(([y,h],i)=>piece({...M,t:[14.1+i*.4,14.9+i*.4]},()=>{const d=h/14.43,z=top(y)-.1,t=ubot(y);for(const s of[-1,1]){rod([s*UX,y,z],[s*UX,y,t],.14);rod([s*UX,y,z+.35],[s*UX,y-d,ubot(y-d)+.1],.1);rod([s*UX,y,z+.35],[s*UX,y+d,ubot(y+d)+.1],.1);}}));
const uc=[U(624),U(500),U(376),U(253)];uc.slice(1).forEach((b,i)=>piece({...M,t:[14.9+i*.45,15.8+i*.45]},()=>{const a=uc[i];for(const s of[-1,1]){beam(s*UE,.16,a,b,utop,ubot);beam(s*UX,.1,a,b,utop,ubot);}for(const y of Zs(a+.2,b-.2,2.7))box(-UE,UE,y-.1,y+.1,ubot(y)+.1,utop(y)-.05);}));
/* ---- 3, 4 arches ---- */
const S=n=>raised(n)?Uv:E,FIRST=[13,12,11,10,9,8,7,6],REST=[];for(let i=0;i<26;i++){REST.push(14+i);if(i%5===4)REST.push(5-(i-4)/5);}const isFirst=n=>n>=6&&n<=13,when=[];
FIRST.forEach((n,i)=>when[n]=[17.2+i*.88,18.2+i*.88]);REST.forEach((n,i)=>when[n]=[27.6+i*.215,28.4+i*.215]);
for(let n=1;n<=39;n++){const s=S(n),y=Y(n),a=off(s.X,i=>-s.h[i]/2),b=off(s.X,i=>s.h[i]/2);[[0,s.k,-1],[s.k,s.X.length-1,1]].forEach(([i0,i1,sd],j)=>{const[t0,t1]=when[n],w=(t1-t0)*.3,ix=[];for(let i=i0;i<i1;i+=4)ix.push(i);ix.push(i1);
  const q=(o,i,k)=>[o[i][0]+(sd<0?-1:1)*(i===s.k?.075:0),y+k*.06,o[i][1]];
  piece({col:'timber',ed:'timberline',mode:'arch',t:[t0+j*w,t1-(1-j)*w],off:[sd*(isFirst(n)?4:2),0,isFirst(n)?6:3],lw:.8},()=>{for(let m=1;m<ix.length;m++){const u=ix[m-1],v=ix[m];for(const k of[-1,1]){quad(q(a,u,k),q(a,v,k),q(b,v,k),q(b,u,k));edge(q(a,u,k),q(a,v,k));edge(q(b,u,k),q(b,v,k));}for(const o of[a,b])quad(q(o,u,-1),q(o,v,-1),q(o,v,1),q(o,u,1));}for(const i of[i0,i1]){quad(q(a,i,-1),q(b,i,-1),q(b,i,1),q(a,i,1));edge(q(a,i,1),q(b,i,1));edge(q(a,i,-1),q(b,i,-1));}});
  if(isFirst(n))piece({col:'ink',mode:'sling',t:[t0+j*w,t1-(1-j)*w],until:t1,off:[sd*4,0,6],lw:.9},()=>{const m=Math.round((i0+i1)/2),h=[s.X[m][0],y,s.X[m][1]+5.5];for(const i of[m-14,m+14])edge([a[i][0],y,a[i][1]],h);edge(h,[h[0],y,h[2]+7]);});});}
const strut=(lo)=>{for(const[a,sd]of[[4.8,-1],[4.8,1],[9.65,-1],[9.65,1],[13.4,-1],[13.4,1],[TOP,1]]){const p=at(a,sd);edge([p[0],Y(lo),p[1]],[p[0],Y(lo+1),p[1]]);}};
for(let lo=1;lo<39;lo++){const t=Math.max(when[lo][1],when[lo+1][1]);piece({col:'ink',mode:'fade',t:[t,t+.25],lw:1.4},()=>strut(lo));}
for(const g of GROUPS){const t=Math.max(...[0,1,2,3,4].map(i=>when[g+i][1]))+.1;for(let lo=g;lo<g+4;lo++)piece({col:'ink',mode:'fade',t:[t,t+.5],lw:1.1},()=>{for(const sd of[-1,1]){const rs=sd>0&&raised(lo),kk=rs?[null,2.5,3.6,...K.slice(3)]:K,mid=(lo-g)%2===0?lo+1:lo,ed=mid===lo?lo+1:lo;for(let i=0;i<10;i++){if(kk[i]===null)continue;const A=at(kk[i],sd),B=at(kk[i+1],sd);edge([A[0],Y(i%2?mid:ed),A[1]],[B[0],Y(i%2?ed:mid),B[1]]);}}});}
/* ---- film, glass ---- */
const skin=(lo,d)=>{const s=raised(lo)||raised(lo+1)?Uv:E,o=off(s.X,i=>-s.h[i]/2-d),N=o.length;const p=(i,y)=>[o[i][0],y,o[i][1]],a=Y(lo),b=Y(lo+1);for(let i=0;i<N-1;i+=3){const j=Math.min(N-1,i+3);quad(p(i,a),p(j,a),p(j,b),p(i,b));if(d<.1||lo%2)edge(p(i,a),p(j,a));if(lo===38||(d>.1&&lo===12))edge(p(i,b),p(j,b));}edge(p(0,a),p(0,b));edge(p(N-1,a),p(N-1,b));};
const gl0=36,step=5.6/38;
for(let lo=6;lo<13;lo++)piece({col:'film',ed:'soft',mode:'film',t:[25.3+(12-lo)*.16,25.9+(12-lo)*.16],out:gl0+(lo-1)*step-.45,alpha:.86,glass:1,lw:.8},()=>skin(lo,.12));
for(let lo=1;lo<39;lo++)piece({col:'glass',ed:'glass',mode:'fade',t:[gl0+(lo-1)*step,gl0+(lo-1)*step+.5],alpha:.36,ea:.8,glass:1,lw:.8},()=>skin(lo,.06));
const NOTES=[[0,'Footings'],[2,'Fill around the footings'],[3,'Piers for the cable car'],[4.7,'Pit, foundation walls and floor'],[7.8,'Control room'],[9.6,'Cross beams on the piers'],[11,'Lower rails, piece by piece'],[14.1,'Posts and upper frame'],[17,'Two halves meet at the crown pin'],[21.8,'Bracing ties the first five together'],[22.4,'Next arches lean on the braced group'],[25.3,'White film over the timber'],[27.5,'Arch by arch towards both ends'],[35.5,'Film off, glass on']];
/* ---- drawing ---- */
let cv,gl,pT,pL,bT,bL,cols={},theme,fail=false;
const VT='attribute vec3 p,n;uniform vec4 A,B,C;uniform vec3 o;uniform vec2 g;varying vec3 vn;void main(){vec3 q=p;q.z=g.x+(q.z-g.x)*g.y;q+=o;vn=n;vec4 h=vec4(q,1.);gl_Position=vec4(dot(A,h),dot(B,h),dot(C,h),1.);}',FT='precision mediump float;varying vec3 vn;uniform vec4 c;uniform vec3 v;uniform float k;void main(){vec3 n=normalize(vn);if(dot(n,v)<0.)n=-n;float s=n.z>.5?1.:1.-k*(.35+.65*abs(n.x));gl_FragColor=vec4(c.rgb*s*c.a,c.a);}';
const VL='attribute vec3 p,q;attribute vec2 e;uniform vec4 A,B,C;uniform vec3 o;uniform vec2 g,r;uniform float w;void main(){vec3 a=p,b=q;a.z=g.x+(a.z-g.x)*g.y;b.z=g.x+(b.z-g.x)*g.y;vec4 m=vec4(a+o,1.),n=vec4(b+o,1.);vec2 s=vec2(dot(A,m),dot(B,m)),t=vec2(dot(A,n),dot(B,n));vec2 d=(t-s)*r;float l=length(d);d=l<.001?vec2(1.,0.):d/l;vec4 h=e.x<.5?m:n;gl_Position=vec4((e.x<.5?s:t)+vec2(-d.y,d.x)*e.y*w/r,dot(C,h)-.0012,1.);}',FL_='precision mediump float;uniform vec4 c;void main(){gl_FragColor=vec4(c.rgb*c.a,c.a);}';
function prog(v,f){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);gl.attachShader(p,h);}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return new Proxy({p},{get:(o,k)=>k in o?o[k]:o[k]=gl.getUniformLocation(p,k)});}
function init(){cv=document.createElement('canvas');cv.style.cssText='position:absolute;inset:0;width:100%;height:100%';cv.setAttribute('aria-hidden','true');cv.addEventListener('webglcontextlost',e=>{e.preventDefault();});cv.addEventListener('webglcontextrestored',()=>{setup();paint();});gl=cv.getContext('webgl',{antialias:true,alpha:true});if(!gl){fail=true;return;}setup();}
function setup(){pT=prog(VT,FT);pL=prog(VL,FL_);const buf=d=>{const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(d),gl.STATIC_DRAW);return b;};bT=buf(TB);bL=buf(LB);}
function colour(n){const c=getComputedStyle(document.documentElement).getPropertyValue('--'+n).trim(),h=c.length===4?[...c.slice(1)].map(x=>x+x).join(''):c.slice(1);return[0,2,4].map(i=>parseInt(h.slice(i,i+2),16)/255);}
const ease=p=>1-(1-p)**3;
function state(p,t){const u=Math.max(0,Math.min(1,(t-p.t[0])/(p.t[1]-p.t[0]))),e=ease(u);let a=1,o=[0,0,0],g=1;
 if(p.mode==='ground')a=.12+.88*u;else if(u<=0)return null;
 else if(p.mode==='grow')g=u;else if(p.mode==='drop'){a=Math.min(1,u*3);o=[0,0,(1-e)*3];}else if(p.mode==='arch'){a=Math.min(1,u*4);o=p.off.map(v=>v*(1-e));}
 else if(p.mode==='sling'){if(t>p.until+.25)return null;a=Math.min(1,u*4,(p.until+.25-t)*4);o=p.off.map(v=>v*(1-e));}
 else if(p.mode==='film'){a=u*Math.max(0,Math.min(1,(p.out+.5-t)/.5));if(a<=0)return null;}else a=u;
 return{a:a*p.alpha,ea:a*(p.ea??1),o,g};}
function draw(host,t){if(!cv)init();if(fail){return'';}if(cv.parentNode!==host)host.prepend(cv);
 const dpr=Math.min(devicePixelRatio||1,2),w=Math.round(W*dpr),h=Math.round(H*dpr);if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
 const th=document.documentElement.dataset.theme;if(theme!==th||!cols.conc){theme=th;for(const n of['conc','steel','timber','timberline','film','glass','ground','line','soft','ink','mute'])cols[n]=colour(n);if(dark())cols.conc=[.27,.28,.295];else cols.conc=[.925,.922,.905];}
 const a=st.az*Math.PI/180,e=(st.el??24)*Math.PI/180,ca=Math.cos(a),sa=Math.sin(a),ce=Math.cos(e),se=Math.sin(e),u=[ca,sa,0,-CEN*sa],v=[-sa*se,ca*se,ce,-CEN*ca*se],d=[-sa*ce,ca*ce,-se,-CEN*ca*ce],dot=(m,p)=>m[0]*p[0]+m[1]*p[1]+m[2]*p[2]+m[3],c=[];
 for(const x of[-11,14.6])for(const[y,zz]of[[-11,[-4,-1.5]],[-.6,[FL,11]],[48.4,[FL,11]]])for(const z of zz){const xx=z>0?Math.sign(x)*4.5:x;c.push([dot(u,[xx,y,z]),dot(v,[xx,y,z])]);}
 for(const x of[-1,1])for(const y of[0,45.6])c.push([dot(u,[x,y,12.3]),dot(v,[x,y,12.3])]);
 const T=fit([Math.min(...c.map(p=>p[0])),Math.max(...c.map(p=>p[0])),Math.min(...c.map(p=>p[1])),Math.max(...c.map(p=>p[1]))],[26,14,24,14]),O=T([0,0]),sc=T.s,row=(m,k,b)=>[m[0]*k,m[1]*k,m[2]*k,m[3]*k+b];
 const A=row(u,2*sc/W,2*O[0]/W-1),B=row(v,2*sc/H,1-2*O[1]/H),C=row(d,1/70,0),view=[-d[0],-d[1],-d[2]];
 gl.viewport(0,0,w,h);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const live=pieces.map(p=>[p,state(p,t)]).filter(q=>q[1]),solid=live.filter(([p])=>!p.glass&&p.mode!=='ground'),clear=live.filter(([p])=>p.mode==='ground').concat(live.filter(([p])=>p.glass));
 const use=(P,b,at)=>{gl.useProgram(P.p);gl.bindBuffer(gl.ARRAY_BUFFER,b);for(let i=0;i<3;i++)gl.disableVertexAttribArray(i);let o=0;const st_=at.reduce((s,q)=>s+q[1],0)*4;for(const[n,k]of at){const l=gl.getAttribLocation(P.p,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,k,gl.FLOAT,false,st_,o);o+=k*4;}gl.uniform4fv(P.A,A);gl.uniform4fv(P.B,B);gl.uniform4fv(P.C,C);};
 const faces=l=>{use(pT,bT,[['p',3],['n',3]]);gl.uniform3fv(pT.v,view);for(const[p,s]of l){if(!p.tn)continue;gl.uniform1f(pT.k,p.glass?0:dark()?.32:.15);gl.uniform3fv(pT.o,s.o);gl.uniform2f(pT.g,p.z0,s.g);gl.uniform4f(pT.c,...cols[p.col],s.a);gl.drawArrays(gl.TRIANGLES,p.t0,p.tn);}};
 const lines=l=>{use(pL,bL,[['p',3],['q',3],['e',2]]);gl.uniform2f(pL.r,w/2,h/2);for(const[p,s]of l){if(!p.ln)continue;gl.uniform1f(pL.w,(p.lw||1)*dpr/2);gl.uniform3fv(pL.o,s.o);gl.uniform2f(pL.g,p.z0>1e8?0:p.z0,s.g);gl.uniform4f(pL.c,...cols[p.ed||(p.tn?'line':p.col)],Math.min(1,s.ea));gl.drawArrays(gl.TRIANGLES,p.l0,p.ln);}};
 gl.depthMask(true);faces(solid);gl.depthMask(false);lines(solid);faces(clear);lines(clear);gl.depthMask(true);
 return p=>T([dot(u,p),dot(v,p)]);}
const stage=t=>START.findLastIndex(s=>t>=s),note=t=>NOTES.findLast(n=>t>=n[0])[1];
return{draw,stage,note,START,TOTAL,END,FL,failed:()=>fail,stop:i=>i===4?END:START[i+1]-.01};
};
