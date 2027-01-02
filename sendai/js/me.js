// 視点の当たり判定。描いている面そのもの (建物・店内・駅・学食・看板・街の設備) を、画面側へ渡す直前に控えておき、
// カメラの球がどの面にも触れない所までしか引かないようにする。面は4mの升に分け、1cm刻みの整数で持つ
import {T,clamp} from './util.js';
import * as M from './mats.js';
import * as SD from './sendai.js';
const CS=4,CU=100,OK=new Set([M.arch,M.archIn,M.archRoom,M.glassPane,M.props,M.wall,M.sign]),L=new Map,Q=[];let gh=()=>0,deck=()=>-1e9,last=-1;
// 板1枚だけの文字やのれん (atlas.js) は、素材の名前では見分けられないので、貼り絵つきの静止した面として拾う
const want=o=>o.isMesh&&!o.isInstancedMesh&&!o.userData.nocam&&!o.geometry.userData.me&&o.geometry.index&&(OK.has(o.material)||o.geometry.attributes.rv||o.material.isMeshStandardMaterial&&o.material.map&&(o.material.side===T.DoubleSide||o.material.userData.eye));
function grab(o){const g=o.geometry;g.userData.me=1;const p=g.attributes.position?.array,i=g.index?.array;if(!p||!i)return;o.updateWorldMatrix(true,false);if(!g.boundingSphere)g.computeBoundingSphere();const s=g.boundingSphere,r={o,p,i,m:o.matrixWorld.elements.slice(),all:o.material===M.archIn||o.material===M.archRoom||!!(o.material.map&&!g.attributes.rv)||o.material===M.glassPane&&s.radius<20,x:0,z:0,R:s.radius,c:null};const c=s.center.clone().applyMatrix4(o.matrixWorld);r.x=c.x;r.z=c.z;Q.push(r);L.set(g,r);const f=()=>{g.removeEventListener('dispose',f);r.dead=1;r.p=r.i=r.c=r.D=r.I=null;L.delete(g)};g.addEventListener('dispose',f)}
// 1つのまとまりを升に分ける。手の届かない高さの面と、2cmほどの細かい面は捨てる
const t9=new Float64Array(9);let bufN=0,bufC=new Int32Array(1<<16),bufT=new Int32Array(1<<16);
function*build(r){const{p,i,m}=r,sm=r.all?.015:.05,id=m[0]===1&&m[5]===1&&m[10]===1&&!m[12]&&!m[13]&&!m[14],n=i.length,cnt=new Map;bufN=0;const V=id?p:new Float32Array(p.length);if(!id)for(let k=0;k<p.length;k+=3){const x=p[k],y=p[k+1],z=p[k+2];V[k]=m[0]*x+m[4]*y+m[8]*z+m[12];V[k+1]=m[1]*x+m[5]*y+m[9]*z+m[13];V[k+2]=m[2]*x+m[6]*y+m[10]*z+m[14]}
 const hc=new Map,lim=(x,z)=>{const a=Math.floor(x/8),b=Math.floor(z/8),k=a*65536+b;let v=hc.get(k);if(v===undefined){const X=a*8+4,Z=b*8+4,q=SD.platY(X,Z);hc.set(k,v=Math.max(gh(X,Z)+14,deck(X,Z)+8,q+9))}return v};
 let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,y0=1e9,y1=-1e9;const put=(cx,cz,t)=>{const k=cx*65536+cz;if(bufN===bufC.length){const a=new Int32Array(bufN*2),b=new Int32Array(bufN*2);a.set(bufC);b.set(bufT);bufC=a;bufT=b}bufC[bufN]=k;bufT[bufN++]=t;cnt.set(k,(cnt.get(k)||0)+1)};
 for(let k=0;k<n;k+=3){if(k%1800===0)yield;const a=i[k]*3,b=i[k+1]*3,c=i[k+2]*3,ax=V[a],ay=V[a+1],az=V[a+2],bx=V[b],by=V[b+1],bz=V[b+2],qx=V[c],qy=V[c+1],qz=V[c+2],lx=Math.min(ax,bx,qx),hx=Math.max(ax,bx,qx),lz=Math.min(az,bz,qz),hz=Math.max(az,bz,qz),ly=Math.min(ay,by,qy),hy=Math.max(ay,by,qy);
  if(hx-lx<sm&&hz-lz<sm&&hy-ly<sm||!(hx-lx<300&&hz-lz<300)||ly<-50||!r.all&&ly>lim((lx+hx)/2,(lz+hz)/2))continue;
  x0=Math.min(x0,lx);x1=Math.max(x1,hx);z0=Math.min(z0,lz);z1=Math.max(z1,hz);y0=Math.min(y0,ly);y1=Math.max(y1,hy);const c0=Math.floor(lx/CS),c1=Math.floor(hx/CS),d0=Math.floor(lz/CS),d1=Math.floor(hz/CS);if(c0===c1&&d0===d1){put(c0,d0,k);continue}
  for(let j=d0;j<=d1;j++){const s=j*CS-.01,e=s+CS+.02;let u0=1e9,u1=-1e9;const E=(px,pz,rx,rz)=>{let f=0,g=1;const d=rz-pz;if(Math.abs(d)<1e-9){if(pz<s||pz>e)return}else{const a=(s-pz)/d,b=(e-pz)/d;f=Math.max(f,Math.min(a,b));g=Math.min(g,Math.max(a,b));if(f>g)return}const a=px+(rx-px)*f,b=px+(rx-px)*g;u0=Math.min(u0,a,b);u1=Math.max(u1,a,b)};E(ax,az,bx,bz);E(bx,bz,qx,qz);E(qx,qz,ax,az);for(let q=Math.floor((u0-.01)/CS);q<=Math.floor((u1+.01)/CS);q++)put(q,j,k)}}
 const C=new Map,num=new Map;let o=0;for(const[k,v]of cnt){C.set(k,[o,0]);o+=v}for(let q=0;q<bufN;q++){if(q%6000===0)yield;if(!num.has(bufT[q]))num.set(bufT[q],num.size)}
 // D: 面1枚につき12個 (角3つの座標・細いか・もとの升x,z)、I: 升ごとの面の番号
 const D=new Int16Array(num.size*12),I=num.size>65535?new Uint32Array(o):new Uint16Array(o);for(let q=0;q<bufN;q++){if(q%6000===0)yield;const e=C.get(bufC[q]);I[e[0]+e[1]++]=num.get(bufT[q])}
 for(const[t,g]of num){if(g%1500===0)yield;const w=g*12;for(let j=0;j<3;j++){const a=i[t+j]*3;t9[j*3]=V[a];t9[j*3+1]=V[a+1];t9[j*3+2]=V[a+2]}const cx=Math.floor(t9[0]/CS),cz=Math.floor(t9[2]/CS);D[w+10]=cx;D[w+11]=cz;for(let j=0;j<3;j++){D[w+j*3]=Math.round((t9[j*3]-cx*CS)*CU);D[w+j*3+1]=Math.round(t9[j*3+1]*CU);D[w+j*3+2]=Math.round((t9[j*3+2]-cz*CS)*CU)}
  // 細い物 (柱・手すり・椅子の脚) は、間に入っても見えるので引き寄せない。カメラがそこに重なるときだけよける
  const ux=t9[3]-t9[0],uy=t9[4]-t9[1],uz=t9[5]-t9[2],vx=t9[6]-t9[0],vy=t9[7]-t9[1],vz=t9[8]-t9[2],A=Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx),l=Math.max(Math.hypot(ux,uy,uz),Math.hypot(vx,vy,vz),Math.hypot(ux-vx,uy-vy,uz-vz));D[w+9]=A/l<.24?1:0}
 r.p=r.i=null;if(!o){r.c=null;r.none=1;return}r.c=C;r.D=D;r.I=I;r.b=[x0,x1,z0,z1,y0,y1]}
