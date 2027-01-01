import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
// Lancer Evolution VII, modelled after photographs. Real size: 4455 x 1770 x 1450 mm, wheelbase 2625 mm.
// Front is +z, the driver's left is +x. Half of the shell is lofted, openings and panel gaps are cut out of it, then it is mirrored.
const WHITE=[.80,.81,.80],BLACK=[.012,.013,.015],GLASS=[.010,.014,.018],GAP=[.035,.036,.038],SILVER=[.60,.62,.64];
// materials: colour, roughness, metal, glow, shader type (7 = clear-coated in its own colour)
const M={seam:[[.13,.132,.135],.7,0,0,0],paint:[WHITE,.30,0,0,7],shade:[[.50,.51,.51],.45,0,0,0],black:[BLACK,.8,0,0,8],trim:[[.018,.019,.021],.35,0,0,0],glass:[GLASS,.05,0,0,7],gap:[GAP,.8,0,0,0],cool:[[.10,.105,.11],.6,.3,0,8],
 lens:[[.045,.05,.058],.06,.2,0,7],facet:[[.17,.185,.205],.14,.6,0,7],bowl:[[.62,.65,.69],.14,.35,0,7],lamp:[[.93,.95,1],.12,0,.55,3],lampR:[[.030,.032,.036],.12,.3,0,0],amber:[[.36,.062,.006],.12,0,0,7],tail:[[.085,.0015,.004],.08,0,0,4],tailR:[[.17,.004,.006],.15,0,0,4],tailC:[[.24,.040,.046],.12,0,0,7],chrome:[[.62,.64,.67],.2,.35,0,0],red:[[.55,.02,.015],.4,0,0,0],
 // only in the finer versions: woven grille, drilled disc, lamp cover, seats and dashboard
 mesh:[[.05,.052,.056],.32,.6,0,12],disc:[[.46,.455,.45],.25,.9,0,14],cover:[[.5,.55,.6],.04,0,0,15],caliper:[[.60,.022,.014],.30,.11,0,7],dash:[[.020,.021,.024],.62,0,0,0],seat:[[.024,.025,.030],.85,0,0,0],seatR:[[.26,.016,.014],.8,0,0,0],alloy2:[[.66,.68,.70],.20,.75,0,0]};
