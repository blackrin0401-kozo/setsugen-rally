// 自分の家: 地図から建物を1棟えらび、その建物の本当の位置と高さに部屋を作る。窓の外は本物の街
import {T,Geo,clamp,mix,hex,$,esc,d2,pick as any,rnd} from './util.js';
import * as M from './mats.js';
import * as K from './sendai.js';
import * as C from './city.js';
import * as RL from './real.js';
import {LITE,PLN,MT,lb} from './eki.js';
import {K as KD,title,campus} from './kind.js';
import {AR,area} from './hud.js';
import {sfx} from './audio.js';
const H_=hex,set=s=>new Set(s.split(' ').map(n=>KD[n]));
const NO=set('大学 学校 幼稚園 病院 役所 警察 消防 駐車場 駅 寺社 図書館 文化 葬祭 教会 体育館 給油所 倉庫');
const isIe=b=>b.k===KD.住宅||!b.k&&b.h<10.5&&b.area<220;
const why=b=>!b||b.open||b.p===undefined||b.i===undefined?'建物を押してください':b.uni||NO.has(b.k)?'ここは住まいにできません':b.h<2.7||b.area<20?'小さすぎて部屋が入りません':'';
export const label=b=>{if(isIe(b))return'一戸建て';if(b.k===KD.集合住宅)return'マンション・アパート';if(b.k===KD.ホテル)return'ホテルの一室';const t=title(b),s=t&&(t[1]||t[0]);return!b.k||b.k===KD.事務所||!s?'ビルの一室':s+'のある建物'};
export const floors=b=>Math.max(1,Math.floor(b.h/3));
// ---------- 部屋の置き場所 ----------
const fr=(p,dx,dz)=>(u,v)=>[p[0]+dx*u-dz*v,p[1]+dz*u+dx*v],SZ=[[7,5.6],[6,5],[5.2,4.6],[4.6,4],[4.2,3.6],[3.8,3.4]];
// いちばん見晴らしのよい壁ぎわに、建物からはみ出さない部屋を置く
export function plan(b,fl){const n=floors(b);fl=clamp(fl|0,1,n);const fh=b.h/n;let F=b.g+(fl-1)*fh+.3;const H=Math.min(2.55,fh-.35),P=b.p,E=P.map((a,i)=>[a,P[(i+1)%P.length]]).map(([a,c])=>({a,c,l:d2(...a,...c)})).filter(e=>e.l>=3.9).sort((a,c)=>c.l-a.l).slice(0,12);let best=null;const rl=RL.ids.has(b.i)&&!K.SKIP.has(b.i);
 for(const{a,c,l}of E){let nx=-(c[1]-a[1])/l,nz=(c[0]-a[0])/l;const m=[(a[0]+c[0])/2,(a[1]+c[1])/2];if(!C.inside(P,m[0]+nx*.25,m[1]+nz*.25)){nx=-nx;nz=-nz}const dx=nz,dz=-nx,s0=dx*(c[0]-a[0])+dz*(c[1]-a[1])>0?a:c;
  done:for(const[W,D]of SZ){if(W+.16>l)continue;for(const t of[.5,.2,.8,0,1]){const o=.08+(l-.16-W)*t,p=[s0[0]+dx*o+nx*.14,s0[1]+dz*o+nz*.14],q=fr(p,dx,dz);let ok=1;for(const[u,v]of[[0,0],[W,0],[W,D],[0,D],[W/2,D],[0,D/2],[W,D/2],[W/2,D/2]])if(!C.inside(P,...q(u,v))||rl&&RL.roofY(b.i,...q(clamp(u,.2,W-.2),clamp(v,.1,D-.2)))<F+H+.1){ok=0;break}if(!ok)continue;
    const e=q(W/2,-.5);let see=0;for(const k of[-.7,-.35,0,.35,.7]){const ax=-nx*Math.cos(k)+dx*Math.sin(k),az=-nz*Math.cos(k)+dz*Math.sin(k);see+=C.ray(e[0],F+1.4,e[1],ax,0,az,420,false).t/5}const sc=W*D/40+.9*Math.min(1,see/240)-nz*.22;if(!best||sc>best.sc)best={sc,W,D,q,see,out:[-nx,-nz]};break done}}}
 if(!best)return null;const q=best.q;for(const[u,v]of[[0,0],[best.W,0],[best.W,best.D],[0,best.D]])F=Math.max(F,C.gh(...q(u,v))+.12);if(F+H>b.g+b.h+1.5)return null;return{b,fl,n,F,H,...best,ring:[q(0,0),q(best.W,0),q(best.W,best.D),q(0,best.D)]}}
