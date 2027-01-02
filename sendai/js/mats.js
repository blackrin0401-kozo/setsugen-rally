// 素材とシェーダー (物理ベース)。環境の映り込みは街を撮った立方体画像 uEnv、質感は uTC(色)/uTN(法線と粗さ)の重ね画像。
// ぜんぶ同じ「夜の灯りの地図」(uLM)を読むので、街灯の下を通る人や車もちゃんと照らされる
import {T,rng,once} from './util.js';
export const U={uTime:{value:0},uNight:{value:0},uWet:{value:0},uSnow:{value:0},uLM:{value:null},uLMb:{value:new T.Vector4},uHT:{value:null},uHb:{value:new T.Vector4},uNoise:{value:null},uAir:{value:null},uAb:{value:new T.Vector4(0,0,1,1)},uSky:{value:new T.Color},uHor:{value:new T.Color},uSun:{value:new T.Vector3},uSunC:{value:new T.Color},uLit:{value:0},uPag:{value:0},uSigns:{value:null},uMoji:{value:null},uEnv:{value:null},uTC:{value:null},uTN:{value:null},uFr:{value:0},uFog:{value:new T.Vector4(.0006,45,0,0)},uSoft:{value:1},uEnvK:{value:1},uLp:{value:Array.from({length:14},()=>new T.Vector4)},uLc:{value:Array.from({length:14},()=>new T.Vector4)},uLd:{value:Array.from({length:14},()=>new T.Vector3)}};
{const N=256,d=new Uint8Array(N*N*4),r=rng(5),o=[];for(let k=0;k<4;k++){const g=[8,16,32,64][k],a=Array.from({length:g*g},r);o.push([g,a])}
 const s=(g,a,x,y)=>{const i=x|0,j=y|0,f=x-i,h=y-j,u=f*f*(3-2*f),v=h*h*(3-2*h),q=(x,y)=>a[(y%g)*g+x%g];return(q(i,j)*(1-u)+q(i+1,j)*u)*(1-v)+(q(i,j+1)*(1-u)+q(i+1,j+1)*u)*v};
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){let n=0,w=.5;for(const[g,a]of o){n+=s(g,a,x/N*g,y/N*g)*w;w*=.55}const i=(y*N+x)*4;d[i]=n*230;d[i+1]=r()*255;d[i+2]=s(o[2][0],o[2][1],x/N*32,y/N*32)*255;d[i+3]=255}
 const t=new T.DataTexture(d,N,N);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;U.uNoise.value=t}
// 重ね画像を読む。1枚の大きな画像を 1024px ずつ切り出して層にする
export async function loadTex(size=1024){const get=async(f,srgb)=>{const b=await createImageBitmap(await(await fetch(f)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),nx=4,ny=b.height/1024,c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d',{willReadFrequently:true}),d=new Uint8Array(size*size*4*nx*ny);g.imageSmoothingQuality='high';for(let k=0;k<nx*ny;k++){g.drawImage(b,k%nx*1024,(k/nx|0)*1024,1024,1024,0,0,size,size);d.set(g.getImageData(0,0,size,size).data,k*size*size*4)}b.close();const t=new T.DataArrayTexture(d,size,size,nx*ny);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=T.SRGBColorSpace;t.needsUpdate=true;return once(t)};
 const v='',[a,b]=await Promise.all([get('a/t_c.webp'+v,1),get('a/t_n.webp'+v,0)]);U.uTC.value=a;U.uTN.value=b;
 // 航空写真から読んだ地面: R 草, G 土, B 明るさ
 const q=await createImageBitmap(await(await fetch('a/air.webp')).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),t=new T.Texture(q);t.flipY=false;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;U.uAir.value=once(t)}
export const LN=14;
export const GOUT='layout(location=1) out highp vec4 gB;\n';
export const FOGF=`vec3 fogc(vec3 d){float y=clamp(d.y,0.,1.);vec3 c=mix(uHor,uSky,pow(y,.6)*.75);float s=max(dot(d,uSun),0.);return c+uSunC*(pow(s,5.)*.045+pow(s,40.)*.09);}
float foga(vec3 w,vec3 e){vec3 d=w-e;float l=length(d),H=70.,y0=e.y-uFog.y,dy=d.y;float k=abs(dy)<.5?exp(-max(y0,0.)/H):(exp(-max(y0,0.)/H)-exp(-max(y0+dy,0.)/H))*H/dy;return 1.-exp(-l*uFog.x*clamp(k,.12,1.));}`;
const HEAD=`
${GOUT}
uniform float uTime,uNight,uWet,uSnow,uLit,uPag,uFr,uSoft,uEnvK;uniform sampler2D uLM,uNoise,uSigns,uHT,uAir;uniform vec4 uLMb,uFog,uHb,uAb;uniform vec3 uSky,uHor,uSun,uSunC;uniform samplerCube uEnv;uniform highp sampler2DArray uTC,uTN;
uniform vec4 uLp[${LN}];uniform vec4 uLc[${LN}];uniform vec3 uLd[${LN}];
varying vec3 vW;varying vec3 vWN;
float gSh=1.,gAO=1.,gCC=1.,gFl=0.;
float h21(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}
vec3 lamp(vec3 w){vec3 l=texture2D(uLM,(w.xz-uLMb.xy)/uLMb.zw).rgb;float m=dot(l,vec3(.34));l=mix(vec3(m),l,.62);return l*l*1.7;}
vec3 envR(vec3 d,float r){return min(textureLod(uEnv,d,sqrt(r)*1.15*6.2).rgb,vec3(40.))*uEnvK;}
vec3 envI(vec3 d){vec3 c=(textureLod(uEnv,d,6.).rgb*.6+textureLod(uEnv,d,7.).rgb*.4)*uEnvK;return mix(c,vec3(1.05,1.,.94)*dot(c,vec3(.25,.6,.15)),.5);}
float bx(vec2 f,vec2 a,vec2 b,vec2 w){vec2 s=smoothstep(a-w,a+w,f)*(1.-smoothstep(b-w,b+w,f));return s.x*s.y;}
vec4 tex(float l,vec2 p){return texture(uTC,vec3(p,l));}
vec3 texN(float l,vec2 p){vec3 n=texture(uTN,vec3(p,l)).rgb;return vec3(n.xy*2.-1.,n.z);}
vec2 oct(vec3 n){n/=abs(n.x)+abs(n.y)+abs(n.z);vec2 o=n.y>=0.?n.xz:(1.-abs(n.zx))*vec2(n.x>=0.?1.:-1.,n.z>=0.?1.:-1.);return o;}
${FOGF}
// 奥行きのある部屋: 窓の向こうに天井・床・壁・家具を描く。p=窓面での位置(m) s=部屋の幅と高さ D=奥行き r=視線(右,上,奥)
vec3 room(vec2 p,vec2 s,float D,vec3 r,float k,float lit){r+=vec3(1e-4);vec3 t=vec3(((r.x>0.?s.x:0.)-p.x)/r.x,((r.y>0.?s.y:0.)-p.y)/r.y,D/r.z);float m=min(t.x,min(t.y,t.z));vec3 h=vec3(p,0.)+r*m;vec3 wc=mix(vec3(.62,.58,.52),vec3(.5,.53,.55),fract(k*7.7));vec3 c;float z=h.z/D;
 if(m==t.y){if(r.y>0.){c=vec3(.75);vec2 q=fract(vec2(h.x/1.6,h.z/1.8));c+=lit*5.*bx(q,vec2(.2,.38),vec2(.8,.6),vec2(.03));}else c=mix(vec3(.24,.19,.15),vec3(.28,.29,.31),step(.5,fract(k*3.3)));}
 else{c=m==t.z?wc:wc*.82;float u=m==t.z?h.x:h.z,b=h21(vec2(floor(u/.55),floor(h.y/.36))+k*31.),fu=step(h.y,.75+1.3*step(.55,h21(vec2(floor(u/1.7),k*17.))));c=mix(c,mix(vec3(.18,.15,.13),vec3(.55,.5,.44),b)*mix(.6,1.1,fract(b*7.)),fu*.85);}
 return c*(1.-.55*z)*(.55+.45*smoothstep(0.,1.2,min(min(h.x,s.x-h.x),D-h.z)+.4));}
`;
// 影: 3段の影地図。近いほど細かく、遮るものから離れるほど縁がぼける
const CSM=`
#if NUM_DIR_LIGHT_SHADOWS>2
vec2 vog(int i,float n,float a){float r=sqrt((float(i)+.5)/n),t=float(i)*2.39996+a;return vec2(cos(t),sin(t))*r;}
float shp(sampler2D m,vec3 c,float px,float rng,float wid,float a){float bl=0.,bn=0.;float sr=clamp(1.1/wid,px*2.,.03)*uSoft;for(int i=0;i<8;i++){float d=unpackRGBAToDepth(texture2D(m,c.xy+vog(i,8.,a)*sr));if(d<c.z){bl+=d;bn+=1.;}}if(bn<.5)return 1.;float pen=clamp((c.z-bl/bn)*rng*.030/wid,px*1.1,sr),s=0.;for(int i=0;i<14;i++)s+=step(c.z,unpackRGBAToDepth(texture2D(m,c.xy+vog(i,14.,a+1.7)*pen)));return s/14.;}
float edg(vec3 c){vec2 q=abs(c.xy-.5);return max(q.x,q.y);}
float csm(){float a=fract(52.9829*fract(dot(gl_FragCoord.xy+uFr*5.588,vec2(.06711056,.00583715))))*6.2832;vec3 c=vDirectionalShadowCoord[0].xyz;float e=edg(c);float s=1.,k=1.-smoothstep(.42,.485,e);if(k>0.)s=shp(directionalShadowMap[0],c-vec3(0.,0.,.00025),1./directionalLightShadows[0].shadowMapSize.x,SR,SW0,a);if(k<1.){vec3 d=vDirectionalShadowCoord[1].xyz;float e2=edg(d),k2=1.-smoothstep(.43,.49,e2),t=1.;if(k2>0.)t=shp(directionalShadowMap[1],d-vec3(0.,0.,.0005),1./directionalLightShadows[1].shadowMapSize.x,SR,SW1,a);if(k2<1.){vec3 f=vDirectionalShadowCoord[2].xyz;float k3=1.-smoothstep(.44,.49,edg(f)),v=1.;if(k3>0.){v=0.;float px=1.6/directionalLightShadows[2].shadowMapSize.x;for(int i=0;i<8;i++)v+=step(f.z-.0006,unpackRGBAToDepth(texture2D(directionalShadowMap[2],f.xy+vog(i,8.,a)*px)));v*=.125;if(f.z>.998)v=1.;}t=mix(mix(1.,v,k3),t,k2);}s=mix(t,s,k);}return s;}
#else
float csm(){return 1.;}
#endif
`;
export const SR=520,SW=[34,130,620];   // 影の奥行きと、各段の一辺(m)
const LFB=(()=>{const s=T.ShaderChunk.lights_fragment_begin,a=s.indexOf('#if ( NUM_DIR_LIGHTS > 0 )'),b=s.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');return s.slice(0,a)+`
#if NUM_DIR_LIGHTS>0
 getDirectionalLightInfo(directionalLights[0],directLight);directLight.color*=gSh>0.?gSh*csm():0.;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
 vec3 gBack=directLight.color;
#endif
 if(uNight>.02)for(int i=0;i<${LN};i++){vec4 l=uLp[i];if(l.w<=0.)break;vec3 d=l.xyz-vW;float q=dot(d,d),r=sqrt(q);if(r>l.w)continue;d/=r;float w=1.-pow(r/l.w,4.);float k=w*w/(q+.8);float co=uLc[i].w;if(co>-1.)k*=smoothstep(co,co+(1.-co)*.55,dot(-d,uLd[i]));if(k<=0.)continue;directLight.direction=normalize((viewMatrix*vec4(d,0.)).xyz);directLight.color=uLc[i].rgb*k*uNight;directLight.visible=true;RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);}
`+s.slice(b)})();
const LFM=`{vec3 Rw=reflect(V,gN);iblIrradiance+=envI(gN)*PI*gAO;radiance+=envR(Rw,material.roughness)*mix(gAO,1.,.35);
#ifdef USE_CLEARCOAT
 clearcoatRadiance+=envR(reflect(V,gNg),material.clearcoatRoughness);
#endif
}`;
// name: シェーダーの識別子, d: 色を決めるGLSL (diffuseColor, emi, rough, metal, Nw を書き換える), vert: 頂点側の追加
export function lit(m,name,{decl='',vdecl='',vert='',vpre='',vnorm='',d='',dyn=0}={}){
 const old=m.onBeforeCompile;
 m.onBeforeCompile=(s,r)=>{old?.call(m,s,r);Object.assign(s.uniforms,U);
  if(vnorm)s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+vnorm);if(m.u)Object.assign(s.uniforms,m.u);s.vertexShader=s.vertexShader.replace('#include <common>',`#include <common>\nvarying vec3 vW;varying vec3 vWN;\n${vdecl}`).replace('#include <begin_vertex>',`#include <begin_vertex>\n${vpre}`).replace('#include <fog_vertex>',`#include <fog_vertex>
   {vec4 wp=vec4(transformed,1.);vec3 wn=objectNormal;
   #ifdef USE_INSTANCING
    wp=instanceMatrix*wp;wn=mat3(instanceMatrix)*wn;
   #endif
   wp=modelMatrix*wp;vW=wp.xyz;vWN=normalize(mat3(modelMatrix)*wn);${vert}}`);
  const tr=m.transparent;
  s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\n${HEAD}${decl}`).replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n'+CSM.replace(/SR/g,SR.toFixed(1)).replace(/SW(\d)/g,(_,i)=>SW[i].toFixed(1))).replace('#include <emissivemap_fragment>',`
   vec3 emi=vec3(0.);float lm=1.,rough=roughnessFactor,metal=metalnessFactor;vec3 V=normalize(vW-cameraPosition),Ng=normalize(vWN);
   #ifdef DOUBLE_SIDED
    if(!gl_FrontFacing)Ng=-Ng;
   #endif
   vec3 Nw=Ng;
   ${d}
   if(uSnow>.01&&Ng.y>.4){float sn=smoothstep(1.-uSnow,1.25-uSnow,texture2D(uNoise,vW.xz*.03).r*1.2+texture2D(uNoise,vW.xz*.31).r*.2+Ng.y*.35);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.82,.86,.92),sn*.93);rough=mix(rough,.7,sn);metal*=1.-sn;Nw=normalize(mix(Nw,Ng+vec3(texture2D(uNoise,vW.xz*.4).r-.5,0.,texture2D(uNoise,vW.zx*.4).r-.5)*.5,sn));emi*=1.-sn;}
   vec3 gN=normalize(Nw),gNg=Ng;roughnessFactor=clamp(rough,.03,1.);metalnessFactor=metal;normal=normalize((viewMatrix*vec4(gN,0.)).xyz);
   #ifdef USE_CLEARCOAT
    clearcoatNormal=normalize((viewMatrix*vec4(gNg,0.)).xyz);
   #endif
   totalEmissiveRadiance+=emi+diffuseColor.rgb*lamp(vW)*uNight*lm;`).replace('#include <lights_physical_fragment>',`#include <lights_physical_fragment>
   #ifdef USE_CLEARCOAT
    material.clearcoat*=gCC;
   #endif`).replace('#include <lights_fragment_begin>',LFB).replace('#include <lights_fragment_maps>',LFM).replace('#include <fog_fragment>',`{float a=foga(vW,cameraPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,fogc(V),a);${tr?'gB=vec4(0.);':`vec3 F=EnvironmentBRDF(normal,geometryViewDir,material.specularColor,1.,material.roughness);float w=dot(F,vec3(.333)),ro=material.roughness;vec3 gn=gN;
   #ifdef USE_CLEARCOAT
    if(gCC>.5){w=.04+.96*pow(1.-clamp(dot(-V,gNg),0.,1.),5.);ro=.04;gn=gNg;}
   #endif
   gB=vec4(oct(gn),ro+${dyn?'2.':'0.'},w*(1.-a));`}}`)};
 m.customProgramCacheKey=()=>name+(m.transparent?1:0);return m}
