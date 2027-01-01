"""国土交通省 PLATEAU「3D都市モデル 仙台市(2024年度)」から、建物を実物の形にする。build_city.py のあとに1回だけ動かす。
使い方: python3 build_plateau.py <3D Tiles(b3dm)のフォルダー> <元の city-data.js> [広げる前の完成した city-data.js] [build_city.py が書く osm_b.json]
    3つ目を渡すと、後ろに足した建物の番号も前と同じにそろえる(看板や店の並びが変わらない)
 1. 建物の輪郭と高さを実測に差し替える (番号は変えない。地図にない建物は後ろに足す)
 2. 中心部(LOD2)は立体の形を a/real.bin に、壁と屋根の写真を正面向きに直して a/real_*.webp に詰める
 3. 壁ごとに写真から 壁の色・窓の色・階の高さ・窓の間隔 を読み取る (近くで見るときの描き直しに使う)
"""
import sys,os,glob,struct,json,io,math,re,zlib,base64,collections
import numpy as np,shapely,DracoPy,cv2
from shapely.geometry import Polygon,LineString,Point
from shapely.strtree import STRtree
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
Image.MAX_IMAGE_PIXELS=None
KX=111320*math.cos(math.radians(38.2605));DX,DZ=.63,.23          # 地図とのずれ(中央値)
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');AREA=(-4600,-2300,3200,2300)
PPM,RPM,AT=3.4,2.45,4096                                           # 写真の細かさ(画素/m) 壁, 屋根 / 1枚の大きさ
KEEP={14407,14424,13424,14394,14397,15258,11618}                  # 駅まわりなど、手で作った建物

def load(f):
    d=open(f,'rb').read();_,_,_,a,b,c,e=struct.unpack('<4s6I',d[:28]);g=28+a+b+c+e
    jl=struct.unpack('<I',d[g+12:g+16])[0];G=json.loads(d[g+20:g+20+jl]);B=d[g+28+jl:];ft=json.loads(d[28:28+a]);bt=json.loads(d[28+a+b:28+a+b+c])
    ctr=np.array(G.get('extensions',{}).get('CESIUM_RTC',{}).get('center') or ft.get('RTC_CENTER') or [0,0,0],float)
    bv=lambda i:B[G['bufferViews'][i].get('byteOffset',0):][:G['bufferViews'][i]['byteLength']];out=[]
    for me in G['meshes']:
        for p in me['primitives']:
            x=p['extensions']['KHR_draco_mesh_compression'];M=DracoPy.decode(bv(x['bufferView']));A={q['unique_id']:q for q in M.attributes}
            ga=lambda n:np.asarray(A[x['attributes'][n]]['data']) if n in x['attributes'] else None
            P=ga('POSITION').astype(float);t=G['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorTexture')
            if t:
                q=G['textures'][t['index']];q=q['source'] if 'source' in q else q['extensions']['EXT_texture_webp']['source'];t=G['images'][q]['bufferView']
            out.append((geo(np.stack([P[:,0],-P[:,2],P[:,1]],1)+ctr),ga('TEXCOORD_0'),ga('_BATCHID').astype(int).ravel(),np.asarray(M.faces).reshape(-1,3),t))
    return ft['BATCH_LENGTH'],bt,out,bv
def geo(E):
    a=6378137.;f=1/298.257223563;e2=f*(2-f);b=a*(1-f);x,y,z=E.T;p=np.hypot(x,y);t=np.arctan2(z*a,p*b);ep=(a*a-b*b)/b/b
    la=np.arctan2(z+ep*b*np.sin(t)**3,p-e2*a*np.cos(t)**3);lo=np.arctan2(y,x);N=a/np.sqrt(1-e2*np.sin(la)**2)
    return np.stack([(np.degrees(lo)-140.878)*KX+DX,p/np.cos(la)-N,-(np.degrees(la)-38.2605)*111000+DZ],1)
def outline(T):
    c=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);l=np.linalg.norm(c,axis=1)+1e-9;t=[Polygon(k[:,[0,2]]) for k in T[abs(c[:,1])/l>.05]]
    t=[k.buffer(.02,join_style='mitre') for k in t if k.area>.005]
    if not t:return None
    g=shapely.make_valid(shapely.union_all(t).buffer(-.02,join_style='mitre'));g=[k for k in (g.geoms if hasattr(g,'geoms') else [g]) if k.geom_type=='Polygon' and k.area>8]
    return Polygon(max(g,key=lambda k:k.area).exterior) if g else None
