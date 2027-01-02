// GLSL. All materials share one lighting function; uF[i] (0..1) fades each effect in.
export const DEFS = `
#ifdef KFULL
#define F_NOISE 1.
#define F_NORMAL 1.
#define F_ROUGH 1.
#define F_AO 1.
#define F_HDRI 1.
#define F_SHADOW 1.
#define F_REFL 1.
#define F_SSS 1.
#define F_PART 1.
#define F_VOL 1.
#define F_BLUR 1.
#define F_GRADE 1.
#else
uniform float uF[12];
#define F_NOISE uF[0]
#define F_NORMAL uF[1]
#define F_ROUGH uF[2]
#define F_AO uF[3]
#define F_HDRI uF[4]
#define F_SHADOW uF[5]
#define F_REFL uF[6]
#define F_SSS uF[7]
#define F_PART uF[8]
#define F_VOL uF[9]
#define F_BLUR uF[10]
#define F_GRADE uF[11]
#endif
#define sat(x) clamp(x,0.,1.)
uniform vec3 uSunDir,uSunCol;uniform float uTime,uDust,uSk,uFx;
// uTh: 0 snow course, 1 green course. With these known in advance (K...) the unused half of every shader falls away; see special() in game.js
// uGr: 1 on a gravel road; uAut: 1 when the leaves have turned
#ifdef KTH
const float uTh=KTH,uDry=KDRY,uTrack=KTRACK,uNight=KNIGHT,uGr=KGR,uAut=KAUT;
#else
uniform float uTh,uDry,uTrack,uNight,uGr,uAut;
#endif
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;

// ---------- procedural noise, baked once into tileable textures ----------
export const NOISE_FN = `
#define sat01(x) clamp(x,0.,1.)
vec2 g2(vec2 p,float per){p=mod(p,per);vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy)*2.-1.;}
float pn(vec2 p,float per){vec2 i=floor(p),f=fract(p),u=f*f*f*(f*(f*6.-15.)+10.);
 return mix(mix(dot(g2(i,per),f),dot(g2(i+vec2(1,0),per),f-vec2(1,0)),u.x),mix(dot(g2(i+vec2(0,1),per),f-vec2(0,1)),dot(g2(i+1.,per),f-1.),u.x),u.y);}
float fbm(vec2 p,float per,int o){float a=.5,s=0.;for(int i=0;i<o;i++){s+=a*pn(p,per);p=p*2.+17.;per*=2.;a*=.5;}return s;}
float cell(vec2 p,float per){vec2 i=floor(p),f=fract(p);float a=9.,b=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 o=vec2(x,y);vec2 r=o+g2(i+o,per)*.5+.5-f;float d=dot(r,r);if(d<a){b=a;a=d;}else if(d<b)b=d;}return sqrt(b)-sqrt(a);}
float cracks(vec2 u){vec2 w=vec2(fbm(u*8.,8.,4),fbm(u*8.+5.,8.,4))*.1;float a=1.-smoothstep(0.,.035,cell((u+w)*5.,5.));float b=1.-smoothstep(0.,.05,cell((u+w*.8)*13.,13.));return max(a,b*.45);}
float snowH(vec2 u){float w=fbm(u*4.,4.,3);float rip=sin((u.y*22.+w*5.)*6.28318)*.5;return fbm(u*6.,6.,6)*1.3+rip*.10*(.5+w)+fbm(u*48.,48.,3)*.22;}
`;
export const BAKE_NOISE = NOISE_FN+`varying vec2 vUv;void main(){vec2 u=vUv;
 gl_FragColor=vec4(sat01(fbm(u*4.,4.,7)*.95+.5),sat01(fbm(u*10.+3.,10.,5)*1.1+.5),cracks(u),sat01(fbm(u*64.,64.,3)*1.3+.5));}`;
export const BAKE_NORMAL = NOISE_FN+`varying vec2 vUv;void main(){vec2 u=vUv;float e=1./512.;
 float h=snowH(u);vec2 s=vec2(snowH(u+vec2(e,0))-h,snowH(u+vec2(0,e))-h)/e*.045;
 float c=cracks(u)*-.5+fbm(u*12.,12.,4)*.5;vec2 k=vec2(cracks(u+vec2(e,0))*-.5+fbm((u+vec2(e,0))*12.,12.,4)*.5-c,cracks(u+vec2(0,e))*-.5+fbm((u+vec2(0,e))*12.,12.,4)*.5-c)/e*.02;
 gl_FragColor=vec4(clamp(-s,-1.,1.)*.5+.5,clamp(-k,-1.,1.)*.5+.5);}`;

// ---------- sky, the source of the HDR environment map ----------
export const SKY_FN = `
uniform sampler2D uNz;
float ridge(float a,float f,float s){return texture2D(uNz,vec2(a*f+s,s)).r*.7+texture2D(uNz,vec2(a*f*3.+s,s*2.)).g*.3;}
#ifdef CG
float h3(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+1.),f.x),f.y),f.z);}
// cumulus between 1.1 and 2.3 km; p in km
float cloud(vec3 p,int o){float h=(p.y-1.1)/1.2;if(h<0.||h>1.)return 0.;float s=0.,a=.5;vec3 q=p*vec3(.75,1.1,.75)+7.3;for(int i=0;i<o;i++){s+=a*n3(q);q=q*2.17+3.1;a*=.5;}
 return clamp((s+(o<4?.03:0.)-mix(.50,.60,h*h)-.02*uSk-.10*smoothstep(.12,0.,h))*7.,0.,1.);}
#endif
vec3 hdrSky(vec3 d,float sun){
 float mu=max(dot(d,uSunDir),0.),y=max(d.y,0.);
 vec3 c=mix(mix(vec3(.50,.56,.72),vec3(.62,.74,.92),uSk),mix(vec3(.07,.17,.42),vec3(.07,.20,.52),uSk),pow(sat(y*1.25),.55));
 float hz=exp(-y*7.);
 c=mix(c,mix(vec3(1.15,.60,.36),vec3(1.30,1.05,.76),uSk),hz*(.18+.72*pow(mu,3.)));
 c+=mix(vec3(1.5,.72,.30),vec3(1.3,.98,.62),uSk)*pow(mu,14.)*.65+vec3(2.6,1.5,.75)*pow(mu,120.)*1.4;
#ifdef CG
 // physical-looking sky: deep zenith, pale horizon, a tight glow round the sun, and clouds that are lit through their depth
 c=mix(mix(vec3(.60,.62,.78),vec3(.66,.82,1.02),uSk),mix(vec3(.055,.13,.36),vec3(.040,.135,.46),uSk),pow(sat(y*1.05),.48));
 c=mix(c,mix(vec3(1.55,.74,.36),vec3(1.25,1.08,.86),uSk),hz*mix(.12+.58*pow(mu,3.),.10+.45*pow(mu,5.),uSk));c+=mix(vec3(1.5,.72,.30),vec3(1.2,1.0,.72),uSk)*(pow(mu,24.)*mix(.20,.38,uSk)+pow(mu,300.)*2.2);
#endif
 vec2 q=d.xz/(d.y+.14);
 float cl=texture2D(uNz,q*vec2(.035,.09)+.1).r*.62+texture2D(uNz,q*vec2(.11,.23)).r*.38;
 float m=smoothstep(.50-.05*uSk,.72-.06*uSk,cl)*smoothstep(.02,.16,d.y);
 vec3 cc=mix(mix(vec3(.42,.42,.58),vec3(.62,.66,.76),uSk),mix(vec3(2.1,1.15,.70),vec3(2.4,2.0,1.55),uSk),pow(mu,2.5)*.85+.10+.25*uSk*smoothstep(.75,.5,cl));
#ifdef CG
 m=0.;if(d.y>.025&&uNight<.5){float t0=1.1/d.y,t1=min(2.3/d.y,t0+7.),st=(t1-t0)/30.,T=1.;vec3 L=vec3(0);float t=t0+st*hash12(d.xz*917.+d.y*331.);float ph=mix(.55,2.6,pow(mu,10.))+.25*pow(mu,2.);
  vec3 sl=mix(vec3(2.3,1.20,.66),vec3(2.35,2.12,1.78),uSk),am=mix(vec3(.36,.40,.62),vec3(.50,.60,.78),uSk);
  for(int i=0;i<30;i++){vec3 p=d*t;float e=cloud(p,3);if(e>0.)e=cloud(p,5);if(e>.01){float o=0.;for(int j=1;j<5;j++)o+=cloud(p+uSunDir*float(j)*float(j)*.045,3)*float(j);o*=.62;
    float h=(p.y-1.1)/1.2,a=1.-exp(-e*st*9.);L+=T*a*(sl*ph*(exp(-o)*.85+exp(-o*.25)*.22)*(1.-.55*exp(-e*5.))+am*(.42+.6*h));T*=1.-a;if(T<.03)break;}t+=st;}
  m=1.-T;float f=exp(-t0*.055);c=mix(c,c*T+L,f*smoothstep(.025,.09,d.y));m*=f;}
 // high thin streaks
 {vec2 s=d.xz/(d.y+.10);float e=smoothstep(.50,.80,texture2D(uNz,s*vec2(.02,.075)+.3).r*.7+texture2D(uNz,s*vec2(.09,.21)).g*.35)*smoothstep(.05,.3,d.y)*(1.-uNight);c=mix(c,mix(vec3(.95,.72,.62),vec3(1.25,1.28,1.32),uSk),e*.34*(1.-m));}
#else
 c=mix(c,cc,m*.78);
#endif
 float an=atan(d.x,d.z)/6.28318;
 float h1=.045+.17*pow(ridge(an,3.,.31),1.6),h2=.015+.10*ridge(an,6.,.67);
 vec3 mt=mix(vec3(.30,.36,.56),vec3(1.05,.62,.48),pow(mu,2.)*.6+.12*smoothstep(.4,.6,texture2D(uNz,vec2(an*24.,d.y*9.)).r));
 h1=mix(h1,.02+.03*ridge(an,2.,.31),uTh);h2=mix(h2,.008+.025*ridge(an,4.,.67),uTh);mt=mix(mt,mix(vec3(.34,.43,.52),mix(vec3(1.05,.62,.42),vec3(.85,.74,.58),uSk),pow(mu,3.)*.6),uTh);
 c=mix(c,mt,smoothstep(.004,-.004,d.y-h1)*.85);
 c=mix(c,mix(mix(vec3(.26,.33,.50),vec3(.20,.28,.30),uTh),mix(vec3(.9,.55,.42),vec3(.62,.56,.40),uTh),pow(mu,3.)*.6),smoothstep(.004,-.004,d.y-h2)*.8);
 vec3 gr=mix(vec3(.34,.42,.60),vec3(.80,.56,.42),pow(max(dot(normalize(d.xz+1e-4),normalize(uSunDir.xz)),0.),2.)*.5);
 gr=mix(gr,vec3(.10,.13,.07),uTh);c=mix(c,gr,smoothstep(.0,-.06,d.y));
 if(uNight>.5){float l=dot(c,vec3(.3,.5,.2));c=mix(vec3(l),c,.35)*vec3(.030,.048,.095)+vec3(.05,.045,.035)*exp(-y*9.)*.35;c+=vec3(.55,.62,.75)*(smoothstep(.9990,.9994,dot(d,uSunDir))*1.6+pow(mu,90.)*.05);if(sun>0.){vec2 g=vec2(an*900.,d.y*260.);float s=hash12(floor(g));c+=vec3(.8,.88,1.)*step(.9965,s)*smoothstep(.45,.1,length(fract(g)-.5))*(1.-m)*smoothstep(.05,.3,d.y)*.55;}return c;}
 if(sun>.0)c+=vec3(60.,38.,20.)*smoothstep(.99955,.9998,dot(d,uSunDir))*sun*(1.-m*.7);
 return c;}
