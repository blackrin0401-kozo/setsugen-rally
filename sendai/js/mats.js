// 素材とシェーダー。ぜんぶ同じ「夜の灯りの地図」(uLM)を読むので、街灯の下を通る人や車もちゃんと照らされる
import {T,rng} from './util.js';
export const U={uTime:{value:0},uNight:{value:0},uWet:{value:0},uSnow:{value:0},uLM:{value:null},uLMb:{value:new T.Vector4},uNoise:{value:null},uSky:{value:new T.Color},uHor:{value:new T.Color},uSun:{value:new T.Vector3},uSunC:{value:new T.Color},uLit:{value:0},uPag:{value:0},uSigns:{value:null}};
{const N=256,d=new Uint8Array(N*N*4),r=rng(5),o=[];for(let k=0;k<4;k++){const g=[8,16,32,64][k],a=Array.from({length:g*g},r);o.push([g,a])}
 const s=(g,a,x,y)=>{const i=x|0,j=y|0,f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),q=(x,y)=>a[(y%g)*g+x%g];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let n=0,w=.5;for(const[g,a]of o){n+=s(g,a,x/N*g,y/N*g)*w;w*=.55}const i=(y*N+x)*4;d[i]=n*230;d[i+1]=r()*255;d[i+2]=s(o[2][0],o[2][1],x/N*32,y/N*32)*255;d[i+3]=255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.uNoise.value=t}
const HEAD=`
uniform float uTime,uNight,uWet,uSnow,uLit,uPag;uniform sampler2D uLM,uNoise,uSigns;uniform vec4 uLMb;uniform vec3 uSky,uHor,uSun,uSunC;
varying vec3 vW;varying vec3 vWN;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 lamp(vec3 w){vec3 l=texture2D(uLM,(w.xz-uLMb.xy)/uLMb.zw).rgb;float m=dot(l,vec3(.34));l=mix(vec3(m),l,.62);return l*l*2.6;}
vec3 skyc(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(uHor,uSky,pow(y,.5));return c+uSunC*pow(max(dot(d,uSun),0.),180.)*4.;}
`;
// name: シェーダーの識別子, d: 色を決めるGLSL(diffuseColor, emi を書き換える), a: 頂点側の追加, va: varying宣言
export function lit(m,name,{decl='',vdecl='',vert='',d='',gy=1,inst=false}={}){
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;varying vec3 vWN;\n${vdecl}`).replace('#include <fog_vertex>',`#include <fog_vertex>
   {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
   #endif
   wp=modelMatrix*wp;vW=wp.xyz;vWN=normalize(mat3(modelMatrix)*wn);${vert}}`);
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${HEAD}${decl}`).replace('#include <emissivemap_fragment>',`
   vec3 emi=vec3(0.);float lm=1.;vec3 V=normalize(vW-cameraPosition);
   ${d}
   if(uSnow>.01&&vWN.y>.5){float sn=smoothstep(1.-uSnow,1.3-uSnow,texture2D(uNoise,vW.xz*.03).r*1.4+vWN.y*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.8,.84,.9),sn*.85);}
   totalEmissiveRadiance+=emi+diffuseColor.rgb*lamp(vW)*uNight*lm;`)};
 m.customProgramCacheKey=()=>name;return m}
