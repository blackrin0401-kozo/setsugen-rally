// 仙台駅の中: 2階コンコース、ステンドグラス、中央改札、3階(新幹線改札・牛たんの通り)、東西自由通路、改札内とホーム
// 改札・ステンドグラス・東口改札の位置は OpenStreetMap の座標どおり。牛たん通り・すし通り・みやげ処は実在の店名、ほかの店名と絵は創作
import {T,Geo,clamp,mix,hex,rng} from './util.js';
import * as M from './mats.js';
import * as K from './sendai.js';
import * as MK from './mikake.js';
import {look} from './mei.js';
import {Atlas,board,ZEN,DELA,YUJI} from './atlas.js';
export const F2=48.6,F3=55.6,TB=41.15,PL=42.2;
const C2=54.5,CA=66,C=hex,E=(k,u,v)=>({ak:k,au:[u,v]});
// 材質
export const FLO=[1,.9,.17,6],FLD=[2,.9,.17,6],SLT=v=>[0,v,.5,7],ROCK=v=>[0,v,.9,8],GOODS=s=>[s,1,.4,10],CEI=(k,w)=>[k,w,.7,11],LITE=k=>[-1,k,.4,12],GLZ=(s,w)=>[s,w,.05,1],PLN=[-1,1,.45,0],MT=[-1,1,.3,3];
const cWall=C(0xe9e4d8),cFlo=C(0xcfc5b4),cFlo2=C(0x8d8172),cWood=C(0xb98a56),cDk=C(0x26292b),cSt=C(0xb9bec0),cGr=C(0x0f7a43);
const yP=x=>mix(F2,45,clamp((x-380)/100));
let at,B,G;   // 絵、不透明、ガラス
// ---------- 自由通路の座標: s=西からの長さ, o=南へのずれ ----------
const ux=.9981,uz=.0613,PW=114,Pg=(s,o)=>[372+ux*s-uz*o,84.1+uz*s+ux*o],pz=(x,o)=>{const s=(x-372+uz*o)/ux;return 84.1+uz*s+ux*o};
export const entY=a=>a<0?(x,z)=>K.DY(z):(x,z)=>mix(K.DY(z),F2,clamp((x-327.9)/3.2));
export const eastBody=(pt,L)=>[[pt(0,0),pt(59.2,0),Pg(112.2,-8.2),Pg(112.2,-12.1),[457.3,pz(457.3,-12.1)],[461,20]],[pt(75.8,0),pt(L,0),[455,116],[456.3,pz(456.3,12.1)],Pg(112.2,12.1),Pg(112.2,8.2)]];
export function shell({ext,wall,BR,TILE,PAN,GL,SHEET}){const nz=pz(372,-12.1),sz=pz(372,12.1),n2=pz(441.8,-12.1),s2=pz(441.2,12.1),c=C(0xe6e3d8),onP=(a,b)=>a[0]===372&&b[0]===372;
 ext([[372,-90],[381,-90],[382,-76],[381,-51],[380,-42],[372,-42]],36,47.4,c,PAN);
 const N=[[372,-90],[381,-90],[382,-76],[381,-51],[376,-27],[395,-27],[392,37],[443,39],[441.8,n2],[372,nz]];ext(N,47.3,58,c,PAN,{yb:40,skip:onP});K.cap(N.slice(0,-2).concat([[442.4,60],[372,60]]),47.35,C(0x9a978e),PAN,-1);
 ext([[372,sz],[441.2,s2],[440,142],[372,148]],36,58,c,PAN,{skip:onP});K.solid([[372,sz],[441.2,s2],[440,142],[372,148]],36,63);
 ext([[374,40],[441,42],[440.4,n2-.1],[374,nz-.1]],58,63,BR,TILE);ext([[374,sz+.1],[440,s2+.1],[438,140],[374,146]],58,63,BR,TILE);
 wall([443,39],[441.9,n2-2],50,55,C(0x7f9496),GL(9,2.4),0,50)}
// ガラスの正面。自動ドアのところは開いている
const doors={'-30':[[-16,-12],[-10,-6]],34:[[36,39.4],[41.3,45],[47,50.7],[52.6,56]],92:[[94.4,97.4],[100.3,103.7]]};
export const glassWall=(a,b,y0,y1,o=[],{x3=1.8,h=2.7,fr=C(0x8f979a)}={})=>{// a→b の途中 o=[[s0,s1]] は出入口
 const L=K.d2(...a,...b),P=s=>[mix(a[0],b[0],s/L),mix(a[1],b[1],s/L)],gp=K.pane(),q=(s,t,u,v)=>{const p=P(s),r=P(t);gp.quad([p[0],u,p[1]],[r[0],u,r[1]],[r[0],v,r[1]],[p[0],v,p[1]],[1,1,1])};let s=0;const V=(s,y0_=y0)=>{const p=P(s);K.rod([p[0],y0_,p[1]],[p[0],y1,p[1]],.05,fr,MT,4)},H=(s,t,y)=>{const p=P(s),r=P(t);K.rod([p[0],y,p[1]],[r[0],y,r[1]],.05,fr,MT,4)};
 for(const[p,r]of[...o,[L,L]]){if(p>s+.1){const n=Math.max(1,Math.round((p-s)/x3));for(let i=0;i<n;i++){q(mix(s,p,i/n),mix(s,p,(i+1)/n),y0,y1);V(mix(s,p,i/n))}V(p);H(s,p,y0+.05);const c=P(s),d=P(p);K.line([c,d],y0-.5,y1)}if(r>p){q(p,r,y0+h,y1);V(p);V(r)}s=r}H(0,L,y1-.05);H(0,L,y0+h)};
export function front(a,b,yf,h){glassWall([331.2,a],[331.2,b],yf-.5,yf+h,(doors[a]||[]).map(([p,q])=>[p-a,q-a]),{h:3.1})}
export function eastFront(pt){glassWall(pt(59.2,0),pt(75.8,0),45,51,[[2.2,6],[10.6,14.4]],{h:2.9});const a=pt(59.2,0),b=pt(75.8,0);K.wall(a,b,51,61,C(0xb8c4c4),K.GL(78,1.8),0,51)}

