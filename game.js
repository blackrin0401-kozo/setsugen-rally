import * as S from './shaders.js';
import {makeShow} from './show.js';
import {makePro} from './pro.js';
import {SPEC,wheelFor,realStep,realPro,surfOf,advice,hold,downK,figures} from './real.js';import {RT} from './realtimes.js';import {AT} from './slowtimes.js';
import {LEVELS,plan,collide,lateral} from './race.js';
import {makeNet,cleanName,now} from './net.js';
import {buildNord,buildLeafTree} from './nord.js';
import {buildSuzuka} from './suzuka.js';
import {buildUsui,buildKamuy} from './rally.js';
import {CARS,lockK,tireR,buildWorld,buildCar,repaint,hasFine,buildFine,PAINTS,buildTree,buildProps,clamp,mix,ss,rng,HW} from './world.js';
import {hasRec,ready,need,recVoice,rolling,skid,slide,CREDIT} from './sound.js';
const $=id=>document.getElementById(id),fail=e=>{console.error(e);$('carN').textContent='起動できません';$('carU').textContent=$('lead').textContent='ゲームを起動できませんでした。WebGL2に対応したブラウザで開き直してください。('+(e.message||e)+')'};
let T;
try{T=await import('./three.module.min.js');await new Promise(r=>setTimeout(r,30));start()}catch(e){fail(e)}

function start(){
const FX=[['プロシージャルノイズ','雪の濃淡、轍の汚れ、氷の模様をノイズの計算だけで描く'],['ノーマルマップ','風紋や雪の粒の凹凸が、低い朝日で浮かび上がる'],['ラフネス','氷は鋭く、雪は鈍く光る。結晶のきらめきも加わる'],['アンビエントオクルージョン','車の下や木の根元など、光の届きにくい隙間が沈む'],['HDRI','朝焼けの空全体が光源になり、影は青く、車体に空が映る'],['ソフトシャドウ','影が根元でくっきり、遠くほどぼける'],['プラナーリフレクション','凍った湖が、空と車と木々を鏡のように映す'],['サブサーフェイス','光が雪の中に染み込み、逆光の雪の縁が透ける'],['パーティクル','降る雪と、タイヤが巻き上げる雪煙'],['ボリューメトリックライト','木々の間の光の筋と、ヘッドライトの光の束'],['モーションブラー','速度に応じて景色が流れる'],['カラーグレーディング','影は青へ、光は橙へ。にじみと周辺減光で映画の色に']];
// picture quality. px: pixel budget, k: terrain grid, mirror: draw the reflection every n frames, thin: beyond this distance keep every second tree
const QL=[
 {name:'軽い',px:.40e6,dpr:1.25,BLK:4,PCF:5,AOS:5,VS:7,MBS:5,SM:1024,ms:0,av:3,refl:4,mirror:2,R1:60,R2:260,R2s:420,thin:95,seg:16,hi:0,cheap:1,fall:1100,puff:.45,min:.5},
 {name:'標準',px:.62e6,dpr:1.4,BLK:5,PCF:7,AOS:7,VS:10,MBS:7,SM:1536,ms:2,av:2,refl:3,mirror:2,R1:62,R2:310,R2s:600,thin:150,seg:16,hi:0,cheap:1,fall:2200,puff:.6,min:.5},
 {name:'きれい',px:3.2e6,dpr:1.5,BLK:12,PCF:20,AOS:14,VS:26,MBS:14,SM:2048,ms:4,av:2,refl:2,mirror:1,R1:88,R2:430,R2s:720,thin:1e9,seg:32,hi:1,cheap:0,fall:4200,puff:1,min:.42},
 {name:'CG',cg:1,px:2.4e6,dpr:2,BLK:14,PCF:22,AOS:16,VS:26,MBS:16,SM:3072,ms:4,av:2,refl:2,mirror:1,R1:88,R2:430,R2s:720,thin:1e9,seg:32,hi:1,cheap:0,fall:4200,puff:1,min:.5}];
const touch=matchMedia('(pointer:coarse)').matches;
// CG on a phone: the same picture from fewer samples, trees and pixels
if(touch)Object.assign(QL[3],{px:1.15e6,BLK:7,PCF:10,AOS:9,VS:13,MBS:9,SM:2048,ms:2,refl:3,mirror:2,R1:66,R2:300,R2s:480,thin:140,seg:16,fall:2600,lean:1});
let qi=touch?0:2;try{const v=localStorage.getItem('setsugen-quality');if(v!==null&&QL[+v])qi=+v;if(qi===3&&localStorage.getItem('setsugen-cg'))qi=touch?1:2}catch{} // the last start in CG never got going: step back
let cgT=0;const cgTry=v=>{try{v?localStorage.setItem('setsugen-cg','1'):localStorage.removeItem('setsugen-cg')}catch{}};cgTry(qi===3);document.addEventListener('visibilitychange',()=>{if(document.hidden)cgTry(0)});
let G=QL[qi];const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3=T.Vector3,sunDir=new V3(.62,.215,.74).normalize();
const renderer=new T.WebGLRenderer({canvas:$('gl'),antialias:false,powerPreference:'high-performance'});
const gl=renderer.getContext();if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('float buffer');
renderer.autoClear=false;renderer.outputColorSpace=T.LinearSRGBColorSpace;renderer.toneMapping=T.NoToneMapping;renderer.setPixelRatio(1);
const HF=T.HalfFloatType,rt=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:HF,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});

// ---------- world ----------
// phys: road grip, off-road grip, off-road drag, power, launch, air drag, steering lock at speed (value, m/s), rail
const GSI='地図・標高・航空写真: <a href="https://maps.gsi.go.jp/development/ichiran.html">国土地理院</a>(地理院タイルを加工して作成)。';
const COURSES=[
 {id:'snow',name:'雪原',title:'雪原ラリー',km:'2.8 km',build:()=>buildWorld(T),th:0,sun:[.62,.215,.74],col:[3.35,2.10,1.30],exp:1,fog:1,sw:[.10,.20,.38],se:[1,.80,.55],sa:[.035,.10,.20],ph:{mu:1.35,off:.95,dd:1,p:1,a:1,dg:.0021,sm:.17,sv:42,am:6.4,gs:1},lead:'ゲートをくぐるたびに、描画の効果が1つずつ増えていきます。1周で12個、素の3Dが朝日の雪原に変わります。'},
 {id:'nord',name:'黒もみの森',title:'黒もみの森',km:'20.8 km',build:()=>buildNord(T),th:1,sun:[-.52,.36,.62],col:[4.3,3.45,2.45],exp:1.45,fog:.46,sw:[.20,.26,.06],se:[1,.92,.9],sa:[.03,.05,.006],ph:{mu:1.68,off:1.0,dd:.45,p:1.72,a:1.12,dg:.00125,sm:.105,sv:62,am:9.5,gs:1.5},tp:12030,laps:1,pk:['proN','proNT','proD','proDT'],sv:'-nord',intro:'森と丘をぬける、1周20.8 kmの長いコース。',credit:'コース形状・道幅・森: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>(ODbL)、標高: EU-DEM(EUのCopernicusデータ)。サーキット公式とは無関係です。'},
 {id:'suz',name:'鈴鹿サーキット',title:'鈴鹿サーキット',km:'5.8 km',build:()=>buildSuzuka(T),th:1,sun:[-.30,.60,.55],col:[4.5,3.9,3.1],exp:1.35,fog:.34,sw:[.20,.26,.06],se:[1,.95,.9],sa:[.03,.05,.006],tp:2425,laps:2,pk:['proS','proST','proZ','proZT'],sv:'-suz',intro:'実際の地図と標高から作った、立体交差のある鈴鹿。',credit:'地図データ: <a href="https://github.com/TUMFTM/racetrack-database">TUMFTM</a>(LGPL-3.0)、<a href="https://github.com/bacinger/f1-circuits">f1-circuits</a>(MIT)、© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>(ODbL)、Overture Maps、SRTM(NASA)。サーキット公式とは無関係です。'},
 {id:'usui',name:'MONTRE 碓氷峠',title:'旧碓氷峠',km:'9.1 km',build:()=>buildUsui(T),th:1,aut:1,hub:1,sun:[-.42,.52,.58],col:[4.5,3.7,2.7],exp:1.42,fog:.42,sw:[.24,.17,.06],se:[1,.92,.88],sa:[.045,.040,.008],tp:7690,laps:1,pk:['proU','proUT','proV','proVT'],sv:'-usui',intro:'群馬のラリーで使う旧国道。めがね橋の前を通る、峠の下り一本勝負。',credit:GSI+'ゴール位置は公表距離からの推定、紅葉は演出です。大会公式とは無関係です。'},
 {id:'kamuy',name:'ARK カムイ林道',title:'カムイの林道',km:'3.6 km',build:()=>buildKamuy(T),th:1,gr:1,hub:1,sun:[.50,.50,.60],col:[4.4,3.75,2.85],exp:1.42,fog:.42,sw:[.20,.26,.06],se:[1,.94,.9],sa:[.03,.05,.006],tp:2330,laps:1,pk:['proK','proKT','proL','proLT'],sv:'-kamuy',intro:'北海道・蘭越町の砂利道。滑らせて曲がる、本物のグラベル。',credit:GSI+'スタートとゴールの位置は公表距離からの推定です。大会公式とは無関係です。'}];
let dry=false;try{dry=localStorage.getItem('setsugen-dry')==='1'}catch{}const isDry=()=>dry&&CO.th?1:0;
COURSES[2].ph=COURSES[3].ph=COURSES[1].ph;COURSES[4].ph={mu:1.30,off:.98,dd:.45,p:1.40,a:1.05,dg:.0016,sm:.15,sv:48,am:6.5,gs:1.2};for(const o of COURSES)if(o.th){o.wet=o.ph;o.dryPh=o.gr?{...o.ph,mu:1.36,am:6.9}:{...o.ph,mu:1.84,off:1.1,am:10.6}}
const tar=()=>CO.th&&!CO.gr; // asphalt, not snow or gravel
// two ways of driving: arcade, and real (real.js), which takes the published figures of the real cars
let real=false,help=true;try{real=localStorage.getItem('setsugen-mode')==='real';help=localStorage.getItem('setsugen-help')!=='0'}catch{}
const rR=()=>surfOf(CO,dry),rT=k=>{const a=RT[CO.id][k.id];return a[dry?1:0]||a[0]},nameOf=k=>real?SPEC[k.id].name:k.name,nickOf=k=>real&&SPEC[k.id].nick||k.nick||nameOf(k),massOf=k=>real?SPEC[k.id].m/1300:k.ph.m||1;
// model lap settings and time of car k on the present course
const proV=k=>real?rT(k):CO.th?k[CO.pk[dry?2:0]]:k.pro,proF=k=>CO.th?k[CO.pk[dry?3:1]]:k.proT,
 // arcade mode on the narrow rally roads: top speed in m/s of the Evo (150 km/h); the other cars follow from how much quicker or slower they are than it. The circuits are not touched
 EVO=CARS.find(k=>k.id==='evo'),CALM={snow:42,usui:42,kamuy:42},topV=k=>!real&&CALM[CO.id]?CALM[CO.id]*(proF(EVO)/proF(k))**.6:0,proS=k=>{if(real)return rT(k)[2];const t=CALM[CO.id]&&AT[CO.id]?.[k.id];return t?t[dry?1:0]||t[0]:proF(k)};
const mkPro=(k,q,safe)=>real?realPro(w,k,rR(),...rT(k)):makePro(w,k,q,safe,topV(k)||99);
let CO=COURSES[0],w=CO.w=CO.build(),GATES=[];const mkGates=()=>(w.run=w.goal||w.L,Array.from({length:12},(_,k)=>w.at(w.start+Math.round(w.run*(k+1)/13))));GATES=mkGates();const rel=i=>w.at(i-w.start);
const mapT=new T.DataTexture(w.map,1024,1024,T.RGBAFormat,T.FloatType);mapT.needsUpdate=true;
const mapF=new T.DataTexture(w.F,1024,1024,T.RGBAFormat,HF);mapF.minFilter=mapF.magFilter=T.LinearFilter;mapF.wrapS=mapF.wrapT=T.RepeatWrapping;mapF.needsUpdate=true;

// ---------- fullscreen helper + baked textures ----------
const fsS=new T.Scene,fsC=new T.OrthographicCamera(-1,1,1,-1,0,1),fsG=new T.BufferGeometry;fsG.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
const fsM=new T.Mesh(fsG);fsM.frustumCulled=false;fsS.add(fsM);
const pass=(m,t)=>{fsM.material=m;renderer.setRenderTarget(t);renderer.render(fsS,fsC)};
const fm=(fs,u,d={})=>new T.ShaderMaterial({vertexShader:S.FS_V,fragmentShader:fs,uniforms:u,defines:d,depthTest:false,depthWrite:false,blending:T.NoBlending});
const tile=(fs,s)=>{const t=new T.WebGLRenderTarget(s,s,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,wrapS:T.RepeatWrapping,wrapT:T.RepeatWrapping,anisotropy:G.hi?8:4});pass(fm(fs,{}),t);t.texture.rt=t;return t.texture};
const nzT=tile(S.BAKE_NOISE,1024),nrT=tile(S.BAKE_NORMAL,1024);

const A=new Array(12).fill(1),U={uF:{value:A},uSunDir:{value:sunDir},uSunCol:{value:new V3(3.35,2.10,1.30)},uTh:{value:0},uSk:{value:0},uNight:{value:0},uGhost:{value:0},uFx:{value:0},uDry:{value:0},uTrack:{value:0},uDust:{value:0},uGr:{value:0},uAut:{value:0},uExp:{value:1},uBl:{value:1},uFog:{value:1},uSw:{value:new V3(.10,.20,.38)},uSe:{value:new V3(1,.8,.55)},uSa:{value:new V3(.035,.10,.20)},uTer:{value:new V3(5,22,1)},uPlane:{value:new T.Vector4(0,1,0,0)},uTime:{value:0},uNz:{value:nzT},uNrm:{value:nrT},uEnv:{value:null},uSkyC:{value:null},uIrr:{value:null},uCube:{value:null},uGc:{value:new T.Vector2},
 uShD:{value:null},uShC:{value:null},uReflT:{value:null},uShM:{value:new T.Matrix4},uReflM:{value:new T.Matrix4},uCarInv:{value:new T.Matrix4},uHLp:{value:new V3},uHLd:{value:new V3},uHL:{value:1},uReflP:{value:new T.Vector4(0,1,0,0)},uPass:{value:0},
 uMap:{value:mapT},uMapF:{value:mapF},uTrk:{value:null},uTrkC:{value:new T.Vector4(0,0,24,0)},uLod:{value:new V3},uBrake:{value:0},uLiv:{value:0},uBP:{value:-.42},uAtlas:{value:null},uDec:{value:null},uCamV:{value:new V3},uAsp:{value:1}};
// HDR environment: the sky rendered to a float cube map, plus its diffuse convolution
// phones: the sky is painted once, at screen sharpness, and then only looked up; it changes with the course and the time of day
let skyRT=null;let cgOn=false;const cgD=()=>cgOn&&G.cg?{CG:1}:{};function bakeSky(){const sz=G.cg&&!G.lean?1024:768;if(skyRT&&skyRT.width!==sz){skyRT.dispose();skyRT=null}if(!G.cheap&&!G.cg){skyRT?.dispose();skyRT=null;U.uSkyC.value=null;return}skyRT=skyRT||new T.WebGLCubeRenderTarget(sz,{type:HF,generateMipmaps:false,minFilter:T.LinearFilter,depthBuffer:false});
 const sc=new T.Scene,m=new T.Mesh(new T.SphereGeometry(10,32,16),new T.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:S.DEFS+S.SKY_FN+'varying vec3 vP;void main(){gl_FragColor=vec4(hdrSky(normalize(vP),1.),1.);}',defines:cgD(),uniforms:U,side:T.DoubleSide,depthTest:false}));sc.add(m);U.uSkyC.value=null;const a=renderer.autoClear;renderer.autoClear=true;new T.CubeCamera(.1,50,skyRT).update(renderer,sc);renderer.autoClear=a;U.uSkyC.value=skyRT.texture;m.geometry.dispose();m.material.dispose()}
function makeEnv(){const mk=(fs,u,s,m)=>{const c=new T.WebGLCubeRenderTarget(s,{type:HF,generateMipmaps:m,minFilter:m?T.LinearMipmapLinearFilter:T.LinearFilter}),sc=new T.Scene,b=new T.Mesh(new T.SphereGeometry(10,32,16),new T.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:fs,uniforms:u,defines:cgD(),side:T.DoubleSide,depthTest:false}));sc.add(b);const cc=new T.CubeCamera(.1,50,c);renderer.autoClear=true;cc.update(renderer,sc);renderer.autoClear=false;return c.texture};
 U.uEnv.value=mk(S.DEFS+S.SKY_FN+'varying vec3 vP;void main(){gl_FragColor=vec4(hdrSky(normalize(vP),0.),1.);}',U,256,true);
 U.uIrr.value=mk(S.IRR,{uEnvSrc:{value:U.uEnv.value}},16,false);CO.env=[U.uEnv.value,U.uIrr.value]}makeEnv();bakeSky();

// ---------- signs ----------
const at=document.createElement('canvas');at.width=1024;at.height=1024;const atT=new T.CanvasTexture(at);atT.anisotropy=8;atT.generateMipmaps=true;atT.minFilter=T.LinearMipmapLinearFilter;U.uAtlas.value=atT;
function drawAtlas(){const c=at.getContext('2d'),F='"Dela Gothic One","Hiragino Sans","Noto Sans CJK JP",sans-serif';c.clearRect(0,0,1024,1024);c.textAlign='center';c.textBaseline='middle';
 const row=(k,bg,fg,t)=>{c.fillStyle=bg;c.fillRect(0,k*64,1024,64);c.fillStyle=fg;c.font=`44px ${F}`;c.fillText(t,512,k*64+34,980)};
 row(0,'#c8140e','#fff','スタート / ゴール　'+CO.title);FX.forEach((f,k)=>row(k+1,'#0d2036','#fff',`${k+1}　${f[0]}`));
 const y=13*64;c.fillStyle='#fff';c.fillRect(4,y+4,248,120);c.fillStyle='#0d1016';c.font=`100px ${F}`;c.fillText('12',128,y+68);
 c.fillStyle='#f4f4ef';c.fillRect(256,y,256,128);c.fillStyle='#0b4a2c';c.font=`70px "Barlow Condensed",${F}`;c.fillText('雪 12-30',384,y+68,236);
 for(const[x,s]of[[512,1],[768,-1]]){c.fillStyle='#e02014';c.fillRect(x,y,256,128);c.strokeStyle='#fff';c.lineWidth=26;for(const o of[-58,0,58]){c.beginPath();c.moveTo(x+128+o-s*22,y+18);c.lineTo(x+128+o+s*22,y+64);c.lineTo(x+128+o-s*22,y+110);c.stroke()}}
 c.fillStyle='#f3f4f5';c.fillRect(256,y+128,768,64);c.fillStyle='#c8140e';c.font=`46px ${F}`;c.fillText('SETSUGEN RALLY',640,y+162,740);
 // boot script: wide square letters, 5 x 5 grid, then a slanted VII
 c.strokeStyle=c.fillStyle='#15171b';c.lineWidth=5.5;c.lineJoin='miter';const pl=(x,p)=>{c.beginPath();p.forEach(([a,b],i)=>c[i?'lineTo':'moveTo'](x+a*15,15*64+20+b*24));c.stroke()},O=[[0,0],[1,0],[1,1],[0,1],[0,-.13]];
 [[[[1,0],[0,0],[0,1],[1,1]],[[0,.5],[.9,.5]]],[[[0,-.1],[.5,1],[1,-.1]]],[O],[[[0,-.13],[0,1],[1,1]]],[[[0,-.13],[0,1],[1,1],[1,-.13]]],[[[-.1,0],[1.1,0]],[[.5,0],[.5,1.13]]],[[[.5,-.13],[.5,1.13]]],[O],[[[0,1.13],[0,0],[1,1],[1,-.13]]]].forEach((l,i)=>l.forEach(p=>pl([5,27,49,71,93,115,130,145,167][i],p)));
 for(const p of[[196,202,215,211],[222,232,221,211],[237,247,236,226]]){c.beginPath();p.forEach((x,i)=>c[i?'lineTo':'moveTo'](x,15*64+(i<2?14:50)));c.fill()}
 atT.needsUpdate=true}
drawAtlas();document.fonts?.load('40px "Dela Gothic One"','雪原ラリースタート').then(drawAtlas).catch(()=>{});

