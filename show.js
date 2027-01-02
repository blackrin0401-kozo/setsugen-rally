// The showroom behind the car choice: one finely modelled car under studio light, a wet floor and embers in the air.
// The paint mirrors one small picture of the surroundings, painted once at the start and used for every car. Nothing is mirrored live.
// It draws nothing of the course, so it costs less than the road even at a much higher sharpness.
import {LIVERY,DETAIL} from './shaders.js';
export const HEX=`vec2 hexd(vec2 p){const vec2 s=vec2(1.,1.7320508);vec4 h=floor(vec4(p,p-vec2(.5,1.))/s.xyxy)+.5;vec4 q=vec4(p-h.xy*s,p-(h.zw+.5)*s);vec2 a=dot(q.xy,q.xy)<dot(q.zw,q.zw)?q.xy:q.zw;a=abs(a);return vec2(.5-max(dot(a,s*.5),a.x),0.);}`;
const FIRE=`uniform sampler2D uNz;
vec3 glow(vec3 d,float fine){float az=abs(atan(d.x,d.z))/6.28318,y=d.y;
 vec2 p=vec2(az*3.,y*.85);vec2 w=texture2D(uNz,p*.31+.13).rg-.5,w2=texture2D(uNz,p*.83+w*.5).gr-.5;vec2 q=p+w*.95+w2*.34*fine;
 float f=texture2D(uNz,q*vec2(.55,1.3)).r*.62+texture2D(uNz,q*vec2(1.5,3.4)+.37).g*.38;float v=smoothstep(.44,.74,f);
 float up=smoothstep(-.02,.16,y)*smoothstep(1.05,.35,y);float side=.35+.65*smoothstep(-.3,.8,dot(normalize(d.xz+1e-4),vec2(-.55,-.83)));
 vec3 c=mix(vec3(.10,.012,.006),vec3(1.5,.30,.045),v)+vec3(2.6,1.35,.34)*pow(v,4.)*fine;return c*up*side;}`;
const ENV=FIRE+`varying vec3 vP;
float bx(vec2 p,vec2 h,float e){vec2 q=abs(p)-h;return smoothstep(e,-e,max(q.x,q.y));}
void main(){vec3 d=normalize(vP);vec3 c=mix(vec3(.030,.036,.055),vec3(.012,.014,.024),clamp(d.y*1.6,0.,1.))+glow(d,1.)*1.25;
 if(d.y<0.)c=mix(vec3(.030,.022,.020),vec3(.012,.011,.012),clamp(-d.y*3.,0.,1.))+vec3(.30,.085,.03)*exp(d.y*9.)*.7;
 // lights: a long box overhead, two tubes beside the car, a cool wall in front
 if(d.y>.02){vec2 p=d.xz/d.y*3.2;c+=vec3(7.5,7.1,6.6)*bx(p-vec2(1.3,.3),vec2(.62,3.3),.05);c+=vec3(3.4,3.5,3.9)*bx(p-vec2(-1.9,0.),vec2(.24,3.6),.04);}
 if(d.x>.05){vec2 p=d.zy/d.x*4.;c+=vec3(4.4,4.5,4.8)*bx(p-vec2(1.,1.55),vec2(4.6,.10),.03);}
 if(d.x<-.05){vec2 p=d.zy/-d.x*4.;c+=vec3(5.6,2.2,.55)*bx(p-vec2(0.,1.3),vec2(4.,.13),.05);}
 if(d.z>.05){vec2 p=d.xy/d.z*6.;c+=vec3(2.3,2.7,3.4)*bx(p-vec2(1.2,2.3),vec2(3.0,.55),.12);}
 gl_FragColor=vec4(c,1.);}`;