// ---------- 小道具 ----------
const fl=(p,y,c,k,{t=.9,cl=null,cc=C(0xf0eee8)}={})=>{const Y=typeof y==='function'?y:()=>y,xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);K.plats.push({p,y:Y,in:1,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});K.cap(p,Y,c,k);if(cl)K.cap(p,(x,z)=>Y(x,z)-t,cc,cl,-1)};
const R=(x0,z0,x1,z1)=>[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
const bx=(x0,y0,z0,x1,y1,z1,c,k=PLN)=>K.box(x0,y0,z0,x1,y1,z1,c,k),sol=(x0,z0,x1,z1,y0,y1)=>K.solid(R(x0,z0,x1,z1),y0,y1);
// 見る人の右=u, 奥=v の局所座標
export const frame=(ox,oz,dx,dz)=>(u,v)=>[ox-dz*u+dx*v,oz+dx*u+dz*v];
export const lb=(f,u0,v0,u1,v1,y0,y1,c,k=PLN)=>{const p=[f(u0,v0),f(u1,v0),f(u1,v1),f(u0,v1)];K.ext(p,y0,y1,c,k,{roof:k[3]>=6?PLN:k,rc:c});K.cap(p,y0,c,PLN,-1);return p};
const sign=(key,a,b,y0,y1,o={},px=0)=>{const w=K.d2(...a,...b),h=y1-y0,s=px||Math.min(105,620/w);const uv=at.add('t'+key+(o.b||'')+(o.vert||0)+w.toFixed(1),w*s,h*s,o.draw||board(o.s??key,o));at.quad(a,b,y0,y1,uv,o.day??.55,o.night??.75,o.back)};
// 吊り下げ案内: 緑の帯のある駅の表示
const guide=(L,sub,b='#0f3d2a',f='#fff')=>(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);g.fillStyle=f;g.textAlign='left';let x=h*.25;for(const t of L){if(t==='→'||t==='←'||t==='↑'){g.save();g.translate(x+h*.32,h*.5);g.rotate(t==='→'?0:t==='←'?Math.PI:-Math.PI/2);g.lineWidth=h*.10;g.strokeStyle=f;g.beginPath();g.moveTo(-h*.26,0);g.lineTo(h*.24,0);g.moveTo(h*.02,-h*.22);g.lineTo(h*.25,0);g.lineTo(h*.02,h*.22);g.stroke();g.restore();x+=h*.85;continue}g.font=`900 ${h*.46}px ${ZEN}`;g.fillText(t,x,h*.38);const m=g.measureText(t).width;const e=sub[t];if(e){g.font=`700 ${h*.21}px ${ZEN}`;g.fillText(e,x,h*.80)}x+=m+h*.45}};
const EN={'新幹線':'Shinkansen','中央改札':'Central Gate','東口':'East Exit','西口':'West Exit','地下鉄':'Subway','きっぷうりば':'Tickets','お手洗い':'Restrooms','在来線':'JR Lines','観光案内':'Tourist Info.','牛たん通り':'Gyutan Street','3階':'3F','2階':'2F','仙石線':'Senseki Line','駅ビル':'Shopping','バスのりば':'Bus','タクシー':'Taxi','東口改札':'East Gate','南口改札':'South Gate','のりば':'Platforms'};
const hang=(L,x,z,w,yaw,y,b)=>{const dx=Math.sin(yaw),dz=Math.cos(yaw),h=.72,r=[dz*w/2,-dx*w/2],a=[x-r[0]+dx*.08,z-r[1]+dz*.08],c=[x+r[0]+dx*.08,z+r[1]+dz*.08],a2=[x-r[0]-dx*.08,z-r[1]-dz*.08],c2=[x+r[0]-dx*.08,z+r[1]-dz*.08];const uv=at.add('g'+L.join('')+w+(b||''),w*88,h*88,guide(L,EN,b));at.quad(a,c,y,y+h,uv,.55,.6);at.quad(c2,a2,y,y+h,uv,.55,.6);K.ext([a,c,c2,a2],y-.04,y+h+.04,cDk,PLN);for(const s of[-.4,.4])K.rod([x+dz*w*s,y+h,z-dx*w*s],[x+dz*w*s,y+h+1.8,z-dx*w*s],.02,cSt,MT,4)};
// 発車標 (LED)
const led=(ttl,rows,tb='#0c6b3f')=>(g,w,h)=>{g.fillStyle='#07090a';g.fillRect(0,0,w,h);const n=rows.length+1,q=h/n;g.fillStyle=tb;g.fillRect(0,0,w,q*.92);g.textAlign='left';g.fillStyle=tb==='#f0f0ea'?'#151515':'#fff';g.font=`900 ${q*.6}px ${ZEN}`;g.fillText(ttl,w*.02,q*.5);rows.forEach((r,i)=>{const y=q*(i+1.5);const cs=['#ffb03a','#7dff6a','#ffb03a','#ff6a4a'],xs=[.02,.30,.52,.86];g.font=`700 ${q*.62}px ${ZEN}`;r.forEach((t,k)=>{g.fillStyle=cs[k%4];g.save();g.translate(w*xs[k],y);const m=g.measureText(t).width,mw=w*((xs[k+1]||.99)-xs[k])-4;if(m>mw)g.scale(mw/m,1);g.fillText(t,0,0);g.restore()})})};
// 店。f=(u,v)、間口w、奥行d。中へ入れる
const SH={gift:[0x7d1f1c,'#7d1f1c','#fff'],sweet:[0x2f7d3b,'#e9f3dc','#1f6b2e'],bento:[0x2a2422,'#1c1816','#ffd9a0'],cafe:[0x3b2a20,'#f3ead9','#3b2a20'],wear:[0x3a4046,'#f4f4f2','#222'],book:[0x1f3f5f,'#1d3d5e','#fff'],drug:[0xd8dde0,'#e8f1ff','#1a4fa0'],flower:[0x35543a,'#fff','#35543a'],conv:[0xe9ecea,'#157a50','#fff']};
let sd=1;
function shop(f,w,d,y,h,type,name,{sub='',top=1,open=1}={}){const Y=typeof y==='function'?y:()=>y,m=f(w/2,0),yf=Y(...m),[wc,b,fg]=SH[type],R_=rng(sd++*7+3),W=C(wc);
 // 壁・天井
 K.wall(f(0,d),f(w,d),yf,yf+h,C(0xffffff),type==='wear'||type==='cafe'?SLT(.14):GOODS(sd),0,yf);if(type==='wear'||type==='cafe'){K.wall(f(0,d-.02),f(w,d-.02),yf+h*.62,yf+h,cWall,PLN)}
 for(const u of[0,w])K.wall(f(u,0),f(u,d),yf,yf+h,type==='gift'||type==='sweet'?C(0xffffff):cWall,type==='gift'||type==='sweet'||type==='conv'||type==='drug'?GOODS(sd+u):PLN,0,yf);
 K.cap([f(0,0),f(w,0),f(w,d),f(0,d)],yf+h,C(0xf3f0ea),CEI(1.6,2.4),-1);for(const u of[.0,w])lb(f,u-.12,-.05,u+.12,.3,yf,yf+h,W);
 // 欄間の看板
 lb(f,0,-.12,w,.05,yf+h-.95,yf+h,W);sign(name,f(.15,-.14),f(w-.15,-.14),yf+h-.9,yf+h-.06,{b,f:fg,sub,font:type==='gift'||type==='bento'?YUJI:type==='sweet'?DELA:ZEN,day:.7,night:.8});
 // 中の台
 const T_=(u0,v0,u1,v1,hh,c,k)=>{const p=lb(f,u0,v0,u1,v1,yf,yf+hh,c,k||PLN);K.solid(p,yf-.3,yf+hh)};
 if(type==='gift'||type==='sweet'||type==='bento'||type==='conv'||type==='drug'||type==='book'){const n=Math.max(1,Math.floor((w-1.2)/2.4));for(let i=0;i<n;i++){const u=.7+i*(w-1.2)/n;T_(u,.55,u+1.75,1.35,.82,cWood);for(let k=0;k<9;k++){const a=u+.1+(k%3)*.55,q=.6+(k/3|0)*.24,hh=.10+R_()*.22;const cc=C([0xb3202a,0xf0ead8,0x2f6f9f,0xe7b43a,0x3d8a4a,0xd97aa0,0x5a3a78][R_()*7|0]);lb(f,a,q,a+.46,q+.2,yf+.82,yf+.82+hh,cc)}}
  if(d>3.4){T_(w-2.4,d-1.5,w-.4,d-.9,1.02,C(0xe6e0d4));lb(f,w-1.6,d-1.3,w-1.25,d-1.1,yf+1.02,yf+1.34,cDk)}}
 else if(type==='cafe'){T_(.5,d-1.7,w-.5,d-1.05,1.05,cWood,SLT(.12));sign('MENU'+name,f(.8,d-.06),f(w-.8,d-.06),yf+h*.64,yf+h*.92,{b:'#26201c',f:'#f3e6cf',s:'珈琲 ・ 紅茶 ・ ずんだラテ',day:.6,night:.7});for(let i=0;i<Math.floor(w/2);i++){const p=f(1+i*2,1);K.rod([p[0],yf,p[1]],[p[0],yf+.7,p[1]],.04,cDk,MT,5);K.rod([p[0],yf+.7,p[1]],[p[0],yf+.74,p[1]],.36,cWood,PLN,12);K.cap(K.arc(...p,.36,0,6.28,12).slice(0,-1),yf+.745,cWood,PLN);K.post(...p,.35,yf-.2,yf+.75);for(const s of[-.6,.6]){const q=f(1+i*2+s,1);K.rod([q[0],yf,q[1]],[q[0],yf+.44,q[1]],.17,C(0x4a3528),PLN,8);K.cap(K.arc(...q,.18,0,6.28,8).slice(0,-1),yf+.445,C(0x4a3528),PLN)}}}
 else if(type==='wear'){for(let i=0;i<Math.floor((w-1)/2);i++){const u=.8+i*2;const p=f(u,1.6),q=f(u+1.4,1.6);K.rod([p[0],yf+1.35,p[1]],[q[0],yf+1.35,q[1]],.02,cSt,MT,4);for(const e of[p,q])K.rod([e[0],yf,e[1]],[e[0],yf+1.35,e[1]],.02,cSt,MT,4);for(let k=0;k<11;k++){const c=C([0x23272c,0x7b8a96,0xd8d2c4,0x5b2f2a,0x2f4358,0xb08a5a,0x4f5b45][R_()*7|0]);lb(f,u+.08+k*.115,1.38,u+.13+k*.115,1.82,yf+.62+R_()*.1,yf+1.31,c)}K.line([p,q],yf,yf+1.3)}}
 else if(type==='flower'){for(let i=0;i<w*3;i++){const p=f(.4+R_()*(w-.8),.3+R_()*(d-1)),h_=.3+R_()*.5;K.rod([p[0],yf,p[1]],[p[0],yf+h_*.6,p[1]],.12,C(0xa9b0ae),MT,8);for(let k=0;k<5;k++)B.ball(p[0]+(R_()-.5)*.3,yf+h_+R_()*.25,p[1]+(R_()-.5)*.3,.08,.08,.08,C([0xd8405a,0xf2d14a,0xffffff,0xe78ab0,0x8f6ac0][R_()*5|0]),{ak:PLN,au:[0,0]},6,4)}}
 K.line([f(0,0),f(0,d)],yf-.5,yf+h);K.line([f(w,0),f(w,d)],yf-.5,yf+h);K.line([f(0,d),f(w,d)],yf-.5,yf+h)}
// 改札機の列。f の v 方向に通り抜ける
function gates(f,n,y,{booth=1,col=0x0f7a43}={}){const Y=typeof y==='function'?y:()=>y,p=1.02;for(let i=0;i<=n;i++){const u=i*p,q=f(u+.12,.95),yy=Y(...q);const b=[f(u,0),f(u+.26,0),f(u+.26,1.9),f(u,1.9)],hh=v=>.8+.27*Math.sin(Math.PI*clamp((v+.25)/2.4,0,1));for(let k=0;k<8;k++){const v0=k*.2375,v1=v0+.2375,h=hh(v0+.119);lb(f,u+.02,v0,u+.24,v1,yy,yy+h,C(0x8b8c88),MT);lb(f,u,v0,u+.26,v1,yy+h,yy+h+.07,C(0x17191a))}K.solid(b,yy-.4,yy+1);lb(f,u+.05,.1,u+.21,.3,yy+hh(.2)+.07,yy+hh(.2)+.1,C(0x35b9e8),LITE(.8));lb(f,u+.05,1.6,u+.21,1.8,yy+hh(1.7)+.07,yy+hh(1.7)+.1,C(0x35b9e8),LITE(.8));lb(f,u+.005,.22,u+.255,.62,yy+.42,yy+.72,C(0x1fa35a));lb(f,u+.005,1.28,u+.255,1.68,yy+.42,yy+.72,C(0x1fa35a));if(i<n){for(const s of[0,1]){const h=u+(s?p-.02:.26);lb(f,h-.02,.55,h+.02,.95,yy+.38,yy+.76,C(0x2fbf6a))}const a=f(u+.03,-.012),e=f(u+.23,-.012);at.quad(a,e,yy+.4,yy+.62,at.add('ar'+(i%3===2),40,44,(g,w,h)=>{g.fillStyle='#111';g.fillRect(0,0,w,h);g.fillStyle=i%3===2?'#ff3b2f':'#35e06a';g.font=`900 ${h*.9}px ${ZEN}`;g.fillText(i%3===2?'×':'↑',w/2,h*.55)}),.9,.9)}}
 if(booth){const u=n*p+.5,y0=Y(...f(u,1));const b=lb(f,u,-.2,u+3.4,2.2,y0,y0+1.05,C(0xd9d6cc));K.solid(b,y0-.4,y0+3);lb(f,u,-.2,u+3.4,2.2,y0+2.55,y0+2.75,C(col));const g=K.pane(),q=[f(u,-.2),f(u+3.4,-.2),f(u+3.4,2.2),f(u,2.2)];for(let i=0;i<4;i++){const a=q[i],e=q[(i+1)%4];g.quad([a[0],y0+1.05,a[1]],[e[0],y0+1.05,e[1]],[e[0],y0+2.55,e[1]],[a[0],y0+2.55,a[1]],[1,1,1]);K.rod([a[0],y0+1,a[1]],[a[0],y0+2.6,a[1]],.05,cSt,MT,4)}sign('有人改札',f(u+.4,-.22),f(u+3,-.22),y0+2.1,y0+2.5,{b:'#0f7a43',f:'#fff'})}}
