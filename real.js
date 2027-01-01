// The "real" way of driving: every car built from published figures of the real one, on four tyres that each carry their own load.
// Nothing here touches the arcade mode, which keeps its own physics in game.js.
import {clamp,mix,ss} from './world.js';
import {racingLine} from './pro.js';
const G=9.81,RHO=1.2;
// Published: ps, nm, kg (without driver), t0 (0-100 km/h), vmax (km/h); kw/rk peak power at rpm, nm/rt peak torque from..to rpm, red: rev limit, gr/fd: gear ratios and final drive
// (vg: speed at the limiter in each gear, km/h, for cars whose ratios are changed from race to race).
// Not published, or only in tests, and therefore estimated here: wf weight on the front wheels, h height of the centre of gravity, tr track, cda drag area (m2), df downforce in N at 1 m/s, dff its front share,
// mu grip of the dry tyre, fx drive to the front wheels, sh time for a gear change, lag of the turbo, bb share of braking in front, crew (kg)
export const SPEC={
 s12:{name:'雪原12号',ref:'架空の車。近いランチア デルタ Evoの値',ps:210,nm:300,kg:1300,t0:5.7,vmax:220,drv:'四駆',kw:154,rk:5750,rt:[3500,4200],red:6600,gr:[3.5,2.176,1.519,1.132,.929],fd:3.111*1.06,R:.306,wf:.57,h:.50,tr:1.51,cda:.84,df:.06,dff:.4,mu:.97,fx:.47,sh:.26,lag:.22,bb:.68,abs:1},
 evo:{name:'ランサーエボリューションVII',ref:'GSR(2001年)',ps:280,nm:383,kg:1400,drv:'四駆',kw:206,rk:6500,rt:[3300,4200],red:7400,gr:[2.928,1.950,1.407,1.031,.720],fd:4.529,R:.322,wf:.595,h:.50,tr:1.515,cda:.80,df:.12,dff:.35,mu:1.02,fx:.50,sh:.28,lag:.24,bb:.68,abs:1,t0:4.7,tt:1},
 yaris:{name:'GRヤリス Rally1',nick:'GRヤリス',ref:'2024年のラリー仕様。エンジンとモーターの合計で500馬力以上',ps:500,nm:500,kg:1260,drv:'四駆',kw:280,rk:6600,rt:[3600,4800],red:8200,vg:[64,98,133,168,204],R:.326,wf:.53,h:.42,tr:1.66,cda:1.02,df:.75,dff:.42,mu:1.34,fx:.50,sh:.07,lag:.06,bb:.60,crew:160,vmax:201,tv:1,hy:{w:1e5,n:180,j:1.1e6},race:1},
 imp:{name:'インプレッサ WRC',nick:'インプレッサ',ref:'WRC2005のラリー仕様',ps:300,nm:588,kg:1230,drv:'四駆',kw:224,rk:5500,rt:[3400,4200],red:7000,vg:[62,92,122,152,184,216],R:.326,wf:.55,h:.44,tr:1.60,cda:.92,df:.45,dff:.42,mu:1.27,fx:.50,sh:.08,lag:.07,bb:.60,crew:160,race:1},
 m5:{name:'M5 CS',ref:'改造していないF90型 M5 CS',ps:635,nm:750,kg:1825,t0:3.0,vmax:305,lim:1,drv:'四駆',kw:467,rk:6000,rt:[1800,5950],red:7200,gr:[5,3.2,2.143,1.72,1.313,1,.823,.64],fd:3.154,R:.354,wf:.54,h:.52,tr:1.61,cda:.84,df:.10,dff:.4,mu:1.30,fx:.38,sh:.10,lag:.10,bb:.64,abs:1,tcs:1},
 gtr:{name:'GT-R(R35)',nick:'GT-R',ref:'2017年モデル。実車と同じように滑る',ps:570,nm:637,kg:1770,drv:'四駆',vmax:315,lim:1,kw:419,rk:6800,rt:[3300,5800],red:7100,gr:[4.056,2.301,1.595,1.248,1.001,.796],fd:3.7,R:.354,wf:.54,h:.48,tr:1.60,cda:.64,df:.30,dff:.45,mu:1.27,fx:.42,sh:.06,lag:.06,bb:.62,abs:1,tcs:1,t0:2.8,tt:1},
 fd:{name:'RX-7',ref:'FD3S タイプRS(2000年)',ps:280,nm:314,kg:1280,drv:'後輪駆動',kw:206,rk:6500,rt:[4600,5200],red:8000,gr:[3.483,2.015,1.391,1,.719],fd:4.3,R:.318,wf:.50,h:.44,tr:1.46,cda:.58,df:.10,dff:.3,mu:1.02,fx:0,sh:.28,lag:.20,bb:.66,abs:1,t0:5.4,tt:1},
 supra:{name:'スープラ',ref:'JZA80 RZ 6速(1997年)',ps:280,nm:451,kg:1510,drv:'後輪駆動',kw:206,rk:5600,rt:[3400,3900],red:6900,gr:[3.827,2.36,1.685,1.312,1,.793],fd:3.266,R:.318,wf:.53,h:.48,tr:1.52,cda:.66,df:.12,dff:.35,mu:1.01,fx:0,sh:.30,lag:.22,bb:.67,abs:1},
 gt3:{name:'911 GT3 RS',ref:'992型(2022年)',ps:525,nm:465,kg:1450,t0:3.2,vmax:296,dfk:[409,200],drv:'後輪駆動',kw:386,rk:8500,rt:[6000,6600],red:9000,gr:[3.75,2.38,1.72,1.34,1.11,.96,.84],fd:4.54,R:.367,wf:.40,h:.44,tr:1.61,cda:.862,df:1.30,dff:.32,mu:1.36,fx:0,sh:.05,lag:0,bb:.56,abs:1,tcs:1,na:1,eff:.83},
 f40:{name:'F40',ref:'触媒なしの欧州仕様(1987年)。公表の重さは乾燥重量',ps:478,nm:577,kg:1100,wet:110,t0:4.1,vmax:324,drv:'後輪駆動',kw:352,rk:7000,rt:[3900,4400],red:7750,gr:[2.77,1.71,1.23,.96,.77],fd:3.5,R:.333,wf:.42,h:.43,tr:1.60,cda:.65,df:.28,dff:.35,mu:1.12,fx:0,sh:.24,lag:.30,bb:.58},
 f1:{name:'F1マシン',ref:'2025年の規則と、よく知られた目安の値',ps:1000,nm:620,kg:800,drv:'後輪駆動',t0:2.6,tt:1,kw:745,rk:11200,rt:[8500,10600],red:12200,vg:[98,136,170,204,238,272,308,346],R:.36,wf:.455,h:.28,tr:1.62,cda:1.30,df:3.9,dff:.44,mu:1.72,fx:0,sh:.03,lag:0,bb:.56,crew:20,race:1}};
