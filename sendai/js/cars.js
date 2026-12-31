// 車のかたち(すべて架空の車種)と、まとめて描く仕組み
import {T,Geo,clamp,mix,ss,hex} from './util.js';
import * as M from './mats.js';
const BK=hex(0x101113),GL=hex(0x0c1216),CH=hex(0xb8bcbe),WH=[1,1,1],HL=hex(0xf2f4f0),TL=hex(0xa01210);
// L長さ W幅 H高さ wb軸距 r車輪 y0床 hood/belt 高さ、A..D: 前窓の下端・上端、後ろ窓の上端・下端(前端からの割合)
export const SP={
 kei:{name:'コブタ',L:3.4,W:1.48,H:1.62,wb:2.44,r:.29,hood:.92,belt:1.0,A:.17,B:.33,C:.93,D:.99,tw:.86,cols:[0xf2efe6,0x9fc4c8,0xe8b7b0,0xd8c98a,0x8a97a0,0x5b7f5a],pw:5.6,top:33,grip:1,mass:850,hp:85},
 sedan:{name:'セレネ',L:4.65,W:1.76,H:1.45,wb:2.72,r:.32,hood:.88,belt:.95,A:.26,B:.42,C:.72,D:.87,tw:.80,cols:[0xf4f4f2,0x15171a,0x9ba0a4,0x53585d,0x20365c,0x6e1a1e],pw:7.2,top:46,grip:1.08,mass:1400,hp:110},
 taxi:{name:'杜の都タクシー',L:4.6,W:1.75,H:1.5,wb:2.72,r:.32,hood:.92,belt:.98,A:.25,B:.4,C:.73,D:.86,tw:.82,cols:[0x1d4a35,0xf0c020,0x16181c],pw:6.8,top:43,grip:1.05,mass:1400,hp:110},
 van:{name:'ハコブネ',L:4.7,W:1.72,H:1.86,wb:2.85,r:.32,hood:1.02,belt:1.1,A:.12,B:.27,C:.95,D:.99,tw:.88,cols:[0xf2f2f0,0x17191c,0x7d8489,0x3a2d4a,0xb9b2a2],pw:6.2,top:41,grip:.95,mass:1650,hp:120},
 gt:{name:'ハヤテGT',L:4.42,W:1.84,H:1.27,wb:2.58,r:.34,hood:.80,belt:.86,A:.32,B:.48,C:.66,D:.90,tw:.74,cols:[0xc8161c,0x1f5fd0,0xf2c012,0xeeeeee,0x18191b,0xe06a10],pw:11.8,top:66,grip:1.32,mass:1350,hp:105,wing:1},
 boss:{name:'黒鉄グランデ',L:5.05,W:1.88,H:1.47,wb:3.0,r:.35,hood:.93,belt:1.0,A:.28,B:.42,C:.73,D:.87,tw:.79,cols:[0x0b0c0e],pw:9.2,top:56,grip:1.15,mass:1900,hp:190,chrome:1},
 ktruck:{name:'カルトラ',L:3.4,W:1.48,H:1.78,wb:1.9,r:.28,hood:1.0,belt:1.06,A:.03,B:.17,C:.37,D:.39,tw:.88,cols:[0xf2f2ee,0xdfe3e2,0x8fb0b5],pw:5.2,top:31,grip:.95,mass:800,hp:85,bed:1},
 truck:{name:'ダイチ4t',L:7.6,W:2.25,H:2.5,wb:4.3,r:.42,hood:1.35,belt:1.45,A:.02,B:.07,C:.19,D:.2,tw:.92,cols:[0xf0f0ee,0x2a5a9a,0x2d7a50],pw:4.6,top:30,grip:.85,mass:5200,hp:260,box:1},
 bus:{name:'市営バス',L:10.4,W:2.45,H:3.0,wb:5.3,r:.48,hood:1.15,belt:1.2,A:.005,B:.02,C:.985,D:.995,tw:.96,cols:[0xece6d2,0xf0f0ee],pw:4.0,top:27,grip:.8,mass:9000,hp:380,bus:1},
 police:{name:'パトカー',L:4.8,W:1.8,H:1.47,wb:2.8,r:.33,hood:.9,belt:.97,A:.27,B:.42,C:.72,D:.87,tw:.80,cols:[0xf4f4f2],pw:9.6,top:57,grip:1.22,mass:1600,hp:140,pol:1},
 riot:{name:'機動隊車両',L:6.4,W:2.2,H:2.7,wb:3.7,r:.45,hood:1.3,belt:1.45,A:.05,B:.13,C:.98,D:.99,tw:.92,cols:[0x3b4c68],pw:6.6,top:42,grip:.95,mass:5000,hp:420,pol:2},
 amb:{name:'救急車',L:5.6,W:1.9,H:2.4,wb:3.2,r:.36,hood:1.15,belt:1.25,A:.08,B:.2,C:.98,D:.99,tw:.92,cols:[0xf6f6f4],pw:7,top:44,grip:.95,mass:2600,hp:160,amb:1},
 moped:{name:'ポチ50',L:1.75,W:.62,H:1.05,wb:1.2,r:.24,cols:[0xd8433a,0xf0ede2,0x3b7a8a,0xe0b43a],pw:5.4,top:22,grip:1,mass:140,hp:40,bike:1},
 moto:{name:'カゲロウ750',L:2.15,W:.66,H:1.1,wb:1.45,r:.31,cols:[0x1c4fb8,0xb81c22,0x16181a,0x2b7a3f],pw:13,top:62,grip:1.15,mass:220,hp:55,bike:2}};