// エスカレーター: 下a → 上b。階段 st 幅 と左右1本ずつ
function esc(a,b,ya,yb,{st=2.4}={}){const L=K.d2(...a,...b),dx=(b[0]-a[0])/L,dz=(b[1]-a[1])/L,P=(s,o)=>[a[0]+dx*s-dz*o,a[1]+dz*s+dx*o];const y=(x,z)=>mix(ya,yb,clamp(((x-a[0])*dx+(z-a[1])*dz)/L));K.stairs(b,a,st,yb,ya,{side:0});
 for(const s of[-1,1]){const o=s*(st/2+.85),w=.52,p=[P(0,o-.75),P(0,o+.75),P(L,o+.75),P(L,o-.75)],xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);K.plats.push({p,y,in:1,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)});const q=(s_,o_,h)=>{const e=P(s_,o_);return[e[0],mix(ya,yb,s_/L)+h,e[1]]},SL=Math.hypot(L,yb-ya);
  B.quad(q(0,o-w,.05),q(0,o+w,.05),q(L,o+w,.05),q(L,o-w,.05),C(0xaab0b2),[E([0,s*1.1,.3,9],-w,0),E([0,s*1.1,.3,9],w,0),E([0,s*1.1,.3,9],w,SL),E([0,s*1.1,.3,9],-w,SL)]);
  for(const e of[o-w-.12,o+w+.12]){B.quad(q(0,e,-.9),q(L,e,-.9),q(L,e,.28),q(0,e,.28),C(0xc9cdce),E(MT,0,0));G.quad(q(.3,e,.28),q(L-.3,e,.28),q(L-.3,e,.95),q(.3,e,.95),[1,1,1]);K.rod(q(-.3,e,.98),q(L+.3,e,.98),.055,C(0x141618),PLN,7);for(const t of[.35,.65,1]){const c=P(L*(t-.35),e),d=P(L*t,e);K.line([c,d],mix(ya,yb,Math.max(0,t-.35))-.5,mix(ya,yb,t)+1)}}
  B.quad(q(0,o-w-.12,-.9),q(0,o+w+.12,-.9),q(L,o+w+.12,-.9),q(L,o-w-.12,-.9),C(0xd6d8d6),E(MT,0,0))}}
// 券売機
function vending(f,n,y){for(let i=0;i<n;i++){const u=i*1.05;const b=lb(f,u,0,u+.98,.7,y,y+1.95,C(i%4===3?0x1f8a55:0x34424a));const uv=at.add('tvm'+(i%4===3),200,390,(g,w,h)=>{const gr=i%4===3;g.fillStyle=gr?'#1f8a55':'#3a474f';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`900 26px ${ZEN}`;g.fillText(gr?'指定席':'きっぷ',w/2,34);g.fillStyle='#bfe6ff';g.fillRect(24,64,w-48,110);g.fillStyle='#1c5b8a';for(let k=0;k<12;k++)g.fillRect(32+k%4*36,72+(k/4|0)*34,30,26);g.fillStyle='#16191b';g.fillRect(24,190,90,26);g.fillRect(24,232,120,40);g.fillStyle='#e7c12c';g.fillRect(126,190,40,26);g.fillStyle='#22282c';g.fillRect(0,300,w,90)});at.quad(f(u,-.01),f(u+.98,-.01),y,y+1.95,uv,.5,.55)}const e=n*1.05;K.solid([f(0,0),f(e,0),f(e,.7),f(0,.7)],y-.3,y+2)}
const plant=(x,z,y,s=1.4,ty=4,h=.55)=>{const p=K.arc(x,z,s,0,6.283,18).slice(0,-1);K.ext(p,y-.1,y+h,C(0xb7a58c),K.PAN,{roof:null});K.cap(p,y+h-.03,C(0x5a6438),[3,2,.95,0]);K.rod([x,y+h,z],[x,y+h+.02,z],s+.12,C(0x9c7b52),PLN,20);K.solid(p,y-.3,y+h+.1);K.trees.push({x,z,y:y+h-.1,ty,s:.8,a:x+z,v:.5})};
const bench=(f,w,y)=>{lb(f,0,0,w,.45,y+.40,y+.46,cWood);for(const u of[.12,w-.2])lb(f,u,.05,u+.08,.4,y,y+.4,cDk);K.solid([f(0,0),f(w,0),f(w,.45),f(0,.45)],y-.2,y+.45)};
const walk=(p,yy,w=3)=>{const e={p,arc:1,plat:1,yy:yy+1,cum:[0],w,s:1,c:9,n:-1};for(let j=1;j<p.length;j++)e.cum.push(e.cum[j-1]+K.d2(...p[j],...p[j-1]));e.len=e.cum.at(-1);K.walks.push(e)};

// ---------- ステンドグラス (自作の絵): 騎馬の武将と七夕飾り、広瀬川と青葉山 ----------
function stained(g,w,h){const c=document.createElement('canvas');c.width=w;c.height=h;const a=c.getContext('2d');const gr=a.createLinearGradient(0,0,0,h);gr.addColorStop(0,'#1d4fa8');gr.addColorStop(.35,'#4b9fd8');gr.addColorStop(.6,'#f6d57a');gr.addColorStop(1,'#e98b3a');a.fillStyle=gr;a.fillRect(0,0,w,h);
 a.fillStyle='#ffe9a0';a.beginPath();a.arc(w*.5,h*.34,h*.20,0,7);a.fill();a.fillStyle='#2f7d4a';a.beginPath();a.moveTo(0,h*.66);for(let i=0;i<=10;i++)a.lineTo(w*i/10,h*(.60+.07*Math.sin(i*1.7)));a.lineTo(w,h);a.lineTo(0,h);a.fill();a.fillStyle='#1b5a3a';a.beginPath();a.moveTo(0,h*.78);for(let i=0;i<=10;i++)a.lineTo(w*i/10,h*(.75+.05*Math.sin(i*2.3+1)));a.lineTo(w,h);a.lineTo(0,h);a.fill();a.fillStyle='#3f8fd6';a.beginPath();a.moveTo(0,h*.90);a.bezierCurveTo(w*.3,h*.80,w*.6,h*1.0,w,h*.86);a.lineTo(w,h);a.lineTo(0,h);a.fill();
 // 七夕の吹き流し
 const co=['#d8203a','#f2c21c','#e9569a','#2fa36a','#7b4ac0','#f06a1c','#2a78d0','#f4f0e2'];for(let i=0;i<12;i++){const x=w*(i<6?.03+i*.055:.70+(i-6)*.055),y=h*(.05+.05*(i%3));a.fillStyle=co[i%8];a.beginPath();a.arc(x,y+h*.05,h*.055,0,7);a.fill();for(let k=0;k<5;k++){a.fillStyle=co[(i+k+1)%8];a.beginPath();a.moveTo(x-h*.05+k*h*.022,y+h*.10);a.lineTo(x-h*.028+k*h*.022,y+h*.10);a.lineTo(x-h*.026+k*h*.026,y+h*(.40+.05*(k%2)));a.lineTo(x-h*.055+k*h*.026,y+h*(.42+.05*(k%2)));a.fill()}}
 // 騎馬の武将
 a.save();a.translate(w*.5,h*.60);a.scale(h/520,h/520);a.fillStyle='#5a2f1e';a.beginPath();a.ellipse(0,40,120,52,0,0,7);a.fill();a.beginPath();a.moveTo(60,10);a.quadraticCurveTo(95,-60,132,-104);a.lineTo(150,-122);a.lineTo(156,-104);a.quadraticCurveTo(176,-92,206,-58);a.lineTo(198,-40);a.lineTo(178,-44);a.quadraticCurveTo(152,-62,150,-40);a.quadraticCurveTo(140,20,112,58);a.fill();a.fillStyle='#2a1510';a.beginPath();a.moveTo(134,-108);a.quadraticCurveTo(84,-60,64,0);a.lineTo(84,-6);a.quadraticCurveTo(104,-60,140,-96);a.fill();a.fillStyle='#5a2f1e';for(const[x,k]of[[-95,-10],[-60,8],[70,14],[105,-34]]){a.beginPath();a.moveTo(x-14,60);a.lineTo(x+16,60);a.lineTo(x+10+k,165);a.lineTo(x-8+k,165);a.fill()}a.beginPath();a.moveTo(-110,20);a.quadraticCurveTo(-170,40,-160,120);a.quadraticCurveTo(-140,70,-105,60);a.fill();a.fillStyle='#c8202c';a.fillRect(-46,-4,90,44);a.fillStyle='#1c2338';a.beginPath();a.moveTo(-42,10);a.lineTo(-34,-86);a.lineTo(34,-86);a.lineTo(46,10);a.fill();a.fillStyle='#2f3c66';for(const s of[-1,1]){a.beginPath();a.ellipse(s*46,-62,20,30,s*.3,0,7);a.fill()}a.fillStyle='#e9c79a';a.beginPath();a.arc(4,-108,20,0,7);a.fill();a.fillStyle='#14182a';a.beginPath();a.arc(2,-118,30,Math.PI,0);a.lineTo(40,-104);a.lineTo(-36,-104);a.fill();a.strokeStyle='#ffd84a';a.lineWidth=11;a.beginPath();a.arc(-6,-186,66,.45,1.95);a.stroke();a.strokeStyle='#caa24a';a.lineWidth=7;a.beginPath();a.moveTo(40,-40);a.lineTo(120,-6);a.stroke();a.restore();
 // 小さな色ガラスに割って鉛の線を入れる
 const src=a.getImageData(0,0,w,h).data,out=g.createImageData?new ImageData(w,h):null,s=h/27,nx=Math.ceil(w/s)+2,ny=Math.ceil(h/s)+2,rr=rng(8),P=[];for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)P.push([(i-.5+(rr()-.5)*.8)*s,(j-.5+(rr()-.5)*.8)*s,.78+rr()*.4]);
 const col=P.map(p=>{const x=clamp(p[0]|0,0,w-1),y=clamp(p[1]|0,0,h-1),i=(y*w+x)*4;return[src[i]*p[2],src[i+1]*p[2],src[i+2]*p[2]]});
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const ci=Math.floor(x/s+.5),cj=Math.floor(y/s+.5);let a1=1e9,a2=1e9,b=0;for(let j=Math.max(0,cj-1);j<=Math.min(ny-1,cj+2);j++)for(let i=Math.max(0,ci-1);i<=Math.min(nx-1,ci+2);i++){const k=j*nx+i,d=(P[k][0]-x)**2+(P[k][1]-y)**2;if(d<a1){a2=a1;a1=d;b=k}else if(d<a2)a2=d}const o=(y*w+x)*4,e=Math.sqrt(a2)-Math.sqrt(a1)<s*.075?.10:1,i0=o,mixk=.35;for(let k=0;k<3;k++)out.data[o+k]=(col[b][k]*(1-mixk)+src[i0+k]*mixk)*e;out.data[o+3]=255}
 const c2=document.createElement('canvas');c2.width=w;c2.height=h;c2.getContext('2d').putImageData(out,0,0);g.drawImage(c2,0,0)}

