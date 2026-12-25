// Live white-model renderer: sky light added up over many shadow passes, thin edge lines, drag to turn.
'use strict';
const Engine=(()=>{
const DEG=Math.PI/180,NL=160,still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let R,host,rt=null,W=0,H=0,cur=null,az=20,el=20,dirty=true,moving=0,acc=0,batch=4,last=0,onframe=null,raf=0;
const cache=new Map(),V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const qs=new THREE.Scene(),qc=new THREE.OrthographicCamera(-1,1,1,-1,0,1),quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;qs.add(quad);
const add=new THREE.ShaderMaterial({uniforms:{t:{value:null},k:{value:0}},vertexShader:V,fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(t,u).rgb*k,1.);}',blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,depthTest:false,depthWrite:false,transparent:true});
const mix=new THREE.ShaderMaterial({uniforms:{dk:{value:0},gain:{value:1},gr:{value:0},gc:{value:new THREE.Vector2()},gs:{value:new THREE.Vector2()},res:{value:new THREE.Vector2()},b:{value:null},al:{value:null},li:{value:null}},vertexShader:V,depthTest:false,fragmentShader:`uniform float dk,gain,gr;uniform vec2 gc,gs,res;uniform sampler2D b,al,li;varying vec2 u;
void main(){float l=clamp(texture2D(b,u).r*gain,0.,1.25),s=.52+.48*pow(min(l*1.12,1.),.6);vec4 A4=texture2D(al,u);vec3 A=A4.rgb;
bool bg=dk>.5?(abs(A.r-.110)<.004&&abs(A.b-.122)<.004):(A.r>.98&&A.b>.978);
if(bg)s=gr>.5?mix(s,1.,smoothstep(gs.x,gs.y,length((u-gc)*res))):1.;
if(A4.a<.75)s=mix(s,1.,.38);
vec3 c=A*s,K=texture2D(li,u).rgb;c=mix(c,K,step(.1,K.r)*(dk>.5?.8:.46));
vec2 px=1./res;float m0=step(A4.a,.75),mm=0.;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)mm+=step(texture2D(al,u+px*vec2(i,j)).a,.75);if(m0>.5&&mm<8.5)c=mix(c,vec3(.2),.55);
gl_FragColor=vec4(c,1.);}`});
// sky directions, shuffled so that a few of them already give a fair picture
const SKY=Array.from({length:NL},(_,j)=>{const i=(j*61+13)%NL,y=(i+.5)/NL*.86+.14,r=Math.sqrt(1-y*y),p=i*2.399963;return new THREE.Vector3(r*Math.cos(p),y,r*Math.sin(p))});

function build(def,dark){
 const key=def.scene+'|'+(def.q||'')+'|'+dark;if(cache.has(key))return cache.get(key);
 const q=new URLSearchParams((def.q||'')+(dark?'&dark=1':''));let P='';const part=p=>p===undefined?P:(P=p);
 const tag=a=>{const o=a.push;a.push=(...x)=>{for(const v of x)v.part=P;return o.apply(a,x)};return a};
 const T={g:new Proxy({},{set(t,k,v){t[k]=tag(v);return true}}),l:tag([]),lw:tag([]),sil:[]};
 const made=SCENES[def.scene](q,T,part),lit=new THREE.Scene(),alb=new THREE.Scene(),lin=new THREE.Scene(),items=[];
 const geo=list=>{const n=list.reduce((s,a)=>s+a.length,0),base=new Float32Array(n),runs=[];let i=0;for(const a of list){base.set(a,i);runs.push([a.part||'',i,i+a.length]);i+=a.length}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(base.slice(),3));items.push({g,base,runs});return g};
 const white=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide}),occ=new THREE.MeshBasicMaterial({color:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1.5,polygonOffsetUnits:3});
 const man=new THREE.ShaderMaterial({blending:THREE.NoBlending,uniforms:{c:{value:new THREE.Color(0xf8f8f7)}},vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform vec3 c;void main(){gl_FragColor=vec4(c,.5);}'});
 const mesh=(s,g,m,sh)=>{const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=!!sh;o.frustumCulled=false;s.add(o);return o};
 const box=new THREE.Box3(),pts=[];
 for(const c of Object.keys(T.g)){const g=geo(T.g[c]);g.computeVertexNormals();const it=items[items.length-1];g.setAttribute('op',new THREE.BufferAttribute(it.base,3));
  mesh(lit,g,white,true);mesh(alb,g,c==='man'?man:made.timber(c));mesh(lin,g,occ);g.computeBoundingBox();box.union(g.boundingBox);
  for(const[p,a,b]of it.runs)for(let i=a;i<b;i+=Math.max(9,Math.floor((b-a)/60/3)*3))pts.push([p,it.base[i],it.base[i+1],it.base[i+2]])}
 for(const[l,c]of[[T.l,dark?0xe9ebec:0x323232],[T.lw,dark?0xf0c98e:0x323232]])if(l.length){const o=new THREE.LineSegments(geo(l),new THREE.LineBasicMaterial({color:c}));o.frustumCulled=false;lin.add(o)}
 let sil=null;if(T.sil.length){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(T.sil.length*12),3));sil=new THREE.LineSegments(g,new THREE.LineBasicMaterial({color:dark?0xe9ebec:0x323232}));sil.frustumCulled=false;lin.add(sil)}
 const bs=box.getBoundingSphere(new THREE.Sphere());
 if(def.ground!==undefined){const g=new THREE.PlaneGeometry(4000,4000);g.rotateX(-Math.PI/2);g.translate(0,def.ground,0);mesh(lit,g,new THREE.MeshLambertMaterial({color:0xffffff}),true)}
 const light=new THREE.DirectionalLight(0xffffff,1);light.castShadow=true;light.shadow.mapSize.set(2048,2048);const r=bs.radius*(def.room||1.12);Object.assign(light.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:.1*r,far:5*r});light.shadow.normalBias=.0016*r;light.shadow.bias=-.0005;lit.add(light,light.target);light.target.position.copy(bs.center);
 const S={lit,alb,lin,items,sil,sils:T.sil,light,c:bs.center.clone(),r,pts,dark,st:{},to:{},rate:{},warped:null};cache.set(key,S);return S}