// ---------- meshes; each caster also carries a depth-only material ----------
const scene=new T.Scene,mkView=()=>({cam:new T.PerspectiveCamera(58,1,.25,3200),a:0,P:new V3,Lk:new V3,v:new V3,last:new V3,i:0,shake:0,prev:false,clr:1,vp0:new T.Matrix4,rm:new T.Matrix4,rp:new T.Vector4(0,1,0,0),rn:0,refl:null,car:null}),VW=[mkView(),mkView()];let V=VW[0],cam=V.cam,split=false;const LIT=S.DEFS+S.SKY_FN+S.LIGHT,Q={BLK:G.BLK,PCF:G.PCF,SB:(2048/G.SM).toFixed(2),...(G.cg?{CG:1}:{})},litM=[],SEG={SEG:G.seg+'.'};
const casters=[],mirrorOff=[];
const lit=(vs,fs,o={},d={},u={})=>{const m=new T.ShaderMaterial({vertexShader:S.DEFS+vs,fragmentShader:LIT+fs,uniforms:{...U,uSat:{value:0},...u},defines:{...Q,...SEG,...(fs===S.OBJ_F&&G.cheap?{SOFT4:1}:{}),...(fs===S.OBJ_F&&G.cg&&u.uCar?.value>0?{CUBE:1}:{}),...((vs===S.TERRAIN_V||fs===S.SKY_F)&&G.cheap||fs===S.SKY_F&&G.cg?{LITE:1}:{}),...d},...o});litM.push(m);return m};
const dep=(vs,fs=S.DEPTH_F,o={})=>new T.ShaderMaterial({vertexShader:S.DEFS+vs,fragmentShader:fs,uniforms:U,defines:{DEPTH:1,...SEG},side:T.DoubleSide,...o});
const add=(m,d,p=scene)=>{m.frustumCulled=false;p.add(m);if(d)casters.push([m,m.material,d]);return m};
const sky=add(new T.Mesh(new T.SphereGeometry(2600,40,20),lit('varying vec3 vP;void main(){vP=position+cameraPosition;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}',S.SKY_F,{side:T.BackSide,depthWrite:false})));sky.renderOrder=5;
// terrain: quadtree of one 32x32 patch, morphing between levels
const patch=n=>{const g=new T.PlaneGeometry(1,1,n,n);g.rotateX(-Math.PI/2);g.translate(.5,0,.5);const q=g.attributes.position;for(let i=0;i<q.count;i++)q.setXYZ(i,Math.round(q.getX(i)*n)/n,0,Math.round(q.getZ(i)*n)/n);return g},pgs={},pg=pgs[G.seg]=patch(G.seg);
const nodeGeo=n=>{const g=new T.InstancedBufferGeometry;g.index=pg.index;g.setAttribute('position',pg.attributes.position);const a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iNode',a);g.instanceCount=0;return g};
const tg=nodeGeo(420),tgS=nodeGeo(160),terr=add(new T.Mesh(tg,lit(S.TERRAIN_V,S.TERRAIN_F,{},{MIRROR:1}))),terrS=new T.Mesh(tgS,dep(S.TERRAIN_V));terrS.frustumCulled=false;terrS.visible=false;scene.add(terrS);
const matS=terr.material;let matG=null;
const props=add(new T.Mesh(buildProps(T,w,GATES),lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{},{uCar:{value:0}})),dep(S.OBJ_V));
const treeGeo=(l,s,n)=>{const g=buildTree(T,l,s),a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iT',a);g.instanceCount=0;return g};
const swap=(g,n)=>{for(const k of['position','normal','aT','uv'])if(n.attributes[k])g.setAttribute(k,n.attributes[k]);g.setIndex(n.index);return g};
const tHi=treeGeo(G.lean?11:G.cg?14:G.hi?10:7,G.lean?16:G.cg?24:G.hi?20:11,700),tLo=treeGeo(G.hi?5:4,G.hi?8:6,5200),treeM=lit(S.TREE_V,S.TREE_F,{side:T.DoubleSide},G.cheap?{CHEAP:1}:{});
const treeD=dep(S.TREE_V,S.DEPTH_TREE_F);const tHiM=add(new T.Mesh(tHi,treeM),treeD);const farT=add(new T.Mesh(tLo,treeM));
const leafGeo=(c,d,n)=>{const g=buildLeafTree(T,c,d),a=new T.InstancedBufferAttribute(new Float32Array(n*4),4);a.setUsage(T.DynamicDrawUsage);g.setAttribute('iT',a);g.instanceCount=0;return g},lHi=leafGeo(G.hi?95:46,G.hi?1.15:1.45,700),lLo=leafGeo(G.hi?20:9,G.hi?1.9:2.5,4200);
const lHiM=add(new T.Mesh(lHi,treeM),treeD);const farL=add(new T.Mesh(lLo,treeM)),hills=add(new T.Mesh(new T.BufferGeometry,lit(S.FAR_V,S.FAR_F,{},G.cheap?{CHEAP:1}:{})));hills.visible=false;
for(const[m,o]of[[props,-1],[terr,0],[hills,3],[farT,2],[farL,2]])m.renderOrder=o;for(const k of casters)if(k[1]===treeM)k[0].renderOrder=-.5;
const chunkG=new T.Group,chunks=new Map();scene.add(chunkG);
let K=CARS[0];const cgs={},carGeo=(k,col=0)=>{const q=cgs[k.id]||(cgs[k.id]=buildCar(T,k));if(!col)return q;const h=k.id+'/'+col;return cgs[h]||(cgs[h]=repaint(T,k,q,col))},cg=carGeo(K),chassis=new T.Group;let car=new T.Group;VW[0].car=car;car.add(chassis);scene.add(car);const carD=dep(S.OBJ_V);
const bodyM=add(new T.Mesh(cg.body,lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{},{uCar:{value:1}})),carD,chassis);bodyM.renderOrder=-2;
const whM=lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{},{uCar:{value:2}}),wheels=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>{const g=new T.Group,h=new T.Group;g.position.set(s*.80,.335,f*1.28);h.rotation.y=s<0?Math.PI:0;g.add(h);car.add(g);const m=add(new T.Mesh(cg.wheel,whM),carD,h);m.renderOrder=-2;return{g,m,s,f,x:s*.80,z:f*1.28}});
const artOf=q=>{if(q.src)q=q.src;if(q.art&&!q.dec){const t=q.dec=new T.CanvasTexture(q.art());t.anisotropy=8;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter}return q.dec||null};
let wr=.32,paint={};try{paint=JSON.parse(localStorage.getItem('setsugen-paint'))||{}}catch{}const colOf=k=>PAINTS[k.id]&&paint[k.id]<=PAINTS[k.id].length?paint[k.id]|0:0;
// the finer car (a trial, one model): its own geometry and paint for the car you drive, and a showroom on the title
let fine=true,fineCut=false;try{fine=localStorage.getItem('setsugen-fine')!=='0'}catch{}
const fgs={},fineGeo=(k,hd,col)=>{const id=k.id+hd;const q=fgs[id]||(fgs[id]=buildFine(T,k,hd,carGeo(k)));if(!col)return q;const h=id+'/'+col;if(!fgs[h]){for(const o in fgs)if(o.startsWith(id+'/')){fgs[o].body.dispose();delete fgs[o]}fgs[h]=repaint(T,k,q,col)}return fgs[h]},fineRun=k=>fine&&!fineCut&&!split&&hasFine(k),ownGeo=(k,col)=>fineRun(k)?{...carGeo(k,col),body:fineGeo(k,1,col).body,wheel:fineGeo(k,1,0).wheel}:carGeo(k,col);
// the glow round bright spots: weaker with the glossy car, and the first thing to go when a phone cannot keep up
let blCut=false;const bloom=()=>U.uBl.value=blCut?0:glossy?.55:1;
let glossy=false;function gloss(v){if(glossy===v)return;glossy=v;for(const m of[bodyM.material,whM]){if(v)m.defines.GLOSS=1;else delete m.defines.GLOSS;m.needsUpdate=true}bloom()}
function useCar(k){K=k;wr=tireR(k)-.007;gloss(fineRun(k));const q=ownGeo(k,colOf(k)),d=artOf(carGeo(k,colOf(k)));ownLo=false;bodyM.geometry=q.body;if(d)U.uDec.value=d;U.uLiv.value=k.liv;U.uBP.value=k.bp;bodyM.material.uniforms.uSat.value=whM.uniforms.uSat.value=k.satin?1:0;for(const o of wheels){o.x=o.s*k.wx;o.z=o.f*k.wz;o.m.geometry=q.wheel;o.m.scale.x=o.f<0?k.rw||1:1;o.g.position.set(o.x,wr,o.z);o.l=o.e=null}}
// a rival's car: same meshes, its own paint and brake lamps; built once per model and kept
const rvs={};function rivalCar(k,slot='',col=0){const key=k.id+slot;if(rvs[key]){rvs[key].q=carGeo(k,col);const v=rvs[key];v.u.uDec.value=artOf(v.q);v.b.geometry=v.q.body;for(const q of v.ws)q.m.geometry=v.q.wheel;v.lo=false;return v}const q=carGeo(k,col),g=new T.Group,ch=new T.Group,br={value:0},u={uSat:{value:k.satin?1:0},uLiv:{value:k.liv},uBP:{value:k.bp},uBrake:br,uDec:{value:artOf(q)}};g.add(ch);scene.add(g);
 const b=add(new T.Mesh(q.body,lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{},{uCar:{value:1},...u})),carD,ch),wm=lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{},{uCar:{value:2},...u}),R=tireR(k)-.007;b.renderOrder=-2;
 const ws=[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>{const a=new T.Group,h=new T.Group;a.position.set(s*k.wx,R,f*k.wz);h.rotation.y=s<0?Math.PI:0;a.add(h);g.add(a);const m=add(new T.Mesh(q.wheel,wm),carD,h);m.renderOrder=-2;m.scale.x=f<0?k.rw||1:1;return{g:a,m,s,f,x:s*k.wx,z:f*k.wz}});return rvs[key]={g,ch,br,ws,wr:R,b,q,u}}
// blue flame out of the exhausts while boosting, and a short pop on a gear change; seen by the main camera only (layer 1)
const PIPE={s12:[-.42,.315,1],evo:[-.50,.292,1],yaris:[-.515,.375,1,-1.99],imp:[-.45,.27,1],m5:[.5,.27,2],gtr:[.52,.28,2],fd:[-.45,.27,1],supra:[-.50,.27,1],gt3:[.09,.30,2],f40:[.10,.225,2],f1:[0,.47,1,-2.38]},flG=new T.BufferGeometry;{const p=[],u=[];for(const a of[0,1,2]){const x=Math.cos(a*1.047)*.11,y=Math.sin(a*1.047)*.11,q=[[x,y,0,0,0],[-x,-y,0,1,0],[-x,-y,-1,1,1],[x,y,-1,0,1]];for(const i of[0,1,2,0,2,3]){p.push(q[i][0],q[i][1],q[i][2]);u.push(q[i][3],q[i][4])}}flG.setAttribute('position',new T.Float32BufferAttribute(p,3));flG.setAttribute('uv',new T.Float32BufferAttribute(u,2))}
const flM=new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 v;uniform float uTime;void main(){float x=abs(v.x-.5)*2.,w=mix(.75,.05,v.y),a=smoothstep(w,w*.2,x)*pow(1.-v.y,1.3)*(.8+.2*sin(uTime*190.+v.y*30.));gl_FragColor=vec4((mix(vec3(.25,.9,3.),vec3(3.,3.4,4.),smoothstep(w*.6,0.,x)*(1.-v.y))+vec3(1.6,.35,.05)*v.y)*a*1.6,1.);}'});
// k is the car, id its model, v the strength (0 hides it)
function flame(g,ch,id,v){let f=g.userData.fl;if(v<.04){if(f)f.visible=false;return}if(!f||g.userData.id!==id){if(f)ch.remove(f);f=new T.Group;const[x,y,n,z=-2.12]=PIPE[id];for(let i=0;i<n;i++){const m=new T.Mesh(flG,flM);m.position.set(i?-x:x,y,z);m.layers.set(1);m.renderOrder=10;f.add(m)}g.userData.fl=f;g.userData.id=id;ch.add(f)}f.visible=true;for(const m of f.children)m.scale.set(.7+v*.5,.7+v*.5,.35+v*(.75+Math.random()*.35))}
// your best lap, driven again beside you as a see-through car
let gh=null,rec=[],ghN=0;const ghK=()=>'setsugen-ghost'+bKey().slice(13),ghM=lit(S.OBJ_V,S.OBJ_F,{side:T.DoubleSide},{GHOST:1},{uCar:{value:1},uLiv:{value:5},uBP:{value:-.36},uBrake:{value:0},uDec:{value:null}});let ghMesh=null;
function ghLoad(){gh=null;if(ghMesh)ghMesh.visible=false;rec=[];try{const t=localStorage.getItem(ghK());if(t){const a=t.split(',').map(Number),o=[0,0,0];gh=[];for(let i=0;i+2<a.length;i+=3){for(let j=0;j<3;j++)o[j]+=a[i+j];gh.push(o[0]/20,o[1]/20,o[2]/100)}}}catch{}}
function ghSave(){let o=[0,0,0],L=[];for(let i=0;i<rec.length;i+=3){const v=[Math.round(rec[i]*20),Math.round(rec[i+1]*20),Math.round(rec[i+2]*100)];L.push(v[0]-o[0],v[1]-o[1],v[2]-o[2]);o=v}try{localStorage.setItem(ghK(),L.join(','))}catch{}}
function ghost(){if(race||demo||grow||mode!=='run'){if(ghMesh)ghMesh.visible=false;return}if(tm*10>=rec.length/3)rec.push(c.x,c.z,c.yaw);if(!gh)return;const f=tm*10,i=Math.floor(f)*3,t=f%1;if(i+5>=gh.length){if(ghMesh)ghMesh.visible=false;return}
 if(!ghMesh){ghMesh=new T.Mesh(carGeo(K,0).low,ghM);ghMesh.layers.set(1);ghMesh.frustumCulled=false;ghMesh.renderOrder=-1;scene.add(ghMesh)}ghMesh.geometry=carGeo(K,0).low;const x=mix(gh[i],gh[i+3],t),z=mix(gh[i+1],gh[i+4],t),d=Math.hypot(x-c.x,z-c.z);ghMesh.visible=d>3&&d<350;if(!ghMesh.visible)return;w.hint=c.idx;let h=w.height(x,z);let e=gh[i+5]-gh[i+2];e=Math.atan2(Math.sin(e),Math.cos(e));
 // on the long courses heights are looked up near a known road point, so follow the ghost along the road
 if(w.rail){let b=c.idx,m=1e9;for(let k=-120;k<=120;k++){const j=w.at(c.idx+k),q=(w.rx[j]-x)**2+(w.rz[j]-z)**2;if(q<m){m=q;b=j}}w.hint=b;h=w.height(x,z);w.hint=c.idx;const a=w.at(b-3),n=w.at(b+3);ghMesh.rotation.set(-Math.atan2(w.rh[n]-w.rh[a],6),gh[i+2]+e*t,0,'YXZ')}else ghMesh.rotation.set(0,gh[i+2]+e*t,0,'YXZ');ghMesh.position.set(x,h+.02,z)}
// particles
const quad=n=>{const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.instanceCount=n;return g};
const blend={transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
const NF=4200,fg=quad(NF),fr=rng(5);fg.setAttribute('iS',new T.InstancedBufferAttribute(Float32Array.from({length:NF*3},fr),3));
const fall=add(new T.Mesh(fg,lit(S.FALL_V,S.FALL_F,blend)));fall.renderOrder=12;fg.instanceCount=G.fall;
const NP=900,puG=quad(NP),pP=new T.InstancedBufferAttribute(new Float32Array(NP*4),4),pQ=new T.InstancedBufferAttribute(new Float32Array(NP*4),4);pP.setUsage(T.DynamicDrawUsage);pQ.setUsage(T.DynamicDrawUsage);puG.setAttribute('iP',pP);puG.setAttribute('iQ',pQ);
const puffs=add(new T.Mesh(puG,new T.ShaderMaterial({vertexShader:S.DEFS+S.PUFF_V,fragmentShader:S.DEFS+S.PUFF_F,uniforms:U,...blend})));puffs.renderOrder=11;
const pool=Array.from({length:NP},()=>({t:1,l:1,x:0,y:-99,z:0,vx:0,vy:0,vz:0,s:0,g:0,a:0,r:Math.random(),k:0}));let pi=0,thin=1; // thin: a long drift must not hide the car in its own smoke
function puff(x,y,z,vx,vy,vz,s,g,a,l,k){const p=pool[pi=(pi+1)%NP];p.t=0;p.l=l;p.x=x;p.y=y;p.z=z;p.vx=vx;p.vy=vy;p.vz=vz;p.s=s;p.g=g;p.a=a;p.y0=y-.1;p.k=k;p.r=Math.random()}
// CG only: grass blades near the camera, and the surroundings of the car as a small cube picture for its paint and glass
let grassM=null,cubeC=null,cubeF=0;
function grass(){if(!G.cg||!CO.th){if(grassM)grassM.visible=false;return}if(!grassM){const g=new T.InstancedBufferGeometry,p=[],ix=[],n=touch?9000:20000,a=new Float32Array(n*4);for(let b=0;b<7;b++){const o=p.length/3,r=b/7+.03*(b%3);p.push(-1,0,r,1,0,r,-1,.5,r,1,.5,r,0,1,r);ix.push(o,o+1,o+2,o+2,o+1,o+3,o+2,o+3,o+4)}for(let i=0;i<n*4;i++)a[i]=Math.random();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('iG',new T.InstancedBufferAttribute(a,4));g.setIndex(ix);g.instanceCount=n;grassM=add(new T.Mesh(g,lit(S.GRASS_V,S.GRASS_F,{side:T.DoubleSide})));grassM.renderOrder=-.5}
 grassM.visible=true;const e=cam.matrixWorld.elements,q=Math.hypot(e[8],e[10])||1;U.uGc.value.set(cam.position.x-e[8]/q*23,cam.position.z-e[10]/q*23)}
function around(){if(!G.cg||split||glossy||A[4]<.5){U.uCube.value=U.uEnv.value;return}
 if(!cubeC){const t=new T.WebGLCubeRenderTarget(touch?128:256,{type:HF,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});cubeC=new T.CubeCamera(.4,2700,t);cubeC.coordinateSystem=renderer.coordinateSystem;cubeC.updateCoordinateSystem();cubeC.n=0}
 const pl=U.uPlane.value.clone(),tg0=terr.geometry,vis=[car,fall,puffs,grassM].filter(m=>m?.visible);vis.forEach(m=>m.visible=false);U.uPlane.value.set(0,1,0,-1e5);U.uPass.value=1;U.uCube.value=U.uEnv.value;terr.geometry=tgS;simple(1);cubeC.position.set(c.x,car.position.y+.8,c.z);cubeC.updateMatrixWorld(true);renderer.setClearColor(0,1);
 for(let i=0,n=cubeC.n<6?6:touch?1:2;i<n;i++){renderer.setRenderTarget(cubeC.renderTarget,cubeF);renderer.clear();renderer.render(scene,cubeC.children[cubeF]);cubeF=(cubeF+1)%6;cubeC.n++}
 simple(0);terr.geometry=tg0;U.uPass.value=0;U.uPlane.value.copy(pl);vis.forEach(m=>m.visible=true);U.uCube.value=cubeC.renderTarget.texture}
// tyre tracks
const trkRT=new T.WebGLRenderTarget(1024,1024,{depthBuffer:false,minFilter:T.LinearFilter});U.uTrk.value=trkRT.texture;
const TN=2400,kP=new Float32Array(TN*12).fill(1e5),kV=new Float32Array(TN*16),kI=[];for(let i=0;i<TN;i++){const b=i*4;kI.push(b,b+1,b+2,b+2,b+1,b+3)}
const kG=new T.BufferGeometry;kG.setAttribute('position',new T.BufferAttribute(kP,3).setUsage(T.DynamicDrawUsage));kG.setAttribute('aV',new T.BufferAttribute(kV,4).setUsage(T.DynamicDrawUsage));kG.setIndex(kI);
const kS=new T.Scene,kM=new T.Mesh(kG,new T.ShaderMaterial({vertexShader:S.TRK_V,fragmentShader:S.TRK_F,uniforms:{uTrkC:U.uTrkC},side:T.DoubleSide,depthTest:false,depthWrite:false,transparent:true,blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor}));kM.frustumCulled=false;kS.add(kM);let kn=0;
function track(W,x,z,s,gap=.22){const l=W.l;if(!l){W.l={x,z,v:0};return}const dx=x-l.x,dz=z-l.z,d=Math.hypot(dx,dz);if(d<gap)return;if(d>3){W.l={x,z,v:0};W.e=null;return}
 const tw=K.tire[0]*.00053,nx=-dz/d*tw,nz=dx/d*tw,e=W.e||[l.x+nx,l.z+nz,l.x-nx,l.z-nz],f=[x+nx,z+nz,x-nx,z-nz],o=kn*12,q=kn*16;kP.set([e[0],1,e[1],e[2],-1,e[3],f[0],1,f[1],f[2],-1,f[3]],o);const v=l.v+d;kV.set([l.v,s,0,0,l.v,s,0,0,v,s,0,0,v,s,0,0],q);W.e=f;W.l={x,z,v:v%64};kn=(kn+1)%TN;kG.attributes.position.needsUpdate=kG.attributes.aV.needsUpdate=true}

// ---------- render targets ----------
let SM=G.SM;const shRT=new T.WebGLRenderTarget(SM,SM,{type:HF,format:T.RedFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter});shRT.depthTexture=new T.DepthTexture(SM,SM,T.UnsignedIntType);shRT.depthTexture.compareFunction=T.LessEqualCompare;shRT.depthTexture.minFilter=shRT.depthTexture.magFilter=T.LinearFilter;U.uShD.value=shRT.texture;
const shC=new T.OrthographicCamera(-62,62,62,-62,0,340);
let main,av0,av1,comb,b1,b1b,b2,b2b,RW=0,RH=0,scale=1;
const dummy=new T.DataTexture(new Uint8Array([90,110,140,255]),1,1);dummy.needsUpdate=true;
const nf={value:new T.Vector2(cam.near,cam.far)},E=()=>({value:null}),scr={...U,tC:E(),tD:E(),tA:E(),tB1:E(),tB2:E(),uIP:{value:new T.Matrix4},uCW:{value:new T.Matrix4},uRep:{value:new T.Matrix4},uPx:{value:new T.Vector2},uD:{value:new T.Vector2},uPS:{value:1},uNF:nf,uShut:{value:1}};
const mAV=fm(S.DEFS+S.AOVOL,scr,{AOS:G.AOS,VS:G.VS}),mAB=fm(S.DEFS+S.AVBLUR,scr),mCo=fm(S.DEFS+S.COMBINE,scr),mBr=fm(S.DEFS+S.BRIGHT,scr),mBl=fm(S.DEFS+S.BLUR,scr),mFi=fm(S.DEFS+S.FINAL,scr,{MBS:G.MBS,...(G.cg?{CG:1}:{})});
function resize(){const W0=innerWidth||1,H0=innerHeight||1,two=split?2:1,tall=split&&H0>W0,W=tall||!split?W0:W0/2,H=tall?H0/2:H0,d0=Math.min(devicePixelRatio||1,G.dpr),d=d0*scale*Math.min(1,Math.sqrt(G.px*(split&&G.cheap?.78:1)/two/(W*H*d0*d0)));RW=Math.max(2,Math.round(W*d));RH=Math.max(2,Math.round(H*d));renderer.setSize(tall||!split?RW:RW*2,tall?RH*2:RH,false);
 for(const t of[main,VW[0].refl,VW[1].refl,av0,av1,comb,b1,b1b,b2,b2b])t&&(t.depthTexture?.dispose(),t.dispose());
 main=rt(RW,RH,{depthBuffer:true,samples:G.ms});main.depthTexture=new T.DepthTexture(RW,RH,T.UnsignedIntType);
 const h=(k,o)=>rt(Math.max(1,Math.ceil(RW/k)),Math.max(1,Math.ceil(RH/k)),o);VW.forEach((v,i)=>{v.refl=i&&!split?null:h(G.refl,{depthBuffer:true,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});v.rn=0;v.rm.ok=0});{const a=G.av+(split&&G.cheap?1:0);av0=h(a);av1=h(a)}comb=h(1);b1=h(4);b1b=h(4);b2=h(16);b2b=h(16);
 for(const v of VW){v.cam.aspect=W/H;v.cam.updateProjectionMatrix()}U.uAsp.value=W/H}
addEventListener('resize',resize);resize();

// ---------- level of detail ----------
const fr3=new T.Frustum,bx=new T.Box3,m4=new T.Matrix4,LV=[24,48,96,192,384,768];
function selectTerrain(){let n=0,ns=0;const a=tg.attributes.iNode.array,b=tgS.attributes.iNode.array,cx=U.uLod.value.x,cz=U.uLod.value.z;
 const dist=(x,z,s)=>Math.hypot(Math.max(x-cx,0,cx-x-s),Math.max(z-cz,0,cz-z-s));
 const put=(x,z,s)=>{const r=s*2.3;if(dist(x,z,s)<115&&ns<160){b.set([x,z,s,r],ns++*4)}bx.min.set(x,CO.th?-20:-3,z);bx.max.set(x+s,CO.th?w.top||400:150,z+s);if(n<420&&fr3.intersectsBox(bx))a.set([x,z,s,r],n++*4)};
 const go=(x,z,l)=>{const s=LV[l];if(!l||dist(x,z,s)>LV[l-1]*2.3)return put(x,z,s);const h=s/2;go(x,z,l-1);go(x+h,z,l-1);go(x,z+h,l-1);go(x+h,z+h,l-1)};
 for(const[x,z,l]of w.roots())go(x,z,l);
 tg.instanceCount=n;tgS.instanceCount=ns;tg.attributes.iNode.needsUpdate=tgS.attributes.iNode.needsUpdate=true}
// simpler near trees for shadows and reflections; they stand at the same places as the full ones
const tSh=buildTree(T,5,8),lSh=buildLeafTree(T,20,1.85);tSh.setAttribute('iT',tHi.attributes.iT);lSh.setAttribute('iT',lHi.attributes.iT);
function simple(v){tHiM.geometry=v?tSh:tHi;lHiM.geometry=v?lSh:lHi;tSh.instanceCount=tHi.instanceCount;lSh.instanceCount=lHi.instanceCount}
// S: for a shadow map shared by two views, the point between them and the reach around it
const tNear=[],tBy=[[],[]];function selectTrees(S){const N=[0,0,0,0],A4=[tHi,tLo,lHi,lLo].map(g=>g.attributes.iT.array),c=S||cam.position,e=cam.matrixWorld.elements,fx=-e[8],fz=-e[10],q=Math.hypot(fx,fz),q2=split?.6:1,R1=G.R1*q2+(S?S.r:0),R2=S?R1:(CO.th?G.R2:G.R2s)*(split?.75:1),T2=G.thin*G.thin,cs=Math.cos(Math.min(1.45,Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect)+.12));
 // nearest tiles first, so that what stands behind is never painted
 tNear.length=0;for(const g of w.tiles.values()){const x=g.x-c.x,z=g.z-c.z,d=g.d=Math.hypot(x,z);if(d>R2+68||d>R1+68&&(x*fx+z*fz)/q<-68)continue;tNear.push(g)}tNear.sort((a,b)=>a.d-b.d);tBy[0].length=tBy[1].length=0;
 for(const g of tNear){
  for(const t of g.trees){const x=t[0]-c.x,z=t[2]-c.z,d=x*x+z*z,k=t[4]?2:0;if(d<R1*R1&&N[k]<700){N[k]++;t.d=d;tBy[k>>1].push(t)}else if(d<R2*R2){const f=(x*fx+z*fz)/q;if(f>0&&f*f>d*cs*cs&&N[k+1]<(k?4200:5200)){let s=t[3];if(d>T2){const e=(d/T2-1)*1.4;if(t[0]*8&1){if(e>=.95)continue;s*=1-e}else s*=1+.16*Math.min(1,e)}const o=N[k+1]++*4,a=A4[k+1];a[o]=t[0];a[o+1]=t[1];a[o+2]=t[2];a[o+3]=s}}}}
 for(const k of[0,1]){const a=A4[k*2];let o=0;for(const t of tBy[k].sort((a,b)=>a.d-b.d)){a[o++]=t[0];a[o++]=t[1];a[o++]=t[2];a[o++]=t[3]}}
 [tHi,tLo,lHi,lLo].forEach((g,i)=>{g.instanceCount=N[i];const t=g.attributes.iT;t.clearUpdateRanges();if(N[i]){t.addUpdateRange(0,N[i]*4);t.needsUpdate=true}})}

