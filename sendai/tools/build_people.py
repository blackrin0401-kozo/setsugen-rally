"""人物を作る。MakeHuman 由来の CC0 データ(npm: ara3d-data の assets フォルダ)から、体型・肌・髪・服を組み合わせ、
ゲーム用の骨14本の重みをつけて a/people.bin と a/p_*.webp を書き出す。
使い方: python3 -I build_people.py <assetsフォルダ> <meshoptimizerのフォルダ> [名前...]"""
import sys,os,json,gzip,struct,subprocess,tempfile
import numpy as np
from scipy import ndimage as nd
from PIL import Image,ImageFilter
A,MO=sys.argv[1:3];OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','a');os.makedirs(OUT,exist_ok=True)
TY={'Uint32Array':'<u4','Float32Array':'<f4','Uint8Array':'u1','Uint16Array':'<u2'}
def pack(f):
    b=gzip.decompress(open(os.path.join(A,f),'rb').read());n=struct.unpack('<I',b[4:8])[0];d=json.loads(b[8:8+n]);o=8+n
    return d['meta'],{a['name']:np.frombuffer(b,TY[a['type']],a['length'],o+a['offset']) for a in d['arrays']}
BM,BA=pack('base.pack');TM,TA=pack('targets.pack');NV=BM['vertexCount']
cat=json.load(open(os.path.join(A,'catalog.json')))
D=[(TA[c+'lo'].astype(np.int32)|TA[c+'hi'].astype(np.int32)<<8).astype(np.uint16).astype(np.int16) for c in 'xyz']
def morph(P,name,w):
    t=TM['targets'].get(name)
    if t is None:print('  なし',name);return
    s,n,k=t;i=TA['idx'][s:s+n].astype(int)
    if len(i) and i.max()>=NV:i=np.cumsum(i)
    P[i]+=np.c_[D[0][s:s+n],D[1][s:s+n],D[2][s:s+n]]*k*w
def body(sex,age='young',muscle='average',weight='average',eth='asian',extra={}):
    P=BA['positions'].reshape(-1,3).astype(float).copy();morph(P,f'macrodetails/{eth}-{sex}-{age}',1)
    M,W=(x if isinstance(x,dict) else {x:1} for x in(muscle,weight))
    for m,a in M.items():
        for w,b in W.items():
            morph(P,f'macrodetails/universal-{sex}-{age}-{m}muscle-{w}weight',a*b)
    for k,v in extra.items():morph(P,k,v)
    return P
# 骨 -> 部品
PT=['hip','torso','head','armL','foreL','handL','armR','foreR','handR','thighL','shinL','shoeL','thighR','shinR','shoeR']
def part(n):
    s='L' if n.endswith('.L') else 'R';b=n.split('.')[0]
    if b in('root','pelvis','spine05'):return[(0,1)]
    if b=='spine04':return[(0,.45),(1,.55)]
    if b in('neck01',):return[(1,.7),(2,.3)]
    if b.startswith(('spine','breast','clavicle')):return[(1,1)]
    k={'L':3,'R':6}[s];g={'L':9,'R':12}[s]
    if b=='shoulder01':return[(1,.6),(k,.4)]
    if b=='upperarm01':return[(k,.92),(1,.08)]
    if b=='upperarm02':return[(k,1)]
    if b.startswith('lowerarm'):return[(k+1,1)]
    if b.startswith(('wrist','metacarpal','finger')):return[(k+2,1)]
    if b=='upperleg01':return[(g,.8),(0,.2)]
    if b.startswith('upperleg'):return[(g,1)]
    if b.startswith('lowerleg'):return[(g+1,1)]
    if b.startswith(('foot','toe')):return[(g+2,1)]
    return[(2,1)]
WB=np.zeros((NV,15))
for v in range(NV):
    for q in range(BA['wOff'][v],BA['wOff'][v+1]):
        for p,k in part(BM['bones'][BA['wBone'][q]]['name']):WB[v,p]+=BA['wVal'][q]*k
WB/=np.maximum(WB.sum(1,keepdims=True),1e-9)
def J(P,n):
    b=next(b for b in BM['bones'] if b['name']==n);return P[BM['joints'][b['head']]].mean(0)
