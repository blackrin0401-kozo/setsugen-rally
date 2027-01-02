import {buildEvo} from './evo.js';
import {buildImpreza} from './impreza.js';
import {buildYaris} from './yaris.js';
import {buildM5} from './m5.js';
import {buildGTR} from './gtr.js';
import {model} from './models.js';
import {buildF1} from './f1.js';
const OWN={f1:buildF1,evo:buildEvo,imp:buildImpreza,m5:buildM5,gtr:buildGTR,s12:model('s12'),yaris:buildYaris,fd:model('fd'),supra:model('supra'),gt3:model('gt3'),f40:model('f40')};
// Course, terrain height field, trees and all meshes. Everything is generated; no asset files.
export const W=1536,N=1024,C=W/N,LX=70,LZ=-125,HW=4.4;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const R=rng(20260),P=new Uint8Array(512);{const p=[...Array(256).keys()];for(let i=255;i;i--){const j=R()*(i+1)|0;[p[i],p[j]]=[p[j],p[i]]}for(let i=0;i<512;i++)P[i]=p[i&255]}
const GX=[],GY=[];for(let i=0;i<256;i++){GX[i]=Math.cos(i/256*6.2832)*1.4;GY[i]=Math.sin(i/256*6.2832)*1.4}
export function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),fx=x-X,fy=y-Y,u=fx*fx*fx*(fx*(fx*6-15)+10),v=fy*fy*fy*(fy*(fy*6-15)+10);
 const g=(i,j,a,b)=>{const h=P[P[X+i&255]+(Y+j&255)];return GX[h]*a+GY[h]*b};
 return mix(mix(g(0,0,fx,fy),g(1,0,fx-1,fy),u),mix(g(0,1,fx,fy-1),g(1,1,fx-1,fy-1),u),v)}
export const fbm=(x,y,o)=>{let s=0,a=.5;for(let i=0;i<o;i++){s+=a*noise(x,y);x=x*2+13.7;y=y*2+7.3;a*=.5}return s};

const PTS=[[-420,330],[-260,350],[-90,296],[20,385],[190,425],[330,345],[296,212],[425,95],[405,-55],[285,-128],[125,-112],[-60,-134],[-205,-215],[-335,-140],[-296,-10],[-425,78],[-535,190],[-520,296]];
const lakeE=(x,z)=>Math.hypot((x-LX)/195,(z-LZ)/130)+noise(x/70+9,z/70)*.22;
const lakeM=(x,z)=>1-ss(.80,.95,lakeE(x,z));
function base(x,z){let h=15+fbm(x/300,z/300,3)*52+fbm(x/75+40,z/75,4)*11;h=h<4?4*Math.exp((h-4)/8):h;
 const r=Math.max(Math.abs(x),Math.abs(z)*1.12);if(r>560)h+=Math.pow((r-560)/200,1.6)*105*(.7+fbm(x/90,z/90,4)*1.1);
 return h*ss(.86,1.45,lakeE(x,z))}

export function findNotes(w,R0){const kap=w.kap,n=w.L,notes=[];for(let i=0;i<n;){if(Math.abs(kap[i])<1/R0){i++;continue}const s=Math.sign(kap[i]);let j=i,m=0,ang=0;while(j<n&&kap[j]*s>1/(R0*1.24)){m=Math.max(m,kap[j]*s);ang+=kap[j]*s;j++}
  if(ang>.22){const r=1/m,g=r<26?1:r<38?2:r<54?3:r<76?4:r<110?5:6;notes.push({s:i,e:j,mid:(i+j)>>1,dir:s,g,long:j-i>95,ang})}i=j+1}return notes}
export function buildWorld(T){
 const curve=new T.CatmullRomCurve3(PTS.map(p=>new T.Vector3(p[0],0,p[1])),true,'centripetal');curve.arcLengthDivisions=3000;
 const L=Math.round(curve.getLength()),sp=curve.getSpacedPoints(L);sp.pop();
 const n=sp.length,rx=new Float32Array(n),rz=new Float32Array(n),rh=new Float32Array(n),tx=new Float32Array(n),tz=new Float32Array(n),kap=new Float32Array(n);
 const raw=sp.map((p,i)=>{rx[i]=p.x;rz[i]=p.z;return base(p.x,p.z)}),at=i=>((i%n)+n)%n;
 for(let i=0;i<n;i++){let s=0,w=0;for(let k=-120;k<=120;k+=4){const g=Math.exp(-k*k/3800);s+=g*raw[at(i+k)];w+=g}
  const crest=[330,560,760,1010,2010,2330].reduce((a,c)=>a+1.5*Math.exp(-((i-c)**2)/170),0);
  rh[i]=mix(s/w+crest,0,lakeM(rx[i],rz[i]));
  const a=at(i-3),b=at(i+3),dx=rx[b]-rx[a],dz=rz[b]-rz[a],l=Math.hypot(dx,dz);tx[i]=dx/l;tz[i]=dz/l}
 for(let i=0;i<n;i++){const a=at(i-6),b=at(i+6);kap[i]=(tx[a]*tz[b]-tz[a]*tx[b])/12} // + turns right
 const map=new Float32Array(N*N*4);
 for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o+=4){const x=(i+.5)*C-W/2,z=(j+.5)*C-W/2;map[o]=base(x,z);map[o+1]=40;map[o+2]=map[o];map[o+3]=lakeM(x,z)}
 for(let i=0;i<n;i++){const ci=(rx[i]+W/2)/C-.5,cj=(rz[i]+W/2)/C-.5,r=27;for(let v=Math.max(0,Math.ceil(cj-r));v<=Math.min(N-1,cj+r);v++)for(let u=Math.max(0,Math.ceil(ci-r));u<=Math.min(N-1,ci+r);u++){
  const d=Math.hypot(u-ci,v-cj)*C,o=(v*N+u)*4;if(d<map[o+1]){map[o+1]=d;map[o+2]=rh[i]}}}
 const S=[0,0,0,0];
 const sample=(x,z)=>{const u=(x+W/2)/C-.5,v=(z+W/2)/C-.5,i=Math.floor(u+.5),j=Math.floor(v+.5),f=u-i,g=v-j;
  const a=[.5*(.5-f)**2,.75-f*f,.5*(.5+f)**2],b=[.5*(.5-g)**2,.75-g*g,.5*(.5+g)**2];S[0]=S[1]=S[2]=S[3]=0;
  for(let y=0;y<3;y++)for(let q=0;q<3;q++){const w=a[q]*b[y],o=(clamp(j+y-1,0,N-1)*N+clamp(i+q-1,0,N-1))*4;for(let c=0;c<4;c++)S[c]+=w*map[o+c]}return S};
 const height=(x,z)=>{const m=sample(x,z),w=ss(5,22,m[1]),k=(m[1]-6.2)/1.1;return mix(m[2],m[0],w)+Math.exp(-k*k)*(.75+.3*Math.sin(.31*x+1.7*Math.sin(.13*z))*Math.sin(.27*z))*(1-.85*m[3])};
 // smooth fields for the pixel shader: slope x, slope z, road distance, lake
 const H=new Float32Array(N*N),F=new Uint16Array(N*N*4),hf=T.DataUtils.toHalfFloat;
 for(let k=0;k<N*N;k++)H[k]=mix(map[k*4+2],map[k*4],ss(5,22,map[k*4+1]));
 for(let j=0,o=0;j<N;j++)for(let i=0;i<N;i++,o++){const a=H[j*N+Math.max(i-1,0)],b=H[j*N+Math.min(i+1,N-1)],c=H[Math.max(j-1,0)*N+i],d=H[Math.min(j+1,N-1)*N+i];
  F[o*4]=hf(clamp((a-b)/(2*C),-9,9));F[o*4+1]=hf(clamp((c-d)/(2*C),-9,9));F[o*4+2]=hf(map[o*4+1]);F[o*4+3]=hf(map[o*4+3])}
 // trees on a jittered grid
 const G=11,gn=Math.floor(W/G),grid=new Map(),trees=[];
 for(let j=1;j<gn-1;j++)for(let i=1;i<gn-1;i++){const x=(i+.1+R()*.8)*G-W/2,z=(j+.1+R()*.8)*G-W/2,m=sample(x,z);
  const dn=fbm(x/110+3,z/110,3)+.10+(m[1]<24?.12:0);if(m[1]<9.6||m[3]>.02||lakeE(x,z)<1.02||R()>.34+dn*1.7)continue;const r=Math.max(Math.abs(x),Math.abs(z));if(r>700)continue;
  const s=.62+R()*R()*.95+(m[1]>16?.12:0),t=[x,height(x,z)-.15,z,s];trees.push(t);const k=i+j*gn;(grid.get(k)||grid.set(k,[]).get(k)).push(t)}
 const near=(x,z)=>{const i=Math.floor((x+W/2)/G),j=Math.floor((z+W/2)/G),o=[];for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){const c=grid.get(i+a+(j+b)*gn);if(c)o.push(...c)}return o};
 // pace notes
 const notes=findNotes({kap,L:n},170);
 const tiles=new Map;for(const t of trees){const i=Math.floor(t[0]/48),j=Math.floor(t[2]/48),k=i+','+j;let g=tiles.get(k);if(!g)tiles.set(k,g={i,j,trees:[],x:(i+.5)*48,z:(j+.5)*48});g.trees.push(t)}
 return{T,L:n,rx,rz,rh,tx,tz,kap,hw:new Float32Array(n).fill(HW),at,map,F,sample,height,near,notes,lakeM,tiles,stream:()=>[],roots:()=>[[-768,-768,5],[-768,0,5],[0,-768,5],[0,0,5]],uTer:[5,22,1],start:0}}