def stage1(f):
    n,bt,o,_=load(f);out=[];P=[[] for _ in range(n)]
    for X,uv,bid,I,t in o:
        b=bid[I[:,0]];od=np.argsort(b,kind='stable');I=I[od];s=np.searchsorted(b[od],np.arange(n+1))
        for i in range(n):
            if s[i+1]>s[i]:P[i].append((X[I[s[i]:s[i+1]]],t is not None))
    for i in range(n):
        if not P[i]:continue
        T=np.concatenate([p[0] for p in P[i]]);x,y,z=T[...,0],T[...,1],T[...,2]
        if x.max()<AREA[0] or x.min()>AREA[2] or z.max()<AREA[1] or z.min()>AREA[3]:continue
        g=outline(T)
        if g and AREA[0]<g.centroid.x<AREA[2] and AREA[1]<g.centroid.y<AREA[3]:out.append(dict(f=f,i=i,p=g,z0=y.min(),h=y.max()-y.min(),mh=bt['bldg:measuredHeight'][i] if isinstance(bt['bldg:measuredHeight'],list) else None,tex=any(p[1] for p in P[i]),name=(bt.get('gml:name')or[None]*n)[i] or '',id=bt['gml_id'][i],cls=(bt.get('bldg:class')or[None]*n)[i]))
    return out

# ---------- 写真の壁を正面向きに直し、窓の並びを読む ----------
def period(p,lo,hi,d):                                            # 並びの間隔と位相。p=明暗の列, d=画素/m
    p=p-cv2.GaussianBlur(p.reshape(-1,1),(1,0),sigmaX=.1,sigmaY=hi*d*.6).ravel() if len(p)>8 else p
    n=len(p);v=(p*p).mean()
    if n<lo*d*1.8 or v<1e-6:return 0,0,0
    b=(0,0,0);x=np.arange(n)/d
    for T in np.arange(lo,min(hi,n/d/1.8)+.01,.05):
        c=(p*np.exp(-2j*np.pi*x/T)).mean();s=abs(c)**2*2/v
        if s>b[0]:b=(s,T,(np.angle(c)/2/np.pi)%1)                 # 位相: 明るい所の中心
    s,T,a=b;return s,T,(-a)%1
def srgb(c):return tuple(int(np.clip(v,0,255)) for v in c)
def analyse(im,m,H,W):
    """im: 上が壁の上端。戻り: 様式, 窓間隔, 窓位相, 階高, 階位相, 壁色, 窓色"""
    ok=m>0;L=im.astype(np.float32)@np.array([.3,.59,.11],np.float32)
    if ok.sum()<12:c=im.reshape(-1,3).mean(0) if im.size else np.array([150,150,150]);return 0,3.2,0,3.5,0,c,c*.4
    lo,hi=np.percentile(L[ok],[8,88]);wc=im[ok&(L>=np.percentile(L[ok],55))].mean(0);dc=im[ok&(L<=np.percentile(L[ok],18))].mean(0);con=hi-lo;med=np.median(L[ok])
    h,w=L.shape
    if W<3 or H<6 or con<14:return 0,3.2,0,3.5,0,im[ok].mean(0),dc
    k=max(1,h-int(4*PPM)) if H>9 else h;A=np.where(ok,L,med)[:k]                 # 1階は車や木でつぶれているので使わない
    # 下から数えた高さにそろえる
    r=A.mean(1)[::-1];off=(h-k)/PPM;sf,fh,fp=period(r,2.7,5.2,PPM);fp=(fp+off/fh)%1 if fh else 0
    sc,cw,cp=period(A.mean(0),1.6,7.5,PPM)
    st=0
    if sf>.16 and sc>.16:st=1
    elif sf>.16:st=2
    elif sc>.2:st=4
    elif med<96 and con<60:st=3
    elif con>40:st=1
    if not fh or sf<.1:fh,fp=3.6,0.
    if not cw or sc<.1:cw,cp=3.2,0.
    return st,cw,cp,fh,fp,wc,dc
