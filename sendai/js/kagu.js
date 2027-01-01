// 家具: 品ぞろえ、形、置き場所の決まり。部屋の座標は u=窓に沿って右, v=窓から奥。家具の向き r は90度きざみ (0=背が窓側, 1=右の壁, 2=奥, 3=左の壁)
import {hex,clamp,mix} from './util.js';
import {LITE,PLN,MT} from './eki.js';
const H=hex,DK=H(0x3a3430),WH=H(0xf1efe9),ST=H(0xc2c7c8),BK=H(0x14181b),m=(c,k)=>c.map(v=>v*k);
export const FAB=[0x6f8796,0x8a9a72,0xb07a5c,0x9c8fa8,0xa63d33,0x2f3a4a,0xd8cdb8],WOOD=[0xb58a5c,0x8d6742,0xc7a57a,0x4a3527,0xe8e4da],WALL=[0xeae6dc,0xdfe3e0,0xe9e0d0,0xb9c6c4,0xd9c3b0,0x8f9ba3,0x4a5158],FLOOR=[0xb58a5c,0x8d6742,0xc7a57a,0x5a4030,0xcfcac0];
const screen=(t,x0,z,x1,y0,y1,c)=>{t.bx(x0,z-.03,x1,z,y0,y1,BK);t.bx(x0+.03,z,x1-.03,z+.006,y0+.03,y1-.03,H(c),LITE(.5))};
const legs=(t,x,z,h,c=DK,s=.05)=>{for(const a of[-x,x-s])for(const b of[-z,z-s])t.bx(a,b,a+s,b+s,0,h,c)};
const bed=(w)=>(t,c)=>{const a=w/2,f=H(0xa57a4e);t.bx(-a,-.97,a,1.05,.08,.3,f);t.bx(-a,-1.05,a,-.97,.05,.85,f);t.bx(-a+.02,-.95,a-.02,1.03,.3,.47,WH);t.bx(-a-.005,-.39,a+.005,1.05,.44,.53,c);t.bx(-a-.005,-.47,a+.005,-.27,.5,.55,WH);for(const x of w>1.2?[-w/4,w/4]:[0])t.bx(x-.32,-.89,x+.32,-.55,.47,.58,WH)};
const sofa=w=>(t,c)=>{const a=w/2;t.bx(-a,-.4,a,.38,.08,.3,m(c,.8));t.bx(-a,-.42,a,-.2,.08,.78,c);for(const s of[-1,1])t.bx(s<0?-a:a-.16,-.4,s<0?-a+.16:a,.4,.08,.56,c);const n=Math.round((w-.32)/.62),q=(w-.32)/n;for(let i=0;i<n;i++)t.bx(-a+.17+i*q,-.2,-a+.15+(i+1)*q,.4,.3,.43,m(c,1.12))};
const art=f=>(t,c)=>{t.bx(-.3,-.02,.3,0,1.2,1.95,DK);t.bx(-.27,0,.27,.006,1.23,1.92,WH);f((x0,y0,x1,y1,k,i=0)=>t.bx(x0,.006,x1,.01+i*.002,y0,y1,H(k)),c)};
const plant=(s,h)=>t=>{t.rod(0,0,0,.3*s,.16*s,H(0xd6d2c8),PLN,.2*s);t.rod(0,0,.3*s,h*.55,.018,H(0x6a4c34));for(let i=0;i<46;i++){const a=i*2.4,f=i/46,r=(.07+.15*((i*7)%5)/5)*s*(1.15-.6*f),y=h*(.4+.56*f);t.ball(Math.sin(a)*r,y,Math.cos(a)*r,.085*s,.035*s,.085*s,H([0x3f6b3a,0x517f45,0x2f5733][i%3]))}};
const kokeshi=(t,x,z,y,i,s=1)=>{const c=H([0xb33a2c,0x2f5a44,0x3b3f6b,0xc28a2a,0x7a2f4a][i%5]);t.rod(x,z,y,y+.13*s,.022*s,H(0xe9d3ab),PLN,.019*s);t.rod(x,z,y+.035*s,y+.095*s,.0235*s,c,PLN,.0215*s);t.ball(x,y+.155*s,z,.032*s,.03*s,.032*s,H(0xeed9b4));t.ball(x,y+.168*s,z-.004,.033*s,.022*s,.032*s,BK)};
const book=(t,x0,x1,z0,z1,y,s)=>{let x=x0,i=s;while(x<x1-.05){const w=.03+.025*((i*13)%5)/5,h=.2+.09*((i*29)%7)/7;t.bx(x,z0,x+w-.004,z1,y,y+h,H([0x8a3b32,0x35586b,0xc9b98e,0x4f6a4a,0x2f3338,0xb98a3e,0xd8d4c8][(i*17)%7]));x+=w;i++}};
// n 名前, p 値段, w 幅, d 奥行, h 高さ, g 棚, pal 色の種類(f布 w木), flat 敷物, wall 壁かけ, soft 踏める, rest 眠れる
const D=(n,p,g,w,d,h,f,o={})=>({n,p,g,w,d,h,f,...o});
export const KG={
bed:D('ベッド',18000,'寝る',1.05,2.1,.85,bed(1.03),{pal:'f',rest:1}),
bed2:D('大きなベッド',48000,'寝る',1.65,2.1,.85,bed(1.6),{pal:'f',rest:1}),
futon:D('布団',4800,'寝る',1.0,2.0,.15,(t,c)=>{t.bx(-.48,-.98,.48,.98,.01,.09,WH);t.bx(-.5,-.45,.5,1,.07,.15,c);t.bx(-.25,-.9,.25,-.58,.09,.17,WH)},{pal:'f',rest:1}),
desk:D('机とパソコン',24000,'机・椅子',1.32,1.2,1.3,(t,c)=>{t.bx(-.65,-.58,.65,.05,.7,.73,c);for(const x of[-.63,.59])t.bx(x,-.54,x+.04,.02,0,.7,DK);screen(t,-.36,-.4,.36,.9,1.28,0x3f6f8c);t.bx(-.05,-.5,.05,-.38,.73,.9,BK);t.bx(-.24,-.27,.22,-.1,.73,.75,H(0xd8d8d4));t.bx(-.2,.12,.22,.52,.42,.48,DK);t.bx(-.2,.5,.22,.56,.48,.95,DK);t.rod(0,.32,0,.42,.025,DK,MT);t.bx(-.19,.13,.21,.51,.02,.05,DK)},{pal:'w'}),
gdesk:D('ゲーマーの机',78000,'机・椅子',1.72,1.25,1.35,(t,c)=>{t.bx(-.85,-.6,.85,.08,.7,.74,BK);for(const x of[-.82,.76])t.bx(x,-.56,x+.06,.04,0,.7,BK);screen(t,-.72,-.42,-.02,.88,1.28,0x7a3fb0);screen(t,.02,-.42,.72,.88,1.28,0x2f8fb0);t.bx(-.85,.08,.85,.085,.71,.73,c,LITE(1.1));t.bx(.5,-.5,.74,0,.0,.52,BK);t.bx(.5,0,.74,.006,.05,.47,c,LITE(.8));t.bx(-.5,-.26,.02,-.08,.74,.76,c,LITE(.4));t.bx(-.24,.14,.24,.56,.42,.52,BK);t.bx(-.22,.52,.22,.6,.5,1.3,BK);t.bx(-.06,.6,.06,.605,.55,1.25,c);t.rod(0,.34,0,.42,.03,ST,MT);t.bx(-.24,.16,.24,.52,.02,.06,BK)},{pal:'f'}),
low:D('座卓',6800,'机・椅子',.85,.65,.36,(t,c)=>{t.bx(-.42,-.32,.42,.32,.3,.335,m(c,.75));legs(t,.38,.28,.3);t.bx(-.3,-.1,-.05,.1,.335,.35,WH);t.rod(.15,.05,.335,.43,.038,H(0x9c3f32))},{pal:'w'}),
kota:D('こたつ',15800,'机・椅子',1.3,1.3,.42,(t,c)=>{t.bx(-.64,-.64,.64,.64,.02,.1,c);t.bx(-.5,-.5,.5,.5,.08,.34,m(c,.92));t.bx(-.42,-.42,.42,.42,.34,.38,H(0x9a6e46));for(let i=0;i<4;i++)t.ball(-.08+.09*(i%2),.415+.05*(i>2),-.04+.09*(i>>1),.04,.035,.04,H(0xe8862a));t.rod(.2,.15,.38,.46,.035,WH)},{pal:'f'}),
dine:D('食卓と椅子',32000,'机・椅子',1.3,1.5,.95,(t,c)=>{t.bx(-.62,-.38,.62,.38,.69,.73,c);legs(t,.58,.34,.69,m(c,.8),.06);for(const s of[-1,1])for(const x of[-.3,.3]){t.bx(x-.19,s*.55-.19,x+.19,s*.55+.19,.42,.46,m(c,.85));t.bx(x-.19,s*.72-.02,x+.19,s*.72+.02,.46,.9,m(c,.85));for(const a of[-.17,.14])for(const b of[-.17,.14])t.bx(x+a,s*.55+b,x+a+.03,s*.55+b+.03,0,.42,m(c,.7))}t.rod(0,0,.73,.86,.05,H(0x5f8fa0));t.ball(0,.93,0,.1,.08,.1,H(0xd9a0a8))},{pal:'w'}),
zabu:D('座布団',900,'机・椅子',.52,.52,.08,(t,c)=>t.bx(-.24,-.24,.24,.24,.01,.08,c),{pal:'f',soft:1}),
sofa1:D('一人がけソファ',16800,'机・椅子',.95,.85,.78,sofa(.92),{pal:'f'}),
sofa2:D('二人がけソファ',36000,'机・椅子',1.58,.85,.78,sofa(1.55),{pal:'f'}),
sofa3:D('三人がけソファ',58000,'机・椅子',2.2,.85,.78,sofa(2.17),{pal:'f'}),
shelf:D('本棚',9800,'しまう・飾る',.95,.3,1.6,(t,c)=>{const k=m(c,.8);t.bx(-.46,-.14,.46,-.12,0,1.6,k);for(const x of[-.47,.45])t.bx(x,-.14,x+.02,.14,0,1.6,k);for(let r=0;r<5;r++){t.bx(-.46,-.14,.46,.14,r*.395,r*.395+.02,k);if(r<4)book(t,-.43,.43-.12*(r%3),-.11,.08,r*.395+.02,r*9+2)}},{pal:'w'}),
chest:D('仙台箪笥',128000,'しまう・飾る',1.2,.46,1.0,t=>{const k=H(0x5f2317),i=H(0x1b1a19);t.bx(-.58,-.22,.58,.2,0,1,k);for(const[x0,x1,y0,y1]of[[-.56,.56,.7,.97],[-.56,.12,.37,.67],[-.56,.12,.04,.34],[.15,.56,.04,.67]]){t.bx(x0,.2,x1,.208,y0,y1,m(k,1.25));for(const[a,b]of[[x0,y0],[x1-.07,y0],[x0,y1-.07],[x1-.07,y1-.07]])t.bx(a,.208,a+.07,.213,b,b+.07,i,MT);const cx=(x0+x1)/2,cy=(y0+y1)/2;t.ball(cx,cy,.21,.085,.085,.012,i,MT);for(const s of x1-x0>.5?[-1,1]:[])t.bx(cx+s*.22-.07,.208,cx+s*.22+.07,.225,cy-.02,cy+.015,i,MT)}}),
koke:D('こけし棚',12000,'しまう・飾る',.95,.3,1.45,(t,c,n)=>{const k=m(c,.9);t.bx(-.46,-.14,.46,-.12,0,1.45,k);for(const x of[-.47,.45])t.bx(x,-.14,x+.02,.14,0,1.45,k);t.bx(-.46,-.14,.46,.14,0,.3,k);for(let r=0;r<4;r++)t.bx(-.46,-.14,.46,.14,.28+r*.29,.3+r*.29,k);t.bx(-.46,-.14,.46,.14,1.43,1.45,k);for(let i=0;i<Math.min(30,n);i++)kokeshi(t,-.38+(i%10)*.084,i%2?.03:-.03,.3+(i/10|0)*.29,i,1.15);for(let i=0;i<3;i++)kokeshi(t,-.25+i*.25,0,1.17,i+2,1.3)},{pal:'w',s:'見つけたこけしが並ぶ'}),
tv:D('テレビ',29800,'家電・灯り',1.32,.44,1.12,(t,c)=>{t.bx(-.65,-.2,.65,.2,0,.4,m(c,.75));t.bx(-.006,.2,.006,.204,.05,.35,DK);screen(t,-.55,-.02,.55,.48,1.12,0x4f8f9c);t.bx(-.1,-.08,.1,.06,.4,.5,BK)},{pal:'w'}),
tv2:D('大画面テレビ',98000,'家電・灯り',2.1,.46,1.5,(t,c)=>{t.bx(-1.04,-.21,1.04,.21,.06,.36,m(c,.75));screen(t,-.92,-.04,.92,.44,1.48,0x3f7fb0);t.bx(-.3,-.08,.3,.06,.36,.46,BK);t.bx(-.5,.06,.5,.14,.36,.42,BK)},{pal:'w'}),
lamp:D('床の灯り',7800,'家電・灯り',.42,.42,1.55,t=>{t.rod(0,0,0,.03,.15,DK,MT);t.rod(0,0,.03,1.3,.012,DK,MT);t.rod(0,0,1.25,1.52,.17,H(0xffdca0),LITE(1.3),.12)}),
andon:D('行灯',5400,'家電・灯り',.34,.34,.6,t=>{t.bx(-.13,-.13,.13,.13,.06,.55,H(0xffd9a0),LITE(1.1));for(const x of[-.15,.13])for(const z of[-.15,.13])t.bx(x,z,x+.02,z+.02,0,.6,DK);t.bx(-.15,-.15,.15,.15,.55,.58,DK);t.bx(-.15,-.15,.15,.15,.04,.06,DK)}),
stove:D('石油ストーブ',11800,'家電・灯り',.5,.46,.55,t=>{t.bx(-.24,-.2,.24,.2,0,.1,H(0x4a4f4a));t.rod(0,0,.1,.42,.16,H(0xff8a3a),LITE(.9));t.rod(0,0,.42,.5,.19,ST,MT);t.bx(-.24,-.2,.24,-.17,.1,.5,H(0x4a4f4a));for(const s of[-.235,.22])t.bx(s,-.18,s+.015,.2,.1,.5,H(0x4a4f4a));t.bx(-.24,-.2,.24,.2,.49,.51,H(0x4a4f4a));for(let i=0;i<5;i++)t.bx(-.23,.19,.23,.196,.14+i*.07,.147+i*.07,ST,MT);t.ball(0,.6,0,.11,.09,.11,H(0x8a8f90),MT)}),
aqua:D('水そう',22000,'家電・灯り',.95,.42,1.15,t=>{t.bx(-.46,-.2,.46,.2,0,.65,DK);t.bx(-.44,-.18,.44,.18,.65,.7,H(0xb9a67c));t.bx(-.44,-.18,.44,-.17,.7,1.1,H(0x2f7f9c),LITE(.7));t.bx(-.46,-.2,.46,.2,1.1,1.15,BK);for(const x of[-.45,.44])for(const z of[-.19,.18])t.bx(x,z,x+.01,z+.01,.65,1.1,ST);for(let i=0;i<7;i++)t.ball(-.34+i*.11,.8+.07*((i*5)%4),.02+.05*(i%3),.032,.016,.01,H([0xff6a2a,0xffd24a,0xf0f0f0][i%3]),LITE(.5));for(let i=0;i<6;i++)t.rod(-.36+i*.14,-.08,.7,.84+.05*(i%3),.012,H(0x3f8a4a))}),
rug:D('四角い敷物',5800,'敷物・植物',1.7,1.6,.01,(t,c)=>{t.flat(-.84,-.79,.84,.79,.006,m(c,.8));t.flat(-.76,-.71,.76,.71,.009,c)},{pal:'f',flat:1}),
rugo:D('丸い敷物',5800,'敷物・植物',1.7,1.7,.01,(t,c)=>{t.disc(0,0,.84,.006,m(c,.8));t.disc(0,0,.74,.009,c)},{pal:'f',flat:1}),
tata:D('置き畳',9800,'敷物・植物',1.8,1.8,.03,t=>{for(const a of[-.9,0])for(const b of[-.9,0]){t.bx(a+.01,b+.01,a+.89,b+.89,0,.02,H((a<0)===(b<0)?0xa9ab74:0xb7b57f))}},{flat:1}),
pl1:D('小さな観葉植物',1800,'敷物・植物',.42,.42,.8,plant(.85,.75)),
pl2:D('大きな観葉植物',6400,'敷物・植物',.66,.66,1.6,plant(1.3,1.55)),
tana:D('七夕飾り',9800,'仙台のもの',.6,.6,2.2,(t,c,n,hh)=>{const h=Math.min(2.25,hh-.1);t.rod(-.24,-.24,0,h,.016,H(0x8fa04a));t.rod(-.24,-.24,0,.05,.12,DK);for(const[x,z,y,k]of[[0,0,h-.2,0xe0507a],[.15,.18,h-.42,0x3f9fc0],[-.12,.16,h-.55,0xe8b43a]]){t.ball(x,y,z,.13,.13,.13,H(k));for(let i=0;i<8;i++){const a=i*.785;t.bx(x+Math.sin(a)*.1-.018,z+Math.cos(a)*.1-.003,x+Math.sin(a)*.1+.018,z+Math.cos(a)*.1+.003,y-.95,y-.08,H([k,0xf4efe4][i%2]))}}}),
daru:D('松川だるま',3800,'仙台のもの',.44,.4,.7,t=>{t.bx(-.2,-.18,.2,.18,0,.3,DK);t.ball(0,.48,0,.15,.18,.14,H(0x1f4f9c));t.ball(0,.46,.03,.125,.14,.125,H(0xb8281e));t.ball(0,.53,.06,.085,.07,.09,H(0xf3e6cf));for(const s of[-1,1]){t.ball(s*.035,.545,.142,.018,.018,.008,BK);t.bx(s*.045-.03,.14,s*.045+.03,.15,.572,.584,BK)}t.ball(0,.4,.145,.04,.04,.01,H(0xe0b43a),MT)}),
tako:D('すずめ踊りの扇',4200,'仙台のもの',.7,.03,1.9,(t,c)=>{for(let i=0;i<9;i++){const a=(i-4)*.26,x=Math.sin(a),y=Math.cos(a);for(let k=1;k<6;k++)t.bx(x*k*.065-.04,0,x*k*.065+.04,.006+i*.001,1.35+y*k*.065-.035,1.35+y*k*.065+.035,H(k>4?0xd9a83a:i%2?0xc8321f:0xf1ece0))}},{wall:1}),
art1:D('絵「広瀬川」',6800,'壁かけ',.62,.03,1.95,art((r)=>{r(-.25,1.25,.25,1.9,0x9cc3d6);r(-.25,1.25,.25,1.55,0x5f7f52,1);r(-.1,1.25,.12,1.5,0x4f86a8,2);r(.0,1.5,.07,1.55,0x4f86a8,2);r(.08,1.72,.17,1.81,0xf3e2b0,1);r(-.22,1.55,-.08,1.68,0x3f5f48,2)}),{wall:1}),
art2:D('絵「青葉」',6800,'壁かけ',.62,.03,1.95,art((r)=>{r(-.25,1.25,.25,1.9,0x49645c);r(-.15,1.42,.15,1.72,0xd9b45a,1);r(-.05,1.3,.05,1.84,0x2f4a40,2)}),{wall:1}),
clock:D('掛け時計',3200,'壁かけ',.36,.04,1.9,t=>{t.ball(0,1.75,0,.17,.17,.02,DK);t.ball(0,1.75,.006,.15,.15,.02,WH);t.bx(-.006,.026,.006,.03,1.75,1.87,BK);t.bx(0,.026,.08,.03,1.744,1.756,BK)},{wall:1}),
gui:D('ギター',18000,'しまう・飾る',.45,.35,1.1,(t,c)=>{t.ball(0,.3,0,.2,.19,.055,c);t.ball(0,.54,0,.15,.15,.05,c);t.ball(0,.46,.045,.045,.045,.012,BK);t.bx(-.06,.045,.06,.062,.27,.29,BK);t.bx(-.025,.02,.025,.05,.55,1,H(0x4a3527));t.bx(-.04,.02,.04,.045,1,1.12,DK);for(const x of[-.12,.12])t.bx(x-.01,-.12,x+.01,.1,0,.14,DK)},{pal:'w'}),
};
export const GR=['寝る','机・椅子','しまう・飾る','家電・灯り','敷物・植物','仙台のもの','壁かけ'];
const PAL={f:FAB,w:WOOD};export const color=(k,c)=>{const p=PAL[KG[k].pal];return p?H(p[((c|0)%p.length+p.length)%p.length]):WH};
// 向き r の家具の中の点 → 部屋
const turn=(r,x,z)=>r===0?[x,z]:r===1?[-z,x]:r===2?[-x,-z]:[z,-x];
export const size=it=>{const k=KG[it[0]];return it[3]%2?[k.d,k.w]:[k.w,k.d]};
export const rect=it=>{const[w,d]=size(it);return[it[1]-w/2,it[2]-d/2,it[1]+w/2,it[2]+d/2]};
// 動かせない所: 玄関の土間、たんす、台所
export const kit=W=>Math.max(2.5,W-2.7);
export const fixed=({W,D})=>[[0,D-.98,1.3,D,0],[1.36,D-.58,2.4,D,1],[kit(W),D-.66,W,D,1]];
const hit=(a,b)=>a[0]<b[2]-.004&&a[2]>b[0]+.004&&a[1]<b[3]-.004&&a[3]>b[1]+.004;
// 壁の中へ収める。壁かけは、近い壁へくっつく
export function snap(p,it){const k=KG[it[0]],o=it.slice();if(k.wall){const e=[[it[1],3],[p.W-it[1],1],[p.D-it[2],2]].sort((a,b)=>a[0]-b[0])[0][1];o[3]=e;const[w,d]=size(o);o[1]=e===3?d&&k.d/2+.004:e===1?p.W-k.d/2-.004:clamp(it[1],w/2,p.W-w/2);o[2]=e===2?p.D-k.d/2-.004:clamp(it[2],d/2+.2,p.D-d/2)}else{const[w,d]=size(o),q=v=>Math.round(v*20)/20;o[1]=clamp(q(it[1]),w/2+.02,p.W-w/2-.02);o[2]=clamp(q(it[2]),d/2+(k.h>.5?.2:.12),p.D-d/2-.02)}o[1]=+o[1].toFixed(3);o[2]=+o[2].toFixed(3);return o}
// 歩ける所。玄関からたどれるますの一覧
export function walk(p,list){const s=.15,nx=Math.floor(p.W/s),nz=Math.floor(p.D/s),R=.3,bl=[...fixed(p).filter(f=>f[4]),...list.filter(i=>{const k=KG[i[0]];return!k.flat&&!k.wall&&!k.soft}).map(rect)],ok=(i,j)=>{const u=(i+.5)*s,v=(j+.5)*s;return u>R&&v>R&&u<p.W-R&&v<p.D-R&&!bl.some(b=>u>b[0]-R&&u<b[2]+R&&v>b[1]-R&&v<b[3]+R)},seen=new Set,q=[];for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(Math.hypot((i+.5)*s-.62,(j+.5)*s-(p.D-.75))<.3&&ok(i,j)){q.push([i,j]);seen.add(i*999+j)}for(let n=0;n<q.length;n++)for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const i=q[n][0]+a,j=q[n][1]+b,k=i*999+j;if(i<0||j<0||i>=nx||j>=nz||seen.has(k)||!ok(i,j))continue;seen.add(k);q.push([i,j])}return q.map(([i,j])=>[(i+.5)*s,(j+.5)*s])}
export const nearest=(w,u,v)=>w.reduce((b,a)=>{const d=Math.hypot(a[0]-u,a[1]-v);return d<b[2]?[a[0],a[1],d]:b},[0,0,1e9]);
// 置けない理由。'' なら置ける
export function why(p,list,i){const a=list[i],k=KG[a[0]],r=rect(a);if(r[0]<-.01||r[1]<-.01||r[2]>p.W+.01||r[3]>p.D+.01)return'部屋に入りません';if(k.h>p.H)return'天井につかえます';if(fixed(p).some(f=>hit(r,f)))return'玄関・たんす・台所の前には置けません';for(let j=0;j<list.length;j++)if(j!==i){const b=KG[list[j][0]];if(!!b.flat!==!!k.flat||!!b.wall!==!!k.wall)continue;if(hit(r,rect(list[j])))return'ほかの家具と重なります'}if(k.flat||k.wall||k.soft)return'';return paths(p,list)?'':'通り道がふさがります'}
export function paths(p,list){const w=walk(p,list);if(w.length<12||nearest(w,1.88,p.D-.95)[2]>.35)return false;return list.every(i=>!KG[i[0]].rest||nearest(w,i[1],i[2])[2]<KG[i[0]].w/2+.75)}
// 空いている場所をさがす
export function place(p,list,it){const k=KG[it[0]],n=list.length,t=(u,v,r)=>{const o=snap(p,[it[0],u,v,r,it[4]|0]);return why(p,[...list,o],n)?null:o};const a=t(it[1],it[2],it[3]);if(a)return a;const c=[];for(let r=0;r<4;r++){const[w,d]=size([it[0],0,0,r]);for(let u=w/2;u<=p.W-w/2+.01;u+=.2)for(let v=d/2;v<=p.D-d/2+.01;v+=.2)c.push([u,v,r,(r===it[3]?0:.3)+(r===0&&k.h>1.05?3:0)+(r===2&&!k.flat?.8:0)+Math.hypot(u-it[1],v-it[2])+(k.flat||k.soft?0:2.4*Math.min(r===0?v-d/2:r===1?p.W-u-w/2:r===2?p.D-v-d/2:u-w/2,2))])}c.sort((x,y)=>x[3]-y[3]);for(let i=0;i<c.length;i++){const o=t(...c[i]);if(o)return o}return null}
// はじめから部屋にあるもの
export function first(p,sd=0){const{W,D}=p,c=(sd>>2)%4,w=sd%3,cx=clamp(W*.52,1.9,W-1.5),cz=Math.min(1.75,D-1.9),l=[['bed',.56,1.4,0,c],['desk',W-.62,1.1,1,w],['rug',cx,cz+.05,0,c],['low',cx,cz,0,w],['zabu',cx,cz+.62,0,4],['art2',.02,1.5,3,0]];if(D>4.5)l.push(['shelf',.17,3.2,3,w]);if(W>=5.2&&D>=4.6)l.push(['tv',W-.24,2.85,1,w]);return arrange(p,l).it}
// 家具をこの部屋に並べ直す。入らないものは st (しまってある) へ
export function arrange(p,l){const it=[],st=[];for(const a of l.filter(a=>KG[a[0]]).sort((a,b)=>(KG[b[0]].rest|0)-(KG[a[0]].rest|0))){const o=place(p,it,a);o?it.push(o):st.push([a[0],a[4]|0])}return{it,st}}
// ---------- 形 ----------
export function draw(p,list,{B,lb,K},n=0){const{q,F,H:hh}=p;for(const[k,u,v,r,c]of list){const d=KG[k],f=(x,z)=>{const[a,b]=turn(r,x,z);return q(u+a,v+b)},at=(x,y,z)=>{const a=f(x,z);return[a[0],F+y,a[1]]},e=(m=PLN)=>({ak:m,au:[0,0]});
 const ang=(()=>{const a=f(0,0),b=f(1,0);return Math.round(Math.atan2(b[1]-a[1],b[0]-a[0])*1e4)/1e4})();
 const t={bx:(x0,z0,x1,z1,y0,y1,c,m=PLN)=>lb(f,x0,z0,x1,z1,F+y0,F+y1,c,m),flat:(x0,z0,x1,z1,y,c)=>K.cap([f(x0,z0),f(x1,z0),f(x1,z1),f(x0,z1)],F+y,c,PLN),disc:(x,z,r,y,c)=>K.cap([...Array(28)].map((_,i)=>f(x+Math.sin(i*.2244)*r,z+Math.cos(i*.2244)*r)),F+y,c,PLN),rod:(x,z,y0,y1,r,c,m=PLN,r2=r)=>{B.rod(at(x,y0,z),at(x,y1,z),r,r2,12,c,e(m),1)},
  // 玉は向きに合わせて回す
  ball:(x,y,z,rx,ry,rz,c,m=PLN)=>{const s=B.count;B.ball(0,0,0,rx,ry,rz,c,e(m),12,8);const o=at(x,y,z),cs=Math.cos(ang),sn=Math.sin(ang);for(let i=s;i<B.count;i++){const a=B.p[i*3],b=B.p[i*3+2],g=B.n[i*3],h=B.n[i*3+2];B.p[i*3]=o[0]+a*cs-b*sn;B.p[i*3+1]+=o[1];B.p[i*3+2]=o[2]+a*sn+b*cs;B.n[i*3]=g*cs-h*sn;B.n[i*3+2]=g*sn+h*cs}}};
 d.f(t,color(k,c),n,hh)}}
