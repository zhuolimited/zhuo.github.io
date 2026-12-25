// Looking back: page text, stage timing and the two drawings for engineers.
'use strict';
// months counted from the start of November 2015, measured off the programme chart in Construction p9
const STAGE=[['A','Concrete',0,7,'conc'],['B','Timber and facade',7,10,'wood'],['C','Interiors and systems',8,15.8,'in'],['C','Testing',13,18,'test']];
const MON=['Nov','Dec','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct'];
Vw.months={scene:'back',cam:[20,13],ground:-4.21,limit:[-28,62,4,40],pad:[20,10,30,150],state:{m:18},rate:{m:.42},frames:[{m:18}],tick:s=>{SCENES.back.month.value=s.m;return false},
 warp:(p,o,s)=>{if(!p)return;if(p==='x')return false;const f=2+(s.m-7)/3*17;
  if(p==='c'){const h=-4+clamp(s.m/6.9)*62;if(o[1]>h)o[1]=h;return}
  if(p==='r')return f>=18.95;
  if(p==='f'){const h=f>=18.95?60:5+(f-3)*2.81;if(h<4.8)return false;if(o[1]>h)o[1]=h;return}
  if(p[0]==='w'&&+p.slice(1)>f-.01)return false}};
Vw.hidden={scene:'back',q:'st=1',cam:[20,13],ground:-3.51,limit:[-28,62,4,40],pad:[20,16,40,16],state:{g:1},rate:{g:2.6},frames:[{g:1}],
 warp:(p,o,s)=>{if(!p)return;if(p==='x')return false;const c=+p.slice(1)<1.9+s.g*17.2;if(p[0]==='w'?c:!c)return false}};
const monthsOver=(st,W,H)=>{const x0=W<520?132:172,x1=W-26,y0=H-118,k=(x1-x0)/18,X=m=>x0+m*k,on=hover||S.mark,cur=st.m;
 const col={conc:'#A9ADB0',wood:'#D09A4E',in:'#8FBFD3',test:'#C9CBCE'};
 let o=`<rect x="0" y="${y0-22}" width="${W}" height="${H-y0+22}" fill="var(--bg)"/>`;
 STAGE.forEach(([n,t,a,b,c],i)=>{const y=y0+i*21,e=clamp(cur,a,b),dim=on&&on!==n?.35:1;
  o+=`<g opacity="${dim}"><text x="${x0-10}" y="${y+11}" text-anchor="end">${i<3?`<tspan fill="var(--num)">${n}</tspan>  `:''}${W<520&&i===2?'Interiors':t}</text><rect x="${X(a)}" y="${y}" width="${(b-a)*k}" height="14" fill="none" stroke="var(--soft)"/><rect x="${X(a)}" y="${y}" width="${(e-a)*k}" height="14" fill="${col[c]}"/></g>`});
 for(const m of W<520?[0,18]:[0,7,10,18])o+=`<path d="M${X(m)} ${y0-6}V${y0+84}" stroke="var(--line)" stroke-width="1" stroke-dasharray="2 4"/><text x="${X(m)}" y="${y0+100}" text-anchor="${m===18?'end':m?'middle':'start'}">${MON[m%12]} ${m<2?2015:m<14?2016:2017}</text>`;
 const i=Math.min(18,Math.round(cur));return o+`<path d="M${X(cur)} ${y0-8}V${y0+84}" stroke="var(--blue)" stroke-width="2"/><text x="${X(cur)}" y="${y0-12}" text-anchor="${cur>16?'end':cur<2?'start':'middle'}">Month ${i}</text>`};
OVER.months=st=>monthsOver(st,Engine.size[0],Engine.size[1]);

