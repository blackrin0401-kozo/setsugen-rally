// 東北大学 川内北キャンパスの川内厚生会館: 川内の杜ダイニング(本館)、三日月形の木造の新食堂とカフェ、購買、談話室、中庭、西のテント屋根。中に入れる
// 位置と外形は地図 (© OpenStreetMap contributors, Overture Maps Foundation)、屋根は国土地理院の航空写真、席数・色・つくりは大学が公開している案内と計画図を見て作った自作モデル。店の中の間取りは推定
import {T,Geo,clamp,mix,hex,rng} from './util.js';
import * as M from './mats.js';
import * as K from './sendai.js';
import {FLO,SLT,GOODS,LITE,GLZ,PLN,MT,lb,glassWall} from './eki.js';
import {Atlas,board} from './atlas.js';
const C=hex,d2=(a,b,c,d)=>Math.hypot(a-c,b-d),CON=[6,3.6,.6,0],STN=[6,2,.7,0],SID=[-1,1,.55,3],FL=[-1,1,.5,0],L2=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
export const clear=[],glow=[],seats=[],staff=[];
const IDS=[13974,13975,29370,28678];
// 本館の座標: u=東へ, v=南へ
const O=[-2230.6,9.2],ex=.9505,ez=-.3108;export const f=(u,v)=>[O[0]+u*ex-v*ez,O[1]+u*ez+v*ex];
const yawUV=a=>Math.atan2(ex*Math.sin(a)-ez*Math.cos(a),ez*Math.sin(a)+ex*Math.cos(a)); // 本館の座標での向き a (0=南) → 世界の向き
const MAIN=[[0,0],[57.2,0],[57.2,47.3],[15.6,47.3],[15.6,37.8],[-10.3,37.8],[-10.3,24.2],[-1.2,24.2],[-1.2,12.1],[0,12.1]].map(p=>f(...p));
const TENT=[[-22.5,4.5],[-2.2,1.8],[-1.6,23.6],[-19.5,25]].map(p=>f(...p));
// 三日月: 中庭側(内) と 道路側(外) の2本の曲線
const IN=[[-2240.6,56.6],[-2228,50.6],[-2223.8,56.4],[-2217.5,60.4],[-2210.4,61.7],[-2205.5,61],[-2201.6,59.6],[-2152.4,33]],OUT=[[-2240.6,56.6],[-2238.1,61.1],[-2234,66],[-2230.8,68.7],[-2224.9,72.4],[-2218.6,74.6],[-2211.4,75.7],[-2201.7,74.6],[-2195,71.9],[-2162.8,54.2],[-2156,47.1],[-2152.6,41],[-2150.8,35.5],[-2152.4,33]];
const CRES=[...OUT,...IN.slice(1,-1).reverse()];
let gnd=()=>0,F=65,root=null,inn=null,at,G,RM,FU;const room=fn=>{const o=K.swap(RM,G);fn();K.swap(...o)},furn=fn=>{const o=K.swap(FU,G);fn();K.swap(...o)};
const plat=(p,y,o)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);K.plats.push({p,y:typeof y==='function'?y:()=>y,in:1,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),...o})};
const sign=(key,a,b,y0,y1,o={})=>{const w=d2(...a,...b),h=y1-y0,s=Math.min(100,620/w);at.quad(a,b,y0,y1,at.add(key+w.toFixed(1)+(o.b||''),w*s,h*s,o.draw||board(o.s??key,o)),o.day??.6,o.night??.8,o.back)};
const panes=(a,b,y0,y1,x3=1.6,fc=C(0xb4b8ba),tr=0)=>{const L=d2(...a,...b),n=Math.max(1,Math.round(L/x3));for(let i=0;i<=n;i++){const p=L2(a,b,i/n),q=L2(a,b,(i+1)/n);K.rod([p[0],y0,p[1]],[p[0],y1,p[1]],.04,fc,MT,4);if(i<n)K.pane().quad([p[0],y0,p[1]],[q[0],y0,q[1]],[q[0],y1,q[1]],[p[0],y1,p[1]],[1,1,1])}for(const y of[y0+.03,y1-.03,...tr?[tr]:[]])K.rod([a[0],y,a[1]],[b[0],y,b[1]],.04,fc,MT,4)};
// 座標の枠: p から d の向き。u=右, v=奥
const fr=(p,dx,dz)=>(u,v)=>[p[0]+dx*u-dz*v,p[1]+dz*u+dx*v];
const chair=(x,z,dx,dz,y,c,leg=C(0xb9bdc0))=>{const q=fr([x,z],dx,dz);lb(q,-.2,-.2,.2,.2,y+.42,y+.455,c,PLN);lb(q,-.2,.19,.2,.215,y+.52,y+.84,c,PLN);for(const[u,v,h]of[[-.18,-.18,.43],[.18,-.18,.43],[-.18,.2,.8],[.18,.2,.8]]){const a=q(u,v);K.rod([a[0],y,a[1]],[a[0],y+h,a[1]],.013,leg,MT,3)}};
// 机1台 (長さ w, 奥行 d) と 両側の椅子 n 脚ずつ。dx,dz は机の長い向き
const table=(x,z,dx,dz,w,d,y,n,ct,cc,o={})=>{const q=fr([x,z],dx,dz);lb(q,-w/2,-d/2,w/2,d/2,y+.69,y+.72,ct,PLN);for(const u of[-w*.36,w*.36]){const a=q(u,0);K.rod([a[0],y,a[1]],[a[0],y+.69,a[1]],.03,C(0xb9bdc0),MT,4);lb(q,u-.03,-d*.4,u+.03,d*.4,y,y+.03,C(0xb9bdc0),MT)}
 for(let i=0;i<n;i++)for(const s of[-1,1]){const p=q((i+.5)/n*w-w/2,s*(d/2+.16)),c=Array.isArray(cc[0])?cc[(i+(s>0))%cc.length]:cc;chair(p[0],p[1],s>0?dx:-dx,s>0?dz:-dz,y,c);const fx=dz*s,fz=-dx*s;seats.push({x:p[0]-fx*.04,z:p[1]-fz*.04,y,yaw:Math.atan2(fx,fz),k:o.k||0})}};
