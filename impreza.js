import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
import {FM,fineKit,footprint} from './fine.js';
// Impreza WRC 2004/05 in Monte Carlo trim, modelled after photographs. 4425 x 1800 x 1390 mm, wheelbase 2535 mm, 18-inch tarmac wheels.
// Front is +z, the driver's left is +x. The lower shell carries its own unwrapped length, so one long strip of artwork wraps nose, flank and tail.
const lin=h=>[1,3,5].map(i=>(parseInt(h.slice(i,i+2),16)/255)**2.2),BLUE='#0e3a8c',GLS='#1b1f25',LIME='#d6f01c',WHT='#f4f5f3';
const PLAN=[[0,2.200],[.30,2.185],[.56,2.120],[.725,2.01],[.800,1.86],[.838,1.68],[.848,1.27],[.842,.75],[.842,.05],[.846,-.65],[.856,-1.27],[.846,-1.72],[.812,-1.99],[.71,-2.135],[.44,-2.205],[0,-2.225]];
const SHOULDER=[[2.2,.730],[2.0,.768],[1.8,.805],[1.5,.850],[1.2,.880],[.8,.915],[.4,.930],[-.2,.940],[-.9,.962],[-1.4,.985],[-1.8,1.000],[-2.25,.995]];
const CROWN=[[2.2,.730],[2.05,.782],[1.8,.838],[1.5,.884],[1.2,.918],[.95,.940],[-1.4,1.015],[-1.8,1.030],[-2.1,1.028],[-2.25,1.005]];
const ROWS=[[.115,-.02,.135,-.03,.235,-.060],[.125,.030,.148,.026,.250,-.020],[.205,.030,.232,.028,.330,-.004],[.212,.0,.262,-.008,.345,.0],[.40,.0,.42,-.012,.45,.004],[.50,.006,.552,-.004,.555,.008],[.565,.0,.560,.0,.585,.008],[.60,-.016,.60,.004,.60,.0],
 [.10,-.040,.06,-.004,.12,-.030],[.24,-.056,.30,-.005,.22,-.050],[.55,-.084,.62,-.016,.60,-.064],[.86,-.116,.88,-.034,.90,-.078],[1,-.145,1,-.066,1,-.098]];
