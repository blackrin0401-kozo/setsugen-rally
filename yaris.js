import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
import {FM,fineKit,footprint} from './fine.js';
// Toyota GR Yaris (GXPA16), three doors. Real size: 3995 x 1805 x 1455 mm, wheelbase 2560 mm, 225/40R18.
// Front is +z, the driver's left is +x. Half of the shell is lofted, openings and panel gaps are cut out of it, then it is mirrored.
const WHITE=[.82,.825,.82],BLACK=[.012,.013,.015],GLASS=[.010,.014,.018],GAP=[.035,.036,.038];
// materials: colour, roughness, metal, glow, shader type (7 = clear-coated in its own colour)
const M={plate:[[.78,.785,.78],.5,0,0,0],seam:[[.13,.132,.135],.7,0,0,0],paint:[WHITE,.30,0,0,7],shade:[[.50,.51,.51],.45,0,0,0],black:[BLACK,.8,0,0,8],trim:[[.018,.019,.021],.38,0,0,0],gloss:[[.014,.015,.017],.12,0,0,7],roof:[[.030,.031,.034],.22,.1,0,7],glass:[GLASS,.05,0,0,7],gap:[GAP,.8,0,0,0],cool:[[.10,.105,.11],.6,.3,0,8],
 lens:[[.045,.05,.058],.06,.2,0,7],facet:[[.060,.066,.076],.14,.5,0,7],bowl:[[.62,.65,.69],.14,.35,0,7],lamp:[[.93,.95,1],.12,0,.55,3],lampR:[[.030,.032,.036],.12,.3,0,0],fogw:[[.55,.57,.60],.12,.3,0,7],amber:[[.36,.062,.006],.12,0,0,7],tail:[[.085,.0015,.004],.08,0,0,4],tailR:[[.17,.004,.006],.15,0,0,4],tailC:[[.10,.006,.008],.12,0,0,7],chrome:[[.62,.64,.67],.2,.35,0,0],red:[[.50,.010,.010],.3,0,0,0],
 ...FM,alloy2:[[.085,.088,.094],.26,.55,0,0]};