for(const k in SP){SP[k].id=k;SP[k].y0=SP[k].r*.72}
function wheel(r,w,g,x,y,z){const E={kd:1},n=16;const tyre=hex(0x141416),rim=hex(0xa9adb0);for(const s of[-1,1]){}
 g.rod([x-w/2,y,z],[x+w/2,y,z],r,r,n,tyre,E);for(const s of[-1,1]){const X=x+s*w/2,f=[];const c=(rr,xx,cc)=>{const a=[];for(let i=0;i<=n;i++){const t=i/n*6.2832;a.push(g.v(xx,y+Math.cos(t)*rr,z+Math.sin(t)*rr,s,0,0,cc,E))}return a};const A=c(r,X,tyre),B=c(r*.68,X+s*.004,tyre),C=c(r*.66,X-s*.01,rim),D=c(r*.2,X-s*.035,rim),o=g.v(X-s*.02,y,z,s,0,0,CH,E);for(let i=0;i<n;i++){const q=(P,Q)=>s>0?g.q(P[i],P[i+1],Q[i+1],Q[i]):g.q(P[i],Q[i],Q[i+1],P[i+1]);q(A,B);q(C,D);s>0?g.t(D[i],D[i+1],o):g.t(D[i],o,D[i+1])}
  for(let k=0;k<5;k++){const a=k/5*6.283;g.quad(...[[.24,-.22],[.62,-.2],[.62,.2],[.24,.22]].map(([rr,d])=>[X-s*.012,y+Math.cos(a+d)*rr*r,z+Math.sin(a+d)*rr*r]),hex(0x1b1c1e),E)}}}