def tri(sizes,fv,fu):
    o=[];i=0
    for s in sizes.astype(int).tolist():
        for k in range(1,s-1):o.append((fv[i],fv[i+k],fv[i+k+1],fu[i],fu[i+k],fu[i+k+1]))
        i+=s
    return np.array(o,int)
def proxy(P,f):
    m,a=pack(f);sc=np.array([abs(P[int(x[0])][k]-P[int(x[1])][k])/x[2] if x else 1. for k,x in enumerate(m.get('scale') or [0,0,0])])
    r=a['refs'].reshape(-1,3).astype(int);w=a['weights'].reshape(-1,3).astype(float);V=(P[r]*w[...,None]).sum(1)+a['offsets'].reshape(-1,3)*sc
    ww=np.clip(w,0,None);ww/=np.maximum(ww.sum(1,keepdims=True),1e-9);W=(WB[r]*ww[...,None]).sum(1)
    return V,W,tri(a['faceSizes'],a['faceVerts'],a['faceUVs']),a['uvs'].reshape(-1,2).astype(float),a['deleteVerts'].astype(int),m
def tex(n,size,tint=None,k=None,sat=None):
    im=Image.open(os.path.join(A,'textures',n)).convert('RGBA').resize((size,size),Image.LANCZOS)
    if tint is not None:
        a=np.asarray(im).astype(float);l=(a[...,:3]*[.3,.59,.11]).sum(2,keepdims=True)/255;t=np.array([tint>>16&255,tint>>8&255,tint&255],float);op=a[...,3]>8
        l=l/max(.05,np.percentile(l[op],70));a[...,:3]=np.clip(t*np.clip(l,.12,1.9)**.85,0,255);im=Image.fromarray(a.astype(np.uint8))
    return im