// ==================== 2階コンコース ====================
function hall(){const X0=331.3,X1=369.6,Z0=-50,Z1=130;
 // 床。通り道に濃い帯
 fl(R(X0-.1,Z0,X1+2.5,Z1),F2,cFlo,FLO);for(const[a,b,c,d]of[[338,-50,339.2,130],[362.2,-50,363.4,130],[X0,30.2,X1,31.4],[X0,54,X1,55.2],[X0,83.4,X1,84.6]])K.cap(R(a,b,c,d),F2+.006,cFlo2,FLD);
 for(let i=0;i<9;i++){const z=-44+i*19.5;K.cap([[X0+1,z],[X0+2.1,z],[X1-2.4,z+13],[X1-3.5,z+13]],F2+.008,i%2?C(0x6d6a66):C(0x8c8880),FLD)}
 // 点字ブロック
 for(const[a,b,c,d]of[[366.9,31,367.2,55],[X0,45.8,368,46.1],[350.3,46,350.6,112],[X0,99.8,350.3,100.1],[350.5,83.9,371,84.2]])K.cap(R(a,b,c,d),F2+.012,C(0xd9a514),PLN);
 // 壁
 const W=(a,b,y0,y1,c=cWall,k=PLN)=>K.wall(a,b,y0,y1,c,k,0,y0),wl=(x,z0,z1,y0,y1,c,k)=>W([x,z0],[x,z1],y0,y1,c,k);
 for(const[a,b]of[[Z0,-30],[8,34],[58,92],[112,Z1]]){wl(X0,a,b,F2,F3+.0,cWall,[1,2.4,.3,6]);K.line([[X0,a],[X0,b]],F2-.5,F3)}wl(X0,-61,130,F3,CA,cWall);W([X0,Z0],[X1,Z0],F2,F3);K.line([[X0,Z0],[X1,Z0]],F2-.5,F3);
 // 東の壁: 改札と自由通路の口をあける
 for(const[a,b]of[[Z0,30.5],[55.5,75.9],[92.4,Z1]]){wl(X1,a,b,F2,C2,cWall,[1,2.4,.3,6]);K.line([[X1,a],[X1,b]],F2-.5,C2)}wl(X1,-61,Z1,F3,CA,cWall);wl(X1,30.5,55.5,F2+3.6,F3,cWall);for(const z of[75.9,92.4])W([X1,z],[372.3,z],F2,C2+.9);K.cap(R(X1,75.9,372.3,92.4),C2+.3,C(0xf4f2ec),CEI(1.4,3),-1);
 // 2階の天井 = 3階の床の裏
 // 柱
 for(const x of[341,359])for(let z=-44;z<128;z+=12){const at3=z>22&&z<62,t=at3?CA:C2+.2;if(x===341&&z>34&&z<50)continue;bx(x-.45,F2,z-.45,x+.45,t,z+.45,C(0xeeeae0),[1,1.5,.22,6]);bx(x-.5,F2,z-.5,x+.5,F2+.25,z+.5,cDk);sol(x-.45,z-.45,x+.45,z+.45,F2-.3,t);if(!at3&&!(x===341&&z>60))bx(x-.45,F3,z-.45,x+.45,CA,z+.45,C(0xeeeae0),[1,1.5,.22,6]),at3||x===341&&z>60||sol(x-.45,z-.45,x+.45,z+.45,F3-.3,CA)}
 K.cap(R(X0,-61,X1,Z1),CA,C(0xf4f1ea),CEI(2.4,4),-1);for(let z=24;z<62;z+=3.1)bx(X0,CA-1.1,z,X1,CA-.3,z+.22,cWood,SLT(.5));
 // ---- ステンドグラス: 中央改札と向かい合う ----
 {const x=336.1,z0=36.2,z1=46.2;bx(x-.5,F2,z0,x,F2+6.6,z1,C(0x5a5148),[6,2,.4,0]);sol(x-.5,z0,x,z1,F2-.3,F2+6.6);bx(x,F2,z0+.6,x+.7,F2+.5,z1-.6,C(0x7d7266),[6,2,.4,0]);const uv=at.add('stained',1300,884,stained);at.quad([x+.06,z1-1.2],[x+.06,z0+1.2],F2+1.15,F2+6.3,uv,1.05,1.05);for(const z of[z0+1.1,z1-1.1])bx(x,F2+1.05,z-.12,x+.16,F2+6.4,z+.12,C(0x8a6a3a),MT);for(const y of[1.0,6.3])bx(x,F2+y,z0+1,x+.16,F2+y+.14,z1-1,C(0x8a6a3a),MT);sign('杜と七夕',[x+.72,42.6],[x+.72,39.8],F2+.1,F2+.42,{b:'#3a332c',f:'#e8d8b0',font:YUJI})}
 // ---- 中央改札 ----
 const f=frame(X1-1.3,31,1,0);gates(f,19,F2,{});{const y=F2+3.35,xx=X1-1.24;bx(X1-1.2,y,30.6,X1-.6,y+3.5,55.4,C(0xe8dfcf));bx(X1-1.23,y-.1,30.6,X1-.7,y+1.35,55.4,C(0x141616));
  sign('kippu',[xx,31],[xx,36.2],y+.04,y+1.12,{draw:(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);g.fillStyle='#151515';g.font=`900 ${h*.6}px ${ZEN}`;g.fillText('←',w*.11,h*.5);g.fillRect(w*.2,h*.16,h*.68,h*.68);g.fillStyle='#fff';g.fillRect(w*.2+h*.09,h*.25,h*.22,h*.4);g.beginPath();g.arc(w*.2+h*.47,h*.36,h*.09,0,7);g.fill();g.fillRect(w*.2+h*.37,h*.48,h*.21,h*.33);g.fillStyle='#151515';g.textAlign='left';g.font=`700 ${h*.42}px ${ZEN}`;g.fillText('きっぷうりば',w*.38,h*.36);g.font=`700 ${h*.26}px ${ZEN}`;g.fillText('Tickets',w*.38,h*.76);g.textAlign='center'},day:1,night:1},100);
  sign('jrc',[xx,36.3],[xx,55],y+.04,y+1.12,{draw:(g,w,h)=>{g.fillStyle='#12a03e';g.fillRect(0,0,w,h);g.fillStyle='#fff';g.font=`900 ${h*.42}px ${ZEN}`;g.fillText('JR線中央口改札',w*.5,h*.34);g.font=`700 ${h*.22}px ${ZEN}`;g.fillText('JR Line Central Gate',w*.5,h*.73)},day:1,night:1},70);
  // 奥の発車標: 白い見出しの下に橙と緑の字、あいだに丸い時計
  const T1=[['東北本線 上り 岩沼・白石方面',[['普通','12:18','白石','3'],['快速','12:31','福島','1'],['普通','12:47','岩沼','3']]],['東北本線 下り 小牛田・利府方面',[['普通','12:22','小牛田','5'],['普通','12:40','利府','4'],['快速','12:55','一ノ関','5']]],['仙山線・仙石東北ライン',[['快速','12:20','山形','7'],['普通','12:35','愛子','8'],['特別快速','12:51','石巻','6']]]],x1=X1+6.5;T1.forEach(([t,r],i)=>{const z=31.2+i*8.05;bx(x1+.03,F2+2.75,z-.1,x1+.35,F2+4.35,z+6.7,C(0x17191a));sign('led'+i,[x1,z],[x1,z+6.6],F2+2.85,F2+4.25,{draw:led(t,r,'#f0f0ea'),day:.95,night:.95},110);if(i<2)sign('clk',[x1,z+6.8],[x1,z+7.85],F2+3.05,F2+4.1,{draw:(g,w,h)=>{g.fillStyle='#17191a';g.fillRect(0,0,w,h);g.fillStyle='#d9e23a';g.beginPath();g.arc(w/2,h/2,w*.44,0,7);g.fill();g.strokeStyle='#111';g.lineWidth=w*.05;for(const[a,l]of[[-1.2,.24],[.6,.36]]){g.beginPath();g.moveTo(w/2,h/2);g.lineTo(w/2+Math.cos(a)*w*l,h/2+Math.sin(a)*w*l);g.stroke()}},day:1,night:1},110)});
  // 改札のすぐ内側は、銅色にひかる低めの天井
  K.cap(R(X1+.2,28.1,391.4,55.4),53.3,C(0xc79a78),CEI(1.5,3.4),-1)}
 // 改札の右: 券売機と路線図
 vending(frame(X1-.75,57.2,1,0),15,F2);sign('運賃表',[X1-.05,57.4],[X1-.05,73],F2+2.3,F2+4.6,{draw:(g,w,h)=>{g.fillStyle='#f5f6f4';g.fillRect(0,0,w,h);const r=rng(4);const L=[['#2f9a4e',.5,0],['#c0502c',.35,-.35],['#1c6fb5',.72,.3],['#d8a01c',.6,-.2],['#7a4ab0',.42,.35]];g.lineWidth=h*.03;for(const[c,y,s]of L){g.strokeStyle=c;g.beginPath();g.moveTo(w*.5,h*.52);g.lineTo(w*(.5+(s>0?.2:-.2)),h*y);g.lineTo(w*(s>0?.98:.02),h*(y+s*.5));g.stroke();for(let i=0;i<9;i++){const x=w*(.5+(s>0?1:-1)*(.2+i*.032)),Y=h*(y+s*.5*(i/9));g.fillStyle='#fff';g.fillRect(x-8,Y-12,16,24);g.strokeStyle='#333';g.lineWidth=1.5;g.strokeRect(x-8,Y-12,16,24);g.fillStyle='#222';g.font=`700 10px ${ZEN}`;g.fillText(''+(190+i*50),x,Y);g.lineWidth=h*.03;g.strokeStyle=c}}g.fillStyle='#d5121c';g.fillRect(w*.47,h*.42,w*.06,h*.2);g.fillStyle='#fff';g.font=`900 ${h*.11}px ${ZEN}`;g.fillText('仙台',w*.5,h*.52);g.fillStyle='#0f7a43';g.fillRect(0,0,w,h*.11);g.fillStyle='#fff';g.font=`900 ${h*.08}px ${ZEN}`;g.fillText('きっぷうりば　運賃のご案内',w/2,h*.06)}});
 // ---- 北: 上へのエスカレーター、案内所、店 ----
 esc([350,36.5],[350,22],F2,F3);
 {const p=R(345,-46,366,-33);sign('観光案内 Tourist Information',[348,-32.8],[363,-32.8],F2+3.2,F2+4.0,{b:'#1b4f8f',f:'#fff'});bx(347,F2,-34.6,364,F2+1.02,-33.6,cWood,SLT(.16));sol(347,-34.6,364,-33.6,F2-.3,F2+1);bx(347,F2+3.1,-34.4,364,F2+4.1,-32.86,C(0x1b4f8f));K.wall([346,-44],[366,-44],F2,F2+5,C(0xffffff),GOODS(3),0,F2);for(let i=0;i<5;i++)sign('poster'+i,[349+i*3.1,-43.9],[351+i*3.1,-43.9],F2+1.4,F2+4.2,{draw:poster(i)})}
 shop(frame(X0+4.2,-20,-1,0),9,4.2,F2,3.7,'book','みちのく書房',{sub:'BOOKS'});
 for(const[z,w,t,n,s]of[[-2,8,'conv','NewDays','CONVENIENCE'],[7,9,'gift','おみやげ処せんだい 1号','笹かま・銘菓・地酒'],[17,8,'sweet','ずんだ茶寮','ZUNDA SHAKE']])shop(frame(X1-4.1,z,1,0),w,4,F2,3.8,t,n,{sub:s});
 K.stairs([331.4,-11],[337.6,-11],12,K.DY(-11),F2);
 // ---- 南: みやげ物の島と駅ビルの入口 ----
 for(const[x,z,n,t]of[[345,64.5,'笹かま 鐘やま','gift'],[352.5,64.5,'月の銘菓 もちづき','sweet'],[345,103,'駅弁 こばやし屋','bento']]){const f=frame(x-3,z,0,1);shop(f,6.4,3.6,F2,3.3,t,n)}
 shop(frame(X0+4.4,72,-1,0),10,4.3,F2,3.8,'gift','おみやげ処せんだい 3号',{sub:'東北六県の名産'});shop(frame(X0+4.4,86,-1,0),9,4.3,F2,3.8,'cafe','喫茶 ケヤキ',{sub:'COFFEE & SANDWICH'});
 for(const[z,w,t,n]of[[97,9,'wear','AOBA CLOTH'],[107,9,'drug','ドラッグ もりのき'],[117,9,'flower','花 すずらん']])shop(frame(X1-4.1,z,1,0),w,4,F2,3.8,t,n);
 {const z=126.5;for(let i=0;i<4;i++)shop(frame(368.5-(i+0)*9.2,z,0,1),8.6,3.4,F2,3.9,['wear','sweet','wear','gift'][i],['SUZUME','洋菓子 白鳥','くつ あるく堂','器 つつみ窯'][i]);sign('S-PAL 仙台',[363,124.2],[338,124.2],F2+4.55,F2+5.65,{b:'#f4f2ec',f:'#a3182a',day:.8})}
 // 吊り看板
 hang(['←','東口','中央改札','→'],343.5,57.5,7.5,0,F2+3.6);hang(['↑','新幹線','3階'],350,37.4,5.4,0,F2+4.2,'#123f7a');hang(['西口','→','バスのりば','タクシー'],345,31.5,8,Math.PI,F2+4.2);hang(['←','地下鉄','駅ビル','→'],340.5,88,6,-Math.PI/2,F2+3.7);hang(['↑','東口','仙石線'],364.5,84.1,6.5,-Math.PI/2,F2+3.7);hang(['西口','↑'],366.5,84.1,4,Math.PI/2,F2+4.6);
 // 柱の広告
 [[341,64],[359,64],[341,76],[359,76],[359,88],[341,100],[359,28],[359,52],[341,16],[359,4],[341,-8]].forEach(([x,z],i)=>{for(const s of[-1,1])sign('ad'+(i%6),[x+.38*-s,z+.47*s],[x+.38*s,z+.47*s].map((v,k)=>k?v:v),F2+.9,F2+2.5,{draw:poster(i%6),day:.75,night:.8})});
 for(const[x,z]of[[346,-28],[346,-16],[352,-4]])bench(frame(x,z,1,0),2.4,F2);
 walk([[347,-38],[346,14],[343,30],[343,60],[350,72],[350,122]],F2);walk([[334,47.5],[352,47.5],[366,42]],F2);walk([[333,101],[348,96],[356,84],[371,84]],F2,4);walk([[364,28],[364,56],[362,82],[364,122]],F2);walk([[343,120],[343,82],[368,85]],F2)}
