"""街の外の景色(周囲およそ35kmの山・平野・海)を作る。標高は Terrain Tiles、森や市街地の区別は Overture Maps の land_cover。
使い方: python3 build_far.py <キャッシュ用フォルダ>   → a/far.bin
形: 街の四角を中心から s 倍に広げた輪を RN 本、1本に AN 点。1点 = 高さ int16(m*4) + 種類 uint8 (0市街 1森 2田畑 3草地 4水 5裸地)"""
import sys,os,math,struct,json,urllib.request
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
from scipy import ndimage as nd
D=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');os.makedirs(D,exist_ok=True)
LON,LAT=140.878,38.2605;KX=111320*math.cos(math.radians(LAT));KZ=111000;Z=12;n2=2**Z;R=37000
sys.argv=['x'];X0,X1,Z0,Z1=[int(v) for v in __import__('re').search(r'X0,X1,Z0,Z1=(-?\d+),(\d+),(-?\d+),(\d+)',open(os.path.dirname(os.path.abspath(__file__))+'/build_city.py').read()).groups()];PAD=100
def px(x,z):
    lo=LON+np.asarray(x)/KX;la=np.radians(LAT-np.asarray(z)/KZ);return (lo+180)/360*n2*256,(1-np.arcsinh(np.tan(la))/math.pi)/2*n2*256
a=px(-R,-R);b=px(R,R);tx0,ty0,tx1,ty1=int(a[0]//256),int(a[1]//256),int(b[0]//256),int(b[1]//256)
def tile(t):
    x,y=t;f=f'{D}/f{Z}_{x}_{y}.png'
    if not os.path.exists(f):urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png',f)
    q=np.asarray(Image.open(f).convert('RGB')).astype(np.float32);return x,y,q[...,0]*256+q[...,1]+q[...,2]/256-32768
M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256),np.float32)
with ThreadPoolExecutor(8) as p:
    for x,y,q in p.map(tile,[(x,y) for x in range(tx0,tx1+1) for y in range(ty0,ty1+1)]):M[(y-ty0)*256:(y-ty0+1)*256,(x-tx0)*256:(x-tx0+1)*256]=q
print('標高',M.shape,M.min(),M.max())
# 土地の種類を同じ画素に塗る
f=f'{D}/land_cover.parquet'
if not os.path.exists(f):
    import pyarrow.dataset as ds,pyarrow.fs as fs,pyarrow.compute as pc,pyarrow.parquet as pq
    d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=land_cover/',filesystem=fs.S3FileSystem(anonymous=True,region='us-west-2'),format='parquet');k=lambda q:pc.field('bbox',q)
    pq.write_table(d.to_table(filter=(k('xmin')<LON+R/KX)&(k('xmax')>LON-R/KX)&(k('ymin')<LAT+R/KZ)&(k('ymax')>LAT-R/KZ)),f)
import pyarrow.parquet as pq,shapely,shapely.wkb as wkb
C={'urban':0,'forest':1,'crop':2,'grass':3,'shrub':3,'wetland':3,'mangrove':3,'moss':3,'snow':5,'barren':5}
im=Image.new('L',(M.shape[1],M.shape[0]),2);dr=ImageDraw.Draw(im);T=pq.read_table(f).to_pylist();print('land_cover',len(T),sorted({(t['subtype'],(t.get('cartography')or{}).get('min_zoom')) for t in T}))
mz=max((t.get('cartography')or{}).get('min_zoom') or 0 for t in T);bx=shapely.box(LON-R/KX,LAT-R/KZ,LON+R/KX,LAT+R/KZ)
for t in sorted(T,key=lambda t:['crop','grass','shrub','wetland','barren','snow','moss','mangrove','forest','urban'].index(t['subtype'])):
    if (t.get('cartography')or{}).get('min_zoom')!=mz:continue
    g=shapely.make_valid(wkb.loads(t['geometry'])).intersection(bx)
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon':continue
        q=np.array(p.exterior.coords);u=px((q[:,0]-LON)*KX,-(q[:,1]-LAT)*KZ);dr.polygon(list(zip((u[0]-tx0*256).tolist(),(u[1]-ty0*256).tolist())),fill=C[t['subtype']])
L=np.array(im);L[(M<=.6)&(nd.uniform_filter(M,9)<1.2)]=4
AN,RN,Q=576,42,1.0605;cx,cz=(X0+X1)/2,(Z0+Z1)/2;hx,hz=(X1-X0)/2+PAD,(Z1-Z0)/2+PAD
th=np.arange(AN)/AN*2*math.pi;ux,uz=np.sin(th),np.cos(th);k=1/np.maximum(abs(ux)/hx,abs(uz)/hz);ex,ez=ux*k,uz*k
o=b'';S=[]
for r in range(RN):
    s=Q**r;S.append(s);x,z=cx+ex*s,cz+ez*s;u,v=px(x,z);c=np.stack([v-ty0*256,u-tx0*256]);sg=max(1.,(s*(Q-1)*3000)/30*.33)
    h=nd.map_coordinates(nd.gaussian_filter(M,min(sg,16)),c,order=1,mode='nearest');l=nd.map_coordinates(L,c,order=0,mode='nearest');h=np.where(l==4,0,h)
    o+=np.round(h*4).astype('<i2').tobytes()+l.astype('u1').tobytes()
    if r%8==0:print(r,round(s,2),'半径',int(s*hx),'高さ',h.min().round(),h.max().round(),np.bincount(l,minlength=6))
hd=json.dumps(dict(an=AN,rn=RN,q=Q,c=[cx,cz],h=[hx,hz])).encode();hd+=b' '*((-len(hd)-4)%4)
open(OUT+'/a/far.bin','wb').write(struct.pack('<I',len(hd))+hd+o);print(os.path.getsize(OUT+'/a/far.bin'))
