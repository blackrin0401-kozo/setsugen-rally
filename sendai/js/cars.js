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
// 点を通るなめらかな曲線(行き過ぎない3次補間)
function pchip(P){const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/(P[i+1][0]-P[i][0]));for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));return x=>{let i=0;while(i<n-2&&x>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=clamp((x-P[i][0])/h),a=t*t,b=a*t;return(2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]}}
const TY=hex(0x0b0b0c),RIM=hex(0xb9bdc1),DK=hex(0x17181a);
// 車輪: 丸みのあるタイヤ、奥まったホイールとスポーク
function wheel(r,w,g,x,y,z){const n=30,ring=(rows,c,ex)=>{const s=g.count,R=rows.length;rows.forEach(([X,Q],j)=>{const a=rows[Math.max(0,j-1)],b=rows[Math.min(R-1,j+1)];let nx=-(b[1]-a[1]),nr=b[0]-a[0];const l=Math.hypot(nx,nr)||1;nx/=l;nr/=l;for(let i=0;i<=n;i++){const t=i/n*6.28319;g.v(x+X,y+Math.cos(t)*Q*r,z+Math.sin(t)*Q*r,nx,Math.cos(t)*nr,Math.sin(t)*nr,c,ex)}});for(let j=0;j<R-1;j++)for(let i=0;i<n;i++){const a=s+j*(n+1)+i,b=a+n+1;g.q(a,a+1,b+1,b)}};
 const h=w/2;ring([[-h*.9,.66],[-h,.74],[-h*.98,.86],[-h*.84,.965],[-h*.6,1],[h*.6,1],[h*.84,.965],[h*.98,.86],[h,.74],[h*.9,.66]],TY,{kd:8});
 for(const s of[-1,1]){const F=q=>s>0?q:q.map(([a,b])=>[-a,b]).reverse();ring(F([[h*.90,.67],[h*.86,.64],[h*.80,.615]]),RIM,{kd:7});ring(F([[h*.80,.615],[h*.2,.60]]),DK,{kd:1});ring(F([[h*.2,.60],[h*.2,.01]]),DK,{kd:8});ring(F([[h*.30,.42],[h*.30,.16]]),hex(0x77797c),{kd:7});ring(F([[h*.62,.15],[h*.72,.12],[h*.74,.01]]),RIM,{kd:7});
  for(let k=0;k<5;k++)for(const o of[-.17,.17]){const a=k/5*6.28319+o,p=(R,d,X)=>[x+s*X,y+(Math.cos(a)*R-Math.sin(a)*d)*r,z+(Math.sin(a)*R+Math.cos(a)*d)*r],A=p(.10,-.05,h*.66),B=p(.10,.05,h*.66),C=p(.625,.038,h*.80),D=p(.625,-.038,h*.80),e=[A,B,C,D].map(q=>[q[0]-s*h*.22,q[1],q[2]]);const Q=(...v)=>g.quad(...(s>0?v.reverse():v),RIM,{kd:7});Q(A,B,C,D);Q(B,e[1],e[2],C);Q(e[0],A,D,e[3])}}}