const L=(o={})=>new T.MeshLambertMaterial({vertexColors:true,...o});
// 地面: gm 0車道 1歩道 2石畳 4グラウンド 5林 6草 7駐車場 9敷地
const GROUND=`
 vec2 p=vW.xz;float n=texture2D(uNoise,p*.013).r,n2=texture2D(uNoise,p*.11).r,g=texture2D(uNoise,p*.6).g;vec3 c;float k=floor(vK+.5),far=smoothstep(120.,30.,distance(vW,cameraPosition));float wet=uWet;
 if(k<.5){c=vec3(.075,.077,.082)*(.75+.5*n)+(g-.5)*.022*far;c*=1.-.25*smoothstep(.55,.7,texture2D(uNoise,p*.045+.3).r);}
 else if(k<1.5){vec2 q=p/vec2(.6);float r=mod(floor(q.y),2.)*.5;vec2 f=fract(q+vec2(r,0.));float e=smoothstep(.0,.05,f.x)*smoothstep(.0,.05,f.y);c=mix(vec3(.23,.225,.215),vec3(.33,.32,.30),mix(.8,e,far)*(.8+.4*h21(floor(q+vec2(r,0.)))*far))*(.8+.4*n);}
 else if(k<2.5){vec2 q=p/vec2(.45,.225);float r=mod(floor(q.y),2.)*.5;vec2 id=floor(q+vec2(r,0.)),f=fract(q+vec2(r,0.));float e=smoothstep(0.,.06,f.x)*smoothstep(0.,.1,f.y);float t=h21(id);c=mix(vec3(.36,.24,.18),mix(vec3(.42,.33,.26),vec3(.36,.36,.36),step(.6,t)),.6+.4*far)*(mix(.86,.6+.4*e,far))*(.8+.4*n);}
 else if(k<4.5)c=vec3(.34,.25,.16)*(.75+.5*n2)+(g-.5)*.03*far;
 else if(k<5.5)c=mix(vec3(.09,.075,.04),vec3(.16,.11,.045),n2)*(.6+.8*n);
 else if(k<6.5)c=mix(vec3(.105,.125,.045),vec3(.20,.18,.075),n2*.9)*(.65+.7*n)+(g-.5)*.03*far;
 else if(k<7.5){c=vec3(.12,.12,.125)*(.8+.4*n);vec2 f=abs(fract(vec2(p.x*.940+p.y*.342,p.y*.940-p.x*.342)/vec2(2.6,9.))-.5);c=mix(c,vec3(.45),smoothstep(.476,.484,f.x)*step(.22,f.y)*far);}
 else c=mix(vec3(.17,.165,.155),vec3(.25,.24,.215),n)*(.8+.3*n2)+(g-.5)*.02*far;
 diffuseColor.rgb=c;
 if(wet>.01){float pud=smoothstep(.62-.25*wet,.75-.2*wet,texture2D(uNoise,p*.05).r)*step(k,2.5);diffuseColor.rgb*=1.-.45*wet;vec3 N=normalize(vec3((texture2D(uNoise,p*.9+uTime*.21).r-.5)*.10,1.,(texture2D(uNoise,p*.9-uTime*.17).r-.5)*.10));vec3 R=reflect(V,N);float F=.03+.6*pow(1.-max(dot(-V,N),0.),4.);emi+=(skyc(R)+lamp(vW+R*vec3(9.,0.,9.))*uNight*.8)*F*wet*mix(.62,1.,pud);}
`;
export const ground=lit(L(),'ground',{vdecl:'attribute float gm;varying float vK;',vert:'vK=gm;',decl:'varying float vK;',d:GROUND});
export const base=lit(L({polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:6}),'ground',{vdecl:'attribute float gm;varying float vK;',vert:'vK=gm;',decl:'varying float vK;',d:GROUND});
export const paint=lit(L({polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-6}),'paint',{d:'float w=texture2D(uNoise,vW.xz*.35).r;float w2=texture2D(uNoise,vW.xz*1.7).b;if(w*.6+w2*.5<.33)discard;diffuseColor.rgb*=.75+.4*texture2D(uNoise,vW.xz*.05).r;'});
// 建物: bi = 種類, 乱数, 高さ, 店 / uv = 壁の横位置と高さ(m)
export const wall=lit(L(),'wall',{vdecl:'attribute vec4 bi;attribute vec2 bu;flat varying vec4 vB;varying vec2 vU;',vert:'vB=bi;vU=bu;',decl:`flat varying vec4 vB;varying vec2 vU;
 float bx(vec2 f,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return s.x*s.y;}`,d:`
 float ty=floor(vB.x+.5),sd=vB.y,H=vB.z;vec3 c=diffuseColor.rgb;vec2 u=vU;float dn=texture2D(uNoise,vec2(u.x*.021+sd*7.,u.y*.03)).r;
 if(vWN.y>.35){ // 屋根
  if(ty<.5||ty>6.5&&ty<7.5){float r=fract(u.y/.3);c*=.75+.35*smoothstep(0.,.5,r)*(.9+.2*dn);}else c=mix(vec3(.21,.21,.215),c,.25)*(.7+.6*texture2D(uNoise,vW.xz*.09).r);
 }else{
  float fh=ty<.5?2.9:ty<1.5?3.:ty>4.5&&ty<5.5?5.:3.5,fw=ty<.5?3.4:ty<1.5?3.2:ty<2.5?1.7:ty<3.5?1.5:ty<4.5?2.5:ty<5.5?6.:2.9;fw*=.88+.3*fract(sd*13.7);
  vec2 q=vec2(u.x/fw+sd*3.,u.y/fh),id=floor(q),f=fract(q),w=fwidth(q)*.7+.004;float r=h21(id+sd*91.),r2=h21(id*1.7+sd*37.),blur=clamp(max(w.x,w.y)*2.2-.35,0.,1.),win=0.,top=step(H-.6,u.y);
  vec3 gl=vec3(.05,.065,.08);float lit_=step(r,uLit*(ty<1.5?.62:ty>5.5?.2:.5));vec3 warm=mix(vec3(1.,.72,.38),vec3(.85,.93,1.),step(ty<1.5?.72:.35,r2));
  c*=.82+.3*dn;c*=.8+.2*smoothstep(0.,2.5,u.y);
  if(ty<.5){win=bx(f,vec2(.3,.32),vec2(.72,.78),w)*step(.38,r2);c*=.93+.07*smoothstep(.1,.2,fract(u.y/.24));}
  else if(ty<1.5){float rail=bx(f,vec2(-.1,.0),vec2(1.1,.36),w),div=1.-bx(f,vec2(.03,-.1),vec2(.97,1.1),w);vec3 rc=mix(c*1.08,vec3(.55,.6,.62),step(.5,fract(sd*5.3))*.5);win=bx(f,vec2(.16,.36),vec2(.86,.86),w);vec3 deep=c*.42;c=mix(deep,rc,max(rail,div));c=mix(c,c*.6,bx(f,vec2(-.1,.96),vec2(1.1,1.1),w));if(sd>.62){c=mix(deep/.42,c,.25);win=bx(f,vec2(.25,.3),vec2(.75,.74),w);}}
  else if(ty<2.5){float s=step(.5,fract(sd*9.1));win=s>.5?bx(f,vec2(-.1,.3),vec2(1.1,.8),w):bx(f,vec2(.12,.2),vec2(.88,.82),w);}
  else if(ty<3.5){win=bx(f,vec2(.04,.05),vec2(.96,.95),w);gl=mix(vec3(.04,.07,.09),vec3(.05,.09,.12),r);}
  else if(ty<4.5){float s=fract(sd*17.3);win=s<.4?bx(f,vec2(.18,.26),vec2(.82,.76),w):s<.7?bx(f,vec2(.06,.3),vec2(.94,.72),w):bx(f,vec2(.3,.2),vec2(.7,.8),w)*step(.25,r2);}
  else if(ty<5.5){c*=.86+.14*smoothstep(.2,.5,abs(fract(u.x/.35)-.5));win=bx(f,vec2(.15,.62),vec2(.85,.82),w)*step(.4,r2);}
  else if(ty<6.5){win=bx(f,vec2(.08,.28),vec2(.92,.78),w);c=mix(c,c*.7,bx(f,vec2(.48,.28),vec2(.52,.78),w));}
  else if(ty<7.5){float po=bx(vec2(fract(u.x/1.9),.5),vec2(.08,0.),vec2(.92,1.),w);c=mix(vec3(.13,.07,.04),mix(vec3(.62,.58,.5),vec3(.2,.11,.06),step(u.y,1.3)),po);win=0.;}
  else{win=bx(f,vec2(.04,.16),vec2(.96,.8),w);lit_=step(r,uLit*.95);}
  win*=1.-top;float shop=vB.w*step(u.y,3.7);vec3 shopT=vec3(1.);
  if(shop>.5){vec2 s=vec2(fract(u.x/3.6+sd),u.y/3.7);float g=bx(s,vec2(.05,.04),vec2(.95,.70),vec2(.01)),bd=bx(s,vec2(.0,.74),vec2(1.,.97),vec2(.01));float hid=floor(u.x/3.6+sd),hh=h21(vec2(hid,sd*50.));vec3 bc=hh<.2?vec3(.05,.09,.22):hh<.36?vec3(.04,.17,.11):hh<.5?vec3(.42,.06,.04):hh<.64?vec3(.75,.70,.58):hh<.8?vec3(.16,.09,.05):vec3(.06,.06,.07);c=mix(c*.7,bc*.55,bd);float open=step(.18,h21(vec2(hid,sd*9.)));win=g;gl=vec3(.10,.09,.08);lit_=open;float sh2=smoothstep(.12,.2,fract(s.y*5.2)),it=h21(floor(vec2(u.x*5.3,s.y*5.2*1.))+sd),dr=bx(s,vec2(.62,.04),vec2(.9,.66),vec2(.008));shopT=mix(vec3(.30+.7*it)*(.35+.65*sh2)*mix(vec3(1.),.4+.9*vec3(it,fract(it*7.),fract(it*13.)),.55),vec3(.55),dr)*mix(.55,1.05,s.y);if(hh>.33&&hh<.72){vec2 q=vec2(fract(u.x/.9+sd*3.),s.y);float lampp=smoothstep(.10,.0,length((q-vec2(.5,.56))*vec2(.45,1.))),wd=step(.93,fract(u.x*2.2));shopT=vec3(.62,.36,.17)*(.45+.75*s.y)*(1.-.4*wd)*(s.y<.20?.45:1.)+vec3(1.4,.95,.5)*lampp;shopT*=1.-.7*bx(q,vec2(.2,.18),vec2(.8,.24),vec2(.02));}else if(hh>.88){shopT=vec3(.55,.52,.46)*(.75+.35*s.y)*(.93+.07*step(.12,fract(u.x*7.)));}if(open<.5)c=mix(c,vec3(.32,.33,.34)*(.8+.2*step(.5,fract(u.y*9.))),g);if(open<.5)win=0.;warm=mix(vec3(1.,.78,.5),vec3(.95,.97,1.),step(.5,hh));emi+=bc*bd*uNight*.9*open;}
  vec3 R=reflect(V,vWN);R.y=abs(R.y);float F=.10+.75*pow(1.-abs(dot(V,vWN)),3.);if(ty>2.5&&ty<3.5)F+=.22;vec3 rf=skyc(R)*F*(.7+.5*texture2D(uNoise,vW.xz*.004+R.xz*.3).r);
  float av=ty<3.5&&ty>2.5?.8:ty<.5?.13:.34;float cov=mix(win,av*(1.-top),blur*(1.-shop));float cur=ty<2.5?mix(.35,1.,smoothstep(.0,.3,abs(f.x-.5)-.12*r2)):1.;float mul=ty>1.5&&ty<6.5&&shop<.5?1.-.55*(1.-smoothstep(.0,.03+w.x,abs(f.x-.5)))*(1.-blur):1.;vec3 e=warm*shopT*mul*cur*(shop>.5?1.15:.34+.5*r)*(.75+.5*texture2D(uNoise,u*.4).r);float lf=mix(lit_,uLit*(ty<1.5?.62:.5),blur);
  c=mix(c,gl,cov);emi+=cov*(rf*(1.-.7*lf*uNight)+e*lf*mix(.12,1.,uNight)*(shop>.5?1.:uNight));
  lm=.55*exp(-u.y*.16);
 }
 diffuseColor.rgb=c;`});
