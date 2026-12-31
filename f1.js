// An open-wheel grand prix car of the ground-effect years, in a livery of its own. No real team is copied.
// Outside size about 5450 x 2000 x 1000 mm, wheelbase 3500 mm, 18-inch wheels. Front is +z, the driver's left is +x.
import {mix,clamp,ss,carkit} from './carkit.js';
const WHITE=[.80,.805,.80],RD=[.62,.012,.010];
const M={paint:[WHITE,.24,.05,0,7],red:[RD,.24,.05,0,7],carbon:[[.020,.021,.024],.34,.1,0,7],matt:[[.026,.027,.030],.6,0,0,0],black:[[.010,.011,.013],.8,0,0,8],dark:[[.012,.013,.015],.7,0,0,0],visor:[[.012,.016,.024],.04,.2,0,7],pad:[[.030,.031,.034],.8,0,0,0],
 arm:[[.024,.025,.028],.55,.1,0,0],metal:[[.30,.30,.32],.3,.6,0,0],burnt:[[.13,.12,.20],.25,.5,0,0],cam:[[.80,.55,.01],.4,0,0,0],tail:[[.55,.004,.004],.1,0,0,4],dec:[[1,1,1],.26,0,0,9],tyre:[[.019,.020,.022],.88,0,0,0],band:[[.55,.012,.010],.7,0,0,0],cover:[[.030,.031,.035],.35,.2,0,0],nut:[[.55,.012,.010],.3,.4,0,0]};
