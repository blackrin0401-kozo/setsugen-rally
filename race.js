// Racing against the computer: how a rival picks its place on the road, and what happens when two cars touch.
// Rivals drive with the same physics as the player; this file only decides where they want to be and how hard they push.
import {clamp} from './world.js';
// f: lap time compared with the player's own model lap; ease: how much a rival far ahead lifts; push: how much one far behind hurries
export const LEVELS=[{name:'やさしい',sub:'のんびり',f:1.30,ease:.08,push:.02},{name:'ふつう',sub:'いい勝負',f:1.16,ease:.05,push:.03},{name:'強い',sub:'手加減なし',f:1.05,ease:0,push:0}];
export const lateral=(w,c)=>-(c.x-w.rx[c.idx])*w.tz[c.idx]+(c.z-w.rz[c.idx])*w.tx[c.idx]; // metres right of the middle
const WIDE=2.45; // side by side without touching
export function plan(r,cars,w,dt){const c=r.c,i=c.idx,u=Math.max(c.u,0),lim=w.hw[i]-1.15,me=lateral(w,c),base=clamp(r.pro.lat(w.at(i+Math.round(4+u*.5))),-lim,lim);
 let lo=-lim,hi=lim,vmax=99,want=base;const ahead=[];
 for(const o of cars){if(o===r)continue;let d=o.c.idx-i;if(d>w.L/2)d-=w.L;if(d<-w.L/2)d+=w.L;const l=lateral(w,o.c),ou=o.c.u;if(Math.abs(l)>w.hw[i]+2)continue;
  if(Math.abs(d)<5.4&&Math.abs(l-me)>1.2){if(l>me)hi=Math.min(hi,l-WIDE);else lo=Math.max(lo,l+WIDE)}
  else if(d>0&&d<8+u*.30+Math.max(u-ou,0)*2.4&&u>ou-1.5)ahead.push({d,l,ou})}
 ahead.sort((a,b)=>a.d-b.d);
 for(const o of ahead)if(Math.abs(o.l-want)<WIDE-.15){const L=o.l-WIDE,R=o.l+WIDE,okL=L>=lo-.05,okR=R<=hi+.05;let s=r.side;if(!s||(s<0?!okL:!okR))s=okL&&okR?(Math.abs(L-me)<Math.abs(R-me)?-1:1):okL?-1:okR?1:0;r.side=s;if(s)want=s<0?L:R;else vmax=Math.min(vmax,Math.max(o.ou-.6+(o.d-7.5)*.5,0))}
  // no room beside it yet: do not run into its tail while still moving over
  else if(Math.abs(o.l-me)<2&&o.d<9)vmax=Math.min(vmax,o.ou+(o.d-5.5)*1.2);
 if(ahead.length&&Math.abs(ahead[0].l-me)<1.9)vmax=Math.min(vmax,Math.max(ahead[0].ou+(ahead[0].d-5.2)*1.5,1));
 if(!ahead.length)r.side=0;
 want=lo<=hi?clamp(want,lo,hi):(lo+hi)/2;r.off+=clamp(want-base-r.off,-dt*3,dt*3);return{off:r.off,vmax}}
// two circles per car; positions are separated and the closing speed is shared out
export function collide(cars,soft,mass=k=>k.ph.m||1){for(let a=0;a<cars.length;a++)for(let b=a+1;b<cars.length;b++){const p=cars[a].c,q=cars[b].c;if(Math.abs(p.x-q.x)>5||Math.abs(p.z-q.z)>5||Math.abs(p.y-q.y)>1.5)continue;
 let D=0,nx=0,nz=0,at=0,bt=0;for(const s of[-1.22,0,1.22])for(const t of[-1.22,0,1.22]){const dx=q.x+Math.sin(q.yaw)*t-p.x-Math.sin(p.yaw)*s,dz=q.z+Math.cos(q.yaw)*t-p.z-Math.cos(p.yaw)*s,l=Math.hypot(dx,dz)||.01,e=1.84-l;if(e>D){D=e;nx=dx/l;nz=dz/l;at=s;bt=t}}if(!D)continue;
 p.x-=nx*D/2;p.z-=nz*D/2;q.x+=nx*D/2;q.z+=nz*D/2;const v=(p.vx-q.vx)*nx+(p.vz-q.vz)*nz;if(v<=0)continue;
 const pm=mass(cars[a].K),qm=mass(cars[b].K),P=2*qm/(pm+qm),Q=2*pm/(pm+qm); // the heavier car is pushed less
 const hit=(o,k,s,m)=>{o.vx+=nx*v*k;o.vz+=nz*v*k;o.w-=(Math.sin(o.yaw)*nz-Math.cos(o.yaw)*nx)*s*v*k*.22*m;if(v>1.2)o.hit=Math.max(o.hit,clamp(v/12))};
 hit(p,P*(cars[a].me?-.52:-.62),at,cars[a].me?soft:.6);hit(q,Q*(cars[b].me?.52:.62),bt,cars[b].me?soft:.6)}}