export function init(scene,o){gh=o.gh;deck=o.deck||deck;scene.onBeforeRender=()=>sweep(scene)}
const walk=o=>{if(o.userData.nocam)return;if(o.isMesh){if(want(o))grab(o)}for(const c of o.children)walk(c)};
// 新しく描かれる物を見つける (1枚の絵につき1回)
export function sweep(scene){const n=performance.now();if(n-last<4)return;last=n;walk(scene)}
// 近い物から順に、ms ミリ秒まで片づける
let job=null,jr=null;
export function work(x,z,ms,scene){if(scene)sweep(scene);if(!Q.length&&!job)return 0;const t0=performance.now(),D=r=>Math.hypot(r.x-x,r.z-z),d=r=>r.dead?-1e9:D(r)-Math.min(r.R,12),here=r=>!r.dead&&r.all&&r.R<40&&D(r)<r.R+4;
 // いま入った店や部屋は、ほかを止めてでも先に全部片づける
 for(let i=Q.length-1;i>=0;i--){const r=Q[i];if(r===jr||!here(r))continue;Q.splice(i,1);if(job&&jr!==r){if(!jr.dead)Q.push(jr);job=null}for(const _ of build(r));}
 if(Q.length)Q.sort((a,b)=>d(b)-d(a));
 do{if(!job){jr=Q.pop();if(!jr)break;if(jr.dead)continue;job=build(jr)}if(jr.dead||job.next().done){job=null;jr=null}}while(performance.now()-t0<ms);return Q.length+(job?1:0)}