const CABIN=[[0,1.02],[.35,.985],[.60,.87],[.705,.65],[.735,.30],[.738,-.25],[.728,-.80],[.700,-1.16],[.61,-1.42],[.34,-1.52],[0,-1.545]],ROOF=[[0,.215],[.30,.195],[.48,.135],[.545,.01],[.562,-.18],[.564,-.42],[.555,-.66],[.535,-.83],[.475,-.93],[.27,-.985],[0,-1.0]];
// corner cutting keeps an outline convex; points on the centre line stay put
const round=(P,n=2)=>{while(n--)P=P.flatMap((b,i)=>{if(b[0]<0)return[b];const a=P[(i+P.length-1)%P.length],c=P[(i+1)%P.length];return[a[0]<0?b:[mix(b[0],a[0],.25),mix(b[1],a[1],.25)],c[0]<0?b:[mix(b[0],c[0],.25),mix(b[1],c[1],.25)]].filter((p,k,q)=>!k||p!==q[0])});return P};
// ---- artwork layout, pixels in a 2048 x 1440 sheet
const TW=2048,TH=1440,Y0=.10,SH=390,CS=370;
// hd: see fine.js
export function buildImpreza(T,K,GB,mat,cellUV,tireR,hd=0){const TR=tireR(K),WZ=K.wz,AY=.325,AR=.352;
 const art=(px,py)=>[px/TW,1-py/TH],wrap=(p,t)=>{const r=t[0][6]+t[1][6]+t[2][6]<0,L=Math.abs(p[6]),k=TW/LT;return art(clamp(r?TW-L*k:L*k,1,TW-1),clamp((1.05-p[7])*k,2,SH-3)+(r?SH:0))};
 const hood=p=>p[7]>.85?art(256+clamp(p[6],-.79,.79)*320,977+clamp(p[7]-.85,0,1.29)*320):art(2,SH-4),flank=(p,t)=>{const r=t[0][0]+t[1][0]+t[2][0]<0;return art((r?1024+4+(p[2]+1.65)*CS:4+(1.05-p[2])*CS),784+clamp((1.42-p[1])*CS,0,180))},banner=(p,t)=>{const r=t[0][2]<-.6;return art(840+(r?-1:1)*p[0]*516,r?1052+clamp((.945-p[7])/.125)*66:977+clamp((.945-p[7])/.115)*66)};
 const screen=(p,t)=>art(840+p[0]*444,1178+clamp(.84-p[7],0,.80)*320),headl=p=>art(1170+clamp((Math.abs(p[6])-.40)*700,1,460),1182+clamp((.81-p[1])*700,1,176));
 const blue=lin(BLUE),M={paint:[blue,.28,.12,0,9,(p,t)=>t.top?hood(p):wrap(p,t)],blue:[blue,.28,.12,0,7],roof:[blue,.28,.12,0,9,flank],shade:[blue.map(v=>v*.55),.45,0,0,0],black:[[.012,.013,.015],.8,0,0,8],trim:[[.016,.017,.019],.45,0,0,0],glass:[lin(GLS),.05,0,0,7],screen:[lin(GLS),.05,0,0,9,screen],headl:[lin(GLS),.07,.1,0,9,headl],tailu:[lin(GLS),.08,0,0,9,(p)=>art(1170+clamp((LT-Math.abs(p[6])-.50)*700,1,358),1372+clamp((.92-p[1])*500,1,60))],wing:[blue.map(v=>v*.10),.6,0,0,8],sideglass:[lin(GLS),.07,0,0,9,flank],band:[[.03,.03,.035],.2,0,0,9,banner],gap:[blue.map(v=>v*.16),.7,0,0,0],cool:[[.11,.115,.12],.45,.4,0,7],split:[[.013,.014,.016],.5,0,0,7],
  lens:[[.30,.32,.35],.08,.5,0,7],facet:[[.62,.65,.69],.12,.7,0,7],lamp:[[.93,.95,1],.12,0,.60,3],lampR:[[.06,.065,.072],.12,.4,0,7],amber:[[.60,.16,.012],.12,0,0,7],tail:[[.105,.0015,.003],.08,0,0,4],tailC:[[.46,.40,.38],.10,0,0,7],chrome:[[.62,.64,.67],.18,.6,0,0],grey:[[.52,.54,.55],.4,0,0,0],red:[[.55,.02,.015],.4,0,0,0],gold:[[.60,.41,.185],.36,.22,0,7],goldD:[[.34,.22,.09],.45,.2,0,7],tyre:[[.018,.019,.021],.88,0,0,0],...FM,bowl:[[.62,.65,.69],.14,.35,0,7]};
 if(hd){M.gold=[[.74,.50,.20],.22,.70,0,0];M.goldD=[[.40,.26,.10],.34,.60,0,0];M.facet=[[.20,.215,.235],.16,.6,0,7];M.glass[4]=hd>1?13:7;for(const k of['screen','sideglass'])M[k][4]=hd>1?17:16;for(const k of['tailu','band'])M[k][4]=16;M.sideglass[1]=.05}
 const lamps=[];
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M),X=fineKit(T,mat,{add,B,pill});
 const S=hd>1?135:75,OL=[];for(let j=0;j<=S;j++){const t=j/S*15,p=curve(PLAN,t),q=curve(PLAN,Math.min(15,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]),o={x:p[0],z:p[1],nx:-d[1],nz:d[0]};if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,Lz=z=>{let j=1;while(j<S&&OL[j].z>z)j++;const a=OL[j-1],b=OL[j];return mix(a.L,b.L,(a.z-z)/(a.z-b.z))},N=ROWS.length-1;
 const shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.62,2.02,o.z),wr=ss(-1.52,-1.92,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60,table(SHOULDER,o.z),y);
  // blistered arches: full width over the wheel, fading out before the shoulder line
  for(const z of[WZ,-WZ]){const dz=o.z-z,q=Math.hypot(dz*(dz*z<0?.92:.82),y-AY);d+=.058*ss(.66,.46,q)*ss(.26,.40,y)*Math.abs(o.nx)}return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 let half=grid(N,S,(a,b,i,j)=>shell(i,j),p=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.5,1.5)]);
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3));let y=mix(table(CROWN,z),ye,q**2.2);if(z>.9)y+=.012*ss(.50,.42,x-.10*(1.6-z))*ss(2.12,1.85,z);return y};
 half.push(...grid(12,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},p=>[0,1,hd&&p[2]>1.9?.6:0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=1.352-.055*ss(.30,.56,r[0])-.012*ss(-.3,-1,r[1]),k=Math.sin(t*Math.PI)*.020,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(hd>1?16:12,hd>1?110:60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.3]);
 cabin.push(...grid(hd>1?12:8,hd>1?110:60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=1.390-.036*ss(-.08,.23,e[2])-.054*ss(-.35,-1.01,e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=H,front=t=>!t.top&&t[0][2]>1.2,rear=t=>!t.top&&t[0][2]<-1.2,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top;
 for(const z of[WZ,-WZ]){const src=half.filter(side),P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(src,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('blue',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.10),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose
 put('split',cut(half,[[-.1,.0],[1.45,0],[1.45,.207],[-.1,.207]],F,front));
 const GR=[[-.01,.716],...round([[-.01,.716],[.235,.712],[.305,.690],[.338,.648],[.322,.602],[.268,.570],[-.01,.560]]).filter(p=>p[0]>0),[-.01,.560]];
 if(hd)recess(half,GR,F,front,[0,-.002,-.03],'mesh','black',i=>i===GR.length-1);else{const m=recess(half,GR,F,front,[0,-.004,-.10],null,'black',i=>i===GR.length-1);put('cool',cut(m,[[-.02,.640],[-.02,.74],[.30,.74],[.30,.640]],v=>[v[0],v[1]]));put('black',m)}
 if(hd)recess(half,[[-.01,.486],[.425,.482],[.425,.292],[-.01,.280]],F,front,[0,0,-.03],'mesh','black',i=>i===3);else{const m=recess(half,[[-.01,.486],[.425,.482],[.425,.292],[-.01,.280]],F,front,[0,0,-.085],null,'black',i=>i===3);put('cool',cut(m,[[-.02,.27],[-.02,.6],[.345,.6],[.345,.27]],v=>[v[0],v[1]]));put('black',m)}
 for(const[a,b]of[[.255,.388],[.397,.530]])recess(half,[[1.035,a],[1.180,a],[1.190,b],[1.045,b]],F,front,[-.06,0,-.02],'black','shade');
 {const lens=round([[.425,.632],[.450,.688],[.56,.742],[.74,.776],[.93,.788],[1.03,.772],[1.035,.690],[.98,.622],[.86,.588],[.62,.578],[.47,.590]]),G=lens.map(([x,y])=>[.73+(x-.73)*1.022,.685+(y-.685)*1.07]);if(hd){const gl=cut(half.filter(front),lens,F),sunk=recess(half,G,F,front,[-.012,-.002,-.055],null,'black'),L=cut(sunk,lens,F);put('black',sunk);if(hd>1)put('cover',gl);
   put('amber',cut(L,[[.585,.715],[.69,.752],[.73,.735],[.64,.700]],F));for(let i=0;i<5;i++)put('bowl',cut(L,[[.890+i*.026,.625+i*.006],[.903+i*.026,.628+i*.006],[.919+i*.026,.770],[.906+i*.026,.770]],F));
   for(const[x,y,r]of[[.535,.647,.046],[.775,.668,.060]]){const p=find(L,F,[x,y])||find(gl,F,[x,y]);if(p)for(const s of[-1,1]){X.lamp(s,p,r,hd);lamps.push([s*p[0],p[1],p[2]+.06,x<.7?.6:1])}}put('facet',L)}else{const g=cut(half,G,F,front),L=cut(g,lens,F);put('gap',g);
  for(const[x,y,q]of[[.535,.647,.020],[.775,.668,.024]])put('lamp',cut(L,ring(x,y,q,14),F));put('headl',L)}}
 const FL=(P,w=.005)=>line(half,'gap',P,w,F,front),D=(P,w=.006,k='gap')=>line(half,k,P,w,Z,side);
 FL([[.0,.7255],[.24,.7225],[.40,.718],[.46,.722]]);FL([[.44,.572],[.70,.562],[1.0,.566],[1.30,.572]]);FL([[.445,.492],[.90,.500],[.905,.33],[.86,.268],[.445,.262]],.004);
 // ---- flanks
 D([[.735,.92],[.735,.60],[.715,.42],[.680,.262]]);D([[-.225,.95],[-.225,.262]]);D([[-1.01,.975],[-1.035,.84],[-1.00,.70],[-.93,.60],[-.885,.48],[-.845,.262]]);D([[.68,.262],[-.845,.262]]);
 for(const[z,y]of[[-.07,.805],[-.84,.828]])put('shade',cut(half,ring(z,y,.075,16,.034),Z,side));
 // ---- tail
 {const lens=round([[.485,.700],[.475,.800],[.500,.876],[.62,.902],[.82,.890],[.96,.852],[1.02,.800],[1.02,.735],[.94,.694],[.72,.676]]),G=lens.map(([x,y])=>[.75+(x-.75)*1.02,.79+(y-.79)*1.05]);const g=cut(half,G,R,rear),L=cut(g,lens,R);put('gap',g);const u=cut(L,[[.555,.812],[.555,.95],[.90,.95],[.97,.80]],R);put('tailu',u);put('tail',L)}
 const RL=(P,w=.006)=>line(half,'gap',P,w,R,rear);RL([[-.01,.655],[.44,.655],[.455,.80],[.475,.90],[.545,.975],[.60,1.02]]);RL([[0,.632],[.9,.632],[1.25,.640]],.005);
 line(half,'gap',[[.44,2.07],[.62,1.965],[.690,1.78],[.712,1.55],[.718,1.25],[.712,.86]],.006,H,top);line(half,'gap',[[.60,-2.06],[.63,-1.85],[.61,-1.55]],.006,H,top);put('black',cut(half,[[-.01,1.10],[.50,1.065],[.65,.92],[.65,.80],[-.01,.80]],H,top));
 // ---- cabin
 if(hd>1)cut(half,footprint(curve,CABIN),H,top);
 {const f=cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A);put('band',cut(f,[[-.2,.83],[2.4,.83],[2.4,.96],[-.2,.96]],A));put('screen',f);const r=cut(cabin,[[8.24,.10],[10.1,.10],[10.1,.945],[8.16,.945]],A);put('band',cut(r,[[8,.82],[10.2,.82],[10.2,.96],[8,.96]],A));put('screen',r)}
 {const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.2&&t[0][7]<1.01,W=[[.655,.955],[.30,1.170],[.10,1.272],[-.10,1.306],[-.48,1.304],[-.72,1.272],[-.885,1.190],[-.985,1.085],[-1.045,.985],[-.85,.968]],q=cut(cabin,W,Z,cs);
  put('sideglass',cut(q,[[.545,.972],[.08,1.247],[-.10,1.282],[-.185,1.284],[-.185,.974]],Z));put('sideglass',cut(q,[[-.250,.976],[-.250,1.284],[-.475,1.281],[-.705,1.250],[-.860,1.174],[-.955,1.076],[-1.008,1.000],[-.85,.988]],Z));put('trim',q)}
 put('paint',half);put('roof',cabin);mirror();
 // ---- added parts
 {const B0=(k,x0,x1,z0,z1,y)=>{const f=(x,z)=>[x,y(x,z),z];quad(k,f(x0,z0),f(x1,z0),f(x1,z1),f(x0,z1),[0,1,0])};
  // bonnet scoop: slot in front, plaque on the ramp, four cooling slats behind
  const sec=(z,w,y,b)=>a=>{const c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.abs(c)**.35*w,s>0?mix(b,y,Math.abs(s)**.4):b-.03,z]},hy=z=>table(CROWN,z)+.010;
  loft([sec(1.50,.335,hy(1.50)+.012,hy(1.50)),sec(1.44,.330,hy(1.44)+.050,hy(1.44)),sec(1.22,.300,hy(1.22)+.078,hy(1.22)),sec(1.10,.27,hy(1.10)+.074,hy(1.10)),sec(1.02,.25,hy(1.02)+.045,hy(1.02))],36,'blue');
  B(0,hy(1.485)+.027,1.492,.58,.028,.05,'black',-.50);B(0,hy(1.16)+.081,1.135,.46,.012,.15,'black',.02);for(let i=0;i<5;i++)B(-.23+i*.115,hy(1.16)+.094,1.130,.012,.036,.165,'blue',.10);B(0,hy(1.16)+.112,1.055,.475,.010,.03,'blue');
  const y=z=>mix(hy(1.44)+.0525,hy(1.22)+.080,(1.44-z)/.22);g.add(new T.PlaneGeometry(.37,.22),mat(0,y(1.33)+.002,1.33,-Math.PI/2+Math.atan2(y(1.23)-y(1.43),.2)*0-.0,0,0),blue,.4,0,0,9,[1520/TW,1-1060/TH,1776/TW,1-975/TH])}
 for(const[x,z]of[[.52,1.86],[-.52,1.86],[.60,1.08],[-.60,1.08]])add(new T.CylinderGeometry(.020,.022,.010,14),mat(x,topY(Math.abs(x),z,.74,table(SHOULDER,z))+.004,z),'chrome');
 // badge on its pillar, radiator fins
 pill(0,.600,2.150,.060,.09,.05,'blue',.5);{const s=new T.SphereGeometry(1,20,12);add(s,mat(0,.652,2.168,0,0,0,.050,.031,.012),'chrome');g.add(new T.CircleGeometry(1,24),mat(0,.652,2.1815,0,0,0,.045,.027,1),blue,.3,0,0,9,[1660/TW,1-1246/TH,1780/TW,1-1182/TH])}
 if(!hd){for(let i=0;i<7;i++)B(0,.648+i*.0095,2.094-i*.002,.50,.002,.004,'black');for(let i=0;i<16;i++)B(0,.297+i*.0118,2.112,.62,.0036,.006,'black');B(0,.385,2.114,.006,.19,.008,'black')}
 // dive planes and end fins at the front corners
 for(const s of[-1,1]){const P=parts.paint.filter(t=>!t.top&&t[0][2]>1.2&&t[0][0]>0),p=find(P,F,[.955,.375]);if(p){pill(s*(p[0]+.012),.378,p[2]+.010,.13,.030,.11,'blue',.7,0,s*.9)}
  // mirrors, handles
  pill(s*.900,.985,.560,.185,.135,.115,'split',.55,0,s*.16);B(s*.900,.985,.498,.150,.100,.006,'glass',0,s*.16);B(s*.79,.950,.590,.12,.030,.05,'trim');
  for(const[z,y]of[[-.07,.808],[-.84,.831]]){const q=find(parts.shade.filter(t=>t[0][0]>.6),Z,[z,y]);if(q)pill(s*(q[0]+.010),y,z-.008,.026,.024,.120,'blue',.6)}
  if(!hd){B(s*.68,.33,WZ-.19,.06,.17,.08,'red',.5);B(s*.68,.33,-WZ+.19,.06,.15,.08,'red',-.5)}B(s*.66,.32,WZ,.10,.34,.34,'black');}
 // side skirts with a small winglet
 for(const s of[-1,1])B(s*.878,.205,.80,.05,.014,.20,'blue',.10);
 // wipers, roof vent, aerials
 if(hd)X.calipers(WZ,AY,.735,[.172,.160],hd);if(hd>1){X.wipers(cab);X.seats({drv:1,dy:-.055,cage:1})}else{B(.30,.968,.965,.58,.012,.016,'trim',0,.13,.02);B(-.32,.968,.945,.50,.012,.016,'trim',0,.10,.02)}
 pill(.20,1.392,.02,.17,.050,.24,'grey',.45,.10);B(.20,1.392,.137,.13,.022,.012,'black');
 for(const[x,z,h,r]of[[-.24,.00,.36,.006],[.03,-.22,.50,.0055],[-.10,-.40,.055,.007],[.36,-.55,.10,.007],[-.38,-.62,.09,.007],[.34,-.15,.09,.007]]){const y=1.365+.02*(1-Math.abs(x)*1.6);add(new T.CylinderGeometry(r*.8,r,h,8),mat(x,y+h/2,z),'trim');add(new T.CylinderGeometry(.013,.016,.022,10),mat(x,y+.008,z),'trim')}
 // ---- rear wing: one deep box, open cells between two raked end plates
 {const zb=[-1.68,-2.185],zt=[-1.905,-2.150],yb=1.075,yt=1.290,W=.660,lo=[[yb,zb[0]],[yb-.012,zb[1]],[yb+.045,zb[1]-.018],[yt,zt[1]],[yt+.012,zt[0]]];
  for(const s of[-1,1]){const a=lo.map(([y,z])=>[s*(W-(y-yb)*.10+.012),y,z]),b=lo.map(([y,z])=>[s*(W-(y-yb)*.10-.022),y,z]);for(let i=1;i<4;i++){quad('blue',a[0],a[i],a[i+1],a[0],[s,0,0]);quad('wing',b[0],b[i],b[i+1],b[0],[-s,0,0])}for(let i=0;i<5;i++){const j=(i+1)%5,m=[0,(lo[i][0]+lo[j][0])/2-1.19,(lo[i][1]+lo[j][1])/2+2.08];quad('blue',a[i],a[j],b[j],b[i],m)}}
  const plate=(k,x,p,q,t,in_=0)=>{const d=norm([0,q[0]-p[0],q[1]-p[1]]),n=[0,-d[2]*t/2,d[1]*t/2],v=(X,P,s)=>[X,P[0]+s*n[1],P[1]+s*n[2]];for(const s of[-1,1]){const u=[0,s*n[1],s*n[2]];quad(in_&&u[1]*in_>0?'wing':k,v(-x,p,s),v(x,p,s),v(x,q,s),v(-x,q,s),u)}quad(k,v(-x,p,1),v(x,p,1),v(x,p,-1),v(-x,p,-1),d.map(e=>-e));quad(k,v(-x,q,1),v(x,q,1),v(x,q,-1),v(-x,q,-1),d)};
  plate('blue',W-.02,[yb+.004,zb[0]+.01],[yb-.004,zb[1]],.026,1);plate('blue',W-.03,[yt+.010,zt[0]],[yt,zt[1]-.012],.022,-1);plate('blue',W-.02,[yb-.012,zb[1]],[yb+.050,zb[1]-.012],.018);
  plate('trim',W-.03,[yb+.115,zb[0]-.10],[yb+.105,zb[0]-.24],.012);
  for(let i=1;i<5;i++){const x=-W+i*2*W/5;for(const s of[-1,1])quad('wing',[x+s*.007,yb,zb[0]-.02],[x+s*.007,yb,zb[1]],[x+s*.007,yt,zt[1]],[x+s*.007,yt,zt[0]],[s,0,0]);quad('blue',[x-.010,yb,zb[1]-.012],[x+.010,yb,zb[1]-.012],[x+.010,yt,zt[1]-.010],[x-.010,yt,zt[1]-.010],[0,0,-1])}
  for(const s of[-1,1])B(s*.46,1.040,-1.95,.03,.09,.24,'trim');
  g.add(new T.PlaneGeometry(.46,.044),mat(0,yb+.017,zb[1]-.0195,.19,Math.PI,0),blue,.3,0,0,9,[1170/TW,1-1008/TH,1500/TW,1-977/TH]);emit('blue',[])}
 // exhaust, floor
 add(new T.CylinderGeometry(.042,.042,.16,20,1,true),mat(-.62,.315,-2.09,Math.PI/2,0,0),'chrome');add(new T.TorusGeometry(.041,.006,8,20),mat(-.62,.315,-2.17),'chrome');add(new T.CircleGeometry(.040,20),mat(-.62,.315,-2.15,0,Math.PI,0),'black');
 B(0,.165,0,1.0,.05,4.0,'black');B(0,.29,0,1.0,.24,3.85,'black');B(0,.170,0,1.58,.03,1.70,'black');
 for(const k in parts)emit(k,parts[k]);
 // ---- wheel: ten straight gold spokes, lettered tyre
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.012,wa=(geo,m,k,uv)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty,uv)},ax=mat(0,0,0,0,0,-Math.PI/2),side2=mat(0,0,0,0,Math.PI/2);
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.045,-h],[TR-.018,-h*.93],[TR-.004,-h*.80],[TR,-h*.6],[TR,h*.6],[TR-.004,h*.80],[TR-.018,h*.93],[TR-.045,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),44),ax,'tyre');
 {const G=new T.RingGeometry(rr+.016,TR-.022,48,1),p=G.attributes.position,u=G.attributes.uv;for(let i=0;i<p.count;i++){const r=Math.hypot(p.getX(i),p.getY(i));u.setXY(i,(i%49)/48,r>rr+.03?1:0)}/* angle runs anticlockwise: flip so that text reads clockwise */for(let i=0;i<p.count;i++)u.setX(i,1-u.getX(i));w.add(G,mat(h*1.003,0,0,0,Math.PI/2),[.018,.019,.021],.8,0,0,hd?16:9,[520/TW,1-1164/TH,2040/TW,1-1126/TH])}
 wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,44,1,true),ax,'goldD');wa(new T.TorusGeometry(rr-.005,.0085,8,44),mat(h*.84,0,0,0,Math.PI/2),'gold');if(hd)X.disc(wa,rr,hd,.170);else{wa(new T.CircleGeometry(rr-.01,32),mat(-.045,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.165,.165,.02,30),mat(-.03,0,0,0,0,Math.PI/2),'cool')}
 const x1=h*.60;for(let i=0;i<10;i++){const a=i*.62832,r0=.060,r1=rr-.008,l=r1-r0,m=(r0+r1)/2;for(const s of[-1,1])wa(new T.BoxGeometry(1,1,1),mat(x1,Math.cos(a)*m-Math.sin(a)*s*.0105,Math.sin(a)*m+Math.cos(a)*s*.0105,a,0,0,.030,l,.0085),'gold');wa(new T.BoxGeometry(1,1,1),mat(x1-.006,Math.cos(a)*m,Math.sin(a)*m,a,0,0,.024,l,.020),'goldD')}
 wa(new T.CylinderGeometry(.070,.076,.036,26),mat(x1,0,0,0,0,-Math.PI/2),'gold');wa(new T.CylinderGeometry(.030,.034,.050,12),mat(x1+.010,0,0,0,0,-Math.PI/2),'black');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0095,.0095,.010,8),mat(x1+.016,Math.sin(a)*.052,Math.cos(a)*.052,0,0,Math.PI/2),'trim')}
 return{body:g.geo(),wheel:w.geo(),lamps:lamps.flat(),art:()=>paint(LT,Lz)}}

