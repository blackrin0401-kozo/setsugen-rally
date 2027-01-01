// 仙台らしい目印: 仙台駅の西口・東口、ペデストリアンデッキ、周辺のビル
// 形は実際の街並みを参考にした自作モデル。目印の建物と店は実名 (ロゴの絵は写さない)
import {T,Geo,clamp,mix,hex} from './util.js';
import {earcut} from './city.js';
import * as M from './mats.js';
import * as EK from './eki.js';
import * as KO from './koku.js';
import * as AR from './arcade.js';
import * as RL from './real.js';
import * as TH from './tohoku.js';
import * as ME from './meisho.js';
export const SKIP=new Set([14407,14424,13424,14394,14397]);   // ふつうの建物としては描かない番号
export const plats=[],walks=[],trees=[],taxis=[],lamps=[],own=new Set;
// 駅前の舗装に置きかえる範囲
export const lines=[];
export const PAVE=[[[283,-72],[330,-72],[330,132],[306,144],[239,175],[190,85],[272,52]],[[494,22],[566,24],[566,126],[482,121],[490,70]]];
export const paved=(x,z)=>x>185&&x<570&&z>-75&&z<180&&(inside(PAVE[0],x,z)||inside(PAVE[1],x,z));
const d2=(a,b,c,d)=>Math.hypot(a-c,b-d);
const inside=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if(a[1]>z!==b[1]>z&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
// y の高さから立てる、いちばん上の床 / 頭の上にある、いちばん低い床
export function platY(x,z,y=1e9){let b=-1e9;for(const d of plats)if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1&&inside(d.p,x,z)){const h=d.y(x,z);if(h>b&&h<y+1.6)b=h}return b}
export function ceilY(x,z,y){let b=1e9;for(const d of plats)if(x>=d.x0&&x<=d.x1&&z>=d.z0&&z<=d.z1&&inside(d.p,x,z)){const h=d.y(x,z);if(h>y+1&&h<b)b=h}return b}
const DY=z=>mix(51.4,48.2,clamp((z+30)/105)),CL=hex;
// 材質 [画像の層, 大きさm, 粗さ, 種類]
const TILE=[8,1.4,.6,0],PAN=[6,3.6,.45,0],STU=[7,3,.7,0],DECK=[11,3.2,.6,0],SHEET=[9,3,.5,0],PLAIN=[-1,1,.55,0],MET=[-1,1,.32,3],GL=(s,w)=>[s,w,.05,1],EM=k=>[-1,k,.4,2],BR=CL(0x92563a),WHT=CL(0xe4e4de),BEI=CL(0xd9c3a0),DKM=CL(0x2b2f31),STL=CL(0xb4b9ba);
let A,GP,gh,addSolid;
const E=(k,u,v)=>({ak:k,au:[u,v]});
function wall(a,b,y0,y1,c,k,u0=0,yb=y0){const l=d2(...a,...b),f=t=>typeof t==='number'?[t,t]:t,[p0,p1]=f(y0),[q0,q1]=f(y1),h=f(yb)[0];A.quad([a[0],p0,a[1]],[b[0],p1,b[1]],[b[0],q1,b[1]],[a[0],q0,a[1]],c,[E(k,u0,p0-h),E(k,u0+l,p1-h),E(k,u0+l,q1-h),E(k,u0,q0-h)]);return u0+l}
function cap(p,y,c,k,up=1){const e=earcut([p]),Y=typeof y==='function'?y:()=>y;for(const f of e.f){const v=f.map(i=>e.v?e.v[i]:p[i]),id=v.map(q=>A.v(q[0],Y(q[0],q[1]),q[1],0,up,0,c,E(k,q[0],q[1])));const cr=(v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[1][1]-v[0][1])*(v[2][0]-v[0][0]);(cr<0)===(up>0)?A.t(id[0],id[1],id[2]):A.t(id[0],id[2],id[1])}}
// 多角形を積み上げる。向きをそろえて外向きの壁にする
const ccw=p=>{let a=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length];a+=u[0]*v[1]-v[0]*u[1]}return a>0?p.slice().reverse():p};
function ext(p,y0,y1,c,k,{roof=SHEET,rc=CL(0x9a9c9a),yb=y0,skip}={}){p=ccw(p);let u=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length];if(!skip||!skip(a,b))u=wall(a,b,y0,y1,c,k,u,yb)}if(roof)cap(p,y1,rc,roof)}
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
const box=(x0,y0,z0,x1,y1,z1,c,k)=>{ext(rect(x0,z0,x1,z1),y0,y1,c,k,{roof:k[3]===1?PLAIN:k,rc:c});cap(rect(x0,z0,x1,z1),y0,c,k[3]===1?PLAIN:k,-1)};
const rod=(a,b,r,c,k=MET,n=6,r2=r)=>A.rod(a,b,r,r2,n,c,{ak:k,au:[0,0]});
// 斜めの箱: 中心線 a→b, 幅w, 上面 y (関数可), 厚みh
const strip=(a,b,w)=>{const l=d2(...a,...b),dx=(b[0]-a[0])/l*w/2,dz=(b[1]-a[1])/l*w/2;return[[a[0]+dz,a[1]-dx],[a[0]-dz,a[1]+dx],[b[0]-dz,b[1]+dx],[b[0]+dz,b[1]-dx]]};
const solid=(p,y0,y1)=>{const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);addSolid({p,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),y0,y1})},line=(l,y0,y1)=>{for(let i=0;i<l.length-1;i++)addSolid({l:[l[i],l[i+1]],y0,y1})},post=(x,z,r,y0,y1)=>{const s={x,z,r,y0,y1};own.add(s);addSolid(s)};
// 床: 上に立てる面
function plat(p,y,{t=1.35,fc=BEI,top=DECK,tc=CL(0xc9b8a4)}={}){const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);plats.push({p,y,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});cap(p,y,tc,top);cap(p,(x,z)=>y(x,z)-t+.12,CL(0x8f8a80),PAN,-1);edges.push([ccw(p),y,t,fc,plats.at(-1)])}
let edges=[];
function rims(){for(const[q,y,t,fc,me]of edges){let u=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],l=d2(...a,...b),n=Math.max(1,Math.round(l/1.5)),nx=-(b[1]-a[1])/l*.35,nz=(b[0]-a[0])/l*.35;for(let k=0;k<n;k++){const f=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],c=f(k/n),d=f((k+1)/n),m=f((k+.5)/n);const cov=plats.some(o=>o!==me&&Math.abs(o.y(...m)-y(...m))<.3&&(inside(o.p,m[0]+nx,m[1]+nz)&&inside(o.p,m[0]-nx,m[1]-nz)||inside(o.p,m[0]+nx,m[1]+nz)!==inside(me.p,m[0]+nx,m[1]+nz)&&inside(o.p,m[0]-nx,m[1]-nz)!==inside(me.p,m[0]-nx,m[1]-nz)));if(!cov)wall(c,d,[y(...c)-t,y(...d)-t],[y(...c)+.16,y(...d)+.16],fc,PAN,u+l*k/n,[y(...c)-t,0])}u+=l}}edges=[]}
// 手すり
function rail(l,y,{glass=0,c=STL}={}){for(let i=0;i<l.length-1;i++){const a=l[i],b=l[i+1],L=d2(...a,...b),n=Math.max(1,Math.round(L/1.7)),P=t=>{const x=mix(a[0],b[0],t),z=mix(a[1],b[1],t);return[x,y(x,z)+.1,z]};for(let k=0;k<=n;k++){const p=P(k/n);rod(p,[p[0],p[1]+1.08,p[2]],.028,c,MET,5)}const u=(h,r)=>{const p=P(0),q=P(1);rod([p[0],p[1]+h,p[2]],[q[0],q[1]+h,q[2]],r,c,MET,6)};u(1.1,.045);for(const h of glass?[.14]:[.16,.34,.52,.70,.88])u(h,.014);if(glass){const p=P(0),q=P(1),f=(r,h)=>[r[0],r[1]+h,r[2]];GP.quad(f(p,.15),f(q,.15),f(q,1.04),f(p,1.04),[1,1,1])}const ya=P(0)[1],yb=P(1)[1];const m=Math.max(1,Math.ceil(Math.abs(ya-yb)/1.2));for(let k=0;k<m;k++){const p=P(k/m),q=P((k+1)/m);addSolid({l:[[p[0],p[2]],[q[0],q[2]]],y0:Math.min(p[1],q[1])-.1,y1:Math.max(p[1],q[1])+1.05})}}}
// 階段: a(上)→b(下)
function stairs(a,b,w,ya,yb,{side=1}={}){const p=strip(a,b,w),L=d2(...a,...b),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,y=(x,z)=>mix(ya,yb,clamp(((x-a[0])*dx+(z-a[1])*dz)/L));const xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);plats.push({p,y,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});const n=Math.round((ya-yb)/.165);for(let i=0;i<n;i++){const s=i/n*L,e=(i+1)/n*L,q=o=>[a[0]+dx*s+dz*o,a[1]+dz*s-dx*o],r=o=>[a[0]+dx*e+dz*o,a[1]+dz*e-dx*o],h=mix(ya,yb,i/n),h2=mix(ya,yb,(i+1)/n);const Q=[q(w/2),q(-w/2),r(-w/2),r(w/2)];cap(Q,h,CL(0xb9b2a8),DECK);wall(r(-w/2),r(w/2),h2,h,CL(0x8f897f),PLAIN)}
 const S=[strip(a,b,w)[0],strip(a,b,w)[3]],S2=[strip(a,b,w)[1],strip(a,b,w)[2]];for(const s of[S,S2]){wall(s[0],s[1],[ya-1.1,yb-1.1],[ya+.12,yb+.12],BEI,PAN);if(side)rail(s,y)}A.quad([p[0][0],ya-1.05,p[0][1]],[p[1][0],ya-1.05,p[1][1]],[p[2][0],yb-1.05,p[2][1]],[p[3][0],yb-1.05,p[3][1]],CL(0x8f8a80),E(PAN,0,0));return y}