# 上着の部分(横,縦の範囲)だけ塗り替え、元の絵柄(ロゴ)は消して布目だけ残す
TOP={'male_casualsuit04':[(0,0,1,.395)],'male_casualsuit06':[(0,0,1,.42)],'male_casualsuit02':[(0,0,1,.395),(.735,0,1,.96)],'female_casualsuit01':[(0,0,1,.41),(.72,.4,1,1)],'female_casualsuit02':[(0,0,1,.40),(.72,.55,1,1)],'female_sportsuit01':[(0,0,1,.41),(.72,.4,1,1)]}
def retop(im,fit,col,trim=None,pat=None):
    a=np.asarray(im.convert('RGB')).astype(float);S=a.shape[0];m=np.zeros((S,S),bool)
    for x0,y0,x1,y1 in TOP[fit]:m[int(y0*S):int(y1*S),int(x0*S):int(x1*S)]=True
    l=a@[.3,.59,.11];hp=l-np.asarray(Image.fromarray(l.astype(np.uint8)).filter(ImageFilter.GaussianBlur(7))).astype(float)
    org=(a[...,0]>a[...,2]+30);hp=np.clip(np.where(np.abs(hp)>9,0,hp),-4,4);rng=np.random.default_rng(5);n=rng.normal(0,.018,(S,S));y=np.arange(S)[:,None];x=np.arange(S)[None]
    n+=.022*np.sin(y*2.1)*np.sin(x*2.1);c=np.array([col>>16&255,col>>8&255,col&255],float);t=np.array([trim>>16&255,trim>>8&255,trim&255],float) if trim is not None else c*.82
    o=np.broadcast_to(c,a.shape).copy()
    if pat=='border':o[(y//26%2==0).repeat(S,1)]=t
    if pat=='check':q=((y//30%2)+(x//30%2)).repeat(1,0)/2;o=o*(1-.45*q[...,None])
    o=o*(1+hp/110+n)[...,None];edge=org&~np.asarray(Image.fromarray((org*255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))).astype(bool)
    a[m]=np.clip(o,0,255)[m];return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def jacket(im,col):   # 上着(緑がかった布)だけ染める
    a=np.asarray(im.convert('RGB')).astype(float);m=(a[...,1]>=a[...,0]-1)&(a[...,1]>=a[...,2]-1);m=nd.binary_opening(nd.median_filter(m,7),iterations=2);l=a@[.3,.59,.11];l/=np.percentile(l[m],70);c=np.array([col>>16&255,col>>8&255,col&255],float);a[m]=np.clip(c*np.clip(l[m],.15,1.8)[:,None]**.8,0,255);return Image.fromarray(a.astype(np.uint8)).convert('RGBA')
def kimono(im,col):
    a=np.asarray(im.convert('RGB')).astype(float);S=a.shape[0];pale=a.min(2)>170;c=np.array([col>>16&255,col>>8&255,col&255],float);from PIL import ImageDraw
    b=Image.new('RGB',(S,S),tuple(int(v) for v in c));d=ImageDraw.Draw(b);rng=np.random.default_rng(3)
    for _ in range(330):
        x,y=rng.integers(0,S,2);r=rng.integers(7,17);f=[(226,170,190),(238,220,200),(205,120,150),(214,178,92)][rng.integers(0,4)]
        for k in range(5):
            q=k*1.2566+.3;d.ellipse([x+np.cos(q)*r*.62-r*.45,y+np.sin(q)*r*.62-r*.45,x+np.cos(q)*r*.62+r*.45,y+np.sin(q)*r*.62+r*.45],fill=f)
        d.ellipse([x-r*.2,y-r*.2,x+r*.2,y+r*.2],fill=(240,214,120))
    o=np.asarray(b).astype(float).copy();o[pale]=[222,196,130];return Image.fromarray(o.astype(np.uint8)).convert('RGBA')
def entry(kind,i):return next(x for x in cat[kind] if x['id']==i)
AT=2048;SLOT={'skin':(0,0,1024),'outfit':(1024,0,1024),'hair':(0,1024,1024),'shoes':(1024,1024,512),'eyes':(1536,1024,256),'brow':(1792,1024,256),'lash':(1536,1280,256)}
def build(name,c):
    P=body(c['sex'],c.get('age','young'),c.get('m','average'),c.get('w','average'),extra=c.get('x',{}));age=c.get('skin',c.get('age','young'));age={'child':'young'}.get(age,age)
    pr=[];dele=np.zeros(NV,bool)
    at=Image.new('RGBA',(AT,AT),(128,128,128,255));nm=Image.new('RGB',(AT,AT),(128,128,255))
    def paste(slot,im,n=None):
        x,y,s=SLOT[slot];at.paste(im.resize((s,s),Image.LANCZOS),(x,y))
        if n:nm.paste(Image.open(os.path.join(A,'textures',n)).convert('RGB').resize((s,s),Image.LANCZOS),(x,y))
    def add(slot,f,mid,im,n=None,o=0):
        V,W,F,U,dv,_=proxy(P,f);dele[dv]=True;paste(slot,im,n);pr.append([V,W,F,U,slot,mid,o])
    e=entry('outfits',c['fit']);d=e['material'].get('diffuse');ot=tex(d,1024,c.get('dye'));ot=retop(ot,c['fit'],*c['top']) if 'top' in c else jacket(ot,c['jac']) if 'jac' in c else kimono(ot,c['kim']) if 'kim' in c else ot;add('outfit',e['file'],1,ot,e['material'].get('normal'))
    if c.get('shoes','shoes02'):
        e=entry('shoes',c.get('shoes','shoes02'));add('shoes',e['file'],2,tex(e['material']['diffuse'],512,c.get('sdye')),e['material'].get('normal'))
    if c.get('hair'):e=entry('hair',c['hair']);add('hair',e['file'],3,tex(e['material']['diffuse'],1024,0xc4c4c4))
    add('eyes','proxies/eyes_low-poly.pack',4,tex('eyes_darkbrown.png',256))
    b=c.get('brow','eyebrow006');add('brow',f'proxies/eyebrows_{b}.pack',5,tex(f'eyebrows_{b}.png',256,0xa0a0a0))
    if c['sex']=='female':add('lash','proxies/eyelashes_eyelashes02.pack',5,tex('eyelashes_eyelashes02.png',256,0x0c0a0a))
    sk=tex(f'skin_{age}_asian_{c["sex"]}.jpg',1024);a=np.asarray(sk).astype(float);g=a[...,:3].mean(2,keepdims=True);k=.72 if age=='old' else .9;a[...,:3]=np.clip((g+(a[...,:3]-g)*k)*(1.06 if age=='old' else 1),0,255);paste('skin',Image.fromarray(a.astype(np.uint8)))
    fv=BA['faceVerts'].reshape(-1,4).astype(int);fu=BA['faceUVs'].reshape(-1,4).astype(int);ok=(fv<13380).all(1)&~dele[fv].all(1);fv=fv[ok];fu=fu[ok]
    F=np.r_[np.c_[fv[:,[0,1,2]],fu[:,[0,1,2]]],np.c_[fv[:,[0,2,3]],fu[:,[0,2,3]]]];good=F[:,0]!=F[:,2];F=F[good]
    pr.append([P,WB,F,BA['uvs'].reshape(-1,2).astype(float),'skin',0,0])
    # くっつける: (頂点, uv) ごとに1点
    y0=min(p[0][np.unique(p[2][:,:3])][:,1].min() for p in pr)
    vs,ns,us,ws,ms,ix=[],[],[],[],[],[];n0=0
    for V,W,F,U,slot,mid,_ in pr:
        t=F[:,:3];fn=np.cross(V[t[:,1]]-V[t[:,0]],V[t[:,2]]-V[t[:,0]]);N=np.zeros_like(V)
        for k in range(3):np.add.at(N,t[:,k],fn)
        N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-12)
        key=np.c_[F[:,:3].ravel(),F[:,3:].ravel()];u,inv=np.unique(key,axis=0,return_inverse=True);x,y,s=SLOT[slot];uv=np.clip(U[u[:,1]],0,1) if slot!='outfit' else U[u[:,1]]%1.0001
        vs.append((V[u[:,0]]-[0,y0,0])*.1);ns.append(N[u[:,0]]);us.append(np.c_[(x+uv[:,0]*(s-2)+1)/AT,(y+(1-uv[:,1])*(s-2)+1)/AT]);ws.append(W[u[:,0]]);ms.append(np.full(len(u),mid));ix.append(inv.ravel()+n0);n0+=len(u)
    V,N,U,W,M,I=[np.concatenate(z) for z in(vs,ns,us,ws,ms,ix)]
    o=np.argsort(-W,1)[:,:4];w4=np.take_along_axis(W,o,1);w4/=w4.sum(1,keepdims=True)
    j=lambda n:((J(P,n)-[0,y0,0])*.1).round(4).tolist()
    JT={'hip':j('spine05'),'torso':j('spine04'),'head':j('neck02'),**{k+s:j(b+'.'+s) for s in 'LR' for k,b in dict(arm='upperarm01',fore='lowerarm01',hand='wrist',thigh='upperleg01',shin='lowerleg01',shoe='foot',tip='finger3-1').items()}}
    at.save(os.path.join(OUT,f'p_{name}.webp'),quality=82,method=6);
    n2=nm.crop((1024,0,2048,1024));n2.save(os.path.join(OUT,f'p_{name}_n.webp'),quality=72,method=6)
    return dict(V=V.astype('<f4'),N=N.astype('<f4'),U=U.astype('<f4'),W=w4.astype('<f4'),B=o.astype('u1'),M=M.astype('u1'),I=I.astype('<u4')),JT
Yo=0x1c1613
HB=dict(sex='male',fit='male_casualsuit05',hair='short02',m={'average':.5,'max':.5},w={'average':.8,'min':.2},shoes='shoes01')
CH={
 **{k:dict(HB,**v) for k,v in {'hero':dict(jac=0x6d1f1c),'heroC':dict(jac=0xa87a2c),'heroS':dict(fit='male_elegantsuit01',dye=0x17181c,shoes='shoes04'),'heroW':dict(fit='male_worksuit01',dye=0x4a6a8c,shoes='shoes02'),'heroH':dict(fit='male_casualsuit02',top=(0x1d3568,0xe8e4da)),'heroT':dict(fit='toigo_male_double-breasted_suit',dye=0xe9e6dc,shoes='shoes04')}.items()},
 'chiyo':dict(sex='female',age='young',skin='middleage',fit='mindfront_kimono',kim=0x4a1838,hair='rehmanpolanski_hair_bun_brown',shoes='shoes03'),
 'gen':dict(sex='male',age='old',fit='male_worksuit01',hair='short04',w={'average':.5,'max':.5}),
 'mio':dict(sex='female',fit='female_casualsuit01',top=(0xd9a51f,0x222222),hair='toigo_blunt_bob_with_bangs',w={'min':.5,'average':.5},shoes='shoes05'),
 'himuro':dict(sex='male',fit='toigo_male_double-breasted_suit',dye=0xd9d4c8,hair='short01',m={'average':.6,'max':.4},shoes='shoes04'),
 'kuro':dict(sex='male',age='old',skin='old',fit='toigo_male_double-breasted_suit',dye=0x2b2230,hair='short04',w={'max':.7,'average':.3},shoes='shoes04'),
 'saeki':dict(sex='female',skin='middleage',fit='toigo_female_double-breasted_suit',dye=0x7d6f55,hair='ponytail01',shoes='shoes04'),
 'cop':dict(sex='male',fit='male_elegantsuit01',dye=0x18213a,hair='short04',m={'average':.6,'max':.4},shoes='shoes04'),
 'gangA':dict(sex='male',fit='male_elegantsuit01',dye=0x202024,hair='short03',m={'max':.6,'average':.4},shoes='shoes04'),
 'gangB':dict(sex='male',fit='male_casualsuit06',dye=0x35161a,hair='short04',m={'max':.5,'average':.5},shoes='shoes04'),
 'm1':dict(sex='male',fit='male_elegantsuit01',hair='short01',shoes='shoes04'),
 'm2':dict(sex='male',fit='male_casualsuit01',hair='short02',w={'min':.5,'average':.5},shoes='shoes01'),
 'm3':dict(sex='male',fit='male_casualsuit02',top=(0x6b7480,0x3d4550),hair='short03',shoes='shoes05'),
 'm4':dict(sex='male',skin='middleage',fit='male_casualsuit03',hair='short04',w={'max':.45,'average':.55},shoes='shoes01'),
 'm5':dict(sex='male',fit='male_casualsuit04',top=(0xe9e6de,0x2b3a55,'border'),hair='short01',shoes='shoes05'),
 'm6':dict(sex='male',age='old',fit='male_casualsuit02',top=(0x6f6248,0x4a4130),hair='short04'),
 'm7':dict(sex='male',skin='middleage',fit='toigo_male_double-breasted_suit',dye=0x3a4150,hair='short02',shoes='shoes04'),
 'f1':dict(sex='female',fit='female_casualsuit01',top=(0xdcd3c4,0xb4a68e),hair='long01',w={'min':.4,'average':.6},shoes='shoes05'),
 'f2':dict(sex='female',fit='female_casualsuit01',top=(0xe8e4dc,0x7c2f38,'border'),hair='toigo_inverted_bob_with_bangs',shoes='shoes01'),
 'f3':dict(sex='female',fit='female_elegantsuit01',hair='ponytail01',shoes='shoes04'),
 'f4':dict(sex='female',skin='middleage',fit='toigo_female_suit',hair='toigo_curled_under_bob',shoes='shoes04'),
 'f5':dict(sex='female',age='old',fit='toigo_female_double-breasted_suit',dye=0x74506a,hair='bob02',shoes='shoes04'),
 'f6':dict(sex='female',fit='toigo_halter_dress_midi',dye=0x3f5a73,hair='toigo_curled_under_bob_with_bangs',shoes='shoes03'),
 'f7':dict(sex='female',skin='middleage',fit='toigo_female_double-breasted_suit',dye=0x4b5a66,hair='bob01',shoes='shoes04'),
}
if __name__=='__main__':
    sel=sys.argv[3:] or list(CH);tmp=tempfile.mkdtemp();meta={}
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex:
        for n,(m,jt) in zip(sel,ex.map(build,sel,[CH[n] for n in sel])):
            meta[n]=dict(nv=len(m['V']),ni=len(m['I']),j=jt,sex=CH[n]['sex']);open(f'{tmp}/{n}.bin','wb').write(b''.join(m[k].tobytes() for k in'VNUWIBM'));print(n,meta[n]['nv'],meta[n]['ni']//3,flush=True)
    json.dump(meta,open(f'{tmp}/meta.json','w'))
    subprocess.run(['node',os.path.join(os.path.dirname(os.path.abspath(__file__)),'simplify_people.mjs'),MO,tmp,OUT],check=True)
