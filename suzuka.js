// Suzuka: road, ground, gravel and buildings from map data (see suz-data.js); the stands' seating, the bridge and the ferris wheel are modelled here.
import * as DATA from './suz-data.js';
import {buildRoad} from './nord.js';
import {GB,mat,mix,ss,rng} from './world.js';
const half=p=>p.map(v=>v/2),SAND=DATA.SAND.map(half),BUILD=DATA.BUILD.map(b=>({k:b[0],h:b[1]/2,p:half(b.slice(2))})),[LO,UP]=DATA.CROSS;
// width of the run-off: tight at the flyover, medium where two straights run side by side
const near=(i,a,b,r)=>ss(a-r,a,i)*(1-ss(b,b+r,i)),rl=i=>mix(mix(10,5.5,Math.max(near(i,3050,3420,60),near(i,4110,4440,60))),3,Math.max(near(i,LO-30,LO+30,50),near(i,UP-36,UP+36,50)));
// open stands beside the track: course position, side (right positive), length, rows, colours. Placed by hand near the real ones
const BL=[.03,.12,.42],RD=[.62,.03,.03],WH=[.74,.75,.76],GN=[.03,.28,.12],YL=[.72,.48,.03];
const STANDS=[[470,-1,56,12,BL,WH],[600,-1,50,12,RD,WH],[1000,-1,54,14,BL,YL],[1355,-1,48,12,GN,WH],[2150,1,40,10,RD,WH],[2712,1,46,14,YL,BL],[3690,1,56,12,RD,YL],[3770,1,48,12,BL,WH],[5205,-1,60,16,RD,WH],[5290,-1,52,14,BL,WH]];
const place=(w,[i,s,len])=>{const o=s*(w.hw[i]+w.rl[i]+4+(len*len/8)*Math.max(0,-s*w.kap[i])),x=w.rx[i]-w.tz[i]*o,z=w.rz[i]+w.tx[i]*o;return{x,z,h:Math.atan2(-s*-w.tz[i],-s*w.tx[i])}}; // h: heading that looks from the stand to the road
const corners=(q,len,d)=>{const s=Math.sin(q.h),c=Math.cos(q.h),f=(a,b)=>[q.x+c*a-s*b,q.z-s*a-c*b];return[...f(-len/2,0),...f(len/2,0),...f(len/2,d),...f(-len/2,d)]};
export function buildSuzuka(T){
 const pave=r=>{const L=[];for(let i=5610;i<=5806+330;i+=12)L.push(r.at(i));const e=(i,o)=>[r.rx[i]-r.tz[i]*o,r.rz[i]+r.tx[i]*o];return[[...L.flatMap(i=>e(i,r.hw[i]+.2)),...L.reverse().flatMap(i=>e(i,58))]]};
 const o={...DATA,rl,cross:DATA.CROSS,sand:SAND,pave,solid:BUILD.map(b=>b.p),chunk,landmarks};
 const w=buildRoad(T,o);
 // tiles are made later, so the stands' footprints can still be marked
 w.stands=STANDS.map(s=>{const q=place(w,s);return{...q,len:s[2],rows:s[3],c:s.slice(4),y:w.rh[s[0]],foot:corners(q,s[2],s[3]*.85+1)}});for(const s of w.stands)w.mark(s.foot,3);
 return w}