const COM=`uniform samplerCube uE;uniform float uT,uSat;varying vec3 vP,vN,vO;
float sat(float x){return clamp(x,0.,1.);}vec3 env(vec3 d,float ro){return textureLod(uE,d,ro*5.5).rgb;}
vec3 irr(vec3 n){return textureLod(uE,n,4.5).rgb*.75+textureLod(uE,n,5.5).rgb*.35;}
vec2 envB(float ro,float nv){vec4 r=ro*vec4(-1,-.0275,-.572,.022)+vec4(1,.0425,1.04,-.04);float a=min(r.x*r.x,exp2(-9.28*nv))*r.x+r.y;return vec2(-1.04,1.04)*a+r.zw;}
float ggx(vec3 N,vec3 V,vec3 L,float ro){vec3 H=normalize(V+L);float a=ro*ro,nh=sat(dot(N,H)),d=nh*nh*(a*a-1.)+1.;return a*a/(3.14159*d*d)*.25/max(.06,sat(dot(V,H)))*sat(dot(N,L));}
vec3 pale(vec3 c,float k){return mix(c,vec3(dot(c,vec3(.3,.59,.11))),k*uSat);}
const vec3 L1=vec3(.52,.74,.43),L2=vec3(-.72,.34,-.60);const vec3 C1=vec3(2.5,2.35,2.15),C2=vec3(2.0,.66,.17);
// the floor also hides light from below and throws a little of its own colour back
float occ(vec3 o,vec3 n){return mix(1.,smoothstep(-.05,.72,o.y),.86*sat(.80-n.y*.6));}`;
const CAR_V=`attribute vec3 aC;attribute vec4 aM;varying vec3 vP,vN,vO,vC;varying vec4 vM;varying vec2 vUv;uniform mat4 uBody;void main(){vUv=uv;vC=aC;vM=aM;vec4 o=uBody*vec4(position,1.);vO=o.xyz;vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vN=mat3(modelMatrix)*normal;gl_Position=projectionMatrix*viewMatrix*w;}`;
const CAR_F=COM+HEX+DETAIL+`uniform float uLiv;${LIVERY}varying vec3 vC;varying vec4 vM;varying vec2 vUv;uniform sampler2D uNz,uAtlas,uDec;uniform float uLamp;
void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);bool bk=!gl_FrontFacing;if(bk)N=-N;float ty=floor(vM.w+.5),ro=vM.x,me=vM.y,coat=0.,fl=0.;vec3 alb=vC,emi=vC*vM.z;
  // clear coat on the painted body only; glass, lamps and metal just mirror by their own smoothness
 if(ty==7.)fl=coat=step(.19,ro)*step(me,.19);if(ty==9.||ty==16.)alb=pow(texture2D(uDec,vUv).rgb,vec3(2.2));if(ty==9.)fl=coat=1.;if(ty==1.){alb=livery(vO);ro=.30;fl=coat=1.;}
 if(ty==5.){vec4 t=texture2D(uAtlas,vUv);if(t.a<.4)discard;alb=pow(t.rgb,vec3(2.2));ro=.4;}
 if(ty==4.)emi=vC*.55;if(ty==3.)emi*=uLamp*9.;
 float hole=1.;
 if(ty==12.){float h=hexd(vO.xy*62.).x;float w=fwidth(vO.y)*62.;hole=mix(1.,1.-smoothstep(.10-w,.10+w,h),clamp(1.6-w*3.,.0,1.));alb=mix(vec3(.004),vec3(.05,.052,.056),hole);ro=.32;me=.6*hole;}
 if(ty==19.){float k=twill(vO,ro);alb*=k;coat=step(ro,.45)*.8;ro*=mix(1.2,.85,step(1.,k));}if(ty==18.)alb*=fins(vO);
 if(ty==14.){vec2 p=vUv;float r=length(p),a=atan(p.y,p.x);vec2 g=vec2(fract(a*36./6.28318+floor(r*5.)*.5)-.5,fract(r*5.)-.5);ro=.24+.05*sin(r*420.);alb=vec3(.46,.455,.45);me=.95;N=normalize(N+(vec3(0.,1.,0.)*sin(r*900.)+.0)*.02);alb*=mix(1.,.10,smoothstep(.2,.14,length(g*vec2(r*1.1,1.))));}
 // satin finish (uSat): white studio light, the orange only along the edges, and no picture in the paint
 if(uSat>.5){if(bk&&(ty==7.||ty==9.||ty==1.)){alb=vec3(.02);ro=.8;me=0.;}float nv=sat(dot(N,V)),ao=occ(vO,N);if(ty==8.)ao*=.12;
  const vec3 K1=vec3(.50,.76,.42),K2=vec3(-.45,.50,.74);vec3 R=reflect(-V,N),f0=mix(vec3(.04),alb,me);vec2 eb=envB(max(ro,.3),nv);
  vec3 c=alb*(1.-me)*(vec3(.30,.303,.31)*(.62+.38*N.y)*ao+vec3(1.02,1.01,.99)*sat(dot(N,K1))*mix(ao,1.,.3)*.58+vec3(.97,.99,1.02)*sat(dot(N,K2)*.85+.15)*.30*mix(ao,1.,.3));
  c+=pale(env(R,max(ro,mix(.30,.62,step(.5,fl)))),.88)*(f0*eb.x+eb.y)*ao*mix(mix(.30,1.,me),.42,fl);c+=(ggx(N,V,K1,max(ro,.36))*vec3(1.25)+ggx(N,V,K2,max(ro,.40))*.5)*(f0+.01)*ao;
  c+=C2*pow(1.-nv,4.)*sat(dot(N,L2)+.25)*.10*ao;if(ty==12.)c*=mix(.1,1.,hole);gl_FragColor=vec4(min(c+emi,vec3(24.)),1.);return;}
 if(fl>.5)alb*=.80;float d1=sat(dot(N,L1)),d2=sat(dot(N,L2)),nv=sat(dot(N,V)),ao=occ(vO,N);
 if(ty==8.)ao*=.12;if(bk&&(ty==7.||ty==9.||ty==1.)){alb=vec3(.02);coat=0.;ro=.8;}
 // paint: a colour layer with fine flakes under a hard clear coat
 vec3 Nf=N;if(fl>.5){vec4 k=texture2D(uNz,vO.xz*9.+vO.y*7.),j=texture2D(uNz,vO.zy*31.);Nf=normalize(N+(vec3(k.a,j.a,k.g)-.5)*.10);}
 vec3 f0=mix(vec3(.04),alb,me),c=alb*(1.-me)*(irr(N)*ao*.66+(C1*d1*.46+C2*d2*.9)*mix(ao,1.,.25));
 vec3 R=reflect(-V,Nf);vec2 eb=envB(ro,nv);c+=env(R,ro)*(f0*eb.x+eb.y)*ao;
 c+=(f0+.02)*(ggx(N,V,L1,max(ro,.12))*C1+ggx(N,V,L2,max(ro,.12))*C2)*ao;
 if(fl>.5){vec3 t=alb/max(.05,max(alb.r,max(alb.g,alb.b)));c+=env(R,.42)*t*.10*ao;c*=mix(.62,1.05,nv);}
 if(coat>.5){float f=.045+.955*pow(1.-nv,5.);vec3 Rc=reflect(-V,N);vec3 e=textureLod(uE,Rc,0.).rgb;
  // what lies near the floor mirrors the floor
  e=mix(e,e*.35,sat(.35-Rc.y)*smoothstep(.9,.2,vO.y));c=c*(1.-f)+e*f*mix(1.,ao,.7)*1.35;c+=min(ggx(N,V,L1,.10)*C1+ggx(N,V,L2,.10)*C2,vec3(20.))*.05;}
 if(ty==12.)c*=mix(.1,1.,hole);
 gl_FragColor=vec4(min(c+emi,vec3(24.)),1.);}`;