def stage2(a):
    f,want,near=a;n,bt,o,bv=load(f);W=[]
    for X,uv,bid,I,t in o:
        if t is None:continue
        im=np.asarray(Image.open(io.BytesIO(bv(t))).convert('RGB'));sz=np.array([im.shape[1],im.shape[0]]);b=bid[I[:,0]]
        for i in np.unique(b):
            if i not in want:continue
            F=I[b==i];T=X[F];U=uv[F]*sz-.5;z0=want[i];c=np.cross(T[:,1]-T[:,0],T[:,2]-T[:,0]);A=np.linalg.norm(c,axis=1);g=A>.02;F,T,U,c=F[g],T[g],U[g],c[g]/A[g,None]
            g=c[:,1]>-.35;T,U,c=T[g],U[g],c[g];wl=abs(c[:,1])<.3
            if not len(T):continue
            # 同じ面の三角をまとめる。屋根は棟ごとに1枚
            key=[];pl=[]
            for j in range(len(T)):
                if not wl[j]:key.append((-1,0));continue
                nh=c[j,[0,2]]/np.linalg.norm(c[j,[0,2]]);cc=T[j][:,[0,2]].mean(0)
                for q,(n0,c0) in enumerate(pl):
                    if n0@nh>.998 and abs((cc-c0)@n0)<.3:key.append((q,0));break
                else:key.append((len(pl),0));pl.append((nh,cc))
            grp=collections.defaultdict(list)
            for j,k in enumerate(key):grp[k].append(j)
            for k,J in grp.items():
                t3=T[J];u3=U[J];nn=c[J].mean(0)
                if k[0]>=0:
                    nn[1]=0;nn/=np.linalg.norm(nn)+1e-9;tx,tz=nn[2],-nn[0]           # 外から見て右
                    s=t3[...,0]*tx+t3[...,2]*tz;v=t3[...,1]-z0;s0,s1=s.min(),s.max();v0,v1=max(0,v.min()),v.max();d=PPM;hid=0
                    mx=(s0+s1)/2;dd=(t3[...,0]*nn[0]+t3[...,2]*nn[2]).mean();q=[(tx*e+nn[0]*(dd+1.),tz*e+nn[2]*(dd+1.)) for e in (s0+(s1-s0)*r for r in(.1,.3,.5,.7,.9))]
                    hid=all(any(h>v1-1.5 and p.contains(Point(e)) for p,h in near[i]) for e in q)
                else:s=t3[...,0];v=-t3[...,2];s0,s1,v0,v1=s.min(),s.max(),v.min(),v.max();d=RPM;hid=0
                w=s1-s0;h=v1-v0
                if w<.05 and h<.05:continue
                pw,ph=max(2,int(math.ceil(w*d))),max(2,int(math.ceil(h*d)));
                if hid or pw*ph<10:pw=ph=2;hid=1
                pw,ph=min(pw,1600),min(ph,1600)
                D=np.stack([(s-s0)/max(w,.01)*(pw-1),(v1-v)/max(h,.01)*(ph-1)],-1);R=np.zeros((ph,pw,3),np.uint8);M=np.zeros((ph,pw),np.uint8)
                if hid:cc=u3.reshape(-1,2).mean(0).round().astype(int);R[:]=im[np.clip(cc[1],0,sz[1]-1),np.clip(cc[0],0,sz[0]-1)];M[:]=255
                else:
                    for q,uu in zip(D.astype(np.float32),u3.astype(np.float32)):
                        x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int)+1;x0,y0=max(0,x0),max(0,y0);x1,y1=min(pw,x1),min(ph,y1)
                        if x1<=x0 or y1<=y0 or abs((q[1]-q[0])[0]*(q[2]-q[0])[1]-(q[1]-q[0])[1]*(q[2]-q[0])[0])<1e-3:continue
                        a0=np.floor(uu.min(0)).astype(int)-2;a1=np.ceil(uu.max(0)).astype(int)+3;a0=np.clip(a0,0,sz-1);a1=np.clip(a1,1,sz)
                        src=im[a0[1]:a1[1],a0[0]:a1[0]]
                        if not src.size:continue
                        P=cv2.getAffineTransform(q-np.float32([x0,y0]),uu-a0.astype(np.float32))
                        r=cv2.warpAffine(src,P,(int(x1-x0),int(y1-y0)),flags=cv2.INTER_LINEAR|cv2.WARP_INVERSE_MAP,borderMode=cv2.BORDER_REPLICATE)
                        mk=np.zeros((y1-y0,x1-x0),np.uint8);cv2.fillConvexPoly(mk,np.round(q-[x0,y0]).astype(np.int32),255);cv2.polylines(mk,[np.round(q-[x0,y0]).astype(np.int32)],True,255,2)
                        R[y0:y1,x0:x1][mk>0]=r[mk>0];M[y0:y1,x0:x1]|=mk
                    if (M==0).any() and (M>0).any():
                        _,lab=cv2.distanceTransformWithLabels((M==0).astype(np.uint8),cv2.DIST_L2,3,labelType=cv2.DIST_LABEL_PIXEL);ys,xs=np.nonzero(M);lut=np.zeros((lab.max()+1,3),np.uint8);lut[lab[ys,xs]]=R[ys,xs];R=np.where(M[...,None]>0,R,lut[lab])
                st=(-1,3.2,0,3.5,0,R.reshape(-1,3).mean(0),np.array([60,60,60])) if k[0]<0 else analyse(R,M,h,w)
                if k[0]>=0:st=(*st[:4],(st[4]+v0/st[3])%1,*st[5:])
                Y=t3.copy();Y[...,1]-=z0
                W.append(dict(f=f,i=int(i),T=Y,D=D,R=R,n=nn if k[0]>=0 else None,cn=c[J],s=s-s0,v=v if k[0]>=0 else v,v0=v0,st=st,hid=hid,az=math.degrees(math.atan2(nn[0],nn[2]))%360))
    return W