const CON=[.42,.42,.40],DK=[.05,.055,.06],AS=[.085,.086,.09];
function chunk(w,g,a,b,P,quad){const T=GB.T;
 // concrete wall between the track and the pit lane, with the gantry-side fence posts
 for(const[p,q]of[[5640,5807],[0,250]])for(let i=Math.max(a,p);i<Math.min(b,q);i+=6){const x=P(i+3,w.hw[w.at(i+3)]+w.rl[w.at(i+3)]+.55,.55),k=w.at(i+3);g.add(new T.BoxGeometry(.3,1.5,6.05),mat(x[0],x[1],x[2],0,Math.atan2(w.tx[k],w.tz[k]),0),i%24<12?WH:RD,.6)}
 if(UP<a||UP>=b)return;
 // flyover: deck, parapets, side walls that hold the banks
 const hl=w.hw[LO]+w.rl[LO],hu=w.hw[UP]+w.rl[UP]+.7,sn=Math.abs(w.tx[LO]*w.tz[UP]-w.tz[LO]*w.tx[UP]),cs=Math.abs(w.tx[LO]*w.tx[UP]+w.tz[LO]*w.tz[UP]),S=Math.ceil((hl+3.4+hu*cs)/sn/2)*2+4;
 for(let i=UP-S;i<UP+S;i+=2){const h=w.hw[i],q=(o0,o1,c,y=.03,ro=.8,ty=0)=>quad(P(i,o0,y),P(i+2,o0,y),P(i,o1,y),P(i+2,o1,y),c,ro,0,ty);q(-hu,-h,CON);q(h,hu,CON);q(-h+.16,h-.16,AS,.03,.8,10);for(const s of[-1,1])q(s*(h-.32),s*(h-.16),[.62,.63,.60],.04,.5);
  const k=i+1,A=Math.atan2(w.tx[k],w.tz[k]),pt=-Math.atan(w.surf(k,1,0)-w.surf(k,0,0)),p=P(k,0,-.62);if(Math.abs(k-UP)<S-1){g.add(new T.BoxGeometry(hu*2,1.1,2.02),mat(p[0],p[1],p[2],pt,A,0),CON,.85);for(const s of[-1,1]){const e=P(k,s*(hu+.12),-.1);g.add(new T.BoxGeometry(.28,2.5,2.04),mat(e[0],e[1],e[2],pt,A,0),[.70,.71,.72],.7)}}}
 const y0=w.rh[LO]-1,y1=w.rh[UP]-.5,len=2*hu/sn+2,A=Math.atan2(w.tx[LO],w.tz[LO]);
 for(const s of[-1,1]){const x=w.rx[LO]-w.tz[LO]*s*(hl+.75),z=w.rz[LO]+w.tx[LO]*s*(hl+.75),m=((w.rx[UP]-x)*w.tx[LO]+(w.rz[UP]-z)*w.tz[LO]);
  // the upper road meets this side a little further along
  const f=s*(hl+.75)*(w.tx[LO]*w.tx[UP]+w.tz[LO]*w.tz[UP])/(-w.tz[LO]*w.tx[UP]+w.tx[LO]*w.tz[UP]);g.add(new T.BoxGeometry(1,y1-y0,len),mat(x+w.tx[LO]*(m+f),(y0+y1)/2,z+w.tz[LO]*(m+f),0,A,0),CON,.9);
  for(const e of[-1,1])for(let k=0;k<5;k++){const q=e*(len/2+1.5+k*3),hh=(y1-y0)*(.86-k*.15);g.add(new T.BoxGeometry(.9,hh,3.04),mat(x+w.tx[LO]*(m+f+q),y0+hh/2,z+w.tz[LO]*(m+f+q),0,A,0),CON,.9)}}}