function warp(){const f=cur.def.warp;if(!f)return;const k=JSON.stringify(cur.S.st);if(k===cur.S.warped)return;cur.S.warped=k;const o=[0,0,0];
 for(const{g,base,runs}of cur.S.items){const a=g.attributes.position.array;for(const[p,i0,i1]of runs)for(let i=i0;i<i1;i+=3){o[0]=base[i];o[1]=base[i+1];o[2]=base[i+2];if(f(p,o,cur.S.st)===false){o[0]=cur.S.c.x;o[1]=cur.def.sink??-1e3;o[2]=cur.S.c.z}a[i]=o[0];a[i+1]=o[1];a[i+2]=o[2]}g.attributes.position.needsUpdate=true}}
const w3=(p,part)=>{const o=[...p];if(part!==undefined&&cur.def.warp)cur.def.warp(part,o,cur.S.st);return o};
let RT=[0,0,1],UP=[0,1,0],DR=[-1,0,0],sc=1,uc=0,vc=0,base=0;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
function view(){const A=az*DEG,E=el*DEG;DR=[-Math.cos(A)*Math.cos(E),Math.sin(E),-Math.sin(A)*Math.cos(E)];RT=[-Math.sin(A),0,Math.cos(A)];UP=[DR[1]*RT[2]-DR[2]*RT[1],DR[2]*RT[0]-DR[0]*RT[2],DR[0]*RT[1]-DR[1]*RT[0]];
 const d=cur.def,b=[1e9,-1e9,1e9,-1e9],o=[0,0,0];
 const ext=st=>{for(const p of cur.S.pts){o[0]=p[1];o[1]=p[2];o[2]=p[3];if(d.warp&&d.warp(p[0],o,st)===false)continue;const u=dot(o,RT),v=dot(o,UP);if(u<b[0])b[0]=u;if(u>b[1])b[1]=u;if(v<b[2])b[2]=v;if(v>b[3])b[3]=v}};
 if(d.focus)for(const p of d.focus){const u=dot(p,RT),v=dot(p,UP);b[0]=Math.min(b[0],u);b[1]=Math.max(b[1],u);b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v)}else for(const st of d.frames||[cur.S.st])ext({...cur.S.st,...st});
 for(const p of d.reach||[]){const u=dot(p,RT),v=dot(p,UP);b[0]=Math.min(b[0],u);b[1]=Math.max(b[1],u);b[2]=Math.min(b[2],v);b[3]=Math.max(b[3],v)}
 const m=d.pad||[34,26,34,26];                                        // left top right bottom, css px
 const fit=Math.min((W-m[0]-m[2])/(b[1]-b[0]),(H-m[1]-m[3])/(b[3]-b[2]));if(!base)base=fit;sc=Math.min(base,fit);
 uc=(b[0]+b[1])/2-(m[0]-m[2])/2/sc;vc=(b[2]+b[3])/2+(m[1]-m[3])/2/sc}