// ---- derived once
for(const id in SPEC){const s=SPEC[id];s.id=id;s.m=s.kg+(s.wet||0)+(s.crew??75);s.eff??=s.race?.90:s.fx?.84:.88;s.kd=.5*RHO*s.cda;if(s.vg){s.gr=s.vg.map(v=>s.red*.10472*s.R/(v/3.6));s.fd=1}s.ov=s.gr.map(g=>g*s.fd);s.top=s.red*.10472/s.ov.at(-1)*s.R;if(s.lim)s.top=Math.min(s.top,s.vmax/3.6)}
// wheelbase from the model of the car
const prep=K=>{const s=SPEC[K.id];if(!s.L){s.L=K.wz*2;s.a=s.L*(1-s.wf);s.b=s.L*s.wf;s.J=s.m*s.a*s.b*(s.race?.78:.92)}return s};
export const spec=prep;
// torque at full throttle: up to the plateau, along it, and on to the rated power
export function torque(s,n){const w=n*.10472,[a,b]=s.rt,Tp=s.kw*1e3/(s.rk*.10472);if(n<a)return s.nm*mix(s.na?.62:.38,1,ss(s.na?1500:700,a,n));if(n<=b)return s.nm;if(n<s.rk)return mix(s.nm,Tp,((n-b)/(s.rk-b))**1.15);return n<s.red?Tp*s.rk/n*(1-.14*(n-s.rk)/(s.red-s.rk)):0}
// roads: mu times the dry tyre's grip, ap: slip angle of most grip (rad), fall: what is left of it far beyond, rr rolling resistance. Winter, rain and gravel tyres are taken as fitted
export const SURF={dry:{mu:1,ap:.125,fall:.80,rr:.013},wet:{mu:.74,ap:.115,fall:.78,rr:.015},snow:{mu:.47,ap:.19,fall:.90,rr:.022},gravel:{mu:.66,ap:.22,fall:.92,rr:.024},gwet:{mu:.60,ap:.21,fall:.92,rr:.028}};
export const surfOf=(CO,dry)=>CO.th?CO.gr?dry?SURF.gravel:SURF.gwet:dry?SURF.dry:SURF.wet:SURF.snow;
// racing rubber and downforce tyres lose their advantage on loose ground
const tyre=(s,R)=>R.mu*(R.ap>.15?mix(s.mu,1.02,.75):s.mu);
const SLIDE=q=>q<=1?q*(1.5-.5*q*q):1; // rising part of the curve: slope 1.5, flat at the top
const grip=(q,fall)=>q<=1?SLIDE(q):mix(1,fall,1-Math.exp(-(q-1)*.55));
// the sharpest the wheel turns the road wheels at this speed: what the bend at the limit needs, and the slip angle of the front tyres on top. Full lock is there for catching a slide
const lockOf=(s,u,mu,ap)=>Math.min(.60,s.L*(mu*G+mu*s.df/s.m*u*u)/Math.max(u*u,1)+ap*1.12);
// I: steer, gas, brake, hand, aid (1: electronic help). e: deep (off the road 0..1), ice, slope, air (1: on the ground), soft: extra drag of deep gravel
const FZ=new Float64Array(4),FX=new Float64Array(4),FY=new Float64Array(4);
export function realStep(c,K,I,dt,R,e){const s=prep(K),aid=I.aid?1:0,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw);let u=c.vx*sy+c.vz*cy,v=-c.vx*cy+c.vz*sy;
 const mu0=tyre(s,R)*mix(mix(1,.50,e.ice),R.ap>.15?.80:.48,e.deep),ap=mix(R.ap,.20,e.deep),sp=Math.hypot(u,v),u1=Math.max(Math.abs(u),.1),beta=u>4?Math.atan2(v,u):0;
 // ---- load on each tyre: weight, the air, and what acceleration and cornering shift across
 const ds=(e.slope-(c.sl??e.slope))/dt;c.sl=e.slope;c.nz=mix(c.nz??1,clamp(1+ds*u/G,.15,2),1-Math.exp(-dt*14));
 c.fa=mix(c.fa||0,c.ax||0,1-Math.exp(-dt*11));c.fy=mix(c.fy||0,c.ay||0,1-Math.exp(-dt*11));
 const W=s.m*G*c.nz*e.air,D=s.df*u*u*e.air*(1-.35*Math.min(1,Math.abs(beta)*3)),tx=clamp(s.m*c.fa*s.h/s.L,-W*.45,W*.45)*e.air,ty=s.m*c.fy*s.h/s.tr*e.air;
 const Nf=W*s.wf+D*s.dff-tx,Nr=W*(1-s.wf)+D*(1-s.dff)+tx,rf=s.fx>.45?.52:s.wf<.45?.60:.56; // turning right loads the left side
 FZ[0]=Math.max(Nf/2+ty*rf,0);FZ[1]=Math.max(Nf/2-ty*rf,0);FZ[2]=Math.max(Nr/2+ty*(1-rf),0);FZ[3]=Math.max(Nr/2-ty*(1-rf),0);
 // ---- steering
 const lk=lockOf(s,u1,mu0,ap),opp=I.steer*beta>.0||I.steer*c.w<-.05,max=opp?Math.max(lk,Math.min(.6,Math.abs(beta)*1.15+ap)):lk,self=u>5?beta*(.62+.20*aid)*(1-.35*Math.abs(I.steer)*(I.steer*beta<0?1:0)):0;
 c.steer+=clamp(I.steer*max-c.steer,-dt*2.1,dt*2.1);const de=clamp(c.steer+self,-.62,.62);
 // ---- engine and gearbox: changes up at the best moment and down when the next lower gear pulls harder
 let g=clamp(c.rg||0,0,s.gr.length-1)|0;const rev=i=>Math.abs(u)/s.R*s.ov[i]*9.5493,hi=s.red*.985;c.gs=Math.max(0,(c.gs||0)-dt);
 if(!c.gs){if(rev(g)>hi&&g<s.gr.length-1){g++;c.gs=s.sh}else if(g&&rev(g-1)<Math.min(s.rk*(I.gas>.5?1:.82),hi*.93)&&rev(g)<s.rk*.80&&(c.up||0)<=0){g--;c.gs=s.sh*.7;c.up=.35}}c.up=Math.max(0,(c.up||0)-dt);c.rg=g;
 const launch=s.rt[0]*(s.race||s.fx?1.05:.95),n=clamp(Math.max(rev(g),g===0&&I.gas?launch*(1-.25*clamp(u/12)):900),900,s.red+50);c.rn=n/s.red;
 // the turbo needs a moment to blow again after the throttle was shut
 const want=I.gas*(c.gs?0:1),lg=s.lag*mix(1.5,.55,clamp(n/s.rk));c.tb=s.lag?(c.tb??.4)+clamp(I.gas-(c.tb??.4),-dt*2.2,dt/Math.max(lg*1.6,.01)):1;
 let F=want>0?torque(s,n)*(s.lag?.42+.58*c.tb:1)*want*s.ov[g]*s.eff/s.R:0;if(want&&rev(g)>s.red*1.01||s.lim&&u>s.top)F=0;
 // hybrid of the Rally1 car: 100 kW and 180 Nm for some seconds after every braking
 c.hr=0;if(s.hy){let b=c.hb??1;if(I.brake>.1&&u>7){b=Math.min(1,b+dt*.30*I.brake);c.hr=.5}const go=I.gas>.55&&I.brake<.1&&u>2&&b>0&&(c.hon||b>.2)?1:0;c.hon=!!go;c.hs=go?1:0;if(go){const p=Math.min(s.hy.w*.9/Math.max(u,3),s.hy.n*s.ov[g]*.9/s.R)*I.gas;F+=p;b=Math.max(0,b-p*u*dt/s.hy.j)}c.hb=b}
 if(I.brake>0&&u<.8&&!I.gas)F=u>-7?-I.brake*s.m*3.2:0;
 const eb=!I.gas&&u>3?-Math.min(s.nm*.16*s.ov[g]*(n/s.red)/s.R,s.m*2):0;
 // ---- wishes of pedals, shared out over the wheels: the limited-slip differentials send the drive where the load is
 const rev0=F<0&&u<1,Br=I.brake>0&&u>.8?I.brake*mu0*(s.m*G+D)*1.12:0,lsd=s.race||s.tcs?.85:.65,share=(i,j)=>mix(.5,FZ[i]/Math.max(FZ[i]+FZ[j],1),lsd);
 const Ff=(F+eb)*s.fx,Fr=(F+eb)*(1-s.fx);FX[0]=Ff*share(0,1);FX[1]=Ff-FX[0];FX[2]=Fr*share(2,3);FX[3]=Fr-FX[2];
 const sg=u>0?1:-1;if(Br){const dyn=clamp(FZ[0]+FZ[1],0,1e9)/Math.max(FZ[0]+FZ[1]+FZ[2]+FZ[3],1),bb=s.abs||aid?mix(s.bb,dyn,.8):s.bb+.03,a=(FZ[0]/Math.max(FZ[0]+FZ[1],1)),b=(FZ[2]/Math.max(FZ[2]+FZ[3],1));FX[0]-=sg*Br*bb*mix(.5,a,.8);FX[1]-=sg*Br*bb*mix(.5,1-a,.8);FX[2]-=sg*Br*(1-bb)*mix(.5,b,.8);FX[3]-=sg*Br*(1-bb)*mix(.5,1-b,.8)}
 // ---- each tyre
 const abs=aid||s.abs,tc=aid;let X=0,Y=0,M=0,lock=0,spin=0;const cd=Math.cos(de),sd=Math.sin(de),F0=s.m*G/4;
 let qf=0,qr=0;for(let i=0;i<4;i++){const fr=i<2,x=(i&1?.5:-.5)*s.tr,z=fr?s.a:-s.b,N=FZ[i],ul=Math.max(Math.abs(u-c.w*x),3),al=Math.atan2(v+c.w*z,ul)*(1)-(fr?de*(u<-.5?-1:1):0),q=Math.abs(al)/ap;
  const mx=mu0*clamp(1-.055*(N/F0-1),.72,1.07)*N; // a tyre pressed harder holds a little less for each kilo
  let fy=-Math.sign(al)*mx*grip(q,R.fall),fx=FX[i];if(fr)qf=Math.max(qf,q);else qr=Math.max(qr,q);
  if(!fr&&I.hand){fx=-sg*mx*.62*clamp(Math.abs(u));fy*=.42}
  else{const r=Math.abs(fx)/Math.max(mx,1);const room=Math.sqrt(Math.max(1-Math.min(q,1)**2*.94,.06)),drv=fx*sg>0&&!rev0;
   if(drv?tc:abs){const k=drv?mix(.97,room,.80)*(R.ap>.15?.97:.98):Math.max(room,.55)*.97;if(r>k){fx*=k/r}fy*=Math.sqrt(Math.max(1-Math.min(Math.abs(fx)/Math.max(mx,1),1)**2*(drv?.90:.86),.04))}
   else if(r>1){const o=clamp((r-1)*2.2);fx=Math.sign(fx)*mx*mix(1,R.fall*.96,o);fy*=mix(.30,.14,o);drv?spin=Math.max(spin,o):lock=Math.max(lock,o)}
   else fy*=Math.sqrt(1-r*r*.96)}
  const Fl=fr?fx*cd-fy*sd:fx,Fa=fr?fy*cd+fx*sd:fy;X+=Fl;Y+=Fa;M+=Fa*z-Fl*x}
 // the help that modern cars have: it brakes single wheels to stop the tail from coming round, and eases the throttle
 if(aid&&u>7&&!I.hand){const br=Math.atan2(v-c.w*s.b,u),lim=ap*.95,o=ss(lim*.55,lim*1.25,Math.abs(br)),path=clamp(c.ay/Math.max(u,5),-2,2);if(o){const A=mu0*s.m*G*s.tr*.42,need=(path-c.w+(br-clamp(br,-lim*.6,lim*.6))*4.5)*s.J*9;M=mix(M,M*.35,o*(M*br<0?1:0))+clamp(need,-A,A)*o;X-=Math.abs(X)*.06*o+mu0*s.m*G*.10*ss(lim,lim*2,Math.abs(br))}c.esc=o}else c.esc=0;
 // ---- air, rolling, slope
 const drag=s.kd*(1-.4*(c.dft||0))*u*Math.abs(u)+R.rr*(s.m*G+D)*(1+u*u/5000)*clamp(u*2,-1,1)+s.m*(1-(s.race&&K.id!=='f1'?.45:0))*(e.deep*(u*.16+Math.sign(u)*Math.min(Math.abs(u),2)*.7)+e.soft*u*.10);
 const ax=X/s.m-drag/s.m-e.slope*G*e.air,ay=Y/s.m;u+=ax*dt;v+=ay*dt;if(Math.abs(u)<.06&&!I.gas&&!I.brake)u*=.8;
 c.w+=M/s.J*dt;c.w*=Math.exp(-dt*(e.air?.35:.1));c.w=clamp(c.w,-4,4);
 if(sp<4){const k=1-Math.exp(-dt*12*(1-ss(2.5,4,sp)));c.w=mix(c.w,u*Math.tan(de)/s.L,k);v*=Math.exp(-dt*6*(1-ss(2.5,4,sp)))}
 c.vx=u*sy-v*cy;c.vz=u*cy+v*sy;c.yaw-=c.w*dt;c.x+=c.vx*dt;c.z+=c.vz*dt;c.u=u;c.slip=Math.atan2(v,Math.max(Math.abs(u),2))*e.air;c.ax=ax;c.ay=ay;
 // sound of the tyres: 1 at the limit
 {const k=1-Math.exp(-dt*6),z=sp>6?e.air:0;c.edge=mix(c.edge||0,z*(.15+.85*Math.max(qf,qr)+spin*.9+lock*1.1),k);c.wsp=spin;c.lk=lock}
 return u}
