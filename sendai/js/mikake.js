// 店構え: 1階の店1軒ずつの正面。業種と店の色 (mei.js) から、格子とのれん、全面ガラスと帯、黒い壁と扉などを組む
// 横は x (見る人の右が＋, 中心0), v は壁から道の方へ, 高さは地面から。書き込み先は sendai.js の道具 (swap) と看板の板 (moji.js)
import {hex,rng} from './util.js';
import * as K from './sendai.js';
import * as MJ from './moji.js';
const C=hex,PLN=[-1,1,.5,0],MT=[-1,1,.3,3],SLT=v=>[0,v,.55,7],LITE=k=>[-1,k,.4,12],GLOW=k=>[-1,k,.3,2],ROOM=(t,s)=>[t,s,.05,13],STN=s=>[1,s,.3,6],BRK=[-1,1,.8,0];
const WOOD=[0x6b4a30,0x4a2f1c,0x8a6238,0x2e211a],hx=s=>C(parseInt(s.slice(1),16));
const SY={居酒屋:'wa',食堂:'wa',寿司:'wa',牛たん:'wa',酒:'wa',中華:'ch',焼肉:'ch',コンビニ:'cv',カフェ:'ca',レストラン:'ca',ベーカリー:'ca',ファストフード:'ff',バー:'ba',ホテル:'ho',衣料:'sh',宝飾:'sh',"花・雑貨":'sh',"本・趣味":'sh',電器:'sh',眼鏡:'sh',百円:'sh',"家具・工具":'sh',スーパー:'sh',食料品:'sh',ドラッグ:'sh',娯楽:'ga'};
// 名店と系列の店構え
const KS={};for(const k of'kanezaki abekama shiraken sanzen saryo tamazawa kokonoe murakami baisao hikoichi shiromatsu kikusui fujiyaS shimanuki gengo mitsuya'.split(' '))KS[k]='gi';for(const k of'yoshi sukiya matsuya nakau hanamaru coco1 ootoya yayoi handaya hottomotto kamado kourakuen gusto saize royal bigboy'.split(' '))KS[k]='ff';for(const k of'hoshiyama casta morisei komeda koohikan starbucks doutor tullys ueshima veloce'.split(' '))KS[k]='ca';KS.itagaki='sh';
// 店1軒ごとの指定。写真や資料で確かめた分だけ書く。書いていない所は業種の型のまま
// fg のぼりの字(0 なし), st 置き看板(0 なし), lc ちょうちんの色(0 なし), nt・nb・nf のれんの字・布・字の色, wd 木や枠, wl 壁, aw ひさし
export const KF={genji:{fg:0,st:0,lc:0}}; // 源氏: 横丁の奥の、目立たない入口 (食べログ・るるぶ)
// 正面を丸ごと店ごとに作る。写真を見て形と色を写した (写真そのもの・商標の絵は使っていない)。k は下の front が渡す道具
const FC={
// 村上屋餅店 (るるぶ): 白い塗り壁、こげ茶の枠、赤茶の日よけ、緑ののれん、両脇に縦の小看板
murakami(k){const{W,B,H,C,h}=k,o=H*.7;W(-H,H,0,h,C(0xe4dfd4),PLN);B(-H,H,0,.05,0,.16,C(0x9a5a44),STN(.2));k.glass(-o,o,.12,2.15,C(0x4a2f2a),[-.3,.3],2);k.lattice(-.42,.42,.12,2.1,C(0xa8713c),4,7,C(0xa8713c),.55);k.awn(-o-.2,o+.2,2.2,2.68,.75,'#8d4f48');k.noren(-.62,.72,'づんだ餅','#16b53a','#ffffff',1.55,2.02,.2);for(const e of[-1,1])if(H-o>.3)k.plate(e*(H+o)/2-.13,e*(H+o)/2+.13,1.45,2.0,'村上屋','#f2f0ea','#1b1b1b',1)},
// 阿部蒲鉾店 本店 (るるぶ): 紺の網目の壁、木の大きな枠、紺の長のれん、明るいガラス、右に木の案内板
abekama(k){const{W,B,H,C,h,F,g0}=k,o=H>2?H-1.1:H-.25,c=H>2?-.45:0,a=c-o+(H>2?.35:0),b=c+o-(H>2?.1:0);W(-H,H,0,h,C(0x27364f),PLN);k.net(-H,H,.2,h,.34,.2,C(0x3f5272));B(-H,H,0,.06,0,.2,C(0x8a8c8c),STN(.3));
 B(a-.16,a,.0,.26,0,2.55,C(0xdcb478));B(b,b+.16,.0,.26,0,2.55,C(0xdcb478));B(a-.16,b+.16,.0,.28,2.45,2.62,C(0xdcb478));k.glass(a,b,.02,2.45,C(0xb4b8b9),[-.5,0,.5].map(x=>x*(b-a)/2),1,.06);B(b-.5,b,.08,.12,0,2.45,C(0xc89a5c),SLT(.12));B(a+(b-a)*.56,a+(b-a)*.7,.08,.11,.1,1.95,C(0xf6f4ee),LITE(1.1));k.noren(a+.03,b-.03,'阿部蒲鉾店','#1f3350','#ffffff',1.98,2.44,.2);if(H-b>.75)k.plate(b+.3,H-.1,1.0,1.65,'笹かま','#c98f58','#2a1c14',0)},
// 龍亭 (るるぶ): 白い割り石のタイル壁、黒い枠、こげ茶の引き戸、右に品書きの額、左に置き看板
ryutei(k){const{W,B,H,C,h}=k,bk=C(0x15161a);W(-H,H,0,h,C(0xddd6c6),[-1,1,.8,0]);B(-H,H,0,.12,2.3,h,bk);for(const x of[-H+.09,H-.09])B(x-.09,x+.09,0,.12,0,h,bk);const d=Math.min(.85,H*.4),x=-H*.12;k.glass(x-d,x+d,.1,2.25,C(0x3a241c),[0],2);B(x-d*.9,x-d*.1,.07,.085,1.3,1.75,C(0xb8302a));k.menu(Math.min(x+d+.2,H-.95),H-.25,.95,2.0,bk,'#f2eee2');if(H>1.6)k.stand(-H+.45,'中華料理','#15161a','#f4ead0');B(-H,H,0,.35,0,.1,C(0xb5b2aa),STN(.2))},
// 彦いち (まっぷる): 白い塗り壁と瓦の庇、木の門柱、黒いのれん、植え込み、緑の枠の置き看板、氷の旗
hikoichi(k){const{W,B,H,C,h}=k,x=-H*.35,wd=C(0x3a2c24);W(-H,H,0,h,C(0xf0eee8),PLN);k.roof(-H,H,2.35,.8,C(0x4a4d52));B(-H,H,0,.5,2.3,2.38,wd,SLT(.3));W(x-.85,x+.85,.02,2.2,C(0xffffff),ROOM(2,7),.02);k.lattice(x-.8,x+.8,.05,1.5,wd,10,1,wd,.3);for(const e of[-1,1])B(x+e*.95-.09,x+e*.95+.09,0,.55,0,2.35,C(0x7a6450),SLT(.2));k.noren(x-.8,x+.8,'彦いち','#1c1c22','#f4f0e6',1.35,2.15,.2);k.plate(x+1.1,Math.min(x+1.4,H-.05),1.3,2.1,'甘味処','#f2efe4','#1f4a8a',1);k.stand(Math.max(x+1.75,H*.62),'甘味処','#2f8a78','#ffffff');for(let i=0;i<Math.floor(H*2);i++)k.plant(x+1.25+i*.42<H-.2?x+1.25+i*.42:H-.25);if(H>1.7)k.flag(H-.3,'氷','#2f4fb0','#ffffff')},
// 地雷也 (ぐるなび): 黒い板と白壁、縄のれん、人の背ほどの赤い大ちょうちん、赤い敷物
jiraiya(k){const{W,B,H,C,h,F,g0}=k,bk=C(0x1f1713),x=-H*.15;W(-H,H,0,h,C(0xe2dccd),PLN);B(-H,x-.6,0,.08,0,h,bk,SLT(.14));B(x-.6,x+.6,0,.08,2.12,2.3,bk);B(x+.6,x+.95,0,.12,0,h,bk,SLT(.2));if(x+.95<H)B(x+.95,H,0,.06,0,1.05,bk,SLT(.2));W(x-.6,x+.6,0,2.12,C(0xffffff),ROOM(2,11),.02);k.rope(x-.55,x+.55,1.35,2.1);B(x-.5,x+.5,.1,.75,0,.02,C(0x9a1c28));k.big(Math.min(x+1.2,H-.3),.95,2.15,.27,0xd01f22,'地雷也','#141210');if(x+1.5<H)B(x+1.5,H-.05,.05,.09,1.5,1.9,C(0x6a5230),SLT(.1))},
// 炭火焼肉 泰山 国分町総本店 (ぐるなび): 白い壁と黒い腰、黒い格子の窓、だいだいの入口、白い大ちょうちん「焼肉」
taizan(k){const{W,B,H,C,h}=k,x=H*.22;W(-H,H,0,h,C(0xeceae4),PLN);B(-H,H,0,.06,0,.35,C(0x23262c));k.glass(-H+.2,x-.75,1.05,2.05,C(0x1b1b1c),[],2);k.lattice(-H+.2,x-.75,1.05,2.05,C(0x1b1b1c),Math.max(3,Math.round(H*1.6)),3);for(const e of[-1,1])B(x+e*.58-.11,x+e*.58+.11,0,.4,0,2.35,C(0xc9794e));k.glass(x-.46,x+.46,.15,2.15,C(0x4a2a1c),[],2);B(x-.6,x+.6,0,.55,0,.14,C(0x2a2c30),STN(.2));k.big(H-.32,.95,2.05,.25,0xf2eee0,'焼肉','#1b1b1b')},
// 焼肉 三水苑 広瀬通り (ぐるなび): 黄土色の柱、白い縦看板、ガラスの扉
sansui(k){const{W,B,H,C,h}=k;W(-H,H,0,h,C(0xb99a62),PLN);k.glass(-H+.55,H-.15,.05,2.4,C(0x26282a),[-.3*H,.25*H],2);B(-H,-H+.5,0,.3,0,h,C(0xc4a56c));k.plate(-H+.07,-H+.43,.5,2.3,'焼肉三水苑','#eef1f3','#4a4e52',1,.32)},
// 喜助 (公式): れんが色の壁と白木の腰板、えんじののれん「喜助」、白木の縦看板、白木の引き戸
kisuke(k){const{W,B,H,C,h}=k,x=H*.25,wd=C(0xd89a4c);W(-H,H,0,h,C(0xa85f48),PLN);B(-H,x-.95,0,.05,0,.85,wd,SLT(.28));k.glass(x-.9,x+.9,.05,2.1,wd,[0],2);B(x-.9,x-.02,.07,.1,.05,.75,wd,SLT(.25));B(x+.02,x+.9,.07,.1,.05,.75,wd,SLT(.25));k.lattice(x+.02,x+.9,.75,2.1,wd,4,3);k.noren(x-.95,x+.95,'喜助','#8e1230','#ffffff',1.62,2.2,.2);k.plate(Math.max(-H+.15,x-1.5),Math.max(-H+.15,x-1.5)+.36,.95,2.15,'味の牛たん喜助','#e6b04c','#1b1410',1);if(H-x>1.35)k.menu(x+1.05,H-.12,.9,1.9,C(0x2a2422),'#f6f2e6')},
// 伊達の牛たん本舗 (ぐるなび): 白い壁、黒い窓枠、からし色ののれん、赤い看板
date(k){const{W,B,H,C,h}=k,bk=C(0x22242a);W(-H,H,0,h,C(0xf0ede4),PLN);B(-H,H,0,.1,2.45,h,bk);k.glass(-H+.2,H-.2,.1,2.35,bk,[-.6*H,-.28*H,.28*H,.6*H],2);B(-H+.2,-.3*H,.055,.06,.3,.95,C(0xdfe4e4));k.noren(-Math.min(.95,H-.3),Math.min(.95,H-.3),'伊達の牛たん','#b8791f','#ffffff',1.55,2.2,.2);B(-H,H,0,.2,0,.1,C(0x8f8c84),STN(.3))},
// たんや善治郎 (るるぶ): こげ茶の下見板、白い壁に小窓、白いのれん、白い「牛たん」のちょうちん
zenjiro(k){const{W,B,H,C,h}=k,wd=C(0x38231a),x=H*.3;W(-H,H,0,h,C(0x2a1a14),SLT(.12));W(-H+.1,x-.75,1.5,2.4,C(0xf4efe2),LITE(.9),.05);for(let i=0;i<5;i++)B(-H+.08,x-.72,.02,.06+.012*(i%2),.1+i*.19,.1+(i+1)*.19-.015,wd);k.glass(-H+.2,x-.85,1.12,1.42,wd,[],2);B(-H+.5,-H+.95,.05,.09,1.7,2.15,C(0x3a1c16));B(-H,x-.7,0,.12,1.42,1.5,wd);B(x-.72,x-.62,0,.12,0,h,wd);W(x-.6,x+.6,.05,2.15,C(0xffffff),ROOM(2,5),.02);k.lattice(x-.6,x+.6,.05,2.15,C(0x1c1512),9,1,C(0x1c1512),.9);k.noren(x-.6,x+.6,'善治郎','#ece4da','#1b1410',1.1,2.15,.2);k.big(Math.min(x+.97,H-.3),1.5,2.2,.24,0xf6f0dc,'牛たん','#1b1410')},
// 牛たん料理 閣 (ぐるなび): 赤茶の木枠とガラス戸、土壁、竹の手すり、「営業中」の木の札
kaku(k){const{W,B,H,C,h,F,g0}=k,wd=C(0x6a2c1c),x=H*.2;W(-H,H,0,h,C(0xbda070),PLN);B(-H,H,0,.1,2.4,h,wd);k.glass(x-1,Math.min(x+1.1,H-.1),.05,2.38,wd,[x-.3,x+.4],2);for(const y of[.35,.6,.85]){const a=F(-H+.05,.3),b=F(x-1.1,.3);if(x-1.1>-H+.3)K.rod([a[0],g0+y,a[1]],[b[0],g0+y,b[1]],.035,C(0xd8b060),PLN,6)}k.plate(x-.95,x-.6,1.05,1.55,'営業中','#d09048','#1b1410',1);B(x-.7,x+.7,.15,1,0,.015,C(0x1f5f42))},
// ずんだ茶寮 (るるぶ): 黒い幕板、明るい売り場、黄緑の縦看板、白木のカウンター
saryo(k){const{W,B,H,C,h}=k;W(-H,H,0,h,C(0x1f1f1e),PLN);W(-H+.4,H-.4,0,2.45,C(0xffffff),ROOM(1,9),.02);B(-H+.5,H*.35,.05,.5,0,.85,C(0xdcc39a),SLT(.14));B(-H+.5,H*.35,.03,.52,.28,.34,C(0x7ac03a));B(-H+.5,H*.35,.03,.52,.85,.9,C(0xf4f2ea));for(let i=0;i<Math.floor(H*3);i++)B(-H+.6+i*.3,-H+.82+i*.3>H*.35?-H+.6+i*.3:-H+.82+i*.3,.12,.4,.9,1.06+(i%3)*.05,C(i%2?0xa9cf5a:0xf2f0e4));for(const e of[-1,1]){B(e*(H-.2)-.2,e*(H-.2)+.2,0,.1,0,h,C(0x3a2a24),BRK);k.plate(e*(H-.2)-.16,e*(H-.2)+.16,.6,2.3,e<0?'ずんだ餅':'ずんだシェイク',e<0?'#f4f2e8':'#a9cf5a','#1f2a14',1,.1)}}
};
// 系列店: 店構えの特徴を表にして組み立てる。写真で確かめたのは大同苑・あずまだけ、ほかは広く知られた特徴から
// w 壁 m 壁の材質 pw 両脇の柱の幅 fr 枠 r 店内(1棚 2席 3喫茶) y0 ガラスの下端 d 扉の側 st 帯 mn 品書きの板 bn ごみ箱 wg 店先のワゴン cs 見本の棚 ln ちょうちんの列 nr のれん bg 大ちょうちん aw 日よけ sd 置き看板 pl 植木 fg のぼり vs 縦看板 lv 縦格子 dt 水玉
const CH={
seven:{w:0xcdb89c,m:BRK,pw:.35,fr:0xd8dcdc,r:1,st:[0xe8762c,0x2f8f4e,0xc8322b],mn:1,bn:1},
famima:{w:0xe6e8e6,pw:.2,fr:0xc2c8c8,r:1,st:[0x1d9a57,0xf4f4f0,0x1a73c4],mn:1,bn:1},
lawson:{w:0xe9ecee,pw:.2,fr:0x2f66ac,r:1,st:[0x1f62b4,0xf4f4f0,0xe0408a],mn:1,bn:1},
mini:{w:0xeeeade,pw:.2,fr:0xd8dcdc,r:1,st:[0x2f5fb0,0xf2c81d],mn:1,bn:1,cs:1},
daily:{w:0xf0ece0,pw:.25,fr:0xd8dcdc,r:1,st:[0xd9222b,0xf2c81d],bn:1,cs:1},
newdays:{w:0xe9ecea,pw:.15,fr:0xd8dcdc,r:1,st:[0x1f8a4a]},
yoshi:{w:0x1d1a18,m:STN(.3),pw:.3,fr:0xe5752a,r:2,y0:.5,mn:2,fg:['牛丼','#e5752a','#1b1b1b'],aw:'#e5752a'},
matsuya:{w:0xf0ead8,pw:.25,fr:0xf6c81d,r:2,y0:.4,mn:2,st:[0xd3302a,0x1f3a8a],fg:['牛めし','#f6c81d','#c4201f']},
sukiya:{w:0x2a1c18,pw:.4,fr:0xc8201f,r:2,y0:.55,mn:2,fg:['牛丼','#c8201f','#ffffff']},
nakau:{w:0xe9dfc8,pw:.3,fr:0x5a3a22,r:2,y0:.6,mn:1,lv:1,nr:['親子丼','#1f5f3c','#ffffff'],fg:['親子丼','#d33b2a','#ffffff']},
mcd:{w:0x2c2a2a,pw:.5,fr:0x1d1d1e,r:2,y0:.15,lv:1,mn:1,st:[0xf8c61d],aw:'#c8201f'},
kfc:{w:0xf2efe8,pw:.45,fr:0xb8202b,r:2,y0:.5,mn:1,aw:'#b8202b',stripe:0xb8202b},
mos:{w:0x8a4a34,m:BRK,pw:.45,fr:0x2f2a24,r:2,y0:.6,mn:1,aw:'#1f6b3c',sd:['おすすめ','#1f2a24','#f4efe0'],pl:2},
lotteria:{w:0xe9e4da,pw:.3,fr:0x8a1a20,r:2,y0:.4,mn:2},
burgerk:{w:0x5a2c1c,m:BRK,pw:.4,fr:0x2a1c16,r:2,y0:.5,mn:2},
subway:{w:0xe8e4d4,pw:.3,fr:0x1f7a3c,r:2,y0:.4,mn:1,st:[0x1f7a3c,0xf2c81d]},
misdo:{w:0xf0e2bc,pw:.35,fr:0x8a4a24,r:3,y0:.7,cs:1,mn:1,aw:'#e8742a',sd:['ドーナツ','#a8352a','#f6ecd0']},
starbucks:{w:0x1d1f1d,m:SLT(.16),pw:.5,fr:0x161716,r:3,y0:.15,sd:['珈琲','#1f2a24','#f4efe0'],pl:2},
doutor:{w:0x3a2618,pw:.4,fr:0x2a1a10,r:3,y0:.6,mn:1,aw:'#3a2014',sd:['珈琲','#f2c81d','#3a2014']},
tullys:{w:0x24352a,pw:.45,fr:0x1a1c1a,r:3,y0:.5,lv:1,sd:['珈琲','#1f2a24','#f4efe0'],pl:1},
komeda:{w:0x9a5a3a,m:BRK,pw:.6,fr:0x4a2a18,r:3,y0:.9,pl:2,cs:1},
ueshima:{w:0x6a4a30,m:SLT(.18),pw:.45,fr:0x2a1c12,r:3,y0:.6,cs:1,pl:1},
b31:{w:0xf6e6ee,pw:.3,fr:0xe0357f,r:3,y0:.8,dt:1,mn:1},
saize:{w:0xf0ead8,pw:.35,fr:0x1f7a3c,r:2,y0:.5,mn:2},
gusto:{w:0xe9dfc8,pw:.35,fr:0xc8201f,r:2,y0:.6,mn:1},
ootoya:{w:0x26221e,m:SLT(.14),pw:.55,fr:0x2a2420,r:2,y0:.5,cs:1,mn:1,nr:['大戸屋','#f0eadc','#1b1b1b']},
yayoi:{w:0x1d1a1a,pw:.4,fr:0x3a2a20,r:2,y0:.5,mn:2,nr:['定食','#b8242a','#ffffff']},
handaya:{w:0xefe9dc,pw:.3,fr:0x8f9496,r:2,y0:.4,mn:1,cs:1,nr:['食堂','#c4201f','#ffffff']},
ippudo:{w:0x1b1919,m:SLT(.14),pw:.5,fr:0xa81f1c,r:2,y0:.7,nr:['一風堂','#a81f1c','#ffffff'],mn:1},
marugame:{w:0x2a211a,m:SLT(.16),pw:.45,fr:0x6a4226,r:2,y0:.5,nr:['うどん','#f0eadc','#1b1b1b'],ln:[0xf4ead0],mn:1},
coco1:{w:0xf0e2a8,pw:.35,fr:0x6a3a1c,r:2,y0:.5,mn:2,aw:'#f2c81d'},
torikizoku:{w:0xa8713c,m:SLT(.2),pw:.5,fr:0x7a4a24,r:2,y0:.7,ln:[0xe0301c],nr:['鳥','#f2c81d','#c4201f'],mn:1},
kushitori:{w:0x6a3a22,m:SLT(.18),pw:.5,fr:0x3a2216,r:2,y0:.8,ln:[0xe0301c],nr:['串鳥','#c4201f','#ffffff'],vs:['焼き鳥','#f0e6cc','#1b1410']},
toriichi:{w:0xd8b070,m:SLT(.2),pw:.4,fr:0x8a5a2c,r:2,y0:.6,ln:[0xf2c81d,0xe0301c],mn:2},
shinjidai:{w:0xe8c030,pw:.4,fr:0x1b1b1b,r:2,y0:.6,ln:[0xe0301c],mn:2},
daikichi:{w:0x4a2c1a,m:SLT(.16),pw:.5,fr:0x3a2216,r:2,y0:.85,lv:1,nr:['やきとり','#c4201f','#ffffff'],bg:['大吉',0xd01f22,'#ffffff']},
tokiwa:{w:0x2a2624,pw:.4,fr:0xf2cf1d,r:2,y0:.5,ln:[0xf2cf1d],mn:2,fg:['ホルモン','#c4201f','#ffffff']},
tanaka:{w:0xefe6d0,pw:.35,fr:0x1f3f7a,r:2,y0:.5,nr:['串カツ','#f4f0e0','#1b1b1b'],ln:[0xf6f0dc],mn:1},
gyukaku:{w:0x1d1a18,m:SLT(.14),pw:.5,fr:0x2a1c14,r:2,y0:.7,nr:['焼肉','#1b1b1b','#f0e0b8'],mn:1},
higashiyama:{w:0x2f1c14,m:SLT(.14),pw:.5,fr:0x3a2216,r:2,y0:.8,lv:1,nr:['牛たん','#f0e6cc','#1b1410'],mn:1,ln:[0xf6f0dc]},
heiroku:{w:0xf0eadc,pw:.35,fr:0xc4201f,r:2,y0:.5,mn:2,nr:['すし','#c4201f','#ffffff']},
tsuruha:{w:0xeceeee,pw:.2,fr:0xd8dcdc,r:1,y0:.12,st:[0xd9222b],wg:1},
matsukiyo:{w:0xf4e04a,pw:.25,fr:0xd8dcdc,r:1,y0:.12,st:[0x1f4f9a],wg:1},
sundrug:{w:0xeceeee,pw:.2,fr:0xd8dcdc,r:1,y0:.12,st:[0xe0301c],wg:1},
docomo:{w:0xf4f4f2,pw:.3,fr:0xcfd4d6,r:3,y0:.1,st:[0xcc1a33],mn:1},
au:{w:0xf4f4f2,pw:.3,fr:0xf0701f,r:3,y0:.1,st:[0xf0701f],mn:1},
softbank:{w:0xe9ebec,pw:.3,fr:0xb4b8ba,r:3,y0:.1,st:[0x9a9d9f],mn:1},
chozap:{w:0xf2c81d,pw:.3,fr:0x1b1b1b,r:1,y0:.1,st:[0x1b1b1b]},
itagaki:{w:0xf0eee2,pw:.3,fr:0x2f6f3a,r:1,y0:.1,aw:'#1f7a3c',wg:2},
kikusui:{w:0xe9e2d0,pw:.35,fr:0x4a3422,r:1,y0:.3,lv:1,nr:['お茶','#1f5a34','#f4f0dc'],fg:['喜久福','#1f5a34','#f4f0dc']}
};
const shopf=(k,o)=>{const{W,B,H,C,h}=k,w=2*H,pw=H>1.3?o.pw:.12,fr=C(o.fr),y0=o.y0||.12,a=-H+pw,b=H-pw,dw=Math.min(1.5,(b-a)*.6),e=k.q%2?1:-1,dx=b-a>dw+1?e*(b-dw/2-.1):0;
 W(-H,H,0,h,C(o.w),o.m||PLN);if(o.stripe)for(let x=-H;x<a-.05;x+=.16)for(const s of[1,-1])B(Math.min(s*x,s*(x+.08)),Math.max(s*x,s*(x+.08)),.0,.02,0,h,C(o.stripe));
 const n=Math.max(1,Math.round((b-a)/1.2));if(y0>.2){W(a,b,y0,2.42,C(0xffffff),ROOM(o.r,k.q%50),.02);B(a,b,.02,.09,y0-.07,y0,fr);W(dx-dw/2,dx+dw/2,.04,2.3,C(0xffffff),ROOM(o.r,k.q%50+3),.025)}else W(a,b,.06,2.42,C(0xffffff),ROOM(o.r,k.q%50),.02);
 for(let i=0;i<=n;i++){const x=a+(b-a)*i/n;if(Math.abs(x-dx)<dw/2-.05)continue;B(x-.03,x+.03,.02,.08,i&&i<n?y0:0,2.45,fr)}B(a,b,.02,.08,2.38,2.46,fr);k.door(dx,fr,dw);B(-H,H,0,.1,2.5,2.62,C(0xfff8ea),LITE(.85));
 // 扉のない側
 const s=dx>=0?-1:1,u0=dx?(s<0?a:dx+dw/2+.08):a,u1=dx?(s<0?dx-dw/2-.08:b):dx-dw/2-.05,um=(u0+u1)/2,uw=u1-u0;
 if(o.st&&uw>.3)o.st.forEach((c,i)=>{B(u0,u1,.03,.045,.98+.075*(o.st.length-1-i),1.05+.075*(o.st.length-1-i),C(c));if(!dx)B(-u1,-u0,.03,.045,.98+.075*(o.st.length-1-i),1.05+.075*(o.st.length-1-i),C(c))});
 if(o.mn)for(let i=0;i<o.mn;i++){const x=s<0?u0+.08+i*.86:u1-.08-i*.86;if(Math.abs(x-(s<0?u0:u1))+.7<uw)k.menu(s<0?x:x-.72,s<0?x+.72:x,1.22,2.16,fr,i%2?'#fff3c8':'#f8f6ee')}
 if(o.lv)for(const z of[-1,1])if(pw>.25)for(let x=.06;x<pw-.04;x+=.11){const q=z*(H-x);B(q-.022,q+.022,0,.1,0,h-.25,C(0x7a4a28))}
 const edge=x=>Math.max(-H+.35,Math.min(H-.35,x));
 if(o.cs&&uw>.8){const c0=um-Math.min(.7,uw/2-.1),c1=um+Math.min(.7,uw/2-.1);B(c0,c1,.06,.42,0,.72,C(o.fr));B(c0,c1,.06,.42,1.2,1.25,fr);for(let y=0;y<2;y++)for(let x=c0+.08;x<c1-.1;x+=.19)B(x,x+.13,.1+y*.14,.2+y*.14,.72+y*.02,.8+y*.16,C([0xd8a060,0xf2e0b0,0xb04a2c,0x7aa04a,0xf0b8c0][Math.round((x-c0)/.19+y*3)%5]))}
 if(o.bn&&uw>.9)for(let i=0;i<3;i++){const x=s<0?u0+.05+i*.42:u1-.43-i*.42;if(x<u0||x+.38>u1)continue;B(x,x+.38,.12,.52,0,.84,C(0xc8cccd));B(x+.03,x+.35,.53,.535,.55,.74,C([0xc8322b,0x2f7ac0,0x2f8f4e][i]))}
 if(o.wg)for(let i=0;i<2;i++){const x=i?-s*(H-.5):um;if(Math.abs(x-dx)<dw/2+.4)continue;const q=edge(x);B(q-.42,q+.42,.16,.72,.12,.66,o.wg>1?C(0x9a7048):C(0xe9ecee));for(let j=0;j<12;j++){const g=q-.38+(j%6)*.13;B(g,g+.11,.2+(j/6|0)*.26,.4+(j/6|0)*.26,.66,.74+((j*7)%4)*.04,C((o.wg>1?[0xc8281e,0xe8862a,0xf0d040,0x7fb35a]:[0xc4202a,0xf4f4f0,0x2f6fa0,0xe7b43a,0x3f8a4a,0xe79ab4])[(j*5+i)%(o.wg>1?4:6)]))}}
 if(o.dt)for(let i=0;i<w*5;i++){const x=-H+.12+((i*.377)%1)*(w-.24),y=.12+((i*.618)%1)*.6;if(Math.abs(x-dx)>dw/2+.1)B(x-.05,x+.05,.025,.035,y-.05,y+.05,C(i%2?0xe0357f:0x1f5fc0))}
 if(o.aw&&w>1.9)k.awn(-H+.05,H-.05,2.26,2.6,.7,o.aw);
 if(o.nr)k.noren(dx-dw/2-.02,dx+dw/2+.02,...o.nr,1.72,2.24,.12);
 if(o.ln){const m=Math.max(2,Math.floor(w/.62));for(let i=0;i<m;i++)k.lan(-H+w*(i+.5)/m,2.28-(o.aw?.1:0),C(o.ln[i%o.ln.length]),.12)}
 if(o.bg)k.big(edge(dx+(dx>0?-1:1)*(dw/2+.32)),1.0,2.0,.25,...[o.bg[1],o.bg[0],o.bg[2]]);
 if(o.vs&&pw>.3)k.plate(s*(H-.02)-(s>0?.34:0),s*(H-.02)+(s>0?0:.34),.7,2.2,o.vs[0],o.vs[1],o.vs[2],1,.1);
 if(o.pl)for(let i=0;i<o.pl;i++)k.plant(i?-s*(H-.25):s*(H-.25));
 if(o.fg&&w>2.2)k.flag(s*(H-.32),...o.fg);if(o.sd&&w>2.2)k.stand(edge(dx+(dx>0?-1:1)*(dw/2+.45)),...o.sd)};