export const props=lit(L({side:T.DoubleSide}),'props',{vdecl:'attribute float em;varying float vE;',vert:'vE=em;',decl:'varying float vE;',d:'if(vE>.001){float on=vE>1.5?1.:uNight;emi+=diffuseColor.rgb*fract(vE)*8.*on;}'});
export const sign=lit(new T.MeshLambertMaterial({side:T.DoubleSide}),'sign',{vdecl:'attribute vec2 su;attribute float sf;varying vec2 vS;flat varying float vF;',vert:'vS=su;vF=sf;',decl:'varying vec2 vS;flat varying float vF;',d:`vec3 t=texture2D(uSigns,vS).rgb;diffuseColor.rgb=t*.85;float fl=vF>.93?step(.12,fract(sin(floor(uTime*9.)*vF*77.)*43.)):1.;emi+=t*uNight*(.75+vF*.75)*fl;`});
const leafTex=(()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),R=rng(21);g.clearRect(0,0,256,256);for(let i=0;i<230;i++){const a=R()*6.28,r=Math.sqrt(R())*104,x=128+Math.sin(a)*r,y=128+Math.cos(a)*r,s=9+R()*9,v=120+R()*135|0;g.save();g.translate(x,y);g.rotate(R()*6.28);g.fillStyle=`rgb(${v},${v},${v})`;g.beginPath();g.moveTo(0,-s);g.quadraticCurveTo(s*.62,-s*.1,0,s);g.quadraticCurveTo(-s*.62,-s*.1,0,-s);g.fill();g.restore()}const t=new T.CanvasTexture(c);t.anisotropy=2;return t})();
U.uLeaf={value:leafTex};
export const leaf=lit(L({side:T.DoubleSide}),'leaf',{vdecl:'attribute float em;attribute vec2 lu;varying float vE;varying vec2 vL;',vert:'vE=em;vL=lu;',decl:'varying float vE;varying vec2 vL;uniform sampler2D uLeaf;',d:'if(vE<.5){float t=texture2D(uNoise,vW.xz*.12+vW.y*.09).r,s=1.;if(vL.x>-.5){vec4 q=texture2D(uLeaf,vL);if(q.a<.42)discard;s=q.r;}diffuseColor.rgb*=(.5+.8*t)*(.45+.75*s);emi+=diffuseColor.rgb*uSunC*pow(max(dot(V,uSun),0.),3.)*.3;}lm=.9;'});
leaf.shadowSide=T.DoubleSide;
export const leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
leafDepth.onBeforeCompile=s=>{s.uniforms.uLeaf=U.uLeaf;s.vertexShader='attribute vec2 lu;varying vec2 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=lu;');s.fragmentShader='varying vec2 vL;uniform sampler2D uLeaf;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vL.x>-.5&&texture2D(uLeaf,vL).a<.42)discard;')};
export const water=lit(new T.MeshLambertMaterial({color:0x0c1a1a}),'water',{d:`vec2 p=vW.xz;vec2 a=vec2(texture2D(uNoise,p*.045+uTime*vec2(.012,.02)).r,texture2D(uNoise,p*.05-uTime*vec2(.017,.009)).r)-.45,b=vec2(texture2D(uNoise,p*.21+uTime*.04).r,texture2D(uNoise,p*.19-uTime*.05).r)-.45;vec3 N=normalize(vec3(a.x*.35+b.x*.22,1.,a.y*.35+b.y*.22));vec3 R=reflect(V,N);R.y=abs(R.y);float F=.04+.9*pow(1.-max(dot(-V,N),0.),4.);emi+=skyc(R)*F;diffuseColor.rgb=mix(vec3(.02,.045,.04),vec3(.05,.07,.05),texture2D(uNoise,p*.01).r);`});
export const roofGlass=lit(L({transparent:true,opacity:.34,side:T.DoubleSide,depthWrite:false}),'rg',{d:'emi+=vec3(1.,.93,.8)*uNight*.35;'});
// 車: kd 0塗装 1そのまま 2ガラス 3ヘッドライト 4テール 5赤色灯 6ウインカー / st = ライト, ブレーキ, 回転灯, 傷
export const car=lit(L(),'car',{vdecl:'attribute float kd;attribute vec4 st;varying float vK;varying vec4 vS;varying vec3 vO;',vert:'vK=kd;vS=st;vO=position;\n#ifdef USE_INSTANCING_COLOR\n vColor=kd<.5?instanceColor:color;\n#endif\n',decl:'varying float vK;varying vec4 vS;varying vec3 vO;',d:`
 float k=floor(vK+.5);vec3 R=reflect(V,normalize(vWN));vec3 e=skyc(vec3(R.x,abs(R.y),R.z));if(R.y<0.)e*=.35;float F=pow(1.-abs(dot(V,normalize(vWN))),4.);
 if(k<.5){float dm=vS.w,sc=smoothstep(1.-dm*.75,1.05-dm*.75,texture2D(uNoise,vO.zy*.35+vO.x*.2).r+.25*texture2D(uNoise,vO.xz*1.3).g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.07),sc*step(.02,dm));emi+=e*(.045+.55*F)*(1.-sc);}
 else if(k<2.5&&k>1.5){emi+=e*(.10+.7*F);}
 else if(k<3.5&&k>2.5){emi+=mix(e*.2,vec3(1.,.95,.82)*5.,vS.x);}
 else if(k<4.5&&k>3.5){emi+=vec3(1.,.04,.02)*(vS.x*.7+vS.y*3.5);}
 else if(k<5.5&&k>4.5){float t=sin(uTime*11.+vO.x*3.);emi+=vec3(1.,.03,.02)*vS.z*(1.+5.*max(t,0.));}
 else if(k<6.5&&k>5.5){emi+=vec3(1.,.85,.5)*vS.x*1.5;}`});
export const body=lit(L(),'body',{});
