// 国分町: 国分町通・稲荷小路・虎屋横丁とその周り。建物の形・道・一方通行・凱旋門ビルと交番の位置は OpenStreetMap どおり。
// 地図に載っている店は実名 (mikake.js, mei.js)。すき間をうめる店とスナックの塔の名前は架空。看板の並びや外壁は現地のふんいきに寄せた創作
import * as OM from './omise.js';
import {KN} from './kind.js';
import {T,Geo,clamp,mix,hex,rng} from './util.js';
import * as M from './mats.js';
import * as K from './sendai.js';
import * as RL from './real.js';
import {Atlas,board,ZEN,DELA,YUJI} from './atlas.js';
import {frame,lb} from './eki.js';
import * as MK from './mikake.js';
import * as MJ from './moji.js';
import {look} from './mei.js';
const C=hex,PLN=[-1,1,.5,0],MT=[-1,1,.3,3],PAVE=[1,.6,.62,6],SLT=v=>[0,v,.55,7],ROCK=v=>[0,v,.9,8],LITE=k=>[-1,k,.4,12],NEON=k=>[-1,k,.3,2],GL=K.GL;
const ST={'国分町通':1,'稲荷小路':.92,'虎屋横丁':.95,'元鍛治丁線':.75,'本櫓丁線':.6,'七福通り':.5};
const inZ=(x,z)=>x>-850&&x<-600&&z<-186&&z>-585;
export const mine=new Set,key=(b,x,z)=>b.i+','+x.toFixed(1)+','+z.toFixed(1);
export const own=(b,f)=>mine.has(key(b,f.x,f.z)),bare=n=>n==='国分町通';
let at,B,root=null,edges=[];
// 地図の光(街灯の明るさ)を足す点
export const glow=[],clear=[[-842,-413,8]];
// ---------- 店の名前 (架空) ----------
const SN=['スナック 茜','スナック 紬','BAR 銀河','Club 雫','ラウンジ 藍','スナック 灯','Bar 琥珀','スナック 千鳥','Lounge M','会員制 椿','スナック 夕凪','パブ 花梨','BAR Lapis','酒処 みずき','スナック ひばり','Club 朧','小料理 はぎ','スナック 芙蓉','Bar 13番地','スナック 百合','カラオケ 唄姫','ラウンジ 蝶','Snack 珊瑚','酒場 どんぐり','Darts R7','スナック 恋文','BAR 月兎','スナック すず','Club 紫苑','割烹 青葉','Pub 帆船','スナック みやこ','Bar 夜風','スナック ともしび','LOUNGE 凛','スナック 笹舟','焼鳥 とさか','Shot Bar K2','スナック 桔梗','クラブ 白夜','BAR 三日月','スナック 小町','おでん ゆげ','スナック 春日','Lounge 璃','スナック 風花','鮨 いそべ','Bar 雨宿','スナック まりも','Club 牡丹','炉ばた 七輪','スナック 初音','BAR Nord','スナック 花火','Wine 葡萄','スナック 七夕','Club Σ','スナック 若葉','酒楽 ごろう','スナック 雪洞'];
const VN=['居酒屋','牛たん','焼鳥','カラオケ','ずんだ酒場','ラーメン','寿司','ホルモン','炉端焼','おでん','スナック街','ビリヤード','やきとり大将','せり鍋','立呑み','中華そば','三陸の魚','ダーツ','元祖餃子','海鮮','蕎麦と酒','個室居酒屋','ジンギスカン','大衆酒場'];
const FN=[['大衆酒場 のんき','#b3261e','#fff'],['牛たん 炎陣 国分町','#1b1b1b','#ffcf6a'],['らーめん 雷蔵','#c3281c','#ffe45a'],['炭火焼鳥 とさか','#3a2414','#ffd9a0'],['海鮮居酒屋 荒浜','#12406b','#fff'],['ホルモン 七ツ森','#15110f','#ff5a3c'],['中華 萬福楼','#a81818','#ffd84a'],['カラオケ 唄の城','#f2c200','#c4122f'],['バル ORANGE','#e76a1c','#fff'],['立喰すし 三陸','#f1ead8','#1b2a4a'],['せり鍋 名取屋','#2d5a2b','#fff'],['餃子酒場 ひとくち','#e8b400','#1a1a1a'],['串かつ まるた','#d13a1c','#fff'],['酒と肴 みちのく','#25211e','#f0e4c8'],['BAR & DARTS R7','#0e1320','#5fd6ff'],['焼肉 すみれ亭','#5a1020','#ffd9a0'],['もつ煮 げんこつ','#f4efe2','#a01818'],['蕎麦切り 月山','#e9e2cf','#2b2b2b'],['純喫茶 エンドー','#3b2a20','#f3ead9'],['くすり 杜の夜','#0d5fb0','#fff'],['美容室 ソラ','#24343a','#e9f2f0'],['洋服 仕立屋','#22262a','#f4f2ec'],['ホテル 青葉路','#24344a','#f4f0e0'],['ハンバーガー 樹','#c42520','#ffe08a']];
const CN=['第一銀河ビル','アオバ会館','ニュー稲荷ビル','杜都プラザ','ミカドビル','白鳥会館','エメラルドビル','第三吉野ビル','ブンチョウプラザ','タイガービル','千代ビル','オリオン会館'];
const PAL=[['#fff','#c4122f'],['#fff','#1b3a8f'],['#fff','#111'],['#fff','#7a1f8a'],['#fff','#0f7a4a'],['#1a1420','#ff7ab8'],['#111','#ffd84a'],['#111','#fff'],['#c4122f','#fff'],['#1b2f7a','#fff'],['#5a1f7a','#fff'],['#f7d23a','#1a1a1a'],['#ff8fb8','#fff'],['#0f5f5a','#fff'],['#f6efe0','#6a1f1a'],['#fff','#d9559a']];
const PF=[ZEN,DELA,YUJI,ZEN];
const cell=(i)=>at.add('s'+i,226,119,(g,w,h)=>{const[b,f]=PAL[(i*7+(i/9|0))%16],fo=PF[(i*5+(i>>2))%4];g.fillStyle=b;g.fillRect(0,0,w,h);const n=SN[i%SN.length].split(' '),big=n.at(-1),sm=n.length>1?n[0]:'';if(i%4===1){g.fillStyle=f;g.globalAlpha=.16;g.beginPath();g.arc(w*.82,h*.5,h*.5,0,7);g.fill();g.globalAlpha=1}g.fillStyle=f;const T_=(t,x,y,s,mw,ff,wt)=>{g.font=`${wt} ${s}px ${ff}`;const m=g.measureText(t).width,k=Math.min(1,mw/m);g.save();g.translate(x,y);g.scale(k,1);g.fillText(t,0,0);g.restore()};if(sm){T_(sm,w/2,h*.24,h*.22,w*.8,ZEN,700);T_(big,w/2,h*.63,h*.50,w*.88,fo,fo===ZEN?900:400)}else T_(big,w/2,h*.52,h*.5,w*.88,fo,900);g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=4;g.strokeRect(0,0,w,h)});
const vcell=i=>{const n=VN[i%VN.length],[b,f]=PAL[(i*3+5)%16];return at.add('v'+i,108,108*Math.min(6,Math.max(3.4,[...n].length*.98)),board(n,{b,f,vert:1,font:[DELA,ZEN,YUJI][i%3],wt:i%3===1?900:400,frame:i%2}))};
const fcell=i=>{const[n,b,f]=FN[i%FN.length];return at.add('f'+i%FN.length,670,106,board(n,{b,f,font:i%3===0?DELA:i%3===1?YUJI:ZEN,wt:i%3===2?900:400}))};
const txt=(k,w,h,o)=>at.add('x'+k+w+(o.b||''),w,h,o.draw||board(k,o));
const quadF=(f,u0,u1,v,y0,y1,uv,day=.45,night=.8)=>at.quad(f(u0,v),f(u1,v),y0,y1,uv,day,night);
// 両面の箱看板。f の u 位置に、道へ v0..v1 突き出す
function box2(f,u,v0,v1,y0,y1,uv,night=.8,day=.5,t=.22){const a=f(u-t/2-.012,-v1),b=f(u-t/2-.012,-v0),c=f(u+t/2+.012,-v0),d=f(u+t/2+.012,-v1);at.quad(b,a,y0,y1,uv,day,night);at.quad(d,c,y0,y1,uv,day,night)}