function carGeo(s){const g=new Geo({kd:1}),E={kd:1},{L,W,H,wb,r,y0,hood,belt}=s,hw=W/2,zf=L/2,ra=r*1.16,za=wb/2+(s.bus?-.4:.05),zb=za-wb,Z=k=>zf-k*L,big=s.bus||s.box||s.pol===2,boxy=big||s.bed||s.amb||s.id==='van'||s.id==='kei';const{A,B,C,D}=s,aft=s.bed?.70:s.box?.92:null,hA=mix(hood,belt,.4)+.02;
 const nose=boxy?[[0,hood-.10],[.012,hood-.04],...(A>.024?[[Math.min(.05,A*.7),hood-.01]]:[])]:[[0,hood-.20],[.012,hood-.135],[.04,hood-.085],[.10,hood-.045]];
 const P=[...nose.filter(p=>p[0]<A-.004),[A,hA],[A+(B-A)*.12,hA+(H-hA)*.13],[A+(B-A)*.6,hA+(H-hA)*.66],[B-(B-A)*.04,H-.045],[B+(C-B)*.18,H-.008],[B+(C-B)*.42,H],[C-(C-B)*.16,H-.012]];
 if(aft)P.push([C,H-.03],[D,aft],[1,aft]);else P.push([C,H-.04],[mix(C,D,.45),mix(H-.04,belt+.04,.44)],[D,belt+.045]);if(!aft&&D<.96)P.push([mix(D,1,.35),belt+.035],[.985,belt+.022+(s.wing?.03:0)],[1,belt-.035]);else if(!aft)P.push([1,belt+.01]);
 const yc=pchip(P),rf=big?.05:.17,rr=big?.03:.12,wd=k=>hw*(1-rf*(1-ss(0,boxy?.05:.12,k))**2-rr*(1-ss(0,boxy?.04:.10,1-k))**2),bl=k=>Math.min(k>D&&aft?aft-.05:belt+(s.wing?.05*ss(.45,.9,k):.015*k),yc(k)-.055);
 const X=(k,t,y,z)=>{const w=wd(k);let q=1-.075*(1-ss(0,.22,t))**1.5-.035*ss(.70,1,t)**1.6-(big?0:.018)*Math.exp(-(((t-.42)/.14)**2))+(big?0:.006)*Math.exp(-(((t-.76)/.05)**2));let x=w*q;for(const c of[za,zb]){const d=Math.hypot(z-c,y-r);x+=(big?.0:.026)*Math.exp(-(((d-ra)/.06)**2))}return x};
 // 断面の区切り: 下まわり(FR) → 窓(GF) → 屋根の角 → 屋根(CR)
 const FR=[0,.05,.12,.22,.36,.5,.62,.72,.80,.88,.95,1],GF=[.05,.09,.35,.65,.93,1],FL=[.35,.7,1],CR=[.955,.75,.5,.25,0],NL=FR.length,NG=NL+GF.length,NF=NG+FL.length,NU=NF+CR.length;
 const sec=k=>{const z=Z(k),b=bl(k),yy=yc(k),o=[];let lo=y0;for(const c of[za,zb]){const d=Math.abs(z-c);if(d<ra-1e-4)lo=Math.max(lo,r+Math.sqrt(ra*ra-d*d))}lo=Math.min(lo,b-.06);
  for(const f of FR){const y=Math.max(lo,y0+f*(b-y0)),t=(y-y0)/(b-y0);o.push([X(k,t,y,z),y,z])}const cr=big?.035:.05,hs=Math.max(0,yy-cr-b),x0=o[NL-1][0],full=H-cr-belt,rc=Math.min(big?.07:.095,hs*.6),tx=y=>{const q=clamp((y-b)/full);return x0-(x0-hw*s.tw)*(q*.8+q*q*.2)},ye=b+hs-rc;for(const f of GF){const y=b+(ye-b)*f;o.push([tx(y),y,z])}const xe=tx(ye),rx=.06+rc*.8;for(const f of FL){const a=f*Math.PI/2;o.push([xe-rx*(1-Math.cos(a)),ye+rc*Math.sin(a),z])}const xc=xe-rx;for(const f of CR)o.push([xc*f,b+hs+cr*(1-f*f),z]);return o};
 // 前後の刻み。窓柱やドアのすき間に合わせる
 const npil=s.bus?6:s.pol===2||s.amb?3:s.id==='van'?3:s.wing?1:2,sg0=A+(B-A)*.42,sg1=aft?C-.005:boxy?C-.02:C+(D-C)*(s.wing?.35:.5),pil=[];for(let i=1;i<npil;i++){const k=mix(mix(A,B,.8),sg1,i/npil+(npil===2?.03:0)),w=.028/L;pil.push([k-w,k+w])}
 const gw=.0045/L,gaps=(s.bus?[.10,.16,.52,.60]:aft?[A+.03,D-.02]:s.wing?[A+.03,C-.02]:boxy?[A+.05,mix(A,D,.42),mix(A,D,.74)]:[A+.04,pil[0]?.[0]+.028/L,D-.06]).map(k=>[k-gw,k+gw]),cut=[[A-.012-gw,A-.012+gw],...(!aft&&D<.96?[[D+.012-gw,D+.012+gw]]:[])];
 const ws=[A+(B-A)*.06,B-(B-A)*.10],rw=aft?null:[C+(D-C)*.10,D-(D-C)*.12],hk=boxy?.03:.085,tk=boxy?.985:.955;
 const st=new Set([0,1,hk,tk,sg0,sg1,...ws,...(rw||[]),...pil.flat(),...gaps.flat(),...cut.flat()]);const fix=[...st];for(let i=1;i<56;i++)st.add(i/56);for(let i=1;i<9;i++){const q=(1-Math.cos(i/9*Math.PI/2))*.07;st.add(q);st.add(1-q)}for(const w of[za,zb])for(let i=0;i<=16;i++)st.add((zf-(w+Math.cos(i/16*Math.PI)*ra))/L);for(let i=1;i<6;i++){st.add(mix(A,B,i/6));if(!aft)st.add(mix(C,D,i/6))}
 const ks=[...st].filter(k=>k>=0&&k<=1).sort((a,b)=>a-b).filter((k,i,a)=>fix.includes(k)||!fix.some(f=>Math.abs(f-k)<.0022)&&(i===0||k-a[i-1]>.0008));
 const G=ks.map(sec),nK=ks.length,Nn=G.map(q=>q.map(()=>[0,0,0]));const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 for(let i=0;i<nK-1;i++)for(let j=0;j<NU-1;j++){const n=crs(sub(G[i+1][j],G[i][j+1]),sub(G[i][j],G[i+1][j+1])).map(v=>-v);for(const[a,b]of[[i,j],[i+1,j],[i,j+1],[i+1,j+1]])for(let c=0;c<3;c++)Nn[a][b][c]+=n[c]}
 for(let i=0;i<nK;i++)for(let j=0;j<NU;j++){const n=Nn[i][j];if(j===NU-1)n[0]=0;const l=Math.hypot(...n);if(l<1e-9){Nn[i][j]=j?Nn[i][j-1]:[1,0,0]}else Nn[i][j]=n.map(v=>v/l)}
 const PT=[WH,{kd:0}],KK=[BK,E],GG=[[belt/3.2,H/3.2,hw*s.tw/1.6],{kd:2}],RB=[hex(0x08090a),{kd:8}],hd=[HL,{kd:3}],tl=[TL,{kd:4}],fx=c=>[c,{kd:10}];
 const livery=(t,k)=>s.pol===1?(t<.72?fx(hex(0x0a0b0d)):PT):s.id==='taxi'?(t>.5&&t<.62?fx(hex(0xf0c020)):PT):s.amb?(t>.5&&t<.72?fx(hex(0xc2181c)):PT):s.bus?(t<.36?fx(hex(0x1f6d48)):t<.5?fx(hex(0xe0a52a)):PT):PT;const inn=(k,q)=>q.some(([a,b])=>k>a&&k<b);
 const reg=(k,j)=>{if(j<NL-1){const t=(FR[j]+FR[j+1])/2;if(t<.05)return KK;if(inn(k,gaps)&&t>.1)return RB;if(k<hk&&t>.62&&t<.88)return hd;if(k>tk&&t>.5&&t<.88)return tl;return livery(t,k)}
  if(j<NG-1){if(k>sg0&&k<sg1&&j>=NL-1&&(s.amb||s.id==='riot'?k<.5:1)){const f=j-NL;if(inn(k,pil)||f<1||f>=GF.length-2)return RB;return GG}return PT}
  if(j<NF-1||j===NF-1)return j===NF-1&&(k>ws[0]&&k<ws[1]||rw&&k>rw[0]&&k<rw[1])?RB:inn(k,cut)&&k<A?RB:PT;
  if(k>ws[0]&&k<ws[1]||rw&&k>rw[0]&&k<rw[1])return GG;if(inn(k,cut)||k>A-.012&&k<ws[0])return RB;return PT};
 for(const sd of[1,-1]){const ca=new Map,vt=(i,j,R)=>{const id=R[1].kd*1e6+(R[0][0]*999|0)*1e7+i*100+j;let v=ca.get(id);if(v===undefined){const p=G[i][j],n=Nn[i][j];ca.set(id,v=g.v(p[0]*sd,p[1],p[2],n[0]*sd,n[1],n[2],...R))}return v};
  for(let i=0;i<nK-1;i++){const k=(ks[i]+ks[i+1])/2;for(let j=0;j<NU-1;j++){const R=reg(k,j),q=[vt(i,j,R),vt(i+1,j,R),vt(i+1,j+1,R),vt(i,j+1,R)];sd>0?g.q(...q):g.q(q[3],q[2],q[1],q[0])}
   const a=G[i][0],b=G[i+1][0],a2=[a[0]-.26,a[1],a[2]],b2=[b[0]-.26,b[1],b[2]],m=p=>[p[0]*sd,p[1],p[2]];sd>0?g.quad(m(a),m(a2),m(b2),m(b),...RB):g.quad(m(b),m(b2),m(a2),m(a),...RB)}}
 // 前後の顔
 const fc=[-1,-.86,-.74,-.60,-.56,-.3,0,.3,.56,.60,.74,.86,1];for(const e of[1,-1]){const S=G[e>0?0:nK-1],k=e>0?0:1,bu=big?.025:.075,b=bl(k),rows=[...FR.map((t,j)=>[t,S[j][1],S[j][0]]),[1.2,yc(k)-.012,S[NU-5][0]]],pt=rows.map(([t,y,x])=>fc.map(f=>[x*f,t>1?S[NU-5][1]+(S[NU-1][1]-S[NU-5][1])*(1-f*f):y,e*(zf+bu*(1-f*f)*(.7+.3*Math.sin(clamp(t)*3.1))+(big?0:.035)*Math.exp(-(((t-.24)/.16)**4))*(1-f**8))]));
  for(let j=0;j<rows.length-1;j++)for(let i=0;i<fc.length-1;i++){const t=(rows[j][0]+rows[j+1][0])/2,f=Math.abs(fc[i]+fc[i+1])/2;let R=t<.05?KK:livery(t,k);if(e>0){if(t>.62&&t<.88&&f>.6)R=hd;else if(t>.62&&t<.80&&f<.56)R=s.chrome?[CH,{kd:7}]:RB;else if(t>.12&&t<.36&&f<.74)R=RB}else{if(t>.5&&t<.88&&f>(boxy?.74:.6))R=tl;else if(t<.12)R=KK;if(s.box&&t>.2)R=KK}
   const nn=(a,c)=>{const p=pt[Math.max(0,a-1)][c],q=pt[Math.min(rows.length-1,a+1)][c],u=pt[a][Math.max(0,c-1)],v=pt[a][Math.min(fc.length-1,c+1)];const n=crs(sub(v,u),sub(q,p)),l=Math.hypot(...n)||1,m=n[2]*e<0?-1:1;return n.map(w=>w/l*m)};const q=[[j,i],[j,i+1],[j+1,i+1],[j+1,i]].map(([a,c])=>g.v(...pt[a][c],...nn(a,c),...R));e>0?g.q(...q):g.q(q[3],q[2],q[1],q[0])}}
 g.box(0,(y0+.5)/2+.03,0,W*.72,.36,L*.86,BK,{kd:8});
 // 細かい部品: ミラー、取っ手、ワイパー、ナンバー、グリル
 const yT=t=>k=>y0+t*(bl(k)-y0),sx=(k,t)=>X(k,t,yT(t)(k),Z(k));const mk=A+(B-A)*(boxy?.35:.42);for(const x of[-1,1]){const mx=wd(mk)*.965;g.rod([x*(mx-.03),bl(mk)+.03,Z(mk)],[x*(mx+.10),bl(mk)+.07,Z(mk)],.022,.02,6,BK,E);g.ball(x*(mx+.15),bl(mk)+.12,Z(mk),big?.07:.105,big?.2:.075,.075,s.pol||s.id==='taxi'?BK:WH,s.pol||s.id==='taxi'?E:{kd:0},12,8);g.box(x*(mx+.15),bl(mk)+.12,Z(mk)-.071,big?.1:.15,big?.3:.10,.012,GL,{kd:7});
  if(!s.bus)for(const k of aft?[D-.05]:s.wing?[C-.06]:[gaps[1][0]-.03,gaps[2][0]-.03]){g.box(x*(sx(k,.80)+.012),yT(.80)(k),Z(k),.028,.024,.16,s.chrome?CH:s.pol?BK:WH,s.chrome?{kd:7}:s.pol?E:{kd:0})}
  g.rod([x*.10-.28,yc(ws[0])+.02,Z(ws[0])],[x*.10+.22-.05,yc(mix(ws[0],ws[1],.28))+.02,Z(mix(ws[0],ws[1],.28))],.008,.006,4,BK,{kd:8});
  if(!big){const h=yT(.75)(0);g.ball(x*wd(0)*.80,h,zf+.022,.055,.055,.03,HL,{kd:3},10,6);g.box(x*wd(0)*.80,yT(.24)(0),zf+.045,.16,.05,.02,HL,{kd:6})}}
 if(s.chrome)for(let i=-7;i<=7;i++)g.box(i*wd(0)*.07,yT(.71)(0),zf+.078,.016,.12,.02,BK,E);else if(!big)for(let i=0;i<3;i++)g.box(0,yT(.655+i*.045)(0),zf+.074,wd(0)*1.05,.010,.012,hex(0x55585b),{kd:7});
 const pl=s.id==='taxi'||s.box||s.bus?hex(0x1e6b3c):s.id==='kei'||s.bed?hex(0xe8c22c):hex(0xf2f2ee),ptc=s.id==='taxi'||s.box||s.bus?WH:hex(0x1e5a34);for(const q of[1,-1]){const z=q*(zf+(big?.04:.118)),y=q>0?yT(.42)(0):yT(boxy?.30:.62)(1);g.box(0,y,z,.33,.165,.012,pl,E);g.box(.03,y-.022,z+q*.007,.2,.066,.004,ptc,E);g.box(0,y+.05,z+q*.007,.14,.028,.004,ptc,E)}
 for(const x of s.wing?[-.5,.5]:big?[-.5]:[-.45])g.rod([x,y0+.05,-zf+.15],[x,y0+.05,-zf-.03],.04,.04,10,CH,{kd:7});if(s.id!=='ktruck'&&!big)g.ball(0,H+.03,Z(mix(C,D,-.1)),.025,.045,.09,BK,E,8,6);
 if(s.wing){for(const x of[-.6,.6])g.box(x,belt+.17,-zf+.28,.03,.22,.16,BK,E);g.ball(0,belt+.29,-zf+.25,W*.46,.022,.17,WH,{kd:0},16,8);g.box(0,yc(.17)+.012,Z(.17),.42,.02,.3,BK,E)}
 if(s.id==='taxi')g.ball(0,H+.09,Z(B)-.42,.23,.10,.11,[1,.9,.55],{kd:6},14,8);
 if(s.pol===1){for(const x of[-1,1])g.ball(x*.32,H+.115,Z(B)-.5,.30,.075,.15,hex(0xb01010),{kd:5},14,8);g.box(0,H+.03,Z(B)-.5,1.05,.05,.2,BK,E)}
 if(s.pol===2){for(const x of[-.75,.75])g.ball(x,H+.09,Z(.12),.24,.1,.15,hex(0xb01010),{kd:5});for(const x of[-1,1])for(let i=0;i<9;i++)g.box(x*(hw*.985),1.82,-2.2+i*.48,.03,.62,.03,hex(0x6b7480),E);g.box(0,.75,zf+.12,W*.95,.4,.10,BK,E)}
 if(s.amb){g.box(0,H+.07,Z(.17),1.3,.13,.3,hex(0xb01010),{kd:5});g.box(0,H+.05,-zf+.25,1.2,.11,.2,hex(0xb01010),{kd:5})}
 if(s.bus){g.box(0,H-.27,Z(.02)+.03,1.5,.28,.05,[1,.75,.3],{kd:6});g.box(0,H+.09,-1,1.7,.2,2.4,hex(0xd8d6ca),E)}
 if(s.bed){const z0=Z(D+.02),z1=-zf+.04,l=z0-z1,c=(z0+z1)/2;for(const x of[-1,1]){g.box(x*hw*.955,.87,c,.035,.30,l,WH,{kd:0});g.box(x*hw*.955,1.025,c,.05,.02,l,hex(0x8c9290),E)}g.box(0,.87,z1,W*.93,.30,.035,WH,{kd:0});g.box(0,1.1,z0,W*.9,.75,.03,hex(0x9aa0a0),E)}
 if(s.box){const z0=Z(.225),z1=-zf+.05,l=z0-z1,c=(z0+z1)/2;g.box(0,2.08,c,W*1.02,2.3,l,hex(0xe6e7e4),{kd:10});for(const x of[-1,1]){g.box(x*W*.512,1.6,c,.012,.3,l*.98,WH,{kd:0});for(const y of[.96,3.2])g.box(x*W*.512,y,c,.03,.07,l,hex(0x9a9d9f),{kd:7});for(const q of[z0,z1])g.box(x*W*.512,2.08,q,.03,2.3,.06,hex(0x9a9d9f),{kd:7})}for(const x of[-.3,-.03,.03,.3])g.box(x,2.08,z1-.015,.02,2.2,.03,hex(0x9a9d9f),{kd:7});for(const x of[-1,1])g.box(x*W*.36,.8,-zf+.05,.32,.12,.05,TL,{kd:4})}
 return g.make()}
