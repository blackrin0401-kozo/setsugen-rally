// Two real rally stages that run from one place to another: the old Usui Pass road (Gunma, asphalt, downhill) and a forest road in Rankoshi (Hokkaido, gravel).
// Road, ground and woods come from data of the Geospatial Information Authority of Japan (see usui-data.js and kamuy-data.js); walls, mirrors, tape,
// spectators and the brick viaduct are modelled here.
import * as U from './usui-data.js';
import * as K from './kamuy-data.js';
import {buildRoad} from './nord.js';
import {GB,mat,ss,rng} from './world.js';
const raw=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a};
// heights are kept as steps from cell to cell, woods as 4 bits a cell
function unpack(D){const{nx,nz}=D.GRID,d=new Int8Array(raw(D.DELTA).buffer),f=raw(D.WOODS),E=new Uint16Array(nx*nz),F=new Uint8Array(nx*nz);
 for(let j=0,v0=D.E0;j<nz;j++){let v=v0;for(let i=0;i<nx;i++){v+=d[j*nx+i];E[j*nx+i]=Math.round(v*D.QS*10+1000);if(!i)v0=v}}
 for(let i=0;i<nx*nz;i++)F[i]=(i&1?f[i>>1]&15:f[i>>1]>>4)*17;return{ELEV:E,FOREST:F}}
const plain={sand:[],solid:[],pave:()=>[],nokerb:1};
const man=(g,x,y,z,h,col)=>{const o=g.p.length/3,c=Math.cos(h),s=Math.sin(h);for(const[p,q]of[[-1,-1],[1,-1],[-1,1],[1,1]]){g.p.push(x+c*p*.34,y+.95+q*.92,z-s*p*.34);g.n.push(s,0,c);g.u.push(p,q);g.c.push(...col);g.m.push(.8,0,0,11)}g.i.push(o,o+1,o+2,o+2,o+1,o+3)};
const COAT=[[.55,.05,.05],[.70,.71,.72],[.05,.13,.40],[.05,.05,.06],[.68,.48,.07],[.06,.25,.14],[.50,.30,.12]];
// people along the outside of a bend, behind a tape
function crowd(w,g,a,b,i0,i1,s,n,seed){const q=rng(seed);for(let k=0;k<n;k++){const i=w.at(Math.round(i0+(i1-i0)*(k+q())/n)),o=s*(w.hw[i]+w.rl[i]+1.9+q()*2.6);if(i<a||i>=b)continue;const x=w.rx[i]-w.tz[i]*o,z=w.rz[i]+w.tx[i]*o,h=w.hint;w.hint=i;const y=w.height(x,z);w.hint=h;man(g,x,y-.1,z,Math.atan2(w.rx[i]-x,w.rz[i]-z),COAT[q()*7|0])}}
function tape(w,g,a,b,i0,i1,s,P,quad){const T=GB.T;for(let i=Math.max(a,i0);i<Math.min(b,i1);i+=3){const k=w.at(i),o=s*(w.hw[k]+w.rl[k]+.15),o2=s*(w.hw[w.at(i+3)]+w.rl[w.at(i+3)]+.15),p=P(i,o,.55);g.add(new T.CylinderGeometry(.025,.025,1.3,5),mat(...p),[.55,.42,.25],.8);
  for(let t=0;t<4;t++){const m=f=>{const u=P(i,o,.98),v=P(i+3,o2,.98),d=-.10*Math.sin(f*3.1416);return[u[0]+(v[0]-u[0])*f,u[1]+(v[1]-u[1])*f+d,u[2]+(v[2]-u[2])*f]},A=m(t/4),B=m((t+1)/4),up=(q,e)=>[q[0],q[1]+e,q[2]];quad(A,B,up(A,.09),up(B,.09),t%2?[.85,.86,.86]:[.75,.03,.03],.5,0)}}}