// glass and lamp covers: a tint that darkens what is behind, and the mirror image on top
const GLASS_F=COM+`varying vec3 vC;varying vec4 vM;varying vec2 vUv;uniform sampler2D uDec;void main(){vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(!gl_FrontFacing)N=-N;float nv=sat(dot(N,V)),f=.05+.95*pow(1.-nv,5.);vec3 R=reflect(-V,N);float cv=step(vM.w,15.5)*step(14.5,vM.w);
 if(uSat>.5&&cv<.5){vec3 c=min(pale(textureLod(uE,R,4.6).rgb,.95),vec3(.6))*(.02+.25*pow(1.-nv,5.))*.5;float a=.50;vec3 t=vec3(.004,.0045,.005);if(vM.w>16.5){vec3 k=texture2D(uDec,vUv).rgb;float m=smoothstep(.52,.66,max(k.r,max(k.g,k.b)));t=mix(t,pow(k,vec3(2.2))*.7,m);a=mix(a,1.,m);}gl_FragColor=vec4(c+t,a);return;}
 vec3 c=textureLod(uE,R,0.).rgb*f*mix(1.5,1.1,cv)+min(ggx(N,V,L1,.08)*C1+ggx(N,V,L2,.08)*C2,vec3(16.))*.05;float a=mix(.46,.06,cv);vec3 t=vC*a*.3;if(vM.w>16.5){vec3 k=texture2D(uDec,vUv).rgb;float m=smoothstep(.52,.66,max(k.r,max(k.g,k.b)));t=mix(t,pow(k,vec3(2.2))*.55,m);a=mix(a,1.,m);}gl_FragColor=vec4(c+t,min(1.,a+f));}`;