// ---- the artwork
function paint(LT,Lz){const cv=document.createElement('canvas');cv.width=TW;cv.height=TH;const c=cv.getContext('2d'),k=TW/LT,f='Arial,Helvetica,"Liberation Sans",sans-serif';c.fillStyle=BLUE;c.fillRect(0,0,TW,TH);c.textBaseline='middle';c.lineJoin='round';
 // text fitted to a box: centre, height and width in pixels
 const tx=(s,x,y,h,w,col=LIME,st='italic 900',sk=0)=>{c.save();c.translate(x,y);c.transform(1,0,-sk,1,0,0);c.font=`${st} 100px ${f}`;c.textAlign='center';const m=c.measureText(s).width;c.scale(w/m,h/72);c.fillStyle=col;c.fillText(s,0,4);c.restore()};
 const sti=(x,y,h,col=WHT)=>{c.save();c.translate(x,y);c.scale(h/20,h/20);c.transform(1,0,-.28,1,0,0);c.strokeStyle=c.fillStyle=col;c.lineWidth=3.4;c.lineJoin='miter';const p=(...a)=>{c.beginPath();a.forEach(([u,v],i)=>c[i?'lineTo':'moveTo'](u,v));c.stroke()};p([-9,-8],[-26,-8],[-26,0],[-11,0],[-11,8],[-28,8]);p([-7,-8],[21,-8]);p([-.5,-8],[-.5,9.5]);p([14,-3],[14,9.5]);c.restore()};
 const pirelli=(x,y,h)=>{const w=h*4.7;c.fillStyle=LIME;c.fillRect(x-w/2,y-h/2,w,h);tx('IRELLI',x+h*.42,y+h*.13,h*.60,h*3.4,BLUE,'900');c.fillStyle=BLUE;c.fillRect(x-w*.47,y-h*.40,w*.94,h*.13);c.fillRect(x-w*.455,y-h*.40,h*.20,h*.84);c.beginPath();c.arc(x-w*.33,y-h*.08,h*.32,-1.57,1.57);c.lineTo(x-w*.40,y+h*.24);c.lineTo(x-w*.40,y-h*.4);c.fill();c.fillStyle=LIME;c.fillRect(x-w*.41,y-h*.20,h*.28,h*.22)};
 const star=(x,y,w,h)=>{c.beginPath();c.moveTo(x,y-h);for(const[a,b]of[[1,0],[0,1],[-1,0],[0,-1]])c.quadraticCurveTo(x,y,x+a*w,y+b*h);c.fill()};
 const badge=(x,y,h,col)=>{c.strokeStyle=c.fillStyle=col;c.lineWidth=h*.09;c.beginPath();c.ellipse(x,y,h*.85,h*.48,0,0,7);c.stroke();star(x-h*.35,y-h*.08,h*.22,h*.22);for(const[a,b]of[[.12,-.2],[.42,-.1],[.05,.17],[.38,.2],[-.2,.24]])star(x+a*h,y+b*h,h*.12,h*.12)};
 const plaque=(x,y,w,h)=>{c.fillStyle='#fff';c.fillRect(x,y,w,h);c.fillStyle='#0b0b0c';c.fillRect(x+w*.012,y+h*.03,w*.215,h*.94);tx('5',x+w*.12,y+h*.5,h*.66,w*.12,'#e8f12a','900');c.strokeStyle='#c22a2a';c.lineWidth=h*.03;c.strokeRect(x+w*.25,y+h*.06,w*.73,h*.88);tx('2005',x+w*.615,y+h*.27,h*.24,w*.40,'#c22222','900');tx('RALLYE MONTE-CARLO',x+w*.615,y+h*.66,h*.34,w*.68,'#c22222','700')};
 const Y=y=>(1.05-y)*k;
 for(const r of[0,1]){c.save();c.beginPath();c.rect(0,r*SH,TW,SH);c.clip();c.translate(0,r*SH);const X=L=>r?TW-L*k:L*k,Xz=z=>X(Lz(z)),P=(z,y)=>[Xz(z),Y(y)];
  // flank sweeps
  const path=(a,close=1)=>{c.beginPath();c.moveTo(...P(...a[0]));for(let i=1;i<a.length;i++){const q=a[i];q.length===2?c.lineTo(...P(...q)):q.length===4?c.quadraticCurveTo(...P(q[0],q[1]),...P(q[2],q[3])):c.bezierCurveTo(...P(q[0],q[1]),...P(q[2],q[3]),...P(q[4],q[5]))}c.closePath();c.fill()};
  c.fillStyle=LIME;path([[.765,.53],[.765,.70,.45,.79,.10,.835],[-.35,.905,-.85,.925,-1.40,.925],[-1.10,.905,-.75,.885,-.55,.815],[-.20,.735,.13,.62,.13,.47],[.13,.36,-.05,.30,-.20,.245],[.15,.255,.765,.28,.765,.53]]);
  path([[-.46,.715],[-.68,.835,-1.05,.862,-1.34,.848],[-1.05,.838,-.78,.795,-.60,.685]]);path([[-.665,.635],[-.85,.755,-1.05,.775,-1.32,.772],[-1.08,.755,-.90,.70,-.755,.545]]);
  for(const[z,y,w,h]of[[-.22,.560,.165,.150],[-.555,.590,.070,.080],[-.435,.490,.062,.062],[-.615,.485,.062,.062],[-.335,.402,.060,.056],[-.545,.392,.060,.056]])star(Xz(z),Y(y),w*k,h*k);
  tx('SUBARU',Xz(-.52),Y(.304),.054*k,.38*k,LIME,'900');tx('subaru-global.com',Xz(.10),Y(.205),.042*k,.62*k,LIME,'italic 700');
  const w=.62*k;plaque(Xz(.41)-w/2,Y(.848),w,.165*k);c.fillStyle='#e8e2d8';c.beginPath();c.arc(Xz(.86),Y(.745),.020*k,0,7);c.fill();tx('PIRELLI',Xz(.86),Y(.690),.020*k,.10*k);
  sti(Xz(-1.655),Y(.745),.075*k);tx('SUBARU TECNICA',Xz(-1.655),Y(.690),.016*k,.17*k,WHT,'700');tx('INTERNATIONAL',Xz(-1.655),Y(.670),.016*k,.17*k,WHT,'700');
  // nose
  tx('DENSO',X(1.20),Y(.615),.044*k,.20*k,LIME,'700');tx('MOTUL',X(.49),Y(.532),.040*k,.17*k);pirelli(X(.80),Y(.532),.050*k);tx('PIAA',X(.965),Y(.455),.042*k,.10*k,LIME,'900');sti(X(.67),Y(.385),.095*k);
  {const x=X(.965),y=Y(.300),a=.055*k,b=.026*k;c.fillStyle=LIME;c.beginPath();c.moveTo(x-a*.8,y-b);c.lineTo(x+a,y-b);c.lineTo(x+a*.8,y+b);c.lineTo(x-a,y+b);c.fill();tx('BBS',x,y,.036*k,.085*k,BLUE)}
  tx('STI',X(0)-.145*k,Y(.523),.036*k,.075*k,WHT);tx('Performance',X(0)+.045*k,Y(.523),.030*k,.27*k,WHT,'italic 700');tx('prodrive',X(0),Y(.243),.034*k,.25*k,WHT,'700');
  // tail
  tx('MOTUL',Xz(-1.76),Y(.575),.044*k,.18*k);pirelli(X(LT-.52),Y(.572),.048*k);const m=X(LT);tx('www.subaru.com',m,Y(.608),.026*k,.27*k,LIME,'700');c.fillStyle='#e8b414';c.fillRect(m-.26*k,Y(.578),.52*k,.125*k);c.strokeStyle='#1a1508';c.lineWidth=2;c.strokeRect(m-.255*k,Y(.573),.51*k,.115*k);tx('WT53 SRT',m,Y(.515),.084*k,.44*k,'#14120c','700');tx('prodrive',m,Y(.420),.026*k,.18*k,WHT,'700');
  // boot emblem, the same sweep in small
  {const q=(x,y)=>[m+x*k,Y(.800)-y*k];c.fillStyle=LIME;c.beginPath();c.moveTo(...q(-.07,-.115));c.bezierCurveTo(...q(-.27,-.10),...q(-.24,.02),...q(-.10,.07));c.quadraticCurveTo(...q(.02,.115),...q(.19,.115));c.quadraticCurveTo(...q(.02,.085),...q(-.06,.035));c.bezierCurveTo(...q(-.15,-.02),...q(-.13,-.09),...q(-.07,-.115));c.fill();for(const[a,b,d,e]of[[.02,.045,.20,.098],[.075,.018,.19,.080]]){c.beginPath();c.moveTo(...q(a,b));c.quadraticCurveTo(...q(a+.05,b+.045),...q(d,e));c.quadraticCurveTo(...q(a+.10,b+.02),...q(a+.05,b-.022));c.fill()}
   for(const[a,b,s]of[[-.045,-.020,.045],[.03,-.005,.022],[.075,-.03,.022],[.01,-.055,.022],[.055,-.070,.022]])star(...q(a,b),s*k,s*k);tx('SUBARU',...q(.09,-.112),.030*k,.17*k,LIME,'900')}
  c.restore();
  // side windows and rear pillar
  c.save();c.beginPath();c.rect(r*1024,782,1024,186);c.clip();const Q=(z,y)=>[r?1024+4+(z+1.65)*CS:4+(1.05-z)*CS,784+(1.42-y)*CS],poly=a=>{c.beginPath();a.forEach((p,i)=>c[i?'lineTo':'moveTo'](...Q(...p)));c.fill()};c.fillStyle=GLS;poly([[.70,.93],[.10,1.31],[-.48,1.33],[-.75,1.28],[-1.045,1.03],[-1.02,.93]]);
  // what shows through the glass: bright far side, seats, belts and cage
  c.save();c.globalCompositeOperation='source-over';{const[x0]=Q(.70,1),[x1]=Q(-1.05,1),a=Math.min(x0,x1),w=Math.abs(x1-x0),[,y1]=Q(0,1.33),[,y0]=Q(0,.93);const gr=c.createLinearGradient(0,y1,0,y0);gr.addColorStop(0,'#3a4048');gr.addColorStop(.55,'#565d64');gr.addColorStop(1,'#23272c');c.beginPath();[[.70,.93],[.10,1.31],[-.48,1.33],[-.75,1.30],[-.92,1.20],[-1.06,1.03],[-1.05,.93]].forEach((p,i)=>c[i?'lineTo':'moveTo'](...Q(...p)));c.clip();c.fillStyle=gr;c.fillRect(a,y1,w,y0-y1);
   c.fillStyle='#14171b';for(const z of[-.02,-.62]){c.beginPath();[[z+.16,.90],[z+.13,1.06],[z+.02,1.20],[z-.10,1.22],[z-.17,1.14],[z-.20,.90]].forEach((p,i)=>c[i?'lineTo':'moveTo'](...Q(...p)));c.fill()}poly([[.75,.93],[.44,1.03],[.30,1.02],[.24,.93]]);
   c.strokeStyle='#1a1d22';c.lineWidth=7;for(const l of[[[.40,.93],[.12,1.31]],[[-.30,1.33],[-.95,.96]],[[-.78,1.33],[-.30,.93]]]){c.beginPath();c.moveTo(...Q(...l[0]));c.lineTo(...Q(...l[1]));c.stroke()}
   c.strokeStyle='#0f1114';c.lineWidth=5;c.beginPath();const[sx,sy]=Q(.27,1.05);c.ellipse(sx,sy,9,26,r?-.3:.3,0,7);c.stroke()}c.restore();
  {const[x,y]=Q(-.49,1.175);tx('5',x,y,.150*CS,.10*CS,'#f07818','italic 900');const[a,b]=Q(-.50,1.045);tx('Solberg',a-.045*CS,b,.062*CS,.27*CS,'#fff','700');const fx=a+.155*CS-.0*CS,fy=b;c.fillStyle='#d22630';c.fillRect(fx-.05*CS,fy-.035*CS,.10*CS,.07*CS);c.fillStyle='#fff';c.fillRect(fx-.024*CS,fy-.035*CS,.026*CS,.07*CS);c.fillRect(fx-.05*CS,fy-.013*CS,.10*CS,.026*CS);c.fillStyle='#1d3b80';c.fillRect(fx-.017*CS,fy-.035*CS,.012*CS,.07*CS);c.fillRect(fx-.05*CS,fy-.006*CS,.10*CS,.012*CS)}
  ['ZF','TOTAL','SPARCO','Snap-on','WILLIAMS','KENWOOD','NIPPON'].forEach((s,i)=>{const[x,y]=Q(-.985-i*.034,1.232-i*.034);tx(s,x,y,.022*CS,(.07+i*.010)*CS,LIME,'italic 900')});c.restore()}
 // windscreen: dash, seats, cage
 {c.save();c.beginPath();c.rect(515,1174,650,264);c.clip();const gr=c.createLinearGradient(0,1176,0,1436);gr.addColorStop(0,'#2b3036');gr.addColorStop(.45,'#5a6168');gr.addColorStop(1,'#1c2024');c.fillStyle=gr;c.fillRect(515,1174,650,264);
  c.strokeStyle='#1d2126';c.lineWidth=10;for(const[a,b,d,e]of[[600,1174,640,1330],[1080,1174,1040,1330],[640,1210,1040,1340],[1040,1210,640,1340],[600,1196,1080,1196]]){c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
  c.fillStyle='#101215';for(const x of[705,975]){c.beginPath();c.moveTo(x-72,1440);c.lineTo(x-66,1290);c.quadraticCurveTo(x-60,1224,x,1218);c.quadraticCurveTo(x+60,1224,x+66,1290);c.lineTo(x+72,1440);c.fill()}
  c.fillStyle='#0c0e10';c.beginPath();c.moveTo(515,1440);c.lineTo(515,1398);c.quadraticCurveTo(840,1352,1165,1398);c.lineTo(1165,1440);c.fill();c.strokeStyle='#0a0b0d';c.lineWidth=9;c.beginPath();c.ellipse(975,1362,46,38,0,0,7);c.stroke();c.restore()}
 // headlamp: two round reflectors behind clear glass
 {const X=L=>1170+(L-.40)*700,Yh=y=>1182+(.81-y)*700;c.save();c.beginPath();c.rect(1168,1180,466,184);c.clip();const bg=c.createLinearGradient(1168,1180,1634,1360);bg.addColorStop(0,'#a4acb4');bg.addColorStop(.45,'#5c646c');bg.addColorStop(.8,'#8b939b');bg.addColorStop(1,'#3a3f45');c.fillStyle=bg;c.fillRect(1168,1180,466,184);
  c.fillStyle='#c8691c';c.beginPath();c.moveTo(X(.585),Yh(.715));c.lineTo(X(.69),Yh(.752));c.lineTo(X(.73),Yh(.735));c.lineTo(X(.64),Yh(.700));c.fill();c.strokeStyle='rgba(235,240,245,.75)';c.lineWidth=3;for(let i=0;i<7;i++){c.beginPath();c.moveTo(X(.885+i*.022),Yh(.620+i*.006));c.lineTo(X(.905+i*.022),Yh(.775));c.stroke()}
  for(const[x,y,q]of[[.535,.647,.062],[.775,.668,.078]]){const px=X(x),py=Yh(y),R=q*700,g=c.createRadialGradient(px,py,2,px,py,R);g.addColorStop(0,'#ffffff');g.addColorStop(.30,'#aab2ba');g.addColorStop(.48,'#4a5159');g.addColorStop(.72,'#d3d9de');g.addColorStop(.90,'#eef2f5');g.addColorStop(1,'#15181b');c.fillStyle=g;c.beginPath();c.arc(px,py,R,0,7);c.fill();c.save();c.clip();c.strokeStyle='rgba(20,24,28,.30)';c.lineWidth=2;for(let i=-6;i<7;i++){c.beginPath();c.moveTo(px+i*R*.15,py-R);c.quadraticCurveTo(px+i*R*.19,py,px+i*R*.15,py+R);c.stroke()}c.fillStyle='rgba(255,255,255,.55)';c.beginPath();c.ellipse(px-R*.28,py-R*.46,R*.38,R*.16,-.4,0,7);c.fill();c.restore()}c.restore()}
 // clear upper half of the tail lamp with its indicator
 {const g=c.createLinearGradient(0,1370,0,1436);g.addColorStop(0,'#8f9094');g.addColorStop(.5,'#d9d6d4');g.addColorStop(1,'#a98f8c');c.fillStyle=g;c.fillRect(1166,1370,368,68);const a=c.createLinearGradient(1210,0,1370,0);a.addColorStop(0,'rgba(214,112,26,0)');a.addColorStop(.25,'#cf7220');a.addColorStop(.75,'#d98534');a.addColorStop(1,'rgba(214,112,26,0)');c.fillStyle=a;c.fillRect(1210,1376,160,54);c.strokeStyle='rgba(60,40,36,.35)';c.lineWidth=1.5;for(let i=0;i<9;i++){c.beginPath();c.moveTo(1166,1376+i*7);c.lineTo(1534,1376+i*7);c.stroke()}}
 c.fillStyle='#0b2a78';c.fillRect(1655,1178,130,72);badge(1720,1214,56,'#eef1f4');
 // bonnet, banners, tyre lettering, wing lip, rally plate
 {const x=256,z=v=>977+(v-.85)*320;tx('SUBARU',x,z(1.835),36,230,LIME,'900',.12);tx('WORLD RALLY TEAM',x,z(1.942),17,230,LIME,'900',.12)}
 for(const y of[975,1050]){c.fillStyle='#24272c';c.fillRect(515,y,650,72);badge(660,y+36,34,'#e9ebee');tx('SUBARU',880,y+36,36,330,'#e9ebee','900')}
 c.fillStyle='#262729';c.fillRect(515,1124,1533,44);for(const x of[900,1660])tx('PIRELLI  P ZERO',x,1145,24,330,'#e9d82a','italic 900');
 c.fillStyle=BLUE;c.fillRect(1168,975,336,36);tx('STI Performance',1335,993,22,300,WHT);
 c.fillStyle=BLUE;c.fillRect(1518,973,262,90);c.fillStyle='#fff';c.beginPath();c.moveTo(1524,1050);c.lineTo(1540,1004);c.quadraticCurveTo(1648,962,1756,1004);c.lineTo(1772,1050);c.fill();c.fillStyle='#c4202a';c.beginPath();c.moveTo(1530,1046);c.lineTo(1544,1007);c.quadraticCurveTo(1648,968,1752,1007);c.lineTo(1766,1046);c.fill();tx('RALLYE',1648,1003,18,110,'#fff','900');tx('MONTE-CARLO',1648,1030,19,200,'#fff','900');
 return cv}
