"""sw.js を作り直す。中のファイルを変えたら必ず実行する: python3 build_sw.py"""
import glob,hashlib,json,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');os.chdir(R)
F=sorted(glob.glob('js/*.js')+glob.glob('*.css')+glob.glob('icon-*.png')+['index.html','manifest.webmanifest'])
h=hashlib.sha256()
for f in F:h.update(f.encode()+open(f,'rb').read())
open('sw.js','w').write(f"""// 自動生成 (tools/build_sw.py)。初回に全部を端末へ保存し、次からは通信なしで遊べる
const V='togi-{h.hexdigest()[:10]}',FILES={json.dumps(['./']+['./'+f for f in F])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(FILES.map(f=>new Request(f,{{cache:'reload'}})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('togi-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const q=e.request;if(q.method!=='GET'||new URL(q.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(c=>c.match(q.mode==='navigate'?'./index.html':q,{{ignoreSearch:true}})).then(r=>r||fetch(q)))}});
""")
