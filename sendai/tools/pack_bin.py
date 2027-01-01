"""a/people.bin と a/real.bin を小さくする: 列ごとの差分にしてから gzip。脇役の画像も、使う大きさ(1024、凹凸は512)に縮める。読む側は js/util.js の bin()。
build_people.py / build_plateau.py を流した後に実行する (済みのファイルはそのまま): python3 tools/pack_bin.py
形: gzip( 'PK01', 区間の数 u32, 区間[幅 u32, 列 u32, 個数 u32]..., 各区間の中身 )"""
import gzip,json,os,struct,sys
import numpy as np
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','a')
def enc(b,w,c):
    """幅 w バイト・c 列の表を、列ごとに前の行との差にし、下のバイトと上のバイトを分けて並べる"""
    a=np.frombuffer(b,{1:'<u1',2:'<u2',4:'<u4'}[w]).reshape(-1,c).T;d=a.copy();d[:,1:]=a[:,1:]-a[:,:-1]
    return b''.join(np.ascontiguousarray(d[k]).view('u1').reshape(-1,w).T.tobytes() for k in range(c))
def pack(f,sec):
    b=open(f,'rb').read()
    if b[:2]==b'\x1f\x8b':return print(f,'は済み')
    n=struct.unpack('<I',b[:4])[0];S=[(4+n,1,1)]+sec(json.loads(b[4:4+n]),len(b)-4-n);o=0;H=[];D=[]
    for l,w,c in S:
        x=b[o:o+l];o+=l;H.append(struct.pack('<III',w,c,l//w//c));D.append(x if w*c==1 and not H[1:] else enc(x,w,c));assert l%(w*c)==0
    assert o==len(b),(o,len(b));z=gzip.compress(b'PK01'+struct.pack('<I',len(S))+b''.join(H)+b''.join(D),9,mtime=0);open(f,'wb').write(z);print(f,len(b),'→',len(z))
def people(h,L):
    s=[]
    for m in h.values():
        for k,w,c in(('p',2,4),('q',1,4),('t',2,2),('w',1,4),('b',1,4)):s.append((m[k],m['n']*w*c,w,c))
        for o,n in m['l']:s.append((o,n*2,2,3))
    s.sort();o=0;r=[]
    for a,l,w,c in s:
        assert a>=o
        if a>o:r.append((a-o,1,1))
        r.append((l,w,c));o=a+l
    return r+([(L-o,1,1)] if L>o else [])
def real(h,L):return [(h['v']*32,2,16),(h['i']*4,4,3)]+([(L-h['v']*32-h['i']*4,1,1)] if L>h['v']*32+h['i']*4 else [])
def imgs():
    from PIL import Image
    import glob
    hi={'hero','heroC','heroS','heroW','heroH','heroT','chiyo','gen','mio','himuro','kuro','saeki'}
    for f in sorted(glob.glob(R+'/p_*.webp')):
        n=os.path.basename(f)[2:-5];nm=n.endswith('_n');s=512 if nm else 1024;im=Image.open(f)
        if (n[:-2] if nm else n) in hi or im.size[0]<=s:continue
        im=Image.merge(im.mode,[c.resize((s,s),Image.LANCZOS) for c in im.split()]);im.save(f,quality=84 if nm else 88,method=6,exact=True)
if __name__=='__main__':
    imgs();pack(R+'/people.bin',people);pack(R+'/real.bin',real)
