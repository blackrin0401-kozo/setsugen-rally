// 自動生成 (tools/build_sw.py)。初回に全部を端末へ保存し、次からは通信なしで遊べる
const V='togi-3928771479',FILES=["./", "./fonts.css", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./index.html", "./js/audio.js", "./js/cars.js", "./js/city-data.js", "./js/city.js", "./js/fx.js", "./js/gfx.js", "./js/hud.js", "./js/input.js", "./js/main.js", "./js/mats.js", "./js/missions.js", "./js/people.js", "./js/player.js", "./js/signs.js", "./js/sim.js", "./js/state.js", "./js/three.module.min.js", "./js/util.js", "./manifest.webmanifest", "./style.css"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('togi-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(q.mode==='navigate'?'./index.html':q,{ignoreSearch:true})).then(r=>r||fetch(q)))});