const FLOOR_F=COM+`uniform sampler2D uNz;uniform float uLamp;uniform vec3 uTint;
void main(){vec3 V=normalize(cameraPosition-vP);vec2 p=vP.xz;float r=length(p);vec4 a=texture2D(uNz,p*.11),b=texture2D(uNz,p*.9),g=texture2D(uNz,p*4.1);
 float wet=smoothstep(.36,.66,a.r*.7+b.g*.3);float f=.05+.95*pow(1.-sat(V.y),5.);
 vec2 q=max(abs(p)-vec2(.66,1.95),0.);float sh=1.-.93*exp(-dot(q,q)*5.5);
 vec3 c=vec3(.0075,.0068,.007)*(.4+1.2*g.a)*(irr(vec3(0,1,0))*3.+C1*.8+C2*.25)*sh;
 // wet patches: the fixed picture again, and a soft stain of the car's colour on the side towards the viewer
 vec3 R=reflect(-V,normalize(vec3((b.r-.5)*.05,1.,(g.r-.5)*.05)));c+=min(textureLod(uE,R,mix(4.4,3.4,wet)).rgb,vec3(1.2))*mix(.16,.40,wet)*(.012+f*.8)*mix(.15,1.,sh);
 vec2 k=p-normalize(V.xz+1e-4)*.55+(vec2(b.r,g.g)-.5)*.5;k=max(abs(k)-vec2(.62,1.75),0.);c+=uTint*exp(-dot(k,k)*3.2)*mix(.10,.42,wet)*(.5+.5*sh)*(.32+f*2.);
 // the lamps light the floor in front
 for(int i=0;i<2;i++){vec2 o=p-vec2(i==0?.64:-.64,2.15);float z=o.y;c+=vec3(1.,.96,.88)*uLamp*.24*smoothstep(0.,.9,z)*exp(-z*.55)*smoothstep(.55,.05,abs(o.x)/(z+.25))*(.35+.9*g.g);}
 float z=smoothstep(3.2,9.5,r);gl_FragColor=vec4(c,1.-z);}`;
