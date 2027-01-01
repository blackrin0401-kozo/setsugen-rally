// 店1軒ごとの位置。地図の座標をいちばん近い「道に向いた壁」に移し、1階の間口・上の階・入口を決める
// 看板 (city.js)、アーケード (arcade.js)、国分町 (koku.js) の店先も、使える店と地図の印も、ここの位置を使う
import {K,KN} from './kind.js';
import {data,n as N} from './omise-data.js';
import {names} from './name-data.js';
import {clamp} from './util.js';
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d),S_=s=>new Set(s.split(' ').map(n=>K[n]));
// 1階にあることが多い業種。階が書いていない店をどこに置くかに使う
const LOW=S_('コンビニ スーパー ドラッグ 食料品 ベーカリー ファストフード 銀行 郵便 自動車 百円 洗濯 花・雑貨 家具・工具 電器 酒 眼鏡 商業施設 カフェ 食堂 中華 衣料'),MID=S_('寿司 焼肉 レストラン 宝飾 不動産 旅行 動物 本・趣味 美容 居酒屋');
export const FOOD=S_('食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン'),USE=S_('コンビニ スーパー ドラッグ 食料品 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 美容 整体 ホテル 家具・工具');
let IN=null;export const doors=[],list=[];const G=new Map,CS=24,ky=(x,z)=>Math.floor(x/CS)*9973+Math.floor(z/CS);
// 正面: 道に向いた壁を、よい順に。大きい店は駐車場のむこうの道まで見る
export const fronts=(b,nearEdge)=>{const l=[],n=b.p.length;for(let i=0;i<n;i++){const a=b.p[i],q=b.p[(i+1)%n],L=d2(...a,...q);if(L<2.8)continue;const nx=(q[1]-a[1])/L,nz=-(q[0]-a[0])/L,x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,e=nearEdge(x+nx*6,z+nz*6,b.area>400?95:32,e=>e.c<8);if(!e)continue;const D=d2(e.x,e.z,x,z),dot=((e.x-x)*nx+(e.z-z)*nz)/(D||1);if(dot<.45)continue;l.push({i,a,q,l:L,nx,nz,x,z,D:Math.max(0,D-e.e.w/2-e.e.s),s:(Math.min(L,30)+3)/(6+D*(b.area>400?.45:1))*(e.e.c<=4?1.5:e.e.c===7?.7:1)*dot})}l.sort((a,b)=>b.s-a.s);return l};
const seg=(f,x,z)=>{const ux=(f.q[0]-f.a[0])/f.l,uz=(f.q[1]-f.a[1])/f.l,s=clamp((x-f.a[0])*ux+(z-f.a[1])*uz,0,f.l);return[s,d2(f.a[0]+ux*s,f.a[1]+uz*s,x,z)]};
const inf=d=>new Response(new Blob([Uint8Array.from(atob(d),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('deflate')));
// 名前: nm 正式な名前, sg 看板の字, sb 小さい字, key 系列 (mei.js), ft 書体
export async function load(){const[a,t]=await Promise.all([inf(data).arrayBuffer().then(b=>new Int32Array(b)),inf(names).text()]),L=t.split('\n');let i=0;for(let k=0;k<N;k++){i+=a[k];list.push({i,k:a[N+k],br:a[2*N+k],fl:a[3*N+k],x:a[4*N+k]/10,z:a[5*N+k]/10,gy:a[6*N+k]});const s=list[k],[n,m,b,y,f]=L[k].split('\t');if(n){s.nm=n;s.sg=m||n;s.sb=b||'';s.key=y||'';s.ft=+f||0;s.hs=[...s.sg].reduce((a,c)=>(a*33+c.charCodeAt(0))>>>0,5)}}}
// 看板に使う字 [角ゴシック, 極太, 筆]
export const chars=ST=>{const C=[new Set,new Set,new Set];for(const s of list)if(s.nm&&!ST[s.key]){for(const c of s.sg)C[s.ft].add(c);for(const c of s.sb)C[0].add(c)}for(const k in ST)for(const c of ST[k][0])C[ST[k][4]].add(c);return C.map(s=>[...s].join(''))}
// 建物ごとに割り当てる。b.os = {w:壁の番号→1階の店, up:上や地下の店, f:正面}
export function assign(blds,{nearEdge,skip,inBuilding}){IN=inBuilding;const by=new Map;for(const b of blds)by.set(b.i,b);let l=null;for(const s of list){const b=by.get(s.i);if(!b||b.open||b.uni||skip.has(b.i))continue;s.b=b;if(l?.b!==b){l={b,s:[]};b.os=l}l.s.push(s)}
 for(const b of blds){const o=b.os;if(!o)continue;const ok=f=>!IN(f.x+f.nx*1.1,f.z+f.nz*1.1)||!IN(f.a[0]*.8+f.q[0]*.2+f.nx*1.1,f.a[1]*.8+f.q[1]*.2+f.nz*1.1);let F=fronts(b,nearEdge).filter(ok);
  // 道に向いた壁がない(路地の奥など): すき間のある壁のうち、道に近いもの
  if(!F.length){const n=b.p.length;for(let i=0;i<n;i++){const a=b.p[i],q=b.p[(i+1)%n],l=d2(...a,...q);if(l<2)continue;const nx=(q[1]-a[1])/l,nz=-(q[0]-a[0])/l,x=(a[0]+q[0])/2,z=(a[1]+q[1])/2,e=nearEdge(x,z,60,()=>1),f={i,a,q,l,nx,nz,x,z,D:e?d2(e.x,e.z,x,z):60};f.s=-f.D+Math.min(l,8)*.5;if(ok(f))F.push(f)}F.sort((a,b)=>b.s-a.s)}if(!F.length){b.os=null;continue}o.f=F[0];o.w=new Map;o.up=[];if(b.solo&&b.area<350){const g=o.s.filter(s=>s.fl===0||s.fl===1);if(g.length>1)b.solo=false;else if(g.length&&g[0].k!==b.k&&LOW.has(g[0].k)){b.k=g[0].k;b.br=g[0].br}}const floors=Math.max(1,Math.round(b.h/3.3)),solo=b.solo,cap=new Map(F.map(f=>[f.i,Math.max(1,Math.floor(f.l/2.3))])),W=solo?F.slice(0,1):F;
  const g=[],pr=s=>s.fl===1?0:s.fl?9:s.k===b.k&&solo?0:LOW.has(s.k)?1:MID.has(s.k)?2:3;for(const s of o.s){if(s.fl>1||s.fl<0){o.up.push(s);continue}g.push(s)}g.sort((a,b)=>pr(a)-pr(b));
  for(const s of g){let best=null;if(!(pr(s)===3&&floors>2&&o.w.size))for(const f of W){if(cap.get(f.i)<1)continue;const[u,d]=seg(f,s.x,s.z),c=d+Math.min(f.D,12)*.5+(f.l<4?2:0);if(!best||c<best.c)best={c,f,u}}if(!best){if(floors>1)o.up.push(s);else{s.at=1;s.fl=1;o.up.push(s)}continue}cap.set(best.f.i,cap.get(best.f.i)-1);s.u=best.u;s.f=best.f;s.fl=1;const w=o.w.get(best.f.i);w?w.push(s):o.w.set(best.f.i,[s])}
  // 間口が重ならないように、順番を変えずにずらす
  for(const w of o.w.values()){const f=w[0].f,n=w.length,m=Math.min(4.4,f.l/n);w.sort((a,b)=>a.u-b.u);if(solo&&n===1)w[0].u=f.l/2;for(const s of w){s.m=m;s.u=clamp(s.u,m/2,f.l-m/2)}for(let t=0;t<30;t++)for(let j=0;j<n-1;j++){const q=m-(w[j+1].u-w[j].u);if(q>.001){w[j].u=Math.max(m/2,w[j].u-q/2);w[j+1].u=Math.min(f.l-m/2,w[j+1].u+q/2)}}for(let j=0;j<n;j++)if(n>1&&w[n-1].u-w[0].u>f.l-m+.01||j&&w[j].u-w[j-1].u<m-.05){w.forEach((s,i)=>s.u=f.l*(i+.5)/n);break}
   for(const s of w)put(s,f,s.u,b)}
  // 階のわからない店は、空いている階へ下から順に
  const used=new Map;for(const s of o.up)if(s.fl)used.set(s.fl,(used.get(s.fl)||0)+1);for(const s of o.up)if(!s.fl){let q=floors>1?2:1;const lim=Math.max(1,Math.floor(b.area/70));while(q<floors&&(used.get(q)||0)>=lim)q++;s.at=Math.min(q,floors);used.set(s.at,(used.get(s.at)||0)+1)}else s.at=s.fl;o.up.sort((a,b)=>a.at-b.at);
  // 上の階の店は、建物の入口の案内板から
  if(o.up.length){const f=o.f,w=o.w.get(f.i)||[];let u=f.l/2,q=-1;for(let t=.7;t<=f.l-.6;t+=.5){const d=Math.min(9,...w.map(s=>Math.abs(s.u-t)));if(d>q+.01){q=d;u=t}}put({lob:1,b,k:0,up:o.up},f,u,b)}}
 return doors.length}
function put(s,f,u,b){const ux=(f.q[0]-f.a[0])/f.l,uz=(f.q[1]-f.a[1])/f.l;s.nx=f.nx;s.nz=f.nz;for(const[v,h]of[[0,1.1],[0,.6],[.8,.9],[-.8,.9],[1.6,.8],[-1.6,.8]]){const t=clamp(u+v,.3,f.l-.3);s.dx=f.a[0]+ux*t+f.nx*h;s.dz=f.a[1]+uz*t+f.nz*h;if(!IN(s.dx,s.dz))break}if(IN(s.dx,s.dz))s.off=1;doors.push(s);const k=ky(s.dx,s.dz),l=G.get(k);l?l.push(s):G.set(k,[s])}
export const usable=s=>s.lob?s.up.some(u=>USE.has(u.k)):USE.has(s.k);
// まわりの店
export function around(x,z,r){const o=[];for(let i=Math.floor((x-r)/CS);i<=Math.floor((x+r)/CS);i++)for(let j=Math.floor((z-r)/CS);j<=Math.floor((z+r)/CS);j++)for(const s of G.get(i*9973+j)||[])if(d2(s.dx,s.dz,x,z)<r)o.push(s);return o}
export function near(x,z,r=2){let b=null,q=r;for(const s of around(x,z,r)){if(s.off||!usable(s))continue;const d=d2(s.dx,s.dz,x,z)+(s.lob?.3:0);if(d<q){q=d;b=s}}return b}
// 条件に合う、いちばん近い店
export const nearest=(x,z,ok)=>{let b=null,q=1e9;for(const s of doors){if(s.lob||s.off||!ok(s))continue;const d=d2(s.dx,s.dz,x,z);if(d<q){q=d;b=s}}return b};
// 壁 a→c の店。u は a からの長さ
export const onWall=(b,a)=>b.os?.w.get(b.p.indexOf(a))||[];
export const kname=s=>s.gy?'牛たん':KN[s.k];