// ---------- mesh building ----------
export class GB{constructor(){this.p=[];this.n=[];this.u=[];this.c=[];this.m=[];this.i=[]}
 add(g,M,col,ro=.7,me=0,em=0,ty=0,uv){const T=GB.T,b=this.p.length/3,P=g.attributes.position,Q=g.attributes.normal,U=g.attributes.uv,v=new T.Vector3,nm=new T.Matrix3().getNormalMatrix(M);
  for(let k=0;k<P.count;k++){v.fromBufferAttribute(P,k).applyMatrix4(M);this.p.push(v.x,v.y,v.z);v.fromBufferAttribute(Q,k).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z);
   const a=U?U.getX(k):0,c=U?U.getY(k):0;uv?this.u.push(mix(uv[0],uv[2],a),mix(uv[1],uv[3],c)):this.u.push(a,c);this.c.push(...col);this.m.push(ro,me,em,ty)}
  if(g.index)for(const k of g.index.array)this.i.push(b+k);else for(let k=0;k<P.count;k++)this.i.push(b+k);return this}
 geo(){const T=GB.T,g=new T.BufferGeometry;const f=(n,a,s)=>g.setAttribute(n,new T.Float32BufferAttribute(a,s));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('aC',this.c,3);f('aM',this.m,4);g.setIndex(this.i);return g}}
export const mat=(x=0,y=0,z=0,rx=0,ry=0,rz=0,sx=1,sy=1,sz=1)=>new GB.T.Matrix4().compose(new GB.T.Vector3(x,y,z),new GB.T.Quaternion().setFromEuler(new GB.T.Euler(rx,ry,rz,'YXZ')),new GB.T.Vector3(sx,sy,sz));
function sheet(rows,cols,fn,close){const T=GB.T,p=[],u=[],ix=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){p.push(...fn(i/(rows-1),j/(cols-1)));u.push(j/(cols-1),i/(rows-1))}
 for(let i=0;i<rows-1;i++)for(let j=0;j<cols-1;j++){const a=i*cols+j,b=a+1,c=a+cols,d=c+1;ix.push(a,c,b,b,c,d)}
 const g=new T.BufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
 const q=g.attributes.position,n=g.attributes.normal;if(close)for(let i=0;i<rows;i++){const a=i*cols,b=a+cols-1,x=n.getX(a)+n.getX(b),y=n.getY(a)+n.getY(b),z=n.getZ(a)+n.getZ(b),l=Math.hypot(x,y,z)||1;n.setXYZ(a,x/l,y/l,z/l);n.setXYZ(b,x/l,y/l,z/l)}
 g.computeBoundingBox();const c=g.boundingBox.getCenter(new T.Vector3);let s=0;for(let k=0;k<q.count;k++)s+=(q.getX(k)-c.x)*n.getX(k)+(q.getY(k)-c.y)*n.getY(k)+(q.getZ(k)-c.z)*n.getZ(k);
 if(s<0){for(let k=0;k<n.count;k++)n.setXYZ(k,-n.getX(k),-n.getY(k),-n.getZ(k));for(let k=0;k<ix.length;k+=3)[ix[k],ix[k+1]]=[ix[k+1],ix[k]];g.setIndex(ix)}return g}
const box=()=>new GB.T.BoxGeometry(1,1,1);
// atlas rows are 1/16 high
export const cellUV=(row,x0=0,x1=1,h=1)=>[x0,1-(row+h)/16,x1,1-row/16];