// ---- shell shape
const PLAN=[[0,2.080],[.30,2.066],[.56,2.000],[.705,1.895],[.785,1.755],[.822,1.58],[.835,1.28],[.822,.75],[.818,.05],[.828,-.55],[.848,-.95],[.852,-1.28],[.836,-1.52],[.775,-1.715],[.63,-1.835],[.35,-1.890],[0,-1.905]],PN=PLAN.length-1;
const SHOULDER=[[2.1,.765],[1.95,.800],[1.75,.842],[1.5,.886],[1.2,.920],[.8,.944],[.4,.956],[-.2,.972],[-.7,.992],[-1.1,1.018],[-1.5,1.030],[-1.9,1.020]];
const CROWN=[[2.1,.764],[1.96,.800],[1.75,.872],[1.5,.932],[1.2,.975],[1.0,.996],[-1.4,1.040],[-1.9,1.022]];
// rows from the sill up: height (above .60 as a share of the way to the shoulder) and distance out from PLAN, for nose, flank and tail
const ROWS=[[.135,-.045,.150,-.045,.225,-.050],[.145,.012,.160,.012,.240,.004],[.225,.016,.262,.022,.330,.010],[.236,.000,.284,-.014,.345,-.006],[.40,.004,.42,-.014,.460,.012],[.50,.008,.552,-.008,.520,.030],[.565,.006,.56,.000,.600,.034],[.60,.000,.60,.002,.640,.026],[.1,-.020,.06,-.004,.14,-.004],[.24,-.038,.30,-.006,.24,-.026],[.55,-.064,.62,-.020,.56,-.046],[.86,-.096,.88,-.040,.88,-.066],[1,-.128,1,-.070,1,-.086]];
const CABIN=[[0,1.135],[.35,1.100],[.60,.985],[.715,.765],[.748,.40],[.752,-.15],[.748,-.70],[.730,-1.18],[.672,-1.53],[.40,-1.715],[0,-1.755]],ROOF=[[0,.335],[.30,.315],[.47,.255],[.535,.125],[.553,-.10],[.556,-.40],[.550,-.70],[.535,-1.00],[.490,-1.27],[.28,-1.385],[0,-1.405]];
// height of the roof along the middle: highest over the driver, then falling to the tail
const RZ=z=>1.455-.036*ss(-.02,.345,z)-.088*ss(-.10,-1.42,z);
export function buildYaris(T,K,GB,mat,cellUV,tireR,hd=0){M.glass[4]=hd>1?13:7;M.shade[0]=hd>1?[.045,.046,.05]:[.50,.51,.51];M.seam[0]=hd>1?[.03,.031,.033]:[.13,.132,.135];const TR=tireR(K),WZ=K.wz,AY=.322,AR=.354;
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M),X=fineKit(T,mat,{add,B,pill});
 // ---- the three patches of the left half
 const S=hd>1?135:75,lamps=[],outline=j=>{const t=j/S*PN,p=curve(PLAN,t),q=curve(PLAN,Math.min(PN,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]);return{x:p[0],z:p[1],nx:-d[1],nz:d[0]}},OL=[];for(let j=0;j<=S;j++){const o=outline(j);if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.62,2.02,o.z),wr=ss(-1.52,-1.78,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60+.04*wr,table(SHOULDER,o.z),y);
  for(const z of[WZ,-WZ]){const q=Math.hypot(o.z-z,y-AY);d+=(.012*ss(.45,.36,q)*ss(.24,.34,y)+(z>0?.046:.060)*ss(z>0?.68:.80,.40,q)*ss(.22,.40,y)*ss(z>0?.98:1.04,z>0?.74:.70,y))*Math.abs(o.nx)}return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 const N=ROWS.length-1,low=(p)=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.5,1.5)];let half=grid(N,S,(a,b,i,j)=>shell(i,j),low);
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3)),yc=table(CROWN,z);let y=mix(yc,ye,q**2.2);if(z>.9)y+=.010*ss(.56,.44,x-.14*(1.6-z))*ss(2.02,1.75,z);return y};
 half.push(...grid(12,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},p=>[0,1,hd&&p[2]>1.9?.6:0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=RZ(r[1])-.003-.056*ss(.28,.55,r[0]),k=Math.sin(t*Math.PI)*.016,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(hd>1?16:12,hd>1?110:60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.3]);
 cabin.push(...grid(hd>1?12:8,hd>1?110:60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=RZ(e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const back=t=>t[0][2]<-1.45&&t[0][5]<-.3&&t[0][1]<1.05;back.whole=1;
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=v=>[v[6],v[7]],low_=t=>!t.top,front=t=>!t.top&&t[0][2]>1.2,rear=t=>!t.top&&t[0][2]<-1.2,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top;
 // wheel openings, with a rolled edge and a dark well behind
 for(const z of[WZ,-WZ]){const src=half.filter(side),P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(src,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('paint',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.12),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose: a thin slit under the bonnet, the wide main grille, an outlet in each corner
 recess(half,[[-.01,.700],[.440,.690],[.452,.664],[-.01,.668]],F,front,[0,0,-.035],'black','gloss');
 {const m=recess(half,[[-.01,.626],[.450,.616],[.512,.570],[.668,.318],[.630,.268],[-.01,.258]],F,front,[0,0,-.085],null,'black',i=>i===5);put(hd?'mesh':'black',m)}
 {const P=[[.790,.575],[.890,.600],[.990,.590],[1.050,.300],[.960,.262],[.800,.272]],m=recess(half,P,F,front,[-.030,0,-.055],null,'gloss');put('fogw',cut(m,ring(.905,.400,.034,18),F));put('black',m)}
 {const lens=[[.505,.690],[.545,.745],[.74,.788],[.98,.838],[1.225,.886],[1.190,.800],[.96,.702],[.72,.668]],G=[[.488,.684],[.532,.758],[.74,.802],[.98,.853],[1.246,.903],[1.206,.790],[.965,.688],[.72,.654]];
  const dark=(L)=>{put('bowl',cut(L,[[.560,.684],[.72,.682],[.96,.716],[1.165,.802],[1.180,.822],[.955,.732],[.72,.696],[.566,.697]].slice(0,4).concat([[1.150,.806],[.955,.727],[.72,.693],[.562,.694]]).slice(0,4).length?[[.560,.684],[.72,.681],[.72,.693],[.560,.696]]:[],F));put('bowl',cut(L,[[.72,.681],[.96,.716],[.958,.728],[.72,.693]],F));put('bowl',cut(L,[[.96,.716],[1.170,.806],[1.166,.818],[.958,.728]],F));put('amber',cut(L,[[1.120,.845],[1.205,.862],[1.19,.832],[1.12,.818]],F));put('facet',L)};
  if(hd){const gl=cut(half.filter(front).slice(),lens,F),sunk=recess(half,G,F,front,[-.016,-.002,-.055],null,'black'),L=cut(sunk,lens,F);put('black',sunk);if(hd>1)put('cover',gl);
   for(const[x,y,r]of[[.690,.737,.030],[.815,.765,.030],[.935,.792,.026]]){const p=find(L,F,[x,y])||find(gl,F,[x,y]);if(!p)continue;for(const s of[-1,1]){X.lamp(s,p,r,hd);lamps.push([s*p[0],p[1],p[2]+.06,x<.8?1:.5])}}dark(L)}
  else{const g=cut(half,G,F,front),L=cut(g,lens,F);put('black',g);for(const[x,y,r]of[[.690,.737,.030],[.815,.765,.030],[.935,.792,.026]]){const a=cut(L,ring(x,y,r+.007,18),F),b=cut(a,ring(x,y,r,18),F),d=cut(b,ring(x,y,r*.62,14),F);put('lampR',a);put('bowl',b);put('lamp',d)}dark(L)}}
 put('trim',cut(half,[[-.01,.10],[-.01,.212],[1.30,.212],[1.30,.10]],F,front));
 line(half,'seam',[[0,.752],[.50,.742],[.535,.760]],.006,F,front);line(half,'seam',[[1.235,.800],[1.40,.770],[1.46,.700]],.005,F,front);
 // ---- flanks: one long door, a sharp crease over the handles, dark sills
 const D=(P,w=.006,k='seam')=>line(half,k,P,w,Z,side);D([[.700,.945],[.705,.62],[.685,.42],[.640,.300]]);D([[-.560,.985],[-.580,.80],[-.560,.58],[-.500,.42],[-.440,.300]]);D([[.640,.300],[-.440,.300]]);
 put('trim',cut(half,[[.925,.13],[.905,.245],[-.905,.245],[-.925,.13]],Z,side));
 D([[.915,.905],[.86,.77],[.845,.62]],.005);
 put('gap',cut(half,ring(-.405,.848,.055,14,.021),Z,side));put('gap',cut(half,ring(-1.225,.870,.062,18,.062).map(([x,y])=>[x,y]),Z,t=>side(t)&&t[0][0]<-9));
 // ---- tail: lamps joined by a dark band, corner outlets, a black lower bumper
 {const lens=[[.400,.842],[.425,.912],[.62,.940],[.86,.958],[1.100,.962],[1.120,.925],[1.020,.862],[.74,.834]],G=lens.map(([x,y])=>[.76+(x-.76)*1.022,.895+(y-.895)*1.10]);const g=cut(half,G,R,rear),L=cut(g,lens,R);put('gap',g);
  put('tailR',cut(L,[[.440,.872],[.74,.866],[.74,.884],[.440,.890]],R));put('tailR',cut(L,[[.74,.866],[1.02,.895],[1.02,.914],[.74,.884]],R));put('tailC',cut(L,[[.44,.912],[.44,.900],[.72,.900],[.72,.932],[.62,.930]],R));put('tail',L)}
 put('gloss',cut(half,[[-.01,.856],[-.01,.905],[.388,.902],[.380,.852]],R,rear));
 recess(half,[[.830,.560],[.905,.585],[.985,.575],[1.005,.385],[.930,.345],[.850,.355]],R,rear,[-.022,0,.045],'black','gloss');
 put('trim',cut(half,[[-.01,.20],[-.01,.400],[.60,.400],[.76,.345],[.80,.20]],R,rear));
 line(half,'gap',[[.505,1.020],[.520,.965]],.009,R,rear);line(half,'gap',[[.500,.836],[.520,.690],[.470,.628],[-.01,.622]],.009,R,rear);line(half,'seam',[[.66,.826],[.90,.760],[1.16,.735]],.005,R,rear);
 // ---- bonnet
 line(half,'seam',[[.535,1.985],[.655,1.84],[.708,1.62],[.722,1.35],[.715,.98]],.007,H,top);
 put('black',cut(half,[[-.01,1.205],[.48,1.170],[.66,1.02],[.66,.88],[-.01,.88]],H,top));
 // ---- cabin: black surround first, then glass
 if(hd>1)cut(half,footprint(curve,CABIN),H,top);
 put('glass',cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A));
 {const q=cut(cabin,[[8.02,.12],[10.1,.10],[10.1,.97],[8.06,.95]],A);put('glass',cut(q,[[8.22,.16],[10.1,.145],[10.1,.93],[8.24,.91]],A));put('trim',q)}
 const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.3&&t[0][7]<1.01,W=[[.760,1.000],[.155,1.345],[-.05,1.388],[-.42,1.382],[-.80,1.345],[-1.06,1.290],[-1.205,1.205],[-1.16,1.115],[-.95,1.060],[-.40,1.016]],q=cut(cabin,W,Z,cs);
 put('glass',cut(q,[[.650,1.014],[.130,1.316],[-.05,1.362],[-.36,1.358],[-.555,1.340],[-.555,1.036],[-.35,1.022]],Z));put('glass',cut(q,[[-.615,1.044],[-.615,1.334],[-.80,1.312],[-1.03,1.258],[-1.140,1.195],[-1.110,1.130],[-.93,1.080]],Z));put('trim',q);
 // the roof is a darker panel of its own
 {const rf=t=>t[0][7]>.96&&t[0][4]>.45;put('roof',cut(cabin,[[-.01,.300],[.43,.235],[.500,.10],[.515,-.40],[.505,-1.00],[.455,-1.24],[-.01,-1.355]],v=>[v[0],v[2]],rf))}
 put('paint',half);put('paint',cabin);
 // ---- mirror to the right side, then what is not symmetric
 mirror();
 const P0=parts.paint,XY=v=>[v[0],v[1]];
 recess(P0,[[-.285,.812],[.285,.812],[.300,.660],[-.300,.660]],XY,back,[0,0,.028],'paint','shade');
 for(const k in parts)emit(k,parts[k]);
 // roof spoiler, with its lamp; lower lips
 loft([-.560,-.50,-.42,-.25,0,.25,.42,.50,.560].map(x=>foil(.27-.10*(Math.abs(x)/.56)**4,.036,(a,b)=>[x,RZ(-1.43)-.022-.040*(x/.535)**2-.045*(x/.56)**8+b+a*.10,-1.515+.06*(x/.56)**2+a])),22,'paint',1);B(0,RZ(-1.43)-.030,-1.652,.26,.012,.008,'tailR');
 {const L=[];for(let i=0;i<=14;i++){const t=i/14*6.0;const p=curve(PLAN,t);L.push(p)}for(const s of[-1,1])for(let i=0;i<10;i++){const a=L[i],b=L[i+1],o=[(a[0]+b[0])/2,(a[1]+b[1])/2],l=Math.hypot(b[0]-a[0],b[1]-a[1]);B(s*o[0],.135,o[1]+.004,l+.012,.020,.075,'trim',0,s*Math.atan2(a[1]-b[1],b[0]-a[0]))}}
 // mirrors, door handles, aerial
 for(const s of[-1,1]){pill(s*.945,1.045,.600,.205,.140,.120,'gloss',.50,0,s*.12);B(s*.945,1.045,.537,.165,.105,.006,'glass',0,s*.12);B(s*.825,.985,.640,.11,.030,.05,'trim');
  const hx=z=>{const p=find(P0.filter(t=>t[0][0]>.6&&!t.top),Z,[z,.83]);return p?p[0]:.84};pill(s*(hx(-.35)+.013),.852,-.405,.030,.028,.185,'paint',.6);
  B(s*.20,.985,1.21,.022,.012,.016,'trim');if(!hd){B(s*.69,.33,WZ-.19,.06,.16,.07,'red',.5);B(s*.69,.33,-WZ+.19,.06,.13,.07,'red',-.5)}
  else if(s>0)X.calipers(WZ,AY,.735,[.166,.152],hd)}
 add(new T.ConeGeometry(.014,.055,10),mat(0,RZ(-1.18)+.022,-1.18,-.5,0,0),'gloss');
 if(hd<2){B(.30,1.025,1.085,.60,.012,.016,'trim',0,.13,.02);B(-.32,1.025,1.065,.52,.012,.016,'trim',0,.10,.02)}else X.wipers(cab);
 // rear wiper
 B(.10,1.085,-1.735,.30,.012,.014,'trim',0,0,.10);pill(-.05,1.062,-1.765,.05,.045,.04,'trim',.7);
 // plates, emblems, script, twin exhausts
 add(new T.PlaneGeometry(.33,.165),mat(0,.455,2.095,0,0,0),'plate');g.add(new T.PlaneGeometry(.33,.165),mat(0,.455,2.099,0,0,0),[1,1,1],.5,0,0,5,cellUV(13,.25,.5,2));B(0,.455,2.088,.338,.172,.012,'trim');B(0,.455,2.045,.05,.05,.08,'trim');
 {const zb=(x,y)=>{const p=find(P0.filter(back),XY,[x,y]);return p?p[2]:-1.89};const za=zb(.1,.69),zc=zb(.1,.78),pt=Math.atan2(zc-za,.09);add(new T.BoxGeometry(.338,.172,.010),mat(0,.735,(za+zc)/2-.007,pt,0,0),'trim');g.add(new T.PlaneGeometry(.33,.165),mat(0,.735,(za+zc)/2-.0145,pt,0,0).multiply(mat(0,0,0,0,Math.PI,0)),[1,1,1],.5,0,0,5,cellUV(13,.25,.5,2));
  const oval=(x,y,z,w,h,a,t,k='chrome',ry=0)=>add(new T.TorusGeometry(1,t,8,30),mat(x,y,z,0,ry,a,w,h,.05),k);for(const[y,z,ry]of[[.962,zb(0,.962)-.004,Math.PI],[.728,2.090,0]]){oval(0,y,z,.058,.040,0,.10,'chrome',ry);oval(0,y+.010,z,.036,.014,0,.16,'chrome',ry);oval(0,y-.002,z,.015,.036,0,.16,'chrome',ry)}
  // GR badges: a red and a black slab with a light letter bar
  for(const[x,y,z,ry]of[[.30,.675,2.052,0],[-.42,.790,zb(.42,.79)-.004,Math.PI]]){B(x,y,z,.026,.030,.006,'red',0,ry);B(x+(ry?-.030:.030),y,z,.030,.030,.006,'gloss',0,ry);B(x+(ry?-.030:.030),y,z+(ry?-.004:.004),.018,.006,.002,'chrome',0,ry)}}
 for(const s of[-1,1]){add(new T.CylinderGeometry(.050,.050,.16,26,1,true),mat(s*.520,.300,-1.865,Math.PI/2,0,0),'chrome');add(new T.TorusGeometry(.048,.006,8,26),mat(s*.520,.300,-1.945),'chrome');add(new T.CircleGeometry(.046,24),mat(s*.520,.300,-1.925,0,Math.PI,0),'black')}
 for(let i=-2;i<=2;i++)B(i*.13,.240,-1.845,.012,.085,.13,'trim');
 for(const s of[-1,1])B(s*.66,.505,-1.868,.13,.022,.014,'red',0,s*-.35);
 B(0,.225,.06,1.0,.05,3.4,'black');B(0,.30,0,1.0,.25,3.5,'black');B(0,.195,0,1.56,.03,1.70,'black');
 if(hd>1)X.seats({drv:-1});
 // ---- wheel: 18-inch forged ten-spoke in dark grey
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.016,wa=(geo,m,k,uv)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty,uv)},ax=mat(0,0,0,0,0,-Math.PI/2);M.alloy=[[.060,.062,.067],.34,.30,0,0];M.tyre=[[.020,.021,.023],.90,0,0,0];
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.05,-h],[TR-.022,-h*.93],[TR-.006,-h*.76],[TR,-h*.55],[TR,h*.55],[TR-.006,h*.76],[TR-.022,h*.93],[TR-.05,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),40),ax,'tyre');for(const o of[-.5,-.17,.17,.5])wa(new T.TorusGeometry(TR-.0015,.0035,4,40),mat(o*h,0,0,0,Math.PI/2),'black');
if(hd){const n=hd>1?72:40,A=hd>1?'alloy2':'alloy',x1=h*.62;wa(new T.LatheGeometry([[rr+.004,h*.93],[rr-.003,h*.95],[rr-.010,h*.90],[rr-.013,h*.70],[rr-.030,h*.30],[rr-.030,-h*.8]].map(a=>new T.Vector2(...a)),n),ax,A);
  X.disc(wa,rr,hd);
  const sg=hd>1?7:3;for(let i=0;i<10;i++)for(const s of[0]){const a=i*.62832,b=a+s*.42,p=[Math.sin(a)*.058,Math.cos(a)*.058],q=[Math.sin(b)*(rr-.008),Math.cos(b)*(rr-.008)],l=Math.hypot(q[0]-p[0],q[1]-p[1]),d=[(q[0]-p[0])/l,(q[1]-p[1])/l],e=[-d[1],d[0]],V=[];
   for(let k=0;k<=sg;k++){const t=k/sg,w=mix(.0185,.0120,ss(0,.55,t))+.0120*ss(.62,1,t),x=x1+.006-.014*Math.sin(t*Math.PI)+.004*t,y=.0045,c=[p[0]+d[0]*l*t,p[1]+d[1]*l*t];V.push([[-w,-.026],[-w,-y],[-w+y*.8,0],[w-y*.8,0],[w,-y],[w,-.026]].map(([o,u])=>[x+u,c[0]+e[0]*o,c[1]+e[1]*o]))}
   const t=[];for(let k=0;k<sg;k++)for(let m=0;m<5;m++){const a=V[k][m],b=V[k][m+1],c=V[k+1][m],f=V[k+1][m+1];t.push(...a,...b,...c,...b,...f,...c)}const z=new T.BufferGeometry;z.setAttribute('position',new T.Float32BufferAttribute(t,3));{const Q=z.attributes.position,c=[(p[0]+q[0])/2,(p[1]+q[1])/2];for(let k=0;k<Q.count;k+=3){const v=[0,1,2].map(m=>[Q.getX(k+m),Q.getY(k+m),Q.getZ(k+m)]),n=cross(sub(v[1],v[0]),sub(v[2],v[0])),o=((v[0][1]+v[1][1]+v[2][1])/3-c[0])*e[0]+((v[0][2]+v[1][2]+v[2][2])/3-c[1])*e[1];if(n[0]+.4*(n[1]*e[0]+n[2]*e[1])*Math.sign(o)<0){Q.setXYZ(k+1,...v[2]);Q.setXYZ(k+2,...v[1])}}z.computeVertexNormals()}wa(z,mat(),A)}
  wa(new T.LatheGeometry([[.088,-.022],[.084,0],[.070,.012],[.040,.014],[.034,.010],[.001,.010]].map(a=>new T.Vector2(...a)),hd>1?40:20),mat(x1,0,0,0,0,-Math.PI/2),A);wa(new T.CylinderGeometry(.028,.030,.010,24),mat(x1+.013,0,0,0,0,-Math.PI/2),'chrome');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0095,.0105,.014,6),mat(x1+.014,Math.sin(a)*.057,Math.cos(a)*.057,0,0,Math.PI/2),'chrome')}
  if(hd>1)for(const[r,x]of[[TR-.016,.955],[TR-.040,1.0],[TR-.058,.985],[rr+.018,.985]])wa(new T.TorusGeometry(r,.0016,5,72),mat(h*x,0,0,0,Math.PI/2),'tyre')
 }else{wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,40,1,true),ax,'alloy');wa(new T.TorusGeometry(rr-.004,.0075,8,40),mat(h*.82,0,0,0,Math.PI/2),'alloy');wa(new T.CircleGeometry(rr-.01,32),mat(-.045,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.155,.155,.02,30),mat(-.03,0,0,0,0,Math.PI/2),'cool');
 const x1=h*.62;for(let i=0;i<10;i++)for(const s of[0]){const a=i*.62832,b=a+s*.42,p=[Math.sin(a)*.060,Math.cos(a)*.060],q=[Math.sin(b)*(rr-.010),Math.cos(b)*(rr-.010)],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);wa(new T.BoxGeometry(1,1,1),mat(x1-.004,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.026,.030,l),'alloy')}
 wa(new T.CylinderGeometry(.078,.090,.036,26),mat(x1-.004,0,0,0,0,-Math.PI/2),'alloy');wa(new T.CylinderGeometry(.030,.032,.012,20),mat(x1+.018,0,0,0,0,-Math.PI/2),'alloy');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0105,.0105,.008,8),mat(x1+.013,Math.sin(a)*.055,Math.cos(a)*.055,0,0,Math.PI/2),'trim')}}
 return{body:g.geo(),wheel:w.geo(),lamps:lamps.flat()}}