const DIR=['北','北東','東','南東','南','南西','西','北西'];export const dir=o=>DIR[Math.round(Math.atan2(o[0],-o[1])/(Math.PI/4)+8)%8];
// 道から建物へ入る場所 (塀の外、歩道の上)
export function gate(b){const n=C.nearEdge(b.cx,b.cz,260,e=>e.c<9&&!e.br);if(!n)return null;const r=[...b.p,b.p[0]];let a=C.near(r,n.x,n.z);const m=C.nearEdge(a.x,a.z,260,e=>e.c<9&&!e.br)||n;a=C.near(r,m.x,m.z);const D=d2(a.x,a.z,m.x,m.z)||1,ux=(a.x-m.x)/D,uz=(a.z-m.z)/D;for(const s of[m.e.w/2+1.1,m.e.w/2+.5,m.e.w/2,m.e.w/4,0]){const k=Math.min(s,Math.max(0,D-.8)),x=m.x+ux*k,z=m.z+uz*k;if(!C.inBuilding(x,z))return{x,z,yaw:Math.atan2(-ux,-uz)}}return{x:m.x,z:m.z,yaw:0}}
// ---------- 部屋の形 ----------
function build(p,mark){const{q,W,D,F,H}=p,B=new Geo({ak:4,au:2}),G=new Geo,old=K.swap(B,G),R=i=>(Math.sin(i*91.7+p.b.i)*43758.5%1+1)%1,wl=H_([0xeae6dc,0xe6e2da,0xdfe3e0,0xe9e0d0][p.b.i%4]),wd=[0xb58a5c,0x8d6742,0xc7a57a][p.b.i%3],cu=H_([0x6f8796,0x8a9a72,0xb07a5c,0x9c8fa8][(p.b.i>>2)%4]),DK=H_(0x3a3430),WH=H_(0xf1efe9),W2=H_(wd);
 const bx=(u0,v0,u1,v1,y0,y1,c,k=PLN)=>lb(q,u0,v0,u1,v1,F+y0,F+y1,c,k),top=(u0,v0,u1,v1,y,c,k=PLN,up=1)=>K.cap([q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1)],F+y,c,k,up),wall=(a,b,y0,y1,c=wl)=>K.wall(q(...a),q(...b),F+y0,F+y1,c,PLN);
 // 床板・天井・壁
 const n=Math.round(W/.17);for(let i=0;i<n;i++)for(let j=0;j<3;j++){const o=(R(i)*.6+j)/3*D,a=j?o:0,z=j<2?(R(i)*.6+j+1)/3*D:D,t=.84+.28*R(i*7+j);top(i*W/n,a,(i+1)*W/n-.006,z,0,W2.map(v=>v*t))}top(0,0,W,D,-.006,DK);top(0,0,W,D,H,WH,PLN,-1);
 wall([0,0],[0,D],0,H);wall([W,0],[W,D],0,H);wall([0,D],[W,D],0,H);
 const a=.4,z=W-.4,y0=p.fl>1||W<4.5?.42:.55,y1=Math.min(2.15,H-.2);wall([0,0],[W,0],0,y0);wall([0,0],[W,0],y1,H);wall([0,0],[a,0],y0,y1);wall([z,0],[W,0],y0,y1);for(const[s,e]of[[[0,.02],[0,D]],[[W,.02],[W,D]],[[1.2,D],[W,D]]]){const d=s[0]===0?.014:s[0]===W?-.014:0;K.wall(q(s[0]+d,s[1]-(d?0:.014)),q(e[0]+d,e[1]-(d?0:.014)),F,F+.07,WH,PLN)}
 // 窓: 枠、ガラス、カーテン
 const fc=H_(0xd9dcdc),k=W>5.5?3:2;for(let i=0;i<=k;i++){const u=mix(a,z,i/k);bx(u-.03,-.04,u+.03,.03,y0,y1,fc,MT);if(i<k){const v=mix(a,z,(i+1)/k),e=q(u,-.01),f=q(v,-.01);G.quad([e[0],F+y0,e[1]],[f[0],F+y0,f[1]],[f[0],F+y1,f[1]],[e[0],F+y1,e[1]],[1,1,1])}}bx(a,-.05,z,.09,y0-.04,y0,WH);bx(a,-.04,z,.03,y1-.04,y1+.02,fc,MT);K.rod([q(a-.25,.1)[0],F+y1+.1,q(a-.25,.1)[1]],[q(z+.25,.1)[0],F+y1+.1,q(z+.25,.1)[1]],.014,DK,MT,6);
 for(const s of[0,1])for(let i=0;i<6;i++){const u=s?z+.22-i*.075:a-.22+i*.075;bx(u-.03,.07+(i%2)*.035,u+.045,.1+(i%2)*.035,.08,y1+.09,cu.map(v=>v*(i%2?.86:1)))}
 // 寝台
 bx(.05,.4,1.08,2.42,.08,.3,W2.map(v=>v*.8));bx(.05,.32,1.08,.4,.05,.85,W2.map(v=>v*.8));bx(.07,.42,1.06,2.4,.3,.47,WH);bx(.04,.98,1.09,2.42,.44,.53,cu);bx(.04,.9,1.09,1.1,.5,.55,WH);bx(.26,.48,.9,.82,.47,.58,WH);
 // 机・画面・椅子
 bx(W-.68,.45,W-.05,1.75,.7,.73,W2);for(const v of[.48,1.69])bx(W-.66,v,W-.1,v+.04,0,.7,DK);bx(W-.2,.72,W-.17,1.42,.88,1.28,H_(0x14181b));bx(W-.24,1.02,W-.12,1.12,.73,.9,H_(0x14181b));bx(W-.203,.74,W-.2,1.4,.9,1.26,H_(0x3f6f8c),LITE(.5));bx(W-.5,.85,W-.34,1.3,.73,.75,H_(0xd8d8d4));bx(W-1.18,.9,W-.76,1.32,.42,.48,DK);bx(W-1.2,.9,W-1.15,1.32,.48,.95,DK);{const c=q(W-.97,1.11);K.rod([c[0],F,c[1]],[c[0],F+.42,c[1]],.025,DK,MT,6)}bx(W-1.17,.92,W-.78,1.3,.02,.05,DK);
 // 敷物・低い机・座布団
 const cx=clamp(W*.52,1.9,W-1.5),cz=Math.min(1.75,D-1.9);top(cx-.95,cz-.8,cx+.75,cz+.8,.008,cu.map(v=>mix(v,.55,.5)));bx(cx-.45,cz-.3,cx+.35,cz+.3,.3,.335,W2.map(v=>v*.7));for(const u of[-.41,.27])for(const v of[-.27,.22])bx(cx+u,cz+v,cx+u+.05,cz+v+.05,0,.3,DK);bx(cx-.3,cz-.1,cx-.05,cz+.1,.335,.35,WH);{const c=q(cx+.15,cz+.05);K.rod([c[0],F+.335,c[1]],[c[0],F+.43,c[1]],.038,H_(0x9c3f32),PLN,10)}bx(cx-.3,cz+.38,cx+.2,cz+.76,.01,.08,H_(0x8a4038));
 // 台所
 const ku=Math.max(2.5,W-2.7);bx(ku+.62,D-.6,W-.03,D-.02,0,.82,WH);bx(ku+.6,D-.63,W-.03,D-.02,.82,.86,H_(0xb9bdbd),MT);bx(W-.85,D-.5,W-.3,D-.14,.855,.865,H_(0x6a6f70),MT);{const c=q(W-.57,D-.1);K.rod([c[0],F+.86,c[1]],[c[0],F+1.12,c[1]],.014,fc,MT,6)}if(W-ku>1.9){bx(ku+.72,D-.5,ku+1.25,D-.16,.86,.89,H_(0x1b1d1f))}bx(ku+.6,D-.36,W-.03,D-.02,1.45,Math.min(2.1,H-.1),WH);for(let u=ku+1.05;u<W-.1;u+=.45){bx(u-.004,D-.605,u+.004,D-.6,.06,.8,H_(0xb9b5ac));bx(u-.004,D-.365,u+.004,D-.36,1.47,2.05,H_(0xb9b5ac))}
 bx(ku,D-.62,ku+.56,D-.04,0,1.55,H_(0xd6d9d9),MT);bx(ku+.01,D-.625,ku+.55,D-.62,1.02,1.03,H_(0x6a6f70));bx(ku+.47,D-.65,ku+.5,D-.62,.7,1.25,H_(0x8a8f90),MT);
 // 洋服だんす
 bx(1.4,D-.55,2.36,D-.02,0,Math.min(1.95,H-.15),W2.map(v=>v*.9));bx(1.876,D-.555,1.884,D-.55,.05,1.9,DK);for(const u of[1.82,1.92])bx(u,D-.58,u+.02,D-.55,.9,1.1,fc,MT);
 // 玄関とドア
 top(.08,D-.95,1.25,D-.02,.01,H_(0x8f8c86));bx(.2,D-.05,1.05,D-.01,0,2,H_(0x55483c));bx(.14,D-.07,.2,D,0,2.06,WH);bx(1.05,D-.07,1.11,D,0,2.06,WH);bx(.14,D-.07,1.11,D,2,2.06,WH);{const c=q(.94,D-.1);K.rod([c[0],F+.9,c[1]],[c[0],F+1.1,c[1]],.013,fc,MT,6)}for(const u of[.42,.56])bx(u,D-.5,u+.09,D-.24,.01,.08,H_(0x7c2b26));
 // 本棚 (広い部屋だけ) と壁の絵
 if(D>4.5){bx(.02,2.75,.3,3.65,0,1.6,W2.map(v=>v*.75));for(let r=0;r<4;r++)for(let i=0;i<9;i++){const h=.22+.09*R(i+r*11);bx(.1,2.8+i*.09,.305,2.875+i*.09,.06+r*.39,.06+r*.39+h,H_([0x8a3b32,0x35586b,0xc9b98e,0x4f6a4a,0x2f3338,0xb98a3e][R(i*3+r*17)*6|0]))}}
 if(W>=5.2&&D>=4.6){bx(W-.45,2.2,W-.05,3.5,0,.4,W2.map(v=>v*.7));bx(W-.27,2.3,W-.23,3.4,.48,1.12,H_(0x101315));bx(W-.3,2.75,W-.2,2.95,.4,.5,H_(0x101315))}
 bx(.0,1.2,.02,1.8,1.25,1.95,H_(0xefe9da));bx(.02,1.25,.024,1.75,1.3,1.9,H_(0x49645c));bx(.024,1.35,.027,1.65,1.45,1.7,H_(0xd9b45a));
 // 照明
 {const c=q(W/2,D/2);K.rod([c[0],F+H-.07,c[1]],[c[0],F+H-.005,c[1]],.3,H_(0xfff2dc),LITE(1.5),20);K.cap([...Array(20)].map((_,i)=>q(W/2+Math.sin(i*.31416)*.3,D/2+Math.cos(i*.31416)*.3)),F+H-.071,H_(0xfff2dc),LITE(1.5),-1)}
 K.swap(...old);const g=new T.Group,add=(o,m,s)=>{const e=new T.Mesh(o.make(),m);e.frustumCulled=false;e.receiveShadow=!!s;g.add(e);return e};add(B,M.archRoom,1);add(G,M.glassPane).renderOrder=3;
 // 外から見たときの、この部屋の印
 if(mark){const o=new Geo({em:1}),c=H_(0xffb52e),t=.16,e={em:1.35},r=(u0,u1,v0,v1)=>{const s=q(u0,-.34),x=q(u1,-.34);o.quad([s[0],F+v0,s[1]],[x[0],F+v0,x[1]],[x[0],F+v1,x[1]],[s[0],F+v1,s[1]],c,e)};r(0,W,-.05,-.05+t);r(0,W,H-t,H);r(0,t,0,H);r(W-t,W,0,H);const b=p.b,Y=b.g+b.h,z=Math.max(1,Math.sqrt(b.area)*.06);b.p.forEach((a,i)=>{const c2=b.p[(i+1)%b.p.length];o.rod([a[0],Y+.15,a[1]],[c2[0],Y+.15,c2[1]],.13,.13,5,c,e)});o.rod([b.cx,Y+z*1.6+2.6,b.cz],[b.cx,Y+2.6,b.cz],z,.02,18,H_(0xe0402a),{em:1.2});o.ball(b.cx,Y+z*2+2.6,b.cz,z*1.06,z*1.06,z*1.06,H_(0xe0402a),{em:1.2},16,10);g.userData.hl=add(o,M.props)}
 C.group.add(g);return g}