const project=(p,part)=>{const q=w3(p,part);return[W/2+(dot(q,RT)-uc)*sc,H/2-(dot(q,UP)-vc)*sc]};
const cam=new THREE.OrthographicCamera();
function camera(){const c=cur.S.c.toArray(),cu=dot(c,RT),cv=dot(c,UP),D=cur.S.r*3,x=k=>c[k]+RT[k]*(uc-cu)+UP[k]*(vc-cv);const t=new THREE.Vector3(x(0),x(1),x(2)),d=new THREE.Vector3(...DR);
 cam.left=-W/2/sc;cam.right=W/2/sc;cam.top=H/2/sc;cam.bottom=-H/2/sc;cam.near=.1;cam.far=D*2.5;cam.up.set(0,1,0);cam.position.copy(t).addScaledVector(d,D);cam.lookAt(t);cam.updateMatrixWorld();cam.updateProjectionMatrix();
 if(cur.S.sil){const a=cur.S.sil.geometry.attributes.position.array;let i=0;for(const[x,z,r,y0,y1,p]of cur.S.sils)for(const s of[-1,1])for(const y of[y0,y1]){const q=w3([x+s*r*RT[0],y,z+s*r*RT[2]],p);a[i++]=q[0];a[i++]=q[1];a[i++]=q[2]}cur.S.sil.geometry.attributes.position.needsUpdate=true}}
function target(){const pr=Math.min(2,Math.max(1.5,devicePixelRatio||1)*(W*H>1.2e6?1:1.34)),w=Math.round(W*pr),h=Math.round(H*pr);if(rt&&rt.w===w&&rt.h===h)return;
 if(rt)for(const k of'abcd')rt[k].dispose();const t=y=>new THREE.WebGLRenderTarget(w,h,{type:y||THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});rt={w,h,a:t(),b:t(THREE.HalfFloatType),c:t(),d:t()};R.setSize(w,h,false)}
function light(n){const S=cur.S,up=el<0,d3=new THREE.Vector3(...DR);let sum=0;                    // seen from below, light comes from the side
 for(let i=0;i<n&&acc<NL;i++,acc++){const s=SKY[acc],d=s.clone();if(up)d.y=-d.y;const wt=.55+1.1*Math.max(0,d.dot(d3));S.light.position.copy(S.c).addScaledVector(s.clone().setY(up?-s.y:s.y),S.r*2.4);
  R.setClearColor(0,1);R.setRenderTarget(rt.a);R.render(S.lit,cam);quad.material=add;add.uniforms.t.value=rt.a.texture;add.uniforms.k.value=wt/NL;R.autoClear=false;R.setRenderTarget(rt.b);R.render(qs,qc);R.autoClear=true;tot+=wt*Math.abs(s.y)/NL}}