// 文字。canvas に描いた板
const F='"Zen Kaku Gothic New","Noto Sans JP",sans-serif';let texts=[];
function text(s,x,y,z,w,h,yaw,{fg='#fff',bg='',depth=0,wt=900,glow=.9,day=0,font=F,sp=0,vert=0}={}){const k=Math.min(48,1800/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.max(8,w*k|0);c.height=Math.max(8,h*k|0);const g=c.getContext('2d');if(bg){g.fillStyle=bg;g.fillRect(0,0,c.width,c.height)}g.fillStyle=fg;g.textAlign='center';g.textBaseline='middle';if(vert){const n=[...s],q=c.height/(n.length+.6);g.font=`${wt} ${Math.min(q*.9,c.width*.8)}px ${font}`;n.forEach((t,i)=>g.fillText(t,c.width/2,q*(i+.8)))}else{const px=c.height*(bg?.66:.94);g.font=`${wt} ${px}px ${font}`;if(sp)g.letterSpacing=px*sp+'px';const m=g.measureText(s).width;g.save();g.translate(c.width/2,c.height*.54);g.scale(Math.min(bg?1:1.6,c.width*.96/m),1);g.fillText(s,0,0);g.restore()}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=M.lit(new T.MeshStandardMaterial({map:t,roughness:.5,side:T.DoubleSide,alphaTest:bg?0:.5}),'poster'+glow+'_'+day,{d:`emi+=diffuseColor.rgb*(uNight*float(${glow.toFixed(2)})+(1.-uNight)*float(${day.toFixed(2)}));`});m.userData.g=1;const G=new T.Group,n=depth?6:1;for(let i=0;i<n;i++){const p=new T.Mesh(new T.PlaneGeometry(w,h),m);p.position.z=-depth*i/Math.max(1,n-1);p.castShadow=i===0;G.add(p)}G.position.set(x,y,z);G.rotation.y=yaw;texts.push(G);return G}
let hands=[];
function clock(x,y,z,r,yaw){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.fillStyle='#f2f1ea';g.fillRect(0,0,256,256);g.fillStyle='#16181a';for(let i=0;i<60;i++){g.save();g.translate(128,128);g.rotate(i/60*6.2832);i%5?g.fillRect(-1.5,-116,3,8):g.fillRect(-5,-116,10,26);g.restore()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const G=new T.Group;G.add(new T.Mesh(new T.PlaneGeometry(r*2,r*2),M.lit(new T.MeshStandardMaterial({map:t,roughness:.4}),'poster',{d:'emi+=diffuseColor.rgb*uNight*float(0.90);'})));const mk=(l,w)=>{const o=new T.Group,b=new T.Mesh(new T.PlaneGeometry(w,l),M.lit(new T.MeshStandardMaterial({color:0x111214,side:T.DoubleSide}),'far',{d:'lm=.6;'}));b.position.set(0,l*.42,.06);o.add(b);G.add(o);return o};const o=[mk(r*.62,r*.10),mk(r*.88,r*.07)];o[1].position.z=.05;hands.push(o);G.position.set(x,y,z);G.rotation.y=yaw;texts.push(G)}
export function tick(t,cam){EK.tick(cam);KO.tick(cam);AR.tick(cam);ME.tick(cam);TH.tick(cam);for(const[h,m]of hands){h.rotation.z=-(t%12)/12*6.28319;m.rotation.z=-(t%1)*6.28319}return EK.indoor(cam)||TH.indoor(cam)}
// 丸い角の点列
const arc=(cx,cz,r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=mix(a0,a1,i/n);return[cx+Math.sin(a)*r,cz+Math.cos(a)*r]});

// ==================== 仙台駅 西口 ====================
function west(){const X=328,Z0=-62,Z1=134,TOP=70,R0=59.6,R1=65.2;
 // 茶色いタイルの長い駅舎。中ほどに帯のような大窓
 const wl=(z0,z1,y0,y1,c,k,x=X,yb)=>wall([x,z0],[x,z1],y0,y1,c,k,z0,yb);
 const ent=[[-30,8],[34,58],[92,112]];let z=Z0;for(const[a,b]of ent){wl(z,a,47,R0-1,BR,TILE,X,40);z=b}wl(z,Z1,47,R0-1,BR,TILE,X,40);
 for(const[a,b]of ent){const yf=DY((a+b)/2),h=6.4;wl(a,b,yf+h,R0-1,BR,TILE,X,40);EK.front(a,b,yf,h);for(const q of[a,b])wall([X,q],[X+3.2,q],47,yf+h,BEI,PAN);cap(rect(X,a,X+3.2,b),yf+h,WHT,EM(.5),-1);const n=Math.round((b-a)/6);for(let i=0;i<=n;i++){const q=mix(a+.7,b-.7,i/n);box(X-1.2,47.2,q-.75,X+.5,yf+h+.9,q+.75,CL(0xb9b6ae),PAN);post(X-.4,q,.8,47,yf+h)}box(X-2.6,yf+h+.4,a-.6,X+.4,yf+h+1.7,b+.6,CL(0xa9a69e),PAN);{const ey=EK.entY(a);plats.push({p:rect(X-.1,a,X+3.3,b),y:ey,x0:X-.1,x1:X+3.3,z0:a,z1:b});for(let i=0;i<4;i++)cap(rect(X-.1+i*.85,a,X+.75+i*.85,b),ey,CL(0xc9b8a4),DECK)}}
 // 1階 (デッキの下)
 wl(Z0,Z1,38,48.4,CL(0x5d5a55),PAN,X+.1);for(let q=Z0+6;q<Z1-8;q+=14)wl(q,q+9,41.5,46,CL(0x9fb4b4),GL(q,2.2),X-.02,41.6);
 // 帯窓とその庇
 wl(Z0+4,Z1,R0,R1,CL(0x7f9496),GL(3,1.75),X+.9,R0);wl(Z0,Z0+4,R0-1,R1+1,BR,TILE,X,40);cap(rect(X,Z0+4,X+.9,Z1),R0,DKM,MET,1);box(X-1.7,R0-1.0,Z0+3,X+.2,R0-.05,Z1+.3,DKM,MET);box(X-1.1,R1,Z0+3,X+.3,R1+.75,Z1+.3,DKM,MET);for(let q=Z0+6.5;q<Z1;q+=7)box(X+.1,R0,q-.12,X+.75,R1,q+.12,DKM,MET);
 wl(Z0,Z1,R1+.7,TOP,BR,TILE,X,40);wall([X,Z1],[372,Z1],38,TOP,BR,TILE,0,40);wall([372,Z0],[X,Z0],38,TOP,BR,TILE,0,40);for(const[a,b,y0,y1]of[[Z1,92.4,38,TOP],[92.4,75.9,55.4,TOP],[92.4,75.9,38,46.8],[75.9,53,38,TOP],[53,29,53.6,TOP],[53,29,38,47.4],[29,-90,38,TOP]])wall([372,a],[372,b],y0,y1,CL(0xcfc9bb),PAN,0,40);cap(rect(X,Z0,372,Z1),TOP-.9,CL(0x8d8f8c),SHEET);box(X-.12,TOP-.25,Z0,X+.5,TOP+.12,Z1,CL(0x7d4630),PLAIN);
 {const y=()=>TOP;const s=addSolid;addSolid=()=>{};rail([[X+.3,Z0+1],[X+.3,Z1-1]],y);addSolid=s}for(const[x,z0,w,h]of[[352,-40,9,3.2],[358,0,7,2.6],[350,52,12,3.6],[360,92,8,3]])box(x-w/2,TOP-1,z0-w,x+w/2,TOP-1+h,z0+w,CL(0xb9bab4),SHEET);for(const q of[-44,40,118])rod([X+8,TOP,q],[X+8,TOP+13,q],.09,STL,MET,5,.03);
 // 時計のある塔
 const TT=78;ext(rect(321,-92,346,Z0+1),38,TT,BR,TILE,{yb:40,roof:SHEET});box(320.8,TT-.2,-92.2,346.2,TT+.3,Z0+1.2,CL(0x7d4630),PLAIN);for(let k=0;k<5;k++)for(let i=0;i<3;i++)box(320.92,55+k*4,-88+i*3.4,321.1,56.2+k*4,-87+i*3.4,CL(0x1d2224),GL(k,1));
 box(320.75,68.2,-72.4,321,74.6,-66,DKM,MET);clock(320.7,71.4,-69.2,2.75,-Math.PI/2);clock(327,71.4,Z0+1.12,2.75,0);
 // 屋上の赤い文字
 const L=(s,z,w)=>text(s,X+2.2,TOP+2.5,z,w,4.3,-Math.PI/2,{fg:'#ff4a1c',depth:.45,glow:1.6,day:.32});L('仙台駅',-19,18);L('SENDAI STATION',26.5,58);for(let q=-28;q<56;q+=4)rod([X+2.7,TOP-.8,q],[X+2.7,TOP+.7,q],.07,DKM,MET,4);rod([X+2.7,TOP+.5,-29],[X+2.7,TOP+.5,56],.06,DKM,MET,4);
 addSolid({p:rect(X+3.2,Z0,372,Z1),x0:X+3.2,x1:372,z0:Z0,z1:Z1,y0:36,y1:EK.F2-1.6,open:1});z=Z0;for(const[a,b]of[...ent,[Z1,Z1]]){if(a>z)solid(rect(X,z,X+3.3,a),36,TOP);if(b>a)solid(rect(X-.05,a,X+3.3,b),36,DY(a)-1.6);z=b}solid(rect(321,-92,346,Z0+1),36,TT);
 // 新幹線側と線路の上屋
 EK.shell({ext,wall,BR,TILE,PAN,GL,SHEET});
 ext([[306,144],[311,132],[330,133],[372,148],[370,199],[326,219],[264,227],[239,175]],36,60,CL(0xc9b39a),TILE,{yb:40});solid([[306,144],[311,132],[330,133],[372,148],[370,199],[326,219],[264,227],[239,175]],36,60);wall([306.2,143.9],[239.2,174.8],44,56,CL(0x8aa0a2),GL(31,2),0,44);text('S-PAL',270,58,159.6,24,3,Math.PI-.43,{bg:'#7d1f16',fg:'#fff'})}

// ==================== ペデストリアンデッキ ====================
function deck(){const y=(x,z)=>DY(z),K=[[300,92],[284,101],[224,129],[192,143]];plat(rect(308,-66,328,-30),y);plat(rect(308,-30,328,-8),y);plat(rect(299,-8,328,75),y);plat(rect(299,75,328,132),y);plat(rect(236,-66,308,-56),y);const off=(o)=>K.map((p,i)=>{const a=K[Math.max(0,i-1)],b=K[Math.min(K.length-1,i+1)],l=d2(...a,...b);return[p[0]+(b[1]-a[1])/l*o,p[1]-(b[0]-a[0])/l*o]}),N=off(-4),S=off(4);plat([...N,...S.slice().reverse()],y);
 const n=[-.424,-.906],P=(p,o)=>[p[0]+n[0]*o,p[1]+n[1]*o],C0=[258,113.1],D0=[.906,-.424],st=(p,o)=>[p[0]+D0[0]*o,p[1]+D0[1]*o];plat(strip(P(C0,3.6),P(C0,17),4.4),y);
 stairs(st(P(C0,14.8),2.2),st(P(C0,14.8),16.5),4.2,48.2,gh(...st(P(C0,14.8),16.5))+.02);
 stairs([299,26],[286,26],4.6,DY(26),gh(286,26)+.02);stairs([308,-12],[295,-12],4.6,DY(-12),gh(295,-12)+.02);stairs([236,-61],[225,-61],5,DY(-61),gh(225,-61)+.1);const w0=[192.5,142.8];stairs([190.2,139.6],[184.6,127.6],3.6,48.2,gh(184.6,127.6)+.1);
 // 手すり (階段の口はあける)
 const r=(...l)=>rail(l,y);r([328,132],[299,132],[299,96.6]);r([299,87.6],[299,28.3]);r([299,23.7],[299,-8],[308,-8],[308,-9.7]);r([308,-14.3],[308,-56],[236,-56],[236,-58.5]);r([236,-63.5],[236,-66],[321,-66]);
 const mid=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];const c1=P(C0,4),e1=st(c1,2.2),e2=st(c1,-2.2);// 北側の縁 = 駅へ向かって左
 const NN=N[1][1]<S[1][1]?N:S,SS_=NN===N?S:N;r([299.4,87.8],NN[1],e1);r(e2,NN[2],[193.2,138.6]);r([299,96.6],SS_[1],SS_[2],SS_[3],[188.4,141.4]);const q1=st(P(C0,17),2.2),q2=st(P(C0,17),-2.2),q3=st(P(C0,12.7),2.2);r(e1,q3);r(q1,q2,e2);
 // 柱
 for(const[x,z]of[[242,-61],[292,-61],[312,-50],[312,-28],[304,2],[304,20],[304,40],[304,60],[304,82],[304,104],[304,124],[320,-50],[320,0],[320,40],[320,80],[320,120],[290,97.8],[262,111.2],[240,121.6],[222,129.9],[195.5,141.5]]){const g=gh(x,z);A.rod([x,g-.4,z],[x,DY(z)-1.2,z],.62,.62,14,CL(0xc9c3b6),{ak:PAN,au:[0,0]});post(x,z,.65,g-1,DY(z)-1.3)}
 // 植え込み・木・街灯・ベンチ
 const pot=(x,z,w,d,ty,s,n=1)=>{const h=DY(z);box(x-w/2,h,z-d/2,x+w/2,h+.55,z+d/2,CL(0xb8a88f),PAN);cap(rect(x-w/2+.15,z-d/2+.15,x+w/2-.15,z+d/2-.15),h+.56,CL(0x55603a),[3,2,.9,0]);solid(rect(x-w/2,z-d/2,x+w/2,z+d/2),h-.3,h+.6);for(let i=0;i<n;i++)trees.push({x,z:z+(n>1?mix(-d/2+1.2,d/2-1.2,i/(n-1)):0),y:h+.5,ty:Array.isArray(ty)?ty[i%ty.length]:ty,s,a:x*3+i*2,v:.5})};
 for(const[q,l]of[[-46,9],[20,14],[76,16],[121,9]])pot(323.6,q,2.4,l,[4,1],.62,l/3|0);pot(303,55,2.4,8,[1,4],.6,2);pot(303,4,2.4,7,[4,1],.6,2);
 const lamp=(x,z,yy)=>{rod([x,yy,z],[x,yy+5.4,z],.06,DKM,MET,8,.045);for(const s of[-1,1]){rod([x,yy+5,z],[x+s*.7,yy+5.3,z],.025,DKM);A.ball(x+s*.75,yy+5.05,z,.17,.17,.17,[1,.93,.8],{ak:EM(7),au:[0,0]},10,8)}post(x,z,.1,yy,yy+5);lamps.push({x,z,y:yy,yaw:0,lamp:1,big:0})};for(const q of[-52,-24,12,44,66,100,128])lamp(312,q,DY(q));for(const x of[250,278])lamp(x,-61,DY(-61));for(const t of[.25,.6,.9]){const p=mid(K[1],K[2],t);lamp(p[0]+1,p[1]+2.4,48.2)}
 for(const q of[-38,32,48,88,110]){const h=DY(q);box(308.6,h+.36,q-1,309.2,h+.46,q+1,CL(0x7b5a3a),PLAIN);for(const s of[-.8,.8])box(308.7,h,q+s-.05,309.1,h+.36,q+s+.05,DKM,MET)}
 text('ようこそ 杜の都へ',298.8,DY(48)-.55,48,13,.95,-Math.PI/2,{bg:'#1d6b45',fg:'#fff',glow:.4});
 // バス乗り場・タクシー乗り場の長い屋根。濃い緑の柱
 const can=(a,b,w=4.2)=>{const L=d2(...a,...b),n=Math.round(L/9),p=strip(a,b,w),yt=Math.max(gh(...a),gh(...b))+3.5;const q=ccw(p);for(let i=0;i<4;i++)wall(q[i],q[(i+1)%4],yt,yt+.28,CL(0xd9dcda),MET);cap(p,yt+.28,CL(0xd3d7d6),SHEET);cap(p,yt,CL(0xeceee9),EM(.55),-1);for(let i=0;i<=n;i++){const c=mid(a,b,clamp(i/n,.02,.98)),g=gh(...c);rod([c[0],g,c[1]],[c[0],yt,c[1]],.13,CL(0x173f30),MET,10);post(c[0],c[1],.16,g-1,yt)}};
 const I=(x,k)=>k?[x,150-(x-222)/76*37]:[x,117-(x-206)/80*33];can(I(210),I(246));can(I(271),I(284),3.4);can(I(230,1),I(288,1));can([290,34],[290,56],3.6);
 for(const x of[218,232,274])for(const k of[0,1]){const c=I(x+(k?14:0),k),g=gh(...c);box(c[0]-.4,g,c[1]-.06,c[0]+.4,g+2.1,c[1]+.06,CL(0xe9ebe6),EM(.6))}
 for(const[a,b,w]of[[I(205),I(287),8.6],[I(224,1),I(296,1),9.5],[[292.5,-8],[292.5,62],6.5]])isle(a,b,w);
 // 丸い植え込みの島
 for(const[cx,cz,r]of[[298,-45,11.5]]){const p=arc(cx,cz,r,0,6.28318,28).slice(0,-1),g=gh(cx,cz);ext(p,g-1.2,g+.42,CL(0xbab5aa),PAN,{roof:null});cap(p,g+.40,CL(0x6f7d3a),[3,2.4,.95,0]);for(const[R,h,c]of[[8.4,.95,0x8d9a32],[5.4,1.25,0x5e7a34],[2.6,1.6,0x99442e]]){const q=arc(cx,cz,R,0,6.28318,24).slice(0,-1);ext(q,g+.3,g+h,CL(c),[4,1.2,.95,0],{roof:[4,1.2,.95,0],rc:CL(c)})}solid(p,g-1,g+1.4);trees.push({x:cx,z:cz,y:g+.4,ty:1,s:1.15,a:1,v:.7})}
 walks.push(...[[[314,-60],[314,128]],[[318,126],[318,-60]],[[312,-61],[240,-61]],[[308,90],[284,101],[224,129],[196,141]],[[308,24],[308,120]]].map((p,i)=>{const e={p,arc:1,plat:1,cum:[0],w:3,s:1,c:9,n:-1};for(let j=1;j<p.length;j++)e.cum.push(e.cum[j-1]+d2(...p[j],...p[j-1]));e.len=e.cum.at(-1);return e}));
 for(let i=0;i<7;i++)taxis.push([286.6,58-i*5.4+6,Math.PI,'taxi']);for(let i=0;i<5;i++)taxis.push([298.6,44-i*5.6,0,'taxi'])}

