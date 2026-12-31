import {mix,clamp,ss,curve,table,carkit} from './carkit.js';
// Lancer Evolution VII, modelled after photographs. Real size: 4455 x 1770 x 1450 mm, wheelbase 2625 mm.
// Front is +z, the driver's left is +x. Half of the shell is lofted, openings and panel gaps are cut out of it, then it is mirrored.
const WHITE=[.80,.81,.80],BLACK=[.012,.013,.015],GLASS=[.010,.014,.018],GAP=[.035,.036,.038],SILVER=[.60,.62,.64];
// materials: colour, roughness, metal, glow, shader type (7 = clear-coated in its own colour)
const M={paint:[WHITE,.30,0,0,7],shade:[[.50,.51,.51],.45,0,0,0],black:[BLACK,.8,0,0,8],trim:[[.018,.019,.021],.35,0,0,0],glass:[GLASS,.05,0,0,7],gap:[GAP,.8,0,0,0],cool:[[.10,.105,.11],.6,.3,0,8],
 lens:[[.045,.05,.058],.06,.2,0,7],facet:[[.42,.45,.49],.16,.7,0,7],lamp:[[.93,.95,1],.12,0,.55,3],lampR:[[.030,.032,.036],.12,.3,0,0],amber:[[.36,.062,.006],.12,0,0,7],tail:[[.085,.0015,.004],.08,0,0,4],tailR:[[.17,.004,.006],.15,0,0,4],tailC:[[.34,.10,.11],.12,0,0,7],chrome:[[.62,.64,.67],.2,.35,0,0],red:[[.55,.02,.015],.4,0,0,0]};
// ---- shell shape
const PLAN=[[0,2.205],[.30,2.192],[.55,2.135],[.715,2.03],[.805,1.88],[.848,1.69],[.862,1.31],[.858,.75],[.858,.05],[.858,-.65],[.866,-1.31],[.858,-1.75],[.825,-2.02],[.72,-2.165],[.45,-2.232],[0,-2.25]];
const SHOULDER=[[2.2,.742],[2.0,.768],[1.8,.795],[1.5,.838],[1.2,.872],[.8,.918],[.4,.940],[-.2,.955],[-.9,.985],[-1.4,1.015],[-1.8,1.035],[-2.25,1.040]];
const CROWN=[[2.2,.742],[2.05,.790],[1.8,.842],[1.5,.888],[1.2,.922],[.95,.945],[-1.4,1.045],[-1.8,1.062],[-2.1,1.062],[-2.25,1.045]];
// rows from the sill up: height (above .60 as a share of the way to the shoulder) and distance out from PLAN, for nose, flank and tail
const ROWS=[[.155,-.04,.170,-.050,.205,-.050],[.165,.004,.180,-.004,.218,-.014],[.255,.012,.285,.006,.330,-.002],[.264,-.004,.300,-.018,.342,-.014],[.40,.0,.42,-.014,.45,-.004],[.50,.007,.552,-.006,.555,.004],[.565,.004,.560,.004,.585,.006],[.60,-.012,.60,.004,.60,.002],
 [.10,-.040,.06,-.006,.12,-.030],[.24,-.056,.30,-.007,.22,-.058],[.55,-.080,.62,-.018,.60,-.074],[.86,-.108,.88,-.036,.90,-.086],[1,-.135,1,-.068,1,-.108]];