// 観光や店のポスター (自作)
const poster=i=>(g,w,h)=>{const P=[['#0b2a5a','#ffd76a','杜の光','定禅寺通 十二月'],['#f2efe6','#b3202a','牛たん','厚切り・麦飯・テール'],['#1f7a4a','#fff','青葉山','歩いて登ろう'],['#d5387c','#fff','七夕','八月六日〜八日'],['#0f5f7a','#fff','松の島','船でめぐる一日'],['#6fae3a','#fff','ずんだ','枝豆のやさしい緑']][i%6];const gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,P[0]);gr.addColorStop(1,i%6===1?'#d9c8a0':'#0a1420');g.fillStyle=gr;g.fillRect(0,0,w,h);const r=rng(i+3);for(let k=0;k<70;k++){g.globalAlpha=.25+.5*r();g.fillStyle=['#ffe08a','#e9569a','#ffffff','#8ed06a','#f06a1c'][r()*5|0];g.beginPath();if(i%6===3)g.rect(w*r(),h*(.05+.5*r()),w*.03,h*.22);else if(i%6===4||i%6===2)g.ellipse(w*r(),h*(.45+.25*r()),w*.16*r()+4,h*.03+2,0,0,7);else g.arc(w*r(),h*(.1+.5*r()),w*.03*(1+r()),0,7);g.fill()}g.globalAlpha=1;g.fillStyle=P[1];g.font=`400 ${Math.min(w*.30,h*.2)}px ${YUJI}`;g.fillText(P[2],w/2,h*.72);g.font=`700 ${w*.075}px ${ZEN}`;g.fillText(P[3],w/2,h*.88)};

