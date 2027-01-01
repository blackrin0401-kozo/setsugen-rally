// Racing a friend online. Everything travels as presence: each page keeps its own car's state current and reads the others'.
// What arrives comes from other people's pages, so every value is checked before use and names are only ever shown as text.
const num=(v,a,b,d=0)=>typeof v==='number'&&isFinite(v)?Math.min(b,Math.max(a,v)):d,int=(v,a,b,d)=>Math.round(num(v,a,b,d));
export const cleanName=s=>String(s??'').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202f\u2060-\u206f\ufeff]/g,'').trim().slice(0,10);
export const now=()=>performance.now();
export function makeNet(on){let lobby,R=null,me='',host=false,code='',clk={},rx={},last={},lastLobby=0,mine={};
 const label=()=>me||(me=R?.peers().find(p=>p.sameTab)?.peer||'');
 const others=()=>R?R.peers().filter(p=>!p.sameTab&&p.kind==='viewer'&&p.presence.v===1).slice(0,3):[];
 const put=p=>{Object.assign(mine,p);for(const k in p)if(p[k]===null)delete mine[k];return R?R.presence(p).catch(()=>{}):0};
 // clock difference from the two halves of a round trip, keeping the quickest recent one
 function hear(p){const q=p.presence.q,t=now();if(!Array.isArray(q)||typeof q[0]!=='number')return;if(rx[p.peer]?.[0]===q[0])return;rx[p.peer]=[q[0],t];const e=q[1]&&typeof q[1]==='object'?q[1][label()]:0;if(!Array.isArray(e))return;const rtt=(t-num(e[0],0,1e12))-(q[0]-num(e[1],0,1e12)),off=((e[1]-e[0])+(q[0]-t))/2,o=clk[p.peer];if(rtt>=0&&rtt<4000&&(!o||rtt<=o.rtt+4||t-o.t>9000))clk[p.peer]={off,rtt,t}}
 const stamp=()=>{const t=now(),e={};for(const k in rx)if(t-rx[k][1]<8000)e[k]=[+rx[k][0].toFixed(1),+rx[k][1].toFixed(1)];return[+t.toFixed(1),e]};
 const info=p=>{const v=p.presence;return{peer:p.peer,name:cleanName(v.n)||'友達',car:typeof v.k==='string'?v.k:'',col:int(v.c,0,9,0),host:v.h===1,ready:v.r===1,fin:num(v.f,0,1e5),race:int(v.g,0,1e6,0),lag:clk[p.peer]?.rtt}};
 return{
  get on(){return!!R},get host(){return host},get code(){return code},get me(){return label()},
  async ready(){if(lobby!==undefined)return!!lobby;try{lobby=window.claude?.use?await window.claude.use('room'):null}catch{lobby=null}return!!lobby},
  async join(c,make,first){if(R)await this.leave();R=await lobby.join(c,make);me='';code=c;clk={};rx={};mine={};host=make;R.onPeers(ch=>{for(const p of ch.peers)if(!p.sameTab)hear(p);on.peers()},()=>on.lost());R.onConnection(v=>on.link(v),()=>{});await put({v:1,q:stamp(),h:make?1:0,...first});return true},
  async leave(){const r=R;R=null;host=false;code='';try{await r?.leave()}catch{}},
  put,list:()=>others().map(info),
  // the maker of the room leads; if they go, the first name in order takes over
  lead(){const o=others();if(host||!R)return;if(!o.some(p=>p.presence.h===1)&&label()&&o.every(p=>label()<p.peer)){host=true;put({h:1})}},
  order(){return[label(),...others().map(p=>p.peer)]},
  go(){for(const p of others()){const g=p.presence.go;if(p.presence.h===1&&g&&typeof g==='object'&&Array.isArray(g.o)&&clk[p.peer]&&g.o.includes(label()))return{n:int(g.n,1,1e6,1),at:num(g.t,0,1e12)-clk[p.peer].off,o:g.o.slice(0,4).map(String),co:int(g.co,0,4,2),dr:g.dr?1:0,tm:int(g.tm,0,2,0),cu:g.cu?1:0,rl:g.rl?1:0}}return null},
  room(){const h=others().find(p=>p.presence.h===1)?.presence;return h?{co:int(h.co,0,4,2),dr:h.dr?1:0,tm:int(h.tm,0,2,0),rl:h.rl?1:0}:null},
  beat(){const t=now();if(R&&t-lastLobby>450){lastLobby=t;put({q:stamp()})}},
  // own car, about 14 times a second
  send(c,far,flags,rpm){const t=now();if(!R||t-(last.s||0)<70)return;last.s=t;const f=(v,k)=>Math.round(v*k)/k;put({q:stamp(),s:[f(t,10),f(c.x,100),f(c.z,100),f(c.yaw%6.283185,1e3),f(c.vx,100),f(c.vz,100),f(c.w,1e3),f(c.steer,100),f(far,10),flags,f(rpm,100),c.idx]})},
  // where a friend's car is now: the last word from it, carried forward by the time since
  read(peer,L){const p=R?.peers().find(p=>p.peer===peer),s=p?.presence.s,o=clk[peer];if(!p)return null;if(!Array.isArray(s)||s.length<12||!o)return{gone:0,s:null};const a=Math.min(.5,Math.max(0,(now()-(num(s[0],0,1e12)-o.off))/1e3)),N=s.map(v=>num(v,-1e6,1e12)),vx=num(N[4],-120,120),vz=num(N[5],-120,120),w=num(N[6],-4,4);return{gone:(now()-(N[0]-o.off))/1e3,s:{x:num(N[1],-4e3,4e3)+vx*a,z:num(N[2],-4e3,4e3)+vz*a,yaw:N[3]-w*a,vx,vz,w,steer:num(N[7],-.7,.7),far:num(N[8],-100,1e6)+Math.hypot(vx,vz)*a,flags:N[9]&15,rpm:num(N[10],0,1.2),idx:int(N[11],0,L-1,0)},fin:num(p.presence.f,0,1e5),g:int(p.presence.g,0,1e6,0)}}}}
