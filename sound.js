// Engine voices made from real recordings. Each loop holds a whole number of engine cycles at one engine speed;
// it is played faster or slower to follow the engine, and neighbouring loops are blended by engine speed.
// idle and top: engine speed at the ends of the rev counter; g: loudness of each loop; bov: sigh of the turbos when the throttle shuts
const CAR={gt3:{idle:900,top:8800,g:[1,1,1],lo:1500,hi:8200},f40:{idle:950,top:7700,g:[1.05,1,1,.8],lo:1200,hi:7200,bov:1},
 evo:{idle:900,top:7600,g:[1,1,.9],lo:1300,hi:7600,bov:1},
 imp:{idle:950,top:7400,g:[1.1,1,1],lo:1200,hi:7000,bov:1},m5:{idle:900,top:7200,g:[1,1,1],lo:1100,hi:6800,bov:1},supra:{idle:900,top:7200,g:[1,1,1,1],lo:1300,hi:7600,bov:1},
 // the recording is a three-cylinder engine; its loops are numbered by the speed at which a four fires as often
 yaris:{idle:1300,top:8500,g:[1,1,1],lo:1300,hi:7600,bov:1},
 // recorded inside the cabin, at modest engine speeds
 fd:{idle:1000,top:7600,g:[1.1,1],lo:1400,hi:7600,bov:1},s12:{idle:1400,top:7200,g:[1,1,1],lo:1400,hi:7200,bov:1},gtr:{idle:850,top:7200,g:[1,1,1,.9],lo:1200,hi:7200,bov:1}};
export const hasRec=id=>!!CAR[id];
// where every recording comes from: [car, title, author, file on Wikimedia Commons]
const SRC=[['911 GT3 RS','2019 NEW Porsche 911 GT3 RS in Lizard Green - HARD Driving SOUND','Supercars67','Porsche_911_GT3_RS_-_engine_and_exhaust_sound_(YouTube_1t2wz1iLHJ4)'],['F40','Ferrari F40 - Burnout and Sounds','Car Trends','Ferrari_F40_-_engine_and_exhaust_sound_(YouTube_yfF5gtwxBzY)'],
 ['エボ(エボVIの録音)','Evo VI Noise','prone','Mitsubishi_Lancer_Evolution_VI_-_engine_and_exhaust_sound_(YouTube_p2UANOqploM)'],['GT-R','Nissan GT-R R35 (2016) w/ Fi EXHAUST Race Version Catback X A90Shop X KickTheTires','FiExhaust','Nissan_GT-R_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_FC-YlgfD7sc)'],
 ['インプレッサ(WRX STIの録音)','THE BEST EXHAUST EVER! SUBARU WRX/STi TOMEI EXPREME Ti','Light Heart Media','Subaru_WRX_STI_with_Tomei_exhaust_-_engine_and_exhaust_sound_(YouTube_t9X874j-g1E)'],
 ['RX-7','Mazda RX-7 Twib Rotar Engine Sound','Taz Ringer','Mazda_RX-7_-_engine_and_exhaust_sound_(YouTube_4z0y1H2REvE)'],
 ['M5','BMW M5 F10 STAGE 3 STRAIGHT PIPE – NEXT LEVEL POWER!','06GCars06','BMW_M5_(F10)_with_modified_exhaust_-_engine_and_exhaust_sound_(YouTube_dOGXKfXreds)'],
 ['スープラ(同じ系列の6気筒、レクサスIS300の録音)','IS300 Exhaust Sound','Mathieu Bernier','Lexus_IS300_-_engine_and_exhaust_sound_(YouTube_686ZpNvX1sY)'],
 ['GRヤリス(BMW i8の録音で代用)','BMW i8 w Aggressive Valvetronic Fi EXHAUST Valves ONOFF Flyby X EDO Tuning 1080p WS CAR','Auto World','BMW_i8_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_z6QAtl7Fdvw)'],
 ['雪原12号(ランチア・デルタの録音)','Lancia delta integrale accelerate pure sound','Grzegorz Kalinecki','Lancia_Delta_Integrale_-_engine_and_exhaust_sound_(YouTube_0qq7MZ00ipI)']];