// 地図の業種 → [店先の形, 看板の番号]
const FT={牛たん:[1,[1]],居酒屋:[0,[0,4,10,12,13,16]],食堂:[1,[0,16,17]],中華:[4,[2,6,11]],寿司:[1,[9]],焼肉:[2,[5,15]],レストラン:[4,[8]],カフェ:[4,[8,18]],バー:[3,[14]],コンビニ:[6,[0]],娯楽:[4,[7]],ベーカリー:[4,[18]],ドラッグ:[4,[19]],美容:[4,[20]],衣料:[4,[21]],ホテル:[4,[22]],ファストフード:[4,[23]]};
// i 番目の間口に入る店。数が合わないときも左からの順番は守る
const slot=(os,i,ns,s0,sw)=>{if(os.length>=ns)return os[Math.floor(i*os.length/ns)].s;const at=os.map(o=>clamp(Math.floor((o.u-s0)/sw*ns),0,ns-1));for(let j=1;j<at.length;j++)at[j]=Math.max(at[j],at[j-1]+1);for(let j=at.length-1,m=ns-1;j>=0;j--,m--)at[j]=Math.min(at[j],m);const j=at.indexOf(i);return j<0?null:os[j].s};
// ---------- 建物の正面 ----------
const CLAD=[[0xe8e4da,[8,1.1,.45,0]],[0xb7a48c,[8,1.2,.5,0]],[0x7b4a3a,[8,1.0,.5,0]],[0xd6d8d6,[6,3.2,.45,0]],[0x4b4f52,[1,1.2,.35,6]],[0xd9c6a4,[7,3,.7,0]],[0x9fa7aa,[6,2.6,.45,0]],[0x2c2e33,[1,.9,.25,6]],[0xc9b49a,[8,1.3,.5,0]],[0xf0ede4,[7,3,.7,0]],[0x8a5b46,[8,1.0,.5,0]],[0x70767a,[8,1.2,.4,0]]];
let nb=0;
function face(b,a,c,l,e,main,gh){const R=rng(b.i*17+(l*13|0)),dx=(c[1]-a[1])/l,dz=-(c[0]-a[0])/l,f=frame(c[0]+dx*.0,c[1]+dz*.0,-dx,-dz),y0=Math.min(gh(...a),gh(...c)),g0=(gh(...f(l/2,-1.2)))+.16,top=b.g+b.h,H=top-g0;if(H<4)return;nb++;
 const s=b.i%CLAD.length,[cc,ck]=CLAD[s],col=C(cc),gf=Math.min(3.7,H-.4),nf=Math.max(0,Math.round((H-gf-.9)/3.25)),fh=nf?(H-gf-.9)/nf:0,rl=RL.ids.has(b.i),v=rl?-.42:-.16;   // rl: 2階から上は実物の壁を見せる
 if(rl){for(const u of[0,l])K.wall(f(u,v),f(u,.3),y0-.6,g0+gf,C(0x3a3836),[1,.8,.4,6],0,g0),K.wall(f(u,.3),f(u,v),y0-.6,g0+gf,C(0x3a3836),[1,.8,.4,6],0,g0);lb(f,0,v,l,.3,g0+gf-.02,g0+gf+.1,C(0x4a4a48))}
 // 上の階: 壁の地に、柱と窓の帯
 if(nf&&!rl){K.wall(f(0,v),f(l,v),g0+gf-.05,top+.15,col,ck,0,g0);for(const u of[0,l])K.wall(f(u,v),f(u,.1),g0-.6,top+.15,col,ck,0,g0);
  const st=(b.i>>1)%5,bw=st===2?1.5:st===3?3.4:2.3,n=Math.max(1,Math.floor((l-.7)/bw)),w=(l-.7)/n;for(let k=0;k<nf;k++){const ya=g0+gf+k*fh,wy0=ya+(st===3?.35:.95),wy1=ya+fh-(st===3?.25:.55);const blank=main&&R()<.16;if(blank){// 1階分の横長看板
    const uv=fcell(R()*FN.length|0);lb(f,.3,v-.16,l-.3,v,ya+.35,ya+.35+Math.min(1.7,fh*.55),C(0x222222));const ww=Math.min(l-.7,9.5);quadF(f,(l-ww)/2,(l+ww)/2,v-.17,ya+.42,ya+.28+Math.min(1.7,fh*.55),uv,.5,.8);continue}
   for(let i=0;i<n;i++){const u0=.35+i*w+.18,u1=.35+(i+1)*w-.18;if(st===4&&(i+k)%4===3)continue;K.wall(f(u0,v-.02),f(u1,v-.02),wy0,wy1,C(st===1?0x6f8a90:0x9fb0b4),GL(b.i%50+k*7+i,w),0,ya);lb(f,u0-.04,v-.09,u1+.04,v,wy0-.08,wy0,C(0xb9bdbd),MT);if(w>2)lb(f,(u0+u1)/2-.025,v-.06,(u0+u1)/2+.025,v,wy0,wy1,C(0x555b5e),MT)}
   if(st===0||st===3)lb(f,.0,v-.2,l,v,ya-.12,ya+.1,col,ck);
   if(st===2)for(let i=0;i<=n;i++)lb(f,.35+i*w-.09,v-.24,.35+i*w+.09,v,ya,ya+fh,col,ck);
   if(R()<.35){const u=.6+R()*(l-2);lb(f,u,v-.5,u+.85,v-.1,ya+.1,ya+.75,C(0xd5d6d2))}}}
 if(!rl)lb(f,-.06,v-.14,l+.06,.25,top+.0,top+.5,col,ck);
 // 1階: 入口ホール(店の案内板とエレベーター) + 店
 const hallR=(b.i&1)===1,hw=l>5.4&&nf>1?1.9:0,hu=hallR?l-hw-.25:.25;K.wall(f(0,v),f(l,v),y0-.7,g0+gf,C(0x3a3836),[1,.8,.4,6],0,g0);
 if(hw){lb(f,hu-.12,v-.1,hu,v+.02,g0-.1,g0+2.9,C(0xb8bcbc),MT);lb(f,hu+hw,v-.1,hu+hw+.12,v+.02,g0-.1,g0+2.9,C(0xb8bcbc),MT);K.wall(f(hu,v-.03),f(hu+hw,v-.03),g0,g0+2.55,C(0xe9e2d2),LITE(.42),0,g0);K.wall(f(hu+.15,v-.05),f(hu+1.0,v-.05),g0,g0+2.1,C(0x9a9d9e),MT);lb(f,hu+.56,v-.06,hu+.585,v-.04,g0,g0+2.1,C(0x333638));lb(f,hu+.3,v-.07,hu+.85,v-.05,g0+2.2,g0+2.36,C(0xff7a2a),LITE(1.4));
  const m=clamp(nf+1,3,8);for(let k=0;k<m;k++){const q=(b.i*3+k*5)%SN.length;quadF(f,hu+1.1,hu+hw-.06,v-.06,g0+.62+k*.23,g0+.83+k*.23,cell(q),.5,1.05)}
  const cn=CN[b.i%CN.length];quadF(f,hu-.05,hu+hw+.05,v-.14,g0+2.62,g0+3.12,txt(cn,320,76,{b:'#1d1d1f',f:'#efe6d0'}),.35,.8);lb(f,hu-.1,v-.13,hu+hw+.1,v,g0+2.58,g0+3.16,C(0x1d1d1f))}
 // 店
 const s0=hw&&!hallR?hu+hw+.35:.2,s1=hw&&hallR?hu-.35:l-.2,sw=s1-s0,os=OM.onWall(b,a).map(s=>({s,u:l-s.u})).sort((a,b)=>a.u-b.u),ns=Math.max(1,Math.round(sw/5.6),Math.min(os.length,Math.floor(sw/2.6)));for(let i=0;i<ns;i++){const u0=s0+sw*i/ns+.08,u1=s0+sw*(i+1)/ns-.08,w=u1-u0;if(w<1.3)continue;const qs=os.length?slot(os,i,ns,s0,sw):null,ty=qs&&FT[qs.gy?'牛たん':KN[qs.k]],t=ty?ty[0]:b.k24&&i===0?6:R()*(qs?5:6)|0,q=ty?ty[1][(b.i+i)%ty[1].length]:R()*FN.length|0,y=g0;if(qs?.sg){lb(f,u0,v-.24,u1,v,y+2.8,y+3.62,C(0x1c1c1c));MK.bay(qs,look(qs,OM.kname(qs)),OM.kname(qs),f,y,u0,u1,v,2.76,2.84,3.58,.24);continue}if(ty)qs.nm=t===6?'NEW DAYBREAK 24':FN[q][0];
  const W=(a,b_,p,r,c_,k_,dv=.03)=>K.wall(f(a,v-dv),f(b_,v-dv),y+p,y+r,c_,k_,a,y);
  if(t===6){W(u0,u1,.05,2.75,C(0xdfe9ea),GL(b.i%40,2.6));W(u0,u1,0,.4,C(0xe6e8e6),PLN,.05);quadF(f,u0,u1,v-.14,y+2.8,y+3.6,txt('NEW DAYBREAK 24',700,86,{b:'#157a50',f:'#fff',bar:'#f2f4f2'}),.7,1.2);lb(f,u0,v-.13,u1,v,y+2.78,y+3.62,C(0x157a50));K.wall(f(u0,v-.06),f(u1,v-.06),y+2.5,y+2.75,C(0xffffff),LITE(1.3));continue}
  if(t<=2){// 和風の居酒屋: 格子、のれん、赤ちょうちん
   W(u0,u1,0,.8,C(0x6b4a30),SLT(.14));W(u0+.1,u1-1.5,.8,2.35,C(0xc9ac7c),GL(b.i%60+i,1.8));W(u0+.1,u1-1.5,.8,2.35,C(0x4a2f1c),[-1,1,.5,0],-1);for(let k=0;k<Math.floor((w-1.6)/.22);k++)lb(f,u0+.12+k*.22,v-.07,u0+.16+k*.22,v-.03,y+.8,y+2.35,C(0x4a2f1c));W(u1-1.45,u1-.1,0,2.2,C(0x7d5634),SLT(.13));const nr=at.add('nr'+q%4,240,90,(g,Wd,Hh)=>{g.fillStyle=['#a11d1d','#1d2c50','#2f2a26','#c9b184'][q%4];g.fillRect(0,0,Wd,Hh);g.fillStyle=q%4===3?'#4a1a12':'#f7efdc';g.font=`400 ${Hh*.62}px ${YUJI}`;['酒','処'].forEach((c,k)=>g.fillText(c,Wd*(k?.75:.25),Hh*.52));g.fillStyle='rgba(0,0,0,.4)';g.fillRect(Wd/2-1.5,Hh*.15,3,Hh)});quadF(f,u1-1.42,u1-.12,v-.18,y+1.62,y+2.2,nr,.4,.55);
   for(let k=0;k<Math.max(1,Math.floor(w/1.5));k++){const p=f(u0+.45+k*1.5,v-.45),yy=y+2.35;B.ball(p[0],yy,p[1],.19,.27,.19,C(k%3===2?0xf4e6c4:0xe02a18),{ak:NEON(1.7),au:[0,0]},10,8);for(const h of[-.27,.27])K.rod([p[0],yy+h-.03,p[1]],[p[0],yy+h+.03,p[1]],.10,C(0x141414),PLN,8)}
   lb(f,u0,v-.62,u1,v,y+2.68,y+2.78,C(0x33261d))}
  else if(t===3){// バー: 黒い壁と細いネオン
   W(u0,u1,0,2.8,C(0x17181b),[1,1.2,.2,6]);W(u1-1.3,u1-.3,0,2.15,C(0x5a2f22),SLT(.5));const nc=C([0xff3f8a,0x3fc8ff,0xffb03a,0x9a5aff][R()*4|0]),P=(u,h)=>{const p=f(u,v-.09);return[p[0],y+h,p[1]]};for(const[a,b_]of[[[u0+.2,.4],[u0+.2,2.5]],[[u0+.2,2.5],[u1-.2,2.5]],[[u1-.2,2.5],[u1-.2,.4]]])K.rod(P(...a),P(...b_),.025,nc,NEON(5),5);quadF(f,u0+.4,Math.min(u1-1.4,u0+2.8),v-.06,y+1.1,y+1.1+Math.min(1.2,(Math.min(u1-1.4,u0+2.8)-u0-.4)*.52),cell(q*3+2),.4,1.1)}
  else if(t===4){// 明るいガラスの店
   W(u0,u1,.05,2.7,C(0xc9d6d4),GL(b.i%70+i*3,2.2));for(const u of[u0,u0+w*.5,u1])lb(f,u-.04,v-.08,u+.04,v,y,y+2.7,C(0x3a3d3f),MT);const p=[f(u0,v-1.1),f(u1,v-1.1),f(u1,v),f(u0,v)],cA=C([0xc4281c,0x1f5f3a,0x1b3a6f,0xe0a01c][q%4]);B.quad([p[0][0],y+2.45,p[0][1]],[p[1][0],y+2.45,p[1][1]],[p[2][0],y+2.95,p[2][1]],[p[3][0],y+2.95,p[3][1]],cA,[0,1,2,3].map(()=>({ak:PLN,au:[0,0]})));K.wall(p[0],p[1],y+2.22,y+2.45,cA,SLT(.4))}
  else{// シャッターや無料案内所
   const inf=main&&R()<.45;if(inf){W(u0,u1,0,2.75,C(0xffd9ea),LITE(.5));quadF(f,u0+.1,u1-.1,v-.05,y+.3,y+2.6,txt('案内',360,220,{draw:(g,Wd,Hh)=>{const gr=g.createLinearGradient(0,0,Wd,0);gr.addColorStop(0,'#ffe23a');gr.addColorStop(1,'#ff9a1c');g.fillStyle=gr;g.fillRect(0,0,Wd,Hh);g.fillStyle='#d5121c';g.font=`400 ${Hh*.25}px ${DELA}`;g.fillText('無料案内所',Wd/2,Hh*.36);g.fillStyle='#1a1a8a';g.font=`900 ${Hh*.12}px ${ZEN}`;g.fillText('お店さがしは おまかせ',Wd/2,Hh*.66)}}),.6,1.1)}else{W(u0,u1,0,2.7,C(0xb9bdbb),[0,.09,.4,7])}}
  // 店の上の看板
  const uv=fcell(q);lb(f,u0,v-.24,u1,v,y+2.8,y+3.62,C(0x1c1c1c));quadF(f,u0+.05,u1-.05,v-.25,y+2.84,y+3.58,uv,.5,.8);
  if(R()<.55){// 道ばたの電飾スタンド
   const p=f(u0+w*(.2+.6*R()),v-1.0),an=R()*.6-.3,ca=Math.cos(an),sa=Math.sin(an),d=[(-dz)*ca-dx*-sa,0],rx=-(-dx)*0;const F2=frame(p[0],p[1],-dx*ca-dz*sa,-dz*ca+dx*sa),yy=gh(...p)+.15,h=1.15;const cl=cell(q*2+i);lb(F2,-.3,-.09,.3,.09,yy,yy+h+.06,C(0xd8d8d4));quadF(F2,-.27,.27,-.1,yy+.12,yy+h,at.add('sb'+(q%14),120,200,board(['生ビール','飲み放題','二軒目','営業中','日替わり','焼酎','カラオケ','御宴会','地酒','ワイン','深夜営業','個室','はしご酒','空席あり'][q%14],{b:PAL[q%16][0],f:PAL[q%16][1],vert:1})),.6,1.15);const G2=frame(p[0],p[1],dx*ca+dz*sa,dz*ca-dx*sa);quadF(G2,-.27,.27,-.1,yy+.12,yy+h,at.add('sb'+(q%14),0,0,()=>{}),.6,1.15)}}
 // 袖看板の塔: 各階の店名が縦に積み上がる
 const tw=(u,sd)=>{const w=main?1.35:1.05,ph=main?.74:.60,y1=Math.min(top+(main?.6:.2),g0+30);let y=g0+3.95;let n=Math.floor((y1-y)/ph);const up=(b.os?.up||[]).filter(s=>s.sg);if(up.length)n=Math.min(n,Math.max(3,up.length));if(n<2)return;const yt=y+n*ph,i0=R()*SN.length|0;lb(f,u-.12,-w-.42,u+.12,-.36,y-.07,yt+.07,C(0x2a2c2f));for(const h of[.3,.98])for(let k=0;k<3;k++){const yy=mix(y+.4,yt-.4,k/2),p=f(u,-.4),q=f(u,0);K.rod([p[0],yy,p[1]],[q[0],yy,q[1]],.05,C(0x3a3d40),MT,5);if(h>.5)break}for(let k=0;k<n;k++){const s=up.length?up[k+(up.length>n&&sd?up.length-n:0)]:null,a=y+k*ph+.02,c=y+(k+1)*ph-.02;if(s){const o=look(s,OM.kname(s));MJ.board(f(u-.13,-.42),f(u-.13,-w-.36),a,c,{...o,st:[]},.7);MJ.board(f(u+.13,-w-.36),f(u+.13,-.42),a,c,{...o,st:[]},.7)}else if(!up.length)box2(f,u,.42,w+.36,a,c,cell((i0+k*7)%SN.length),.78)}if(main)box2(f,u,.42,w+.36,yt-.02,yt+.0,cell(0))};
 if(H>7){if(main||R()<.75)tw(hallR?l-.35:.35);if(main&&l>8)tw(hallR?.35:l-.35,1)}
 // 縦長の一枚看板
 if(l>5&&H>9&&R()<(main?.7:.4)){const uv=vcell(R()*VN.length|0),w=.95,h=w*((uv[3]-uv[1])/(uv[2]-uv[0])),u=l*(.35+.3*R()),y=g0+4.2+R()*Math.max(0,Math.min(6,H-h-5));if(y+h<top+1){lb(f,u-.12,-1.2,u+.12,-.2,y-.06,y+h+.06,C(0x222426));box2(f,u,.22,1.17,y,y+h,uv,.8)}}
 // 屋上の広告とネオンの縁取り
 if(main&&H>16&&l>8&&(b.i%3===0)){const w=Math.min(l-1,12),h=w*.26,uv=fcell(b.i),u=(l-w)/2;for(let k=0;k<=4;k++){const p=f(u+w*k/4,.5);K.rod([p[0],top,p[1]],[p[0],top+1.2+h,p[1]],.07,C(0x55595c),MT,5)}lb(f,u,.25,u+w,.45,top+1.1,top+1.2+h,C(0x222222));quadF(f,u+.05,u+w-.05,.24,top+1.15,top+1.15+h,uv,.5,1.25)}
 if(main&&b.i%4===1&&nf){const nc=C([0xff2f6a,0x35b8ff,0xffa62a][b.i%3]),P=(u,yy)=>{const p=f(u,v-.18);return[p[0],yy,p[1]]};for(const o of[0,.22]){K.rod(P(.12+o,g0+4),P(.12+o,top-.1-o),.03,nc,NEON(4.5),5);K.rod(P(.12+o,top-.1-o),P(l-.12-o,top-.1-o),.03,nc,NEON(4.5),5);K.rod(P(l-.12-o,top-.1-o),P(l-.12-o,g0+4),.03,nc,NEON(4.5),5)}}}