const L=(o={})=>new T.MeshStandardMaterial({vertexColors:true,roughness:.7,...o});
// 地面: gm 0車道 1歩道 2石畳 4グラウンド 5林 6草 7駐車場 8デッキ 9敷地
const GROUND=`
 vec2 p=vW.xz;float n=texture2D(uNoise,p*.013).r,n2=texture2D(uNoise,p*.11).r;vec3 c;float k=floor(vK+.5),ds=distance(vW,cameraPosition);float wet=uWet,dirt=texture2D(uNoise,p*.035+.4).r;vec3 tn=vec3(0.,0.,.9);float nk=1.,pd=0.;
 if(Ng.y<.5){c=tex(6.,vec2(p.x+p.y,-vW.y)/3.6).rgb*.62;wet*=.3;rough=.8;}
 else{
 if(k<.5||k>6.5&&k<7.5){vec2 q=p*.25,r=mat2(.8,.6,-.6,.8)*p*.137;float b=smoothstep(.35,.65,n2);c=mix(tex(0.,q).rgb,tex(0.,r).rgb,b)*1.05;tn=mix(texN(0.,q),texN(0.,r),b);c*=.72+.5*n;c*=1.-.22*smoothstep(.55,.72,dirt);float pt=step(.86,h21(floor(p/vec2(7.,3.1))+3.))*bx(fract(p/vec2(7.,3.1)),vec2(.1),vec2(.9),vec2(.01));c*=1.-.24*pt;c*=vec3(1.05,1.,.92);pd=smoothstep(.55,.72,texture2D(uNoise,p*.05).r);
  if(k>6.){c*=1.25;vec2 f=abs(fract(vec2(p.x*.940+p.y*.342,p.y*.940-p.x*.342)/vec2(2.6,9.))-.5);float w=smoothstep(.476,.484,f.x)*step(.22,f.y)*smoothstep(.25,.4,n2);c=mix(c,vec3(.55),w);}}
 else if(k<1.5){vec2 q=p/2.4;c=tex(1.,q).rgb*(.78+.4*n);tn=texN(1.,q);c*=1.-.25*smoothstep(.55,.75,dirt);pd=smoothstep(.62,.8,texture2D(uNoise,p*.09).r)*.8;}
 else if(k<2.5){vec2 q=p/2.;c=tex(2.,q).rgb*(.72+.42*n);tn=texN(2.,q);c*=1.-.18*smoothstep(.55,.75,dirt);pd=smoothstep(.62,.8,texture2D(uNoise,p*.09).r)*.6;}
 else if(k<4.5){vec3 ar=texture2D(uAir,(p-uAb.xy)*uAb.zw).rgb;float g=smoothstep(.40,.55,ar.r);c=mix(tex(5.,p/3.).rgb*(.6+.6*n),vec3(.042,.064,.034)*(.8+.3*n+.2*n2),g);tn=mix(texN(5.,p/3.),texN(3.,p/1.2),g);}
 else if(k<5.5){c=mix(tex(4.,p/3.).rgb*vec3(.8,.72,.6),tex(3.,p/2.6).rgb*vec3(.9,.8,.6),smoothstep(.35,.6,n2)*.8)*(.26+.34*n)*vec3(.82,.95,.75);tn=texN(4.,p/3.);}
 else if(k<6.5){float b=smoothstep(.4,.6,n);c=mix(tex(3.,p/2.2).rgb,tex(3.,p.yx/3.1+.3).rgb,b)*mix(vec3(1.),vec3(1.25,1.05,.75),n2*.6)*(.55+.6*n);tn=texN(3.,p/2.2);vec3 ar=texture2D(uAir,(p-uAb.xy)*uAb.zw).rgb;c=mix(tex(5.,p/3.).rgb*.72,c,smoothstep(.08,.34,ar.r+.16*(n2-.5)));}
 else if(k<8.5){vec2 q=p/3.2;c=tex(11.,q).rgb*(.86+.25*n);tn=texN(11.,q);pd=smoothstep(.6,.8,texture2D(uNoise,p*.09).r)*.7;}
 else{float a=texture2D(uNoise,p*.0043+.17).r,b=smoothstep(.46,.60,a+.10*(n2-.5)),g=smoothstep(.60,.70,texture2D(uNoise,p*.0061+.53).r+.06*(n2-.5));vec3 t5=tex(5.,p/3.).rgb;t5=mix(t5,vec3(dot(t5,vec3(.333))),.55);vec3 ar=texture2D(uAir,(p-uAb.xy)*uAb.zw).rgb;b=smoothstep(.20,.55,ar.g+.3*(n2-.5));g=smoothstep(.34,.56,ar.r+.28*(n2-.5));float lt=smoothstep(.45,.75,ar.b);c=mix(tex(0.,p*.22).rgb*1.45*(.86+.22*n2),t5*.95,max(b,lt*.35));c*=mix(1.,clamp(ar.b*2.3,.72,1.55),.8)*vec3(1.06,1.,.90);c=mix(c,mix(tex(3.,p/2.4).rgb,tex(3.,p.yx/3.1+.3).rgb,n)*vec3(1.05,1.,.75)*.78,g);c*=.80+.30*n;tn=mix(mix(texN(0.,p*.22),texN(5.,p/3.),b),texN(3.,p/2.4),g);}
 rough=tn.z;float fd=1.-smoothstep(18.,90.,ds);Nw=normalize(vec3(tn.x*nk*fd,1.,tn.y*nk*fd)+Ng-vec3(0.,1.,0.));
 if(wet>.01){float pud=pd*smoothstep(0.,.8,wet)*step(.98,Ng.y);c*=1.-.42*wet;rough=mix(rough,mix(.34,.05,pud),wet*(k<4.?1.:.5));vec2 rp=vec2(texture2D(uNoise,p*1.3+uTime*.31).r-.5,texture2D(uNoise,p*1.3-uTime*.27).r-.5)*.05;Nw=normalize(mix(Nw,vec3(rp.x,1.,rp.y),max(pud,.0)*wet));Nw=normalize(mix(Nw,vec3(0.,1.,0.),wet*.45));c=mix(c,c*.55,pud*wet);}
 }
 diffuseColor.rgb=c;
`;
const GO={vdecl:'attribute float gm;varying float vK;',vert:'vK=gm;',decl:'varying float vK;',d:GROUND};
export const ground=lit(L(),'ground',GO);
export const base=lit(L({polygonOffset:true,polygonOffsetFactor:2,polygonOffsetUnits:6}),'ground',GO);
export const pave=lit(L({polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:3}),'ground',GO);
export const paint=lit(L({polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-6}),'paint',{d:'float w=texture2D(uNoise,vW.xz*.35).r,w2=texture2D(uNoise,vW.xz*1.7).b;vec3 a=tex(0.,vW.xz*.25).rgb,tn=texN(0.,vW.xz*.25);if(w*.6+w2*.5<.33)discard;diffuseColor.rgb*=(.62+.4*texture2D(uNoise,vW.xz*.05).r)*(.75+a.g*1.6);rough=.62;Nw=normalize(vec3(tn.x*.6,1.,tn.y*.6));if(uWet>.01){diffuseColor.rgb*=1.-.25*uWet;rough=mix(rough,.22,uWet);Nw=normalize(mix(Nw,vec3(0.,1.,0.),uWet*.6));}'});
// 建物: bi = 種類, 乱数, 高さ, 店 / bu = 壁の横位置と高さ(m)
const WALLD=`
 float ty=floor(vB.x+.5),sd=vB.y,H=vB.z;vec3 c=diffuseColor.rgb;vec2 u=vU;float dn=texture2D(uNoise,vec2(u.x*.021+sd*7.,u.y*.03)).r,ds=distance(vW,cameraPosition),fd=1.-smoothstep(25.,110.,ds);
 if(Ng.y>.35){lm=.14; // 屋根
  if(ty<.5||ty>6.5&&ty<7.5){vec2 q=vec2(u.x/.27,u.y/.30);vec2 f=fract(q);float a=sin(f.x*6.283);c*=.7+.45*smoothstep(0.,.25,f.y)*(.85+.3*h21(floor(q)));vec3 T=normalize(cross(vec3(0.,1.,0.),Ng)+1e-5);Nw=normalize(Ng+T*cos(f.x*6.283)*.45*fd-cross(Ng,T)*(f.y<.12?.6:0.)*fd);rough=.42;}
  else{vec2 q=vW.xz/3.;vec3 t=tex(9.,q).rgb;c=(vB.w>1.5?c*mix(vec3(1.),t*1.9,.55)*(.72+.5*texture2D(uNoise,vW.xz*.05).r):mix(vec3(.30,.31,.30),vec3(.24,.30,.27),step(.6,sd))*t*(.6+.7*texture2D(uNoise,vW.xz*.05).r));vec3 tn=texN(9.,q);Nw=normalize(vec3(tn.x*fd,1.,tn.y*fd));rough=.88;float pd=smoothstep(.55,.7,texture2D(uNoise,vW.xz*.08).r)*uWet;rough=mix(rough,.08,pd);c*=1.-.35*uWet;}
 }else{
  vec3 T=vec3(-Ng.z,0.,Ng.x);vec3 ry=vec3(dot(V,T),V.y,max(dot(V,-Ng),.04));vec3 sr=vec3(dot(uSun,T),uSun.y,max(dot(uSun,Ng),.02));
  float fh=ty<.5?2.9:ty<1.5?3.:ty>4.5&&ty<5.5?5.:ty>9.5&&ty<10.5?3.1:ty>11.5?3.05:3.5,fw=ty<.5?3.4:ty<1.5?3.2:ty<2.5?1.7:ty<3.5?1.5:ty<4.5?2.5:ty<5.5?6.:ty>9.5&&ty<10.5?5.4:ty>11.5?3.:2.9;fw*=.88+.3*fract(sd*13.7);float cm=step(12.5,ty),ct=floor(ty+.001),cf=floor(fract(vB.x+.001)*10.);if(cm>.5){fh=H/max(1.,floor(H/3.75+.35));fw=(ct<13.5?6.2:ct<14.5?2.9:ct<15.5?6.6:5.4)*(.94+.12*fract(sd*13.7));}
  vec2 q=vec2(u.x/fw+sd*3.,u.y/fh),id=floor(q),f=fract(q),w=fwidth(q)*.7+.004;float r=h21(id+sd*91.),r2=h21(id*1.7+sd*37.),blur=clamp(max(w.x,w.y)*2.2-.35,0.,1.),win=0.,top=step(H-.6,u.y),fr=0.;
  vec4 W=vec4(0.);float rec=.16;float lit_=step(r,uLit*(ty<1.5?.62:ty>5.5?.2:.5));vec3 warm=mix(vec3(1.,.70,.38),vec3(.86,.93,1.),step(ty<1.5?.72:.35,r2));
  // 仕上げ: タイル, 吹付け, コンクリート
  float fin=fract(sd*7.31);float ly=ty<.5?7.:ty<1.5?(fin<.68?8.:7.):ty<2.5?(fin<.5?8.:fin<.8?6.:7.):ty<4.5?(fin<.55?8.:fin<.8?7.:6.):ty>5.5&&ty<10.5?6.:ty>11.5&&fin<.5?8.:7.,sc=1.;if(cm>.5)top=0.;if(cm>.5)ly=cf<.5?7.:cf<1.5?8.:cf<2.5?6.:7.;sc=ly>7.5?1.2:ly<6.5?3.6:3.;vec2 tp=vec2(u.x,-u.y)/sc;vec3 tn=texN(ly,tp);if(ly>6.5&&ly<7.5)tn.xy*=.4;vec3 tc=tex(ly,tp).rgb;float bal=0.,in_=0.;
  c*=.86+.26*dn;
  if(ty<.5){W=vec4(.3,.32,.72,.78)*step(.38,r2);float s=fract(u.y/.24);if(fin>.4){c*=.9+.1*smoothstep(.04,.12,s);tn=vec3(0.,s<.1?-.22:0.,.75);tc=vec3(.95);}rec=.09;float tw=fract(sd*23.7);if(H>5.4&&tw>.42){float lo=1.-step(3.05,u.y);c*=mix(vec3(1.),tw>.8?vec3(.42,.33,.27):tw>.62?vec3(.50,.54,.58):vec3(.78,.66,.54),lo);float bl=smoothstep(.10,.07,abs(u.y-3.05));c=mix(c,tw>.62?vec3(.62,.60,.56):vec3(.20,.16,.13),bl);}}
  else if(ty<1.5){if(sd>.62)W=vec4(.25,.3,.75,.74);else{W=vec4(.10,.02,.92,.80);bal=1.;rec=1.25;}}
  else if(ty<2.5){W=step(.5,fract(sd*9.1))>.5?vec4(-.1,.3,1.1,.82):vec4(.12,.2,.88,.84);rec=.22;}
  else if(ty<3.5){W=vec4(.03,.035,.97,.965);rec=.05;}
  else if(ty<4.5){float s=fract(sd*17.3);W=s<.4?vec4(.18,.26,.82,.76):s<.7?vec4(.06,.3,.94,.74):vec4(.3,.2,.7,.8)*step(.25,r2);rec=.18;}
  else if(ty<5.5){float s=fract(u.x/.32);tn=vec3(cos(s*6.283)*.7,0.,.5);tc=vec3(.9+.1*sin(s*6.283));W=vec4(.15,.62,.85,.82)*step(.4,r2);rec=.1;}
  else if(ty<6.5)W=vec4(.08,.28,.92,.80);
  else if(ty<7.5){float po=bx(vec2(fract(u.x/1.9),.5),vec2(.08,0.),vec2(.92,1.),w);c=mix(vec3(.13,.07,.04),mix(vec3(.62,.58,.5),vec3(.2,.11,.06),step(u.y,1.3)),po);}
  else if(ty<9.5)W=vec4(.04,.16,.96,.84);
  else if(ty<10.5)W=vec4(-.1,.34,1.1,.92);
  else if(ty<11.5){float s=fract(u.x/1.);tn=vec3(s<.03?-.5:s>.97?.5:0.,0.,.62);tc=vec3(s<.03||s>.97?.72:.93);c*=1.-.10*step(u.y,.5);}
  else if(cm<.5)W=vec4(.27,.30,.73,.80);
  else{ // 大学の校舎: 13 ベランダの横帯, 14 縦の柱列, 15 柱のあいだの帯窓, 16 窓の少ない壁。仕上げは小数第1位
   if(cf>2.5){float s=fract(u.x/.9);tn=vec3(s<.04?-.4:0.,0.,.55);tc=vec3(s<.04?.74:.92);}
   if(ct<13.5){W=vec4(.045,.36,.955,.93);rec=.95;c*=1.-.16*smoothstep(.05,.0,f.y);}
   else if(ct<14.5){float po=1.-step(.36,f.x);W=vec4(.40,.13,.985,.97);rec=.34;c=mix(vec3(.075,.078,.082),c*(.80+.2*smoothstep(.0,.06,f.x)*smoothstep(.36,.30,f.x)),po);}
   else if(ct<15.5){W=vec4(.10,.35,.985,.84);rec=.24;float co=1.-step(.085,f.x);c*=mix(1.,mix(1.12,.62,smoothstep(.055,.085,f.x)),co);c*=1.-.14*bx(f,vec2(.10,.0),vec2(.985,.05),w);}
   else{W=vec4(.33,.36,.67,.74)*step(.52,r2);rec=.16;}
  }
  float avc=(W.z-W.x)*(W.w-W.y);win=bx(f,W.xy,W.zw,w)*(1.-top);
  if(bal>.5){win=bx(f,vec2(-.1,.36),vec2(1.1,.97),w)*(1.-top);}
  if(ty>9.5&&ty<10.5){float col_=1.-bx(f,vec2(.06,-.1),vec2(.94,1.1),w),o=bx(f,W.xy,W.zw,w)*(1.-top)*(1.-col_);vec2 h2=f+ry.xy/ry.z*1.6/vec2(fw,fh);float car=step(.35,h21(floor(vec2(q.x+ry.x/ry.z*.3,id.y))+7.))*bx(vec2(fract(h2.x*2.),h2.y),vec2(.1,-.4),vec2(.9,.42),vec2(.03));c=mix(c,mix(vec3(.05,.05,.052),vec3(.16,.16,.17)*(.6+h21(id+3.)),car)+vec3(.05)*smoothstep(.7,.92,f.y),o);emi+=o*vec3(.85,.92,1.)*uNight*(.05+.22*smoothstep(.72,.90,f.y));W=vec4(0.);win=0.;avc=0.;}
  if(ty>10.5&&ty<11.5){win=0.;avc=0.;}
  c*=mix(vec3(1.),tc/.88,mix(.35,1.,fd));vec3 No=Ng+(T*tn.x-vec3(0.,tn.y,0.))*fd*.9;rough=mix(.8,tn.z,.8);
  c*=mix(vec3(1.),vec3(.80,.78,.74),smoothstep(.45,.75,texture2D(uNoise,vec2(u.x*.9,u.y*.045+sd)).r)*(ty<.5?.22:ty<4.5?.55:.3));c*=.72+.28*smoothstep(0.,1.6,u.y);
  float ao=1.;vec3 gl=vec3(0.),e=vec3(0.);float shop=min(vB.w,1.)*step(u.y,3.7),sk=floor((vB.w-1.)*10.+.5),so=step(9.5,sk);sk-=so*10.;
  if(shop>.5){vec2 s=vec2(fract(u.x/3.6+sd),u.y/3.7);float hid=floor(u.x/3.6+sd),hh=h21(vec2(hid,sd*50.));win=bx(s,vec2(.05,.05),vec2(.95,.70),vec2(.006));float bd=bx(s,vec2(.0,.74),vec2(1.,.97),vec2(.006));vec3 bc=hh<.2?vec3(.05,.09,.22):hh<.36?vec3(.04,.17,.11):hh<.5?vec3(.42,.06,.04):hh<.64?vec3(.75,.70,.58):hh<.8?vec3(.16,.09,.05):vec3(.06,.06,.07);c=mix(c*mix(.75,1.,so),bc*.6,bd*(1.-so));float open=step(sk>.5?.05:.18,h21(vec2(hid,sd*9.)));if(sk>.5)hh=sk<1.5?.75+hh*.24:sk<2.5?.36+hh*.35:.02+.28*hh;rough=mix(rough,.35,bd);
   vec2 fr2=abs(fract(vec2(s.x*3.,s.y))-.5);fr=max(step(.485,fr2.x),bx(s,vec2(.05,.52),vec2(.95,.54),vec2(.003)));
   if(open<.5){c=mix(c,vec3(.42,.43,.44)*(.7+.3*abs(sin(u.y*32.))),win);No=mix(No,Ng+vec3(0.,cos(u.y*64.)*.5*fd,0.),win);rough=mix(rough,.45,win);win=0.;}
   else{vec2 sz=vec2(3.42,2.95),pp=vec2((s.x-.05)*3.6,u.y-.15);vec3 rm=room(pp,sz,5.5,ry,hh+hid*.37,1.);vec3 hit=vec3(pp,0.)+ry*(1.1/ry.z);float sh=0.;vec3 it=vec3(0.);for(int i=0;i<3;i++){float z=.35+float(i)*1.25;vec3 h=vec3(pp,0.)+ry*(z/ry.z);float tp=.95+.42*float(i);if(sk>1.5){if(sk>2.5&&i>0)break;tp=sk>2.5?1.05:.78;if(h.y<tp&&h.y>.05&&(sk>2.5?abs(h.x-2.3)<.85:abs(fract(h.x/1.5+.2*float(i))-.5)<.27)){it=h.y>tp-.07?vec3(.40,.26,.15):sk>2.5?vec3(.62,.60,.56):vec3(.10,.07,.05);sh=1.;break;}continue;}if(h.y<tp&&h.y>.06&&h.x>.12&&h.x<3.3&&abs(h.x-1.7-.5*float(i-1))>.28*step(float(i),1.5)){vec2 g=vec2(h.x/.085,h.y/.31);float grp=h21(vec2(floor(g.x/4.),floor(g.y))+vec2(sd*77.+float(i)*9.,hid)),a=h21(floor(g)+grp*9.);vec2 b=fract(g);float ht=.42+.38*grp;it=vec3(.20,.19,.18);if(b.y<.07)it=vec3(.62,.60,.56);else if(b.y<.07+ht&&abs(b.x-.5)<.36+.12*grp){vec3 pc=.5+.5*cos(6.283*(grp*3.1+vec3(0.,.33,.67)));pc=mix(vec3(dot(pc,vec3(.4))),pc,.55)*(.55+.6*fract(grp*17.));float lb=step(.22,b.y)*step(b.y,.22+ht*.4);it=mix(pc,vec3(.86,.84,.78),lb*step(.4,fract(grp*5.)));it*=.65+.5*(1.-abs(b.x-.5)*1.6)+.1*a;}it*=.95-.16*float(i);sh=1.;break;}}
    if(hh>.33&&hh<.72){rm*=vec3(1.05,.72,.45);it*=vec3(1.,.72,.5);}rm=mix(rm,it,sh);warm=mix(vec3(1.,.80,.56),vec3(.96,.98,1.),step(.5,hh));e=rm*warm*mix(.42,1.25,uNight);gl=vec3(0.);in_=1.;lit_=1.;}
   emi+=bc*bd*uNight*1.3*open*(1.-so);c=mix(c,vec3(.12,.12,.13),fr*win);win*=1.-fr;ao=mix(1.,.8,win);
  }else if(win>.001&&blur<.99){
   vec2 cs=vec2(fw,fh);vec3 rr=ry;vec2 f2=f+ry.xy/ry.z*rec/cs;float inx=1.,sx;
   if(bal>.5){ // バルコニー: 腰壁の向こうの奥の壁と掃き出し窓, 隣との仕切り, 軒天井
    vec2 b2=f2;float side=0.;if(b2.x<.0||b2.x>1.){float tt=((ry.x>0.?1.:0.)-f.x)*fw/ry.x;b2=vec2(ry.x>0.?1.:0.,f.y+ry.y*tt/fh);side=1.;}
    if(b2.y>.97){c*=.62;No=vec3(0.,-1.,0.);side=2.;}
    float wn=side<.5?bx(b2,W.xy,W.zw,w):0.;float ra=smoothstep(.36,.34,f.y);vec2 sf=b2+sr.xy/sr.z*rec/cs;if(sf.y>.97||sf.x<0.||sf.x>1.)gSh=0.;c*=side>.5?.9:.82;ao=.55+.25*(1.-f.y);
    float fm=wn*max(step(abs(fract(b2.x*2.+.0)-.5),.0),1.-bx(vec2(fract((b2.x-W.x)/(W.z-W.x)*2.),(b2.y-W.y)/(W.w-W.y)),vec2(.035,.03),vec2(.965,.97),w));win=wn*(1.-fm);c=mix(c,vec3(.45,.46,.47),fm);f2=b2;
    float cl=step(.52,h21(id+sd*5.))*bx(b2+ry.xy/ry.z*-.5/cs,vec2(.2,.52),vec2(.8,.70),vec2(.01));c=mix(c,vec3(.75,.74,.70)*(.6+.4*h21(vec2(floor(f.x*9.),id.y))),cl*step(.02,.0));
   }else{
    float a=bx(f2,W.xy,W.zw,w*.5);if(win>.5&&a<.5){c*=.85;ao=.62;No=normalize(vec3(0.,ry.y>0.?-1.:1.,0.)*step(abs(f2.x-.5),.5)*.0+Ng*.2+(f2.x<W.x?T:f2.x>W.z?-T:vec3(0.,f2.y<W.y?1.:-1.,0.)));rough=.7;}win=min(win,a);
    vec2 sf=f2+sr.xy/sr.z*rec/cs;if(a>.5)gSh*=mix(1.,bx(sf,W.xy,W.zw,vec2(.02)),1.-blur);
    vec2 wf=(f2-W.xy)/(W.zw-W.xy);float nm=ty<.5?2.:ty>2.5&&ty<3.5?1.:W.z>1.?1.:2.;if(cm>.5)nm=ct<13.5||ct>14.5&&ct<15.5?4.:ct<14.5?1.:2.;vec2 mf=vec2(fract(wf.x*nm),wf.y);float th=.045/(fw*(W.z-W.x))*nm;fr=1.-bx(mf,vec2(th,.02),vec2(1.-th,.98),w*.5);if(ty<2.5&&ty>1.5||ty>5.5)fr=max(fr,bx(mf,vec2(0.,.66),vec2(1.,.685),w*.3));c=mix(c,ty<3.5&&ty>2.5?vec3(.20,.22,.23):mix(vec3(.12,.12,.13),vec3(.6,.6,.6),step(.5,fract(sd*3.7))),fr*win);if(fr*win>.5){rough=.35;No=Ng;metal=.5;}win*=1.-fr;}
   // 室内
   float rw=ty>1.5&&ty<3.5?3.:1.;float rid=floor(q.x/rw);vec2 rp=vec2((f2.x+q.x-f.x-rid*rw)*fw,f2.y*fh);float rk=h21(vec2(rid,id.y)+sd*91.);lit_=step(rk,uLit*(ty<1.5?.62:ty>5.5?.2:.5));vec3 rm=room(clamp(rp,vec2(.02),vec2(rw*fw-.02,fh-.02)),vec2(rw*fw,fh),ty<1.5?3.6:7.,ry,rk,lit_*uNight);
   float cu=0.;vec3 cc=vec3(.8);if(ty<1.5){float op=.12+.5*r2;float x=abs(f2.x-.5)/((W.z-W.x)*.5);cu=step(op,x)*step(.25,r)+step(r,.25);cc=mix(vec3(.72,.68,.6),vec3(.55,.5,.42)*vec3(1.,.95+.1*r,.8+.4*r2),step(.4,r2))*(.72+.28*sin(f2.x*fw*46.+sin(f2.x*fw*13.)*2.));}
   else if(ty<5.5||ty>7.5){float dr=W.w-(W.w-W.y)*step(.35,r)*r2*.95;cu=step(dr,f2.y);cc=vec3(.66,.66,.63)*(.7+.3*step(.3,fract(f2.y*fh*22.)));}
   cu=min(cu,1.);gl=mix(rm*.10,cc*.30,cu);e=mix(rm*warm*1.15,cc*warm*.62,cu)*lit_;in_=1.;
  }
  if(blur>0.&&shop<.5){float av=ty>2.5&&ty<3.5?.9:bal>.5?.42:avc*.92;float wv=av*(1.-top);if(bal>.5)c*=mix(1.,.82,blur);win=mix(win,wv,blur);gl=mix(gl,vec3(.055,.06,.065),blur);e=mix(e,warm*.42*mix(1.,.6+.8*r,1.-blur),blur);e*=mix(1.,uLit*(ty<1.5?.62:.5)/max(lit_,.02),blur*step(.5,lit_));if(lit_<.5)e=mix(e,warm*.42*uLit*.5,blur);e*=mix(1.,.12+1.25*pow(h21(floor(q/vec2(3.,2.))+sd*7.),2.),blur);}
  // ガラス: 1枚ごとにわずかに傾く
  vec3 Gn=Ng+(T*(r-.5)+vec3(0.,(r2-.5),0.))*.012*(1.-blur)+T*(texture2D(uNoise,u*.13).r-.5)*.02;
  if(ty>2.5&&ty<3.5&&shop<.5)gl*=vec3(.55,.75,.8);
  c=mix(c,gl,win);rough=mix(rough,ty>2.5&&ty<3.5?.05:.07,win);Nw=normalize(mix(No,Gn,step(.5,win)));gFl=win*(ty>2.5&&ty<3.5&&shop<.5?1.:.35);gAO=ao;
  emi+=win*e*(shop>.5?1.:uNight*1.35);lm=.55*exp(-max(u.y,0.)*.16);
  if(uWet>.01){c*=1.-.2*uWet*(1.-win);rough=mix(rough,rough*.7,uWet);}
 }
 metal=max(metal,gFl*.22);if(gFl>.01)c=mix(c,vec3(.55,.62,.64),gFl*.22/max(.3,1.));
 diffuseColor.rgb=c;`;