const drop=g=>{if(g){C.group.remove(g);g.traverse(o=>o.geometry?.dispose())}};
// ---------- 住む ----------
let now=null,walls=[];
export const resolve=h=>{if(!h)return null;let b=C.blds.find(b=>b.i===h.i);if(!b||d2(b.cx,b.cz,h.x,h.z)>4)b=C.inBuilding(h.x,h.z);return why(b)?null:b};
export function settle(h){if(now)drop(now.g);for(const w of walls)w.y0=w.y1=-9999;walls=[];now=null;C.room.p=null;const b=resolve(h),p=b&&plan(b,h.fl);if(!p)return null;const{q,W,D,F,H}=p,g=build(p),y=[F-1,F+3.2];const box=(u0,v0,u1,v1)=>{const l=[q(u0,v0),q(u1,v0),q(u1,v1),q(u0,v1),q(u0,v0)];for(let i=0;i<4;i++)walls.push(C.addWall([l[i],l[i+1]],...y))};
 box(0,0,W,D);const low=y[1];y[1]=F+.45;box(0,.3,1.1,2.42);y[1]=F+.7;box(W-.7,.4,W,1.75);y[1]=low;box(1.38,D-.57,2.38,D);box(Math.max(2.5,W-2.7),D-.63,W,D);
 const xs=p.ring.map(a=>a[0]),zs=p.ring.map(a=>a[1]);if(now0)K.plats.splice(K.plats.indexOf(now0),1);now0={p:p.ring,y:()=>F,in:1,x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs)};K.plats.push(now0);C.room.p=p.ring;C.room.F=F;C.room.H=H;
 const at=(u,v)=>{const a=q(u,v);return{x:a[0],z:a[1],y0:F+.5}},yaw=Math.atan2(...p.out);now={...p,g,gate:gate(b),yaw,start:at(clamp(W*.5,2,2.6),D-1.5),door:at(.62,D-.75),bed:at(1.5,1.5),wear:at(1.88,D-.95),name:area(b.cx,b.cz)+'の'+(isIe(b)?'家':p.fl+'階')};return now}