taxis.push([228,94.2,1.907,'bus'],[262,82.6,1.907,'bus'],[246,121.5,1.13+.88,'bus'],[540,97.2-1.9,-Math.PI/2,'bus']);
// 乗り場の白線
for(let i=0;i<13;i++){lines.push([[285.2,64-i*5.4],[288.1,64-i*5.4],.12]);if(i<12)lines.push([[297.2,60-i*5.6],[300.4,60-i*5.6],.12])}lines.push([[285.2,-2],[285.2,64],.12],[[300.4,-6],[300.4,60],.12],[[304,-6],[304,120],.15],[[308.5,-60],[308.5,120],.15]);for(let i=0;i<20;i++)lines.push([[509+i*2.4,97.2],[510.2+i*2.4,97.2],.12]);
// ==================== 西口まわりのビル ====================
function towers(){// 白い百貨店風のビル (角が丸い)。上に薄緑のガラスの塔
 const g0=45.6,g1=84,c=arc(238,-84,13,0,Math.PI/2,12),p=[[130,-67],[123,-71],[109,-99],[235,-128],[240,-124],[251,-90],...c.slice().reverse(),[226,-71]],q=ccw(p);let u=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],s=i*0;wall(a,b,g0,51.5,CL(0x93a8a6),GL(12,2),u,g0+1);wall(a,b,51.5,53,CL(0xf0efe9),PLAIN,u);wall(a,b,53,77.4,CL(0xeeeeea),PAN,u,50);wall(a,b,77.4,81,CL(0x9fb7b3),GL(13,1.5),u,77.4);u=wall(a,b,81,g1,CL(0xeeeeea),PAN,u,50)}cap(p,g1-.6,CL(0x9a9c9a),SHEET);solid(p,40,g1);
 const T1=[[146,-73],[230,-77],[240,-117],[138,-95]];ext(T1,g1-1,122,CL(0xa9d6cb),GL(21,1.6),{yb:g1});ext([[150,-76],[226,-80],[234,-112],[146,-93]],122,125,CL(0xc9cfcc),SHEET);
 {const t=ccw(T1);for(let i=0;i<4;i++)for(let y=g1+3.6;y<122;y+=3.6){const a=t[i],b=t[(i+1)%4],l=d2(...a,...b),nx=-(b[1]-a[1])/l*.12,nz=(b[0]-a[0])/l*.12;for(const s of[1,-1])wall([a[0]+nx*s,a[1]+nz*s],[b[0]+nx*s,b[1]+nz*s],y-.16,y+.16,CL(0xdfeae6),MET)}}
 // 南東の面: 縦長の窓と垂れ幕
 wall([228,-70.86],[219,-70.86],53,77,CL(0x8fa6a2),GL(17,1.6),0,53);[['#c8202c','杜の市 秋まつり'],['#2f8fc4','冬物大集合'],['#d5387c','全館ポイント']].forEach(([b,s],i)=>text(s,216.8-i*2.6,65.5,-70.7,2.2,19,0,{bg:b,fg:'#fff',vert:1,glow:.5}));text('MORICO',188,74,-69.55,17,3.1,-.03,{fg:'#4a4d4f',wt:400,sp:.12,glow:1.3});{const a=Math.PI/2-.35;text('MORICO',238+Math.sin(a)*13.15,72.5,-84+Math.cos(a)*13.15,8.6,1.9,a,{fg:'#4a4d4f',wt:400,sp:.12,glow:1.3})}
 // いちばん高いガラスの塔
 const P=[[252,-245],[263,-247],[262,-254],[274,-257],[280,-265],[298,-265],[314,-261],[345,-263],[350,-242],[347,-215],[274,-199],[273,-203],[262,-200]],W=ccw(P),Y1=153;u=0;for(let i=0;i<W.length;i++){const a=W[i],b=W[(i+1)%W.length],l=d2(...a,...b);wall(a,b,45,Y1-5,CL(0x4b6478),GL(41,1.5),u,46);wall(a,b,Y1-5,Y1+(a[0]<300?3:0),CL(0x3b4e60),GL(42,3),u,46);u+=l;if(l>38){const f=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],nx=-(b[1]-a[1])/l,nz=(b[0]-a[0])/l,s=(nx*(mix(a[0],b[0],.5)-300)+nz*(mix(a[1],b[1],.5)+232))>0?1:-1,O=q=>[q[0]+nx*.35*s,q[1]+nz*.35*s];const r=[O(f(.2)),O(f(.84))];for(let y=62;y<Y1-9;y+=3.6){wall(...r,y,y+1.75,CL(0xe2e5e4),PAN,0,0)}for(const e of[.2,.84]){const o=O(f(e));rod([o[0],60,o[1]],[o[0],Y1-8,o[1]],.3,CL(0xc4cbcd),MET,4)}}}cap(P,Y1-2,CL(0x8d9092),SHEET);solid(P,40,Y1);for(const x of[290,312])rod([x,Y1-2,-235],[x,Y1+12,-235],.14,CL(0xd8d8d8),MET,6,.05);text('AER',297,Y1-3.4,-203.6,17,3,.215,{fg:'#f2f4f4',glow:2})}

