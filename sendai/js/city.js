// 仙台の街。地図データを読み、200mごとのタイルを近づいたら組み立てる
import {once,T,clamp,mix,ss,rng,Geo,hex,d2} from './util.js';
import * as M from './mats.js';
import {head,data} from './city-data.js';
import {drawSigns,VS,HS,HN,signOf} from './signs.js';
import * as KD from './kind.js';
import {trees as airTrees,drop as airDrop,wood as airWood,street as airStreet} from './air-data.js';
import * as MI from './mise.js';
import * as OM from './omise.js';
import * as MJ from './moji.js';
import {ST,look} from './mei.js';
import * as KO from './koku.js';
import * as ME from './meisho.js';
import * as NW from './niwa.js';
import * as TH from './tohoku.js';
import * as EK from './eki.js';
import * as AR from './arcade.js';
import * as RL from './real.js';
import * as SD from './sendai.js';
import * as MK from './mikake.js';
import * as SN from './shina.js';
export const walks=SD.walks,taxis=SD.taxis,sdTick=SD.tick,indoor=(x,y,z)=>EK.indoor({x,y:y+1.2,z})||TH.indoor({x,y:y+1.2,z});
export const B={x0:head.b[0],z0:head.b[1],x1:head.b[2],z1:head.b[3]},TS=head.ts,NTX=(B.x1-B.x0)/TS,NTZ=(B.z1-B.z0)/TS;
const GR=head.gr,GX=B.x0-head.pad,GZ=B.z0-head.pad,NX=head.nx,NZ=head.nz;
export const nodes=[],edges=[],blds=[],names=head.rn,signals=[],arcades=[],rails=[],poles=[],spots={vend:[],stop:[],bench:[],post:[]};
export const group=new T.Group;let H,W,A;const polys=[];
const sec=k=>A.subarray(head.sec[k][0],head.sec[k][0]+head.sec[k][1]);
export const LLX=140.878,LLZ=38.2605,at=(lon,lat)=>[(lon-LLX)*111320*Math.cos(LLZ*Math.PI/180),-(lat-LLZ)*111000];

// ---------- 高さ ----------
const tri=(F,x,z)=>{x=clamp((x-GX)/GR,0,NX-1.001);z=clamp((z-GZ)/GR,0,NZ-1.001);const i=x|0,j=z|0,f=x-i,g=z-j,k=j*NX+i,a=F[k],d=F[k+NX+1];return f>=g?a+f*(F[k+1]-a)+g*(d-F[k+1]):a+g*(F[k+NX]-a)+f*(d-F[k+NX])};
export const gh=(x,z)=>tri(H,x,z),wl=(x,z)=>tri(W,x,z);
export const tileOf=(x,z)=>{const i=Math.floor((x-B.x0)/TS),j=Math.floor((z-B.z0)/TS);return i<0||j<0||i>=NTX||j>=NTZ?-1:j*NTX+i};
const chunks=new Map,RS=400;
export const ready=(x,z)=>!!chunks.get(tileOf(x,z))?.ras;
export function surf(x,z){const t=tileOf(x,z),c=chunks.get(t);if(!c||!c.ras)return 9;const i=Math.floor((x-c.x0)/TS*RS),j=Math.floor((z-c.z0)/TS*RS);return c.ras[clamp(j,0,RS-1)*RS+clamp(i,0,RS-1)]}
export const decks=[];
const hAt=(d,s)=>{if(!d.hs)return mix(d.h0,d.h1,s/d.len);const f=clamp(s/d.len)*(d.hs.length-1),i=Math.min(d.hs.length-2,f|0);return mix(d.hs[i],d.hs[i+1],f-i)};
function deckY(x,z){let b=-1e9;for(const d of decks){if(x<d.x0||x>d.x1||z<d.z0||z>d.z1)continue;const n=near(d.p,x,z);if(n.d<d.hw)b=Math.max(b,hAt(d,n.s))}return b}
// y の高さにいるものが立てる床。橋の下にいれば橋は無視する
// 駅前デッキは y を渡したときだけ床になる(渡さなければ道の高さ)
export function floorY(x,z,y){let g=gh(x,z)+(surf(x,z)===1?.14:0);if(y!==undefined){const p=SD.platY(x,z,y);if(p>g-.4&&y>p-1.6)return p}else y=1e9;const d=deckY(x,z);if(d>g-.4&&y>d-1.6)return d;return g}
export const inWater=(x,z,y)=>surf(x,z)===3&&y<wl(x,z)+.2;
// 折れ線の最寄り点。s=始点からの長さ
export function near(p,x,z){let b={d:1e9,s:0,x:0,z:0,i:0},s=0;for(let i=0;i<p.length-1;i++){const a=p[i],c=p[i+1],dx=c[0]-a[0],dz=c[1]-a[1],l=Math.hypot(dx,dz)||1e-6,t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(l*l)),X=a[0]+dx*t,Z=a[1]+dz*t,d=Math.hypot(x-X,z-Z);if(d<b.d)b={d,s:s+t*l,x:X,z:Z,i,dx:dx/l,dz:dz/l};s+=l}return b}
export function along(e,s){const p=e.p,c=e.cum;s=clamp(s,0,e.len);let i=0;while(i<p.length-2&&c[i+1]<s)i++;const l=c[i+1]-c[i]||1e-6,t=(s-c[i])/l,dx=(p[i+1][0]-p[i][0])/l,dz=(p[i+1][1]-p[i][1])/l;return{x:p[i][0]+(p[i+1][0]-p[i][0])*t,z:p[i][1]+(p[i+1][1]-p[i][1])*t,dx,dz}}

// ---------- 当たり判定の格子 ----------
const CS=20,CNX=Math.ceil((B.x1-B.x0)/CS),grid=new Map,eg=new Map;
const cell=(x,z)=>Math.floor((z-B.z0)/CS)*CNX+Math.floor((x-B.x0)/CS);
const addTo=(m,x0,z0,x1,z1,v)=>{for(let x=Math.floor((x0-B.x0)/CS);x<=Math.floor((x1-B.x0)/CS);x++)for(let z=Math.floor((z0-B.z0)/CS);z<=Math.floor((z1-B.z0)/CS);z++){const k=z*CNX+x;const l=m.get(k);l?l.push(v):m.set(k,[v])}};
const EMPTY=[];
// 自分の部屋。この中にいるあいだは、建物の外壁に押し出されない
export const room={p:null,F:0,H:2.5},inRoom=(x,z,y)=>!!room.p&&y>room.F-1&&y<room.F+3&&inside(room.p,x,z);
export const addWall=(l,y0,y1)=>{const xs=l.map(q=>q[0]),zs=l.map(q=>q[1]),s={l,y0,y1};addTo(grid,Math.min(...xs)-.1,Math.min(...zs)-.1,Math.max(...xs)+.1,Math.max(...zs)+.1,s);return s};
export const delWall=s=>{s.y0=s.y1=-9999;const xs=s.l.map(q=>q[0]),zs=s.l.map(q=>q[1]);for(let x=Math.floor((Math.min(...xs)-.1-B.x0)/CS);x<=Math.floor((Math.max(...xs)+.1-B.x0)/CS);x++)for(let z=Math.floor((Math.min(...zs)-.1-B.z0)/CS);z<=Math.floor((Math.max(...zs)+.1-B.z0)/CS);z++){const l=grid.get(z*CNX+x),i=l?l.indexOf(s):-1;if(i>=0)l.splice(i,1)}};
export function solids(x,z,r=0){const s=new Set;for(const a of[x-r,x+r])for(const b of[z-r,z+r])for(const v of grid.get(cell(a,b))||EMPTY)s.add(v);return s}
export const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
export function inBuilding(x,z){for(const s of grid.get(cell(x,z))||EMPTY)if(s.p&&!s.open&&x>=s.x0&&x<=s.x1&&z>=s.z0&&z<=s.z1&&inside(s.p,x,z))return s;return null}
// 半径rの円を壁の外へ押し出す。hit に法線を返す
export function push(o,r,y,h=1.7){let hit=null;const my=inRoom(o.x,o.z,y);for(const s of solids(o.x,o.z,r+.1)){
  if(s.r){if(y>s.y1||y+h<s.y0)continue;const dx=o.x-s.x,dz=o.z-s.z,d=Math.hypot(dx,dz),m=r+s.r;if(d<m&&d>1e-4){o.x+=dx/d*(m-d);o.z+=dz/d*(m-d);hit={nx:dx/d,nz:dz/d,d:m-d,s}}continue}
  if(s.p){if(my)continue;if(o.x<s.x0-r||o.x>s.x1+r||o.z<s.z0-r||o.z>s.z1+r||y>s.y1-.3||y+h<s.y0)continue;const n=s.ring||(s.ring=[...s.p,s.p[0]]),q=near(n,o.x,o.z),ins=inside(s.p,o.x,o.z);if(q.d<r||ins){let nx=(o.x-q.x)/(q.d||1e-4),nz=(o.z-q.z)/(q.d||1e-4);if(ins){nx=-nx;nz=-nz}const m=ins?r+q.d:r-q.d;if(q.d<1e-3){nx=-q.dz;nz=q.dx}o.x+=nx*m;o.z+=nz*m;hit={nx,nz,d:m,s}}continue}
  if(y>s.y1||y+h<s.y0)continue;const q=near(s.l,o.x,o.z);if(q.d<r){const nx=(o.x-q.x)/(q.d||1e-4),nz=(o.z-q.z)/(q.d||1e-4);o.x+=nx*(r-q.d);o.z+=nz*(r-q.d);hit={nx,nz,d:r-q.d,s}}}
 return hit}
// 光線。建物の壁と地面に当たるまでの距離
export function ray(x,y,z,dx,dy,dz,max,ground=true){let best=max,n=null;const my=inRoom(x,z,y-1);const L=Math.hypot(dx,dz);if(L>1e-4){const seen=new Set,st=CS*.45/L;for(let t=0;t<=max+st;t+=st){const T_=Math.min(t,max),k=cell(x+dx*T_,z+dz*T_);if(seen.has(k))continue;seen.add(k);
   for(const s of grid.get(k)||EMPTY){if(s.r){const ox=s.x-x,oz=s.z-z,t0=(ox*dx+oz*dz)/(L*L),mx=ox-dx*t0,mz=oz-dz*t0;if(t0>0&&t0<best&&mx*mx+mz*mz<s.r*s.r){const Y=y+dy*t0;if(Y<s.y1&&Y>s.y0){best=t0;n=[-dx/L,0,-dz/L]}}continue}
    if(my&&s.p)continue;const p=s.p?(s.ring||(s.ring=[...s.p,s.p[0]])):s.l;for(let i=0;i<p.length-1;i++){const ax=p[i][0]-x,az=p[i][1]-z,ex=p[i+1][0]-p[i][0],ez=p[i+1][1]-p[i][1],D=dx*ez-dz*ex;if(Math.abs(D)<1e-9)continue;const q=(ax*ez-az*ex)/D,u=(ax*dz-az*dx)/D;if(q>0&&q<best&&u>=0&&u<=1){const Y=y+dy*q;if(Y<s.y1&&Y>s.y0){best=q;const l=Math.hypot(ex,ez);n=[-ez/l,0,ex/l];if(n[0]*dx+n[2]*dz>0){n[0]*=-1;n[2]*=-1}}}}}
   if(best<t)break}}
 if(ground)for(let t=1;t<best;t+=Math.max(1,t*.04)){const pl=SD.ceilY(x+dx*t,z+dz*t,y);if(pl<1e8&&y+dy*t>pl-1.4){best=t;n=[0,-1,0];break}const g=floorY(x+dx*t,z+dz*t,y+dy*t+1);if(y+dy*t<g){best=t;n=[0,1,0];break}}
 return{t:best,n,hit:!!n}}
export const los=(a,b)=>{const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1;return!ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l-.5,false).hit};

