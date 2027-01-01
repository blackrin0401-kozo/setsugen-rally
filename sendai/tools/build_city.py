"""仙台の街データを作る。 Overture Maps(OpenStreetMapほか)と標高タイルから、ゲームが読む js/city-data.js を書き出す。
使い方: python3 build_city.py <parquetとterrainのキャッシュ用フォルダ> [広げる前の city-data.js]   (pyarrow numpy pillow shapely scipy が必要)
座標: 原点は仙台駅の西。x=東(m), z=南(m), y=上。整数は10cm単位。
広げる前のデータ(build_plateau.py にかける前のもの)を渡すと、その中の建物と点ものは番号も形も変えず、外側だけを足す。"""
import time,sys,os,json,zlib,base64,math,random,collections,io,urllib.request
import numpy as np,shapely,shapely.wkb as wkb
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon
from shapely.ops import substring
from shapely.strtree import STRtree
from scipy import ndimage as nd
import pyarrow.parquet as pq
D=sys.argv[1];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','js','city-data.js')
random.seed(1)
LON,LAT=140.878,38.2605;KX=111320*math.cos(math.radians(LAT));KZ=111000
X0,X1,Z0,Z1=-4600,3200,-2300,2300;TS=200;GR=20;PAD=100      # 遊べる範囲, タイル, 標高の格子
P=lambda t:pq.read_table(f'{D}/{t}.parquet').to_pylist()
nm=lambda n:(n or {}).get('primary') if n else None
class Cells:                          # 大きな図形を100mのマスに分けて、近くだけを調べる
    def __init__(s,g,size=100):
        s.p=[];st=[(g,X0-PAD,Z0-PAD,X1+PAD,Z1+PAD)]
        while st:
            g,a,b,c,d=st.pop()
            if g.is_empty:continue
            if c-a<=size and d-b<=size:s.p+=polys(fix(g));continue
            if c-a>d-b:m=(a+c)/2;st+=[(shapely.clip_by_rect(g,a,b,m,d),a,b,m,d),(shapely.clip_by_rect(g,m,b,c,d),m,b,c,d)]
            else:m=(b+d)/2;st+=[(shapely.clip_by_rect(g,a,b,c,m),a,b,c,m),(shapely.clip_by_rect(g,a,m,c,d),a,m,c,d)]
        s.t=STRtree(s.p)
    def near(s,p):return shapely.union_all([s.p[i] for i in s.t.query(p)])
    def hit(s,p):return len(s.t.query(p,predicate='intersects'))>0
    def dist(s,p):i=s.t.nearest(p);return s.p[i].distance(p)
tf=lambda g:shapely.transform(g,lambda a:np.c_[(a[:,0]-LON)*KX,-(a[:,1]-LAT)*KZ])
def lonlat(x,z):return LON+x/KX,LAT-z/KZ
def readcity(f):
    t=open(f).read();import re;h=json.loads(re.search(r'export const head=(.*?);\n',t).group(1));a=np.frombuffer(zlib.decompress(base64.b64decode(re.search(r'data="(.*?)"',t).group(1))),'<i4' if h.get('i4') else '<i2')
    return h,{k:a[o:o+n].tolist() for k,(o,n) in h['sec'].items()}
OLD=readcity(sys.argv[2]) if len(sys.argv)>2 else None
if OLD:assert 'real' not in OLD[0],'build_plateau.py にかける前のデータを渡してください'
AREA=box(X0,Z0,X1,Z1);BIG=box(X0-PAD,Z0-PAD,X1+PAD,Z1+PAD)
polys=lambda g:[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>.3]
def fix(g):return g if g.is_valid else shapely.make_valid(g)

