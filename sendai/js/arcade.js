// 仙台のアーケード街: ハピナ名掛丁・クリスロード・マーブルロードおおまち・ぶらんど～む一番町・サンモール一番町・一番町四丁目
// 通りの位置は OpenStreetMap。屋根の高さと幅は公表値(ハピナ/クリス 頂部13.08m・壁間11.35m、ぶらんど～む 頂部17.58m・軒12.54m)、
// ほかの通りの寸法・屋根の形・店構えは現地のふんいきに寄せた創作。地図に載っている店は実名、すき間をうめる店の名前は架空
import {T,Geo,clamp,mix,hex,rng} from './util.js';
import * as M from './mats.js';
import * as K from './sendai.js';
import * as RL from './real.js';
import {Atlas,board,ZEN,DELA,YUJI} from './atlas.js';
import {frame,lb} from './eki.js';
import {mine,key,nearP} from './koku.js';
import * as OM from './omise.js';
import {KN} from './kind.js';
import * as MK from './mikake.js';
import * as MJ from './moji.js';
import {look} from './mei.js';
const C=hex,PLN=[-1,1,.5,0],MT=[-1,1,.3,3],LITE=k=>[-1,k,.4,12],SLT=v=>[0,v,.55,7],STN=s=>[1,s,.3,6],POL=s=>[1,s,.12,6],GOODS=s=>[s,1,.4,10],GLZ=(s,w)=>[s,w,.05,1];
// ev=軒 tp=頂部 hw=屋根の半幅 sh=形 fl=床の色 c=骨の色 b=看板の色
const ST=[
 {n:'ハピナ名掛丁',en:'HAPINA NAKAKECHO',ev:9.6,tp:13.08,hw:5.68,sh:'arch',fl:[0xb9aea0,0x9a6a58,0xd8d0c2],sc:.6,c:0xf1f1ec,b:['#d5387c','#fff'],k:STN},
 {n:'クリスロード',en:'CLIS ROAD',ev:9.6,tp:13.08,hw:5.68,sh:'clis',fl:[0xc9c1b2,0x7f8078,0xa8907a],sc:.6,c:0xe9ece8,b:['#0f5a4a','#ffe9b0'],k:STN},
 {n:'マーブルロードおおまち',en:'MARBLE ROAD OMACHI',ev:9.8,tp:13.6,hw:6.2,sh:'arch',fl:[0xe2dacb,0x9a6250,0xb5ab9a],sc:.9,c:0xf4efe2,b:['#5a2a1e','#f6e6c8'],k:POL},
 {n:'ぶらんど～む一番町',en:'VLANDOME ICHIBANCHO',ev:12.54,tp:17.58,hw:7.6,sh:'dome',fl:[0xcdbfa9,0x8f5a4a,0xe4dccb],sc:.6,c:0xf3f1ea,b:['#1b2a55','#ffe2a0'],k:STN},
 {n:'サンモール一番町',en:'SUNMALL ICHIBANCHO',ev:8.6,tp:11.8,hw:6.2,sh:'arch',fl:[0xbfae98,0xc48a4a,0x8f7f70],sc:.5,c:0xe6e4dc,b:['#d9731a','#fff'],k:STN},
 {n:'一番町四丁目',en:'ICHIBANCHO 4-CHOME',ev:10.2,tp:14.4,hw:7.8,sh:'gable',fl:[0xc4bcae,0x7b8a7a,0xa79a88],sc:.6,c:0xeceeea,b:['#1f5a3a','#fff'],k:STN}];
