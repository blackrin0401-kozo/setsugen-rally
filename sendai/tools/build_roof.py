"""屋根の色を航空写真から読む: 国土地理院タイル(全国最新写真 seamlessphoto)の、建物の輪郭の内側の色を平均する。
使い方: python3 -I build_roof.py <写真を置くフォルダ>   → <フォルダ>/roof.npy (N×4: r,g,b,確かさ)
そのあと build_use.py の2つ目に roof.npy を渡す。写真そのものは配らない。出典: 国土地理院"""
import sys,os,math,urllib.request
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
D=sys.argv[1];os.makedirs(D,exist_ok=True);R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
LON,LAT=140.878,38.2605;KX=111320*math.cos(math.radians(LAT));KZ=111000;Z=17;n2=2**Z*256
def px(x,z):
    la=math.radians(LAT-z/KZ);return (LON+x/KX+180)/360*n2,(1-math.asinh(math.tan(la))/math.pi)/2*n2
import importlib.util
sp=importlib.util.spec_from_file_location('u',os.path.join(R,'tools/build_use.py'));U=importlib.util.module_from_spec(sp);sp.loader.exec_module(U);B=U.city()[1]
b=[p[0].bounds for p in B if p[0] is not None];x0,z0,x1,z1=min(q[0] for q in b),min(q[1] for q in b),max(q[2] for q in b),max(q[3] for q in b)
(u0,v0),(u1,v1)=px(x0,z0),px(x1,z1);tx0,ty0,tx1,ty1=int(u0//256),int(v0//256),int(u1//256),int(v1//256)
def tile(q):
    x,y=q;f=f'{D}/{Z}_{x}_{y}.jpg'
    if not os.path.exists(f):
        for k in range(3):
            try:
                r=urllib.request.Request(f'https://cyberjapandata.gsi.go.jp/xyz/seamlessphoto/{Z}/{x}/{y}.jpg',headers={'User-Agent':'Mozilla/5.0'});open(f,'wb').write(urllib.request.urlopen(r,timeout=30).read());break
            except Exception as e:
                if k==2:print('取れない',x,y,e);return x,y,None
    return x,y,np.asarray(Image.open(f).convert('RGB'))
M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256,3),np.uint8);print('写真',(tx1-tx0+1)*(ty1-ty0+1),'枚')
with ThreadPoolExecutor(6) as p:
    for x,y,q in p.map(tile,[(x,y) for x in range(tx0,tx1+1) for y in range(ty0,ty1+1)]):
        if q is not None:M[(y-ty0)*256:(y-ty0)*256+256,(x-tx0)*256:(x-tx0)*256+256]=q
O=np.zeros((len(B),4),np.float32)
for i,(g,*_) in enumerate(B):
    if g is None:continue
    for s in(-1.5,-.7,0):                                         # 軒の影や隣の地面を避けて、輪郭を少し縮める
        q=g.buffer(s)
        if q.geom_type=='MultiPolygon':q=max(q.geoms,key=lambda k:k.area)
        if q.area>12:break
    if q.is_empty:continue
    P=[(px(*c)[0]-tx0*256,px(*c)[1]-ty0*256) for c in q.exterior.coords];a0,b0=int(min(c[0] for c in P)),int(min(c[1] for c in P));w,hh=int(max(c[0] for c in P))-a0+2,int(max(c[1] for c in P))-b0+2
    m=Image.new('1',(w,hh));ImageDraw.Draw(m).polygon([(c[0]-a0,c[1]-b0) for c in P],fill=1);k=M[b0:b0+hh,a0:a0+w][np.asarray(m)[:M.shape[0]-b0,:M.shape[1]-a0]].astype(float)
    if len(k)<6 or k.max()==0:continue
    y=k@[.3,.59,.11];k=k[(y>=np.percentile(y,35))&(y<=np.percentile(y,92))]      # 日かげと白とびを除く
    O[i,:3]=np.median(k,0);O[i,3]=1/(1+k.std(0).mean()/25)
np.save(D+'/roof.npy',O);print('屋根',int((O[:,3]>0).sum()),O[O[:,3]>0,:3].mean(0).round())
