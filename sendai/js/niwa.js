// 住宅地の細部: 玄関・ひさし・基礎・雨どい・ベランダ・室外機・ガスボンベ、道ぞいの塀と生け垣と門柱、庭の低木。
// 家の位置と外形は地図どおり。玄関や塀はどの家も家の番号から決まる創作
import {Geo,mix,rng,hex} from './util.js';
import * as C from './city.js';
const E={em:0},d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
const DOOR=[0x4a2f22,0x2f3336,0x6b4a34,0x39443f,0x7a7d7c,0x5a2e2a].map(v=>hex(v)),ALU=hex(0x8e9294),BRZ=hex(0x4a4440),CON=hex(0x9a978f),BLK=hex(0xaaa79e),WHT=hex(0xd9d6ce),GRN=[0x35502a,0x43602f,0x2c4528,0x54642f].map(v=>hex(v));
export const isHouse=b=>(b.t===0||b.t===7)&&!b.fr1&&b.h<13&&b.area>32&&b.area<420;
// 葉のかたまり: 葉の絵を貼った板を、だ円の表面に散らす
function bush(lg,x,y,z,rx,ry,rz,c,R,ya=0,sz=.24){const n=Math.max(7,Math.round((rx*ry+rz*ry+rx*rz)*62)),C=Math.cos(ya),S=Math.sin(ya);for(let i=0;i<n;i++){const v=1-1.85*(i+R())/n,h=Math.sqrt(Math.max(0,1-v*v)),a=i*2.4+R(),p=.86+R()*.2,lx=Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.6*h**.5*rx*p,lz=Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.6*h**.5*rz*p,X=x+lx*C+lz*S,Z=z-lx*S+lz*C,Y=y+v*ry*p,b=R()*6.28,t=(R()-.5)*2,u=[Math.cos(b),0,-Math.sin(b)],w=[Math.sin(b)*Math.sin(t),Math.cos(t),Math.cos(b)*Math.sin(t)],k=(.62+.38*(v+1)/2)*(.85+R()*.3),q=c.map(o=>o*k),nx=(X-x)/rx,ny=v+.5,nz=(Z-z)/rz,l=Math.hypot(nx,ny,nz)||1,s=sz*(.8+R()*.5);lg.q(...[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>lg.v(X+(u[0]*i+w[0]*j)*s,Y+(u[1]*i+w[1]*j)*s,Z+(u[2]*i+w[2]*j)*s,nx/l,ny/l,nz/l,q,{em:0,lu:[(i+1)/2,(j+1)/2]})))}}
const bad=(x,z,b)=>{const q=C.inBuilding(x,z);return q&&q!==b};
// 家の正面: 道にいちばん近くて長い壁
export function front(b){if(b.fr!==undefined)return b.fr;let best=null;const n=b.p.length;for(let i=0;i<n;i++){const a=b.p[i],q=b.p[(i+1)%n],l=d2(...a,...q);if(l<3)continue;const nx=(q[1]-a[1])/l,nz=-(q[0]-a[0])/l,x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,e=C.nearEdge(x+nx*3,z+nz*3,26,e=>e.c<8&&!e.br);if(!e)continue;const D=d2(e.x,e.z,x,z)-e.e.w/2,dot=((e.x-x)*nx+(e.z-z)*nz)/(d2(e.x,e.z,x,z)||1);if(dot<.35)continue;const s=D-Math.min(l,8)*.45-dot*3;if(!best||s<best.s)best={s,a,q,l,nx,nz,x,z,D}}return b.fr=best}
export function house(b,g,far){const R=rng(b.i*17+5),f=front(b),n=b.p.length,fl=Math.max(1,Math.min(3,Math.round((b.h-1.2)/2.9))),y=b.g,old=b.sd>.62;
 // 基礎と雨どい
 for(let i=0;i<n;i++){const a=b.p[i],q=b.p[(i+1)%n],l=d2(...a,...q);if(l<.8)continue;const tx=(q[0]-a[0])/l,tz=(q[1]-a[1])/l,nx=tz,nz=-tx,yaw=Math.atan2(nx,nz),m=[(a[0]+q[0])/2,(a[1]+q[1])/2];g.box(m[0]+nx*.02,(b.y0+y+.42)/2,m[1]+nz*.02,l+.06,y+.42-b.y0,.07,CON,E,yaw);
  if(l>3.5&&i%2===0)g.rod([a[0]+nx*.07+tx*.12,y+.1,a[1]+nz*.07+tz*.12],[a[0]+nx*.07+tx*.12,y+fl*2.75,a[1]+nz*.07+tz*.12],.035,.035,5,old?BRZ:WHT,E);
  // 裏と横の室外機・給湯器
  if(f&&a!==f.a&&l>3&&R()<.6){const s=mix(.8,l-.8,R()),x=a[0]+tx*s+nx*.42,z=a[1]+tz*s+nz*.42;if(!bad(x,z,b)&&C.surf(x,z)>2){const w=C.gh(x,z);g.box(x,w+.36,z,.8,.56,.3,WHT,E,yaw);g.rod([x+nx*.152-tx*.12,w+.36,z+nz*.152-tz*.12],[x+nx*.165-tx*.12,w+.36,z+nz*.165-tz*.12],.2,.2,12,hex(0x55585a),E,1);g.box(x,w+.04,z,.7,.08,.25,BLK,E,yaw)}
   if(old&&R()<.6){const s2=mix(.6,l-.6,R()),X=a[0]+tx*s2+nx*.3,Z=a[1]+tz*s2+nz*.3;if(!bad(X,Z,b)){const w=C.gh(X,Z);for(const o of[-.2,.2])g.rod([X+tx*o,w,Z+tz*o],[X+tx*o,w+1.15,Z+tz*o],.17,.15,9,hex(0xa9adab),E,1)}}}}
 if(!f)return;const{a,l,nx,nz}=f,tx=-nz*-1,tz=-nx,ux=(f.q[0]-a[0])/l,uz=(f.q[1]-a[1])/l,yaw=Math.atan2(nx,nz),s=l*(b.sd*7%1<.5?.24:.76),px=a[0]+ux*s,pz=a[1]+uz*s,P=(o,h,t)=>[px+ux*t+nx*o,h,pz+uz*t+nz*o],bx=(o,h,t,w,H,d,c,e=E)=>{const p=P(o,h,t);g.box(...p,w,H,d,c,e,yaw)},dc=DOOR[b.i%DOOR.length],fy=y+.35,gy=C.gh(px+nx*1.2,pz+nz*1.2);
 // 玄関: たたき、枠、扉、明かり取り、ひさし、表札、灯り
 bx(.65,(gy-.3+fy)/2,0,2.1,fy-gy+.3,1.3,CON);if(fy-gy>.22)bx(1.5,(gy-.3+(fy+gy)/2)/2,0,1.7,(fy-gy)/2+.3,.42,CON);bx(.04,fy+1.12,0,1.5,2.24,.1,old?BRZ:ALU);if(old){for(const o of[-.34,.34])bx(.08+(o>0?.03:0),fy+1.05,o,.68,2.02,.04,hex(0x6f5a44));for(let k=0;k<8;k++)bx(.125,fy+1.25,-.62+k*.177,.03,1.4,.02,hex(0x3a2c22));bx(.105,fy+1.3,0,1.3,1.3,.015,[.62,.68,.66],{em:.03})}else{bx(.09,fy+1.05,-.2,.9,2.05,.05,dc);bx(.09,fy+1.05,.48,.3,1.95,.03,[.18,.22,.24]);bx(.13,fy+1.05,.16,.035,.7,.05,[.75,.75,.74])}
 const hd=old?1.35:1.1;bx(hd/2,fy+2.46,0,2.3,.12,hd,old?BRZ:WHT);if(old)for(const o of[-.95,.95])g.rod(P(hd-.12,fy,o),P(hd-.12,fy+2.42,o),.055,.055,6,hex(0x7b5f45),E);bx(.12,fy+1.95,.95,.14,.22,.14,[1,.85,.6],{em:.75});bx(.06,fy+1.35,.95,.24,.12,.03,hex(0xd8d2c4));
 // 二階のベランダ
 const rest=l-2.6,bw=Math.min(4.2,rest),t0=s<l/2?bw/2+1.45:-bw/2-1.45;if(fl>=2&&bw>2.2&&b.sd*13%1<.72){const Y=y+2.95,o=.95,wc=old?ALU:WHT;bx(o/2,Y,t0,bw,.14,o,CON);for(const k of[-bw/2,bw/2]){bx(o/2,Y+.55,t0+k,.06,1,o,wc)}if(old){bx(o,Y+1.05,t0,bw,.06,.06,ALU);const N=Math.round(bw/.16);for(let k=0;k<=N;k++)bx(o,Y+.55,t0-bw/2+bw*k/N,.025,1,.025,ALU)}else{bx(o,Y+.52,t0,bw,.98,.07,wc);bx(o,Y+1.1,t0,bw,.05,.1,ALU)}bx(o-.3,Y+1.7,t0,bw*.85,.035,.035,ALU);if(b.i%3===0)for(let k=0;k<5;k++)bx(o-.3,Y+1.3,t0-bw*.33+k*bw*.16,.42,.72,.03,hex([0xdedbd2,0x7f97b0,0xc9b7a0,0xe8e6e0,0x9c5a52][(b.i+k)%5]))}
 // 一階の掃き出し窓のひさしと濡れ縁
 if(bw>2&&!far){bx(.35,y+2.55,t0,Math.min(3,bw),.09,.7,old?BRZ:WHT);if(old)bx(.4,y+.36,t0,Math.min(2.6,bw),.07,.6,hex(0x7b5f45))}}
