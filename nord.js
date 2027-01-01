// Nuerburgring Nordschleife from real survey and map data. The lap is 20.8 km, so terrain is made in 96 m tiles
// around the car and written into wrapping 1024x1024 maps; rails and kerbs come in 320 m chunks.
import * as DATA from './nord-data.js';
import {GB,mat,cellUV,clamp,mix,ss,fbm,rng,arrows,arch,findNotes} from './world.js';
const bytes=s=>{if(typeof s!=='string')return s.buffer;const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer};
const C=1.5,NT=64,TS=96,M=1023,CH=320;
export const RAIL=3.1; // guard rail distance from the asphalt edge
// brows where the cars go light, and the two concrete banked bowls (both left-handers)
export const buildNord=T=>buildRoad(T,{...DATA,brows:[[2560,.8],[2870,.7],[15090,.8],[15330,.8],[15730,1.0]],bowls:[[12052,12192,.30],[16866,16960,.17]]});
// o.rl(i): distance from the asphalt edge to the rail; o.cross: [lower, upper] sample of a flyover; o.sand/o.pave: outlines painted as gravel and paddock
export function buildRoad(T,o){const {LEN,Y0,TRACK,SECTIONS,GRID,ELEV,FOREST}=o,multi=!!o.rl,open=!!o.goal;
 const n=LEN,ring=i=>((i%n)+n)%n,at=open?i=>i<0?0:i>=n?n-1:i:ring,A=()=>new Float32Array(n),rx=A(),rz=A(),rh=A(),hw=A(),tx=A(),tz=A(),kap=A(),tilt=A(),gr=A(),conc=A();
 const o_bank=o.bank||0,o_tm=o.tmin||3,D=new Int16Array(bytes(TRACK)),m=D.length/4,el=new Uint16Array(bytes(ELEV)),fo=new Uint8Array(bytes(FOREST));
 for(let i=0;i<n;i++){const f=open?i/5:i*m/n,a=f|0,t=f-a,g=(k,c)=>D[(open?clamp(a+k,0,m-1):(a+k+m)%m)*4+c],cb=c=>{const p=g(-1,c),q=g(0,c),r=g(1,c),s=g(2,c);return q+.5*t*(r-p+t*(2*p-5*q+4*r-s+t*(3*(q-r)+s-p)))};rx[i]=cb(0)/8;rz[i]=cb(1)/8;rh[i]=cb(2)/50;hw[i]=cb(3)/200}
 for(const[c,h]of o.brows||[])for(let k=-60;k<=60;k++)rh[at(c+k)]+=h*Math.exp(-k*k/190);
 for(let i=0;i<n;i++){const a=at(i-3),b=at(i+3),dx=rx[b]-rx[a],dz=rz[b]-rz[a],l=Math.hypot(dx,dz);tx[i]=dx/l;tz[i]=dz/l;gr[i]=(rh[at(i+2)]-rh[at(i-2)])/4}
 for(let i=0;i<n;i++){const a=at(i-6),b=at(i+6);kap[i]=(tx[a]*tz[b]-tz[a]*tx[b])/12}
 let s=0;for(let k=-20;k<20;k++)s+=kap[at(k)];for(let i=0;i<n;i++){tilt[i]=-clamp(s/40*2.2,-.055,.055);s+=kap[at(i+20)]-kap[at(i-20)]}
 for(const[a,b,v]of o.bowls||[])for(let i=a-15;i<b+15;i++)conc[i]=v*ss(a-15,a+8,i)*(1-ss(b-8,b+15,i));
 // road surface height at offset o (right positive) from sample i, t metres along
 const rl=A();for(let i=0;i<n;i++)rl[i]=o.rl?o.rl(i,n):RAIL;
 const surf=(i,t,o)=>rh[i]+gr[i]*t+clamp(o,-hw[i]-6,hw[i]+6)*tilt[i]-(conc[i]>0?conc[i]*clamp(-o+hw[i]*.05-.6,0,hw[i]*.95-.4):0);
 const gridAt=(a,x,z)=>{const u=clamp((x-GRID.x0)/GRID.c,1,GRID.nx-3),v=clamp((z-GRID.z0)/GRID.c,1,GRID.nz-3),i=Math.floor(u+.5),j=Math.floor(v+.5),f=u-i,g=v-j,p=[.5*(.5-f)**2,.75-f*f,.5*(.5+f)**2],q=[.5*(.5-g)**2,.75-g*g,.5*(.5+g)**2];let s=0;for(let y=0;y<3;y++)for(let k=0;k<3;k++)s+=p[k]*q[y]*a[(j+y-1)*GRID.nx+i+k-1];return s};
 const ground=(x,z)=>gridAt(el,x,z)/10-100,forest=(x,z)=>gridAt(fo,x,z)/255;
 const base=(x,z)=>ground(x,z)+fbm(x/38,z/38,3)*2.2;
 const BL=[7.6,15],EZ=o.ez||12,blend=d=>ss(BL[0],BL[1],d);
 // ---- buckets of road samples by tile
 const B=new Map(),key=(i,j)=>i*4096+j;for(let i=0;i<n;i++){const a=Math.floor(rx[i]/TS),b=Math.floor(rz[i]/TS);let k=B.get(key(a,b));k||B.set(key(a,b),k=[]);k.push(i)}
 // ---- streamed tiles
 const map=new Float32Array(1024*1024*4),F=new Uint16Array(1024*1024*4),hf=T.DataUtils.toHalfFloat,tiles=new Map(),Q=66,bd=new Float32Array(Q*Q),bi=new Int32Array(Q*Q),H=new Float32Array(Q*Q),DD=new Float32Array(Q*Q);
 function fill(ti,tj){if(multi)return fillMulti(ti,tj);const x0=ti*TS+C/2-C,z0=tj*TS+C/2-C,R=26*C;bd.fill(1e9);bi.fill(-1);
  for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const l=B.get(key(ti+a,tj+b));if(l)for(let q=0;q<l.length;q+=2){const k=l[q],cx=(rx[k]-x0)/C,cz=(rz[k]-z0)/C;if(cx<-26||cz<-26||cx>Q+26||cz>Q+26)continue;
   for(let v=Math.max(0,Math.ceil(cz-26));v<=Math.min(Q-1,cz+26);v++)for(let u=Math.max(0,Math.ceil(cx-26));u<=Math.min(Q-1,cx+26);u++){const d=(u-cx)**2+(v-cz)**2,o=v*Q+u;if(d<bd[o]){bd[o]=d;bi[o]=k}}}}
  for(let v=0,o=0;v<Q;v++)for(let u=0;u<Q;u++,o++){const x=x0+u*C,z=z0+v*C,b=base(x,z),i=bi[o];let d=40,r=b,w=0;
   if(i>=0){const dx=x-rx[i],dz=z-rz[i],t=dx*tx[i]+dz*tz[i],l=-dx*tz[i]+dz*tx[i];d=Math.min(40,Math.max(Math.abs(l),Math.sqrt(bd[o])*C-1.2)-hw[i]+4.4);r=surf(i,clamp(t,-2,2),l);if(d<6&&conc[i]>.02)w=conc[i]>0&&l<-hw[i]*.02-.3?1:0}
   H[o]=mix(r,b,blend(d));DD[o]=d;
   if(u&&v&&u<Q-1&&v<Q-1){const p=((((tj*NT+v-1+512)&M)*1024)+((ti*NT+u-1+512)&M))*4;map[p]=b;map[p+1]=d;map[p+2]=r;map[p+3]=0;F[p+2]=hf(d);F[p+3]=hf(d<9?w:forest(x,z))}}
  for(let v=1;v<Q-1;v++)for(let u=1;u<Q-1;u++){const o=v*Q+u,p=((((tj*NT+v-1+512)&M)*1024)+((ti*NT+u-1+512)&M))*4;F[p]=hf((H[o-1]-H[o+1])/(2*C));F[p+1]=hf((H[o-Q]-H[o+Q])/(2*C))}
  // trees: dense at the road, thinner behind where nobody can see
  const q=rng(ti*7919+tj*104729+5),tr=[],G=8;for(let b=0;b<12;b++)for(let a=0;a<12;a++){const u=(a+.08+q()*.84)*G,v=(b+.08+q()*.84)*G,r1=q(),r2=q(),r3=q(),o=(Math.min(64,(v/C|0)+1))*Q+Math.min(64,(u/C|0)+1),d=DD[o];if(d<9.6)continue;const x=ti*TS+u,z=tj*TS+v,f=forest(x,z);
   if(r1>f*(d<24?.88:d<39?.66:.34)+(1-f)*(d<14?.02:.035))continue;const sp=fbm(x/150+9,z/150,2)+(r3-.5)*.5;tr.push([x,H[o]-.2,z,(sp>.02?.95:.85)+r2*r2*.75+(d>16?.15:0),sp>.02?1:0])}
  tiles.set(key(ti,tj),{i:ti,j:tj,trees:tr,x:(ti+.5)*TS,z:(tj+.5)*TS});return{x:(ti*NT+512)&M,y:(tj*NT+512)&M}}
 // several stretches of road can lie side by side or cross: each one is measured on its own, then the ground between them is blended
 const e2=new Float32Array(Q*Q),wS=new Float32Array(Q*Q),hS=new Float32Array(Q*Q),X=o.cross,xl=X&&{x:rx[X[0]],z:rz[X[0]],tx:tx[X[0]],tz:tz[X[0]]};
 // painted outlines on a 2 m grid: 1 gravel, 2 paved, 3 building
 const PC=2,pnx=Math.ceil(GRID.nx*GRID.c/PC),pnz=Math.ceil(GRID.nz*GRID.c/PC),paint=multi?new Uint8Array(pnx*pnz):0;
 const poly=(p,v)=>{let a=1e9,b=-1e9;for(let i=1;i<p.length;i+=2){a=Math.min(a,p[i]);b=Math.max(b,p[i])}for(let j=Math.ceil((a-GRID.z0)/PC);j<=(b-GRID.z0)/PC;j++){const z=GRID.z0+j*PC,xs=[];for(let i=0;i<p.length;i+=2){const k=(i+2)%p.length,z0=p[i+1],z1=p[k+1];if(z0>z!==z1>z)xs.push(p[i]+(z-z0)/(z1-z0)*(p[k]-p[i]))}xs.sort((q,r)=>q-r);for(let i=0;i+1<xs.length;i+=2)for(let u=Math.ceil((xs[i]-GRID.x0)/PC);u<=(xs[i+1]-GRID.x0)/PC;u++)if(j>=0&&u>=0&&j<pnz&&u<pnx)paint[j*pnx+u]=v}};
 if(multi){for(const p of o.sand)poly(p,1);for(const p of o.pave({rx,rz,tx,tz,hw,at}))poly(p,2);for(const p of o.solid)poly(p,3)}
 const painted=(x,z)=>paint[Math.round((z-GRID.z0)/PC)*pnx+Math.round((x-GRID.x0)/PC)]||0,soft=(x,z,v)=>{let s=0;for(let b=-1;b<2;b++)for(let a=-1;a<2;a++)s+=(painted(x+a*PC*.6,z+b*PC*.6)===v?1:0)*(a||b?1:2);return s/10};
 function fillMulti(ti,tj){const x0=ti*TS+C/2-C,z0=tj*TS+C/2-C,l=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)l.push(...(B.get(key(ti+a,tj+b))||[]));l.sort((a,b)=>a-b);
  DD.fill(40);e2.fill(1e9);wS.fill(0);hS.fill(0);const runs=[];for(const k of l){const r=runs.at(-1);r&&k-r.at(-1)<60?r.push(k):runs.push([k])}
  if(!open&&runs.length>1&&runs[0][0]+n-runs.at(-1).at(-1)<60)runs[0].unshift(...runs.pop()); // the lap closes on itself
  const under=r=>X&&r.some(k=>Math.abs(k-X[0])<30),over=r=>X&&r.some(k=>Math.abs(k-X[1])<30);
  for(const r of runs){bd.fill(1e9);bi.fill(-1);for(let q=0;q<r.length;q+=2){const k=r[q],cx=(rx[k]-x0)/C,cz=(rz[k]-z0)/C;if(cx<-26||cz<-26||cx>Q+26||cz>Q+26)continue;
    for(let v=Math.max(0,Math.ceil(cz-26));v<=Math.min(Q-1,cz+26);v++)for(let u=Math.max(0,Math.ceil(cx-26));u<=Math.min(Q-1,cx+26);u++){const d=(u-cx)**2+(v-cz)**2,o=v*Q+u;if(d<bd[o]){bd[o]=d;bi[o]=k}}}
   const ov=over(r);
   for(let v=0,o=0;v<Q;v++)for(let u=0;u<Q;u++,o++){const i=bi[o];if(i<0)continue;const x=x0+u*C,z=z0+v*C,dx=x-rx[i],dz=z-rz[i],t=dx*tx[i]+dz*tz[i],q=-dx*tz[i]+dz*tx[i],d=Math.min(40,Math.max(Math.abs(q),Math.sqrt(bd[o])*C-1.2)-hw[i]+4.4);
    if(ov&&Math.abs(i-X[1])<70&&Math.abs((x-xl.x)*xl.tz-(z-xl.z)*xl.tx)<hw[X[0]]+rl[X[0]]+2.4)continue; // open under the bridge
    const e=Math.max(.02,d-rl[i]-5.4),k=1/(e*e);wS[o]+=k;hS[o]+=k*surf(i,clamp(t,-2,2),q);DD[o]=Math.min(DD[o],d);e2[o]=Math.min(e2[o],e)}}
  for(let v=0,o=0;v<Q;v++)for(let u=0;u<Q;u++,o++){const x=x0+u*C,z=z0+v*C,b=base(x,z),d=DD[o];H[o]=wS[o]?mix(hS[o]/wS[o],b,ss(0,EZ,e2[o])):b;if(o_bank&&e2[o]<6){const q=e2[o];H[o]+=o_bank*ss(.1,1.1,q)*(1-ss(1.6,4.6,q))*clamp(.75+fbm(x/17,z/17,2)*1.5,.2,1.3)}
   if(u&&v&&u<Q-1&&v<Q-1){const p=((((tj*NT+v-1+512)&M)*1024)+((ti*NT+u-1+512)&M))*4;map[p]=map[p+2]=H[o];map[p+1]=d;map[p+3]=0;F[p+2]=hf(d);const g=soft(x,z,1),a=soft(x,z,2)+soft(x,z,3);F[p+3]=hf(a>.05&&a>=g?-1-a:g>.05?-g:d<rl[0]+5?0:forest(x,z))}}
  for(let v=1;v<Q-1;v++)for(let u=1;u<Q-1;u++){const o=v*Q+u,p=((((tj*NT+v-1+512)&M)*1024)+((ti*NT+u-1+512)&M))*4;F[p]=hf((H[o-1]-H[o+1])/(2*C));F[p+1]=hf((H[o-Q]-H[o+Q])/(2*C))}
  const q=rng(ti*7919+tj*104729+5),tr=[],G=8;for(let b=0;b<12;b++)for(let a=0;a<12;a++){const u=(a+.08+q()*.84)*G,v=(b+.08+q()*.84)*G,r1=q(),r2=q(),r3=q(),o=(Math.min(64,(v/C|0)+1))*Q+Math.min(64,(u/C|0)+1),x=ti*TS+u,z=tj*TS+v;if(e2[o]<(o_tm))continue;
   const f=forest(x,z);if(r1>f*(o.woods||.72)+(1-f)*.012)continue;if(painted(x,z)||painted(x+3,z)||painted(x-3,z)||painted(x,z+3)||painted(x,z-3))continue;const sp=fbm(x/150+9,z/150,2)+(r3-.5)*.5-.12;tr.push([x,H[o]-.2,z,(sp>.02?.8:.72)+r2*r2*.6,sp>.02?0:1])}
  tiles.set(key(ti,tj),{i:ti,j:tj,trees:tr,x:(ti+.5)*TS,z:(tj+.5)*TS});return{x:(ti*NT+512)&M,y:(tj*NT+512)&M}}
 let O=[1e9,1e9],queue=[];
 // make missing tiles, nearest first; returns the map corners that changed
 function stream(x,z,budget){const ox=Math.floor(x/192)*2-7,oz=Math.floor(z/192)*2-7,done=[];
  if(ox!==O[0]||oz!==O[1]){O=[ox,oz];for(const[k,t]of tiles)if(t.i<ox||t.j<oz||t.i>=ox+16||t.j>=oz+16)tiles.delete(k);queue=[];for(let i=0;i<16;i++)for(let j=0;j<16;j++)if(!tiles.has(key(ox+i,oz+j)))queue.push([ox+i,oz+j])}
  if(queue.length){queue.sort((a,b)=>Math.hypot((b[0]+.5)*TS-x,(b[1]+.5)*TS-z)-Math.hypot((a[0]+.5)*TS-x,(a[1]+.5)*TS-z));while(queue.length&&budget-->0){const q=queue.pop();done.push(fill(q[0],q[1]))}}
  return done}
 const roots=()=>{const o=[];for(let i=0;i<16;i+=2)for(let j=0;j<16;j+=2){const a=O[0]+i,b=O[1]+j;if(tiles.has(key(a,b))&&tiles.has(key(a+1,b))&&tiles.has(key(a,b+1))&&tiles.has(key(a+1,b+1)))o.push([a*TS,b*TS,3])}return o};
 // ---- exact road surface for the physics, searched near the car's course position
 const S=[0,0,0,0,0];const w={hint:0};
 function near(x,z){let b=1e9,k=w.hint;for(let q=-26;q<=30;q++){const i=at(w.hint+q),d=(rx[i]-x)**2+(rz[i]-z)**2;if(d<b){b=d;k=i}}const dx=x-rx[k],dz=z-rz[k];return[k,dx*tx[k]+dz*tz[k],-dx*tz[k]+dz*tx[k]]}
 const sample=(x,z)=>{const[k,t,l]=near(x,z);S[1]=Math.min(40,Math.abs(l)-hw[k]+4.4);S[0]=S[1]>(multi?rl[k]+5.4:BL[0])?base(x,z):0;S[4]=rl[k];const b=at(k+Math.sign(t)||0);S[2]=mix(surf(k,0,l),surf(b,0,l),Math.min(1,Math.abs(t)));S[3]=0;return S};
 const height=(x,z)=>{const s=sample(x,z);return multi?s[1]>s[4]+5.4?mix(s[2],s[0],ss(0,EZ,s[1]-s[4]-5.4)):s[2]:s[1]>BL[0]?mix(s[2],s[0],blend(s[1])):s[2]};
 const level=(x,z)=>{let e=1e9,k=0;for(let i=0;i<n;i+=3){const d=Math.hypot(rx[i]-x,rz[i]-z)-hw[i]-rl[i]-1;if(d<e){e=d;k=i}}return mix(rh[k],base(x,z),ss(0,EZ,e))};
 Object.assign(w,{level,T,L:n,rx,rz,rh,tx,tz,kap,hw,tilt,conc,at:ring,map,F,sample,height,ground,forest,surf,stream,roots,tiles,near:()=>[],cabins:[],lakeM:()=>0,rail:4.4+RAIL,rl,base,painted:multi?painted:0,mark:poly,gravel:multi?(x,z)=>painted(x,z)===1?1:0:0,sections:SECTIONS,
  uTer:[BL[0],BL[1],0],hills:1,start:o.start||20,goal:o.goal||0,top:o.top||0});
 w.notes=findNotes(w,150);
 // ---- roadside chunks
 w.chunks=Math.ceil(n/CH);w.chunkAt=c=>{const i=at(c*CH+CH/2);return[rx[i],rz[i]]};
 const edge=o.edge;w.buildChunk=(c,gates)=>{if(open)gates=[];GB.T=T;const g=new GB,a=c*CH,b=Math.min(n,a+CH),W=[.80,.80,.78],RD=[.62,.025,.02],ST=[.50,.53,.56];
  const P=(i,o,h)=>{const k=at(i);return[rx[k]-tz[k]*o,surf(k,0,o)+h,rz[k]+tx[k]*o]};
  const quad=(p,q,r,s,col,ro,me,ty=0)=>{const e=g.p.length/3,ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,l=Math.hypot(nx,ny,nz)||1;const up=ny>=0;if(!up)l=-l;for(const t of[p,q,r,s]){g.p.push(t[0],t[1],t[2]);g.n.push(nx/l,ny/l,nz/l);g.u.push(0,0);g.c.push(col[0],col[1],col[2]);g.m.push(ro,me,0,ty)}up?g.i.push(e,e+1,e+2,e+2,e+1,e+3):g.i.push(e,e+2,e+1,e+1,e+2,e+3)};
  for(let i=a;i<b;i+=2){const k=at(i),kp=kap[k],s=Math.sign(kp),ak=Math.abs(kp),h=hw[k],h2=hw[at(i+2)];
   for(const d of[s,-s]){if(o.nokerb||(d===s?ak<1/170:ak<1/85))continue;if(conc[k]>.02&&d<0)continue;const col=(i>>1)%2?RD:W;quad(P(i,d*(h-.05),.035),P(i+2,d*(h2-.05),.035),P(i,d*(h+.42),.085),P(i+2,d*(h2+.42),.085),col,.45,0);quad(P(i,d*(h+.42),.085),P(i+2,d*(h2+.42),.085),P(i,d*(h+.95),.02),P(i+2,d*(h2+.95),.02),col,.45,0)}}
  for(const s of[-1,1])for(let i=a;i<b;i+=4){const o=s*(hw[at(i)]+rl[at(i)]),o2=s*(hw[at(i+4)]+rl[at(i+4)]);if(edge&&!edge(w,g,i,s,P,quad))continue;
   for(const y of[.28,.62]){for(const[y0,y1,q0,q1]of[[0,.09,0,-.06],[.09,.15,-.06,-.015],[.15,.24,-.015,-.06],[.24,.31,-.06,0]])quad(P(i,o+s*q0,y+y0),P(i+4,o2+s*q0,y+y0),P(i,o+s*q1,y+y1),P(i+4,o2+s*q1,y+y1),ST,.42,.75)}
   const p=P(i,o+s*.09,.35);g.add(new T.BoxGeometry(.07,1.35,.10),mat(p[0],p[1],p[2],0,Math.atan2(tx[at(i)],tz[at(i)]),0),ST,.55,.6)}
  gates.forEach((q,k)=>{if(q>=a&&q<b)arch(g,w,q,k+1,[.95,.20,.02],0,hw[q]+rl[q]+.6)});for(const z of open?[w.start,w.start+w.goal]:[w.start])if(z>=a&&z<b)arch(g,w,z,0,[.80,.03,.02],1,hw[z]+rl[z]+.7);
  for(const q of w.notes)if(q.g<(o.arrows||4)&&q.mid>=a&&q.mid<b)arrows(g,w,q,i=>hw[at(i)]+rl[at(i)]+.9);if(o.chunk)o.chunk(w,g,a,b,P,quad);
  return g.geo()};
 // ---- the castle on its hill
 w.landmarks=o.landmarks?()=>o.landmarks(w):()=>{GB.T=T;const g=new GB,X=-928,Z=992,y=ground(X,Z)+4,S1=[.30,.27,.23],S2=[.24,.22,.19],c=(r,h,x,z,b=0,col=S1)=>{g.add(new T.CylinderGeometry(r,r*1.06,h,20),mat(X+x,y+h/2+b-6,Z+z),col,.95);for(let k=0;k<10;k++){const a=k/10*6.283;g.add(new T.BoxGeometry(r*.36,1.6,.9),mat(X+x+Math.sin(a)*r*.93,y+h+b-5.2,Z+z+Math.cos(a)*r*.93,0,a,0),col,.95)}};
  c(6.5,42,0,0);const V=[[26,16],[-22,22],[-30,-14],[8,-28],[32,-10]];V.forEach(([a,b],k)=>{c(3.6,20,a,b,0,S2);const[e,f]=V[(k+1)%5],l=Math.hypot(e-a,f-b);g.add(new T.BoxGeometry(1.8,15,l),mat(X+(a+e)/2,y+1,Z+(b+f)/2,0,Math.atan2(e-a,f-b),0),S2,.95)});return g.geo()};
 // ---- distant hills: one coarse mesh with the forest canopy as part of its height
 w.far=()=>{const g=new T.BufferGeometry,st=2,nx=Math.floor((GRID.nx-4)/st),nz=Math.floor((GRID.nz-4)/st),p=[],f=[],ix=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=GRID.x0+(i*st+2)*GRID.c,z=GRID.z0+(j*st+2)*GRID.c,q=forest(x,z);p.push(x,ground(x,z)-5+q*17,z);f.push(q);if(i<nx-1&&j<nz-1){const a=j*nx+i;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1)}}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aF',new T.Float32BufferAttribute(f,1));g.setIndex(ix);g.computeVertexNormals();return g};
 return w}