// 縁石つきの島 (両端が丸い)
function isle(a,b,w,tc=CL(0xc9c0b2)){const l=d2(...a,...b),dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l,r=w/2,p=[];const n=8,m=Math.ceil(l/6);const at=(s,o)=>[a[0]+dx*s+dz*o,a[1]+dz*s-dx*o];for(let i=0;i<=n;i++){const t=i/n*Math.PI;p.push(at(-Math.sin(t)*r+r,-Math.cos(t)*r))}for(let i=1;i<m;i++)p.push(at(r+(l-w)*i/m,r));for(let i=0;i<=n;i++){const t=i/n*Math.PI;p.push(at(l-r+Math.sin(t)*r,Math.cos(t)*r))}for(let i=1;i<m;i++)p.push(at(l-r-(l-w)*i/m,-r));const y=(x,z)=>gh(x,z)+.16;
 const st_=[];for(let i=0;i<=8;i++)st_.push(r*(1-Math.cos(i/8*Math.PI/2)));for(let i=1;i<m;i++)st_.push(r+(l-w)*i/m);for(let i=8;i>=0;i--)st_.push(l-r*(1-Math.cos(i/8*Math.PI/2)));for(let i=0;i+1<st_.length;i++)for(let k=0;k<2;k++){const s0=st_[i],s1=st_[i+1],h=s=>{const e=Math.min(s,l-s);return e<r?Math.sqrt(Math.max(0,r*r-(r-e)**2)):r},q=[at(s0,(k-1)*h(s0)),at(s1,(k-1)*h(s1)),at(s1,k*h(s1)),at(s0,k*h(s0))];A.quad(...q.map(v=>[v[0],y(...v),v[1]]),tc,q.map(v=>E([2,2,.8,0],v[0],v[1])))}
 for(let i=0;i<p.length;i++){const c=p[i],d=p[(i+1)%p.length];rod([c[0],y(...c)-.08,c[1]],[d[0],y(...d)-.08,d[1]],.13,CL(0xb9b7b0),PLAIN,6)}}

