// build_people.py から呼ばれる: 3段階に間引き、量子化して people.bin にまとめる
import fs from 'node:fs';import path from 'node:path';import{pathToFileURL}from'node:url';
const[,,MO,TMP,OUT]=process.argv,{MeshoptSimplifier:S}=await import(pathToFileURL(path.resolve(MO,'meshopt_simplifier.js')));await S.ready;
const meta=JSON.parse(fs.readFileSync(TMP+'/meta.json')),TG=[48000,15000,2700],head={},parts=[];let off=0;
const put=a=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),o=off;parts.push(b);off+=b.length;const p=(4-off%4)%4;if(p){parts.push(Buffer.alloc(p));off+=p}return o};
for(const[n,m]of Object.entries(meta)){const b=fs.readFileSync(`${TMP}/${n}.bin`),ab=b.buffer.slice(b.byteOffset,b.byteOffset+b.length);let o=0;const f=(T,c)=>{const a=new T(ab,o,c);o+=a.byteLength;return a},N=m.nv;
const V=f(Float32Array,N*3),Nn=f(Float32Array,N*3),U=f(Float32Array,N*2),W=f(Float32Array,N*4),I=f(Uint32Array,m.ni),B=f(Uint8Array,N*4),M=f(Uint8Array,N);
const at=new Float32Array(N*5);for(let i=0;i<N;i++){at.set([Nn[i*3],Nn[i*3+1],Nn[i*3+2],U[i*2],U[i*2+1]],i*5)}
// 目鼻が崩れないよう頭は1段目では動かさない
let ey=0,en=0;for(let i=0;i<N;i++)if(M[i]==4){ey+=V[i*3+1];en++}ey/=en;const lods=[];let cur=I;for(let l=0;l<3;l++){const lock=new Uint8Array(N);if(l==0)for(let i=0;i<N;i++)if(M[i]>=4||M[i]==0&&V[i*3+1]>ey-.115&&V[i*3+1]<ey+.05&&V[i*3+2]>.0)lock[i]=1;
const[r]=S.simplifyWithAttributes(I,V,3,at,5,l<2?[.05,.05,.05,.9,.9]:[.02,.02,.02,.2,.2],lock,Math.min(I.length,TG[l]),l<2?.02:.08,l?['Permissive']:[]);let q=r;if(l&&q.length>TG[l]*1.5){[q]=S.simplifySloppy(I,V,3,null,TG[l],.2)}lods.push(q)}
const map=new Int32Array(N).fill(-1);let k=0;for(const q of lods)for(let i=0;i<q.length;i++)if(map[q[i]]<0)map[q[i]]=k++;
const P=new Int16Array(k*4),Q=new Int8Array(k*4),T=new Uint16Array(k*2),w=new Uint8Array(k*4),bb=new Uint8Array(k*4);
for(let i=0;i<N;i++){const j=map[i];if(j<0)continue;for(let c=0;c<3;c++){P[j*4+c]=Math.round(V[i*3+c]*12000);Q[j*4+c]=Math.round(Nn[i*3+c]*127)}P[j*4+3]=M[i];T[j*2]=Math.round(Math.min(1,Math.max(0,U[i*2]))*65535);T[j*2+1]=Math.round(Math.min(1,Math.max(0,U[i*2+1]))*65535);let s=0;for(let c=1;c<4;c++){w[j*4+c]=Math.round(W[i*4+c]*255);s+=w[j*4+c]}w[j*4]=255-s;for(let c=0;c<4;c++)bb[j*4+c]=B[i*4+c]}
head[n]={n:k,sex:m.sex,j:m.j,p:put(P),q:put(Q),t:put(T),w:put(w),b:put(bb),l:lods.map(q=>[put(Uint16Array.from(q,i=>map[i])),q.length])};if(k>65535)throw n;console.log(n,k,lods.map(q=>q.length/3).join('/'))}
let h=Buffer.from(JSON.stringify(head));h=Buffer.concat([h,Buffer.alloc((4-h.length%4)%4,32)]);const L=Buffer.alloc(4);L.writeUInt32LE(h.length);fs.writeFileSync(OUT+'/people.bin',Buffer.concat([L,h,...parts]));console.log('people.bin',(off/1e6).toFixed(2)+'MB');