function bikeGeo(s){const g=new Geo({kd:1}),P={kd:0},E={kd:1},b=s.bike===2,r=s.r,za=s.wb/2,D=hex(0x2a2c2f);
 g.rod([0,r,za],[0,.92,za-.28],.045,.04,8,CH,E);g.rod([-.3,.98,za-.3],[.3,.98,za-.3],.025,.025,6,D,E);g.ball(0,.86,za-.08,.12,.12,.12,hex(0xeeeeee),{kd:3});
 if(b){g.ball(0,.80,.18,.19,.17,.36,WH,P,12,8);g.box(0,.46,.02,.34,.36,.5,D,E);g.rod([.2,.34,.1],[.22,.4,-.85],.05,.065,8,CH,E,1);g.box(0,.78,-.38,.27,.1,.62,BK,E);g.ball(0,.82,-.72,.13,.1,.26,WH,P);g.ball(0,.82,.62,.17,.2,.2,WH,P);g.rod([0,r,-s.wb/2],[0,.45,-.05],.05,.06,6,D,E)}
 else{g.box(0,.32,.08,.3,.1,.5,D,E);g.box(0,.6,.42,.34,.6,.08,WH,P);g.ball(0,.52,-.38,.19,.22,.42,WH,P,12,8);g.box(0,.76,-.32,.25,.1,.56,hex(0x3a2a22),E);g.box(0,.9,-.72,.32,.28,.3,hex(0xd8d8d2),E)}
 g.box(0,b?.78:.62,-(b?.98:.84),.16,.08,.05,TL,{kd:4});return g.make()}