function carGeo(s){const g=new Geo({kd:1}),P={kd:0},E={kd:1},Gk={kd:2},{L,W,H,wb,r,y0,hood,belt}=s,hw=W/2,zf=L/2,ra=r*1.17,za=wb/2+(s.bus?-.4:.05),zb=za-wb;const Z=k=>zf-k*L;
 // 車体の下半分: 前後に並べた断面をつなぐ。車輪のまわりは丸くくり抜く
 const st=new Set([0,.012,.04,.09,.5,.91,.965,.99,1]);for(const w of[za,zb])for(let i=0;i<=10;i++)st.add((zf-(w+Math.cos(i/10*Math.PI)*ra))/L);for(let i=1;i<9;i++)st.add(i/9);const ks=[...st].filter(k=>k>=0&&k<=1).sort((a,b)=>a-b);
 const top=k=>{const f=ss(0,.10,k),b=ss(0,.05,1-k),fl=s.bus||s.box||s.bed||L<3.6&&s.H>1.5?.88:.72;const h=k<s.A?mix(hood-.02,belt,ss(0,1,k/s.A)):k>s.D?belt+(s.id==='gt'?.03:.0):belt;return h*mix(fl,1,f)*mix(.86,1,b)},wd=k=>hw*(1-(s.bus||s.box?.05:.17)*(1-ss(0,.07,k))**2-(s.bus?.03:.10)*(1-ss(0,.06,1-k))**2);
 let pv=null;for(const k of ks){const z=Z(k),w=wd(k),t=top(k);let y=y0;for(const c of[za,zb]){const d=Math.abs(z-c);if(d<ra-1e-4)y=Math.max(y,r+Math.sqrt(ra*ra-d*d))}const yl=Math.min(y,t-.12),R=[[w*.93,yl],[w,Math.min(yl+.07,t-.1)],[w*1.005,mix(yl,t,.5)],[w*.985,t-.09],[w*.93,t-.015],[w*.6,t+.02],[0,t+.03]];const row=[...R.map(q=>[q[0],q[1],z]),...R.slice(0,-1).reverse().map(q=>[-q[0],q[1],z])];
  if(pv)for(let i=0;i<row.length-1;i++){const u=[row[i],row[i+1],pv[i+1],pv[i]];// なめらかな法線
    const nm=(a,j)=>{const p=a[Math.max(0,j-1)],q=a[Math.min(a.length-1,j+1)];let n=[q[1]-p[1],p[0]-q[0],0];const l=Math.hypot(...n)||1;n=n.map(v=>v/l);const zz=a[0][2],e=ss(.10*L,0,zf-zz)*.75-ss(.06*L,0,zz+zf)*.75;n[2]=e;const m=Math.hypot(...n);return n.map(v=>v/m)};const id=[[row,i],[row,i+1],[pv,i+1],[pv,i]].map(([a,j])=>g.v(...a[j],...nm(a,j),WH,P));g.q(id[0],id[1],id[2],id[3])}
  else g.quad([-w*.93,yl,z],[w*.93,yl,z],[w*.93,t,z],[-w*.93,t,z],WH,P);pv=row;if(k===1)g.quad([w*.93,yl,z],[-w*.93,yl,z],[-w*.93,t,z],[w*.93,t,z],WH,P)}
 g.box(0,(y0+.55)/2+.08,0,W*.8,.5,L*.93,BK,E);
 // 屋根まわり
 const cz=[Z(s.A),Z(s.B),Z(s.C),Z(s.D)],bw=hw*.93,tw=hw*s.tw,yb=belt-.01,yr=H-.02,ym=H;
 const a=[[bw,yb,cz[0]],[tw,yr,cz[1]],[tw,yr,cz[2]],[bw,yb,cz[3]]],m=a.map(p=>[-p[0],p[1],p[2]]);const mid=[(cz[1]*2+cz[2])/3,(cz[1]+cz[2]*2)/3];
 g.quad(m[0],a[0],a[1],m[1],WH,P);g.quad(a[3],m[3],m[2],a[2],WH,P);g.quad(a[0],a[3],a[2],a[1],WH,P);g.quad(m[3],m[0],m[1],m[2],WH,P);
 {const rs=[cz[1],mid[0],mid[1],cz[2]],h=[yr,ym+.03,ym+.03,yr];for(let i=0;i<3;i++)for(const[x0,x1,d0,d1]of[[-tw,-tw*.6,0,.03],[-tw*.6,tw*.6,.03,.03],[tw*.6,tw,.03,0]])g.quad([x0,h[i]+d0-.0,rs[i]],[x1,h[i]+d1,rs[i]],[x1,h[i+1]+d1,rs[i+1]],[x0,h[i+1]+d0,rs[i+1]],WH,P)}
 const pane=(A,B,C,D,ins,n)=>{const c=[0,1,2].map(i=>(A[i]+B[i]+C[i]+D[i])/4),f=p=>p.map((v,i)=>mix(v,c[i],ins)+n[i]*.012);g.quad(f(A),f(B),f(C),f(D),GL,Gk)};
 pane(m[0],a[0],a[1],m[1],.07,[0,.6,.8]);pane(a[3],m[3],m[2],a[2],.10,[0,.6,-.8]);const side=(p,sg)=>{const n=s.bus?6:s.L>5.2||s.id==='van'?3:s.C-s.B<.22&&!s.wing?1:2,l=(q,w,t)=>q.map((v,i)=>mix(v,w[i],t));for(let i=0;i<n;i++){const A=l(p[0],p[3],i/n),B=l(p[0],p[3],(i+1)/n),C=l(p[1],p[2],(i+1)/n),D=l(p[1],p[2],i/n);sg>0?pane(A,B,C,D,.085,[1,.2,0]):pane(B,A,D,C,.085,[-1,.2,0]);if((s.amb||s.pol===2)&&i>0)continue}};side(a,1);side(m,-1);
 // 灯火、グリル、ナンバー、ミラー
 const f=k=>Z(k),nz=zf+.012,wl=wd(0)*.93,hy=top(.03)-.13;const lh=s.wing?.10:.15;for(const x of[-1,1]){g.box(x*wl*.74,hy-.02,f(.012),wl*.42,lh,.07,HL,{kd:3});g.box(x*wd(1)*.76,top(.97)-.17,-zf+.0,wd(1)*.36,s.bus||s.box?.22:.13,.05,TL,{kd:4});g.box(x*wl*.74,y0+.2,zf-.02,.16,.07,.05,hex(0xd89a30),{kd:6});if(!s.bike){const mzz=Z(s.A+(s.B-s.A)*.35);g.box(x*(hw+.09),belt+.09,mzz,.18,.13,.09,s.pol||s.id==='taxi'?BK:WH,s.pol?E:P)}}
 g.box(0,hy-.05,nz-.03,wl*.85,s.chrome?.24:.13,.05,s.chrome?CH:BK,E);if(s.chrome)for(let i=-4;i<=4;i++)g.box(i*wl*.09,hy-.05,nz,.03,.2,.02,BK,E);g.box(0,y0+.13,nz-.04,wl*1.5,.16,.06,BK,E);g.box(0,y0+.13,-nz+.04,wd(1)*1.5,.16,.06,BK,E);
 const pl=s.id==='taxi'||s.box||s.bus?hex(0x1e6b3c):s.id==='kei'||s.bed?hex(0xe8c22c):hex(0xf2f2ee),pt=s.id==='taxi'||s.box||s.bus?WH:hex(0x1e5a34);for(const q of[1,-1]){const z=q*(zf+.02),y=q>0?y0+.24:top(.97)-.33;g.box(0,y,z,.34,.17,.02,pl,E);g.box(.03,y-.025,z+q*.012,.2,.07,.01,pt,E);g.box(0,y+.05,z+q*.012,.14,.03,.01,pt,E)}
 // ドアの線と取っ手
 for(const x of[-1,1]){for(const k of s.bus?[.12,.55]:[s.A+.02,(s.A+s.D)/2,s.D-.05])g.box(x*(wd(k)*1.004),mix(y0+.18,belt,.5),Z(k),.012,belt-y0-.3,.012,BK,E);for(const k of[(s.A+s.D)/2-.04,s.D-.10])if(!s.bus&&!s.box&&!s.bed)g.box(x*(wd(k)*1.01),belt-.14,Z(k),.025,.03,.13,s.chrome?CH:BK,E);g.box(x*wd(.5)*.99,y0+.05,0,.04,.09,wb-ra*2,BK,E)}
 if(s.wing){for(const x of[-.6,.6])g.box(x,belt+.14,-zf+.28,.05,.24,.14,BK,E);g.box(0,belt+.27,-zf+.26,W*.86,.035,.3,WH,P);g.box(0,hood+.05,Z(.17),.5,.05,.5,BK,E);for(const x of[-.5,.5])g.rod([x,y0+.12,-zf+.1],[x,y0+.12,-zf-.06],.06,.06,8,CH,E,1)}
 if(s.id==='taxi'){g.box(0,H+.12,Z(s.B)-.35,.42,.16,.2,[1,.9,.55],{kd:6});g.box(hw*.93,.72,0,.02,.12,L*.72,hex(0xf0c020),E);g.box(-hw*.93,.72,0,.02,.12,L*.72,hex(0xf0c020),E)}
 if(s.pol===1){for(const x of[-1,1])g.box(x*(hw*.985+.006),mix(y0,belt,.42),-.05,.02,(belt-y0)*.62,L*.70,hex(0x111214),E);g.box(0,.60,-zf-.0,W*.8,.3,.02,hex(0x111214),E);g.box(0,H+.1,Z(s.B)-.5,1.15,.12,.26,hex(0xb01010),{kd:5});g.box(0,H+.03,Z(s.B)-.5,.8,.06,.2,BK,E)}
 if(s.pol===2){for(const x of[-.75,.75])g.box(x,H+.12,Z(.12),.4,.16,.24,hex(0xb01010),{kd:5});for(const x of[-1,1])g.box(x*hw,1.75,-.5,.05,.5,L*.7,hex(0x8b949e),E);g.box(0,.75,zf+.12,W*.95,.5,.12,BK,E)}
 if(s.amb){g.box(0,H+.1,Z(.16),1.3,.16,.3,hex(0xb01010),{kd:5});g.box(0,H+.08,-zf+.2,1.2,.13,.2,hex(0xb01010),{kd:5});for(const x of[-1,1]){g.box(x*hw,1.05,0,.02,.16,L*.93,hex(0xc2181c),E);g.box(x*hw*.95,1.75,-1.1,.06,.75,L*.5,WH,P)}}
 if(s.bus)for(const x of[-1,1]){g.box(x*(hw*.99),.72,0,.03,.3,L*.96,hex(0x2f7d55),E);g.box(x*(hw*.99),1.08,0,.03,.07,L*.96,hex(0xe0a52a),E)}if(s.bus)g.box(0,H-.28,zf-.10,1.5,.3,.06,[1,.75,.3],{kd:6});
 if(s.bed){const z0=Z(.42),z1=-zf+.04,l=z0-z1,c=(z0+z1)/2;g.box(0,.72,c,W*.93,.06,l,hex(0x8c9290),E);for(const x of[-1,1])g.box(x*hw*.96,.86,c,.04,.3,l,WH,P);g.box(0,.86,z1,W*.93,.3,.04,WH,P);g.box(0,.98,z0,W*.93,.55,.04,WH,P)}
 if(s.box){const z0=Z(.225),z1=-zf+.05,l=z0-z1,c=(z0+z1)/2;g.box(0,2.05,c,W*1.04,2.35,l,hex(0xe6e7e4),E);for(const x of[-1,1]){g.box(x*W*.523,1.6,c,.02,.3,l*.98,WH,P)}for(const x of[-.02,.02])g.box(x*3,2.05,z1-.01,.02,2.2,.02,BK,E);g.box(0,.8,c,W*.6,.16,l,BK,E)}
 return g.make()}