// ---------- car physics ----------
const car0=()=>({thr:1,x:0,y:0,z:0,yaw:0,vx:0,vz:0,vy:0,w:0,steer:0,pitch:0,roll:0,pv:0,rv:0,idx:0,air:0,rpm:.2,spin:0,slip:0,u:0,surf:0,stuck:0,hit:0,d:0,lake:0,gx:0,gz:0});
let c=car0();const mkInp=()=>({up:0,down:0,left:0,right:0,hand:0,boost:0}),inp=mkInp(),inp2=mkInp(),gpI=[null,null];
// keys or touch, or the game pad when it is being used
function drive(k){const i=k?inp2:inp,g=gpI[k],m=(a,b)=>Math.max(a,b||0),t=k||split?touchGas&&!i.down&&mode==='run':0;return{steer:clamp(i.right-i.left+(g?g.s:0),-1,1),gas:m(m(i.up,g?.g),t?1:0),brake:m(i.down,g?.b),hand:m(i.hand,g?.h),boost:m(i.boost,g?.n),aid:real&&!help?0:1,me:1}}
let touchGas=0;
function pads(){let L=[];try{L=[...navigator.getGamepads()].filter(Boolean)}catch{}const rd=p=>{if(!p)return null;const b=i=>p.buttons[i]?.value||0,x=p.axes[0]||0,s=Math.abs(x)<.12?0:Math.sign(x)*((Math.abs(x)-.12)/.88)**1.4;return{s:clamp(s+b(15)-b(14),-1,1),g:b(7)>.05?b(7):b(0),b:b(6)>.05?b(6):b(2),h:b(5)||b(1)?1:0,n:b(4)||b(3)?1:0,st:b(9)}};if(split&&L.length===1){gpI[0]=null;gpI[1]=rd(L[0])}else{gpI[0]=rd(L[0]);gpI[1]=split?rd(L[1]):null}}
function place(i){i=w.at(Math.round(i));w.hint=i;loadTiles(w.rx[i],w.rz[i],true);c=Object.assign(car0(),{x:w.rx[i],z:w.rz[i],yaw:Math.atan2(w.tx[i],w.tz[i]),idx:i});c.y=w.height(c.x,c.z);for(const q of wheels){q.l=q.e=null}V.i=0;V.clr=1}
const iceAt=(x,z)=>c.lake>.5?1:0;
// the car that cannot slide: it always travels exactly where it points. The wheel sets the curvature, up to what the tyres hold; asking for more changes nothing
function stepZero(dt,I){const cp=CO.ph,z=K.ph;w.hint=c.idx;c.df=c.dd=c.ds=c.ef=c.er=c.eb=c.edge=0;if(I.hand)I={...I,gas:0,brake:Math.max(I.brake,.8)};if(I.aid)I=guard(dt,I);
 const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),m=w.sample(c.x,c.z);c.d=m[1];c.lake=m[3];const v=-c.vx*cy+c.vz*sy,deep=ss(HW+.6,HW+3.2,c.d)*(1-c.lake),air=c.air>.04?0:1;let u=c.vx*sy+c.vz*cy;c.surf=deep;
 u=ahead(u,v);{const q=clamp(c.pend||0,-dt*5,dt*5);c.pend=(c.pend||0)-q;c.yaw-=q}
 const lock=lockK(u,mix(.56,cp.sm,clamp(u/cp.sv)),z);c.kk=clamp((c.kk||0)+clamp(I.steer*lock-(c.kk||0),-dt*lock*9,dt*lock*9),-lock,lock);c.steer=Math.atan(c.kk*2.55);
 let dr=I.gas>0?I.gas*Math.min(z.a*(1+((c.bk||1)-1)*.4),z.p*(c.bk||1)/Math.max(u,4)):0,br=0;if(I.brake>0){if(u>.8)br=I.brake*(z.stop+z.down*u*u);else dr=u>-9?-I.brake*4.5:0}
 const slope=(w.height(c.x+sy*1.2,c.z+cy*1.2)-w.height(c.x-sy*1.2,c.z-cy*1.2))/2.4;c.slope=slope;const ax=(dr-br)*air-(z.dg*(1-.4*(c.dft||0))*u*Math.abs(u)+u*.028+deep*(cp.dd+(w.gravel?w.gravel(c.x,c.z)*.9:0))*(u*.20+Math.sign(u)*Math.min(Math.abs(u),2)*.9))-air*slope*6;
 u+=ax*dt;if(Math.abs(u)<.06&&!I.gas&&!I.brake)u*=.8;c.w=air*u*c.kk;c.yaw-=c.w*dt;const s=Math.sin(c.yaw),k=Math.cos(c.yaw);c.vx=u*s;c.vz=u*k;c.x+=c.vx*dt;c.z+=c.vz*dt;c.slip=0;c.ax=ax;c.ay=c.w*u;bounds(dt,I.aid?1:0);u=c.u=ahead(c.vx*s+c.vz*k,-c.vx*k+c.vz*s);c.vx=u*s;c.vz=u*k;settle(dt,u,slope)}
// a knock from a wall or another car never becomes a slide: the speed stays along the car, and the nose is swung to the new direction (c.pend) over the next moments
function ahead(u,v){if(Math.abs(v)<1e-6)return u;const sp=Math.hypot(u,v),b=Math.atan2(v,Math.abs(u));if(sp>2&&Math.abs(b)<.9){c.pend=b*(u<0?-1:1);return Math.sign(u)*sp*Math.cos(b*.6)}return u}
// the Rally1 hybrid: braking (and lifting in a slide) charges the battery, and the next push on the throttle lets it out by itself.
// Returns the extra push in m/s2: strong out of a slow corner, gone by 200 km/h, so the top speed stays as it was
function hybrid(dt,I,u,sp){const h=K.ph.hy,air=c.air<=.04;let b=c.hb??1;const reg=air&&u>7&&!c.hon?(I.brake>.1?I.brake*.62:I.gas<.1?.16:0)+(c.df||0)*(1-Math.min(1,c.thr??1))*.35:0;b=Math.min(1,b+reg*dt);c.hr=reg;
 const go=I.gas>.55&&I.brake<.1&&u>1&&u<55&&b>0&&(c.hon||b>.25);c.hon=go;if(go)b=Math.max(0,b-dt*I.gas/h.t);c.hb=b;c.hs=(c.hs||0)+((go?1:0)-(c.hs||0))*Math.min(1,dt*9);return c.hs*I.gas*Math.min(h.a,h.p/Math.max(u,4))*(1-ss(40,55,u))}
// how surely the present path leaves the road within a second: -1..1, the sign is the way to steer back
function leaving(){const i=c.idx,sp=Math.hypot(c.vx,c.vz),T=clamp(.45+sp*.011,.5,.95),j=w.at(i+Math.round(sp*T)),q=.5*T*T*(c.fy||0),sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),x=c.x+c.vx*T-cy*q,z=c.z+c.vz*T+sy*q,l=-(x-w.rx[j])*w.tz[j]+(z-w.rz[j])*w.tx[j],s=Math.sign(l),e=(w.hw?w.hw[i]:HW)-.7;
 return(-c.vx*w.tz[i]+c.vz*w.tx[i])*s>0?-s*ss(0,3,Math.abs(l)-e):0}
// the help with the wheel: how strongly it works follows speed, road and bend. In a bend it turns over half of what is needed by itself, around a quarter to two thirds of the way the car takes the bend it is in, the last part goes up to what the tyres hold, and a small touch on a straight stays small. Where the car keeps turning less than that, it slows a little
function helm(dt,I){const s=I.steer,a0=c.si||0,d=s-a0,back=Math.abs(s)<Math.abs(a0)||s*a0<0;c.si=a0+clamp(d,-dt*(back?9:4.5),dt*(back?9:4.5));if(c.u<3)c.qi=c.qr=0;if(I.hand||c.u<3||Math.abs(Math.atan2(-c.vx*Math.cos(c.yaw)+c.vz*Math.sin(c.yaw),c.u))>.35)return I;
 const u=c.u,R=rR(),top=Math.min(.2,hold(K,c.lake>.5?{...R,mu:R.mu*.5}:R,u)*.97/(u*u)),i=c.idx,j=w.at(i+Math.round(5+u*.5)),h=(w.hw?w.hw[i]:HW)-1.2,l=clamp(-(c.x-w.rx[i])*w.tz[i]+(c.z-w.rz[i])*w.tx[i],-h,h)*.55,dx=w.rx[j]-w.tz[j]*l-c.x,dz=w.rz[j]+w.tx[j]*l-c.z;
 let e=Math.atan2(c.vx,c.vz)-Math.atan2(dx,dz);e=Math.atan2(Math.sin(e),Math.cos(e));c.qr=mix(c.qr||0,clamp(2*Math.sin(e)/Math.hypot(dx,dz),-top,top),1-Math.exp(-dt*12));
 const a=Math.abs(c.si),g=Math.sign(c.si),q=Math.max(c.qr*g,top*mix(.16,.5,clamp(a/.6))),f=a<.25?q*mix(.6,1,a/.25):a<.7?q*mix(1,1.2,(a-.25)/.45):mix(Math.min(1.2*q,top),top,(a-.7)/.3);const Q=mix(c.qr*.6,g*Math.min(f,top),ss(0,.25,a)),E=Q*u-c.w;c.qi=clamp(((c.qi||0)+E*dt*(R.ap>.15?.35:.3))*Math.exp(-dt*1.2),-.06,.06);if(c.qi*Q<0)c.qi*=Math.exp(-dt*8);const o=c.qo=(c.qs||0)*Q<0?0:mix(c.qo||0,ss(.14,.5,E*Math.sign(Q)/Math.max(Math.abs(Q)*u,.12))*ss(.3,.7,Math.abs(Q)/top)*ss(9,14,u),1-Math.exp(-dt*3.5));c.qs=Q;return{...I,gas:I.gas*(1-.8*o),brake:Math.max(I.brake,.28*o),steer:wheelFor(K,R,c,Q,c.qi)}}
// real mode: the road under the car goes to real.js, and the walls and the ground are the same as in arcade mode
const HOFF={v:0},rE={deep:0,ice:0,slope:0,air:1,soft:0};
function stepReal(dt,I){w.hint=c.idx;const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),m=w.sample(c.x,c.z),as=I.aid?1:0;c.d=m[1];c.lake=m[3];const deep=c.surf=ss(HW+.6,HW+3.2,c.d)*(1-c.lake);
 if(I.me&&as&&!I.hand&&c.u>9){const S=safeSpeed(),l=S.a[w.at(c.idx+Math.round(c.u*.3))],o=c.u-l;I={...I,gas:I.gas*(1-clamp((o+.3)/2)),brake:Math.max(I.brake,ss(1.2,4.5,o)*.75)};const k=leaving();if(k)I={...I,steer:clamp(I.steer+k*.8,-1,1),gas:I.gas*(1-.8*Math.abs(k)),brake:Math.max(I.brake,Math.abs(k)*.45)}}
 if(I.me&&as&&!HOFF.v)I=helm(dt,I); // the help lifts when the bend ahead is too tight for the speed
 const slope=c.slope=(w.height(c.x+sy*1.2,c.z+cy*1.2)-w.height(c.x-sy*1.2,c.z-cy*1.2))/2.4;rE.deep=deep;rE.ice=c.lake;rE.slope=slope;rE.air=c.air>.04?0:1;rE.soft=deep*(w.gravel?w.gravel(c.x,c.z)*.9:0);
 const u=realStep(c,K,I,dt,rR(),rE);bounds(dt,as);settle(dt,u,slope)}
function step(dt,I){if(real)return stepReal(dt,I);const V=topV(K)*(1+.12*(c.bs||0));if(!V)return stepArc(dt,I);const a=Math.hypot(c.vx,c.vz);stepArc(dt,I);
 // what the car gains gets less towards the top speed of the road, and above it (downhill) it is held back gently
 const b=Math.hypot(c.vx,c.vz),n=b>a?a+(b-a)*mix(1,.8,ss(3,12,a))*(1-ss(.9,1,a/V)):b,f=b>1?Math.min(1,(n-Math.max(0,n-V)*dt*.8)/b):1;c.vx*=f;c.vz*=f;c.u*=f;shown(dt,I,b-a)}
// The calmer pace is not to be seen on the speedometer or heard: c.sv is the speed the car would have here at its full power, and only the display and the sounds use it.
// It gains what engine and drag give at that speed (per metre of road, as the car takes longer now), loses what the car loses, and goes no faster than the bend allows
function shown(dt,I,d){const u=c.u,z=K.ph,cp=CO.ph,lo=cp.mu<1.5?z.sn||1:1,df=c.df||0;let s=c.sv||0;if(u<4||s<u){c.sv=u;if(u<4)return}s=Math.max(s,u);const s0=s;const gas=!I.aid&&u>topV(K)*.8&&!I.brake?1:(df>.5?c.thr:I.gas)||0,bk=c.bk||1,q=u/s;
 let p=gas*(z.zero?Math.min(z.a*(1+(bk-1)*.4),z.p*bk/s):Math.min(z.a*cp.a*lo*(1+(bk-1)*.4),z.p*cp.p*bk/s)*(1+(z.tq||0)*(1-ss(14,36,s))));if(z.hy)p+=(c.hs||0)*gas*Math.min(z.hy.a,z.hy.p/s)*(1-ss(40,55,s));
 const drag=(z.zero?z.dg:cp.dg*(z.dg||1))*s*s+s*.028+(c.slope||0)*6;if(c.air>.04)p=0;s+=((p*SH.p-drag)*q+Math.min(0,d)/dt*SH.b*(s>u+.1?1:0))*dt;if(I.brake>.1)s-=(s-u)*Math.min(1,dt*SH.c);
 const k=Math.abs(c.w)/Math.max(u,4),t=Math.sqrt(proV(K)[1]*SH.g/Math.max(k-(z.down||0)*.9,1e-4));if(s>t)s-=(s-Math.max(t,u))*Math.min(1,dt*SH.t);c.sv=Math.max(s,u,s0-Math.max(SH.d,-d/dt*1.3)*dt)} // the needle falls no faster than hard braking, or a knock, makes it
const SH={p:.95,b:1,c:4,g:.75,t:3,d:22};
// the speed for display and sound
const sv=q=>!real&&CALM[CO.id]&&q.u>0&&q.sv>q.u?q.sv:Math.abs(q.u);
function stepArc(dt,I){if(K.ph.zero)return stepZero(dt,I);
 const cp=CO.ph,rough=K.ph.lt||0;w.hint=c.idx;const as=I.aid?1:0,df=drifting(dt,I);if(df)I={...I,gas:1};if(as)I=guard(dt,I);
 const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),m=w.sample(c.x,c.z);c.d=m[1];c.lake=m[3];
 let u=c.vx*sy+c.vz*cy,v=-c.vx*cy+c.vz*sy; // v: sideways, + = right
 const sp=Math.hypot(u,v),deep=ss(HW+.6,HW+3.2,c.d)*(1-c.lake),ice=c.lake;c.surf=deep;
 const air=c.air>.04?0:1,mu=mix(mix(cp.mu,.95,ice),cp.off*(1+rough*.35),deep)*9.81*air*K.ph.mu*(as?mix(1.2,1.12,df):1)*(cp.mu<1.5?K.ph.sn||1:1)+((K.ph.down||0)+as*(1-df)*0.0019)*u*u*air*(1-deep*.7); // the player's tyres hold more than the computer's, and more still at speed; less of it while drifting
 // big: how far past half lock the wheel is. A little steering grips at any speed; the last part of it lets the rear step out, more the further it goes
 const big=as*(1-df)*ss(.5,1,Math.abs(I.steer));
 // without the drift button the wheel never asks for more than the front tyres can hold, so a full slide of the thumb is the tightest turn and not a skid
 const max=mix(.56,cp.sm*(K.ph.sl||1),clamp(u/cp.sv)),cap=as&&c.df<.05&&I.steer*c.w>=0?Math.min(max,2.55*mu*.88/Math.max(u,5)**2+.05+0.045*big):max,tg=I.steer*cap,beta=u>4?Math.atan2(v,u):0;
 c.steer+=clamp(tg-c.steer,-dt*3.4,dt*3.4);const de=clamp(c.steer+(u>6?beta*.70:0),-.62,.62);
 const den=Math.max(Math.abs(u),4),sg=u<-.5?-1:1,af=Math.atan2(v+c.w*1.25,den)-de*sg,ar=Math.atan2(v-c.w*1.3,den);
 let dr=I.gas>0?I.gas*Math.min(K.ph.a*cp.a*(cp.mu<1.5?K.ph.sn||1:1)*(1+((c.bk||1)-1)*.4),K.ph.p*cp.p*(c.bk||1)/Math.max(u,4))*(1+(K.ph.tq||0)*(1-ss(14,36,u)))*air:0,br=0;if(K.ph.hy)dr+=hybrid(dt,I,u,sp)*air;if(I.brake>0){if(u>.8)br=I.brake*8.6*air*Math.min(K.ph.bk||1.25+(K.ph.down||0)*u*u/9,mu/8/(cp.mu>1.5?1.35:1))*(cp.mu>1.5?1.2:1);else dr=u>-9?-I.brake*4.5*air:0}
  // catch: past a comfortable drift angle the rear regains grip and the nose is turned back to where the car is going
 let ct=0;if(as&&sp>5&&u>0){const b=Math.atan2(v,u),room=I.hand?.75:I.steer*b<0?.42:.16;ct=ss(0,.30,Math.abs(b)-room)*air*(1-df);c.w+=(clamp(b*2.6,-2.4,2.4)-c.w)*(1-Math.exp(-dt*5.5*ct))}
 const hold=as*(1-df)*(1-0.75*big),use=clamp(Math.abs(dr)/(K.ph.a*cp.a),0,1)*(1-.8*ct)*(1-.5*hold),gr=Math.sqrt(1-use*use*K.ph.k)*(I.hand?mix(.35,1,df):1)*(1-.16*(1-hold)*Math.abs(I.steer)*clamp((sp-8)/10))*(1+.14*hold); // hold: the rear always grips a little better than the front, so the car does not swing round
 const stf=7.5+6.5*hold,F=(a,g)=>-mu*.5*g*Math.sin(1.45*Math.atan(stf*a)),ff=F(af,K.ph.f||1.02),fr=F(ar,gr*K.ph.r);
 // signed and smoothed, so quick corrections on a straight stay quiet
 {const q=1-Math.exp(-dt*5),z=sp>7?air:0;c.ef=mix(c.ef||0,af*z,q);c.er=mix(c.er||0,ar*z,q);c.eb=mix(c.eb||0,I.brake&&u>9?I.brake*z:0,q);c.edge=Math.max(Math.abs(c.ef),Math.abs(c.er))/.25+c.eb*.25} // 1 = tyres at their best slip angle
 const drag=cp.dg*(K.ph.dg||1)*(1-.4*(c.dft||0))*u*Math.abs(u)+u*.028+deep*(1-rough)*(cp.dd+(w.gravel?w.gravel(c.x,c.z)*.9:0))*(u*.20+Math.sign(u)*Math.min(Math.abs(u),2)*.9)+(I.hand?Math.sign(u)*Math.min(Math.abs(u),1)*3.0*air*(1-df):0);
 const slope=(w.height(c.x+sy*1.2,c.z+cy*1.2)-w.height(c.x-sy*1.2,c.z-cy*1.2))/2.4;c.slope=slope;
 let ax=dr*(1-ice*.25)-br*Math.sign(u)-drag-ff*Math.sin(de)*.6-air*slope*6,ay=ff*Math.cos(de)+fr;
 if(df&&air&&sp>3)[ax,ay]=drift(dt,I,df,u,v,sp,mu,dr,br+drag+slope*6,ax,ay);
 u+=ax*dt;v+=ay*dt;if(Math.abs(u)<.06&&!I.gas&&!I.brake)u*=.8;
 c.w+=(1.25*ff*Math.cos(de)-1.3*fr)/(K.ph.j||1.75)*dt;c.w*=Math.exp(-dt*(air?.9:.15));if(hold&&air&&u>6){const b=Math.atan2(v,u),lim=.06+0.13*big,q=ss(lim-.03,lim+.04,Math.abs(b))*as*(1-df);c.w=mix(c.w,ay/sp+(b-clamp(b,-lim,lim))*5,1-Math.exp(-dt*14*q))} // stability control: the nose turns no faster than the path, unless the drift button is held
  if(df&&air&&sp>3)c.w=mix(c.w,c.dw,1-Math.exp(-dt*16*df));if(sp<3)c.w=mix(c.w,u*Math.tan(de)/2.55,1-Math.exp(-dt*12)),v*=Math.exp(-dt*6);
 c.vx=u*sy-v*cy;c.vz=u*cy+v*sy;c.yaw-=c.w*dt; // velocity keeps its world direction while the body rotates
 c.x+=c.vx*dt;c.z+=c.vz*dt;c.u=u;c.slip=Math.atan2(v,Math.max(Math.abs(u),2))*air;c.ax=ax;c.ay=ay;
 bounds(dt,as);settle(dt,u,slope)}
// height, landing
function settle(dt,u,slope){
 const g=w.height(c.x,c.z);c.vy-=real?(9.81+downK(K)*u*u)*dt:(9.81*1.15+(K.ph.down||0)*u*u)*dt; // downforce also holds the car on the ground over crests
 c.y+=c.vy*dt;if(c.y<=g){const vg=slope*u;if(c.air>.25&&c.vy<-2.5){const q=1-(K.ph.lt||0)*1.5;c.pv+=.8*q;c.land=clamp(-c.vy/9)*q}c.y=g;c.vy=Math.max(c.vy,vg);if(c.vy>vg+.4)c.vy=vg;c.air=0}else if(c.y>g+.05)c.air+=dt;
 locate();
}
// drift mode for arcade: while the side brake is held the throttle is automatic and the car holds a drift angle; the wheel only chooses how tightly it turns
function drifting(dt,I){const on=I.aid&&I.hand&&c.u>-.5;c.df=clamp((c.df||0)+(on?dt*7:-dt*4));
 const s=on?I.steer:0,d0=c.dd||0,to=!on?0:s?Math.sign(s):Math.sign(d0)*Math.min(Math.abs(d0),.6);c.dd=d0+clamp(to-d0,-dt*3.6,dt*3.6);c.ds=(c.ds||0)+clamp(s-(c.ds||0),-dt*8,dt*8);return c.df}
// the automatic foot: the longer and harder the wheel is turned the more it lifts, and it lifts early when the bend ahead is too tight for the speed
function throttle(dt,sp,mu){c.dt=mix(c.dt||0,Math.abs(c.ds),1-Math.exp(-dt*3));let q=0;for(let s=0;s<6+sp*.8;s+=3)q=Math.max(q,Math.abs(w.kap[w.at(c.idx+s)]));
 const vt=Math.sqrt(mu*1.05/Math.max(q,.001));c.dov=clamp((sp-vt)/7);const t=Math.max((1-.72*c.dt)*clamp(.75+(vt-sp)/8),.75*(1-ss(7,12,sp)));return c.thr=mix(c.thr??1,t,1-Math.exp(-dt*9))}
function drift(dt,I,k,u,v,sp,mu,dr,loss,ax,ay){const b=Math.atan2(v,u),cb=Math.cos(b),sb=Math.sin(b),
 an=mu*(1.10*c.ds+.12*c.dd),thr=throttle(dt,sp,mu),al=dr*.72*thr-loss-mu*(.16*Math.abs(sb)+.24*c.dov), // across and along the path
 want=-c.dd*mix(.70,.46,ss(12,45,sp));c.dw=clamp(an/Math.max(sp,5)+(b-want)*5.5,-3.4,3.4);c.steer=mix(c.steer,clamp(b*.6,-.4,.4),1-Math.exp(-dt*10*k));
 return[mix(ax,al*cb-an*sb,k),mix(ay,al*sb+an*cb,k)]}
// player assist for arcade mode: look ahead along the present path, and if it leaves the road steer in, lift and nudge the car along the road
function guard(dt,I){const i=c.idx,sp=Math.hypot(c.vx,c.vz);c.ays=mix(c.ays||0,c.ay||0,1-Math.exp(-dt*9));c.help=0;if(c.u<8||c.air>.1)return I;
 const T=clamp(.45+sp*.011,.5,.95),j=w.at(i+Math.round(sp*T)),q=.5*T*T*c.ays,sy=Math.sin(c.yaw),cy=Math.cos(c.yaw);
 const lat=(x,z,k)=>-(x-w.rx[k])*w.tz[k]+(z-w.rz[k])*w.tx[k],l1=lat(c.x+c.vx*T-cy*q,c.z+c.vz*T+sy*q,j),l0=lat(c.x,c.z,i),s=Math.sign(l1);
 const h=w.hw?w.hw[i]:HW,edge=w.rail?h+w.rl[i]-1.9:h+.4,vl=(-c.vx*w.tz[i]+c.vz*w.tx[i])*s,k=ss(0,3.2,Math.abs(l1)-edge)*ss(8,13,c.u)*(vl>0?1:0);if(!k)return I;c.help=k;
 const pd=k*(1-ss(edge,edge+1.5,-l0*s)), // coming back from the far side: leave the pedals alone
  near=ss(edge-3.2,edge+.4,l0*s),a=k*(2.2+near*7)*clamp(vl/2.5);
 {c.vx+=s*w.tz[i]*a*dt;c.vz-=s*w.tx[i]*a*dt;const n=Math.hypot(c.vx,c.vz),f=mix(1,sp/n,.8);c.vx*=f;c.vz*=f}
 return{...I,steer:clamp(I.steer-s*k*1.1,-1,1),gas:I.gas*(1-.75*pd),brake:Math.max(I.brake,ss(.55,1,pd)*.55)}}