let now0=null;export const home=()=>now;
export const inside=c=>!!now&&C.inRoom(c.x,c.z,c.y);
export function tick(c){if(now)now.g.visible=d2(c.x,c.z,now.b.cx,now.b.cz)<60}
// ---------- えらぶ画面 ----------
const GO=[['国分町',140.8702,38.2632],['定禅寺通',140.8685,38.2657],['仙台駅の東',140.8875,38.2600],['片平・東北大',140.8735,38.2535],['川内・東北大',140.8530,38.2590],['榴岡公園',140.8950,38.2625],['広瀬川のそば',140.8600,38.2660],['愛宕橋',140.8790,38.2470]];
let st=null;
export function pick({cancel,sel}={}){return new Promise(res=>{let e=$('pick');if(!e){e=document.createElement('section');e.id='pick';document.body.append(e)}e.hidden=false;
 e.innerHTML=`<div class="pm"><canvas></canvas><h2>どこに住む？</h2><nav>${GO.map((g,i)=>`<button data-g="${i}">${g[0]}</button>`).join('')}<button data-g="r" class="r">おまかせ</button></nav><p>好きな建物を押す。ホイールで拡大、ドラッグで移動。</p></div><div class="pc"><h3></h3><p class="ad"></p><dl></dl><div class="bt"><div class="fl"><button data-f="-1" aria-label="下の階">－</button><b></b><button data-f="1" aria-label="上の階">＋</button></div><button class="see"></button><button class="ok">ここに住む</button></div></div>${cancel?`<button class="no">${esc(cancel)}</button>`:''}`;
 const cv=e.querySelector('canvas'),g=cv.getContext('2d');st={e,cv,g,mx:0,mz:0,k:1.6,b:null,p:null,in:0,t:0,res,msg:''};const q=s=>e.querySelector(s);
 const end=v=>{removeEventListener('resize',draw);drop(st.g3);st=null;e.hidden=true;e.innerHTML='';sfx('uiOk');res(v)};
 for(const b of e.querySelectorAll('[data-g]'))b.onclick=()=>{sfx('ui');const i=b.dataset.g;if(i==='r'){let c=null;for(let n=0;n<400;n++){const o=any(C.blds);if((o.k===KD.集合住宅||isIe(o))&&!why(o)&&o.cx>-2600&&o.cx<2400&&Math.abs(o.cz)<1700&&plan(o,1)){c=o;break}}if(c)go(c)}else near(...C.at(GO[i][1],GO[i][2]))};
 for(const b of e.querySelectorAll('[data-f]'))b.onclick=()=>{if(!st.p)return;sfx('ui');choose(st.b,clamp(st.p.fl+ +b.dataset.f,1,st.p.n))};
 q('.see').onclick=()=>{if(!st.p)return;sfx('ui');st.in^=1;st.t=0;card()};q('.ok').onclick=()=>{if(st.p)end({i:st.b.i,x:st.b.cx,z:st.b.cz,fl:st.p.fl})};if(cancel)q('.no').onclick=()=>end(null);
 input(cv);addEventListener('resize',draw);const b=resolve(sel);b?go(b,sel.fl):near(...C.at(GO[1][1],GO[1][2]))})}