const block=(p,y0,y1)=>K.solid(p,y0,y1);
const RED=C(0x85474a),DK=C(0x4b5056),WH=C(0xf0eee8),WD=C(0xd9c19a);

// ── 本館 ──
function main(){const wc=C(0x9ea2a4),T5=F+4.9,ceil=F+3.35,gr=C(0x8b908a);
 const E=(a,b,sill=.95,top=3.1)=>{a=f(...a);b=f(...b);K.wall(a,b,F-2.5,F+sill,wc,SID,0,F);K.wall(a,b,F+top,T5,wc,SID,0,F);panes(a,b,F+sill,F+top,1.5,C(0xc2c6c8),F+2.25);K.line([a,b],F-3,T5)};
 const W=(a,b)=>{a=f(...a);b=f(...b);K.wall(a,b,F-2.5,T5,wc,SID,0,F);K.line([a,b],F-3,T5)};
 W([0,0],[21,0]);W([21,0],[57.2,0]);W([57.2,0],[57.2,11]);E([57.2,11],[57.2,47.3]);W([-10.3,24.2],[-1.2,24.2]);W([0,12.1],[0,0]);W([-1.2,12.1],[0,12.1]);E([-10.3,37.8],[-10.3,24.2],.3);
 const gl=(a,b,o)=>{a=f(...a);b=f(...b);glassWall(a,b,F,F+3.3,o,{h:2.45,x3:1.7,fr:C(0xb4b8ba)});K.wall(a,b,F+3.3,T5,wc,SID,0,F);K.wall(a,b,F-2.5,F+.01,C(0x9a978e),CON,0,F)};
 gl([57.2,47.3],[15.6,47.3],[[3,5.4],[19,22],[36,38.4]]);gl([15.6,47.3],[15.6,37.8],[]);gl([15.6,37.8],[-10.3,37.8],[[8,11]]);gl([-1.2,24.2],[-1.2,12.1],[[3,8.5]]);
 K.cap(MAIN,T5,gr,[9,3,.8,0]);for(let i=0;i<MAIN.length;i++){const s=K.strip(MAIN[i],MAIN[(i+1)%MAIN.length],.5);K.ext(s,T5-.16,T5+.4,C(0xb7babb),SID,{roof:PLN,rc:C(0xb7babb)})}plat(MAIN,T5+.02);
 const top=(u0,v0,u1,v1,h,c,k=CON)=>{const p=[f(u0,v0),f(u1,v0),f(u1,v1),f(u0,v1)];K.ext(p,T5,T5+h,c,k,{roof:k,rc:c});block(p,T5-.5,T5+h)};
 top(37,1.6,47,10,2.6,C(0xc9c6bc));top(49,8,54,16,1.8,C(0xaab0b0),SID);for(let i=0;i<5;i++)for(let j=0;j<2;j++)top(28+i*1.7,3+j*3,29.2+i*1.7,4.6+j*3,1.2,C(0xd4d6d2),SID);top(30,20,34,24,.8,C(0xe2e6e6),SID);
 K.cap(MAIN,F-.02,C(0x8c8880),PLN);plat(MAIN,F);
 // 室内
 const rc=(u0,v0,u1,v1)=>[f(u0,v0),f(u1,v0),f(u1,v1),f(u0,v1)],iw=(a,b,c=WH,k=PLN,y1=ceil)=>{a=f(...a);b=f(...b);K.wall(a,b,F,y1,c,k,0,F);K.line([a,b],F-1,y1+1)};
 room(()=>{K.cap(MAIN,F,C(0xc4bfb4),FL);K.cap(MAIN,ceil,C(0xecebe6),PLN,-1);
  // 床の濃い帯
  const band=(u0,v0,u1,v1)=>K.cap(rc(u0,v0,u1,v1),F+.006,C(0x6d6f72),FL);band(21,17.2,57,18.7);band(21,44.6,57,45.6);band(21,11,22.2,17.2);band(55.9,18.7,57,44.6);
  // 照明: 短い帯を並べる
  const li=(u,v,l=1.5,w=.16)=>K.cap(rc(u,v,u+l,v+w),ceil-.012,C(0xffffff),LITE(1.5),-1);for(let v=12.2;v<47;v+=2.55)for(let u=22;u<56;u+=2.9)li(u,v);for(let v=1.6;v<37;v+=2.6)for(let u=-9;u<19;u+=3.2)if(u>.3||v>24.5)li(u,v);
  // 梁: 黒い梁と、柱の列をつなぐ赤い梁
  for(let u=26.6;u<57;u+=7.6)lb(f,u-.16,10.6,u+.16,47.2,ceil-.34,ceil,DK);for(const v of[17.9,31.6])lb(f,21,v-.3,57.1,v+.3,ceil-.3,ceil,RED);
  // 赤い柱。下半分は濃い
  for(let i=0;i<4;i++)for(const v of[17.9,31.6]){const u=26.6+i*7.6,p=lb(f,u-.34,v-.34,u+.34,v+.34,F,F+1.35,C(0x6e3336));lb(f,u-.34,v-.34,u+.34,v+.34,F+1.35,ceil,RED);block(p,F-.5,ceil);lb(f,u-.36,v-.36,u+.36,v+.36,F,F+.09,C(0x8b8c8c))}
  // 壁: 白。和紙の帯を横に1本ずつ
  iw([21,0],[21,13.6]);iw([21,21.6],[21,37.8]);iw([21,37.8],[15.6,37.8]);const ws=(a,b,nx,nv)=>{a=f(a[0]+nx,a[1]+nv);b=f(b[0]+nx,b[1]+nv);for(const[y0,y1,c]of[[F+1.1,F+1.5,0xe9dcc0],[F+2.0,F+2.25,0xdcc8a0],[F+2.6,F+2.72,0xe9dcc0]])K.wall(a,b,y0,y1,C(c),PLN)};ws([21,37.8],[21,21.6],.03,0);ws([21,21.6],[21,37.8],.03,0);
  for(let i=0;i<5;i++)for(const u of[23+i*7])sign('washi'+i,f(u,10.53),f(u+4,10.53),F+2.75,F+3.05,{draw:(g,w,h)=>{g.fillStyle='#efe3c8';g.fillRect(0,0,w,h);g.fillStyle='#d9c69c';for(let k=0;k<40;k++)g.fillRect((k*97)%w,(k*31)%h,18,1.5)}});
  // 厨房と配膳カウンター (北側)
  lb(f,21,10.35,57,10.5,F+2.55,ceil,RED);iw([21.1,5.2],[57.1,5.2],C(0xdfe3e2));for(let i=0;i<7;i++){const u=23+i*4.6;lb(f,u,5.5,u+2.4,6.3,F,F+.88,C(0xc2c7c9),MT);lb(f,u,5.4,u+2.4,6.2,F+1.95,F+2.5,C(0xaab0b2),MT)}
  const cn=lb(f,22.6,10.1,51,10.9,F,F+.88,C(0xb8bdbf),MT);block(cn,F-.5,F+2.3);lb(f,22.6,10.9,51,11.25,F+.78,F+.82,C(0xd6dadb),MT);for(let u=22.6;u<=51.1;u+=3.55){const a=f(u,10.55);K.rod([a[0],F+.88,a[1]],[a[0],F+1.5,a[1]],.02,C(0xc9cdcf),MT,4)}lb(f,22.6,10.25,51,10.75,F+1.48,F+1.52,C(0xd6dadb),MT);K.pane().quad([...[f(51,10.9)[0],F+.95,f(51,10.9)[1]]],[f(22.6,10.9)[0],F+.95,f(22.6,10.9)[1]],[f(22.6,10.75)[0],F+1.47,f(22.6,10.75)[1]],[f(51,10.75)[0],F+1.47,f(51,10.75)[1]],[1,1,1]);
  const ds=[0xb5562f,0x7fa048,0xe8d9a8,0xc98a3a,0x8a3a2a,0xf1efe6],R=rng(5);for(let u=23;u<50.6;u+=.34)for(const v of[10.3,10.6]){const c=C(ds[R()*6|0]),p=f(u,v);K.rod([p[0],F+.885,p[1]],[p[0],F+.92,p[1]],.1,C(0xf2f2ee),PLN,7);K.rod([p[0],F+.92,p[1]],[p[0],F+.95,p[1]],.07,c,PLN,6)}
  [['定食・主菜','#8c2f31'],['小鉢・サラダ','#4f7d3a'],['丼','#b8742a'],['カレー','#a5532a'],['麺','#31506f'],['ライス・みそ汁','#5b4636']].forEach(([t,b],i)=>sign(t,f(23+i*4.7,10.92),f(26.6+i*4.7,10.92),F+2.62,F+3.16,{b,f:'#fff'}));
  // 盆と箸、給茶機、レジ
  const tr=(u,v)=>{block(lb(f,u,v,u+1.1,v+.6,F,F+.8,C(0x8d5b38),SLT(.14)),F-.5,F+1);for(let i=0;i<2;i++)lb(f,u+.06+i*.52,v+.08,u+.5+i*.52,v+.5,F+.8,F+1.1,C(0x7a5a40))};tr(21.4,11.6);tr(21.4,12.6);
  for(const u of[30.4,38,45.6]){block(lb(f,u-.95,14.6,u+.95,15.3,F,F+.86,C(0x6f4a33),SLT(.2)),F-.5,F+1.2);lb(f,u-.3,14.7,u+.1,15.05,F+.86,F+1.2,C(0x2b2d30));lb(f,u+.3,14.75,u+.6,15,F+.86,F+1.0,C(0xc8322e));staff.push({p:f(u,13.95),yaw:yawUV(0)});sign('レジ',f(u-.6,14.95),f(u+.6,14.95),F+2.5,F+2.85,{b:'#fff',f:'#8c2f31',back:1})}
  for(const u of[25,32,39,46])staff.push({p:f(u,8.9),yaw:yawUV(0)});
  block(lb(f,52.2,10.1,56.8,10.9,F,F+1,C(0xb8bdbf),MT),F-.5,F+2.3);lb(f,52.2,10,56.8,10.5,F+1.5,F+2.55,C(0x3a3d40));sign('食器返却口',f(52.6,10.94),f(56.4,10.94),F+2.0,F+2.45,{b:'#2f5a46',f:'#fff'});
  for(const v of[13,14,15])block(lb(f,56.2,v,56.95,v+.7,F,F+1.55,C(0xd9dcdd),MT),F-.5,F+2);sign('お茶・水',f(56.15,13),f(56.15,15.7),F+1.65,F+2.0,{b:'#fff',f:'#2c5f7a'});
  // 入口まわり: 店の名前と通路
  sign('川内の杜ダイニング',f(20.9,14.3),f(20.9,20.9),F+2.6,F+3.1,{b:'#f0e6cf',f:'#5a2325'});sign('川内の杜ダイニング ',f(21.1,20.9),f(21.1,14.3),F+2.6,F+3.1,{s:'ごちそうさまでした',b:'#f0e6cf',f:'#5a2325'});lb(f,20.94,13.6,21.06,21.6,F+2.5,ceil,RED);
  // 購買書籍店 (通路の北)
  const sh=(a,b,o)=>glassWall(f(...a),f(...b),F,ceil,o,{h:2.3,x3:1.9,fr:C(0xc4c8ca)});sh([.1,13.6],[21,13.6],[[6,9],[14,16.5]]);sign('川内購買書籍店',f(.6,13.66),f(5.6,13.66),F+2.6,F+3.1,{b:'#1f5a8c',f:'#fff'});for(const[a,b]of[[[20.9,.1],[.1,.1]],[[.1,.1],[.1,13]],[[20.9,13],[20.9,.1]]]){K.wall(f(...a),f(...b),F,F+2.2,C(0xffffff),GOODS(a[0]+b[1]),0,F)}
  for(let i=0;i<5;i++){const u=3+i*3.1;block(lb(f,u,2.2,u+.8,9.6,F,F+1.55,C(0xffffff),GOODS(i+3)),F-.5,F+1.6);lb(f,u-.02,2.18,u+.82,9.62,F+1.55,F+1.6,C(0xe6e6e2))}block(lb(f,10,11,13,11.8,F,F+.95,C(0xe9e7e0)),F-.5,F+1);lb(f,11,11.1,11.5,11.5,F+.95,F+1.25,C(0x2b2d30));staff.push({p:f(11.4,10.4),yaw:yawUV(0)});
  // 談話室 (通路の南): 木の床、低い椅子、旅行の窓口と掲示板、バスの時刻の画面
  K.cap([f(-10.2,24.3),f(0,24.3),f(0,21.8),f(20.9,21.8),f(20.9,37.7),f(-10.2,37.7)],F+.008,C(0xb08a5e),SLT(.12));const sf=[0x8f3b3a,0x5f7a3c,0x3c5a72,0xb0803a];for(let i=0;i<7;i++)for(let j=0;j<2;j++){const u=-7.5+i*3.6,v=28.6+j*4.6;if(u>-1||v>25){const q=f(u,v);K.rod([q[0],F,q[1]],[q[0],F+.44,q[1]],.05,C(0x8b8f91),MT,5);K.rod([q[0],F+.44,q[1]],[q[0],F+.48,q[1]],.45,C(0x9a6c42),PLN,14);for(const[a,b,w]of[[-1.05,0,1],[1.05,0,-1]]){const c=C(sf[(i+j)%4]);block(lb(f,u+a-.36,v-.4,u+a+.36,v+.4,F+.1,F+.42,c),F-.5,F+.5);lb(f,u+a-.36*w-.06,v-.4,u+a-.36*w+.06,v+.4,F+.1,F+.82,c);seats.push({x:f(u+a,v)[0],z:f(u+a,v)[1],y:F-.04,yaw:yawUV(w>0?Math.PI/2:-Math.PI/2),k:2})}}}
  block(lb(f,12,22.6,19.5,23.3,F,F+1,C(0xe6e3da),SLT(.2)),F-.5,F+1);sign('旅行・住まい紹介',f(19.5,22.5),f(12,22.5),F+2.4,F+2.9,{b:'#e9e4d6',f:'#2d4f3c'});sign('旅行・住まい紹介 ',f(12,22.56),f(19.5,22.56),F+2.4,F+2.9,{b:'#e9e4d6',f:'#2d4f3c'});staff.push({p:f(16,24.1),yaw:yawUV(Math.PI)});
  for(let i=0;i<4;i++){const u=2+i*2.3;lb(f,u,21.9,u+1.6,22.1,F+.2,F+1.7,C(0xffffff),GOODS(8+i));block([f(u,21.8),f(u+1.6,21.8),f(u+1.6,22.2),f(u,22.2)],F-.5,F+1.7)}
  sign('談話室',f(-10.2,24.27),f(-7,24.27),F+2.3,F+2.8,{b:'#f2efe6',f:'#3a2c22',back:1})
 });
 // 机と椅子: 4人がけ148台 = 592席
 furn(()=>{const ct=C(0xeeeae0),cc=C(0x2f3134);let n=0;for(let r=0;r<8&&n<148;r++)for(let b=0;b<5&&n<148;b++){const v=20.6+r*3.0,u0=22.4+b*7.0;if(v>31&&v<32.2)continue;for(let i=0;i<4&&n<148;i++,n++){const p=f(u0+.75+i*1.5,v);table(p[0],p[1],ex,ez,1.46,.74,F,2,ct,cc,{k:1})}block([f(u0,v-.36),f(u0+6,v-.36),f(u0+6,v+.36),f(u0,v+.36)],F-.5,F+.75)}root.userData.seats=n*4})
}

