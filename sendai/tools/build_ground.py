"""PLATEAU の建物から、足元の実測標高を取り出す。build_city.py の前に1回だけ動かす。
使い方: python3 build_ground.py <3D Tiles(b3dm)のフォルダー> <出力 ground.npy>   中身: x, z, 標高(楕円体高), 広さ
"""
import sys,os,glob,re
import numpy as np
from concurrent.futures import ProcessPoolExecutor
SRC,OUT=sys.argv[1:3];s=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'build_plateau.py')).read()
ns={'__name__':'x','__file__':os.path.abspath(__file__)};exec(compile(s[:s.index('def outline')],'build_plateau','exec'),ns);load=ns['load']
def one(f):
    n,bt,o,_=load(f);R=[]
    for X,uv,b,I,t in o:
        i=np.argsort(b,kind='stable');b=b[i];X=X[i];s=np.searchsorted(b,np.arange(n+1))
        for k in range(n):
            q=X[s[k]:s[k+1]]
            if len(q):R.append((k,*q[:,[0,2]].min(0),*q[:,[0,2]].max(0),q[:,1].min()))
    R=np.array(R);out=[]
    for k in np.unique(R[:,0]):
        q=R[R[:,0]==k];a,b=q[:,1:3].min(0);c,d=q[:,3:5].max(0);out.append(((a+c)/2,(b+d)/2,q[:,5].min(),(c-a)*(d-b)))
    return out
if __name__=='__main__':
    with ProcessPoolExecutor(3) as ex:A=np.array([r for q in ex.map(one,sorted(glob.glob(SRC+'/*/*.b3dm'))) for r in q])
    np.save(OUT,A);print(A.shape,A.min(0),A.max(0))
