// Question 0 drawings. Plan: the part between the two cores, traced from the published typical floor plan; panel end joints are assumed.
'use strict';
{const n=v=>+v.toFixed(1),k=34,X=x=>n(76+(x-17.38)*k),Z=z=>n(50+z*k),XC=[19.375,23.375,27.375,31.375,35.375],ZC=[.8,3.2,6.05,8.9,11.75,14.15],L=17.38,R=37.33;
 const P=[[L,.35,23.375,3.2],[23.375,.35,31.375,3.2],[31.375,.35,R,3.2],[L,3.2,19.375,6.05],[19.375,3.2,27.375,6.05],[27.375,3.2,35.375,6.05],[35.375,3.2,R,6.05],[L,6.05,23.375,8.9],[23.375,6.05,31.375,8.9],[31.375,6.05,R,8.9],[L,8.9,23.375,11.75],[23.375,8.9,31.375,11.75],[31.375,8.9,R,11.75],[L,11.75,27.375,14.6],[27.375,11.75,R,14.6]];
 const wall=(a,b,c,d)=>`<path d="M${X(a)} ${Z(b)}L${X(c)} ${Z(d)}" stroke="#6E7276" stroke-width="7"/>`;
 const tx=(x,y,s,a='middle')=>`<text x="${n(x)}" y="${n(y)}" font-size="18" text-anchor="${a}" fill="var(--ink)">${s}</text>`;
 const dim=(x0,y0,x1,y1)=>{const v=x0===x1;return`<path d="M${x0} ${y0}L${x1} ${y1}${[[x0,y0],[x1,y1]].map(([x,y])=>v?`M${x-6} ${y}h12`:`M${x} ${y-6}v12`).join('')}" stroke="var(--ink)" stroke-width="1.4" fill="none"/>`};
 const bd=(c,x,y)=>`<g class="bd" data-n="${c}"><circle cx="${n(x)}" cy="${n(y)}" r="13" fill="var(--bg)" stroke="var(--blue)" stroke-width="1.6"/><text x="${n(x)}" y="${n(y+5.8)}" font-size="16" fill="var(--num)" text-anchor="middle">${c}</text></g>`;
 const edge=`<rect x="${X(L)}" y="${Z(.35)}" width="${n((R-L)*k)}" height="${n(14.25*k)}" fill="#F6F5F2" stroke="var(--soft)"/>`;
 const panels=P.map(([a,b,c,d])=>`<rect x="${X(a)}" y="${Z(b)}" width="${n((c-a)*k)}" height="${n((d-b)*k)}" fill="#F0DDBB" stroke="#A8742C" stroke-width="1.8"/>`).join('');
 let walls='';for(const x of XC)walls+=wall(x,.35,x,6.65)+wall(x,8.28,x,14.6);
 for(const[a,b]of[[18.3,20.48],[21.44,25.35],[26.3,28.48],[29.43,33.35],[34.3,36.48]])walls+=wall(a,6.65,b,6.65);
 for(const[a,b]of[[19.275,20.48],[21.44,25.35],[26.3,28.48],[29.43,33.35],[34.3,35.6]])walls+=wall(a,8.28,b,8.28);
 const cols=XC.map(x=>ZC.map(z=>`<rect x="${n(X(x)-6)}" y="${n(Z(z)-6)}" width="12" height="12" fill="#C2832F" stroke="#323232" stroke-width="1.4"/>`).join('')).join('');
 const core=[[L,-1],[R,1]].map(([x,s])=>`<rect x="${s<0?X(x)-14:X(x)}" y="${Z(8.98)}" width="14" height="${n(6.46*k)}" fill="#A9ADB0"/>`).join('');
 FIGS.grid=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 0 812 592" role="img">${edge}<g class="s1">${panels}</g><g class="s2">${walls}${tx(X(L)+8,Z(7.6),'Corridor','start')}</g>${cols}${core}`
  +dim(X(23.375),30,X(27.375),30)+tx(X(25.375),22,'4 m')+dim(56,Z(3.2),56,Z(6.05))+tx(48,Z(4.625)+6,'2.85 m','end')+bd('A',X(19.375)+22,Z(3.2)-20)
  +`<g class="s1">${bd('B',X(29.375),Z(4.625))}</g><g class="s2">${bd('C',X(31.375)+24,Z(12.95))}</g></svg>`;
 // column sizes by level, sections to scale with each other
 const I='#E9EBEC',D='#9A9C9F',t=(x,y,s,a='start',c=I,z=18)=>`<text x="${x}" y="${y}" font-size="${z}" fill="${c}" text-anchor="${a}">${s}</text>`,y=l=>590-(l-1)*30;
 const db=(c,x,v)=>`<g class="bd" data-n="${c}"><circle cx="${x}" cy="${v}" r="14" fill="#1C1D1F" stroke="#2E9BD0" stroke-width="1.8"/><text x="${x}" y="${v+6}" font-size="17" fill="#7CC4EA" text-anchor="middle">${c}</text></g>`;
 const W='#C79452',S='#E9B96B';let o='';
 for(let l=2;l<=18;l++)for(const c of[110,260]){const psl=c>200&&l<6,w=l>9?24:30;o+=`<rect x="${c-w/2}" y="${y(l)}" width="${w}" height="27" fill="${psl?S:W}" fill-opacity="${psl?1:.5}" stroke="${psl?S:W}"/>`}
 for(const l of[2,5,9,10,18])o+=t(70,y(l)+20,l,'end',D);
 o+=t(110,52,'Most columns','middle')+t(260,52,'High-load places','middle');
 const sec=(c,v,h,s,m,f,op)=>`<rect x="450" y="${v}" width="106" height="${h}" fill="${f}" fill-opacity="${op}" stroke="${f}" stroke-width="1.8"/>`+db(c,418,v+h/2)+t(576,v+h/2-4,s)+t(576,v+h/2+20,m,'start',D);
 const br=(l0,l1,v)=>`<path d="M296 ${y(l1)}H306V${y(l0)+27}H296M306 ${v}H400" fill="none" stroke="${D}" stroke-width="1.3"/>`;
 o+=sec('A',159,86,'GLT 265 × 215','Levels 10–18',W,.5)+sec('B',349,106,'GLT 265 × 265','Levels 2–9',W,.5)+sec('C',478,106,'PSL 265 × 265','Levels 2–5, some places',S,1)
  +br(10,18,202)+`<path d="M306 402H400M306 ${y(9)}V${y(6)+27}M296 ${y(9)}H306M296 ${y(6)+27}H306" fill="none" stroke="${D}" stroke-width="1.3"/>`+br(2,5,531);
 FIGS.columns=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 26 772 584" role="img">${o}</svg>`}
