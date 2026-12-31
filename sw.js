// Everything is stored on the phone at the first start; a new version replaces the old one the next time the app is opened from scratch.
const V='setsugen-7ba8a2bb86',FILES=["./", "./app.css", "./app.js", "./carkit.js", "./evo.js", "./f1.js", "./fonts.css", "./game.js", "./gtr.js", "./icon-180.png", "./icon-192.png", "./icon-512.png", "./impreza.js", "./index.html", "./m5.js", "./manifest.webmanifest", "./models.js", "./net.js", "./nord-data.js", "./nord.js", "./pro.js", "./race.js", "./shaders.js", "./shell.js", "./suz-data.js", "./suzuka.js", "./three.module.min.js", "./world.js"];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'}))))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('setsugen-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(q.mode==='navigate'?'./index.html':q,{ignoreSearch:true})).then(r=>r||fetch(q)))});