// stepped seating looking along +z of its own frame, rows rising away from the track
function stand(g,x,y,z,h,len,rows,c,roof,seed){const T=GB.T,M=mat(x,y,z,0,h,0),m=(...a)=>M.clone().multiply(mat(...a)),q=rng(seed),D=.85,R=.46,Y=roof?4.2:1.6,box=(a,b,d,...p)=>g.add(new T.BoxGeometry(a,b,d),m(...p.slice(0,3)),p[3],p[4]??.8);
 // only the faces that can be seen from the track: front and top
 const cs=Math.cos(h),sn=Math.sin(h),face=(a,b,d,u,v,t,col)=>{const o=g.p.length/3,A=a/2,put=(X,Y_,Z,ny)=>{g.p.push(x+cs*X+sn*Z,y+Y_,z-sn*X+cs*Z);g.n.push(ny?0:sn,ny,ny?0:cs);g.u.push(0,0);g.c.push(...col);g.m.push(.7,0,0,0)};
  for(const[p,q]of[[-1,-1],[1,-1],[-1,1],[1,1]])put(u+p*A,v+q*b/2,t+d/2,0);for(const[p,q]of[[-1,1],[1,1],[-1,-1],[1,-1]])put(u+p*A,v+b/2,t+q*d/2,1);for(const k of[o,o+4])g.i.push(k,k+1,k+2,k+2,k+1,k+3)};
 const man=(u,v,t,col)=>{const o=g.p.length/3;for(const[p,q]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const X=u+p*.30;g.p.push(x+cs*X+sn*t,y+v+q*.42,z-sn*X+cs*t);g.n.push(sn,0,cs);g.u.push(p,q);g.c.push(...col);g.m.push(.8,0,0,11)}g.i.push(o,o+1,o+2,o+2,o+1,o+3)};
 for(let r=0;r<rows;r++){const yy=Y+r*R;box(len,yy+5,D+.02,0,(yy-5)/2,-r*D-.4,CON,.9);
  const N=Math.round(len/4);for(let k=0;k<N;k++){if(k%6===5)continue;const col=((k/6|0)+(r>rows*.6?1:0))%2?c[1]:c[0];face(len/N*.94,.36,.42,(k+.5)/N*len-len/2,yy+.2,-r*D-.5,col)}
  for(let k=0;k<len*(roof?.5:.7);k++){const v=q();man((q()-.5)*(len-1),yy+.62,-r*D-.28,v<.3?[.6,.05,.05]:v<.5?[.75,.75,.76]:v<.7?[.05,.13,.4]:v<.85?[.06,.06,.07]:[.7,.5,.08])}}
 const top=Y+rows*R,dp=rows*D;box(len,.95,.12,0,top+.4,-dp-.05,[.6,.61,.62],.5);box(len,1,.1,0,Y+.5,.1,[.72,.73,.74],.5);
 if(roof){g.add(new T.BoxGeometry(len+1,.35,dp+3),m(0,top+5.2,-dp/2-.6,.07),[.78,.79,.80],.45,.1);for(let k=0;k<=len/14;k++)box(.4,top+10,.4,k*14-len/2+(len%14)/2,(top+5)/2-2.5,-dp-1,[.55,.56,.58],.5)}}
function landmarks(w){const T=GB.T,g=new GB,gy=(x,z)=>w.level(x,z),q=rng(77);GB.T=T;
 const PAL=[[.55,.54,.50],[.62,.61,.60],[.46,.47,.48],[.60,.55,.46],[.50,.42,.36],[.40,.45,.50]];
 for(const b of BUILD){const p=b.p,n=p.length/2;let lo=1e9,av=0,A=0;for(let i=0;i<n;i++){const y=gy(p[i*2],p[i*2+1]),j=(i+1)%n;lo=Math.min(lo,y);av+=y/n;A+=p[i*2]*p[j*2+1]-p[j*2]*p[i*2+1]}
  if(b.k===2){grand(g,w,b,av);continue}
  const sgn=Math.sign(A),y0=lo-2,y1=av+b.h,col=b.k===1?[.70,.71,.72]:PAL[q()*6|0],wall=(e0,e1,cl,ro,me,off=0)=>{for(let i=0;i<n;i++){const j=(i+1)%n,ax=p[i*2],az=p[i*2+1],bx=p[j*2],bz=p[j*2+1],l=Math.hypot(bx-ax,bz-az)||1,nx=(bz-az)/l*sgn,nz=-(bx-ax)/l*sgn;if(off&&l<3)continue;const in_=off?Math.min(.8,l*.1):0,dx=(bx-ax)/l*in_,dz=(bz-az)/l*in_,o=g.p.length/3;
    for(const[x,y,z]of[[ax+dx,e0,az+dz],[bx-dx,e0,bz-dz],[ax+dx,e1,az+dz],[bx-dx,e1,bz-dz]]){g.p.push(x+nx*off,y,z+nz*off);g.n.push(nx,0,nz);g.u.push(0,0);g.c.push(...cl);g.m.push(ro,me,0,0)}
    sgn>0?g.i.push(o,o+2,o+1,o+1,o+2,o+3):g.i.push(o,o+1,o+2,o+2,o+1,o+3)}};
  wall(y0,y1,col,.75,0);if(b.k===1){wall(av+.2,av+4.2,DK,.35,.1,.08);wall(av+5.4,av+7.4,[.03,.05,.07],.12,.2,.08);wall(av+8.8,av+11,[.03,.05,.07],.12,.2,.08);wall(av+4.6,av+5.1,RD,.5,0,.1);
   for(let i=0;i<n;i++){const j=(i+1)%n,dx=p[j*2]-p[i*2],dz=p[j*2+1]-p[i*2+1],l=Math.hypot(dx,dz);for(let k=0;k<=l/7&&l>20;k++){const t=k*7/l;g.add(new T.BoxGeometry(.7,b.h+.6,.7),mat(p[i*2]+dx*t,av+b.h/2,p[i*2+1]+dz*t,0,Math.atan2(dx,dz),0),[.80,.81,.82],.55)}}}
  else for(let y=av+1.4;y+1.7<y1;y+=3.6)wall(y,y+1.3,[.05,.07,.09],.2,.1,.05);
  const V=[];for(let i=0;i<n;i++)V.push(new T.Vector2(p[i*2],p[i*2+1]));const o=g.p.length/3,rc=b.k===1?[.52,.54,.56]:col.map(v=>v*.8);for(const v of V){g.p.push(v.x,y1,v.y);g.n.push(0,1,0);g.u.push(0,0);g.c.push(...rc);g.m.push(.8,0,0,0)}for(const f of T.ShapeUtils.triangulateShape(V,[])){const[a,b,c]=f.map(k=>V[k]),up=(b.y-a.y)*(c.x-a.x)-(b.x-a.x)*(c.y-a.y)>0;up?g.i.push(o+f[0],o+f[1],o+f[2]):g.i.push(o+f[0],o+f[2],o+f[1])}}
 w.stands.forEach((s,k)=>stand(g,s.x,s.y,s.z,s.h,s.len,s.rows,s.c,0,k+3));
 wheel(g,w);return g.geo()}