// what this physics makes of the car on a dry road: 0-100 km/h and top speed
export function figures(K){const s=prep(K);if(!s.fig){const c={x:0,z:0,yaw:0,vx:0,vz:0,w:0,u:0,steer:0},e={deep:0,ice:0,slope:0,air:1,soft:0},I={steer:0,gas:1,brake:0,aid:1};let t=0,t0=0;while(t<70){realStep(c,K,I,1/120,SURF.dry,e);t+=1/120;if(!t0&&c.u>=27.78)t0=t}s.fig={t0,vmax:c.u*3.6}}return s.fig}
export const downK=K=>{const s=prep(K);return s.df/s.m};
// what the tyres hold sideways (m/s2) at speed u: the axle that gives up first, with the load moved to the outer wheels. Worked out once for each car and road
const HT=new Map;
function holds(K,R){const key=K.id+R.mu+'/'+R.ap;let t=HT.get(key);if(t)return t;const s=prep(K),m=tyre(s,R),F0=s.m*G/4,rf=s.fx>.45?.52:s.wf<.45?.60:.56,mx=N=>clamp(1-.055*(N/F0-1),.72,1.07)*N;t=new Float32Array(64);
 for(let i=0;i<64;i++){const u=i*2,D=s.df*u*u,Nf=s.m*G*s.wf+D*s.dff,Nr=s.m*G*(1-s.wf)+D*(1-s.dff),dr=s.kd*u*u+R.rr*(s.m*G+D);let ay=m*G;for(let n=0;n<8;n++){const ty=s.m*ay*s.h/s.tr,ax=(N,q)=>mx(Math.max(N/2+ty*q,0))+mx(Math.max(N/2-ty*q,0)),f=m*ax(Nf,rf),r=m*ax(Nr,1-rf),d=q=>Math.sqrt(Math.max(1-q*q,.1));ay=mix(ay,Math.min(f*d(dr*s.fx/f)/s.wf,r*d(dr*(1-s.fx)/r)/(1-s.wf))/s.m,.7)}t[i]=ay*.965}
 HT.set(key,t);return t}
