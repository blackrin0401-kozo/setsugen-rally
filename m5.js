import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
// BMW M5 CS (F90), tuned: deep green with bronze details, carbon bonnet inserts, roof, splitter, skirts, diffuser and rear wing.
// Real size: 4965 x 1903 x 1473 mm, wheelbase 2982 mm, 20-inch wheels. Front is +z, the driver's left is +x.
const GREEN=[.0085,.034,.0235],BRONZE=[.42,.235,.085];
const TW=512,TH=256,px=(x0,y0,x1,y1)=>[x0/TW,1-y1/TH,x1/TW,1-y0/TH];
const M={paint:[GREEN,.30,.10,0,7],shade:[[.004,.014,.010],.45,0,0,0],black:[[.012,.013,.015],.8,0,0,8],trim:[[.016,.017,.019],.35,0,0,0],glass:[[.010,.014,.018],.05,0,0,7],gap:[[.001,.004,.003],.8,0,0,0],cool:[[.09,.095,.10],.6,.3,0,8],
 carbon:[[.020,.021,.024],.26,.1,0,7],bronze:[BRONZE,.30,.25,0,7],lens:[[.040,.045,.052],.06,.2,0,7],facet:[[.46,.49,.53],.14,.7,0,7],lamp:[[.93,.95,1],.12,0,.55,3],drl:[[1,.62,.10],.12,0,1.1,3],lampR:[[.026,.028,.032],.12,.3,0,0],
 tail:[[.21,.003,.005],.08,0,0,4],tailR:[[.055,.002,.004],.10,0,0,7],chrome:[[.62,.64,.67],.2,.35,0,0],steel:[[.20,.205,.215],.25,.5,0,0],alloy:[BRONZE,.32,.30,0,0],tyre:[[.018,.019,.021],.90,0,0,0],cal:[[.62,.035,.02],.35,0,0,7]};
const PLAN=[[0,2.375],[.30,2.362],[.56,2.305],[.73,2.20],[.83,2.04],[.880,1.84],[.900,1.49],[.896,.9],[.896,.1],[.898,-.7],[.908,-1.49],[.898,-2.0],[.862,-2.32],[.76,-2.49],[.46,-2.565],[0,-2.585]];
const SHOULDER=[[2.37,.800],[2.15,.822],[1.9,.855],[1.5,.900],[1.1,.935],[.7,.962],[.2,.982],[-.5,1.003],[-1.2,1.030],[-1.8,1.058],[-2.2,1.072],[-2.6,1.066]];
const CROWN=[[2.37,.800],[2.2,.848],[1.9,.902],[1.5,.955],[1.2,.985],[.95,1.005],[-1.5,1.085],[-2.0,1.108],[-2.45,1.120],[-2.6,1.100]];
const ROWS=[[.135,-.05,.150,-.030,.195,-.060],[.145,.004,.160,.004,.205,-.020],[.230,.016,.255,.012,.330,-.002],[.242,.0,.270,-.010,.345,-.010],[.40,.004,.42,-.014,.45,-.002],[.50,.008,.552,-.010,.555,.006],[.565,.004,.560,-.002,.585,.008],[.60,.0,.60,.0,.60,.004],
 [.10,-.004,.10,-.002,.12,-.026],[.30,-.010,.34,.004,.24,-.034],[.60,-.024,.66,.008,.60,-.036],[.86,-.052,.88,-.028,.90,-.024],[1,-.110,1,-.072,1,-.030]];