// ==================== 仙台駅 東口 ====================
function east(){const PY=45,c=[503,92],R=19;
 // 茶色いれんがの低い建物: アーチ窓が並ぶ
 const a=[494,24],b=[482,119],L=d2(...a,...b),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,ox=dz,oz=-dx,pt=(s,o)=>[a[0]+dx*s+ox*o,a[1]+dz*s+oz*o];const body=[pt(0,0),pt(L,0),[455,116],[461,20]];for(const q of EK.eastBody(pt,L)){ext(q,36,52.2,CL(0xa8704e),[2,2.2,.8,0],{yb:40,roof:SHEET});solid(q,34,52)}ext([[460,30],[485,33],[480.6,81],[455,80]],52,57,CL(0xeceae2),PAN);ext([[479,100],[475,112],[452,108],[453.6,98.5]],52,57,CL(0xeceae2),PAN);
 for(let s=4;s<L-4;s+=5.2){if(s>52&&s<84)continue;for(const y of[39,46]){const w=1.5,h=y<40?3.2:2.9,f=[],q=(o,v)=>{const p=pt(s+o,.06);return[p[0],v,p[1]]};A.quad(q(-w,y),q(w,y),q(w,y+h),q(-w,y+h),CL(0x8fa3a2),[E(GL(s,1.5),0,.8),E(GL(s,1.5),3,.8),E(GL(s,1.5),3,3.5),E(GL(s,1.5),0,3.5)]);for(let i=0;i<8;i++){const g=i/8*Math.PI,k=(i+1)/8*Math.PI;A.quad(q(Math.cos(g)*w,y+h+Math.sin(g)*w*.8),q(Math.cos(k)*w,y+h+Math.sin(k)*w*.8),q(0,y+h),q(0,y+h),CL(0x8fa3a2),E(GL(s,1.5),1,2));const m=(r,o)=>{const p=pt(s+Math.cos(r)*(w+.2),.12);return[p[0],y+h+Math.sin(r)*(w*.8+.2),p[1]]};rod(m(g),m(k),.16,CL(0xdccfb8),PAN,5)}}}
 for(const y of[45,52]){const p=pt(0,.1),q=pt(L,.1);rod([p[0],y,p[1]],[q[0],y,q[1]],.28,CL(0xdccfb8),PAN,6)}
 // 丸い広場のデッキ
 const cir=arc(...c,R,0,6.28318,44).slice(0,-1);plat(cir,()=>PY,{t:1.1,fc:CL(0xeceae4),tc:CL(0xc4a58a)});const br=[pt(56,0),pt(80,0),[492,102],[494,81]];plat(br,()=>PY,{t:1.1,fc:CL(0xeceae4),tc:CL(0xc4a58a)});{EK.eastFront(pt);const p=strip(pt(54,3),pt(82,3),6.5);cap(p,PY+6.2,CL(0xf1f0ea),EM(.4),-1);cap(p,PY+6.6,CL(0xd9dbd8),SHEET);const q=ccw(p);for(let i=0;i<4;i++)wall(q[i],q[(i+1)%4],PY+6.2,PY+6.6,WHT,MET);for(const s of[56,68,80]){const o=pt(s,5.6);rod([o[0],PY,o[1]],[o[0],PY+6.2,o[1]],.2,WHT,MET,10);post(...o,.25,PY,PY+6)}text('仙台駅 東口',...((p)=>[p[0],PY+7.7,p[1]])(pt(68,6)),12,1.9,Math.atan2(ox,oz),{fg:'#2f9a60',depth:.2,glow:1.4,day:.35})}
 // ガラスの筒に入った2本のエスカレーター
 const T_=[[84,520.2],[104,518.2]],gap=T_.map(([z])=>Math.atan2(Math.sqrt(R*R-(z-c[1])**2),z-c[1]));for(const[z,x0]of T_){const x1=x0+20,y1=gh(x1,z)+.02;const y=stairs([x0-1.2,z],[x1,z],3.4,PY,y1,{side:0});for(const s of[-1,1])line([[x0,z+s*1.75],[(x0+x1)/2,z+s*1.75]],mix(PY,y1,.5)-.4,PY+2.6),line([[(x0+x1)/2,z+s*1.75],[x1-1,z+s*1.75]],y1-.4,mix(PY,y1,.5)+2.6);
  const n=16,ring=i=>{const x=mix(x0-.5,x1+.4,i/n),h=y(x,z);return Array.from({length:11},(_,k)=>{const t=mix(-1.75,1.75,k/10);return[x,h+.55+Math.cos(t)*2.35,z+Math.sin(t)*2.05]})};let pv=null;for(let i=0;i<=n;i++){const r=ring(i);for(let k=0;k<10;k++){rod(r[k],r[k+1],.055,CL(0xdfe4e4),MET,5);if(pv)GP.quad(pv[k],r[k],r[k+1],pv[k+1],[1,1,1])}if(pv)for(const k of[0,2,5,8,10])rod(pv[k],r[k],.035,CL(0xdfe4e4),MET,5);pv=r}for(const s of[-.85,0,.85]){rod([x0-1,PY+.95,z+s],[x1,y1+.95,z+s],.06,CL(0x16181a),PLAIN,6);A.quad([x0-1,PY+.05,z+s],[x1,y1+.05,z+s],[x1,y1+.92,z+s],[x0-1,PY+.92,z+s],CL(0x8f9698),E(MET,0,0))}
  // 乳白色のかまぼこ屋根の乗り場
  const zc=z+5.2,xa=x0+4,xb=x0+31;const g=gh((xa+xb)/2,zc);let pr=null;for(let i=0;i<=12;i++){const x=mix(xa,xb,i/12),r=Array.from({length:9},(_,k)=>{const t=mix(-1,1,k/8);return[x,g+3+1.05*(1-t*t),zc+t*2.1]});if(pr)for(let k=0;k<8;k++)A.quad(pr[k],r[k],r[k+1],pr[k+1],CL(0xf3ead2),E([-1,1,.35,4],0,0));if(i%3===0){for(let k=0;k<8;k++)rod(r[k],r[k+1],.06,CL(0xc98a3c),PLAIN,5);rod([x,g,zc+1.7],[x,g+3.25,zc+1.7],.10,CL(0xc98a3c),PLAIN,8);post(x,zc+1.7,.13,g-1,g+3)}pr=r}
  isle([x0-6,z+2.2],[x0+36,z+2.2],10.5);
  const xe=x0-3.4;// エレベーターの塔
  A.rod([xe,37,z-3.2],[xe,PY+5,z-3.2],1.5,1.5,18,CL(0x9fb9bb),{ak:GL(z,1.2),au:[0,0]});for(let k=0;k<8;k++){const t=k/8*6.283;rod([xe+Math.sin(t)*1.55,37,z-3.2+Math.cos(t)*1.55],[xe+Math.sin(t)*1.55,PY+5,z-3.2+Math.cos(t)*1.55],.07,DKM,MET,4)}A.rod([xe,PY+5,z-3.2],[xe,PY+5.35,z-3.2],2,2,20,CL(0xf0f1ee),{ak:PLAIN,au:[0,0]},1);post(xe,z-3.2,1.6,36,PY+5)}
 {// 円の手すり。階段と駅の口をあける
  const seg=(a0,a1)=>rail(arc(...c,R-.15,a0,a1,Math.max(3,Math.round(Math.abs(a1-a0)*8))),()=>PY,{glass:1});const w=2/R;const g2=gap[0],g1=gap[1];seg(-.42,g1-w);seg(g1+w,g2-w);seg(g2+w,Math.PI+.5)}
 for(const[x,z,r]of[[497,80,3],[498,104,3.2],[509,94,3.6]]){const p=arc(x,z,r,0,6.283,20).slice(0,-1);ext(p,PY,PY+.5,CL(0xb8a88f),PAN,{roof:null});cap(p,PY+.48,CL(0x6f7d3a),[3,2,.95,0]);solid(p,PY-.3,PY+.6);trees.push({x,z,y:PY+.4,ty:4,s:.72,a:x,v:.4})}for(const[x,z]of[[503,76],[503,108],[490,92]]){rod([x,PY,z],[x,PY+4.4,z],.05,DKM);A.ball(x,PY+4.5,z,.2,.2,.2,[1,.94,.84],{ak:EM(7),au:[0,0]},10,8)}
 for(const[x,z]of[[492,90],[510,80],[512,102],[498,106],[503,92],[515,92]]){const g=gh(x,z);A.rod([x,g-.4,z],[x,PY-1,z],.5,.5,14,CL(0xd8d4ca),{ak:PAN,au:[0,0]});post(x,z,.55,g-1,PY-1.2)}
 walks.push(...[[[490,92],[512,84],[514,98],[496,102]]].map(p=>{const e={p,arc:1,plat:1,cum:[0],w:3,s:1,c:9,n:-1};for(let j=1;j<p.length;j++)e.cum.push(e.cum[j-1]+d2(...p[j],...p[j-1]));e.len=e.cum.at(-1);return e}));
 // 青い太陽電池の楕円屋根
 {const cx=542.5,cz=61.6,ca=Math.cos(-.16),sa=Math.sin(-.16),g=37.6,N=22,Q=(s,t)=>{const w=5.6*Math.sqrt(Math.max(.02,1-(s*.93)**2));const X=s*14.5,Z=t*w;return[cx+X*ca+Z*sa,g+2.6+3.1*(1-t*t)*(1-.28*s*s),cz-X*sa+Z*ca]};for(let i=0;i<N;i++)for(let k=0;k<10;k++){const s0=mix(-1,1,i/N),s1=mix(-1,1,(i+1)/N),t0=mix(-1,1,k/10),t1=mix(-1,1,(k+1)/10),pv=i>2&&i<N-3&&k>0&&k<9;const q=[Q(s0,t0),Q(s1,t0),Q(s1,t1),Q(s0,t1)];if(pv){A.quad(...q,CL(0xb9c0c4),E(MET,0,0));const m=q.reduce((a,p)=>a.map((v,j)=>v+p[j]/4),[0,0,0]);A.quad(...q.map(p=>p.map((v,j)=>mix(m[j],v,.93)+(j===1?.05:0))),CL(0x1b3a86),E([-1,1,.12,3],0,0))}else{const nn=(s,t)=>{const e=.02,a=Q(s-e,t),b=Q(s+e,t),c=Q(s,t-e),d=Q(s,t+e),u=b.map((v,j)=>v-a[j]),w=d.map((v,j)=>v-c[j]),n=[w[1]*u[2]-w[2]*u[1],w[2]*u[0]-w[0]*u[2],w[0]*u[1]-w[1]*u[0]],l=Math.hypot(...n)*(n[1]<0?-1:1)||1;return n.map(v=>v/l)},st=[[s0,t0],[s1,t0],[s1,t1],[s0,t1]],id=st.map((a,j)=>A.v(...q[j],...nn(...a),CL(0xe6e8e4),E(PLAIN,0,0)));const f=(q[1][0]-q[0][0])*(q[3][2]-q[0][2])-(q[1][2]-q[0][2])*(q[3][0]-q[0][0]);f<0?A.q(...id):A.q(id[3],id[2],id[1],id[0])}}for(let i=0;i<N;i++)for(const t of[-1,1]){const p=Q(mix(-1,1,i/N),t),q=Q(mix(-1,1,(i+1)/N),t);wall([p[0],p[2]],[q[0],q[2]],36.5,p[1]+.02,CL(0x9fb4b4),GL(5,1.4),i*1.3,37.4)}for(const s of[-1,1]){const p=Q(s,-1),q=Q(s,1);for(const[a,b]of[[p,q],[q,p]])wall([a[0],a[2]],[b[0],b[2]],36.5,g+5.2,CL(0x9fb4b4),GL(5,1.4),0,37.4)}}
 // 家電量販店の大きな看板 (ヨドバシカメラ)
 const sg=(x,y,z,w,h,yaw,s,o)=>text(s,x,y,z,w,h,yaw,o);const ny=Math.atan2(.158,-.987);sg(511,87,126.2,64,11,ny,'ヨドバシカメラ',{bg:'#f6f6f2',fg:'#d5121c',glow:1.2});sg(500,75,124.4,30,6,ny,'カメラ・家電・時計',{bg:'#d5121c',fg:'#fff',glow:1.2});sg(560.6,84,165,40,9,Math.PI/2+.16,'ヨドバシカメラ',{bg:'#d5121c',fg:'#fff',glow:1.2});
 // 白いかまぼこ屋根のホール
 {const x0=462,x1=497,z0=-83,z1=-42,g=39;let pv=null;for(let i=0;i<=14;i++){const x=mix(x0,x1,i/14),t=i/7-1,p=[x,64.2+5*(1-t*t)];if(pv){A.quad([pv[0],pv[1],z0],[p[0],p[1],z0],[p[0],p[1],z1],[pv[0],pv[1],z1],CL(0xeef0ee),E(SHEET,0,0));for(const z of[z0,z1])A.quad([pv[0],64,z],[p[0],64,z],[p[0],p[1],z],[pv[0],pv[1],z],CL(0x23282b),E(PLAIN,0,0))}pv=p}}
 for(let i=0;i<7;i++)trees.push({x:520+i*7,z:70.6-(i%2)*1.2,ty:i%3?4:1,s:.6,a:i*2,v:.5});for(let i=0;i<8;i++)trees.push({x:516+i*6.4,z:53-i*.1,ty:i%2?4:1,s:.55,a:i*3,v:.6})}

