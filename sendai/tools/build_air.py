"""地面の種類と木の位置を航空写真から読む。build_roof.py で集めた国土地理院タイルを使う。
使い方: python3 -I build_air.py <写真のフォルダ> <Overture の land.parquet> [確認用の絵を出すフォルダ]
 → a/air.webp (2mごと: R 草, G 土・砂利, B 明るさ) と js/air-data.js (木と植え込み)   写真そのものは含まない。出典: 国土地理院"""
import sys,os,re,json,zlib,base64,math,glob
import numpy as np,shapely
from PIL import Image,ImageDraw
from scipy import ndimage as nd
D=sys.argv[1];R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');LON,LAT=140.878,38.2605;KX=111320*math.cos(math.radians(LAT));KZ=111000;n2=2**17*256
t=open(R+'/js/city-data.js').read();h=json.loads(re.search(r'export const head=(.*?);\n',t).group(1));raw=np.frombuffer(zlib.decompress(base64.b64decode(re.search(r'data="(.*?)"',t).group(1))),'<i4');X0,Z0,X1,Z1=h['b'];W,H=X1-X0,Z1-Z0
sec=lambda k:raw[h['sec'][k][0]:h['sec'][k][0]+h['sec'][k][1]].tolist()
# ---- 写真を 1px=1m に並べる ----
f=[tuple(map(int,os.path.basename(p)[:-4].split('_')[1:])) for p in glob.glob(D+'/17_*.jpg')];x0=min(a for a,_ in f);y0=min(b for _,b in f);x1=max(a for a,_ in f);y1=max(b for _,b in f);M=Image.new('RGB',((x1-x0+1)*256,(y1-y0+1)*256))
for a,b in f:M.paste(Image.open(f'{D}/17_{a}_{b}.jpg').convert('RGB'),((a-x0)*256,(b-y0)*256))
M=np.asarray(M);u=(LON+(np.arange(X0,X1)+.5)/KX+180)/360*n2-x0*256-.5;v=(1-np.arcsinh(np.tan(np.radians(LAT-(np.arange(Z0,Z1)+.5)/KZ)))/math.pi)/2*n2-y0*256-.5
A=M[np.ix_(np.clip(np.round(v).astype(int),0,M.shape[0]-1),np.clip(np.round(u).astype(int),0,M.shape[1]-1))].astype(np.float32);del M
# ---- 地図の上の区別: 建物・道・林・水 ----
def mask():return Image.new('L',(W,H))
B=mask();d=ImageDraw.Draw(B);a=sec('B');i=0
while i<len(a):
    n,ty,_=a[i:i+3];i+=3;p=np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10;i+=2*n
    if ty!=9:d.polygon([(x-X0,z-Z0) for x,z in p],fill=1)
G=mask();d=ImageDraw.Draw(G);a=sec('P');i=0
while i<len(a):
    _,k,nr=a[i:i+3];i+=3
    for r in range(nr):
        n=a[i];i+=1;p=np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10;i+=2*n
        d.polygon([(x-X0,z-Z0) for x,z in p],fill=k+1 if r==0 else 0)
B=np.asarray(B)>0;G=np.asarray(G).astype(int)-1                  # G: -1 敷地, 0車道 1歩道 2石畳 3水 4グラウンド 5林 6草 7駐車場 8デッキ
# ---- 色: かすみを引き、色かぶりを直す ----
lo=np.percentile(A[::7,::7].reshape(-1,3),.5,axis=0);A=np.clip(A-lo,0,None);road=(G==0)&(A.sum(2)>90);wb=np.median(A[road],0);A*=wb.mean()/wb;print('かすみ',lo.round(),'道の色',wb.round())
A=nd.gaussian_filter(A,(.7,.7,0));s=A.sum(2)+1e-3;y=s/3;r,g,b=(A[...,k]/s for k in range(3))
ok=~nd.binary_dilation(B,iterations=1)&(G!=3)
exg=2*g-r-b;sun=y>34
green=(exg>.045)&(g>=r*.97);brown=(r-b>.085)&~green
dark=y<62;tex=np.sqrt(np.maximum(nd.uniform_filter(y*y,5)-nd.uniform_filter(y,5)**2,0))
if len(sys.argv)>3:
    O=(A*1.1).clip(0,255).astype(np.uint8);P=O.copy();P[green&ok]=(40,230,60);P[brown&ok]=(240,150,30);P[~ok]=P[~ok]//3
    for n,(x,z) in enumerate(((300,-1400),(-3600,200),(-600,600))):
        q=(slice(z-Z0,z-Z0+400),slice(x-X0,x-X0+500));Image.fromarray(np.hstack([O[q],P[q]])).resize((2000,800)).save(f'{sys.argv[3]}/air{n}.png')

