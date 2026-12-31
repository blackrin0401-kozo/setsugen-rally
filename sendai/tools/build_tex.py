"""路面・壁・地面の質感画像を作る。使い方: python3 -I build_tex.py <CC0写真素材のフォルダ>
各層 1024px。a/t_c.webp に色、a/t_n.webp に法線(xy)と粗さ(b)を、4列に並べて書き出す"""
import sys,os,glob
import numpy as np
from PIL import Image
from scipy import ndimage as nd
S=1024;OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','a');SRC=sys.argv[1];rg=np.random.default_rng(7)
fx=np.fft.fftfreq(S)[:,None]*S;fy=np.fft.fftfreq(S)[None]*S;F=np.hypot(fx,fy)
def noise(lo,hi,p=1.,seed=None):   # つなぎ目なしの雑音 (周波数 lo..hi)
    r=np.random.default_rng(seed) if seed is not None else rg
    s=np.fft.fft2(r.normal(size=(S,S)));w=np.where((F>=lo)&(F<=hi),1/np.maximum(F,1)**p,0);n=np.fft.ifft2(s*w).real;return n/n.std()
def sm(a,b,x):x=np.clip((x-a)/(b-a),0,1);return x*x*(3-2*x)
def blur(a,s):return nd.gaussian_filter(a,s,mode='wrap')
def normal(h,k):   # h: 高さ, k: 強さ
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k;dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k;l=np.sqrt(dx*dx+dy*dy+1);return -dx/l,-dy/l
def cells(nx,ny,gap,offset=.5,bev=6,jit=.0):   # レンガ積み。戻り: 高さ(目地0..1), 区画番号
    y,x=np.mgrid[0:S,0:S].astype(float);H=S/ny;W=S/nx;r=np.floor(y/H).astype(int);X=x+(r%2)*offset*W;c=np.floor(X/W).astype(int)%nx;u=np.minimum(X%W,W-X%W);v=np.minimum(y%H,H-y%H);d=np.minimum(u,v)-gap;return np.clip(d/bev,0,1),r*nx+c
def rand(id,seed,k=1):r=np.random.default_rng(seed).normal(size=(id.max()+1,k));return r[id][...,0] if k==1 else r[id]
L=[]
def put(rgb,h,k,rough):
    nx,ny=normal(h,k);L.append((np.clip(rgb,0,1),np.clip(np.dstack([nx*.5+.5,ny*.5+.5,rough]),0,1)))
def g3(l,c=(1,1,1)):return np.dstack([l*c[0],l*c[1],l*c[2]])
# 0 アスファルト: 骨材, 補修跡, ひび (4m)
def stones(n,seed):   # 小石のボロノイ
    r=np.random.default_rng(seed);p=r.random((n,2))*S;m=np.ones((S,S));q=p.astype(int);m[q[:,0],q[:,1]]=0;t=np.tile(m,(3,3))
    d,i=nd.distance_transform_edt(t,return_indices=True);d=d[S:2*S,S:2*S];i=i[:,S:2*S,S:2*S]%S;id=i[0]*S+i[1];u,inv=np.unique(id,return_inverse=True);return d,inv.reshape(S,S),len(u)
d,i,n=stones(26000,1);tone=np.random.default_rng(2).normal(size=n)[i];st=sm(3.6,1.2,d+tone*.35);grime=noise(1,12,1.2,3);fine=noise(60,500,.2,4)
cr=np.abs(noise(2,60,1.25,5));cr2=sm(.035,.0,cr)*sm(.2,1.2,noise(1,5,1,6));l=.27+.035*tone*st+.03*st+.012*fine+.018*grime;l=l*(1-.55*blur(cr2,.7));put(g3(l,(1,1.,1.02)),st*1.0+fine*.12-cr2*2.2,.55,.86-.10*st+.03*grime)
# 1 歩道の平板ブロック 30cm (2.4m)
h,id=cells(8,8,1.6,.5,3);tn=rand(id,11);gr=noise(1,10,1.3,12);f=noise(80,500,.1,13);sp=noise(200,500,0,14)
l=(.545+.028*tn+.03*gr+.022*f+.02*(sp>1.6)-.03*(sp<-1.7));wear=blur((noise(1,40,1,15)>1.7).astype(float),2);l=l*(1-.12*wear);l=np.where(h>.05,l,.30)*(.72+.28*sm(0,.9,h));w=rand(id,16);put(np.dstack([l*(1.0+.02*w),l*(.985),l*(.95-.02*w)]),h*2.4+f*.10+rand(id,17)*.0,.8,.84+.05*gr*.5)
# 2 商店街・広場の石張り (20x10cm, 2m)
h,id=cells(10,20,1.2,.5,2.5);tn=rand(id,21);k=np.random.default_rng(22).integers(0,5,id.max()+1)[id];C=np.array([[.60,.47,.38],[.66,.55,.45],[.55,.42,.35],[.62,.60,.57],[.69,.60,.50]])[k];f=noise(120,500,.1,23);l=(1+.05*tn+.05*f+.04*noise(1,8,1.2,24));put(np.where(h[...,None]>.04,C*l[...,None],.33)*(.76+.24*sm(0,.9,h))[...,None],h*2.+f*.13,.8,.66+.06*f)
def photo(k):
    for e in('jpg','png','webp'):
        for f in glob.glob(os.path.join(SRC,'**','*'+k+'*.'+e),recursive=True):return np.asarray(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS)).astype(float)/255
    print('写真なし',k)