export function buildF1(T,K,GB,mat,cellUV,tireR){const {grid,g,emit,add,B,pill,loft,foil,smooth}=carkit(T,GB,mat,M),V=(x,y,z)=>new T.Vector3(x,y,z),TAU=6.2832;
 // rounded section: half width, bottom, top; n = squareness, up = how much narrower it is at the top
 const sec=(z,w,b,t,n=.62,up=1,x0=0,lean=0)=>a=>{const c=Math.cos(a),s=Math.sin(a),f=v=>Math.sign(v)*Math.abs(v)**n,y=f(s),h=(y+1)/2;return[x0+f(c)*w*mix(1,up,h*h),mix(b,t,h),z+lean*(h-.5)]};
 const both=f=>{f(1);f(-1)},rod=(a,b,w,h,k='arm')=>{const p=V(...a),q=V(...b),d=q.clone().sub(p),L=d.length(),m=new T.Matrix4,x=d.clone().normalize(),z=V(0,0,1),y=z.clone().cross(x).normalize();z.crossVectors(x,y);m.makeBasis(y,x,z).setPosition(p.add(q).multiplyScalar(.5));add(new T.CylinderGeometry(.5,.5,L,8),m.multiply(mat(0,0,0,0,0,0,h,1,w)),k)},
  tube=(P,r,k,n=28,m=9)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p=>V(...p))),n,r,m),mat(),k),
  slab=(P,y,h,k)=>{const s=new T.Shape(P.map(p=>new T.Vector2(p[0],p[1])));add(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}),mat(0,y+h,0,Math.PI/2),k)}, // P: [x, z] outline
  plate=(P,x,w,k)=>{const s=new T.Shape(P.map(p=>new T.Vector2(-p[0],p[1])));add(new T.ExtrudeGeometry(s,{depth:w,bevelEnabled:false}),mat(x-w/2,0,0,0,Math.PI/2),k)}; // P: [z, y] outline
 // ---- nose and tub
 const N=[[2.70,.055,.205,.275],[2.62,.085,.190,.315],[2.42,.115,.195,.385],[2.10,.150,.225,.470],[1.78,.180,.250,.545],[1.45,.205,.240,.600],[1.05,.240,.200,.640],[.72,.285,.150,.655],[.45,.325,.120,.655],[.10,.345,.100,.640],[-.35,.345,.095,.630],[-.80,.300,.095,.600]];
 loft(N.slice(0,5).map(q=>sec(...q,.72,.88)),28,'red');loft(N.slice(4).map(q=>sec(...q,.62,.86)),28,'paint');
 // ---- engine cover, falling away to the gearbox
 {const E=[[-.40,.165,.45,.985,.80,.62],[-.55,.205,.40,.990,.80,.55],[-.85,.235,.30,.945,.80,.42]],q=[-1.13,.228,.22,.870,.80,.36,0,.34],w=[-1.17,.227,.215,.860,.80,.355,0,.34];loft([...E,q].map(q=>sec(...q)),26,'paint',0);loft([q,w].map(q=>sec(...q)),26,'dark',0);loft([w,[-1.60,.180,.16,.720,.80,.30],[-2.00,.125,.17,.570,.80,.34],[-2.28,.080,.21,.450,.80,.5]].map(q=>sec(...q)),26,'red')}
 loft([[-.375,.088,.780,.965,.9],[-.398,.102,.765,.980,.9]].map(q=>sec(...q)),22,'matt');loft([[-.366,.076,.795,.952,.9],[-.374,.078,.792,.955,.9]].map(q=>sec(...q)),20,'black');
 plate([[-.95,.86],[-1.05,.935],[-1.95,.800],[-2.02,.700],[-1.98,.50],[-1.5,.70]],0,.014,'red');
 // ---- side pods: undercut in front, sloping down to the coke-bottle waist
 both(s=>{const pod=(L,k)=>loft(L.map(([z,w,b,t,n,up,x,l])=>sec(z,w,b,t,n,up,s*x,l)),24,k,0),q=[-.80,.266,.095,.491,.565,.858,.395,.42],q2=[-.84,.263,.095,.484,.57,.856,.388,.42];pod([[.58,.200,.330,.600,.50,.98,.505],[.50,.235,.290,.622,.50,.97,.505],[.20,.270,.170,.625,.50,.93,.500],[-.25,.290,.110,.590,.52,.90,.470],[-.52,.281,.100,.545,.54,.88,.437],q],'paint');pod([q,q2],'dark');pod([q2,[-1.20,.215,.095,.400,.62,.84,.300],[-1.60,.150,.100,.315,.7,.84,.210],[-1.95,.080,.120,.260,.8,.84,.150]],'red');
  loft([[.596,.165,.375,.572,.45,1,.510],[.578,.170,.370,.577,.45,1,.510]].map(([z,w,b,t,n,up,x])=>sec(z,w,b,t,n,up,s*x)),20,'black');
  // red flash along the pod and the louvres on top of it
  for(let i=0;i<6;i++)B(s*(.47-.018*i),.603-.020*i-.0012*i*i,-.10-.10*i,.26-.014*i,.008,.032,'matt',-.19);
  // cockpit side, mirror and its stays
  pill(s*.635,.735,.50,.19,.085,.075,'carbon',.5);B(s*.635,.735,.460,.155,.060,.006,'visor');rod([s*.55,.715,.50],[s*.36,.62,.46],.035,.010);rod([s*.66,.69,.50],[s*.60,.60,.44],.030,.010);
  // turning vanes ahead of the pods
  for(const[x,z,h]of[[.46,.98,.30],[.56,.92,.26],[.66,.86,.22]])plate([[z,.08],[z+.02,.08+h],[z-.24,.06+h*.8],[z-.30,.08]],s*x,.012,'carbon')});
 // ---- floor and diffuser
 {const E=[[.30,1.22],[.44,1.10],[.62,.92],[.74,.62],[.79,.20],[.80,-.55],[.77,-1.00],[.60,-1.32],[.55,-1.75],[.50,-2.02]];slab([...E,...E.slice().reverse().map(p=>[-p[0],p[1]])],.055,.028,'carbon');slab([[-.24,1.7],[.24,1.7],[.30,1.1],[.30,-2],[-.30,-2],[-.30,1.1]],.040,.016,'matt')}
 both(s=>{rod([s*.79,.115,.30],[s*.79,.105,-1.00],.012,.05);for(const x of[.12,.28,.44])plate([[-1.72,.06],[-2.36,.06],[-2.40,.30],[-2.1,.24]],s*x,.010,'carbon');plate([[-1.70,.05],[-2.36,.05],[-2.42,.33],[-2.05,.27]],s*.55,.014,'carbon')});
 B(0,.200,-2.06,1.09,.016,.76,'carbon',.42);loft([[-1.9,.135,.12,.36,.5],[-2.30,.090,.20,.38,.5],[-2.40,.055,.24,.36,.5]].map(q=>sec(...q)),16,'matt');B(0,.310,-2.44,.085,.115,.05,'dark');for(const y of[.280,.310,.340])B(0,y,-2.468,.062,.020,.012,'tail');
 add(new T.CylinderGeometry(.062,.062,.22,18,1,true),mat(0,.470,-2.33,Math.PI/2),'burnt');add(new T.CircleGeometry(.056,18),mat(0,.470,-2.38,0,Math.PI),'black');
 // ---- wings: spans of an aerofoil, x from a to b; at(x) gives [y, z, chord, tilt]
 const wing=(a,b,n,th,at,k)=>loft(Array.from({length:n+1},(_,i)=>{const x=mix(a,b,i/n),[y,z,c,t]=at(x);return foil(c,th,(u,v)=>[x,y+v*Math.cos(t)-u*Math.sin(t),z+v*Math.sin(t)+u*Math.cos(t)])}),16,k),sweep=x=>{x=Math.abs(x);return -.30*x*x*.62};
 wing(-.955,.955,22,.024,x=>[.098+.045*(1-ss(.0,.34,Math.abs(x)))+.012*ss(.75,.95,Math.abs(x)),2.565+sweep(x),.250,-.05],'red');
 both(s=>{[[.145,.165,-.22,'paint',2.415],[.196,.150,-.36,'paint',2.300],[.250,.135,-.50,'carbon',2.195]].forEach(([y,c,t,k,z],i)=>wing(s*.10,s*.950,12,.014,x=>{const a=Math.abs(x);return[y+.028*(1-ss(.10,.40,a))-.020*i*ss(.5,.95,a),z+sweep(x)+.012,c*mix(.86,1,ss(.1,.4,a)),t]},k));
  plate([[2.52,.055],[2.45,.18],[2.20,.300],[1.94,.330],[1.90,.20],[1.98,.055]],s*.958,.014,'carbon');plate([[2.50,.065],[2.44,.170],[2.20,.285],[2.04,.300],[2.04,.24],[2.24,.20]],s*.9665,.004,'red');B(s*.93,.060,2.20,.10,.012,.46,'carbon')});
 wing(-.485,.485,12,.030,x=>[.795+.020*ss(.2,.48,Math.abs(x)),-2.36,.300,-.17],'carbon');wing(-.485,.485,8,.018,x=>[.900,-2.525,.155,-.62],'red');wing(-.40,.40,6,.014,x=>[.420,-2.34,.17,-.30],'carbon');wing(-.40,.40,6,.012,x=>[.475,-2.44,.12,-.55],'carbon');
 both(s=>{plate([[-2.12,.60],[-2.12,.84],[-2.17,.905],[-2.24,.935],[-2.62,.935],[-2.62,.70],[-2.54,.56],[-2.46,.32],[-2.30,.32],[-2.36,.52]],s*.492,.016,'carbon');plate([[-2.15,.66],[-2.15,.83],[-2.20,.895],[-2.26,.918],[-2.60,.918],[-2.60,.74]],s*.5015,.003,'paint')});
 tube([[0,.40,-2.18],[0,.62,-2.19],[0,.80,-2.20],[0,.872,-2.27],[0,.845,-2.34]],.016,'carbon',14,7);pill(0,.905,-2.42,.035,.05,.17,'carbon',.6);
 // ---- cockpit: opening, head rest, driver, halo
 loft([[.40,.150,.600,.664,.8],[.30,.215,.60,.669,.8],[.0,.235,.60,.668,.8],[-.28,.225,.60,.664,.8]].map(q=>sec(...q)),22,'black');both(s=>rod([s*.235,.672,.26],[s*.245,.695,-.30],.075,.070,'pad'));pill(0,.705,-.31,.46,.13,.12,'pad',.5);
 pill(0,.625,-.05,.40,.12,.26,'red',.7);add(new T.SphereGeometry(.132,22,16),mat(0,.765,-.075,0,0,0,.94,1.02,1.10),'paint');add(new T.SphereGeometry(.1345,20,6,Math.PI*.12,Math.PI*.76,1.18,.52),mat(0,.765,-.075,0,0,0,.94,1.02,1.10),'visor');add(new T.SphereGeometry(.1340,20,4,0,TAU,.34,.30),mat(0,.765,-.075,0,0,0,.94,1.02,1.10),'red');
 loft([[.44,.12,.655,.700,.8],[.40,.17,.655,.715,.8]].map(q=>sec(...q)),18,'visor');
 tube([[-.275,.700,-.44],[-.285,.800,-.30],[-.265,.858,-.05],[-.190,.878,.22],[-.075,.880,.375],[0,.880,.395],[.075,.880,.375],[.190,.878,.22],[.265,.858,-.05],[.285,.800,-.30],[.275,.700,-.44]],.026,'carbon',44,10);tube([[0,.878,.392],[0,.80,.47],[0,.665,.585]],.019,'carbon',10,8);
 B(0,1.035,-.52,.17,.038,.07,'cam');B(0,1.005,-.52,.03,.05,.09,'carbon');rod([0,.66,1.02],[0,.76,1.01],.012,.008);
 // ---- suspension: wishbones, push rods, drive shafts, brake ducts, winglets over the front tyres
 both(s=>{const F=K.wz,R=-K.wz;for(const[a,b]of[[[.17,.475,F+.20],[.69,.475,F+.02]],[[.19,.500,F-.34],[.69,.480,F-.02]],[[.15,.265,F+.18],[.69,.215,F+.02]],[[.19,.262,F-.36],[.69,.215,F-.02]],[[.15,.42,F+.07],[.69,.42,F+.10]]])rod([s*a[0],...a.slice(1)],[s*b[0],...b.slice(1)],.052,.016);rod([s*.18,.500,F-.08],[s*.66,.245,F],.036,.018);
  for(const[a,b]of[[[.15,.44,R+.36],[.64,.46,R+.02]],[[.11,.42,R-.22],[.64,.46,R-.02]],[[.17,.22,R+.42],[.64,.20,R+.02]],[[.12,.22,R-.20],[.64,.20,R-.02]]])rod([s*a[0],...a.slice(1)],[s*b[0],...b.slice(1)],.052,.017);rod([s*.12,.335,R],[s*.64,.345,R],.045,.045,'metal');rod([s*.14,.23,R+.10],[s*.62,.44,R+.03],.034,.018);
  for(const[z,x]of[[F,.665],[R,.625]]){add(new T.CylinderGeometry(.205,.205,.10,20),mat(s*x,.353,z,0,0,Math.PI/2),'matt');B(s*(x-.06),.36,z+.17,.09,.20,.10,'carbon')}
  const P=[];for(let i=0;i<=8;i++){const a=.55+i/8*1.45;P.push([F+Math.cos(a)*.375,.353+Math.sin(a)*.375])}for(let i=8;i>=0;i--){const a=.55+i/8*1.45;P.push([F+Math.cos(a)*(.375+.042*Math.sin(i/8*3.1)+.012),.353+Math.sin(a)*(.375+.042*Math.sin(i/8*3.1)+.012)])}plate(P,s*.675,.012,'carbon');rod([s*.66,.50,F],[s*.675,.74,F-.06],.03,.012)});
 // ---- artwork
 const dec=(x,y,z,w,h,uv,rx,ry,rz=0)=>add(new T.PlaneGeometry(w,h),mat(x,y,z,rx,ry,rz),'dec',uv),A=(x0,y0,x1,y1)=>[x0/512,1-y1/256,x1/512,1-y0/256];
 dec(0,.517,1.93,.21,.21,A(0,0,128,128),-Math.PI/2+.235,0);both(s=>{dec(s*.0085,.745,-1.60,.44,.11,A(130,0,512,96),0,s*Math.PI/2,-s*.150);dec(s*.5035,.835,-2.37,.32,.080,A(0,130,512,254),0,s*Math.PI/2)});dec(0,.918,-2.590,.80,.105,A(0,130,512,254),.62,Math.PI);
 const art=(k=RD)=>{const art=document.createElement('canvas');art.width=512;art.height=256;const x=art.getContext('2d'),red=`rgb(${k.map(v=>Math.round(255*(1.055*Math.max(v,.0031)**(1/2.4)-.055)))})`,t=(s,a,b,f,w)=>{x.font=f;x.fillText(s,a,b,w)};x.fillStyle=red;x.fillRect(0,0,512,128);x.fillStyle='#0c0d10';x.fillRect(0,128,512,128);x.fillStyle='#fff';x.textAlign='center';x.textBaseline='middle';t('1',64,70,'italic 900 120px "Arial Black",Arial,sans-serif',110);t('SETSUGEN',321,52,'italic 900 74px "Arial Black",Arial,sans-serif',360);t('SETSUGEN GP',256,194,'italic 900 92px "Arial Black",Arial,sans-serif',490);return art};
 // ---- wheel, outside is +x
 const w=new GB,wa=(q,m,k)=>{const[c,ro,me,em,ty]=M[k];w.add(q,m,c,ro,me,em,ty)},ax=mat(0,0,0,0,0,-Math.PI/2),R=tireR(K),pts=(P)=>P.map(p=>new T.Vector2(...p));
 wa(new T.LatheGeometry(pts([[.225,-.140],[.262,-.151],[.315,-.152],[.345,-.140],[R-.003,-.112],[R,-.06],[R,.06],[R-.003,.112],[.345,.140],[.315,.152],[.262,.151],[.225,.140]]),40),ax,'tyre');
 for(const a of[0,1])wa(new T.RingGeometry(.284,.300,16,1,.45+a*Math.PI,2.24),mat(.1535,0,0,0,Math.PI/2),'band');
 wa(new T.LatheGeometry(pts([[.234,.146],[.228,.150],[.215,.138],[.120,.112],[.060,.108]]),40),ax,'cover');for(let i=0;i<10;i++){const a=i/10*TAU;wa(new T.BoxGeometry(.008,.075,.016),mat(.128,Math.cos(a)*.165,Math.sin(a)*.165,a).multiply(mat(0,0,0,0,0,.26)),'metal')}
 wa(new T.CylinderGeometry(.040,.050,.045,12),mat(.122,0,0,0,0,-Math.PI/2),'nut');wa(new T.LatheGeometry(pts([[.228,.150],[.232,.146],[.232,.138]]),36),ax,'metal');wa(new T.CircleGeometry(.228,28),mat(-.132,0,0,0,-Math.PI/2),'black');
 return{body:g.geo(),wheel:w.geo(),art,paint:WHITE}}