// ---------- 目印 ----------
// 凱旋門ビル: 地上8階。南の通りに面して大きな門の形
function gaisen(b,gh){const a=b.p,R=[];let best=null;for(let i=0;i<a.length;i++){const p=a[i],q=a[(i+1)%a.length],l=K.d2(...p,...q),nz=-(q[0]-p[0])/l;if(nz>.8&&(!best||l>best.l))best={p,q,l}}if(!best)return;const{p,q,l}=best,nx=(q[1]-p[1])/l,nz=-(q[0]-p[0])/l,f=frame(q[0],q[1],-nx,-nz),g=gh(...f(l/2,-1))+.15,top=b.g+b.h+1.2,st=C(0xd9cdb4),K6=[1,1.5,.5,6],v=-.7;
 mine.add(key(b,(p[0]+q[0])/2,(p[1]+q[1])/2));const pw=l*.2,o0=pw,o1=l-pw,cx=l/2,r=(o1-o0)/2,ys=top-5.2-r;
 lb(f,0,v,pw,0,g-.5,top,st,K6);lb(f,l-pw,v,l,0,g-.5,top,st,K6);// 柱
 // アーチの内側はガラスの面、まわりは石
 K.wall(f(o0,-.12),f(o1,-.12),g+3.6,ys+r,C(0x8fa4aa),GL(77,2),0,g);for(let k=1;k<6;k++)lb(f,o0,-.3,o1,0,g+3.5+k*3.1-.25,g+3.5+k*3.1+.15,st,K6);
 const N=22;for(let i=0;i<N;i++){const t0=Math.PI*i/N,t1=Math.PI*(i+1)/N,P=(t,R_,d)=>{const e=f(cx-Math.cos(t)*R_,d);return[e[0],ys+Math.sin(t)*R_,e[1]]},A=P(t0,r,v),D=P(t1,r,v),A2=f(cx-Math.cos(t0)*r,v),D2=f(cx-Math.cos(t1)*r,v),e=(u,w)=>({ak:K6,au:[u,w]});B.quad(A,D,[D2[0],top-4.8,D2[1]],[A2[0],top-4.8,A2[1]],st,[e(-Math.cos(t0)*r,A[1]),e(-Math.cos(t1)*r,D[1]),e(-Math.cos(t1)*r,top-4.8),e(-Math.cos(t0)*r,top-4.8)]);B.quad(P(t0,r,0),P(t1,r,0),D,A,st,[e(0,0),e(1,0),e(1,1),e(0,1)]);K.rod(P(t0,r+.35,v-.06),P(t1,r+.35,v-.06),.16,C(0xeee4cc),PLN,6);K.rod(P(t0,r-.12,v-.02),P(t1,r-.12,v-.02),.035,C(0xffb03a),NEON(4),5)}
 lb(f,-.2,v-.25,l+.2,.3,top-4.8,top-4.2,C(0xeee4cc),K6);lb(f,0,v,l,0,top-4.2,top-.9,st,K6);lb(f,-.35,v-.45,l+.35,.4,top-.9,top-.2,C(0xeee4cc),K6);for(let i=0;i<Math.floor(l/.7);i++)lb(f,.2+i*.7,v-.38,.5+i*.7,v,top-1.15,top-.9,C(0xeee4cc));
 for(const u of[pw*.5,l-pw*.5]){for(let k=0;k<3;k++){const p=f(u+(k-1)*pw*.28,v-.05);K.rod([p[0],g+1,p[1]],[p[0],top-6,p[1]],.09,C(0xeee4cc),PLN,8)}lb(f,u-pw*.42,v-.12,u+pw*.42,v,g-.4,g+1,C(0xb9ab90),K6)}
 quadF(f,l*.14,l*.86,v-.03,top-3.5,top-1.6,txt('GAISENMON',900,150,{b:'#d9cdb4',f:'#4a3a22',sub:'凱 旋 門 ビ ル'}),.25,1.0);
 for(let k=0;k<9;k++)for(const s of[0,1]){const u=s?l-pw+.25:.25;quadF(f,u,u+pw-.5,v-.14,g+4+k*.86,g+4.78+k*.86,cell((k*11+s*5+3)%SN.length),.5,1.1)}
 K.wall(f(o0,-.15),f(o1,-.15),g,g+3.4,C(0xd8dcd6),GL(12,3),0,g);for(const u of[o0,o0+r*.66,o1-r*.66,o1])lb(f,u-.06,-.24,u+.06,-.1,g,g+3.4,C(0x8a7a5a),MT);K.wall(f(cx-r*.3,-.2),f(cx+r*.3,-.2),g,g+2.5,C(0xf4e6c8),LITE(.45),0,g);for(let k=0;k<7;k++)quadF(f,cx-.55,cx+.55,-.22,g+.7+k*.25,g+.93+k*.25,cell(k*5+1),.5,.85);quadF(f,o0+.4,o1-.4,-.2,g+2.6,g+3.35,fcell(3),.5,1.05)}