export function hold(K,R,u){const t=holds(K,R),x=clamp(u/2,0,62.99),i=x|0;return mix(t[i],t[i+1],x-i)}
// speed for a curvature q, cr: crest (1/m). f: share of the limit
export function bendV(K,R,q,cr=0,f=1){const s=prep(K),t=holds(K,R),k=(q+cr*t[0]/G)/(f*f);if(k<1e-5)return s.top;let u=Math.sqrt(t[0]/k);for(let n=0;n<14&&u<s.top;n++)u=mix(u,Math.sqrt(hold(K,R,u)/k),.8);return Math.min(s.top,u)}
const crest=(w,i)=>{if(!w.rail||w.goal&&(i<26||i>w.L-26))return 0;let c=0;for(let j=-12;j<=4;j+=4)c=Math.max(c,(2*w.rh[w.at(i+j)]-w.rh[w.at(i+j-9)]-w.rh[w.at(i+j+9)])/81);return c*.9};
const ice=(R,l)=>l>.01?{...R,mu:R.mu*mix(1,.5,l)}:R;
// speed advice for every metre: v in the bend, a what still leaves room to brake, k the bend it is for. f: share of the limit
export function advice(w,K,R,kap,f,lake){const n=w.L,s=prep(K),v=new Float32Array(n),a=new Float32Array(n),k=new Int32Array(n),m=tyre(s,R),iced=Array.from({length:5},(_,j)=>ice(R,j/4));for(let i=0;i<n;i++){v[i]=a[i]=bendV(K,iced[Math.round(clamp(lake(i))*4)],Math.abs(kap[i]),crest(w,i),f);k[i]=i}
 for(let r=0;r<(w.goal?1:2);r++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,u=a[j],q=Math.abs(kap[j]),gr=hold(K,R,u)*(1-.5*lake(i)),lat=clamp(u*u*q/Math.max(gr,1)),B=Math.sqrt(1-lat*lat*.9)*gr*.90*f+s.kd*u*u/s.m+(w.rh[j]-w.rh[i])*G,b=Math.sqrt(u*u+2*Math.max(B,1)*1);if(b<a[i]){a[i]=b;k[i]=k[j]}}
 return{v,a,k}}
