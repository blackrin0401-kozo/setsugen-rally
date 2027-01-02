// Model driver: a minimum-curvature racing line, a speed limit for every metre, and a driver that follows both.
// It only produces the same inputs a player has (steer, gas, brake), so the laps obey the same physics.
import {clamp,mix,lockK} from './world.js';
const lines={};
export function racingLine(w,lim){const key=lim.toFixed(2)+w.L;if(lines[key])return lines[key];
 const n=w.L;let o=null,M=0;
 for(const step of[32,16,8,4]){const m=Math.round(n/step),I=Array.from({length:m},(_,i)=>Math.floor(i*n/m)),q=new Float64Array(m),X=new Float64Array(m),Z=new Float64Array(m);
  if(o)for(let i=0;i<m;i++){const f=i*M/m,a=f|0;q[i]=mix(o[a%M],o[(a+1)%M],f-a)}
  const put=i=>{const k=I[i];X[i]=w.rx[k]-w.tz[k]*q[i];Z[i]=w.rz[k]+w.tx[k]*q[i]};for(let i=0;i<m;i++)put(i);
  for(let it=0;it<700;it++)for(let i=0;i<m;i++){const a=(i+m-2)%m,b=(i+m-1)%m,c=(i+1)%m,d=(i+2)%m,k=I[i];
   const ex=(-X[a]+4*X[b]+4*X[c]-X[d])/6-X[i],ez=(-Z[a]+4*Z[b]+4*Z[c]-Z[d])/6-Z[i];q[i]=clamp(q[i]+(-ex*w.tz[k]+ez*w.tx[k])*1.25,-lim-w.hw[k]+4.4,lim+w.hw[k]-4.4);put(i)}
  if(w.goal)for(const i of[0,1,2,m-3,m-2,m-1])q[i]=0;o=q;M=m}
 const x=new Float64Array(n),z=new Float64Array(n),kp=new Float64Array(n);
 for(let i=0;i<n;i++){const f=i*M/n,a=f|0,t=f-a,g=k=>o[(k+M)%M],off=.5*((2*g(a))+(-g(a-1)+g(a+1))*t+(2*g(a-1)-5*g(a)+4*g(a+1)-g(a+2))*t*t+(-g(a-1)+3*g(a)-3*g(a+1)+g(a+2))*t*t*t);x[i]=w.rx[i]-w.tz[i]*off;z[i]=w.rz[i]+w.tx[i]*off}
 for(let i=0;i<n;i++){const a=w.at(i-7),b=w.at(i+7),ax=x[i]-x[a],az=z[i]-z[a],bx=x[b]-x[i],bz=z[b]-z[i];kp[i]=(ax*bz-az*bx)/(Math.hypot(ax,az)*Math.hypot(bx,bz)*Math.hypot(x[b]-x[a],z[b]-z[a]))*2}
 if(w.goal)for(let i=0;i<12;i++)kp[i]=kp[n-1-i]=0;
 return lines[key]={x,z,kp}}

// q: [half width used, cornering g on snow, on ice, braking, lookahead base, lookahead per m/s, steering gain, yaw damping]
export function makePro(w,K,q,safe,top=99){const dn=K.ph.down||0;const sm=w.sm||(w.rail?.105:.17),sv=w.sv||(w.rail?62:42);const[lim,ga,gi,bk,l0,l1,sg,yd]=q,n=w.L,{x,z,kp}=racingLine(w,lim),v=new Float64Array(n);
 for(let i=0;i<n;i++){let g=mix(ga,gi,w.lakeM(x[i],z[i]));let cr=0;if(w.rail)for(let k=-12;k<=4;k+=4)cr=Math.max(cr,(2*w.rh[w.at(i+k)]-w.rh[w.at(i+k-9)]-w.rh[w.at(i+k+9)])/81); // cars go light over crests
  if(w.goal&&(i<26||i>n-26))cr=0;const q=Math.abs(kp[i]);v[i]=Math.min(K.ph.vm||75,top,Math.sqrt(g/Math.max(q+(q>.003?g*cr/11.3:0)-dn*.9,1e-4)));
  // when racing, stay on the ground over a crest that has a bend on it or just after it
  if((safe||K.ph.zero)&&!w.rail){let cr=0,b=0;for(let k=-6;k<=6;k+=3)cr=Math.max(cr,(2*w.rh[w.at(i+k)]-w.rh[w.at(i+k-9)]-w.rh[w.at(i+k+9)])/81);for(let k=0;k<50;k+=5)b=Math.max(b,Math.abs(kp[w.at(i+k)]));if(cr>.004&&b>.004)v[i]=Math.min(v[i],Math.sqrt(9.5/Math.max(cr-(dn>.004?dn:-dn),1e-4)))}}
 for(let r=0;r<2;r++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,ds=Math.hypot(x[j]-x[i],z[j]-z[i]),sl=(w.rh[j]-w.rh[i]);v[i]=Math.min(v[i],Math.sqrt(v[j]*v[j]+2*Math.max(1.5,bk*(1-.12*w.lakeM(x[i],z[i]))+sl*6+dn*.8*v[j]*v[j])*ds))}
 // o, for racing: off = metres to the right of the line, k = share of the line's speed, vmax = speed of the car in the way
 const lat=i=>-(x[i]-w.rx[i])*w.tz[i]+(z[i]-w.rz[i])*w.tx[i];
 const drive=(c,o)=>{const u=Math.max(c.u,0),la=l0+u*l1,i=w.at(c.idx+Math.round(la));let px=x[i],pz=z[i];if(o){const m=w.hw[i]-1.15,l=clamp(lat(i)+o.off,-m,m);px=w.rx[i]-w.tz[i]*l;pz=w.rz[i]+w.tx[i]*l}const dx=px-c.x,dz=pz-c.z,d=Math.hypot(dx,dz);
  let e=c.yaw+0-Math.atan2(dx,dz);e=Math.atan2(Math.sin(e),Math.cos(e));
  const need=2*Math.sin(e)/d,max=mix(.56,sm*(K.ph.sl||1),clamp(u/sv)); // curvature that reaches the target point
  const Z=K.ph.zero,steer=Z?clamp(need*sg/lockK(u,max,K.ph),-1,1):clamp((Math.atan(need*2.55)*sg+(need*u-c.w)*yd)/max,-1,1);
  let vt=v[w.at(c.idx+2+Math.round(u*.04))];if(o)vt=Math.min(vt*o.k,o.vmax);const over=u-vt,sl=Math.abs(c.slip);
  return{steer,gas:over>0?0:clamp(-over*.9+.15)*clamp(1-(sl-.22)*3),brake:over>.4?clamp(over*.7):0,hand:0}};drive.lat=lat;return drive}