export const wall=lit(L(),'wall',{vdecl:'attribute vec4 bi;attribute vec2 bu;flat varying vec4 vB;varying vec2 vU;',vert:'vB=bi;vU=bu;',decl:'flat varying vec4 vB;varying vec2 vU;',d:WALLD});
// 実物の建物: 形は実測、遠くは写真、近くは写真から読んだ 壁の色・階の高さ・窓の間隔 で描き直す
// bi = 様式(0窓なし 1窓 2横長の窓 3ガラス 4縦長の窓 -1屋根), 乱数, 高さ, 店 / rk = 窓間隔,位相,階高,位相 / rv = 写真の位置 / rd = 窓の色, 隠れた面
const REALD=(()=>{let s=WALLD;const r=(a,b)=>{if(!s.includes(a))throw Error('real: '+a);s=s.replace(a,()=>b)};
 r('float ty=floor(vB.x+.5),sd=vB.y,H=vB.z;','float st=floor(vB.x+.5),ty=st>1.5&&st<2.5?2.:st>2.5&&st<3.5?3.:4.,sd=vB.y,H=vB.z,pres=1.;vec3 ph=texture2D(uReal,vR).rgb;const vec3 LW=vec3(.3,.59,.11);');
 r('if(Ng.y>.35){','if(st<-.5){lm=.14;c=ph*(.8+.4*texture2D(uNoise,vW.xz*.35).r)*mix(1.,.75+.5*texture2D(uNoise,vW.xz*2.1).r,fd);rough=.88;Nw=Ng;float pd=smoothstep(.55,.7,texture2D(uNoise,vW.xz*.08).r)*uWet*step(.9,Ng.y);rough=mix(rough,.1,pd);c*=1.-.35*uWet;}else if(Ng.y>.35){');
 r('fw*=.88+.3*fract(sd*13.7);','fh=vP.z;fw=vP.x;');
 r('vec2 q=vec2(u.x/fw+sd*3.,u.y/fh)','vec2 q=vec2(u.x/fw-vP.y,u.y/fh-vP.w)');
 r('float avc=',`W=st<.5||st<1.5?vec4(.2,.25,.8,.78):st<2.5?vec4(-.1,.3,1.1,.8):st<3.5?W:vec4(.24,-.1,.76,1.1);if(fw>4.2&&st<1.5)W.xz=vec2(.12,.88);
  {vec2 o=(vec2(.5)-f)*vec2(fw,fh)*uRp;float lc=dot(textureLod(uReal,(floor((vR+vec2(o.x,-o.y))*2048.)+.5)/2048.,1.).rgb,LW),lw=dot(c,LW),ld=dot(vD.rgb,LW),th=mix(lw,ld,.36);pres=st<.5?0.:st>2.5&&st<3.5?1.:1.-smoothstep(th*.94,th*1.08,lc);pres=mix(pres,step(.5,pres),1.-blur);pres*=1.-vD.a;
   c*=mix(1.,clamp(dot(textureLod(uReal,vR,2.5).rgb,LW)/max(lw,.02),.7,1.25),.55);}
  float avc=pres*`);
 r('win=bx(f,W.xy,W.zw,w)*(1.-top);','win=pres*bx(f,W.xy,W.zw,w)*(1.-top);');
 r('float av=ty>2.5&&ty<3.5?.9:','float av=ty>2.5&&ty<3.5?.9*pres:');
 r('metal=max(metal,gFl*.22);','if(st>-.5){float fr_=smoothstep(45.,190.,ds)*(1.-min(vB.w,1.)*step(u.y,3.7))*.92;c=mix(c,ph,fr_);rough=mix(rough,mix(.75,.3,gFl),fr_);gFl*=1.-.55*fr_;}metal=max(metal,gFl*.22);');
 return s})();