// ---------- 道 ----------
export function nearEdge(x,z,max=60,ok){let b=null,bd=max;const R=Math.ceil(max/CS),cx=Math.floor((x-B.x0)/CS),cz=Math.floor((z-B.z0)/CS),seen=new Set;for(let r=0;r<=R;r++){if(b&&bd<(r-1)*CS)break;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){if(Math.max(Math.abs(i),Math.abs(j))!==r)continue;for(const e of eg.get((cz+j)*CNX+cx+i)||EMPTY){if(seen.has(e))continue;seen.add(e);if(ok&&!ok(e))continue;const n=near(e.p,x,z);if(n.d<bd){bd=n.d;b={e,...n}}}}}return b}
// 経路。[ [x,z],... ]
const tag=(L,e,f)=>{const o=e.ow&&!f?0:laneOff(e,0);return L.map(p=>Object.assign([p[0],p[1]],{o}))};
export function route(ax,az,bx,bz,{oneway=true,max=40000,wide=false}={}){const drv=e=>e.c<8,S=nearEdge(ax,az,220,drv),G=nearEdge(bx,bz,220,drv);if(!S||!G)return null;
 const cost=e=>e.len*(e.c<=2?.8:e.c<=4?.95:e.c<=6?1.35:1.9)*(wide&&e.c>4?3.5:1),hq=[],push_=(f,n)=>{let i=hq.length;hq.push([f,n]);while(i){const p=i-1>>1;if(hq[p][0]<=hq[i][0])break;[hq[p],hq[i]]=[hq[i],hq[p]];i=p}},pop=()=>{const r=hq[0],l=hq.pop();if(hq.length){hq[0]=l;let i=0;for(;;){let c=2*i+1;if(c>=hq.length)break;if(c+1<hq.length&&hq[c+1][0]<hq[c][0])c++;if(hq[c][0]>=hq[i][0])break;[hq[c],hq[i]]=[hq[i],hq[c]];i=c}}return r};
 const g=new Map,from=new Map,h=n=>d2(nodes[n].x,nodes[n].z,bx,bz)*.8,k=S.e.len?cost(S.e)/S.e.len:1,add=(n,c,f)=>{if(c<(g.get(n)??1e9)){g.set(n,c);from.set(n,f);push_(c+h(n),n)}};
 if(S.e===G.e&&(!oneway||!S.e.ow||G.s>=S.s))return tag(cutLine(S.e,S.s,G.s),S.e,G.s>=S.s);
 add(S.e.b,(S.e.len-S.s)*k,null);if(!S.e.ow||!oneway)add(S.e.a,S.s*k,null);let it=0,end=null,bestC=1e9;const kg=cost(G.e)/G.e.len;
 while(hq.length&&it++<max){const[f,n]=pop();if(f>bestC)break;const c=g.get(n);if(f>c+h(n)+1e-6)continue;if(n===G.e.a&&c+G.s*kg<bestC){bestC=c+G.s*kg;end=[n,1]}if(n===G.e.b&&(!G.e.ow||!oneway)&&c+(G.e.len-G.s)*kg<bestC){bestC=c+(G.e.len-G.s)*kg;end=[n,0]}
  for(const e of nodes[n].e){if(e.c>=8)continue;if(e.a===n)add(e.b,c+cost(e),[n,e]);if(e.b===n&&(!e.ow||!oneway))add(e.a,c+cost(e),[n,e])}}
 if(!end)return oneway?route(ax,az,bx,bz,{oneway:false,max,wide}):null;const chain=[];let n=end[0];while(from.get(n)){const[p,e]=from.get(n);chain.unshift([p,e]);n=p}
 let out=tag(cutLine(S.e,S.s,n===S.e.b?S.e.len:0),S.e,n===S.e.b);for(const[p,e]of chain)out=out.concat(tag(e.a===p?e.p.slice(1):[...e.p].reverse().slice(1),e,e.a===p));return out.concat(tag(cutLine(G.e,end[1]?0:G.e.len,G.s).slice(1),G.e,end[1]))}
function cutLine(e,a,b){const r=a>b;if(r)[a,b]=[b,a];const o=[],q=s=>{const p=along(e,s);return[p.x,p.z]};o.push(q(a));for(let i=0;i<e.p.length;i++)if(e.cum[i]>a+.1&&e.cum[i]<b-.1)o.push(e.p[i]);o.push(q(b));return r?o.reverse():o}
export const lanes=e=>{const two=!e.ow,n=e.c>4?1:Math.max(1,Math.floor((two?e.w/2:e.w)/3.05)),w=(two?e.w/2:e.w)/n;return{two,n,w}};
// 車線の中心までの、道の中心線からの左向きの距離 (k=0が左端)
export const laneOff=(e,k)=>{const l=lanes(e);return l.two?(e.c>4?e.w*.23:e.w/2-(k+.5)*l.w):e.w/2-(k+.5)*l.w};