for(const c in CH)FC[c]=k=>shopf(k,CH[c]);
// 大同苑 (ぐるなび): 白い石を積んだ壁、こげ茶の木の枠の引き戸、黒い縦の明かり看板、白い柱、植木
FC.daido=k=>{const{W,B,H,C,h}=k,wd=C(0x4a1f14),x=-H*.25,a=Math.max(-H+.3,x-.95),b=Math.min(x+.95,H-.3);W(-H,H,0,h,C(0xcfc8be),STN(.22));B(a-.16,b+.16,0,.16,0,2.5,wd);W(a,b,.1,2.3,C(0xffffff),ROOM(2,9),.17);for(const m of[a,(a+b)/2,b])B(m-.04,m+.04,.17,.23,.05,2.3,C(0x1b1514));B(a,b,.17,.23,2.24,2.34,C(0x1b1514));for(let i=0;i<14;i++){const u=(a+b)/2+.1+(i%4)*.18,y=.35+(i*.37%1)*1.1;if(u<b-.15)B(u,u+.14,.175,.18,y,y+.14,C(0xd8d8d4))}
 if(b+.75<H){B(b+.26,b+.7,0,.18,.1,2.45,C(0x1d1816));B(b+.22,b+.26,0,.19,.1,2.45,C(0xffd890),LITE(1.6));k.plate(b+.28,b+.68,.5,1.9,'大同苑','#1d1816','#ffffff',1,.2)}B(-H,H,0,.3,2.5,2.6,C(0x2a201c));B(H-.28,H-.02,.3,.56,0,2.5,C(0xf0eee8));k.plant(a-.32>-H+.2?a-.32:H-.2)};