// st rows: z, half width, floor, shoulder, centre height. gh: rear glass base/top z, windscreen base/top z, half width base/top, base/top y, corner squareness
// tail/head: x, y, width, height. phys: acceleration, power, grip, share of rear grip lost to throttle, rear balance
const RED=[.70,.022,.016],YEL=[.86,.50,.012],WHT=[.84,.85,.85],BLU=[.010,.040,.26],BK=[.02,.022,.026],DK=[.05,.055,.06],CH=[.7,.72,.75];
// tire: factory size, section width mm / aspect % / rim inches (the red hatchback is made up)
export const CARS=[
 {id:'s12',name:'雪原12号',sub:'四駆・扱いやすい',liv:0,col:RED,wing:RED,bp:-.42,wx:.819,wz:1.28,tire:[205,55,16],fl:.05,
  st:[[-2.02,.70,.40,.80,.83],[-1.98,.78,.34,.88,.90],[-1.84,.83,.30,.93,.95],[-1.3,.885,.25,.95,.97],[-.4,.88,.22,.93,.95],[.75,.88,.22,.90,.95],[1.35,.885,.24,.83,.90],[1.80,.85,.26,.73,.80],[2.02,.77,.30,.64,.70],[2.10,.66,.36,.56,.60]],
  gh:[-1.90,-1.32,.98,.12,.80,.615,.92,1.40,5.5],tail:[[.64,.80,.26,.13]],head:[[.60,.60,.30,.13]],wingAt:[1.55,-1.74,1.58],pod:4,roof:1,sp:7,rim:[.85,.86,.88],
  ph:{down:.0004,a:8.2,p:250,mu:1,k:.36,r:1.04},snd:[1,.4,.35,.14],bars:[.72,.80,.35],pro:[4.6,8.1825,10.3039,9,2.8931,.1011,.3,.3494],proT:82.22,proN:[4,15.0109,9,12.2554,3.9768,.1068,2.9718,.2397],proNT:435.37,proD:[4,16.5187,9,13.284,6.0639,0.1,3,0.4987],proDT:426.93,
  proS:[4,16.5018,10.2995,13.3724,7.3629,0.233,4,0.4292],proST:127.1,proZ:[4,18.0582,9.0995,14.6283,9,0.1687,3.9853,0.5],proZT:124.18,proU:[3.6,14.2933,10.2995,14.5706,4.308,0.0878,3.373,0.3926],proUT:334.32,proV:[3.6,15.4029,9.0995,16.134,4.3638,0.1073,3.1551,0.4649],proVT:325.06,proK:[3.8,11.7441,10.2995,13.5971,7.916,0.1581,4.2979,0.3392],proKT:109.94,proL:[3.8,12.7099,9.0995,13.3504,7.4278,0.0779,2.8424,0.5765],proLT:108.57},
 {id:'evo',hop:1,name:'ランサーエボリューションVII',nick:'エボVII',sub:'四駆・加速とグリップ',liv:1,col:[.80,.81,.80],wing:WHT,bp:-.28,wx:.785,wz:1.3125,tire:[235,45,17],fl:.055,
  st:[[-2.25,.76,.42,.90,.93],[-2.21,.83,.34,.985,1.0],[-2.06,.86,.29,1.01,1.025],[-1.4,.885,.25,.985,1.01],[-.4,.88,.22,.95,.97],[.80,.88,.22,.93,.98],[1.35,.89,.24,.875,.945],[1.95,.87,.25,.77,.84],[2.13,.83,.26,.70,.76],[2.19,.76,.30,.64,.68]],
  gh:[-1.60,-.86,1.02,.20,.79,.61,.95,1.44,6.5],tail:[[.55,.76,.36,.17]],head:[[.56,.66,.36,.15]],wingAt:[1.44,-2.02,1.60],grille:1,vent:1,sp:10,rim:[.86,.87,.88],
  ph:{down:.0005,a:9.0,p:275,mu:1.05,k:.42,r:1.0,f:1.03},snd:[1.04,.42,.28,.2],bars:[.95,.95,.45],pro:[2.4,11.4416,9.2105,8.8793,4.1799,.318,.8242,.1537],proT:79.17,proN:[4,15.1964,9,14,3.8939,.1,3,.3005],proNT:422.9,proD:[4,16.8936,9,14,4.6511,0.1,3,0.4173],proDT:415.15,
  proS:[4,16.1664,8,16,8.9001,0.113,4,0.5],proST:123.8,proZ:[4,18.3289,9.4987,15.3578,9,0.15,4,0.4881],proZT:121,proU:[3.8,13.8486,8,16.6501,4.2426,0.1383,4.1589,0.1364],proUT:329.58,proV:[3.4,16.0148,9.4987,15.0513,4.5975,0.1408,4.1255,0.202],proVT:320.81,proK:[3.8,11.9853,8,13.884,5.3164,0.1707,4.5185,0.3497],proKT:107.23,proL:[3.8,12.756,9.4987,13.9423,5.5222,0.1427,5,0.3068],proLT:105.83},
 {id:'yaris',satin:1,name:'GRヤリス Rally1',nick:'GRヤリス',sub:'四駆・モーターで立ち上がり最強',liv:5,col:[.66,.67,.68],wing:WHT,bp:-.28,wx:.805,wz:1.315,tire:[235,40,18],fl:.055,
  // hy: electric motor (seconds from full, push, power), tq: extra pull at low speed, lt: how well the long suspension swallows rough ground
  ph:{down:.0014,a:10.2,p:400,mu:1.09,k:.45,r:1.05,f:1.03,hy:{t:3,a:1.5,p:79},tq:.08,lt:.3},snd:[1.10,.46,.30,.2],bars:[.98,.97,.50],pro:[2.8981,11.8208,9.0412,9.3887,3.1353,0.36,0.657,0.163],proT:72.88,proN:[4,16.1375,10.9091,14,4.1676,0.097,3.9341,0.1302],proNT:384.68,proD:[4,17.8568,10.4049,14,5.3196,0.09,3.9322,0.1378],proDT:377.47,
  proS:[4,17.9414,9.2632,16,8.9223,0.1442,3.9769,0.4958],proST:117.2,proZ:[4,19.9664,8.3044,16,9,0.1916,3.9912,0.4986],proZT:114.83,proU:[3.8,14.4311,9.2632,15.7753,3.3844,0.0864,2.7121,0.1037],proUT:310.26,proV:[3.2,16.2963,8.3044,15.4165,5.333,0.1358,4.4279,0.2112],proVT:303.59,proK:[3.8,12.2335,9.2632,13.2209,4.242,0.0874,2.7162,0.2527],proKT:99.92,proL:[3.8,12.584,8.3044,15.364,4.5832,0.1132,3.3748,0.2215],proLT:98.78},
 {id:'imp',name:'インプレッサ',sub:'四駆・ドリフトも得意',liv:3,col:BLU,wing:BLU,bp:-.34,wx:.778,wz:1.2675,tire:[225,40,18],fl:.065,
  st:[[-2.17,.70,.42,.86,.90],[-2.12,.79,.34,.945,.965],[-1.96,.84,.29,.975,.995],[-1.4,.885,.25,.96,.985],[-.4,.87,.22,.935,.96],[.80,.87,.22,.91,.97],[1.35,.885,.24,.85,.93],[1.86,.85,.25,.75,.83],[2.08,.77,.28,.66,.73],[2.17,.65,.34,.59,.64]],
  gh:[-1.62,-.78,1.00,.16,.78,.59,.935,1.405,4.4],tail:[[.52,.78,.32,.14]],head:[[.55,.635,.33,.14]],fog:1,scoop:1,wingAt:[1.38,-1.95,1.52],sp:6,rim:[.80,.50,.13],
  ph:{down:.0006,a:8.6,p:262,mu:1.01,k:.46,r:1.0},snd:[.86,.26,.55,.06],bars:[.85,.80,.60],pro:[2.7,10.795,12.0017,8.7691,5.8268,.3485,1.6692,.0847],proT:78.55,proN:[4,14.495,9,13.4974,3.074,.1,3,.1171],proNT:431.37,proD:[4,16.0764,9,13.6927,3.5396,0.1073,2.9906,0.1608],proDT:423.4,
  proS:[4,15.5531,8,15.4786,8.2116,0.1827,4,0.2738],proST:126.32,proZ:[4,17.1143,9.3608,16,9,0.11,4,0.4631],proZT:123.45,proU:[3.8,14.1447,8,14.9909,3.3142,0.1008,2.8759,0.004],proUT:333.66,proV:[3.6,15.5407,9.3608,15.5081,2.9314,0.1248,2.7849,0.1],proVT:326.69,proK:[3.8,11.7002,8,13.3862,6.0612,0.1279,4.9565,0.2727],proKT:109.13,proL:[3.8,12.0859,9.3608,13.6619,5.283,0.1206,3.6683,0.279],proLT:108.04},
 // tuned M5 CS: about 1000 PS and 1000 Nm in 1.9 t. sn: extra factor on snow (weight and wide tyres), dg: air drag, m: mass, j: yaw inertia, vm: top speed of the model driver
 {id:'m5',hop:1,name:'M5',sub:'1000馬力フルチューン',liv:4,col:[.0085,.034,.0235],wing:BK,bp:-.27,wx:.790,wz:1.491,tire:[285,35,20],fl:.02,
  ph:{down:.0009,a:10.2,p:470,mu:1.05,sn:.84,k:.50,r:1.0,f:.99,dg:.80,m:1.5,j:2.05,vm:86},snd:[.80,.46,.42,.10],bars:[1,.86,.62],pro:[3.2808,9,8,8.3994,8.1631,.1426,2.6435,.2813],proT:78.48,proN:[4,14.582,8.1262,14,3.9188,.09,3.5223,.2365],proNT:393.23,proD:[4,16.2831,8.6579,14,4.6701,.09,3.5884,.1031],proDT:383.73,
  proS:[4,15.9236,9.9315,16,8.8106,0.1635,3.9829,0.468],proST:116.52,proZ:[4,17.6582,8.4958,16,9,0.1377,3.8522,0.484],proZT:113.52,proU:[3.6,13.0497,9.9315,15.2491,4.43,0.1143,4.0296,0],proUT:328.63,proV:[3.2,14.7097,8.4958,15.1003,4.7642,0.1128,3.2549,0.0498],proVT:320.66,proK:[3.8,9.3279,9.9315,13.6569,5.8698,0.153,4.1767,0.1676],proKT:112.56,proL:[3.8,10.1213,8.4958,13.5395,5.395,0.1188,2.177,0.2098],proLT:110.82},
 // made up: the pace of an R35 GT-R, and tyres that cannot slide. zero: sideways grip and braking (m/s2), the same on every surface; a, p, dg are absolute here.
 // down: downforce like a Formula 1 car, extra grip per (m/s)^2: about 2 g of cornering at low speed, 3 g at 140 km/h, 6 g at 300 km/h
 {id:'gtr',name:'GT-R ゼロ',sub:'F1級・滑らない',liv:5,col:[.026,.007,.062],wing:BK,bp:-.3,wx:.785,wz:1.39,tire:[285,35,20],fl:.02,
  ph:{a:10.5,p:380,mu:1.05,dg:.00025,m:1.35,zero:21,down:.0055,stop:16,vm:88},snd:[.92,.44,.36,.14],bars:[.97,1,0],pro:[3.2472,21,13.0709,17,8.2955,.2549,2.5,0],proT:52.8,proN:[4,21,10.0762,17,5.1459,.254,2.1973,0],proNT:327.6,proD:[4,21,10.0762,17,5.1459,.254,2.1973,0],proDT:327.6,
  proS:[4,25,10.5942,22,8.6017,0.1821,2.7407,0],proST:95.3,proZ:[4,25,10.5942,22,8.6017,0.1821,2.7407,0],proZT:95.3,proU:[3.4,21.9039,10.5942,17.0243,4.5736,0.1393,2.9371,0.2165],proUT:261.06,proV:[3.4,21.9039,10.5942,17.0243,4.5736,0.1393,2.9371,0.2165],proVT:261.06,proK:[3.8,24.4754,10.5942,17.8792,5.1954,0.1551,3.4128,0.1651],proKT:78.43,proL:[3.8,24.4754,10.5942,17.8792,5.1954,0.1551,3.4128,0.1651],proLT:78.43,
  pace:[[1.02,.97],[1.09,.85],[1.185,.75],[1.315,.65],[1.51,.55],[1.74,.47],[2.02,.4],[2.43,.33]]},
 {id:'fd',name:'RX-7',sub:'後輪駆動・よく曲がる',liv:5,col:[.88,.49,.010],bp:-.36,wx:.740,wz:1.2125,tire:[235,45,17],fl:.02,
  ph:{down:.0004,a:8.6,p:285,mu:1.05,k:.50,r:1.03,dg:.88},snd:[1.38,.50,.10,.22],bars:[.82,.92,.70],pro:[3.037,7.56,9.6259,7.8364,2.9791,0.191,2.6857,0.1448],proT:82.63,proN:[3.9279,14.7436,8.6314,15.9762,3.6682,0.08,3.9966,0.2526],proNT:420.72,proD:[3.8818,16.5518,8.0402,14.9911,4.3718,0.0844,4,0.1022],proDT:412.22,
  proS:[4,16.1772,9.6372,16.1178,8.7322,0.117,3.9962,0.4578],proST:123.42,proZ:[4,17.86,9.9924,16.8007,9,0.1052,4,0.4024],proZT:120.5,proU:[3.8,14.5526,9.6372,15.1481,3.2204,0.1022,2.6499,0.1546],proUT:330.71,proV:[3.6,15.9205,9.9924,16.1296,3.3185,0.1287,2.8738,0.2001],proVT:324.22,proK:[3.8,12.0365,9.6372,13.1805,3.4202,0.1649,2.6138,0.397],proKT:108.03,proL:[3.8,12.5511,9.9924,13.7135,4.843,0.1394,3.94,0.3],proLT:106.59},
 {id:'supra',name:'スープラ',sub:'後輪駆動・大馬力',liv:5,col:[.78,.115,.006],bp:-.36,wx:.755,wz:1.275,tire:[245,45,17],fl:.02,
  ph:{down:.0005,a:8.9,p:360,mu:1.03,k:.54,r:1.02,dg:.86,m:1.15},snd:[1.10,.50,.16,.12],bars:[.92,.84,.78],pro:[3.7164,7.28,10.4067,11.5452,7.4545,0.08,3.1078,0.3283],proT:80.88,proN:[3.7516,13.8133,8.5689,13.7904,3.7644,0.0804,3.8492,0.2506],proNT:418.63,proD:[3.6293,15.7226,9.3407,14.137,3.3956,0.0848,3.7422,0.0791],proDT:408.13,
  proS:[4,15.8142,9.3283,16.2109,8.8727,0.1331,3.9819,0.4126],proST:121.8,proZ:[4,17.4571,8.4738,16.4541,9,0.141,4,0.4554],proZT:118.87,proU:[3.8,13.9805,9.3283,15.7686,4.2827,0.0718,2.482,0],proUT:332.5,proV:[3.4,15.0394,8.4738,15.3381,4.8895,0.1372,3.5555,0.0757],proVT:326.96,proK:[3.8,11.764,9.3283,13.0379,5.4644,0.0784,3.1967,0.3357],proKT:107.46,proL:[3.8,11.9296,8.4738,14.411,6.3396,0.1149,4.3544,0.1923],proLT:106.34},
 {id:'gt3',name:'911 GT3 RS',sub:'後輪駆動・高グリップ',liv:5,col:[.105,.42,.012],bp:-.36,wx:.775,wz:1.2285,tire:[275,35,20],rw:1.18,fl:.02,
  ph:{down:.0015,a:9.8,p:352,mu:1.13,k:.42,r:1.04,dg:.95,sn:.92,m:1.12,vm:84},snd:[1.52,.52,.08,.30],bars:[.94,1,.40],pro:[3.0801,7.56,11.3642,7.6541,5.5706,0.1757,3.97,0.2111],proT:78.5,proN:[4,16.0571,8.774,16.7388,3.7772,0.08,4,0.2904],proNT:389.83,proD:[3.8717,18.0478,8.8925,16.9528,4.576,0.0812,4,0.136],proDT:382.72,
  proS:[4,17.6386,8.9706,16.9104,9,0.1516,4,0.4692],proST:114.38,proZ:[4,20.2769,8.5856,16.0276,8.9742,0.1437,4,0.5],proZT:111.83,proU:[3.2,15.6297,8.9706,15.2418,4.2095,0.1549,3.2764,0.104],proUT:314.75,proV:[3,17.7155,8.5856,15.0867,5.268,0.1256,4.8859,0.0448],proVT:305.27,proK:[3.8,11.991,8.9706,14.3045,8.2726,0.1488,4.4107,0.3],proKT:103.9,proL:[3.8,12.6316,8.5856,14.455,8.2575,0.1501,4.0652,0.268],proLT:102.64},
 {id:'f40',name:'F40',sub:'後輪駆動・じゃじゃ馬',liv:5,col:[.60,.010,.006],bp:-.36,wx:.790,wz:1.225,tire:[245,40,17],rw:1.28,fl:.02,
  ph:{down:.0007,a:9.2,p:400,mu:1.07,k:.58,r:1.0,dg:.84,sn:.95,vm:86},snd:[1.30,.54,.14,.26],bars:[.98,.90,.88],pro:[3.7418,7.28,10.1218,8.9587,6.6512,0.08,3.8145,0.1567],proT:80.5,proN:[3.4618,14.8072,8,14.6986,4.2359,0.08,3.2958,0.2791],proNT:409.27,proD:[3.6143,15.6007,8,16.0594,4.3876,0.0838,3.8749,0.0913],proDT:399.75,
  proS:[4,16.065,9.6236,16.5698,7.6774,0.1238,4,0.4627],proST:119.48,proZ:[4,17.9323,9.1461,16.6795,8.7329,0.1331,4,0.4988],proZT:116.8,proU:[3.8,14.104,9.6236,15.3352,3.3693,0.0942,2.8649,0.1504],proUT:330.57,proV:[3.8,15.5646,9.1461,15.2821,4.0931,0.1067,2.8125,0.1529],proVT:322.25,proK:[3.8,11.1488,9.6236,12.8386,3.1189,0.1079,2.504,0.2334],proKT:108.14,proL:[3.8,11.9326,9.1461,12.4648,3.954,0.1251,2.8465,0.4567],proLT:106.64},
 // every car has downforce in the measure of its real wings: extra grip per (m/s)^2 on warm tyres. 911 GT3 RS: 860 kg at 285 km/h, about as much again as two thirds of its weight
 // grand prix car: about 1000 hp and 800 kg. down: extra grip and braking from the air, growing with the square of the speed (at 290 km/h more than twice the grip at a standstill)
 {id:'f1',name:'F1マシン',sub:'1000馬力・速いほど路面に吸いつく',liv:5,col:[.80,.805,.80],bp:-.3,wx:.820,wz:1.75,tire:[305,43.1,18],rw:1.30,fl:.02,cam:.25,eye:[1.16,-.42,.62],lod:.055,trim:[[.62,.012,.010],[.85,.16,.01],[.56,.36,.06],[.010,.035,.30],[.012,.013,.016],[.70,.025,.20]],gp:['白','紺','黒','黄','緑','銀'],pitch:2.1,gears:[0,17,26,35,44,54,65,78,97],
  ph:{a:11.8,p:560,mu:1.2,k:.15,r:1.24,dg:.68,sn:.82,j:3,sl:.7,down:.0055,bk:4.6,vm:95},snd:[1,.50,.06,.36],bars:[1,1,.30],pro:[2.7054,11.703,18.921,6.6873,10.732,0.3187,5,0],proT:60.95,proN:[4,19.1325,11.365,25.78,7.7078,0.131,5,0.0499],proNT:310.3,proD:[3.8259,21.2892,10.3355,25.0426,12.3641,0.08,4.7215,0.052],proDT:306,
  proS:[4,21.8677,8.8162,31.7704,20,0.0833,5,0.6902],proST:91.4,proZ:[4,23.0104,10.1099,35.165,18.083,0.1201,5,0],proZT:89.9,proU:[3.4,15.3879,8.8162,22.8196,4.1086,0.2191,3.283,0.259],proUT:283.47,proV:[3.4,17.0466,10.1099,27.4545,4.1166,0.133,3,0.1731],proVT:274.37,proK:[3.8,11.5683,8.8162,22.8875,4.902,0.1454,2.7802,0.3286],proKT:94.03,proL:[3.8,12.0956,10.1099,24.8556,6.2183,0.1621,3.4481,0.271],proLT:92.85,
  pace:[[1.025,.97],[1.095,.85],[1.187,.75],[1.315,.65],[1.5,.55],[1.72,.47],[1.99,.4],[2.39,.33]]}];