const CABIN=[[0,1.08],[.37,1.045],[.64,.92],[.765,.68],[.800,.30],[.805,-.30],[.795,-.95],[.765,-1.38],[.66,-1.66],[.36,-1.78],[0,-1.81]],ROOF=[[0,.30],[.31,.28],[.51,.215],[.585,.08],[.605,-.15],[.608,-.50],[.598,-.85],[.575,-1.06],[.51,-1.17],[.28,-1.23],[0,-1.245]];
const round=(P,n=2)=>{while(n--)P=P.flatMap((b,i)=>{const a=P[(i+P.length-1)%P.length],c=P[(i+1)%P.length];return[[mix(b[0],a[0],.22),mix(b[1],a[1],.22)],[mix(b[0],c[0],.22),mix(b[1],c[1],.22)]]});return P};
export function buildM5(T,K,GB,mat,cellUV,tireR){const TR=tireR(K),WZ=K.wz,AY=.352,AR=.392;
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M);
 const S=80,OL=[];for(let j=0;j<=S;j++){const t=j/S*15,p=curve(PLAN,t),q=curve(PLAN,Math.min(15,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]),o={x:p[0],z:p[1],nx:-d[1],nz:d[0]};if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,N=ROWS.length-1,shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.80,2.18,o.z),wr=ss(-1.95,-2.38,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60,table(SHOULDER,o.z),y);
  // muscular arches, blended out along the flanks
  for(const z of[WZ,-WZ]){const dz=o.z-z,q=Math.hypot(dz*.80,y-AY);d+=(z>0?.036:.044)*ss(.70,.46,q)*ss(.28,.42,y)*Math.abs(o.nx)}
  // sculpted lower doors
  d-=.030*ss(.92,.55,o.z)*ss(-1.02,-.70,o.z)*ss(.34,.46,y)*ss(.74,.56,y);return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 let half=grid(N,S,(a,b,i,j)=>shell(i,j),p=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.7,1.7)]);
 // bonnet: a centre channel between two raised ribs; boot: small ducktail
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3));let y=mix(table(CROWN,z),ye,q**2.4);const f=ss(2.32,2.0,z)*ss(.80,1.05,z),r=.13+.17*ss(2.3,1.1,z);y+=f*(.017*ss(.09,.02,Math.abs(x-r-.03))+.010*ss(.62,.50,x)*ss(r-.02,r+.05,x));y+=.020*ss(-2.38,-2.55,z)*(1-q**4);return y};
 half.push(...grid(16,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},()=>[0,1,0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=1.434-.050*ss(.30,.60,r[0])-.022*ss(-.5,-1.2,r[1]),k=Math.sin(t*Math.PI)*.022,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(12,60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.35]);
 cabin.push(...grid(8,60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=1.473-.036*ss(-.02,.31,e[2])-.062*ss(-.45,-1.26,e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=H,XY=v=>[v[0],v[1]],front=t=>!t.top&&t[0][2]>1.5,rear=t=>!t.top&&t[0][2]<-1.6,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top,skin=half.slice(),nose=skin.filter(front),stern=skin.filter(rear),flank=skin.filter(side);
 const zf=(x,y)=>find(nose,XY,[x,y])?.[2]??2.3,zr=(x,y)=>find(stern,XY,[x,y])?.[2]??-2.5;
 for(const z of[WZ,-WZ]){const P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(flank,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('paint',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.12),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose: kidneys in a bronze frame
 {const P=round([[.020,.610],[.020,.768],[.330,.774],[.400,.738],[.355,.612],[.300,.578],[.060,.576]],2),G=P.map(([x,y])=>[.205+(x-.205)*1.06,.675+(y-.675)*1.13]).map(([x,y])=>[Math.max(x,.006),y]);const fr=cut(half,G,F,front);recess(fr,P,F,null,[0,0,-.055],'black','bronze');put('bronze',fr)}
 // lower intakes
 {const m=recess(half,[[-.01,.482],[.400,.486],[.500,.300],[.440,.252],[-.01,.250]],F,front,[0,0,-.080],null,'black',i=>i===4),c=cut(m,[[-.02,.24],[-.02,.6],[.36,.6],[.36,.24]],XY);put('cool',c);put('black',m)}
 {const P=[[.585,.468],[.700,.512],[1.040,.520],[1.085,.440],[1.030,.300],[.660,.272],[.590,.350]],m=recess(half,P,F,front,[-.02,0,-.075],null,'black');put('black',m);line(half,'carbon',[...P,P[0]],.016,F,front)}
 put('carbon',cut(half,[[-.1,.0],[1.34,0],[1.34,.232],[-.1,.232]],F,front));
 // headlamps: smoked lens, two projectors, yellow hooks
 {const lens=round([[.445,.690],[.455,.742],[.70,.768],[1.02,.794],[1.225,.806],[1.130,.752],[.94,.694],[.68,.664],[.49,.662]],1),G=lens.map(([x,y])=>[.80+(x-.80)*1.02,.727+(y-.727)*1.09]);const q=cut(half,G,F,front),L=cut(q,lens,F);put('gap',q);
  for(const[x,y,r]of[[.585,.711,.027],[.850,.735,.028]]){const b=cut(L,ring(x,y,r,18),F),d=cut(b,ring(x,y,r*.72,16),F),e=cut(d,ring(x,y,r*.34,12),F);put('facet',b);put('lampR',d);put('lamp',e);
   const s=.085;for(const Q of[[[x-s,y-.036],[x-s+.015,y-.036],[x-s+.034,y+.026],[x-s+.018,y+.026]],[[x-s,y-.037],[x+s*.80,y-.029],[x+s*.80,y-.017],[x-s,y-.024]],[[x+s*.80-.012,y-.029],[x+s*.80,y-.029],[x+s*1.12,y+.018],[x+s*1.12-.016,y+.018]]])put('drl',cut(L,Q,F))}
  put('lens',L)}
 line(half,'gap',[[.0,.7975],[.42,.7905],[.62,.795]],.005,F,front);line(half,'gap',[[1.15,.735],[1.30,.69],[1.42,.68]],.005,F,front);
 // ---- flanks
 const D=(P,w=.006,k='gap')=>line(half,k,P,w,Z,side);D([[.800,.952],[.800,.62],[.765,.44],[.730,.262]]);D([[-.270,.990],[-.270,.262]]);D([[-1.185,1.025],[-1.215,.90],[-1.165,.78],[-1.075,.68],[-1.010,.54],[-.965,.262]]);D([[.73,.262],[-.965,.262]]);
 // the gill behind the front wheel, with its bronze blade
 recess(half,[[1.060,.845],[.825,.880],[.838,.810],[.985,.768],[1.065,.775]],Z,side,[-.022,0,0],'black','shade');D([[1.050,.812],[.860,.843]],.012,'bronze');
 for(const[z,y]of[[-.10,.872],[-1.04,.905]])put('shade',cut(half,ring(z,y,.085,16,.028),Z,side));
 // ---- tail
 {const lens=round([[.395,.868],[.400,.955],[.62,.988],[.92,.998],[1.24,.985],[1.32,.950],[1.12,.850],[.86,.812],[.52,.815]],1),G=lens.map(([x,y])=>[.82+(x-.82)*1.015,.905+(y-.905)*1.06]);const q=cut(half,G,R,rear),L=cut(q,lens,R);put('gap',q);
  put('tail',cut(L,[[.43,.838],[.86,.832],[1.12,.868],[1.10,.888],[.86,.856],[.43,.862]],R));put('tail',cut(L,[[1.10,.866],[1.21,.915],[1.29,.962],[1.255,.968],[1.17,.925],[1.075,.888]],R));put('tail',cut(L,[[.43,.838],[.462,.838],[.490,.945],[.448,.945]],R));put('tail',cut(L,[[.55,.905],[1.02,.925],[1.03,.945],[.56,.927]],R));put('tailR',L)}
 line(half,'gap',[[-.01,.728],[.42,.728],[.56,.80]],.007,R,rear);line(half,'gap',[[.63,.995],[.70,1.055]],.006,R,rear);line(half,'gap',[[0,.655],[.9,.655],[1.35,.668]],.005,R,rear);
 {const P=[[1.02,.590],[1.075,.600],[1.115,.400],[1.030,.385]];recess(half,P,R,rear,[-.02,0,.03],'black','shade')}
 put('trim',cut(half,[[-.1,.1],[-.1,.455],[.40,.455],[.80,.40],[1.02,.1]],R,rear));
 // ---- bonnet and boot lid
 line(half,'gap',[[.62,2.215],[.755,2.05],[.795,1.85],[.808,1.50],[.800,1.15],[.785,.90]],.007,H,top);line(half,'gap',[[.735,-2.42],[.735,-2.1],[.70,-1.72]],.007,H,top);
 recess(half,[[.340,1.700],[.505,1.640],[.520,1.440],[.375,1.490]],H,top,[0,-.030,0],'black','carbon');put('carbon',cut(half,[[-.01,2.08],[.105,2.08],[.255,1.20],[-.01,1.20]],H,top));put('black',cut(half,[[-.01,1.165],[.50,1.130],[.72,.98],[.74,.82],[-.01,.80]],H,top));
 // ---- cabin
 put('glass',cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A));put('glass',cut(cabin,[[8.24,.10],[10.1,.10],[10.1,.93],[8.16,.93]],A));
 {const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.3&&t[0][7]<1.01,W=[[.665,1.000],[.36,1.200],[.08,1.345],[-.12,1.383],[-.55,1.385],[-.92,1.330],[-1.36,1.130],[-1.345,1.092],[-1.16,1.040]],q=cut(cabin,W,Z,cs);
  put('glass',cut(q,[[.555,1.022],[.32,1.190],[.06,1.318],[-.12,1.360],[-.235,1.363],[-.235,1.030]],Z));put('glass',cut(q,[[-.295,1.032],[-.295,1.364],[-.55,1.361],[-.90,1.308],[-1.01,1.262],[-1.01,1.052]],Z));put('glass',cut(q,[[-1.035,1.054],[-1.035,1.250],[-1.300,1.132],[-1.290,1.102],[-1.16,1.062]],Z));put('trim',q)}
 // carbon roof skin
 put('carbon',cut(cabin,[[-.5,1.10],[10.5,1.10],[10.5,2.1],[-.5,2.1]],A));
 put('paint',half);put('paint',cabin);mirror();
 const back=t=>!t.top&&t[0][2]<-2.3&&t[0][5]<-.3;back.whole=1;recess(parts.paint,[[-.300,.905],[.300,.905],[.350,.765],[-.350,.765]],XY,back,[0,0,.030],'paint','shade');
 for(const k in parts)emit(k,parts[k]);
 // kidney bars
 for(const s of[-1,1])for(let i=0;i<9;i++){const x=.046+i*.037,h=i>7?.12:i>6?.15:.178;for(const e of[-.004,.004])B(s*(x+e),.676+(i>7?.022:i>6?.012:0),zf(x,.68)-.022,.0035,h,.030,'trim')}
 for(let i=0;i<9;i++)B(0,.275+i*.023,zf(0,.36)-.048,.80-.02*Math.abs(i-4),.004,.010,'trim');
 // splitter: a plate that follows the nose, with struts
 {const O=[];for(let j=0;j<=S;j++){const o=OL[j];if(o.z<1.93)break;O.push([o.x+o.nx*.012,o.z+o.nz*.012,o.x+o.nx*.085,o.z+o.nz*.085])}for(const s of[-1,1])for(let j=0;j<O.length-1;j++){const a=O[j],b=O[j+1],p=(q,k,y)=>[s*q[k],y,q[k+1]],y0=.118,y1=.134;const t=[];parts.x=t;
   for(const[y,n]of[[y1,[0,1,0]],[y0,[0,-1,0]]])quad('x',p(a,0,y),p(b,0,y),p(b,2,y),p(a,2,y),n);quad('x',p(a,2,y0),p(b,2,y0),p(b,2,y1),p(a,2,y1),[s*(a[2]-a[0]),0,a[3]-a[1]]);emit('carbon',parts.x);delete parts.x}
  for(const s of[-1,1]){B(s*.42,.190,2.405,.007,.13,.007,'steel',.35);
   // canards
   for(const[L,y]of[[1.03,.590]]){const p=find(nose,F,[L,y]);if(p)pill(s*(p[0]+.022),y,p[2]+.012,.115,.012,.17,'carbon',.8,.22,s*.62)}}}
 // skirts, mirrors, handles, brakes
 for(const s of[-1,1]){B(s*.905,.150,-.02,.075,.022,2.10,'carbon');B(s*.945,.180,-.88,.010,.075,.32,'carbon',.12);B(s*.945,.165,.90,.010,.05,.20,'carbon');
  pill(s*1.000,1.060,.560,.205,.140,.135,'carbon',.48,0,s*.14);B(s*1.000,1.062,.488,.165,.102,.006,'glass',0,s*.14);B(s*.885,1.010,.585,.13,.022,.05,'trim');B(s*1.000,1.000,.545,.15,.010,.06,'carbon');
  for(const[z,y]of[[-.10,.875],[-1.04,.908]]){const p=find(flank,Z,[z,y]);pill(s*((p?p[0]:.9)+.012),y,z-.005,.026,.026,.185,'paint',.6)}
  B(s*.70,.36,WZ,.10,.36,.36,'black');B(s*.70,.36,-WZ,.10,.36,.36,'black')}
 B(.33,1.010,1.045,.66,.012,.016,'trim',0,.13,.02);B(-.36,1.010,1.020,.58,.012,.016,'trim',0,.10,.02);pill(0,1.452,-1.02,.045,.055,.13,'carbon',.6,-.15);
 // diffuser fins and four pipes
 for(const x of[-.33,-.165,0,.165,.33])B(x,.225,-2.52,.012,.17,.30,'carbon',-.12);B(0,.150,-2.40,1.10,.016,.42,'carbon',-.10);
 for(const s of[-1,1])for(const x of[.505,.640]){const X=s*x;add(new T.CylinderGeometry(.053,.053,.20,24,1,true),mat(X,.325,-2.525,Math.PI/2,0,0),'steel');add(new T.TorusGeometry(.050,.007,8,24),mat(X,.325,-2.625),'bronze');add(new T.CircleGeometry(.050,24),mat(X,.325,-2.590,0,Math.PI,0),'black')}
 // rear wing: swan-neck stays, a curved plane and end plates
 {const y=1.405,z=-2.37;for(const s of[-1,1]){loft([[1.105,.40,-2.26,.26,.022],[1.20,.40,-2.31,.20,.020],[1.32,.40,-2.31,.17,.018],[1.41,.40,-2.29,.16,.018],[1.452,.40,-2.31,.14,.016]].map(([y,x,z,c,h])=>foil(c,h,(a,b)=>[s*x+b,y,z+a])),14,'carbon');
   const E=[[1.27,-2.20],[1.25,-2.54],[1.47,-2.57],[1.47,-2.24]];for(const e of[-1,1]){const x=s*.815+e*.006;parts.x=[];quad('x',...E.map(([y,z])=>[x,y,z]),[e,0,0]);emit('carbon',parts.x);delete parts.x}for(let i=0;i<4;i++){const a=E[i],b=E[(i+1)%4];parts.x=[];quad('x',[s*.815-.006,...a],[s*.815+.006,...a],[s*.815+.006,...b],[s*.815-.006,...b],[0,(a[0]+b[0])/2-1.36,(a[1]+b[1])/2+2.38]);emit('carbon',parts.x);delete parts.x}}
  loft([-.812,-.5,-.25,0,.25,.5,.812].map(x=>foil(.30,.036,(a,b)=>[x,y+.026*(1-(x/.812)**2)+b+a*-.16,z+a])),22,'carbon',0);loft([-.812,0,.812].map(x=>foil(.085,.014,(a,b)=>[x,y+.058+.026*(1-(x/.812)**2)+b-a*.45,z-.170+a])),14,'bronze',0)}
 // badges and plates from the car's own artwork
 const deco=(w,h,x,y,z,ry,uv,rx=0)=>g.add(new T.PlaneGeometry(w,h),mat(x,y,z,rx,ry,0),[1,1,1],.3,0,0,9,uv),disc=(r,x,y,z,ry,rx)=>g.add(new T.CircleGeometry(r,24),mat(x,y,z,rx,ry,0),[1,1,1],.25,0,0,9,px(4,4,124,124));
 disc(.038,0,table(CROWN,2.30)+.004,2.312,0,-1.0);disc(.041,0,1.010,zr(0,1.010)-.006,Math.PI,0);
 deco(.36,.125,0,.836,zr(.17,.836)-.006,Math.PI,px(136,4,436,108));B(0,.836,zr(.17,.836)+.002,.37,.135,.006,'trim');deco(.36,.125,0,.372,zf(0,.372)+.012,0,px(136,4,436,108));B(0,.372,zf(0,.372)+.005,.37,.135,.008,'trim');
 deco(.150,.052,-.445,.780,zr(.445,.780)-.006,Math.PI-.10,px(4,136,204,206));deco(.086,.030,.200,.700,zf(.2,.70)-.010,0,px(4,136,204,206));
 B(0,.175,0,1.0,.05,4.6,'black');B(0,.31,0,1.0,.25,4.4,'black');B(0,.160,0,1.72,.03,2.1,'black');
 // ---- wheel: 20-inch forged V-spokes in bronze, carbon-ceramic disc
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.012,wa=(geo,m,k)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty)},ax=mat(0,0,0,0,0,-Math.PI/2);
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.045,-h],[TR-.018,-h*.93],[TR-.004,-h*.80],[TR,-h*.6],[TR,h*.6],[TR-.004,h*.80],[TR-.018,h*.93],[TR-.045,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),44),ax,'tyre');for(const o of[-.5,-.17,.17,.5])wa(new T.TorusGeometry(TR-.0015,.0035,4,44),mat(o*h,0,0,0,Math.PI/2),'black');
 wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,44,1,true),ax,'steel');wa(new T.TorusGeometry(rr-.005,.008,8,44),mat(h*.84,0,0,0,Math.PI/2),'alloy');wa(new T.CircleGeometry(rr-.01,32),mat(-.050,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.200,.200,.024,36),mat(-.030,0,0,0,0,Math.PI/2),'steel');wa(new T.CylinderGeometry(.115,.115,.030,24),mat(-.026,0,0,0,0,Math.PI/2),'trim');
 const x1=h*.60;for(let i=0;i<7;i++)for(const s of[-1,1]){const a=i*.8976,b=a+s*.27,p=[Math.sin(a+s*.12)*.058,Math.cos(a+s*.12)*.058],q=[Math.sin(b)*(rr-.010),Math.cos(b)*(rr-.010)],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);wa(new T.BoxGeometry(1,1,1),mat(x1,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.034,.021,l),'alloy')}
 wa(new T.CylinderGeometry(.070,.084,.038,26),mat(x1-.002,0,0,0,0,-Math.PI/2),'alloy');w.add(new T.CircleGeometry(.033,20),mat(x1+.019,0,0,0,Math.PI/2),[1,1,1],.3,0,0,9,px(4,4,124,124));for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0105,.0105,.010,8),mat(x1+.017,Math.sin(a)*.053,Math.cos(a)*.053,0,0,Math.PI/2),'trim')}
 return{body:g.geo(),wheel:w.geo(),art}}