// あずま 仙台銀座店 (ぐるなび): 黄緑の看板、その下に白いちょうちんの列、だいだいの灯り、黒いのれん「食堂酒場」、窓に白い品書き
FC.azuma=k=>{const{W,B,H,C,h}=k,o=C(0xb8642c),x=H*.3,wd=C(0x6a3418);W(-H,H,0,h,C(0x2a1c16),PLN);W(-H+.1,x-.72,.75,2.1,C(0xffffff),ROOM(2,7),.02);B(-H+.05,x-.72,.02,.1,.68,.75,wd);B(-H+.05,x-.72,.02,.1,1.5,1.55,wd);W(-H+.05,x-.72,0,.68,o,SLT(.16),.02);k.glass(x-.68,Math.min(x+.68,H-.06),.05,2.1,wd,[x],2);
 if(x-.8+H>1)k.menu(-H+.15,-H+.85,.85,2.0,C(0xe9edf0),'#eef6fb');if(x-.8+H>1.9)k.menu(-H+1.0,-H+1.7,.3,1.4,C(0xe9edf0),'#eef6fb');B(-H,H,0,.14,2.12,2.2,wd);k.noren(x-.68,Math.min(x+.68,H-.06),'食堂酒場','#17130f','#f0b060',1.72,2.1,.16);
 const n=Math.max(3,Math.floor(k.H*2/.34));for(let i=0;i<n;i++)k.lan(-H+2*H*(i+.5)/n,2.38,C(i%2?0xf6ead0:0xf4dcc0),.125);k.stand(Math.max(-H+.35,x-1.05),'餃子','#2f6f9a','#ffffff')};