// how far to turn the wheel (-1..1) so that the car follows a bend of curvature q: the angle of the bend, what the tyres need on top, and a correction by how fast the car really turns
export function wheelFor(K,R,c,q,add=0){const s=prep(K),u=Math.max(c.u,0),mu=tyre(s,R),t=clamp(Math.abs(u*u*q)/hold(K,R,u)),al=R.ap*(.68*t+.30*t**5);
 return clamp((s.L*q+Math.sign(q)*al*(s.wf>.5?.34:.22)+(q*u-c.w)*(R.ap>.15?.30:.24)*clamp(u/10)+add)/lockOf(s,Math.max(u,.1),mu,R.ap),-1,1)}
// model driver: racing line, speeds from the car's own limits, a look ahead point, and the same inputs a player has. m: share of the limit used
export function realPro(w,K,R,m,lim=4){const s=prep(K),{x,z,kp}=racingLine(w,lim),n=w.L,lake=i=>w.lakeM(x[i],z[i]),A=advice(w,K,R,kp,m,lake).a,mu=tyre(s,R);
 const lat=i=>-(x[i]-w.rx[i])*w.tz[i]+(z[i]-w.rz[i])*w.tx[i];
 const drive=(c,o)=>{const u=Math.max(c.u,0),la=4.5+u*(R.ap>.15?.34:.30),i=w.at(c.idx+Math.round(la));let px=x[i],pz=z[i];if(o){const h=w.hw[i]-1.15,l=clamp(lat(i)+o.off,-h,h);px=w.rx[i]-w.tz[i]*l;pz=w.rz[i]+w.tx[i]*l}
  const dx=px-c.x,dz=pz-c.z,d=Math.hypot(dx,dz);let e=c.yaw-Math.atan2(dx,dz);e=Math.atan2(Math.sin(e),Math.cos(e));const q=2*Math.sin(e)/d,ay=u*u*q,pk=hold(K,R,u),sat=clamp(Math.abs(ay)/pk),al=R.ap*(sat<.96?.68*sat+.30*sat**5:1);
  // wheel angle for the bend, a correction for the yaw rate, all as a share of what the wheel can do at this speed
  const de=s.L*q+Math.sign(q)*al*(s.wf>.5?.34:.22)*(1)+(q*u-c.w)*(R.ap>.15?.16:.10)*clamp(u/10),lk=lockOf(s,Math.max(u,.1),mu,R.ap),sl=Math.abs(Math.atan2(c.u?(-c.vx*Math.cos(c.yaw)+c.vz*Math.sin(c.yaw)):0,Math.max(u,3)));
  let vt=A[w.at(c.idx+2+Math.round(u*.05))];if(o)vt=Math.min(vt*o.k,o.vmax);const over=u-vt,room=Math.sqrt(Math.max(1-sat*sat*.92,.05));
  const g=over>0?0:clamp(-over*1.1+.2)*clamp(1-(sl-R.ap*1.1)*4)*(s.fx?clamp(room*1.7+.10,.35,1):clamp(room*1.5+.08,.22,1));return{steer:clamp(de/lk,-1,1),gas:g<.03?0:g,brake:over>.35?clamp(over*.55)*Math.max(room,.35):0,hand:0,aid:1}};drive.lat=lat;return drive}