// ---- old Usui Pass road
const BR=[.42,.155,.095],ST=[.33,.33,.30],OR=[.90,.28,.02],VI={x:1221.2,z:-443.3,a:Math.atan2(1260.9-1181.6,-456+430.6),top:195.5,len:96};
export function buildUsui(T){let w;const hi=[];
 // how far the hillside stands above the road just outside it, smoothed along the road
 const side=(i,s)=>{const k=w.at(i);return hi[s>0?1:0][k>>2]};
 const edge=(w,g,i,s,P,quad)=>{const k=w.at(i);if(Math.abs(i-7812)<26&&s<0)return true;const h=side(i,s);if(h<2.1)return true;
  const H=Math.min(3.4,1.5+(h-2.1)*.45),k2=w.at(i+4),o=s*(w.hw[k]+w.rl[k]+.28),p=P(i,o,0),q=P(i+4,s*(w.hw[k2]+w.rl[k2]+.28),0),dx=q[0]-p[0],dz=q[2]-p[2],L=Math.hypot(dx,dz),len=L+.35;g.add(new T.BoxGeometry(.62,H+1,len),mat((p[0]+q[0])/2,(p[1]+q[1])/2+H/2-.5,(p[2]+q[2])/2,-Math.atan((q[1]-p[1])/Math.max(L,.5)),Math.atan2(dx,dz),0),ST,.9,0,0,20,[i%1000,0,i%1000+len,H+1]);return false};
 const chunk=(w,g,a,b,P,quad)=>{const W=[.60,.61,.58];
  // broken centre line
  for(let i=a-a%10;i<b;i+=10)for(let k=i;k<i+5;k++)if(k>=a&&k<b)quad(P(k,-.065,.028),P(k+1,-.065,.028),P(k,.065,.028),P(k+1,.065,.028),W,.5,0);
  // round mirrors on the outside of the tightest bends
  for(const q of w.notes)if(q.g<3&&q.mid>=a&&q.mid<b){const k=q.mid,s=-q.dir,o=s*(w.hw[k]+w.rl[k]+.55),p=P(k,o,0),y=p[1],h=Math.atan2(w.rx[w.at(k-16)]-p[0],w.rz[w.at(k-16)]-p[2]),M=mat(p[0],y,p[2],0,h,0),m=(...e)=>M.clone().multiply(mat(...e));
   g.add(new T.CylinderGeometry(.045,.045,3.7,8),m(0,1.5,0),OR,.45);g.add(new T.CylinderGeometry(.47,.47,.07,20),m(0,3.0,.10,Math.PI/2+.10),OR,.45);g.add(new T.CylinderGeometry(.42,.42,.02,20),m(0,3.0,.145,Math.PI/2+.10),[.72,.78,.84],.04,1);g.add(new T.BoxGeometry(.7,.03,.22),m(0,3.5,.14,.2),OR,.45)}
  tape(w,g,a,b,7770,7786,-1,P,quad);crowd(w,g,a,b,7852,7905,-1,16,5)};
 const landmarks=w=>{GB.T=T;const g=new GB,L=VI.len/2,top=VI.top,R=7.35,sp=18.3,sy=top-2.1-R,q=rng(8);const S=new T.Shape,y0=158;S.moveTo(-L,y0);
  for(let k=0;k<4;k++){const c=(k-1.5)*sp;S.lineTo(c-R+.5,y0);S.lineTo(c-R,sy);for(let j=1;j<=14;j++){const t=Math.PI*(1-j/14);S.lineTo(c+Math.cos(t)*R,sy+Math.sin(t)*R)}S.lineTo(c+R-.5,y0)}
  S.lineTo(L,y0);S.lineTo(L,top);S.lineTo(-L,top);const M=mat(VI.x,0,VI.z,0,VI.a-Math.PI/2,0),m=(...e)=>M.clone().multiply(mat(...e));
  g.add(new T.ExtrudeGeometry(S,{depth:4.4,bevelEnabled:false}),m(0,0,-2.2),BR,.85,0,0,20);
  // ring of the arches, string course, parapets and pier footings in pale stone
  for(const z of[-2.28,2.28]){for(let k=0;k<4;k++)for(let j=0;j<15;j++){const t=Math.PI*(j+.5)/15,c=(k-1.5)*sp;g.add(new T.BoxGeometry(.85,1.62,.25),m(c+Math.cos(t)*(R+.4),sy+Math.sin(t)*(R+.4),z,0,0,t),[.50,.20,.13],.85,0,0,20,[0,0,1.6,.85])}
   g.add(new T.BoxGeometry(VI.len,.4,.5),m(0,top-.1,z),[.50,.48,.43],.85);g.add(new T.BoxGeometry(VI.len,1,.35),m(0,top+.6,z),BR,.85,0,0,20,[0,0,VI.len,1])}
  for(let k=0;k<5;k++){const c=(k-2)*sp;g.add(new T.BoxGeometry(k%4?5.2:3,1.1,6),m(c+(k?k===4?-1:0:1),sy-.2,0),[.50,.48,.43],.85);if(k%4)g.add(new T.BoxGeometry(5.6,24,6.6),m(c,sy-22,0,0,0,0),[.36,.14,.09],.85,0,0,20,[0,0,5.6,24])}
  for(let k=0;k<30;k++){const u=(q()-.5)*(VI.len-16),v=m(u,0,2.0).elements;man(g,v[12],top+.25,v[14],VI.a-Math.PI/2+(q()-.5)*.6,COAT[q()*7|0])}
  return g.geo()};
 w=buildRoad(T,{...U,...unpack(U),...plain,start:U.START,goal:U.GOAL,top:900,ez:7,woods:1.02,tmin:1.5,rl:()=>.85,arrows:2,edge,chunk,landmarks,
  SECTIONS:[[0,'碓氷峠の下り','Usui Pass'],[1500,'つづら折り','Switchbacks'],[3100,'中腹の連続ヘアピン','Hairpins'],[5650,'熊ノ平','Kumanotaira'],[6500,'杉木立の下り','Cedar Descent'],[7560,'めがね橋','Brick Viaduct'],[8050,'碓氷湖の上','Above Lake Usui']]});
 for(const s of[-1,1]){const n=Math.ceil(w.L/4),r=new Float32Array(n),f=hi[s>0?1:0]=new Float32Array(n);for(let j=0;j<n;j++){const k=j*4,o=s*(w.hw[k]+8);r[j]=w.ground(w.rx[k]-w.tz[k]*o,w.rz[k]+w.tx[k]*o)-w.rh[k]}for(let j=0;j<n;j++){let a=0;for(let d=-5;d<=5;d++)a+=r[Math.min(n-1,Math.max(0,j+d))]/11;f[j]=a}}
 // 1 beside a stone wall, fading to 0 over 16 m past its ends
 w.wall=(i,s)=>{let d=9;for(let q=-4;q<=4;q++){const k=w.at(i+q*4);if(side(k,s)>=2.1&&!(s<0&&Math.abs(k-7812)<26))d=Math.min(d,Math.abs(q))}return d>4?0:1-Math.max(0,d-1)/4};
 return w}