function bikeGeo(s){const g=new Geo({kd:1}),P={kd:0},E={kd:1},b=s.bike===2,r=s.r,za=s.wb/2,D=hex(0x2a2c2f);
 g.rod([0,r,za],[0,.92,za-.28],.045,.04,8,CH,E);g.rod([-.3,.98,za-.3],[.3,.98,za-.3],.025,.025,6,D,E);g.ball(0,.86,za-.08,.12,.12,.12,hex(0xeeeeee),{kd:3});
 if(b){g.ball(0,.80,.18,.19,.17,.36,WH,P,12,8);g.box(0,.46,.02,.34,.36,.5,D,E);g.rod([.2,.34,.1],[.22,.4,-.85],.05,.065,8,CH,E,1);g.box(0,.78,-.38,.27,.1,.62,BK,E);g.ball(0,.82,-.72,.13,.1,.26,WH,P);g.ball(0,.82,.62,.17,.2,.2,WH,P);g.rod([0,r,-s.wb/2],[0,.45,-.05],.05,.06,6,D,E)}
 else{g.box(0,.32,.08,.3,.1,.5,D,E);g.box(0,.6,.42,.34,.6,.08,WH,P);g.ball(0,.52,-.38,.19,.22,.42,WH,P,12,8);g.box(0,.76,-.32,.25,.1,.56,hex(0x3a2a22),E);g.box(0,.9,-.72,.32,.28,.3,hex(0xd8d8d2),E)}
 g.box(0,b?.78:.62,-(b?.98:.84),.16,.08,.05,TL,{kd:4});return g.make()}