// ---------- 読み込み ----------
export let mapCv,satCv;
let farB;
export async function load(prog){
 await Promise.all([KD.load(),OM.load()]);MJ.init(OM.chars(ST).map((s,i)=>[...new Set(s+MK.EXTRA[i]+SN.CHARS[i])].join('')));const fb=fetch('a/far.bin').then(r=>r.arrayBuffer());
 const bin=Uint8Array.from(atob(data),c=>c.charCodeAt(0));A=new(head.i4?Int32Array:Int16Array)(await new Response(new Blob([bin]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());prog(.12);
 const un=k=>{const s=sec(k),o=new Float32Array(NX*NZ);for(let j=0;j<NZ;j++){let v=0;for(let i=0;i<NX;i++){v+=s[j*NX+i];o[j*NX+i]=v/100}}return o};H=un('H');W=un('W');
 let a=sec('N');for(let i=0;i<a.length;i+=3)nodes.push({x:a[i]/10,z:a[i+1]/10,sg:a[i+2],e:[],i:i/3});
 a=sec('E');for(let i=0;i<a.length;){const e={a:a[i],b:a[i+1],c:a[i+2],ow:!!(a[i+3]&1),br:!!(a[i+3]&2),w:a[i+4]/10,s:a[i+5]/10,n:a[i+6],p:[],i:edges.length},n=a[i+7];i+=8;for(let k=0;k<n;k++,i+=2)e.p.push([a[i]/10,a[i+1]/10]);e.cum=[0];for(let k=1;k<n;k++)e.cum.push(e.cum[k-1]+d2(...e.p[k],...e.p[k-1]));e.len=e.cum[n-1];if(e.len<.2)continue;edges.push(e);nodes[e.a].e.push(e);nodes[e.b].e.push(e);
  for(let s=0;s<=e.len+9;s+=9){const q=along(e,s),k=cell(q.x,q.z),l=eg.get(k);l?l.includes(e)||l.push(e):eg.set(k,[e])}}
 for(const e of edges)for(const k of['a','b']){const n=nodes[e[k]];let r=0;if(n.e.length>2)for(const f of n.e)if(f!==e&&f.c<8)r=Math.max(r,f.w/2);e['r'+k]=Math.min(r?r+.8:0,e.len*.4);e['x'+k]=n.e.length>2&&(n.sg||e.c<=4&&n.e.filter(f=>f.c<=5).length>2)&&e.len>r*2+9&&e.s>.5}
 bridges();prog(.2);
 a=sec('B');for(let i=0,k=0;i<a.length;k++){const n=a[i],t=a[i+1],h=a[i+2]/10;i+=3;if(t===9){i+=n*2;continue}const p=[];let x=0,z=0;for(let j=0;j<n;j++,i+=2){x+=a[i];z+=a[i+1];p.push([x/10,z/10])}
  let ar=0,x0=1e9,z0=1e9,x1=-1e9,z1=-1e9,lo=1e9,hi=-1e9;for(let j=0;j<n;j++){const u=p[j],v=p[(j+1)%n];ar+=u[0]*v[1]-v[0]*u[1];x0=Math.min(x0,u[0]);x1=Math.max(x1,u[0]);z0=Math.min(z0,u[1]);z1=Math.max(z1,u[1]);const g=gh(...u);lo=Math.min(lo,g);hi=Math.max(hi,g)}if(ar<0)p.reverse();
  const b={p,t,h,y0:lo-.4,g:mix(lo,hi,.5),x0,z0,x1,z1,area:Math.abs(ar)/2,cx:(x0+x1)/2,cz:(z0+z1)/2,sd:(k*.61803)%1,i:k,n:head.bn[k]};b.y1=b.g+h;KD.apply(b);blds.push(b);addTo(grid,x0,z0,x1,z1,b);const tl=tileOf(b.cx,b.cz);(tb[tl]||(tb[tl]=[])).push(b)}
 prog(.32);await new Promise(r=>setTimeout(r));
 a=sec('P');for(let i=0;i<a.length;){const t=a[i],k=a[i+1],nr=a[i+2],rs=[];i+=3;for(let r=0;r<nr;r++){const n=a[i++],q=[];let x=0,z=0;for(let j=0;j<n;j++,i+=2){x+=a[i];z+=a[i+1];q.push([x/10,z/10])}rs.push(q)}(polys[t]||(polys[t]=[])).push({k,rs})}
 const pt=k=>{const s=sec('p_'+k),o=[];for(let i=0;i<s.length;i+=2)o.push([s[i]/10,s[i+1]/10]);return o},R=rng(3);
 const jz=edges.filter(e=>names[e.n]==='定禅寺通'),ad=edges.filter(e=>names[e.n]==='青葉通');
 const un_=async s=>new Response(new Blob([Uint8Array.from(atob(s),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer(),aD=new Uint8Array(await un_(airDrop)),aW=new Uint8Array(await un_(airWood)),aS=new Uint8Array(await un_(airStreet));
 for(const[k,ty]of[['tree',0],['wood',2]])for(const[i,[x,z]]of pt(k).entries()){let ty2=ty,pg=0;if(ty===0){pg=jz.some(e=>near(e.p,x,z).d<20)?1:0;if(aD[i]&&!pg&&!ad.some(e=>near(e.p,x,z).d<30))continue}else if(ty===1)ty2=R()<.3?0:1;else ty2=R()<.45?3:2;const o={x,z,ty:ty2,s:pg?mix(1.15,1.45,R()):ty===0?mix(.8,1.15,R()):mix(.75,1.3,R()),a:R()*6.3,v:R(),pg};if(ty===0)o.co=aS[i]===2?[1.45,1.65,.85]:aS[i]===0?[.55,1.05,1.1]:[.85,.88,.95];if(ty===2)o.s*=ty2===3?1.2:1.45;if(ty===2&&ty2===2)o.co=aW[i]===0?[.55,.95,.9]:aW[i]===1?[1,.9,.9]:[1.35,1.4,.9];if(inBuilding(x,z)||decks.some(d=>x>d.x0-4&&x<d.x1+4&&z>d.z0-4&&z<d.z1+4&&near(d.p,x,z).d<d.hw+2.6*o.s))continue;const t=tileOf(x,z);(tt[t]||(tt[t]=[])).push(o);const g=gh(x,z);addTo(grid,x-.3,z-.3,x+.3,z+.3,{x,z,r:ty===2?.22:.28*o.s,y0:g-1,y1:g+4})}
 // 航空写真から読んだ木: 位置・枝の広がり・色づきは実際のもの
 M.U.uAb.value.set(B.x0,B.z0,1/(B.x1-B.x0),1/(B.z1-B.z0));{const u=new Int16Array(await un_(airTrees)),n=u.length/4;for(let i=0;i<n;i++){const x=u[i]/2,z=u[n+i]/2,r=u[2*n+i]/10,k=u[3*n+i],v=R();if(inBuilding(x,z)||decks.some(d=>x>d.x0-4&&x<d.x1+4&&z>d.z0-4&&z<d.z1+4&&near(d.p,x,z).d<d.hw+r*.8))continue;const[ty,w,co]=k===1?[1,2.7,[.68,.78,.85]]:k===2?[0,4.6,[1.5,1.75,.9]]:r<2.5?[4,1.95,[1.1,1.1,1]]:v<.16?[3,2.3,[1,1,1]]:v<.3?[1,3.1,[.85,1.25,1.1]]:r>4.6?[0,4.6,[.42,1.05,1.25]]:[2,3.0,[.62,1.06,1]],s=clamp(r/w,.55,k===2?2.5:ty===3?1.3:1.7),t=tileOf(x,z);(tt[t]||(tt[t]=[])).push({x,z,ty,s,a:R()*6.3,v:R(),pg:0,co});const g=gh(x,z);addTo(grid,x-.3,z-.3,x+.3,z+.3,{x,z,r:ty===4?.16:.26*s,y0:g-1,y1:g+4})}}
 for(const[k,o]of[['A',arcades],['T',rails]]){const s=sec(k);for(let i=0;i<s.length;){const n=s[i++],p=[];for(let j=0;j<n;j++,i+=2)p.push([s[i]/10,s[i+1]/10]);const e={p,cum:[0]};for(let j=1;j<n;j++)e.cum.push(e.cum[j-1]+d2(...p[j],...p[j-1]));e.len=e.cum[n-1];o.push(e)}}
 for(const[k,n]of[['vending_machine','vend'],['bus_stop','stop'],['bench','bench'],['post_box','post']])for(let[x,z]of pt(k)){const e=nearEdge(x,z,30);let yaw=e?Math.atan2(e.x-x,e.z-z):0;if(n==='post')for(const a of arcades){const q=near(a.p,x,z);if(q.d<4.6){const d=q.d||1,ux=(x-q.x)/d,uz=(z-q.z)/d;x=q.x+ux*4.75;z=q.z+uz*4.75;yaw=Math.atan2(-ux,-uz);break}}spots[n].push({x,z,yaw});addT(ts,x,z,{k:n,x,z,yaw});if(n!=='bench'){const g=gh(x,z);addTo(grid,x-.4,z-.4,x+.4,z+.4,{x,z,r:n==='vend'?.5:.22,y0:g-1,y1:g+1.8})}}
 prog(.42);makePoles();makeSignals();prog(.5);await new Promise(r=>setTimeout(r));
 station();maps();prog(.6);await new Promise(r=>setTimeout(r));lightMap();M.U.uSigns.value=drawSigns();prog(.68);farB=await fb;farLand();farB=null;viaducts();landmarks();group.add(sigMesh(),...MJ.meshes());prog(.75)}
const tb=[],tt=[],ts=[],tp=[],addT=(a,x,z,v)=>{const t=tileOf(x,z);if(t>=0)(a[t]||(a[t]=[])).push(v)};
export const JZ=()=>edges.filter(e=>names[e.n]==='定禅寺通');

function bridges(){const mk=(e,h0,h1,real,p=e.p,len=e.len)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]),hw=e.w/2+Math.max(e.s,.3);decks.push({e,p,len,h0,h1,hw,real,x0:Math.min(...xs)-hw,x1:Math.max(...xs)+hw,z0:Math.min(...zs)-hw,z1:Math.max(...zs)+hw})};
 const br=edges.filter(e=>e.br),nh=new Map,adj=n=>nodes[n].e;for(const e of br)for(const n of[e.a,e.b])if(!nh.has(n)){let m=gh(nodes[n].x,nodes[n].z);const e2=e.a===n?along(e,0):along(e,e.len),sg=e.a===n?-1:1;for(const s of[15,30,45])m=Math.max(m,Math.min(m+4,gh(e2.x+e2.dx*s*sg,e2.z+e2.dz*s*sg)));nh.set(n,{h:m+.1,fix:adj(n).some(f=>!f.br)})}
 for(let i=0;i<200;i++)for(const[n,o]of nh)if(!o.fix){let s=0,w=0;for(const e of adj(n)){const k=1/e.len;s+=nh.get(e.a===n?e.b:e.a).h*k;w+=k}o.h=s/w}
 for(const e of br)mk(e,nh.get(e.a).h,nh.get(e.b).h,1);
 // 橋のたもと: つながる道を、橋の高さから地面へなだらかに下ろす
 const val=new Map,q_=[],G7=.075;for(const[n,o]of nh)if(o.h-gh(nodes[n].x,nodes[n].z)>.12){val.set(n,o.h);q_.push(n)}
 while(q_.length){const n=q_.shift(),v=val.get(n);for(const e of adj(n)){if(e.br||e.c>=8)continue;const m=e.a===n?e.b:e.a,w=v-G7*e.len;if(nh.has(m)||w<gh(nodes[m].x,nodes[m].z)+.1||w<=(val.get(m)??-1e9)+.01)continue;val.set(m,w);q_.push(m)}}
 for(const e of edges){if(e.br||e.c>=8)continue;const A=val.get(e.a),B_=val.get(e.b);if(A===undefined&&B_===undefined)continue;const N=Math.max(2,Math.ceil(e.len/6)),hs=[],p=[];let i0=-1,i1=-1;for(let i=0;i<=N;i++){const s=e.len*i/N,q=along(e,s),g=gh(q.x,q.z)+.03,y=Math.max(g,A===undefined?-99:A-G7*s,B_===undefined?-99:B_-G7*(e.len-s));if(y>g+.01){if(i0<0)i0=i;i1=i}hs.push(y);p.push([q.x,q.z])}if(i0<0)continue;i0=Math.max(0,i0-1);i1=Math.min(N,i1+1);const P=p.slice(i0,i1+1);let L=0;for(let i=1;i<P.length;i++)L+=d2(...P[i],...P[i-1]);mk({w:e.w,s:e.s,c:e.c,ow:e.ow},hs[i0],hs[i1],0,P,L);decks.at(-1).hs=hs.slice(i0,i1+1)}
 const V=new T.BufferGeometry;for(const d of decks){const g=new Geo({gm:1}),n=Math.max(2,Math.ceil(d.len/4)),e={p:d.p,len:d.len,cum:[0]};for(let j=1;j<d.p.length;j++)e.cum.push(e.cum[j-1]+d2(...d.p[j],...d.p[j-1]));let pv=null;const rail=[[[]],[[]]],cov=p=>decks.some(o=>o!==d&&p[0]>=o.x0&&p[0]<=o.x1&&p[2]>=o.z0&&p[2]<=o.z1&&near(o.p,p[0],p[2]).d<o.hw-.25);
  for(let i=0;i<=n;i++){const s=d.len*i/n,q=along(e,s),y=hAt(d,s),L=[q.dz,-q.dx],dp=d.real?1.4:Math.max(1.4,y-gh(q.x,q.z)+.6),pt=(o,h)=>[q.x+L[0]*o,y+h,q.z+L[1]*o],w=d.e.w/2,hw=d.hw,R=[pt(hw,.02),pt(w,.02),pt(-w,.02),pt(-hw,.02),pt(-hw,-dp),pt(hw,-dp)],top=[pt(hw,1.05),pt(-hw,1.05)];const cv=[0,0];if(d.real)for(const k of[0,1]){const u=R[k*3];if(cov(u)){cv[k]=1;if(rail[k].at(-1).length)rail[k].push([])}else rail[k].at(-1).push([u[0],u[2]])}
   if(pv){const[P,Q,pc]=pv,c=[1,1,1],K=hex(0x9aa0a0);const k=d.e.s>.5?1:0;g.quad(P[1],R[1],R[0],P[0],c,{gm:k});g.quad(P[2],R[2],R[1],P[1],c,{gm:0});g.quad(P[3],R[3],R[2],P[2],c,{gm:k});g.quad(P[0],R[0],R[5],P[5],c,{gm:9});g.quad(P[4],R[4],R[3],P[3],c,{gm:9});if(d.real)g.quad(P[5],R[5],R[4],P[4],c,{gm:9});
    if(d.real){const f=(a,b,u,v)=>{railG.quad(a,b,u,v,K,{em:0})};for(const[a,b,A_,B_,k]of[[P[0],R[0],Q[0],top[0],0],[P[3],R[3],Q[1],top[1],1]]){if(cv[k]||pc[k])continue;const l=(p,q,t)=>p.map((v,k)=>mix(v,q[k],t));f(l(a,A_,.88),l(b,B_,.88),B_,A_);f(l(a,A_,.45),l(b,B_,.45),l(b,B_,.52),l(a,A_,.52));railG.box((a[0]+b[0])/2,(a[1]+A_[1])/2,(a[2]+b[2])/2,.12,1.05,.12,K,{em:0});railG.box(a[0],(a[1]+A_[1])/2,a[2],.14,1.1,.14,K,{em:0})}}}
   pv=[R,top,cv]}
  if(d.real)for(const l of rail.flat())if(l.length>1){const xs=l.map(q=>q[0]),zs=l.map(q=>q[1]);addTo(grid,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs),{l,y0:Math.min(d.h0,d.h1)-1.5,y1:Math.max(d.h0,d.h1)+1.1})}
  if(d.real&&d.len>40)for(let s=20;s<d.len-10;s+=28){const q=along(e,s),y=mix(d.h0,d.h1,s/d.len),g0=gh(q.x,q.z);if(y-g0>2)railG.box(q.x,(y+g0)/2-1.5,q.z,2,y-g0,d.hw*1.5,hex(0x8d8d88),{em:0},Math.atan2(q.dx,q.dz)+Math.PI/2)}
  const m=new T.Mesh(g.make(),M.ground);m.receiveShadow=m.castShadow=true;m.userData.deck=1;group.add(m)}
 const m=new T.Mesh(railG.make(),M.props);m.castShadow=true;group.add(m)}
const railG=new Geo({em:1});

// 街灯と電柱
const underArc=(x,z,r)=>arcades.some(a=>near(a.p,x,z).d<r);
function makePoles(){const R=rng(11);for(const e of edges){if(e.br||e.c>=7||e.len<16||KO.bare(names[e.n]))continue;const big=e.c<=4,st=big?27:36;let k=0,pv=null;for(let s=Math.min(9,e.len/2);s<e.len-6;s+=st,k++){const q=along(e,s),sg=big?(k&1?1:-1):(e.i&1?1:-1),o=(e.w/2+(big?.55:.15))*sg,x=q.x+q.dz*o,z=q.z-q.dx*o;if(inBuilding(x,z)||s<e.ra+1||s>e.len-e.rb-1||underArc(x,z,9)){pv=null;continue}if(pv&&[.2,.35,.5,.65,.8].some(f=>underArc(mix(pv.x,x,f),mix(pv.z,z,f),7)))pv=null;const n=nearEdge(x,z,12,f=>f!==e&&f.c<8);if(n&&n.d<n.e.w/2+.2){pv=null;continue}
  const p={x,z,y:gh(x,z),yaw:Math.atan2(-q.dz*sg,q.dx*sg),big,lamp:big||k%1===0,nb:pv};addT(tp,x,z,p);poles.push(p);addTo(grid,x-.2,z-.2,x+.2,z+.2,{x,z,r:big?.11:.17,y0:p.y-1,y1:p.y+8});pv=big?null:p}}}
// 信号。まとまり(sg)ごとに、交差する2方向を交互に青にする
export const clusters=new Map;
function makeSignals(){for(const n of nodes)if(n.sg){let c=clusters.get(n.sg);if(!c)clusters.set(n.sg,c={id:n.sg,t:(n.sg*7.3)%40,ax:null,x:0,z:0,k:0});c.x+=n.x;c.z+=n.z;c.k++;for(const e of n.e)if(!c.ax||e.c<c.ax.c)c.ax=e}
 for(const c of clusters.values()){c.x/=c.k;c.z/=c.k;const q=along(c.ax,c.ax.len/2);c.a=Math.atan2(q.dx,q.dz)}
 for(const n of nodes)if(n.sg)for(const e of n.e){if(e.c>=7)continue;const end=e.b===n.i;if(e.ow&&!end)continue;const o=nodes[end?e.a:e.b];if(o.sg===n.sg)continue;const s=stopS(e,end),q=along(e,s),dx=end?q.dx:-q.dx,dz=end?q.dz:-q.dz,w=e.w/2+.5,ax=axis(n.sg,dx,dz),x=q.x+dz*w,z=q.z-dx*w;signals.push({x,z,y:floorY(x,z),yaw:Math.atan2(-dx,-dz),sg:n.sg,ax,arm:Math.min(e.w*.35,3.6),rx:-dz,rz:dx})}
 for(const s of signals)if(!s.no)addT(ts,s.x,s.z,{k:'sig',...s})}
export const axis=(sg,dx,dz)=>Math.abs(Math.cos(Math.atan2(dx,dz)-clusters.get(sg).a))>.7071?0:1;
export const stopS=(e,end)=>{const r=(end?e.rb:e.ra)+(e[end?'xb':'xa']?5.2:1.2);return end?Math.max(e.len*.55,e.len-r):Math.min(e.len*.45,r)};
// 0青 1黄 2赤
export function light(sg,ax,t){const c=clusters.get(sg);t=(t+c.t)%48;const u=ax?(t+24)%48:t;return u<18.5?0:u<21.5?1:2}
let sigM;const col=new T.Color;function sigMesh(){sigM=new T.InstancedMesh(new T.SphereGeometry(.15,14,8),M.mrt(new T.MeshBasicMaterial),900);sigM.count=0;sigM.frustumCulled=false;sigM.instanceMatrix.setUsage(T.DynamicDrawUsage);return sigM}
const mt=new T.Matrix4;let sigT=0;
export function updSignals(t,x,z,dt){sigT-=dt;if(sigT>0)return;sigT=.25;let n=0;for(const s of signals){if(Math.abs(s.x-x)>240||Math.abs(s.z-z)>240||n>890)continue;const l=light(s.sg,s.ax,t);for(let k=0;k<3;k++){const o=s.arm-.42+k*.42,f=.13;mt.makeScale(1,1,.6).setPosition(s.x+s.rx*o+Math.sin(s.yaw)*f,s.y+5.35,s.z+s.rz*o+Math.cos(s.yaw)*f);sigM.setMatrixAt(n,mt);const on=k===l;col.setRGB(...(k===0?[0,1.5,1.15]:k===1?[2.2,1.2,0]:[2.6,.08,.04])).multiplyScalar(on?1.7:.03);sigM.setColorAt(n++,col)}}sigM.count=n;sigM.instanceMatrix.needsUpdate=true;if(sigM.instanceColor)sigM.instanceColor.needsUpdate=true}

function station(){for(let i=rails.length;i--;)if(rails[i].len<120&&rails[i].p.some(q=>q[0]>370&&q[0]<440&&q[1]>-160&&q[1]<70))rails.splice(i,1);{const b=blds.find(b=>b.i===14407);b.y1=b.y0;b.open=1}
 for(const b of blds)if(b.x0>185&&b.x1<570&&b.z0>-75&&b.z1<180&&(b.area<420||b.i===15258)&&SD.paved(b.cx,b.cz)){SD.SKIP.add(b.i);b.y1=b.y0;b.open=1}
 OM.assign(blds,{nearEdge,inBuilding,skip:SD.SKIP});
 SD.init({at,gh,group,blds,edges,names,along,arcades,add:s=>s.r?addTo(grid,s.x-s.r,s.z-s.r,s.x+s.r,s.z+s.r,s):s.p?addTo(grid,s.x0,s.z0,s.x1,s.z1,s):addTo(grid,Math.min(s.l[0][0],s.l[1][0]),Math.min(s.l[0][1],s.l[1][1]),Math.max(s.l[0][0],s.l[1][0]),Math.max(s.l[0][1],s.l[1][1]),s)});
 self.MI_=MI.build(blds,{gh,inBuilding,nearEdge,group,skip:SD.SKIP,real:RL.ids,own:(b,f)=>KO.own(b,f),grid:(x,z,r,y0,y1)=>addTo(grid,x-r,z-r,x+r,z+r,{x,z,r,y0,y1})});
 // 実物の立体。道に面した壁の1階だけ店の構えにする
 RL.build(blds,b=>{const o=[];for(let i=0;i<b.p.length;i++){const a=b.p[i],c=b.p[(i+1)%b.p.length],l=d2(...a,...c);if(l<2.6)continue;const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2,e=nearEdge(x+nx*3,z+nz*3,16),A=arcades.some(k=>near(k.p,x+nx*3,z+nz*3).d<7);if(b.os?.w.has(i)||(A||e&&e.d<e.e.w/2+(e.e.s||0)+4&&(e.x-x)*nx+(e.z-z)*nz>0)&&(b.fr1||(b.t===4||b.t===2)&&night(x,z)>.3||A))o.push({x,z,nx,nz})}return o},SD.SKIP,group);
 {const g=new Geo({gm:1}),l=new Geo,W=[.72,.72,.70];for(const p of SD.PAVE){const e=earcut([p]);for(const f of e.f)drape(g,e.v[f[0]],e.v[f[1]],e.v[f[2]],0,-.03)}const m=new T.Mesh(g.make(),M.pave);m.receiveShadow=true;group.add(m);const ln=(a,b,w)=>{const L=d2(...a,...b),n=Math.ceil(L/4),nx=(b[1]-a[1])/L*w/2,nz=-(b[0]-a[0])/L*w/2;for(let i=0;i<n;i++){const P=(t,s)=>{const x=mix(a[0],b[0],t)+nx*s,z=mix(a[1],b[1],t)+nz*s;return[x,gh(x,z)+.03,z]};l.quad(P(i/n,-1),P((i+1)/n,-1),P((i+1)/n,1),P(i/n,1),W)}};SD.lines.forEach(q=>ln(...q));const o=new T.Mesh(l.make(),M.paint);o.receiveShadow=true;group.add(o)}
 // デッキや新しい建物と重なる、もとの木・柱・当たり判定を片づける
 const hit=o=>SD.platY(o.x,o.z)>-1e8||inBuilding(o.x,o.z);const CL=new Map;for(const c of[...KO.clear,...ME.clear,...TH.clear])for(let i=Math.floor((c[0]-c[2])/32);i<=Math.floor((c[0]+c[2])/32);i++)for(let j=Math.floor((c[1]-c[2])/32);j<=Math.floor((c[1]+c[2])/32);j++){const k=i*4096+j;CL.has(k)?CL.get(k).push(c):CL.set(k,[c])}const cleared=(x,z)=>{const l=CL.get(Math.floor(x/32)*4096+Math.floor(z/32));return!!l&&l.some(c=>d2(x,z,c[0],c[1])<c[2])};for(const L of[tt,tp])for(const k in L)L[k]=L[k].filter(o=>!cleared(o.x,o.z));for(const l of grid.values())for(const s of l)if(s.r&&s.r<.45&&!SD.own.has(s)&&cleared(s.x,s.z))s.y1=s.y0;for(const L of[tt,tp])for(const k in L)L[k]=L[k].filter(o=>o.x<100||o.x>600||o.z<-300||o.z>240||!hit(o));for(let i=poles.length;i--;){const o=poles[i];if(o.x>100&&o.x<600&&o.z>-300&&o.z<240&&hit(o))poles.splice(i,1)}
 for(const l of grid.values())for(const s of l)if(s.r&&s.r<.45&&s.x>100&&s.x<600&&s.z>-300&&s.z<240&&!s.sd&&s.y1-s.y0<10&&SD.platY(s.x,s.z)>-1e8&&!SD.own.has(s))s.y1=s.y0;
 for(const o of SD.trees){const t=tileOf(o.x,o.z);(tt[t]||(tt[t]=[])).push(o)}for(const l of SD.lamps)poles.push(l)}

// ---------- 地図の絵 ----------
export const MS=.5,mx=x=>(x-B.x0)*MS,mz=z=>(z-B.z0)*MS;
function maps(){const mk=(k,f)=>{const c=document.createElement('canvas');c.width=(B.x1-B.x0)*k;c.height=(B.z1-B.z0)*k;const g=c.getContext('2d');g.scale(k,k);g.translate(-B.x0,-B.z0);f(g);return c};
 const poly=(g,rs)=>{for(const r of rs){r.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath()}},all=(g,cols,bc)=>{for(const k of[7,6,5,4,3,2,1,0]){if(!cols[k])continue;g.fillStyle=g.strokeStyle=cols[k];g.lineWidth=.5;for(const t of polys)if(t){g.beginPath();for(const q of t)if(q.k===k)poly(g,q.rs);g.fill('evenodd');if(k>2)g.stroke()}}for(let i=0;i<4;i++){let n=0;g.fillStyle=bc[i];g.beginPath();for(const b of blds)if((b.h>40?3:b.h>20?2:b.h>10?1:0)===i){poly(g,[b.p]);if(++n%60===0){g.fill();g.beginPath()}}g.fill()}};
 mapCv=mk(MS,g=>{g.fillStyle='#26302f';g.fillRect(B.x0,B.z0,9999,9999);all(g,{0:'#e9e2d0',2:'#c9a26a',3:'#2f6f8f',4:'#54583a',5:'#2c4a34',6:'#3a5a3c',7:'#343d3c'},['#3a4543','#465250','#55625f','#6a7975']);g.lineJoin='round';for(const d of decks)if(d.real){g.strokeStyle='#e9e2d0';g.lineWidth=d.e.w;g.beginPath();d.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}
  for(const d of SD.plats){g.fillStyle='#d8cdb8';g.beginPath();poly(g,[d.p]);g.fill()}for(const r of rails){g.strokeStyle='#11181a';g.lineWidth=3;g.beginPath();r.p.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke()}});
 satCv=mk(.4,g=>{g.fillStyle='#74716b';g.fillRect(B.x0,B.z0,9999,9999);all(g,{0:'#4b4d50',1:'#8f8d87',2:'#8f7863',3:'#26383a',4:'#8f7a5d',5:'#4b4a2a',6:'#6b6f3e',7:'#5e5f61'},['#6d5f58','#85807a','#8b8b8c','#8d9296'])})}
// 夜の灯りの地図: 街灯・店・ネオンの光を2.5m単位で焼いておく
function lightMap(){const k=.4,c=document.createElement('canvas');c.width=(B.x1-B.x0)*k;c.height=(B.z1-B.z0)*k;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);const sp=(r,gg,b)=>{const s=document.createElement('canvas');s.width=s.height=32;const h=s.getContext('2d'),q=h.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,`rgba(${r},${gg},${b},1)`);q.addColorStop(.35,`rgba(${r},${gg},${b},.5)`);q.addColorStop(1,`rgba(${r},${gg},${b},0)`);h.fillStyle=q;h.fillRect(0,0,32,32);return s};
 const warm=sp(255,205,140),cool=sp(190,220,255),gold=sp(255,170,60),neon=[sp(255,70,120),sp(80,190,255),sp(255,190,70),sp(180,90,255)];g.globalCompositeOperation='lighter';const dot=(s,x,z,r,a)=>{g.globalAlpha=a;g.drawImage(s,(x-B.x0-r)*k,(z-B.z0-r)*k,r*2*k,r*2*k)};
 for(const p of poles)if(p.lamp){const o=p.big?1.8:.6;dot(p.big?warm:cool,p.x+Math.sin(p.yaw)*o,p.z+Math.cos(p.yaw)*o,p.big?17:13,p.big?.62:.55)}
 const R=rng(8);for(const b of blds){const z=night(b.cx,b.cz);if(b.t===4&&z>.15||b.t===2&&z>.3)dot(R()<z*.42?neon[R()*4|0]:warm,b.cx,b.cz,10+Math.sqrt(b.area)*.9,.13+.12*z)}
 for(let x=190;x<566;x+=11)for(let z=-72;z<176;z+=11)if(SD.paved(x,z))dot(warm,x,z,15,.20);for(const e of arcades)for(let s=0;s<e.len;s+=9){const q=along(e,s);dot(warm,q.x,q.z,13,.62)}for(const e of JZ())for(let s=0;s<e.len;s+=9){const q=along(e,s);dot(gold,q.x,q.z,15,.2)}for(const[x,z,k,i]of KO.glow){dot(warm,x,z,12,.22*k);dot(neon[i],x,z,11,.34*k)}for(const[x,z,r,a]of[...ME.glow,...TH.glow])dot(r>30?cool:warm,x,z,r,a);for(const s of spots.vend)dot(cool,s.x+Math.sin(s.yaw),s.z+Math.cos(s.yaw),4,.8);
 const t=new T.CanvasTexture(c);t.flipY=false;t.magFilter=t.minFilter=T.LinearFilter;t.generateMipmaps=false;M.U.uLM.value=once(t);M.U.uLMb.value.set(B.x0,B.z0,B.x1-B.x0,B.z1-B.z0);
 // 地面の高さの絵。街灯の光がとどく高さを地面から測る
 const h=new Uint16Array(NX*NZ);for(let i=0;i<h.length;i++)h[i]=T.DataUtils.toHalfFloat(H[i]);const q=new T.DataTexture(h,NX,NZ,T.RedFormat,T.HalfFloatType);q.magFilter=q.minFilter=T.LinearFilter;q.needsUpdate=true;M.U.uHT.value=q;M.U.uHb.value.set(GX-GR/2,GZ-GR/2,NX*GR,NZ*GR)}