// what stands behind: the glow, drawn out sideways as if it rushed past
const BACK_F=FIRE+`uniform samplerCube uE;varying vec3 vP;uniform float uT;void main(){vec3 d=normalize(vP-cameraPosition);float az=abs(atan(d.x,d.z))*(d.x<0.?1.:-1.)+(d.x<0.?0.:6.28318),s=texture2D(uNz,vec2(az*.10+uT*.006,d.y*2.7)).r*.55+texture2D(uNz,vec2(az*.19-uT*.004,d.y*7.3+.4)).g*.45;
 float h=smoothstep(.52,.80,s);vec3 c=vec3(.014,.015,.021)+glow(d,0.)*.13;float lo=exp(-abs(d.y-.04)*9.);c+=mix(vec3(1.1,.30,.07),vec3(1.5,1.05,.7),smoothstep(.55,.9,s))*h*lo*.55;c+=vec3(.34,.09,.03)*exp(-abs(d.y+.01)*14.)*.55;
 c=mix(c,vec3(.020,.015,.015),smoothstep(.0,-.10,d.y));gl_FragColor=vec4(c,1.);}`;
const EMB_V=`attribute vec4 iE;varying float vA;varying vec2 vQ;uniform float uT,uAsp;void main(){vQ=position.xy;float t=fract(iE.w+uT*(.05+.07*iE.x));vec3 p=vec3((iE.x-.5)*8.+sin(uT*.7+iE.y*40.)*.25+t*1.6,t*2.9,(iE.y-.5)*8.+cos(uT*.6+iE.x*40.)*.25);
 vec4 c=projectionMatrix*viewMatrix*vec4(p,1.);vec3 v=vec3(1.6+.3*sin(uT+iE.z*20.),2.3,.2);vec4 e=projectionMatrix*viewMatrix*vec4(p+v*.028,1.);vec2 dr=(e.xy/e.w-c.xy/c.w)*vec2(uAsp,1.);float l=length(dr);dr=l>1e-5?dr/l:vec2(0.,1.);float r=max(.0045*(.5+iE.z)*projectionMatrix[1][1]/max(c.w,.3),.0012);
 vA=smoothstep(0.,.1,t)*smoothstep(1.,.55,t)*smoothstep(1.3,2.4,c.w);c.xy+=(vec2(-dr.y,dr.x)*position.x*r+dr*(position.y*r+step(0.,position.y)*l*.5*iE.z))/vec2(uAsp,1.)*c.w;gl_Position=c;}`;
const EMB_F=`varying float vA;varying vec2 vQ;void main(){float a=smoothstep(1.,.1,length(vQ))*vA;gl_FragColor=vec4(vec3(7.,2.3,.5)*a,a*.5);}`;
const FLARE_V=`uniform float uAsp,uLamp;attribute vec4 iE;varying vec2 vQ;varying float vA;void main(){vQ=position.xy;vec4 w=modelMatrix*vec4(iE.xyz,1.);vec3 n=normalize(mat3(modelMatrix)*vec3(sign(iE.x)*.28,0.,1.)),V=normalize(cameraPosition-w.xyz);float f=clamp(dot(n,V),0.,1.);vA=pow(f,3.)*uLamp*iE.w;vec4 c=projectionMatrix*viewMatrix*(w+vec4(V*.12,0.));c.xy+=position.xy*vec2(1.9,1.)*.36*projectionMatrix[1][1]/vec2(uAsp,1.);gl_Position=c;}`;
const FLARE_F=`varying vec2 vQ;varying float vA;void main(){float r=length(vQ*vec2(1.9,1.));float a=.030/(r*r*9.+.030)*smoothstep(1.,.2,r)*.8+exp(-abs(vQ.y)*46.)*smoothstep(1.,0.,abs(vQ.x))*.30;gl_FragColor=vec4(vec3(.80,.90,1.15)*a*vA*1.5,0.);}`;
const FIN=`varying vec2 vUv;uniform sampler2D tC,tB1,tB2;uniform float uT,uAsp,uBl;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
float h12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec3 c=texture2D(tC,vUv).rgb+(texture2D(tB1,vUv).rgb*.055+texture2D(tB2,vUv).rgb*.065)*uBl;c=aces(c*.92);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(c,c*vec3(.86,.97,1.20),(1.-smoothstep(0.,.35,l))*.6);c=mix(vec3(l),c,1.12);c=pow(c,vec3(1./2.2));c=mix(c,c*c*(3.-2.*c),.22);
 vec2 q=(vUv-.5)*vec2(mix(1.,uAsp,.4),1.);c*=1.-dot(q,q)*.45;c+=(h12(gl_FragCoord.xy+fract(uT)*91.)-.5)*.014;gl_FragColor=vec4(c,1.);}`;