const which=(x,z,s,L)=>x>-1?0:x>-300?1:z<-215?5:z>8?4:Math.abs(x+523)<60&&z<2&&s>=0&&L==='v'?3:2;
const NM=[['くすりの もりのき','#0d5fb0','#fff','drug'],['笹かまぼこ 鐘やま','#a3182a','#fff','gift'],['ずんだ茶寮 みどり','#e4f1d4','#1f6b2e','gift'],['めがねの 青葉堂','#f4f4f2','#0a4a8a','glass'],['時計・宝石 銀嶺','#17181c','#e8d49a','glass'],['呉服 はぎの屋','#5b2a52','#f7e8ff','wear'],['本と文具 えんぴつ','#17405e','#fff','book'],['くつの あるく堂','#c9661a','#fff','wear'],['AOBA CLOTH','#f7f7f5','#222','wear'],['喫茶 ケヤキ','#3b2a20','#f3ead9','cafe'],['ゲーム 電脳横丁','#2a1470','#5affea','game'],['スマホ工房 デンワ屋','#e9002d','#fff','glass'],['お茶の 月山園','#24502d','#f3efcf','gift'],['化粧品 花しずく','#f9d7e4','#a3285a','drug'],['NEW DAYBREAK','#157a50','#fff','drug'],['洋菓子 白鳥','#fbf3e4','#7a3a1e','cafe'],['牛たん 七ツ森','#1b1b1b','#ffcf6a','food'],['うどん ひろせ','#e9dfc6','#2b2b2b','food'],['ドーナツ まるまる','#ff9ab8','#fff','cafe'],['百円の ひゃくや','#f2c200','#c4122f','gift'],['KARAOKE 唄の城','#d4148a','#fff','game'],['仏壇・仏具 光雲堂','#3a2a18','#e8c878','glass'],['こけしと器 もくもく','#7d1f1c','#fff','gift'],['古着 RE:MORI','#2f3a2f','#dfe8c8','wear'],['花 すずらん','#ffffff','#35543a','flower'],['カバンの つちや','#5a3a22','#ffe9c8','wear'],['コンビニ 杜の角','#157a50','#fff','drug'],['居酒屋 さんりく','#2a1c14','#f3e0b0','food'],['中華 萬福','#a81818','#ffd84a','food'],['鮨 みちのく','#1b2a4a','#f1ead8','food'],['焼肉 炎の蔵','#1b1b1b','#ff5a3c','food'],['洋食 けやき','#23432f','#f2ead2','cafe'],['ハンバーガー 樹','#c42520','#ffe08a','cafe'],['美容室 ひいらぎ','#f2efe8','#3a3432','glass'],['整骨院 ほぐし','#e6f0e4','#2c6b3e','glass'],['クリニック モール','#eef3f4','#1f5d86','glass'],['しらかば 歯科','#f0f5f6','#1c7a8c','glass'],['杜の 中央銀行','#1f3f78','#fff','glass'],['不動産 あおば','#f2f4ee','#2c7a43','glass'],['学習塾 まなび','#24479a','#fff','glass'],['旅行 どこでも社','#0f6fa8','#fff','glass'],['BAR 月見坂','#121a24','#8fd6ff','food'],['フィットネス 杜','#1b1b1b','#f2d21d','glass'],['ホテル 青葉路','#24344a','#f4f0e0','glass']];
// 地図の業種 → 上の店の番号
const KM={コンビニ:[26],ドラッグ:[0,13,14],スーパー:[1,12],食料品:[1,2,12],眼鏡:[3],宝飾:[4],衣料:[5,7,8,23,25],"本・趣味":[6],カフェ:[9],娯楽:[10,20],電器:[11],ベーカリー:[15,18],食堂:[17],百円:[19],"花・雑貨":[22,24],居酒屋:[27],中華:[28],寿司:[29],焼肉:[30],レストラン:[31],ファストフード:[32],美容:[33],整体:[34],診療所:[35],歯科:[36],銀行:[37],不動産:[38],塾:[39],旅行:[40],バー:[41],ジム:[42],ホテル:[43],商業施設:[8,25],"家具・工具":[22]},pickN=s=>{if(s.gy)return 16;const l=KM[KN[s.k]];return l?l[(s.i+(s.u|0))%l.length]:-1};
let at,B,F,root=null;
export const glow=[];
const quad=(f,u0,u1,v,y0,y1,uv,d=.55,n=.8)=>at.quad(f(u0,v),f(u1,v),y0,y1,uv,d,n);
const nameUV=i=>{const[n,b,f]=NM[i];return at.add('n'+i,700,118,board(n,{b,f,font:i%3===0?ZEN:i%3===1?YUJI:DELA,wt:i%3===0?900:400}))};
let cnt=0;
const smallUV=i=>{const[n,b,f]=NM[i];return at.add('m'+i,190,190,(g,w,h)=>{g.fillStyle=b;g.fillRect(0,0,w,h);g.strokeStyle=f;g.lineWidth=7;g.strokeRect(9,9,w-18,h-18);const t=n.split(' ').at(-1).slice(0,4);g.fillStyle=f;const q=t.length>2?h*.36:h*.4;g.font=`900 ${q}px ${i%2?DELA:ZEN}`;if(/^[A-Z:]/.test(t)){g.font=`900 ${h*.26}px ${ZEN}`;g.fillText(t,w/2,h/2)}else if(t.length>2){g.fillText(t.slice(0,2),w/2,h*.31);g.fillText(t.slice(2),w/2,h*.70)}else g.fillText(t,w/2,h/2)})};
const sale=i=>at.add('sale'+i%6,120,330,board(['大売出し','夏物処分','新入荷','三割引','創業祭','営業中'][i%6],{b:['#d5121c','#ffe23a','#1b5fae','#d5121c','#7a1f8a','#1f7a4a'][i%6],f:i%6===1?'#d5121c':'#fff',vert:1,font:DELA,wt:400}));