export const real=tex=>{const m=L();m.u={uReal:{value:tex},uRp:{value:3.4/4096}};return lit(m,'real',{vdecl:'attribute vec4 bi;attribute vec2 bu;attribute vec4 rk;attribute vec2 rv;attribute vec4 rd;flat varying vec4 vB;varying vec2 vU;flat varying vec4 vP;varying vec2 vR;flat varying vec4 vD;',vert:'vB=bi;vU=bu;vP=rk;vR=rv;vD=rd;',decl:'uniform sampler2D uReal;uniform float uRp;flat varying vec4 vB;varying vec2 vU;flat varying vec4 vP;varying vec2 vR;flat varying vec4 vD;',d:REALD})};
// 手で組んだ建築用: ak = 質感の層, 1枚の大きさ(m), 粗さ, 種類(0面 1ガラス壁 2発光 3金属 4半透明ふうの屋根 5時計などの白い面) / au = 面の上の位置(m)
const ARCH={vdecl:'attribute vec4 ak;attribute vec2 au;flat varying vec4 vA;varying vec2 vU;',vert:'vA=ak;vU=au;',decl:'flat varying vec4 vA;varying vec2 vU;',d:`
 float kd=floor(vA.w+.5);vec3 c=diffuseColor.rgb;vec2 u=vU;float ds=distance(vW,cameraPosition),fd=1.-smoothstep(25.,120.,ds);vec3 T=abs(Ng.y)>.9?vec3(1.,0.,0.):normalize(vec3(-Ng.z,0.,Ng.x)),B=abs(Ng.y)>.9?vec3(0.,0.,1.):-normalize(cross(T,Ng));rough=vA.z;
 if(kd<.5||kd>2.5&&kd<3.5){if(vA.x>-.5){vec2 q=vec2(u.x,-u.y)/vA.y;vec3 t=tex(vA.x,q).rgb,n=texN(vA.x,q);c*=t/.86;Nw=normalize(Ng+(T*n.x-(abs(Ng.y)>.9?-B:vec3(0.,1.,0.))*n.y)*fd);rough=mix(vA.z,n.z,.6);}c*=.86+.26*texture2D(uNoise,vec2(u.x*.03+vW.z*.01,u.y*.05)).r;if(kd>2.5){metal=.75;}if(abs(Ng.y)<.5)c*=.8+.2*smoothstep(0.,1.5,vW.y-40.);if(Ng.y>.9&&uWet>.01){rough=mix(rough,.16,uWet);c*=1.-.35*uWet;Nw=normalize(mix(Nw,Ng,uWet*.7));}}
 else if(kd<1.5){vec3 ry=vec3(dot(V,T),V.y,max(dot(V,-Ng),.05));vec2 cs=vec2(max(vA.y,1.),3.6),q=u/cs,id=floor(q),f=fract(q),w=fwidth(q)*.7+.003;float r=h21(id+vA.x*7.),blur=clamp(max(w.x,w.y)*2.2-.3,0.,1.);float rid=floor(q.x/3.);float rk=h21(vec2(rid,id.y)+vA.x*3.);float lit_=step(rk,uLit*.8);vec3 rm=room(vec2((q.x-rid*3.)*cs.x,f.y*cs.y),vec2(cs.x*3.,cs.y),8.,ry,rk,lit_*uNight);float fr=1.-bx(f,vec2(.05/cs.x*1.4,.02),vec2(1.-.05/cs.x*1.4,.98),w);float sp=bx(f,vec2(-1.,-.1),vec2(2.,.16),w);vec3 tint=c;vec3 g=mix(rm*.12*tint*1.6,tint*.10,sp);g=mix(g,tint*.09,blur);c=mix(g,vec3(.32,.34,.35),fr*(1.-blur*.7));rough=mix(.045,.35,fr);metal=mix(.16,.6,fr);diffuseColor.rgb=c;Nw=normalize(Ng+(T*(r-.5)+vec3(0.,fract(r*7.)-.5,0.))*.010*(1.-blur));emi+=mix(rm*vec3(.95,.95,.9)*lit_*(1.-sp),vec3(.32,.31,.28)*uLit*.7,blur)*(1.-fr)*uNight*1.2;}
 else if(kd<2.5){emi+=c*mix(.12,vA.y,uNight);rough=.4;}
 else if(kd<4.5){c*=.9;emi+=c*uSunC*.05*step(0.,-V.y*0.+1.)+c*uNight*.18;rough=.25;}
 else if(kd<5.5){emi+=c*uNight*.9;rough=.3;}
 else if(kd<6.5){vec2 q=u/vA.y,id=floor(q),f=fract(q),w=fwidth(q)*.8+.002;float r=h21(id+vA.x*17.),n=texture2D(uNoise,u*.21).r,n2=texture2D(uNoise,u*.9+.3).b,j=(1.-bx(f,vec2(.006),vec2(.994),w))*(1.-clamp(max(w.x,w.y)*3.,0.,1.));c*=.90+.12*r+.10*(n-.5)+.06*(n2-.5);c*=1.-.45*j;rough=mix(vA.z,vA.z+.16,smoothstep(.4,.7,n))+j*.3;}
 else if(kd<7.5){float q=u.x/vA.y,f=fract(q),w=fwidth(q)+.01,g=smoothstep(.70-w,.70+w,f)*(1.-smoothstep(1.-w,1.,f)),r=h21(vec2(floor(q),floor(u.y/2.7)+floor(q)*3.));float gr=texture2D(uNoise,vec2(u.x*1.9+r,u.y*.07+r*5.)).r;c*=(.72+.5*r)*(.78+.45*gr);float bl=clamp(w*1.6,0.,1.);c*=mix(1.-.86*g,.75,bl);Nw=normalize(Ng+T*(f-.35)*.5*(1.-g)*(1.-bl));rough=.48;}
 else if(kd<8.5){vec2 q=u/vA.y;q.x+=.5*mod(floor(q.y),2.);vec2 id=floor(q),f=fract(q);float d1=9.,d2_=9.;vec2 dv=vec2(0.);float r=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 o=vec2(float(x),float(y)),k=id+o;vec2 p=o+.5+.36*(vec2(h21(k),h21(k+7.7))*2.-1.)-f;p.y*=1.25;float d=dot(p,p);if(d<d1){d2_=d1;d1=d;dv=p;r=h21(k+3.1);}else d2_=min(d2_,d);}float ed=smoothstep(.02,.14,sqrt(d2_)-sqrt(d1));c*=(.62+.55*r)*(.72+.5*texture2D(uNoise,u*.6).r)*mix(.22,1.,ed);Nw=normalize(Ng-(T*dv.x+vec3(0.,1.,0.)*dv.y)*.55*fd);rough=.86;}
 else if(kd<9.5){float q=u.y/.40-uTime*vA.y,f=fract(q),w=fwidth(q)+.01,gv=fract(u.x/.032);c*=(.55+.45*smoothstep(.2,.8,gv))*(f<.08?.25:1.);c=mix(c,vec3(.75,.55,.05),(1.-smoothstep(.10,.10+w,f))*step(.06,f));metal=.7;rough=.35;}
 else if(kd<10.5){vec2 q=u/vec2(.24*vA.y,.38);float sh=floor(q.y),gp=h21(vec2(floor(q.x/5.),sh)+vA.x);vec2 id=vec2(floor(q.x),sh),f=fract(q);float r=h21(id+vA.x*3.),ht=.55+.32*gp;float gk=fract(gp*17.3);vec3 pc=gk<.24?vec3(.62,.10,.08):gk<.42?vec3(.80,.62,.30):gk<.58?vec3(.86,.82,.72):gk<.72?vec3(.22,.42,.22):gk<.84?vec3(.34,.20,.13):gk<.93?vec3(.16,.24,.42):vec3(.80,.48,.55);pc*=.75+.35*fract(gp*13.);float in_=step(.08,f.y)*step(f.y,.08+ht)*step(abs(f.x-.5),.44);vec3 b=mix(pc,vec3(.90,.87,.80),step(.35,f.y/ht)*step(f.y/ht,.72)*step(abs(f.x-.5),.34)*step(.35,fract(gp*7.)));b*=.86+.2*r;b=mix(b,vec3(.75,.12,.08),step(f.y,.05)*0.);c=mix(vec3(.16,.13,.11),b,in_);c=mix(c,vec3(.80,.78,.72),step(f.y,.055));c*=.72+.42*f.y;rough=.4;}
 else if(kd<11.5){vec2 q=u/vec2(1.2,.6),f=fract(q),w=fwidth(q)*.8+.004;float j=1.-bx(f,vec2(.01),vec2(.99),w);c*=1.-.25*j*(1.-clamp(max(w.x,w.y)*3.,0.,1.));float lx=abs(fract(u.x/vA.y)-.5)*vA.y,s=1.-smoothstep(.10,.10+fwidth(u.x)+.01,lx);emi+=s*vec3(1.,.95,.86)*vA.x;rough=.7;}
 else if(kd<12.5){emi+=c*vA.y;rough=.35;}
 else{vec3 ry=vec3(dot(V,T),V.y,max(dot(V,-Ng),.05));float ty=vA.x,sd=vA.y;vec2 pp=vec2(mod(u.x,3.6),clamp(u.y,.05,2.85)),sz=vec2(3.6,2.9);float hh=ty<1.5?.8+.2*fract(sd*.37):ty<2.5?.42+.2*fract(sd*.37):.05+.25*fract(sd*.37);vec3 rm=room(pp,sz,5.5,ry,hh,1.),it=vec3(0.);float sh=0.;
  for(int i=0;i<3;i++){float z=.4+float(i)*1.3;vec3 p=vec3(pp,0.)+ry*(z/ry.z);if(ty<1.5){float tp=1.5+.25*float(i);if(p.y<tp&&p.y>.06&&p.x>.1&&p.x<3.5){vec2 g=vec2(p.x/.1,p.y/.34);float gr=h21(vec2(floor(g.x/4.),floor(g.y))+vec2(sd*7.+float(i)*9.,1.)),a=h21(floor(g)+gr*9.);vec2 b=fract(g);float ht=.42+.38*gr;it=vec3(.20,.19,.18);if(b.y<.07)it=vec3(.62,.60,.56);else if(b.y<.07+ht&&abs(b.x-.5)<.38+.1*gr){vec3 pc=.5+.5*cos(6.283*(gr*3.1+vec3(0.,.33,.67)));it=mix(vec3(dot(pc,vec3(.4))),pc,.6)*(.55+.6*fract(gr*17.));it=mix(it,vec3(.86,.84,.78),step(.25,b.y)*step(b.y,.25+ht*.4)*step(.4,fract(gr*5.)));it*=.75+.3*a;}it*=.95-.16*float(i);sh=1.;break;}}
   else if(ty<2.5){float q=fract(p.x/1.8+.3*float(i)+sd*.13)-.5;if(p.y<.74&&p.y>.03&&(p.y>.68&&abs(q)<.33||abs(q)<.03||p.y<.46&&abs(abs(q)-.42)<.11)){it=p.y>.66?vec3(.42,.27,.15):vec3(.16,.10,.07);sh=1.;break;}if(i==2&&p.y>1.5&&p.y<2.1&&fract(p.x/.3)>.25){it=vec3(.86,.80,.66)*(1.-.6*step(abs(fract(p.x/.3)-.62),.08));sh=1.;break;}}
   else{if(i==1&&p.y<1.05&&abs(p.x-1.9)<1.2){it=p.y>.98?vec3(.72,.66,.56):vec3(.46,.38,.30);sh=1.;break;}if(i==0&&p.y<.5&&abs(p.x-.7)<.45){it=vec3(.30,.34,.33);sh=1.;break;}}}
  float bl=clamp(fwidth(u.x)*5.-.25,0.,1.);rm=mix(rm,it*1.1,sh);vec3 av=ty<1.5?vec3(.48,.46,.42):ty<2.5?vec3(.42,.33,.22):vec3(.46,.45,.42);rm=mix(rm,av,bl);vec3 wm=ty<1.5?vec3(1.,.98,.94):ty<2.5?vec3(1.,.80,.54):vec3(1.,.92,.80);c=rm*.16;emi+=rm*wm*mix(.30,.95,uNight);rough=.05;metal=.05;}
 diffuseColor.rgb=c;lm=.6*exp(-max(vW.y-texture2D(uHT,(vW.xz-uHb.xy)/uHb.zw).r-3.,0.)*.12)+.15;`};