// ==================== 3階 ====================
function third(){const X0=331.3,X1=369.6,cl=CEI(2.1,3.2);
 const S=(p)=>{fl(p,F3,C(0xd6cdbd),FLO,{t:1.05,cl});for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4];K.wall(a,b,F3-1.05,F3+.0,C(0xf0ede4),PLN)}};S(R(X0,-61,X1,22));S(R(X0,22,336.6,62));S(R(364,22,X1,62));S(R(X0,62,X1,130));
 // 吹き抜けの手すり
 const y=()=>F3;for(const l of[[[336.6,22],[336.6,62]],[[336.6,62],[364,62]],[[364,62],[364,22]],[[336.6,22],[347.4,22]],[[352.6,22],[364,22]]])K.rail(l,y,{glass:1});
 for(const z of[-61,130])K.wall([X0,z],[X1,z],F3,CA,cWall,PLN);for(const l of[[[X0,-61],[X1,-61]],[[X0,130],[X1,130]],[[X0,-61],[X0,130]],[[X1,-61],[X1,130]]])K.line(l,F3-.5,CA);
 // 西の帯窓から外の光
 // 新幹線 中央改札
 gates(frame(361.5,-27,1,0),15,F3,{col:0x123f7a});K.wall([369.4,-30],[369.4,-4],F3,F3+4,C(0xbfc6c8),GLZ(6,2.4),0,F3);
 {const y=F3+3.2;bx(361.8,y,-27.6,362.5,y+3.6,-6.4,C(0xe9e7df));sign('新幹線 中央改札',[361.76,-27],[361.76,-16.5],y+2.65,y+3.45,{b:'#123f7a',f:'#fff',al:1});const U=[['はやぶさ 18','12:31','東京','11'],['やまびこ 60','12:44','東京','12'],['はやぶさ 20','13:01','東京','11'],['やまびこ 142','13:14','東京','12']],D=[['はやぶさ 15','12:26','新青森','14'],['こまち 15','12:26','秋田','14'],['やまびこ 57','12:48','盛岡','13'],['はやぶさ 17','13:08','新函館北斗','14']];sign('su',[361.76,-27.2],[361.76,-17.2],y+.1,y+2.5,{draw:led('東北新幹線 上り 東京方面',U,'#0f7a43'),day:.95,night:.95},120);sign('sd',[361.76,-16.8],[361.76,-6.8],y+.1,y+2.5,{draw:led('東北・北海道・秋田新幹線',D,'#0f7a43'),day:.95,night:.95},120)}
 vending(frame(X1-.75,-2,1,0),9,F3);shop(frame(X1-4.1,9,1,0),11,4,F3,3.6,'bento','駅弁 松廼屋',{sub:'牛たん弁当・はらこ飯'});
 // 待合室
 {const a=[335,-46],b=[350,-46];glassWall([335,-44],[350,-44],F3,F3+3,[[6,9]]);glassWall([350,-44],[350,-59],F3,F3+3);sign('待合室 Waiting Room',[336,-43.9],[345,-43.9],F3+3.05,F3+3.65,{b:'#123f7a',f:'#fff'});bx(334.8,F3+3,-60,350.2,F3+3.7,-43.95,cWall);for(let i=0;i<4;i++)for(const z of[-56,-51])bench(frame(337+i*3,z,0,1),2.2,F3)}
 hang(['↑','新幹線'],350,12,4.5,0,F3+3.6,'#123f7a');hang(['牛たん通り','↑'],350,60.5,5,Math.PI,F3+3.6,'#6b1f16');hang(['←','新幹線','牛たん通り','→'],340,20,8,-Math.PI/2,F3+3.6,'#123f7a');
 // ---- 牛たんとすしの通り: 城の石垣と格子戸、あたたかい間接照明 ----
 {const zs=[66,75.2,84.4,93.6,102.8,112],nm=['伊達の牛たん本舗','牛たん炭焼 利久','味の牛たん 喜助','たんや善治郎','牛たん 焼助','牛たん 伊勢屋'],ns=['仙令鮨','気仙沼あさひ鮨','すし三陸前','寿司処 こうや','ずんだ茶寮','ずんだ小径'];K.cap(R(340.2,64,346.2,122),F3+.006,C(0x6b5b4c),[2,1.0,.5,8]);
  zs.forEach((z,i)=>{for(const s of[-1,1])(()=>{const f=s<0?frame(340.2,z+8.8,-1,0):frame(346.2,z,1,0),w=8.8,n=(s<0?nm:ns)[i];
   lb(f,0,0,w,.35,F3,F3+.85,C(0x8d867b),ROCK(.62));K.solid([f(0,0),f(w,0),f(w,.35),f(0,.35)].map(p=>p),F3-.3,F3+4.4);lb(f,0,0,1.7,.35,F3,F3+4.6,C(0x8d867b),ROCK(.62));
   const key=s<0?['date','rikyu','kisuke','zenjiro','kyusuke','iseya'][i]:i===4?'saryo':'';if(key){lb(f,0,-.02,w,.35,F3+2.8,F3+4.6,C(0x3a2a20),SLT(.2));const o={key,sg:n,hs:i*3+1,gy:s<0?1:0,x:f(0,0)[0],z:f(0,0)[1]};MK.bay(o,look(o,'食堂'),'食堂',f,F3,1.8,w-.1,-.02,2.78,3.05,4.15,.1,1);K.cap([f(1.7,-.9),f(w,-.9),f(w,-.3),f(1.7,-.3)],F3+4.58,C(0xffd9a0),LITE(1.3),-1);return}
   K.wall(f(1.7,.12),f(5.6,.12),F3+.85,F3+2.7,C(0xc9b184),GLZ(i*3+s,2),0,F3);K.wall(f(1.7,.02),f(5.6,.02),F3+.85,F3+1.35,C(0x5e3b22),SLT(.11));K.wall(f(1.7,.02),f(5.6,.02),F3+2.25,F3+2.7,C(0x5e3b22),SLT(.11));
   K.wall(f(5.8,.2),f(8.6,.2),F3,F3+2.5,C(0x7a5230),SLT(.16));const nr=at.add('nr'+(i%3)+s,330,90,(g,W,H)=>{g.fillStyle=['#7b1a1c','#1d2c50','#3a2a1e'][i%3];g.fillRect(0,0,W,H);g.fillStyle='#f4ead6';g.font=`400 ${H*.62}px ${YUJI}`;[...(s<0?'牛たん':'すし処')].forEach((c,k)=>g.fillText(c,W*(k+.5)/3,H*.52));g.fillStyle='rgba(0,0,0,.45)';for(let k=1;k<3;k++)g.fillRect(W*k/3-1.5,H*.12,3,H)});at.quad(f(5.9,-.02),f(8.5,-.02),F3+1.75,F3+2.45,nr,.55,.6);
   lb(f,0,-.5,w,.35,F3+2.8,F3+3.0,C(0x4a2f1e));K.cap([f(0,-.5),f(w,-.5),f(w,.3),f(0,.3)],F3+2.79,C(0xffd9a0),LITE(1.1),-1);lb(f,0,.05,w,.35,F3+3,F3+4.6,C(0x3a2a20),SLT(.2));sign(n,f(2,-.0),f(8.4,-.0),F3+3.15,F3+4.25,{b:'#efe4cc',f:'#2a1a12',font:YUJI,day:.8,night:.85});
   for(const u of[1.2,5.7]){const p=f(u,-.35);B.ball(p[0],F3+2.35,p[1],.2,.27,.2,C(s<0?0xd23a22:0xf2dcae),{ak:LITE(1.3),au:[0,0]},10,8);K.rod([p[0],F3+2.6,p[1]],[p[0],F3+2.8,p[1]],.015,cDk,PLN,4)}
   const mb=f(3.6,-.45);sign('品書き'+(i%3)+s,f(2.9,-.42),f(3.7,-.42),F3+.25,F3+1.35,{draw:menu(i+(s<0?0:3)),back:1,day:.7});K.post(...f(3.3,-.42),.3,F3-.2,F3+1.2)})()});
  K.cap(R(340.2,64,346.2,122),F3+4.6,C(0x4b382a),SLT(.3),-1);for(let z=67;z<122;z+=4.6)bx(342.6,F3+4.35,z,343.8,F3+4.55,z+.3,C(0xffd9a0),LITE(1.6));K.wall([331.4,121.3],[340.2,121.3],F3,CA,C(0x8d867b),ROCK(.7));K.wall([346.2,121.3],[355,121.3],F3,CA,C(0x8d867b),ROCK(.7));K.wall([355,65.8],[355,121.3],F3,CA,cWall,PLN);K.line([[355,65.8],[355,121.3]],F3-.3,CA);K.wall([346.2,65.8],[355,65.8],F3,CA,C(0x8d867b),ROCK(.7));K.wall([331.4,65.8],[340.2,65.8],F3,CA,C(0x8d867b),ROCK(.7));for(const l of[[[331.4,65.8],[340.2,65.8]],[[346.2,65.8],[355,65.8]],[[331.4,121.3],[340.2,121.3]],[[346.2,121.3],[355,121.3]]])K.line(l,F3-.3,CA);
  bx(339.6,F3+4.2,65.2,346.8,F3+4.6,65.8,C(0x4a2f1e));sign('牛たん通り・すし通り',[346.4,65.1],[340,65.1],F3+3.2,F3+4.25,{b:'#6b1f16',f:'#f6e3bd',font:YUJI,day:.9,night:.9,back:1})}
 // 新幹線 南口改札
 gates(frame(361.8,86,1,0),8,F3,{col:0x123f7a});bx(362,F3+3,85.4,362.6,F3+4,98.6,C(0x123f7a));sign('新幹線 南口改札',[361.96,86],[361.96,96],F3+3.1,F3+3.9,{b:'#123f7a',f:'#fff'});K.wall([369.4,84],[369.4,100],F3,F3+4,C(0xbfc6c8),GLZ(7,2.4),0,F3);
 shop(frame(X1-4.1,104,1,0),10,4,F3,3.6,'gift','おみやげ処せんだい 4号');shop(frame(X1-4.1,67,1,0),10,4,F3,3.6,'cafe','珈琲 銀のさじ');
 walk([[345,-55],[353,-40],[353,18]],F3);walk([[350,20],[338,18],[334,30],[334,58],[343,68],[343,120]],F3,1.4);walk([[343,120],[343,66]],F3,1.6);walk([[358,122],[358,64]],F3)}
const menu=i=>(g,w,h)=>{g.fillStyle='#f3ead2';g.fillRect(0,0,w,h);g.strokeStyle='#5a2a1a';g.lineWidth=5;g.strokeRect(5,5,w-10,h-10);g.fillStyle='#8a1f1a';g.font=`400 ${w*.18}px ${YUJI}`;g.fillText('お品書き',w/2,h*.12);const L=i<3?['牛たん定食','厚切り定食','たんシチュー','麦とろご飯','テールスープ']:['おまかせ握り','三陸ちらし','穴子一本','ほや酢','あら汁'];g.fillStyle='#221813';g.font=`700 ${w*.11}px ${ZEN}`;L.forEach((t,k)=>{g.textAlign='left';g.fillText(t,w*.08,h*(.27+k*.14));})};