// 繁華街らしさ 0..1
export const night=(x,z)=>Math.max(ss(330,90,Math.hypot((x+690),(z+290)*.62)),.6*ss(420,150,d2(x,z,-60,-60)),.7*ss(120,40,Math.min(...arcades.map(a=>near(a.p,x,z).d))),.35*ss(500,200,d2(x,z,520,20)));
function farLand(){const g=new T.PlaneGeometry(1,1,NX-1,NZ-1),p=g.attributes.position,u=g.attributes.uv;for(let j=0;j<NZ;j++)for(let i=0;i<NX;i++){const k=j*NX+i,x=GX+i*GR,z=GZ+j*GR;p.setXYZ(k,x,H[k]-1.1-ss(0,.1,Math.max(B.x0-x,x-B.x1,B.z0-z,z-B.z1)/1000)*0,z);u.setXY(k,(x-B.x0)/(B.x1-B.x0),1-(z-B.z0)/(B.z1-B.z0))}g.computeVertexNormals();const t=once(new T.CanvasTexture(satCv));satCv=null;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;const m=M.lit(new T.MeshStandardMaterial({map:t,roughness:.95,polygonOffset:true,polygonOffsetFactor:3,polygonOffsetUnits:10}),'far',{d:'lm=.6;vec3 ar=texture2D(uAir,(vW.xz-uAb.xy)*uAb.zw).rgb;vec2 iu=step(uAb.xy,vW.xz)*step((vW.xz-uAb.xy)*uAb.zw,vec2(1.));float ii=iu.x*iu.y,rd=smoothstep(.02,.05,abs(diffuseColor.r-.072)+abs(diffuseColor.g-.076));diffuseColor.rgb*=mix(1.,clamp(ar.b*2.3,.75,1.4),ii*.6);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.085,.095,.04),ii*rd*.75*smoothstep(.25,.6,ar.r));'});const o=new T.Mesh(g,m);o.receiveShadow=false;group.add(o);
 // 範囲の外: 実際の標高と土地の種類から作った、周囲およそ35kmの山・平野・海 (tools/build_far.py)
 const n=new DataView(farB).getUint32(0,true),f=JSON.parse(new TextDecoder().decode(new Uint8Array(farB,4,n))),{an,rn,q,c,h}=f,P=new Float32Array(an*rn*3),K=new Float32Array(an*rn*3),V=new DataView(farB,4+n),I=[],col=[0x77756f,0x39452c,0x857a50,0x6c7040,0x2f4a58,0x7d7668].map(v=>hex(v));
 for(let r=0,o=0;r<rn;r++){const s_=r?q**r:.992;for(let a=0;a<an;a++){const t=a/an*Math.PI*2,ux=Math.sin(t),uz=Math.cos(t),k=s_/Math.max(Math.abs(ux)/h[0],Math.abs(uz)/h[1]),x=c[0]+ux*k,z=c[1]+uz*k,d=Math.hypot(x,z),y0=V.getInt16(o+a*2,true)/4+6,cl=V.getUint8(o+an*2+a),i=r*an+a,e=tri(H,x,z),y=mix(e-(r?1.2:2.2),y0,ss(0,7,r))-d*d/1.48e7,C_=col[cl],sn=ss(1050,1450,y0)*.8,v=.88+.24*((Math.sin(a*12.9+r*78.2)*43758.5)%1);P.set([x,y,z],i*3);K.set([0,1,2].map(m=>mix(C_[m]*v,.8,sn)),i*3)}o+=an*3}
 for(let r=0;r<rn-1;r++)for(let a=0;a<an;a++){const A=r*an+a,B_=r*an+(a+1)%an,C_=A+an,D=B_+an;I.push(A,C_,B_,B_,C_,D)}
 const g2=new T.BufferGeometry;g2.setAttribute('position',new T.BufferAttribute(P,3));g2.setAttribute('color',new T.BufferAttribute(K,3));g2.setIndex(I);g2.computeVertexNormals();
 const m2=new T.Mesh(g2,M.lit(new T.MeshStandardMaterial({vertexColors:true,roughness:.96}),'hill',{d:`lm=.0;float ds=distance(vW,cameraPosition);vec3 b=diffuseColor.rgb;float gr=smoothstep(.02,.07,abs(b.r-b.g))+step(b.g,b.r),ur=1.-smoothstep(.0,.02,abs(b.r-b.b)-.012);
  vec2 q=vW.xz/17.,id=floor(q);float r=h21(id),n=texture2D(uNoise,vW.xz*.0021).r,n2=texture2D(uNoise,vW.xz*.017).r;float fd=1.-smoothstep(900.,3800.,ds);
  vec3 u=mix(vec3(.10,.10,.105),mix(vec3(.33,.32,.30),vec3(.17,.12,.10),step(.6,r)),bx(fract(q),vec2(.14),vec2(.86),vec2(.05))*step(.16,r));
  diffuseColor.rgb=mix(b*(.72+.56*n)*(.8+.4*n2),u*(.75+.5*n),ur*fd*.85);emi=vec3(1.,.74,.42)*uNight*ur*step(.80,h21(id+7.))*bx(fract(q),vec2(.35),vec2(.65),vec2(.1))*(1.-smoothstep(2500.,9000.,ds))*.55;`}));m2.frustumCulled=false;group.add(m2)}
