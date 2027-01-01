// 街の看板の文字。使う字を1字ずつ1枚の絵(1色)にならべ、看板は「字の板」を並べて組む。1万軒の店名を、近くで見ても読めて、軽く出すため
// 板は地の色と字の色を頂点に持つので、地と字が1枚で描ける (重ねないので、ちらつかない)
import {T,Geo,once} from './util.js';
import * as M from './mats.js';
import {ZEN,DELA,YUJI} from './atlas.js';
const S=4096,CELL=56,EM=44,N=S/CELL|0,FT=[`900 ${EM}px ${ZEN}`,`400 ${EM}px ${DELA}`,`400 ${EM}px ${YUJI}`],G=[new Map,new Map,new Map];let n=1;
// 字の一覧 [書体ごとの文字列] から絵を作る
export function init(sets){const H=512*Math.ceil((Math.ceil((sets.reduce((a,s)=>a+[...s].length,0)+4)/N)*CELL+CELL)/512),h=Math.min(S,H),c=document.createElement('canvas'),B=CELL*9;c.width=S;c.height=B;const g=c.getContext('2d',{willReadFrequently:true}),px=new Uint8Array(S*h);let row=0;
 const flush=()=>{const d=g.getImageData(0,0,S,B).data,o=row*CELL*S,m=Math.min(S*B,px.length-o);for(let i=0;i<m;i++)px[o+i]=d[i*4];g.fillStyle='#000';g.fillRect(0,0,S,B);row+=9};g.fillStyle='#000';g.fillRect(0,0,S,B);
 sets.forEach((s,f)=>{for(const k of s){if(k===' '||G[f].has(k))continue;const r=n/N|0;if(r>=row+9)flush();if((r+1)*CELL>h){console.warn('moji full');return}g.font=FT[f];g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff';const x=n%N*CELL,w=g.measureText(k).width;g.save();g.beginPath();g.rect(x+1,(r-row)*CELL+1,CELL-2,CELL-2);g.clip();g.fillText(k,x+CELL/2,(r-row)*CELL+CELL/2+1.5);g.restore();G[f].set(k,[n,Math.min(w,CELL-4)/EM]);n++}});flush();
 const t=once(new T.DataTexture(px,S,h,T.RedFormat,T.UnsignedByteType));t.flipY=false;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;M.U.uMoji.value=t;HH=h;return n}
let HH=S;const rgb=s=>parseInt(s.slice(1).length===3?s.slice(1).replace(/./g,'$&$&'):s.slice(1),16),raw=s=>{const v=rgb(s);return[(v>>16)/255,(v>>8&255)/255,(v&255)/255]};
const sq=(c,f)=>G[f].get(c)||G[0].get(c)||G[1].get(c)||G[2].get(c);
const adv=(t,f)=>t.map(c=>c===' '?.32:(sq(c,f)?.[1]??.9)+.03);
// 看板1枚。P(横,縦)=面の上の点(中心が0,0。横は見る人の右が＋)。o={m 大きい字,s 小さい字,b 地,f 字,ft 書体,st 帯}
export function sign(g,P,w,h,o,fl=.5,vert=0){const C=raw(o.f),sg=1+rgb(o.b),bl=[CELL*.25/S,CELL*.25/HH];
 const q=(x0,x1,y0,y1,u,c=C,bg=sg)=>{const E=u?[[u[0],u[3]],[u[2],u[3]],[u[2],u[1]],[u[0],u[1]]]:[bl,bl,bl,bl];g.quad(P(x0,y0),P(x1,y0),P(x1,y1),P(x0,y1),c,E.map(e=>({su:e,sf:fl,sg:bg})))};
 const W=w/2,H=h/2,K=CELL/EM;
 // 帯
 let b0=-H;const st=o.st&&o.st.length&&!vert?o.st:null;if(st&&h>.5){const e=h*.17/st.length;st.forEach((c,i)=>q(-W,W,-H+e*(st.length-1-i),-H+e*(st.length-i),null,C,1+rgb(c)));b0=-H+h*.17}
 const row=(t,f,cy,hh,y0,y1)=>{// 1行。y0..y1 の帯を全部うめる
  const a=adv(t,f),L=a.reduce((p,c)=>p+c,0)||1;let z=Math.min(hh,(y1-y0)/K),kx=1;if(L*z>w*.94){kx=Math.max(.66,w*.94/(L*z));if(L*z*kx>w*.94)z=w*.94/(L*kx)}let x=-L*z*kx/2;const c0=cy-z*K/2,c1=cy+z*K/2;if(y1-c1>1e-4)q(-W,W,c1,y1);if(c0-y0>1e-4)q(-W,W,y0,c0);q(-W,x,c0,c1);
  t.forEach((c,i)=>{const e=c===' '?null:sq(c,f),d=a[i]*z*kx;if(!e)q(x,x+d,c0,c1);else{const k=a[i]*EM/2,X=(e[0]%N+.5)*CELL,Y=(e[0]/N|0)*CELL;q(x,x+d,c0,c1,[(X-k)/S,Y/HH,(X+k)/S,(Y+CELL)/HH])}x+=d});q(x,W,c0,c1)};
 const m=[...o.m];
 if(vert){// 縦書き。英字ばかりの名前は、横書きを90度回す
  if(m.filter(c=>c.charCodeAt(0)<0x250).length>m.length*.5){const Q=P;P=(x,y)=>Q(y,-x);const w0=w;w=h;sign(g,P,h,w0,{...o,st:null},fl);return}
  const t=m.filter(c=>c!==' '),k=t.length,z=Math.min(w*.84,h*.94/(k*1.06)),sy=Math.min(z*1.25,h*.94/k),x0=-z*K/2,x1=z*K/2;let y=k*sy/2;if(H-y>1e-4)q(-W,W,y,H);if(W-x1>1e-4){q(-W,x0,-y,y);q(x1,W,-y,y)}const X0=Math.max(x0,-W),X1=Math.min(x1,W),cu=(X1-X0)/(x1-x0);
  for(const c of t){const e=sq(c,o.ft),y1=y,y0=y-sy;y=y0;if(!e){q(X0,X1,y0,y1);continue}const X=(e[0]%N+.5)*CELL,Y=((e[0]/N|0)+.5)*CELL,ku=CELL/2*cu,kv=Math.min(CELL/2,CELL/2*sy/(z*K));if(/[ー〜～\-―…]/.test(c)){const a=[(X-kv)/S,(Y+ku)/HH],b=[(X-kv)/S,(Y-ku)/HH],d=[(X+kv)/S,(Y-ku)/HH],f=[(X+kv)/S,(Y+ku)/HH];g.quad(P(X0,y0),P(X1,y0),P(X1,y1),P(X0,y1),C,[f,d,b,a].map(e=>({su:e,sf:fl,sg})))}else{const ex=sy>z*K?(sy-z*K)/2:0;if(ex>1e-4){q(X0,X1,y1-ex,y1);q(X0,X1,y0,y0+ex)}q(X0,X1,y0+ex,y1-ex,[(X-ku)/S,(Y-kv)/HH,(X+ku)/S,(Y+kv)/HH])}}if(y+H>1e-4)q(-W,W,-H,y);return}
 const hh=H-b0;if(o.s&&hh>.45){const y=H-hh*.34;row([...o.s],0,H-hh*.2,hh*.2,y,H);row(m,o.ft,b0+hh*.36,hh*.5,b0,y)}else row(m,o.ft,(H+b0)/2,hh*.66,b0,H)}
// 動かない所の看板 (アーケード・国分町・大きい店) は、ここにためて最後にまとめて置く
const ch=new Map;export const geo=(x,z)=>{const k=Math.floor(x/300)+','+Math.floor(z/300);let g=ch.get(k);if(!g)ch.set(k,g=new Geo({su:2,sf:1,sg:1}));return g};
// a(見る人の左)→b(右) の板
export const board=(a,b,y0,y1,o,fl=.5,vert=0)=>{const w=Math.hypot(b[0]-a[0],b[1]-a[1]),h=y1-y0,cx=(a[0]+b[0])/2,cz=(a[1]+b[1])/2,ux=(b[0]-a[0])/w,uz=(b[1]-a[1])/w,cy=(y0+y1)/2;sign(geo(cx,cz),(x,y)=>[cx+ux*x,cy+y,cz+uz*x],w,h,o,fl,vert)};
export function meshes(){const l=[];for(const g of ch.values())if(g.count){const m=new T.Mesh(g.make(),M.sign);m.castShadow=false;l.push(m)}ch.clear();return l}