// 交番
function koban(x,z,gh){const e=edges.filter(e=>e.c<8).map(e=>({e,n:nearP(e.p,x,z)})).sort((a,b)=>a.n.d-b.n.d)[0].n,L=Math.hypot(e.x-x,e.z-z)||1,dx=-(e.x-x)/L,dz=-(e.z-z)/L,f=frame(x-dx*2+dz*3.6,z-dz*2-dx*3.6,dx,dz),y=gh(x,z)+.12,W=7.2,c=C(0xdcd8cc);const p=lb(f,0,0,W,5,y-.6,y+5.6,c,[8,1.1,.5,0]);K.solid(p,y-1,y+5.6);K.wall(f(.5,-.04),f(4.4,-.04),y+.1,y+2.5,C(0xcfe0e0),GL(5,2.6),0,y);K.wall(f(4.8,-.04),f(6.7,-.04),y+.9,y+2.3,C(0xcfe0e0),GL(8,2),0,y);K.wall(f(.5,-.04),f(6.7,-.04),y+3.5,y+4.8,C(0x9fb0b4),GL(9,2),0,y);lb(f,-.1,-1,W+.1,0,y+2.65,y+2.95,C(0xeceae2));quadF(f,1.2,6,-1.02,y+2.98,y+3.42,txt('交番　KOBAN',420,46,{b:'#1b2f6f',f:'#fff'}),.6,.9);const q=f(3.6,-.9);B.ball(q[0],y+3.72,q[1],.24,.24,.24,C(0xff2a1a),{ak:NEON(5),au:[0,0]},12,8);lb(f,-.05,-.05,W+.05,5.05,y+5.6,y+5.85,C(0xb9b5a8))}
export const nearP=(p,x,z)=>{let b={d:1e9};for(let i=0;i<p.length-1;i++){const a=p[i],c=p[i+1],vx=c[0]-a[0],vz=c[1]-a[1],L=vx*vx+vz*vz||1,t=clamp(((x-a[0])*vx+(z-a[1])*vz)/L),X=a[0]+vx*t,Z=a[1]+vz*t,d=Math.hypot(x-X,z-Z);if(d<b.d){const l=Math.sqrt(L);b={d,x:X,z:Z,dx:vx/l,dz:vz/l}}}return b};
// 通りの入口の門。道をまたぐ。(x,z) 道の中心、d=道の向き
function gate(x,z,dx,dz,hw,gh,{s,b,f,font=YUJI,style=0,h=5.6}){const F=frame(x,z,dx,dz),y=gh(x,z),L=hw*2;const col=C([0x8a1f1a,0x2b2f33,0xc8281c][style]);for(const u of[-hw,hw]){const p=F(u,0);K.rod([p[0],y-.3,p[1]],[p[0],y+h+1.3,p[1]],style===2?.2:.13,col,style===1?MT:PLN,12);K.post(p[0],p[1],.2,y-1,y+h)}
 if(style===2){lb(F,-hw-.7,-.16,hw+.7,.16,y+h+1.1,y+h+1.42,col);lb(F,-hw-.9,-.2,hw+.9,.2,y+h+1.42,y+h+1.6,C(0x1c1a1a));lb(F,-hw,-.1,hw,.1,y+h+.2,y+h+.42,col)}else{lb(F,-hw,-.13,hw,.13,y+h,y+h+1.2,col);for(const o of[-.2,.2])K.rod([F(-hw,o)[0],y+h-.08,F(-hw,o)[1]],[F(hw,o)[0],y+h-.08,F(hw,o)[1]],.03,C(0xffb84a),NEON(4.5),5)}
 const uv=txt(s,640,Math.round(640*(style===2?.7/2.2:1.1/(L-.4))),{b,f,font,wt:400}),w=style===2?1.1:hw-.2,y0=y+h+(style===2?.42:.05),y1=y0+(style===2?.68:1.1);at.quad(F(-w,-.21),F(w,-.21),y0,y1,uv,.55,1.1);at.quad(F(w,.21),F(-w,.21),y0,y1,uv,.55,1.1);if(style===2)lb(F,-w,-.2,w,.2,y0,y1,C(0x222222))}