// ---- forest road of the Kamuy rally
export function buildKamuy(T){const H0=2330,H1=2440;let hs=1;
 const edge=()=>false;
 const chunk=(w,g,a,b,P,quad)=>{const q=rng(a+3);
  // stakes with ribbon at bends, and the people on the bank at the hairpin
  for(const n of w.notes)if(n.g<5){const s=-n.dir;for(let i=n.s-4;i<n.e+6;i+=7)if(i>=a&&i<b){const k=w.at(i),p=P(i,s*(w.hw[k]+w.rl[k]-.05),.45);g.add(new T.CylinderGeometry(.022,.026,1.25,5),mat(p[0],p[1],p[2],(q()-.5)*.14,0,(q()-.5)*.14),[.62,.50,.32],.85);g.add(new T.BoxGeometry(.03,.26,.10),mat(p[0],p[1]+.42,p[2],.15,q()*3,0),[.95,.10,.30],.5)}}
  tape(w,g,a,b,H0,H1,hs,P,quad);crowd(w,g,a,b,H0+6,H1-6,hs,46,9);
  for(const e of[w.start,w.start+w.goal])for(const s of[-1,1])tape(w,g,a,b,e-24,e+24,s,P,quad);crowd(w,g,a,b,w.start+w.goal-20,w.start+w.goal+22,1,14,21)};
 const landmarks=w=>{GB.T=T;const g=new GB;g.add(new T.BoxGeometry(.01,.01,.01),mat(0,-50,0),[0,0,0]);return g.geo()};
 const w=buildRoad(T,{...K,...unpack(K),...plain,start:K.START,goal:K.GOAL,top:520,ez:9,woods:.92,tmin:2.2,bank:.95,rl:()=>1.5,arrows:1,edge,chunk,landmarks,
  SECTIONS:[[0,'湯里の高台','Yusato'],[760,'森へ下る道','Into the Woods'],[1560,'尾根まわり','Round the Ridge'],[2230,'日の出のヘアピン','Sunrise Hairpin'],[2560,'沢ぞいの林道','Creek Road'],[3180,'旭台へ','To Asahidai']]});
 let t=0;for(let i=2370;i<2420;i++)t+=w.kap[i];hs=t>0?-1:1;return w}