// the covered main grandstand fills the longest box of its real outline and faces the straight
function grand(g,w,b,y){const p=b.p,n=p.length/2;let cx=0,cz=0,L=0,dx=0,dz=1;for(let i=0;i<n;i++){cx+=p[i*2]/n;cz+=p[i*2+1]/n;const j=(i+1)%n,l=Math.hypot(p[j*2]-p[i*2],p[j*2+1]-p[i*2+1]);if(l>L){L=l;dx=(p[j*2]-p[i*2])/l;dz=(p[j*2+1]-p[i*2+1])/l}}
 let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9,k=0,m=1e9;for(let i=0;i<w.L;i+=3){const d=Math.hypot(w.rx[i]-cx,w.rz[i]-cz);if(d<m){m=d;k=i}}let nx=dz,nz=-dx;if((w.rx[k]-cx)*nx+(w.rz[k]-cz)*nz<0){nx=-nx;nz=-nz}
 for(let i=0;i<n;i++){const x=p[i*2]-cx,z=p[i*2+1]-cz,u=x*dx+z*dz,v=x*nx+z*nz;a0=Math.min(a0,u);a1=Math.max(a1,u);b0=Math.min(b0,v);b1=Math.max(b1,v)}
 const u=(a0+a1)/2;stand(g,cx+dx*u+nx*b1,y,cz+dz*u+nz*b1,Math.atan2(nx,nz),a1-a0,Math.floor((b1-b0)/.85),[RD,WH],1,41)}
// ferris wheel in the park beyond the last corner
function wheel(g,w){const T=GB.T,X=430,Z=-372,y=w.level(X,Z),R=22,M=mat(X,y+R+4,Z,0,.7,0),m=(...a)=>M.clone().multiply(mat(...a)),W=[.78,.79,.80];
 for(const s of[-1.3,1.3]){g.add(new T.TorusGeometry(R,.28,6,48),m(0,0,s),W,.4,.2);g.add(new T.TorusGeometry(R*.62,.16,6,36),m(0,0,s),W,.4,.2)}
 for(let k=0;k<20;k++){const a=k/20*6.2832,c=Math.cos(a),s=Math.sin(a);g.add(new T.BoxGeometry(R,.16,.16),m(c*R/2,s*R/2,0,0,0,a),W,.4,.2);g.add(new T.BoxGeometry(2,2.1,2),m(c*R,s*R-1.6,0),[[.65,.04,.04],[.72,.48,.03],[.04,.18,.5],[.04,.35,.14]][k%4],.4);g.add(new T.BoxGeometry(2.04,.8,2.04),m(c*R,s*R-1.4,0),DK,.15)}
 for(const s of[-1,1])for(const e of[-1,1])g.add(new T.CylinderGeometry(.4,.5,R+7,8),m(e*5.5,-(R+5)/2,s*3.4,-s*.06,0,e*.42),W,.45,.1);g.add(new T.CylinderGeometry(1,1,7.6,14),m(0,0,0,Math.PI/2),RD,.4)}