const seen=o=>{for(;o;o=o.parent)if(!o.visible)return false;return true};
// ---------- 距離 ----------
let cap=4096,P=new Float32Array(cap*9),F=new Uint8Array(cap),B=new Float32Array(cap),B2=new Float32Array(cap),N=0,nx=0,ny=0,nz=0;
// 点と三角形の最短距離。いちばん近い点を nx,ny,nz に
function dist(j,x,y,z){j*=9;const ax=P[j],ay=P[j+1],az=P[j+2],bx=P[j+3]-ax,by=P[j+4]-ay,bz=P[j+5]-az,cx=P[j+6]-ax,cy=P[j+7]-ay,cz=P[j+8]-az,px=x-ax,py=y-ay,pz=z-az;let u=0,v=0;const d1=bx*px+by*py+bz*pz,d2=cx*px+cy*py+cz*pz;if(d1>0||d2>0){const bb=bx*bx+by*by+bz*bz,bc=bx*cx+by*cy+bz*cz,cc=cx*cx+cy*cy+cz*cz,d3=d1-bb,d4=d2-bc,d5=d1-bc,d6=d2-cc;if(d3>=0&&d4<=d3)u=1;else if(d6>=0&&d5<=d6)v=1;else{const vc=d1*d4-d3*d2,vb=d5*d2-d1*d6,va=d3*d6-d5*d4;if(vc<=0&&d1>=0&&d3<=0)u=d1/(d1-d3);else if(vb<=0&&d2>=0&&d6<=0)v=d2/(d2-d6);else if(va<=0&&d4-d3>=0&&d5-d6>=0){v=(d4-d3)/(d4-d3+d5-d6);u=1-v}else{const k=1/(va+vb+vc);u=vb*k;v=vc*k}}}
 nx=ax+bx*u+cx*v;ny=ay+by*u+cy*v;nz=az+bz*u+cz*v;return Math.hypot(x-nx,y-ny,z-nz)}
// 線分 a→b のまわり R m にある面を集める
function near(ax,ay,az,bx,by,bz,R){N=0;const x0=Math.min(ax,bx)-R,x1=Math.max(ax,bx)+R,y0=Math.min(ay,by)-R,y1=Math.max(ay,by)+R,z0=Math.min(az,bz)-R,z1=Math.max(az,bz)+R,dx=bx-ax,dy=by-ay,dz=bz-az,ll=dx*dx+dy*dy+dz*dz||1e-9;
 for(const r of L.values()){if(!r.c)continue;const q=r.b,M4=r.o.matrixWorld.elements,mx=M4[12]-r.m[12],my=M4[13]-r.m[13],mz=M4[14]-r.m[14];if(q[0]+mx>x1||q[1]+mx<x0||q[2]+mz>z1||q[3]+mz<z0||q[4]+my>y1||q[5]+my<y0||!seen(r.o))continue;const c0=Math.floor((x0-mx)/CS),c1=Math.floor((x1-mx)/CS),d0=Math.floor((z0-mz)/CS),d1=Math.floor((z1-mz)/CS);const D=r.D,I=r.I;for(let i=c0;i<=c1;i++)for(let j=d0;j<=d1;j++){const e=r.c.get(i*65536+j);if(!e)continue;const Y0=(y0-my)*CU,Y1=(y1-my)*CU;
  for(let n=e[0],E=n+e[1];n<E;n++){const w=I[n]*12,ox=D[w+10]*CS+mx,oz=D[w+11]*CS+mz,X0=(x0-ox)*CU,X1=(x1-ox)*CU,Z0=(z0-oz)*CU,Z1=(z1-oz)*CU,a=D[w],b=D[w+1],c=D[w+2],f=D[w+3],g=D[w+4],h=D[w+5],k=D[w+6],l=D[w+7],m=D[w+8];if(a<X0&&f<X0&&k<X0||a>X1&&f>X1&&k>X1||b<Y0&&g<Y0&&l<Y0||b>Y1&&g>Y1&&l>Y1||c<Z0&&h<Z0&&m<Z0||c>Z1&&h>Z1&&m>Z1)continue;
   // 三角形を包む球が線分から遠ければ捨てる
   const sx=(a+f+k)/300+ox,sy=(b+g+l)/300+my,sz=(c+h+m)/300+oz,t=clamp(((sx-ax)*dx+(sy-ay)*dy+(sz-az)*dz)/ll),px=sx-ax-dx*t,py=sy-ay-dy*t,pz=sz-az-dz*t;const A=a/CU+ox-sx,A2=b/CU+my-sy,A3=c/CU+oz-sz,F1=f/CU+ox-sx,F2=g/CU+my-sy,F3=h/CU+oz-sz,K1=k/CU+ox-sx,K2=l/CU+my-sy,K3=m/CU+oz-sz,rr=Math.sqrt(Math.max(A*A+A2*A2+A3*A3,F1*F1+F2*F2+F3*F3,K1*K1+K2*K2+K3*K3))+R;if(px*px+py*py+pz*pz>rr*rr)continue;
   if(N===cap){cap*=2;const p=new Float32Array(cap*9),q_=new Uint8Array(cap);p.set(P);q_.set(F);P=p;F=q_;B=new Float32Array(cap);B2=new Float32Array(cap)}const o=N*9;P[o]=a/CU+ox;P[o+1]=b/CU+my;P[o+2]=c/CU+oz;P[o+3]=f/CU+ox;P[o+4]=g/CU+my;P[o+5]=h/CU+oz;P[o+6]=k/CU+ox;P[o+7]=l/CU+my;P[o+8]=m/CU+oz;F[N++]=D[w+9]}}}
 return N}