if __name__=='__main__':
    F=sorted(glob.glob(sys.argv[1]+'/*/*.b3dm'));ex=ProcessPoolExecutor(4);S={}
    for z in ex.map(stage1,F):
        for r in z:
            if r['id'] not in S or r['tex']:S[r['id']]=r
    S=list(S.values());print('実測の建物',len(S),'立体',sum(r['tex'] for r in S))
    # ---- 街のデータを開く ----
    src=open(sys.argv[2]).read();head=json.loads(re.search(r'export const head=(.*?);\n',src).group(1));assert 'real' not in head,'もう差し替え済みです。build_city.py からやり直してください'
    A=np.frombuffer(zlib.decompress(base64.b64decode(re.search(r'data="(.*?)"',src).group(1))),'<i4' if head.get('i4') else '<i2');sec={k:A[o:o+n].tolist() for k,(o,n) in head['sec'].items()}
    B=[];a=sec['B'];i=0
    while i<len(a):
        n,t,h=a[i:i+3];i+=3;d=np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10;i+=2*n;B.append([d,t,h/10])
    rd=[];a=sec['E'];i=0
    while i<len(a):
        e=a[i:i+8];i+=8;n=e[7];p=np.array(a[i:i+2*n]).reshape(-1,2)/10;i+=2*n
        if not e[3]&2 and e[2]!=8 and len(p)>1:rd.append(LineString(p).buffer(e[4]/20,quad_segs=3))
    a=sec['A'];i=0                                                 # アーケードの通り道も空けておく (屋根が建物として入っている)
    while i<len(a):n=a[i];rd.append(LineString(np.array(a[i+1:i+1+2*n]).reshape(-1,2)/10).buffer(4.6,cap_style='flat'));i+=1+2*n
    RT=STRtree(rd);OP=[Polygon(b[0]).buffer(0) for b in B];OT=STRtree(OP);ST=STRtree([r['p'] for r in S])
    keepU=shapely.union_all([OP[k] for k in KEEP]).buffer(1)
    # 測量(2017年)のあとに建て替わった建物: 地図の階数が、測った高さよりずっと高い。測量のほうを捨てて地図の形を使う
    if len(sys.argv)>4:
        gone=set();NW=[]
        for p,fl,ht,cl,nm_ in json.load(open(sys.argv[4])):
            if not fl or fl<4 or cl in('parking','roof'):continue
            g=Polygon(p).buffer(0);
            if g.area<180:continue
            q=[int(k) for k in ST.query(g,'intersects')];q=[(k,S[k]['p'].intersection(g).area) for k in q];q=[(k,a) for k,a in q if a>.5*S[k]['p'].area]
            cov=sum(a for _,a in q)/g.area;top=max([(S[k]['mh'] if S[k]['mh'] and 0<S[k]['mh']<200 else S[k]['h']) for k,a in q if a>.12*g.area] or [0])
            if cov>.1 and top<fl*3*.6 and fl*3-top>7:NW.append((fl,round(top),nm_));gone|={k for k,_ in q};j=max(OT.query(g,'intersects'),key=lambda j:OP[j].intersection(g).area,default=None);B[j][2]=max(B[j][2],ht or fl*3.2+1) if j is not None else 0
        print('建て替わった建物',len(NW),[n for n in NW if n[2]][:40]);S=[r for k,r in enumerate(S) if k not in gone];ST=STRtree([r['p'] for r in S])
    names=head['bn'];used={};dead=set();real={};add=[];cnt=collections.Counter()
    def clean(p,lim=.35):
        q=[rd[j] for j in RT.query(p,'intersects')]
        if q:
            r=shapely.union_all(q);ov=r.intersection(p).area/p.area
            if ov>lim:return None
            d=p.difference(r.buffer(.2));d=[k for k in (d.geoms if hasattr(d,'geoms') else [d]) if k.geom_type=='Polygon']
            if not d:return None
            p=Polygon(max(d,key=lambda k:k.area).exterior)
        q=p.simplify(.35);q=q if q.geom_type=='Polygon' and q.is_valid and q.area>8 else p.convex_hull
        return shapely.geometry.polygon.orient(q)
    for k,r in enumerate(S):                                       # いちばん重なる地図の建物と組にする
        b=(0,-1)
        for j in OT.query(r['p'],'intersects'):
            x=OP[j].intersection(r['p']).area;u=x/(OP[j].area+r['p'].area-x)
            if u>b[0]:b=(u,int(j))
        r['m']=b
    for k in sorted(range(len(S)),key=lambda k:-S[k]['m'][0]):
        r=S[k];u,j=r['m'];r['idx']=None
        if r['p'].intersection(keepU).area>.3*r['p'].area:cnt['手作りを優先']+=1;continue
        q=clean(r['p'],.12 if (r['cls'] or '').endswith('無壁舎') else .35)
        if q is None:cnt['道の上']+=1;continue
        if (r['cls'] or '').endswith('無壁舎') and not r['tex'] and r['p'].area<60:cnt['車庫など']+=1;continue
        h=max(2.4,r['mh'] if r['mh'] and 0<r['mh']<200 and not r['tex'] else r['h']);xy=np.array(q.exterior.coords)[:-1]
        if u>.45 and j not in used and j not in KEEP:t=B[j][1];used[j]=k;r['idx']=j;B[j]=[xy,t if not(t==0 and h>12) else 4,h];cnt['差し替え']+=1
        else:
            t=B[j][1] if u>.12 else(0 if q.area<170 and h<11 else 5 if h<12 and q.area>500 else 2 if h>32 else 4 if h>10 else 0);t=4 if t==0 and h>12 else t
            r['idx']=len(B)+len(add);add.append([xy,t,h]);names.update({str(r['idx']):r['name']} if r['name'] else {});cnt['追加']+=1
    for j in range(len(OP)):                                       # 実測に含まれる古い輪郭は消す (番号は残す)
        if j in used or j in KEEP:continue
        q=ST.query(OP[j],'intersects');x=sum(S[k]['p'].intersection(OP[j]).area for k in q if S[k].get('idx') is not None)
        if x>.35*OP[j].area:dead.add(j);cnt['消した']+=1
        else:cnt['地図のまま']+=1
    B+=add
    for j in dead:names.pop(str(j),None);B[j]=[B[j][0][:3],9,0]
    if len(sys.argv)>3:
        N0=head['n0'];t=open(sys.argv[3]).read();h=json.loads(re.search(r'export const head=(.*?);\n',t).group(1));a=np.frombuffer(zlib.decompress(base64.b64decode(re.search(r'data="(.*?)"',t).group(1))),'<i4' if h.get('i4') else '<i2')[h['sec']['B'][0]:][:h['sec']['B'][1]].tolist();PB=[];i=0
        while i<len(a):n,ty,ht=a[i:i+3];i+=3;PB.append((np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10,ty));i+=2*n
        pk=list(range(N0,len(PB)));PT=STRtree([Polygon(PB[k][0]).centroid for k in pk]);mp={j:j for j in range(N0)};tk=set()
        for j in range(N0,len(B)):
            q=[pk[k] for k in PT.query(Polygon(B[j][0]).centroid.buffer(.6),'intersects')];q=[k for k in q if k not in tk]
            if q:mp[j]=q[0];tk.add(q[0])
        n=len(PB)
        for j in range(N0,len(B)):
            if j not in mp:mp[j]=n;n+=1
        z=[None]*n
        for j,b in enumerate(B):z[mp[j]]=b
        B=[b or [np.array([[0,0],[1,0],[0,1.]]),9,0] for b in z];dead={mp[j] for j in dead}|{j for j,b in enumerate(z) if b is None};names={str(mp[int(k)]):v for k,v in names.items()}
        for r in S:
            if r.get('idx') is not None:r['idx']=mp[r['idx']]
        print('番号を引き継いだ足した建物',len(tk),'/',len(PB)-N0)
    print(dict(cnt),'合計',len(B)-len(dead))
    # ---- 立体と写真 ----
    want=collections.defaultdict(dict);near=collections.defaultdict(dict)
    for k,r in enumerate(S):
        if r['tex'] and r['idx'] is not None:want[r['f']][r['i']]=r['z0'];near[r['f']][r['i']]=[(S[j]['p'],S[j]['z0']+S[j]['h']-r['z0']) for j in ST.query(r['p'].buffer(2),'intersects') if j!=k];real[(r['f'],r['i'])]=r['idx']
    W=[w for z in ex.map(stage2,[(f,want[f],near[f]) for f in want]) for w in z];print('面',len(W),'隠れた面',sum(w['hid'] for w in W),'画素',sum(w['R'].shape[0]*w['R'].shape[1] for w in W)/1e6,'M',collections.Counter(w['st'][0] for w in W))
    # 日なたと日陰の差をならす: 向きごとの明るさの中央値をそろえる。かすみも引く
    lum=np.array([np.dot(w['st'][5],[.3,.59,.11]) for w in W]);az=np.array([w['az'] if w['n'] is not None else -1 for w in W]);big=np.array([w['R'].size>900 for w in W]);ref=150.
    gain={b:ref/np.median(lum[(az>=0)&big&(abs((az-b*30-15+180)%360-180)<25)]) for b in range(12)};groof=165/np.median(lum[(az<0)&big]);print('向きの補正',{k*30:round(v,2) for k,v in gain.items()},round(groof,2))
    HZ=26.
    def tone(c,g):return np.clip((np.asarray(c,np.float32)*g-HZ)*(255/(255-HZ))*np.float32([1.02,1,.95]),4,235)
    for w in W:w['g']=groof if w['n'] is None else np.clip(gain[int(w['az']//30)%12],.7,1.7)
    # 棚に詰める
    od=sorted(range(len(W)),key=lambda k:-W[k]['R'].shape[0]);pages=[];cur=None
    for k in od:
        h,w=W[k]['R'].shape[:2]
        for pg in pages:
            for sh in pg['s']:
                if sh[1]>=h+2 and sh[1]<=max(h*1.25,h+8) and sh[2]+w+2<=AT:break
            else:
                if pg['y']+h+2<=AT:sh=[pg['y'],h+2,0];pg['s'].append(sh);pg['y']+=h+2
                else:continue
            break
        else:pg={'s':[],'y':0,'im':np.zeros((AT,AT,3),np.uint8),'k':len(pages)};pages.append(pg);sh=[0,h+2,0];pg['s'].append(sh);pg['y']=h+2
        y,x=sh[0]+1,sh[2]+1;sh[2]+=w+2;W[k]['at']=(pg['k'],x,y);pg['im'][y-1:y+h+1,x-1:x+w+1]=cv2.copyMakeBorder(tone(W[k]['R'],W[k]['g']).astype(np.uint8),1,1,1,1,cv2.BORDER_REPLICATE)
    for f in os.listdir(f"{OUT}/a"):
        if f.startswith('real_') and f.endswith('.webp'):os.remove(f"{OUT}/a/{f}")   # 前回の残りを消す
    for pg in pages:Image.fromarray(pg['im']).save(f"{OUT}/a/real_{pg['k']}.webp",quality=84,method=5);print('写真',pg['k'],pg['y'],os.path.getsize(f"{OUT}/a/real_{pg['k']}.webp")//1000,'KB')
    # 頂点: 位置(4cm) 3 + 建物番号 | 写真の位置 2 | 壁の横,高さ(2cm) 2 | 法線 3+様式 | 窓間隔,位相,階高,位相 | 壁色+種 | 窓色+0
    V=[];IX=[];grp=[];rng=np.random.default_rng(5);W=[w for w in W];CH=250
    W.sort(key=lambda w:(w['at'][0],int((w['T'][0,0,0]+3000)//CH),int((w['T'][0,0,2]+3000)//CH)))
    for w in W:
        g=(w['at'][0],int((w['T'][0,0,0]+3000)//CH),int((w['T'][0,0,2]+3000)//CH))
        if not grp or grp[-1][0]!=g:grp.append([g,len(IX)*0+sum(len(q) for q in IX[-1:])*0+(grp[-1][2] if grp else 0),grp[-1][2] if grp else 0])
        st,cw,cp,fh,fp,wc,dc=w['st'];wc=tone(wc,w['g']);dc=tone(dc,w['g']*.9);_,x,y=w['at'];idx=real[(w['f'],w['i'])];seen={};sd=int(rng.integers(256));tri=[]
        for j in range(len(w['T'])):
            n=w['n'] if w['n'] is not None else w['cn'][j]
            for e in range(3):
                p=w['T'][j,e];kk=(round(p[0]*50),round(p[1]*50),round(p[2]*50),round(n[0]*20),round(n[2]*20))
                if kk not in seen:
                    seen[kk]=len(V);V.append(struct.pack('<3hH4H4b4B4B4B',int(round((p[0]+160)/.04)),int(round(p[1]/.02))-10000,int(round((p[2]+160)/.04)),idx,
                        int(round((x+w['D'][j,e,0]+.5)/AT*65535)),int(round((y+w['D'][j,e,1]+.5)/AT*65535)),int(np.clip(w['s'][j,e]/.02,0,65535)),int(np.clip(w['v'][j,e]/.02,0,65535)) if w['n'] is not None else 0,
                        *[int(round(q*127)) for q in n],st,int(round(cw*25)),int(cp*255)%256,int(round(fh*25)),int(fp*255)%256,*srgb(wc),sd,*srgb(dc),255 if w['hid'] else 0))
                tri.append(seen[kk])
        IX.append(tri);grp[-1][2]+=len(tri)
    ix=np.concatenate([np.array(q,np.uint32) for q in IX]);G=[[g[0][0],g[1],g[2]-g[1]] for g in grp];used_i=sorted(set(real.values()))
    hd=json.dumps(dict(v=len(V),i=len(ix),g=G,pages=len(pages),ids=used_i)).encode();hd+=b' '*((4-(len(hd)+4)%4)%4)
    open(OUT+'/a/real.bin','wb').write(struct.pack('<I',len(hd))+hd+b''.join(V)+ix.tobytes());print('頂点',len(V),'三角',len(ix)//3,'組',len(G),os.path.getsize(OUT+'/a/real.bin')//1000,'KB')
    # ---- 書き戻す ----
    q=lambda v:int(round(v*10));o=[]
    for p,t,h in B:
        z=[(q(x),q(y)) for x,y in p];z=[e for k,e in enumerate(z) if e!=z[k-1]] if len(set(z))>2 else z;p=[(x/10,y/10) for x,y in z]
        o+=[len(p),t,q(h)];lx=lz=0
        for x,z in p:X,Z=q(x),q(z);o+=[X-lx,Z-lz];lx,lz=X,Z
    sec['B']=o;blob=[];hs={}
    for k,v in sec.items():hs[k]=[sum(len(x) for x in blob),len(v)];blob.append(v)
    arr=np.array([x for v in blob for x in v]);head['sec']=hs;head['real']=1;head['bn']=names
    first=src.split('\n')[0]+' / 建物の形・高さ・写真 国土交通省 PLATEAU 3D都市モデル 仙台市(2024年度)を加工'
    open(OUT+'/js/city-data.js','w').write(first+'\nexport const head='+json.dumps(head,ensure_ascii=False,separators=(',',':'))+';\nexport const data="'+base64.b64encode(zlib.compress(arr.astype('<i4').tobytes(),9)).decode()+'";\n');print('街',os.path.getsize(OUT+'/js/city-data.js')//1000,'KB')