// no-slip car: tightest curvature the wheel can ask for, from the steering lock at low speed and from grip at high speed
export const lockK=(u,max,p)=>Math.min(Math.tan(max)/2.55,p.zero/Math.max(u*u,1)+p.down);

export const tireR=K=>(K.tire[2]*25.4+2*K.tire[0]*K.tire[1]/100)/2000; // outer radius, m
// extra paints per car, in linear light; the first one is always the car's own
export const PAINTS={f1:[[.012,.022,.10],[.018,.019,.022],[.85,.49,.01],[.0,.20,.17],[.30,.31,.33]],evo:[[.34,.012,.012],[.012,.030,.16],[.018,.019,.022],[.70,.42,.01]],m5:[[.012,.022,.10],[.30,.31,.33],[.018,.019,.022],[.42,.010,.008]],gtr:[[.45,.46,.47],[.40,.010,.008],[.012,.04,.24],[.018,.019,.022],[.70,.16,.01]],
 fd:[[.42,.010,.008],[.78,.79,.79],[.012,.03,.18],[.018,.019,.022]],supra:[[.78,.79,.79],[.42,.010,.008],[.018,.019,.022],[.012,.04,.24]],gt3:[[.78,.79,.79],[.85,.49,.01],[.012,.05,.30],[.42,.010,.008],[.10,.105,.11]],f40:[[.88,.52,.01],[.018,.019,.022],[.78,.79,.79]]};
