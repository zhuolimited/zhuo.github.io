// Looking back: reuses the tower model and tags each piece, so stages can be shown one by one.
'use strict';
SCENES.back=(q,$T,part)=>{
 const hide=q.has('st'),FLn=n=>5+(n-2)*2.81;let bb=null,last='';
 const bounds=a=>{const b=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<a.length;i++){const k=i%3;if(a[i]<b[k])b[k]=a[i];if(a[i]>b[k+3])b[k+3]=a[i]}return b};
 const same=(a,b)=>a&&b&&a.every((v,i)=>Math.abs(v-b[i])<.002);
 // ten columns left bare in the level 18 lounge; which ten is assumed
 const bare=b=>b[4]-b[1]>2&&b[1]>49.5&&b[0]>51&&b[2]<12;
 const level=b=>b[4]-b[1]>2?Math.round((b[1]-5)/2.81)+2:Math.round((b[1]+.21-5)/2.81)+1.5;
 const tag=(c,b)=>{
  if(c==='dark')return'x';
  if(['wood','cutW'].includes(c))return hide&&bare(b)?'':'w'+level(b);
  if(hide)return'';
  if(c==='earth'||c==='cutE'||b[4]<.35)return'';
  if(b[1]>53||c==='steel'&&b[1]>50||b[4]<3.9&&c==='white')return'r';
  if(c==='steel'||(c==='cutC'||c==='white'||c==='blue')&&b[4]-b[1]<.06&&b[1]>7)return'w'+level([b[0],b[1]-.17,b[2],b[3],b[4]-.17,b[5]]);
  if(c==='white'||c==='glass')return'f';return'c'};
 const g=new Proxy({},{get:(_,c)=>({push:a=>{const b=bounds(a),t=tag(c,b);bb=b;last=t;const k=c==='blue'?'white':hide&&t===''&&['wood','cutW'].includes(c)?'cutW':c;
   part(t);($T.g[k]=$T.g[k]||[]).push(a);
   if(hide&&t[0]==='w'&&c==='wood'){part('g'+t.slice(1));($T.g.white=$T.g.white||[]).push(a.slice())}}}),set:()=>true});
 const lines=k=>({push:a=>{const b=bounds(a),own=same(b,bb);let t=last;
   if(!own)t=hide?(b[1]>7?'w'+(Math.round((b[1]+.04-5)/2.81)+1.5):''):b[4]<.35?'':b[4]<4?'r':b[2]<.2&&b[5]<.2?'f':'c';
   part(t);$T[k].push(a);if(hide&&own&&t[0]==='w'){part('g'+t.slice(1));$T.l.push(a.slice())}}});
 const made=SCENES.tower(q,{g,l:lines('l'),lw:lines('lw'),sil:$T.sil},part);part('');
 if(!q.has('dark')){made.COL.wood=hide?0xdfb06c:0xe3bd84}
 // interiors: each floor takes about three months to colour in, starting at the bottom, several floors at once
 if(!hide){const plain=made.timber;made.timber=c=>c!=='white'&&c!=='glass'?plain(c):new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{m:SCENES.back.month,c:{value:new THREE.Color(made.COL[c])},k:{value:new THREE.Color(c==='glass'?0x5fa3bf:0xb9dae6)}},
  vertexShader:'varying float y;void main(){y=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float m;uniform vec3 c,k;varying float y;void main(){float f=clamp(floor((y+.35-5.)/2.81),0.,16.),a=clamp((m-8.-f/16.*4.8)/3.,0.,1.)*step(4.3,y)*step(y,53.8);gl_FragColor=vec4(mix(c,k,a),1.);}'})}
 return made};
SCENES.back.month={value:0};