// ---------- 店の正面 ----------
// 壁を店ごとに区切る。地図に店がある所はその位置、あいだは作りものの店でうめる。u は正面の座標 (壁の終わり c から)
function slots(b,a,l){const w=OM.onWall(b,a).map(s=>({s,u:l-s.u})).sort((p,q)=>p.u-q.u);if(!w.length){const n=Math.max(1,Math.round(l/6.4));return[...Array(n)].map((_,i)=>[l*i/n,l*(i+1)/n,null])}const o=[];let e=0;w.forEach((q,i)=>{const nx=w[i+1],half=Math.min(3.4,Math.max(1.5,l/2));let u0=Math.max(e,q.u-half),u1=Math.min(l,nx?(q.u+nx.u)/2:l,q.u+half);if(u0-e>2.6)o.push([e,u0,null]);else u0=e;if(!nx&&l-u1<=2.6)u1=l;o.push([u0,u1,q.s]);e=u1});if(l-e>.3)o.push([e,l,null]);return o}
function face(b,a,c,l,S,gh,i0){const dx=(c[1]-a[1])/l,dz=-(c[0]-a[0])/l,f=frame(c[0],c[1],-dx,-dz),g=gh(...f(l/2,-1.5))+.12,top=Math.min(b.g+b.h,g+S.ev+.5),H=top-g;if(H<3.6)return;const R=rng(b.i*13+(l*7|0)),rl=RL.ids.has(b.i),v=rl?-.42:-.14;
 const wc=C([0xe9e4d8,0xd8cbb6,0xf1efe9,0xb9a48c,0xcfd2d0,0xa06a52,0xe0d2c4][b.i%7]),k=[STN(1.2),[8,1.1,.45,0],PLN,[8,1.2,.5,0],[6,3,.45,0],[8,1,.5,0],STN(.9)][b.i%7];
 K.wall(f(0,v),f(l,v),g-.6,rl?g+4.4:top,wc,k,0,g);if(rl){lb(f,0,v+.01,l,.3,g+4.3,g+4.42,C(0xc9c6be));for(const u of[0,l])K.wall(f(u,v),f(u,.3),g-.6,g+4.4,wc,k,0,g),K.wall(f(u,.3),f(u,v),g-.6,g+4.4,wc,k,0,g)}
 // 2階から上: 大きな窓、布、文字の看板
 const nf=rl?0:Math.max(0,Math.floor((H-4.7)/2.9)),n=Math.max(1,Math.round(l/3.2)),w=l/n;for(let q=0;q<nf;q++){const y=g+4.9+q*((H-4.9)/nf),h=(H-4.9)/nf;for(let i=0;i<n;i++){const u0=i*w+.3,u1=(i+1)*w-.3;if(R()<.14){const t=(i0+i*3+q*5)%26;quad(f,u0,u1,v-.05,y+.5,y+.5+Math.min(h-.8,(u1-u0)*.42),nameUV(t),.45,.7);continue}K.wall(f(u0,v-.03),f(u1,v-.03),y+.35,y+h-.35,C(0x9fb0b2),GLZ(b.i%50+i+q*7,1.6),0,y);lb(f,u0-.05,v-.1,u1+.05,v,y+.25,y+.35,C(0xe3e1da));lb(f,(u0+u1)/2-.03,v-.07,(u0+u1)/2+.03,v,y+.35,y+h-.35,C(0x6b6f70))}}
 // 1階の店
 const sl=slots(b,a,l);for(let i=0;i<sl.length;i++){const u0=sl[i][0]+.12,u1=sl[i][1]-.12,w=u1-u0,sh=sl[i][2],t0=sh?pickN(sh):-1,t=t0>=0?t0:(cnt++*7)%26,ty=NM[t][3],W=(a_,b_,p,q,c_,k_,d=.03)=>K.wall(f(a_,v-d),f(b_,v-d),g+p,g+q,c_,k_,a_,g);if(w<1.4)continue;if(sh?.sg){const o=look(sh,OM.kname(sh)),u=u0+.5,y=g+4.55;lb(f,u0-.12,v-.22,u0+.06,v,g,g+3.55,C(0xe8e6df));W(u0,u1,2.95,3.2,C(0xffffff),LITE(1.25),.02);lb(f,u0-.02,v-.32,u1+.02,v,g+3.2,g+4.25,C(0xf0eee8));MK.bay(sh,o,OM.kname(sh),f,g,u0,u1,v,2.95,3.28,4.17,.32);const p={...o,s:'',st:[]};lb(f,u-.07,-1.28,u+.07,-.32,y-.03,y+.93,C(0x4a4d4f));MJ.board(f(u-.085,-.35),f(u-.085,-1.25),y,y+.9,p,.5,0);MJ.board(f(u+.085,-1.25),f(u+.085,-.35),y,y+.9,p,.5,0);const a=f(u,-.35),e=f(u,.1);K.rod([a[0],y+.7,a[1]],[e[0],y+.7,e[1]],.03,C(0x4a4d4f),MT,4);continue}if(sh)sh.nm=t0<0?'':NM[t][0];
  lb(f,u0-.12,v-.22,u0+.06,v,g,g+3.55,C(0xe8e6df));W(u0,u1,3.0,3.2,C(0xffffff),LITE(1.25),.02);
  if(ty==='drug'||ty==='gift'||ty==='book'){W(u0,u1,0,3.0,C(0xffffff),GOODS(t+1));const m=Math.floor(w/1.7);for(let q=0;q<m;q++){if(q===(m>>1)&&m>2)continue;const a=u0+q*w/m+.12,e=a+w/m-.3,d=v-.95;const p=lb(f,a,d,e,v-.15,g,g+.78,C(ty==='drug'?0xe9ecee:0x9a7048));K.wall(f(a,d-.01),f(e,d-.01),g+.05,g+.74,C(0xffffff),GOODS(q+t));K.solid(p,g-.3,g+.8);for(let z=0;z<6;z++){const s=a+.06+z%3*((e-a)/3),hh=.1+R()*.2;lb(f,s,d+.08+(z/3|0)*.36,s+(e-a)/3-.08,d+.38+(z/3|0)*.36,g+.78,g+.78+hh,C([0xc4202a,0xf0e2c0,0x2f6fa0,0xe7b43a,0x3f8a4a,0xe79ab4][R()*6|0]))}if(q%2===0){const uv=sale(t+q);const y0=g+1.15;for(const s of[0])at.quad(f(e-.35,d+.05),f(e-.02,d+.05),y0,y0+.9,uv,.6,.8,1)}}}
  else if(ty==='game'){W(u0,u1,0,3.0,C(0x1c1430),STN(.9));for(let q=0;q<Math.floor(w/1.15);q++){const a=u0+.2+q*1.15;lb(f,a,v-.5,a+.85,v-.05,g,g+1.9,C([0xe23a8a,0x2fa8e8,0xf2c21c][q%3]));K.wall(f(a+.08,v-.52),f(a+.77,v-.52),g+.85,g+1.7,C([0xbff2ff,0xffd9ef,0xfff2b0][q%3]),LITE(1.2))}W(u0,u1,2.7,3.0,C(0xff4fc0),LITE(1.6),.05)}
  else if(ty==='food'){W(u0,u1,0,3,C(0x6a4a32),SLT(.13));W(u0+.3,u1-1.7,.9,2.5,C(0xc9ac7c),GLZ(t,1.8),.05);quad(f,u1-1.55,u1-.15,v-.16,g+1.75,g+2.35,at.add('nr',240,96,(g,Wd,Hh)=>{g.fillStyle='#1d2c50';g.fillRect(0,0,Wd,Hh);g.fillStyle='#f7efdc';g.font=`400 ${Hh*.6}px ${YUJI}`;['営','業','中'].forEach((c,k)=>g.fillText(c,Wd*(k+.5)/3,Hh*.52))}))}
  else if(ty==='flower'){W(u0,u1,0,3,C(0xdfe8dc),GLZ(t,2));for(let q=0;q<w*4;q++){const p=f(u0+.2+R()*(w-.4),v-.3-R()*.7),h=.3+R()*.5;B.rod([p[0],g,p[1]],[p[0],g+h*.6,p[1]],.1,.13,7,C(0x9fa8a6),{ak:MT,au:[0,0]});for(let z=0;z<4;z++)B.ball(p[0]+(R()-.5)*.26,g+h+R()*.2,p[1]+(R()-.5)*.26,.08,.08,.08,C([0xd8405a,0xf2d14a,0xffffff,0xe78ab0,0x8f6ac0][R()*5|0]),{ak:PLN,au:[0,0]},6,4)}}
  else{W(u0,u1,.05,2.95,C(0xdfe6e4),GLZ(t*3+i,ty==='cafe'?2.6:2));W(u0,u1,0,.32,C(0x3a3d3f),PLN,.05);for(let q=0;q<=Math.round(w/2);q++){const u=mix(u0+.03,u1-.03,q/Math.round(w/2));lb(f,u-.03,v-.09,u+.03,v,g,g+2.95,C(0x55595a),MT)}if(ty==='wear'){for(const u of[u0+w*.2,u0+w*.8]){const p=f(u,v-.6),q=f(u+.9,v-.6);for(const e of[p,q])K.rod([e[0],g,e[1]],[e[0],g+1.3,e[1]],.02,C(0xb9bdbf),MT,4);K.rod([p[0],g+1.3,p[1]],[q[0],g+1.3,q[1]],.02,C(0xb9bdbf),MT,4);for(let z=0;z<8;z++)lb(f,u+.05+z*.105,v-.78,u+.1+z*.105,v-.42,g+.6,g+1.26,C([0x23272c,0x7b8a96,0xd8d2c4,0x8b2f2a,0x2f4358,0xb08a5a][R()*6|0]))}}}
  lb(f,u0-.02,v-.32,u1+.02,v,g+3.2,g+4.25,C(0xf0eee8));quad(f,u0+.06,u1-.06,v-.34,g+3.28,g+4.17,nameUV(t),.62,.85);
  // 軒から下がる、そろいの角看板
  const u=u0+.5,uv=smallUV(t);{const y=g+4.55,p0=-1.25,p1=-.35;lb(f,u-.07,p0-.03,u+.07,p1+.03,y-.03,y+.93,C(0x4a4d4f));at.quad(f(u-.085,p1),f(u-.085,p0),y,y+.9,uv,.6,.85);at.quad(f(u+.085,p0),f(u+.085,p1),y,y+.9,uv,.6,.85);const a=f(u,-.35),e=f(u,.1);K.rod([a[0],y+.7,a[1]],[e[0],y+.7,e[1]],.03,C(0x4a4d4f),MT,4)}}}