// ---- shell shape
const PLAN=[[0,2.205],[.30,2.192],[.55,2.135],[.715,2.03],[.805,1.88],[.848,1.69],[.858,1.31],[.840,.75],[.830,.05],[.840,-.65],[.862,-1.31],[.862,-1.75],[.825,-2.02],[.72,-2.165],[.45,-2.232],[0,-2.25]];
const SHOULDER=[[2.2,.742],[2.0,.768],[1.8,.795],[1.5,.838],[1.2,.872],[.8,.918],[.4,.940],[-.2,.955],[-.9,.975],[-1.4,.992],[-1.8,1.000],[-2.25,.996]];
const CROWN=[[2.2,.742],[2.05,.790],[1.8,.842],[1.5,.888],[1.2,.922],[.95,.945],[-1.4,1.026],[-1.8,1.030],[-2.1,1.024],[-2.25,1.002]];
// rows from the sill up: height (above .60 as a share of the way to the shoulder) and distance out from PLAN, for nose, flank and tail
const ROWS=[[0.118,-0.03,0.138,-0.04,0.225,-0.03],[0.128,0.008,0.148,0.016,0.238,0.018],[0.235,0.012,0.262,0.024,0.316,0.016],[0.246,0.0,0.284,-0.016,0.33,-0.008],[0.4,0.0,0.42,-0.014,0.468,0.006],[0.5,0.007,0.552,-0.006,0.5,0.034],[0.565,0.004,0.56,0.004,0.59,0.036],[0.6,-0.012,0.6,0.004,0.64,0.022],[0.1,-0.04,0.06,-0.006,0.15,-0.03],[0.24,-0.056,0.3,-0.007,0.22,-0.058],[0.55,-0.08,0.62,-0.018,0.6,-0.074],[0.86,-0.108,0.88,-0.036,0.9,-0.086],[1,-0.135,1,-0.068,1,-0.108]];
const CABIN=[[0,1.03],[.35,.995],[.60,.88],[.715,.66],[.745,.30],[.748,-.25],[.738,-.80],[.712,-1.18],[.62,-1.43],[.34,-1.535],[0,-1.56]],ROOF=[[0,.255],[.30,.235],[.49,.175],[.555,.05],[.572,-.15],[.574,-.40],[.565,-.66],[.545,-.84],[.485,-.945],[.27,-1.0],[0,-1.015]];
// hd 0: the field. 1: your own car on the road. 2: the showroom, with see-through glass and a cabin behind it
export function buildEvo(T,K,GB,mat,cellUV,tireR,hd=0){M.glass[4]=hd>1?13:7;M.shade[0]=hd>1?[.045,.046,.05]:[.50,.51,.51];M.seam[0]=hd>1?[.03,.031,.033]:[.13,.132,.135];const TR=tireR(K),WZ=K.wz,AY=.328,AR=.350;
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M);
 // ---- the three patches of the left half
 const S=hd>1?135:75,lamps=[],outline=j=>{const t=j/S*15,p=curve(PLAN,t),q=curve(PLAN,Math.min(15,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]);return{x:p[0],z:p[1],nx:-d[1],nz:d[0]}},OL=[];for(let j=0;j<=S;j++){const o=outline(j);if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.62,2.02,o.z),wr=ss(-1.70,-2.08,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60+.04*wr,table(SHOULDER,o.z),y);
  for(const z of[WZ,-WZ]){const q=Math.hypot(o.z-z,y-AY);d+=(.016*ss(.47,.36,q)*ss(.24,.34,y)+.052*ss(.74,.40,q)*ss(.24,.40,y)*ss(1.06,.76,y))*Math.abs(o.nx)}return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 const N=ROWS.length-1,low=(p)=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.5,1.5)];let half=grid(N,S,(a,b,i,j)=>shell(i,j),low);
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3)),yc=table(CROWN,z);let y=mix(yc,ye,q**2.2);if(z>.9)y+=.013*ss(.47,.40,x-.10*(1.6-z))*ss(2.12,1.85,z);return y};
 half.push(...grid(12,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},()=>[0,1,0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=1.412-.055*ss(.30,.56,r[0])-.012*ss(-.3,-1,r[1]),k=Math.sin(t*Math.PI)*.016,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(hd>1?16:12,hd>1?110:60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.3]);
 cabin.push(...grid(hd>1?12:8,hd>1?110:60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=1.450-.036*ss(-.05,.27,e[2])-.052*ss(-.35,-1.03,e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const back=t=>t[0][2]<-1.6&&t[0][5]<-.3&&t[0][1]<1.05;back.whole=1;
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=v=>[v[6],v[7]],low_=t=>!t.top,front=t=>!t.top&&t[0][2]>1.2,rear=t=>!t.top&&t[0][2]<-1.2,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top;
 // wheel openings, with a rolled edge and a dark well behind
 for(const z of[WZ,-WZ]){const src=half.filter(side),P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(src,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('paint',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.12),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose
 recess(half,[[-.01,.742],[.368,.728],[.318,.606],[-.01,.598]],F,front,[0,0,hd?-.026:-.035],hd?'mesh':'black','paint',i=>i===3);
 recess(half,[[.035,.566],[.275,.562],[.285,.534],[.035,.537]],F,front,[0,0,-.03],'black','shade');
 {const m=recess(half,[[-.01,.508],[.580,.494],[.700,.345],[.62,.318],[-.01,.310]],F,front,[0,0,-.10],null,'black',i=>i===4);const c=cut(m,[[-.02,.27],[-.02,.6],[.45,.6],[.45,.27]],v=>[v[0],v[1]]);put(hd?'mesh':'black',m);
  for(const t of c)parts.cool.push(t);}
 {const lens=[[.425,.612],[.490,.722],[.66,.750],[.88,.782],[1.120,.822],[1.095,.690],[.82,.622]],G=[[.408,.598],[.474,.738],[.66,.768],[.88,.801],[1.142,.842],[1.112,.678],[.82,.607]];if(hd){const gl=cut(half.filter(front).slice(),lens,F);const sunk=recess(half,G,F,front,[-.014,-.002,-.058],null,'black');const L=cut(sunk,lens,F);put('black',sunk);if(hd>1)put('cover',gl);
   put('amber',cut(L,[[.63,.606],[.82,.618],[1.10,.685],[1.112,.732],[.84,.668]],F));for(let i=0;i<6;i++){const x=.850+i*.040;put('bowl',cut(L,[[x,.690+i*.010],[x+.030,.697+i*.010],[x+.044,.779+i*.006],[x+.016,.774+i*.006]],F))}
   for(const[x,y,r]of[[.600,.680,.043],[.765,.716,.041]]){const p=find(L,F,[x,y])||find(gl,F,[x,y]);if(!p)continue;for(const s of[-1,1]){const q=(z,h=0)=>mat(s*p[0],p[1],p[2]+z,Math.PI/2,0,0).multiply(mat(0,0,0,0,0,-s*.16*h));const n=hd>1?30:16;
     add(new T.LatheGeometry([[r+.004,-.004],[r+.004,.036],[r,.040],[r-.003,.036],[r*.86,.016],[r*.55,.004],[.001,.002]].map(a=>new T.Vector2(...a)),n),q(0,1),'bowl');add(new T.SphereGeometry(r*.50,n,10),q(.012,1).multiply(mat(0,0,0,0,0,0,1,.8,1)),'lamp');add(new T.TorusGeometry(r*.60,.0028,6,n),mat(s*p[0],p[1],p[2]+.016,0,s*.16,0),'chrome');lamps.push([s*p[0],p[1],p[2]+.06,x<.7?1:.55])}}
   put('facet',L)}else{const g=cut(half,G,F,front),L=cut(g,lens,F);put('black',g);put('amber',cut(L,[[.63,.606],[.82,.618],[1.10,.685],[1.112,.732],[.84,.668]],F));
  for(const[x,y,r]of[[.600,.680,.043],[.765,.716,.041]]){const a=cut(L,ring(x,y,r+.007,20),F),b=cut(a,ring(x,y,r,20),F),d=cut(b,ring(x,y,r*.74,18),F),e=cut(d,ring(x+.008,y+.012,r*.24,10),F);put('lampR',a);put('bowl',b);put('lens',d);put('lamp',e)}
  for(let i=0;i<6;i++){const x=.850+i*.040;put('bowl',cut(L,[[x,.690+i*.010],[x+.030,.697+i*.010],[x+.044,.779+i*.006],[x+.016,.774+i*.006]],F))}put('bowl',cut(L,[[.44,.620],[.56,.622],[.535,.640],[.452,.636]],F));put('facet',L)}}
 for(let i=0;i<3;i++){const x=1.045+i*.043;recess(half,[[x-.004,.400+i*.004],[x+.014,.400+i*.004],[x+.072,.600],[x+.040,.600]],F,front,[-.018,0,-.004],'black','shade')}
 line(half,'seam',[[1.05,.668],[1.16,.652],[1.30,.645]],.005,F,front);line(half,'seam',[[0,.262],[.6,.262],[1.15,.27]],.005,F,front);
 line(half,'seam',[[.0,.7435],[.34,.7325],[.46,.733]],.005,F,front);
 // ---- flanks
 const D=(P,w=.006,k='seam')=>line(half,k,P,w,Z,side);D([[.735,.935],[.735,.60],[.70,.42],[.66,.318]]);D([[-.235,.96],[-.235,.318]]);D([[-1.04,.99],[-1.075,.86],[-1.05,.72],[-.965,.62],[-.915,.50],[-.86,.318]]);D([[.66,.318],[-.86,.318]]);D([[.93,.548],[-.90,.548]],.005,'shade');D([[.93,.603],[-.93,.603]],.004,'shade');
 {const a=cut(half,ring(.835,.690,.024,14),Z,side),b=cut(a,ring(.835,.690,.018,14),Z);put('gap',a);put('amber',b)}
 for(const[z,y]of[[-.075,.815],[-.86,.842]])put('gap',cut(half,ring(z,y,.052,14,.022),Z,side));
 // ---- tail
 {const lens=[[.420,.684],[.560,.876],[.74,.886],[.97,.850],[1.07,.805],[1.085,.684]],G=lens.map(([x,y])=>[.70+(x-.70)*1.02,.77+(y-.77)*1.05]);const g=cut(half,G,R,rear),L=cut(g,lens,R);put('gap',g);put('tailC',cut(L,[[.3,.694],[1.2,.694],[1.2,.722],[.3,.722]],R));
  put('tailR',cut(L,ring(.590,.765,.038,18),R));put('tailR',cut(L,ring(.755,.803,.046,20),R));put('tail',L)}
 line(half,'gap',[[-.01,.684],[.412,.684],[.545,.866],[.632,.990]],.009,R,rear);line(half,'seam',[[0,.486],[.9,.486],[1.30,.500]],.008,R,rear);line(half,'seam',[[0,.326],[.9,.326],[1.2,.316]],.005,R,rear);
 // ---- bonnet and boot lid
 const HL=[[.44,2.085],[.60,1.985],[.690,1.80],[.722,1.55],[.728,1.25],[.722,.86]];line(half,'seam',HL,.007,H,top);line(half,'seam',[[.655,-2.06],[.66,-1.85],[.63,-1.56]],.007,H,top);
 recess(half,[[.040,1.690],[.205,1.668],[.375,1.395],[.040,1.355]],H,top,[0,-.045,0],'black','black');put('black',cut(half,[[-.01,1.115],[.50,1.080],[.66,.93],[.66,.80],[-.01,.80]],H,top));
 // ---- cabin: black surround first, then glass
 if(hd>1){const P=[];for(let u=0;u<=10;u+=.5){const b=curve(CABIN,u);P.push([b[0]<.01?-.01:Math.max(0,b[0]-.035),clamp(b[1],-1.50,.80)])}cut(half,P.filter((p,i)=>!i||Math.hypot(p[0]-P[i-1][0],p[1]-P[i-1][1])>1e-3),H,top)}
 put('glass',cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A));put('glass',cut(cabin,[[8.28,.10],[10.1,.10],[10.1,.93],[8.20,.93]],A));
 const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.2&&t[0][7]<1.01,W=[[.665,.985],[.08,1.338],[-.12,1.368],[-.52,1.362],[-.80,1.300],[-1.095,1.092],[-1.075,1.030],[-.90,1.010]],q=cut(cabin,W,Z,cs);
 put('glass',cut(q,[[.555,1.002],[.06,1.310],[-.12,1.345],[-.195,1.347],[-.195,1.004]],Z));put('glass',cut(q,[[-.255,1.006],[-.255,1.347],[-.51,1.340],[-.775,1.282],[-.86,1.218],[-.86,1.028]],Z));put('glass',cut(q,[[-.885,1.034],[-.885,1.196],[-1.045,1.086],[-1.035,1.046]],Z));put('trim',q);
 put('paint',half);put('paint',cabin);
 // ---- mirror to the right side, then what is not symmetric
 mirror();
 const P0=parts.paint,XY=v=>[v[0],v[1]];
 put('black',cut(P0,[[.47,1.30],[.62,1.23],[.49,1.20]],v=>[v[0],v[2]],t=>t.top));
 recess(P0,[[-.300,.474],[.300,.474],[.350,.332],[-.350,.332]],XY,back,[0,0,.035],'paint','shade');
 const gem=(cx,cy,a,f)=>{for(const d of[90,210,330])f([[0,0],[-30,1],[0,Math.sqrt(3)],[30,1]].map(([o,r])=>[cx+Math.cos((d+o)/57.2958)*a*r+Math.cos(d/57.2958)*a*.05,cy+Math.sin((d+o)/57.2958)*a*r+Math.sin(d/57.2958)*a*.05]))};
 gem(0,.925,.028,P=>put('trim',cut(P0,P,XY,back)));
 function seats(){const P=(x,y,z,w,h,d,k,e=.5,rx=0)=>pill(x,y,z,w,h,d,k,e,rx);P(0,.835,.66,1.38,.25,.46,'dash',.42);P(-.35,.960,.60,.40,.13,.24,'dash',.6);P(0,.66,.52,.25,.44,.46,'dash',.4);P(0,.52,-.05,.20,.26,.95,'dash',.35);for(const s of[-1,1])B(s*.715,.72,-.15,.03,.52,2.1,'dash');
  {const w=mat(-.35,.935,.46,-.42,0,0);add(new T.TorusGeometry(.180,.0155,10,40),w,'dash');for(const a of[0,Math.PI,-Math.PI/2])add(new T.BoxGeometry(.16,.030,.012),w.clone().multiply(mat(Math.cos(a)*.09,Math.sin(a)*.09,0,0,0,a)),'chrome');add(new T.SphereGeometry(.058,16,10),w.clone().multiply(mat(0,0,0,0,0,0,1,1,.45)),'dash')}
  for(const s of[-1,1]){const x=s*.36;P(x,.53,.02,.50,.17,.52,'seat');for(const e of[-1,1]){P(x+e*.215,.60,.03,.10,.17,.50,'seatR',.6);P(x+e*.215,.86,-.25,.10,.50,.19,'seatR',.6,-.24)}P(x,.87,-.29,.44,.68,.13,'seat',.5,-.24);P(x,.80,-.245,.27,.34,.08,'seatR',.5,-.24);P(x,1.235,-.385,.27,.19,.10,'seat',.55,-.2);P(x,1.05,-.325,.33,.08,.11,'seat',.6,-.24)}
  P(0,.56,-.82,1.24,.20,.50,'seat',.4);P(0,.83,-1.09,1.24,.50,.16,'seat',.4,-.3);for(const s of[-1,1])P(s*.36,1.09,-1.16,.26,.13,.10,'seat',.55);B(0,.995,-1.33,1.24,.02,.36,'dash');P(0,1.315,.30,.24,.065,.04,'dash',.5);B(0,.38,-.1,1.40,.02,2.2,'seat')}
 // ---- output
 for(const k in parts)emit(k,parts[k]);
 // rear wing: broad uprights that lean out, and a thin plane between them
 for(const s of[-1,1])loft([[.985,.590,-1.890,.50,.170],[1.015,.594,-1.905,.43,.100],[1.08,.610,-1.960,.345,.080],[1.16,.632,-2.005,.300,.072],[1.24,.650,-2.035,.295,.070],[1.296,.660,-2.050,.305,.062],[1.312,.662,-2.052,.275,.034]].map(([y,x,z,c,h])=>foil(c,h,(a,b)=>[s*(x+b),y-a*.06,z+a])),22,'paint');
 loft([-.64,-.38,0,.38,.64].map(x=>foil(.245,.036,(a,b)=>[x,1.258+.012*(1-(x/.64)**2)+b+a*.10,-2.055+a])),20,'paint',0);B(0,1.258,-2.177,1.24,.010,.010,'trim');
 // mirrors, door handles, wipers, washer jets, aerial
 for(const s of[-1,1]){pill(s*.945,.995,.565,.215,.140,.125,'paint',.50,0,s*.12);B(s*.945,.995,.497,.175,.105,.006,'glass',0,s*.12);B(s*.825,.955,.60,.10,.035,.05,'trim');
  const hx=z=>{const p=find(P0.filter(t=>t[0][0]>.6&&!t.top),Z,[z,.80]);return p?p[0]:.84};pill(s*(hx(-.0)+.014),.818,-.075,.030,.030,.175,'paint',.6);pill(s*(hx(-.80)+.012),.845,-.86,.030,.030,.175,'paint',.6);
  B(s*.20,.935,1.19,.022,.012,.016,'trim');if(!hd){B(s*.70,.33,WZ-.19,.06,.15,.07,'red',.5);B(s*.70,.33,-WZ+.19,.06,.13,.07,'red',-.5)}
  else for(const[z,r,d]of[[WZ,.158,-1],[-WZ,.150,1]]){const q=new T.Shape,a0=.62;q.absarc(0,0,r+.014,-a0,a0);q.absarc(0,0,r-.062,a0*.9,-a0*.9,true);const e=new T.ExtrudeGeometry(q,{depth:.060,bevelEnabled:true,bevelSize:.006,bevelThickness:.006,bevelSegments:2,curveSegments:10});add(e,mat(s*.742,AY,z,0,d>0?-Math.PI/2:Math.PI/2,0).multiply(mat(0,0,-.03)),'caliper')}}
 if(!hd){B(.30,.985,.985,.60,.012,.016,'trim',0,.13,.02);B(-.32,.985,.965,.52,.012,.016,'trim',0,.10,.02);}else{const on=(t,u,m,o)=>{const p=cab(t,Math.abs(u)),q=[p[0]*Math.sign(u||1)*m,p[1]+o*.8,p[2]+o*.7];return new T.Vector3(...q)},tube=(P,r)=>add(new T.TubeGeometry(new T.CatmullRomCurve3(P),14,r,5),mat(),'trim');
  for(const[a,b,m]of[[2.25,.35,1],[.30,1.75,-1]]){const P=[0,.25,.5,.75,1].map(f=>on(mix(.075,.125,a>b?1-f:f)-.03,mix(a,b,f),m,.014));tube(P,.0065);const c=P[2].clone(),o=on(-.02,a>b?b-.1:b+.25,m,.02);tube([o,o.clone().lerp(c,.55).add(new T.Vector3(0,.018,.012)),c.clone().add(new T.Vector3(0,.010,.008))],.008);add(new T.SphereGeometry(.018,10,8),mat(o.x,o.y,o.z),'trim')}}
 // plates, badge on the grille, script on the boot, exhaust, floor
 const zf=(x,y)=>{let b=-9;for(const l of[parts.paint,parts.cool,parts.black])for(const t of l)if(t[0][2]>1.8&&!t.top){const p=find([t],XY,[x,y]);if(p)b=Math.max(b,p[2])}return b};
 add(new T.PlaneGeometry(.33,.165),mat(.225,.432,2.222,0,.10,0),'paint');{const[c]=M.paint;g.add(new T.PlaneGeometry(.33,.165),mat(.225,.432,2.226,0,.10,0),c,.5,0,0,5,cellUV(13,.25,.5,2));B(.225,.432,2.214,.335,.17,.012,'trim',0,.10)}
 {const p=find(P0.filter(back),XY,[0,.825])||[0,.825,-2.17];g.add(new T.PlaneGeometry(.56,.070),mat(-.02,.825,p[2]-.004,-.06,Math.PI,0),[1,1,1],.4,0,0,5,cellUV(15,0,.25,1));g.add(new T.PlaneGeometry(.33,.165),mat(0,.400,-2.240,0,Math.PI,0),[1,1,1],.5,0,0,5,cellUV(13,.25,.5,2));B(0,.400,-2.230,.335,.17,.012,'trim')}
 gem(0,.676,.026,P=>quad('chrome',...P.map(p=>[p[0],p[1],2.168]),[0,0,1]));emit('chrome',parts.chrome.slice(-6));
 for(let i=0;i<7;i++)B(0,.372+i*.019,2.128,.62,.004,.006,'gap');
 add(new T.CylinderGeometry(.068,.068,.20,24,1,true),mat(-.50,.285,-2.21,Math.PI/2,0,0),'trim');add(new T.TorusGeometry(.064,.008,8,24),mat(-.50,.285,-2.31),'trim');add(new T.CircleGeometry(.062,24),mat(-.50,.285,-2.292,0,Math.PI,0),'black');
 B(0,.215,.06,1.0,.05,3.7,'black');B(0,.30,0,1.0,.25,3.9,'black');B(0,.185,0,1.60,.03,1.75,'black');
 if(hd>1)seats();
 // ---- wheel: 17-inch mesh of crossing spokes, road tyre
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.016,wa=(geo,m,k,uv)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty,uv)},ax=mat(0,0,0,0,0,-Math.PI/2);M.alloy=[SILVER,.34,.30,0,0];M.tyre=[[.020,.021,.023],.90,0,0,0];
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.05,-h],[TR-.022,-h*.93],[TR-.006,-h*.76],[TR,-h*.55],[TR,h*.55],[TR-.006,h*.76],[TR-.022,h*.93],[TR-.05,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),40),ax,'tyre');for(const o of[-.5,-.17,.17,.5])wa(new T.TorusGeometry(TR-.0015,.0035,4,40),mat(o*h,0,0,0,Math.PI/2),'black');
if(hd){const n=hd>1?72:40,A=hd>1?'alloy2':'alloy',x1=h*.62;wa(new T.LatheGeometry([[rr+.004,h*.93],[rr-.003,h*.95],[rr-.010,h*.90],[rr-.013,h*.70],[rr-.030,h*.30],[rr-.030,-h*.8]].map(a=>new T.Vector2(...a)),n),ax,A);
  wa(new T.RingGeometry(.072,.156,n,3),mat(-.030,0,0,0,Math.PI/2),'disc',[-1,-1,1,1]);wa(new T.CylinderGeometry(.155,.155,.020,n,1,true),mat(-.041,0,0,0,0,Math.PI/2),'chrome');wa(new T.CylinderGeometry(.070,.074,.03,n),mat(-.018,0,0,0,0,Math.PI/2),'trim');wa(new T.CircleGeometry(rr-.03,24),mat(-.085,0,0,0,Math.PI/2),'black');
  const sg=hd>1?7:3;for(let i=0;i<10;i++)for(const s of[-1,1]){const a=i*.62832,b=a+s*.42,p=[Math.sin(a)*.058,Math.cos(a)*.058],q=[Math.sin(b)*(rr-.008),Math.cos(b)*(rr-.008)],l=Math.hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],e=[-d[1],d[0]],V=[];
   for(let k=0;k<=sg;k++){const t=k/sg,w=mix(.0105,.0070,ss(0,.5,t))+.0045*ss(.72,1,t),x=x1+.006-.014*Math.sin(t*Math.PI)+.004*t,y=.0045,c=[p[0]+d[0]*l*t,p[1]+d[1]*l*t];V.push([[-w,-.026],[-w,-y],[-w+y*.8,0],[w-y*.8,0],[w,-y],[w,-.026]].map(([o,u])=>[x+u,c[0]+e[0]*o,c[1]+e[1]*o]))}
   const t=[];for(let k=0;k<sg;k++)for(let m=0;m<5;m++){const a=V[k][m],b=V[k][m+1],c=V[k+1][m],f=V[k+1][m+1];t.push(...a,...b,...c,...b,...f,...c)}const z=new T.BufferGeometry;z.setAttribute('position',new T.Float32BufferAttribute(t,3));{const Q=z.attributes.position,c=[(p[0]+q[0])/2,(p[1]+q[1])/2];for(let k=0;k<Q.count;k+=3){const v=[0,1,2].map(m=>[Q.getX(k+m),Q.getY(k+m),Q.getZ(k+m)]),n=cross(sub(v[1],v[0]),sub(v[2],v[0])),o=((v[0][1]+v[1][1]+v[2][1])/3-c[0])*e[0]+((v[0][2]+v[1][2]+v[2][2])/3-c[1])*e[1];if(n[0]+.4*(n[1]*e[0]+n[2]*e[1])*Math.sign(o)<0){Q.setXYZ(k+1,...v[2]);Q.setXYZ(k+2,...v[1])}}z.computeVertexNormals()}wa(z,mat(),A)}
  wa(new T.LatheGeometry([[.088,-.022],[.084,0],[.070,.012],[.040,.014],[.034,.010],[.001,.010]].map(a=>new T.Vector2(...a)),hd>1?40:20),mat(x1,0,0,0,0,-Math.PI/2),A);wa(new T.CylinderGeometry(.028,.030,.010,24),mat(x1+.013,0,0,0,0,-Math.PI/2),'chrome');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0095,.0105,.014,6),mat(x1+.014,Math.sin(a)*.057,Math.cos(a)*.057,0,0,Math.PI/2),'chrome')}
  if(hd>1)for(const[r,x]of[[TR-.016,.955],[TR-.040,1.0],[TR-.058,.985],[rr+.018,.985]])wa(new T.TorusGeometry(r,.0016,5,72),mat(h*x,0,0,0,Math.PI/2),'tyre')
 }else{wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,40,1,true),ax,'alloy');wa(new T.TorusGeometry(rr-.004,.0075,8,40),mat(h*.82,0,0,0,Math.PI/2),'alloy');wa(new T.CircleGeometry(rr-.01,32),mat(-.045,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.155,.155,.02,30),mat(-.03,0,0,0,0,Math.PI/2),'cool');
 const x1=h*.62;for(let i=0;i<10;i++)for(const s of[-1,1]){const a=i*.62832,b=a+s*.42,p=[Math.sin(a)*.060,Math.cos(a)*.060],q=[Math.sin(b)*(rr-.010),Math.cos(b)*(rr-.010)],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);wa(new T.BoxGeometry(1,1,1),mat(x1-.004,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.026,.0165,l),'alloy')}
 wa(new T.CylinderGeometry(.078,.090,.036,26),mat(x1-.004,0,0,0,0,-Math.PI/2),'alloy');wa(new T.CylinderGeometry(.030,.032,.012,20),mat(x1+.018,0,0,0,0,-Math.PI/2),'alloy');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0105,.0105,.008,8),mat(x1+.013,Math.sin(a)*.055,Math.cos(a)*.055,0,0,Math.PI/2),'trim')}}
 return{body:g.geo(),wheel:w.geo(),lamps:lamps.flat()}}