export const types={};export const carGroup=new T.Group;const CAP=26;let WM,WC;
export function initCars(){for(const k in SP){const s=SP[k],g=s.bike?bikeGeo(s):carGeo(s),n=s.id==='sedan'||s.id==='kei'||s.id==='van'?CAP:14;const st=new T.InstancedBufferAttribute(new Float32Array(n*4),4);st.setUsage(T.DynamicDrawUsage);g.setAttribute('st',st);const m=new T.InstancedMesh(g,M.car,n);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);types[k]={s,m,st,n:0,cap:n};carGroup.add(m)}
 const w=new Geo({kd:1});wheel(1,.62,w,0,0,0);const g=w.make();const st=new T.InstancedBufferAttribute(new Float32Array(300*4),4);g.setAttribute('st',st);WM=new T.InstancedMesh(g,M.car,300);WM.instanceColor=new T.InstancedBufferAttribute(new Float32Array(900).fill(1),3);WM.frustumCulled=false;WM.castShadow=true;carGroup.add(WM)}
const m4=new T.Matrix4,q=new T.Quaternion,e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3,sc=new T.Vector3(1,1,1),mw=new T.Matrix4,qw=new T.Quaternion,ew=new T.Euler(0,0,0,'YXZ'),col=new T.Color;
export function drawCars(list,night,cx,cz){for(const k in types)types[k].n=0;let w=0;for(const v of list){const t=types[v.type],s=t.s;if(t.n>=t.cap||Math.abs(v.x-cx)>420||Math.abs(v.z-cz)>420)continue;const i=t.n++;e.set(v.pitch,v.yaw,v.roll);q.setFromEuler(e);p.set(v.x,v.y+(v.bob||0),v.z);m4.compose(p,q,sc);t.m.setMatrixAt(i,m4);col.setRGB(...(v.dead?[.02,.018,.016]:v.rgb));t.m.setColorAt(i,col);const on=!v.dead&&(night>.25||v.siren)&&(v.driver||v.lightsOn)?1:0;t.st.setXYZW(i,on,v.brakeOn&&!v.dead?1:0,v.siren&&!v.dead?1:0,v.dead?1:clamp(1-v.hp/s.hp));
  if(w<294){const L=s.bike?[[0,1],[0,-1]]:[[1,1],[-1,1],[1,-1],[-1,-1]];const za=s.wb/2+(s.bus?-.4:.05),zb=za-s.wb;for(const[x,z]of L){const fr=z>0;ew.set(v.spin||0,fr?v.steer||0:0,0);qw.setFromEuler(ew);const ww=s.bike?.11:s.r*.62;p.set(x*(s.W/2-ww*.55),s.r+(v.susp||0),s.bike?z*s.wb/2:fr?za:zb);mw.compose(p,qw,sc.set(ww/.62,s.r,s.r));sc.set(1,1,1);mw.premultiply(m4);WM.setMatrixAt(w++,mw)}}}
 for(const k in types){const t=types[k];t.m.count=t.n;t.m.visible=t.n>0;if(t.n){t.m.instanceMatrix.needsUpdate=true;t.m.instanceColor.needsUpdate=true;t.st.needsUpdate=true}}WM.count=w;WM.instanceMatrix.needsUpdate=true}