export const CREDIT=`<details><summary>音の素材と作者</summary>${SRC.map(([c,t,a,f])=>`${c}:「<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}.opus" target="_blank" rel="noopener">${t}</a>」${a}`).join('<br>')}<br>いずれもYouTubeの動画をWikimedia Commonsから。<a href="https://creativecommons.org/licenses/by/3.0/deed.ja" target="_blank" rel="noopener">CC BY 3.0</a>。短く切り出し、音の高さをそろえて使っています。<br>タイヤのスキール音:「<a href="https://opengameart.org/content/car-tire-squeal-skid-loop" target="_blank" rel="noopener">car tire squeal skid loop</a>」audible-edge(Tom Haigh)、OpenGameArtへの投稿はqubodup。<a href="https://creativecommons.org/licenses/by/3.0/deed.ja" target="_blank" rel="noopener">CC BY 3.0</a>。つなぎ目を整え、速さに合わせて音の高さと大きさを変えています。<br>砂利を滑る音:「<a href="https://freesound.org/s/251662/" target="_blank" rel="noopener">Tires on Gravel Road 2</a>」OBXJohn。雪を滑る音:「<a href="https://freesound.org/s/612664/" target="_blank" rel="noopener">Snowboard_Slide_Loop_Mono_02</a>」Nox_Sound。どちらもFreesoundから。<a href="https://creativecommons.org/publicdomain/zero/1.0/deed.ja" target="_blank" rel="noopener">CC0</a>。</details>`;
// the loops of a car are fetched the first time it is chosen
const data={},wait={},bufs={};
export const ready=id=>!!data[id],need=id=>wait[id]||(wait[id]=import(`./snd-${id}.js`).then(m=>{data[id]=m.L;return true},()=>{delete wait[id];return false}));
const unpack=(ac,s,g)=>{const b=atob(s),B=ac.createBuffer(1,b.length,22050),d=B.getChannelData(0);for(let i=0;i<b.length;i++){let v=b.charCodeAt(i);if(v>127)v-=256;v/=127;d[i]=Math.sign(v)*(256**Math.abs(v)-1)/255*g}return B};
// sliding tyres on asphalt: one recording played twice, a little apart in pitch and place, so that the loop is not heard.
// e: how far past the best grip, 0..1; s: speed m/s; wet: softer and duller
export async function skid(ac,out){const{S}=await import('./snd-skid.js'),B=unpack(ac,S,1.2),f=ac.createBiquadFilter(),all=ac.createGain();f.type='lowpass';f.Q.value=.4;f.frequency.value=6000;all.gain.value=0;f.connect(all).connect(out);
 const V=[[1,.8],[.86,.5]].map(([r,g],i)=>{const q=ac.createBufferSource(),v=ac.createGain();q.buffer=B;q.loop=true;v.gain.value=g;q.connect(v).connect(f);q.start(0,B.duration*.47*i);return{q,r,v}});let w=0;
 return{all,set(e,s,wet,t){w+=.055;const p=(.84+e*.14+Math.min(s,70)*.0022)*(1+.018*Math.sin(w)+.011*Math.sin(w*2.7));V.forEach((a,i)=>a.q.playbackRate.setTargetAtTime(p*a.r*(i?1+.02*Math.sin(w*.6):1),t,.05));
  f.frequency.setTargetAtTime(wet?1900+e*900:3200+e*4200,t,.06);V[1].v.gain.setTargetAtTime(.25+.45*e,t,.08);all.gain.setTargetAtTime(e**.8*(.5+.5*Math.min(1,s/22))*(wet?.21:.31),t,e>.02?.045:.09)}}}
// sliding on loose ground, from recordings: kind 'gravel' or 'snow'. a: how much the tyres slide, 0..1; s: speed m/s; k: 1 open and bright, 0 muffled (grass, wet)
export async function slide(ac,out,kind){const{S}=await(kind==='snow'?import('./snd-snow.js'):import('./snd-gravel.js')),B=unpack(ac,S,1.2),f=ac.createBiquadFilter(),all=ac.createGain(),hi=kind==='snow'?[900,2600]:[1300,3600];f.type='lowpass';f.Q.value=.3;f.frequency.value=hi[0];all.gain.value=0;f.connect(all).connect(out);
 const V=[[1,.8],[.8,.5]].map(([r,g],i)=>{const q=ac.createBufferSource(),v=ac.createGain();q.buffer=B;q.loop=true;v.gain.value=g;q.connect(v).connect(f);q.start(0,B.duration*.43*i);return{q,r}});let w=0;
 return{all,set(a,s,k,t){w+=.03;const v=Math.min(1,s/30);V.forEach((q,i)=>q.q.playbackRate.setTargetAtTime((.8+.16*a+.26*v)*q.r*(1+.02*Math.sin(w*(i?.7:1))),t,.06));
  f.frequency.setTargetAtTime((hi[0]+(hi[1]-hi[0])*(.5*a+.5*v))*(.45+.55*k),t,.07);all.gain.setTargetAtTime(a**.8*(.35+.65*Math.min(1,s/18))*.4*(.7+.3*k),t,a>.02?.05:.1)}}}
function load(ac,id){return bufs[id]||(bufs[id]=data[id].map(([rpm,s])=>{const b=atob(s),B=ac.createBuffer(1,b.length,22050),d=B.getChannelData(0);
 for(let i=0;i<b.length;i++){let v=b.charCodeAt(i);if(v>127)v-=256;v/=127;d[i]=Math.sign(v)*(256**Math.abs(v)-1)/255*2.4}return{rpm,B}}))}