// identical corners become one vertex: about a quarter of the vertex work, same picture
function weld(T,g){const A=['position','normal','uv','aC','aM'].map(k=>[k,g.attributes[k].array,g.attributes[k].itemSize]),n=g.attributes.position.count,q=[1e4,120,2e3,2e3,2e3],H=new Map,to=new Uint32Array(n),keep=[];
 for(let i=0;i<n;i++){let h=0;A.forEach(([,a,s],j)=>{for(let c=0;c<s;c++)h=Math.imul(h^Math.round(a[i*s+c]*q[j]),0x9E3779B1)+j|0;h^=h>>>13});let l=H.get(h),f=-1;if(l)for(const k of l)if(A.every(([,a,s],j)=>{for(let c=0;c<s;c++)if(Math.abs(a[i*s+c]-a[k*s+c])>1.01/q[j])return false;return true})){f=k;break}if(f<0){f=i;keep.push(i);l?l.push(i):H.set(h,[i])}to[i]=f}
 {const N=A[1][1];for(let i=0;i<n;i++)if(!(Math.hypot(N[i*3],N[i*3+1],N[i*3+2])>.3))N[i*3]=N[i*3+2]=0,N[i*3+1]=1}const at=new Uint32Array(n);keep.forEach((i,k)=>at[i]=k);const o=new T.BufferGeometry;for(const[k,a,s]of A){const b=new Float32Array(keep.length*s);keep.forEach((i,m)=>{for(let c=0;c<s;c++)b[m*s+c]=a[i*s+c]});o.setAttribute(k,new T.BufferAttribute(b,s))}const ix=g.index.array,out=[];for(let i=0;i<ix.length;i+=3){const a=at[to[ix[i]]],b=at[to[ix[i+1]]],c=at[to[ix[i+2]]];if(a!==b&&b!==c&&a!==c)out.push(a,b,c)}o.setIndex(out);return o}