// forest edge, guard rails, trees and cabins
function bounds(dt,as=0){
 if(!w.rail&&c.d>17){const i=c.idx,dx=w.rx[i]-c.x,dz=w.rz[i]-c.z,l=Math.hypot(dx,dz)||1,k=(c.d-17)*2.2*dt;c.vx+=dx/l*k;c.vz+=dz/l*k;c.vx*=1-dt*.9;c.vz*=1-dt*.9}
 const hit=(x,z,r)=>{const dx=c.x-x,dz=c.z-z,l=Math.hypot(dx,dz);if(l<r){const nx=dx/l,nz=dz/l,vn=c.vx*nx+c.vz*nz;c.x=x+nx*r;c.z=z+nz*r;if(vn<0){c.vx-=nx*vn*1.35;c.vz-=nz*vn*1.35;const f=as?.92:.82;c.vx*=f;c.vz*=f;c.w+=(Math.random()-.5)*clamp(-vn*.12)*(as?.3:1);c.hit=Math.max(c.hit,clamp(-vn/14))}}};
 if(w.rail){const i=c.idx,ox=c.x-w.rx[i],oz=c.z-w.rz[i],l=-ox*w.tz[i]+oz*w.tx[i],s=Math.sign(l),lim=w.hw[i]+w.rl[i]-.95-Math.abs(Math.sin(c.yaw-Math.atan2(w.tx[i],w.tz[i])))*1.1;if(Math.abs(l)>lim){const nx=w.tz[i]*s,nz=-w.tx[i]*s,vn=c.vx*nx+c.vz*nz,q=Math.abs(l)-lim;c.x+=nx*q;c.z+=nz*q;if(vn<0){c.vx-=nx*vn*1.25;c.vz-=nz*vn*1.25;const f=1-clamp(-vn*(as?.010:.022),0,as?.18:.35);c.vx*=f;c.vz*=f;const al=Math.atan2(w.tx[i],w.tz[i])-c.yaw;c.w-=Math.sin(al)*clamp(-vn*.25,0,1.2);if(vn<-1.5)c.hit=Math.max(c.hit,clamp(-vn/16))}c.vx*=1-dt*.5;c.vz*=1-dt*.5}}
 for(const t of w.near(c.x,c.z))hit(t[0],t[2],1.05);for(const t of w.cabins)hit(t[0],t[1],5.2);
}
// nearest course sample
function locate(){
 let b=1e9,bi=c.idx;for(let k=-6;k<=9;k++){const i=w.at(c.idx+k),d=(w.rx[i]-c.x)**2+(w.rz[i]-c.z)**2;if(d<b){b=d;bi=i}}c.idx=bi;
}
// advised speed for every metre of the course: v = what the bend allows, a = what still leaves room to brake for it, k = the bend it is for
const ADV=[.8,.8,6];
function safeReal(){const key=(dry?1:0)+(help?'h':'')+K.id,M=CO.rs||(CO.rs=new Map);let o=M.get(key);if(!o){const n=w.L,q=new Float32Array(n);let s=0;for(let j=-8;j<=8;j++)s+=w.kap[w.at(j)];for(let i=0;i<n;i++){q[i]=s/17;s+=w.kap[w.at(i+9)]-w.kap[w.at(i-8)]}M.set(key,o=advice(w,K,rR(),q,!help?.97:tar()&&dry?.92:CO.th?.87:.82,i=>w.lakeM(w.rx[i],w.rz[i])))}return o}
function safeSpeed(){if(real)return safeReal();const key=CO.th+'/'+isDry()+'/'+K.id;if(CO.safe&&CO.safe.key===key)return CO.safe;const n=w.L,v=new Float32Array(n),a=new Float32Array(n),k=new Int32Array(n);let s=0;for(let j=-8;j<=8;j++)s+=w.kap[w.at(j)];
 for(let i=0;i<n;i++){const q=Math.abs(s/17),g0=mix(CO.ph.am*ADV[CO.th],4,w.lakeM(w.rx[i],w.rz[i]))*K.ph.mu*1.2*(CO.th?1:K.ph.sn||1),g=K.ph.zero?K.ph.zero*.8:g0,dn=(K.ph.down||0)*.8;let cr=0;if(w.rail&&!(w.goal&&(i<26||i>n-26)))for(let j=-12;j<=4;j+=4)cr=Math.max(cr,(2*w.rh[w.at(i+j)]-w.rh[w.at(i+j-9)]-w.rh[w.at(i+j+9)])/81);
  a[i]=v[i]=Math.min(K.ph.vm||75,Math.sqrt(g/Math.max(q+(q>.003?g*cr/11.3:0)-dn,1e-4)));k[i]=i;s+=w.kap[w.at(i+9)]-w.kap[w.at(i-8)]}
 for(let r=0;r<2;r++)for(let i=n-1;i>=0;i--){const j=(i+1)%n,b=Math.sqrt(a[j]*a[j]+2*Math.max(2,ADV[2]*(1-.35*w.lakeM(w.rx[i],w.rz[i]))+(w.rh[j]-w.rh[i])*6));if(b<a[i]){a[i]=b;k[i]=k[j]}}
 return CO.safe={key,v,a,k}}
function auto(){const u=Math.max(c.u,0),am=real?Math.min(CO.ph.am,hold(K,rR(),u)*.72):CO.ph.am,la=9+u*.48,i=w.at(c.idx+Math.round(la)),a=Math.atan2(w.rx[i]-c.x,w.rz[i]-c.z);let e=c.yaw-a;e=Math.atan2(Math.sin(e),Math.cos(e));let vt=CO.th?58:46;for(let k=4;k<95;k+=3){const j=w.at(c.idx+k),q=Math.abs(w.kap[j]);const mu=w.lakeM(w.rx[j],w.rz[j])>.5?real?2.5:4:am;const vc=Math.sqrt(mu/Math.max(q,.0008));vt=Math.min(vt,Math.sqrt(vc*vc+2*(real?3:4.6)*k))}
 return{steer:clamp(e*3.1,-1,1),gas:u<vt?1:0,brake:u>vt+1.5?1:0,hand:0,aid:real?1:0}}

// ---------- race against the computer ----------
// a stage has a run-out behind the finish: everyone brakes there and stops, the first one furthest down the road
let finT=0;const runOut=r=>w.goal?Math.max(0,(212-9*standing().indexOf(r)-r.far+w.goal)*.2):99,park=(r,I)=>w.goal&&r.fin&&Math.abs(r.c.u)<1.3&&runOut(r)<3?{steer:0,gas:0,brake:0,hand:1}:I;
let race=null;const LAPS=()=>CO.laps||3;
const withCar=(r,f)=>as(r,f),as=(r,f)=>{const a=c,b=K;c=r.c;K=r.K;const v=f();r.c=c;c=a;K=b;w.hint=c.idx;return v}; // run f with a rival's car in place of the player's
const proQ=k=>{const q=proV(k);return[Math.min(q[0],3.1),...q.slice(1)]};
function endRace(){race=null;if(split){split=false;toView(0);VW[0].car.visible=true;setSplit()}for(const k in rvs)rvs[k].g.visible=false;document.body.classList.remove('race','done','duo');$('result').hidden=true}
const onGrid=(o,back,l)=>{const i=w.at(w.start+w.L-back);o.x=w.rx[i]-w.tz[i]*l;o.z=w.rz[i]+w.tx[i]*l;o.yaw=Math.atan2(w.tx[i],w.tz[i]);o.idx=i;w.hint=i;o.y=w.height(o.x,o.z)};
const human=r=>r.me||r.kind==='p2';
// lv: strength of the computer cars, or -1 for none. o.split: a second player on this device; o.net: friends online, from net.js
const shuffle=a=>a.map(v=>[Math.random(),v]).sort((p,q)=>p[0]-q[0]).map(v=>v[1]);
function beginRace(lv,o={}){begin(false);const L=LEVELS[Math.max(lv,0)],used=[K,o.k2],goal=proS(K)*L.f,gp=K.gp&&(!o.split||o.k2.gp),others=lv<0?[]:gp?shuffle(K.gp.map((_,i)=>i).filter(i=>i!==colOf(K)&&!(o.split&&i===o.c2))).slice(0,o.split?3:4).map(i=>Object.assign(Object.create(K),{hue:i})):CARS.filter(k=>!used.includes(k)).map(k=>[Math.random(),k]).sort((a,b)=>a[0]-b[0]).slice(0,o.split?3:4).map(a=>a[1]); // other cars, a new mix every race
 document.body.classList.add('race');document.body.classList.toggle('duo',!!(o.split||o.net));if(lv>=0&&!o.split)try{localStorage.setItem('setsugen-level',lv)}catch{}
 const grid=k=>10+k*8,side=k=>k%2?1.9:-1.9,me={me:1,K,name:o.net?.name||(o.split?'1P':'あなた'),get c(){return c},get far(){return far},set far(v){far=v},fin:0,pro:null};
 const spawn=(k,slot,col,j,x)=>{const m=rivalCar(k,slot,col),q=car0();onGrid(q,grid(j),side(j));m.g.visible=true;for(const t of m.ws)t.l=t.e=null;return{K:k,m,c:q,far:-grid(j),fin:0,off:0,side:0,stuck:0,I:{steer:0,gas:0,brake:1,hand:0},...x}};
 // the quickest rival starts in front; each has its own small margin around the level's lap time
 const riv=others.sort((a,b)=>proS(a)-proS(b)).map((k,j)=>spawn(gp?K:k,gp?'#c'+j:'',k.hue||0,j,{name:gp?`F1 ${K.gp[k.hue]}`:nameOf(k),pro:mkPro(k,real?0:proQ(k),1),k0:pace(goal*(1+(j-1)*.018)/proS(k),real?PACER:k.pace)}));
 let p2=null,slot=riv.length;if(o.split){p2=spawn(o.k2,'#2',o.c2,slot+1,{kind:'p2',name:'2P'});riv.push(p2)}
 if(o.net){const O=o.net.order,mine=O.indexOf(o.net.me);slot=Math.max(mine,0);O.forEach((peer,j)=>{if(j===mine)return;const f=o.net.list.find(q=>q.peer===peer);if(!f)return;const k=CARS.find(q=>q.id===f.car)||CARS[0];riv.push(spawn(k,'#n'+j,f.col,j,{kind:'net',peer,name:f.name}))})}
 place(w.start+w.L-grid(slot));onGrid(c,grid(slot),o.split&&!riv.length?-1.9:side(slot));if(!o.split&&!o.net)onGrid(c,grid(slot),1.9);far=-grid(slot);
 race={lv,o,L,n:LAPS(),riv,cars:[me,...riv],me,p2,net:o.net||null,done:0,lap:0,cu:o.cu?1:0};split=!!p2;if(p2){VW[1].car=p2.m.g;VW[1].i=0;VW[1].clr=1}setSplit();if(o.net)cnt=Math.max(.1,(o.net.at-now())/1e3);
 for(const r of race.cars)r.c.bo=.35;w.hint=c.idx;hud();toast(`${CO.name}　${race.n>1?race.n+'周':race.L?CO.km:''}`,o.net?race.cars.map(r=>r.name).join('　対　'):o.split?(others.length?`2人 + CPU ${others.length}台`:'1P 対 2P'):`CPU ${L.name}　${riv.length+1}台。タイヤは温まっています`,3200)}
function setSplit(){document.body.classList.toggle('split',split);gloss(fineRun(K));resize()}
// share of the model speed that gives a lap t times as long
const PACER=[[1.01,.99],[1.04,.94],[1.10,.88],[1.17,.82],[1.26,.75],[1.38,.68],[1.55,.60]],PACE=[[1.03,.97],[1.12,.85],[1.16,.81],[1.30,.70],[1.55,.55]],pace=(t,P=PACE)=>{let i=1;while(i<P.length-1&&t>P[i][0])i++;const[a,p]=P[i-1],[b,q]=P[i];return mix(p,q,clamp((t-a)/(b-a)))};
const onRoad=(r,dt)=>{r.stuck=Math.abs(r.c.u)<1.5&&r.I.gas||r.c.d>16||Math.cos(r.c.yaw-Math.atan2(w.tx[r.c.idx],w.tz[r.c.idx]))<-.2?r.stuck+dt:0;
  if(r.stuck>2.2&&race.cars.every(q=>q===r||Math.hypot(q.c.x-w.rx[r.c.idx],q.c.z-w.rz[r.c.idx])>7)){const i=r.c.idx,b=r.c.bo;r.c=car0();r.c.bo=b;onGrid(r.c,(w.start+w.L-i),0);r.off=0;r.stuck=0;r.back=(r.back||0)+1;if(r===race.p2)VW[1].i=0,VW[1].clr=1}};
// boost: a gauge that drifting, hard cornering, slipstreaming and close passes fill, and that extra engine power empties
const HUMANS=()=>race.cars.filter(r=>r.me||r.kind);
function nitro(dt,I){if(real){c.bo=c.bs=0;c.bon=false;c.bk=1;return}const u=c.u,go=I.boost&&I.gas&&c.bo>0&&u>2&&(c.bon||c.bo>.12);c.bon=go;if(go)c.bo=Math.max(0,c.bo-dt/3);else c.bo=Math.min(1,(c.bo||0)+dt*(.014+(u>12?clamp(Math.abs(c.slip)*2.6-.2)*.20+(K.ph.zero?clamp(Math.abs(c.ay||0)/40)*.16:0):0)+(c.dft||0)*.10));c.bs=(c.bs||0)+((go?1:0)-(c.bs||0))*Math.min(1,dt*8);c.bk=1+c.bs*.42+(c.cu||0)}
// air behind another car: up to 45 m back and nearly in line. Also counts passes made very close
function draft(){for(const r of race.cars){if(r.kind==='net')continue;let b=0;const p=r.c;for(const o of race.cars){if(o===r||o.gone)continue;let d=o.far-r.far;const dx=o.c.x-p.x,dz=o.c.z-p.z,sy=Math.sin(p.yaw),cy=Math.cos(p.yaw),f=dx*sy+dz*cy,l=Math.abs(-dx*cy+dz*sy);if(f>3&&f<45&&l<2.1&&p.u>18)b=Math.max(b,(1-ss(1.1,2.1,l))*(1-ss(22,45,f)));
   if(human(r)){const k=o.m?.g.id||0,was=r['s'+k];if(was>0&&f<0&&Math.abs(f)<4&&l<2.7&&p.u-o.c.u>1.5&&p.hit<.1&&tm>4){p.bo=Math.min(1,(p.bo||0)+.16);if(r.me)flash('ギリギリの追い抜き')}r['s'+k]=f}}
  p.dft=(p.dft||0)+(b-(p.dft||0))*.12}
 const H=HUMANS();if(race.cu&&H.length>1){const lead=Math.max(...H.map(r=>r.far));for(const r of H)if(r.kind!=='net')r.c.cu=.5*clamp((lead-r.far-12)/160)}}
let drT=0;function raceStep(dt){const run=mode==='run';if(run&&(drT+=dt)>.033){drT=0;draft()}
 for(const r of race.riv){
  if(r.kind==='net'){netStep(r,dt,run);continue}
  if(!run){as(r,()=>{w.hint=c.idx;c.y=w.height(c.x,c.z)});continue}
  const p0=r.c.idx;
  if(r.kind==='p2')r.I=r.auto?park(r,r.auto(r.c,{off:0,k:.7,vmax:runOut(r)})):drive(1);
  else{const g=r.far-far,o=plan(r,race.cars,w,dt);o.k=r.fin?.72:r.k0+(g>40?-race.L.ease*clamp((g-40)/160):race.L.push*clamp((-g-40)/160));if(Math.abs(r.off)>.8)o.k*=.97;if(r.fin)o.vmax=Math.min(o.vmax,runOut(r));r.I=park(r,r.pro(r.c,o))}
  as(r,()=>{if(r.kind)nitro(dt,r.I);step(dt,r.I)});let d=r.c.idx-p0;if(d>w.L/2)d-=w.L;if(d<-w.L/2)d+=w.L;r.far+=d;if(!r.fin||!w.goal)onRoad(r,dt)}
 if(run){const n=race.riv.filter(r=>r.kind==='net').map(r=>[r.c,r.c.vx,r.c.vz,r.c.w]);collide(race.cars.filter(r=>!r.gone),.15,massOf);for(const[q,a,b,e]of n){q.vx=a;q.vz=b;q.w=e}
  // two players on one screen share the same stretch of road: one left far behind is brought up
  if(race.p2&&!race.me.fin&&!race.p2.fin){const g=race.p2.far-far;if(Math.abs(g)>420){const back=w.at(Math.round((g>0?race.p2.c.idx:c.idx)-230)),b=(g>0?c:race.p2.c).bo;if(g>0){const f=race.p2.far-230;place(back);far=f;c.bo=b;c.vx=Math.sin(c.yaw)*race.p2.c.u*.8;c.vz=Math.cos(c.yaw)*race.p2.c.u*.8}else{const q=race.p2.c=car0();onGrid(q,w.start+w.L-back,0);q.bo=b;q.vx=Math.sin(q.yaw)*c.u*.8;q.vz=Math.cos(q.yaw)*c.u*.8;race.p2.far=far-230;VW[1].i=0;VW[1].clr=1}}}}
 w.hint=c.idx}
// a friend's car: follow what their page reports, smoothing over the gaps
function netStep(r,dt,run){const q=NET.read(r.peer,w.L);if(!q){if(!r.gone){r.gone=1;toast(`${r.name}の接続が切れました`,'',2600)}return}const s=q.s;if(q.fin&&run&&!r.fin&&q.g===race.net.n)r.fin=q.fin;if(!s||!run||q.g!==race.net.n){as(r,()=>{w.hint=c.idx;c.y=w.height(c.x,c.z)});return}
 r.gone=q.gone>4?1:0;const o=r.c,d=Math.hypot(s.x-o.x,s.z-o.z);if(d>9){o.x=s.x;o.z=s.z;o.yaw=s.yaw;o.idx=s.idx}else{const k=1-Math.exp(-dt*9);o.x+=s.vx*dt+(s.x-o.x)*k;o.z+=s.vz*dt+(s.z-o.z)*k;const e=s.yaw-o.yaw;o.yaw+=Math.atan2(Math.sin(e),Math.cos(e))*k-s.w*dt}
 o.vx=s.vx;o.vz=s.vz;o.w=s.w;o.steer=s.steer;const sy=Math.sin(o.yaw),cy=Math.cos(o.yaw),u=o.vx*sy+o.vz*cy,v=-o.vx*cy+o.vz*sy;o.ax=mix(o.ax||0,clamp((u-o.u)/dt,-20,20),.03);o.ay=-o.w*u;o.u=u;o.slip=Math.atan2(v,Math.max(Math.abs(u),2));o.rpm=s.rpm;o.bs=mix(o.bs||0,s.flags&2?1:0,.05);r.far=s.far;r.I={steer:0,gas:s.flags&4?1:0,brake:s.flags&1,hand:0};
 as(r,()=>{w.hint=c.idx;locate();w.hint=c.idx;const m=w.sample(c.x,c.z);c.d=m[1];c.lake=m[3];c.surf=ss(HW+.6,HW+3.2,c.d)*(1-c.lake);const g=w.height(c.x,c.z);c.y=g;c.air=0})}
const standing=()=>[...race.cars].sort((a,b)=>(a.fin||1e9)-(b.fin||1e9)||b.far-a.far);
function raceTick(){const goal=race.n*w.run;for(const r of race.cars)if(!r.fin&&r.kind!=='net'&&r.far>=goal){r.fin=tm-(r.far-goal)/Math.max(r.c.u,5);
  if(human(r)){r.auto=mkPro(r.K,real?0:proQ(r.K),1);if(r.me){for(const k in inp)inp[k]=0;document.body.classList.add('done');if(race.net)NET.put({f:+r.fin.toFixed(2)})}beep(1180,.6);const p=standing().indexOf(r)+1;if(split)big(r.me?0:1,`${p}位`);else toast(`${p}位でゴール`,p===1?'優勝です':'',2600)}}
 const l=Math.min(Math.floor(Math.max(far,0)/w.run),race.n-1);if(l>race.lap){race.lap=lap=l;beep(990,.4);if(!split)toast(l===race.n-1?'最終周':`${l+1}周目`,`${standing().indexOf(race.me)+1}位　${fmt(tm)}`,2600)}
 if(!race.done&&race.me.fin&&(!race.p2||race.p2.fin||tm>race.me.fin+40)||!race.done&&race.p2?.fin&&tm>race.p2.fin+40){race.done=1;const R=race;setTimeout(()=>{if(race===R)results()},2600)}}