def ph(c,n,r,tint=(1,1,1),gain=1,ns=1):
    a=photo(c);N=photo(n);R=photo(r);a=np.clip(a*np.array(tint)*gain,0,1);rough=R.mean(2) if R is not None else np.full((S,S),.85);N=(N[...,:2]-.5)*ns+.5 if N is not None else np.full((S,S,2),.5);N[...,1]=1-N[...,1];L.append((a,np.clip(np.dstack([N,rough]),0,1)))
def grass():
    a=np.zeros((S,S));hh=np.zeros((S,S));from PIL import ImageDraw
    im=Image.new('L',(S*2,S*2),40);d=ImageDraw.Draw(im);r=np.random.default_rng(31)
    for i in range(52000):
        x,y=r.random(2)*S*2;an=r.random()*6.28;ln=14+r.random()*30;v=int(45+165*(i/52000)*(.6+.4*r.random()));x2=x+np.cos(an)*ln;y2=y+np.sin(an)*ln
        for ox in(-2*S,0,2*S):
            if -40<x+ox<2*S+40:d.line([x+ox,y,x2+ox,y2],fill=v,width=3)
    a=np.asarray(im.resize((S,S),Image.LANCZOS)).astype(float)/255;p=sm(-.6,1.2,noise(1,14,1,32));q=sm(0,1.5,noise(3,60,.8,33));dry=np.array([.62,.55,.33]);gr=np.array([.36,.43,.19]);c=gr+(dry-gr)*(p*.55+q*.35)[...,None];L.append((np.clip(c*(.35+1.05*a)[...,None],0,1),None));nx,ny=normal(a,3.2);L[-1]=(L[-1][0],np.clip(np.dstack([nx*.5+.5,ny*.5+.5,np.full((S,S),.9)]),0,1))
grass()                                                        # 3 芝
ph('forrest_ground_03_dif','forrest_ground_03_nor','forrest_ground_03_rou')   # 4 林の地面
f=noise(30,500,.4,51);g=noise(1,16,1.2,52);d,i,n=stones(5000,53);peb=sm(3.2,1.2,d)*(np.random.default_rng(54).random(n)[i]>.55);l=.56+.05*f+.05*g+.09*peb;put(g3(l,(1.,.86,.68)),f*.5+peb*2.,.6,np.full((S,S),.93))   # 5 土
# 6 コンクリート打放し (型枠 0.9x1.8, 3.6m)  壁の質感は明るさ1付近の倍率
f=noise(80,500,.3,61);g=noise(1,9,1.4,62);y,x=np.mgrid[0:S,0:S];jx=np.minimum(x%256,256-x%256);jy=np.minimum(y%512,512-y%512);j=sm(2.2,.6,np.minimum(jx,jy));hol=np.zeros((S,S))
for cx in(64,192):
    for cy in(100,412):hol=np.maximum(hol,sm(8,6,np.hypot((x%256)-cx,(y%512)-cy)))
st=blur(nd.gaussian_filter1d(noise(2,200,.7,63),60,axis=0,mode='wrap'),1);st/=st.std();pit=(noise(120,500,0,64)>2.6).astype(float);l=.84+.03*g+.018*f+.03*st;l*=(1-.28*j)*(1-.35*hol)*(1-.25*blur(pit,.8));put(g3(l,(1,.99,.965)),f*.12-j*1.6-hol*2.2-pit*1.2,.6,.8+.04*g)
# 7 吹付けの外壁 (3m)
f=noise(50,260,.2,71);g=noise(1,8,1.4,72);l=.90+.035*f+.03*g;put(g3(l),np.maximum(f,-.4)*.55,.75,np.full((S,S),.88))
# 8 小口・二丁掛タイル (1.2m: 横12 縦24, 目地)
h,id=cells(12,24,1.5,.5,2.6);tn=rand(id,81);f=noise(100,500,.2,82);l=.86+.055*tn+.02*f;w=rand(id,83)*.018;put(np.where(h[...,None]>.05,np.dstack([l+w,l,l-w]),.62),h*2.6+f*.08+rand(id,84)*.0,.7,np.where(h>.05,.42+.05*tn,.9))
# 9 屋上: 防水シート
f=noise(100,500,.2,91);g=noise(1,14,1.2,92);j=sm(3,1,np.minimum(x%256,256-x%256));l=.80+.03*f+.06*g-.12*j;put(g3(l),f*.25+j*1.5,.6,.86+.04*g)
ph('bark_brown_02_dif','bark_brown_02_nor','bark_brown_02_rou')               # 10 樹皮
# 11 デッキの御影石 40cm (3.2m)
h,id=cells(8,8,1.0,0,1.6);tn=rand(id,111);sp=noise(140,500,0,112);l=.62+.022*tn+.05*sp*.6+.02*noise(1,8,1.3,113);bd=((id%8)%4==0)|((id//8)%4==0);l=np.where(bd,l*.86,l);put(np.where(h[...,None]>.05,np.dstack([l*1.02,l*.99,l*.94]),.38),h*1.3+sp*.05,.7,.62+.05*sp*.5)
W=4;H=(len(L)+W-1)//W
for k,nm,q in((0,'t_c',86),(1,'t_n',84)):
    im=Image.new('RGB',(W*S,H*S))
    for n,l in enumerate(L):im.paste(Image.fromarray((l[k]*255).round().astype(np.uint8)),(n%W*S,n//W*S))
    im.save(os.path.join(OUT,nm+'.webp'),quality=q,method=5);print(nm,os.path.getsize(os.path.join(OUT,nm+'.webp'))//1024,'KB',len(L),[tuple(l[0].mean((0,1)).round(2)) for l in L] if k==0 else '')
