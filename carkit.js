// Shared tools for the photo-modelled cars: loft half a shell, cut openings and panel gaps out of it, then mirror and emit.
export const mix=(a,b,t)=>a+(b-a)*t,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
// smooth curve through control points, one unit of t per point
export const curve=(P,t)=>{const n=P.length-1,i=Math.min(n-1,Math.max(0,Math.floor(t))),f=t-i,a=P[Math.max(0,i-1)],b=P[i],c=P[i+1],d=P[Math.min(n,i+2)];return b.map((_,k)=>b[k]+.5*f*(c[k]-a[k]+f*(2*a[k]-5*b[k]+4*c[k]-d[k]+f*(3*(b[k]-c[k])+d[k]-a[k]))))};
export const table=(T,x)=>{if(x>=T[0][0])return T[0][1];for(let i=1;i<T.length;i++)if(x>=T[i][0]){const f=(x-T[i][0])/(T[i-1][0]-T[i][0]),s=f*f*(3-2*f);return mix(T[i][1],T[i-1][1],mix(f,s,.5))}return T.at(-1)[1]};
export function carkit(T,GB,mat,M){const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],norm=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
 // grid of points -> triangles; a vertex is [x,y,z, nx,ny,nz, a,b], a and b being the patch's own coordinates
 const grid=(rows,cols,f,out)=>{const V=[];for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++)V.push(f(i/rows,j/cols,i,j));const t=[];for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){const a=i*(cols+1)+j,b=a+1,c=a+cols+1,d=c+1;for(const q of[[a,c,b],[b,c,d]]){let[p,r,s]=q.map(k=>V[k]);const n=cross(sub(r,p),sub(s,p));if(Math.hypot(...n)<1e-9)continue;const m=[0,1,2].map(k=>(p[k]+r[k]+s[k])/3);if(dot(n,out(m))<0)[r,s]=[s,r];t.push([p,r,s])}}return t};
 const smooth=(list,deg=34)=>{const H=new Map,cs=Math.cos(deg/57.3),key=p=>Math.round(p[0]*2e3)+','+Math.round(p[1]*2e3)+','+Math.round(p[2]*2e3),F=list.map(t=>{const n=cross(sub(t[1],t[0]),sub(t[2],t[0]));return{n,u:norm(n)}});
  list.forEach((t,i)=>t.forEach(p=>{const k=key(p);H.has(k)?H.get(k).push(i):H.set(k,[i])}));return list.map((t,i)=>t.map(p=>{let s=[0,0,0];for(const j of H.get(key(p)))if(dot(F[j].u,F[i].u)>cs)s=s.map((v,k)=>v+F[j].n[k]);if(Math.abs(p[0])<1e-4)s[0]=0;s=norm(s);return[p[0],p[1],p[2],...s,p[3],p[4]]}))};
 // ---- cutting
 const lerp=(p,q,t)=>p.map((v,k)=>v+(q[k]-v)*t),parts={};for(const k in M)parts[k]=[];
 const ccw=P=>{let a=0;P.forEach((p,i)=>{const q=P[(i+1)%P.length];a+=p[0]*q[1]-q[0]*p[1]});return a<0?[...P].reverse():P};
 const cut=(list,P,pr,cond)=>{P=ccw(P);const lo=[1e9,1e9],hi=[-1e9,-1e9];for(const p of P)for(const k of[0,1])lo[k]=Math.min(lo[k],p[k]),hi[k]=Math.max(hi[k],p[k]);const keep=[],ins=[];
  for(const t of list){if(cond&&!cond(t)){keep.push(t);continue}const q=t.map(pr);if([0,1].some(k=>q.every(a=>a[k]<=lo[k])||q.every(a=>a[k]>=hi[k]))){keep.push(t);continue}
   let poly=t,out=[];for(let i=0;i<P.length&&poly.length;i++){const a=P[i],b=P[(i+1)%P.length],D=poly.map(v=>{const c=pr(v);return(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}),I=[],O=[];
    poly.forEach((v,k)=>{const m=(k+1)%poly.length,d=D[k],e=D[m];(d>=0?I:O).push(v);if(d>=0!==e>=0){const x=lerp(v,poly[m],d/(d-e));I.push(x);O.push(x)}});if(O.length>2)out.push(O);poly=I.length>2?I:[]}
   if(!poly.length){keep.push(t);continue}const fan=(p,to)=>{for(let k=1;k<p.length-1;k++){const n=[p[0],p[k],p[k+1]];n.top=t.top;to.push(n)}};fan(poly,ins);for(const o of out)fan(o,keep)}
  list.length=0;for(const t of keep)list.push(t);return ins};
 const find=(list,pr,c)=>{for(const t of list){const[a,b,d]=t.map(pr),D=(b[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(b[1]-a[1]);if(Math.abs(D)<1e-12)continue;const u=((c[0]-a[0])*(d[1]-a[1])-(d[0]-a[0])*(c[1]-a[1]))/D,v=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/D;if(u>=-1e-3&&v>=-1e-3&&u+v<=1.002)return t[0].map((x,k)=>x+(t[1][k]-x)*u+(t[2][k]-x)*v)}return null};
 const put=(k,l)=>{for(const t of l)parts[k].push(t)},quad=(k,a,b,c,d,n)=>{for(const t of[[a,b,c],[a,c,d]]){let q=t.map(p=>p.slice(0,3));const m=norm(cross(sub(q[1],q[0]),sub(q[2],q[0])));if(dot(m,n)<0)q=[q[0],q[2],q[1]];parts[k].push(q.map(p=>[...p,...(dot(m,n)<0?m.map(v=>-v):m),0,0]))}};
 const line=(list,k,P,w,pr,cond)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=[-(b[1]-a[1])/l*w/2,(b[0]-a[0])/l*w/2];put(k,cut(list,[[a[0]+n[0],a[1]+n[1]],[b[0]+n[0],b[1]+n[1]],[b[0]-n[0],b[1]-n[1]],[a[0]-n[0],a[1]-n[1]]],pr,cond))}};
 // an opening: the piece inside moves by v, walls join it to the edge
 const recess=(list,P,pr,cond,v,k,wall,open)=>{const src=cond?list.filter(cond):[...list],E=[];P.forEach((a,i)=>{if(open&&open(i))return;const b=P[(i+1)%P.length],r=[];for(let m=0;m<=6;m++){const u=mix(a[0],b[0],m/6);r.push(find(src,pr,[cond&&!cond.whole?Math.max(1e-4,u):u,mix(a[1],b[1],m/6)]))};E.push(r)});const ins=cut(list,P,pr,cond);
  const c=[0,0,0];let n=0;for(const r of E)for(const p of r)if(p){c[0]+=p[0];c[1]+=p[1];c[2]+=p[2];n++}for(let i=0;i<3;i++)c[i]/=n||1;for(const r of E)for(let m=0;m<6;m++){const a=r[m],b=r[m+1];if(a&&b){const mv=p=>[p[0]+v[0],p[1]+v[1],p[2]+v[2]];quad(wall,a,b,mv(b),mv(a),[c[0]-a[0],c[1]-a[1],c[2]-a[2]])}}
  const moved=ins.map(t=>t.map(p=>[p[0]+v[0],p[1]+v[1],p[2]+v[2],...p.slice(3)]));if(k)put(k,moved);return moved};
 const ring=(x,y,r,n=16,ry=r)=>Array.from({length:n},(_,i)=>[x+Math.cos(i/n*6.2832)*r,y+Math.sin(i/n*6.2832)*ry]);
 const mirror=()=>{for(const k in parts)parts[k]=parts[k].concat(parts[k].map(t=>{const m=[t[0],t[2],t[1]].map(p=>[-p[0],p[1],p[2],-p[3],p[4],p[5],-p[6],p[7]]);m.top=t.top;return m}));};
 const g=new GB,emit=(k,l)=>{const[c,ro,me,em,ty]=M[k];for(const t of l){const n=cross(sub(t[1],t[0]),sub(t[2],t[0])),a=[3,4,5].map(i=>t[0][i]+t[1][i]+t[2][i]),o=dot(n,a)<0?[t[0],t[2],t[1]]:t;for(const p of o){const w=M[k][5]?M[k][5](p,t):[0,0];g.i.push(g.p.length/3);g.p.push(p[0],p[1],p[2]);g.n.push(p[3],p[4],p[5]);g.u.push(w[0],w[1]);g.c.push(...c);g.m.push(ro,me,em,ty)}}};
 const add=(geo,m,k,uv)=>{const[c,ro,me,em,ty]=M[k];return g.add(geo,m,c,ro,me,em,ty,uv)},B=(x,y,z,w,h,d,k,rx=0,ry=0,rz=0)=>add(new T.BoxGeometry(1,1,1),mat(x,y,z,rx,ry,rz,w,h,d),k);
 // rounded block
 const pill=(x,y,z,w,h,d,k,e=.45,rx=0,ry=0)=>{const s=new T.SphereGeometry(1,18,12),p=s.attributes.position,f=v=>Math.sign(v)*Math.abs(v)**e;for(let i=0;i<p.count;i++)p.setXYZ(i,f(p.getX(i)),f(p.getY(i)),f(p.getZ(i)));s.computeVertexNormals();add(s,mat(x,y,z,rx,ry,0,w/2,h/2,d/2),k)};
 // loft of closed sections
 const loft=(secs,n,k,caps=1)=>{const V=secs.map(f=>Array.from({length:n},(_,i)=>f(i/n*6.2832))),mid=V.map(r=>r.reduce((a,p)=>a.map((v,q)=>v+p[q]/n),[0,0,0])),t=[];for(let i=0;i<V.length-1;i++)for(let j=0;j<n;j++){const a=V[i][j],b=V[i][(j+1)%n],c=V[i+1][j],d=V[i+1][(j+1)%n];for(let q of[[a,b,c],[b,d,c]]){const m=norm(cross(sub(q[1],q[0]),sub(q[2],q[0])));if(dot(m,sub(q[0],mid[i]))<0)q=[q[0],q[2],q[1]];t.push(q.map(p=>[...p,0,0]))}}
  if(caps)for(const[e,o]of[[0,1],[V.length-1,V.length-2]])for(let j=0;j<n;j++){let q=[mid[e],V[e][j],V[e][(j+1)%n]];if(dot(cross(sub(q[1],q[0]),sub(q[2],q[0])),sub(mid[e],mid[o]))<0)q=[q[0],q[2],q[1]];t.push(q.map(p=>[...p,0,0]))}emit(k,smooth(t,50))};
 const foil=(c,h,p)=>a=>{const x=Math.cos(a),y=Math.sin(a);return p(x*c/2,Math.sign(y)*Math.abs(y)**.8*h/2*(1+.35*x))};
 return{sub,cross,dot,norm,grid,smooth,cut,find,put,quad,line,recess,ring,mirror,parts,g,emit,add,B,pill,loft,foil,lerp}}