const esc=t=>String(t).replace(/[&<>"']/g,m=>'&#'+m.charCodeAt(0)+';');
function results(){const S=standing(),goal=race.n*w.run,me=S.indexOf(race.me)+1,duo=race.p2||race.net;$('resT').textContent=duo&&S[0].kind==='p2'?'2Pの勝ち':duo&&race.p2&&me===1?'1Pの勝ち':`${me}位`;$('resL').innerHTML=S.map((r,i)=>{const t=r.fin||tm+(goal-r.far)/Math.max(r.far/Math.max(tm,1),5),d=t-S[0].fin;return`<li class="${r.me||r.kind==='p2'?'me':''}"><span class="num">${i+1}</span><b>${esc(r.name)}<small>${r.kind||r.me?esc(nameOf(r.K)):''}</small></b><span class="num">${!r.fin&&r.kind==='net'?(r.gone?'切断':'走行中'):i?(r.fin?'+':'約 +')+d.toFixed(1)+'秒':fmt(t)}</span></li>`}).join('');$('resS').textContent=`${CO.name}　${race.n>1?race.n+'周':CO.km}${race.riv.some(r=>!r.kind)?'　CPU '+race.L.name:''}`;$('resA').textContent=race.net?'部屋に戻る':'もう一度';$('result').hidden=false;if(race.net&&race.riv.some(r=>!r.fin&&!r.gone)){const R=race;setTimeout(()=>{if(race===R&&!$('result').hidden)results()},1000)}}
// body, wheels, spray and tracks of a rival; the same motion as the player's car, a little simpler
function pose(r,dt){const m=r.m,c=r.c,k=r.K;let D=Math.hypot(c.x-cam.position.x,c.z-cam.position.z);r.D=D;if(split)D=Math.min(D,Math.hypot(c.x-VW[1].cam.position.x,c.z-VW[1].cam.position.z));m.g.visible=D<430&&!r.gone;if(D>=430){m.g.position.set(c.x,c.y,c.z);m.g.rotation.set(0,c.yaw,0);for(const q of m.ws)q.l=q.e=null;return}
 w.hint=c.idx;const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),hs=m.ws.map(q=>w.height(c.x+cy*q.x+sy*q.z,c.z-sy*q.x+cy*q.z)),air=c.air>.06,s=c.u,v=Math.abs(s);
 const gp=-Math.atan((hs[0]+hs[1]-hs[2]-hs[3])/2/2.56),gr=Math.atan((hs[1]+hs[3]-hs[0]-hs[2])/2/1.6),kf=1-Math.exp(-dt*(air?1.2:13));c.gx+=((air?gp*.4+.05:gp)-c.gx)*kf;c.gz+=((air?gr*.4:gr)-c.gz)*kf;
 const q0=1-Math.exp(-dt*7);c.pitch+=(clamp(-(c.ax||0)*.0062,-.05,.05)-c.pitch)*q0;c.roll+=(clamp(-(c.ay||0)*.0068,-.07,.07)-c.roll)*q0;
 const gh=(hs[0]+hs[1]+hs[2]+hs[3])/4;m.g.position.set(c.x,air?Math.max(c.y,gh):mix(c.y,gh,.8),c.z);m.g.rotation.set(c.gx,c.yaw,c.gz,'YXZ');m.ch.rotation.set(c.pitch,0,c.roll);m.ch.position.y=.015;m.br.value+=((r.I.brake>.1?1:0)-m.br.value)*Math.min(1,dt*20);
 c.spin+=s*dt/m.wr;c.hit=0;c.land=0;c.rpm+=(real&&r.kind!=='net'?clamp(c.rn||.2,.15,1)-c.rpm:clamp(.3+(sv(c)%14)/18)-c.rpm)*Math.min(1,dt*8);
 m.ws.forEach((q,i)=>{q.g.rotation.y=q.f>0?-c.steer:0;q.g.position.y=m.wr;q.m.rotation.x=c.spin*(q.s<0?-1:1);if(q.f>0||D>140)return;const X=c.x+cy*q.x+sy*q.z,Z=c.z-sy*q.x+cy*q.z,sl=Math.abs(c.slip),ts=tar()?clamp(sl*5-.5)+c.surf:CO.gr?clamp(.3+sl*3+c.surf):1;if(!air&&ts>.06)track(q,X,Z,Math.min(1,ts),.5);else q.l=q.e=null;
  const pw=tar()?clamp(sl*3.2-.2)+c.surf*.7+(dry?0:clamp(v/55)*.11):CO.gr?(clamp(sl*2.6)*.8+c.surf*.7+clamp(v/34)*.62)*(dry?1:.3):clamp(sl*2.6)+c.surf*1.1+clamp(v/40)*.55;if(!air&&v>3&&D<90){const R=Math.random,vis=mix(.16,.55,clamp((D-8)/35)); // thin when close, so the car behind can see
   for(let n=Math.floor(pw*dt*45*G.puff+R());n>0;n--)puff(X+(R()-.5)*.3,hs[i]+.12,Z+(R()-.5)*.3,c.vx*.42-sy*(1+R()*2.5),.7+R()*1.9+pw*.8,c.vz*.42-cy*(1+R()*2.5),.18+R()*.22,.8+pw*.9,vis*(.27+pw*.34)*(.35+.65*clamp(v/18)),.5+R()*.5,0)}});w.hint=c.idx}

// ---------- game state ----------
const on=new Array(12).fill(1);let mode='title',grow=false,demo=false,pro=null,lap=0,tm=0,best=0,cnt=0,gateN=0,far=0,cmp=0,paused=false;
const bKey=()=>'setsugen-best'+(K.id==='s12'?'':'-'+K.id)+(CO.th?CO.sv+(dry?'-dry':''):'')+(real?'-real':CALM[CO.id]?'-calm':'');
const css=q=>'rgb('+q.map(v=>Math.round(255*Math.min(1,v)**(1/2.2)))+')';
function pick(i,quiet){i=(i+CARS.length)%CARS.length;useCar(CARS[i]);if(recOn&&hasRec(K.id))need(K.id);best=0;try{best=+localStorage.getItem(bKey())||0;localStorage.setItem('setsugen-car',K.id)}catch{}CARS.forEach((k,j)=>$('car'+j).setAttribute('aria-checked',j===i));longName($('carN'),nameOf(K));if(real)specUI();else{$('carU').textContent=K.sub+(K.ph.down>.004?'':'・ダウンフォース'+(K.ph.down>.0012?'大':K.ph.down>.00055?'中':'小'));$('carS').innerHTML=['速さ','グリップ','滑りやすさ'].map((t,j)=>`<span>${t}<i style="--v:${K.bars[j]}"></i></span>`).join('')}$('carB').textContent=`お手本 ${fmt(proT())}　${best?'自己ベスト '+fmt(best):'自己記録なし'}`;
 const L=PAINTS[K.id]||[],q=colOf(K);fineUI();$('paint').innerHTML=L.length?[K.col,...L].map((v,j)=>`<button role="radio" aria-label="色 ${j+1}" aria-checked="${j===q}"><i style="--c:${css(v)}"></i></button>`).join(''):''}
// the figures of the real car; what is not published is worked out by the same physics and marked so
function specUI(){const s=SPEC[K.id],f=figures(K),q=(v,u,c)=>c?`<b>約${v}${u}<em>計算</em></b>`:`<b>${v}${u}</b>`;$('carU').innerHTML=`${s.drv}<small>${s.ref}</small>`;
 $('carS').innerHTML=[['馬力',q((s.ps>=1000||s.id==='yaris'?'約':'')+s.ps,' PS')],['トルク',q((s.id==='f1'?'約':'')+s.nm,' Nm')],['重さ',q(s.kg,' kg')],['0-100',s.t0?q((s.tt?'約':'')+s.t0.toFixed(1),' 秒'):q(f.t0.toFixed(1),' 秒',1)],['最高速',s.vmax?q(s.vmax,' km/h'):q(Math.round(f.vmax/5)*5,' km/h',1)]].map(([t,v])=>`<span class="sp">${t}${v}</span>`).join('')}
function modeUI(){document.body.classList.toggle('real',real);[...$('mode').children].forEach((b,i)=>b.setAttribute('aria-checked',(i===1)===real));[...$('help').children].forEach((b,i)=>b.setAttribute('aria-checked',(i===0)===help));CARS.forEach((k,i)=>$('car'+i).textContent=nickOf(k));
 for(const b of document.querySelectorAll('[data-k=hand]'))b.textContent=real?'サイド':'ドリフト';$('keys').textContent=real?'車を選ぶ ←→　走る ↑↓←→ / WASD　サイドブレーキ Space　視点 V　コース復帰 R　音 M　一時停止 P　ゲームパッドも使えます':KEYS0}
function setReal(v){if(real===v)return;real=v;try{localStorage.setItem('setsugen-mode',v?'real':'arcade')}catch{}modeUI();pick(CARS.indexOf(K),1);place(TP())}
function setHelp(v){help=v;try{localStorage.setItem('setsugen-help',v?'1':'0')}catch{}modeUI()}
const KEYS0=$('keys').textContent;$('mode').onclick=e=>{const b=e.target.closest('button');if(b){setReal(b.id==='mR');b.blur()}};$('help').onclick=e=>{const b=e.target.closest('button');if(b)setHelp(b===$('help').children[0])};
$('paint').onclick=e=>{const b=e.target.closest('button');if(!b)return;paint[K.id]=[...$('paint').children].indexOf(b);try{localStorage.setItem('setsugen-paint',JSON.stringify(paint))}catch{}pick(CARS.indexOf(K))};
// showroom: drag to turn the car, a button (or a tap on the car) clears the menu away
{const t=$('title'),free=e=>showOn()&&!e.target.closest('button,a,.panel');addEventListener('pointerdown',e=>{if(!free(e)||shDrag)return;shDrag={id:e.pointerId,x:e.clientX,m:0,t:e.timeStamp};shV=0;shIdle=0});
 addEventListener('pointermove',e=>{if(shDrag?.id!==e.pointerId)return;const d=e.clientX-shDrag.x,k=5/Math.max(360,innerWidth);shDrag.x=e.clientX;shDrag.m+=Math.abs(d);shA-=d*k;const q=Math.max(.004,(e.timeStamp-shDrag.t)/1000);shDrag.t=e.timeStamp;shV=mix(shV,clamp(-d*k/q,-4,4),.5)});
 for(const n of['pointerup','pointercancel'])addEventListener(n,e=>{if(shDrag?.id!==e.pointerId)return;const s=shDrag;shDrag=null;if(e.timeStamp-s.t>80)shV=0;if(n==='pointerup'&&s.m<8&&document.body.classList.contains('look'))look(false)})}
const look=v=>{document.body.classList.toggle('look',v);$('bLook').textContent=v?'戻る':'車を見る'};$('bLook').onclick=e=>{look(!document.body.classList.contains('look'));e.currentTarget.blur()};
const fineUI=()=>{$('sFine').setAttribute('aria-pressed',fine);document.body.classList.toggle('fine',fine&&hasFine(K));if(!hasFine(K)||!fine)look(false)};$('sFine').onclick=()=>{fine=!fine;fineCut=blCut=false;heavy=0;under=4;shK=1;if(shw)shw.U.uBl.value=1;try{localStorage.setItem('setsugen-fine',fine?'1':'0')}catch{}useCar(K);fineUI()};
let fpsOn=false,fpN=0,fpT=0,fpW=0;const fpsUI=()=>{$('sFps').setAttribute('aria-pressed',fpsOn);$('fps').hidden=!fpsOn};try{fpsOn=localStorage.getItem('setsugen-fps')==='1'}catch{}fpsUI();$('sFps').onclick=()=>{fpsOn=!fpsOn;try{localStorage.setItem('setsugen-fps',fpsOn?'1':'0')}catch{}fpsUI()};
// frames in the last second, and the longest wait between two of them
function fps(raw){if(!fpsOn||raw>1)return;fpN++;fpT+=raw;fpW=Math.max(fpW,raw);if(fpT<1)return;$('fps').textContent=`${Math.round(fpN/fpT)} FPS　最長 ${Math.round(fpW*1000)} ms`;fpN=fpT=fpW=0}
$('aP').onclick=()=>pick(CARS.indexOf(K)-1);$('aN').onclick=()=>pick(CARS.indexOf(K)+1);
$('courses').innerHTML=COURSES.map((k,i)=>`<button id="course${i}" role="radio" aria-checked="${!i}"><b>${k.name}</b><small>${k.km}</small></button>`).join('');$('courses').onclick=e=>{const b=e.target.closest('button');if(b)chooseCourse(+b.id.slice(6))};
$('cars').innerHTML=CARS.map((k,i)=>`<button id="car${i}" role="radio">${k.nick||k.name}</button>`).join('');$('cars').onclick=e=>{const b=e.target.closest('button');if(b)pick(+b.id.slice(3))};
const list=$('fxL');list.innerHTML=FX.map((f,i)=>`<li><button id="fx${i}" aria-pressed="false" title="${f[1]}"><span class="num">${i+1}</span>${f[0]}</button></li>`).join('');
let tt;const toast=(a,b,ms=3600)=>{$('toB').textContent=a;$('toS').textContent=b;$('toast').classList.add('on');clearTimeout(tt);tt=setTimeout(()=>$('toast').classList.remove('on'),ms)};
function ui(){const n=on.reduce((a,b)=>a+b,0);on.forEach((v,i)=>$('fx'+i).setAttribute('aria-pressed',!!v));$('fxN').textContent=n+'/12';$('fxOpen').textContent=`効果 ${n}/12`;$('bNext').disabled=n>11;$('bNext').style.opacity=n>11?.5:1}
const setFx=(i,v)=>{on[i]=v;ui();v?toast(`${i+1}　${FX[i][0]}`,(isDry()&&FXD[i])||(CO.th&&FXN[i])||FX[i][1]):toast(FX[i][0],'外しました',1400)};
const next=()=>{const i=on.indexOf(0);if(i>=0){setFx(i,1);beep(660,.08)}},back=()=>{const i=on.lastIndexOf(1);if(i>=0)setFx(i,0)};
const all=()=>{const v=on.includes(0)?1:0;on.fill(v);ui();toast(v?'全部ON':'全部OFF','',1400)};
list.onclick=e=>{const b=e.target.closest('button');if(b){const i=+b.id.slice(2);setFx(i,on[i]?0:1);b.blur()}};
for(const[id,f]of[['bNext',next],['bBack',back],['bAll',all]])$(id).onclick=e=>{f();e.currentTarget.blur()};
$('fxOpen').onclick=()=>$('fx').classList.toggle('open');
function begin(g,d=false){finT=0;endRace();ghLoad();grow=g;demo=d;if(d)pro=mkPro(K,proV(K),K.hop);document.body.classList.toggle('demo',d);for(const k in inp)inp[k]=0;on.fill(g?0:1);ui();place(w.start+w.L-14);lap=0;tm=0;gateN=0;far=-14;mode='count';cnt=3.4;$('title').hidden=true;$('hud').hidden=false;audio();document.body.classList.toggle('solo',!g&&!d);if(d)toast('お手本走行',`${nameOf(K)}の限界走行。ラインとブレーキの位置に注目`,4200);if(g)toast('まずは素の状態から','最初のゲートで1つ目が加わります',3200)}
const panel=(id,v)=>{$(id).hidden=!v};$('goStep').onclick=()=>{panel('set',0);begin(true)};$('goAll').onclick=()=>begin(false);$('goPro').onclick=()=>{panel('set',0);begin(false,true)};$('bTry').onclick=()=>{$('toast').classList.remove('on');begin(false)};
const openSet=()=>{const m=mode!=='title',g=$('goPro').parentNode;g.hidden=g.previousElementSibling.hidden=$('lead').hidden=m;panel('set',1)};$('bSet').onclick=$('paSet').onclick=openSet;$('setX').onclick=()=>panel('set',0);
// a race with friends online keeps running behind the menu
const pause=v=>{if(mode==='title')return;const net=race?.net;paused=v&&!net;$('pause').hidden=!v;$('paT').textContent=net?'メニュー':'一時停止';$('bQuit').hidden=!!net;if(ac&&!net)v?ac.suspend():ac.resume()};$('bRes').onclick=()=>pause(false);$('bMenu').onclick=e=>{e.currentTarget.blur();pause($('pause').hidden)};
const home=()=>{const net=race?.net;endRace();$('pause').hidden=true;paused=false;ac?.resume();mode='title';demo=false;document.body.classList.remove('demo','solo');for(const k in inp)inp[k]=0;on.fill(1);ui();$('hud').hidden=true;$('title').hidden=false;$('count').textContent='';place(TP());pick(CARS.indexOf(K));return net};
const toTitle=$('bCar').onclick=$('resC').onclick=()=>{if(home())leaveRoom()};const again=()=>{const r=race;if(r.net){home();openRoom()}else beginRace(r.lv,r.o)};$('bQuit').onclick=()=>{pause(false);race?again():begin(grow,demo)};$('resA').onclick=again;
const lvl=v=>{$('level').hidden=!v;if(v){let i=1;try{i=+(localStorage.getItem('setsugen-level')??1)}catch{}$('lvS').textContent=`${CO.name}　${LAPS()}周　${pend?'2人 + CPU 3台':'5台'}`;($('lv'+i)||$('lv1')).focus({preventScroll:true})}};
$('lvB').innerHTML=LEVELS.map((l,i)=>`<button id="lv${i}"><b>${l.name}</b><small>${l.sub}</small></button>`).join('');$('goRace').onclick=()=>lvl(1);$('lvX').onclick=()=>{lvl(0);pend=null};
$('lvB').onclick=e=>{const b=e.target.closest('button');if(!b)return;audio();$('lvS').textContent='相手の車を準備中…';setTimeout(()=>{lvl(0);const o=pend;pend=null;beginRace(+b.id.slice(2),o||{})},40)};
let pend=null;
const KEY={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',Space:'hand',ShiftLeft:'boost',ShiftRight:'boost',KeyE:'boost',KeyX:'boost'},K2={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',Period:'hand',Slash:'boost',ShiftRight:'boost',NumpadEnter:'boost',Numpad0:'hand'},DG=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7','Digit8','Digit9','Digit0','Minus','Equal'];
const DLG=['level','friend','set','result'],keyOf=e=>split&&K2[e.code]?[inp2,K2[e.code]]:KEY[e.code]&&[inp,KEY[e.code]];
addEventListener('keydown',e=>{if(e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return;const d=DLG.find(i=>!$(i).hidden);if(d){if(e.code==='Escape'&&d!=='result')$({level:'lvX',friend:'frX',set:'setX'}[d]).click();return}if(mode==='title'){if(e.code==='ArrowLeft'||e.code==='ArrowRight'){pick(CARS.indexOf(K)+(e.code==='ArrowLeft'?-1:1));e.preventDefault()}if(e.code==='Enter'&&!$('goRace').disabled&&document.activeElement.tagName!=='BUTTON')lvl(1);return}
 const k=keyOf(e);if(k){k[0][k[1]]=1;e.preventDefault();return}if(e.code==='KeyC')cmp=1;if(e.repeat)return;if(demo&&e.code==='Enter'){if(!paused){e.preventDefault();begin(false)}return}
 if(e.code==='KeyV')setView(vw+1);else if(e.code==='KeyR'){if(!demo&&!race?.me.fin){const b=c.bo;place(c.idx);c.bo=b}}else if(e.code==='KeyM')mute();else if(e.code==='KeyP'||e.code==='Escape')pause($('pause').hidden);else if(grow&&!race){if(e.code==='KeyN')next();else if(e.code==='KeyB')back();else{const i=DG.indexOf(e.code);if(i>=0)setFx(i,on[i]?0:1)}}});
addEventListener('keyup',e=>{const k=KEY[e.code];if(k)inp[k]=0;const q=K2[e.code];if(q)inp2[q]=0;if(e.code==='KeyC')cmp=0});addEventListener('blur',()=>{for(const k in inp)inp[k]=inp2[k]=0;cmp=0});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!race?.net)pause(true)});
const isTouch=()=>{document.body.classList.add('touch');touchGas=1};if(touch)isTouch();addEventListener('touchstart',isTouch,{once:true,passive:true});
const TRI=['M16 4v16L5 12z','M8 4v16l11-8z'].map(d=>`<svg viewBox="0 0 24 24" fill="#fff"><path d="${d}"/></svg>`),
 // metal pedals with rubber grips: a wide one for the brake, a tall one for the throttle
 PEDAL=(w,h)=>{let s='';const n=Math.round((h-34)/17);for(let i=0;i<n;i++){const y=13+i*17;s+=`<rect x="13" y="${y}" width="${w-26}" height="9" rx="4.5" fill="#15181d"/><rect x="15" y="${y+1.2}" width="${w-30}" height="2" rx="1" fill="#ffffff2e"/>`}
  return`<svg class="pd" viewBox="0 0 ${w} ${h}"><rect x="1.5" y="1.5" width="${w-3}" height="${h-3}" rx="13" fill="none" stroke="#0d2036" stroke-width="3"/><rect x="6" y="6" width="${w-12}" height="${h-12}" rx="9" fill="none" stroke="#ffffff90" stroke-width="1.2"/>${s}</svg>`},
 PADS=[['left',TRI[0],'左'],['right',TRI[1],'右'],['hand','ドリフト'],['boost','ブースト'],['down',PEDAL(92,86)+'<span>ブレーキ</span>'],['up',PEDAL(72,118)+'<span>アクセル</span>']],WHL='<div class="sw" aria-label="ハンドル。指を置いた所を中心に左右へずらす"><small>指を置いて左右にずらす</small><i><u></u></i></div>',btn=l=>WHL+l.map(([k,t,a])=>`<button data-k="${k}"${a?` aria-label="${a}"`:''}>${t}</button>`).join('');
$('pad').innerHTML=btn(PADS);$('duo').innerHTML=[1,2].map(i=>`<div class="half"><div class="p num"><b><i>1</i>位</b><span></span></div><div class="t num">${i}P</div><div class="g"></div><div class="v num"><b>0</b><span>km/h</span><i class="bar bo"></i><i class="bar hy" hidden></i></div>${btn(PADS.slice(0,5))}</div>`).join('');const HALF=[...$('duo').children].map((e,k)=>({e,p:e.querySelector('.p i'),l:e.querySelector('.p span'),g:e.querySelector('.g'),v:e.querySelector('.v b'),b:e.querySelector('.bo'),h:e.querySelector('.hy')}));
let bt=0;const big=(k,t)=>{const g=HALF[k].g;g.textContent=t;g.classList.add('on')},flash=t=>{const f=$('flash');f.textContent=t;f.classList.remove('on');void f.offsetWidth;f.classList.add('on')};
for(const[box,q]of[[$('pad'),inp],[HALF[0].e,inp],[HALF[1].e,inp2]])for(const b of box.querySelectorAll('button')){const k=b.dataset.k,s=v=>e=>{e.preventDefault();q[k]=v;b.classList.toggle('on',!!v);if(v)try{b.setPointerCapture(e.pointerId)}catch{}};b.onpointerdown=s(1);b.onpointerup=b.onpointercancel=b.onlostpointercapture=s(0);b.oncontextmenu=e=>e.preventDefault()}
// steering by sliding: the spot where the thumb lands is straight ahead, and the distance from it is how far the wheel is turned
const SLD=['スライド','ボタン'],FEEL=[['ゆるやか',92],['標準',66],['クイック',44]];let sld=0,feel=1;try{sld=+localStorage.getItem('setsugen-steer')||0;feel=+(localStorage.getItem('setsugen-feel')??1);if(!FEEL[feel])feel=1}catch{}
const wheelOf=d=>{const a=Math.abs(d);return a<.06?0:Math.sign(d)*Math.min(1,(a-.06)/.94)**1.25};
const slides=[[$('pad'),inp],[HALF[0].e,inp],[HALF[1].e,inp2]].map(([box,q])=>{const z=box.querySelector('.sw'),bar=z.querySelector('i'),kn=z.querySelector('u');let id=null,x0=0,L=1;
 const set=v=>{q.left=Math.max(0,-v);q.right=Math.max(0,v)},end=e=>{if(e&&e.pointerId!==id)return;id=null;set(0);z.classList.remove('on');bar.style.cssText='';kn.style.transform=''};
 z.onpointerdown=e=>{e.preventDefault();if(id!==null)return;id=e.pointerId;try{z.setPointerCapture(id)}catch{}const b=z.getBoundingClientRect(),R=FEEL[feel][1];x0=e.clientX;L=Math.min(R,Math.max(24,x0-8));z.classList.add('on','used');bar.style.cssText=`left:${x0-b.left}px;top:${clamp(e.clientY-b.top,32,b.height-32)}px;bottom:auto`;set(0)};
 z.onpointermove=e=>{if(e.pointerId!==id)return;const R=FEEL[feel][1],d=e.clientX-x0,v=clamp(d/(d<0?L:R),-1,1);kn.style.transform=`translateX(${v*R}px)`;set(wheelOf(v))};
 z.onpointerup=z.onpointercancel=z.onlostpointercapture=end;z.oncontextmenu=e=>e.preventDefault();return end});
function setSteer(a,b){sld=a;feel=b;try{localStorage.setItem('setsugen-steer',a);localStorage.setItem('setsugen-feel',b)}catch{}for(const f of slides)f();document.body.classList.toggle('slide',!sld);document.body.style.setProperty('--sw',FEEL[feel][1]+'px');[...$('steer').children].forEach((x,i)=>x.setAttribute('aria-checked',i===sld));[...$('feel').children].forEach((x,i)=>{x.setAttribute('aria-checked',i===feel);x.disabled=!!sld})}
for(const[id,l,f]of[['steer',SLD,i=>setSteer(i,feel)],['feel',FEEL.map(q=>q[0]),i=>setSteer(sld,i)]]){$(id).innerHTML=l.map(t=>`<button class="chip" role="radio">${t}</button>`).join('');$(id).onclick=e=>{const b=e.target.closest('button');if(b)f([...$(id).children].indexOf(b))}}setSteer(sld,feel);
// ---------- view, two players on one screen, friends online ----------
let vw=0;try{vw=+localStorage.getItem('setsugen-view')||0}catch{}const VN=['標準','遠め','ボンネット'];$('view').innerHTML=VN.map(t=>`<button class="chip" role="radio">${t}</button>`).join('');
function setView(k){vw=k%3;try{localStorage.setItem('setsugen-view',vw)}catch{}[...$('view').children].forEach((b,i)=>b.setAttribute('aria-checked',i===vw));if(mode!=='title')toast('視点 '+VN[vw],'',900)}$('view').onclick=e=>{const b=e.target.closest('button');if(b)setView([...$('view').children].indexOf(b))};setView(vw);
$('sSnd').onclick=()=>{mute();$('sSnd').setAttribute('aria-pressed',!muted)};
const step2=(k,d)=>CARS[(CARS.indexOf(k)+d+CARS.length)%CARS.length],show=id=>{for(const i of['frA','frP','frN','frL'])$(i).hidden=i!==id;$('friend').hidden=false},press=(b,v)=>b.setAttribute('aria-pressed',!!v);
let k2=CARS[6]||CARS[0],mixC=false,catchUp=true;try{k2=CARS.find(k=>k.id===localStorage.getItem('setsugen-car2'))||k2}catch{}
const p2ui=()=>{$('p2N').textContent=nameOf(k2);press($('spC'),mixC);press($('spU'),catchUp);$('spK').textContent=document.body.classList.contains('touch')?'左が1P、右が2P。アクセルは自動です。':real?'1P: WASDで走る、Spaceでサイドブレーキ。2P: 矢印キー、「.」でサイドブレーキ。ゲームパッドは1台なら2P用。':'1P: WASDで走る、Spaceでドリフト、左Shiftでブースト。2P: 矢印キー、「.」でドリフト、「/」でブースト。ゲームパッドは1台なら2P用。';try{localStorage.setItem('setsugen-car2',k2.id)}catch{}};
$('goDuo').onclick=()=>NET.on?openRoom():show('frA');$('frS').onclick=()=>{p2ui();show('frP')};$('p2P').onclick=()=>{k2=step2(k2,-1);p2ui()};$('p2X').onclick=()=>{k2=step2(k2,1);p2ui()};$('spC').onclick=()=>{mixC=!mixC;p2ui()};$('spU').onclick=()=>{catchUp=!catchUp;p2ui()};
$('spG').onclick=()=>{audio();panel('friend',0);const o={split:1,k2,c2:k2===K&&PAINTS[k2.id]?(colOf(K)+1)%(PAINTS[k2.id].length+1):0,cu:catchUp};if(mixC){pend=o;lvl(1)}else setTimeout(()=>beginRace(-1,o),30)};
// --- the room
let raceN=0,busy=false,roomErr='';const NET=makeNet({peers:()=>roomUI(),link:()=>roomUI(),lost:()=>{roomErr='部屋との接続が切れました。もう一度入り直してください。';NET.leave();if(race?.net)home();if(!$('friend').hidden||mode==='title')askRoom()}});
const myCar=()=>({k:K.id,c:colOf(K),n:cleanName($('onName').value)||'プレイヤー'}),course=()=>({co:COURSES.indexOf(CO),dr:dry?1:0,tm:tod,rl:real?1:0});
try{$('onName').value=localStorage.getItem('setsugen-name')||''}catch{}
async function askRoom(){show('frN');const m=$('onM');m.textContent=roomErr||'接続を確認しています…';for(const i of['onNew','onJoin'])$(i).disabled=true;if(await NET.ready()){for(const i of['onNew','onJoin'])$(i).disabled=false;m.textContent=roomErr||'一人が部屋を作り、出てきた番号をもう一人が入れます。番号を伝えるあいだも、この画面を開いたままにしてください。'}else m.textContent='この開き方ではオンライン対戦につながりません。「この画面で2人」ならこのまま遊べます。';roomErr=''}
$('frO').onclick=()=>askRoom();
async function enter(code,make){if(busy)return;busy=true;audio();try{localStorage.setItem('setsugen-name',cleanName($('onName').value))}catch{}$('onM').textContent=make?'部屋を作っています…':'部屋に入っています…';raceN=0;
 raceN=0;try{await NET.join(code,make,{...myCar(),...(make?course():{}),r:make?1:0,g:0,f:null,s:null,go:null});if(!make){for(let i=0;i<12&&!NET.list().some(p=>p.host);i++)await new Promise(r=>setTimeout(r,400));if(!NET.list().some(p=>p.host)){await NET.leave();$('onM').textContent=`${code}番の部屋が見つかりません。番号を確かめてください。`;busy=false;return}if(NET.list().length>2&&NET.order().length>4){await NET.leave();$('onM').textContent='この部屋は満員です。';busy=false;return}}busy=false;openRoom()}catch(e){busy=false;await NET.leave();$('onM').textContent=e?.say||'つながりませんでした。電波を確かめて、少し待ってからもう一度試してください。'}}