// 高架の線路。貨物駅のあたりだけ地上に下りる
export const railY=[];
function viaducts(){const yard=(x,z)=>Math.max(ss(1500,1750,x)*ss(-1000,-1080,z),ss(2150,2300,x)*ss(200,300,z)*ss(1000,850,z)),c=hex(0xa3a19a),d=hex(0x55534e),rl=hex(0x7a6b5d);
 for(const e of rails){const n=Math.max(2,Math.ceil(e.len/6)),Y=[];for(let i=0;i<=n;i++){const q=along(e,e.len*i/n);Y.push(gh(q.x,q.z)+7.6*(1-yard(q.x,q.z))+.15)}for(let k=0;k<12;k++)for(let i=1;i<n;i++)Y[i]=(Y[i-1]+Y[i]*2+Y[i+1])/4;railY.push(Y);const g=new Geo({em:1}),E={em:0};let pv=null;for(let i=0;i<=n;i++){const q=along(e,e.len*i/n),y=Y[i],up=y-gh(q.x,q.z)>3,L=[q.dz,-q.dx],pt=(o,h)=>[q.x+L[0]*o,y+h,q.z+L[1]*o],R=[pt(2.3,0),pt(-2.3,0),pt(-2.3,-1),pt(2.3,-1),pt(2.3,1.1),pt(-2.3,1.1),pt(.62,.2),pt(.5,.2),pt(-.5,.2),pt(-.62,.2)];if(pv){const P=pv;g.quad(P[1],R[1],R[0],P[0],d,E);if(up){g.quad(P[0],R[0],R[3],P[3],c,E);g.quad(P[2],R[2],R[1],P[1],c,E);g.quad(P[3],R[3],R[2],P[2],c,E);g.quad(P[0],R[0],R[4],P[4],c,E);g.quad(P[1],R[1],R[5],P[5],c,E)}g.quad(P[7],R[7],R[6],P[6],rl,E);g.quad(P[9],R[9],R[8],P[8],rl,E)}pv=R;
   if(up&&i%4===2){const w=nearEdge(q.x,q.z,14,f=>f.c<8);if(!(w&&w.d<w.e.w/2+1.4)&&!inBuilding(q.x,q.z)){const g0=gh(q.x,q.z)-.5;g.box(q.x,(g0+y-1)/2,q.z,3.2,y-1-g0,1.1,c,E,Math.atan2(q.dx,q.dz),'tu');addTo(grid,q.x-1,q.z-1,q.x+1,q.z+1,{x:q.x,z:q.z,r:1,y0:g0,y1:y-1})}}
   if(i%6===3){const o=pt(2.1,0);g.rod(o,[o[0],o[1]+6,o[2]],.09,.07,5,d,E);g.box(q.x,y+5.6,q.z,4.4,.12,.12,d,E,Math.atan2(q.dx,q.dz))}}
  const m=new T.Mesh(g.make(),M.props);m.castShadow=m.receiveShadow=true;group.add(m)}}

// ---------- 目印 ----------
export const CASTLE=at(140.8563,38.2529),STATION=at(140.8800,38.2602);
function landmarks(){// 城跡の騎馬像 (実在の像の写しではなく、このゲーム用に作った造形)
 const g=new Geo({em:1}),E={em:0},b=hex(0x3c4a43),s=hex(0x9b968a);const[x,z]=CASTLE,y=gh(x,z);const o=new Geo({em:1});o.box(0,.25,0,7,.6,9,s,E);o.box(0,1.9,0,3.2,3,5.4,s,E);o.box(0,3.5,0,3.7,.35,5.9,s,E);const Y=3.68;
 for(const[a,c,l]of[[-.42,1.25,0],[.42,1.2,.55],[-.42,-1.15,0],[.42,-1.2,0]]){o.rod([a,Y+1.55,c],[a,Y+.85,c+(l?.45:.08)],.2,.13,8,b,E);o.rod([a,Y+.85,c+(l?.45:.08)],[a,Y+l*.75,c+(l?.2:0)],.12,.09,8,b,E);o.box(a,Y+l*.75+.08,c+(l?.25:.05),.24,.18,.3,b,E)}
 o.ball(0,Y+1.95,0,.62,.68,1.55,b,E,14,9);o.ball(0,Y+2.05,-1.15,.6,.62,.62,b,E,12,8);o.rod([0,Y+2.2,1.15],[0,Y+3.35,1.85],.46,.27,10,b,E);o.ball(0,Y+3.45,2.1,.24,.27,.58,b,E,10,7);o.ball(0,Y+3.28,2.55,.16,.17,.24,b,E);o.box(-.12,Y+3.82,1.85,.08,.26,.1,b,E);o.box(.12,Y+3.82,1.85,.08,.26,.1,b,E);o.box(0,Y+2.95,1.35,.1,.95,.5,b,E);o.rod([0,Y+2.2,-1.65],[0,Y+1.1,-2.1],.2,.08,8,b,E);
 o.box(0,Y+2.6,-.1,1,.18,1.1,b,E);for(const k of[-1,1]){o.rod([k*.4,Y+2.6,.1],[k*.72,Y+1.95,.45],.2,.15,8,b,E);o.rod([k*.72,Y+1.95,.45],[k*.7,Y+1.25,.2],.14,.1,8,b,E);o.box(k*.72,Y+1.18,.36,.18,.14,.42,b,E);o.box(k*.58,Y+3.5,0,.34,.5,.5,b,E)}
 o.lathe([[Y+2.6,.42,.34],[Y+3.1,.44,.34],[Y+3.6,.5,.36],[Y+3.8,.2,.2]],b,E,12);o.ball(0,Y+4.08,.03,.21,.26,.23,b,E);o.ball(0,Y+4.22,0,.32,.25,.36,b,E,12,8,0,.55);o.lathe([[Y+3.95,.42,.44],[Y+4.18,.3,.33]],b,E,12);
 {const n=14;for(let i=0;i<n;i++){const f=t=>{const a=mix(-.95,1.15,t),r=.72,w=.09*Math.sin(Math.PI*clamp(t,.04,.96));return[[Math.sin(a)*r,Y+4.55+.55-Math.cos(a)*r+w,.32],[Math.sin(a)*r,Y+4.55+.55-Math.cos(a)*r-w,.32]]},p=f(i/n),q=f((i+1)/n);o.quad(p[1],q[1],q[0],p[0],hex(0x8a8450),E);o.quad(p[0],q[0],q[1],p[1],hex(0x8a8450),E)}}
 o.rod([.58,Y+3.5,.1],[.62,Y+3,.55],.14,.1,8,b,E);o.rod([-.58,Y+3.5,.1],[-.7,Y+2.95,.3],.14,.1,8,b,E);o.box(-.55,Y+2.75,-.5,.06,.1,1.6,b,E);
 g.add(o,new T.Matrix4().makeRotationY(Math.PI*.32).setPosition(x,y,z));const m=new T.Mesh(g.make(),M.props);m.castShadow=m.receiveShadow=true;group.add(m);addTo(grid,x-3,z-3,x+3,z+3,{x,z,r:2.7,y0:y-1,y1:y+10});
 // 球場の照明塔
 const[sx,sz]=at(140.9027,38.2562),t=new Geo({em:1}),w=hex(0xd8dcdc);for(let i=0;i<6;i++){const a=i/6*6.283+.4,X=sx+Math.sin(a)*108,Z=sz+Math.cos(a)*108,Yy=gh(X,Z);t.rod([X,Yy,Z],[X,Yy+38,Z],.7,.45,8,w,E);t.box(X-Math.sin(a)*.8,Yy+40,Z-Math.cos(a)*.8,9,6,.6,w,{em:0},a);t.box(X-Math.sin(a)*1.3,Yy+40,Z-Math.cos(a)*1.3,8.4,5.4,.2,[1,1,.95],{em:.6},a)}const mm=new T.Mesh(t.make(),M.props);mm.castShadow=true;group.add(mm)}

// ---------- タイルを組み立てる ----------
const V2=(x,y)=>new T.Vector2(x,y);
export function earcut(rs){const c=rs[0].map(p=>V2(p[0],p[1])),h=rs.slice(1).map(r=>r.map(p=>V2(p[0],p[1]))),all=[...rs[0]];for(const r of rs.slice(1))all.push(...r);let f=[];try{f=T.ShapeUtils.triangulateShape(c,h)}catch{}return{f,v:all}}
const clip=(P,a,b,c)=>{const o=[];for(let i=0;i<P.length;i++){const p=P[i],q=P[(i+1)%P.length],u=a*p[0]+b*p[1]-c,v=a*q[0]+b*q[1]-c;if(u>=0)o.push(p);if(u>=0!==v>=0){const t=u/(u-v);o.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])}}return o};
// 平面の三角形を標高の格子で切り、地面にぴったり沿わせる
function drape(g,A_,B_,C_,k,dy,F=gh){const x0=Math.min(A_[0],B_[0],C_[0]),x1=Math.max(A_[0],B_[0],C_[0]),z0=Math.min(A_[1],B_[1],C_[1]),z1=Math.max(A_[1],B_[1],C_[1]);for(let i=Math.floor((x0-GX)/GR);i*GR+GX<x1;i++)for(let j=Math.floor((z0-GZ)/GR);j*GR+GZ<z1;j++){const X=GX+i*GR,Z=GZ+j*GR;let P=clip(clip(clip(clip([A_,B_,C_],1,0,X),-1,0,-X-GR),0,1,Z),0,-1,-Z-GR);if(P.length<3)continue;for(const s of[1,-1]){const Q=clip(P,s,-s,s*(X-Z));if(Q.length<3)continue;let ar=0;for(let q=1;q<Q.length-1;q++)ar+=Math.abs((Q[q][0]-Q[0][0])*(Q[q+1][1]-Q[0][1])-(Q[q+1][0]-Q[0][0])*(Q[q][1]-Q[0][1]));if(ar<.004)continue;
  const n=nrm(i,j,s>0),id=Q.map(p=>g.v(p[0],F(clamp(p[0],X+1e-3,X+GR-1e-3),clamp(p[1],Z+1e-3,Z+GR-1e-3))+dy,p[1],...n,[1,1,1],{gm:k}));for(let q=1;q<id.length-1;q++){const a=Q[0],b=Q[q],c=Q[q+1];((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))>0?g.t(id[0],id[q+1],id[q]):g.t(id[0],id[q],id[q+1])}}}}
const nrm=(i,j,up)=>{i=clamp(i,0,NX-2);j=clamp(j,0,NZ-2);const k=j*NX+i,a=H[k],b=H[k+1],c=H[k+NX],d=H[k+NX+1],dx=up?b-a:d-c,dz=up?d-b:c-a,l=Math.hypot(dx,GR,dz);return[-dx/l,GR/l,-dz/l]};
function raster(c,ps){const r=c.ras=new Uint8Array(RS*RS).fill(9),k=RS/TS;for(const q of ps){let z0=1e9,z1=-1e9;for(const p of q.rs[0]){z0=Math.min(z0,p[1]);z1=Math.max(z1,p[1])}for(let j=Math.max(0,Math.floor((z0-c.z0)*k));j<=Math.min(RS-1,(z1-c.z0)*k);j++){const z=c.z0+(j+.5)/k,xs=[];for(const g of q.rs)for(let i=0,m=g.length-1;i<g.length;m=i++){const a=g[i],b=g[m];if(a[1]>z!==b[1]>z)xs.push((b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])}xs.sort((a,b)=>a-b);for(let i=0;i+1<xs.length;i+=2){const s=Math.max(0,Math.round((xs[i]-c.x0)*k)),e=Math.min(RS,Math.round((xs[i+1]-c.x0)*k));if(e>s)r.fill(q.k,j*RS+s,j*RS+e)}}}if(c.x0<570&&c.x0+TS>185&&c.z0<180&&c.z0+TS>-75)for(let j=0;j<RS;j++)for(let i=0;i<RS;i++)if(r[j*RS+i]>6&&SD.paved(c.x0+(i+.5)/k,c.z0+(j+.5)/k))r[j*RS+i]=0}