// 車は向きのある箱。車どうしの間にカメラが入ったときだけよける
const carD=(c,x,y,z)=>{const s=Math.sin(c.yaw),k=Math.cos(c.yaw),dx=x-c.x,dz=z-c.z;return Math.hypot(Math.max(0,Math.abs(dx*s+dz*k)-c.s.L/2),Math.max(0,c.y-y,y-c.y-c.s.H),Math.max(0,Math.abs(dx*k-dz*s)-c.s.W/2))};
export const out={t:0,clr:9,n:0};
// a から b へ半径 R の球を動かし、面に触れずに進める距離 t と、そこでの面までのすき間 clr
export function cast(ax,ay,az,bx,by,bz,R,cars){let dx=bx-ax,dy=by-ay,dz=bz-az;const len=Math.hypot(dx,dy,dz);if(len>1e-6){dx/=len;dy/=len;dz/=len}near(ax,ay,az,bx,by,bz,R+.02);out.n=N;B.fill(-1,0,N);let t=0,r=R,hx=0,hy=0,hz=0;
 const min=(all,t,x,y,z,lim)=>{let d=lim;for(let i=0;i<N;i++){if(!all&&F[i])continue;if(B[i]>=0&&B[i]-Math.abs(t-B2[i])>=d)continue;const q=dist(i,x,y,z);B[i]=q;B2[i]=t;if(q<d){d=q;hx=nx;hy=ny;hz=nz}}return d};
 for(let k=0;k<90&&t<len;k++){const x=ax+dx*t,y=ay+dy*t,z=az+dz*t,d=min(0,t,x,y,z,R+1);if(k===0)r=clamp(d-.005,.04,R);const s=d-r;if(s<.006){const to=(hx-x)*dx+(hy-y)*dy+(hz-z)*dz;if(to>.03*d||d<.02)break;t+=.02;continue}t+=s}
 t=Math.min(t,len);const lst=cars||[];const clr=t=>{const x=ax+dx*t,y=ay+dy*t,z=az+dz*t;let d=min(1,t,x,y,z,R+.02);for(const c of lst)d=Math.min(d,carD(c,x,y,z));return d};
 let d=clr(t),b=t,bd=d;const w=Math.min(R*.8,.24);for(let q=t;bd<w&&q>0;){q=Math.max(0,q-Math.max(.04,(w-d)*.6));d=clr(q);if(d>bd+.01){bd=d;b=q}}
 out.t=b;out.clr=bd;return out}
// 頭が札や看板に重なっているとき、重なっていない所へ基点をずらす (体の太さより内側だけ。壁の向こうへは出ない)
const TRY=[[0,0],[0,.25],[0,-.25],[0,-.5],...[0,-.35].flatMap(v=>[0,1,2,3,4,5,6,7].map(i=>[i*Math.PI/4,v,.24]))];
export function free(x,y,z,R=.16){near(x,y,z,x,y,z,.95);const c=(x,y,z)=>{let d=9;for(let i=0;i<N;i++)d=Math.min(d,dist(i,x,y,z));return d};let b=[x,y,z],m=c(x,y,z);if(m>=R)return b;for(const[a,v,r]of TRY){const q=r?[x+Math.sin(a)*r,y+v,z+Math.cos(a)*r]:[x,y+v,z],d=c(...q);if(d>m+.01){m=d;b=q;if(d>=R)break}}return b}
// いまのカメラの手前の切れ目を、まわりのすき間に合わせる (会話・題名・家えらび・模様替え用)
export function fit(cam){const q=cam.position,a=cast(q.x,q.y,q.z,q.x,q.y,q.z,.34),t=Math.tan(cam.fov*Math.PI/360);cam.near=clamp((a.clr-.01)/Math.sqrt(1+t*t*(1+cam.aspect*cam.aspect)),.03,.18);cam.updateProjectionMatrix()}
export const recs=()=>L.values();
export const stat=()=>{let n=0,b=0;for(const r of L.values())if(r.D){n+=r.D.length/12;b+=r.D.byteLength+r.I.byteLength+r.c.size*90}return{まとまり:L.size,面:n,MB:+(b/1e6).toFixed(1),待ち:Q.length}};