// broadleaf tree: trunk, limbs and a crown of leaf-cluster cards with rounded normals; aT.z=.25 marks leaves, uv is the card
export function buildLeafTree(T,cards,size){const p=[],n=[],a=[],uv=[],ix=[],q=rng(21);
 const limb=(x0,y0,z0,x1,y1,z1,r0,r1,k)=>{const b=p.length/3;for(let i=0;i<=k;i++){const t=i/k*6.2832;for(const e of[0,1]){const r=e?r1:r0;p.push((e?x1:x0)+Math.cos(t)*r,e?y1:y0,(e?z1:z0)+Math.sin(t)*r);n.push(Math.cos(t),0,Math.sin(t));a.push(.9,0,1);uv.push(0,0)}if(i<k){const o=b+i*2;ix.push(o,o+1,o+2,o+2,o+1,o+3)}}};
 limb(0,0,0,.1,5.4,0,.25,.13,6);if(cards>30)for(let k=0;k<4;k++){const an=k*1.7+.4;limb(.05,3+k*.5,0,Math.cos(an)*1.7,5.2+k*.6,Math.sin(an)*1.7,.09,.03,4)}
 const wood=ix.splice(0),leaf=[];for(let c=0;c<cards;c++){const f=(c+.5)/cards,an=c*2.39996,yy=1-2*f,rr=Math.sqrt(1-yy*yy),R=.62+.38*Math.sqrt(q()),wob=1+.24*Math.sin(an*3+yy*4),X=Math.cos(an)*rr*2.55*R*wob,Z=Math.sin(an)*rr*2.55*R*wob,Y=5.9+yy*3.0*R;
  let ox=X*.45,oy=(Y-5.2)*.42+.25,oz=Z*.45;let l=Math.hypot(ox,oy,oz)||1;ox/=l;oy/=l;oz/=l;
  // card roughly faces outward, tilted at random
  let ax=ox+(q()-.5)*1.3,ay=oy+(q()-.5)*1.3,az=oz+(q()-.5)*1.3;l=Math.hypot(ax,ay,az)||1;ax/=l;ay/=l;az/=l;let ux=az,uy=0,uz=-ax;l=Math.hypot(ux,uz)||1;ux/=l;uz/=l;const vx=ay*uz-az*uy,vy=az*ux-ax*uz,vz=ax*uy-ay*ux,s=size*(.75+q()*.5),b=p.length/3;
  for(const[i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){const x=X+(ux*i+vx*j)*s,y=Y+(uy*i+vy*j)*s,z=Z+(uz*i+vz*j)*s;p.push(x,y,z);const nx=ox+(x-X)*.28,ny=oy+(y-Y)*.28,nz=oz+(z-Z)*.28,m=Math.hypot(nx,ny,nz);n.push(nx/m,ny/m,nz/m);a.push(clamp((Y-2.6)/6.2)*.55+R*.45,c*.137,.25);uv.push(i,j)}leaf.push([Math.hypot(X,Y-5.9,Z),b])}
 // drawn from the outside in, the trunk last: what the outer leaves hide is not painted
 leaf.sort((a,b)=>b[0]-a[0]);for(const[,b]of leaf)ix.push(b,b+1,b+2,b,b+2,b+3);ix.push(...wood);
 const g=new T.InstancedBufferGeometry;for(const[k,v,s]of[['position',p,3],['normal',n,3],['aT',a,3],['uv',uv,2]])g.setAttribute(k,new T.Float32BufferAttribute(v,s));g.setIndex(ix);return g}