# ---- 木: 芝生はなめらか、木はざらついて暗い ----
lawn=green&(tex<13)&(y>58);lawn=nd.binary_opening(lawn,iterations=2)
veg=(green&~lawn)|(brown&(y<175)&((tex>9)|(r-b>.13)));veg&=ok&~np.isin(G,(0,3,5,8));veg=nd.binary_closing(nd.binary_opening(veg),iterations=1)&ok
l,n=nd.label(veg);ar=np.bincount(l.ravel());veg&=ar[l]>=9;dt=nd.distance_transform_edt(veg);dt=nd.gaussian_filter(dt,1)*veg
pk=(dt==nd.maximum_filter(dt,5))&(dt>.95);z_,x_=np.nonzero(pk);o=np.argsort(-dt[z_,x_]);used=np.zeros((H,W),bool);old=np.array(sec('p_tree')).reshape(-1,2)/10;T=[]
for x,z in old:used[max(0,int(z-Z0)-2):int(z-Z0)+3,max(0,int(x-X0)-2):int(x-X0)+3]=1
yy,xx=np.mgrid[-14:15,-14:15];hue=nd.gaussian_filter(r-g,1.2),nd.gaussian_filter(g-b,1.2)
for i in o:
    z,x=z_[i],x_[i];R_=min(12,dt[z,x]*1.25+.7)
    if used[z,x] or not(15<x<W-15 and 15<z<H-15):continue
    a,c=hue[0][z,x],hue[1][z,x];k=0 if a<.012 else 2 if c>.10 else 1;R_=R_ if k==2 else min(R_,6.5);used[z-14:z+15,x-14:x+15]|=(xx**2+yy**2)<(R_*1.12)**2                      # 0 緑 1 赤茶 2 黄
    T.append((int(x*2+1+X0*2),int(z*2+1+Z0*2),int(round(R_*10)),k))
T=np.array(T,np.int16);print('木',len(T),'半径',np.percentile(T[:,2]/10,[5,50,95]),'緑/赤茶/黄',np.bincount(T[:,3]))
open(R+'/js/air-data.js','w').write('// 自動生成: tools/build_air.py  国土地理院の航空写真から読んだ木の位置 [x,z(0.5m),半径(0.1m), 0緑 1赤茶 2黄]\nexport const trees="'+base64.b64encode(zlib.compress(T.astype('<i2').T.tobytes(),9)).decode()+'";\n')
# 街路樹: まわり70mの街路樹のうち、写真で葉が見えるものが少ない通りは、並木がないとみなす(日なたの木だけで数える)
from scipy.spatial import cKDTree
def near(m,q):return nd.maximum_filter(m,q)
lv=near(nd.uniform_filter((((exg>.03)|(r-b>.05))&(y<150)&(y>28)&~nd.binary_dilation(B)).astype(np.float32),5)>.5,7);sn=nd.uniform_filter((y>46).astype(np.float32),9)
iz=np.clip((old[:,1]-Z0).astype(int),0,H-1);ix=np.clip((old[:,0]-X0).astype(int),0,W-1);see=lv[iz,ix];su=(sn[iz,ix]>.5)|see;K=cKDTree(old);fr=np.array([ (see[q].sum()+.6)/(su[q].sum()+1.2) for q in K.query_ball_point(old,70)])
import pyarrow.parquet as pq
from shapely import wkb
mt=[]                                                             # 地図に登録された木は消さない
for x in pq.read_table(sys.argv[2],columns=['class','geometry']).to_pylist():
    if x['class'] in('tree','tree_row'):
        q=wkb.loads(x['geometry']);mt+=[((a-LON)*KX,(LAT-b)*KZ) for a,b in(shapely.get_coordinates(shapely.segmentize(q,3e-5)))]