$('onNew').onclick=()=>enter(String(1000+Math.floor(Math.random()*9000)),true);$('onJoin').onclick=()=>{const v=$('onCode').value.replace(/[０-９]/g,d=>String.fromCharCode(d.charCodeAt(0)-65248)).replace(/\D/g,'');v.length===4?enter(v,false):$('onM').textContent='4けたの番号を入れてください。'};$('onCode').onkeydown=e=>{if(e.key==='Enter')$('onJoin').click()};
const openRoom=()=>{show('frL');NET.put({r:NET.host||sameCourse()?1:0,s:null,f:null,g:0});roomUI()},leaveRoom=()=>{NET.leave();panel('friend',0)};
const sameCourse=()=>{const q=NET.room(),m=course();return!q||q.co===m.co&&(q.dr===m.dr||!q.co)&&q.tm===m.tm&&q.rl===m.rl};
function roomUI(){if(!NET.on)return;NET.lead();const L=NET.list();if(mode==='title'&&!NET.host)followHost();
 if(!$('friend').hidden&&!$('frL').hidden){$('lbC').textContent=NET.code;$('lbN').textContent=nameOf(K);$('lbL').innerHTML=[`<li class="me"><b>${esc(myCar().n)}(あなた)</b><span>${esc(nameOf(K))}</span></li>`,...L.map(p=>`<li><b>${esc(p.name)}</b><span>${esc(nameOf(CARS.find(k=>k.id===p.car)||CARS[0]))}${p.ready?'':'　準備中'}${p.lag?`　${Math.round(p.lag)}ms`:''}</span></li>`)].join('');
  for(const i of['lbO','lbD','lbR','lbT','lbU','lbG'])$(i).disabled=!NET.host;$('lbO').textContent=CO.name;$('lbD').textContent=real?'リアル':'アーケード';$('lbR').textContent=dry?'乾燥':'雨上がり';$('lbR').hidden=!CO.th;$('lbT').textContent=TODS[tod];press($('lbU'),catchUp);const ok=L.length&&L.every(p=>p.ready&&p.lag!==undefined);$('lbG').hidden=!NET.host;$('lbG').disabled=!ok;$('lbM').textContent=!L.length?'友達にこの番号を伝えてください。入ってくると、ここに名前が出ます。':!ok?'全員の準備を待っています…':NET.host?'そろいました。スタートを押すと始まります。':'部屋を作った人がスタートを押すと始まります。'}
 const g=!NET.host&&NET.go();if(g&&g.n!==raceN&&mode==='title'&&g.at-now()>-1500&&sameCourse())netRace(g)}
function followHost(){const q=NET.room();if(!q)return;if(!sameCourse()){NET.put({r:0});if(real!==!!q.rl)setReal(!!q.rl);if(COURSES[q.co]!==CO)useCourse(q.co);if(dry!==!!q.dr&&q.co)setDry(!!q.dr);if(tod!==q.tm)setTod(q.tm);NET.put({r:1})}}
function netRace(g){raceN=g.n;panel('friend',0);panel('set',0);NET.put({f:null,s:null,g:g.n,r:0});audio();catchUp=!!g.cu;beginRace(-1,{cu:g.cu,net:{n:g.n,at:g.at,order:g.o,me:NET.me,list:NET.list(),name:myCar().n}})}
$('lbG').onclick=()=>{const g={n:raceN+1,t:now()+5200,o:NET.order(),cu:catchUp?1:0,...course()};NET.put({go:g});netRace({...g,at:g.t})};
const lbCar=d=>{pick(CARS.indexOf(K)+d);NET.put(myCar());roomUI()},host=f=>()=>{f();NET.put(course());roomUI()};$('lbP').onclick=()=>lbCar(-1);$('lbX').onclick=()=>lbCar(1);$('lbO').onclick=host(()=>useCourse((COURSES.indexOf(CO)+1)%COURSES.length));$('lbD').onclick=host(()=>setReal(!real));$('lbR').onclick=host(()=>setDry(!dry));$('lbT').onclick=host(()=>setTod((tod+1)%3));$('lbU').onclick=()=>{catchUp=!catchUp;roomUI()};
$('frX').onclick=()=>{if(!$('frL').hidden)leaveRoom();if($('frP').hidden&&$('frN').hidden||!$('frL').hidden)panel('friend',0);else show('frA')};

// ---------- sound ----------
let ac,au,muted=false;
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext);const g=ac.createGain();g.gain.value=.5;g.connect(ac.destination);const n=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const ns=(t,f,q)=>{const s=ac.createBufferSource();s.buffer=n;s.loop=true;const b=ac.createBiquadFilter();b.type=t;b.frequency.value=f;b.Q.value=q;const v=ac.createGain();v.gain.value=0;s.connect(b).connect(v).connect(g);s.start();return{b,v}};
 const lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=500;lp.Q.value=2;const ev=ac.createGain();ev.gain.value=0;lp.connect(ev).connect(g);const os=[[1,'sawtooth',0],[.5,'square',0],[2.01,'sawtooth',0]].map(([m,t,v])=>{const o=ac.createOscillator(),q=ac.createGain();o.type=t;q.gain.value=v;o.connect(q).connect(lp);o.start();return[o,m,q]});
 au={g,lp,ev,os,n,snow:rolling(ac,g),wind:ns('lowpass',500,.4),nos:ns('bandpass',1500,.7),scrub:ns('bandpass',900,1.2),sq:squeal(g,n),rv:rivalVoice(g),mg:motor(g)};const A=au;A.ls={};A.lw={};skid(ac,g).then(s=>A.sk=s,()=>{})}catch{}}
// engine from real recordings, where there is one for the car; the other choice is the synthesised engine
let recOn=true,eVox=null,tryT=0;try{recOn=localStorage.getItem('setsugen-rec')!=='0'}catch{}
const recUI=()=>{$('sRec').setAttribute('aria-pressed',recOn);$('sSyn').setAttribute('aria-pressed',!recOn);$('sndC').innerHTML=CREDIT};const setRec=v=>{recOn=v;try{localStorage.setItem('setsugen-rec',v?'1':'0')}catch{}recUI();listen()};
function voice(){let id=recOn&&hasRec(K.id)?K.id:null;if(id&&!ready(id)){need(id);id=null}if((eVox?.id||null)!==id){eVox?.stop();eVox=id?recVoice(ac,au.ev,id,au.n):null}return eVox}
// try the sound in the settings: through three gears and off the throttle
async function listen(){audio();if(!au)return;if(!hasRec(K.id))toast('この車の録音はありません','どちらを選んでも同じ音です',2600);else if(recOn&&!ready(K.id))await need(K.id);const was=mode!=='title'&&paused;ac.resume();clearInterval(tryT);const t0=performance.now(),k0=au.ev.gain.value;
 tryT=setInterval(()=>{const t=(performance.now()-t0)/1e3,s=t<.5?0:t-.5,g=Math.floor(s/1.6),x=s/1.6%1,end=s>=4.8;engine(t<.5?.12:end?Math.max(.12,1-(s-4.8)*.7):g?.58+.42*x:.14+.86*x**.8,end||t<.5?0:x>.965?0:1,ac.currentTime);if(s>6){clearInterval(tryT);tryT=0;au.ev.gain.setTargetAtTime(mode==='title'?0:k0,ac.currentTime,.1);if(was&&paused)setTimeout(()=>paused&&ac.suspend(),300)}},16)}
$('sRec').onclick=()=>setRec(true);$('sSyn').onclick=()=>setRec(false);$('sTry').onclick=()=>listen();
function engine(r,gas,t){const q=voice(),f=38+r*125;au.os.forEach(([o,m,v],i)=>{o.frequency.setTargetAtTime(f*m*K.snd[0]*(K.pitch||1),t,.03);v.gain.setTargetAtTime(q?0:K.snd[i+1],t,.05)});au.lp.frequency.setTargetAtTime((280+r*1500+gas*900)*(K.pitch?1.7:1),t,.05);q?.set(r,gas,t);if((shiftT-=1/60)<=0)au.ev.gain.setTargetAtTime(.10+gas*.10,t,.03)}
const mute=()=>{muted=!muted;if(au)au.g.gain.value=muted?0:.5;toast(muted?'音 OFF':'音 ON','',900)};
let shiftT=0;
// exhaust crackle on an upshift
function crack(){const o=ac.createOscillator(),v=ac.createGain(),t=ac.currentTime;o.type='square';o.frequency.setValueAtTime(150,t);o.frequency.exponentialRampToValueAtTime(48,t+.07);v.gain.setValueAtTime(.10,t);v.gain.exponentialRampToValueAtTime(.001,t+.09);o.connect(v).connect(au.lp);o.start();o.stop(t+.1)}
function beep(f,t){if(!au)return;const o=ac.createOscillator(),v=ac.createGain();o.frequency.value=f;v.gain.setValueAtTime(.16,ac.currentTime);v.gain.exponentialRampToValueAtTime(.001,ac.currentTime+t+.12);o.connect(v).connect(au.g);o.start();o.stop(ac.currentTime+t+.15)}
// engine of the nearest rival, from the side it is on
function rivalVoice(out){const o=ac.createOscillator(),f=ac.createBiquadFilter(),v=ac.createGain(),p=ac.createStereoPanner?.();o.type='sawtooth';f.type='lowpass';f.frequency.value=700;v.gain.value=0;o.connect(f).connect(v);p?v.connect(p).connect(out):v.connect(out);o.start();return{o,v,p}}
// tyre squeal: a rough, wavering tone rather than plain noise
// the whine of the electric motor
function motor(out){const o=ac.createOscillator(),v=ac.createGain();o.type='triangle';v.gain.value=0;o.connect(v).connect(out);o.start();return{o,v}}
function squeal(out,n){const o=ac.createOscillator(),o2=ac.createOscillator(),j=ac.createBufferSource(),jl=ac.createBiquadFilter(),jg=ac.createGain(),b=ac.createBiquadFilter(),v=ac.createGain();o.type='sawtooth';o2.type='triangle';j.buffer=n;j.loop=true;jl.type='lowpass';jl.frequency.value=38;jg.gain.value=420;
 b.type='bandpass';b.frequency.value=1250;b.Q.value=1.4;v.gain.value=0;j.connect(jl).connect(jg);jg.connect(o.frequency);jg.connect(o2.frequency);o.connect(b);o2.connect(b);b.connect(v).connect(out);for(const s of[o,o2,j])s.start();return{o,o2,b,v}}
function sound(gas){if(!au||ac.state!=='running')return;const t=ac.currentTime,s=sv(c);au.g.gain.setTargetAtTime(muted||showOn()&&!tryT?0:.5,t,.06);{let r=null;if(race)for(const q of race.riv)if(!r||q.D<r.D)r=q;au.rv.v.gain.setTargetAtTime(r?.11/(1+(r.D/11)**2):0,t,.08);if(r){au.rv.o.frequency.setTargetAtTime((42+r.c.rpm*135)*r.K.snd[0]*(r.K.pitch||1),t,.05);const dx=r.c.x-cam.position.x,dz=r.c.z-cam.position.z;au.rv.p?.pan.setTargetAtTime(clamp(-(dx*Math.cos(V.a)-dz*Math.sin(V.a))/12,-.8,.8),t,.08)}}if(!tryT)engine(c.rpm,gas,t);const bs=Math.max(c.bs||0,split&&race?race.p2.c.bs||0:0);au.nos.v.gain.setTargetAtTime(bs*.20,t,.06);{const m=K.ph.hy?(c.hs||0)*.030+(c.hr>.1?.016:0):0;au.mg.v.gain.setTargetAtTime(m,t,.05);if(m)au.mg.o.frequency.setTargetAtTime(700+s*34,t,.05)}au.nos.b.frequency.setTargetAtTime(900+bs*1500+s*8,t,.1);
 // loose ground: gravel or snow, its recording fetched when first needed
 const lk=CO.th||CO.gr?'gravel':'snow';if(!au.lw[lk]){au.lw[lk]=1;const A=au;slide(ac,A.g,lk).then(v=>A.ls[lk]=v,()=>{})}
 au.snow.v.gain.setTargetAtTime(c.air>.05?0:clamp(s/40)*(CO.gr?.19:.13)+clamp(Math.abs(c.slip)*2.2)*clamp(s/8)*(tar()?.10:au.ls[lk]?.05:.26)+c.surf*clamp(s/12)*.2,t,.05);au.snow.b.frequency.setTargetAtTime(750+Math.min(s,80)*8,t,.1);au.snow.s.playbackRate.setTargetAtTime(.72+Math.min(s,80)*.007,t,.1);au.wind.v.gain.setTargetAtTime(clamp(s/45)**2*.22,t,.1);
 // the tyres speak up as they near the limit: a squeal on asphalt (softer when wet), a deep scrub on snow and grass
 const e=c.air>.05?0:ss(1,2,c.edge||0),h=tar()?1-clamp(c.surf*2):0,f0=690+e*150+s*2.2;au.sq.o.frequency.setTargetAtTime(f0,t,.06);au.sq.o2.frequency.setTargetAtTime(f0*1.52,t,.06);
 au.sk?.set(e*h,s,!dry,t);au.sq.v.gain.setTargetAtTime(au.sk?0:e*h*(dry?.21:.15),t,.05);au.scrub.b.frequency.setTargetAtTime(h>.5?760:300+e*160,t,.05);au.scrub.v.gain.setTargetAtTime(e*(h>.5?(dry?.025:.09):au.ls[lk]?0:.95),t,.05);
 {const a=c.air>.05?0:(1-h)*clamp(.75*e+.35*clamp(Math.abs(c.slip)*2.2)*clamp(s/8)),soft=w.gravel?w.gravel(c.x,c.z):0;for(const n in au.ls)au.ls[n].set(n===lk?a:0,s,tar()?soft:CO.gr?(dry?1:.5):1,t)}}

// ---------- HUD ----------
const fmt=t=>`${t/60|0}:${(t%60).toFixed(1).padStart(4,'0')}`,mp=$('map').getContext('2d');let mk=1,mox=0,moz=0,mpath=null;const mx=x=>(x-mox)*mk+124,mz=z=>(z-moz)*mk+124;
function fitMap(){let a=1e9,b=-1e9,e=1e9,f=-1e9;for(let i=0;i<w.L;i+=8){a=Math.min(a,w.rx[i]);b=Math.max(b,w.rx[i]);e=Math.min(e,w.rz[i]);f=Math.max(f,w.rz[i])}mox=(a+b)/2;moz=(e+f)/2;mk=218/Math.max(b-a,f-e);mpath=new Path2D;for(let i=0;i<w.L;i+=12)mpath.lineTo(mx(w.rx[i]),mz(w.rz[i]));if(!w.goal)mpath.closePath()}fitMap();
// a long name has one place to break, smaller letters, and a short form for the standings while driving
function nick(r){return r.K&&r.name===nameOf(r.K)?nickOf(r.K):r.name}
function longName(e,n){e.innerHTML=n.replace('ランサー','ランサー<wbr>');e.classList.toggle('long',n.length>12)}
function raceHud(){const S=standing(),p=S.indexOf(race.me),a=S[p-1],b=S[p+1],gap=(x,y)=>(Math.abs(x.far-y.far)/Math.max(y.c.u,8)).toFixed(1);if(race.me.fin)$('tNow').textContent=fmt(race.me.fin);$('tLap').textContent=race.n>1?`${race.lap+1}/${race.n}周`:`残り ${Math.max(0,(w.run-Math.max(far,0))/1000).toFixed(1)} km`;
 $('posN').textContent=p+1;$('posA').textContent='/'+S.length;$('posG').innerHTML=(a?`<span>前 ${esc(nick(a))} ${gap(a,race.me)}秒</span>`:'')+(b?`<span>後 ${esc(nick(b))} ${gap(race.me,b)}秒</span>`:'')}
function duoHud(){const S=standing();[race.me,race.p2].forEach((r,k)=>{const h=HALF[k];h.p.textContent=S.indexOf(r)+1;h.l.textContent=race.n>1?`${Math.min(race.n,Math.floor(Math.max(r.far,0)/w.run)+1)}/${race.n}周　${fmt(r.fin||tm)}`:`残り ${Math.max(0,(w.run-Math.max(r.far,0))/1000).toFixed(1)} km`;h.v.textContent=Math.round(sv(r.c)*3.6);h.b.style.setProperty('--r',(r.c.bo||0).toFixed(2));h.h.hidden=!r.K.ph.hy;h.h.style.setProperty('--r',(r.c.hb??1).toFixed(2));h.h.classList.toggle('go',!!r.c.hon);h.h.classList.toggle('chg',r.c.hr>.1);h.b.classList.toggle('go',!!r.c.bon);h.b.classList.toggle('full',r.c.bo>.98)})}
let secN='',over=false;function hud(){if(split&&race)duoHud();{const g=$('gear'),t=c.u<-.5?'R':gearN;if(g.textContent!=t)g.textContent=t;g.classList.toggle('red',c.rpm>.93)}if(race){const b=$('bst');b.style.setProperty('--r',(c.bo||0).toFixed(2));b.classList.toggle('go',!!c.bon);b.classList.toggle('full',c.bo>.98)}$('tNow').textContent=fmt(Math.max(tm,0));if(race)raceHud();else $('tLap').textContent=`${w.goal?`残り ${Math.max(0,(w.run-Math.max(far,0))/1000).toFixed(1)} km`:lap+1+'周目'}${demo?'　お手本':grow?'':'\nお手本 '+fmt(proT())+(best?'\nベスト '+fmt(best):'')}`;$('hyb').hidden=!K.ph.hy;if(K.ph.hy){const b=$('hyb');b.style.setProperty('--r',(c.hb??1).toFixed(2));b.classList.toggle('go',!!c.hon);b.classList.toggle('chg',c.hr>.1)}$('spd').textContent=Math.round(sv(c)*3.6);$('rpm').style.setProperty('--r',c.rpm.toFixed(2));
 mp.clearRect(0,0,248,248);mp.lineJoin='round';for(const[l,s]of(CO.th?[[9,'#0d2036aa'],[3.5,'#fff']]:[[13,'#0d2036aa'],[5,'#fff']])){mp.lineWidth=l;mp.strokeStyle=s;mp.stroke(mpath)}
 if(w.sections){let q=w.sections.at(-1);for(const o of w.sections)if(o[0]<=c.idx)q=o;if(secN!==q[2]){secN=q[2];$('sec').innerHTML=`<b>${q[1]}</b><span>${q[2]}</span>`}}
 if(!race)GATES.forEach((g,k)=>{mp.fillStyle=on[k]?'#e5261c':'#8fa5bd';mp.beginPath();mp.arc(mx(w.rx[g]),mz(w.rz[g]),6,0,7);mp.fill()});if(race)for(const r of race.riv){mp.fillStyle=r.kind==='p2'?'#3ba0ff':r.kind?'#5fd0ff':'#ffd23c';mp.strokeStyle='#0d2036';mp.lineWidth=3;mp.beginPath();mp.arc(mx(r.c.x),mz(r.c.z),8,0,7);mp.fill();mp.stroke()}if(ghMesh?.visible){mp.fillStyle='#5fd0ff';mp.strokeStyle='#0d2036';mp.lineWidth=3;mp.beginPath();mp.arc(mx(ghMesh.position.x),mz(ghMesh.position.z),7,0,7);mp.fill();mp.stroke()}mp.fillStyle='#e5261c';mp.strokeStyle='#fff';mp.lineWidth=4;mp.beginPath();mp.arc(mx(c.x),mz(c.z),10,0,7);mp.fill();mp.stroke();
 let q=null,qd=1e9;for(const o of w.notes){const d=((o.s-c.idx)%w.L+w.L)%w.L,ins=((c.idx-o.s)%w.L+w.L)%w.L<(o.e-o.s)*.55;if(ins){q=o;qd=0;break}if(d<qd&&d<60+Math.max(c.u,0)*2.6){q=o;qd=d}}
// advise the speed of the bend that matters next, in red when braking is overdue; drifting scrubs speed by itself, so it is given more room
 let vs=0;if(mode==='run'&&!demo){const S=safeSpeed(),i=w.at(c.idx+Math.round(Math.max(c.u,0)*.3)),lim=S.a[i],j=S.k[i];over=!demo&&c.u>lim*(c.df>.5?1.12:1)+(over?.3:1.8);const d=((j-c.idx)%w.L+w.L)%w.L;
  if(over||q||d<60+c.u*2.6){vs=S.v[j];const o=w.notes.find(o=>{const x=((j-o.s+10)%w.L+w.L)%w.L;return x<=o.e-o.s+20});if(o){const f=((o.s-c.idx)%w.L+w.L)%w.L;q=o;qd=f<w.L/2?f:0}else if(S.v[j]<66){q={dir:Math.sign(w.kap[j])||1,g:6};qd=d}else if(q){vs=99;for(let x=q.s;x<=q.e;x++)vs=Math.min(vs,S.v[w.at(x)])}}
  if(vs>=70)vs=0}else over=false;
 document.body.classList.toggle('over',over);
 const n=$('note');n.style.opacity=q&&mode==='run'?1:0;if(q){bend(q.dir,q.g);$('noteT').textContent=(q.dir>0?'右 ':'左 ')+q.g+(q.long?' 長い':'');$('noteD').textContent=over?'減速':['','ヘアピン級','きつい','中速','やや速い','高速','全開'][q.g];
  const m=$('noteM'),d=qd>5?Math.round(qd/10)*10||10:0;if(m.d!==d){m.d=d;m.className=d?'':'in';m.innerHTML=d?d+'<i>m先</i>':'カーブ中'}$('noteK').textContent=vs?`${Math.floor(vs*3.6/5)*5}km/hまで`:''}}
// the arrow of the pace note, drawn like a road sign: up the road, round the bend by its real sharpness, and a big head
let bendK=0;function bend(s,k){if(bendK===s*k)return;bendK=s*k;const[b,r,a,t]={1:[165,10,26,9],2:[125,11,24,8],3:[92,12,22,8],4:[64,17,18,7],5:[42,24,15,6],6:[24,34,13,5]}[k],B=b*Math.PI/180,P=[[0,0],[0,-a]];for(let i=1;i<=14;i++){const q=B*i/14;P.push([s*r*(1-Math.cos(q)),-a-r*Math.sin(q)])}
 const e=P.at(-1),d=[s*Math.sin(B),-Math.cos(B)],n=[-d[1],d[0]],f=[e[0]+d[0]*t,e[1]+d[1]*t],H=[[f[0]+n[0]*11,f[1]+n[1]*11],[f[0]+d[0]*15,f[1]+d[1]*15],[f[0]-n[0]*11,f[1]-n[1]*11]];P.push([f[0]+d[0],f[1]+d[1]]);
 const A=[...P.map(p=>[p[0]-4,p[1]]),...P.map(p=>[p[0]+4,p[1]]),...H],x=A.map(p=>p[0]),y=A.map(p=>p[1]),x0=Math.min(...x),x1=Math.max(...x),y0=Math.min(...y),y1=Math.max(...y),z=Math.min(1.15,50/Math.max(x1-x0,y1-y0)),M=p=>`${(32+(p[0]-(x0+x1)/2)*z).toFixed(1)} ${(32+(p[1]-(y0+y1)/2)*z).toFixed(1)}`;
 $('noteP').setAttribute('d','M'+P.map(M).join('L'));$('noteH').setAttribute('d','M'+H.map(M).join('L')+'Z')}

// ---------- per-frame update ----------
const toView=k=>{V=VW[k];cam=V.cam;if(V.car)car=V.car};let gearN=1;let ex=0;const pd={g:0,b:0,s:0};
// the camera of the view in use, behind the car in use
// the near chase camera: low and a little further back, through a longer lens, so that a car looks as wide and low as it is. The title and the far view keep the older, higher one
const CH={h:1.5,d:6,f:46,l:1},CH0={h:1.95,d:5.7,f:55,l:1.02};
// on the narrow rally roads the camera stays between the walls, and so does the line from it to the car: it is moved across the road, not along it.
// loose: 0..1, in the slow turns round the car (start, finish) only the stone walls count, and low rails do not
const inRoad=(p,loose)=>{let lim=0,l=0,nx=0,nz=0;const at=(x,z)=>{let b=c.idx,m=1e9;for(let k=-16;k<=10;k++){const j=w.at(c.idx+k),q=(w.rx[j]-x)**2+(w.rz[j]-z)**2;if(q<m){m=q;b=j}}
  let t=(x-w.rx[b])*w.tx[b]+(z-w.rz[b])*w.tz[b];const a=t<0?w.at(b-1):b,e=w.at(a+1);t=clamp(t<0?1+t:t);const tx=mix(w.tx[a],w.tx[e],t),tz=mix(w.tz[a],w.tz[e],t),q=Math.hypot(tx,tz)||1;nx=-tz/q;nz=tx/q;l=(x-mix(w.rx[a],w.rx[e],t))*nx+(z-mix(w.rz[a],w.rz[e],t))*nz;
  lim=mix(w.hw[a]+w.rl[a],w.hw[e]+w.rl[e],t)+(loose?loose*(1-(w.wall?w.wall(b,Math.sign(l)):0))*5:0)};
 const fit=(f,g,r)=>{at(c.x+(p.x-c.x)*f,c.z+(p.z-c.z)*f);const q=Math.abs(l)-(lim-g-r);if(q>0){const k=Math.sign(l)*(q-(r?r*(1-Math.exp(-q/r)):0))/Math.max(f,.5);p.x-=nx*k;p.z-=nz*k}};
 fit(1,1.2,.6);
 // a car across the road leaves little room behind it: step back along the road
 {const i=c.idx,dx=p.x-c.x,dz=p.z-c.z,u=dx*w.tx[i]+dz*w.tz[i],v=dz*w.tx[i]-dx*w.tz[i],o=Math.sqrt(Math.max(0,20-v*v));if(Math.abs(u)<o){const k=clamp(u/1.2,-1,1)*o-u;if(k*u>0){p.x+=w.tx[i]*k;p.z+=w.tz[i]*k;fit(1,1.2,0)}}}
 for(let n=0;n<2;n++){fit(.35,.1,0);fit(.55,.35,0);fit(.78,.7,0)}fit(1,1.15,0);return p},cp0={x:0,z:0};