export const types={};export const carGroup=new T.Group;const CAP=26;let WM,WC;
export function initCars(){for(const k in SP){const s=SP[k],g=s.bike?bikeGeo(s):carGeo(s),n=s.id==='sedan'||s.id==='kei'||s.id==='van'?CAP:14;const st=new T.InstancedBufferAttribute(new Float32Array(n*4),4);st.setUsage(T.DynamicDrawUsage);g.setAttribute('st',st);const m=new T.InstancedMesh(g,M.car,n);m.instanceColor=new T.InstancedBufferAttribute(new Float32Array(n*3).fill(1),3);m.frustumCulled=false;m.castShadow=m.receiveShadow=true;m.count=0;m.instanceMatrix.setUsage(T.DynamicDrawUsage);types[k]={s,m,st,n:0,cap:n};carGroup.add(m)}
 const w=new Geo({kd:1});wheel(1,.62,w,0,0,0);const g=w.make();const st=new T.InstancedBufferAttribute(new Float32Array(300*4),4);g.setAttribute('st',st);WM=new T.InstancedMesh(g,M.car,300);WM.instanceColor=new T.InstancedBufferAttribute(new Float32Array(900).fill(1),3);WM.frustumCulled=false;WM.castShadow=true;carGroup.add(WM);carGroup.traverse(o=>o.layers.set(1))}