# ---------- 標高 ----------
Z=14;n2=2**Z
def tile(lon,lat):return (lon+180)/360*n2,(1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n2
from PIL import Image
a=tile(*lonlat(X0-900,Z0-900));b=tile(*lonlat(X1+900,Z1+900));tx0,ty0,tx1,ty1=int(a[0]),int(a[1]),int(b[0]),int(b[1])
M=np.zeros(((ty1-ty0+1)*256,(tx1-tx0+1)*256))
for ty in range(ty0,ty1+1):
    for tx in range(tx0,tx1+1):
        f=f'{D}/t{Z}_{tx}_{ty}.png'
        if not os.path.exists(f):urllib.request.urlretrieve(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{tx}/{ty}.png',f)
        q=np.asarray(Image.open(f).convert('RGB')).astype(float);M[(ty-ty0)*256:(ty-ty0+1)*256,(tx-tx0)*256:(tx-tx0+1)*256]=q[...,0]*256+q[...,1]+q[...,2]/256-32768
nx=(X1-X0+2*PAD)//GR+1;nz=(Z1-Z0+2*PAD)//GR+1
gx=np.arange(nx)*GR+X0-PAD;gz=np.arange(nz)*GR+Z0-PAD
px=np.array([(tile(*lonlat(x,0))[0]-tx0)*256 for x in gx]);py=np.array([(tile(*lonlat(0,z))[1]-ty0)*256 for z in gz])
# 衛星標高はビルの屋上を拾うので、広めの低い側の値をとってからならす
s=nd.percentile_filter(nd.gaussian_filter(M,1.5),25,size=17);s=nd.gaussian_filter(s,6)
H=nd.map_coordinates(s,np.meshgrid(py,px,indexing='ij'),order=1)
GF=f'{D}/ground.npy'                                                # build_ground.py が PLATEAU の建物から取り出した足元の実測標高
if os.path.exists(GF):
    from scipy.spatial import cKDTree
    Q=np.load(GF);Q=Q[(Q[:,0]>X0-700)&(Q[:,0]<X1+700)&(Q[:,1]>Z0-700)&(Q[:,1]<Z1+700)];Q=Q[Q[:,3]<9000];KT=cKDTree(Q[:,:2])
    dv=Q[:,2]-np.median(Q[KT.query(Q[:,:2],9)[1],2],1);Q=Q[abs(dv)<5];KT=cKDTree(Q[:,:2]);O=H
    GX,GZ_=np.meshgrid(gx,gz);xy=np.stack([GX,GZ_],-1).reshape(-1,2)
    raw=nd.gaussian_filter(M,1.6);smp=lambda x,z:nd.map_coordinates(raw,[np.interp(z,gz,py,left=None),np.interp(x,gx,px)],order=1)
    e=Q[:,2]-smp(np.clip(Q[:,0],gx[0],gx[-1]),np.clip(Q[:,1],gz[0],gz[-1]));e[(Q[:,0]<gx[0])|(Q[:,0]>gx[-1])|(Q[:,1]<gz[0])|(Q[:,1]>gz[-1])]=np.nan
    d,i=KT.query(xy,24);s_=np.maximum(16,d[:,3]*.9)[:,None];w=np.exp(-.5*(d/s_)**2)+1e-9
    # 建物の多い所: 近くの建物の足元に平らな面を当てはめる
    dx=(Q[i,0]-xy[:,:1])/50;dz=(Q[i,1]-xy[:,1:])/50;z=Q[i,2];A_=np.stack([np.ones_like(dx),dx,dz],-1);AtA=np.einsum('nki,nk,nkj->nij',A_,w,A_)+np.eye(3)*np.array([1e-6,.25,.25]);Zf=np.linalg.solve(AtA,np.einsum('nki,nk,nk->ni',A_,w,z)[...,None])[:,0,0]
    Zf=np.clip(Zf,z[:,:8].min(1)-2,z[:,:8].max(1)+2)
    # 建物のない所(山・公園・崖): 衛星標高に、まわりの建物でわかったずれを足す
    d,i=KT.query(xy,60);w=np.exp(-.5*(d/np.maximum(60,d[:,8:9]))**2)*np.isfinite(e[i]);Ze=smp(xy[:,0],xy[:,1])+(np.nan_to_num(e[i])*w).sum(1)/np.maximum(w.sum(1),1e-9)
    z=Q[i,2];n_=(d<170).sum(1);lo=np.where(np.arange(60)<np.maximum(n_,4)[:,None],z,np.inf).min(1);hi=np.where(np.arange(60)<np.maximum(n_,4)[:,None],z,-np.inf).max(1);b=n_>=8;Ze=np.where(b,np.clip(Ze,lo-3,hi+1.5),Ze)   # 街なかの空き地に残るビルのこぶを取る
    k=np.clip((d[:,1]-35)/65,0,1);k=k*k*(3-2*k);H=nd.gaussian_filter((Zf*(1-k)+Ze*k).reshape(nz,nx),.6)
    # 高さの基準は仙台駅。駅のまわりは手で組んだ駅舎に合わせて、もとの地形のまま
    R_=np.hypot(np.maximum(np.maximum(170-GX,GX-590),0),np.maximum(np.maximum(-130-GZ_,GZ_-270),0));H+=np.median((O-H)[(R_>0)&(R_<60)]);k=np.clip(R_/160,0,1);k=k*k*(3-2*k);print('ground',len(Q),'駅の境目のずれ',np.percentile((H-O)[(R_<20)],[5,50,95]).round(1));H=O*(1-k)+H*k
print('elev',H.min(),H.max(),H.shape)
G=np.stack(np.meshgrid(gx,gz),-1).reshape(-1,2);GP=shapely.points(G)

# ---------- 水 ----------
wat=[];
for x in P('water'):
    g=fix(tf(wkb.loads(x['geometry'])))
    if x['subtype'] in('river','water','pond') and 'olygon' in g.geom_type and g.intersects(BIG) and g.area>150:wat.append(g.intersection(BIG))
W=shapely.union_all(wat).simplify(1.5);river=shapely.union_all([p for p in polys(W) if p.area>9000]);
print('water',W.area,'river',river.area)
dist=shapely.distance(river,GP).reshape(nz,nx);ins=dist<=0
# 水面の高さ: 川の中の低い地形を周りへ広げてならす
low=nd.percentile_filter(H,10,size=5);wv=np.where(ins,low,0);ww=ins.astype(float)
num=nd.gaussian_filter(wv,9);den=nd.gaussian_filter(ww,9);WL=np.where(den>1e-5,num/np.maximum(den,1e-5),H)-5.5
tt=np.clip(dist/55,0,1);tt=tt*tt*(3-2*tt)
H=np.where(ins,WL-2.0,np.where(dist<55,np.maximum(WL+.9,0)*(1-tt)+H*tt,H))
pond=shapely.union_all([p for p in polys(W) if p.area<=9000]) if any(p.area<=9000 for p in polys(W)) else Polygon()
from scipy.interpolate import RegularGridInterpolator as RI
hf=RI((gz,gx),H,bounds_error=False,fill_value=None);h=lambda x,z:float(hf((z,x)))

# ---------- 道路 ----------
CL={'motorway':1,'trunk':1,'primary':2,'secondary':3,'tertiary':4,'unclassified':5,'residential':6,'service':7,'pedestrian':8}
WID={1:(14.5,10.5),2:(14.5,10.5),3:(13,9.5),4:(9.5,7),5:(6.4,5),6:(5.4,4.6),7:(3.8,3.8),8:(6,6)}
SIDE={1:4.5,2:4.5,3:4,4:3,5:1.6,6:0,7:0,8:0}
ARC=('クリスロード','名掛丁','マーブルロード','ぶらんど','サンモール','一番町四丁目')
segs=[];arc=[];paths=[];rails=[]
SG=P('segment')
for x in SG:
    g=tf(wkb.loads(x['geometry']));n=nm(x['names']);c=x['class']
    if not g.intersects(BIG):continue
    fl=x['road_flags'] or [];
    if x['subtype']=='rail':
        if c=='standard_gauge':
            tun=any('is_tunnel' in (f['values'] or []) for f in (x['rail_flags'] or []))
            if not tun:rails.append((g,n))
        continue
    if x['subtype']!='road':continue
    if n and any(k in n for k in ARC) and c in('pedestrian','footway','residential','unclassified','service'):arc.append((g,n));continue
    if c in('footway','path','cycleway') and g.length>25 and x['subclass'] not in('sidewalk','crosswalk') and not fl:paths.append(g);continue
    if c not in CL:continue
    if c=='service' and (g.length<30 or x['subclass'] in('parking_aisle','driveway')):continue
    ow=0
    for r in x['access_restrictions'] or []:
        w=r['when'] or {}
        if r['access_type']=='denied' and not r['between'] and not w.get('during'):
            if w.get('heading')=='backward' and not w.get('mode'):ow=1
            if w.get('heading')=='forward' and not w.get('mode'):ow=2
    if ow==2:g=g.reverse()
    L=g.length;cn=[(k['connector_id'],k['at'] if ow!=2 else 1-k['at']) for k in x['connectors']]
    rng=lambda key:[tuple(f['between'] or (0,1)) for f in fl if key in (f['values'] or [])]
    tun=rng('is_tunnel');tl=sum((b-a)*L for a,b in tun)
    if tl>260:continue
    br=rng('is_bridge')
    if ow==2:br=[(1-b,1-a) for a,b in br]
    segs.append(dict(g=g,c=CL[c],ow=bool(ow),n=n,cn=cn,br=br))
print('segs',len(segs),'arcade',len(arc),set(n for _,n in arc),'paths',len(paths),'rails',len(rails))
cnt=collections.Counter(k for s in segs for k,_ in s['cn'])
nodes={};NP=[];edges=[]
def node(key,p):
    if key not in nodes:nodes[key]=len(NP);NP.append((p.x,p.y))
    return nodes[key]
for i,s in enumerate(segs):
    g=s['g'];L=g.length
    cuts=[(0,None),(1,None)]+[(at,k) for k,at in s['cn']]
    m={}
    for at,k in cuts:
        at=round(at,5)
        if at not in m or k:m[at]=k
    for a_,b_ in s['br']:
        for v in(a_,b_):
            v=round(v,5);
            if not any(abs(v-q)*L<4 for q in m):m[v]=None
    ks=sorted(m);
    keep=[k for k in ks if k in(0,1) or (m[k] and cnt[m[k]]>1) or any(abs(k-round(v,5))*L<4 for r in s['br'] for v in r)]
    for a_,b_ in zip(keep,keep[1:]):
        if (b_-a_)*L<.6:continue
        q=substring(g,a_,b_,normalized=True)
        if q.geom_type!='LineString' or q.length<.3:continue
        mid=(a_+b_)/2;f=lambda v:m[v] or f's{i}_{v}'
        A=node(f(a_),Point(q.coords[0]));B=node(f(b_),Point(q.coords[-1]))
        if A==B and q.length<15:continue
        edges.append(dict(a=A,b=B,g=q,c=s['c'],ow=s['ow'],n=s['n'],br=any(u<=mid<=v for u,v in s['br'])))
# 範囲の外に出る道は切る
E2=[]
for e in edges:
    if AREA.covers(e['g']):E2.append(e);continue
    q=e['g'].intersection(AREA)
    for r in (q.geoms if hasattr(q,'geoms') else [q]):
        if r.geom_type!='LineString' or r.length<4:continue
        f=dict(e);f['g']=r;ps,pe=Point(r.coords[0]),Point(r.coords[-1])
        if ps.distance(Point(e['g'].coords[0]))>.5:NP.append((ps.x,ps.y));f['a']=len(NP)-1
        if pe.distance(Point(e['g'].coords[-1]))>.5:NP.append((pe.x,pe.y));f['b']=len(NP)-1
        E2.append(f)
edges=E2
def adj():
    A=collections.defaultdict(list)
    for i,e in enumerate(edges):
        if e:A[e['a']].append(i);A[e['b']].append(i)
    return A
# 坂: 20m格子では山肌に沿う道がでこぼこになる。道の勾配が限度をこえる所だけ、まわりの地面ごとなだらかにする
import scipy.sparse as sp,scipy.sparse.linalg as spl
def relax(H):
    AA=[];BB=[];LM=[];MID=[];EID=[]
    for q,e in enumerate(edges):
        if e['br'] or e['g'].length<4:continue
        L=e['g'].length;s=np.linspace(0,L,max(2,int(L/5)+1));P_=shapely.get_coordinates(shapely.line_interpolate_point(e['g'],s));j=2 if len(s)>2 else 1
        AA.append(P_[:-j]);BB.append(P_[j:]);dl=s[j]-s[0];LM.append(np.full(len(s)-j,dl));MID.append(np.full(len(s)-j,.08 if e['c']<=4 else .13 if e['c']<=6 else .18))
    A_=np.concatenate(AA);B_=np.concatenate(BB);dl=np.concatenate(LM);lim=np.concatenate(MID)*dl
    def W_(P_):                       # ゲームと同じ三角形の補間
        x=np.clip((P_[:,0]-gx[0])/GR,0,nx-1.001);z=np.clip((P_[:,1]-gz[0])/GR,0,nz-1.001);i=x.astype(int);j=z.astype(int);f=x-i;g=z-j;k=j*nx+i;u=f>=g;r=np.arange(len(k))
        return sp.csr_matrix((np.concatenate([np.where(u,1-f,1-g),np.where(u,f-g,g-f),np.where(u,g,f)]),(np.tile(r,3),np.concatenate([k,np.where(u,k+1,k+nx),k+nx+1]))),shape=(len(k),nx*nz))
    G_=W_(B_)-W_(A_);x0=H.ravel();x=x0.copy();XX,ZZ=np.meshgrid(gx,gz)
    fix=ins|((XX>150)&(XX<610)&(ZZ>-150)&(ZZ<290));Kd=sp.diags(np.where(nd.binary_dilation(fix),200.,.02).ravel())
    d1=lambda n:sp.diags([-np.ones(n-1),np.ones(n-1)],[0,1],shape=(n-1,n));Lp=sp.vstack([sp.kron(sp.eye(nz),d1(nx)),sp.kron(d1(nz),sp.eye(nx))]).tocsr();S_=Kd+.03*(Lp.T@Lp)
    pr=lambda t:print(t,'道の勾配%',np.percentile(np.abs(G_@x)/dl*100,[50,90,99,99.9,100]).round(1))
    pr('前');act=np.zeros(len(dl),bool)
    for it in range(14):
        d=G_@x;act|=np.abs(d)>lim;m=act;Ga=G_[m];t=np.clip(d[m],-lim[m]*.97,lim[m]*.97)
        M=(S_+8*(Ga.T@Ga)).tocsr();b=S_@x0+8*(Ga.T@t);x,_=spl.cg(M,b,x0=x,rtol=1e-6,maxiter=400,M=sp.diags(1/M.diagonal()))
    pr('後');print('地面の動き m',np.percentile(np.abs(x-x0),[50,90,99,100]).round(2));return x.reshape(nz,nx)
H=relax(H);hf=RI((gz,gx),H,bounds_error=False,fill_value=None)
# 橋: 端は地面、間はまっすぐ渡す
A=adj()
for it in range(1):
    hN={i:h(*NP[i]) for i in A};free={i for i in A if all(edges[k]['br'] for k in A[i]) and len(A[i])>1}
    for _ in range(300):
        for i in free:
            t=[(hN[edges[k]['a']+edges[k]['b']-i],1/max(1,edges[k]['g'].length)) for k in A[i]];hN[i]=sum(u*v for u,v in t)/sum(v for _,v in t)
for e in edges:
    if e['br']:
        g=e['g'];gap=max(hN[e['a']]+(hN[e['b']]-hN[e['a']])*t-h(*g.interpolate(t,normalized=True).coords[0]) for t in np.linspace(0,1,12))
        e['gap']=gap;e['cand']=gap>1.6 or g.intersects(river)
        if e['c']>=8 and not e['cand']:pass
        e['br']=e['cand']
# 次数2のつなぎ目をまとめる
ch=True
while ch:
    ch=False;A=adj()
    for nn,l in A.items():
        if len(l)!=2 or l[0]==l[1]:continue
        i,j=l;e,f=edges[i],edges[j]
        if not e or not f or e['c']!=f['c'] or e['ow']!=f['ow'] or e['br'] or f['br'] or e['n']!=f['n']:continue
        if e['b']!=nn:
            if e['ow'] :
                if f['b']!=nn:continue
                e,f=f,e;i,j=j,i
            else:e['g']=e['g'].reverse();e['a'],e['b']=e['b'],e['a']
        if f['a']!=nn:
            if f['ow']:continue
            f['g']=f['g'].reverse();f['a'],f['b']=f['b'],f['a']
        if e['b']!=nn or f['a']!=nn or e['a']==f['b']:continue
        e['g']=LineString(list(e['g'].coords)+list(f['g'].coords)[1:]);e['b']=f['b'];edges[j]=None;ch=True
        A[e['b']]=[i if k==j else k for k in A[e['b']]];A[nn]=[]
edges=[e for e in edges if e]
# 孤立した切れ端を捨てる(最大の連結成分だけ残す)
par={}
def fd(x):
    while par.setdefault(x,x)!=x:par[x]=par[par[x]];x=par[x]
    return x
for e in edges:par[fd(e['a'])]=fd(e['b'])
cc=collections.Counter(fd(e['a']) for e in edges);root=cc.most_common(1)[0][0];edges=[e for e in edges if fd(e['a'])==root]
for e in edges:e['g']=e['g'].simplify(.35)

# ---------- 建物 ----------
raw=[]
for x in P('building'):
    g=fix(tf(wkb.loads(x['geometry'])));
    for p in polys(g):
        if p.area<14 or not AREA.contains(p.centroid) or x['class'] in('roof','carport','garage','shed') or x['is_underground']:continue
        raw.append((Polygon(p.exterior),x,p))
T=STRtree([r[0] for r in raw])
def clear(g):                       # 道の中心から建物までの余裕
    q=[g.interpolate(t,normalized=True) for t in(.12,.3,.5,.7,.88)]
    i,d=T.query_nearest(q,return_distance=True,all_matches=False);return float(np.percentile(d,30))
for e in edges:
    w=WID[e['c']][1 if e['ow'] else 0];s=SIDE[e['c']];n=e['n'] or ''
    if e['c']<=4 and any(k in n for k in('東二番丁','青葉通','広瀬通','駅前通','愛宕上杉')):w=max(w,12 if e['ow'] else 17);s=5
    if '国分町通' in n:w,s=6,2.5
    cl=clear(e['g'])
    if e['c']<=6 and not e['br']:
        if cl<w/2+s:s=max(0 if e['c']>4 else 1.6,min(s,cl-w/2))
        if cl<w/2+s:w=max(4.2,min(w,2*(cl-s)))
    if e['c']==6 and cl>5.2:s=1.4
    e['w']=round(w,1);e['s']=round(max(0,s),1)
rd=[e['g'].buffer(e['w']/2,quad_segs=3,cap_style='round') for e in edges if not e['br'] and e['c']!=8]
R=shapely.set_precision(shapely.union_all(rd).buffer(3,quad_segs=2).buffer(-3,quad_segs=2),.1)
R=R.intersection(AREA)
SW=shapely.union_all([e['g'].buffer(e['w']/2+e['s'],quad_segs=3,cap_style='round') for e in edges if e['s']>.3 and not e['br']])
SW=shapely.set_precision(SW,.1).difference(R).intersection(AREA)
AR=shapely.union_all([g.buffer(5,cap_style='flat') for g,_ in arc]+[e['g'].buffer(e['w']/2,quad_segs=2) for e in edges if e['c']==8 and not e['br']]+[g.buffer(1.1,quad_segs=1) for g in paths if AREA.intersects(g)])
AR=shapely.set_precision(AR,.1).difference(R.union(SW)).intersection(AREA)
hard=R.union(SW).union(AR);print('t',time.process_time());print('road',R.area,'side',SW.area,'pave',AR.area)
RC=Cells(R);HB=[]
zone=Point(-690,-430)
dens=STRtree([r[0].centroid for r in raw if (r[1]['num_floors'] or 0)>=5])
arcU=shapely.union_all([g for g,_ in arc]);
for p,x,orig in raw:
    a=p.area;ov=0
    if RC.hit(p):
        rn=RC.near(p);ov=rn.intersection(p).area/a
        if ov>.3:continue
        q=polys(p.difference(rn.buffer(.3)));
        if not q:continue
        p=max(q,key=lambda k:k.area)
        if p.area<14:continue
        p=Polygon(p.exterior)
    n=nm(x['names']) or '';fl=x['num_floors'];ht=x['height'] or (fl*3.4+(1.2 if fl>3 else .6) if fl else 0);c=x['class']
    big=len(dens.query(p.centroid.buffer(90)))
    if not ht:
        if a<130 and big<14:ht=random.choice([6.4,6.8,7.2,7.2,4.2])
        elif big>=14:ht=random.choice([3,4,5,6,7,8,9])*3.4+1 if a>70 else random.choice([2,3,4])*3.4
        else:ht=random.choice([2,3,3,4])*3.4+.5
    # 種類 0:住宅 1:マンション 2:オフィス(窓帯) 3:ガラスの高層 4:雑居ビル 5:工場・倉庫・体育館 6:学校・公共 7:寺社 8:駅
    if c in('temple','shrine','religious') or any(k in n for k in('神社','寺','瑞鳳殿','本堂')) and ht<16:t=7
    elif c in('house','detached','residential','semidetached_house','bungalow') and ht<12:t=0
    elif c in('apartments','dormitory') or 'マンション' in n:t=1
    elif c in('school','university','hospital','government','public','civic','college','kindergarten'):t=6
    elif c in('industrial','warehouse','hangar','service','grandstand','stadium','parking'):t=5
    elif c in('train_station','transportation'):t=8
    elif ht>62:t=3
    elif c in('office',) or ht>32:t=2
    elif c is None and a<150 and ht<9 and big<10:t=0
    elif ht>10 or c in('retail','commercial','hotel') or big>=10:t=4 if a<700 else 2
    else:t=0 if a<170 else 5
    q=p.simplify(.6 if a<400 else .9)
    if q.geom_type!='Polygon' or not q.is_valid or q.is_empty:q=p.convex_hull.simplify(.6)
    q=shapely.set_precision(q,.1);q=polys(q)
    if not q:continue
    q=max(q,key=lambda k:k.area);xy=list(shapely.geometry.polygon.orient(Polygon(q.exterior)).exterior.coords)[:-1]
    if len(xy)<3 or len(xy)>220:continue
    HB.append(dict(p=xy,t=t,h=ht,n=n,c=q.centroid,poly=q))
json.dump([[[list(map(float,v)) for v in p.exterior.coords[:-1]],x['num_floors'],x['height'],x['class'],nm(x['names'])] for p,x,o in raw],open(f'{D}/osm_b.json','w'),ensure_ascii=False)   # build_plateau.py が、測量のあとに建て替わった建物を見つけるのに使う
print('buildings',len(HB),collections.Counter(b['t'] for b in HB),'verts',sum(len(b['p']) for b in HB))

HO=[]
if OLD:                             # 前からある建物はそのまま。地図から作り直した分は、前の範囲の外だけ使う
    a=OLD[1]['B'];i=0;OA=box(*OLD[0]['b'])
    while i<len(a):
        n,t,ht=a[i:i+3];i+=3;xy=np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10;i+=2*n;q=Polygon(xy);k=len(HO)
        if t!=9 and RC.hit(q) and not OA.buffer(-60).contains(q) and RC.near(q).intersection(q).area>.3*q.area:t=9;xy=xy[:3];ht=0;print('道に重なる端の建物を外す',k)
        HO.append(dict(p=[tuple(v) for v in xy.tolist()],t=t,h=ht/10,n=OLD[0]['bn'].get(str(k),''),c=q.centroid,poly=q))
    OT_=STRtree([b['poly'].buffer(0) for b in HO]);kp=[]
    for b in HB:
        x=sum(HO[j]['poly'].buffer(0).intersection(b['poly']).area for j in OT_.query(b['poly'],'intersects'))
        if not OA.contains(b['c']) and x<.25*b['poly'].area:kp.append(b)
    HB=kp;print('前からの建物',len(HO),'足した建物',len(HB))

# ---------- 地面の色分け ----------
grass=[];forest=[];park=[];lot=[];pitch=[]
for x in P('land_use'):
    g=fix(tf(wkb.loads(x['geometry'])))
    if 'olygon' not in g.geom_type or not g.intersects(AREA):continue
    if x['subtype'] in('park',) or x['class'] in('garden','grass','golf_course'):park.append(g)
    elif x['class'] in('pitch','track'):pitch.append(g)
    elif x['subtype']=='cemetery':lot.append(g)
for x in P('land'):
    g=fix(tf(wkb.loads(x['geometry'])))
    if 'olygon' not in g.geom_type or not g.intersects(AREA):continue
    if x['subtype']=='forest':forest.append(g)
    elif x['subtype'] in('grass','shrub','wetland'):grass.append(g)
bank=river.buffer(38)
FO=shapely.union_all(forest);GR_=shapely.union_all(grass+park+[bank]);PI=shapely.union_all(pitch)
infra=P('infrastructure');PK=shapely.union_all([fix(tf(wkb.loads(x['geometry']))) for x in infra if x['class']=='parking' and 'olygon' in wkb.loads(x['geometry']).geom_type])
print('t land',time.process_time())
cut=lambda g,*m:shapely.set_precision(g,.1).difference(shapely.union_all([shapely.set_precision(k,.1) for k in m])).intersection(AREA)
W=shapely.set_precision(W,.1)
L={0:R,1:SW,2:AR,3:cut(W,Polygon()),4:cut(PI,hard,W),5:cut(FO,hard,W,PI),6:cut(GR_,hard,W,PI,FO),7:cut(PK,hard,W,PI,FO,GR_)}
# タイルごとに切る
lay=collections.defaultdict(list)
for k,g in L.items():
    for j in range((Z1-Z0)//TS):
        row=shapely.clip_by_rect(g,X0,Z0+j*TS,X1,Z0+j*TS+TS)
        for i in range((X1-X0)//TS):
            for r in polys(fix(shapely.clip_by_rect(row,X0+i*TS,Z0+j*TS,X0+i*TS+TS,Z0+j*TS+TS))):
                if k!=0:r=shapely.simplify(r,.25)
                else:r=shapely.simplify(r,.12)
                for p in polys(r):
                    if p.area<(1 if k<3 else 6):continue
                    p=shapely.geometry.polygon.orient(p);lay[j*((X1-X0)//TS)+i].append((k,[list(p.exterior.coords)[:-1]]+[list(q.coords)[:-1] for q in p.interiors if Polygon(q).area>.6]))
print('poly verts',sum(len(r) for v in lay.values() for _,rs in v for r in rs))

print('t',time.process_time())
# ---------- 点もの ----------
HC=Cells(hard);bT=STRtree([b['poly'].buffer(0) for b in HO+HB])
def free(p,m=.8):return not len(bT.query(p.buffer(m),predicate='intersects'))
pts=collections.defaultdict(list)
for x in P('land'):
    g=tf(wkb.loads(x['geometry']))
    if x['class']=='tree' and AREA.contains(g) and free(g) and not RC.hit(g):pts['tree'].append((g.x,g.y))
    if x['class']=='tree_row':
        for d in np.arange(2,g.length,8):
            q=g.interpolate(d)
            if AREA.contains(q) and free(q) and not RC.hit(q):pts['tree'].append((q.x,q.y))
have=STRtree(shapely.points(pts['tree']))
# 地図に木がない大通りにはケヤキの並木を足す
BIGT=('定禅寺通','青葉通','広瀬通','東二番丁','晩翠通','愛宕上杉','宮城野通','五橋通','北四番丁','西公園通','榴岡','新寺通','南町通')
add=[]
for e in edges:
    if e['c']<=4 and any(k in (e['n'] or '') for k in BIGT) and not e['br'] and e['g'].length>18:
        off=e['w']/2+1.1
        for sg in(1,-1):
            try:l=e['g'].parallel_offset(off,'left' if sg>0 else 'right')
            except Exception:continue
            if l.is_empty or l.geom_type!='LineString':continue
            for d in np.arange(9,l.length-9,14):
                q=l.interpolate(d)
                if not RC.hit(q) and free(q,1.4) and not len(have.query(q.buffer(6))):add.append((q.x,q.y))
pts['tree']+=add
# 森と公園
for g,step,lab in((L[5],8.5,'wood'),(L[6].difference(bank),17,'park')):
    for p in polys(g):
        shapely.prepare(p);x0,z0,x1,z1=p.bounds;c=[]
        for x in np.arange(x0,x1,step):
            for z in np.arange(z0,z1,step):c.append((x+random.uniform(-.4,.4)*step,z+random.uniform(-.4,.4)*step))
        if not c:continue
        ok=shapely.contains(p,shapely.points(c))
        for q,o in zip(c,ok):
            if o and free(Point(q),1.5) and not HC.hit(Point(q).buffer(1.5)):pts[lab].append(q)
sig=[]
for x in infra:
    if x['class'] in('vending_machine','bus_stop','bench','post_box','traffic_signals'):
        g=tf(wkb.loads(x['geometry']))
        if g.geom_type!='Point' or not AREA.contains(g):continue
        if x['class']=='traffic_signals':sig.append((g.x,g.y))
        elif free(g,.5) and not RC.hit(g):pts[x['class']].append((g.x,g.y))
if OLD:                             # 木やベンチも、前の範囲の中は前のまま
    for k in set(pts)|{k[2:] for k in OLD[1] if k.startswith('p_')}:
        v=OLD[1].get('p_'+k,[]);v=[(v[i]/10,v[i+1]/10) for i in range(0,len(v),2)]
        pts[k]=[w for w in v if OA.buffer(-8).contains(Point(w)) or not RC.hit(Point(w))]+[w for w in pts[k] if not OA.contains(Point(w))]
print({k:len(v) for k,v in pts.items()},'signals',len(sig))
# 信号: 近い交差点をひとまとめに
A=adj();big_=[i for i in A if len(A[i])>=3 and min(edges[k]['c'] for k in A[i])<=4]
sg={}
bt=STRtree(shapely.points([NP[i] for i in big_]))
for s_ in sig:
    for k in bt.query(Point(s_).buffer(26)):
        i=big_[k]
        if Point(NP[i]).distance(Point(s_))<26 and sum(edges[q]['c']<=5 for q in A[i])>=2:sg[i]=1
cl={}
def ff(x):
    while cl[x]!=x:x=cl[x]
    return x
S_=list(sg);cl={i:i for i in S_}
for i in S_:
    for k in S_:
        if i<k and math.dist(NP[i],NP[k])<34:cl[ff(i)]=ff(k)
ids={}
for i in S_:sg[i]=ids.setdefault(ff(i),len(ids)+1)
print('signal nodes',len(sg),'clusters',len(ids))

# ---------- 書き出し ----------
sec={};blob=bytearray()
def put(name,arr):
    a=np.asarray(arr,dtype='<i4');global blob
    sec[name]=[len(blob)//4,len(a)];blob+=a.tobytes()
q=lambda v:int(round(v*10))
def delta(a2):                       # 行ごとの差分にすると圧縮がよく効く
    a2=np.round(a2*100).astype(int);return np.diff(a2,axis=1,prepend=0).reshape(-1)
put('H',delta(H));put('W',delta(np.clip(WL,-50,300)))
NTX=(X1-X0)//TS;order=sorted(HB,key=lambda b:(int((b['c'].y-Z0)//TS)*NTX+int((b['c'].x-X0)//TS)))
order=HO+order;o=[];names=dict(OLD[0]['bn']) if OLD else {}
for i,b in enumerate(order):
    if i<len(HO):pass
    elif b['n'] and b['h']>40 or any(k in b['n'] for k in('県庁','瑞鳳殿','駅')):names[i]=b['n']
    o+=[len(b['p']),b['t'],q(b['h'])];lx=lz=0
    for x,z in b['p']:X,Z_=q(x),q(z);o+=[X-lx,Z_-lz] if lx or lz else [X,Z_];lx,lz=X,Z_
put('B',o)
o=[]
for t in sorted(lay):
    for k,rs in lay[t]:
        o+=[t,k,len(rs)]
        for r in rs:
            o.append(len(r));lx,lz=0,0
            for i,(x,z) in enumerate(r):X,Z_=q(x),q(z);o+=[X,Z_] if i==0 else [X-lx,Z_-lz];lx,lz=X,Z_
put('P',o)
used=sorted({e['a'] for e in edges}|{e['b'] for e in edges});re_={v:i for i,v in enumerate(used)}
o=[]
for i in used:o+=[q(NP[i][0]),q(NP[i][1]),sg.get(i,0)]
put('N',o)
RN=[''];ri={'':0};o=[]
for e in edges:
    n=(e['n'] or '').split('（')[0].split('(')[0]
    if any(k in (e['n'] or '') for k in('定禅寺通',)):n='定禅寺通'
    if n not in ri:ri[n]=len(RN);RN.append(n)
    c=list(e['g'].coords);o+=[re_[e['a']],re_[e['b']],e['c'],int(e['ow'])|(2 if e['br'] else 0),q(e['w']),q(e['s']),ri[n],len(c)]
    for x,z in c:o+=[q(x),q(z)]
put('E',o)
for k,v in pts.items():put('p_'+k,[w for x,z in v for w in(q(x),q(z))])
def lines(L_):
    o=[]
    for g in L_:
        g=g.intersection(AREA)
        for r in (g.geoms if hasattr(g,'geoms') else [g]):
            if r.geom_type!='LineString' or r.length<8:continue
            c=list(r.simplify(.4).coords);o.append(len(c));o+=[q(w) for p in c for w in p]
    return o
put('A',lines([shapely.line_merge(shapely.union_all([g for g,_ in arc]))]));put('T',lines([shapely.line_merge(shapely.union_all([g for g,_ in rails]))]))
head=dict(i4=1,b=[X0,Z0,X1,Z1],ts=TS,gr=GR,pad=PAD,nx=nx,nz=nz,n0=OLD[0].get('n0',len(HO)) if OLD else len(HB),sec=sec,rn=RN,bn=names)
z=zlib.compress(bytes(blob),9);txt=base64.b64encode(z).decode()
open(OUT,'w').write('// 自動生成: tools/build_city.py  地図 © OpenStreetMap contributors, Overture Maps Foundation (ODbL) / 建物の一部 Microsoft ほか / 標高 Terrain Tiles (AWS)\nexport const head='+json.dumps(head,ensure_ascii=False,separators=(',',':'))+';\nexport const data="'+txt+'";\n')
print('out',os.path.getsize(OUT),'raw',len(blob),{k:v[1]*2 for k,v in sec.items()},'edges',len(edges),'nodes',len(used),'bridges',sum(e['br'] for e in edges))
# 確認用の絵
from PIL import Image,ImageDraw
im=Image.new('RGB',((X1-X0)//2,(Z1-Z0)//2),'#b9b6ae');d=ImageDraw.Draw(im);K=lambda c:[((x-X0)/2,(z-Z0)/2) for x,z in c]
col=['#555','#ddd','#e8c9a0','#4a8ab0','#c9a66b','#3c6b35','#7da35a','#8a8a8a']
for v in lay.values():
    for k,rs in v:
        d.polygon(K(rs[0]),fill=col[k])
for b in HO+HB:d.polygon(K(b['p']),fill=['#a56','#c96','#69c','#3ad','#c4c','#777','#cc6','#f22','#0f0','#000'][b['t']])
for e in edges:
    if e['br']:d.line(K(e['g'].coords),fill='#f0f',width=5)
for g,_ in rails:d.line(K(g.coords),fill='#000',width=2)
for g,_ in arc:d.line(K(g.coords),fill='#ff0',width=3)
for i in sg:x,z=K([NP[i]])[0];d.ellipse((x-3,z-3,x+3,z+3),fill='#f80')
im.save(f'{D}/overview.png')
hm=((H-H.min())/(H.max()-H.min())*255).astype('uint8');Image.fromarray(hm).resize((nx*4,nz*4)).save(f'{D}/height.png')
