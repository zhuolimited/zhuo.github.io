// 结构视图：同一套分析模型的线图（SVG）。坐标 m：x 沿梁、y 横向、z 向上，原点在梁轴线平面中心
(function(){
// v4 几何（m）：支点间距 L；销在梁轴下 E、离支点 S、离梁中线 0.3（两榀销距 2×DY）；节点在梁轴下 H
const L=16.195, B=3.6576, H=2.7432, E=.385, S=.86, DY=1.5288, q=20.639;
const BL=Math.hypot(L/2-S,DY,H-E), SL=Math.hypot(L/6,DY,H-E);
const NS='http://www.w3.org/2000/svg';
const C={ink:'#E6E6E4',text:'#B4B4B2',mute:'#8D8F92',line:'#6A6D70',soft:'#3A3D42',T:'#D2603A',Cm:'#C9CACD',max:'#F97316'};
const hub=[0,0,-H], Y=[-B/2,B/2];
const ends=[], thirds=[], rods=[], struts=[], beams=[], cross=[], arms=[];
for(const y of Y){
  const py=y<0?-DY:DY;
  for(const x of [-L/2,L/2]){ends.push([x,y,0]); const pin=[x-Math.sign(x)*S,py,-E]; rods.push([hub,pin]); arms.push([pin,[x,y,0]])}
  for(const x of [-L/6,L/6]){thirds.push([x,y,0]); const pin=[x,py,-E]; struts.push([hub,pin]); arms.push([pin,[x,y,0]])}
  beams.push([[-L/2,y,0],[-L/6,y,0],'e'],[[-L/6,y,0],[L/6,y,0],'m'],[[L/6,y,0],[L/2,y,0],'e']);
}
for(const x of [-L/6,L/6]) cross.push([[x,-B/2,0],[x,B/2,0]]);

let svg, W=800, Hh=600;
const el=(n,a,parent)=>{const e=document.createElementNS(NS,n); for(const k in a) e.setAttribute(k,a[k]); (parent||svg).appendChild(e); return e};
const line=(a,b,col,w,extra)=>el('line',{x1:a[0],y1:a[1],x2:b[0],y2:b[1],stroke:col,'stroke-width':w,'stroke-linecap':'round',...extra});
const text=(p,s,opt={})=>{const t=el('text',{x:p[0],y:p[1],fill:opt.fill||C.text,'font-size':opt.size||13,'text-anchor':opt.anchor||'middle',
  style:'paint-order:stroke;stroke:#1C1D1F;stroke-width:4px;stroke-linejoin:round'}); t.textContent=s; return t};
const poly=(pts,a)=>el('polygon',{points:pts.map(p=>p.join(',')).join(' '),...a});
const path=(pts,col,w,extra)=>el('polyline',{points:pts.map(p=>p.join(',')).join(' '),fill:'none',stroke:col,'stroke-width':w,...extra});
function arrow(a,b,col,w=1.5,h=9){
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;
  line(a,[b[0]-ux*h*.8,b[1]-uy*h*.8],col,w);
  poly([b,[b[0]-ux*h-uy*h*.42,b[1]-uy*h+ux*h*.42],[b[0]-ux*h+uy*h*.42,b[1]-uy*h-ux*h*.42]],{fill:col});
}

// ---------- 投影 ----------
const VIEW={axon:{a:32*Math.PI/180,e:22*Math.PI/180}, elev:{a:0,e:0}};
const raw=(v,p)=>{const x=p[0]*Math.cos(v.a)-p[1]*Math.sin(v.a), d=p[0]*Math.sin(v.a)+p[1]*Math.cos(v.a);
  return [x, -(p[2]*Math.cos(v.e)+d*Math.sin(v.e))]};
function fit(view,pts,box){
  const v=VIEW[view], r=pts.map(p=>raw(v,p)), xs=r.map(p=>p[0]), ys=r.map(p=>p[1]);
  const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const [bx,by,bw,bh]=box, s=Math.min(bw/(x1-x0||1),bh/(y1-y0||1));
  const f=p=>{const [x,y]=raw(v,p); return [bx+bw/2+(x-(x0+x1)/2)*s, by+bh/2+(y-(y0+y1)/2)*s]};
  f.s=s; return f;
}
const full=(view)=>fit(view,[...ends,hub,[0,0,1.6]],[70,90,W-140,Hh-210]);

// ---------- 图元 ----------
const hinge=p=>el('circle',{cx:p[0],cy:p[1],r:3.6,fill:'#1C1D1F',stroke:C.ink,'stroke-width':1.2});
function support(p,fixX){
  const [x,y]=p;
  poly([[x,y+4],[x-8,y+17],[x+8,y+17]],{fill:'none',stroke:C.text,'stroke-width':1.1});
  if(!fixX){el('circle',{cx:x-4,cy:y+20,r:2.4,fill:'none',stroke:C.text});el('circle',{cx:x+4,cy:y+20,r:2.4,fill:'none',stroke:C.text})}
  const g=fixX?y+17:y+23; line([x-11,g],[x+11,g],C.text,1.1);
  for(let i=-9;i<=9;i+=6) line([x+i,g],[x+i-4,g+5],C.text,.8);
}
const all=()=>[...beams.map(m=>[m[0],m[1]]),...cross,...struts,...rods];
function skeleton(P,col=C.line,w=1){all().forEach(([a,b])=>line(P(a),P(b),col,w)); arms.forEach(([a,b])=>line(P(a),P(b),col,.8,{'stroke-dasharray':'2 3'}))}
function legend(items,note){
  let x=26; const y=Hh-46;
  for(const [col,label,w] of items){line([x,y-4],[x+18,y-4],col,w||3); const t=text([x+25,y],label,{anchor:'start',size:13}); x+=40+t.getComputedTextLength()}
  if(note){let rows=[note]; if(note.length*6.3>W-40){const i=note.lastIndexOf(' ',Math.ceil(note.length/2)+4); rows=[note.slice(0,i),note.slice(i+1)]} rows.forEach((r,i)=>text([26,y+20-(rows.length-1)*3+i*15],r,{anchor:'start',size:13,fill:C.mute}))}
}
// 轴力图：线宽 ∝ |N|
const wN=N=>1+Math.abs(N)/386*7;
function axial(P,c,show,labels=true){
  const groups=[['rod',rods,()=>c['拉杆拉力']],['strut',struts,()=>-c['压杆压力']],
    ['cross',cross,()=>c['横撑拉力']],['beam',beams,m=>-(m[2]==='e'?c['梁端段轴压']:c['梁中段轴压'])]];
  for(const [k,ms,N] of groups) for(const m of ms){
    const on=show.includes(k);
    line(P(m[0]),P(m[1]),on?(N(m)>0?C.T:C.Cm):C.soft,on?wN(N(m)):1);
  }
  if(!labels) return;
  const tag=(m,N,t=.5,dy=-9)=>{const a=P(m[0]),b=P(m[1]);
    text([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+dy],(N>0?'+':'−')+Math.abs(N).toFixed(0),{fill:N>0?C.T:C.Cm,size:14})};
  if(show.includes('rod')){tag(rods[0],c['拉杆拉力'],.62,20);tag(rods[1],c['拉杆拉力'],.62,20)}
  if(show.includes('strut')){tag(struts[0],-c['压杆压力'],.5,-10);tag(struts[1],-c['压杆压力'],.5,-10)}
  if(show.includes('cross')) tag(cross[0],c['横撑拉力'],.5,-9);
  if(show.includes('beam')){tag(beams[0],-c['梁端段轴压']);tag(beams[1],-c['梁中段轴压']);tag(beams[2],-c['梁端段轴压'])}
}
function base(P){ends.forEach((p,i)=>support(P(p),i%2===0)); arms.forEach(([a,b])=>line(P(a),P(b),C.soft,.8,{'stroke-dasharray':'2 3'}))}
function hinges(P){[...struts,...rods].forEach(([a,b])=>hinge(P(b))); hinge(P(hub))}

// ---------- 节点力 ----------
const forces=c=>{
  const f=[];
  for(const [ms,N,len,kind] of [[rods,c['拉杆拉力'],BL,'T'],[struts,c['压杆压力'],SL,'C']]){
    for(const [a,b] of ms){const u=[(b[0]-a[0])/len,(b[1]-a[1])/len,(b[2]-a[2])/len], s=kind==='T'?1:-1;
      f.push({kind,N,u,F:u.map(v=>v*N*s),name:(kind==='T'?'T':'C')+(b[0]<0?'N':'S')+(b[1]<0?'A':'B')})}
  }
  return f;
};
function nodeView(c,box,view='axon',labels=true){
  const k=1.5/386, pts=[];   // 1.5 m 代表 386 kN
  const fs=forces(c);
  fs.forEach(f=>{pts.push(f.u.map(v=>v*(.35+f.N*k)))});
  const P=fit(view,[...pts,[0,0,0]],box);
  for(const f of fs){
    const far=P(f.u.map(v=>v*(.35+f.N*k)+v*.45));
    line(P([0,0,0]),far,C.soft,1,{'stroke-dasharray':'3 4'});
    const near=P(f.u.map(v=>v*.18)), tip=P(f.u.map(v=>v*(.18+f.N*k)));
    if(f.kind==='T') arrow(near,tip,C.T,2.4,12); else arrow(tip,near,C.Cm,2.4,12);
    if(labels){const o=P(f.u.map(v=>v*(.5+f.N*k))); text([o[0],o[1]+(f.u[1]<0?15:-5)],`${f.kind==='T'?'Tie':'Strut'} ${f.name.slice(1,2)}·${f.name[2]} ${f.N.toFixed(0)}`,{fill:f.kind==='T'?C.T:C.Cm})}
  }
  const o=P([0,0,0]); el('circle',{cx:o[0],cy:o[1],r:6,fill:C.ink});
  return P;
}

// ---------- 梁端钢靴（局部坐标：x 从支点向跨中，z 相对梁轴线） ----------
const side=(x0,x1,z0,z1,box)=>{const [bx,by,bw,bh]=box, s=Math.min(bw/(x1-x0),bh/(z1-z0));
  const f=(x,z)=>[bx+bw/2+(x-(x0+x1)/2)*s, by+bh/2-(z-(z0+z1)/2)*s]; f.s=s; return f};
const rect=(T,x0,x1,z0,z1,a)=>{const p=T(x0,z1); return el('rect',{x:p[0],y:p[1],width:(x1-x0)*T.s,height:(z1-z0)*T.s,fill:'none',...a})};
const RS=(H-E)/(L/2-S);                 // 拉杆在立面里的坡度
const ZC=-(E-S*RS);                     // 拉杆线与支座竖线的交点（梁轴下约 0.105 m）
const n0=v=>Math.round(v).toString();
function end1(c,sh){
  const T=side(-.75,1.9,-1.45,.5,[70,70,W-140,Hh-190]);
  rect(T,-.175,1.9,-.235,.235,{stroke:C.text,'stroke-width':1.2,fill:'#26282B'});
  text(T(1.3,.04),'Glulam beam 900×470');
  // 灰色：连接未推定（钢靴、南端钢梁、木柱）
  const g={fill:'#4A4D52',stroke:C.mute,'stroke-dasharray':'4 3'};
  poly([T(-.225,-.235),T(1.0,-.235),T(.9,-.47),T(.72,-.47),T(.5,-.285),T(-.225,-.285)],g);
  rect(T,-.15,.15,-.304,-.285,g); rect(T,-.006,.006,-.566,-.304,g); rect(T,-.15,.15,-.585,-.566,g);
  rect(T,-.18,.18,-1.45,-.585,g);
  const pin=[S,-E], end=[pin[0]+.8,pin[1]-.8*RS];
  hinge(T(...pin));
  arrow(T(...pin),T(...end),C.T,4,14); text([T(...end)[0],T(...end)[1]+22],`Tie ${n0(sh.T)} kN`,{fill:C.T,size:15});
  arrow(T(...pin),T(end[0],pin[1]),C.ink,1.4,9); text([T(end[0],pin[1])[0]+8,T(end[0],pin[1])[1]+4],`Along ${n0(sh.Fx)}`,{anchor:'start',fill:C.ink});
  arrow(T(...pin),T(pin[0],end[1]),C.ink,1.4,9); text([T(pin[0],end[1])[0]-8,T(pin[0],end[1])[1]+4],`Down ${n0(sh.Fz)}`,{anchor:'end',fill:C.ink});
  text([T(-.2,-.44)[0]-8,T(-.2,-.44)[1]],'Steel beam',{anchor:'end',fill:C.mute});
  text([T(-.2,-1.0)[0]-8,T(-.2,-1.0)[1]],'Timber column',{anchor:'end',fill:C.mute});
  legend([[C.T,'Tension']],'kN per tie, design values · grey: connection not resolved');
}
function end2(c,sh){
  const P=fit('axon',[...ends,hub,[-L/2,0,1.9],[L/2,0,-2.6]],[80,90,W-160,Hh-210]);
  skeleton(P,C.ink,1.3); hinges(P);
  const g=(a,b,w=4)=>line(P(a),P(b),C.line,w);
  for(const x of [-L/2,L/2]) g([x,-2.9,-.45],[x,2.9,-.45],5);
  g([-L/2,0,-.45],[-L/2,0,1.7]); g([-L/2,0,1.7],[-L/2,2.6,-.45],2.5); g([-L/2,0,1.7],[-L/2,-2.6,-.45],2.5);
  g([L/2,DY,-.45],[L/2,DY,-2.6],6);
  const n=P([-L/2,0,1.7]); text([n[0],n[1]-14],'North: steel truss',{fill:C.ink,size:14});
  const s=P([L/2,0,1.7]); text([s[0],s[1]-14],'South: steel beam on timber column',{fill:C.ink,size:14});
  legend([[C.line,'Connection not resolved',5],[C.ink,'Unit',1.3]],'Support members are schematic; sizes and column position are assumed');
}

// ---------- 各段 ----------
const D={
end1,end2,
intro(c){const P=full('axon'); skeleton(P,C.ink,1.3); hinges(P); base(P);
  for(const [x,n] of [[-L/2,'North'],[L/2,'South']]){const p=P([x,0,.55]); text(p,n,{fill:C.mute})}
  const h=P(hub); text([h[0],h[1]+24],'H · central joint');
  legend([[C.ink,'Members',1.3]],'○ pin   △ support (south end free to slide)   beams continuous')},
load(c){const P=full('axon'); skeleton(P); base(P);
  for(const y of Y){for(let i=0;i<=24;i++){const x=-L/2+i*L/24; arrow(P([x,y,1.15]),P([x,y,.08]),C.text,.9,6)}
    line(P([-L/2,y,1.15]),P([L/2,y,1.15]),C.text,.9)}
  const t=P([0,-B/2,1.15]); text([t[0],t[1]-12],'q = 20.6 kN/m per beam',{fill:C.ink,size:14});
  legend([[C.text,'Line load',1.2]],'Dead + live, unfactored; snow not included')},
strut(c){const P=full('axon'); axial(P,c,['strut']); base(P); hinges(P); legend([[C.Cm,'Compression']],'Axial force, kN; line width ∝ force')},
hub(c){const P=full('axon'); axial(P,c,['strut','rod'],false); base(P); hinges(P);
  const h=P(hub); el('circle',{cx:h[0],cy:h[1],r:16,fill:'none',stroke:'#2E9BD0','stroke-width':1.5});
  text([h[0],h[1]+36],`H: 8 members, moves down ${c['节点下沉_mm'].toFixed(0)} mm`,{fill:C.ink});
  legend([[C.T,'Tension'],[C.Cm,'Compression']],'The joint has no support of its own; four ties hold it')},
rod(c){const P=full('axon'); axial(P,c,['rod']); base(P); hinges(P); legend([[C.T,'Tension']],'Axial force, kN; line width ∝ force')},
beam(c){const P=full('axon'); axial(P,c,['rod','strut','cross','beam']); base(P);
  for(const p of ends){const a=P(p), R=c['支座竖向反力_每个']; arrow([a[0],a[1]+66],[a[0],a[1]+30],C.ink,1.8,10)}
  const a=P(ends[0]); text([a[0],a[1]+82],`R = ${c['支座竖向反力_每个'].toFixed(0)}`,{fill:C.ink});
  legend([[C.T,'Tension'],[C.Cm,'Compression']],`Plus about ${c['支座横向反力'].toFixed(0)} kN sideways per support, not drawn`)},
slider(c){
  const top=fit('elev',[[-L/2,0,.6],[L/2,0,-H]],[60,60,W-120,Hh*.4]);
  const P=x=>top([x,0,0]);
  const wAt=x=>{const a=c.Wx; for(let i=1;i<a.length;i++) if(a[i][0]>=x){const t=(x-a[i-1][0])/(a[i][0]-a[i-1][0]||1); return a[i-1][1]+(a[i][1]-a[i-1][1])*t} return 0};
  // 变形放大 100 倍：z[m] = w[mm]×0.1
  const hz=-H+c['节点下沉_mm']*-.1, dz=x=>wAt(x+L/2)*.1;
  line(top(hub),P(-L/2),C.T,wN(c['拉杆拉力']),{opacity:.3}); line(top(hub),P(L/2),C.T,wN(c['拉杆拉力']),{opacity:.3});
  for(const x of [-L/6,L/6]) line(top(hub),P(x),C.Cm,wN(c['压杆压力']),{opacity:.3});
  line(P(-L/2),P(L/2),C.line,1,{'stroke-dasharray':'4 4'});
  const def=c.Wx.map(([x,w])=>top([x-L/2,0,w*.1]));
  const h=top([0,0,hz]);
  path(def,C.ink,2.2);
  for(const x of [-L/6,L/6]) line(h,top([x,0,dz(x)]),C.ink,1.2);
  for(const x of [-L/2+S,L/2-S]) line(h,top([x,0,dz(x)]),C.ink,1.2);
  hinge(h); support(P(-L/2),true); support(P(L/2),false);
  const mid=top([0,0,dz(0)]); text([mid[0],mid[1]+22],`Mid-span sag ${c['跨中下沉_mm'].toFixed(1)} mm`,{fill:C.ink});
  text([h[0],h[1]+22],`Joint drop ${c['节点下沉_mm'].toFixed(1)} mm`);
  text([26,34],'Deflection (×100)',{anchor:'start',fill:C.mute});
  // 弯矩图：画在受拉侧（向下为正弯矩，下缘受拉）。三分点处压杆销在梁轴下，弯矩有跳变
  const y0=Hh*.74, X=x=>top([x-L/2,0,0])[0], k2=Math.min(Hh*.13,110)/100;
  const mpts=c.Mx.map(([x,m])=>[X(x),y0+m*k2]);
  poly([[X(0),y0],...mpts,[X(L),y0]],{fill:'rgba(180,180,178,.16)',stroke:C.text,'stroke-width':1.2});
  line([X(0),y0],[X(L),y0],C.ink,1.4);
  const vals=[[0,c['梁端弯矩'],'a'],[L/3,c['三分点弯矩左'],'l'],[L/3,c['三分点弯矩右'],'r'],[L/2,c['跨中弯矩'],'m']];
  const big=Math.max(...vals.map(v=>Math.abs(v[1])));
  for(const [x,m,k] of vals){const hot=Math.abs(m)===big, dx=k==='l'?-26:k==='r'?26:k==='a'?18:0;
    line([X(x),y0],[X(x),y0+m*k2],hot?C.max:C.text,hot?2.5:1);
    text([X(x)+dx,y0+m*k2+(m>0?18:-8)],`${m>0?'+':'−'}${Math.abs(m).toFixed(0)}`,{fill:hot?C.max:C.ink,size:14})}
  text([26,y0-52],'Beam moment, kN·m per beam (positive: tension below)',{anchor:'start',fill:C.mute});
},
look(c){const P=full('elev'); skeleton(P,C.soft,1);
  const m=nodeView(c,[W*.14,Hh*.14,W*.72,Hh*.68],'axon'); legend([[C.T,'Tension'],[C.Cm,'Compression']],'Free body of the joint; arrow length ∝ force')},
explode(c){ nodeView(c,[W*.14,Hh*.14,W*.72,Hh*.68],'axon',false);
  const fs=forces(c), x=[W*.5-190,W*.5-60,W*.5+40,W*.5+140]; let y=Hh-190;
  const row=(vals,fill,size=13)=>{vals.forEach((v,i)=>text([x[i],y],v,{fill,size,anchor:i?'end':'start'})); y+=20};
  const sg=v=>(v>0.5?'+':v<-0.5?'−':'')+Math.abs(v).toFixed(0);
  row(['Member (kN)','Fx along','Fy across','Fz vert.'],C.mute,12);
  for(const k of ['TNA','CNA']){const f=fs.find(v=>v.name===k); row([(k[0]==='T'?'Tie':'Strut')+' ×4',...f.F.map(v=>'±'+Math.abs(v).toFixed(0)).slice(0,2),sg(f.F[2])],f.kind==='T'?C.T:C.Cm)}
  row(['Sum of 8','0','0','0'],C.ink);
},
pin(c){
  const draw=(cx,N,d,name,col)=>{
    const cy=Hh*.46, r=62, t=30;
    // 中间一片翼板，两侧叉耳
    for(const [dx,h,fill] of [[-t-22,120,'#2A2C30'],[-t/2,150,'#34373C'],[t/2+7,120,'#2A2C30']]) el('rect',{x:cx+dx,y:cy-h/2,width:t,height:h,fill,stroke:C.line});
    el('rect',{x:cx-85,y:cy-d/4,width:170,height:d/2,fill:'#55585E',stroke:C.ink});
    for(const x of [-t/2-3.5,t/2+3.5]) line([cx+x,cy-r],[cx+x,cy+r],'#2E9BD0',1.2,{'stroke-dasharray':'5 4'});
    arrow([cx,cy+78],[cx,cy+150],col,2.4,11); text([cx,cy+170],`Fin ${N.toFixed(0)} kN`,{fill:col});
    for(const x of [-t-7,t+7]) arrow([cx+x,cy-64],[cx+x,cy-120],col,2,9);
    text([cx,cy-134],`Cheeks ${(N/2).toFixed(0)} + ${(N/2).toFixed(0)}`,{fill:col});
    const tau=N*1000/(2*Math.PI*d*d/4);
    text([cx,cy+205],`${name} Ø${d}`,{fill:C.ink,size:15});
    text([cx,cy+227],`Average shear ${tau.toFixed(0)} MPa`,{fill:C.ink});
  };
  draw(W*.3,c['拉杆拉力'],76,'Tie pin',C.T); draw(W*.72,c['压杆压力'],64,'Strut pin',C.Cm);
  legend([['#2E9BD0','Shear planes',1.2]],'Not to scale. Average shear only; pin bending and hole bearing not checked');
},
head(c){
  const w=Math.min(W-80,(Hh-130)*1.0), h=w*.75;
  const img=el('image',{href:'casthead.png',x:(W-w)/2,y:40,width:w,height:Hh-110,preserveAspectRatio:'xMidYMid meet'});
  text([W/2,Hh-40],`Cast head FEA at 200 kN (unit value ${c['压杆压力'].toFixed(0)} kN): peak Mises 64 MPa`,{fill:C.ink});
},
force(c){
  const fs=forces(c);
  const panel=(box,view,title,hx)=>{
    const v=VIEW.elev, pr=F=>view==='xz'?[F[0],-F[2]]:[F[1],-F[2]];
    const order=view==='xz'?['TSA','TSB','TNB','TNA','CSA','CSB','CNB','CNA']
                           :['TSB','TNB','TSA','TNA','CSB','CNB','CSA','CNA'];
    let p=[0,0]; const segs=order.map(n=>{const f=fs.find(q=>q.name===n), a=p, d=pr(f.F); p=[p[0]+d[0],p[1]+d[1]]; return [a,p,f]});
    const xs=segs.flatMap(s=>[s[0][0],s[1][0]]), ys=segs.flatMap(s=>[s[0][1],s[1][1]]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),[bx,by,bw,bh]=box;
    const s=Math.min(bw/(x1-x0),bh/(y1-y0)), T=q=>[bx+bw/2+(q[0]-(x0+x1)/2)*s, by+bh/2+(q[1]-(y0+y1)/2)*s];
    for(const [a,b,f] of segs) arrow(T(a),T(b),f.kind==='T'?C.T:C.Cm,2,11);
    el('circle',{cx:T([0,0])[0],cy:T([0,0])[1],r:4,fill:C.ink});
    text([bx+bw/2,by+bh+32],title,{fill:C.ink});
  };
  panel([60,70,W-120,(Hh-260)*.55],'xz','Force polygon · elevation (x – z)');
  panel([60,70+(Hh-260)*.55+70,W-120,(Hh-260)*.45],'yz','Force polygon · cross-section (y – z)');
  legend([[C.T,'Ties'],[C.Cm,'Struts']],'Eight forces head to tail close the loop');
}};

window.ENG={draw(name,target,c){
  svg=target; const kk=Math.max(1,430/svg.clientWidth,(name==='pin'?550:460)/svg.clientHeight); W=svg.clientWidth*kk; Hh=svg.clientHeight*kk;
  svg.setAttribute('viewBox',`0 0 ${W} ${Hh}`); svg.replaceChildren();
  D[name](c,window.DATA.shoe);
}};
})();