export const arch=lit(L({side:T.DoubleSide}),'arch',ARCH);
// 屋内用: 雨や雪を受けず、天井の照明で一様に明るい。ガラス屋根の通路(x>372)は昼は外の光にまかせる
export const archIn=lit(L({side:T.DoubleSide}),'archIn',{...ARCH,d:`
#define uWet 0.
#define uSnow 0.
`+ARCH.d.replace('uLit*.8);','max(uLit*.8,.8));').replace('lit_*uNight)','lit_*max(uNight,.6))').replace('*uNight*1.2;}','*max(uNight,.5)*1.2;}')+` if(kd<.5||kd>2.5&&kd<3.5||kd>5.5&&kd<11.5){float gl=max(smoothstep(371.,376.,vW.x)*step(44.,vW.y),step(vW.x,300.));float k=(Ng.y>.5?.60:Ng.y<-.5?.40:.50)*mix(1.,mix(.35,.8,uNight),gl);k*=.86+.28*texture2D(uNoise,vW.xz*.021).r;emi+=c*k*vec3(1.,.955,.88);}lm=0.;`});
// 大学の食堂などの室内: 昼は窓の光と照明、夜は照明で明るい。雨や雪を受けない
export const archRoom=lit(L({side:T.DoubleSide}),'archRoom',{...ARCH,d:`
#define uWet 0.
#define uSnow 0.
`+ARCH.d+` if(kd<.5||kd>2.5&&kd<3.5||kd>5.5&&kd<11.5){float k=Ng.y>.5?.40:Ng.y<-.5?.34:.38;emi+=c*k*mix(.80,1.,uNight)*vec3(1.,.955,.88);}lm=0.;`});
export const glassPane=lit(new T.MeshStandardMaterial({color:0x9fb6b8,roughness:.05,metalness:.1,transparent:true,opacity:.26,side:T.DoubleSide,depthWrite:false}),'pane',{d:'float F=pow(1.-abs(dot(V,Ng)),4.);diffuseColor.a=mix(diffuseColor.a,.85,F);rough=.05;'});
export const props=lit(L({side:T.DoubleSide,roughness:.5}),'props',{vdecl:'attribute float em;varying float vE;',vert:'vE=em;',decl:'varying float vE;',d:'float t=texture2D(uNoise,vW.xz*.7+vW.y*.5).r;diffuseColor.rgb*=.82+.36*t;rough=.38+.35*t;if(vE>.001){float on=vE>1.5?1.:uNight;emi+=diffuseColor.rgb*fract(vE)*9.*on;}'});
export const sign=lit(new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.32}),'sign',{vdecl:'attribute vec2 su;attribute float sf,sg;attribute vec3 color;varying vec2 vS;flat varying float vF,vG;flat varying vec3 vC;',vert:'vS=su;vF=sf;vG=sg;vC=color;',decl:'uniform sampler2D uMoji;varying vec2 vS;flat varying float vF,vG;flat varying vec3 vC;',d:`vec3 t;float gk=1.;if(vG>.5){float g=vG-1.,a=texture2D(uMoji,vS).r,w=max(fwidth(vS.x)*4096./26.,.04);a=mix(smoothstep(.5-w,.5+w,a),a,step(.5,w));vec3 b=vec3(floor(g/65536.),floor(mod(g,65536.)/256.),mod(g,256.))/255.;t=pow(mix(b,vC,a),vec3(2.2));gk=1.-.6*smoothstep(.35,.95,dot(b,vec3(.3,.6,.1)));}else t=texture2D(uSigns,vS).rgb;diffuseColor.rgb=t*.8;float fl=vF>.93?step(.12,fract(sin(floor(uTime*9.)*vF*77.)*43.)):1.;emi+=vF>1.5?t*.42*gk:t*uNight*(.95+vF*.9)*fl*gk;`});
export const leafTex=(()=>{const N=512,c=document.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'),R=rng(21);g.lineCap='round';const lf=(x,y,a,s,v)=>{g.save();g.translate(x,y);g.rotate(a);const q=g.createLinearGradient(-s*.5,0,s*.5,0);q.addColorStop(0,`rgb(${v*.72|0},${v*.72|0},${v*.72|0})`);q.addColorStop(.48,`rgb(${v|0},${v|0},${v|0})`);q.addColorStop(.52,`rgb(${v*.62|0},${v*.62|0},${v*.62|0})`);q.addColorStop(1,`rgb(${Math.min(255,v*1.05)|0},${Math.min(255,v*1.05)|0},${Math.min(255,v*1.05)|0})`);g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.bezierCurveTo(s*.42,-s*.25,s*.34,-s*.75,0,-s*1.15);g.bezierCurveTo(-s*.34,-s*.75,-s*.42,-s*.25,0,0);g.fill();g.restore()};
 // 小枝に葉が互い違いにつく
 const tw=(x,y,a,l,d)=>{const n=Math.max(4,l/17|0);let px=x,py=y;for(let i=1;i<=n;i++){a+=(R()-.5)*.22;const qx=px+Math.sin(a)*l/n,qy=py-Math.cos(a)*l/n;g.strokeStyle='rgb(70,58,50)';g.lineWidth=Math.max(1,(1-i/n)*3.2*(d?1:.6));g.beginPath();g.moveTo(px,py);g.lineTo(qx,qy);g.stroke();px=qx;py=qy;if(d&&i>1&&i<n)tw(px,py,a+(i&1?1:-1)*(.6+R()*.4),l*(.60-.25*i/n),0);lf(px,py,a+(i&1?1:-1)*(.8+R()*.5),19+R()*12,105+R()*150);if(R()<.6)lf(px,py,a-(i&1?1:-1)*(.8+R()*.5),17+R()*10,95+R()*150)}lf(px,py,a,17,200)};
 for(let i=0;i<6;i++)tw(N/2+(R()-.5)*50,N/2+(R()-.5)*50,i/6*6.283+R()*.6,N*.30+R()*60,1);
 const t=new T.CanvasTexture(c);t.anisotropy=4;return t})();