// その場所のそばの、住みやすい建物から始める
function near(x,z){const l=C.blds.filter(b=>d2(b.cx,b.cz,x,z)<260&&(b.k===KD.集合住宅||isIe(b))&&!why(b)).sort((a,b)=>(a.k===KD.集合住宅?0:300)+d2(a.cx,a.cz,x,z)-(b.k===KD.集合住宅?0:300)-d2(b.cx,b.cz,x,z));for(const b of l)if(plan(b,1)){go(b);return}st.mx=x;st.mz=z;draw()}
function go(b,fl){st.mx=b.cx;st.mz=b.cz;st.k=Math.max(st.k,1.6);choose(b,fl)}
export function choose(b,fl){const w=why(b);if(w){st.msg=w;card();return false}const n=floors(b);let f=fl??(n>1?Math.max(2,Math.ceil(n*.7)):1),p;while(!(p=plan(b,f))&&f>1)f--;if(!p){st.msg='この建物には部屋が入りません';card();return false}drop(st.g3);if(st.b!==b){st.t=0;st.in=0}st.b=b;st.p=p;st.msg='';st.g3=build(p,1);
 const a=gate(b),[sx,sz]=C.STATION,r=a&&C.route(a.x,a.z,sx,sz,{oneway:false});let L=0;if(r)for(let i=1;i<r.length;i++)L+=d2(...r[i],...r[i-1]);st.min=Math.max(1,Math.round((L||d2(b.cx,b.cz,sx,sz)*1.3)/80));
 // 手前の建物に隠れない高さから見る
 const c=[b.cx+p.out[0]*Math.sqrt(b.area)*.5,b.cz+p.out[1]*Math.sqrt(b.area)*.5];st.R=clamp(b.h*1.65+Math.sqrt(b.area)*1.05,30,230);for(st.up of[.35,.55,.8,1.1]){const y=p.F+1.3,dy=b.g+b.h*.5+st.R*st.up-y,dx=p.out[0]*st.R,dz=p.out[1]*st.R,l=Math.hypot(dx,dy,dz);if(C.ray(c[0]+p.out[0],y,c[1]+p.out[1],dx/l,dy/l,dz/l,l,false).t>=l-1)break}card();draw();return true}