// ==================== 市内のほかの目印 ====================
// 地図の建物の輪郭をそのまま使い、外観だけ実物の印象に寄せる
function named(blds){const pick=(x,z,R=45)=>{let b=null;for(const q of blds)if(Math.abs(q.cx-x)<R&&Math.abs(q.cz-z)<R&&!SKIP.has(q.i)&&(!b||q.area>b.area))b=q;if(b){SKIP.add(b.i)}return b},inset=(p,k)=>{const cx=p.reduce((a,q)=>a+q[0],0)/p.length,cz=p.reduce((a,q)=>a+q[1],0)/p.length;return p.map(q=>[mix(q[0],cx,k),mix(q[1],cz,k)])};
 const fins=(p,y0,y1,st,h,c,o=.18)=>{p=ccw(p);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=d2(...a,...b);if(l<1)continue;const nx=(b[1]-a[1])/l*o,nz=-(b[0]-a[0])/l*o,s=ccwOut(p,a,b,nx,nz);for(let y=y0;y<y1;y+=st)wall([a[0]+nx*s,a[1]+nz*s],[b[0]+nx*s,b[1]+nz*s],y,y+h,c,PAN)}},ccwOut=(p,a,b,nx,nz)=>inside(p,(a[0]+b[0])/2+nx,(a[1]+b[1])/2+nz)?-1:1;
 const cols=(p,y0,y1,st,w,c,o=.3)=>{p=ccw(p);for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],l=d2(...a,...b);if(l<4)continue;const n=Math.max(1,Math.round(l/st)),nx=(b[1]-a[1])/l*o,nz=-(b[0]-a[0])/l*o,s=ccwOut(p,a,b,nx,nz);for(let k=0;k<=n;k++){const x=mix(a[0],b[0],k/n)+nx*s,z=mix(a[1],b[1],k/n)+nz*s;A.box(x,(y0+y1)/2,z,w,y1-y0,w,c,{ak:PAN,au:[k,1]},Math.atan2(b[0]-a[0],b[1]-a[1]))}}};
 const tw=(x,z,h,f)=>{const b=pick(x,z);if(!b)return;if(RL.ids.has(b.i)&&h!==36){SKIP.delete(b.i);return}const g=b.g;b.y1=g+h;f(b.p,g,g+h,b)};
 // 高さ180mの超高層 / 30階建ての四角い塔
 tw(-155,460,24,(p,g,t,b)=>{ext(p,g-2,t,CL(0xd9d6cc),PAN,{yb:g});const c=[b.cx,b.cz],q=[[c[0]-24,c[1]-19],[c[0]-24,c[1]+19],[c[0]+24,c[1]+19],[c[0]+24,c[1]-19]],T=g+180;ext(q,t-1,T,CL(0x7fa3ad),GL(51,1.6),{yb:g});cols(q,t,T-2,8,.7,CL(0xe9ebe8),.25);for(const y of[g+60,g+120,T-6])fins(q,y,y+.1,9,3,CL(0xdfe2e0),.4);ext(inset(q,.25),T-1,T+7,CL(0xc8cccb),SHEET);solid(q,g,T);b.y1=t});
 tw(23,464,138,(p,g,t)=>{ext(p,g-2,t,CL(0x8a7a6b),GL(52,1.7),{yb:g});cols(p,g+6,t-4,3.4,.9,CL(0xc9b9a2),.2);fins(p,g+9,t-4,3.6,1.5,CL(0xc9b9a2),.12);fins(p,t-5,t-4,9,5,CL(0xc9b9a2),.35);ext(inset(p,.3),t-1,t+6,CL(0xbdb4a6),SHEET)});
 tw(-524,-397,91.8,(p,g,t)=>{ext(p,g-2,t,CL(0x6f97a0),GL(53,1.5),{yb:g});fins(p,g+8,t,3.6,.9,CL(0xe6e8e6));ext(inset(p,.3),t-1,t+5,CL(0xd0d3d2),SHEET)});
 tw(-90,274,88.7,(p,g,t)=>{ext(p,g-2,t,CL(0x7fa8b8),GL(54,1.6),{yb:g});cols(p,g,t,6.4,.5,CL(0xf0f1ee));ext(inset(p,.3),t-1,t+5,CL(0xd0d3d2),SHEET)});
 // 県庁: 横長の窓が並ぶ白い高層庁舎
 tw(-518,-896,89.8,(p,g,t)=>{ext(p,g-2,t,CL(0x5c6f78),GL(55,1.8),{yb:g});fins(p,g+4,t,4.1,2.1,CL(0xe3dfd3),.3);cols(p,g,t,14,1.4,CL(0xe3dfd3),.35);ext(inset(p,.35),t-1,t+8,CL(0xd9d5c9),PAN)});
 // メディアテーク風: 床板と、透明な壁ごしの網状の柱
 tw(-1088,-556,36,(p,g,t,b)=>{ext(p,g-1,t,CL(0xa9cbd0),GL(56,2.6),{yb:g});fins(p,g+5.2,t+.2,5.1,.42,CL(0xf0f2f0),.25);for(let i=0;i<9;i++){const x=mix(b.x0+7,b.x1-7,(i%5)/4),z=i<5?b.z1-5:b.z0+5;if(!inside(p,x,z))continue;for(let k=0;k<12;k++){const a=k/12*6.283,c=a+1.1;for(let y=t;y<t+4;y+=4)rod([x+Math.sin(a)*2.4,y-1,z+Math.cos(a)*2.4],[x+Math.sin(c)*2.4,y+4.5,z+Math.cos(c)*2.4],.10,CL(0xf4f5f3),MET,5)}}});
 // 老舗百貨店ふう2つ
 tw(-463,28,44.8,(p,g,t)=>{ext(p,g-2,g+6,CL(0x93a8a6),GL(57,2.2),{yb:g,roof:null});ext(p,g+6,t,CL(0xe8e2d2),WTL,{yb:g});cols(p,g,t,9,.9,CL(0xd8ccb2),.3);fins(p,g+6,g+6.1,9,1.4,CL(0x7c1f24),.8);fins(p,t-2,t-1,9,2,CL(0xd8ccb2),.5)});
 tw(-597,-516,48.8,(p,g,t)=>{ext(p,g-2,g+6,CL(0x93a8a6),GL(58,2.2),{yb:g,roof:null});ext(p,g+6,t,CL(0xefece4),PAN,{yb:g});fins(p,g+13,t-6,7,1.5,CL(0x8a9a9c),.12);fins(p,g+6,g+6.1,9,1.2,CL(0xa3182a),.8)})}
const WTL=[8,1.2,.5,0];

export function init(o){gh=o.gh;addSolid=o.add;A=new Geo({ak:4,au:2});GP=new Geo;west();deck();towers();east();named(o.blds);rims();EK.build(o);KO.build(o);AR.build(o);ME.build(o);TH.build(o);const g=new T.Group;const m=new T.Mesh(A.make(),M.arch);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;g.add(m);const p=new T.Mesh(GP.make(),M.glassPane);p.renderOrder=3;p.frustumCulled=false;g.add(p);for(const t of texts)g.add(t);o.group.add(g);A=GP=null}

// 屋内や国分町のモデル(eki.js, koku.js)と共用する道具。swap で書き込み先を切りかえる
export const swap=(a,p)=>{const o=[A,GP];A=a;GP=p;return o};
export const geo=()=>A,pane=()=>GP;
export {wall,cap,ext,rect,box,rod,strip,solid,line,post,rail,stairs,inside,ccw,arc,E as ku,DY,d2,TILE,PAN,STU,DECK,SHEET,PLAIN,MET,GL,EM,BR,WHT,BEI,DKM,STL};
