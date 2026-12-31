import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
// The made-up no-slip car, wearing the shape of a Nissan GT-R (R35) in midnight purple.
// Real size of the R35: 4710 x 1895 x 1370 mm, wheelbase 2780 mm, 20-inch wheels. Front is +z, the driver's left is +x.
const PURPLE=[.026,.007,.062],TW=512,TH=256,px=(x0,y0,x1,y1)=>[x0/TW,1-y1/TH,x1/TW,1-y0/TH];
const M={paint:[PURPLE,.26,.14,0,7],shade:[[.016,.005,.036],.45,0,0,0],black:[[.012,.013,.015],.8,0,0,8],trim:[[.016,.017,.019],.35,0,0,0],glass:[[.010,.014,.018],.05,0,0,7],gap:[[.004,.001,.009],.8,0,0,0],cool:[[.09,.095,.10],.6,.3,0,8],
 carbon:[[.020,.021,.024],.26,.1,0,7],satin:[[.40,.42,.45],.28,.5,0,7],lens:[[.030,.033,.038],.06,.2,0,7],facet:[[.46,.49,.53],.14,.7,0,7],lamp:[[.93,.95,1],.12,0,.55,3],drl:[[.80,.90,1],.12,0,1.1,3],lampR:[[.026,.028,.032],.12,.3,0,0],
 tail:[[.24,.003,.005],.08,0,0,4],tailR:[[.055,.002,.004],.10,0,0,7],chrome:[[.62,.64,.67],.2,.35,0,0],steel:[[.20,.205,.215],.25,.5,0,0],burnt:[[.13,.12,.22],.25,.5,0,0],alloy:[[.115,.12,.135],.26,.45,0,0],lip:[[.42,.44,.47],.2,.5,0,0],tyre:[[.018,.019,.021],.90,0,0,0]};
const PLAN=[[0,2.335],[.32,2.322],[.58,2.262],[.745,2.15],[.835,1.98],[.878,1.78],[.893,1.39],[.880,.85],[.876,.1],[.884,-.65],[.905,-1.39],[.892,-1.85],[.850,-2.13],[.74,-2.285],[.45,-2.352],[0,-2.370]];
const SHOULDER=[[2.33,.715],[2.1,.765],[1.8,.835],[1.39,.880],[.9,.905],[.4,.918],[-.3,.935],[-1.0,.972],[-1.5,.992],[-2.0,.995],[-2.4,.985]];
const CROWN=[[2.33,.715],[2.15,.775],[1.9,.832],[1.5,.890],[1.1,.932],[.85,.955],[-1.3,1.035],[-1.8,1.045],[-2.2,1.042],[-2.4,1.020]];
const ROWS=[[.125,-.05,.140,-.030,.205,-.060],[.135,.006,.150,.006,.215,-.020],[.225,.020,.250,.014,.330,-.002],[.238,.004,.265,-.008,.345,-.010],[.40,.008,.42,-.012,.45,-.002],[.50,.010,.552,-.008,.555,.006],[.565,.002,.560,.0,.585,.008],[.60,-.004,.60,.002,.60,.004],
 [.10,-.010,.10,.0,.12,-.012],[.30,-.022,.34,.006,.24,-.018],[.60,-.046,.66,.004,.60,-.022],[.86,-.082,.88,-.026,.90,-.026],[1,-.135,1,-.066,1,-.046]];
