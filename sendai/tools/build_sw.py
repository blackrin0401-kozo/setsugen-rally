"""sw.js を作り直す。中のファイルを変えたら必ず実行する: python3 build_sw.py"""
import glob,hashlib,json,os
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');os.chdir(R)
F=sorted(glob.glob('js/*.js')+glob.glob('*.css')+glob.glob('icon-*.png')+['index.html','manifest.webmanifest'])
A=sorted(glob.glob('a/*'))
def ver(L):
    h=hashlib.sha256()
    for f in L:h.update(f.encode()+open(f,'rb').read())
    return h.hexdigest()[:10]
J=lambda L:json.dumps(['./'+f for f in L])
# 大きな素材 (a/) は別の入れ物に分け、中身が変わったときだけ取り直す
open('sw.js','w').write(f"""// 自動生成 (tools/build_sw.py)。初回に全部を端末へ保存し、次からは通信なしで遊べる
const V='togi-{ver(F)}',W='togi-a-{ver(A)}',FILES={J(['']+F)},BIG={J(A)};
const add=(n,l)=>caches.open(n).then(c=>c.keys().then(k=>k.length>=l.length?0:c.addAll(l.map(f=>new Request(f,{{cache:'reload'}})))));
self.addEventListener('install',e=>e.waitUntil(Promise.all([add(V,FILES),add(W,BIG)]).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('togi-')&&n!==V&&n!==W).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
 e.respondWith(caches.open(u.pathname.includes('/a/')?W:V).then(c=>c.match(q.mode==='navigate'?'./index.html':q,{{ignoreSearch:true}})).then(r=>r||fetch(q)))}});
""")