U.uLeaf={value:leafTex};
export const leaf=lit(L({side:T.DoubleSide,roughness:.62}),'leaf',{vdecl:'attribute float em;attribute vec2 lu;uniform float uTime;varying float vE;varying vec2 vL;',vpre:`
 #ifdef USE_INSTANCING
 {float ph=instanceMatrix[3].x*.7+instanceMatrix[3].z*.5,h=max(position.y-1.5,0.);transformed.x+=(sin(uTime*1.1+ph)+.5*sin(uTime*2.7+ph*2.+position.z))*.010*h;transformed.z+=(cos(uTime*.9+ph)+.5*sin(uTime*3.1+position.x*1.3))*.008*h;if(em<.5)transformed.y+=sin(uTime*4.+position.x*3.+position.z*2.)*.02;}
 #endif`,vert:'vE=em;vL=lu;',decl:'varying float vE;varying vec2 vL;uniform sampler2D uLeaf;',d:'{float q=distance(vW,cameraPosition);if(q<.9&&q<.45+.45*h21(gl_FragCoord.xy))discard;}if(vE<.5){float t=texture2D(uNoise,vW.xz*.12+vW.y*.09).r,s=.7;if(vL.x>-.5){vec4 q=texture2D(uLeaf,vL);if(q.a<mix(.45,.22,smoothstep(15.,90.,distance(vW,cameraPosition))))discard;s=q.r;}diffuseColor.rgb*=(.62+.6*t)*(.30+1.*s);diffuseColor.rgb*=diffuseColor.rgb*.6+.72;gFl=1.;gAO=.7;rough=1.;emi+=diffuseColor.rgb*uSunC*(.10+.55*pow(max(dot(V,uSun),0.),3.))*.32;}else{vec2 q=vec2(atan(Ng.x,Ng.z)*.35,-vW.y*.5);vec3 n=texN(10.,q);diffuseColor.rgb=tex(10.,q).rgb*vec3(.62,.58,.56);vec3 T=normalize(vec3(-Ng.z,1e-4,Ng.x));Nw=normalize(Ng+T*n.x-vec3(0.,n.y,0.));rough=.9;}lm=.9;'});