vec3 flatSky(vec3 d){return mix(1.,.06,uNight)*mix(vec3(.60,.68,.80),vec3(.30,.44,.68),sat(d.y*1.6));}
`;
export const IRR = `uniform samplerCube uEnvSrc;varying vec3 vP;void main(){vec3 n=normalize(vP),t=normalize(cross(n,abs(n.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(n,t);vec3 s=vec3(0);
 for(int i=0;i<160;i++){float u=(float(i)+.5)/160.,a=float(i)*2.399963;float r=sqrt(u);s+=textureLod(uEnvSrc,t*r*cos(a)+b*r*sin(a)+n*sqrt(1.-u),4.).rgb;}gl_FragColor=vec4(s/160.,1);}`;

// ---------- shared lighting ----------
export const LIGHT = `
#ifdef GLOSS
#define COATN .006
#else
#define COATN .035
#endif
precision highp sampler2DShadow;
uniform samplerCube uEnv,uIrr,uCube;uniform sampler2D uShD,uReflT;uniform sampler2DShadow uShC;
uniform mat4 uShM,uReflM,uCarInv;uniform vec3 uHLp,uHLd;uniform vec4 uReflP,uPlane;uniform vec3 uSw,uSe,uSa;uniform float uFog;uniform float uPass,uHL;
const float SHR=124.; // metres covered by the shadow map
float sunShadow(vec3 P,vec3 N){
 float nl=dot(N,uSunDir);
 vec4 c=uShM*vec4(P+N*(.05+.16*sat(1.-nl))*(.4+.6*SB),1.);vec3 p=c.xyz*.5+.5;
 vec2 e=abs(c.xy);float fade=smoothstep(.86,.98,max(e.x,e.y));if(fade>=1.||p.z>=1.)return 1.;
 float bias=.0004*SB,s;
 float hard=texture(uShC,vec3(p.xy,p.z-bias));
 
#ifdef CHEAP
 s=hard;
#elif defined(SOFT4)
 // four fixed bilinear taps: soft and free of grain
 vec2 k=vec2(.11,.045)/SHR*2.;s=mix(hard,.25*(texture(uShC,vec3(p.xy+k,p.z-bias))+texture(uShC,vec3(p.xy-k,p.z-bias))+texture(uShC,vec3(p.xy+vec2(-k.y,k.x),p.z-bias))+texture(uShC,vec3(p.xy+vec2(k.y,-k.x),p.z-bias))),F_SHADOW);
#else
 if(F_SHADOW<.01||uPass>.5)s=hard;else{
  // PCSS: find blockers, estimate penumbra width from their distance, then filter that wide
  float zr=c.z*170.,a0=ign(gl_FragCoord.xy)*6.28318,zb=0.,n=0.;
  for(int i=0;i<BLK;i++){float r=sqrt((float(i)+.5)/float(BLK))*1.5/SHR,a=float(i)*2.399963+a0;float z=texture2D(uShD,p.xy+vec2(cos(a),sin(a))*r).r;if(z<zr-.25){zb+=z;n+=1.;}}
  if(n<.5)s=1.;else{
   float w=clamp((zr-zb/n)*.045,.035,1.5)/SHR;s=0.;
   for(int i=0;i<PCF;i++){float r=sqrt((float(i)+.5)/float(PCF))*w,a=float(i)*2.399963+a0;s+=texture(uShC,vec3(p.xy+vec2(cos(a),sin(a))*r,p.z-bias-w*.12));}
   s/=float(PCF);}
  s=mix(hard,s,F_SHADOW);}
#endif
 return mix(s,1.,fade);}
float carAO(vec3 P,vec3 N){vec3 q=(uCarInv*vec4(P,1.)).xyz;if(dot(q,q)>30.)return 1.;
 vec3 d=max(abs(q-vec3(0,.75,0))-vec3(.72,.42,1.85),0.);float r=length(d);return 1.-.88*exp(-r*r*3.2)*sat(1.2-q.y);}
vec3 headlight(vec3 P,vec3 N){vec3 v=P-uHLp;float d=length(v);v/=d;float c=dot(v,uHLd);if(c<=.80||d>=mix(75.,190.,uNight))return vec3(0);
 return vec3(1.,.93,.78)*smoothstep(.80,.985,c)*sat(dot(N,-v)*1.4+.12)*mix(22./(6.+d*d*.10),16./(6.+d*d*.022),uNight)*smoothstep(mix(75.,190.,uNight),20.,d)*uHL;}
// 1 on a car with a satin finish: hardly any mirror image in the paint, and a light close to white on it, so that white stays white and black stays black
float gSat=0.;vec3 pale(vec3 c,float k){return mix(c,vec3(dot(c,vec3(.3,.59,.11))),k*gSat);}
vec2 envB(float ro,float nv){vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a+r.zw;}
float ggx(vec3 N,vec3 V,vec3 L,float ro,out float vh){vec3 H=normalize(V+L);float a=ro*ro,nh=sat(dot(N,H)),nv=sat(dot(N,V))+1e-3,nl=sat(dot(N,L));vh=sat(dot(V,H));float d=nh*nh*(a*a-1.)+1.;float k=a*.5+.01;return a*a/(3.14159*d*d)*.25/((nv*(1.-k)+k)*(nl*(1.-k)+k))*nl;}
struct S{vec3 P,N,Ng,alb;float ro,me,sss,ao,thin,mir,coat;};
#ifdef CHEAP
// foliage on phones: same sun, translucency and sky light, without highlights and mirror lookups
vec3 shade(S s,vec3 V){vec3 L=uSunDir;float sh=sunShadow(s.P,s.Ng),nl=dot(s.N,L),ss=s.sss*F_SSS;vec3 w=uSw*ss,dl=max((vec3(nl)+w)/((1.+w)*(1.+w)),0.)*mix(vec3(sh),pow(vec3(sh),uSe),ss);
 dl+=vec3(.55,.62,.72)*pow(sat(dot(V,-normalize(L+s.N*.45))),3.)*s.thin*ss*(sh*.8+.2)*.9;float ao=mix(1.,s.ao,F_AO);
 vec3 amb=mix(vec3(.46,.50,.58),textureCube(uIrr,s.N).rgb*1.12,F_HDRI)+uSa*ss*(1.-nl*.5)*.55;return s.alb*(uSunCol*dl+amb*ao+headlight(s.P,s.N))+amb*ao*.018;}
#else
float gLit;vec3 gAmb;
float gWin=0.;vec3 gIn; // satin car: 1 on a window, and what is seen through it
// what the last call found: direct sun on the surface, and the light of the sky
vec3 shade(S s,vec3 V){
 vec3 L=uSunDir,uSunC=pale(uSunCol,.78);float ro=mix(.62,s.ro,F_ROUGH),nv=sat(dot(s.N,V));
 float sh=sunShadow(s.P,s.Ng),nl=dot(s.N,L);
 float ss=s.sss*F_SSS;
 // subsurface: light wraps past the terminator, blue travels farther than red
 vec3 w=uSw*ss;vec3 dif=max((vec3(nl)+w)/((1.+w)*(1.+w)),0.);
 vec3 sc=mix(vec3(sh),pow(vec3(sh),uSe),ss);
 vec3 dl=dif*sc;
 float back=pow(sat(dot(V,-normalize(L+s.N*.45))),3.)*s.thin;
 dl+=vec3(.55,.62,.72)*back*ss*(sh*.8+.2)*.9;
 float ao=mix(1.,s.ao*carAO(s.P,s.N),F_AO);
 vec3 amb=mix(vec3(.46,.50,.58),textureCube(uIrr,s.N).rgb*1.12,F_HDRI);
 amb+=uSa*ss*(1.-nl*.5)*.55;
 amb=pale(amb,.80);gLit=sh*sat(nl);gAmb=amb;
 if(gWin>.5){vec3 r=reflect(-V,s.N);float f=.03+.45*pow(1.-nv,5.);return gIn*(amb*2.1+.35*uSunC*sh)+min(pale(textureLod(uEnv,r,4.4).rgb,.9),vec3(1.2))*f*.30*(.35+.65*sh)+min(ggx(s.N,V,L,.09,f),20.)*.012*uSunC*sh;}
 vec3 f0=mix(vec3(.04),s.alb,s.me);
 vec3 col=s.alb*(1.-s.me)*(uSunC*dl+amb*ao+headlight(s.P,s.N)*mix(.55,1.,ao));
 float vh;float sp=ggx(s.N,V,L,max(ro,.09),vh);
 col+=min(sp,14.)*(f0+(1.-f0)*pow(1.-vh,5.))*uSunC*sh*3.14159*mix(.35,1.,F_ROUGH)*(1.-.6*gSat);
 vec3 R=reflect(-V,s.N);vec2 eb=envB(ro,nv);
 vec3 flatE=vec3(.42,.48,.58)*.5;
#if defined(CUBE)&&!defined(GLOSS)
 vec3 env=textureLod(uCube,R,ro*(log2(float(textureSize(uCube,0).x))-1.5)).rgb;
#else
 #ifdef GLOSS
 // under the clear coat the soft light already looked up will do; the sharp picture is fetched once, for the coat
 vec3 env=s.coat>.5?amb*.8:mix(flatE,textureLod(uEnv,R,ro*6.5).rgb,F_HDRI);
 #else
 vec3 env=mix(flatE,textureLod(uEnv,R,ro*6.5).rgb,F_HDRI);
 #endif
#endif
 env=pale(env,.85)*(1.-.55*gSat*(1.-s.me));
 vec3 spec=f0*eb.x+eb.y;
#ifdef MIRROR
 // planar reflection: scene drawn from a camera mirrored in the ice
 if(s.mir>.001&&F_REFL>.001&&uPass<.5){vec4 r=uReflM*vec4(s.P,1.);vec2 u=r.xy/r.w+(s.N-s.Ng).xz*.045;
  float k=s.mir*F_REFL*uReflP.y*exp(-abs(dot(s.P,uPlane.xyz)-uPlane.w)*mix(2.2,.55,uDry));
  env=mix(env,textureLod(uReflT,u,ro*5.5).rgb,sat(k));spec=mix(spec,vec3(.20+.75*pow(1.-nv,2.6)),sat(k)*.9);}
#endif
 col+=env*spec*ao*mix(.4,1.,F_ROUGH);
 if(s.coat>0.&&gSat>.5){ // satin clear coat: a wide, soft sheen
  float q,f=(.03+.30*pow(1.-sat(dot(s.Ng,V)),5.))*s.coat*F_ROUGH;col=col*(1.-f)+pale(textureLod(uEnv,reflect(-V,s.Ng),3.6).rgb,.85)*f*.55*mix(1.,ao,.7);col+=min(ggx(s.Ng,V,L,.34,q),6.)*.045*uSunC*sh*F_ROUGH;}
 else if(s.coat>0.){float f=(.04+.96*pow(1.-sat(dot(s.Ng,V)),5.))*s.coat*F_ROUGH;vec3 Rc=reflect(-V,normalize(mix(s.Ng,s.N,.3)));
#ifdef GLOSS
  // a hard, polished clear coat: the surroundings stand in it unblurred, the side near the road stays dark, and the sun leaves a hot point
  f=min(f*1.5+.11,1.);
  vec3 e=mix(flatE,textureLod(uEnv,Rc,0.).rgb,F_HDRI);
  // trees and banks standing beside the road, guessed from noise where the mirrored ray would meet them, so that they run along the car as it drives
  {vec2 h=(s.P.xz+Rc.xz/max(length(Rc.xz),.2)*11.)*.021;vec2 n2=texture2D(uNz,h*1.5).rg;float k=n2.g*.6+n2.r*.4,t=.04+.62*smoothstep(.34,.72,k);e*=mix(mix(.52,.20,uTh),1.,smoothstep(t-.05,t+.07,Rc.y));}
  e*=mix(1.,.45,sat(.25-Rc.y*2.)*(1.-.5*uTh));col=col*(1.-f)+e*f*mix(1.,ao,.6);{float q;col+=min(ggx(s.Ng,V,L,.055,q),90.)*.035*uSunCol*sh*s.coat*F_ROUGH;}
#elif defined(CUBE)
  col=col*(1.-f)+min(textureLod(uCube,Rc,.0).rgb,12.)*min(f*1.25,1.)*mix(1.,ao,.6);
#else
  col=col*(1.-f)+mix(flatE,textureLod(uEnv,Rc,.6).rgb,F_HDRI)*f*mix(1.,ao,.6);
#endif
  float q;col+=min(ggx(s.Ng,V,L,.12,q),30.)*.05*uSunCol*sh*s.coat*F_ROUGH*3.;}
 return col;}
#endif
vec3 fogged(vec3 c,vec3 P){vec3 v=P-cameraPosition;float d=length(v);v/=d;d*=uFog;
#ifdef CG
 d*=mix(.9,.55,uTh);
#endif
 float f=1.-exp(-pow(d*.0021,1.35)-d*.0007);
 vec3 h=vec3(v.x,max(v.y,.03),v.z);vec3 fc=mix(flatSky(h),textureLod(uEnv,normalize(h),4.5).rgb*.95,F_HDRI);
 return mix(c,fc,f);}
`;

export const HEIGHT = `
uniform highp sampler2D uMap;uniform vec3 uTer;
uniform float uPass;
vec4 mapAt(vec2 x){vec2 u=(x+768.)/1.5-.5;
#ifdef LITE
 if(uPass>.5)return texelFetch(uMap,ivec2(floor(u+.5))&1023,0); // the small mirrored picture does not show the difference
#endif
 ivec2 i=ivec2(floor(u+.5));vec2 f=u-vec2(i);vec2 a=.5*(.5-f)*(.5-f),b=.75-f*f,c=.5*(.5+f)*(.5+f);vec4 s=vec4(0);
 for(int y=-1;y<2;y++)for(int z=-1;z<2;z++){vec2 w=vec2(z<0?a.x:z>0?c.x:b.x,y<0?a.y:y>0?c.y:b.y);s+=w.x*w.y*texelFetch(uMap,(i+ivec2(z,y))&1023,0);}return s;}
float height(vec2 x){vec4 m=mapAt(x);float w=smoothstep(uTer.x,uTer.y,m.y),k=(m.y-6.2)/1.1;
 return mix(m.z,m.x,w)+exp(-k*k)*(.75+.3*sin(.31*x.x+1.7*sin(.13*x.y))*sin(.27*x.y))*(1.-.85*m.w)*uTer.z;}
`;
export const TERRAIN_V = HEIGHT+`attribute vec4 iNode;uniform vec3 uLod;varying vec3 vP;
void main(){vec2 g=position.xz,p=iNode.xy+g*iNode.z;
 float m=smoothstep(.66,.97,distance(p,uLod.xz)/iNode.w);
 p-=fract(g*SEG*.5)/(SEG*.5)*iNode.z*m;
 vP=vec3(p.x,height(p),p.y);
#ifdef DEPTH
 vP.y-=.06;
#endif
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const TERRAIN_F = `
uniform sampler2D uNrm,uMapF,uTrk;uniform vec4 uTrkC;varying vec3 vP;
void main(){
 if(uPass>.5&&dot(vP,uPlane.xyz)<uPlane.w+.03)discard;
 vec2 x=vP.xz,mu=(x+768.)/1536.;float e=1./1024.;vec3 V=normalize(cameraPosition-vP);float dist=distance(cameraPosition,vP);
 vec4 m=texture2D(uMapF,mu);float d=m.z,lake=m.w;
 float k=(d-6.2)/1.1,bank=exp(-k*k)*.75*(1.-.85*lake);vec2 gb=vec2(0);
 // the slope of the snow bank matters only at the bank
 if(abs(k)<4.){vec2 gd=vec2(textureLod(uMapF,mu+vec2(e,0),0.).z-textureLod(uMapF,mu-vec2(e,0),0.).z,textureLod(uMapF,mu+vec2(0,e),0.).z-textureLod(uMapF,mu-vec2(0,e),0.).z)/3.;gb=gd*bank*(-2.*k/1.1);}
 vec3 N=normalize(vec3(m.x-gb.x,1.,m.y-gb.y)),Ng=N;
 vec4 n1=texture2D(uNz,x/61.),n2=texture2D(uNz,x/11.3+.37),n3=texture2D(uNz,x/2.3+.11);
 float nz=F_NOISE;
 float road=1.-smoothstep(4.0,4.9,d+(n2.r-.5)*3.2*nz);
 float edge=road*(1.-road)*4.;
 // ---- albedo from layered noise
 vec3 alb=vec3(.84,.88,.94);
 alb*=mix(1.,.90+.20*n1.g*n2.r*2.,nz);alb*=mix(1.,.93+.14*n3.a,nz*.8);
 float rut=exp(-pow((d-1.0)/.42,2.));
 vec3 packed_=mix(vec3(.70,.76,.84),mix(vec3(.60,.67,.77),vec3(.82,.86,.92),n2.r*.7+n3.g*.5-.1),nz);
 packed_=mix(packed_,vec3(.44,.42,.42),nz*smoothstep(.52,.80,n2.g*.6+n1.r*.4+rut*.16)*.55);
 alb=mix(alb,packed_*vec3(.80,.84,.90),road);
 float ice=road*(1.-lake)*smoothstep(.55,.63,n1.r*.75+n2.g*.25)*nz;
 float snowOn=smoothstep(.50,.62,n1.g*.55+n2.r*.45+smoothstep(4.5,9.,d)*.05);
 float lk=lake*mix(1.,1.-snowOn*mix(1.,.35,road),nz);
 ice=max(ice,smoothstep(.2,.9,lk));
 float cr=n2.b*nz,cr2=texture2D(uNz,(x-V.xz/max(V.y,.12)*.35)/11.3+.37).b*nz;vec2 bi=texture2D(uNrm,x/11.3+.37).zw*2.-1.;
 vec3 iceC=mix(vec3(.035,.10,.16),vec3(.08,.20,.27),n1.r)+cr*vec3(.30,.36,.40)*smoothstep(.35,.62,n1.g+.08)+cr2*vec3(.05,.13,.17);
 alb=mix(alb,iceC,ice);
 // ---- tyre tracks pressed into the snow
 vec2 tu=(x-uTrkC.xy)/uTrkC.z*.5+.5;float ins=smoothstep(.5,.44,max(abs(tu.x-.5),abs(tu.y-.5)));vec2 tg=vec2(0);float tr=0.;
 if(ins>0.){float o=1./1024.;vec4 t=texture2D(uTrk,tu);tr=t.r*ins;
  float a=texture2D(uTrk,tu+vec2(o,0)).r-texture2D(uTrk,tu-vec2(o,0)).r,b=texture2D(uTrk,tu+vec2(0,o)).r-texture2D(uTrk,tu-vec2(0,o)).r;
  tg=vec2(a,b)*ins*(1.-ice*.85);alb=mix(alb,alb*mix(vec3(.80,.85,.92),vec3(1.25),ice),tr*(.55+.45*t.b));}
 // ---- normal map
 vec2 b1=texture2D(uNrm,x/2.6).xy*2.-1.,b2=texture2D(uNrm,x.yx/13.7+.3).xy*2.-1.,b3=texture2D(uNrm,x/.71).xy*2.-1.;
 vec2 bs=b1*.55+b2.yx*.65*(1.-road*.5)+b3*.28*smoothstep(26.,4.,dist);bs*=mix(1.,.75,road);
 vec2 bn=mix(bs,bi*.10+b1*.012,ice)+tg*1.5;
 N=normalize(N+vec3(bn.x,0.,bn.y)*F_NORMAL*smoothstep(420.,60.,dist)*.62);
 // ---- roughness
 float ro=mix(.80,.50-.16*n2.g,road);ro=mix(ro,.34,tr*.6);ro=mix(ro,.07+.25*n3.g*n2.r+cr*.3,ice);
 S s;s.P=vP;s.N=N;s.Ng=Ng;s.alb=alb;s.ro=clamp(ro,.05,1.);s.me=0.;s.sss=mix(1.,.55,ice);s.coat=0.;
 s.ao=(1.-tr*.45*(1.-ice))*mix(1.,.62+.76*n2.r,.55*(1.-ice))*(1.-.30*exp(-pow((d-4.7)/.6,2.))*(1.-lake));
 s.thin=(1.-ice)*(.25+bank*1.3+.4*sat(length(bs)));s.mir=ice;
 vec3 col=shade(s,V);
 // glints: single snow crystals catching the sun
 if(uPass<.5&&dist<34.&&F_ROUGH>.01){float sc=exp2(floor(log2(max(dist,3.))-1.));vec2 gq=x*62./sc;vec2 id=floor(gq);float r1=hash12(id),r2=hash12(id+71.3);
  vec3 cn=normalize(N+vec3(r1-.5,0.,r2-.5)*1.7);float g=pow(sat(dot(cn,normalize(V+uSunDir))),260.)*smoothstep(.5,.1,length(fract(gq)-.5));
  g*=(1.-ice)*smoothstep(34.,12.,dist);if(g>.004)col+=uSunCol*g*3.5*F_ROUGH*sunShadow(vP,Ng);}
 gl_FragColor=vec4(fogged(col,vP),1.);}`;

// Eifel version: grass, forest floor and damp asphalt with puddles left by a shower
export const TERRAIN_G_F = `
uniform sampler2D uNrm,uMapF,uTrk;uniform vec4 uTrkC;varying vec3 vP;
void main(){
 if(uPass>.5&&dot(vP,uPlane.xyz)<uPlane.w+.03)discard;
 vec2 x=vP.xz,mu=(x+768.)/1536.;vec3 V=normalize(cameraPosition-vP);float dist=distance(cameraPosition,vP);
 vec4 m=textureLod(uMapF,mu,0.);float d=m.z;vec3 N=normalize(vec3(m.x,1.,m.y)),Ng=N;
 vec4 n1=texture2D(uNz,x/61.),n2=texture2D(uNz,x/11.3+.37),n3=texture2D(uNz,x/2.3+.11),n4=texture2D(uNz,x/.61);
 float nz=F_NOISE,aa=clamp(dist*.004/max(V.y,.05),.02,.6);
 float road=1.-smoothstep(4.4-aa*.5,4.4+aa*.5+.05+.35*uGr,d+(n3.r-.5)*mix(.30,1.1,uGr)*nz),conc=road*smoothstep(.35,.65,m.w)*step(d,6.);
 float fo=smoothstep(9.,15.,d)*max(m.w,0.),pv=smoothstep(-1.4,-1.6,m.w),gv=smoothstep(-.42,-.58,m.w+(n3.g-.5)*.3)*(1.-smoothstep(-1.,-1.2,m.w)); // below zero: gravel trap, below -1: paved
 // ---- albedo
 vec3 gr=mix(vec3(.075,.115,.028),mix(vec3(.045,.085,.018),vec3(.150,.150,.045),sat(n2.r*1.5-.35+(n1.g-.5))),nz);
 gr*=mix(1.,.55+.9*n4.a,nz*smoothstep(60.,10.,dist));gr*=mix(1.,.7+.6*n3.g,nz);
 gr=mix(gr,gr*vec3(1.30,1.12,.95),uDry);
 vec3 fl=mix(vec3(.060,.050,.028),mix(vec3(.035,.045,.016),vec3(.13,.080,.035),n3.r*n2.g*2.2),nz);
 fl=mix(fl,mix(vec3(.105,.066,.030),vec3(.125,.040,.018),step(.55,n4.g))*(.35+.9*n4.a),uAut*nz*.6);gr=mix(gr,vec3(.15,.095,.035)*(.5+.8*n4.a),uAut*.45*nz);
 vec3 alb=mix(gr,fl,smoothstep(.25,.75,fo));alb=mix(alb,vec3(.030,.055,.020)*(.6+.8*n2.r),smoothstep(260.,460.,dist)*m.w*step(9.,d)*(1.-uAut));
 // turned woods from afar: crowns of every colour, dark between them
 if(uAut>.5){vec3 cw=mix(mix(vec3(.026,.036,.010),vec3(.110,.034,.007),smoothstep(.44,.56,n2.r)),vec3(.120,.066,.008),smoothstep(.52,.62,n2.g));alb=mix(alb,cw*(.30+1.1*texture2D(uNz,x/19.).a)*(.6+.7*n1.g),smoothstep(70.,230.,dist)*m.w*step(9.,d)*nz);}
 alb=mix(alb,vec3(.12,.090,.055)*(.6+.8*n3.r),nz*.75*smoothstep(.55,0.,abs(d-4.75)+n2.g*.35));
 alb=mix(alb,mix(vec3(.30,.255,.185),vec3(.42,.37,.28),n4.a*.7+n3.r*.3)*mix(1.,.72+.5*n2.g,nz),gv);alb=mix(alb,vec3(.105,.105,.108)*mix(1.,.8+.4*n3.r*n2.r*2.,nz),pv);
 vec3 as=mix(vec3(.062,.064,.069),vec3(.122,.119,.113),uDry);
 float pt=smoothstep(.505,.515,n1.g*.62+n2.r*.38);as*=mix(1.,mix(mix(.78,1.32,pt),.84+.22*n1.r,uTrack),nz);as*=mix(vec3(1.),vec3(.60,.63,.67),uTrack);as*=mix(1.,.62+.76*n4.a,nz*smoothstep(45.,6.,dist));
 as*=1.-mix(.26,.40,uDry)*exp(-pow((d-1.5)/1.1,2.));as=mix(as,as*.45,n2.b*nz*.8*(1.-uTrack));
 vec3 cc=vec3(.30,.29,.27)*mix(1.,.65+.6*n3.r*n2.g*2.,nz);as=mix(as,cc,conc);
 // gravel: packed wheel tracks, loose stones between and beside them
 float rut=0.,st=0.;if(uGr>.5){rut=exp(-pow((d-2.78-(n2.r-.5)*.5)/.42,2.));float fa=smoothstep(30.,7.,dist);vec4 g5=texture2D(uNz,x/.23),g6=texture2D(uNz,x/.085+.3);st=mix(.5,g5.a*.55+g6.a*.45,fa)*nz+.5*(1.-nz);
  as=mix(mix(vec3(.150,.118,.084),vec3(.265,.222,.168),uDry),mix(vec3(.118,.100,.078),vec3(.215,.190,.155),uDry),n2.g)*(.80+.40*n1.g);as*=mix(.55+.9*st,.86+.28*st,rut);
  as=mix(as,mix(vec3(.17,.165,.155),vec3(.36,.345,.315),uDry),smoothstep(.60,.72,st)*(1.-rut*.8)*fa*.75);as*=mix(1.,mix(.70,.70,uDry),rut)*.94;
  as=mix(as,mix(vec3(.060,.085,.024),vec3(.105,.120,.040),n4.a),smoothstep(3.75,4.35,d+(n3.g-.5)*1.1)*.75*nz);}
 float ln=smoothstep(4.08-aa,4.08,d)*smoothstep(4.24+aa,4.24,d)*(1.-conc)*(1.-uGr);as=mix(as,vec3(.62,.63,.60),ln*mix(1.,smoothstep(.24,.42,n3.r),nz)*min(1.,.14/aa));
 alb=mix(alb,as,road);
#ifdef CG
 {float nr=smoothstep(22.,5.,dist);vec4 g5=texture2D(uNz,x/.17),g6=texture2D(uNz,x/.39+.5);float ag=g5.a*.6+g6.a*.4;alb*=mix(1.,.45+1.1*ag,nr*road*(1.-ln*.6)*(1.-.6*uGr));alb=mix(alb,alb*2.1+.02,road*(1.-ln)*nr*smoothstep(.62,.74,ag)*.5);
  alb*=mix(1.,.80+.40*texture2D(uNz,x/vec2(23.,31.)).g,road);alb*=mix(1.,mix(.55,1.,sat(n4.a*1.3)),(1.-road)*smoothstep(40.,8.,dist));}
#endif
 // ---- puddles
 float pu=road*(1.-ln)*smoothstep(.560,.615,n1.r*.58+n2.r*.42+.015*sin(d*3.))*nz*(1.-uDry),damp=road*mix(.5,smoothstep(.36,.60,n1.r*.6+n2.r*.4),nz)*(1.-uDry);
 // dry road: hot air mirrors the sky at grazing angles, far ahead
 float mg=uDry*road*F_REFL*uReflP.y*smoothstep(.095,.040,dot(Ng,V)+(n2.r-.5)*.03)*smoothstep(16.,34.,dist);
 mg*=1.-uGr;pu*=mix(1.,smoothstep(.15,.7,rut+.25),uGr);alb*=mix(1.,.62,max(damp*.8,pu));alb=mix(alb,mix(vec3(.020,.022,.024),vec3(.060,.046,.032),uGr),pu*.6);
 // ---- tyre marks: rubber on the road, earth on the grass
 vec2 tu=(x-uTrkC.xy)/uTrkC.z*.5+.5;float ins=smoothstep(.5,.44,max(abs(tu.x-.5),abs(tu.y-.5))),tr=ins>0.?texture2D(uTrk,tu).r*ins:0.;
 alb=mix(alb,mix(vec3(.07,.05,.03),alb*mix(.35,.74,uGr),road),tr*.8*(1.-pu));
 // ---- normal map
 vec2 b1=texture2D(uNrm,x/1.9).xy*2.-1.;
 vec2 b3=texture2D(uNrm,x.yx/.47).xy*2.-1.,b2=texture2D(uNrm,x.yx/13.7+.3).xy*2.-1.;
 vec2 bn=mix(b1*.85+b2*.5+b3*.5,b3*.20*smoothstep(28.,5.,dist)+b2*.05,road);if(uGr>.5)bn=mix(bn,(b3*.75*(1.-.55*rut)+b1*.35+b2*.25)*smoothstep(60.,8.,dist)+b2*.08,road);bn=mix(bn,b1*.012,pu);
 N=normalize(N+vec3(bn.x,0.,bn.y)*F_NORMAL*smoothstep(300.,40.,dist)*.75);
 float ro=mix(.88,mix(mix(mix(.66,.80,uDry),.94,uGr),mix(.36,.62,uGr),damp),road);ro=mix(ro,.045,pu);ro=mix(ro,.5,ln);ro=mix(ro,.10,mg);if(mg>0.)N=normalize(mix(N,Ng+vec3(sin(uTime*9.+x.y*2.1),0.,cos(uTime*8.+x.x*2.3))*.006,mg));
 S s;s.P=vP;s.N=N;s.Ng=Ng;s.alb=alb;s.ro=ro;s.me=0.;s.sss=(1.-road)*(1.-fo*.7)*(1.-max(gv,pv))*.9;s.coat=0.;s.thin=(1.-road)*(1.-fo)*(1.-max(gv,pv))*.55*n4.a;
 s.ao=mix(1.,.55+.8*n3.g,(1.-road)*.6)*mix(1.,.62,fo);s.mir=max(pu,mg*.9);
 gl_FragColor=vec4(fogged(shade(s,V),vP),1.);}`;
// grass blades round the camera, standing on the ground of the map and coloured like it
export const GRASS_V = HEIGHT+`attribute vec4 iG;uniform sampler2D uMapF;uniform sampler2D uNz;uniform vec2 uGc;varying vec3 vP,vN;varying vec4 vG;
void main(){const float B=56.;vec2 o=mod(iG.xy*B-uGc,B)-B*.5+uGc;vec4 m=textureLod(uMapF,(o+768.)/1536.,0.);float d=m.z,a=position.z*6.283+iG.w*6.283,c=cos(a),s=sin(a);
 float e=distance(o,uGc)/(B*.5),fo=smoothstep(9.,15.,d)*max(m.w,0.);
 float k=smoothstep(4.95,5.5,d+(iG.z-.5)*.5)*step(-.4,m.w)*smoothstep(1.,.72,e);
 vec4 n1=textureLod(uNz,o/61.,2.),n2=textureLod(uNz,o/11.3+.37,2.);
 float H=mix(.095,mix(.17,.36,n2.r),smoothstep(6.,11.,d))*(.55+.9*iG.z)*(1.-.6*fo)*k,t=position.y;
 vec2 dir=vec2(c,s),r=o+dir*(.05+.22*fract(position.z*7.31+iG.z*3.));float w=.015*(1.-t*.85)*(1.+e*2.);
 vec2 wd=vec2(sin(uTime*1.7+o.x*.35+o.y*.2),cos(uTime*1.3+o.y*.4))*.06;
 vec3 p=vec3(r.x,0.,r.y)+vec3(-s,0.,c)*position.x*w+vec3(dir.x*.42+wd.x,0.,dir.y*.42+wd.y)*t*t*H;p.y=height(o)-.015+t*H;vP=p;vN=normalize(vec3(dir.x*.35,1.,dir.y*.35));vG=vec4(t,n2.r*1.5-.35+(n1.g-.5),iG.w,fo);
 gl_Position=k<.02?vec4(2,2,2,1):projectionMatrix*viewMatrix*vec4(p,1.);}`;
export const GRASS_F = `varying vec3 vP,vN;varying vec4 vG;void main(){vec3 g=mix(vec3(.045,.085,.018),vec3(.150,.150,.045),sat(vG.y));g=mix(g,g*vec3(1.30,1.12,.95),uDry);g=mix(g,vec3(.17,.135,.06),step(.86,vG.z)*.7);g=mix(g,vec3(.20,.125,.045),uAut*.5*step(.4,vG.z));g*=mix(.62,1.5,vG.x)*(.8+.4*fract(vG.z*7.7));g=mix(g,vec3(.06,.05,.028),vG.w*.6);
 S s;s.P=vP;s.N=normalize(vN);s.Ng=vec3(0,1,0);s.alb=g;s.ro=.88;s.me=0.;s.sss=.9;s.ao=mix(.45,1.,vG.x);s.thin=vG.x*.45;s.mir=0.;s.coat=0.;gl_FragColor=vec4(fogged(shade(s,normalize(cameraPosition-vP)),vP),1.);}`;
export const FAR_V = `attribute float aF;varying vec3 vP,vN;varying float vF;void main(){vP=position;vN=normal;vF=aF;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`;
export const FAR_F = `uniform vec3 uLod;varying vec3 vP,vN;varying float vF;void main(){if(distance(vP.xz,uLod.xz)<570.||uPass>.5&&dot(vP,uPlane.xyz)<uPlane.w)discard;
 vec4 n=texture2D(uNz,vP.xz/170.),n2=texture2D(uNz,vP.xz/43.);vec3 N=normalize(vN);S s;s.P=vP;s.Ng=N;s.N=normalize(N+(vec3(n.r,.5,n2.r)-.5)*1.3*vF*F_NORMAL);
 s.alb=mix(vec3(.10,.125,.035)*(.7+.6*n.g),mix(vec3(.034,.062,.022),mix(mix(vec3(.085,.027,.006),vec3(.020,.030,.009),smoothstep(.42,.58,n2.r)),vec3(.090,.050,.006),smoothstep(.52,.64,texture2D(uNz,vP.xz/24.).g))*.8,uAut)*mix(1.,.35+1.3*n2.g,F_NOISE),smoothstep(.3,.6,vF+(n2.r-.5)*.4));s.ro=.9;s.me=0.;s.sss=.6;s.ao=.9;s.thin=.3;s.mir=0.;s.coat=0.;
 gl_FragColor=vec4(fogged(shade(s,normalize(cameraPosition-vP)),vP),1.);}`;

export const TREE_V = `attribute vec4 iT;attribute vec3 aT;varying vec3 vP,vN,vT;varying float vR;varying vec2 vC;
void main(){vC=uv;float a=fract(iT.x*7.13+iT.z*3.7)*6.283,c=cos(a),s=sin(a);mat3 r=mat3(c,0,-s,0,1,0,s,0,c);
 vec3 p=r*(position*iT.w*(aT.z>.1&&aT.z<.5?vec3(1.12,1.2,1.12):mix(vec3(1.),vec3(.82,1.32,.82),uTh)));p.x+=sin(uTime*1.1+iT.x)*.012*position.y*position.y*.12;vP=p+iT.xyz;vN=r*normal;vT=aT;vR=fract(iT.x*3.1+iT.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`;
export const TREE_CUT = `
#ifdef CG
 if(vT.z<.1&&uTh>.5){float nd=texture2D(uNz,vec2(vT.y*3.1+vR,vT.x*.62+vR)).a*.7+texture2D(uNz,vec2(vT.y*7.3,vT.x*1.3+vR)).a*.3;if(vT.x>.30&&nd>.98-(vT.x-.30)*.66)discard;}else
#endif
 if(vT.z<.1){float nd=texture2D(uNz,vec2(vT.y*2.6+vR,vT.x*.55+vR)).a;if(vT.x>.55&&nd>1.18-(vT.x-.55)*1.55)discard;}
 else if(vT.z<.5){float r=length(vC);if(r+(texture2D(uNz,vC*.085+vec2(vT.y,vT.y*.7+vR)).a-.5)*2.3+(texture2D(uNz,vC*.05+vT.y).g-.5)*.8>.72)discard;}`;
export const TREE_F = `varying vec3 vP,vN,vT;varying float vR;varying vec2 vC;
void main(){if(uPass>.5&&dot(vP,uPlane.xyz)<uPlane.w)discard;
 float dist=distance(cameraPosition,vP);if(dist<60.||vT.z>.1){${TREE_CUT}}
 vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(!gl_FrontFacing&&(vT.z<.1||vT.z>.5))N=-N;
 vec4 n=texture2D(uNz,vec2(vP.x+vP.z*.6,vP.y*1.1+vP.z*.4)*.42),n2=texture2D(uNz,vec2(vT.y*1.7+vR,vT.x*.35+vR*3.));
 vec3 g=mix(vec3(.035,.075,.055),vec3(.075,.12,.065),vR);g*=mix(1.,.45+1.1*n2.a,F_NOISE);
 if(vT.z>.5)g=vec3(.10,.065,.045)*mix(1.,.5+n.a,F_NOISE);
 float lf=step(.1,vT.z)*step(vT.z,.5);
 if(uTh>.5&&vT.z<.5){vec3 sp=mix(vec3(.026,.060,.028),vec3(.05,.085,.03),vR),lv=mix(vec3(.032,.072,.014),vec3(.075,.115,.022),vR);lv=mix(lv,vec3(.20,.12,.022),smoothstep(.90,.97,vR));lv*=.65+.7*texture2D(uNz,vC*.13+vT.y).a;if(uAut>.5){float h=fract(vR*5.3+.17);vec3 au=h<.30?vec3(.30,.060,.016):h<.58?vec3(.34,.130,.018):h<.82?vec3(.36,.215,.030):vec3(.11,.110,.026);lv=au*(.62+.75*texture2D(uNz,vC*.13+vT.y).a);}
  g=mix(sp,lv,lf)*mix(1.,.45+1.15*n2.a,F_NOISE);}
 // white birch
 if(uGr>.5&&vT.z>.5)g=mix(vec3(.60,.58,.53),vec3(.07,.06,.055),smoothstep(.60,.72,texture2D(uNz,vec2(vP.x*.35+vR,vP.y*1.9)).a))*(.75+.4*n.a);
 float up=gl_FrontFacing?1.:0.;
 float sn=vT.z>.5?0.:mix(step(vT.x,.42),smoothstep(.40,.62,n.r*.62+n2.g*.42+.20-vT.x*.36+(N.y-.5)*.4),F_NOISE)*up*(1.-uTh);
 vec3 Nn=normalize(N+(vec3(n.r,n.g,n2.r)-.5)*1.5*F_NORMAL);
 S s;s.P=vP;s.N=Nn;s.Ng=N;s.alb=mix(g,vec3(.84,.89,.96),sn);s.ro=mix(.75,.85,sn);s.me=0.;s.sss=mix(.35,.9,sn);s.ao=mix(.38,1.,smoothstep(.1,.95,vT.x))*(up>.5||lf>.5?1.:.5);s.thin=mix(mix(.25,1.6,lf),.9,sn)*smoothstep(.1,1.,vT.x);s.sss=mix(s.sss,.95,lf);s.mir=0.;s.coat=0.;
 gl_FragColor=vec4(fogged(shade(s,V),vP),1.);}`;

export const LIVERY=`vec3 livery(vec3 o){vec3 red=vec3(.70,.022,.016),wh=vec3(.86,.87,.88),bk=vec3(.018,.02,.026);
 float a=abs(o.x);vec3 c;
 #define BAND(v,p,q) (smoothstep(0.,.012,(v)-(p))*smoothstep(.012,0.,(v)-(q)))
 if(uLiv<.5){c=red;if(o.y>.55)c=mix(c,wh,step(.10,a)*step(a,.30));
  if(a>.55){float s=o.z*.42+o.y;c=mix(c,wh,BAND(s,.10,.44)*step(o.y,.86));c=mix(c,bk,BAND(s,.47,.53)*step(o.y,.86));}
  if(o.y<.36)c=bk;}
 else if(uLiv<1.5){c=vec3(.86,.50,.012); // yellow, black slashes breaking up toward the tail
  if(a>.55&&o.y<.93){float s=o.z*.55-o.y;c=mix(c,bk,max(BAND(s,-1.05,-.72),max(BAND(s,-1.16,-1.09),BAND(s,-.68,-.64))));}
  if(o.y>1.36&&a<.40)c=mix(c,bk,BAND(a,.10,.20));if(o.y<.33)c=bk;}
 else if(uLiv<2.5){c=wh; // two-tone, white over black
  if(o.y<.50)c=bk;c=mix(c,vec3(.55,.02,.015),BAND(o.y,.505,.520)*step(.6,a));}
 else{c=vec3(.010,.040,.26); // blue with yellow sweeps
  if(a>.55&&o.y<.92){float s=o.y-.50-.16*sin(o.z*1.5+.6);c=mix(c,vec3(.90,.62,.03),max(BAND(s,-.10,.02),BAND(s,.05,.075)));c=mix(c,vec3(.75,.05,.18),BAND(s,-.145,-.115));}
  if(o.y<.32)c=mix(c,bk,.6);}
 return c;}
`;
export const DETAIL=`
// detail drawn from the place on the car (o), fading to an even tone when too fine for the screen
// twill: carbon cloth, over two and under two, on whichever plane the panel faces. fins: radiator core
// rough cloth (the lamp surrounds) wraps a corner, so it is laid on one slanting plane and has no seams
float twill(vec3 o,float ro){vec3 g=abs(cross(dFdx(o),dFdy(o)));vec2 p=ro>.5?vec2(abs(o.x)*.8-o.z*.6*sign(o.z),o.y*.85+abs(o.x)*.3+abs(o.z)*.4)*190.:(g.y>g.x&&g.y>g.z?o.xz:g.x>g.z?o.zy:o.xy)*130.;float w=max(fwidth(p.x),fwidth(p.y));vec2 c=floor(p),f=fract(p)-.5;float k=step(2.,mod(c.x+c.y,4.)),t=mix(f.x,f.y,k);return mix(mix(1.5,.62,k)*(1.15-1.6*t*t),1.,smoothstep(.35,1.0,w));}
float fins(vec3 o){vec2 p=vec2(o.x*62.,o.z*72.);float w=max(fwidth(p.x),fwidth(p.y));vec2 f=abs(fract(p)-.5);float h=smoothstep(.50,.36,f.x)*smoothstep(.48,.26,f.y);return mix(.06+1.9*h,.75,smoothstep(.45,1.2,w));}
`;
export const OBJ_V = `attribute vec3 aC;attribute vec4 aM;varying vec3 vP,vN,vO,vC;varying vec4 vM;varying vec2 vUv;
void main(){vO=position;vC=aC;vM=aM;vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
export const OBJ_F = `varying vec3 vP,vN,vO,vC;varying vec4 vM;varying vec2 vUv;uniform sampler2D uAtlas,uDec;uniform float uCar,uBrake,uLiv,uBP,uSat;
// a look through the window: two seats, the dark tub, and the daylight of the windows across
vec3 inside(vec3 o,vec3 d){vec3 c=vec3(.016,.017,.019);vec3 k=1./(d+vec3(1e-5)*(step(0.,d)*2.-1.));float tf=1e3;
 for(int i=0;i<2;i++){float x=i==0?.36:-.36;vec3 a=(vec3(x-.25,.45,-.42)-o)*k,b=(vec3(x+.25,1.20,-.20)-o)*k,n=min(a,b),f=max(a,b);float t=max(n.x,max(n.y,n.z));if(t>0.&&t<min(f.x,min(f.y,f.z))&&t<tf){tf=t;c=mix(vec3(.030,.031,.035),vec3(.042,.010,.010),smoothstep(.15,.20,abs(o.x+d.x*t-x)))*(.45+.55*smoothstep(.7,1.2,o.y+d.y*t));}
  a=(vec3(x-.13,1.16,-.45)-o)*k;b=(vec3(x+.13,1.31,-.33)-o)*k;n=min(a,b);f=max(a,b);t=max(n.x,max(n.y,n.z));if(t>0.&&t<min(f.x,min(f.y,f.z))&&t<tf){tf=t;c=vec3(.034);}}
 if(tf>1e2){vec3 a=(vec3(-.66,.3,-1.15)-o)*k,b=(vec3(.66,1.34,1.15)-o)*k,f=max(a,b);float t=min(f.x,min(f.y,f.z));vec3 h=o+d*t;float w=smoothstep(.96,1.0,h.y)*smoothstep(1.285,1.255,h.y)*(t==f.y?0.:1.)*(t==f.x?smoothstep(.03,.055,abs(h.z+.36))*smoothstep(-.98,-.9,h.z)*smoothstep(.75,.45,h.z):1.);c=mix(c,vec3(.17,.175,.18),w);if(t==f.y&&d.y<0.)c*=.5;}
 return c;}
#ifdef GLOSS
// your own car in the fine version: woven grille, drilled discs, carbon cloth, radiator core
${DETAIL}vec2 hexd(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);vec2 a=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;a=abs(a);return vec2(.5-max(dot(a,s*.5),a.x),0.);}
#endif
${LIVERY}void main(){if(uPass>.5&&dot(vP,uPlane.xyz)<uPlane.w)discard;
#ifdef GHOST
 if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)>.5)discard;
#endif

 vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;
 float ty=floor(vM.w+.5);vec3 alb=vC;float ro=vM.x,me=vM.y,em=vM.z,coat=0.,sss=0.;vec3 emi=vC*em;
 vec2 q=uCar>.5?vec2(vO.x+vO.z,vO.y+vO.z*.3):vec2(vP.x+vP.z,vP.y);
 vec4 n=texture2D(uNz,q*.55+.2),nf=texture2D(uNz,q*2.7);
 if(ty==1.){alb=livery(vO);ro=.36;coat=1.;}
 if(ty==2.){ // greenhouse: uv.x angle, uv.y height
  float t=vUv.y,a=abs(vO.x);vec2 c=abs(vec2(cos(vUv.x*6.28318),sin(vUv.x*6.28318)));float pil=smoothstep(.0,.02,abs(c.x-c.y)-.20);
  float side=step(c.x,c.y);float bp=side*smoothstep(.05,.04,abs(vO.z-uBP));
  float w=smoothstep(.10,.12,t)*smoothstep(.86,.84,t)*pil*(1.-bp);
  alb=mix(livery(vO),vec3(.012,.016,.022),w);ro=mix(.36,.06,w);coat=1.;}
 if(ty==9.){alb=pow(texture2D(uDec,vUv).rgb,vec3(2.2));coat=1.;} // painted from the car's own artwork
 if(ty==7.)coat=1.; // clear-coated paint, glass and lenses in their own colour
 if(ty==5.){vec4 t=texture2D(uAtlas,vUv);if(t.a<.4)discard;alb=pow(t.rgb,vec3(2.2));ro=.5;}
 if(ty==10.){vec4 a1=texture2D(uNz,vP.xz/61.),a4=texture2D(uNz,vP.xz/.61);alb=mix(vec3(.062,.064,.069),vec3(.122,.119,.113),uDry)*vec3(.60,.63,.67)*(.84+.22*a1.r)*(.62+.76*a4.a)/.64;ro=mix(.45,.80,uDry);} // road surface on the bridge
 if(ty==11.){vec2 p=vUv;float hd=length((p-vec2(0.,.62))*vec2(1.,1.25)),bd=max(abs(p.x)-.72*smoothstep(.36,-.25,p.y)-.10,p.y-.30);if(min(hd-.34,bd)>0.)discard;if(hd<.34)alb=mix(mix(vec3(.62,.40,.28),vec3(.42,.26,.17),fract(vC.r*9.+floor(vP.x)*.37)),vec3(.03,.022,.018),step(.70,p.y+.12*p.x));ro=.85;} // a spectator
 if(ty==20.){vec2 b=vUv/mix(vec2(.52,.34),vec2(.46,.17),step(vC.g*1.6,vC.r));float rw=floor(b.y);b.x+=.5*mod(rw,2.);vec2 f=abs(fract(b)-.5),w=fwidth(b)+.001;float far=smoothstep(.25,.9,max(w.x,w.y)),jt=max(smoothstep(.44-w.x,.47,f.x),smoothstep(.41-w.y,.45,f.y));
  float h=hash12(vec2(floor(b.x),rw));alb*=mix((.72+.56*h)*mix(1.,.45,jt),.92,far);alb=mix(alb,vec3(.045,.070,.025),smoothstep(.50,.72,n.r*.6+n.g*.45)*.55);ro=.92;} // coursed stone or brick
 if(ty==4.){emi=vC*(.9+uBrake*7.);}
 #ifdef GLOSS
 if(ty==16.)alb=pow(texture2D(uDec,vUv).rgb,vec3(2.2)); // artwork on glass, lamps and tyres
 if(ty!=9.&&ty!=1.&&!(ty==7.&&ro>.19&&me<.2))coat=0.; // clear coat on the painted body only
 if(ty==12.){float w=fwidth(vO.y)*62.,h=mix(1.,1.-smoothstep(.10-w,.10+w,hexd(vO.xy*62.).x),clamp(1.6-w*3.,0.,1.));alb*=mix(.08,1.,h);me*=h;}
 if(ty==19.){float k=twill(vO,ro);alb*=k;ro*=mix(1.2,.85,step(1.,k));coat=step(ro,.45);}if(ty==18.)alb*=fins(vO);
 if(ty==14.){vec2 p=vUv;float r=length(p),a=atan(p.y,p.x);vec2 g=vec2(fract(a*36./6.28318+floor(r*5.)*.5)-.5,fract(r*5.)-.5);alb*=mix(1.,.12,smoothstep(.2,.14,length(g*vec2(r*1.1,1.))));}
 if(ty==4.){vec2 g=abs(fract(vO.xy*46.)-.5);emi*=.55+1.1*smoothstep(.5,.1,length(g));emi+=step(.12,vC.r)*vec3(1.5,.035,.03)*(.55+uBrake*2.2);} // ribbed lens, round lamps alight
 #endif
 // snow: caps on props, blown-on dust on the car
 float sn=0.;
 if(ty==6.)sn=smoothstep(.45,.62,N.y+(n.r-.5)*.7*F_NOISE);
 if(uCar>.5&&uCar<1.5&&ty!=4.&&ty!=3.){float low=smoothstep(.95,.25,vO.y)*.55+smoothstep(-.9,-2.,vO.z)*.42+smoothstep(.85,1.,N.y)*.10;sn=smoothstep(.66,1.0,n.r*.66+n.g*.20+low*.44)*.8*F_NOISE;}
 if(uCar>1.5)sn=smoothstep(.55,.8,nf.g*.6+n.r*.35)*.6*F_NOISE*step(ro,.95);
 
 #ifdef GLOSS
 if(ty==7.)sn*=.45;
 #endif
 sn*=1.-uTh;alb=mix(alb,vec3(.82,.87,.93),sn);alb*=1.-.36*uTh;ro=mix(ro,.85,sn);me*=1.-sn;coat*=1.-sn;sss=sn*.8;
 if(ty==0.||ty==6.)ro=clamp(ro+(nf.g-.5)*.3*F_NOISE,.05,1.);
 vec3 Nn=normalize(N+(vec3(nf.r,nf.g,n.g)-.5)*(coat>.5?COATN:.5+sn*.5)*F_NORMAL);
 gSat=uSat;gWin=uSat*step(.5,uCar)*step(uCar,1.5)*step(6.5,ty)*step(ty,7.5)*step(ro,.055)*(1.-step(.03,alb.r));if(gWin>.5){Nn=N;gIn=inside(vO,normalize(mat3(uCarInv)*-V));}
 S s;s.P=vP;s.N=Nn;s.Ng=N;s.alb=alb;s.ro=ro;s.me=me;s.sss=sss;s.ao=uCar>.5?smoothstep(-.1,.75,vO.y)*.6+.4:1.;s.thin=sn;s.mir=0.;s.coat=coat;
 vec3 c=shade(s,V)+emi;
 // cars keep their shape and colour in the shade and against the light: a soft lamp from the camera's side, as in a car film, that goes out where the sun does the work
 if(uCar>.5&&ty!=3.&&ty!=4.&&gWin<.5){float dk=1.-sat(gLit*1.8),nv=sat(dot(N,V)),la=dot(alb,vec3(.3,.6,.1)),pt=coat*step(.15,ro),mx=max(alb.r,max(alb.g,alb.b));vec3 sky=mix(gAmb,vec3(dot(gAmb,vec3(.3,.6,.1))),.55)*mix(1.,2.8,uNight);
  // dark paints need more of it than light ones to show their colour
  c+=(alb+.008*pt)*sky*dk*mix(mix(2.1,.50,sat(la*1.7)),.25+6.3/(1.+20.*mx),pt)*(.30+.45*nv+.40*N.y)*mix(.62,1.12,smoothstep(.25,1.05,vO.y))*(1.-.5*me);
  float ry=reflect(-V,N).y;c+=(1.-gSat)*sky*dk*coat*((.05+.5*pow(1.-nv,4.))*smoothstep(-.05,.30,ry)*smoothstep(1.,.45,ry)+.17*smoothstep(.10,.20,ry)*smoothstep(.42,.30,ry));}
 if(ty==8.)c*=.22; // deep inside an opening
 
#ifdef GHOST
 c=vec3(.35,1.3,2.4)*(.55+2.2*pow(1.-abs(dot(normalize(vN),normalize(cameraPosition-vP))),2.));
#endif
 gl_FragColor=vec4(fogged(c,vP),uCar>.5?0.:1.);}`;

export const SKY_F = `uniform samplerCube uSkyC;varying vec3 vP;void main(){vec3 d=normalize(vP-cameraPosition);
#ifdef LITE
 vec3 q=textureLod(uSkyC,d,0.).rgb;if(uPass>.5)q=min(q,8.);gl_FragColor=vec4(mix(flatSky(d),q,F_HDRI),1.);return;
#endif
 gl_FragColor=vec4(mix(flatSky(d),hdrSky(d,1.-uPass),F_HDRI),1.);}`;
export const DEPTH_F = `varying vec3 vP;uniform mat4 uShM;void main(){gl_FragColor=vec4((uShM*vec4(vP,1.)).z*170.,0,0,1);}`;
export const DEPTH_TREE_F = `uniform sampler2D uNz;varying vec3 vP,vT;varying float vR;varying vec2 vC;uniform mat4 uShM;void main(){${TREE_CUT} gl_FragColor=vec4((uShM*vec4(vP,1.)).z*170.,0,0,1);}`;

// tyre track strips, drawn top-down into a height map that follows the car
export const TRK_V = `attribute vec4 aV;uniform vec4 uTrkC;varying vec3 vK;void main(){vK=vec3(position.y,aV.x,aV.y);gl_Position=vec4((position.xz-uTrkC.xy)/uTrkC.z,0.,1.);}`;
export const TRK_F = `varying vec3 vK;void main(){float a=abs(vK.x);float r=smoothstep(1.,.62,a);float t=step(.45,fract(vK.y*5.5+a*.6))*r;gl_FragColor=vec4(r*vK.z*(.78+.22*t),0.,t*vK.z,1.);}`;

// ---------- particles ----------
export const FALL_V = `attribute vec3 iS;uniform vec3 uCamV;uniform float uAsp;varying vec2 vQ;varying float vA;varying vec3 vP;
void main(){vec3 b=vec3(44.,22.,44.);vec3 v0=mix(vec3(1.6,-1.7,.7),vec3(.9,-.28,.4),uTh);vec3 vel=v0+vec3(sin(uTime*.7+iS.y*40.),0.,cos(uTime*.6+iS.x*40.))*.5;
 vec3 o=iS*b+v0*uTime+vec3(sin(uTime*.7+iS.y*40.),0.,cos(uTime*.6+iS.x*40.))*.7;vec3 p=mod(o-cameraPosition,b)-b*.5+cameraPosition;vP=p;
 vec4 c0=projectionMatrix*viewMatrix*vec4(p,1.),c1=projectionMatrix*viewMatrix*vec4(p-(vel-uCamV)*.014,1.);
 float d=distance(p,cameraPosition);float sz=(.016+.018*iS.z)*mix(1.,.62,uTh);
 vec2 s0=c0.xy/c0.w,s1=c1.xy/max(c1.w,.05);vec2 dr=(s1-s0)*vec2(uAsp,1.);float l=length(dr);dr=l>1e-5?dr/l:vec2(0,1);vec2 pr=vec2(-dr.y,dr.x);
 float r=max(sz*projectionMatrix[1][1]/max(c0.w,.1),.0011);vec2 q=position.xy;vQ=q;
 vec2 off=(pr*q.x*r+dr*(q.y*r+step(0.,q.y)*min(l,.16)))/vec2(uAsp,1.);
 vA=smoothstep(.9,2.6,d)*smoothstep(22.,12.,d)*F_PART*r/(r+min(l,.16)*.28)*mix(1.,step(.45,iS.y),uTh);
 gl_Position=c0.w>.3&&c1.w>.3&&F_PART>.001?vec4((s0+off)*c0.w,c0.z,c0.w):vec4(2,2,2,1);}`;
export const FALL_F = `varying vec2 vQ;varying float vA;varying vec3 vP;void main(){float a=smoothstep(1.,.2,length(vQ))*vA;vec3 V=normalize(vP-cameraPosition);
 vec3 c=mix(vec3(.8),vec3(.62,.70,.85),F_HDRI)+uSunCol*(.10+.5*pow(sat(dot(V,uSunDir)),6.));vec3 h=normalize(vP-uHLp);c+=vec3(1.6,1.4,1.1)*smoothstep(.85,.97,dot(h,uHLd))*uHL;gl_FragColor=vec4(c,a*.85);}`;
export const PUFF_V = `attribute vec4 iP,iQ;varying vec2 vQ;varying vec4 vI;varying vec3 vP;varying float vS;uniform sampler2D uShD;uniform mat4 uShM;
void main(){vec3 r=vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]),u=vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]);
 float a=iQ.z*6.28+iQ.y*.8*(iQ.z-.5),c=cos(a),s=sin(a);vec2 q=position.xy;vQ=q;vI=iQ;vec2 k=mat2(c,s,-s,c)*q*iP.w;vP=iP.xyz+r*k.x+u*k.y;
 vec4 h=uShM*vec4(iP.xyz,1.);vS=max(abs(h.x),abs(h.y))<1.?smoothstep(-.6,.6,texture2D(uShD,h.xy*.5+.5).r-h.z*170.+.4):1.;
 gl_Position=iQ.x*F_PART>.002?projectionMatrix*viewMatrix*vec4(vP,1.):vec4(2,2,2,1);}`;
export const PUFF_F = `varying vec2 vQ;varying vec4 vI;varying vec3 vP;varying float vS;uniform sampler2D uNz;uniform mat4 uCarInv;
void main(){float r=length(vQ);vec4 n=texture2D(uNz,vQ*.16+vI.z*7.);
 float a=smoothstep(1.,.05,r+(n.r-.5)*1.3+(n.g-.5)*.6)*min(vI.x,1.)*F_PART*smoothstep(-.05,.45,vP.y-vI.w)*smoothstep(1.6,4.6,distance(vP,cameraPosition));
 // smoke between the camera and the car thins out, so that the car is always seen; beside and behind it stays thick
 {vec3 o=((uCarInv*vec4(cameraPosition,1.)).xyz-vec3(0.,.72,0.))/vec3(1.05,.85,2.35),d=((uCarInv*vec4(vP,1.)).xyz-vec3(0.,.72,0.))/vec3(1.05,.85,2.35)-o;float t=-dot(o,d)/dot(d,d);a*=mix(1.,.10,smoothstep(1.55,.85,length(o+d*t))*smoothstep(.80,1.05,t));}
 vec3 V=normalize(vP-cameraPosition);float ph=.30+1.6*pow(sat(dot(V,uSunDir)),5.);
 vec3 c=mix(vec3(.62,.66,.74),vec3(.50,.60,.80),F_HDRI)*(.72+.5*n.g)+uSunCol*ph*vS*.55;c=mix(c,c*vec3(.80,.60,.40),uDust);gl_FragColor=vec4(c,a);}`;

// ---------- screen passes ----------
export const FS_V = `varying vec2 vUv;void main(){vUv=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export const AOVOL = `varying vec2 vUv;uniform sampler2D tD,uNz,uShD;uniform mat4 uIP,uCW,uShM;uniform vec2 uPx;uniform float uPS,uHL;uniform vec3 uHLp,uHLd;
vec3 vp(vec2 u){vec4 p=uIP*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);return p.xyz/p.w;}
void main(){vec3 p=vp(vUv);float ao=1.;vec2 ip=mod(floor(gl_FragCoord.xy),4.);float jit=mod(ip.x*5.+ip.y*11.+floor(ip.x*.5)*2.,16.)/16.+.03;
 if(F_AO>.01&&-p.z<120.){
  vec3 r=vp(vUv+vec2(uPx.x,0.))-p,l=p-vp(vUv-vec2(uPx.x,0.)),t=vp(vUv+vec2(0.,uPx.y))-p,b=p-vp(vUv-vec2(0.,uPx.y));
  vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(t.z)<abs(b.z)?t:b));
  float R=1.1,rs=min(R*uPS/-p.z,.16),s=0.;
  for(int i=0;i<AOS;i++){float k=(float(i)+jit)/float(AOS),a=float(i)*2.399963+jit*6.28318;vec3 v=vp(vUv+vec2(cos(a)*uPx.x/uPx.y,sin(a))*k*rs)-p;float d=dot(v,v);float f=max(R*R-d,0.)/(R*R);s+=f*f*max((dot(v,n)-.02+p.z*.0012)/sqrt(d+.004),0.);}
  ao=pow(sat(1.-s*2.6/float(AOS)),1.35);ao=mix(ao,1.,smoothstep(50.,120.,-p.z));}
 vec3 c=vec3(0);
 if(F_VOL>.01){vec3 o=uCW[3].xyz,w=(uCW*vec4(p,1.)).xyz-o;float D=length(w);w/=D;D=min(D,95.);
  float mu=dot(w,uSunDir),g=.72,ph=(1.-g*g)/pow(1.+g*g-2.*g*mu,1.5)*.10+.05;float st=D/float(VS);
  for(int i=0;i<VS;i++){float t=(float(i)+jit)*st;vec3 q=o+w*t;vec4 h=uShM*vec4(q,1.);
   float lit=max(abs(h.x),abs(h.y))<.98?step(h.z*170.-.3,texture2D(uShD,h.xy*.5+.5).r):1.;
   float de=mix(1.,.5,uTh)*.0092*exp(-max(q.y-uHLp.y,-4.)*.13)*(.45+1.1*texture2D(uNz,(q.xz+q.y*.7)*.021+uTime*.006).r);
   c+=uSunCol*ph*lit*de*st*exp(-t*.006);
   vec3 v=q-uHLp;float hd=length(v),hc=dot(v/hd,uHLd);if(hc>.90)c+=vec3(1.,.90,.70)*smoothstep(.90,.99,hc)*2.2/(1.+hd*hd*.018)*de*st*uHL;}}
 gl_FragColor=vec4(c*F_VOL,mix(1.,ao,F_AO));}`;
export const AVBLUR = `varying vec2 vUv;uniform sampler2D tA,tD;uniform vec2 uPx;uniform vec2 uNF;
float lz(vec2 u){float z=texture2D(tD,u).r*2.-1.;return 2.*uNF.x*uNF.y/(uNF.y+uNF.x-z*(uNF.y-uNF.x));}
void main(){float z=lz(vUv),w=0.;vec4 s=vec4(0);for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 u=vUv+(vec2(x,y)+.5)*uPx;float k=exp(-abs(lz(u)-z)/(z*.04+.05)*2.)+1e-4;s+=texture2D(tA,u)*k;w+=k;}gl_FragColor=s/w;}`;
export const COMBINE = `varying vec2 vUv;uniform sampler2D tC,tA;void main(){vec4 c=texture2D(tC,vUv),a=texture2D(tA,vUv);float l=dot(c.rgb,vec3(.3,.6,.1));
 vec3 o=mix(vec3(a.a),mix(vec3(a.a),vec3(1),vec3(.02,.06,.13)),.8);gl_FragColor=vec4(min(c.rgb,60.)*mix(o,vec3(1),smoothstep(1.2,3.5,l)*.6)+a.rgb,c.a);}`;
export const BRIGHT = `varying vec2 vUv;uniform sampler2D tC;uniform vec2 uPx;void main(){vec3 s=vec3(0);for(int y=0;y<2;y++)for(int x=0;x<2;x++){vec3 c=min(texture2D(tC,vUv+(vec2(x,y)-.5)*uPx).rgb,14.);float l=max(c.r,max(c.g,c.b));s+=c*smoothstep(.9,2.2,l);}gl_FragColor=vec4(s*.25,1);}`;
export const BLUR = `varying vec2 vUv;uniform sampler2D tC;uniform vec2 uD;void main(){vec3 s=texture2D(tC,vUv).rgb*.227;s+=(texture2D(tC,vUv+uD*1.385).rgb+texture2D(tC,vUv-uD*1.385).rgb)*.316;s+=(texture2D(tC,vUv+uD*3.231).rgb+texture2D(tC,vUv-uD*3.231).rgb)*.0703;gl_FragColor=vec4(s,1);}`;
export const FINAL = `varying vec2 vUv;uniform sampler2D tC,tD,tB1,tB2;uniform mat4 uRep;uniform float uShut,uAsp,uExp,uBl;
vec3 aces(vec3 x){return sat((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14));}
void main(){vec2 u=vUv;vec4 c0=texture2D(tC,u);vec3 c=c0.rgb;
 if(uFx>.02){vec2 q=u-.5;float r=dot(q,q);vec2 e=q*r*.09*uFx;c=vec3(texture2D(tC,u-e*1.6).r,texture2D(tC,u-e*.8).g,c.b);}
 if(F_BLUR>.01&&c0.a>.5){vec4 h=uRep*vec4(vec3(u,texture2D(tD,u).r)*2.-1.,1.);vec2 v=(u-(h.xy/h.w*.5+.5))*uShut*F_BLUR;float l=length(v);v*=min(1.,.075/max(l,1e-5));
  if(l>.0008){float w=1.;float j=ign(gl_FragCoord.xy)-.5;for(int i=0;i<MBS;i++){float t=(float(i)+.5+j)/float(MBS)-.5;vec4 s=texture2D(tC,u+v*t);float k=smoothstep(.5,1.,s.a);c+=s.rgb*k;w+=k;}c/=w;}}
 c*=uExp;vec3 pl=c/(1.+max(c.r,max(c.g,c.b))*.42);pl=pow(sat(pl),vec3(1./2.2));
#ifdef CG
 // camera-like development: a little sharpening, filmic curve that lets bright colours go pale, neutral balance, fine grain
 {vec2 p=1./vec2(textureSize(tC,0));vec3 a=texture2D(tC,u+vec2(p.x,0.)).rgb,b=texture2D(tC,u-vec2(p.x,0.)).rgb,d=texture2D(tC,u+vec2(0.,p.y)).rgb,e=texture2D(tC,u-vec2(0.,p.y)).rgb;vec3 g=c/uExp;g=clamp(g+(g-(a+b+d+e)*.25)*.45,min(g,min(min(a,b),min(d,e)))*.8,max(g,max(max(a,b),max(d,e)))*1.15)*uExp;
  g+=(texture2D(tB1,u).rgb*.045+texture2D(tB2,u).rgb*.05)*uBl;g*=mix(.88,mix(.93,.90,uNight),uTh);
  g=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777)*g;g=(g*(g+.0245786)-.000090537)/(g*(.983729*g+.4329510)+.238081);g=sat(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*g);
  g=pow(g,vec3(1./2.2));g=mix(g,g*g*(3.-2.*g),mix(.16,.36,uTh));g=mix(vec3(dot(g,vec3(.2126,.7152,.0722))),g,mix(1.06,1.14,uTh));
  vec2 q=(u-.5)*vec2(mix(1.,uAsp,.4),1.);g*=1.-dot(q,q)*.30;g+=(hash12(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.014;gl_FragColor=vec4(g+(ign(gl_FragCoord.xy)-.5)/255.,1.);return;}
#endif
 if(F_GRADE>.001){vec3 g=c;
  g+=(texture2D(tB1,u).rgb*.10+texture2D(tB2,u).rgb*.11)*uBl;
  g=aces(g*.56);
  float l=dot(g,vec3(.2126,.7152,.0722));
  g=mix(g,g*vec3(.80,.96,1.22),(1.-smoothstep(0.,.42,l))*.75);   // cool shadows
  g=mix(g,g*vec3(1.05,1.0,.92),smoothstep(.35,.9,l)*.8);          // warm highlights
  g=mix(vec3(dot(g,vec3(.2126,.7152,.0722))),g,1.20);
  g=pow(sat(g),vec3(1./2.2));g=mix(g,g*g*(3.-2.*g),.38);
  vec2 q=(u-.5)*vec2(mix(1.,uAsp,.4),1.);g*=1.-dot(q,q)*.5;
  g+=(hash12(gl_FragCoord.xy+fract(uTime)*91.)-.5)*.022;
  pl=mix(pl,g,F_GRADE);}
 gl_FragColor=vec4(pl+(ign(gl_FragCoord.xy)-.5)/255.,1.);}`;