const CABIN=[[0,1.00],[.37,.965],[.62,.85],[.735,.62],[.768,.28],[.768,-.25],[.752,-.80],[.715,-1.18],[.61,-1.48],[.34,-1.60],[0,-1.63]],ROOF=[[0,.12],[.30,.10],[.49,.04],[.555,-.08],[.578,-.25],[.578,-.50],[.562,-.72],[.535,-.88],[.47,-.98],[.27,-1.04],[0,-1.055]];
export function buildGTR(T,K,GB,mat,cellUV,tireR){const TR=tireR(K),WZ=K.wz,AY=.352,AR=.390;
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M);
 const S=80,OL=[];for(let j=0;j<=S;j++){const t=j/S*15,p=curve(PLAN,t),q=curve(PLAN,Math.min(15,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]),o={x:p[0],z:p[1],nx:-d[1],nz:d[0]};if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,N=ROWS.length-1,shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.72,2.10,o.z),wr=ss(-1.80,-2.18,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60,table(SHOULDER,o.z),y);
  for(const z of[WZ,-WZ]){const dz=o.z-z,q=Math.hypot(dz*.84,y-AY);d+=(z>0?.040:.042)*ss(.68,.45,q)*ss(.28,.42,y)*Math.abs(o.nx)}
  d-=.034*ss(.88,.60,o.z)*ss(-.95,-.66,o.z)*ss(.32,.42,y)*ss(.76,.54,y);return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 let half=grid(N,S,(a,b,i,j)=>shell(i,j),p=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.6,1.6)]);
 // bonnet: broad raised centre between flat flanks; the fender tops stand a little proud
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3));let y=mix(table(CROWN,z),ye,q**2.3);const f=ss(2.28,1.95,z)*ss(.78,1.0,z),e=.26+.12*ss(2.2,1.0,z);y+=f*(.016*ss(e+.035,e-.035,x)+.016*ss(.58,.70,x)*ss(.90,.78,x));return y};
 half.push(...grid(16,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},()=>[0,1,0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=1.334-.048*ss(.30,.57,r[0])-.018*ss(-.4,-1.02,r[1]),k=Math.sin(t*Math.PI)*.018,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(12,60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.3]);
 cabin.push(...grid(8,60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=1.370-.034*ss(-.14,.13,e[2])-.054*ss(-.42,-1.07,e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=H,XY=v=>[v[0],v[1]],front=t=>!t.top&&t[0][2]>1.3,rear=t=>!t.top&&t[0][2]<-1.5,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top,skin=half.slice(),nose=skin.filter(front),stern=skin.filter(rear),flank=skin.filter(side);
 const zf=(x,y)=>find(nose,XY,[x,y])?.[2]??2.27,zr=(x,y)=>find(stern,XY,[x,y])?.[2]??-2.3;
 for(const z of[WZ,-WZ]){const P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(flank,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('paint',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.12),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose: the big trapezoid mouth in a satin frame
 {const P=[[-.01,.655],[.345,.650],[.405,.560],[.455,.345],[.400,.262],[-.01,.252]],G=[[-.01,.678],[.372,.672],[.440,.565],[.492,.340],[.420,.240],[-.01,.230]],fr=cut(half,G,F,front),m=recess(fr,P,F,null,[0,0,-.075],null,'black',i=>i===5),c=cut(m,[[-.02,.27],[-.02,.64],[.34,.64],[.34,.27]],XY);put('cool',c);put('black',m);put('carbon',cut(fr,[[-.1,.1],[-.1,.262],[.6,.262],[.6,.1]],F));put('satin',fr)}
 {const P=[[.640,.400],[.930,.452],[1.030,.440],[1.045,.330],[.960,.272],[.660,.262]],m=recess(half,P,F,front,[-.02,0,-.07],null,'black');put('black',m)}
 put('carbon',cut(half,[[-.1,.0],[1.28,0],[1.28,.222],[-.1,.222]],F,front));
 // headlamps: a long blade that climbs the fender, with the step down at its inner end
 {const U=[[.520,.632],[.545,.688],[.78,.737],[1.08,.792],[1.36,.842],[1.20,.760],[.97,.690],[.74,.640]],D=[[.650,.634],[.74,.643],[.965,.692],[.965,.632],[.915,.560],[.800,.548],[.720,.590]],grow=(P,k,l)=>{const c=[0,1].map(i=>P.reduce((a,p)=>a+p[i]/P.length,0));return P.map(p=>[c[0]+(p[0]-c[0])*k,c[1]+(p[1]-c[1])*l])};
  const g1=cut(half,grow(U,1.018,1.09),F,front),g2=cut(half,grow(D,1.05,1.07),F,front),L=[...cut(g1,U,F),...cut(g2,D,F),...cut(g1,D,F),...cut(g2,U,F)];put('gap',g1);put('gap',g2);
  for(const[x,y,r]of[[.850,.642,.044]]){const b=cut(L,ring(x,y,r,20),F),d=cut(b,ring(x,y,r*.76,18),F),e=cut(d,ring(x,y,r*.46,14),F);put('facet',b);put('lampR',d);put('lamp',e)}
  // the lightning-bolt running light
  for(const Q of[[[.560,.648],[.572,.684],[.592,.688],[.582,.652]],[[.735,.722],[1.02,.772],[1.025,.758],[.745,.708]],[[.935,.640],[.952,.690],[.938,.690],[.918,.640]],[[.922,.655],[1.14,.752],[1.145,.738],[.930,.640]]])put('drl',cut(L,Q,F));put('lens',L)}
 line(half,'gap',[[.0,.7125],[.40,.702],[.53,.700]],.005,F,front);line(half,'gap',[[1.12,.70],[1.24,.655],[1.38,.65]],.005,F,front);
 // ---- flanks
 const D=(P,w=.006,k='gap')=>line(half,k,P,w,Z,side);D([[.690,.895],[.690,.60],[.665,.42],[.640,.262]]);D([[-.640,.955],[-.690,.82],[-.670,.62],[-.610,.46],[-.580,.262]]);D([[.64,.262],[-.58,.262]]);
 // the blade behind the front wheel: a tall slot with a sharp edge
 recess(half,[[.965,.800],[.905,.822],[.795,.520],[.815,.440],[.905,.500]],Z,side,[-.035,0,0],'black','shade');D([[.905,.826],[.792,.520],[.812,.436]],.014,'satin');
 put('shade',cut(half,[[-.330,.815],[-.560,.822],[-.560,.862],[-.330,.850]],Z,side));
 // ---- tail: four round lamps
 {const y=.838;for(const[x,r]of[[.415,.064],[.640,.082]]){const e=ring(x,y,r+.012,28),q=cut(half,e,R,rear),L=cut(q,ring(x,y,r,28),R),b=cut(L,ring(x,y,r*.66,22),R),d=cut(b,ring(x,y,r*.34,16),R);put('gap',q);put('tail',L);put('tailR',b);put('tail',d)}}
 line(half,'gap',[[-.01,.700],[.50,.700],[.76,.735],[.80,.90],[.79,.97]],.007,R,rear);line(half,'gap',[[0,.655],[.9,.655],[1.35,.668]],.005,R,rear);
 {const P=[[1.02,.560],[1.075,.570],[1.110,.390],[1.030,.375]];recess(half,P,R,rear,[-.02,0,.03],'black','shade')}
 put('trim',cut(half,[[-.1,.1],[-.1,.440],[.42,.440],[.86,.410],[1.02,.1]],R,rear));
 // ---- bonnet, NACA ducts, boot lid
 line(half,'gap',[[.55,2.175],[.665,2.02],[.720,1.80],[.735,1.45],[.725,1.10],[.71,.86]],.007,H,top);line(half,'gap',[[.735,-2.22],[.735,-2.0],[.66,-1.55]],.007,H,top);
 recess(half,[[.435,1.640],[.455,1.640],[.520,1.360],[.370,1.360]],H,top,[0,-.030,0],'black','shade');put('black',cut(half,[[-.01,1.085],[.50,1.050],[.69,.90],[.71,.74],[-.01,.72]],H,top));
 // ---- cabin: blacked-out pillars, so that the roof seems to float
 put('glass',cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A));put('glass',cut(cabin,[[8.24,.10],[10.1,.10],[10.1,.93],[8.16,.93]],A));
 {const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.3&&t[0][7]<1.01,W=[[.625,.930],[.30,1.135],[.02,1.256],[-.16,1.287],[-.50,1.287],[-.76,1.222],[-1.075,1.045],[-1.065,1.005],[-.90,.978]],q=cut(cabin,W,Z,cs);
  put('glass',cut(q,[[.500,.955],[.28,1.108],[0,1.230],[-.16,1.262],[-.46,1.263],[-.605,1.240],[-.605,.972]],Z));put('glass',cut(q,[[-.640,.974],[-.640,1.228],[-.755,1.195],[-1.015,1.046],[-1.01,1.022],[-.90,.996]],Z));put('trim',q);put('trim',cut(cabin,[[2.2,.0],[3.05,.0],[3.05,.985],[2.2,.985]],A,t=>t[0][0]>.3&&t[0][7]<1.01))}
 put('paint',half);put('paint',cabin);mirror();
 const back=t=>!t.top&&t[0][2]<-2.0&&t[0][5]<-.3;back.whole=1;recess(parts.paint,[[-.225,.628],[.225,.628],[.262,.478],[-.262,.478]],XY,back,[0,0,.030],'paint','shade');
 for(const k in parts)emit(k,parts[k]);
 // mouth: mesh, bumper bar
 for(let i=0;i<15;i++)B(0,.282+i*.0235,zf(0,.45)-.052,.72-.10*ss(6,14,i),.004,.008,'trim');for(let i=-8;i<9;i++)B(i*.044,.44,zf(0,.45)-.052,.004,.36,.008,'trim');pill(0,.545,zf(0,.545)-.030,.84,.050,.055,'paint',.35);
 {const O=[];for(let j=0;j<=S;j++){const o=OL[j];if(o.z<1.86)break;O.push([o.x+o.nx*.012,o.z+o.nz*.012,o.x+o.nx*.065,o.z+o.nz*.065])}for(const s of[-1,1])for(let j=0;j<O.length-1;j++){const a=O[j],b=O[j+1],p=(q,k,y)=>[s*q[k],y,q[k+1]],y0=.112,y1=.128;parts.x=[];for(const[y,n]of[[y1,[0,1,0]],[y0,[0,-1,0]]])quad('x',p(a,0,y),p(b,0,y),p(b,2,y),p(a,2,y),n);quad('x',p(a,2,y0),p(b,2,y0),p(b,2,y1),p(a,2,y1),[s*(a[2]-a[0]),0,a[3]-a[1]]);emit('carbon',parts.x);delete parts.x}}
 for(const s of[-1,1]){B(s*.885,.148,0,.070,.022,1.92,'carbon');
  pill(s*.965,.985,.500,.205,.135,.130,'paint',.48,0,s*.14);B(s*.965,.987,.430,.165,.100,.006,'glass',0,s*.14);B(s*.855,.935,.520,.12,.022,.05,'trim');
  {const p=find(flank,Z,[-.44,.838]);B(s*((p?p[0]:.88)-.002),.836,-.445,.008,.020,.200,'satin')}
  B(s*.70,.36,WZ,.10,.36,.36,'black');B(s*.70,.36,-WZ,.10,.36,.36,'black')}
 B(.31,.955,.965,.62,.012,.016,'trim',0,.13,.02);B(-.33,.955,.940,.54,.012,.016,'trim',0,.10,.02);pill(0,1.352,-.88,.045,.050,.12,'paint',.6,-.12);
 for(const x of[-.26,-.13,0,.13,.26])B(x,.215,-2.31,.012,.16,.26,'carbon',-.12);B(0,.145,-2.20,1.05,.016,.36,'carbon',-.10);
 for(const s of[-1,1])for(const x of[.475,.635]){const X=s*x;add(new T.CylinderGeometry(.064,.064,.20,28,1,true),mat(X,.335,-2.315,Math.PI/2,0,0),'burnt');add(new T.TorusGeometry(.060,.008,8,28),mat(X,.335,-2.415),'chrome');add(new T.CircleGeometry(.060,28),mat(X,.335,-2.375,0,Math.PI,0),'black')}
 // boot spoiler on two feet
 for(const s of[-1,1])loft([[1.010,.655,-2.13,.24,.120],[1.06,.665,-2.15,.21,.085],[1.095,.672,-2.170,.21,.075],[1.120,.674,-2.180,.18,.040]].map(([y,x,z,c,h])=>foil(c,h,(a,b)=>[s*(x+b),y,z+a])),20,'paint');
 loft([-.735,-.70,-.35,0,.35,.70,.735].map(x=>foil(Math.abs(x)>.71?.15:.215,Math.abs(x)>.71?.020:.036,(a,b)=>[x,1.128+.012*(1-(x/.735)**2)+b-a*.05,-2.195+a])),22,'paint');
 // badges and plates
 const deco=(w,h,x,y,z,ry,uv,rx=0)=>g.add(new T.PlaneGeometry(w,h),mat(x,y,z,rx,ry,0),[1,1,1],.3,0,0,9,uv);
 deco(.150,.056,0,.600,zf(0,.6)-.004,0,px(4,4,204,78));deco(.170,.060,-.33,.940,zr(.33,.940)-.012,Math.PI-.10,px(4,84,204,154));
 deco(.36,.125,0,.553,zr(.17,.553)-.004,Math.PI,px(216,4,508,106));B(0,.553,zr(.17,.553)+.004,.37,.135,.006,'trim');deco(.36,.125,0,.405,zf(0,.405)+.010,0,px(216,4,508,106));B(0,.405,zf(0,.405)+.003,.37,.135,.008,'trim');
 B(0,.172,0,1.0,.05,4.3,'black');B(0,.30,0,1.0,.25,4.1,'black');B(0,.158,0,1.66,.03,1.95,'black');
 // ---- wheel: 20-inch, seven twin spokes, dark with a bright lip
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.012,wa=(geo,m,k)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty)},ax=mat(0,0,0,0,0,-Math.PI/2);
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.045,-h],[TR-.018,-h*.93],[TR-.004,-h*.80],[TR,-h*.6],[TR,h*.6],[TR-.004,h*.80],[TR-.018,h*.93],[TR-.045,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),44),ax,'tyre');for(const o of[-.5,-.17,.17,.5])wa(new T.TorusGeometry(TR-.0015,.0035,4,44),mat(o*h,0,0,0,Math.PI/2),'black');
 wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,44,1,true),ax,'alloy');wa(new T.TorusGeometry(rr-.005,.0085,8,44),mat(h*.84,0,0,0,Math.PI/2),'lip');wa(new T.CircleGeometry(rr-.01,32),mat(-.050,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.200,.200,.024,36),mat(-.030,0,0,0,0,Math.PI/2),'steel');wa(new T.CylinderGeometry(.110,.110,.030,24),mat(-.026,0,0,0,0,Math.PI/2),'trim');
 const x1=h*.60;for(let i=0;i<7;i++)for(const s of[-1,1]){const a=i*.8976,b=a+s*.150,p=[Math.sin(a+s*.26)*.058,Math.cos(a+s*.26)*.058],q=[Math.sin(b)*(rr-.010),Math.cos(b)*(rr-.010)],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);wa(new T.BoxGeometry(1,1,1),mat(x1,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.036,.024,l),'alloy');wa(new T.BoxGeometry(1,1,1),mat(x1+.0185,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.003,.012,l*.98),'lip')}
 wa(new T.CylinderGeometry(.070,.084,.038,26),mat(x1-.002,0,0,0,0,-Math.PI/2),'alloy');wa(new T.CylinderGeometry(.031,.033,.012,20),mat(x1+.018,0,0,0,0,-Math.PI/2),'lip');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0105,.0105,.010,8),mat(x1+.017,Math.sin(a)*.053,Math.cos(a)*.053,0,0,Math.PI/2),'trim')}
 return{body:g.geo(),wheel:w.geo(),art}}
function art(){const cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const c=cv.getContext('2d'),f='Arial,Helvetica,"Liberation Sans",sans-serif';c.fillStyle='#0a0b0d';c.fillRect(0,0,TW,TH);c.textAlign='center';c.textBaseline='middle';
 const badge=(x,y,s,bg)=>{c.fillStyle=bg;c.fillRect(x-104,y-40,208,80);c.save();c.translate(x,y);c.transform(1.05,0,-.16,1,0,0);c.font=`900 ${s}px ${f}`;c.fillStyle='#e4e7ea';c.fillText('GT-',-30,3);c.fillStyle='#d01c28';c.fillText('R',56,3);c.restore()};badge(104,41,58,'#0a0b0d');badge(104,119,58,'#1e0f30');
 c.fillStyle='#f3f3ef';c.fillRect(212,0,300,112);c.strokeStyle='#15161a';c.lineWidth=4;c.strokeRect(220,8,284,94);c.fillStyle='#15161a';c.font=`700 60px ${f}`;c.fillText('ZERO 35',362,57);return cv}