// far version: corners snapped together inside small cubes, keeping materials apart
function thin(T,g,d){const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.aC.array,M=g.attributes.aM.array,U=g.attributes.uv.array,n=P.length/3,H=new Map,to=new Uint32Array(n),S=[];
 for(let i=0;i<n;i++){const k=Math.round(P[i*3]/d)+','+Math.round(P[i*3+1]/d)+','+Math.round(P[i*3+2]/d)+','+M[i*4+3]+','+Math.round(C[i*3]*90)+','+Math.round(C[i*3+1]*90)+(Math.abs(N[i*3])>.7?'x':N[i*3+1]>.7?'y':'z');let s=H.get(k);if(s===undefined){s=S.length;H.set(k,s);S.push([0,0,0,0,0,0,0,i])}const q=S[s];for(let c=0;c<3;c++){q[c]+=P[i*3+c];q[3+c]+=N[i*3+c]}q[6]++;to[i]=s}
 const f=(k,s,fn)=>{const b=new Float32Array(S.length*s);S.forEach((q,m)=>{for(let c=0;c<s;c++)b[m*s+c]=fn(q,c)});return new T.BufferAttribute(b,s)},o=new T.BufferGeometry;o.setAttribute('position',f('p',3,(q,c)=>q[c]/q[6]));o.setAttribute('normal',f('n',3,(q,c)=>{const l=Math.hypot(q[3],q[4],q[5]);return l>.1*q[6]?q[3+c]/l:N[q[7]*3+c]}));o.setAttribute('uv',f('u',2,(q,c)=>U[q[7]*2+c]));o.setAttribute('aC',f('c',3,(q,c)=>C[q[7]*3+c]));o.setAttribute('aM',f('m',4,(q,c)=>M[q[7]*4+c]));
 const ix=g.index.array,out=[],seen=new Set;for(let i=0;i<ix.length;i+=3){const a=to[ix[i]],b=to[ix[i+1]],c=to[ix[i+2]];if(a===b||b===c||a===c)continue;const h=[a,b,c].sort((x,y)=>x-y).join();if(seen.has(h))continue;seen.add(h);out.push(a,b,c)}o.setIndex(out);return o}