const WC={0:[0xe8e2d4,0xd9cdb8,0xcfd2d0,0xb9a78e,0xf0ece2,0x9d8f7f,0xc7b49a,0x8a8f90,0xe3d5bf],1:[0xcdb9a0,0xb08d74,0xe3ddd0,0x9c6f57,0xd8d5cf,0xbfae9b,0x8d7565,0xe9e6df],2:[0xc9cbc9,0xa9adaf,0x8b8f92,0xd9d4c8,0xb7a892,0x6f767b],3:[0x5d6b74,0x4f5b63,0x76858c,0x8d9696],4:[0xd3cdc2,0xb6a894,0xa3a5a4,0x8c7768,0xe0dcd4,0x756a62,0xc2b2a2,0x5f6467],5:[0xb9bdbd,0x9fa6a5,0xc9c4b6,0x7d8a90],6:[0xe2dccb,0xd3c7af,0xcfd0cb],7:[0xd8d0bf],8:[0xc9c2b4]},RC=[0x3d4347,0x4a3f3a,0x54473f,0x2f3b47,0x5e4338,0x46524d,0x353535,0x6a5a4c];
const facing=(b,i)=>{const a=b.p[i],c=b.p[(i+1)%b.p.length],l=d2(...a,...c);if(l<2.6)return null;const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;for(const d of[1.2,2.6,4.2]){const s=surf(x+nx*d,z+nz*d);if(s<3)return{i,l,nx,nz,x,z,d,s}}return{i,l,nx,nz,x,z,d:0,s:9}};
function building(b,g,rich,sg){if(SD.SKIP.has(b.i))return;if(RL.ids.has(b.i)){if(rich&&sg){const zn=night(b.cx,b.cz);for(let i=0;i<b.p.length;i++){const f=facing(b,i);if(f&&(f.d&&f.l>3.4||b.os?.w.has(i))&&!KO.own(b,f))b.solo||signs(b,f,b.fr1||zn>.2?1:0,zn,sg,b.g+b.h)}}return}const pal=WC[b.t],c=b.wc||hex(pal[b.sd*997%pal.length|0]),n=b.p.length,wt=b.wt??b.t,bi=[wt,b.sd,b.h,b.rc?2:0];let eave=b.g+b.h,house=(b.t===0||b.t===7)&&b.h<16,rc=b.rc||hex(RC[b.sd*733%RC.length|0]);let rect=null;
 if(house){rect=obb(b.p);if(rect.a*.70>b.area)rect=null;else{const rise=Math.min(rect.w*.5*(b.t===7?.95:.52),b.h*.42);eave=b.g+b.h-rise*.9;rect.rise=rise}}
 let u=0;const zn=night(b.cx,b.cz);for(let i=0;i<n;i++){const a=b.p[i],q=b.p[(i+1)%n],l=d2(...a,...q),nx=(q[1]-a[1])/l,nz=-(q[0]-a[0])/l;let shop=0,f=null;if(rich&&!b.uni&&(b.fr1||b.os||b.t===4||b.t===2||b.t===1&&zn>.2)){f=facing(b,i);if(f&&l>(b.os?.w.has(i)?2.2:3.4)&&(b.os?.w.has(i)||b.fr1&&(f.d||b.solo&&b.area>230&&NW.front(b)?.a===a)||f.d&&!b.solo&&zn>.3&&wt!==10&&wt!==6&&b.k!==KD.K.給油所))shop=b.os&&!b.solo&&!b.os.w.has(i)?0:b.sv||1}
  const y0=b.y0,V=(p,y,uu)=>g.v(p[0],y,p[1],nx,0,nz,c,{bi:[wt,b.sd,b.h,shop],bu:[uu,y-b.g]}),A0=V(a,y0,u),B0=V(q,y0,u+l),C0=V(q,eave,u+l),D0=V(a,eave,u);g.q(A0,D0,C0,B0);u+=l;
  if(rich&&f&&(f.d||b.os?.w.has(i))&&sg&&!b.solo&&!KO.own(b,f))signs(b,f,shop,zn,sg,eave)}
 const ex=(uu,v)=>({bi,bu:[uu,v]});
 if(!rect){const e=earcut([b.p]),id=b.p.map(p=>g.v(p[0],eave,p[1],0,1,0,b.rc||c,ex(p[0],p[1])));for(const f of e.f)g.t(id[f[0]],id[f[2]],id[f[1]]);const t=e.f[0];if(t){const[a,q,r]=t.map(k=>b.p[k]);if((q[0]-a[0])*(r[1]-a[1])-(r[0]-a[0])*(q[1]-a[1])<0){const k=g.i.length-e.f.length*3;for(let i=k;i<g.i.length;i+=3)[g.i[i+1],g.i[i+2]]=[g.i[i+2],g.i[i+1]]}}}
 else{const{cx,cz,ux,uz,l,w,rise}=rect,o=b.t===7?1.3:.5,hl=l/2+o,hw=w/2+o,P=(s,t,y)=>[cx+ux*s-uz*t,y,cz+uz*s+ux*t],Y=eave-o*rise/(w/2)*.8,hip=b.sd>.45||b.t===7?Math.min(hl-.4,hw*(b.t===7?.6:.9)):0,top=eave+rise,a=P(-hl,-hw,Y),q=P(hl,-hw,Y),r=P(hl,hw,Y),s=P(-hl,hw,Y),m=P(-hl+hip,0,top),k=P(hl-hip,0,top),e=(x,y)=>ex(x,y),sl=Math.hypot(hw,rise);
  g.quad(s,r,k,m,rc,[e(0,0),e(2*hl,0),e(2*hl-hip,sl),e(hip,sl)]);g.quad(q,a,m,k,rc,[e(0,0),e(2*hl,0),e(2*hl-hip,sl),e(hip,sl)]);
  if(hip){g.quad(r,q,k,k,rc,[e(0,0),e(2*hw,0),e(hw,sl),e(hw,sl)]);g.quad(a,s,m,m,rc,[e(0,0),e(2*hw,0),e(hw,sl),e(hw,sl)])}else{const G=(p,q_,t_)=>{g.quad(p,q_,t_,t_,c,[0,1,2,3].map(()=>({bi:[5,b.sd,0,0],bu:[0,0]})))};G(P(hl-o,w/2,eave),P(hl-o,-w/2,eave),P(hl-o,0,eave+rise*(w/2)/hw*1.02));G(P(-hl+o,-w/2,eave),P(-hl+o,w/2,eave),P(-hl+o,0,eave+rise*(w/2)/hw*1.02))}
  if(b.n&&b.t===7){}}
 // 屋上の設備
 if(rich&&!house&&b.h>9&&b.area>60){const R=rng(b.i),k=1+(b.area>300)+(b.area>900),gc=hex(0xb9bcbb);for(let i=0;i<k;i++){const x=b.cx+(R()-.5)*(b.x1-b.x0)*.4,z=b.cz+(R()-.5)*(b.z1-b.z0)*.4;if(!inside(b.p,x,z)||!inside(b.p,x+2,z+2)||!inside(b.p,x-2,z-2))continue;const w=mix(2.2,4.5,R()),h=mix(1.4,3.4,R());g.box(x,eave+h/2,z,w,h,w*.8,gc,{bi:[5,.1,0,0],bu:[0,0]},rect?0:Math.atan2(b.p[1][0]-b.p[0][0],b.p[1][1]-b.p[0][1]),'u')}}}
function obb(p){let best=null,lm=0;for(let i=0;i<p.length;i++)lm=Math.max(lm,d2(...p[i],...p[(i+1)%p.length]));for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=d2(...a,...b);if(l<Math.min(1,lm*.9))continue;const ux=(b[0]-a[0])/l,uz=(b[1]-a[1])/l;let s0=1e9,s1=-1e9,t0=1e9,t1=-1e9;for(const q of p){const s=q[0]*ux+q[1]*uz,t=-q[0]*uz+q[1]*ux;s0=Math.min(s0,s);s1=Math.max(s1,s);t0=Math.min(t0,t);t1=Math.max(t1,t)}const ar=(s1-s0)*(t1-t0);if(!best||ar<best.a)best={a:ar,ux,uz,s0,s1,t0,t1}}const{ux,uz,s0,s1,t0,t1}=best,s=(s0+s1)/2,t=(t0+t1)/2,cx=s*ux-t*uz,cz=s*uz+t*ux,l=s1-s0,w=t1-t0;return l>=w?{a:best.a,cx,cz,ux,uz,l,w}:{a:best.a,cx,cz,ux:-uz,uz:ux,l:w,w:l}}
// 看板: 縦の袖看板、店の上の横看板、屋上広告
// 1階の店の正面 (mikake.js)。タイルごとの書き込み先 FR へ
let FR=null;function shopFront(s,b,f,w,sg,h){const a=b.p[f.i],o=SD.swap(FR,null);MK.front(s,look(s,OM.kname(s)),OM.kname(s),b.g,a[0]-f.nz*s.u,a[1]+f.nx*s.u,f.nz,-f.nx,f.nx,f.nz,w,sg,h,RL.ids.has(b.i)?.09:.04);SD.swap(...o)}
function signs(b,f,shop,zn,g,top){const real=(x,y,z,w,h,a,s,fl,two)=>{const c=Math.cos(a),n=Math.sin(a),o=look(s,OM.kname(s));MJ.sign(g,(u,v)=>[x+c*u+n*.09,y+v,z-n*u+c*.09],w,h,o,fl,two);if(two)MJ.sign(g,(u,v)=>[x-c*u-n*.09,y+v,z+n*u-c*.09],w,h,o,fl,two)};const R=rng(b.i*31+(f.x*7|0)),yaw=Math.atan2(f.nx,f.nz),tx=f.nz,tz=-f.nx,C=[1,1,1],K=hex(0x2a2c2e),blank=[.999,.999];
 const board=(x,y,z,w,h,a,uv,fl,two)=>{const c=Math.cos(a),s=Math.sin(a),P=(o,v,d)=>[x+c*o+s*d,y+v,z-s*o+c*d],[u0,v0,u1,v1]=uv,E=(u,v)=>({su:[u,v],sf:fl});g.quad(P(-w/2,-h/2,.09),P(w/2,-h/2,.09),P(w/2,h/2,.09),P(-w/2,h/2,.09),C,[E(u0,v0),E(u1,v0),E(u1,v1),E(u0,v1)]);if(two)g.quad(P(w/2,-h/2,-.09),P(-w/2,-h/2,-.09),P(-w/2,h/2,-.09),P(w/2,h/2,-.09),C,[E(u0,v0),E(u1,v0),E(u1,v1),E(u0,v1)])};
 const pickS=(i,v)=>{const l=b.ten||(b.fr1?[b.k]:null);if(l)for(let j=0;j<l.length;j++){const q=signOf(l[(i+j)%l.length],v,R());if(q>=0)return q}return-1},O=b.os,A0=b.p[f.i],vs=i=>{const q=pickS(i,1);return q>=0?q:zn>.3?R()*64|0:27};
 const W1=O&&O.w.get(f.i);if(W1){for(const s of W1){if(FR&&s.sg)shopFront(s,b,f,Math.min(s.m-.12,4.3),g,2.72);const q=s.nm?0:s.gy?0:signOf(s.k,0,R());if(q<0)continue;s.nm=s.nm||HN(q);if(RL.ids.has(b.i)){const Y=RL.roofY(b.i,A0[0]-tx*s.u-f.nx*.7,A0[1]-tz*s.u-f.nz*.7);if(!(Y>b.g+3))continue}(s.sg?real:board)(A0[0]+tx*-s.u+f.nx*.12,b.g+3.18,A0[1]+tz*-s.u+f.nz*.12,Math.min(3.7,s.m-.3),.92,yaw,s.sg?s:HS(q),R()*.92)}}
 else if(shop&&!O){const n=Math.floor(f.l/4.2),nt=b.ten?b.ten.length:1;for(let i=0;i<n;i++)if(zn>.3?R()<.7+zn*.4:i<nt+1){const q0=pickS(i,0);if(q0<0&&(zn<.3||b.k&&b.fr1))continue;const o=(i+.5-n/2)*f.l/n;board(f.x+tx*o+f.nx*.12,b.g+3.18,f.z+tz*o+f.nz*.12,Math.min(3.7,f.l/n-.3),.92,yaw,HS(q0>=0?q0:R()*64|0),R()*.92)}}
 // 上や地下の店は、その階の高さに袖看板
 if(O){if(O.f.i===f.i){const sd=[0,0];for(const s of O.up){const q=s.sg?0:signOf(s.k,1,R()),k=sd[0]<=sd[1]?0:1;if(sd[k]>4||q<0&&!s.gy)continue;const at=Math.max(1.6,s.at),h=2.7,y=Math.min(top-h/2+.6,Math.max(b.g+5.4+sd[k]*2.9,b.g+(at-.5)*3.3+.4));if(y+h/2>top+.9)continue;sd[k]++;const o=(k?1:-1)*(f.l/2-.35);(s.sg?real:board)(f.x+tx*o+f.nx*.75,y,f.z+tz*o+f.nz*.75,.95,h,yaw+Math.PI/2,s.sg?s:VS(s.gy?0:q),R(),1)}}return}
 const tn=b.ten,m=b.h>7&&f.d&&(tn&&(b.t===4||b.t===2||zn>.3)?Math.min(tn.length,1+Math.floor(f.l/7)+Math.round(zn*4)):zn>.4&&b.h<48&&!b.wt&&(b.t===4||b.t===2||b.t===1)?Math.round(zn*2.4*R()+zn):0);for(let i=0;i<m;i++){const h=mix(2.6,5.2,R()),y=b.g+4.4+R()*Math.max(.1,Math.min(top-b.g-5.4-h,14))+h/2;if(y+h/2>top+1)continue;const o=(R()<.5?-1:1)*(f.l/2-.35)*(i<2?1:R());board(f.x+tx*o+f.nx*.75,y,f.z+tz*o+f.nz*.75,1.05,h,yaw+Math.PI/2,VS(vs(i)),R(),1)}
 if(zn>.45&&b.h>17&&b.h<48&&f.l>11&&R()<.3){const w=Math.min(f.l*.8,14);board(f.x-f.nx*1,top+w*.14+.6,f.z-f.nz*1,w,w*.25,yaw,HS((q=>q>=0?q:R()*64|0)(pickS(0,0))),R()*.92,1)}}