function card(){const{e,b,p}=st,q=s=>e.querySelector(s);if(p){q('h3').textContent=label(b);q('dl').innerHTML=[['仙台駅まで',`歩いて約${st.min}分`],['窓の向き',dir(p.out)],['見晴らし',p.see>230?'とても良い':p.see>90?'良い':p.see>35?'ふつう':'となりが近い'],['部屋',`${(p.W*p.D).toFixed(0)}㎡`]].map(([a,c])=>`<div><dt>${a}</dt><dd>${c}</dd></div>`).join('');q('.fl').hidden=p.n<2;q('.fl b').innerHTML=`${p.fl}階<small>${p.n}階建て</small>`;q('.see').textContent=st.in?'外から見る':'部屋の中を見る'}const a=q('.ad');a.textContent=st.msg||(b?area(b.cx,b.cz)+'のあたり':'');a.classList.toggle('ng',!!st.msg);if(st.msg)sfx('bad')}
function input(cv){const pt=new Map;let mv=0,pd=0;const pos=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};cv.onpointerdown=e=>{pt.set(e.pointerId,pos(e));mv=0;try{cv.setPointerCapture(e.pointerId)}catch{}};
 cv.onpointermove=e=>{const o=pt.get(e.pointerId);if(!o)return;const n=pos(e);if(pt.size===1){st.mx-=(n[0]-o[0])/st.k;st.mz-=(n[1]-o[1])/st.k;mv+=Math.abs(n[0]-o[0])+Math.abs(n[1]-o[1])}pt.set(e.pointerId,n);if(pt.size===2){const[a,b]=[...pt.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pd)st.k=clamp(st.k*d/pd,.12,7);pd=d;mv=99}draw()};
 const up=e=>{if(pt.has(e.pointerId)&&mv<8&&e.type==='pointerup'){const[u,v]=pos(e),x=st.mx+(u-cv.clientWidth/2)/st.k,z=st.mz+(v-cv.clientHeight/2)/st.k;if(st.k<.7){st.mx=x;st.mz=z;st.k=1.8;draw()}else if(choose(C.inBuilding(x,z)))sfx('ui')}pt.delete(e.pointerId);pd=0};cv.onpointerup=up;cv.onpointercancel=up;
 cv.onwheel=e=>{e.preventDefault();const[u,v]=pos(e),w=cv.clientWidth/2,h=cv.clientHeight/2,x=st.mx+(u-w)/st.k,z=st.mz+(v-h)/st.k;st.k=clamp(st.k*Math.exp(-e.deltaY*.0015),.12,7);st.mx=x-(u-w)/st.k;st.mz=z-(v-h)/st.k;draw()}}