export function build(o){edges=o.edges;const gh=o.gh;at=new Atlas(4096,4096);B=new Geo({ak:4,au:2});const old=K.swap(B,new Geo);const zs=edges.filter(e=>ST[o.names[e.n]]&&e.c<7&&e.p.some(p=>inZ(...p))).map(e=>({e,n:o.names[e.n],k:ST[o.names[e.n]]}));
 for(const{e,n,k}of zs)for(let s=0;s<e.len;s+=8){const q=o.along(e,s);if(inZ(q.x,q.z))glow.push([q.x,q.z,k,(s/8|0)%4])}
 // 道の石だたみ
 for(const{e,n}of zs){const main=n==='国分町通'&&e.c>=5,ina=n==='稲荷小路',tora=n==='虎屋横丁';if(!main&&!ina&&!tora)continue;const s0=e.ra>1?e.ra+.4:0,s1=e.len-(e.rb>1?e.rb+.4:0),N=Math.max(1,Math.ceil((s1-s0)/2)),hw=e.w/2;let pv=null;const lanes=main?[[-hw-e.s+.05,-hw+.55,.17,0xb9b3a6],[-hw+.55,hw-.55,.05,0x8b8780],[hw-.55,hw+e.s-.05,.17,0xb9b3a6]]:[[-hw+.1,hw-.1,.05,ina?0x8d8175:0x9a8c7c]];
  for(let i=0;i<=N;i++){const s=mix(s0,s1,i/N),q=o.along(e,s),P=(v,h)=>{const x=q.x+q.dz*v,z=q.z-q.dx*v;return[x,gh(x,z)+h,z]},row=lanes.map(([a,b,h])=>[P(a,h),P((a+b)/2,h),P(b,h)]);if(pv)lanes.forEach(([a,b,h,c],j)=>{for(const t of[0,1]){const p=pv.row[j],r=row[j],u=t?(a+b)/2:a,w=t?b:(a+b)/2,k=[1,main&&j===1?.45:.3,.6,6],e_=(x,y)=>({ak:k,au:[x,y]}),cc=C(c),m=(i>>2)%4===0&&j===1&&main?C(0x6f6a63):cc;B.quad(p[t+1],p[t],r[t],r[t+1],m,[e_(w,pv.s),e_(u,pv.s),e_(u,s),e_(w,s)])}});pv={row,s}}
  // 車止めと街灯
  if(main)for(let s=s0+4;s<s1-3;s+=9)for(const sg of[-1,1]){const q=o.along(e,s+(sg>0?4.5:0)),v=(hw+.35)*sg,x=q.x+q.dz*v,z=q.z-q.dx*v,y=gh(x,z)+.1,k=Math.round(s/9);if(k%3===1){K.rod([x,y,z],[x,y+5.6,z],.075,C(0x26292c),MT,8,.055);const ax=q.x-x,az=q.z-z,l=Math.hypot(ax,az);K.rod([x,y+5.5,z],[x+ax/l*1.3,y+5.7,z+az/l*1.3],.05,C(0x26292c),MT,6);const F=frame(x+ax/l*1.1,z+az/l*1.1,q.dx,q.dz);lb(F,-.45,-.14,.45,.14,y+5.55,y+5.66,C(0x26292c));K.cap([F(-.4,-.12),F(.4,-.12),F(.4,.12),F(-.4,.12)],y+5.545,C(0xfff0d0),NEON(6),-1);const G=frame(x-ax/l*.1,z-az/l*.1,q.dx,q.dz),uv=at.add('bn',120,300,board('国分町',{b:'#7a1530',f:'#ffe9c0',vert:1,font:YUJI,wt:400})),u=sg>0?.0:.0,F3=frame(x,z,q.dx,q.dz);for(const G2 of[F3,frame(x,z,-q.dx,-q.dz)])quadF(G2,.12,.62,-.02,y+3.2,y+4.45,uv,.4,.5);K.post(x,z,.1,y-1,y+5);K.lamps.push({x,z,y,yaw:Math.atan2(ax,az),lamp:1,big:0})}else{K.rod([x,y,z],[x,y+.8,z],.055,C(0x3a3d40),MT,8);B.ball(x,y+.82,z,.075,.05,.075,C(0xb9bdbf),{ak:MT,au:[0,0]},8,5);K.post(x,z,.08,y-1,y+.8)}}
  // 人の流れ
  const wk=(v,w)=>{const p=[];for(let s=0;s<=e.len;s+=4){const q=o.along(e,s);p.push([q.x+q.dz*v,q.z-q.dx*v])}if(p.length<3)return;const W={p,arc:1,plat:1,cum:[0],w,s:1,c:9,n:-1};for(let j=1;j<p.length;j++)W.cum.push(W.cum[j-1]+K.d2(...p[j],...p[j-1]));W.len=W.cum.at(-1);K.walks.push(W)};if(main){wk(hw+1.3,.9);wk(-hw-1.3,.9)}else{wk(hw+.42,.6);wk(-hw-.42,.6)}}
 // 建物の正面
 for(const b of o.blds){if(!inZ(b.cx,b.cz)||K.SKIP.has(b.i)||b.h<5||b.h>45||b.open||b.t===0||b.t===7)continue;if(b.n==='凱旋門ビル'||b.i===11618){gaisen(b,gh);continue}b.k24=b.i===11722||b.i===13193;const n=b.p.length;for(let i=0;i<n;i++){const a=b.p[i],c=b.p[(i+1)%n],l=K.d2(...a,...c);if(l<3.4)continue;const nx=(c[1]-a[1])/l,nz=-(c[0]-a[0])/l,x=(a[0]+c[0])/2,z=(a[1]+c[1])/2;let best=null;for(const q of zs){const m=nearP(q.e.p,x,z);if(m.d<q.e.w/2+q.e.s+5&&m.d>1&&((m.x-x)*nx+(m.z-z)*nz)/m.d>.75&&(!best||m.d<best.d))best={d:m.d,q}}if(!best)continue;mine.add(key(b,x,z));face(b,a,c,l,best.q.e,best.q.n==='国分町通',gh)}}
 // 交番 (地図の位置) と門
 for(const b of o.blds)if(b.x0<-842&&b.x1>-842&&b.z0<-413&&b.z1>-413&&K.inside(b.p,-842,-413)){K.SKIP.add(b.i);b.y1=b.y0;b.open=1}koban(-842,-413,gh);const at_=(nm,x,z)=>{let b=null;for(const q of zs)if(q.n===nm){const m=nearP(q.e.p,x,z);if(!b||m.d<b.d)b={...m,hw:q.e.w/2+q.e.s}}return b};
 for(const[nm,x,z,t]of[['虎屋横丁',-712,-317,{s:'虎屋横丁',b:'#f3c21c',f:'#1a1410',style:0}],['虎屋横丁',-625,-338,{s:'虎屋横丁',b:'#f3c21c',f:'#1a1410',style:0}],['稲荷小路',-637,-219,{s:'稲荷小路',b:'#7a1218',f:'#ffe7b0',style:2}],['稲荷小路',-725,-564,{s:'稲荷小路',b:'#7a1218',f:'#ffe7b0',style:2}]]){const m=at_(nm,x,z);if(m)gate(m.x,m.z,m.dx,m.dz,m.hw+.1,gh,t)}
 // 稲荷の小さな社 (一番町四丁目の豊川稲荷): 赤い鳥居とのぼり
 {const m=at_('稲荷小路',-682,-401),dx=-682-m.x,dz=-401-m.z,L=Math.hypot(dx,dz)||1,ux=dx/L,uz=dz/L,hw=m.hw+.2;for(let k=0;k<2;k++){const x=m.x+ux*(hw+k*1.1),z=m.z+uz*(hw+k*1.1),F=frame(x,z,ux,uz),y=gh(x,z)+.12,r=C(0xc8281c);for(const u of[-.85,.85]){const p=F(u,0);K.rod([p[0],y,p[1]],[p[0],y+2.7,p[1]],.09,r,PLN,10);K.rod([p[0],y,p[1]],[p[0],y+.25,p[1]],.12,C(0x1a1a1a),PLN,10)}lb(F,-1.25,-.1,1.25,.1,y+2.7,y+2.88,r);lb(F,-1.35,-.13,1.35,.13,y+2.88,y+2.96,C(0x1a1a1a));lb(F,-.85,-.05,.85,.05,y+2.2,y+2.32,r);if(!k)for(const u of[-1.35,1.35])for(const s of[0])at.quad(F(u-.22,-.1),F(u+.22,-.1),y+.5,y+2.3,at.add('nb',90,360,board('稲荷大明神',{b:'#c8281c',f:'#fff',vert:1,font:YUJI,wt:400})),.45,.6,1)}}
 K.swap(...old);root=new T.Group;const m=new T.Mesh(B.make(),M.arch);m.castShadow=m.receiveShadow=true;m.frustumCulled=false;root.add(m,at.mesh());o.group.add(root);B=at=null}
export function tick(c){if(root&&c)root.visible=Math.hypot(Math.max(-850-c.x,0,c.x+600),Math.max(-590-c.z,0,c.z+185))<260}
