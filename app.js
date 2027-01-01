// iPhone app version: offline copy, and how to put the game on the home screen when it is opened in Safari
import{invited}from'./room.js';
const SW=navigator.serviceWorker;
if(SW){const had=!!SW.controller;let R=null,at=0;const look=()=>{if(R&&!document.hidden&&Date.now()-at>6e4){at=Date.now();R.update().catch(()=>{})}};
 SW.register('./sw.js',{updateViaCache:'none'}).then(r=>{R=r;if(had)look()}).catch(()=>{});
 // look for a new version whenever the app comes back to the front, not only at a fresh start
 document.addEventListener('visibilitychange',look);setInterval(look,3e5);
 SW.addEventListener('controllerchange',()=>{if(!had||document.getElementById('upd'))return;const b=document.createElement('button');b.id='upd';b.textContent='新しい版があります。押すと切り替わります';b.onclick=()=>location.reload();document.getElementById('title').append(b)})}
{const v=document.createElement('p');v.id='ver';v.textContent='アプリの版 2027/01/01 13:38';document.getElementById('set').append(v)}
navigator.storage?.persist?.().catch(()=>{});
addEventListener('gesturestart',e=>e.preventDefault());
const app=navigator.standalone===true||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
if(ios&&!app&&!invited){const d=document.createElement('div');d.id='inst';d.className='panel';d.setAttribute('role','dialog');d.setAttribute('aria-label','ホーム画面に追加');
 d.innerHTML='<b>アプリとして入れる</b><ol><li>Safariの共有ボタン（四角から上向きの矢印）を押す</li><li>「ホーム画面に追加」を選ぶ</li><li>ホーム画面の「雪原ラリー」から起動する</li></ol><p id="instS">オフライン用のデータを保存しています…</p><button class="sub">このままSafariで遊ぶ</button>';
 document.body.append(d);d.querySelector('button').onclick=()=>d.remove();navigator.serviceWorker?.ready.then(()=>{const s=document.getElementById('instS');if(s)s.textContent='一度アプリを開けば、次からは電波がなくても遊べます。'})}