function draw(){if(!st)return;const{cv,g,k,mx,mz}=st,D=Math.min(2,devicePixelRatio||1),W=cv.clientWidth,H=cv.clientHeight,B=C.B;st.mx=clamp(mx,B.x0,B.x1);st.mz=clamp(mz,B.z0,B.z1);cv.width=W*D;cv.height=H*D;g.setTransform(D,0,0,D,0,0);g.fillStyle='#161d1e';g.fillRect(0,0,W,H);const X=x=>W/2+(x-st.mx)*k,Z=z=>H/2+(z-st.mz)*k;g.imageSmoothingQuality='high';g.drawImage(C.mapCv,X(B.x0),Z(B.z0),(B.x1-B.x0)*k,(B.z1-B.z0)*k);
 if(k>.7){const x0=st.mx-W/2/k-40,x1=st.mx+W/2/k+40,z0=st.mz-H/2/k-40,z1=st.mz+H/2/k+40,P=[new Path2D,new Path2D,new Path2D,new Path2D];for(const b of C.blds){if(b.cx<x0||b.cx>x1||b.cz<z0||b.cz>z1||b.open)continue;const o=P[why(b)?0:isIe(b)?1:b.k===KD.集合住宅?2:3];b.p.forEach((q,i)=>i?o.lineTo(X(q[0]),Z(q[1])):o.moveTo(X(q[0]),Z(q[1])));o.closePath()}['#333d3f','#4f7486','#c29a52','#6c7672'].forEach((c,i)=>{g.fillStyle=c;g.fill(P[i]);g.strokeStyle='#12181c';g.lineWidth=Math.min(1.2,k*.5);g.stroke(P[i])})}
 if(st.b){g.beginPath();st.b.p.forEach((q,i)=>i?g.lineTo(X(q[0]),Z(q[1])):g.moveTo(X(q[0]),Z(q[1])));g.closePath();g.fillStyle='#c8321f';g.fill();g.strokeStyle='#fff';g.lineWidth=2.5;g.stroke();const q=st.p,c=q.q(q.W/2,0),u=X(c[0]),v=Z(c[1]),a=Math.atan2(q.out[1],q.out[0]);g.fillStyle='#ffc53d66';g.beginPath();g.moveTo(u,v);g.arc(u,v,46,a-.55,a+.55);g.fill();g.fillStyle='#fff';g.strokeStyle='#c8321f';g.lineWidth=3;g.beginPath();g.arc(X(st.b.cx),Z(st.b.cz),6,0,7);g.fill();g.stroke()}
 g.textAlign='center';g.textBaseline='middle';const tx=(s,x,z,f,c)=>{const u=X(x),v=Z(z);if(u<-80||v<-20||u>W+80||v>H+20)return;g.font=f;g.lineWidth=4;g.lineJoin='round';g.strokeStyle='#0d1417';g.strokeText(s,u,v);g.fillStyle=c;g.fillText(s,u,v)};for(const c of campus)if(c[4]*k*k>5200)tx(c[0],c[1],c[2],'700 14px "Zen Kaku Gothic New"','#ffd76a');for(const a of AR)if(k>.2)tx(a[0],a[1],a[2],`${k>.5?22:15}px "Yuji Boku",serif`,'#e9e2d0');
 if(k>.7){const l=[['#4f7486','一戸建て'],['#c29a52','マンション'],['#6c7672','店やビル'],['#333d3f','住めない']];g.font='700 13px "Zen Kaku Gothic New"';g.textAlign='left';g.fillStyle='#12181cd0';g.fillRect(W-118,H-104,108,92);l.forEach(([c,s],i)=>{g.fillStyle=c;g.fillRect(W-108,H-94+i*21,14,14);g.fillStyle='#efe6d2';g.fillText(s,W-88,H-87+i*21)})}}