function chase(dt){const ch=mode==='title'||vw?CH0:CH;w.hint=c.idx;
 // chase camera: trails the direction of travel, so drifts show the flank of the car
 const s=c.u,as=Math.abs(s);let hd=c.yaw;if(as>4&&s>0){let a=Math.atan2(c.vx,c.vz)-c.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));hd+=a*.55}
 if(!V.i){V.a=hd;V.i=1;V.P.set(0,0,0)}let da=hd-V.a;da=Math.atan2(Math.sin(da),Math.cos(da));V.a+=da*(1-Math.exp(-dt*5.2));
 const port=cam.aspect<.95,fin=race&&(k=>k?.fin?ss(0,3,tm-k.fin):0)(V===VW[1]?race.p2:race.me),orb=mode==='title'?2.35+Math.sin(U.uTime.value*.12)*.45:mode==='count'&&!calm?-2.5*ss(1.05,3.4,cnt):fin&&!calm?fin*(tm*.35%6.283):0,ds=ch.d+(port?.9:0)+(K.cam||0)+clamp(as/45)*.9+(mode==='title'?(port?2.4:1.1):vw===1?1.9:0),h=ch.h+(port?.35:0)-(mode==='title'?.95:0)+(vw===1&&mode!=='title'?.5:0),fa=V.a+orb;cp0.x=c.x-Math.sin(fa)*ds;cp0.z=c.z-Math.cos(fa)*ds;if(CO.hub&&mode!=='title')inRoad(cp0,Math.min(1,Math.abs(orb)*2));const px=cp0.x,pz=cp0.z;
 const ty=Math.max(car.position.y+h,w.height(px,pz)+.75);if(!V.P.y&&!V.P.x)V.P.set(px,ty,pz);V.P.x=px;V.P.z=pz;V.P.y+=(ty-V.P.y)*(1-Math.exp(-dt*9));
 const la=2.2+clamp(as/30)*2;V.Lk.set(c.x+Math.sin(V.a)*la,mix(V.P.y-h,car.position.y,.6)+ch.l,c.z+Math.cos(V.a)*la);
 if(mode==='title'){const q=!port&&(innerHeight<=620||innerWidth<=1000)?1.05:0;V.Lk.set(c.x-Math.cos(fa)*q,car.position.y-(port?1.45:.95),c.z+Math.sin(fa)*q)}else if(orb){const m=Math.min(1,Math.abs(orb)*1.6);V.Lk.lerp(tv.set(c.x,car.position.y+.7,c.z),m)}V.shake*=Math.exp(-dt*5);const sk=calm?0:V.shake*.22+clamp((as-20)/30)*.010+c.surf*clamp(as/20)*.03,t9=U.uTime.value;
 cam.position.set(V.P.x+Math.sin(t9*41)*sk,V.P.y+Math.sin(t9*53+1)*sk,V.P.z+Math.sin(t9*47+2)*sk);cam.lookAt(V.Lk);cam.rotateZ(clamp(c.w*.018,-.03,.03));
 if(vw===2&&mode==='run'&&!fin){car.updateMatrixWorld();cam.position.set(0,...(K.eye||[K.id==='f40'?1.02:1.13,.52])).applyMatrix4(car.matrixWorld);V.Lk.set(0,K.eye?.45:.86,9).applyMatrix4(car.matrixWorld);cam.lookAt(V.Lk)}
 const fv=ch.f+(port?15:0)+clamp(as/42)**1.5*15+(c.bs||0)*9+(vw===2?6:0);V.fx=(V.fx||0)+((c.bs||0)-(V.fx||0))*Math.min(1,dt*6);cam.fov+=(fv-cam.fov)*Math.min(1,dt*4);cam.updateProjectionMatrix();cam.updateMatrixWorld();
 if(dt>0){V.v.copy(cam.position).sub(V.last).divideScalar(dt);if(V.v.length()>90)V.v.set(0,0,0)}V.last.copy(cam.position);}
const setCount=t=>{$('count').textContent=split?'':t;if(split)for(const h of HALF){if(t!=='')h.g.textContent=t;h.g.classList.toggle('on',t!=='')}};
function update(dt){pads();if(gpI[0]?.st&&!gpI.st)pause($('pause').hidden);gpI.st=gpI[0]?.st;if(race?.net&&mode==='count')cnt=Math.max(.001,(race.net.at-now())/1e3);
 const live=mode==='run';let I=demo&&live?pro(c):mode==='title'?auto():live?(DBG.auto?auto():drive(0)):{steer:0,gas:0,brake:1,hand:1};
 if(mode==='count'){const a=Math.ceil(cnt);cnt-=dt;const b=Math.ceil(cnt);if(a!==b&&b>0&&b<4)beep(440,.12);if(cnt<=0){mode='run';beep(880,.4);setCount('GO');setTimeout(()=>setCount(''),700)}else setCount(cnt<3?b:'')}
 let p0=c.idx;ex=Math.min(ex+dt,.1);while(ex>=1/120){if(demo&&live&&!finT)I=pro(c);if(race?.me.auto)I=park(race.me,race.me.auto(c,{off:0,k:.7,vmax:runOut(race.me)}));if(finT)I={steer:auto().steer,gas:0,brake:c.u>1?.7:0,hand:0};if(mode!=='count'){if(race)nitro(1/120,I);step(1/120,I)}else c.y=w.height(c.x,c.z);if(race)raceStep(1/120);ex-=1/120}
 const s=c.u,as=Math.abs(s);
 if(live){tm=race?.net?Math.max(tm,(now()-race.net.at)/1e3-owed):tm+dt;let dl=c.idx-p0;if(dl>w.L/2)dl-=w.L;if(dl<-w.L/2)dl+=w.L;far+=dl;
  if(race){raceTick();if(race?.net)NET.send(c,far,(I.brake>.1?1:0)|(c.bon?2:0)|(I.gas?4:0),c.rpm)}const g=gateN<12?rel(GATES[gateN]):0;if(!race&&gateN<12&&far-lap*w.run>=g){if(grow&&!on[gateN])setFx(gateN,1),beep(720,.1);gateN++}
  if(!race&&!finT&&far>=(lap+1)*w.run&&gateN>=12){const nb=!demo&&(!best||tm<best);if(nb){best=tm;if(!grow){ghSave();ghLoad()}try{localStorage.setItem(bKey(),tm)}catch{}}toast(w.goal?`ゴール　${fmt(tm)}`:`${lap+1}周目　${fmt(tm)}`,demo?w.goal?'このあとスタートに戻ります':(lap?'勢いをつけた1周のお手本タイム':'止まった状態からの1周。次の周はさらに速くなります'):nb?'ベストタイム更新':`ベストまで +${(tm-best).toFixed(1)}秒`,5000);lap++;beep(990,.5);if(w.goal)finT=5;else{tm=0;rec=[];gateN=0}}
  if(finT&&(finT-=dt)<=0){begin(false,demo);return}
  if(c.df>.5)I={...I,gas:c.thr}; // sound, spray and wheelspin follow the automatic foot
  if(I.gas&&as<1.2)c.stuck+=dt;else c.stuck=0;if((c.stuck>2.2||c.d>32)&&!(w.goal&&race?.me.fin))place(c.idx)}else if(mode==='title'&&w.goal&&c.idx>w.start+w.goal+120)place(TP());
 // the physics runs in whole steps of 1/120 s; the cars are drawn where they are after the time left over, so every frame shows an even advance. Undone at the end.
 const eased=[];if(mode!=='count'&&ex>0){const go=q=>{eased.push(q,q.x,q.y,q.z,q.yaw);q.x+=q.vx*ex;q.y+=q.vy*ex;q.z+=q.vz*ex;q.yaw-=q.w*ex};go(c);if(race)for(const r of race.riv)go(r.c)}
 const gear=K.gears||GEARS[CO.gr?2:CO.th],sa=sv(c),gi=Math.min(gear.filter(g=>sa>=g).length,gear.length-1)-1;gearN=real?(c.rg||0)+1:gi+1;if(real)c.rpm+=(clamp(mode==='count'?.3+.25*Math.abs(Math.sin(cnt*3)):c.rn||.15,.15,1.02)-c.rpm)*Math.min(1,dt*16);else c.rpm+=((.22+.78*clamp((sa-gear[gi]*.62)/(gear[gi+1]-gear[gi]*.62)))*(c.df>.5?.80+.26*c.thr:I.gas?1:.82)+(mode==='count'?.25*Math.abs(Math.sin(cnt*3)):0)-c.rpm)*Math.min(1,dt*9);
 if(race)for(const r of race.riv)pose(r,dt);w.hint=c.idx;
 // body motion
 const sy=Math.sin(c.yaw),cy=Math.cos(c.yaw),hAt=(x,z)=>w.height(c.x-cy*-x+sy*z,c.z+sy*-x+cy*z);
 const hs=wheels.map(q=>hAt(q.x,q.z)),air=c.air>.06;const gp=-Math.atan((hs[0]+hs[1]-hs[2]-hs[3])/2/2.56),gr=Math.atan((hs[1]+hs[3]-hs[0]-hs[2])/2/1.6);
 const rough=(Math.sin(c.x*2.1+c.z*1.7)+Math.sin(c.z*3.3-c.x*1.1))*clamp(as/25)*(tar()?.0018:.0045)*(1+c.surf*3);
 const kf=1-Math.exp(-dt*(air?1.2:13));c.gx+=((air?gp*.4+.05:gp)-c.gx)*kf;c.gz+=((air?gr*.4:gr)-c.gz)*kf;
 const tp=clamp(-(c.ax||0)*.0062,-.05,.05)+rough,tr=clamp(-(c.ay||0)*.0068,-.07,.07)+rough*.7;c.pv+=((tp-c.pitch)*150-c.pv*13)*dt;c.rv+=((tr-c.roll)*150-c.rv*13)*dt;c.pitch+=c.pv*dt;c.roll+=c.rv*dt;
 const gh=(hs[0]+hs[1]+hs[2]+hs[3])/4;car.position.set(c.x,air?Math.max(c.y,gh):mix(c.y,gh,.8),c.z);car.rotation.set(c.gx,c.yaw,c.gz,'YXZ');chassis.rotation.set(c.pitch,0,c.roll);chassis.position.y=.015+Math.abs(rough)*.8;
 c.spin+=(s+(I.gas&&as<14?(14-as)*.6:0))*dt/wr;wheels.forEach((q,i)=>{q.g.rotation.y=q.f>0?-(c.steer+(s>6?Math.atan2(-c.vx*cy+c.vz*sy,s)*.5:0)):0;q.g.position.y=wr+(air?-.06:0);q.m.rotation.x=c.spin*(q.s<0?-1:1);
  const X=c.x+cy*q.x+sy*q.z,Z=c.z-sy*q.x+cy*q.z;const ts=tar()?clamp(Math.abs(c.slip)*5-.5)+(I.brake&&as>6?.35:0)+c.surf:CO.gr?clamp(.3+Math.abs(c.slip)*3+(I.brake&&as>6?.3:0)+c.surf):1;if(!air&&ts>.06)track(q,X,Z,Math.min(1,ts));else q.l=q.e=null;
  // snow thrown up by the tyres
  const sl=Math.abs(c.slip),pw=tar()?clamp(sl*3.2-.2)+c.surf*.7+(dry?0:clamp(as/55)*.11):CO.gr?(clamp(sl*2.6)*.8+c.surf*.7+clamp(as/34)*.62+(I.gas&&as<14?.25:0))*(dry?1:.3):(I.gas&&as<16?.18:0)+clamp(sl*2.6)+c.surf*1.1+clamp(as/40)*.55;if(!air&&as+(I.gas?4:0)>3){let n=pw*dt*85*G.puff*(q.f<0?1.5:.4)*(1-c.lake*.55);for(n=Math.floor(n+Math.random());n>0;n--){const r=Math.random,b=hs[i];puff(X+(r()-.5)*.3,b+.12,Z+(r()-.5)*.3,c.vx*.42-sy*(1+r()*2.5)+cy*((r()-.5)*2.2+q.s*.9),.7+r()*1.9+pw*.8,c.vz*.42-cy*(1+r()*2.5)-sy*((r()-.5)*2.2+q.s*.9),.20+r()*.25,1.2+pw*1.4,(.27+pw*.34)*(.35+.65*clamp(as/18)),.6+r()*.8,0)}
   if((tar()?c.surf>.3:sl>.12||I.gas&&as<14||c.surf>.3)&&Math.random()<dt*70*G.puff){const r=Math.random;puff(X,hs[i]+.1,Z,c.vx*.5-sy*(2+r()*5)+(r()-.5)*4,2+r()*3.2,c.vz*.5-cy*(2+r()*5)+(r()-.5)*4,.02+r()*.045,0,1,.9,1)}}});
 if(c.hit>.1){V.shake=Math.max(V.shake,c.hit);for(let i=0;i<26*c.hit;i++){const r=Math.random;puff(c.x+sy*1.5+(r()-.5)*2,c.y+.5+r()*2,c.z+cy*1.5+(r()-.5)*2,(r()-.5)*5,1+r()*3,(r()-.5)*5,.3,1.8,.5,1.5,0)}c.hit=0}if(c.land){V.shake=Math.max(V.shake,c.land*.6);for(let i=0;i<22;i++){const a=i/22*6.28,r=Math.random;puff(c.x+Math.cos(a)*1.2,c.y+.1,c.z+Math.sin(a)*1.6,c.vx*.6+Math.cos(a)*3,1+r()*1.6,c.vz*.6+Math.sin(a)*3,.3,2,.45,1.1,0)}c.land=0}
 thin=mix(thin,c.df>.5?.34:1,1-Math.exp(-dt*4));const aP=pP.array,aQ=pQ.array;for(let i=0;i<NP;i++){const p=pool[i],o=i*4;if(p.t<p.l){p.t+=dt;const k=p.k?.25:2.3,e=Math.exp(-dt*k);p.vx=(p.vx-1)*e+1;p.vz=(p.vz-.4)*e+.4;p.vy=p.vy*e-(p.k?9.8:.9)*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;if(p.k&&p.y<p.y0-.05)p.t=p.l}const f=clamp(p.t/p.l),v=p.t<p.l?thin*p.a*Math.min(1,f*9)*(p.k?1:(1-f)**1.5):0;aP[o]=p.x;aP[o+1]=p.y+p.s*.3;aP[o+2]=p.z;aP[o+3]=p.s+p.g*Math.sqrt(f);aQ[o]=v;aQ[o+1]=p.t;aQ[o+2]=p.r;aQ[o+3]=p.k?p.y0-1:p.y0-.05}pP.needsUpdate=pQ.needsUpdate=true;
 U.uDust.value=CO.gr?dry?.75:.9:isDry()*clamp(c.surf*1.5);U.uBrake.value+=((I.brake&&s>.5||I.hand&&!(c.df>0)?1:0)-U.uBrake.value)*Math.min(1,dt*20);
 {const up=gearN>c.gr&&c.gr&&I.gas;if(up){c.pop=.13;if(au&&ac.state==='running'){const t=ac.currentTime;au.ev.gain.cancelScheduledValues(t);au.ev.gain.setTargetAtTime(.02,t,.008);shiftT=.07;if(as>12)crack()}}c.gr=gearN;c.pop=Math.max(0,(c.pop||0)-dt);flame(car,chassis,K.id,Math.max(c.bs||0,c.pop>.05?.35:0));if(race)for(const r of race.riv)flame(r.m.g,r.m.ch,r.K.id,r.m.g.visible?r.c.bs||0:0)}ghost();
 chase(dt);if(split&&race)withCar(race.p2,()=>{toView(1);chase(dt);toView(0)});U.uCamV.value.copy(V.v);
 for(let i=0;i<12;i++){const t=cmp?0:on[i];A[i]+=clamp(t-A[i],-dt*(cmp?9:1.5),dt*1.5)}
 if(demo){const g=I.gas,b=I.brake,q=1-Math.exp(-dt*14);pd.g+=(g-pd.g)*q;pd.b+=(b-pd.b)*q;pd.s+=(I.steer-pd.s)*q;$('wh').style.transform=`rotate(${(pd.s*120).toFixed(1)}deg)`;$('pG').style.setProperty('--v',pd.g.toFixed(2));$('pB').style.setProperty('--v',pd.b.toFixed(2))}
 sound(I.gas);for(let i=0;i<eased.length;i+=5){const q=eased[i];q.x=eased[i+1];q.y=eased[i+2];q.z=eased[i+3];q.yaw=eased[i+4]}}

// ---------- drawing ----------
const PL=new V3,vcam=new T.PerspectiveCamera,bias=new T.Matrix4().set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1),vp1=new T.Matrix4,tv=new V3,tv2=new V3,far1=new T.Color(500,0,0);
// the showroom on the title: drawn instead of the course. The course is still drawn underneath for a few frames after a change, so that its shaders are ready when the race starts
let shw=null,shW=0,shH=0,shK=1,under=4,shA=.62,shV=0,shDrag=null,shIdle=0,shLook=0,unload=0;
const showOn=()=>mode==='title'&&fine&&!split&&hasFine(K);
function showroom(dt){const two=under>0;if(two&&!--under)unload=1;if(!shw)shw=makeShow(T,renderer,{...S,nz:nzT,atlas:atT,calm});const col=colOf(K),key=K.id+col;if(shw.key!==key){const q=fineGeo(K,2,col),R=tireR(K)-.007;shw.set(key,{body:q.body,wheel:fineGeo(K,2,0).wheel,lamps:fineGeo(K,2,0).lamps,dec:artOf(carGeo(K,col)),liv:K.liv,satin:K.satin,tint:col?PAINTS[K.id][col-1]:K.coat||K.col},[[-1,1],[1,1],[-1,-1],[1,-1]].map(([s,f])=>[s*K.wx,R,f*K.wz,s]))}
 const W=innerWidth||1,H=innerHeight||1,port=H>W,d=Math.min(devicePixelRatio||1,2.5,Math.sqrt((qi?1.35e6:.8e6)/(W*H)))*shK,w=Math.max(2,Math.round(W*d)),h=Math.max(2,Math.round(H*d));
 // it swings slowly by itself, and follows a finger
 if(!shDrag){shIdle+=dt;shA+=shV*dt;shV*=Math.exp(-dt*3);if(!calm&&shIdle>2.5)shA+=dt*.10*ss(2.5,5,shIdle)}const l=document.body.classList.contains('look')?1:0;shLook+=(l-shLook)*(calm?1:1-Math.exp(-dt*6));
 const C=shw.cam,half=port?2.55:2.5,fov=port?34:27,asp=W/H,small=!port&&(H<=620||W<=1000),wide=port?1.04:mix(small?.53:.50,.80,shLook),D=Math.min(14,half/(Math.tan(fov/114.6)*asp*wide)),D2=Math.max(D,3.4);C.fov=fov;C.position.set(Math.sin(shA)*D2,mix(1.12,1.0,shLook)+(port?.25:0),Math.cos(shA)*D2);C.lookAt(0,.66,0);
 const sx=port?0:mix(small?.035:0,0,shLook),sy=port?mix(.175,.02,shLook):mix(small?.14:.05,0,shLook);C.setViewOffset(W,H,W*sx,H*sy,W,H);if(two){resize();drawView(dt,0)}if(unload){unload=0;for(const t of[main,VW[0].refl,VW[1].refl,av0,av1,comb,b1,b1b,b2,b2b])t&&(t.depthTexture?.dispose(),t.dispose())} // the road's pictures are not needed here: give their memory back, resize() makes them anew
 if(two||shW!==w||shH!==h||renderer.domElement.width!==w){renderer.setSize(w,h,false);shW=w;shH=h}shw.render(w,h,dt)}