// ---------- 屋根と床 ----------
const prof={arch:t=>Math.sqrt(1-t*t*.98),clis:t=>.62*(1-Math.abs(t))+.38*Math.sqrt(1-t*t*.98),dome:t=>Math.abs(t)>.55?.62*(1-Math.abs(t))/.45:.62+.38*Math.sqrt(Math.max(0,1-(t/.55)**2)),gable:t=>1-Math.abs(t)};
function run(e,s0,s1,S,o){const gh=o.gh,al=o.along,c=C(S.c),step=S.sh==='dome'?6:5,n=Math.max(1,Math.round((s1-s0)/step)),gp=K.pane(),J=S.sh==='gable'?4:10,pr=prof[S.sh],hw=S.hw;let pv=null,pf=null;
 const cross=s=>{const q=al(e,s);return(v,h)=>{const x=q.x+q.dz*v,z=q.z-q.dx*v;return[x,h,z]}};
 // 頂部の高さは道の中心の地面から
 for(let i=0;i<=n;i++){const s=mix(s0,s1,i/n),q=al(e,s),y=gh(q.x,q.z)+.05,P=cross(s),row=[];for(let j=0;j<=J;j++){const t=-1+2*j/J;row.push(P(t*hw,y+S.ev+(S.tp-S.ev)*pr(t)))}
  for(let j=0;j<J;j++)K.rod(row[j],row[j+1],i%2?.055:.12,c,PLN,6);
  // 柱
  if(i%2===0)for(const g of[-1,1]){const p=P(g*(hw-.12),0),b=P(g*(hw-.9),0);K.rod([p[0],y-.5,p[2]],[p[0],y+S.ev,p[2]],.13,c,PLN,10);K.rod([p[0],y,p[2]],[p[0],y+.9,p[2]],.19,C(0x8c8478),STN(.4),10);K.post(p[0],p[2],.17,y-1,y+5);K.rod([p[0],y+S.ev-1.7,p[2]],[b[0],y+S.ev+(S.tp-S.ev)*pr(.88)-.05,b[2]],.06,c,PLN,6);
   // 柱の灯り
   const L=P(g*(hw-.55),0);B.ball(L[0],y+4.6,L[2],.2,.2,.2,C(0xffeccb),{ak:LITE(1.6),au:[0,0]},10,8);K.rod([p[0],y+4.6,p[2]],[L[0],y+4.6,L[2]],.03,C(0x4a4d4f),MT,4)}
  if(pv){for(let j=0;j<J;j++){gp.quad(pv[j],row[j],row[j+1],pv[j+1],[1,1,1])}for(let j=0;j<=J;j+=J>4?2:1)K.rod(pv[j],row[j],j===0||j===J?.12:.05,c,PLN,5);
   // 軒の帯と灯り
   for(const j of[0,J]){const a=pv[j],b=row[j],h=.8;B.quad([a[0],a[1]-h,a[2]],[b[0],b[1]-h,b[2]],[b[0],b[1],b[2]],[a[0],a[1],a[2]],c,[0,1,2,3].map(()=>({ak:PLN,au:[0,0]})));K.rod([a[0],a[1]-h-.06,a[2]],[b[0],b[1]-h-.06,b[2]],.05,C(0xfff1d6),LITE(1.7),5)}
   // 天井の中央を走る照明
   const m=J/2;K.rod([pv[m][0],pv[m][1]-1.1,pv[m][2]],[row[m][0],row[m][1]-1.1,row[m][2]],.05,C(0xfff4e0),LITE(1.8),5)}
  // 通りの旗
  if(i%4===2){const y1=y+S.ev-2.2;for(const g of[-1,1]){const a=P(g*(hw-.9),0),fx=q.dz*.38,fz=-q.dx*.38,uv=at.add('fl'+S.n,130,300,board(S.n.replace(/～/g,'〜'),{b:S.b[0],f:S.b[1],vert:1,font:YUJI,wt:400}));at.quad([a[0]-fx,a[2]-fz],[a[0]+fx,a[2]+fz],y1-1.9,y1,uv,.4,.6);at.quad([a[0]+fx,a[2]+fz],[a[0]-fx,a[2]-fz],y1-1.9,y1,uv,.4,.6)}}
  pv=row}
 // 床: 中央と両わきで模様を変える
 const fn=Math.ceil((s1-s0)/2),band=[[-hw,-hw*.62,S.fl[0]],[-hw*.62,-hw*.55,S.fl[1]],[-hw*.55,hw*.55,S.fl[2]],[hw*.55,hw*.62,S.fl[1]],[hw*.62,hw,S.fl[0]]];for(let i=0;i<=fn;i++){const s=mix(s0,s1,i/fn),q=al(e,s),row=band.map(([a,b])=>[a,(a+b)/2,b].map(v=>{const x=q.x+q.dz*v,z=q.z-q.dx*v;return[x,Math.max(gh(x,z),-1e9)+.055,z]}));if(pf)band.forEach(([a,b,cc],j)=>{for(const t of[0,1]){const p=pf.row[j],r=row[j],u=t?(a+b)/2:a,w=t?b:(a+b)/2,E=(x,y)=>({ak:S.k(S.sc),au:[x,y]});let col=C(cc);if(j===2&&(i%6===0))col=C(S.fl[1]);F.quad(p[t+1],p[t],r[t],r[t+1],col,[E(w,pf.s),E(u,pf.s),E(u,s),E(w,s)])}});pf={row,s}}
 // ぶらんど～むの丸い床模様
 if(S.sh==='dome')for(let s=s0+15;s<s1-8;s+=24){const q=al(e,s);for(const[r0,r1,cc]of[[2.6,3,S.fl[1]],[1.2,1.5,S.fl[1]],[.03,.5,0x9a7a45]]){const N=28;for(let i=0;i<N;i++){const P=(r,t)=>{const x=q.x+Math.cos(t)*r,z=q.z+Math.sin(t)*r;return[x,gh(x,z)+.066,z]},t0=i/N*6.283,t1=(i+1)/N*6.283,E={ak:PLN,au:[0,0]};F.quad(P(r0,t1),P(r1,t1),P(r1,t0),P(r0,t0),C(cc),E)}}}
 // 端の門
 const gate=(s,d)=>{const q=al(e,s),y=gh(q.x,q.z)+.05,f=frame(q.x,q.z,q.dx*d,q.dz*d),y0=y+S.ev-2.6,w=hw;lb(f,-w,-.25,w,.25,y0-.12,y0+1.75,C(S.c));const uv=at.add('gt'+S.n,1000,Math.round(1000*1.5/(2*w-.6)),board(S.n,{b:S.b[0],f:S.b[1],font:S.sh==='clis'||S.sh==='dome'?ZEN:DELA,wt:S.sh==='clis'||S.sh==='dome'?900:400,sub:S.en}));quad(f,-w+.3,w-.3,-.28,y0,y0+1.55,uv,.6,.95);const b=frame(q.x,q.z,-q.dx*d,-q.dz*d);quad(b,-w+.3,w-.3,-.28,y0,y0+1.55,uv,.6,.95);
  for(const o of[-.12,1.75])K.rod([f(-w,-.3)[0],y0+o,f(-w,-.3)[1]],[f(w,-.3)[0],y0+o,f(w,-.3)[1]],.045,C(0xfff0c8),LITE(2),5);for(const g of[-1,1]){const p=f(g*(w-.05),0);K.rod([p[0],y-.5,p[1]],[p[0],y+S.ev,p[1]],.3,C(S.c),STN(.7),12);K.post(p[0],p[1],.3,y-1,y+5);const a=f(g*(w-1.3),-.1)}};
 gate(s0+.4,1);gate(s1-.4,-1);
 // ベンチと植え込み
 for(let s=s0+18;s<s1-12;s+=34){const q=al(e,s),f=frame(q.x,q.z,q.dx,q.dz),y=gh(q.x,q.z)+.06;lb(f,-1.1,-.28,1.1,.28,y+.4,y+.47,C(0xa9794a));for(const u of[-.9,.8])lb(f,u,-.2,u+.1,.2,y,y+.4,C(0x34383a));K.solid([f(-1.1,-.28),f(1.1,-.28),f(1.1,.28),f(-1.1,.28)],y-.3,y+.46);for(const g of[-1.7,1.7]){const p=f(g,0);K.rod([p[0],y,p[1]],[p[0],y+.6,p[1]],.36,C(0xb9ab95),STN(.4),12);K.post(p[0],p[1],.38,y-.5,y+1);for(let z=0;z<9;z++)B.ball(p[0]+Math.cos(z*2.4)*.2,y+.75+(z%3)*.13,p[1]+Math.sin(z*2.4)*.2,.19,.17,.19,C([0x6f8a5a,0x7f9a62,0x5f7a4c][z%3]),{ak:[4,.7,.95,0],au:[z*.3,z*.2]},7,5)}}
}
// クリスロードの三瀧山不動院: 赤い提灯が並ぶお寺の入口 (位置は地図どおり)
function fudo(e,o){const m=nearP(e.p,-125,-94),dx=-125-m.x,dz=-94-m.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,f=frame(m.x+ux*5.1,m.z+uz*5.1,ux,uz),y=o.gh(m.x,m.z)+.06,r=C(0xa8241a),w=2.7;for(const u of[-w,w]){lb(f,u-.16,-.16,u+.16,.16,y,y+4.3,r);K.post(...f(u,0),.2,y-.5,y+4)}lb(f,-w-.5,-.25,w+.5,.25,y+4.1,y+4.45,r);const E={ak:SLT(.16),au:[0,0]},c=C(0x3d4446),q=(u,v,h)=>{const p=f(u,v);return[p[0],y+h,p[1]]},ee=(a,b)=>({ak:SLT(.2),au:[a,b]});B.quad(q(-w-1,-1,4.4),q(w+1,-1,4.4),q(w+.5,.3,5.5),q(-w-.5,.3,5.5),c,[ee(0,0),ee(7,0),ee(6.5,1.6),ee(.5,1.6)]);
 K.wall(f(-w,.3),f(w,.3),y,y+4.2,C(0x4a2418),SLT(.2),0,y);K.wall(f(-1.4,.26),f(1.4,.26),y,y+2.9,C(0xffcf8a),LITE(.7),0,y);for(let h=0;h<2;h++)for(let i=0;i<7;i++){const p=f(-w+.45+i*(2*w-.9)/6,-.4),yy=y+3.75-h*.62;B.ball(p[0],yy,p[1],.2,.27,.2,C(0xe5301c),{ak:LITE(1.3),au:[0,0]},10,8);for(const d of[-.27,.27])K.rod([p[0],yy+d-.03,p[1]],[p[0],yy+d+.03,p[1]],.1,C(0x141414),PLN,8)}
 quad(f,-1.5,1.5,-.3,y+4.5,y+5.15,at.add('fudo',420,92,board('三瀧山 不動院',{b:'#2a1a12',f:'#f2cf7a',font:YUJI,wt:400})),.5,.8);for(const u of[-w-.6,w+.6])at.quad(f(u-.24,-.3),f(u+.24,-.3),y+.6,y+2.7,at.add('nobo',90,390,board('不動明王',{b:'#c8281c',f:'#fff',vert:1,font:YUJI,wt:400})),.5,.7,1)}