const NR={居酒屋:['酒処','居酒屋','営業中','串焼'],食堂:['お食事処','定食','食事処','営業中'],寿司:['すし','寿司','鮨'],牛たん:['牛たん'],酒:['地酒'],中華:['ラーメン','中華','らーめん'],焼肉:['焼肉','ホルモン']},FLAG={居酒屋:['生ビール','焼鳥','地酒'],食堂:['日替り定食','営業中','ランチ'],寿司:['海鮮丼','にぎり'],牛たん:['仙台名物牛たん','牛たん定食'],中華:['ラーメン','餃子','つけ麺'],焼肉:['焼肉','冷麺'],gi:['仙台名物','ずんだ餅','笹かま'],カフェ:['珈琲'],ファストフード:['営業中']},SB=['営業中','ランチ','本日のおすすめ','珈琲','生ビール','いらっしゃいませ'];
export const EXTRA=[[...Object.values(NR),...Object.values(FLAG),SB].flat().join('')+'おすすめ円OPEN','',[...Object.values(NR),...Object.values(FLAG),SB,'伊勢屋焼助舗づんだ餅村上屋阿部蒲鉾店笹かま中華料理彦いち甘味処氷地雷也焼肉三水苑喜助味の牛たん伊達善治郎営業中ずんだシェイク',...Object.values(CH).flatMap(o=>[o.nr?.[0],o.fg?.[0],o.sd?.[0],o.vs?.[0],o.bg?.[0]].filter(Boolean)),'大同苑食堂酒場餃子'].flat().join('')];
// 壁の上の座標 f(u,v) (u 右, vは道の方が−) で書く所 (国分町・アーケード) 用
// inn: 屋内の通りの店 (昼も看板に明かり)
export function bay(s,o,kn,f,g,u0,u1,v,h,b0,b1,box,inn){const c=f((u0+u1)/2,v),t=f((u0+u1)/2+1,v),n=f((u0+u1)/2,v-1);front(s,o,kn,g,c[0],c[1],t[0]-c[0],t[1]-c[1],n[0]-c[0],n[1]-c[1],u1-u0,MJ.geo(c[0],c[1]),h,.05,inn);MJ.board(f(u0+.05,v-box-.02),f(u1-.05,v-box-.02),g+b0,g+b1,o,inn?2:.5)}
export const style=(s,kn)=>KF[s.key]?.sy||KS[s.key]||SY[s.gy?'牛たん':kn]||'cl';
// s 店, o 見た目(mei.js look), kn 業種, g0 地面の高さ, [cx,cz] 間口の中心, t 右向き, n 道向き, w 幅, sg 看板の書き込み先
export function front(s,o,kn,g0,cx,cz,tx,tz,nx,nz,w,sg,h=2.72,v0=.05,inn=0){
 const R=rng((s.x*10|0)*31+(s.z*10|0)+7),F=(x,v)=>[cx+tx*x+nx*(v+v0),cz+tz*x+nz*(v+v0)],H=w/2,kk=s.gy?'牛たん':kn,e_=KF[s.key]||{},sy=style(s,kn),pk=a=>a[R()*a.length|0],q=s.hs||0;
 const W=(x0,x1,y0,y1,c,k,v=0)=>K.wall(F(x0,v),F(x1,v),g0+y0,g0+y1,c,k,x0+H,g0),B=(x0,x1,v0_,v1,y0,y1,c,k=PLN)=>{const p=[F(x0,v0_),F(x1,v0_),F(x1,v1),F(x0,v1)];K.ext(p,g0+y0,g0+y1,c,k,{roof:k[3]>=6?PLN:k,rc:c});if(y0>1)K.cap(p,g0+y0,c,PLN,-1)};
 const sign=(x0,x1,y0,y1,v,o_,fl=.4,vt=0)=>{const a=(x0+x1)/2,b=(y0+y1)/2,d=F(a,v);MJ.sign(sg,(u,y)=>[d[0]+tx*u,g0+b+y,d[1]+tz*u],x1-x0,y1-y0,o_,inn?2:fl,vt)};
 // のぼり旗と置き看板 (両面)
 const two=(x,v,y0,y1,w_,o_,vt)=>{const d=F(x,v);for(const e of[1,-1])MJ.sign(sg,(u,y)=>[d[0]+tx*u*e+nx*.02*e,g0+(y0+y1)/2+y,d[1]+tz*u*e+nz*.02*e],w_,y1-y0,o_,inn?2:.2,vt)};
 const flag=(x,t,b,f)=>{if(e_.fg===0)return;t=e_.fg||t;b=e_.fb||b;const a=F(x-.3,.62);K.rod([a[0],g0,a[1]],[a[0],g0+2.25,a[1]],.018,C(0xe8e8e4),MT,5);B(x-.42,x-.18,.5,.74,0,.12,C(0x3a3d40));two(x,.62,.45,2.2,.55,{m:t,s:'',b,f,ft:2},1)};
 const stand=(x,t,b,f)=>{if(e_.st===0)return;t=e_.st||t;B(x-.3,x+.3,.48,.62,0,1.05,C(0x2c2622),SLT(.3));sign(x-.26,x+.26,.18,.98,.64,{m:t,s:'',b,f,ft:2},.5,1)};
 // のれん: 布を割って下げる
 const noren=(x0,x1,t,b,f,y0=1.72,y1=2.3,v=.16)=>{t=e_.nt||t;b=e_.nb||b;f=e_.nf||f;const n=Math.max(2,[...t].length),c=[...t],d=(x1-x0)/n;const a=F(x0-.06,v),e=F(x1+.06,v);K.rod([a[0],g0+y1+.02,a[1]],[e[0],g0+y1+.02,e[1]],.017,C(0x6a4a2c),PLN,5);for(let i=0;i<n;i++)sign(x0+d*i+.012,x0+d*(i+1)-.012,y0,y1,v+(i%2)*.02,{m:c[i]||' ',s:'',b,f,ft:2},.25)};
 const lan=(x,y,c,r=.17)=>{if(e_.lc===0)return;if(e_.lc)c=C(e_.lc);const p=F(x,.4);K.geo().ball(p[0],g0+y,p[1],r,r*1.35,r,c,{ak:GLOW(1.5),au:[0,0]},10,7);for(const e of[-1,1])K.rod([p[0],g0+y+e*r*1.33-.02,p[1]],[p[0],g0+y+e*r*1.33+.02,p[1]],r*.5,C(0x17140f),PLN,8)};
 const plant=x=>{const p=F(x,.4);K.rod([p[0],g0,p[1]],[p[0],g0+.34,p[1]],.15,C(0x7a5238),PLN,8,.18);for(let i=0;i<4;i++)K.geo().ball(p[0]+(R()-.5)*.26,g0+.5+R()*.4,p[1]+(R()-.5)*.26,.17,.2,.17,C(pk([0x2f5a2c,0x3f6f34,0x28482a])),{ak:PLN,au:[0,0]},6,5)};
 const clr=(c,d)=>{const[r,g,b]=hx(c);return Math.max(r,g,b)-Math.min(r,g,b)>.12||Math.max(r,g,b)<.5?c:d},dw=.95;
 const door=(x,fr,wd=1.5)=>{B(x-wd/2-.06,x+wd/2+.06,-.02,.05,2.18,2.26,fr,MT);for(const e of[-1,0,1])B(x+e*wd/2-.03,x+e*wd/2+.03,-.02,.05,0,2.2,fr,MT);for(const e of[-1,1])B(x+e*.09-.012,x+e*.09+.012,.05,.09,.85,1.25,C(0xc9cccd),MT)};
 W(-H,H,-.3,.02,C(0x77736b),PLN);
 if(FC[s.key]&&w>1.7){const quad=(a,b,c,d,y0,y1,y2,y3,cc,kk=PLN)=>K.geo().quad([a[0],g0+y0,a[1]],[b[0],g0+y1,b[1]],[c[0],g0+y2,c[1]],[d[0],g0+y3,d[1]],cc,[0,1,2,3].map(i=>({ak:kk,au:[i%3?w:0,i>1?1:0]})));
  FC[s.key]({W,B,H,C,h,F,g0,noren,flag,stand,plant,door,lan,q,
   // ガラスと枠。m 縦の桟の位置
   glass(x0,x1,y0,y1,fr,m,t,v=.02){if(x1-x0<.2)return;W(x0,x1,y0,y1,C(0xffffff),ROOM(t,q%50),v);for(const x of[x0,...m.filter(x=>x>x0+.1&&x<x1-.1),x1])B(x-.03,x+.03,v,v+.05,y0,y1,fr);B(x0,x1,v,v+.05,y1-.05,y1,fr);B(x0,x1,v,v+.05,y0,y0+.06,fr)},
   // 格子。nx 縦, ny 横, pc/ph 下の腰板
   lattice(x0,x1,y0,y1,c,nx,ny,pc,ph){if(x1-x0<.2)return;for(let i=0;i<=nx;i++){const x=x0+(x1-x0)*i/nx;B(x-.016,x+.016,.05,.085,y0,y1,c)}for(let i=0;i<=ny;i++){const y=y0+(y1-y0)*i/ny;B(x0,x1,.05,.085,y-.014,y+.014,c)}if(pc)B(x0,x1,.05,.09,y0,y0+ph,pc,SLT(.2))},
   awn(x0,x1,y0,y1,d,c){const a=F(x0,.02),b=F(x1,.02),e=F(x1,d),f=F(x0,d);quad(f,e,b,a,y0+.1,y0+.1,y1,y1,hx(c));K.wall(f,e,g0+y0-.1,g0+y0+.1,hx(c),PLN);K.wall(a,f,g0+y0-.1,g0+y0+.1,hx(c),PLN);K.wall(e,b,g0+y0-.1,g0+y0+.1,hx(c),PLN)},
   roof(x0,x1,y,d,c){const a=F(x0,0),b=F(x1,0),e=F(x1,d),f=F(x0,d);quad(f,e,b,a,y,y,y+.34,y+.34,c,SLT(.16));K.wall(f,e,g0+y-.07,g0+y,c,PLN)},
   // 斜めの網目
   net(x0,x1,y0,y1,dx,dy,c){for(let y=y0;y<y1;y+=dy){const n=Math.round((x1-x0)/dx);for(let i=0;i<n;i++){const a=F(x0+(x1-x0)*i/n,.03),b=F(x0+(x1-x0)*(i+.5)/n,.03),e=F(x0+(x1-x0)*(i+1)/n,.03),t=Math.min(y+dy/2,y1),z=.022;quad(a,b,b,a,y,t,t+z*1.4,y+z*1.4,c);quad(b,e,e,b,t,y,y+z*1.4,t+z*1.4,c)}}},
   plate(x0,x1,y0,y1,t,b,f,vt,v=.08){B(x0,x1,0,v,y0,y1,hx(b));sign(x0,x1,y0,y1,v+.01,{m:t,s:'',b,f,ft:2},.5,vt)},
   menu(x0,x1,y0,y1,fr,p){if(x1-x0<.3)return;B(x0-.05,x1+.05,0,.06,y0-.05,y1+.05,fr);B(x0,x1,.06,.07,y0,y1,hx(p),LITE(.7));const n=Math.max(2,Math.floor((x1-x0)/.24));for(let i=0;i<n*4;i++){const u=x0+(x1-x0)*((i%n)+.15)/n,y=y0+(y1-y0)*((i/n|0)+.2)/4;B(u,u+(x1-x0)/n*.7,.07,.075,y,y+(y1-y0)*.16,C([0xb04a2a,0xd9a24a,0x7a3a24,0x6f8f4a,0xe6dcc4][(i*7+q)%5]))}},
   rope(x0,x1,y0,y1){const a=F(x0,.14),b=F(x1,.14);K.rod([a[0],g0+y1,a[1]],[b[0],g0+y1,b[1]],.03,C(0x8a6a40),PLN,6);for(let i=0;i<=16;i++){const p=F(x0+(x1-x0)*i/16,.14);K.rod([p[0],g0+y0+((i*5)%4)*.05,p[1]],[p[0],g0+y1,p[1]],.012,C(0xb08a54),PLN,4)}},
   // 大ちょうちん
   big(x,y0,y1,r,c,t,f){const p=F(x,r+.12),cc=C(c),n=7;for(let i=0;i<n;i++){const a=y0+(y1-y0)*i/n,b=y0+(y1-y0)*(i+1)/n,m=(a+b)/2,e=i===0?.86:i===n-1?.86:1;K.rod([p[0],g0+a,p[1]],[p[0],g0+m,p[1]],r*e*.97,cc,GLOW(.75),14,r*e);K.rod([p[0],g0+m,p[1]],[p[0],g0+b,p[1]],r*e,cc,GLOW(.75),14,r*e*.97)}for(const[a,b]of[[y0-.05,y0],[y1,y1+.06]])K.rod([p[0],g0+a,p[1]],[p[0],g0+b,p[1]],r*.72,C(0x15130f),PLN,12);K.rod([p[0],g0+y1+.06,p[1]],[p[0],g0+y1+.25,p[1]],.012,C(0x15130f),PLN,4);sign(x-r*.82,x+r*.82,y0+.04,y1-.04,.12+r*2+.012,{m:t,s:'',b:'#'+c.toString(16).padStart(6,'0'),f,ft:2},.8,1)}});return}
 if(sy==='wa'||sy==='gi'){const wd=C(e_.wd??WOOD[q%4]),lt=e_.wl!=null||q%3===1,pl=lt?C(e_.wl??0xe6dcc4):wd,nb=clr(o.b,pk(['#1d2c50','#8a1d1a','#2f2a26','#f2ead6'])),nf=nb===o.b?o.f:nb==='#f2ead6'?'#3a1a12':'#f7efdc',dx=w>2.6?(q%2?1:-1)*(H-.95):0,a=dx>0?-H+.14:dx?dx+.9:-H+.1,b=dx>0?dx-.9:dx?H-.14:H-.1;
  W(-H,H,0,h,pl,lt?PLN:SLT(.13));for(const x of[-H+.05,H-.05])B(x-.06,x+.06,0,.07,0,h,wd,SLT(.2));B(-H,H,0,.07,2.32,2.44,wd,SLT(.2));
  if(sy==='gi'){W(-H+.15,H-.15,.35,2.3,C(0xffffff),ROOM(1,q%50),.02);for(let i=0;i<=3;i++){const x=-H+.15+(w-.3)*i/3;B(x-.03,x+.03,.02,.07,.3,2.32,wd)}B(-H+.15,H-.15,.02,.3,0,.42,wd,SLT(.18));noren(-H+.3,H-.3,w>3?(o.m.replace(/[ ・]/g,'').slice(-5)):'銘菓',nb,nf,1.9,2.3);if(R()<.6)flag(H-.35,pk(FLAG.gi),nb,nf)}
  else{if(b-a>.5){W(a,b,.75,2.2,C(0xffffff),ROOM(2,q%50),.02);B(a,b,.02,.08,.68,.76,wd);const n=Math.max(4,Math.floor((b-a)/.13));for(let i=0;i<=n;i++){const x=a+(b-a)*i/n;B(x-.016,x+.016,.03,.07,.76,2.2,wd)}W(a,b,0,.68,lt?C(0x5a3a22):C(0x3a2618),SLT(.1),.02)}
   W(dx-.82,dx+.82,.05,2.15,C(0xffffff),ROOM(2,q%50+3),.015);for(let i=0;i<=8;i++)B(dx-.8+i*.2-.014,dx-.8+i*.2+.014,.02,.05,0,2.15,wd);B(dx-.82,dx+.82,.02,.05,.0,.5,wd,SLT(.12));B(dx-.82,dx+.82,.02,.05,1.18,1.24,wd);
   noren(dx-.78,dx+.78,pk(NR[kk]||['営業中']),nb,nf);
   if(e_.lc||kk==='居酒屋'||kk==='牛たん'||R()<.35)for(let i=0;i<(dx?Math.max(1,Math.floor((b-a)/.9)):2);i++)lan(dx?a+.45+i*.9:(i%2?-1:1)*Math.min(H-.2,1.02),2.02,C(i%3===2&&kk==='居酒屋'?0xf4e6c4:0xe0301c));
   if(R()<.55)flag(dx>0?-H+.35:H-.35,pk(FLAG[kk]||['営業中']),pk(['#c4201f','#1b2a4a','#f2c81d']),'#ffffff');else if(R()<.7)stand(dx>0?dx-1.15:dx+1.15,pk(SB.slice(0,3)),'#1f2a24','#f4efe0')}}
 else if(sy==='ch'){const red=C(0xb3221a),bb=clr(o.b,'#b81f1a');W(-H,H,0,h,C(e_.wl??(q%2?0xd8d4ca:0x2a2624)),q%2?STN(.3):PLN);const dx=(q%2?1:-1)*Math.max(0,H-1);W(-H+.12,H-.12,.7,2.25,C(0xffffff),ROOM(2,q%50),.02);W(dx-.8,dx+.8,.05,2.2,C(0xffffff),ROOM(2,q%50+5),.025);door(dx,C(0x9a9d9e),1.6);B(-H+.1,H-.1,.02,.06,.62,.72,C(0x9a9d9e),MT);B(-H,H,.0,.28,2.42,2.56,red);
  noren(dx-.76,dx+.76,pk(NR[kk]),bb,bb===o.b?o.f:'#ffffff');if(R()<.6)for(const e of[-1,1])lan(dx-Math.sign(dx||1)*1.05+e*.0,2.0,C(0xe0301c));if(R()<.7)flag(-Math.sign(dx||1)*(H-.35),pk(FLAG[kk]),pk(['#c4201f','#f2c81d','#1b1b1b']),'#ffffff')}
 else if(sy==='cv'||sy==='ff'){W(-H,H,0,h,C(e_.wl??0xe9e9e4),PLN);W(-H+.08,H-.08,.12,2.45,C(0xffffff),ROOM(sy==='cv'?1:2,q%50),.02);const fr=C(0xb4b8b9);for(let i=0;i<=Math.round(w/1.2);i++){const x=-H+.08+(w-.16)*i/Math.round(w/1.2);B(x-.025,x+.025,.02,.07,0,2.5,fr,MT)}door(0,fr,1.7);B(-H,H,0,.08,2.45,2.6,C(0xffffff),LITE(.9));
  (o.st.length?o.st:[o.b]).forEach((c,i,l)=>B(-H+.1,H-.1,.03,.045,.92+.09*i,.92+.09*(i+1),hx(c)));if(sy==='ff'){const a=F(-H,.02),b=F(H,.02),c=F(H,.95),d=F(-H,.95);K.geo().quad([d[0],g0+2.36,d[1]],[c[0],g0+2.36,c[1]],[b[0],g0+2.78,b[1]],[a[0],g0+2.78,a[1]],hx(e_.aw||clr(o.b,'#b8202b')),[0,1,2,3].map(()=>({ak:PLN,au:[0,0]})));if(R()<.6)flag(H-.4,pk(FLAG.ファストフード),o.b,o.f)}}
 else if(sy==='ca'){const fr=C(e_.wd??[0x2b2b2a,0x3a2a1e,0x1f3a30,0xe9e4d8][q%4]),wl=C(e_.wl??[0x8a4a34,0xe2dccd,0x4a3a2c,0xd8cdb8][q>>2&3]);W(-H,H,0,h,wl,q>>2&1?PLN:BRK);const dx=w>3?(q%2?1:-1)*(H-.75):0;W(-H+.15,H-.15,.45,2.3,C(0xffffff),ROOM(kn==='ベーカリー'?1:3,q%50),.02);W(dx-.5,dx+.5,.05,2.15,C(0xffffff),ROOM(3,q%50+2),.025);for(const x of[-H+.12,H-.12])B(x-.04,x+.04,.0,.08,0,2.35,fr);B(-H+.1,H-.1,0,.08,2.28,2.38,fr);B(-H+.1,H-.1,0,.1,.38,.46,fr);for(const e of[-1,1])B(dx+e*.5-.04,dx+e*.5+.04,.02,.08,0,2.3,fr);B(dx+.3,dx+.34,.06,.1,.8,1.3,C(0xc9a24a),MT);
  {const a=F(-H,.02),b=F(H,.02),c=F(H,.9),d=F(-H,.9),n=Math.round(w/.3),sc=hx(e_.aw||clr(o.b,pk(['#1f4a3a','#7a2a2a','#1f2a44','#a8783a'])));const m=(p,e,t,y)=>[p[0]+(e[0]-p[0])*t,g0+y,p[1]+(e[1]-p[1])*t];for(let i=0;i<n;i++){const cc=i%2&&q%3?C(0xefe9da):sc;K.geo().quad(m(d,c,i/n,2.3),m(d,c,(i+1)/n,2.3),m(a,b,(i+1)/n,2.74),m(a,b,i/n,2.74),cc,[0,1,2,3].map(()=>({ak:PLN,au:[0,0]})));K.wall(F(-H+w*i/n,.9),F(-H+w*(i+1)/n,.9),g0+2.14,g0+2.3,cc,PLN)}}
  plant(dx>0?-H+.35:H-.35);if(R()<.7)stand(dx>0?dx-.95:dx+.95,pk(['珈琲','ランチ','営業中']),'#23302a','#f4efe0')}
 else if(sy==='ba'){const wl=C([0x17181b,0x2a1a1c,0x1a2026,0x3a2a22][q%4]);W(-H,H,0,h,wl,q%3?SLT(.16):STN(.45));const dx=(q%2?1:-1)*(H-.75);B(dx-.5,dx+.5,0,.06,0,2.2,C(pk([0x5a2f22,0x2f3a30,0x1f1a18,0x6a1f22])),SLT(.25));B(dx+.33,dx+.37,.06,.12,.9,1.25,C(0xc9a24a),MT);const nc=C(pk([0xff3f8a,0x3fc8ff,0xffb03a,0x9a5aff,0xff5a3a])),P=(x,y)=>{const p=F(x,.1);return[p[0],g0+y,p[1]]};K.rod(P(-H+.1,2.52),P(H-.1,2.52),.022,nc,GLOW(4.5),5);sign(-Math.sign(dx)*(H-.95)-.6,-Math.sign(dx)*(H-.95)+.6,1.05,1.6,.06,{...o,st:null},.8);lan(dx-Math.sign(dx)*.75,1.9,C(0xffd9a0),.1)}
 else if(sy==='ga'){W(-H,H,0,h,hx(clr(o.b,'#2a1470')),PLN);W(-H+.1,H-.1,.05,2.5,C(0xffffff),ROOM(1,q%50),.02);door(0,C(0xc9a24a),1.8);const P=(x,y)=>{const p=F(x,.12);return[p[0],g0+y,p[1]]};for(let i=0;i<=Math.round(w/.35);i++){const p=P(-H+.1+(w-.2)*i/Math.round(w/.35),2.6);K.geo().ball(...p,.045,.045,.045,C(i%2?0xffe06a:0xff6a8a),{ak:GLOW(4),au:[0,0]},6,4)}}
 else if(sy==='sh'){const fr=C(q%2?0x3a3d3f:0xc4c8c9);W(-H,H,0,h,C(e_.wl??(q%3?0xe6e3da:0x3a3a3c)),PLN);W(-H+.1,H-.1,.3,2.4,C(0xffffff),ROOM(1,q%50),.02);for(let i=0;i<=3;i++){const x=-H+.1+(w-.2)*i/3;B(x-.03,x+.03,.02,.07,0,2.45,fr,MT)}door(0,fr,1.4);B(-H,H,0,.06,2.42,2.55,C(0xfff6e4),LITE(.8));if(/^(ドラッグ|スーパー|食料品|花・雑貨|百円)$/.test(kn))for(const e of[-1,1]){const x=e*(H-.5);if(w<2.6&&e>0)break;B(x-.38,x+.38,.1,.6,0,.62,C(pk([0xe9ecee,0x9a7048,0x4f7a4a])));for(let i=0;i<5;i++)B(x-.34+i*.14,x-.23+i*.14,.16,.52,.62,.74+R()*.14,C(pk([0xc4202a,0xf0e2c0,0x2f6fa0,0xe7b43a,0x3f8a4a,0xe79ab4])))}else if(kn==='衣料')for(const e of[-1,1]){const p=F(e*(H-.55),.12);K.rod([p[0],g0+.3,p[1]],[p[0],g0+1.0,p[1]],.07,C(0xe8e2d6),PLN,8,.1);K.rod([p[0],g0+.95,p[1]],[p[0],g0+1.5,p[1]],.13,C(pk([0x23272c,0x8b2f2a,0x2f4358,0xb08a5a])),PLN,8,.17);K.geo().ball(p[0],g0+1.72,p[1],.09,.12,.09,C(0xe8e2d6),{ak:PLN,au:[0,0]},8,6)}}
 else{const fr=C(q%2?0x8f9496:0xd9dbda);W(-H,H,0,h,C([0xe9e7e0,0xcfd3d2,0xb9a890,0xf0eee8][q%4]),PLN);W(-H+.12,H-.12,.1,2.4,C(0xffffff),ROOM(3,q%50),.02);B(-H+.14,H-.14,.022,.03,.75,1.55,C(0xe6ecec),PLN);for(let i=0;i<=3;i++){const x=-H+.1+(w-.2)*i/3;B(x-.03,x+.03,.02,.07,0,2.45,fr,MT)}door((q%2?1:-1)*(H-.95>0?H-.95:0),fr,1.3);if(R()<.5)plant(0);if(sy==='ho')B(-H,H,0,1.1,2.5,2.64,C(0x3a3d40),MT)}}