// ── 三日月の棟 ──
const LN=l=>{const c=[0];for(let i=1;i<l.length;i++)c.push(c[i-1]+d2(...l[i],...l[i-1]));return c},LI=LN(IN),LO=LN(OUT),on=(l,c,t)=>{const s=clamp(t)*c.at(-1);let i=1;while(i<c.length-1&&c[i]<s)i++;return L2(l[i-1],l[i],(s-c[i-1])/(c[i]-c[i-1]))};
const Q=(t,s)=>L2(on(IN,LI,t),on(OUT,LO,t),s); // t: 西0→東1, s: 中庭側0→道路側1
const near=(x,z,l)=>{let b=1e9;for(let i=0;i<l.length-1;i++){const a=l[i],c=l[i+1],vx=c[0]-a[0],vz=c[1]-a[1],t=clamp(((x-a[0])*vx+(z-a[1])*vz)/(vx*vx+vz*vz));b=Math.min(b,d2(x,z,a[0]+vx*t,a[1]+vz*t))}return b};
function cres(){const wh=C(0xf1f2ee),wd=WD,R0=F+3.7,R1=F+4.5,tilt=(x,z)=>mix(R0,R1,clamp(near(x,z,IN)/14));
 const sub=(l,n)=>{const r=[];for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],k=Math.max(1,Math.round(d2(...a,...b)/n));for(let j=0;j<k;j++)r.push(L2(a,b,j/k))}r.push(l.at(-1));return r};
 const cut=(a,b,o)=>{glassWall(a,b,F,R0-.45,o,{h:2.5,x3:1.5,fr:wd});K.wall(a,b,F-2.5,F+.01,C(0x9a978e),CON,0,F);panes(a,b,R0-.45,R0-.05,.75,wd);for(const y of[R0-.45,F+2.5]){const q=K.strip(a,b,.1);K.ext(q,y-.05,y+.05,wd,PLN)}};
 for(let i=0;i<OUT.length-1;i++){cut(OUT[i],OUT[i+1],i===8?[[14,17]]:[]);K.wall(OUT[i],OUT[i+1],R0-.05,[tilt(...OUT[i])+.02,tilt(...OUT[i+1])+.02],wh,PLN)}
 for(let i=0;i<IN.length-1;i++)cut(IN[i],IN[i+1],i===0?[[9,11.4]]:i===6?[[10,12.6],[32,34.6]]:i===3?[[2,4.6]]:[]);
 const co=sub(OUT,5),ci=sub(IN,5),ring=[...co,...ci.slice(1,-1).reverse()];const gq=(i,j,o)=>{const p=[Q(i/90,j/6),Q((i+1)/90,j/6),Q((i+1)/90,(j+1)/6),Q(i/90,(j+1)/6)];if(Math.abs(d2(...p[0],...p[2]))<.05)return;o(p)};for(let i=0;i<90;i++)for(let j=0;j<6;j++)gq(i,j,p=>{const V=(q,h)=>[q[0],tilt(...q)+h,q[1]],e=[0,1,2,3].map(()=>({ak:PLN,au:[0,0]}));K.geo().quad(V(p[3],.3),V(p[2],.3),V(p[1],.3),V(p[0],.3),C(0xe9ecec),e);room(()=>K.geo().quad(V(p[0],.0),V(p[1],.0),V(p[2],.0),V(p[3],.0),C(0xefe8d6),e))});plat(ring,(x,z)=>tilt(x,z)+.3);room(()=>{K.cap(CRES,F,C(0xbdb9b0),FL)});plat(CRES,F);
 // 軒
 const edge=l=>{for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],q=K.strip(a,b,2.6);K.cap(q,(x,z)=>tilt(x,z)+.31,C(0xe9ecec),PLN);K.cap(q,(x,z)=>tilt(x,z)+.02,C(0xd9c6a2),PLN,-1);for(const[p,r]of[[q[0],q[3]],[q[1],q[2]],[q[0],q[1]],[q[2],q[3]]])K.wall(p,r,[tilt(...p)+.02,tilt(...r)+.02],[tilt(...p)+.31,tilt(...r)+.31],C(0xcfd3d2),PLN)}};edge(OUT);edge(IN);
 // 木の梁: 棟を横切って並び、軒まで出る
 for(let i=2;i<=124;i++){const t=i/126,a=Q(t,0),b=Q(t,1),L=d2(...a,...b);if(L<2)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,p=[a[0]-dx*1.1,a[1]-dz*1.1],q=[b[0]+dx*1.1,b[1]+dz*1.1],s=K.strip(p,q,.07);for(const k of[0,1]){const[g,h]=k?[s[0],s[3]]:[s[1],s[2]];}room(()=>{const y=(x,z)=>tilt(x,z);for(let j=0;j<4;j++){const g=s[j],h=s[(j+1)%4];K.wall(g,h,[y(...g)-.3,y(...h)-.3],[y(...g),y(...h)],C(0xe6d6b4),PLN)}K.cap(s,(x,z)=>y(x,z)-.3,C(0xdcc9a2),PLN,-1)})}
 // 天窓の黒い箱
 const sky=sub(IN.slice(2),8.2);for(let i=0;i<sky.length-1;i++){const a=sky[i],b=sky[i+1],L=d2(...a,...b),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,nx=-dz,nz=dx,q=(s,o)=>[a[0]+dx*s+nx*o,a[1]+dz*s+nz*o];const g=[q(1,2.8),q(L-1,2.8),q(L-1,4.2),q(1,4.2)];K.cap(g,(x,z)=>tilt(x,z)+1.0,C(0x4a5154),SID);for(let j=0;j<4;j++){const p=g[j],r=g[(j+1)%4];K.wall(p,r,[tilt(...p),tilt(...r)],[tilt(...p)+1,tilt(...r)+1],C(0x45494c),SID)}}
 for(const l of[sub(OUT,3),sub(IN,3)])for(let i=1;i<l.length-1;i++){const p=l[i];K.rod([p[0],F,p[1]],[p[0],tilt(...p),p[1]],.085,wd,PLN,4)}
 // 中庭側の木のデッキ
 for(let i=1;i<IN.length-1;i++){const a=IN[i],b=IN[i+1],L=d2(...a,...b),nx=(b[1]-a[1])/L,nz=-(b[0]-a[0])/L,w=2.3,p=[a,b,[b[0]+nx*w,b[1]+nz*w],[a[0]+nx*w,a[1]+nz*w]];if(K.inside(MAIN,...L2(p[2],p[3],.5)))continue;K.ext(p,F-.9,F-.015,C(0x8d7d6b),PLN,{roof:SLT(.14),rc:C(0x8d7d6b)});plat(p,F-.015)}
 // 屋台のような色分けの箱。上は黒い水玉の帯
 const box=(t0,t1,s0,s1,c,name,open)=>{const p=[Q(t0,s0),Q(t1,s0),Q(t1,s1),Q(t0,s1)],hh=F+2.5,cc=C(c);block(p,F-.5,F+3.4);for(let j=0;j<4;j++){const a=p[j],b=p[(j+1)%4],L=d2(...a,...b),o=open&&j===2?1:0;
   const top=(x)=>[tilt(...a)-.02,tilt(...b)-.02];if(o){const u=L2(a,b,.12),v=L2(a,b,.88);K.wall(b,a,F,F+.95,cc,PLN);K.wall(b,v,F+.95,hh,cc,PLN);K.wall(u,a,F+.95,hh,cc,PLN);K.wall(v,u,F+2.1,hh,cc,PLN);const i0=L2(v,Q(t0,s0),.35),i1=L2(u,Q(t1,s0),.35);K.wall(i0,i1,F+.95,F+2.1,C(0xffffff),GOODS(t0*40),0,F);const q=K.strip(u,v,.7);K.cap(q,F+.96,C(0xd8dcdd),MT);K.ext(q,F+.9,F+.96,C(0xd8dcdd),MT);
    sign(name,v,u,F+2.14,F+2.46,{b:'#'+((c>>1)&0x7f7f7f).toString(16).padStart(6,'0'),f:'#fff'})}else{K.wall(b,a,F,hh,cc,PLN)}
   const n=Math.max(1,Math.round(L/2.4));for(let k=0;k<n;k++)at.quad(L2(b,a,k/n),L2(b,a,(k+1)/n),hh,Math.min(tilt(...a),tilt(...b))-.28,at.add('dots',240,90,(g,w,h)=>{g.fillStyle='#33363a';g.fillRect(0,0,w,h);g.fillStyle='#c9cdd0';for(let y=0;y<5;y++)for(let x=0;x<13;x++){g.beginPath();g.arc(x*20+(y%2)*10,y*20+8,4+2.4*((x*7+y*3)%3)/2,0,7);g.fill()}}),.5,.55)}};
 room(()=>{box(.285,.375,.3,.62,0x8a5868,'丼・カレー',1);box(.395,.475,.3,.62,0x7f9ba6,'麺',1);box(.495,.575,.3,.62,0xb89b62,'おばんざい',1);box(.595,.665,.3,.62,0xa9b58a,'下膳',1);box(.685,.765,.3,.62,0xc08a68,'洗浄室',0);
  sign('キッチンテラス クルール',Q(.283,.62),Q(.283,.3),F+2.55,F+3.0,{b:'#33363a',f:'#fff',back:1});
  for(const t of[.33,.435,.535])staff.push({p:Q(t,.52),yaw:(([a,b],[c,d])=>Math.atan2(c-a,d-b))(Q(t,.4),Q(t,.8)),inb:1});
  // カフェとの仕切り
  const a=Q(.245,0),b=Q(.245,.5);K.wall(a,b,F,F+2.3,C(0xc2a763),PLN);K.line([a,b],F-1,F+3);
  const cf=[];for(let i=0;i<=12;i++)cf.push(Q(.02+i*.0187,.98));for(let i=12;i>=0;i--)cf.push(Q(.02+i*.0187,.02));K.cap(cf,F+.008,C(0x7a4a34),SLT(.14));
  // カフェのカウンター
  const p=[Q(.205,.1),Q(.235,.1),Q(.235,.42),Q(.205,.42)];K.ext(p,F,F+1.05,C(0x8a5a34),SLT(.16),{roof:PLN,rc:C(0x3a2e28)});block(p,F-.5,F+1.2);K.wall(Q(.242,.06),Q(.242,.46),F+1.0,F+2.1,C(0xffffff),GOODS(6),0,F);sign('カフェ',Q(.204,.42),Q(.204,.1),F+2.15,F+2.5,{b:'#2b2622',f:'#f2e6cf',back:1});staff.push({p:Q(.239,.25),yaw:Math.atan2(Q(.2,.25)[0]-Q(.24,.25)[0],Q(.2,.25)[1]-Q(.24,.25)[1]),inb:1});
  // 灯り
  for(let i=6;i<122;i+=5)for(const s of[.14,.72,.9]){const p=Q(i/126,s);if(d2(...Q(i/126,0),...Q(i/126,1))<4)continue;K.cap([...Array(10)].map((_,k)=>[p[0]+.17*Math.cos(k*.6283),p[1]+.17*Math.sin(k*.6283)]),tilt(...p)-.31,C(0xfff3dc),LITE(1.6),-1)}});
 furn(()=>{const wt=C(0xf2f1ec),wc=C(0xf1f0ec);let n=0;
  for(let t=.29;t<.93;t+=.0255){const a=Q(t,.7),b=Q(t,.95),L=d2(...a,...b);if(L<2.2)continue;const dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,k=Math.floor(L/1.45);for(let i=0;i<k;i++){const p=[a[0]+dx*(i+.5)*1.45,a[1]+dz*(i+.5)*1.45];table(...p,dx,dz,1.42,.7,F,2,wt,wc,{k:3});n+=4}block(K.strip(a,[a[0]+dx*k*1.45,a[1]+dz*k*1.45],.7),F-.5,F+.75)}
  // 中庭を眺めるカウンター席
  const cs=(t0,t1,s,back)=>{let L=0,pv=Q(t0,s);for(let t=t0+.008;t<=t1;t+=.008){const q=Q(t,s),l=d2(...pv,...q),dx=(q[0]-pv[0])/l,dz=(q[1]-pv[1])/l,st=K.strip(pv,q,.42);K.ext(st,F+.94,F+.98,C(0xe3cfa6),PLN,{roof:PLN,rc:C(0xe3cfa6)});K.line([pv,q],F-.5,F+1);L+=l;if(L>.68){L=0;const sg=back?1:-1,nx=-dz*-sg,nz=dx*-sg,c=[q[0]+nx*-.45*1,q[1]+nz*-.45*1];chair(c[0],c[1],dx*sg,dz*sg,F+.22,wc);n++}pv=q}};cs(.335,.535,.055,1);cs(.582,.755,.055,1);cs(.797,.87,.055,1);
  // カフェの席 約60
  const cf=[C(0x8ea042),C(0x2d2f31),C(0x9a3a3c)];let j=0;for(let t=.05;t<.2;t+=.026)for(const s of[.2,.42,.64,.84]){const p=Q(t,s),q=Q(t+.01,s),l=d2(...p,...q);if(d2(...Q(t,0),...Q(t,1))*.2<2.1)continue;table(...p,(q[0]-p[0])/l,(q[1]-p[1])/l,.8,.72,F,1,C(0x5a4032),cf[j++%3],{k:4});n+=2}
  root.userData.cres=n});
 {// 中庭の屋外席 76
  let m=0;const gt=gnd;for(let i=0;i<60&&m<76;i++){const u=-6+(i%12)*2.9,v=40.2+(i/12|0)*2.7,p=f(u,v);if(K.inside(MAIN,...p)||K.inside(CRES,...p)||near(...p,CRES)<2.9||near(...p,MAIN)<1.6)continue;const y=gt(...p);table(...p,ex,ez,1.2,.75,y,2,C(0xe9ebea),C(0xc3c8ca),{k:5});m+=4}root.userData.out=m}
}
// ── 西のテント屋根: 白い膜を4本の柱で張る。壁はない
function tent(){const wh=C(0xf3f2ec),c=TENT.reduce((s,q)=>[s[0]+q[0]/4,s[1]+q[1]/4],[0,0]),n=10,hh=[6.9,4.0,6.6,4.1],P=(i,j)=>{const u=i/n,v=j/n,e=.09*Math.sin(Math.PI*v),g=.09*Math.sin(Math.PI*u),a=L2(TENT[0],TENT[1],mix(e,1-e,u)),b=L2(TENT[3],TENT[2],mix(e,1-e,u)),p=L2(a,b,mix(g,1-g,v)),y=mix(mix(hh[0],hh[1],u),mix(hh[3],hh[2],u),v)+.5*Math.sin(Math.PI*u)*Math.sin(Math.PI*v);return[p[0],F+y,p[1]]};
 for(let i=0;i<n;i++)for(let j=0;j<n;j++){const a=P(i,j),b=P(i+1,j),d=P(i+1,j+1),e=P(i,j+1);K.geo().quad(e,d,b,a,wh,[0,1,2,3].map(()=>({ak:PLN,au:[0,0]})));room(()=>K.geo().quad(...[a,b,d,e].map(q=>[q[0],q[1]-.12,q[2]]),C(0xefece2),[0,1,2,3].map(()=>({ak:[-1,1,.8,0],au:[0,0]}))))}
 for(const[i,j]of[[0,0],[n,0],[n,n],[0,n]]){const q=P(i,j),o=[mix(q[0],c[0],.06),mix(q[2],c[1],.06)],g=gnd(...o);K.rod([o[0],g-.3,o[1]],[q[0],q[1]+.25,q[2]],.13,C(0xd9dcdc),MT,10);K.post(o[0],o[1],.16,g-1,g+5)}
 for(let k=1;k<4;k++)for(let i=0;i<n;i++)for(const s of[0,1]){const a=s?P(i,k*2.5):P(k*2.5,i),b=s?P(i+1,k*2.5):P(k*2.5,i+1);K.rod([a[0],a[1]-.08,a[2]],[b[0],b[1]-.08,b[2]],.05,C(0xc9cdcd),MT,5)}
 // 自販機
 [0xc92a20,0xe9e9e6,0x1f57a8].forEach((k,i)=>{const u=-2.1,v=2.6+i*1.25,g=gnd(...f(u,v)),p=lb(f,u-.75,v,u,v+1.1,g-.3,g+1.85,C(k));block(p,g-1,g+1.9);K.wall(f(u-.77,v+.1),f(u-.77,v+1),g+.8,g+1.7,C(0xffffff),GOODS(4),0,g);K.wall(f(u-.77,v+1),f(u-.77,v+.1),g+.8,g+1.7,C(0xffffff),GOODS(4),0,g)});
 const g=gnd(...f(-1.3,18));sign('川内厚生会館',f(-1.28,15.2),f(-1.28,21.1),F+3.5,F+4.15,{b:'#8f9496',f:'#fff',back:1})
}
// 川内萩ホールの正面 (南側)。位置は航空写真の玄関階段に合わせ、柱割りは推定
function hagi(blds){const w=blds.find(b=>b.i===27658);if(w){w.wt=3;w.uni=1;w.wc=C(0xd6d8d6)}
 const a=[-2111.7,212.8],L=d2(-2111.7,212.8,-2071,199.6),dx=40.7/L,dz=-13.2/L,q=(u,v)=>[a[0]+dx*u-dz*v,a[1]+dz*u+dx*v],g=Math.max(gnd(...q(8,1)),gnd(...q(L-8,1)),gnd(...q(L/2,3))),y=g+1.2,cs=C(0xc9c3b6),wh=C(0xdedad0);
 const P=(u0,v0,u1,v1)=>[q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1)];
 K.wall(q(2,.12),q(L-2,.12),y,y+10.4,C(0xffffff),GLZ(3.4,3.4),0,y);K.ext(P(-.8,-.5,L+.8,4.6),y+10.4,y+11.6,wh,CON,{roof:PLN,rc:C(0xc9cccb)});K.cap(P(-.8,-.5,L+.8,4.6),y+10.4,wh,PLN,-1);
 for(let i=0;i<=9;i++){const u=.8+i*(L-1.6)/9,p=P(u-.32,3.5,u+.32,4.14);K.ext(p,g-1,y+10.4,cs,CON);K.solid(p,g-1,y+10)}
 const st=P(6,-.2,L-6,4.9);K.ext(st,g-1.5,y,C(0xaaa59a),STN,{roof:STN,rc:C(0xb5b0a5)});plat(st,y);for(let i=0;i<7;i++){const s=P(6,4.9+i*.36,L-6,5.3+i*.36);K.ext(s,g-1.5,y-(i+1)*.17,C(0xaaa59a),STN,{roof:STN,rc:C(0xb5b0a5)});plat(s,y-(i+1)*.17)}
 K.ext(P(L/2-7,.1,L/2+7,7.4),y+3.3,y+3.65,C(0x4a4744),PLN,{roof:PLN,rc:C(0x6a6764)});for(const u of[L/2-6.4,L/2+6.4]){const p=q(u,7);K.rod([p[0],g-.5,p[1]],[p[0],y+3.3,p[1]],.14,C(0x8f8f8c),MT,8)}
 sign('川内萩ホール',q(L/2-4,7.43),q(L/2+4,7.43),y+3.68,y+4.5,{b:'#4a4744',f:'#f4efe2'});glow.push([...q(L/2,8),12,.5])}