const CABIN=[[0,1.03],[.35,.995],[.60,.88],[.715,.66],[.745,.30],[.748,-.25],[.738,-.80],[.712,-1.18],[.62,-1.43],[.34,-1.535],[0,-1.56]],ROOF=[[0,.255],[.30,.235],[.49,.175],[.555,.05],[.572,-.15],[.574,-.40],[.565,-.66],[.545,-.84],[.485,-.945],[.27,-1.0],[0,-1.015]];
export function buildEvo(T,K,GB,mat,cellUV,tireR){const TR=tireR(K),WZ=K.wz,AY=.332,AR=.362;
 const {sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil}=carkit(T,GB,mat,M);
 // ---- the three patches of the left half
 const S=75,outline=j=>{const t=j/S*15,p=curve(PLAN,t),q=curve(PLAN,Math.min(15,t+.01)),r=curve(PLAN,Math.max(0,t-.01)),d=norm([q[0]-r[0],q[1]-r[1],0]);return{x:p[0],z:p[1],nx:-d[1],nz:d[0]}},OL=[];for(let j=0;j<=S;j++){const o=outline(j);if(j===0||j===S)o.nx=0,o.nz=j?-1:1;o.L=j?OL[j-1].L+Math.hypot(o.x-OL[j-1].x,o.z-OL[j-1].z):0;OL.push(o)}
 const LT=OL[S].L,shell=(i,j)=>{const o=OL[j],r=ROWS[i],wf=ss(1.62,2.02,o.z),wr=ss(-1.70,-2.08,o.z),w=1-wf-wr;let y=r[0]*wf+r[2]*w+r[4]*wr,d=r[1]*wf+r[3]*w+r[5]*wr;if(i>7)y=mix(.60,table(SHOULDER,o.z),y);
  for(const z of[WZ,-WZ]){const q=Math.hypot(o.z-z,y-AY);d+=.021*ss(.56,.37,q)*ss(.30,.42,y)*Math.abs(o.nx)}return[Math.max(0,o.x+o.nx*d),y,o.z+o.nz*d,o.L,y]};
 const N=ROWS.length-1,low=(p)=>[p[0],p[1]-.55,p[2]-clamp(p[2],-1.5,1.5)];let half=grid(N,S,(a,b,i,j)=>shell(i,j),low);
 const topY=(x,z,xe,ye)=>{const q=clamp(x/Math.max(xe,1e-3)),yc=table(CROWN,z);let y=mix(yc,ye,q**2.2);if(z>.9)y+=.013*ss(.47,.40,x-.10*(1.6-z))*ss(2.12,1.85,z);return y};
 half.push(...grid(12,S,(a,b,i,j)=>{const e=shell(N,j),x=e[0]*(1-a);return i?[x,topY(x,e[2],e[0],e[1]),e[2],x,e[2]]:[...e.slice(0,3),x,e[2]]},()=>[0,1,0]).map(t=>(t.top=1,t)));
 {const tp=half.map(t=>!!t.top);half=smooth(half).map((t,i)=>(t.top=tp[i],t))}
 const cab=(t,s)=>{const b=curve(CABIN,s),r=curve(ROOF,s),yb=mix(table(CROWN,b[1]),table(SHOULDER,b[1]),.55)-.012,yt=1.412-.055*ss(.30,.56,r[0])-.012*ss(-.3,-1,r[1]),k=Math.sin(t*Math.PI)*.016,l=Math.hypot(b[0]-r[0],b[1]-r[1])||1;return[mix(b[0],r[0],t)+(b[0]-r[0])/l*k,mix(yb,yt,t)+k*.5,mix(b[1],r[1],t)+(b[1]-r[1])/l*k]};
 let cabin=grid(12,60,(t,u)=>[...cab(t,u*10),u*10,t],p=>[p[0],.12,p[2]+.3]);
 cabin.push(...grid(8,60,(a,u)=>{const e=cab(1,u*10),x=e[0]*(1-a),q=1-a,yc=1.450-.036*ss(-.05,.27,e[2])-.052*ss(-.35,-1.03,e[2]);return[x,mix(yc,e[1],q**2.4),e[2],u*10,1+a]},()=>[0,1,0]));cabin=smooth(cabin,40);
 const back=t=>t[0][2]<-1.6&&t[0][5]<-.3&&t[0][1]<1.05;back.whole=1;
 const F=v=>[v[6],v[1]],R=v=>[LT-v[6],v[1]],Z=v=>[v[2],v[1]],H=v=>[v[6],v[7]],A=v=>[v[6],v[7]],low_=t=>!t.top,front=t=>!t.top&&t[0][2]>1.2,rear=t=>!t.top&&t[0][2]<-1.2,side=t=>!t.top&&t[0][0]>.5,top=t=>t.top;
 // wheel openings, with a rolled edge and a dark well behind
 for(const z of[WZ,-WZ]){const src=half.filter(side),P=ring(z,AY,AR,40);let last=null;for(let i=0;i<=40;i++){const a=mix(-.55,Math.PI+.55,i/40),c=[z+Math.cos(a)*AR,AY+Math.sin(a)*AR],p=find(src,Z,c);if(p){const o=[p[0],p[1],p[2]],m=[p[0]-.035,p[1],p[2]],e=[.50,p[1],p[2]];if(last){const n=[0,AY-p[1],z-p[2]];quad('paint',last.o,o,m,last.m,n);quad('black',last.m,m,e,last.e,n)}last={o,m,e}}else last=null}
  cut(half,P,Z,side);const w=ring(z,AY,AR,24);for(let i=0;i<24;i++){const a=w[i],b=w[(i+1)%24],q=p=>[.50,Math.max(p[1],.12),p[0]];quad('black',[.50,AY,z],q(a),q(b),[.50,AY,z],[1,0,0])}}
 // ---- nose
 recess(half,[[-.01,.740],[.335,.726],[.292,.628],[-.01,.622]],F,front,[0,0,-.035],'black','paint',i=>i===3);
 recess(half,[[.030,.583],[.245,.579],[.252,.551],[.030,.554]],F,front,[0,0,-.03],'black','shade');
 {const m=recess(half,[[-.01,.508],[.500,.494],[.565,.372],[.50,.356],[-.01,.350]],F,front,[0,0,-.075],null,'black',i=>i===4);const c=cut(m,[[-.02,.30],[-.02,.6],[.33,.6],[.33,.30]],v=>[v[0],v[1]]);put('black',m);
  for(const t of c)parts.cool.push(t);}
 {const lens=[[.405,.630],[.470,.727],[.62,.748],[.86,.774],[1.085,.800],[1.045,.676],[.80,.640]],G=lens.map(([x,y])=>[.74+(x-.74)*1.022,.705+(y-.705)*1.09]);const g=cut(half,G,F,front),L=cut(g,lens,F);put('gap',g);put('amber',cut(L,[[.60,.625],[.80,.636],[1.05,.672],[1.068,.722],[.83,.676]],F));
  for(const[x,y,r]of[[.605,.690,.040],[.765,.716,.037]]){const a=cut(L,ring(x,y,r+.010,18),F);const b=cut(a,ring(x,y,r*.92,18),F),d=cut(b,ring(x,y,r*.62,16),F),e=cut(d,ring(x,y,r*.36,12),F);put('lampR',a);put('facet',b);put('lampR',d);put('lamp',e)}
  // bright reflector ribs on the outer half and a chrome rim along the top
  for(let i=0;i<5;i++){const x=.835+i*.040;put('facet',cut(L,[[x,.690+i*.006],[x+.026,.693+i*.006],[x+.040,.768+i*.005],[x+.016,.765+i*.005]],F))}put('facet',cut(L,[[.452,.700],[.470,.727],[.62,.748],[.86,.774],[.86,.764],[.62,.737],[.475,.712]],F));put('facet',cut(L,[[.43,.632],[.62,.638],[.60,.646],[.445,.650]],F));put('lens',L)}
 for(let i=0;i<3;i++){const x=1.045+i*.043;recess(half,[[x,.425+i*.004],[x+.012,.425+i*.004],[x+.066,.600],[x+.040,.600]],F,front,[-.018,0,-.004],'black','shade')}
 line(half,'gap',[[1.05,.668],[1.16,.652],[1.30,.645]],.005,F,front);line(half,'gap',[[0,.262],[.6,.262],[1.15,.27]],.005,F,front);
 line(half,'gap',[[.0,.7435],[.34,.7325],[.46,.733]],.005,F,front);
 // ---- flanks
 const D=(P,w=.006,k='gap')=>line(half,k,P,w,Z,side);D([[.735,.935],[.735,.60],[.70,.42],[.66,.318]]);D([[-.235,.96],[-.235,.318]]);D([[-1.04,.99],[-1.075,.86],[-1.05,.72],[-.965,.62],[-.915,.50],[-.86,.318]]);D([[.66,.318],[-.86,.318]]);D([[.93,.548],[-.90,.548]],.005,'shade');D([[.93,.603],[-.93,.603]],.004,'shade');
 {const a=cut(half,ring(.835,.690,.024,14),Z,side),b=cut(a,ring(.835,.690,.018,14),Z);put('gap',a);put('amber',b)}
 for(const[z,y]of[[-.075,.815],[-.86,.842]])put('gap',cut(half,ring(z,y,.052,14,.022),Z,side));
 // ---- tail
 {const lens=[[.385,.674],[.535,.862],[.72,.872],[.93,.836],[.99,.790],[1.0,.674]],G=lens.map(([x,y])=>[.70+(x-.70)*1.02,.77+(y-.77)*1.05]);const g=cut(half,G,R,rear),L=cut(g,lens,R);put('gap',g);put('tailC',cut(L,[[.3,.684],[1.1,.684],[1.1,.707],[.3,.707]],R));
  put('tailR',cut(L,ring(.555,.752,.036,16),R));put('tailR',cut(L,ring(.72,.790,.043,18),R));put('tail',L)}
 line(half,'gap',[[-.01,.662],[.375,.662],[.528,.868],[.655,1.036]],.007,R,rear);line(half,'gap',[[0,.606],[.9,.606],[1.25,.612]],.005,R,rear);line(half,'gap',[[0,.337],[.9,.337],[1.2,.32]],.005,R,rear);
 // ---- bonnet and boot lid
 const HL=[[.44,2.085],[.60,1.985],[.690,1.80],[.722,1.55],[.728,1.25],[.722,.86]];line(half,'gap',HL,.007,H,top);line(half,'gap',[[.655,-2.06],[.66,-1.85],[.63,-1.56]],.007,H,top);
 recess(half,[[.022,1.655],[.150,1.640],[.292,1.425],[.022,1.400]],H,top,[0,-.035,0],'black','black');put('black',cut(half,[[-.01,1.115],[.50,1.080],[.66,.93],[.66,.80],[-.01,.80]],H,top));
 // ---- cabin: black surround first, then glass
 put('glass',cut(cabin,[[-.1,.045],[2.36,.045],[2.30,.945],[-.1,.945]],A));put('glass',cut(cabin,[[8.28,.10],[10.1,.10],[10.1,.93],[8.20,.93]],A));
 const cs=t=>t[0][0]>.45&&t[0][6]>2.45&&t[0][6]<8.2&&t[0][7]<1.01,W=[[.665,.985],[.08,1.338],[-.12,1.368],[-.52,1.362],[-.80,1.300],[-1.095,1.092],[-1.075,1.030],[-.90,1.010]],q=cut(cabin,W,Z,cs);
 put('glass',cut(q,[[.555,1.002],[.06,1.310],[-.12,1.345],[-.195,1.347],[-.195,1.004]],Z));put('glass',cut(q,[[-.255,1.006],[-.255,1.347],[-.51,1.340],[-.775,1.282],[-.86,1.218],[-.86,1.028]],Z));put('glass',cut(q,[[-.885,1.034],[-.885,1.196],[-1.045,1.086],[-1.035,1.046]],Z));put('trim',q);
 put('paint',half);put('paint',cabin);
 // ---- mirror to the right side, then what is not symmetric
 mirror();
 const P0=parts.paint,XY=v=>[v[0],v[1]];
 put('black',cut(P0,[[.40,1.33],[.535,1.27],[.42,1.245]],v=>[v[0],v[2]],t=>t.top));
 recess(P0,[[-.300,.560],[.300,.560],[.355,.392],[-.355,.392]],XY,back,[0,0,.035],'paint','shade');
 const gem=(cx,cy,a,f)=>{for(const d of[90,210,330])f([[0,0],[-30,1],[0,Math.sqrt(3)],[30,1]].map(([o,r])=>[cx+Math.cos((d+o)/57.2958)*a*r+Math.cos(d/57.2958)*a*.05,cy+Math.sin((d+o)/57.2958)*a*r+Math.sin(d/57.2958)*a*.05]))};
 gem(0,.905,.026,P=>put('trim',cut(P0,P,XY,back)));
 // ---- output
 for(const k in parts)emit(k,parts[k]);
 // rear wing: broad uprights that lean out, and a thin plane between them
 for(const s of[-1,1])loft([[1.030,.625,-1.905,.44,.150],[1.055,.628,-1.915,.385,.085],[1.12,.642,-1.965,.315,.070],[1.20,.660,-2.025,.270,.066],[1.275,.676,-2.075,.255,.064],[1.312,.682,-2.095,.240,.056],[1.322,.683,-2.098,.205,.030]].map(([y,x,z,c,h])=>foil(c,h,(a,b)=>[s*(x+b),y-a*.05,z+a])),22,'paint');
 loft([-.665,-.4,0,.4,.665].map(x=>foil(.205,.030,(a,b)=>[x,1.262+.012*(1-(x/.665)**2)+b+a*.10,-2.085+a])),20,'paint',0);
 // mirrors, door handles, wipers, washer jets, aerial
 for(const s of[-1,1]){pill(s*.945,.995,.565,.215,.140,.125,'paint',.50,0,s*.12);B(s*.945,.995,.497,.175,.105,.006,'glass',0,s*.12);B(s*.825,.955,.60,.10,.035,.05,'trim');
  const hx=z=>{const p=find(P0.filter(t=>t[0][0]>.6&&!t.top),Z,[z,.80]);return p?p[0]:.84};pill(s*(hx(-.0)+.014),.818,-.075,.030,.030,.175,'paint',.6);pill(s*(hx(-.80)+.012),.845,-.86,.030,.030,.175,'paint',.6);
  B(s*.20,.935,1.19,.022,.012,.016,'trim');B(s*.70,.33,WZ-.19,.06,.15,.07,'red',.5);B(s*.70,.33,-WZ+.19,.06,.13,.07,'red',-.5)}
 B(.30,.985,.985,.60,.012,.016,'trim',0,.13,.02);B(-.32,.985,.965,.52,.012,.016,'trim',0,.10,.02);
 // plates, badge on the grille, script on the boot, exhaust, floor
 const zf=(x,y)=>{let b=-9;for(const l of[parts.paint,parts.cool,parts.black])for(const t of l)if(t[0][2]>1.8&&!t.top){const p=find([t],XY,[x,y]);if(p)b=Math.max(b,p[2])}return b};
 add(new T.PlaneGeometry(.33,.165),mat(.225,.432,2.222,0,.10,0),'paint');{const[c]=M.paint;g.add(new T.PlaneGeometry(.33,.165),mat(.225,.432,2.226,0,.10,0),c,.5,0,0,5,cellUV(13,.25,.5,2));B(.225,.432,2.214,.335,.17,.012,'trim',0,.10)}
 {const p=find(P0.filter(back),XY,[0,.79])||[0,.79,-2.17];g.add(new T.PlaneGeometry(.56,.070),mat(-.02,.79,p[2]-.004,-.06,Math.PI,0),[1,1,1],.4,0,0,5,cellUV(15,0,.25,1));g.add(new T.PlaneGeometry(.33,.165),mat(0,.472,-2.232,0,Math.PI,0),[1,1,1],.5,0,0,5,cellUV(13,.25,.5,2));B(0,.472,-2.222,.335,.17,.012,'trim')}
 gem(0,.676,.026,P=>quad('chrome',...P.map(p=>[p[0],p[1],2.168]),[0,0,1]));emit('chrome',parts.chrome.slice(-6));
 for(let i=0;i<7;i++)B(0,.372+i*.019,2.128,.62,.004,.006,'gap');
 add(new T.CylinderGeometry(.060,.060,.20,24,1,true),mat(-.50,.255,-2.19,Math.PI/2,0,0),'trim');add(new T.TorusGeometry(.056,.007,8,24),mat(-.50,.255,-2.29),'chrome');add(new T.CircleGeometry(.055,24),mat(-.50,.255,-2.265,0,Math.PI,0),'black');
 B(0,.185,0,1.0,.05,4.1,'black');B(0,.30,0,1.0,.25,3.9,'black');B(0,.185,0,1.60,.03,1.75,'black');
 // ---- wheel: 17-inch mesh of crossing spokes, road tyre
 const w=new GB,h=K.tire[0]/2000,rr=K.tire[2]*.0127+.016,wa=(geo,m,k)=>{const[c,ro,me,em,ty]=M[k];w.add(geo,m,c,ro,me,em,ty)},ax=mat(0,0,0,0,0,-Math.PI/2);M.alloy=[SILVER,.34,.30,0,0];M.tyre=[[.020,.021,.023],.90,0,0,0];
 wa(new T.LatheGeometry([[rr-.02,-h*.9],[TR-.05,-h],[TR-.022,-h*.93],[TR-.006,-h*.76],[TR,-h*.55],[TR,h*.55],[TR-.006,h*.76],[TR-.022,h*.93],[TR-.05,h],[rr+.012,h*.97],[rr,h*.80]].map(a=>new T.Vector2(a[0],a[1])),40),ax,'tyre');for(const o of[-.5,-.17,.17,.5])wa(new T.TorusGeometry(TR-.0015,.0035,4,40),mat(o*h,0,0,0,Math.PI/2),'black');
 wa(new T.CylinderGeometry(rr-.004,rr-.012,h*1.5,40,1,true),ax,'alloy');wa(new T.TorusGeometry(rr-.004,.0075,8,40),mat(h*.82,0,0,0,Math.PI/2),'alloy');wa(new T.CircleGeometry(rr-.01,32),mat(-.045,0,0,0,Math.PI/2),'black');wa(new T.CylinderGeometry(.155,.155,.02,30),mat(-.03,0,0,0,0,Math.PI/2),'cool');
 const x1=h*.62;for(let i=0;i<10;i++)for(const s of[-1,1]){const a=i*.62832,b=a+s*.42,p=[Math.sin(a)*.060,Math.cos(a)*.060],q=[Math.sin(b)*(rr-.010),Math.cos(b)*(rr-.010)],d=[q[0]-p[0],q[1]-p[1]],l=Math.hypot(...d);wa(new T.BoxGeometry(1,1,1),mat(x1-.004,(p[0]+q[0])/2,(p[1]+q[1])/2,-Math.atan2(d[0],d[1]),0,0,.026,.0165,l),'alloy')}
 wa(new T.CylinderGeometry(.078,.090,.036,26),mat(x1-.004,0,0,0,0,-Math.PI/2),'alloy');wa(new T.CylinderGeometry(.030,.032,.012,20),mat(x1+.018,0,0,0,0,-Math.PI/2),'alloy');for(let i=0;i<5;i++){const a=i*1.2566;wa(new T.CylinderGeometry(.0105,.0105,.008,8),mat(x1+.013,Math.sin(a)*.055,Math.cos(a)*.055,0,0,Math.PI/2),'trim')}
 return{body:g.geo(),wheel:w.geo()}}
