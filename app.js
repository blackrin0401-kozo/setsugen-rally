// iPhone app version: offline copy, and how to put the game on the home screen when it is opened in Safari
if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});
addEventListener('gesturestart',e=>e.preventDefault());
const app=navigator.standalone===true||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches,ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
if(ios&&!app){const d=document.createElement('div');d.id='inst';d.className='panel';d.setAttribute('role','dialog');d.setAttribute('aria-label','ホーム画面に追加');
 d.innerHTML='<b>アプリとして入れる</b><ol><li>Safariの共有ボタン（四角から上向きの矢印）を押す</li><li>「ホーム画面に追加」を選ぶ</li><li>ホーム画面の「雪原ラリー」から起動する</li></ol><p id="instS">オフライン用のデータを保存しています…</p><button class="sub">このままSafariで遊ぶ</button>';
 document.body.append(d);d.querySelector('button').onclick=()=>d.remove();navigator.serviceWorker?.ready.then(()=>{document.getElementById('instS').textContent='一度アプリを開けば、次からは電波がなくても遊べます。'})}
