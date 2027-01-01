// 共通の道具
import * as T from './three.module.min.js';
export {T};
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0],chance=p=>Math.random()<p;
export const wrap=a=>{a%=Math.PI*2;return a>Math.PI?a-Math.PI*2:a<-Math.PI?a+Math.PI*2:a},damp=(a,b,k,dt)=>mix(a,b,1-Math.exp(-k*dt)),dampA=(a,b,k,dt)=>a+wrap(b-a)*(1-Math.exp(-k*dt));
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),d2=(x,z,u,v)=>{x-=u;z-=v;return Math.sqrt(x*x+z*z)};
export const $=id=>document.getElementById(id);
export const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
// 画面側へ渡し終えた絵と形は、こちらの控えを捨てる (同じ物を2重に持たない)
const freeA=function(){if(!self.__keep)this.array=null};
export const once=t=>{t.onUpdate=()=>{t.onUpdate=null;const i=t.image;if(i.close)i.close();else if(i.getContext)i.width=i.height=1;else if(i.data)i.data=null};return t};
// tools/pack_bin.py で縮めたファイルを読む
export async function bin(f){const z=await(await fetch(f)).arrayBuffer();const b=new Uint8Array(new Uint8Array(z,0,2).join()==='31,139'?await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer():z);if(b[0]!==80||b[1]!==75||b[2]!==48||b[3]!==49)return b.buffer;
 const D=new DataView(b.buffer),n=D.getUint32(4,true);let p=8+n*12,o=0,L=0;const S=[];for(let i=0;i<n;i++){const q=[0,4,8].map(k=>D.getUint32(8+i*12+k,true));S.push(q);L+=q[0]*q[1]*q[2]}const r=new Uint8Array(L);
 S.forEach(([w,c,m],i)=>{if(!i){r.set(b.subarray(p,p+m),0);p+=m;o+=m;return}const s=w*c;for(let k=0;k<c;k++){let a=0,q=o+k*w;if(w===1)for(let j=0;j<m;j++,q+=s)r[q]=a=a+b[p+j]&255;else if(w===2)for(let j=0;j<m;j++,q+=s){a=a+(b[p+j]|b[p+m+j]<<8)&65535;r[q]=a;r[q+1]=a>>8}else for(let j=0;j<m;j++,q+=s){a=a+(b[p+j]|b[p+m+j]<<8|b[p+2*m+j]<<16|b[p+3*m+j]<<24)|0;r[q]=a;r[q+1]=a>>8;r[q+2]=a>>16;r[q+3]=a>>24}p+=m*w}o+=m*s});return r.buffer}
