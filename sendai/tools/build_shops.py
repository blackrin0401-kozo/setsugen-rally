"""店1軒ごとの位置・業種・階。build_use.py のあとに動かす。
使い方: python3 build_shops.py <place.parquet のフォルダ>   → js/omise-data.js
 位置と業種は Overture Maps、階は住所の書き方(「3F」「地下1階」)から。店の名前つきの一覧を作業フォルダの shops.json に書く (names.mjs が使う)"""
import sys,re,json,zlib,base64,collections,difflib,unicodedata
import numpy as np,shapely,shapely.wkb as wkb
from shapely.strtree import STRtree
import build_use as U
D_=sys.argv[1]
K=U.K;KN=U.KN;nm=U.nm
SHOP=set('コンビニ スーパー ドラッグ 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 宝飾 美容 整体 診療所 歯科 ホテル 銀行 不動産 塾 娯楽 ジム 本・趣味 電器 花・雑貨 百円 酒 洗濯 家具・工具 自動車 郵便 眼鏡 旅行 食料品 動物 商業施設'.split())
STRONG=set('コンビニ スーパー 商業施設 ドラッグ 電器 家具・工具 百円 郵便 銀行'.split())
def floor(a):
    a=unicodedata.normalize('NFKC',a or '')
    m=re.search(r'地下 ?(\d)? ?(階|F)?|(?<![A-Za-z0-9])B(\d) ?(F|階)',a)
    if m:return -int(m.group(1) or m.group(3) or 1)
    m=re.search(r'(?<!\d)(\d{1,2}) ?(?:F(?![A-Za-z])|階)',a)
    return int(m.group(1)) if m and 0<int(m.group(1))<32 else 0
def key(n):return re.sub(r'[\s・\-－()「」\'’.&]|仙台|(本|支|駅前|国分町|一番町)?店$','',unicodedata.normalize('NFKC',n).lower())
if __name__=='__main__':
    h,B=U.city();live=[i for i in range(len(B)) if B[i][1]!=9];T=STRtree([B[i][0] for i in live]);AREA=shapely.box(*h['b']);L=[];cnt=collections.Counter()
    for x in U.P('place'):
        t=(x['taxonomy'] or {}).get('primary') or '';n=nm(x['names']);b=nm((x['brand'] or {}).get('names'));g=U.tf(wkb.loads(x['geometry']));c=x['confidence']
        if not AREA.contains(g) or c<.5 or x['operating_status'] not in(None,'open') or re.search('^atm$|rental|^parking$|locker|photo_booth|_station$|lottery',t) or re.search('ATM|出張所$|商店街|自動販売機|駐車場|跡地|閉店',n):continue
        k=U.by_name(n+' '+b);kt=U.by_tax(t)
        if t=='convenience_store':k=kt
        elif not(k and KN[k] in STRONG):k=kt or k
        if not k or KN[k] not in SHOP:continue
        a=(x['addresses'] or [{}])[0].get('freeform') or '';L.append([g.x,g.y,KN[k],c,U.brand(n+' '+b),floor(a) or floor(n),n,bool(re.search('牛たん|牛タン|ぎゅうたん|gyutan',n+t,re.I)),(x['phones'] or [''])[0]])
    # 同じ店が別の出どころで2回のっているものをまとめる
    L.sort(key=lambda s:-(s[3]+(.2 if s[5] else 0)));G=collections.defaultdict(list);out=[];dup=0
    for s in L:
        q=key(s[6]);cx,cz=int(s[0]//60),int(s[1]//60);hit=0
        for i in(-1,0,1):
            for j in(-1,0,1):
                for o,p in G[(cx+i,cz+j)]:
                    if np.hypot(o[0]-s[0],o[1]-s[1])<60 and (s[8] and s[8]==o[8] or q and p and (q==p or len(min(q,p,key=len))>2 and (q in p or p in q) or difflib.SequenceMatcher(None,q,p).ratio()>.8)):hit=o
        if hit:
            dup+=1
            if s[5] and not hit[5]:hit[5]=s[5]
            continue
        G[(cx,cz)].append((s,q));out.append(s)
    R=[];far=0;D=[]
    for x,z,k,c,br,fl,n,gy,_ in out:
        g=shapely.Point(x,z);js=[j for j in T.query(g,'intersects')]
        if js:j=min(js,key=lambda j:T.geometries[j].area);d=0
        else:
            q=T.query_nearest(g,return_distance=True);j=q[0][0];d=q[1][0]
            if k in('スーパー','家具・工具','商業施設','ドラッグ','電器','自動車') and d<30:
                cc=[jj for jj in T.query(g.buffer(35),'intersects') if T.geometries[jj].area>250]
                if cc:j=min(cc,key=lambda jj:T.geometries[jj].distance(g)-T.geometries[jj].area**.5*.2);d=min(d,9)
        i=live[j];H=B[i][2]
        if d>12:far+=1;continue
        if fl>max(1,H/2.7+1):fl=0                     # 建物より高い階は、住所の読みちがい
        if k=='スーパー' and not br and T.geometries[j].area<240:k='食料品'
        D.append(d);cnt[k]+=1;R.append([i,K[k],br,fl,round(x*10),round(z*10),int(gy),int(c*100),n])
    R.sort(key=lambda r:(r[0],-r[7]));a=np.array([r[:7] for r in R],'<i4');a[1:,0]-=a[:-1,0].copy() if 0 else np.array([r[0] for r in R],'<i4')[:-1]
    open(U.R+'/js/omise-data.js','w').write('// 自動生成: tools/build_shops.py  地図 © OpenStreetMap contributors, Overture Maps Foundation (店の位置: Meta, Foursquare, Microsoft, AllThePlaces ほか)\nexport const n='+str(len(R))+',data="'+base64.b64encode(zlib.compress(a.T.astype('<i4').tobytes(),9)).decode()+'";\n')
    json.dump([[r[1],r[2],r[3],r[6],r[8],r[4],r[5],r[0]] for r in R],open(D_+'/shops.json','w'),ensure_ascii=False)
    print('店',len(R),'重なり',dup,'遠い',far,'建物の中に点',sum(d==0 for d in D),'階がわかる',sum(r[3]!=0 for r in R),'牛たん',sum(r[6] for r in R));print(cnt.most_common());print('建物',len({r[0] for r in R}))
    import os;print('大きさ',os.path.getsize(U.R+'/js/omise-data.js'))
