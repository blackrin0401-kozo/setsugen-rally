// 実物の建物: 国土交通省 PLATEAU 3D都市モデル(仙台市 2024年度)の立体と写真。tools/build_plateau.py が作る a/real.bin と a/real_*.webp を読む
import {T} from './util.js';
import * as M from './mats.js';
export const ids=new Set;let buf=null,hd=null,tex=[],meshes=[],vis=null;
export async function load(small){const b=await(await fetch('a/real.bin')).arrayBuffer(),n=new DataView(b).getUint32(0,true);hd=JSON.parse(new TextDecoder().decode(new Uint8Array(b,4,n)));buf=b.slice(4+n);for(const i of hd.ids)ids.add(i);
 tex=await Promise.all(Array.from({length:hd.pages},async(_,k)=>{const o={premultiplyAlpha:'none',colorSpaceConversion:'none',...(small?{resizeWidth:2048,resizeHeight:2048,resizeQuality:'high'}:{})},t=new T.Texture(await createImageBitmap(await(await fetch(`a/real_${k}.webp`)).blob(),o));t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true;return t}))}
const lin=v=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4};
// blds: 街の建物, street(b): 道に面した辺 [{x,z,nx,nz}], skip: 手作りの外観がある番号
export function build(blds,street,skip,group){const V=hd.v,I=new Int16Array(buf,0,V*16),Q=new Uint16Array(buf,0,V*16),S8=new Int8Array(buf,0,V*32),U8=new Uint8Array(buf,0,V*32),ix=new Uint32Array(buf,V*32,hd.i),LT=Float32Array.from({length:256},(_,i)=>lin(i));const by=new Map;for(const b of blds)by.set(b.i,b);
 const pos=new Float32Array(V*3),nor=new Float32Array(V*3),col=new Float32Array(V*3),bi=new Float32Array(V*4),bu=new Float32Array(V*2),rk=new Float32Array(V*4),rv=new Uint16Array(V*2),rd=new Float32Array(V*4),gone=new Uint8Array(V);let pb=-1,b=null,st=null;
 for(let v=0;v<V;v++){const o=v*16,c=v*32,id=Q[o+3];if(id!==pb){pb=id;b=by.get(id);st=b&&!skip.has(id)?street(b):null}if(!b||skip.has(id)){gone[v]=1;continue}
  const x=I[o]*.04-160,z=I[o+2]*.04-160,h=(I[o+1]+10000)*.02;pos[v*3]=x;pos[v*3+1]=h<.05?b.y0:b.g+h;pos[v*3+2]=z;const nx=S8[c+16]/127,ny=S8[c+17]/127,nz=S8[c+18]/127,s=S8[c+19];nor[v*3]=nx;nor[v*3+1]=ny;nor[v*3+2]=nz;
  for(let k=0;k<3;k++){col[v*3+k]=LT[U8[c+24+k]];rd[v*4+k]=LT[U8[c+28+k]]}rd[v*4+3]=U8[c+31]/255;bi[v*4]=s;bi[v*4+1]=U8[c+27]/255;bi[v*4+2]=b.h;bi[v*4+3]=s>=0&&st.some(e=>e.nx*nx+e.nz*nz>.9&&Math.abs((x-e.x)*e.nx+(z-e.z)*e.nz)<1.1)?b.sv||1:0;
  bu[v*2]=Q[o+6]*.02;bu[v*2+1]=Q[o+7]*.02;rk[v*4]=U8[c+20]/25;rk[v*4+1]=U8[c+21]/255;rk[v*4+2]=U8[c+22]/25;rk[v*4+3]=U8[c+23]/255;rv[v*2]=Q[o+4];rv[v*2+1]=Q[o+5]}
 const A=(a,n,norm)=>new T.BufferAttribute(a,n,norm),at={position:A(pos,3),normal:A(nor,3),color:A(col,3),bi:A(bi,4),bu:A(bu,2),rk:A(rk,4),rv:A(rv,2,true),rd:A(rd,4)},mats=tex.map(t=>M.real(t));
 for(const[p,s,n]of hd.g){const k=[];for(let i=s;i<s+n;i+=3)if(!gone[ix[i]])k.push(ix[i],ix[i+1],ix[i+2]);if(!k.length)continue;const g=new T.BufferGeometry;for(const a in at)g.setAttribute(a,at[a]);g.setIndex(new T.BufferAttribute(new Uint32Array(k),1));const B=new T.Box3,q=new T.Vector3;for(const v of k)B.expandByPoint(q.fromArray(pos,v*3));g.boundingBox=B;g.boundingSphere=B.getBoundingSphere(new T.Sphere);const m=new T.Mesh(g,mats[p]);m.castShadow=m.receiveShadow=true;group.add(m);meshes.push(m)}buf=null}