export const state=()=>st;
// 右側に見える本物の街。建物は画面の右寄りに置く
export function view(dt,cam){if(!st?.p)return null;const{b,p}=st;st.t+=dt;const wide=innerWidth>760,fv=st.in?66:42;cam.fov=fv;cam.updateProjectionMatrix();if(st.g3.userData.hl)st.g3.userData.hl.visible=!st.in;let f;
 if(st.in){const a=p.q(p.W*.5,p.D-.35),s=Math.sin(st.t*.35)*.28,o=p.out;cam.position.set(a[0],p.F+1.5,a[1]);const yx=o[0]*Math.cos(s)-o[1]*Math.sin(s),yz=o[1]*Math.cos(s)+o[0]*Math.sin(s);cam.lookAt(a[0]+yx*5,p.F+1.25,a[1]+yz*5)}
 else{const a=Math.atan2(...p.out)+.45+Math.sin(st.t*.16)*.5;cam.position.set(b.cx+Math.sin(a)*st.R,Math.max(b.g+b.h*.5+st.R*st.up,C.gh(b.cx+Math.sin(a)*st.R,b.cz+Math.cos(a)*st.R)+4),b.cz+Math.cos(a)*st.R);cam.lookAt(b.cx,b.g+b.h*.5,b.cz)}
 const t=Math.tan(fv*Math.PI/360);if(wide){cam.rotateY(Math.atan(t*cam.aspect*.5)*(st.in?.85:1));cam.rotateX(-Math.atan(t*(st.in?.22:.2)))}else cam.rotateX(Math.atan(t*.35));return{x:st.in?cam.position.x:b.cx,y:p.F,z:st.in?cam.position.z:b.cz}}