leaf.shadowSide=T.DoubleSide;
export const leafDepth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
leafDepth.onBeforeCompile=s=>{s.uniforms.uLeaf=U.uLeaf;s.vertexShader='attribute vec2 lu;varying vec2 vL;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=lu;');s.fragmentShader='varying vec2 vL;uniform sampler2D uLeaf;\n'+s.fragmentShader.replace('void main() {','void main() {\nif(vL.x>-.5&&texture2D(uLeaf,vL).a<.42)discard;')};
export const water=lit(new T.MeshStandardMaterial({color:0x0c1a1a,roughness:.05}),'water',{d:`vec2 p=vW.xz;vec2 a=vec2(texture2D(uNoise,p*.045+uTime*vec2(.012,.02)).r,texture2D(uNoise,p*.05-uTime*vec2(.017,.009)).r)-.45,b=vec2(texture2D(uNoise,p*.21+uTime*.04).r,texture2D(uNoise,p*.19-uTime*.05).r)-.45,e=vec2(texture2D(uNoise,p*.9+uTime*.09).r,texture2D(uNoise,p*.83-uTime*.11).r)-.45;Nw=normalize(vec3(a.x*.22+b.x*.16+e.x*.07,1.,a.y*.22+b.y*.16+e.y*.07));rough=.05;diffuseColor.rgb=mix(vec3(.02,.045,.04),vec3(.05,.07,.05),texture2D(uNoise,p*.01).r);`});
export const roofGlass=lit(L({transparent:true,opacity:.30,side:T.DoubleSide,depthWrite:false,roughness:.15}),'rg',{d:'emi+=vec3(1.,.93,.8)*uNight*.30;float F=pow(1.-abs(dot(V,Ng)),3.);diffuseColor.a+=F*.4;rough=.12;'});
// 車: kd 0塗装 1そのまま 2ガラス 3ヘッドライト 4テール 5赤色灯 6ウインカー 7めっき・アルミ 8ゴム 9内装 / st = ライト, ブレーキ, 回転灯, 傷
export const car=lit(new T.MeshPhysicalMaterial({vertexColors:true,roughness:.4,clearcoat:1,clearcoatRoughness:.04}),'car',{dyn:1,vdecl:'attribute float kd;attribute vec4 st;flat varying float vK;varying vec4 vS;varying vec3 vO,vON,vLD;',vert:'vK=kd;vS=vec4(st.x,mod(st.y,2.),st.z,st.w+(st.y>1.5?4.:0.));vO=position;vON=normal;{mat4 iM=modelMatrix;\n#ifdef USE_INSTANCING\niM=iM*instanceMatrix;\n#endif\nvLD=(iM*vec4(position,1.)).xyz-cameraPosition;vLD=vLD*mat3(iM);}\n#ifdef USE_INSTANCING_COLOR\n vColor=kd<.5?instanceColor:color;\n#endif\n',decl:'flat varying float vK;varying vec4 vS;varying vec3 vO,vON,vLD;',d:`
 float k=floor(vK+.5);gCC=0.;float drv=vS.w>3.5?1.:0.;
 if(k<.5||k>9.5){float dm=vS.w-drv*4.,sc=smoothstep(1.-dm*.75,1.05-dm*.75,texture2D(uNoise,vO.zy*.35+vO.x*.2).r+.25*texture2D(uNoise,vO.xz*1.3).g);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.10,.085,.07),sc*step(.02,dm));float fk=h21(floor(vO.xy*900.+vO.z*700.));metal=.35*(1.-sc);rough=mix(.36,.8,sc);gCC=1.-sc;float gr=(1.-smoothstep(.12,.55,vO.y))*texture2D(uNoise,vO.zy*.9).r;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.14,.12),gr*.35);gCC*=1.-gr*.4;Nw=normalize(Ng+(vec3(texture2D(uNoise,vO.zy*2.).r,texture2D(uNoise,vO.xz*2.).r,0.)-.5)*.0);if(uWet>.05){float dr=smoothstep(.78,.9,texture2D(uNoise,vO.xz*3.+vO.y*2.).g);Nw=normalize(Nw+(dr*uWet*.08));}}
 else if(k<1.5)rough=.55;
 else if(k<2.5){vec3 q=vColor.rgb;float bt=q.x*3.2,rh=q.y*3.2,tw=q.z*1.6+.06;vec3 d=normalize(vLD),o=vO+d*.02;vec3 c=vec3(.010);float tx=((d.x>0.?tw:-tw)-o.x)/(abs(d.x)<1e-4?1e-4:d.x),ty=((d.y>0.?rh-.06:bt-.55)-o.y)/(abs(d.y)<1e-4?1e-4:d.y);float te=min(tx,ty);vec3 e=o+d*te;
  float open=tx<ty&&e.y>bt+.03&&e.y<rh-.12?1.:0.;if(abs(d.z)>.55&&e.y>bt&&e.y<rh-.1)open=1.;c=open>.5?textureLod(uEnv,V,2.).rgb*.42*vec3(.86,.95,.92):mix(vec3(.02,.019,.018),vec3(.05,.047,.044),step(d.y,0.))*(uHor+uSunC*.25);
  float bz=d.z>0.?-1.:1.;for(int i=0;i<3;i++){float zp=d.z>0.?float(i)*.95+floor((o.z+.35)/.95)*.95+.6:floor((o.z+.35)/.95)*.95-.35-float(i)*.95;float t=(zp-o.z)/(abs(d.z)<1e-4?1e-4:d.z);if(t<0.||t>te)continue;vec3 h=o+d*t;vec2 s=vec2(abs(h.x)-.36,h.y-bt);float seat=max(step(abs(s.x),.23)*step(s.y,.08),step(length(s*vec2(1.,1.1)-vec2(0.,.17)),.115));float hd=drv*step(h.x,0.)*step(abs(zp-.15),.47)*max(step(length((s-vec2(0.,.22))*vec2(1.15,1.)),.12),step(length((s-vec2(0.,-.12))*vec2(1.,.8)),.24));if(hd>.5){c=mix(vec3(.105,.062,.046)*(.6+4.*max(0.,.12-abs(s.x)))*(1.-smoothstep(.27,.29,s.y)*.85),vec3(.03,.035,.05),step(s.y,.08))*(uHor+uSunC*.3);break;}if(seat>.5){c=vec3(.03,.029,.028)*(uHor+uSunC*.4);break;}}
  emi+=c;diffuseColor.rgb=vec3(.004);rough=.03;gCC=1.;}
 else if(k<3.5){vec2 g=vec2(fract(vO.x*5.5)-.5,0.);float rb=.5+.5*sin(vO.x*190.);diffuseColor.rgb=mix(vec3(.05,.055,.06),vec3(.62,.66,.68),smoothstep(.42,.16,abs(g.x)))*(.8+.2*rb);rough=.10;gCC=1.;metal=.7;Nw=normalize(Ng+vec3(g.x,g.y,0.)*.5);emi+=vec3(1.,.95,.84)*22.*vS.x;}
 else if(k<4.5){vec2 g=abs(fract(vO.xy*vec2(30.,34.))-.5);diffuseColor.rgb=vec3(.30,.008,.006)*(.55+1.4*max(g.x,g.y));rough=.12;gCC=1.;emi+=vec3(1.,.03,.015)*(vS.x*1.2+vS.y*7.);}
 else if(k<5.5){float t=sin(uTime*11.+vO.x*3.);emi+=vec3(1.,.03,.02)*vS.z*(1.+12.*max(t,0.));rough=.1;gCC=1.;}
 else if(k<6.5){emi+=vec3(1.,.85,.5)*vS.x*2.;rough=.2;}
 else if(k<7.5){metal=1.;rough=.22;}
 else if(k<8.5){rough=.85;}
 else rough=.8;`});
export const body=lit(L({roughness:.8}),'body',{dyn:1});
// 他の自作シェーダーを2枚目の描画先に対応させる (反射なし)
export const mrt=m=>{const f=s=>s.replace('void main(){','void main(){gB=vec4(0.);').replace('void main() {','void main() {gB=vec4(0.);');if(m.isShaderMaterial)m.fragmentShader=GOUT+f(m.fragmentShader);else{const o=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{o?.call(m,s,r);s.fragmentShader=GOUT+f(s.fragmentShader)};m.customProgramCacheKey=()=>'mrt'}return m};