let tot=0;
function draw(now){raf=0;if(!cur||!W||!H||document.hidden)return;const dt=Math.min(.06,(now-last)/1000||.016);
 if(now-last<200)batch=dt>.03?Math.max(2,batch*.7):Math.min(24,batch+1);last=now;
 let anim=false;const st=cur.S.st,to=cur.S.to;for(const k in to){const g=to[k]-st[k];if(Math.abs(g)<.002){if(g){st[k]=to[k];dirty=true}}else{st[k]+=Math.sign(g)*Math.min(Math.abs(g),dt/(cur.S.rate[k]||1));anim=true}}
 if(cur.def.tick&&cur.def.tick(st,now/1000,cur.S))anim=true;
 if(anim||dirty){dirty=false;warp();view();camera();target();const n=Math.round(batch);acc=0;tot=0;R.setClearColor(0,1);R.setRenderTarget(rt.b);R.clear();light(n);
  R.setClearColor(cur.dark?0x1c1d1f:0xfbfbfa,1);R.setRenderTarget(rt.c);R.render(cur.S.alb,cam);R.setClearColor(0,1);R.setRenderTarget(rt.d);R.render(cur.S.lin,cam)}
 else light(Math.round(batch));
 const m=mix.uniforms;m.dk.value=cur.dark?1:0;m.gain.value=1/tot;m.b.value=rt.b.texture;m.al.value=rt.c.texture;m.li.value=rt.d.texture;m.res.value.set(rt.w,rt.h);
 if(cur.def.ground!==undefined){const p=project([cur.S.c.x,cur.def.ground,cur.S.c.z]),k=sc*rt.w/W;m.gr.value=1;m.gc.value.set(p[0]/W,1-p[1]/H);m.gs.value.set(14*k,44*k)}else m.gr.value=0;
 quad.material=mix;R.setRenderTarget(null);R.render(qs,qc);
 const live=onframe&&onframe(now/1000);if(anim||live||acc<NL||dirty)ask()}
const ask=()=>{if(!raf)raf=requestAnimationFrame(draw)};
return{still,project,get size(){return[W,H,sc]},get done(){return acc>=NL},get state(){return cur&&cur.S.st},get goal(){return cur&&cur.S.to},
 init(el0,cb){host=el0;onframe=cb;try{R=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})}catch(e){return false}
  R.setPixelRatio(1);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;const c=R.domElement;c.tabIndex=0;c.setAttribute('role','img');host.prepend(c);
  new ResizeObserver(()=>this.resize()).observe(host);document.addEventListener('visibilitychange',()=>{if(!document.hidden){last=0;ask()}});
  let p=null;c.onpointerdown=e=>{p=[e.clientX,e.clientY,az,el];c.setPointerCapture(e.pointerId);host.classList.add('drag')};
  c.onpointermove=e=>{if(p)this.turn(p[2]-(e.clientX-p[0])*.35-az,p[3]+(e.clientY-p[1])*.25-el)};c.onpointerup=c.onpointercancel=()=>{p=null;host.classList.remove('drag')};
  c.onkeydown=e=>{const k={ArrowLeft:[6,0],ArrowRight:[-6,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];if(k){e.preventDefault();this.turn(...k)}};return true},
 turn(a,b){if(!cur)return;const l=cur.def.limit||[-30,70,4,55];az=Math.max(l[0],Math.min(l[1],az+a));el=Math.max(l[2],Math.min(l[3],el+b));dirty=true;ask()},
 reset(){if(!cur)return;[az,el]=cur.def.cam;dirty=true;ask()},
 resize(){W=host.clientWidth;H=host.clientHeight;base=0;dirty=true;ask()},
 show(def,dark,label){const same=cur&&cur.def===def&&cur.dark===dark;const S=build(def,dark);if(!same){cur={def,S,dark};S.st={...def.state};S.to={...def.state};S.rate=def.rate||{};S.warped=null;[az,el]=def.cam;base=0}R.domElement.setAttribute('aria-label',label);dirty=true;W=host.clientWidth;H=host.clientHeight;ask()},
 set(o,jump){Object.assign(cur.S.to,o);if(jump||still)Object.assign(cur.S.st,o);dirty=true;ask()},wake:ask}
})();