export function makeShow(T,renderer,{nz,atlas,BRIGHT,BLUR,FS_V,DEFS,calm}){
 const HF=T.HalfFloatType,sc=new T.Scene,cam=new T.PerspectiveCamera(30,1,.1,60),U={uNz:{value:nz},uAtlas:{value:atlas},uE:{value:null},uT:{value:0},uTint:{value:new T.Vector3},uDec:{value:null},uBl:{value:1},uAsp:{value:1},uLamp:{value:1},uLiv:{value:0},uSat:{value:0}};
 {const c=new T.WebGLCubeRenderTarget(128,{type:HF,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter}),s=new T.Scene,m=new T.Mesh(new T.SphereGeometry(10,48,24),new T.ShaderMaterial({vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:ENV,uniforms:U,side:T.DoubleSide,depthTest:false}));s.add(m);const a=renderer.autoClear;renderer.autoClear=true;new T.CubeCamera(.1,50,c).update(renderer,s);renderer.autoClear=a;U.uE.value=c.texture;m.geometry.dispose();m.material.dispose()}
 const WV='varying vec3 vP,vN,vO;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=vO=w.xyz;vN=normal;gl_Position=projectionMatrix*viewMatrix*w;}';
 const mk=(v,f,o={},u={})=>new T.ShaderMaterial({vertexShader:v,fragmentShader:f,uniforms:{...U,...u},...o}),ADD={transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,side:T.DoubleSide},A1={...ADD,blendDst:T.OneFactor};
 const car=new T.Group;sc.add(car);let cur=null;
 const back=new T.Mesh(new T.SphereGeometry(40,32,16),mk(WV,BACK_F,{side:T.BackSide,depthWrite:false}));back.renderOrder=-5;const floor=new T.Mesh(new T.CircleGeometry(10,48),mk(WV,FLOOR_F,{transparent:true,depthWrite:false}));floor.rotation.x=-Math.PI/2;floor.renderOrder=-4;sc.add(back,floor);
 const quad=(n,f)=>{const g=new T.InstancedBufferGeometry;g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('iE',new T.InstancedBufferAttribute(Float32Array.from({length:n*4},f),4));g.instanceCount=n;return g};
 let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647,emb=new T.Mesh(quad(110,rnd),mk(EMB_V,EMB_F,A1));emb.renderOrder=6;sc.add(emb);
 let flare=null;for(const m of[back,floor,emb])m.frustumCulled=false;
 const fsS=new T.Scene,fsC=new T.OrthographicCamera(-1,1,1,-1,0,1),fsG=new T.BufferGeometry;fsG.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));const fq=new T.Mesh(fsG);fq.frustumCulled=false;fsS.add(fq);
 const P={...U,tC:{value:null},tB1:{value:null},tB2:{value:null},uPx:{value:new T.Vector2},uD:{value:new T.Vector2}},fm=f=>new T.ShaderMaterial({vertexShader:FS_V,fragmentShader:f,uniforms:P,depthTest:false,depthWrite:false,blending:T.NoBlending}),mBr=fm(DEFS+BRIGHT),mBl=fm(DEFS+BLUR),mF=fm(FIN),pass=(m,t)=>{fq.material=m;renderer.setRenderTarget(t);renderer.render(fsS,fsC)};
 let R=null,W=0,H=0,ox=0,oy=0;const free=()=>{if(R)for(const k in R)R[k].dispose();R=null;W=H=0};
 const size=(w,h)=>{if(R&&W===w&&H===h)return;free();W=w;H=h;const rt=(k,o={})=>new T.WebGLRenderTarget(Math.max(2,Math.ceil(w/k)),Math.max(2,Math.ceil(h/k)),{type:HF,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,...o});R={main:rt(1,{depthBuffer:true,samples:4}),a:rt(4),b:rt(4),c:rt(16),d:rt(16)};U.uAsp.value=w/h;cam.aspect=w/h};
 // glass is taken out of the body so that it can be drawn last, over the seats
 const split=g=>{const M=g.attributes.aM,ix=g.index.array,a=[],b=[];for(let i=0;i<ix.length;i+=3)([13,15,17].includes(M.getW(ix[i]))?b:a).push(ix[i],ix[i+1],ix[i+2]);return[a,b].map(l=>{const o=new T.BufferGeometry;for(const k in g.attributes)o.setAttribute(k,g.attributes[k]);o.setIndex(l);return o})};
 const ready=new Map;
 return{U,cam,car,free,get key(){return cur},get on(){return !!R},
  // q: {body, wheel, lamps}; pos: wheel places [x,y,z,side]
  set(key,q,pos){if(cur===key)return;cur=key;car.clear();U.uDec.value=q.dec||null;U.uTint.value.set(...q.tint);U.uLiv.value=q.liv||0;U.uSat.value=q.satin?1:0;let s=ready.get(q.body);if(!s){for(const o of ready.values())for(const g of o.g)g.dispose();ready.clear();const[a,b]=split(q.body);s={g:[a,b],c:mk(CAR_V,CAR_F,{side:T.DoubleSide},{uBody:{value:new T.Matrix4}}),l:mk(CAR_V,GLASS_F,{...ADD,side:T.DoubleSide},{uBody:{value:new T.Matrix4}})};ready.set(q.body,s)}
   {const G=car,m=new T.Mesh(s.g[0],s.c),l=new T.Mesh(s.g[1],s.l);l.renderOrder=3;G.add(m);G.add(l);for(const[x,y,z,sd]of pos){const B=new T.Matrix4().makeTranslation(x,y,z),w=new T.Mesh(q.wheel,mk(CAR_V,CAR_F,{side:T.DoubleSide},{uBody:{value:B}}));w.position.set(x,y,z);if(sd<0){w.rotation.y=Math.PI;B.makeRotationY(Math.PI).setPosition(x,y,z)}w.name='w';w.frustumCulled=false;G.add(w)}for(const c of G.children)c.frustumCulled=false}
   if(flare){flare.geometry.dispose();flare.material.dispose()}const L=q.lamps||[];flare=new T.Mesh(quad(L.length,(_,i)=>L[i>>2][i&3]),mk(FLARE_V,FLARE_F,{...A1,depthTest:true}));flare.frustumCulled=false;flare.renderOrder=7;car.add(flare)},
  render(w,h,dt){size(w,h);if(!calm)U.uT.value+=dt;cam.updateProjectionMatrix();cam.updateMatrixWorld();const a=renderer.autoClear;renderer.autoClear=false;
   renderer.setClearColor(0,0);emb.visible=!calm;renderer.setRenderTarget(R.main);renderer.clear();renderer.render(sc,cam);
   const q=R.a,z=R.c;if(U.uBl.value>0){const g=(s,d,x,y)=>{P.tC.value=s.texture;P.uD.value.set(x,y);pass(mBl,d)};P.tC.value=R.main.texture;P.uPx.value.set(1/q.width,1/q.height);pass(mBr,q);g(q,R.b,1/q.width,0);g(R.b,q,0,1/q.height);g(q,z,1/q.width,0);g(z,R.d,1/z.width,0);g(R.d,z,0,1/z.height);g(z,R.d,2/z.width,0);g(R.d,z,0,2/z.height)}
   P.tC.value=R.main.texture;P.tB1.value=q.texture;P.tB2.value=z.texture;renderer.setViewport(0,0,w,h);pass(mF,null);renderer.autoClear=a}}}