// ==================== 東西自由通路 (幅16m・高さ16m・3層吹き抜けのガラス屋根) ====================
function passage(){const y=x=>yP(x),Yf=(x,z)=>yP(x),top=x=>yP(x)+14.2,n=38;
 const seg=(s,o)=>{const p=Pg(s,o);return[p[0],yP(p[0]),p[1]]};
 // 床: 店の奥まで
 for(const[a,b]of[[0,67.5],[67.5,86],[86,PW+1.4]]){const w=a===67.5?8.3:11.9,p=[Pg(a,-w),Pg(a,w),Pg(b,w),Pg(b,-w)];if(a===0)p[0]=Pg(a,-8.2),p.splice(1,0,Pg(a,8.2));const q=a===0?[Pg(0,-8.2),Pg(0,8.2),Pg(3,8.2),Pg(3,11.9),Pg(b,11.9),Pg(b,-8.2)]:p;const N=6;fl(q,Yf,cFlo,FLO);K.cap(q,(x,z)=>yP(x)-1.1,C(0xc9c5ba),K.PAN,-1)}
 for(const o of[-4.6,4.6])K.cap([Pg(0,o-.5),Pg(0,o+.5),Pg(PW,o+.5),Pg(PW,o-.5)],(x)=>yP(x)+.008,cFlo2,FLD);K.cap([Pg(0,2.35),Pg(0,2.65),Pg(PW,2.65),Pg(PW,2.35)],(x)=>yP(x)+.013,C(0xd9a514),PLN);
 // 店の並び: 北と南
 const NS=[[14,10,'wear','杜とリネン'],[24.5,9,'sweet','洋菓子 白鳥 東館'],[34,9,'cafe','COFFEE 広瀬川'],[43.5,9,'gift','こけしと器 もくもく']],SS=[[4,10,'gift','みやげ処 東北めぐり'],[14.5,9,'sweet','ずんだ工房 まめ太'],[24,9,'wear','SENDAI DENIM'],[33.5,9,'book','本と文具 えんぴつ'],[43,9,'drug','薬 しらかば'],[52.5,10,'flower','花 すずらん 東館']],T3=[[88,8,'cafe','パンと珈琲 むぎ'],[96.5,8,'gift','笹かま本舗 東口店'],[105,7,'conv','NewDays']];
 const S=(s,w,t,nm,side)=>{const a=Pg(side<0?s:s+w,side*8.1),d=side<0?[uz,-ux]:[-uz,ux];shop(frame(...a,...d),w,3.6,Yf,4.1,t,nm)};
 for(const q of NS.slice(0))if(q[0]>=14)S(q[0],q[1],q[2],q[3],-1);for(const q of SS)S(...q,1);for(const q of T3){S(q[0],q[1],q[2],q[3],-1);S(q[0],q[1],q[2],q[3].replace('東口店','').replace('むぎ','こむぎ'),1)}
 // 側面の壁: 店の上は木の帯、ガラスの回廊、木の格子
 for(const sd_ of[-1,1])for(let s=0;s<PW;s+=6){const e=Math.min(PW,s+6),a=Pg(s,sd_*8.1),b=Pg(e,sd_*8.1),ya=yP(a[0]),yb=yP(b[0]),br=s>=66&&s<84,W=(h0,h1,c,k)=>K.wall(a,b,[ya+h0,yb+h0],[ya+h1,yb+h1],c,k,s,[ya+h0,0]);if(br){const g=K.pane();for(let k=0;k<3;k++){const P=t=>[mix(a[0],b[0],t),mix(a[1],b[1],t)],p=P(k/3),q=P((k+1)/3);g.quad([p[0],ya,p[1]],[q[0],yb,q[1]],[q[0],yb+9.6,q[1]],[p[0],ya+9.6,p[1]],[1,1,1]);K.rod([p[0],ya,p[1]],[p[0],ya+9.6,p[1]],.06,C(0xe8eaea),MT,5)}for(const h of[1.1,4.6])K.rod([a[0],ya+h,a[1]],[b[0],yb+h,b[1]],.05,C(0xe8eaea),MT,5);K.line([a,b],ya-1,ya+9)}else{W(4.1,4.9,C(0xf2efe8),PLN);W(4.9,8.6,C(0x9fb4b4),GLZ(20+s+sd_,2));W(8.6,9.6,C(0xb98a56),SLT(.18))}W(9.6,14.4,C(0xc39763),SLT(.26));
  // 店の間の壁
 }
 const gap=(a,b,o,h=4.1)=>{const p=Pg(a,o),q=Pg(b,o);K.wall(p,q,[yP(p[0]),yP(q[0])],[yP(p[0])+h,yP(q[0])+h],cWall,[1,2.4,.3,6],a,[yP(p[0]),0]);K.line([p,q],yP(q[0])-1,yP(p[0])+h)};
 gap(0,14,-8.1);gap(52.5,54.4,-8.1);gap(66,67.5,-8.1);gap(0,4,8.1);gap(62.5,67.5,8.1);for(const o of[-8.1,8.1]){gap(84,88,o);gap(104.5,105,o);gap(112,PW+.5,o);gap(23.5,24.5,o)}
 // 屋根: 白い骨とガラス、太陽電池
 {const g=K.pane();let pv=null;for(let i=0;i<=n;i++){const s=PW*i/n,h=t=>top(372)-1.6*(i/n)+1.9*(1-Math.abs(t)),r=[-1,-.5,0,.5,1].map(t=>{const p=Pg(s,t*8.2);return[p[0],h(t),p[1]]});for(let k=0;k<4;k++){if(i%2===0)K.rod(r[k],r[k+1],.14,C(0xf2f3f1),PLN,6);if(pv){(i%6<2&&(k===1||k===2))?B.quad(pv[k],r[k],r[k+1],pv[k+1],C(0x1a2c5a),E([-1,1,.15,3],0,0)):g.quad(pv[k],r[k],r[k+1],pv[k+1],[1,1,1])}}if(pv)for(let k=0;k<5;k++)K.rod(pv[k],r[k],.07,C(0xf2f3f1),PLN,5);if(i%4===0){const a=Pg(s,-8),b=Pg(s,8);K.rod([a[0],top(372)-3,a[1]],[b[0],top(372)-3,b[1]],.05,C(0xe0e2e0),MT,5);for(const o of[-8,8]){const p=Pg(s,o*.985);K.rod([p[0],yP(p[0]),p[1]],[p[0],r[0][1],p[1]],.17,C(0xf2f3f1),PLN,10)}}pv=r}
  // 両端の妻壁
  const a=Pg(0,-8.2),b=Pg(0,8.2);K.wall(a,b,C2+.8,F2+16.4,C(0xb5c3c5),GLZ(40,2.2),0,C2+.8)}
 // 真ん中: 木、ベンチ、案内の柱、ガス灯ふうの照明
 for(const s of[12,30,48,92,104]){const p=Pg(s,0);plant(p[0],p[1],yP(p[0]),1.35);for(const o of[-2.4]){const q=Pg(s-1.2,o);bench(frame(q[0],q[1],-uz,ux),2.4,yP(q[0]))}}
 for(const s of[7,21,39,57,76,98]){for(const o of[-6.6,6.6]){const p=Pg(s,o),y0=yP(p[0]);K.rod([p[0],y0,p[1]],[p[0],y0+3.7,p[1]],.05,C(0x23282a),MT,8);K.rod([p[0],y0,p[1]],[p[0],y0+.5,p[1]],.11,C(0x23282a),MT,8);K.ext(K.arc(p[0],p[1],.2,0,6.283,6).slice(0,-1),y0+3.7,y0+4.25,C(0xffe2b0),LITE(2.4),{roof:LITE(.2)});K.rod([p[0],y0+4.25,p[1]],[p[0],y0+4.6,p[1]],.24,C(0x23282a),MT,6,.03);K.post(...p,.12,y0,y0+4)}}
 for(const s of[20,58,82]){const p=Pg(s,0),y0=yP(p[0]);bx(p[0]-.18,y0,p[1]-.62,p[0]+.18,y0+2.3,p[1]+.62,cDk);sol(p[0]-.18,p[1]-.62,p[0]+.18,p[1]+.62,y0-.3,y0+2.3);sign('dg'+s,[p[0]-.19,p[1]-.54],[p[0]-.19,p[1]+.54],y0+.55,y0+2.2,{draw:poster(s%5),day:.95,night:1});sign('dg'+s,[p[0]+.19,p[1]+.54],[p[0]+.19,p[1]-.54],y0+.55,y0+2.2,{draw:poster(s%5),day:.95,night:1})}
 // 東口改札 (北側)
 {const a=Pg(54.4,-8.1);hang(['東口改札','のりば','↑'],...Pg(60.2,-7.6),7,0,yP(432)+3.5);hang(['←','西口','中央改札'],...Pg(70,0),7,Math.PI/2,yP(441)+3.9);hang(['↑','東口','バスのりば'],...Pg(66,0),7,-Math.PI/2,yP(438)+3.9);hang(['西口','地下鉄','↑'],...Pg(100,0),6,Math.PI/2,yP(470)+3.9)}
 walk([Pg(1,-2.6),Pg(112,-3)],F2,3);walk([Pg(111,3.6),Pg(1,4)],F2,3);walk([Pg(20,5.6),Pg(110,5.8)],F2,1.5)}

// ==================== 改札の中とホーム ====================
const IS=[383,403,421],TR=[377.2,388.8,397.2,408.8,415.2,426.8];
function inside_(){const nz=pz(369.5,-8.2),n2=pz(440,-8.2),Y=(x,z)=>yP(x),op={t:1.1,cl:[6,3,.6,0],cc:C(0xb9b6ad)};
 const cc=(p)=>fl(p,Y,C(0xc8c2b6),FLO,op);cc(R(369.5,28,380.4,58));cc(R(380.4,28,385.6,43));cc(R(385.6,28,391.5,58));cc(R(391.5,40,400.4,58));cc(R(400.4,40,405.6,43));cc(R(405.6,40,418.4,58));cc(R(418.4,40,423.6,43));cc(R(423.6,40,440,58));cc([[369.5,58],[369.5,nz],[440,n2],[440,58]]);
 const T_=53.4;K.cap([[369.5,28],[391.5,28],[391.5,40],[440,40],[440,n2],[369.5,nz]],T_,C(0xf1efe9),CEI(1.9,3.4),-1);const W=(a,b,k=[1,2.4,.3,6])=>{K.wall(a,b,[yP(a[0]),yP(b[0])],T_,cWall,k,0,[yP(a[0]),0]);K.line([a,b],yP(b[0])-.6,T_)};W([369.6,28],[391.5,28]);W([391.5,28],[391.5,40]);W([391.5,40],[440,40],GLZ(8,2.4));W([440,40],[440,n2],GLZ(9,2.4));W([369.6,55.5],[369.6,nz]);{const a=[369.6,pz(369.6,-12.25)],b=Pg(54.4,-8.2),c=Pg(66,-8.2),d=[440,pz(440,-12.25)],b2=Pg(54.4,-12.25),c2=Pg(66,-12.25);W(a,b2);W(b2,b);W(c,c2);W(c2,d);K.wall(b,c,yP(432)+3.3,T_,cWall,PLN);sign('東口改札 East Gate',Pg(55,-8.05),Pg(64,-8.05),yP(432)+3.35,yP(432)+4.0,{b:'#0f7a43',f:'#fff'});gates(frame(...Pg(54.8,-9.2),uz,-ux),7,Y,{});K.plats.push({p:[b,c,Pg(66,-7.9),Pg(54.4,-7.9)],y:Y,in:1,x0:b[0]-1,x1:c[0]+1,z0:b[1]-1,z1:c[1]+1})}
 for(const x of[376,394,412,431])for(const z of[50,66]){bx(x-.4,yP(x)-.1,z-.4,x+.4,T_,z+.4,C(0xeeeae0),[1,1.5,.22,6]);sol(x-.4,z-.4,x+.4,z+.4,yP(x)-.4,T_)}
 // 売店と階段
 shop(frame(382,71.5,0,1),9,3.6,Y,3.6,'bento','駅弁 こばやし屋');shop(frame(406,74,0,1),9,3.6,Y,3.6,'conv','NEW DAYBREAK');
 const TO=[['1・2','東北本線 上り','#2f9a4e'],['3・4','東北本線 下り','#2f9a4e'],['5・6','仙山線','#c0502c']];
 IS.forEach((x,i)=>{const yt=yP(x);K.stairs([x-1.05,58],[x-1.05,43.2],2.7,yt,PL,{side:0});esc2([x+1.5,43.2],[x+1.5,58],PL,yt);const y=()=>yt;K.rail([[x-2.6,58],[x-2.6,43],[x+2.6,43],[x+2.6,58]],(a,b)=>yP(a));sign('pf'+i,[x-2.4,58.4],[x+2.4,58.4],yt+2.7,yt+3.5,{draw:(g,w,h)=>{g.fillStyle='#14181a';g.fillRect(0,0,w,h);g.fillStyle=TO[i][2];g.fillRect(0,0,h*1.7,h);g.fillStyle='#fff';g.font=`900 ${h*.6}px ${ZEN}`;g.fillText(TO[i][0],h*.85,h*.54);g.textAlign='left';g.font=`900 ${h*.4}px ${ZEN}`;g.fillText(TO[i][1],h*1.95,h*.54)},back:1,day:.7});K.wall([x-2.6,43],[x+2.6,43],PL+2.5,yt-1,cWall,PLN)});
 // ---- ホーム階 ----
 const z0=-42,z1=64;fl(R(372.4,z0,439.6,z1),TB,C(0x6f675d),[5,2.2,.95,0]);K.wall([372.4,z1],[439.6,z1],40,47.4,C(0x8d8a82),K.PAN);K.wall([372.4,z0],[372.4,z1],40,47.4,C(0xa39f95),K.PAN);K.wall([439.6,z0],[439.6,z1],36,44.2,C(0x9a968c),K.PAN);for(const l of[[[372.4,z1],[439.6,z1]],[[372.4,z0],[372.4,z1]],[[439.6,z0],[439.6,z1]],[[372.4,z0],[439.6,z0]]])K.line(l,38,47);K.wall([372.4,z0],[439.6,z0],36,TB+.9,C(0x9a968c),K.PAN);K.wall([440,39],[439.7,97],36,46,C(0x9a968c),K.PAN);K.line([[440,39],[439.7,97]],34,45.5);
 IS.forEach((x,i)=>{const a=x-4,b=x+4;fl(R(a,z0+1,b,z1-1),PL,C(0xa8a49a),[11,3.2,.6,0]);K.ext(R(a,z0+1,b,z1-1),TB-.2,PL-.02,C(0x8f8b82),K.PAN,{roof:null});for(const e of[a+.9,b-1.2])K.cap(R(e,z0+1.5,e+.3,z1-1.5),PL+.012,C(0xd9a514),PLN);for(const e of[a+.02,b-.12])K.cap(R(e,z0+1.2,e+.1,z1-1.2),PL+.011,C(0xe8e8e4),PLN);
  bx(x-3.7,46.0,z0+4,x+3.7,46.2,27,C(0xd3d6d2),K.SHEET);K.cap(R(x-3.7,z0+4,x+3.7,27),45.98,C(0xe8e9e5),CEI(1.4,3.7),-1);for(let z=z0+8;z<40;z+=11){K.rod([x,PL,z],[x,46.1,z],.17,C(0x7f9088),MT,10);for(const s of[-1,1])K.rod([x,45.2,z],[x+s*2.6,46,z],.07,C(0x7f9088),MT,5);K.post(x,z,.2,PL-.5,46)}
  for(const z of[-22,6,28]){bench(frame(x-1.2,z,0,1),2.4,PL);bx(x+.9,PL,z+4,x+1.75,PL+1.85,z+4.7,C([0xc92a20,0xe9e9e6,0x1f57a8][i]));sol(x+.9,z+4,x+1.75,z+4.7,PL-.2,PL+1.8);bx(x+.96,PL+.85,z+3.96,x+1.69,PL+1.75,z+4.0,C(0xdff0ff),LITE(1.1));K.wall([x+1.69,z+3.95],[x+.96,z+3.95],PL+.9,PL+1.7,C(0xffffff),GOODS(4));K.wall([x+.96,z+4.72],[x+1.69,z+4.72],PL+.9,PL+1.7,C(0xffffff),GOODS(5))}
  for(const z of[-30,-4,20]){const uv=at.add('eki',560,190,(g,w,h)=>{g.fillStyle='#fbfbf8';g.fillRect(0,0,w,h);g.fillStyle='#111';g.font=`900 ${h*.34}px ${ZEN}`;g.fillText('せんだい',w/2,h*.24);g.font=`700 ${h*.13}px ${ZEN}`;g.fillText('仙台　Sendai',w/2,h*.50);g.fillStyle='#2f9a4e';g.fillRect(0,h*.62,w,h*.14);g.fillStyle='#fff';g.fillRect(w/2-h*.09,h*.60,h*.18,h*.18);g.fillStyle='#222';g.font=`700 ${h*.13}px ${ZEN}`;g.textAlign='left';g.fillText('ながまち',w*.05,h*.88);g.textAlign='right';g.fillText('ひがしせんだい',w*.95,h*.88)});at.quad([x-.06,z+1.5],[x-.06,z-1.5],PL+1.5,PL+2.5,uv,.55,.7);at.quad([x+.06,z-1.5],[x+.06,z+1.5],PL+1.5,PL+2.5,uv,.55,.7);for(const e of[-1.5,1.5])K.rod([x,PL,z+e],[x,PL+2.6,z+e],.04,cSt,MT,5);K.line([[x,z-1.5],[x,z+1.5]],PL,PL+2.5)}
  sign('pl'+i,[x-1.8,26],[x+1.8,26],PL+2.75,PL+3.45,{draw:led(TO[i][1],[['普通','12:22',['岩沼','利府','愛子'][i],'']]),back:1,day:.95,night:.95},120)});
 for(const x of TR){for(const s of[-.53,.53])bx(x+s-.035,TB,z0,x+s+.035,TB+.16,z1-1,C(0x8a6a55),MT);for(let z=z0;z<z1-1;z+=.75)bx(x-1.1,TB-.02,z,x+1.1,TB+.06,z+.24,C(0x5a5148),K.PAN)}
 walk([[376,54],[376,70],[402,72],[432,68]],F2);walk([[368,44],[388,64],[412,70],[430,76]],F2);IS.forEach(x=>{walk([[x+2.4,-34],[x+2.4,38]],PL,.8)})}