const m4=new T.Matrix4,q=new T.Quaternion,e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3,sc=new T.Vector3(1,1,1),mw=new T.Matrix4,qw=new T.Quaternion,ew=new T.Euler(0,0,0,'YXZ'),col=new T.Color;
export function drawCars(list,night,cx,cz){for(const k in types)types[k].n=0;let w=0;for(const v of list){const t=types[v.type],s=t.s;if(t.n>=t.cap||Math.abs(v.x-cx)>420||Math.abs(v.z-cz)>420)continue;const i=t.n++;e.set(v.pitch,v.yaw,v.roll);q.setFromEuler(e);p.set(v.x,v.y+(v.bob||0),v.z);m4.compose(p,q,sc);t.m.setMatrixAt(i,m4);col.setRGB(...(v.dead?[.02,.018,.016]:v.rgb));t.m.setColorAt(i,col);const on=!v.dead&&(night>.25||v.siren)&&(v.driver||v.lightsOn)?1:0;v.lit=on;t.st.setXYZW(i,on,(v.brakeOn&&!v.dead?1:0)+(v.driver&&!v.dead?2:0),v.siren&&!v.dead?1:0,v.dead?1:clamp(1-v.hp/s.hp));
  if(w<294){const L=s.bike?[[0,1],[0,-1]]:[[1,1],[-1,1],[1,-1],[-1,-1]];const za=s.wb/2+(s.bus?-.4:.05),zb=za-s.wb;for(const[x,z]of L){const fr=z>0;ew.set(v.spin||0,fr?v.steer||0:0,0);qw.setFromEuler(ew);const ww=s.bike?.11:s.r*.62;p.set(x*(s.W/2-ww*.55),s.r+(v.susp||0),s.bike?z*s.wb/2:fr?za:zb);mw.compose(p,qw,sc.set(ww/.62,s.r,s.r));sc.set(1,1,1);mw.premultiply(m4);WM.setMatrixAt(w++,mw)}}}
 for(const k in types){const t=types[k];t.m.count=t.n;t.m.visible=t.n>0;if(t.n){t.m.instanceMatrix.needsUpdate=true;t.m.instanceColor.needsUpdate=true;t.st.needsUpdate=true}}WM.count=w;WM.instanceMatrix.needsUpdate=true}