function farWheel(T,K){const w=new GB,R=tireR(K),h=K.tire[0]/2000,r=K.tire[2]*.0127,ax=mat(0,0,0,0,0,-Math.PI/2);w.add(new T.CylinderGeometry(R,R,h*1.9,14),ax,[.018,.019,.021],.9);w.add(new T.CircleGeometry(r,12),mat(h*.97,0,0,0,Math.PI/2),[.14,.145,.15],.4,.4);return w.geo()}
export function buildCar(T,K){GB.T=T;const q=OWN[K.id](T,K,GB,mat,cellUV,tireR);q.body=weld(T,q.body);q.wheel=weld(T,q.wheel);q.low=thin(T,q.body,K.lod||.085);q.wlow=farWheel(T,K);return q}
// finer versions of a car: 1 for your own car on the road, 2 for the showroom. Cars without a finer body of their own keep their shape and only take the gloss
const FINE={evo:buildEvo,imp:buildImpreza,yaris:buildYaris};export const hasFine=K=>!!OWN[K.id];
function coated(K,b){const dull=(g,wheel)=>{const o=new T0.BufferGeometry;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const m=g.attributes.aM.array.slice(),c=g.attributes.aC.array;
  // brakes, mudflaps and wheels are not bodywork: no clear coat there
  for(let i=0,j=0;i<m.length;i+=4,j+=3)if(m[i+3]===7&&(wheel||Math.abs(c[j]-.55)<1e-3&&c[j+1]<.02)&&m[i]>.19)m[i]=.185;else if(wheel&&m[i+3]===9)m[i+3]=16;
  o.setAttribute('aM',new T0.BufferAttribute(m,4));return o},T0=GB.T;const body=dull(b.body);if(K.id!=='f1')noseTip(body);return{...b,body,wheel:dull(b.wheel,1),lamps:lampsOf(b.body)}}
// one sliver at the tip of the bonnet was wound inside out and showed as a black notch
function noseTip(g){const P=g.attributes.position,N=g.attributes.normal=g.attributes.normal.clone(),M=g.attributes.aM,I=g.index=g.index.clone(),A=I.array,hit=new Set;for(let i=0;i<A.length;i+=3){const v=[A[i],A[i+1],A[i+2]];if([1,7,9].includes(M.getW(v[0]))&&M.getX(v[0])>.19&&v.every(k=>N.getZ(k)<-.6&&P.getZ(k)>1.6&&P.getY(k)>.55&&Math.abs(P.getX(k))<.12)){A[i+1]=v[2];A[i+2]=v[1];v.forEach(k=>hit.add(k))}}for(const k of hit)N.setXYZ(k,-N.getX(k),-N.getY(k),-N.getZ(k));return hit.size}
// where the headlamps are, for the glare in the showroom: white lamp faces at the front, gathered into spots
function lampsOf(g){const P=g.attributes.position,C=g.attributes.aC,M=g.attributes.aM,I=g.index.array,S=[];for(let i=0;i<I.length;i+=3){const[a,b,c]=[I[i],I[i+1],I[i+2]];if(M.getW(a)!==3||C.getZ(a)<.7||P.getZ(a)<1)continue;const v=[a,b,c].map(k=>[P.getX(k),P.getY(k),P.getZ(k)]),p=[0,1,2].map(k=>(v[0][k]+v[1][k]+v[2][k])/3),u=[0,1,2].map(k=>v[1][k]-v[0][k]),w=[0,1,2].map(k=>v[2][k]-v[0][k]),A=Math.hypot(u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0])/2;let s=S.find(s=>Math.hypot(s[0]/s[3]-p[0],s[1]/s[3]-p[1])<.13);if(!s)S.push(s=[0,0,0,0]);for(let k=0;k<3;k++)s[k]+=p[k]*A;s[3]+=A}
 const m=Math.max(0,...S.map(s=>s[3]));return S.filter(s=>s[3]>m*.25).sort((a,b)=>b[3]-a[3]).slice(0,6).map(s=>[s[0]/s[3],s[1]/s[3],s[2]/s[3]+.06,Math.min(1,.55+.45*s[3]/m)])}
export function buildFine(T,K,hd,base){GB.T=T;if(!FINE[K.id])return coated(K,base||buildCar(T,K));const q=FINE[K.id](T,K,GB,mat,cellUV,tireR,hd);const L=q.lamps||[];q.lamps=[];for(let i=0;i<L.length;i+=4)q.lamps.push(L.slice(i,i+4));q.body=weld(T,q.body);q.wheel=weld(T,q.wheel);q.low=q.body;return q}
export function repaint(T,K,q,col){const base=K.paint||K.col,to=PAINTS[K.id][col-1],t0=K.trim?.[0],t1=K.trim?.[col],mk=g=>{const o=new T.BufferGeometry;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(g.index);const a=g.attributes.aC.array.slice();for(let i=0;i<a.length;i+=3)if(base.every((v,c)=>Math.abs(a[i+c]-v)<2e-4)){a[i]=to[0];a[i+1]=to[1];a[i+2]=to[2]}else if(t0&&t0.every((v,c)=>Math.abs(a[i+c]-v)<2e-4)){a[i]=t1[0];a[i+1]=t1[1];a[i+2]=t1[2]}o.setAttribute('aC',new T.BufferAttribute(a,3));return o};return{...q,body:mk(q.body),low:mk(q.low),src:t1?null:q,...(t1&&{art:()=>q.art(t1),dec:null})}}

export function buildTree(T,layers,seg){const p=[],n=[],a=[],ix=[],q=rng(7);
 const tr=layers>5?7:4;for(let i=0;i<=tr;i++){const t=i/tr*6.2832;for(const y of[0,1]){p.push(Math.cos(t)*(y?.03:.19),y*9,Math.sin(t)*(y?.03:.19));n.push(Math.cos(t),0,Math.sin(t));a.push(.9,0,1)}if(i<tr){const b=i*2;ix.push(b,b+1,b+2,b+2,b+1,b+3)}}
 for(let l=0;l<layers;l++){const f=l/(layers-1),y0=mix(.9,8.6,f**.92),R=mix(2.35,.42,f**.85),h=mix(2.3,1.55,f),rows=layers>5?3:2,o=l*1.7;let b=p.length/3;
  for(let r=0;r<=rows;r++)for(let i=0;i<=seg;i++){const t=r/rows,k=i%seg,an=i/seg*6.2832+o,j=(k%2?1:.70)*(1+.16*Math.sin(k*2.7+l*5)),rr=R*t*mix(1,j,t),y=y0+h*(1-t**.72)-t*t*R*.20*(k%2?1.25:.7);
   p.push(Math.cos(an)*rr,y,Math.sin(an)*rr);const fl=.30*(k%2?-1:1);const nx=Math.cos(an+fl)*.62,nz=Math.sin(an+fl)*.62,ny=.80;const m=Math.hypot(nx,ny,nz);n.push(nx/m,ny/m,nz/m);a.push(t,i/seg*4+l*.37,0)}
  for(let r=0;r<rows;r++)for(let i=0;i<seg;i++){const c=b+r*(seg+1)+i,d=c+seg+1;ix.push(c,c+1,d,d,c+1,d+1)}}
 const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('aT',new T.Float32BufferAttribute(a,3));g.setIndex(ix);return g}