// 三角形をためて BufferGeometry にする。x: 追加の属性 {名前:要素数}
export class Geo{
 constructor(x={}){this.p=[];this.n=[];this.c=[];this.x=x;this.e={};for(const k in x)this.e[k]=[];this.i=[]}
 get count(){return this.p.length/3}
 v(x,y,z,nx,ny,nz,c,ex){const i=this.p.length/3;this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(c[0],c[1],c[2]);for(const k in this.x){const a=ex&&ex[k];if(a===undefined)for(let j=0;j<this.x[k];j++)this.e[k].push(0);else if(typeof a==='number')this.e[k].push(a);else this.e[k].push(...a)}return i}
 t(a,b,c){this.i.push(a,b,c)}
 q(a,b,c,d){this.i.push(a,b,c,a,c,d)}
 // 4点の板 (反時計回りが表)
 quad(A,B,C,D,c,ex){const u=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],v=[D[0]-A[0],D[1]-A[1],D[2]-A[2]];let n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];const l=Math.hypot(...n)||1;n=n.map(k=>k/l);const E=Array.isArray(ex)?ex:[ex,ex,ex,ex];
  const a=this.v(...A,...n,c,E[0]),b=this.v(...B,...n,c,E[1]),d=this.v(...C,...n,c,E[2]),e=this.v(...D,...n,c,E[3]);this.q(a,b,d,e)}
 box(x,y,z,w,h,d,c,ex,ry=0,skip=''){const C=Math.cos(ry),S=Math.sin(ry),P=(a,b,e)=>[x+a*C+e*S,y+b,z-a*S+e*C];w/=2;h/=2;d/=2;const q=(k,...v)=>{if(!skip.includes(k))this.quad(...v,c,ex)};
  q('f',P(-w,-h,d),P(w,-h,d),P(w,h,d),P(-w,h,d));q('b',P(w,-h,-d),P(-w,-h,-d),P(-w,h,-d),P(w,h,-d));q('r',P(w,-h,d),P(w,-h,-d),P(w,h,-d),P(w,h,d));q('l',P(-w,-h,-d),P(-w,-h,d),P(-w,h,d),P(-w,h,-d));q('t',P(-w,h,d),P(w,h,d),P(w,h,-d),P(-w,h,-d));q('u',P(-w,-h,-d),P(w,-h,-d),P(w,-h,d),P(-w,-h,d))}
 // 2点を結ぶ棒
 rod(A,B,r0,r1,n,c,ex,cap){const d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],l=Math.hypot(...d)||1,u=d.map(k=>k/l),s=Math.abs(u[1])>.9?[1,0,0]:[0,1,0];let a=[u[1]*s[2]-u[2]*s[1],u[2]*s[0]-u[0]*s[2],u[0]*s[1]-u[1]*s[0]];const m=Math.hypot(...a);a=a.map(k=>k/m);const b=[u[1]*a[2]-u[2]*a[1],u[2]*a[0]-u[0]*a[2],u[0]*a[1]-u[1]*a[0]];let f;
  for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,C=Math.cos(t),S=Math.sin(t),N=[a[0]*C+b[0]*S,a[1]*C+b[1]*S,a[2]*C+b[2]*S],p=this.v(A[0]+N[0]*r0,A[1]+N[1]*r0,A[2]+N[2]*r0,...N,c,ex);this.v(B[0]+N[0]*r1,B[1]+N[1]*r1,B[2]+N[2]*r1,...N,c,ex);if(i)this.q(p-2,p,p+1,p-1)}
  if(cap){f=this.v(...B,...u,c,ex);for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,C=Math.cos(t),S=Math.sin(t),N=[a[0]*C+b[0]*S,a[1]*C+b[1]*S,a[2]*C+b[2]*S],p=this.v(B[0]+N[0]*r1,B[1]+N[1]*r1,B[2]+N[2]*r1,...u,c,ex);if(i)this.t(f,p-1,p)}}}
 // つぶした球
 ball(x,y,z,rx,ry,rz,c,ex,U=10,V=7,v0=0,v1=1){const s=this.count;for(let j=0;j<=V;j++){const f=mix(v0,v1,j/V)*Math.PI,sy=Math.cos(f),r=Math.sin(f);for(let i=0;i<=U;i++){const t=i/U*Math.PI*2,a=Math.sin(t)*r,b=Math.cos(t)*r;let n=[a/rx,sy/ry,b/rz];const l=Math.hypot(...n)||1;this.v(x+a*rx,y+sy*ry,z+b*rz,n[0]/l,n[1]/l,n[2]/l,c,ex)}}
  for(let j=0;j<V;j++)for(let i=0;i<U;i++){const a=s+j*(U+1)+i,b=a+U+1;this.q(a,b,b+1,a+1)}}
 // 断面を積み重ねた筒。rows: [y, rx, rz, x0, z0]
 lathe(rows,c,ex,U=12,cols){const s=this.count,R=rows.length;rows.forEach((r,j)=>{const a=rows[Math.max(0,j-1)],b=rows[Math.min(R-1,j+1)],dy=b[0]-a[0],dr=(b[1]+b[2]-a[1]-a[2])/2;for(let i=0;i<=U;i++){const t=i/U*Math.PI*2,S=Math.sin(t),C=Math.cos(t);let n=[S/(r[1]+.01)*dy,-dr/((r[1]+r[2])/2+.01),C/(r[2]+.01)*dy];const l=Math.hypot(...n)||1;this.v((r[3]||0)+S*r[1],r[0],(r[4]||0)+C*r[2],n[0]/l,n[1]/l,n[2]/l,cols?cols[j]:c,ex)}});
  for(let j=0;j<R-1;j++)for(let i=0;i<U;i++){const a=s+j*(U+1)+i,b=a+U+1;this.q(a,a+1,b+1,b)}}
 add(g,m){const s=this.count,v=new T.Vector3,nm=new T.Matrix3().getNormalMatrix(m);for(let i=0;i<g.count;i++){v.set(g.p[i*3],g.p[i*3+1],g.p[i*3+2]).applyMatrix4(m);this.p.push(v.x,v.y,v.z);v.set(g.n[i*3],g.n[i*3+1],g.n[i*3+2]).applyMatrix3(nm).normalize();this.n.push(v.x,v.y,v.z)}for(const k of g.c)this.c.push(k);for(const k in this.x)for(const e of g.e[k])this.e[k].push(e);for(const k of g.i)this.i.push(k+s)}
 make(){const g=new T.BufferGeometry,A=(k,a,n,norm)=>{const q=new T.BufferAttribute(a,n,norm);q.onUpload(freeA);k?g.setAttribute(k,q):g.setIndex(q)},L=this.n.length,N=new Int8Array(L),C=new Uint8Array(L),n=this.n,c=this.c;for(let i=0;i<L;i++){N[i]=Math.round(clamp(n[i],-1,1)*127);C[i]=Math.round(clamp(c[i])*255)}A('position',new Float32Array(this.p),3);A('normal',N,3,true);A('color',C,3,true);for(const k in this.x)A(k,new Float32Array(this.e[k]),this.x[k]);A(0,this.count>65535?new Uint32Array(this.i):new Uint16Array(this.i),1);g.computeBoundingSphere();return g}
}
export const hex=(h,k=1)=>[(h>>16&255)/255*k,(h>>8&255)/255*k,(h&255)/255*k].map(v=>v<.04045?v/12.92:((v+.055)/1.055)**2.4);   // sRGB -> リニア
