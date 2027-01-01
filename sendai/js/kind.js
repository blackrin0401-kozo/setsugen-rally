// 建物1棟ごとの「何の建物か」。中身は地図から作った js/use-data.js (tools/build_use.py)
import {hex} from './util.js';
import {CAMPUS} from './campus-data.js';
import {N,pal,words,bnames,tenants,gas,campus,data} from './use-data.js';
export {gas,campus};
export const KN='不明 コンビニ スーパー ドラッグ 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 宝飾 美容 整体 診療所 歯科 ホテル 銀行 不動産 事務所 塾 娯楽 ジム 本・趣味 電器 花・雑貨 百円 酒 洗濯 家具・工具 自動車 給油所 郵便 眼鏡 旅行 葬祭 文化 寺社 大学 学校 幼稚園 病院 役所 警察 消防 駐車場 動物 駅 倉庫 商業施設 図書館 集合住宅 住宅 教会 体育館 食料品'.split(' ');
export const K={};KN.forEach((n,i)=>K[n]=i);
// 画面に出す呼び名
const SAY={コンビニ:'コンビニ',スーパー:'スーパー',ドラッグ:'薬局・ドラッグストア',食堂:'食事処',中華:'中華・ラーメン',寿司:'寿司・海鮮',焼肉:'焼肉',バー:'バー・スナック',ベーカリー:'パン・菓子',衣料:'衣料品店',宝飾:'宝飾・リサイクル',美容:'美容室・理容室',整体:'整体・はり灸',診療所:'診療所',歯科:'歯科',不動産:'不動産',事務所:'オフィスビル',塾:'塾・教室',娯楽:'娯楽施設',電器:'電器店',百円:'百円・ディスカウント',酒:'酒店',洗濯:'クリーニング',自動車:'自動車の店',給油所:'ガソリンスタンド',郵便:'郵便局',眼鏡:'眼鏡店',旅行:'旅行・レンタカー',葬祭:'葬祭場',文化:'文化施設',寺社:'寺社',幼稚園:'幼稚園・保育園',役所:'公共施設',警察:'警察',消防:'消防',動物:'動物病院・ペット',駅:'駅',倉庫:'倉庫・工場',集合住宅:'マンション・アパート',"家具・工具":'家具・ホームセンター'};
let D=null;const lin=c=>hex(c[0]<<16|c[1]<<8|c[2]);
export async function load(){const b=Uint8Array.from(atob(data),c=>c.charCodeAt(0));D=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer())}
// 店の構え(1階のガラス)がつく種類
const FRONT=new Set('コンビニ スーパー ドラッグ 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 宝飾 美容 整体 銀行 不動産 塾 娯楽 ジム 本・趣味 電器 花・雑貨 百円 酒 洗濯 家具・工具 自動車 眼鏡 旅行 商業施設 食料品 動物 郵便 診療所 歯科'.split(' ').map(n=>K[n]));
const S_=s=>new Set(s.split(' ').map(n=>K[n])),GOOD=S_('コンビニ スーパー ドラッグ 食料品 電器 百円 酒 本・趣味 家具・工具 商業施設 花・雑貨 衣料 ベーカリー'),EAT=S_('食堂 中華 寿司 焼肉 居酒屋 バー カフェ ファストフード レストラン');
const BOX=new Set('スーパー ドラッグ 電器 百円 家具・工具 商業施設 娯楽 自動車 葬祭 体育館'.split(' ').map(n=>K[n])),PUB=new Set('大学 学校 幼稚園 病院 役所 警察 消防 図書館 文化 郵便'.split(' ').map(n=>K[n]));
const TINT={コンビニ:[0xe4e4e0],スーパー:[0xe6e2d6,0xd9d2c0,0xe9e8e4,0xcfc6b4],ドラッグ:[0xe8e6e0,0xdcd8cc],"家具・工具":[0xd9dad6,0xc9cdcb],電器:[0xe2e2de,0xd0d3d4],商業施設:[0xe4dfd2,0xd8d4cb,0xcbb9a2],倉庫:[0xc2c8c7,0xaab3b3,0xd0cdc2,0x8fa0a4],幼稚園:[0xf0dcae,0xf2e6d0,0xe8c9b0,0xd6e3cf],学校:[0xe6dfcc,0xdcd3bd,0xe9e6dc,0xd9c9ab],病院:[0xe9e6dc,0xe2d8c6,0xefeeea],消防:[0xdcd6ca],警察:[0xd9d6cc],駐車場:[0xb4b3ad,0xa7a8a4],百円:[0xe8e2d2],娯楽:[0xd8d2c8,0x5a5f66,0xd9c7a8],自動車:[0xe6e8e8,0xd5d9da]};
const T_=new Map(Object.entries(TINT).map(([k,v])=>[K[k],v.map(c=>hex(c))]));
export function apply(b){base(b);uni(b)}
// 大学の校舎: 写真を見て決めた色とつくり。店の構えは出さない
const CW={b:13,p:14,r:15,s:16,n:6,g:3,h:6};
const inCamp=b=>b.cx>-2520&&b.cx<-2050&&b.cz>-125&&b.cz<470||b.cx<-2650&&b.cx>-4250&&b.cz>-50&&b.cz<1010;
function uni(b){const u=CAMPUS[b.i];if(!u&&(!b.k||b.k===K.住宅||b.k===K.大学&&b.h<9)&&b.t!==7&&b.area>25&&inCamp(b)){b.uni=1;b.ten=null;b.fr1=b.solo=false;b.sv=0;b.t=6;b.wt=16.01+(b.i%3?0:.2);b.wc=hex([0xc9c5ba,0xb4b1a8,0xd6d4cc][b.i%3]);return}if(!u&&b.k!==K.大学)return;b.uni=1;b.ten=null;b.fr1=false;b.solo=false;b.sv=0;if(!u)return;const[,,c,w,h]=u,t=w[0],f=+w[1];b.k=b.k||K.大学;{const q=hex(c),m=q[0]*.3+q[1]*.5+q[2]*.2;b.wc=q.map(v=>m+(v-m)*.62)}b.wt=CW[t]+(CW[t]>12?f/10+.01:0);b.t=t==='h'?0:6;if(h){b.h=h;b.y1=b.g+h}}
function base(b){const i=b.i;if(!D||i>=N){b.k=0;return}const o=i*9,k=b.k=D[o];b.br=D[o+1];b.ten=tenants[i]||null;
 const g=D[o+8],w=D.subarray(o+2,o+5),r=D.subarray(o+5,o+8),R=b.sd*997%1;if(w[0]|w[1]|w[2])b.wc=lin(w);else if(T_.has(k)&&(b.h<22||k!==K.病院)){const t=T_.get(k);b.wc=t[R*t.length|0]}else if(g&&g!==6&&b.t!==3){const P=pal[g];b.wc=lin(P[R*P.length|0])}
 if(r[0]|r[1]|r[2])b.rc=lin(r);
 // 壁のつくり: 10 立体駐車場, 11 大型店の箱, 12 ホテル。ほかは種類 t のまま
 const low=b.h<7.5;if(k===K.駐車場&&b.h>5&&b.area>260)b.wt=10;else if(BOX.has(k)&&b.h<24&&b.area>230||k===K.コンビニ&&b.h<8)b.wt=11;else if(k===K.ホテル&&b.h>12&&b.t!==3)b.wt=12;else if(k===K.倉庫&&b.h<20&&b.area>200)b.wt=5;else if(PUB.has(k)&&b.h<60&&(b.area>90||k===K.消防||k===K.警察))b.wt=6;else if(k===K.集合住宅&&b.h>6)b.wt=1;else if(k===K.事務所&&b.h>14&&b.t!==3)b.wt=2;
 b.fr1=FRONT.has(k)||!!(b.ten&&b.ten.some(t=>FRONT.has(t)));b.solo=FRONT.has(k)&&b.h<(BOX.has(k)?24:11)&&!(b.ten&&b.ten.length>5&&b.h>11);
 b.sv=GOOD.has(k)?1.1:EAT.has(k)?1.2:b.k&&b.fr1&&(b.solo||!b.ten||b.ten.length<3)?1.3:1;if(b.solo&&b.sv>1)b.sv+=1;
 // 三角屋根は、店や公共の建物では小さいものだけ
 if(b.t===0&&(b.wt||b.area>260&&k!==K.住宅&&k!==K.寺社))b.t=4;if(b.wt&&b.t===7&&k!==K.寺社)b.t=6}
export const say=k=>SAY[KN[k]]||KN[k];
export function title(b){const u=b&&CAMPUS[b.i];if(u)return[u[1],'東北大学 '+u[0]+'キャンパス'];if(!b||!b.k&&!bnames[b.i])return null;const n=KN[b.k],s=SAY[n]||n,q=bnames[b.i];if(b.k===K.住宅)return null;if(!q)return[s,''];const c=q[0]>=0?words[q[0]]:'',m=q[1]>=0?words[q[1]]:'';return m?[m,c||s]:[c,s]}
export const bname=b=>{const q=bnames[b.i];return q?[q[0]>=0?words[q[0]]:'',q[1]>=0?words[q[1]]:'']:['','']};