// ---------- 駐車 ----------
// 玄関のとなりの1台分。壁と道の間に車が入る家だけ
export function carport(b){if(b.cp!==undefined)return b.cp;b.cp=null;const f=front(b);if(!f||f.D<5||b.sd*41%1>.72)return null;const l=f.l,ux=(f.q[0]-f.a[0])/l,uz=(f.q[1]-f.a[1])/l,k=b.sd*7%1<.5,s=l*(k?.24:.76)+(k?3.1:-3.1),x=f.a[0]+ux*s+f.nx*2.75,z=f.a[1]+uz*s+f.nz*2.75;for(const i of[-1.2,0,1.2])for(const j of[-2.4,0,2.4]){const X=x+ux*i+f.nx*j,Z=z+uz*i+f.nz*j;if(C.inBuilding(X,Z))return null}const e=C.nearEdge(x,z,12,e=>1);if(e&&Math.hypot(e.x-x,e.z-z)<e.e.w/2+2.3)return null;return b.cp={x,z,yaw:Math.atan2(f.nx,f.nz)+(b.sd*97%1<.5?Math.PI:0),h:1}}
const SL=[];
// タイルの中の駐車ます: 駐車場の白線にそろえた所と、家の前
export function slots(t,ps,bs){if(SL[t])return SL[t];const o=[],a=.940,s=.342;for(const q of ps||[])if(q.k===7){const r=q.rs[0];let u0=1e9,u1=-1e9,v0=1e9,v1=-1e9;for(const[x,z]of r){const u=(x*a+z*s)/2.6,v=(z*a-x*s)/9;u0=Math.min(u0,u);u1=Math.max(u1,u);v0=Math.min(v0,v);v1=Math.max(v1,v)}
   for(let i=Math.floor(u0);i<u1;i++)for(let j=Math.ceil(v0);j<=v1;j++){const u=(i+.5)*2.6,v=j*9,x=u*a-v*s,z=u*s+v*a,h=Math.abs(Math.sin(i*12.9898+j*78.233)*43758.5453)%1;if(h>.5||![[-1.1,-2.4],[1.1,-2.4],[1.1,2.4],[-1.1,2.4],[0,0]].every(([m,n])=>{const X=x+m*a-n*s,Z=z+m*s+n*a;return C.inside(r,X,Z)&&!q.rs.slice(1).some(w=>C.inside(w,X,Z))&&!C.inBuilding(X,Z)}))continue;o.push({x,z,yaw:Math.atan2(-s,a)+(h<.25?Math.PI:0),h:0})}}
 for(const b of bs||[])if(isHouse(b)&&!b.open&&b.sd*59%1<.68){const c=carport(b);if(c)o.push(c)}return SL[t]=o}