function draw(dt){if(showOn())return showroom(dt);if(shw?.on){shw.free();shW=0;look(false);resize()}share=false;if(!split||!race)return drawView(dt,0);{const a=VW[0].cam,b=VW[1].cam;a.getWorldDirection(tv);b.getWorldDirection(tv2);share=a.position.distanceTo(b.position)<32&&tv.dot(tv2)>.8}for(const k of[0,1]){const f=()=>{toView(k);U.uCamV.value.copy(V.v);drawView(dt,k)};k?as(race.p2,f):f()}toView(0)}
let share=false,ownLo=false,shadeLo=false; // shadeLo: the fine car throws the shadow of its plain far version, which looks the same on the ground
const shP=new V3,K0=()=>split&&race?race.me.K:K;
function drawView(dt,k){special();
 car.updateMatrixWorld(true);U.uCarInv.value.copy(car.matrixWorld).invert();U.uHLp.value.set(0,.72,2.15).applyMatrix4(car.matrixWorld);U.uHLd.value.set(0,-.07,1).transformDirection(car.matrixWorld);
 U.uLod.value.copy(cam.position);vp1.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr3.setFromProjectionMatrix(vp1);selectTerrain();const shA=share&&k===0,shB=share&&k===1;if(shA){shP.copy(VW[0].cam.position).add(VW[1].cam.position).multiplyScalar(.5);shP.r=VW[0].cam.position.distanceTo(VW[1].cam.position)/2}selectTrees(shA?shP:null);
 grass();if(!k)around();
 // tyre tracks, top-down
 const tc=U.uTrkC.value,tx=2*tc.z/1024;tc.x=Math.round((c.x+Math.sin(V.a)*6)/tx)*tx;tc.y=Math.round((c.z+Math.cos(V.a)*6)/tx)*tx;
 renderer.setClearColor(0,1);renderer.setRenderTarget(trkRT);renderer.clear();renderer.render(kS,fsC);
 const dc=g=>Math.hypot(g.position.x-cam.position.x,g.position.z-cam.position.z),near=(m,n=0,cut=0)=>{if(race)for(const r of race.riv){const d=dc(r.m.g),lo=d>cut&&(!cut||r.m.g!==car);if(r.m.lo!==lo){r.m.lo=lo;r.m.b.geometry=lo?r.m.q.low:r.m.q.body;for(const q of r.m.ws)q.m.geometry=lo?r.m.q.wlow:r.m.q.wheel}r.m.g.visible=!r.gone&&(r.m.g===car||d<m&&d>n)}const d0=dc(VW[0].car);if(split&&k)VW[0].car.visible=d0<m&&d0>n;const lo=cut?k===1&&d0>cut:split||G.cheap&&U.uPass.value>.5||shadeLo;if(ownLo!==lo){ownLo=lo;const q=ownGeo(K0(),colOf(K0()));bodyM.geometry=lo?q.low:q.body;for(const o of wheels)o.m.geometry=lo?q.wlow:q.wheel}};
 // sun shadow map, snapped to its own texels
 const lite=split&&!G.hi;if(!shB){cam.getWorldDirection(tv);tv.y=0;tv.normalize().multiplyScalar(36).add(shA?shP:cam.position);tv.y=car.position.y;
 shC.position.copy(tv).addScaledVector(sunDir,170);shC.lookAt(tv);shC.updateMatrixWorld();const q=124/SM;tv2.copy(tv).applyMatrix4(shC.matrixWorldInverse);const ox=tv2.x,oy=tv2.y;tv2.copy(shC.position).applyQuaternion(shC.quaternion.clone().invert());shC.translateX(Math.round(tv2.x/q)*q-tv2.x);shC.translateY(Math.round(tv2.y/q)*q-tv2.y);shC.updateMatrixWorld();
 U.uShM.value.multiplyMatrices(shC.projectionMatrix,shC.matrixWorldInverse);
 // ground outside the shadow map cannot cast into it
 {const b=tgS.attributes.iNode.array,e=shC.matrixWorldInverse.elements,y=car.position.y;let m=0;for(let i=0;i<tgS.instanceCount;i++){const o=i*4,x=b[o],z=b[o+1],q=b[o+2],X=x+q/2,Z=z+q/2,l=62+q*.71+14;if(Math.abs(e[0]*X+e[4]*y+e[8]*Z+e[12])>l||Math.abs(e[1]*X+e[5]*y+e[9]*Z+e[13])>l)continue;const w4=m++*4;b[w4]=x;b[w4+1]=z;b[w4+2]=q;b[w4+3]=b[o+3]}tgS.instanceCount=m}
 const vis=[sky,terr,farT,farL,hills,fall,puffs];if(grassM?.visible)vis.push(grassM);vis.forEach(m=>m.visible=false);for(const m of chunkG.children)m.material=props0[1];terrS.visible=true;for(const k of casters)k[0].material=k[2];
 shadeLo=glossy;near((G.cheap?30:75)+(shA?20:0));shadeLo=false;if(lite)simple(1);
 renderer.setClearColor(far1,1);renderer.setRenderTarget(shRT);renderer.clear();renderer.render(scene,shC);simple(0);if(shA)selectTrees();
 for(const k of casters)k[0].material=k[1];vis.forEach(m=>m.visible=true);hills.visible=!!CO.th;for(const m of chunkG.children)m.material=props0[0];terrS.visible=false;U.uShC.value=shRT.depthTexture}renderer.setClearColor(0,1);
 // planar reflection: mirror the camera in the ice plane
 const R=V.rp;U.uReflP.value=R;let pl=0,PN=PL.set(0,1,0);if(w.surf){const a=w.at(c.idx-3),b=w.at(c.idx+13),i=w.at(c.idx+5);tv.set(w.rx[b]-w.rx[a],w.rh[b]-w.rh[a],w.rz[b]-w.rz[a]).normalize();tv2.set(-w.tz[i],w.tilt[i],w.tx[i]).normalize();PN.crossVectors(tv2,tv).normalize();if(PN.y<0)PN.negate();pl=PN.x*w.rx[i]+PN.y*(w.rh[i]+.01)+PN.z*w.rz[i];R.x=pl;R.y=1}
 else{const nearLake=w.lakeM(c.x,c.z),fw=w.at(c.idx+70),ahead=w.lakeM(w.rx[fw],w.rz[fw]);pl=nearLake>.3||ahead>.3?0:w.height(c.x,c.z)+.02}if(Math.abs(R.x-pl)>1.2&&R.y>.02)R.y=Math.max(0,R.y-dt*5);else{R.x=pl;R.y=Math.min(1,R.y+dt*2.5)}
 U.uPlane.value.set(PN.x,PN.y,PN.z,R.x);U.uReflT.value=dummy;
 // a dry road only mirrors the far shimmer, so that picture can be older
 const mir=isDry()?(split?6:Math.max(G.mirror,G.cheap?4:1)):G.mirror+(split&&G.cheap?1:0);U.uReflM.value=V.rm;if(A[6]>.005&&(V.rn+++k)%mir&&V.rm.ok){U.uReflT.value=V.refl.texture}else if(A[6]>.005){V.rm.ok=1;const e=cam.position;cam.getWorldDirection(tv);vcam.up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(PN);vcam.position.copy(e).addScaledVector(PN,-2*(PN.dot(e)-R.x));tv2.copy(vcam.position).add(tv.reflect(PN));vcam.lookAt(tv2);vcam.projectionMatrix.copy(cam.projectionMatrix);vcam.projectionMatrixInverse.copy(cam.projectionMatrixInverse);vcam.updateMatrixWorld();
  U.uReflM.value.copy(bias).multiply(vcam.projectionMatrix).multiply(vcam.matrixWorldInverse);U.uPass.value=1;near(G.cheap?0:60);if(!G.hi)simple(1);fall.visible=false;const gv=grassM?.visible;if(gv)grassM.visible=false;terr.visible=!!G.hi||!CO.th;renderer.setRenderTarget(V.refl);renderer.clear();renderer.render(scene,vcam);simple(0);U.uPass.value=0;fall.visible=terr.visible=true;if(gv)grassM.visible=true;U.uReflT.value=V.refl.texture}
 // main HDR image
 near(430,3.1,split?14:24);cam.layers.enable(1);renderer.setRenderTarget(main);renderer.clear();renderer.render(scene,cam);
 // screen passes
 U.uFx.value=calm?0:V.fx||0;scr.tD.value=main.depthTexture;scr.uIP.value.copy(cam.projectionMatrixInverse);scr.uCW.value.copy(cam.matrixWorld);scr.uPx.value.set(1/av0.width,1/av0.height);scr.uPS.value=cam.projectionMatrix.elements[5]*.5;
 for(const m of[mAV])m.uniforms=scr;pass(mAV,av0);scr.tA.value=av0.texture;pass(mAB,av1);scr.tA.value=av1.texture;scr.tC.value=main.texture;pass(mCo,comb);
 if(A[11]>.005&&U.uBl.value>0){const g=(s,d,x,y)=>{scr.tC.value=s.texture;scr.uD.value.set(x,y);pass(mBl,d)};scr.tC.value=comb.texture;scr.uPx.value.set(1/b1.width,1/b1.height);pass(mBr,b1);g(b1,b1b,1/b1.width,0);g(b1b,b1,0,1/b1.height);g(b1,b2,1/b1.width,0);g(b2,b2b,1/b2.width,0);g(b2b,b2,0,1/b2.height);if(!glossy||G.hi){g(b2,b2b,2/b2.width,0);g(b2b,b2,0,2/b2.height)}scr.tB1.value=b1.texture;scr.tB2.value=b2.texture}
 if(!V.prev||V.clr){V.vp0.copy(vp1);V.prev=true;V.clr=0}scr.uRep.value.copy(V.vp0).multiply(m4.copy(vp1).invert());scr.uShut.value=clamp(.0085/Math.max(dt,.004),0,1.6);scr.tC.value=comb.texture;{const t=innerHeight>innerWidth;split?renderer.setViewport(t?0:k*RW,t?(1-k)*RH:0,RW,RH):renderer.setViewport(0,0,RW,RH)}pass(mFi,null);V.vp0.copy(vp1)}

// ---------- loop ----------
const GEARS=[[0,9,16,24,33,60],[0,13,22,32,44,90],[0,10,18,27,37,70]],TP=()=>CO.th?w.at(CO.tp):40,proT=()=>proS(K);
const FXD={0:'路面の補修跡、ひび、草むらをノイズの計算だけで描く',2:'乾いたアスファルトは鈍く、白線と車体はなめらかに光る',4:'晴れた空全体が光源になり、車体に雲が映る',6:'熱い路面のずっと先に、逃げ水となって空が映る',8:'光の中を漂う粒と、タイヤの煙や土ぼこり'};
const FXN={0:'路面の補修跡、草むら、水たまりをノイズの計算だけで描く',1:'アスファルトの骨材や草の凹凸が浮かび上がる',2:'濡れた路面は鋭く、草は鈍く光る',4:'雨上がりの空全体が光源になり、車体に雲が映る',6:'水たまりが、空と車と木々を鏡のように映す',7:'逆光の葉や草に光が透ける',8:'光の中を漂う粒と、タイヤの水しぶき'};
// new terrain tiles go straight into the live textures, so nothing is re-uploaded whole
const upF=new Float32Array(64*64*4),upH=new Uint16Array(64*64*4);
function loadTiles(x,z,full){const L=w.stream(x,z,full?999:G.hi?2:1);if(!L.length)return;if(full){mapT.needsUpdate=mapF.needsUpdate=true;return}
 const a=renderer.properties.get(mapT).__webglTexture,b=renderer.properties.get(mapF).__webglTexture;if(!a||!b){mapT.needsUpdate=mapF.needsUpdate=true;return}
 for(const p of L){for(let j=0;j<64;j++){const o=((p.y+j)*1024+p.x)*4;upF.set(w.map.subarray(o,o+256),j*256);upH.set(w.F.subarray(o,o+256),j*256)}
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.pixelStorei(gl.UNPACK_ROW_LENGTH,0);
  renderer.state.activeTexture(gl.TEXTURE0);renderer.state.bindTexture(gl.TEXTURE_2D,a);gl.texSubImage2D(gl.TEXTURE_2D,0,p.x,p.y,64,64,gl.RGBA,gl.FLOAT,upF);renderer.state.bindTexture(gl.TEXTURE_2D,b);gl.texSubImage2D(gl.TEXTURE_2D,0,p.x,p.y,64,64,gl.RGBA,gl.HALF_FLOAT,upH)}}
// the things along the road, cut into blocks of 120 m: blocks out of sight are skipped
const BLOCK=120;let blocks=[];function setBlocks(o){for(const m of blocks)chunkG.remove(m);if(!o.blocks){const g=o.props,P=g.attributes.position,I=g.index?g.index.array:Uint32Array.from({length:P.count},(_,i)=>i),H=new Map;for(let i=0;i<I.length;i+=3){const k=Math.floor((P.getX(I[i])+P.getX(I[i+1])+P.getX(I[i+2]))/3/BLOCK)+','+Math.floor((P.getZ(I[i])+P.getZ(I[i+1])+P.getZ(I[i+2]))/3/BLOCK);let l=H.get(k);if(!l)H.set(k,l=[]);l.push(I[i],I[i+1],I[i+2])}
  o.blocks=[...H.values()].map(l=>{const b=new T.BufferGeometry;for(const k in g.attributes)b.setAttribute(k,g.attributes[k]);b.setIndex(new T.BufferAttribute(new Uint32Array(l),1));const x=new T.Box3,v=new V3;for(const i of l)x.expandByPoint(v.fromBufferAttribute(P,i));b.boundingSphere=x.getBoundingSphere(new T.Sphere);b.boundingSphere.radius+=.01;const m=new T.Mesh(b,props0[0]);m.renderOrder=-1;return m})}
 blocks=o.blocks;for(const m of blocks)chunkG.add(m);props.visible=false}
const props0=[props.material,casters.find(k=>k[0]===props)[2]];
function loadChunks(n){if(!w.buildChunk)return;for(const[k,m]of chunks){const p=w.chunkAt(k);if(Math.hypot(p[0]-c.x,p[1]-c.z)>950){chunkG.remove(m);m.geometry.dispose();chunks.delete(k)}}
 const L=[];for(let k=0;k<w.chunks;k++)if(!chunks.has(k)){const p=w.chunkAt(k),d=Math.hypot(p[0]-c.x,p[1]-c.z);if(d<700)L.push([d,k])}L.sort((a,b)=>a[0]-b[0]);for(const[,k]of L.slice(0,n)){const m=new T.Mesh(w.buildChunk(k,GATES),props0[0]);m.renderOrder=-1;m.frustumCulled=true;m.geometry.computeBoundingSphere();chunkG.add(m);chunks.set(k,m)}}
function chooseCourse(k){if(COURSES[k]===CO)return;const b=$('course'+k).querySelector('small'),was=b.textContent;b.textContent='準備中…';setTimeout(()=>{useCourse(k);b.textContent=was},30)}
// wet or dry road, long course only
function applyDry(){under=4;U.uDry.value=isDry();U.uFog.value=(isDry()?.34:CO.fog)*(tod===2?.8:1);if(CO.th)CO.ph=dry?CO.dryPh:CO.wet;CO.lead='「描画効果を1つずつ」は、ゲートをくぐるたびに光や影などの効果が増えていく1周です。';
 $('road').hidden=!CO.th;$('rDry').setAttribute('aria-checked',dry);$('rWet').setAttribute('aria-checked',!dry)}
function setDry(v){dry=v;try{localStorage.setItem('setsugen-dry',v?'1':'0')}catch{}applyDry();for(const p of pool)p.t=p.l;pick(CARS.indexOf(K),1);place(TP())}
// day, sunset, night: another sun, another sky, and the light of the whole scene follows from it
const TODS=['昼','夕方','夜'];let tod=0;try{tod=clamp(+localStorage.getItem('setsugen-tod')||0,0,2)}catch{}
function applyTod(){under=4;const o=CO,[x,y,z]=o.sun,h=Math.hypot(x,z);if(tod===1&&o.th){sunDir.set(x/h,.19,z/h).normalize();U.uSunCol.value.set(4.3,2.15,.92)}else if(tod===2){sunDir.set(x/h,.75,z/h).normalize();U.uSunCol.value.set(.13,.20,.36)}else{sunDir.set(x,y,z).normalize();U.uSunCol.value.set(...o.col)}
 U.uSk.value=tod===1?.12*o.th:o.th;U.uNight.value=tod===2?1:0;U.uExp.value=o.exp*(tod===2?o.th?2.7:1.9:tod===1&&o.th?1.04:1);U.uHL.value=tod===2?2.6:1;o.envs=o.envs||{};cgOn=true;const ek=tod+(G.cg?3:0);if(o.envs[ek])[U.uEnv.value,U.uIrr.value]=o.envs[ek];else{makeEnv();o.envs[ek]=o.env}U.uCube.value=U.uEnv.value;bakeSky();applyDry();[...$('tod').children].forEach((b,i)=>b.setAttribute('aria-checked',i===tod));for(const v of VW)v.clr=1}
function setTod(k){tod=k;try{localStorage.setItem('setsugen-tod',k)}catch{}applyTod()}
$('tod').innerHTML=TODS.map(t=>`<button class="chip" role="radio">${t}</button>`).join('');$('tod').hidden=false;$('tod').onclick=e=>{const b=e.target.closest('button');if(b)setTod([...$('tod').children].indexOf(b))};
$('road').onclick=e=>{const b=e.target.closest('button');if(b)setDry(b.id==='rDry')};
function useCourse(k){CO=COURSES[k];const o=CO;w=o.w||(o.w=o.build());GATES=mkGates();try{if(localStorage.getItem('setsugen-dry')===null)dry=o.id==='suz'||!!o.hub}catch{} // Suzuka is dry unless the player chose otherwise

 mapT.image.data=w.map;mapF.image.data=w.F;U.uTh.value=o.th;U.uTrack.value=o.id==='suz'?1:0;if(o.gr){w.sm=o.wet.sm;w.sv=o.wet.sv}U.uGr.value=o.gr||0;U.uAut.value=o.aut||0;U.uSw.value.set(...o.sw);U.uSe.value.set(...o.se);U.uSa.value.set(...o.sa);U.uTer.value.set(...w.uTer);
 applyTod();
 if(!o.props){o.props=o.th?w.landmarks():props.geometry;if(o.th)hills.geometry=w.far()}props.geometry=o.props;setBlocks(o);if(!matG)matG=lit(S.TERRAIN_V,S.TERRAIN_G_F,{},{MIRROR:1});terr.material=o.th?matG:matS;
 for(const[,m]of chunks){chunkG.remove(m);m.geometry.dispose()}chunks.clear();kP.fill(1e5);kG.attributes.position.needsUpdate=true;for(const p of pool)p.t=p.l;
 drawAtlas();fitMap();secN='';$('sec').innerHTML='';$('lead').textContent=o.lead;$('credit').hidden=!o.th;if(o.credit)$('credit').innerHTML=o.credit;COURSES.forEach((q,j)=>$('course'+j).setAttribute('aria-checked',q===o));try{localStorage.setItem('setsugen-course',o.id)}catch{}
 place(TP());loadChunks(99);pick(CARS.indexOf(K),1)}
COURSES[0].props=props.geometry;setBlocks(COURSES[0]);
const DBG={auto:false,manual:false};let last=0,acc=0,fc=0,hudT=0,cool=2;
// even time steps: the browser's clock is rounded and jumpy, the screen is not, so the time of a frame is taken as whole screen refreshes; what that leaves out is paid back slowly
let ref=1/60,owe=0;const hist=[];
function even(raw){hist.push(raw);if(hist.length>=30){const q0=hist.sort((a,b)=>a-b)[8],near=hist.filter(v=>Math.abs(v/q0-1)<.25),q=near.reduce((a,b)=>a+b,0)/near.length;hist.length=0;ref=Math.abs(q/ref-1)>.2?q:mix(ref,q,.2)}const n=Math.max(1,Math.round(raw/ref));let d=n*ref;if(raw>.1||Math.abs(raw-d)>ref*.4)d=raw;owe=clamp(owe+raw-d,-.02,.02);const e=owe*.08;owe-=e;return d+e}
// keep the frame rate up by trading resolution: counts the frames that came late, since an average hides them. top: the size that proved too much a moment ago
let late=0,bad=0,good=0,top=1,topT=0,slow=0,capped=false;
// the showroom has its own sharpness, so that it does not pull down that of the road
let gsN=0,gsL=0,gsT=0,gsC=2;function govShow(raw){if(raw>.25){gsN=gsL=gsT=0;return}gsT+=raw;gsN++;if(raw>1/60*1.45)gsL++;if(gsT<1)return;const l=gsL/gsN;gsN=gsL=gsT=0;if(gsC>0){gsC--;return}if(l>.12&&shw&&shw.U.uBl.value>0){shw.U.uBl.value=0;gsC=1}else if(l>.12&&shK>.45){shK=Math.max(.45,shK*.84);gsC=1}}
let heavy=0;
function govern(raw){if(showOn())return govShow(raw);if(raw>.25){acc=fc=late=0;return}acc+=raw;fc++;const lim=capped?ref:1/60;if(raw>lim*1.45)late++;if(acc<1)return;const l=late/fc,T=acc;acc=fc=late=0;topT+=T;if(cool>0){cool--;return}
 if(l>.05){good=0;if(scale>G.min){if(++bad>1||l>.2){bad=0;top=scale*.97;topT=0;scale=Math.max(G.min,scale*(l>.4?.78:.88));resize();cool=1}}
  // at the smallest size and still late: the plain car comes back for this visit
  else if((glossy||U.uBl.value>0)&&++heavy>2){heavy=0;if(!blCut){blCut=true;bloom();return}fineCut=true;useCar(K);cool=2}
  // still half speed at the smallest size: the phone itself holds the screen at 30 (low power mode), so give the picture back
  else if(l>.9&&ref>.028&&++slow>3){capped=true;slow=0;scale=1;top=1;resize();cool=2}}
 else{bad=0;if(capped&&ref<.022)capped=false;if(l<.012){if(++good>5&&scale<(topT>90?1:top*.95)){good=0;scale=Math.min(1,scale*1.07);resize();cool=1}}else good=0}}
// online every phone has to agree on the time, so a race runs on the shared clock. After a stutter the missed moments are driven in small steps,
// instead of being dropped: a phone that drops them would be slower on the road and yet note a shorter time. owed: seconds still to be made up
let owed=0;function advance(dt,raw){if(race?.net&&raw>.05){owed=Math.min(raw,1);while(owed>.05){owed-=.05;update(.05)}dt=Math.max(owed,.001);owed=0}update(dt)}
function frame(t){requestAnimationFrame(frame);if(DBG.manual)return;const raw=(t-last)/1000;last=t;if(paused)return;fps(raw);const dt=clamp(even(Math.max(raw,.001)),.001,.05);U.uTime.value+=dt;advance(dt,raw);loadTiles(c.x,c.z,false);loadChunks(1);draw(dt);if(cgT<12&&(cgT+=Math.min(raw,1))>=12)cgTry(0);if(mode!=='title'&&(hudT-=dt)<0){hud();hudT=.06}govern(raw)}
// switch quality without reloading
// most drives use every effect, on one course, at one time of day: the shaders are then built for exactly that, without the sums for the rest
let spK='';function special(){const full=!grow&&!cmp&&on.every(v=>v)&&A.every(v=>v>=1),s=v=>v.toFixed(1),key=full?[U.uTh.value,U.uDry.value,U.uTrack.value,U.uNight.value,U.uGr.value,U.uAut.value].map(s).join():'';if(key===spK)return;spK=key;const q=key.split(',');
 for(const m of[...litM,mAV,mCo,mBr,mFi]){const d=m.defines;if(key){d.KFULL=1;d.KTH=q[0];d.KDRY=q[1];d.KTRACK=q[2];d.KNIGHT=q[3];d.KGR=q[4];d.KAUT=q[5]}else for(const k of['KFULL','KTH','KDRY','KTRACK','KNIGHT','KGR','KAUT'])delete d[k];m.needsUpdate=true}}
function setQ(k){qi=k;G=QL[k];try{localStorage.setItem('setsugen-quality',k)}catch{}const D=(m,o)=>{Object.assign(m.defines,o);m.needsUpdate=true};Q.BLK=G.BLK;Q.PCF=G.PCF;Q.SB=(2048/G.SM).toFixed(2);const fl=(m,k,v)=>{if(v)m.defines[k]=1;else delete m.defines[k]};if(G.cg)Q.CG=1;else delete Q.CG;fl(mFi,'CG',G.cg);cgTry(k===3);cgT=0;SEG.SEG=G.seg+'.';for(const m of litM){fl(m,'CG',G.cg);D(m,{...Q,...SEG});if(m.vertexShader.endsWith(S.OBJ_V))fl(m,'CUBE',G.cg&&m.uniforms.uCar.value>0);if(m===treeM||m===hills.material){if(G.cheap)m.defines.CHEAP=1;else delete m.defines.CHEAP}if(m.vertexShader.endsWith(S.OBJ_V)){if(G.cheap)m.defines.SOFT4=1;else delete m.defines.SOFT4}if(m.vertexShader.endsWith(S.TERRAIN_V)||m.fragmentShader.endsWith(S.SKY_F)){fl(m,'LITE',G.cheap||G.cg&&m.fragmentShader.endsWith(S.SKY_F))}}D(terrS.material,SEG);D(mAV,{AOS:G.AOS,VS:G.VS});D(mFi,{MBS:G.MBS});
 const p=pgs[G.seg]||(pgs[G.seg]=patch(G.seg));swap(tg,p);swap(tgS,p);swap(tHi,buildTree(T,G.lean?11:G.cg?14:G.hi?10:7,G.lean?16:G.cg?24:G.hi?20:11));swap(tLo,buildTree(T,G.hi?5:4,G.hi?8:6));swap(lHi,buildLeafTree(T,G.lean?70:G.hi?95:46,G.lean?1.28:G.hi?1.15:1.45));swap(lLo,buildLeafTree(T,G.hi?20:9,G.hi?1.9:2.5));
 under=4;SM=G.SM;shRT.setSize(SM,SM);{const d=shRT.depthTexture;d.dispose();d.image.width=d.image.height=SM;d.needsUpdate=true}applyTod();fg.instanceCount=G.fall;scale=top=1;acc=fc=late=bad=good=slow=0;capped=false;cool=2;resize();qUI();warm()}
// flames and the ghost car first appear in the middle of a race: have their shaders ready before that
function warm(){const g=new T.Group,q=new T.PlaneGeometry(1,1);g.add(new T.Mesh(q,flM),new T.Mesh(q,ghM));const a=renderer.getRenderTarget();renderer.setRenderTarget(main);try{renderer.compile(g,cam)}catch{}renderer.setRenderTarget(a);q.dispose()}
function qUI(){$('qual').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-checked',i===qi))}
$('qual').insertAdjacentHTML('beforeend',QL.map(q=>`<button class="chip" role="radio">${q.name}</button>`).join(''));$('qual').onclick=e=>{const b=e.target.closest('button');if(b){const k=[...$('qual').querySelectorAll('button')].indexOf(b);if(k!==qi)setQ(k)}};qUI();setTimeout(warm,400);
window.__rally={get cam(){return cam},sound,get au(){return au},SH,sv,HOFF,SPEC,figures,nameOf,stepReal,mkPro,setReal,setHelp,get real(){return real},get help(){return help},get gearN(){return gearN},get ac(){return ac},get eVox(){return eVox},setRec,listen,engine,CH,draw1:showroom,get show(){return shw},showOn,set shA(v){shA=v;shIdle=0},get shK(){return shK},set shK(v){shK=v},set under(v){under=v},look:v=>{look(v);shLook=v?1:0},get fine(){return fine},set fine(v){fine=v;useCar(K);fineUI()},get glossy(){return glossy},bodyM,get heavy(){return heavy},get fineCut(){return fineCut},get blCut(){return blCut},advance,get scl(){return scale},set scl(v){scale=v},pace:even,govern,get ref(){return ref},view:()=>({car,cam,scene,parts:{sky,terr,farT,farL,hills,fall,puffs,chunkG,props}}),get ghost(){return ghMesh},get gh(){return gh},NET,inp2,get split(){return split},setTod,get tod(){return tod},setView,results,home,beginRace,get race(){return race},LEVELS,standing,proS,plan,lateral,results,audioNew(){ac=null;audio();return au},safeSpeed,ADV,get over(){return over},setDry,get dry(){return dry},get au(){return au},sound,setQ,get scale(){return scale},chooseCourse,COURSES,loadTiles,loadChunks,chunks,get CO(){return CO},makePro,get K(){return K},pick,CARS,DBG,A,on,U,get c(){return c},get w(){return w},place,begin,step,auto,update,draw,hud,inp,get GATES(){return GATES},renderer,get demo(){return demo},get mode(){return mode},set mode(v){mode=v},get far(){return far},get tm(){return tm},get lap(){return lap},shRT};
recUI();ui();modeUI();{let i=0;try{const k=COURSES.findIndex(o=>o.id===localStorage.getItem('setsugen-course'));if(k>0&&!location.hash)setTimeout(()=>chooseCourse(k),60)}catch{}place(40);try{i=CARS.findIndex(k=>k.id===localStorage.getItem('setsugen-car'))}catch{}pick(Math.max(i,0))}applyTod();for(const b of['goRace','goDuo','goStep','goAll','goPro'])$(b).disabled=false;$('goRace').textContent='CPUとレース';setInterval(()=>{if(NET.on){NET.beat();if(mode==='title')roomUI()}},500);requestAnimationFrame(t=>{last=t;frame(t)});
}
