// 看板や表示をまとめて1枚の絵にする。add() で場所を取り、板は Geo にためて一度に描く
import {T,Geo,once} from './util.js';
import * as M from './mats.js';
export const ZEN='"Zen Kaku Gothic New","Noto Sans JP",sans-serif',DELA='"Dela Gothic One","Zen Kaku Gothic New",sans-serif',YUJI='"Yuji Boku","Zen Kaku Gothic New",serif';
export class Atlas{
 constructor(w=4096,h=4096){this.w=w;this.h=h;this.c=document.createElement('canvas');this.c.width=w;this.c.height=h;this.g=this.c.getContext('2d');this.rows=[];this.y=0;this.map=new Map;this.geo=new Geo({uv:2,gl:2})}
 // 描いた絵の範囲 [u0,v0,u1,v1]。key が同じなら使い回す
 add(key,w,h,draw){const old=this.map.get(key);if(old)return old;w=Math.min(w|0,this.w-4);h=h|0;let r=this.rows.find(r=>r.h>=h&&r.h<=h*1.25+8&&r.x+w+4<=this.w);if(!r){if(this.y+h+4>this.h){console.warn('atlas full',key);return[0,0,.001,.001]}r={y:this.y,h,x:0};this.rows.push(r);this.y+=h+4}
  const g=this.g,x=r.x+2,y=r.y+2;r.x+=w+4;g.save();g.beginPath();g.rect(x-1,y-1,w+2,h+2);g.clip();g.translate(x,y);g.textAlign='center';g.textBaseline='middle';draw(g,w,h);g.restore();const uv=[x/this.w,1-(y+h)/this.h,(x+w)/this.w,1-y/this.h];this.map.set(key,uv);return uv}
 // a(見る人の左)→b(右) の板。day/night=明るさ
 quad(a,b,y0,y1,uv,day=.5,night=.9,back=0){const e=(u,v)=>({uv:[u,v],gl:[day,night]}),W=[1,1,1];this.geo.quad([a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],W,[e(uv[0],uv[1]),e(uv[2],uv[1]),e(uv[2],uv[3]),e(uv[0],uv[3])]);if(back)this.quad(b,a,y0,y1,uv,day,night)}
 // 平らな板(テーブルや床の絵)
 mesh(){const t=once(new T.CanvasTexture(this.c));t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;const m=new T.Mesh(this.geo.make(),M.lit(new T.MeshStandardMaterial({map:t,roughness:.42,userData:{eye:1}}),'atlas',{vdecl:'attribute vec2 gl;varying vec2 vG;',vert:'vG=gl;',decl:'varying vec2 vG;',d:'emi+=diffuseColor.rgb*mix(vG.x,vG.y,uNight);diffuseColor.rgb*=.8;lm=.4;'}));m.frustumCulled=false;this.geo=null;return m}
}
// よく使う絵: 地の色 b、文字 f。vert=縦書き、sub=小さい副題、bar=上下の帯
export const board=(s,{b='#fff',f='#111',font=ZEN,sub='',vert=0,bar='',frame=0,wt=900,al=0}={})=>(g,w,h)=>{if(font===DELA)wt=400;g.fillStyle=b;g.fillRect(0,0,w,h);if(bar){g.fillStyle=bar;vert?g.fillRect(0,0,w,h*.035):g.fillRect(0,h*.88,w,h*.12)}if(frame){g.strokeStyle=f;g.lineWidth=Math.max(2,Math.min(w,h)*.035);g.strokeRect(w*.02+2,h*.03+2,w*.96-4,h*.94-4)}g.fillStyle=f;
 if(vert){const t=[...s],n=t.length,q=Math.min(w*.86,h*.94/n);g.font=`${wt} ${q*.94}px ${font}`;t.forEach((k,i)=>{const Y=h/2+(i-(n-1)/2)*Math.min(q*1.06,h*.94/n);if(k==='ー'||k==='〜'){g.save();g.translate(w/2,Y);g.rotate(Math.PI/2);g.fillText(k,0,0);g.restore()}else g.fillText(k,w/2,Y)});return}
 const H=sub?h*.56:h*.72;g.font=`${wt} ${H}px ${font}`;const m=g.measureText(s).width,k=Math.min(1,w*.92/m);g.save();g.translate(al?w*.03:w/2,sub?h*.38:h*(bar?.47:.53));g.scale(k,k<.6?Math.max(k,.6):1);if(al)g.textAlign='left';g.fillText(s,0,0);g.restore();if(sub){g.font=`700 ${h*.22}px ${ZEN}`;const m2=g.measureText(sub).width;g.save();g.translate(al?w*.03:w/2,h*.80);const k2=Math.min(1,w*.92/m2);g.scale(k2,1);if(al)g.textAlign='left';g.fillText(sub,0,0);g.restore()}};