// ---------- 塀 ----------
const byT=[];
// 道の縁から少し入った所に、うしろに家がある区間だけ塀・生け垣・柵を立てる。玄関の前は門として開ける
export function fences(busy){let N=0;for(const e of C.edges){if(e.br||e.c<5||e.c>6||e.len<14||e.s>1.2)continue;for(const sg of[1,-1]){let run=null;const end=()=>{if(run&&run.p.length>2){const p=run.p,q=p[p.length>>1],t=C.tileOf(q[0],q[1]);if(t>=0){(byT[t]||(byT[t]=[])).push(run);C.fence(p,run.y0-1,run.y1+run.h);N++}}run=null};
   for(let s=e.ra+3.2;s<e.len-e.rb-3.2;s+=1.6){const q=C.along(e,s),o=(e.w/2+.75)*sg,x=q.x+q.dz*o,z=q.z-q.dx*o,ix=q.dz*sg,iz=-q.dx*sg;let b=null;if(!C.inBuilding(x,z)&&!C.inBuilding(x-ix*.3,z-iz*.3)&&!busy(x,z))for(const d of[2,3.5,5.5,8]){b=C.inBuilding(x+ix*d,z+iz*d);if(b)break}
    if(!b||!isHouse(b)||b.sd*29%1<.3){end();continue}const n=C.nearEdge(x,z,9,f=>f!==e&&f.c<9);if(n&&n.d<n.e.w/2+.9){end();continue}
    const f=front(b);if(f){const k=f.l*(b.sd*7%1<.5?.24:.76),gx=f.a[0]+(f.q[0]-f.a[0])/f.l*k,gz=f.a[1]+(f.q[1]-f.a[1])/f.l*k,along=(gx-x)*q.dx+(gz-z)*q.dz,P=carport(b),car=P?(P.x-x)*q.dx+(P.z-z)*q.dz:99;if(Math.abs(along)<1.3||Math.abs(car)<1.9){end();continue}}
    if(run&&run.b!==b)end();const y=C.gh(x,z);if(!run)run={b,p:[],k:b.sd*53%1,h:b.sd*53%1<.38?1.35:b.sd*53%1<.7?1.15:1.05,y0:y,y1:y,ix,iz};run.p.push([x,z]);run.y0=Math.min(run.y0,y);run.y1=Math.max(run.y1,y)}end()}}return N}