// 校舎の端の壁に付く大きな文字 (講義棟 A B C、機械系 M1 M2)
const LET={13964:'A',13966:'B',13963:'C',47367:'M1',47368:'M2'};
function letters(blds){for(const b of blds){const t=LET[b.i];if(!t)continue;const E=b.p.map((a,i)=>[a,b.p[(i+1)%b.p.length]]).map(([a,q])=>[a,q,d2(...a,...q)]).filter(e=>e[2]>6&&e[2]<34).sort((a,c)=>a[2]-c[2]);const s=Math.sign(b.p.reduce((v,a,i)=>{const q=b.p[(i+1)%b.p.length];return v+a[0]*q[1]-q[0]*a[1]},0));
 for(const[a,q,L]of E.slice(0,4)){const nx=(q[1]-a[1])/L*s,nz=-(q[0]-a[0])/L*s,w=t.length*1.5,c=L2(a,q,1-(w*.5+.9)/L),h=w/2,ux=-nz,uz=nx,P=k=>[c[0]+ux*k+nx*.07,c[1]+uz*k+nz*.07],y=b.g+b.h-2.9;at.quad(P(-h),P(h),y,y+1.9,at.add('L'+t,150*t.length,190,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle='#4a4d50';g.font='900 170px '+'sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,W/2,H/2)}),.5,.05)}}}
export function build(o){const gh=gnd=o.gh;let hi=-1e9;for(const q of[...MAIN,...CRES])hi=Math.max(hi,gh(...q));for(let u=0;u<57;u+=5)for(let v=0;v<47;v+=5)hi=Math.max(hi,gh(...f(u,v)));F=hi+.12;
 for(const b of o.blds)if(IDS.includes(b.i)){K.SKIP.add(b.i);b.y1=b.y0;b.open=1}
 at=new Atlas(2048,2048);const nw=()=>new Geo({ak:4,au:2}),B=nw();RM=nw();FU=nw();G=new Geo;const old=K.swap(B,G);root=new T.Group;inn=new T.Group;main();cres();tent();letters(o.blds);hagi(o.blds);K.swap(...old);
 const ms=(g,m,cast)=>{const q=new T.Mesh(g.make(),m);q.castShadow=!!cast;q.receiveShadow=true;return q},p=new T.Mesh(G.make(),M.glassPane);p.renderOrder=3;root.add(ms(B,M.arch,1),ms(RM,M.archRoom),p,at.mesh());inn.add(ms(FU,M.archRoom));root.add(inn);o.group.add(root);G=RM=FU=null;
 clear.push([-2093,212,9],[-2088,223,9],[-2083,214,7],[-2103,218,7]);
 for(let u=-20;u<58;u+=6)for(let v=3;v<80;v+=6){const q=f(u,v);if([MAIN,TENT,CRES].some(p=>K.inside(p,...q)))clear.push([...q,5.2])}
 for(const[u,v]of[[24,30],[40,30],[52,30],[8,17]])glow.push([...f(u,v),11,.5])}
// 席につく学生と店員。昼どきにいちばん混む。当たり判定のない見た目だけの人
let CR=[],ct=-1,cp=[0,0];const occ=h=>h<8||h>19.5?0:h<11?.10:h<11.7?.3:h<13.3?.5:h<14.5?.3:h<17?.12:h<19?.3:.12;
const YG=new Set(['f1','f2','f3','f6','m2','m3','m4','m5']),young=L=>{let l=L.civ();for(let i=0;i<30&&!YG.has(l.m);i++)l=L.civ();return{...l,umb:0,bag:0}};
export function crowd(c,h,t,LOOK){if(!root||!c||Math.hypot(c.x+2200,c.z-35)>95)return[];if(Math.abs(t-ct)<.6&&Math.hypot(c.x-cp[0],c.z-cp[1])<5)return CR;ct=t;cp=[c.x,c.z];const o=occ(h),L=[];const mk=(q,i,sit)=>q.p_||(q.p_={x:q.x??q.p[0],z:q.z??q.p[1],y:q.y??F,yaw:q.yaw,look:young(LOOK),sit,ph:i*1.7,age:i*.37,spd:0,vx:0,vz:0,weapon:'fist',hp:50,st:'story',kind:'story',id:-1-i});
 seats.forEach((q,i)=>{const e=(Math.sin(i*127.1+q.k)*43758.5)%1;if(Math.abs(e)<o*(q.k===5?.4:1))L.push([Math.hypot(q.x-c.x,q.z-c.z),q,i])});L.sort((a,b)=>a[0]-b[0]);CR=L.slice(0,96).map(([,q,i])=>mk(q,i,q.k===2?1:'eat'));if(o)staff.forEach((q,i)=>CR.push(mk(q,i+2000,0)));return CR}
export const open=h=>h>=8&&h<19.5;
export const shops=()=>[['川内の杜ダイニング',f(38,16.4)],['キッチンテラス クルール',Q(.435,.69)],['川内購買書籍店',f(11.5,12.7)]].map(([n,[x,z]])=>({n,x,z,y0:F+.5}));
export const at_=f,cres_=Q;
export const indoor=c=>!!c&&c.y>F-1&&c.y<F+4.6&&c.x>-2260&&c.x<-2140&&c.z>-15&&c.z<85&&[MAIN,CRES].some(p=>K.inside(p,c.x,c.z));
export const info=()=>({F,...root?.userData,seats:seats.length,staff:staff.length});
export function tick(c){if(!root||!c)return;const d=Math.hypot(c.x+2200,c.z-35);root.visible=d<1100;inn.visible=d<190}
