"""ゲームで使う文字だけのフォントを作る。使い方: python3 build_fonts.py <作業フォルダ>   (fonttools brotli が必要)"""
import sys,os,glob,base64,subprocess,urllib.request,re
W=sys.argv[1];R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');G='https://raw.githubusercontent.com/google/fonts/main/ofl/'
txt=''.join(open(f,encoding='utf8').read() for f in glob.glob(R+'/js/*.js')+[R+'/index.html'] if 'three' not in f)
allc=set(c for c in txt if ord(c)>0x2000)|set(map(chr,range(32,127)))|set('円分秒時間位台北雪雨晴曇０１２３４５６７８９＋－（）「」…、。！？　☎◀▶≡')
kana=set(map(chr,range(0x3041,0x30ff)));sg=set(''.join(open(R+f'/js/{f}.js',encoding='utf8').read() for f in('signs','mise','arcade','koku')))
try:SC=[set(x) for x in __import__('json').load(open(R+'/tools/sign-chars.json',encoding='utf8'))]
except OSError:SC=[set()]*3
hud=set(''.join(re.findall(r"n:'([^']*)'",open(R+'/js/missions.js',encoding='utf8').read())))
F=[('Yuji Boku',400,'yujiboku/YujiBoku-Regular.ttf',allc|kana|SC[2]),('Dela Gothic One',400,'delagothicone/DelaGothicOne-Regular.ttf',sg|{'牛'}|SC[1]),('Zen Kaku Gothic New',500,'zenkakugothicnew/ZenKakuGothicNew-Medium.ttf',allc|kana),('Zen Kaku Gothic New',700,'zenkakugothicnew/ZenKakuGothicNew-Bold.ttf',allc|kana|SC[0]|SC[1]|SC[2]),('Barlow Condensed',600,'barlowcondensed/BarlowCondensed-SemiBold.ttf',set(map(chr,range(32,127)))),('Barlow Condensed',600,'barlowcondensed/BarlowCondensed-SemiBoldItalic.ttf',set('0123456789'))]
css=''
for i,(n,w,u,c) in enumerate(F):
    f=f'{W}/{os.path.basename(u)}'
    if not os.path.exists(f):urllib.request.urlretrieve(G+u,f)
    o=f'{W}/s{i}.woff2';subprocess.run([sys.executable,'-m','fontTools.subset',f,'--text='+''.join(sorted(c)),'--output-file='+o,'--flavor=woff2','--layout-features=*'],check=True)
    b=open(o,'rb').read();print(n,w,len(b));css+=f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{'italic' if 'Italic' in u else 'normal'};font-display:swap;src:url(data:font/woff2;base64,{base64.b64encode(b).decode()}) format('woff2')}}\n"
open(R+'/fonts.css','w').write(css)