// out: where the voice goes; noise: a buffer of white noise
export function recVoice(ac,out,id,noise){const C=CAR[id],L=load(ac,id),f=ac.createBiquadFilter(),low=ac.createBiquadFilter(),all=ac.createGain();f.type='lowpass';f.Q.value=.5;f.frequency.value=3000;low.type='lowshelf';low.frequency.value=180;low.gain.value=0;all.gain.value=1;f.connect(low).connect(all).connect(out);
 const V=L.map(({rpm,B})=>{const s=ac.createBufferSource(),v=ac.createGain();s.buffer=B;s.loop=true;v.gain.value=0;s.connect(v).connect(f);s.start(0,Math.random()*B.duration);return{s,v,rpm}});let w=null,pg=0,boost=0;
 if(C.bov){const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=noise;s.loop=true;b.type='bandpass';b.frequency.value=3200;b.Q.value=.9;v.gain.value=0;s.connect(b).connect(v).connect(out);s.start();w={s,b,v}}
 return{id,set(r,gas,t){const n=C.idle+(C.top-C.idle)*Math.min(Math.max(r,0),1.04);let k=V.length-1;for(let i=0;i<V.length-1;i++)if(n<V[i+1].rpm){k=i;break}const a=V[k],b=V[k+1],x=b&&n>a.rpm?Math.min(1,Math.log(n/a.rpm)/Math.log(b.rpm/a.rpm)):0;
  V.forEach((q,i)=>{q.s.playbackRate.setTargetAtTime(n/q.rpm,t,.025);q.v.gain.setTargetAtTime((i===k?Math.cos(x*1.5708):i===k+1?Math.sin(x*1.5708):0)*C.g[i],t,.03)});
  // shut throttle: duller and softer; pulling hard: bright
  f.frequency.setTargetAtTime(mixf(C.lo,C.hi,gas)*(.45+.55*r),t,.05);low.gain.setTargetAtTime(gas*4*(1-r),t,.08);all.gain.setTargetAtTime(.45+.27*gas,t,.04);
  if(w){boost+=((gas>.5&&r>.45?1:0)-boost)*.03;if(pg>.5&&gas<.5&&boost>.4){const u=ac.currentTime;w.v.gain.cancelScheduledValues(u);w.v.gain.setValueAtTime(.55*boost,u);w.v.gain.exponentialRampToValueAtTime(.001,u+.38);w.b.frequency.setValueAtTime(3800,u);w.b.frequency.exponentialRampToValueAtTime(1500,u+.36);boost=0}pg=gas}},
  stop(){const t=ac.currentTime;all.gain.cancelScheduledValues(t);all.gain.setTargetAtTime(0,t,.03);for(const q of V)q.s.stop(t+.25);w?.s.stop(t+.25);setTimeout(()=>all.disconnect(),400)}}}
const mixf=(a,b,x)=>a+(b-a)*Math.min(1,Math.max(0,x));
// tyres rolling on the road: a low roar with the grain of the surface in it, and no hiss. A seamless loop made once; speed turns it up and opens it a little
export function rolling(ac,out){const R=22050,N=R*5,F=R>>1,a=new Float32Array(N+F),B=ac.createBuffer(1,N,R),d=B.getChannelData(0);
 // two resonances (the air in the tyre, the tread) fed by soft noise, and the knocks of single stones
 const res=(f,q,g)=>{const w=6.2832*f/R,r=Math.exp(-w/2/q),c=2*r*Math.cos(w),k=-r*r;let y=0,z=0;return x=>{const n=x*(1-r)*g+c*y+k*z;z=y;y=n;return n}},A=res(105,1.1,.55),C=res(230,1.6,.9),D=res(430,1,2.2),E=res(760,.9,1.9);let p=0,m=0,mt=0;
 for(let i=0;i<a.length;i++){if(i%2600===0)mt=Math.random();m+=(mt-m)*.0006;const w=Math.random()*2-1;p+=(w-p)*.5;const st=Math.random()<.006?(Math.random()*2-1)*9:0;a[i]=(A(p)+C(p)+D(p+st*.5)+E(p+st))*(.8+.4*m)}
 let e=0;for(let i=0;i<N;i++){const x=i/F;d[i]=x<1?a[i]*Math.sin(x*1.5708)+a[N+i]*Math.cos(x*1.5708):a[i];e+=d[i]**2}e=.2/Math.sqrt(e/N);for(let i=0;i<N;i++)d[i]*=e;
 const s=ac.createBufferSource(),b=ac.createBiquadFilter(),v=ac.createGain();s.buffer=B;s.loop=true;b.type='lowpass';b.Q.value=.3;b.frequency.value=500;v.gain.value=0;s.connect(b).connect(v).connect(out);s.start();return{s,b,v}}