// 1本だけの昇りエスカレーター
function esc2(a,b,ya,yb){const L=K.d2(...a,...b),x=a[0],w=.52,y=(X,z)=>mix(ya,yb,clamp((z-a[1])/L)),p=R(x-1.2,a[1],x+1.1,b[1]);K.plats.push({p,y,in:1,x0:x-1.2,x1:x+1.1,z0:a[1],z1:b[1]});const q=(o,z,h)=>[x+o,y(0,z)+h,z],SL=Math.hypot(L,yb-ya);B.quad(q(-w,a[1],.05),q(w,a[1],.05),q(w,b[1],.05),q(-w,b[1],.05),C(0xaab0b2),[E([0,1,.3,9],-w,0),E([0,1,.3,9],w,0),E([0,1,.3,9],w,SL),E([0,1,.3,9],-w,SL)]);for(const o of[-w-.12,w+.12]){B.quad(q(o,a[1],-.9),q(o,b[1],-.9),q(o,b[1],.28),q(o,a[1],.28),C(0xc9cdce),E(MT,0,0));G.quad(q(o,a[1],.28),q(o,b[1],.28),q(o,b[1],.95),q(o,a[1],.95),[1,1,1]);K.rod(q(o,a[1],.98),q(o,b[1],.98),.055,C(0x141618),PLN,7)}}

// ---------- 電車 (停まっている編成と、出入りする編成) ----------
let mover=null,msol=null;
function trainGeo(n,col,col2){const g=new Geo({ak:4,au:2}),o=K.swap(g,new Geo);const W=1.42,SV=[-1,1,.3,0];for(let c=0;c<n;c++){const z0=c*20+.15,z1=z0+19.7;
  for(const s of[-1,1]){const w=(y0,y1,cc,k,a=z0,b=z1,x=W)=>K.wall([s*x,a],[s*x,b],y0,y1,cc,k,0,y0);w(.95,3.55,C(0xb9bdbd),SV);w(1.05,1.42,C(col),PLN,z0,z1,W+.012);w(1.42,1.56,C(col2),PLN,z0,z1,W+.012);w(3.12,3.3,C(col),PLN,z0,z1,W+.012);for(let d=0;d<3;d++){const q=z0+2.2+d*6.7;w(1.0,3.05,C(0xa9aeae),SV,q,q+1.3,W+.02);w(1.85,2.85,C(0xcfe0e4),GLZ(c*3+d,1.4),q+.12,q+.6,W+.03);w(1.85,2.85,C(0xcfe0e4),GLZ(c*3+d,1.4),q+.7,q+1.18,W+.03);if(d<2)w(1.85,2.85,C(0xcfe0e4),GLZ(c+d*5,2.2),q+1.9,q+6.1,W+.02)}w(.35,.95,C(0x2c3032),PLN,z0+1,z1-1,1.2)}
  K.cap(R(-W,z0,W,z1),3.55,C(0x9a9e9e),SV);const rf=[[-W,3.55],[-.9,3.85],[.9,3.85],[W,3.55]];for(let i=0;i<3;i++)g.quad([rf[i][0],rf[i][1],z0],[rf[i+1][0],rf[i+1][1],z0],[rf[i+1][0],rf[i+1][1],z1],[rf[i][0],rf[i][1],z1],C(0x8f9494),E(SV,0,0));bx(-.8,3.85,z0+5,.8,4.15,z0+9,C(0x8d9292),MT);
  for(const z of[z0,z1]){K.wall([-W,z],[W,z],.95,3.85,C(0xe2e4e2),PLN);const end=c===0&&z===z0||c===n-1&&z===z1;if(end){const d=z===z0?-.02:.02;K.wall([-1.15,z+d],[1.15,z+d],1.9,3.1,C(0x15191c),K.GL(3,3));K.wall([-W,z+d],[W,z+d],1.05,1.45,C(col),PLN);for(const s of[-1,1])bx(s*1.0-.16,1.5,z+d*2-.02,s*1.0+.16,1.68,z+d*2+.02,z===z0?C(0xfff2d0):C(0xd02018),LITE(2.2))}}
  for(const q of[z0+3,z1-3])for(const e of[-1.05,1.05])for(const s of[-.6,.6])g.rod([s-.05,.43,q+e],[s+.05,.43,q+e],.43,.43,14,C(0x3a3f42),{ak:MT,au:[0,0]},1)}K.swap(...o);return g.make()}
let root=null,cy=null;
export function build(o){at=new Atlas(4096,4096);B=new Geo({ak:4,au:2});G=new Geo;const old=K.swap(B,G);hall();third();passage();inside_();K.swap(...old);root=new T.Group;const m=new T.Mesh(B.make(),M.archIn);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const p=new T.Mesh(G.make(),M.glassPane);p.renderOrder=3;p.frustumCulled=false;root.add(m,p,at.mesh());
 const tm=(x,z,n,c,c2)=>{const t=new T.Mesh(trainGeo(n,c,c2),M.arch);t.position.set(x,TB+.1,z);t.castShadow=t.receiveShadow=true;root.add(t);return t};
 for(const[x,z,n,c,d]of[[TR[1],-40,4,0x1f8a4e,0xc03028],[TR[3],-20,4,0x1f8a4e,0xc03028],[TR[5],-38,4,0x2a78c0,0xe08a1c]]){tm(x,z,n,c,d);K.solid(R(x-1.45,z,x+1.45,z+n*20),TB-.5,TB+4)}
 mover=tm(TR[2],-300,4,0x1f8a4e,0xc03028);const s={p:R(TR[2]-1.45,-38,TR[2]+1.45,42),x0:TR[2]-1.45,x1:TR[2]+1.45,z0:-38,z1:42,y0:-900,y1:-899};o.add(s);msol=s;o.group.add(root);B=G=at=null}
// 屋根の下か
export const indoor=c=>!!c&&c.x>331&&c.x<486&&c.z>-61&&c.z<131&&c.y>47&&c.y<66&&(c.x<370||Math.abs((c.z-84.1)*ux-(c.x-372)*uz)<12||c.x<440&&c.z>39&&c.y<54);
export function tick(c){if(!root||!c)return;const d=Math.hypot(Math.max(331-c.x,0,c.x-490),Math.max(-61-c.z,0,c.z-131));root.visible=d<130;if(!root.visible)return;const P=95,t=M.U.uTime.value%P,a=t<14?1-t/14:0,b=t>52?Math.min(1,(t-52)/22):0;mover.position.z=-38-250*(a*a+b*b);mover.visible=t<74;const on=a===0&&b===0;msol.y0=on?TB-.5:-900;msol.y1=on?TB+4:-899}