function marks(g,e){// 白線・横断歩道・停止線
 const w=[.72,.72,.70],y=[.72,.45,.08],wt=e.w/2,l=lanes(e),strip=(s0,s1,o,hw,c)=>{const n=Math.max(1,Math.ceil((s1-s0)/5));let pv=null;for(let i=0;i<=n;i++){const q=along(e,mix(s0,s1,i/n)),a=[q.x+q.dz*(o+hw),q.z-q.dx*(o+hw)],b=[q.x+q.dz*(o-hw),q.z-q.dx*(o-hw)],D=deckOf(e,mix(s0,s1,i/n)),A3=[a[0],Math.max(gh(...a),D)+.03,a[1]],B3=[b[0],Math.max(gh(...b),D)+.03,b[1]];if(pv)g.quad(pv[1],B3,A3,pv[0],c);pv=[A3,B3]}};
 const a=e.ra+(e.xa?5.4:.6),b=e.len-e.rb-(e.xb?5.4:.6);if(b-a>2&&e.c<=6){const dash=(o,on,off,hw,c)=>{for(let s=a;s<b;s+=on+off)strip(s,Math.min(b,s+on),o,hw,c)};
  if(e.c<=4){strip(a,b,wt-.3,.075,w);strip(a,b,-wt+.3,.075,w);if(l.two){if(l.n>1){strip(a,b,.12,.07,y);strip(a,b,-.12,.07,y);for(let k=1;k<l.n;k++){dash(k*l.w,6,9,.07,w);dash(-k*l.w,6,9,.07,w)}}else e.w>6.8?strip(a,b,0,.075,y):dash(0,5,5,.07,w)}else for(let k=1;k<l.n;k++)dash(wt-k*l.w,6,9,.07,w)}
  else if(e.w>4.9){strip(a,b,wt-.55,.06,w);strip(a,b,-wt+.55,.06,w)}}
 for(const[k,r,sg]of[['xa',e.ra,1],['xb',e.rb,-1]])if(e[k]&&b>a-2){const s0=sg>0?r+.8:e.len-r-4.2;for(let o=-wt+.5;o<wt-.3;o+=.92)strip(s0,s0+3.4,o+.22,.23,w);const end=sg<0;if(!(e.ow&&!end)){const s=end?s0-1.6:s0+5,c=l.two?(end?wt/2:-wt/2):0;strip(s-.2,s+.2,c,(l.two?wt/2:wt)-.35,w)}}
 else if(!e[k]&&nodes[e[k==='xa'?'a':'b']].e.length>2&&e.c>=5&&e.c<7&&e.len>14&&(sg<0||!e.ow)){const s=sg>0?r+.9:e.len-r-.9;strip(s-.18,s+.18,sg<0?wt/2:-wt/2,wt/2-.35,w)}}
const deckOf=(e,s)=>{for(const d of decks)if(d.e===e)return mix(d.h0,d.h1,s/e.len)+.02;const q=along(e,s);if(edgeDeck(e)){return deckY(q.x,q.z)+.02}return-1e9},dk=new Map,edgeDeck=e=>{let v=dk.get(e);if(v===undefined){const q=along(e,0),r=along(e,e.len);v=deckY(q.x,q.z)>-1e8||deckY(r.x,r.z)>-1e8;dk.set(e,v)}return v};

function propsOf(g,wires,t){const E={em:0},gy=hex(0x8f938f),dk_=hex(0x3a3d40),con=hex(0x9d9a92),li=[1,.86,.62],lb=[.8,.92,1];
 for(const p of tp[t]||[]){const{x,y,z,yaw}=p,s=Math.sin(yaw),c=Math.cos(yaw);if(p.big){g.rod([x,y,z],[x,y+7.6,z],.10,.07,6,dk_,E);g.rod([x,y+7.5,z],[x+s*1.9,y+8,z+c*1.9],.06,.05,5,dk_,E);g.box(x+s*1.95,y+7.98,z+c*1.95,.32,.12,.8,dk_,E,yaw);g.box(x+s*1.95,y+7.9,z+c*1.95,.26,.05,.7,li,{em:.7},yaw)}
  else{g.rod([x,y,z],[x,y+9.4,z],.17,.12,7,con,E);g.box(x,y+8.8,z,.1,.1,1.7,dk_,E,yaw);g.box(x,y+8.1,z,.1,.1,1.4,dk_,E,yaw);if((x*7|0)%3===0)g.rod([x+s*.35,y+6.9,z+c*.35],[x+s*.35,y+7.7,z+c*.35],.24,.24,8,hex(0xb0b4b3),E,1);g.rod([x,y+5.2,z],[x+s*.8,y+5.35,z+c*.8],.03,.03,4,dk_,E);g.box(x+s*.85,y+5.3,z+c*.85,.16,.08,.5,lb,{em:.55},yaw+Math.PI/2);
   if(p.nb){const q=p.nb;for(const[h,o]of[[8.85,.8],[8.85,-.8],[8.85,0],[8.15,.6],[8.15,-.6],[6.6,.15]]){let pv=null;for(let i=0;i<=5;i++){const f=i/5,X=mix(q.x+Math.sin(q.yaw)*o,x+s*o,f),Z=mix(q.z+Math.cos(q.yaw)*o,z+c*o,f),Y=mix(q.y,y,f)+h-Math.sin(f*Math.PI)*.55;if(pv)wires.push(...pv,X,Y,Z);pv=[X,Y,Z]}}}}}
 for(const o of ts[t]||[]){const{x,z,yaw}=o,y=floorY(x,z),s=Math.sin(yaw),c=Math.cos(yaw);
  if(o.k==='sig'){g.rod([x,o.y,z],[x,o.y+5.9,z],.11,.09,7,gy,E);g.rod([x,o.y+5.6,z],[x+o.rx*(o.arm+.6),o.y+5.6,z+o.rz*(o.arm+.6)],.05,.05,5,gy,E);g.box(x+o.rx*o.arm,o.y+5.35,z+o.rz*o.arm,1.36,.46,.2,gy,E,yaw);g.box(x+o.rx*o.arm+s*.11,o.y+5.35,z+o.rz*o.arm+c*.11,1.28,.38,.02,[.01,.01,.012],E,yaw)}
  else if(o.k==='vend'){const cs=[0xc92a20,0xe9e9e6,0x1f57a8,0x2b2f33],cc=hex(cs[Math.abs(x*3|0)%4]);g.box(x,y+.92,z,1,1.84,.72,cc,E,yaw);g.box(x+s*.365,y+1.28,z+c*.365,.86,.92,.02,[.85,.95,1],{em:.35},yaw);for(let i=0;i<3;i++)for(let k=-3;k<=3;k++){const q=hex([0xd43a2a,0x2f9e5b,0xe8c02a,0x3b6fd0,0xffffff,0x7a4a2a][(i*5+k+9)%6]);g.box(x+s*.385+c*k*.115,y+1.02+i*.28,z+c*.385-s*k*.115,.07,.19,.02,q,{em:.12},yaw)}g.box(x+s*.37,y+.42,z+c*.37,.7,.2,.02,[.02,.02,.02],E,yaw)}
  else if(o.k==='stop'){g.rod([x,y,z],[x,y+2.3,z],.035,.035,6,gy,E);g.rod([x,y+2.55,z-.02],[x,y+2.55,z+.02],.27,.27,14,hex(0x2c7a4b),E,1);g.box(x,y+1.5,z,.42,.9,.05,[.85,.85,.82],E,yaw);g.box(x,y+.05,z,.5,.1,.5,con,E,yaw)}
  else if(o.k==='bench'){g.box(x,y+.44,z,1.5,.06,.42,hex(0x7b5a3a),E,yaw);g.box(x-s*.2,y+.75,z-c*.2,1.5,.34,.05,hex(0x7b5a3a),E,yaw);for(const k of[-.6,.6])g.box(x+c*k,y+.21,z-s*k,.06,.42,.4,dk_,E,yaw)}
  else if(o.k==='post'){g.box(x,y+.55,z,.1,1.1,.1,gy,E,yaw);g.box(x,y+1.15,z,.46,.62,.4,hex(0xc8231a),E,yaw)}}}

// 木: 0ケヤキ(秋) 1公園の木 2雑木 3針葉樹
const TG=[],TM=M.leaf;
function treeGeos(){const mk=(ty,far)=>{const g=new Geo({em:1,lu:2}),R=rng(ty*9+2),ev=ty===4&&hex(0x3d5a2c),br=hex(ty===3?0x4a3a2c:0x5c5148),A1={em:1,lu:[-1,0]},L0={em:0,lu:[-1,0]};
  const card=(x,y,z,s,c,cx,cy,cz)=>{const a=R()*6.28,b=(R()-.5)*2.2,u=[Math.cos(a),0,-Math.sin(a)],v=[Math.sin(a)*Math.sin(b),Math.cos(b),Math.cos(a)*Math.sin(b)];const sh=(.62+.42*clamp((y-cy)/4+.5))*(.7+.3*clamp(Math.hypot(x-cx,z-cz)/2.4)),kv=.90+R()*.2,q=c.map(k=>k*sh*kv),id=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>{const X=x+(u[0]*i+v[0]*j)*s,Y=y+(u[1]*i+v[1]*j)*s,W=z+(u[2]*i+v[2]*j)*s,w=u.map((_,k)=>u[k]*i+v[k]*j);let n=[(X-cx)*.45+w[0]*.9,(Y-cy)*.5+.5+w[1]*.9,(W-cz)*.45+w[2]*.9];const l=Math.hypot(...n)||1;return g.v(X,Y,W,n[0]/l,n[1]/l,n[2]/l,q,{em:0,lu:[(i+1)/2,(j+1)/2]})});g.q(...id)};
  if(ty===3){g.rod([0,0,0],[0,10.5,0],.22,.03,6,br,A1);const c=hex(0x3a4f2e);const N=far?26:230;for(let i=0;i<N;i++){const t=(i+R())/N,y=1.6+t*9.2,rr=2.3*(1-t)**.8*(.55+.5*R()),a=i*2.4;card(Math.sin(a)*rr,y,Math.cos(a)*rr,(far?1.3:.6)*(1-t*.5),c,0,y-1.2,0)}return g.make()}
  if(ev){g.rod([0,0,0],[0,2.4,0],.12,.09,6,br,A1);const N=far?26:240;for(let i=0;i<N;i++){const b=i*2.4,e=Math.acos(1-2*(i+.5)/N),q=1.75*(.72+.3*R());card(Math.sin(b)*Math.sin(e)*q,3.6+Math.cos(e)*q*1.15,Math.cos(b)*Math.sin(e)*q,far?1:.46,ev,0,2.9,0)}return g.make()}
  // 幹 → 大枝 → 小枝と枝分かれさせ、枝先に葉の束をつける
  const cs=(ty===0?[0xa87434,0x9c6a30,0xb08a3e,0x8d6f34]:ty===1?[0x9c4630,0xa8622f,0x8f6a34,0x98502f]:[0x6f6a30,0x7a5f2c,0x5f652f,0x826530]).map(v=>hex(v)),h=[2.7,1.9,2.6][ty],top=[9.4,5.9,8][ty],sp=[4.1,2.7,2.6][ty],cy=h+(top-h)*.55,tips=[];g.rod([0,-.3,0],[0,h*.55,0],.33,.23,far?5:10,br,A1);g.rod([0,h*.55,0],[0,h+.2,0],.23,.20,far?5:10,br,A1);
  const grow=(p,az,el,l,r,d)=>{const q=[p[0]+Math.sin(az)*Math.cos(el)*l,p[1]+Math.sin(el)*l,p[2]+Math.cos(az)*Math.cos(el)*l];if(!far||d<1)g.rod(p,q,r,r*.62,d<1?7:4,br,A1);if(d>1){tips.push([q,az]);return}const n=d?3:4;for(let i=0;i<n;i++)grow(q,az+(i-(n-1)/2)*(d?.75:.62)+(R()-.5)*.35,clamp(el+(R()-.45)*.55,.1,1.45),l*(d?.72:.66)*(.8+R()*.4),r*.55,d+1);if(d)tips.push([q,az])};
  const nb=ty===0?6:5;for(let i=0;i<nb;i++){const az=i/nb*6.283+R()*.5,el=ty===2?1.0+R()*.35:.78+R()*.35;grow([0,h-(i%3)*.25,0],az,el,(top-h)*.42*(.85+R()*.3),.13,0)}grow([0,h,0],R()*6,1.4,(top-h)*.45,.14,0);
  tips.forEach(([p],i)=>{const c0=cs[(i/5|0)%4],c1=cs[(i/5+1|0)%4],f=R(),c=c0.map((v,j)=>mix(v,c1[j],f*.7)),k=far?(i%3===0?1:0):ty===0?6:5;for(let j=0;j<k;j++){const q=far?.5:.62;card(p[0]+(R()-.5)*2*q,p[1]+(R()-.4)*1.5*q,p[2]+(R()-.5)*2*q,far?1.45:.50+R()*.22,c,0,cy-1,0)}});return g.make()};
 for(let t=0;t<5;t++)TG.push([mk(t),mk(t,1)])}