function art(){const cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const c=cv.getContext('2d'),f='Arial,Helvetica,"Liberation Sans",sans-serif';c.fillStyle='#0a0b0d';c.fillRect(0,0,TW,TH);c.textAlign='center';c.textBaseline='middle';
 // roundel
 c.save();c.translate(64,64);c.fillStyle='#c9ced3';c.fillRect(-64,-64,128,128);c.fillStyle='#0b0c0e';c.beginPath();c.arc(0,0,57,0,7);c.fill();for(let i=0;i<4;i++){c.fillStyle=i%2?'#f2f4f5':'#1b7fc4';c.beginPath();c.moveTo(0,0);c.arc(0,0,34,i*1.5708+3.1416,(i+1)*1.5708+3.1416);c.fill()}c.strokeStyle='#c9ced3';c.lineWidth=3;c.beginPath();c.arc(0,0,34,0,7);c.stroke();c.fillStyle='#fff';c.font=`700 19px ${f}`;for(const[s,a]of[['B',-.75],['M',0],['W',.75]]){c.save();c.rotate(a);c.fillText(s,0,-45);c.restore()}c.restore();
 // plate
 c.fillStyle='#f3f3ef';c.fillRect(132,0,308,112);c.strokeStyle='#15161a';c.lineWidth=4;c.strokeRect(140,8,292,96);c.fillStyle='#15161a';c.font=`700 62px ${f}`;c.fillText('M5 1000',286,59);
 // M5 with the three stripes
 c.save();c.transform(1,0,-.22,1,22,0);['#5aa7dc','#1c3f86','#c8202c'].forEach((q,i)=>{c.fillStyle=q;c.fillRect(22+i*17,142,14,58)});c.fillStyle='#e3e6e8';c.font=`900 66px ${f}`;c.fillText('M5',140,174);c.restore();return cv}