real=cKDTree(mt).query(old)[0]<5;drop=(fr<.3)&~see&~real;print('地図の木',real.sum(),end=' ');print('街路樹',len(old),'見えた',see.sum(),'消す',drop.sum())
# 街路樹の色: 1本ずつでは影でぶれるので、まわり60mの日なたの葉をならして決める
lf=(((exg>.03)|(r-b>.05))&(y<165)&(y>38)&~nd.binary_dilation(B)).astype(np.float32);ca,cc,cn=(nd.uniform_filter(v*lf,7)[iz,ix] for v in(r-g,g-b,np.ones_like(r)));ng=K.query_ball_point(old,60);cs_=[(ca[q].sum()/max(cn[q].sum(),1e-3),cc[q].sum()/max(cn[q].sum(),1e-3)) for q in ng]
yl=nd.uniform_filter(((g-b>.065)&(r-g>-.03)&(r-g<.05)&(y>58)&(y<185)&~nd.binary_dilation(B)).astype(np.float32),15)[iz,ix];yf=np.array([yl[q].mean() for q in ng])
tk=np.array([2 if f>.045 else 0 if a<.008 else 1 for (a,c),f in zip(cs_,yf)],np.uint8)
for n,x,z in(('晩翠',-1010,-430),('上杉',-130,-330),('定禅寺',-950,-570),('青葉',-400,50),('東二',-430,-420),('広瀬',-700,-250)):q=K.query_ball_point((x,z),120);print(n,len(q),yf[q].mean().round(3),end=' / ')
print('街路樹 緑/赤茶/黄',np.bincount(tk),np.percentile(cs_,[10,50,90],axis=0).round(3).tolist())
# 森の木の色
wd=np.array(sec('p_wood')).reshape(-1,2)/10;iz=np.clip((wd[:,1]-Z0).astype(int),0,H-1);ix=np.clip((wd[:,0]-X0).astype(int),0,W-1);ba,bc=(nd.gaussian_filter(v,2.5)[iz,ix] for v in(r-g,g-b));wk=np.where(ba<.012,0,np.where(bc>.10,2,1)).astype(np.uint8);print('森 緑/赤茶/黄',np.bincount(wk))
b64=lambda a:base64.b64encode(zlib.compress(a.astype(np.uint8).tobytes(),9)).decode()
open(R+'/js/air-data.js','a').write('// 写真に並木が写っていない街路樹(1=消す) と 森の木・街路樹の色(0緑 1赤茶 2黄)。city-data.js の p_tree, p_wood と同じ順\nexport const drop="'+b64(drop)+'",wood="'+b64(wk)+'",street="'+b64(tk)+'";\n')
if len(sys.argv)>3:np.save(sys.argv[3]+'/drop.npy',np.c_[old,drop,see,tk])
# ---- 地面 2mごと ----
bad=~ok|veg|(y<42)|(G==0)|(G==5);h2=lambda v:v.astype(np.float32).reshape(H//2,2,W//2,2).mean((1,3));w=h2(~bad)
def fill(v):
    v=h2(v*~bad)/np.maximum(w,1e-4);o=None
    for q in(12,4,1.1):
        a=nd.gaussian_filter(v*w,q);c=nd.gaussian_filter(w,q);e=a/np.maximum(c,1e-4)
        if o is None:o=e
        else:m=np.clip(c*3,0,1);o=o*(1-m)+e*m
    return o
S_=nd.gaussian_filter;soil=np.clip((r-b-.028)/.04,0,1)*np.clip((y-60)/25,0,1)*~green;gr=np.clip((exg-.022)/.035,0,1)*(y>42)
g1=np.maximum(fill(gr.astype(np.float32)),S_(h2(veg),.75)*.85);s1=fill(soil.astype(np.float32));y1=fill((y/85).astype(np.float32))
X=np.stack([np.clip(g1,0,1)*255,np.clip(s1,0,1)*255,np.clip(y1*110,0,255)],2).astype(np.uint8);Image.fromarray(X).save(R+'/a/air.webp',quality=82,method=6);print('air.webp',os.path.getsize(R+'/a/air.webp')//1024,'KB',X.mean((0,1)))
if len(sys.argv)>3:
    P=(A*1.1).clip(0,255).astype(np.uint8);im=Image.fromarray(P);d=ImageDraw.Draw(im);cs=((60,255,90),(255,90,40),(255,230,40))
    for x,z,R_,k in T:x=x/2-X0;z=z/2-Z0;R_=R_/10;d.ellipse([x-R_,z-R_,x+R_,z+R_],outline=cs[k])
    o=Image.new('RGB',(2000,2400))
    for n,(x,z) in enumerate(((300,-1400),(-3600,200),(-600,600))):
        c=(x-X0,z-Z0,x-X0+500,z-Z0+400);o.paste(im.crop(c).resize((1000,800)),(0,n*800));o.paste(Image.fromarray(X).crop(tuple(v//2 for v in c)).resize((1000,800)),(1000,n*800))
    o.save(sys.argv[3]+'/air_.png')