export function arch(g,w,i,row,col,big,half){const T=GB.T,BK=[.03,.03,.035];const h=Math.atan2(w.tx[i],w.tz[i]),x=w.rx[i],z=w.rz[i],ww=half||(big?6.6:6.2),ht=big?5.6:4.7,y=w.rh[i];const M=mat(x,y,z,0,h,0),m=(...a)=>M.clone().multiply(mat(...a));
  for(const s of[-1,1]){g.add(new T.CylinderGeometry(.34,.42,ht+1,16),m(s*ww,ht/2-.4,0),col,.42,0,0,6);g.add(box(),m(s*ww,.5,0,0,0,0,1.3,1.1,1.3),[.86,.87,.9],.6,0,0,6)}
  g.add(new T.CylinderGeometry(.36,.36,ww*2,16),m(0,ht,0,0,0,Math.PI/2),col,.42,0,0,6);
  const bh=big?1.15:.85;g.add(box(),m(0,ht-.75,0,0,0,0,ww*1.72,bh,.07),BK,.6);for(const s of[0,1])g.add(new T.PlaneGeometry(ww*1.68,bh*.92),m(0,ht-.75,s?.045:-.045,0,s?0:Math.PI,0),[1,1,1],.6,0,0,5,cellUV(row))}
export function arrows(g,w,c,off){const T=GB.T,BK=[.03,.03,.035],WD=[.16,.085,.045];for(const o of c.g<3?[-14,-7,0,7,14]:[-8,0,8]){const i=w.at(c.mid+o),of=-c.dir*off(i),x=w.rx[i]-w.tz[i]*of,z=w.rz[i]+w.tx[i]*of,y=w.surf?w.surf(i,0,of):w.height(x,z),h=Math.atan2(-w.tx[w.at(i-14)],-w.tz[w.at(i-14)]);const M=mat(x,y,z,0,h,0),m=(...a)=>M.clone().multiply(mat(...a));
  g.add(box(),m(0,1.0,0,0,0,0,1.5,.95,.06),BK,.6,0,0,6);g.add(new T.PlaneGeometry(1.46,.91),m(0,1.0,.034),[1,1,1],.5,0,0,5,c.dir>0?cellUV(13,.5,.75,2):cellUV(13,.75,1,2));for(const s of[-.6,.6])g.add(box(),m(s,.1,-.03,0,0,0,.07,1.5,.07),WD,.9)}}
export function buildProps(T,w,gates){GB.T=T;const g=new GB,q=rng(99),OR=[.95,.20,.02],BK=[.03,.03,.035],WD=[.16,.085,.045];
 const pos=(i,off)=>{i=w.at(i);return[w.rx[i]-w.tz[i]*off,w.rz[i]+w.tx[i]*off]}; // off>0 = right of travel
 for(let i=6;i<w.L;i+=24)for(const s of[-1,1]){const[x,z]=pos(i,s*5.9),y=w.height(x,z),l=(q()-.5)*.16;g.add(new T.CylinderGeometry(.028,.028,1.5,6),mat(x,y+.65,z,l,0,l),OR,.5);g.add(new T.CylinderGeometry(.032,.032,.16,6),mat(x+l*.45,y+1.2,z+l*.45,l,0,l),s>0?[1,.03,.02]:[.9,.9,.9],.3,0,.5)}
 arch(g,w,0,0,[.80,.03,.02],1);gates.forEach((s,k)=>arch(g,w,s,k+1,OR));
 for(const c of w.notes){if(c.g>5)continue;arrows(g,w,c,()=>8.2)}
 // rocks
 for(let k=0;k<150;k++){const i=q()*w.L|0,o=(q()<.5?-1:1)*(8.8+q()*16),[x,z]=pos(i,o);if(w.sample(x,z)[1]<8.4||w.lakeM(x,z)>.05)continue;const r=.4+q()*q()*2.1,b=new T.IcosahedronGeometry(1,2),P=b.attributes.position;for(let v=0;v<P.count;v++){const a=P.getX(v),c=P.getY(v),d=P.getZ(v),f=1+noise(a*1.3+k,c*1.3+d*1.7)*.55+noise(a*3+k,c*3-d*3)*.18;P.setXYZ(v,a*f,c*f*.72,d*f)}b.computeVertexNormals();g.add(b,mat(x,w.height(x,z)+r*.1,z,0,q()*6,0,r,r,r*1.2),[.17,.165,.175],.9,0,0,6)}
 // cabins with lit windows
 for(const[i,o]of[[70,17],[96,-18],[640,19],[1385,-19],[1880,20],[1905,-21],[2480,18]]){const[x,z]=pos(i,o),y=w.height(x,z)-.2,h=Math.atan2(w.tx[w.at(i)],w.tz[w.at(i)])+.2;w.cabins=(w.cabins||[]);w.cabins.push([x,z]);const M=mat(x,y,z,0,h,0),m=(...a)=>M.clone().multiply(mat(...a));
  for(let r=0;r<9;r++){g.add(new T.CylinderGeometry(.17,.17,7.4,8),m(0,.2+r*.3,2.5,0,0,Math.PI/2),WD,.85);g.add(new T.CylinderGeometry(.17,.17,7.4,8),m(0,.2+r*.3,-2.5,0,0,Math.PI/2),WD,.85);g.add(new T.CylinderGeometry(.17,.17,5.6,8),m(3.4,.35+r*.3,0,Math.PI/2),WD,.85);g.add(new T.CylinderGeometry(.17,.17,5.6,8),m(-3.4,.35+r*.3,0,Math.PI/2),WD,.85)}
  for(const s of[-1,1]){g.add(box(),m(0,3.62,s*1.62,s*.62,0,0,8.4,.42,4.0),[.84,.89,.95],.9,0,0,6);g.add(box(),m(0,3.38,s*1.64,s*.62,0,0,8.3,.14,3.95),WD,.9);
   g.add(new T.CylinderGeometry(.01,2.5,1.75,3,1),m(s*3.4,3.45,0,0,0,0,.08,1,1),WD,.9);
   for(const u of[-1.7,1.7]){g.add(box(),m(u,1.7,s*2.62,0,0,0,1.05,.95,.12),[1,.52,.18],.4,0,2.6);g.add(box(),m(u,1.7,s*2.70,0,0,0,.06,.95,.06),WD,.8);g.add(box(),m(u,1.7,s*2.70,0,0,0,1.05,.06,.06),WD,.8)}g.add(box(),m(s*3.6,1.7,0,0,0,0,.12,.95,1.2),[1,.52,.18],.4,0,2.6)}
  g.add(box(),m(2,4.5,-.9,0,0,0,.7,1.8,.7),[.25,.22,.21],.9,0,0,6)}
 return g.geo()}