const F=(()=>{const I='#E9EBEC',D='#9A9C9F',W='#C79452',C='#8B9095',G='#3A3E42';
 const t=(x,y,s,a='start',c=I,z=18)=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="${a}"${c==='#141516'?'':' paint-order="stroke" stroke="#1C1D1F" stroke-width="6"'}>${s}</text>`;
 const r=(x,y,w,h,f,x2='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${f}" ${x2}/>`;
 const p=(d,c=D,w=1.4,x2='')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x2}/>`;
 const b=(n,x,y)=>`<g class="bd" data-n="${n}"><circle cx="${x}" cy="${y}" r="14" fill="#1C1D1F" stroke="#2E9BD0" stroke-width="1.8"/><text x="${x}" y="${y+6}" font-size="17" fill="#7CC4EA" text-anchor="middle">${n}</text></g>`;
 const svg=(w,h,s)=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" role="img">${s}</svg>`;
 const X=m=>40+m*39.5;let a='';
 for(let m=0;m<=18;m++){const q=[0,7,10,18].includes(m);a+=p(`M${X(m)} ${q?84:92}V490`,q?D:G,1,q?'stroke-dasharray="3 5"':'')}
 for(const[m,s,k]of[[0,'Nov 2015','start'],[7,'Jun 2016','middle'],[10,'Sep','middle'],[18,'May 2017','end']])a+=t(X(m),72,s,k,D);
 const bar=(n,y,m0,m1,f,s,d)=>r(X(m0),y,X(m1)-X(m0),40,f)+b(n,X(m0)+22,y+20)+(m1>12?t(X(m0)-10,y+26,s,'end')+t(X((m0+m1)/2)+14,y+26,d,'middle','#141516'):t(X(m1)+12,y+26,s)+t(X((m0+m1)/2)+(m1-m0>4?14:16),y+26,d,'middle','#141516'));
 a+=bar('A',120,0,7,C,'Foundations, two storeys, cores','7 months')+bar('B',210,7,10,W,'Timber and facade','3')+bar('C',300,8,15.8,'#B8BBBE','Interiors, systems','about 8')+bar('D',390,13,18,'#B8BBBE','Commissioning','about 5');
 a+=p(`M${X(8)} 462V474H${X(18)}V462`,I,1.8)+t(X(13),500,'about 10 months to handover','middle');
 const time=svg(792,540,a);
 // schematic elevation, 17 timber storeys, and the board layers against the programme
 let e='';const gy=i=>560-i*29;
 for(let i=0;i<17;i++){const top=i===16,y=gy(i);for(let j=0;j<9;j++)e+=top&&j>5?'':r(76+j*32,y-24,7,24,'#5A5E62');e+=r(66,y-29,280,5,'#5A5E62');if(top)e+=r(262,y-24,77,24,W,'fill-opacity=".3"')+p(`M262 ${y-24}H339V${y}H262Z`,W,1.8,'stroke-dasharray="6 4"')}
 e+=r(52,560,308,8,C)+t(206,600,'17 timber storeys','middle',D)+b('A',376,gy(16)-12)+b('B',28,gy(8)-12);
 const x=m=>440+(m-7)*28.5;for(const[m,s,k]of[[7,'Jun 2016','start'],[18,'May 2017','end']])e+=p(`M${x(m)} 150V452`,D,1,'stroke-dasharray="3 5"')+t(x(m),134,s,k,D);
 e+=r(x(7),180,x(10)-x(7),34,W)+t(x(10)+12,203,'Timber going up');
 e+=r(x(7),250,x(10)-x(7),34,'#D9DADB')+t(x(10)+12,273,'Board layer 1')+b('C',x(7)-24,267);
 for(const[i,y]of[[2,320],[3,370]])e+=p(`M${x(8)} ${y}H${x(15.8)}V${y+34}H${x(8)}Z`,'#D9DADB',1.8,'stroke-dasharray="6 4"')+t((x(8)+x(15.8))/2,y+23,'Layer '+i,'middle');
 e+=b('D',x(7)-24,362)+t(x(8),436,'Somewhere within fit-out','start',D);
 return{time,hide:svg(792,640,e)}})();
FIGS.backtime=F.time;FIGS.backhide=F.hide;

PAGES.find(p=>p.id==='cost').next='What do I make of it all?';
PAGES.splice(PAGES.findIndex(p=>p.id==='settle'),0,{id:'back',group:'Reflection',name:'Looking back',
 light:{tabs:[
  {k:'time',name:'Where the time went',take:'Structure and facade were up in ten months. The other eight went indoors.',view:Vw.months,over:'months',steps:{items:[['Concrete',{m:7}],['Timber and facade',{m:10}],['Interiors',{m:18}]],at:2,play:4200,from:{m:0}},
   rows:[['A','Concrete, 7 months'],['B','Timber and facade, about 3 months'],['C','Interiors to handover, about 10 months']],
   notes:[['My reading','Faster timber only shortens the middle. The next gains are in the cores and the rooms.'],['A real trade','Timber cores might have been quicker. Concrete ones were simpler to design and approve.'],['Read with care','Stages overlap. I have not seen the detailed programme.']],src:'Construction p8–11.',legend:[CON,TIM,['#8FBFD3','Interiors']],note:'Growth within each stage is simplified; interiors are assumed to run bottom to top. Dates read off a published chart.'},
  {k:'hide',name:'Where the timber went',take:'Seventeen storeys of timber, and you see it in one room.',view:Vw.hidden,steps:{items:[['As built',{g:0}],['As lived in',{g:1}]],at:1,play:3600,from:{g:0}},
   pins:s=>[['A',[51.375,51.4,.8],'Ten bare columns, level 18 lounge'],...(s.g>.6?[['B',[27.375,FL(10)+1.3,.8],'All other timber, behind fire board']]:[['B',[27.375,FL(10)+1.3,.8],'Timber columns and floors']])],
   notes:[['My reading','Caution helped it get approved. The next building can decide earlier how much timber to show.'],['Read with care','Covering was a choice. Letting thicker timber char was also considered feasible.']],src:'CWC p4, p11. Code p12. WCTE p2.',legend:[TIM,CON,GYP],note:'Structure only. Which ten columns are bare is assumed.'}]},
 dark:{tabs:[
  {k:'time',name:'Programme',fig:'backtime',take:'Timber and facade filled three of eighteen months. Fit-out and commissioning took about ten.',
   rows:[['A','Concrete','Finished before any timber went up'],['B','Timber and facade','Two floors a week on average, with topping and one board layer included'],['C','Interiors','About 65 working days a floor, several floors at once'],['D','Commissioning','Starts before the interiors end']],
   notes:[['Conflict in the report','The text gives interiors about ten months. The chart shows about eight, or ten with commissioning.'],['Not checked','Critical path and float. A shorter stage may not bring handover forward.']],src:'Construction p8–11.',note:'Dates measured off a published chart, to about half a month.'},
  {k:'hide',name:'Fire board',fig:'backhide',take:'One layer of board followed the timber up. The other two waited for fit-out.',
   rows:[['A','Level 18 lounge','Ten 265 × 215 mm columns left bare, sprinklered'],['B','Everywhere else','Columns and floor undersides covered'],['C','First layer','Up to six floors behind the timber'],['D','Second and third','Added during the interior work']],
   notes:[['My reading','Fewer layers would cut fit-out work as well as cost.'],['Not checked','How many layers a new approval would need.']],src:'CWC p4, p14. Code p12. Construction p17, p23.',note:'Schematic. Column count and lounge extent not to scale.'}]},
 next:'So what should be settled first?'});
onpopstate=()=>go(location.hash.slice(1),false);menu();go(location.hash.slice(1)||'overview',false);