let box=[0,0,0,0];export const has=e=>e.len>100||e.p.some(p=>p[0]<-400);
export function build(o){at=new Atlas(4096,4096);B=new Geo({ak:4,au:2});F=new Geo({ak:4,au:2});const P=new Geo,old=K.swap(B,P),A=o.arcades.filter(has),segs=[];
 for(const e of A){const a=e.p[0],b=e.p.at(-1),v=Math.abs(a[1]-b[1])>Math.abs(a[0]-b[0]);const cut=[0,e.len];if(!v&&e.p.some(p=>p[0]>30)&&e.p.some(p=>p[0]<-200))cut.splice(1,0,87);for(let i=0;i<cut.length-1;i++){const m=o.along(e,(cut[i]+cut[i+1])/2),S=ST[which(m.x,m.z,0,v?'v':'h')];segs.push({e,s0:cut[i],s1:cut[i+1],S});run(e,cut[i]+(i?0:e===A[0]?0:.5),cut[i+1]-.5,S,o)}}
 let i0=0;for(const b of o.blds){if(K.SKIP.has(b.i)||b.h<4||b.open)continue;const n=b.p.length;for(let i=0;i<n;i++){const a=b.p[i],c=b.p[(i+1)%n],l=K.d2(...a,...c);if(l<2.8)continue;const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;let best=null;for(const g of A){const m=nearP(g.p,x,z);if(m.d<12.5&&m.d>1.5&&((m.x-x)*nx+(m.z-z)*nz)/m.d>.8&&(!best||m.d<best.d))best={d:m.d,g,m}}if(!best||mine.has(key(b,x,z)))continue;const sg=segs.filter(q=>q.e===best.g),S=sg.length>1?(best.m.x>-1?sg.find(q=>q.S===ST[0]):sg.find(q=>q.S===ST[1])).S:sg[0].S;mine.add(key(b,x,z));face(b,a,c,l,S,o.gh,i0);i0+=3}}
 const cl=segs.find(q=>q.S===ST[1]);if(cl)fudo(cl.e,o);
 K.swap(...old);root=new T.Group;const add=(g,m,sh)=>{const q=new T.Mesh(g.make(),m);q.castShadow=sh;q.receiveShadow=true;q.frustumCulled=false;root.add(q);return q};add(B,M.archIn,true);add(F,M.archIn,false);const p=new T.Mesh(P.make(),M.glassPane);p.renderOrder=3;p.frustumCulled=false;root.add(p,at.mesh());o.group.add(root);
 const xs=A.flatMap(e=>e.p.map(p=>p[0])),zs=A.flatMap(e=>e.p.map(p=>p[1]));box=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];pts=A.flatMap(e=>e.p.flatMap((p,i)=>{const q=e.p[i+1];if(!q)return[p];const n=Math.ceil(K.d2(...p,...q)/40);return Array.from({length:n},(_,k)=>[mix(p[0],q[0],k/n),mix(p[1],q[1],k/n)])}));B=F=at=null}
let pts=[];
export function tick(c){if(root&&c)root.visible=pts.some(p=>Math.hypot(p[0]-c.x,p[1]-c.z)<230)}