function trees(c,t,out){const by=[[],[],[],[],[]],pg=[];for(const o of tt[t]||[]){by[o.ty].push(o);if(o.pg)pg.push(o)}const m=new T.Matrix4,q=new T.Quaternion,e=new T.Euler,co=new T.Color;by.forEach((l,k)=>{if(!l.length)return;const mk=g=>{const I=new T.InstancedMesh(g,TM,l.length);l.forEach((o,i)=>{m.compose(new T.Vector3(o.x,o.y??gh(o.x,o.z),o.z),q.setFromEuler(e.set(0,o.a,0)),new T.Vector3(o.s,o.s*(.9+o.v*.25),o.s));I.setMatrixAt(i,m);const v=.8+.4*o.v;co.setRGB(v*(1.02+.1*Math.sin(o.a*9)),v,v*(1-.1*Math.sin(o.a*9)));if(o.co){co.r*=o.co[0];co.g*=o.co[1];co.b*=o.co[2]}I.setColorAt(i,co)});I.computeBoundingSphere();I.castShadow=true;I.customDepthMaterial=M.leafDepth;return I};const a=mk(TG[k][0]),b=mk(TG[k][1]);b.castShadow=false;c.t0.push(a);c.t1.push(b);out.add(a,b)});
 if(pg.length){const p=[],s=[],R=rng(t);for(const o of pg){const y=gh(o.x,o.z);for(let i=0;i<150;i++){const a=R()*6.28,h=R(),r=(i<45?.35:mix(1.2,3.6,Math.sqrt(R()))*Math.sin(Math.PI*mix(.2,.9,h)))*o.s;p.push(o.x+Math.sin(a)*r,y+(i<45?.6+h*3.2:3.2+h*6.6)*o.s,o.z+Math.cos(a)*r);s.push(R())}}const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('s',new T.Float32BufferAttribute(s,1));const P=new T.Points(g,pagMat);c.pag=P;out.add(P)}}
export const pagMat=M.mrt(new T.ShaderMaterial({uniforms:{uPag:M.U.uPag,uTime:M.U.uTime,uPx:{value:800}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:'attribute float s;uniform float uTime,uPx;varying float v;void main(){vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;v=.65+.35*sin(uTime*(1.+s*2.)+s*40.);gl_PointSize=clamp(uPx*.16/-p.z,1.2,14.);}',fragmentShader:'uniform float uPag;varying float v;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,d);gl_FragColor=vec4(vec3(1.,.66,.25)*a*a*v*5.*uPag,1.);}'}));

function arcadeRoof(c,out){const g=new Geo,f=new Geo({em:1}),E={em:0},w=[.8,.88,.9],k=hex(0xd8d5cc);for(const e of arcades){if(AR.has(e))continue;let pv=null;const n=Math.ceil(e.len/5);for(let i=0;i<=n;i++){const q=along(e,e.len*i/n),x=q.x,z=q.z;const inT=tileOf(x,z)===c.id;const y=gh(x,z)+8.5,L=[q.dz,-q.dx],P=[];for(let j=0;j<=8;j++){const a=mix(-1,1,j/8),o=a*6,h=2.6*(1-a*a);P.push([x+L[0]*o,y+h,z+L[1]*o])}
   if(pv&&inT)for(let j=0;j<8;j++)g.quad(pv[j],P[j],P[j+1],pv[j+1],w);if(inT){for(let j=0;j<8;j++)f.rod(P[j],P[j+1],.07,.07,4,k,E);if(i%2===0){for(const s of[P[0],P[8]])f.rod([s[0],y-8.6,s[2]],s,.13,.11,6,k,E);const yaw=Math.atan2(q.dx,q.dz);f.rod(P[0],P[8],.04,.04,4,k,E);f.box(x,y-.7,z,3.4,.16,.16,[1,.93,.8],{em:.6},yaw);const bc=hex([0xb3261e,0x1f4e79,0xe0a52a,0x2f6b45][i/2&3]);for(const s of[-3.6,3.6])f.box(x+L[0]*s,y-1.6,z+L[1]*s,.9,2,.04,bc,{em:.03},yaw)}}pv=P}}
 if(g.count){const m=new T.Mesh(g.make(),M.roofGlass);m.renderOrder=3;out.add(m);const o=new T.Mesh(f.make(),M.props);o.castShadow=true;out.add(o)}}

// 塀の当たり判定と、近くの家だけに付ける細部
export const fence=(l,y0,y1)=>{const xs=l.map(q=>q[0]),zs=l.map(q=>q[1]);addTo(grid,Math.min(...xs)-.1,Math.min(...zs)-.1,Math.max(...xs)+.1,Math.max(...zs)+.1,{l,y0,y1})};
export const makeFences=keep=>NW.fences((x,z)=>keep.some(k=>d2(x,z,k[0],k[1])<k[2])||KO.clear.some(k=>d2(x,z,k[0],k[1])<k[2])||ME.clear.some(k=>d2(x,z,k[0],k[1])<k[2]));
export const slotsAt=(x,z)=>{const o=[];for(const i of[-TS,0,TS])for(const j of[-TS,0,TS]){const t=tileOf(x+i,z+j);if(t>=0&&chunks.get(t)?.full)o.push(...NW.slots(t,polys[t],tb[t]))}return o};
const small=m=>{m.layers.set(1);return m};
function*yard(c){const g=new Geo({em:1});let n=0;for(const b of tb[c.id]||[])if(NW.isHouse(b)&&!SD.SKIP.has(b.i)&&!b.open){NW.house(b,g);if(++n%6===0)yield}const lg=new Geo({em:1,lu:2});NW.yards(c.id,g,lg);yield;if(!c.full){return}c.ya=new T.Group;if(g.count){const m=small(new T.Mesh(g.make(),M.props));m.castShadow=m.receiveShadow=true;c.ya.add(m)}if(lg.count){const m=small(new T.Mesh(lg.make(),M.leaf));m.castShadow=true;m.customDepthMaterial=M.leafDepth;c.ya.add(m)}group.add(c.ya)}
export const Q={near:420,far:1500,wood:1};
function*build(c){const t=c.id,ps=polys[t]||[],out=new T.Group;raster(c,ps);yield;
 {const g=new Geo({gm:1}),x=c.x0,z=c.z0;for(let i=0;i<TS/GR;i++)for(let j=0;j<TS/GR;j++){const a=[x+i*GR,z+j*GR],b=[a[0]+GR,a[1]],d=[a[0]+GR,a[1]+GR],e=[a[0],a[1]+GR];drape(g,a,b,d,9,-.07);drape(g,a,d,e,9,-.07)}const m=new T.Mesh(g.make(),M.base);m.receiveShadow=true;out.add(m)}yield;
 const g=new Geo({gm:1}),w=new Geo({gm:1});for(const q of ps){const e=earcut(q.rs);for(const f of e.f)q.k===3?drape(w,e.v[f[0]],e.v[f[1]],e.v[f[2]],3,0,wl):drape(g,e.v[f[0]],e.v[f[1]],e.v[f[2]],q.k,q.k===1?.14:q.k>3?-.02:0);
  if(q.k===1)for(const r of q.rs)for(let i=0;i<r.length;i++){const a=r[i],b=r[(i+1)%r.length],l=d2(...a,...b);if(l<.05)continue;const nx=(b[1]-a[1])/l,nz=-(b[0]-a[0])/l;if(Math.abs(nx)>.999&&Math.abs((a[0]-c.x0)%TS)<.06||Math.abs(nz)>.999&&Math.abs((a[1]-c.z0)%TS)<.06)continue;const n=Math.ceil(l/8);for(let k=0;k<n;k++){const p=[mix(a[0],b[0],k/n),mix(a[1],b[1],k/n)],s=[mix(a[0],b[0],(k+1)/n),mix(a[1],b[1],(k+1)/n)],y=gh(...p),v=gh(...s),K={gm:1};const o=[[p[0],y+.14,p[1]],[s[0],v+.14,s[1]],[s[0],v-.08,s[1]],[p[0],y-.08,p[1]]];g.quad(o[0],o[1],o[2],o[3],[1,1,1],K);g.quad(o[3],o[2],o[1],o[0],[1,1,1],K)}}}
 {const m=new T.Mesh(g.make(),M.ground);m.receiveShadow=true;out.add(m);if(w.count)out.add(new T.Mesh(w.make(),M.water))}yield;
 {const g=new Geo;for(const e of tileEdges(t))marks(g,e);if(g.count){const m=small(new T.Mesh(g.make(),M.paint));m.receiveShadow=true;out.add(m);c.near.push(m)}}yield;
 const bg=new Geo({bi:4,bu:2}),sg=new Geo({su:2,sf:1,sg:1}),fr=new Geo({ak:4,au:2});let n=0;for(const b of tb[t]||[]){FR=fr;building(b,bg,1,sg);if(b.solo&&b.os&&!SD.SKIP.has(b.i)&&!b.open)for(const l of b.os.w.values())for(const s of l)if(s.sg&&!KO.own(b,{x:(s.f.a[0]+s.f.q[0])/2,z:(s.f.a[1]+s.f.q[1])/2}))shopFront(s,b,s.f,Math.min(s.f.l-.3,l.length>1?s.m-.1:7.5),sg,2.66);FR=null;if(++n%30===0)yield}
 if(fr.count){const m=small(new T.Mesh(fr.make(),M.arch));m.castShadow=m.receiveShadow=true;out.add(m);c.near.push(m)}
 if(bg.count){const m=new T.Mesh(bg.make(),M.wall);m.castShadow=m.receiveShadow=true;out.add(m)}yield;if(sg.count){const m=new T.Mesh(sg.make(),M.sign);m.castShadow=false;out.add(m)}
 {const p=new Geo({em:1}),wi=[];propsOf(p,wi,t);if(p.count){const m=small(new T.Mesh(p.make(),M.props));m.castShadow=true;out.add(m);c.near.push(m)}if(wi.length){const q=new T.BufferGeometry;q.setAttribute('position',new T.Float32BufferAttribute(wi,3));const m=small(new T.LineSegments(q,wireMat));out.add(m);c.wire=m}}yield;
 trees(c,t,out);arcadeRoof(c,out);c.full=out;group.add(out);if(c.lo){c.lo.visible=false}}
const wireMat=M.mrt(new T.LineBasicMaterial({color:0x08090a}));
const te=[];function tileEdges(t){if(!te.length)for(const e of edges){const q=along(e,e.len/2),k=tileOf(q.x,q.z);(te[k]||(te[k]=[])).push(e)}return te[t]||[]}
const drop=o=>{group.remove(o);o.traverse(m=>{if(m.isInstancedMesh)m.dispose();else if(m.geometry)m.geometry.dispose()})};
function low(c){const g=new Geo({bi:4,bu:2});for(const b of tb[c.id]||[])if(b.h>4.5||b.area>120)building(b,g,0);c.lo=new T.Group;if(g.count){const m=new T.Mesh(g.make(),M.wall);m.userData.nocam=1;c.lo.add(m)}group.add(c.lo)}
let job=null,busy=null;
// 近いタイルから順に、1フレームにつき ms ミリ秒まで組み立てる
export function stream(x,z,ms){if(!TG.length)treeGeos();const t0=performance.now();let want=[];for(let j=0;j<NTZ;j++)for(let i=0;i<NTX;i++){const id=j*NTX+i,x0=B.x0+i*TS,z0=B.z0+j*TS,d=Math.hypot(Math.max(x0-x,0,x-x0-TS),Math.max(z0-z,0,z-z0-TS));let c=chunks.get(id);if(!c)chunks.set(id,c={id,x0,z0,near:[],t0:[],t1:[]});c.d=d;
   if(d<Q.near&&!c.full&&c!==busy)want.push(c);else if(d<Q.far&&!c.full&&!c.lo)want.push(c);if(c.ya&&d>300){drop(c.ya);c.ya=null}if(c.full&&!c.ya&&d<170&&c!==busy)want.push(c);if(d>Q.near+160&&c.full){drop(c.full);c.full=null;c.ras=null;c.near=[];c.t0=[];c.t1=[];c.wire=c.pag=null;if(c.lo)c.lo.visible=true}
   if(c.full){const n=d<130;for(const m of c.t0)m.visible=n;for(const m of c.t1)m.visible=!n;for(const m of c.near)m.visible=d<300;if(c.wire)c.wire.visible=d<150;if(c.pag)c.pag.visible=M.U.uPag.value>.01}}
 want.sort((a,b)=>a.d-b.d);do{if(job){if(job.next().done){busy=null;job=null}continue}const c=want.shift();if(!c)break;if(c.full){busy=c;job=yard(c)}else if(c.d<Q.near){busy=c;job=build(c)}else low(c)}while(performance.now()-t0<ms);
 let left=0;for(const c of chunks.values())if(c.d<Q.near&&!c.full)left++;return left}
export const deckTop=deckY;