export function yards(t,g,lg){for(const r of byT[t]||[]){const R=rng(r.b.i+(r.p[0][0]|0)),n=r.p.length,k=r.k,h=r.h;let top=0;for(let i=0;i<n-1;i++){const a=r.p[i],q=r.p[i+1],l=d2(...a,...q),x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,yaw=Math.atan2(r.ix,r.iz),y=Math.max(C.gh(...a),C.gh(...q)),lo=Math.min(C.gh(...a),C.gh(...q))-.3,yw=Math.atan2(-(q[1]-a[1])/l,(q[0]-a[0])/l);
   const bx=(Y,H,d,c,w=l+.02,ox=0)=>g.box(x+(q[0]-a[0])/l*ox,Y,z+(q[1]-a[1])/l*ox,w,H,d,c,E,yw);
   if(k<.38){// ブロック塀: 目地と透かし、笠木
    bx((lo+y+h)/2,y+h-lo,.12,BLK);for(let j=1;j*.2<h;j++)bx(y+j*.2,.012,.126,hex(0x7f7c74));bx(y+h+.03,.07,.17,CON);if(i%2)bx(y+h*.72,.17,.13,hex(0x5d5b55),.36)}
   else if(k<.7){// 生け垣
    bx((lo+y+.12)/2,y+.12-lo,.16,CON);bx(y+h*.5,h*.8,.3,hex(0x141a10));bush(lg,x,y+h*.55,z,l*.54,h*.52,.3,GRN[r.b.i%4],R,yw,.17)}
   else{// 低いブロックの上にアルミの柵
    bx((lo+y+.4)/2,y+.4-lo,.12,k<.85?BLK:WHT);for(const j of[.5,h])bx(y+j,.04,.04,k<.85?BRZ:ALU);const m=Math.round(l/.13);for(let j=0;j<m;j++)g.box(mix(a[0],q[0],(j+.5)/m),y+(h+.45)/2,mix(a[1],q[1],(j+.5)/m),.02,h-.45,.02,k<.85?BRZ:ALU,E,yw)}}
  // 端の門柱
  if(n>2)for(const q of[r.p[0],r.p[n-1]]){const y=C.gh(...q);g.box(q[0],y+.62,q[1],.3,1.7,.3,k<.7?BLK:WHT,E,Math.atan2(r.ix,r.iz));if(q===r.p[0])g.box(q[0]-r.ix*.16,y+1.15,q[1]-r.iz*.16,.2,.13,.02,hex(0x3a3a38),E,Math.atan2(r.ix,r.iz))}
  // 庭木
  for(let i=1;i<n;i+=2)if(R()<.6){const x=r.p[i][0]+r.ix*(.8+R()*.5),z=r.p[i][1]+r.iz*(.8+R()*.5);if(C.inBuilding(x,z)||C.surf(x,z)<3)continue;const y=C.gh(x,z),s=.35+R()*.4,c=GRN[R()*4|0];bush(lg,x,y+s*.8,z,s,s*.95,s,c,R);if(R()<.35){g.rod([x,y,z],[x+.1,y+1.6,z],.06,.04,5,hex(0x4a3f36),E);bush(lg,x+.1,y+2,z,s*1.1,s*1.2,s*1.1,c,R)}}}}
