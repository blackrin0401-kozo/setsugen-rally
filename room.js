// Online racing for the app version. The game asks for a "room" in which every player's state is visible to the others;
// here it is made from direct links between the phones (WebRTC, through PeerJS). The maker of the room is the centre and passes the states on.
const KEY='setsugen-rally-1-',MAX=3,fail=say=>Object.assign(new Error('room'),{say});
const rnd=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(v=>(v%36).toString(36)).join(''),state=v=>v&&typeof v==='object'&&!Array.isArray(v);
let lib;const load=()=>lib||(lib=new Promise((ok,no)=>{const s=document.createElement('script');s.src='./peerjs.min.js';s.onload=()=>ok(window.Peer);s.onerror=()=>{lib=null;no(fail())};document.head.append(s)}));
// keep the screen on while in a room: a locked phone drops out
let lock=null,keep=false;const awake=async()=>{if(keep&&!lock&&!document.hidden)try{lock=await navigator.wakeLock.request('screen');lock.onrelease=()=>lock=null;if(!keep)lock.release()}catch{}};document.addEventListener('visibilitychange',awake);
async function join(name,make){
 if(navigator.onLine===false)throw fail('電波がありません。Wi-Fiかモバイル通信につないでから、もう一度試してください。');
 const Peer=await load(),me=make?'h':rnd(),hub=KEY+name,peer=new Peer(make?hub:hub+'-'+me,{debug:0,...(window.__peer||{})});
 const M=new Map([[me,{v:{},n:0}]]),links=new Map(),subs=[],lost=[];let dead=false,gone=false,timer=0,again=0,t=0;
 const peers=()=>[...M].map(([k,o])=>({peer:k,sameTab:k===me,kind:'viewer',presence:o.v}));
 const fire=()=>{if(!timer&&!dead)timer=setTimeout(()=>{timer=0;if(!dead)for(const f of subs)f({peers:peers()})},0)};
 const tell=(L,m)=>{try{if(L.c.open&&(L.c.dataChannel?.bufferedAmount||0)<32768)L.c.send(m)}catch{}};
 const drop=k=>{const L=links.get(k);if(!L)return;links.delete(k);try{L.c.close()}catch{}if(make){M.delete(k);for(const o of links.values())tell(o,{k,x:1})}else{for(const q of[...M.keys()])if(q!==me)M.delete(q);gone=true}fire()};
 const hear=(k,m)=>{const L=links.get(k);if(!L||!state(m))return;L.q=0;if(make)m.k=k;if(typeof m.k!=='string'||m.k.length>12||m.k===me)return;
  if(m.x){if(m.k===k)drop(k);else{M.delete(m.k);fire()}return}
  if(!state(m.v)||typeof m.n!=='number'||JSON.stringify(m.v).length>4096||M.size>MAX+1)return;const o=M.get(m.k);if(o&&m.n<=o.n)return;M.set(m.k,{v:m.v,n:m.n});if(make)for(const[j,l]of links)if(j!==k)tell(l,m);fire()};
 const wire=(k,c)=>{links.set(k,{c,q:0});c.on('data',m=>hear(k,m));c.on('close',()=>drop(k));c.on('error',()=>drop(k))};
 const back=()=>{if(!dead&&make&&!peer.destroyed&&peer.disconnected)try{peer.reconnect()}catch{}};
 const seen=()=>{if(!document.hidden)back()};
 const leave=async()=>{if(dead)return;for(const L of links.values())tell(L,{k:me,x:1});dead=true;keep=false;lock?.release?.();clearInterval(t);clearInterval(again);document.removeEventListener('visibilitychange',seen);setTimeout(()=>peer.destroy(),250)};
 try{await new Promise((ok,no)=>{const tm=setTimeout(()=>no(fail(make||!peer.open?'':'相手の部屋は見つかりましたが、直接つながりませんでした。二人とも同じWi-Fiにつなぐと、つながりやすくなります。')),15000),end=f=>v=>{clearTimeout(tm);f(v)};
  peer.on('error',e=>{if(e.type==='peer-unavailable')end(ok)();else if(e.type==='unavailable-id')end(no)(fail('この番号は使われています。もう一度「部屋を作る」を押してください。'));else if(e.type==='browser-incompatible')end(no)(fail('このブラウザーではオンライン対戦を使えません。'));else if(!peer.open&&!links.size)end(no)(fail())});
  peer.on('open',()=>{if(make)return end(ok)();if(links.size||dead)return;const c=peer.connect(hub,{reliable:false,serialization:'json'});
   c.on('open',()=>{wire('h',c);tell(links.get('h'),{k:me,...M.get(me)})});c.on('data',m=>{if(m?.full)end(no)(fail('この部屋は満員です。'));else if(M.has('h'))end(ok)()})});
  if(make)peer.on('connection',c=>{const k=String(c.peer).slice(hub.length+1);c.on('open',()=>{if(dead||!c.peer.startsWith(hub+'-')||!/^[a-z0-9]{8}$/.test(k)||links.has(k))return c.close();if(links.size>=MAX){c.send({full:1});setTimeout(()=>c.close(),800);return}wire(k,c);for(const[j,o]of M)tell(links.get(k),{k:j,...o})})})})}
 catch(e){await leave();throw e}
 document.addEventListener('visibilitychange',seen);again=setInterval(back,3000);keep=true;awake();
 // a link that stays silent for 10 s is over. Counted in ticks, so a phone that was asleep first gets the chance to hear again
 t=setInterval(()=>{for(const[k,L]of links)if(++L.q>10)drop(k);if(gone&&!dead&&window.__rally?.mode==='title'&&!window.__rally.race){const f=lost.slice();leave();for(const g of f)g()}},1000);
 return{name,peers,presence:async p=>{const o=M.get(me),v={...o.v};for(const k in p)if(p[k]===null)delete v[k];else v[k]=p[k];M.set(me,{v,n:o.n+1});for(const L of links.values())tell(L,{k:me,v,n:o.n+1});fire()},
  onPeers:(f,l)=>{subs.push(f);if(l)lost.push(l);fire();return()=>{}},onConnection:f=>{setTimeout(()=>f(true),0);return()=>{}},leave}}
window.claude={use:async n=>n==='room'?{join}:null};
// invitation: a link with the room number in it
const $=id=>document.getElementById(id),inv=document.createElement('button');inv.id='inv';inv.textContent='友達に招待を送る';$('lbM').after(inv);
inv.onclick=async()=>{const url=location.origin+location.pathname+'#r='+$('lbC').textContent,text='雪原ラリーで対戦しよう。部屋番号 '+$('lbC').textContent;try{if(navigator.share)await navigator.share({title:'雪原ラリー',text,url});else{await navigator.clipboard.writeText(text+'\n'+url);inv.textContent='招待をコピーしました';setTimeout(()=>inv.textContent='友達に招待を送る',2000)}}catch{}};
const called=/^#r=(\d{4})$/.exec(location.hash)?.[1];export const invited=!!called;
if(called){history.replaceState(null,'',location.pathname);const w=setInterval(()=>{if($('goDuo').disabled||!window.__rally)return;clearInterval(w);$('goDuo').click();$('frO').click();$('onCode').value=called},150)}
