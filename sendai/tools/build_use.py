"""建物1棟ごとに「何の建物か」と色を決める。build_plateau.py のあとに動かす。
使い方: python3 build_use.py <parquetのフォルダ> [屋根の色 roof.npy]   → a/use.json.gz 相当の js/use-data.js
 種類: OpenStreetMap の建物の用途と名前、Overture Maps の店・施設の位置と業種から
 壁の色: 地図に色があればその色。なければ、中心部の実物の写真(PLATEAU)から同じ用途の建物の壁の色を集めた見本から選ぶ
 屋根の色: 航空写真から読んだ色 (roof.npy があるとき)"""
import sys,os,re,json,zlib,base64,math,collections,struct
import numpy as np,shapely,shapely.wkb as wkb,pyarrow.parquet as pq
from shapely.geometry import Polygon,Point
from shapely.strtree import STRtree
D=sys.argv[1];R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
KX=111320*math.cos(math.radians(38.2605));tf=lambda g:shapely.transform(g,lambda a:np.c_[(a[:,0]-140.878)*KX,-(a[:,1]-38.2605)*111000])
nm=lambda n:(n or {}).get('primary') or '' if n else ''
# ---- 種類の一覧。番号は js/kind.js と同じ ----
KN='不明 コンビニ スーパー ドラッグ 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 宝飾 美容 整体 診療所 歯科 ホテル 銀行 不動産 事務所 塾 娯楽 ジム 本・趣味 電器 花・雑貨 百円 酒 洗濯 家具・工具 自動車 給油所 郵便 眼鏡 旅行 葬祭 文化 寺社 大学 学校 幼稚園 病院 役所 警察 消防 駐車場 動物 駅 倉庫 商業施設 図書館 集合住宅 住宅 教会 体育館 食料品'.split()
K={k:i for i,k in enumerate(KN)}
TAX=[('convenience_store','コンビニ'),('grocery_store|supermarket|farmers_market|warehouse_club|produce_store|butcher|fishmonger|seafood_market','スーパー'),('pharmacy|drugstore','ドラッグ'),('chinese_rest|ramen|taiwanese|gyoza|noodle','中華'),('sushi|seafood_rest','寿司'),('barbecue|steak|korean','焼肉'),('sake_bar|izakaya|gastropub|beer_bar|beer_garden|bar_and_grill|chicken_rest','居酒屋'),('^bar$|cocktail|^pub$|lounge|wine_bar|speakeasy|dance_club|nightlife|music_venue|whiskey','バー'),('cafe|coffee|tea_room|bubble_tea|smoothie','カフェ'),('bakery|dessert|candy|chocolat|ice_cream|patisserie|donut|delicatessen','ベーカリー'),('fast_food|burger|pizza','ファストフード'),('italian|french|indian|thai|asian_rest|vietnam|bistro|theme_rest|spanish|mexican|american|^restaurant$','レストラン'),('japanese_rest|diner|comfort_food|cafeteria|food_service|food_and_drink|tempura|udon|soba|restaurant','食堂'),('clothing|boutique|bridal|fashion|shoe_store|sporting_goods|outdoor','衣料'),('jewelry|accessories|watch|pawn|second_hand|antique','宝飾'),('hair_|beauty|barber|nail|cosmetic|tattoo|tanning','美容'),('massage|chiropractic|acupunct|spa$|naturopath|osteopath|wellness|alternative_medicine|reflexology','整体'),('dental|dentist|orthodon','歯科'),('hospital','病院'),('doctor|clinic|medicine|dermatology|orthoped|surgery|health_care|ear_nose|optometry|pediatr|outpatient|psych|obstet|urolog','診療所'),('hotel|lodging|hostel|bed_and_breakfast|ryokan','ホテル'),('^bank|credit_union','銀行'),('real_estate|property_management','不動産'),('attorney|account|insurance|corporate|professional|advertis|information_tech|software|employment|architect|engineer|contractor|building_or|legal|consult|web_design|printing|publisher|it_service|industrial|financial|media|manufactur|civic_org|cleaning|electrician|home_service','事務所'),('tutoring|language_school|specialty_school|music_school|vocational|cooking_school|dance_studio|education$','塾'),('karaoke|arcade|casino|bowling|billiard|internet_cafe|betting|amusement|pachinko','娯楽'),('^gym|yoga|martial|fitness|pilates|sports_and','ジム'),('book|hobby|toy|music_and_dvd|musical_inst|camera|arts_crafts|video_game','本・趣味'),('electronics|mobile_phone|computer|appliance','電器'),('flower|florist|gift|souvenir|specialty_store|smoke','花・雑貨'),('discount|variety','百円'),('liquor|beer_wine','酒'),('laundr|dry_clean','洗濯'),('furniture|home_improvement|hardware|building_supply|home_goods|garden','家具・工具'),('gas_station','給油所'),('auto_|automotive|car_dealer|motorcycle|bike_store|tire|car_wash','自動車'),('post_office','郵便'),('eyewear|optical','眼鏡'),('travel|car_rental','旅行'),('funeral|cemetery','葬祭'),('museum|theatre|cinema|art_gallery|cultural|event_venue|planetarium','文化'),('buddhist|shinto|shrine|temple','寺社'),('christian','教会'),('college|university|campus','大学'),('elementary_school|high_school|middle_school|^school','学校'),('preschool|child_care|day_care|kindergarten','幼稚園'),('government|town_hall|community_center|public_service|courthouse|embassy','役所'),('police','警察'),('fire_station','消防'),('veterinar|pet_','動物'),('department_store|shopping_mall|shopping_center','商業施設'),('library','図書館'),('warehouse|freight|storage','倉庫'),('stadium|recreation_center|swimming','体育館')]
TAX=[(re.compile(a),K[b]) for a,b in TAX]
CLS={'house':'住宅','detached':'住宅','terrace':'住宅','apartments':'集合住宅','dormitory':'集合住宅','university':'大学','college':'大学','school':'学校','kindergarten':'幼稚園','hospital':'病院','hotel':'ホテル','parking':'駐車場','warehouse':'倉庫','industrial':'倉庫','office':'事務所','temple':'寺社','shrine':'寺社','church':'教会','chapel':'教会','cathedral':'教会','fire_station':'消防','post_office':'郵便','library':'図書館','train_station':'駅','civic':'役所','public':'役所','government':'役所','garage':'駐車場'}
NAME=[('セブン.?イレブン|ファミリーマート|ローソン|ミニストップ|デイリーヤマザキ|ニューデイズ|NewDays','コンビニ'),('生協|ヨークベニマル|イトーチェーン|業務スーパー|スーパー(?!ホテル|コンピュ)|フレスコ|マックスバリュ|ビッグハウス|ウジエ|西友|成城石井|まいばすけっと|ザ・ビッグ|COOP|コープ|マルシェ|つかさ屋|フーズ','スーパー'),('イオンモール|イオン仙台|三越|藤崎|パルコ|エスパル|S-PAL|フォーラス|ショッピング|プラザ館|アクロスプラザ|フレスポ|フォレオ|ブランチ','商業施設'),('ツルハ|薬王堂|マツモトキヨシ|サンドラッグ|ウエルシア|ウェルシア|カワチ|クリエイト|薬局|ドラッグ','ドラッグ'),('ケーズデンキ|ヤマダ|ヨドバシ|ビックカメラ','電器'),('ダイシン|コメリ|カインズ|ホーマック|DCM|ホームセンター|ニトリ|ビバホーム','家具・工具'),('ダイソー|セリア|キャンドゥ|ドン.?キホーテ|MEGAドン','百円'),('パチンコ|スロット|ラウンドワン|ボウリング|マルハン|カラオケ|ネットカフェ|快活','娯楽'),('大学病院|病院|医療センター','病院'),('クリニック|医院|内科|整形外科|眼科|耳鼻|小児科|皮膚科','診療所'),('歯科','歯科'),('小学校|中学校|高等学校|高校|支援学校','学校'),('幼稚園|保育園|保育所|こども園','幼稚園'),('大学|学部|研究科|研究所|キャンパス|講義棟|研究棟','大学'),('交番|駐在所|警察署|派出所','警察'),('消防','消防'),('郵便局','郵便'),('銀行|信用金庫|信用組合|七十七','銀行'),('区役所|市役所|県庁|合同庁舎|市民センター|コミュニティ|裁判所|税務署|法務局|公会堂|児童館','役所'),('図書館','図書館'),('体育館|武道館|アリーナ|プール','体育館'),('ホテル|旅館|イン$','ホテル'),('神社|八幡宮|天満宮|寺$|院$|観音堂','寺社'),('教会','教会'),('駐車場|パーキング|駐輪場','駐車場'),('ENEOS|出光|apollostation|コスモ石油|エネオス|給油所|サービスステーション','給油所'),('マンション|ハイツ|コーポ|レジデンス|アパート|メゾン|ハイム|寮|宿舎','集合住宅'),('倉庫','倉庫'),('ビル$|ビルディング|会館$','事務所')]
NAME=[(re.compile(a),K[b]) for a,b in NAME]
def by_name(n):
    for a,k in NAME:
        if a.search(n):return k
    return 0
def by_tax(t):
    for a,k in TAX:
        if a.search(t):return k
    return 0
# 店の看板の色 (地・帯・文字)。実在の商標は使わず、色の並びだけ系列の雰囲気に合わせる
BR=[('セブン.?イレブン|7-ELEVEN',1),('ファミリーマート|FamilyMart',2),('ローソン|LAWSON|Lawson',3),('ミニストップ|Ministop|MINISTOP',4),('デイリーヤマザキ|Daily',5),('生協|COOP|コープ',6),('ヨークベニマル',7),('イオン|マックスバリュ|まいばすけっと|ザ・ビッグ',8),('ウジエ',9),('西友',10),('ツルハ',11),('薬王堂',12),('マツモトキヨシ',13),('サンドラッグ',14),('ウエルシア|ウェルシア|カワチ',15),('ケーズデンキ',16),('ヤマダ',17),('ヨドバシ',18),('ダイソー',19),('ドン.?キホーテ|Quijote|MEGAドン',20),('ニトリ',21),('ENEOS|エネオス',22),('出光|apollo',23),('コスモ',24),('マクドナルド|McDonald',25),('ケンタッキー|KFC',26),('モスバーガー',27),('吉野家|Yoshinoya',28),('すき家|なか卯',29),('ガスト|ジョナサン|ココス|サイゼリヤ|デニーズ|ビッグボーイ|ロイヤルホスト|びっくりドンキー',30),('スターバックス|Starbucks',31),('ドトール|タリーズ|コメダ',32),('ユニクロ|Uniqlo|UNIQLO|GU',33),('郵便局',34),('七十七',35),('業務スーパー',36),('ダイシン|コメリ|カインズ|DCM|ホーマック',37),('アクロス|フォレオ|フレスポ',38),('大戸屋|やよい軒|ほっともっと',39),('くら寿司|スシロー|はま寿司|かっぱ寿司|平禄',40)]
BR=[(re.compile(a),b) for a,b in BR]
def brand(n):
    for a,b in BR:
        if a.search(n):return b
    return 0
def city():
    t=open(R+'/js/city-data.js').read();h=json.loads(re.search(r'export const head=(.*?);\n',t).group(1));a=np.frombuffer(zlib.decompress(base64.b64decode(re.search(r'data="(.*?)"',t).group(1))),'<i4');o,n=h['sec']['B'];a=a[o:o+n].tolist();B=[];i=0
    while i<len(a):n,ty,ht=a[i:i+3];i+=3;B.append((Polygon(np.array(a[i:i+2*n]).reshape(-1,2).cumsum(0)/10).buffer(0) if ty!=9 else None,ty,ht/10));i+=2*n
    return h,B
P=lambda t:pq.read_table(f'{D}/{t}.parquet').to_pylist()
if __name__=='__main__':
    h,B=city();N=len(B);live=[i for i in range(N) if B[i][1]!=9];T=STRtree([B[i][0] for i in live]);X0,Z0,X1,Z1=h['b'];AREA=shapely.box(X0,Z0,X1,Z1)
    area=np.array([b[0].area if b[0] is not None else 0 for b in B]);ht=np.array([b[2] for b in B])
    kind=np.zeros(N,int);name=['']*N;src=['']*N;wall={};ten=collections.defaultdict(list);br=np.zeros(N,int);sc=np.zeros(N)
    # 1. 地図の建物の用途と名前
    for x in P('building'):
        g=fix=shapely.make_valid(tf(wkb.loads(x['geometry'])))
        if not AREA.contains(g.centroid):continue
        n=nm(x['names']);k=CLS.get(x['class'] or '',None);k=K[k] if k else 0;kn=by_name(n) if n else 0
        if kn and (not k or k in(K['集合住宅'],K['大学'],K['学校'],K['役所'],K['事務所']) and kn in(K['図書館'],K['体育館'],K['病院'],K['集合住宅'],K['警察'],K['消防'],K['幼稚園'],K['診療所'])):k=kn
        for j in T.query(g,'intersects'):
            i=live[j];a=B[i][0].intersection(g).area/area[i]
            if a>.5 and a*min(area[i],g.area)>sc[i]:
                sc[i]=a*min(area[i],g.area);kind[i]=k;src[i]='osm' if k else ''
                if a*area[i]>.35*g.area or not n:name[i]=n;br[i]=brand(n) if n else 0
                if x['facade_color'] and x['facade_color'].startswith('#') and len(x['facade_color'])==7:wall[i]=x['facade_color']
    # 2. 大学・学校・病院の敷地にある、用途のわからない建物
    CAMP=[]
    for x in P('land_use'):
        g=shapely.make_valid(tf(wkb.loads(x['geometry'])));n=nm(x['names']);c=x['class']
        k={'university':'大学','college':'大学','school':'学校','kindergarten':'幼稚園','hospital':'病院'}.get(c)
        if not k or 'olygon' not in g.geom_type or not g.intersects(AREA):continue
        CAMP.append((n,K[k],g))
    camp=[-1]*N;CAMP.sort(key=lambda c:-c[2].area)
    for ci,(n,k,g) in enumerate(CAMP):
        for j in T.query(g,'contains'):
            i=live[j]
            if n or camp[i]<0:camp[i]=ci
            if kind[i] in(0,K['住宅'],K['事務所']) and area[i]>60:kind[i]=k;src[i]='敷地'
    # 3. 店・施設の位置
    pl=[x for x in P('place')];cnt=collections.Counter();gas=[]
    big={K[k] for k in('スーパー','商業施設','病院','ホテル','学校','大学','幼稚園','警察','消防','郵便','給油所','家具・工具','葬祭','寺社','教会','役所','図書館','自動車','電器','倉庫','体育館','文化')}
    solo={}
    for x in pl:
        t=(x['taxonomy'] or {}).get('primary') or '';n=nm(x['names']);b=nm((x['brand'] or {}).get('names'));g=tf(wkb.loads(x['geometry']))
        if not AREA.contains(g) or x['confidence']<.45 or x['operating_status'] not in(None,'open') or re.search('^atm$|rental_kiosk|^parking$|bike_rental|locker|bridge|river|mountain|^park$|historic_site|monument|sculpture|street_art|photo_booth|_station$|lottery|public_plaza',t) and not re.search('gas_station|police|fire_station',t):continue
        if re.search('ATM|出張所$|商店街|自動販売機',n):continue
        k=by_name(n+' '+b);kt=by_tax(t);strong=k in(K['コンビニ'],K['スーパー'],K['商業施設'],K['ドラッグ'],K['電器'],K['家具・工具'],K['百円'],K['給油所'],K['警察'],K['消防'],K['郵便'],K['病院'],K['銀行'],K['学校'],K['幼稚園'],K['歯科'],K['診療所'],K['ホテル'],K['図書館'],K['娯楽'])
        if t in('convenience_store','gas_station'):k=kt
        elif not strong:k=kt or k
        if not k:continue
        if k==K['大学'] and x['confidence']<.7:continue
        if k==K['給油所']:gas.append((g,brand(n+b)))
        js=[j for j in T.query(g.buffer(.5),'intersects')]
        if js:j=min(js,key=lambda j:area[live[j]]);d=0
        else:
            q=T.query_nearest(g,return_distance=True);j=q[0][0];d=q[1][0]
            if k in big and d<30:                  # 大きい店は、駐車場に点があることが多い。近くの大きい建物を選ぶ
                c=[jj for jj in T.query(g.buffer(35),'intersects') if area[live[jj]]>250 and not src[live[jj]]=='osm']
                if c:j=max(c,key=lambda jj:area[live[jj]]/(8+T.geometries[jj].distance(g))**1.3);d=min(d,8)
        if d>14:cnt['遠い']+=1;continue
        i=live[j];ten[i].append((k,x['confidence'],brand(n+' '+b),n));cnt[KN[k]]+=1
    FD=K['食料品'];SU=K['スーパー'];ML=K['商業施設']
    for i,l in ten.items():                          # 小さな八百屋・肉屋はスーパーにしない。テナント名の「○○三越店」を百貨店にしない
        l[:]=[(FD if t[0]==SU and not t[2] and (area[i]<240 or not re.search('スーパー|フレッシュ|ストア|マート|市場|生協',t[3])) else (K['衣料'] if t[0]==ML and re.search('.(店|フロア|館内)$',t[3]) and area[i]<3000 and not re.search('^(イオン|三越|藤崎|エスパル|S-PAL)',t[3]) else t[0]),*t[1:]) for t in l]
    for i,l in ten.items():
        l.sort(key=lambda t:-t[1]);c=collections.Counter(t[0] for t in l);top=[t for t in l if t[0] in big and (ht[i]<14 or t[0] in(K['ホテル'],K['病院'],ML,K['大学'],K['学校'],K['警察'],K['消防']) or t[2] in(16,17,18))]
        free=kind[i] in(0,K['事務所']) or kind[i]==K['住宅'];one=len(l)<=3 and ht[i]<14
        if free and top:kind[i]=top[0][0];name[i]=name[i] or top[0][3];br[i]=br[i] or top[0][2];src[i]='店'
        elif (free or kind[i]==K['集合住宅'] and area[i]<90) and one:kind[i]=l[0][0];br[i]=br[i] or l[0][2];src[i]='店'
        elif kind[i]==0:kind[i]=K['事務所'];src[i]='雑居'
        if not br[i] and kind[i] not in(K['大学'],K['学校'],K['病院']):br[i]=next((t[2] for t in l if t[2] and t[0]==kind[i]),0)
    # 4. 残り: 種類 t から
    for i in live:
        if not kind[i]:kind[i]={0:K['住宅'],1:K['集合住宅'],2:K['事務所'],3:K['事務所'],4:0,5:K['倉庫'] if area[i]>250 else 0,6:K['役所'] if area[i]>200 else 0,7:K['寺社'],8:K['駅']}.get(B[i][1],0)
    # ガソリンスタンド: 屋根(キャノピー)の位置と向き
    roofs=[(shapely.make_valid(tf(wkb.loads(x['geometry']))),x) for x in P('building') if x['class']=='roof'];GS=[]
    for g,b in gas:
        c=[r for r,_ in roofs if r.distance(g)<28 and 40<r.area<900]
        if c:r=min(c,key=lambda r:r.distance(g)).minimum_rotated_rectangle
        else:r=None
        p=r.centroid if r else g
        if any(math.hypot(p.x-q[0],p.y-q[1])<30 for q in GS):continue
        if r:
            c=list(r.exterior.coords);e=[(math.dist(c[k],c[k+1]),c[k],c[k+1]) for k in(0,1)];e.sort(reverse=True);L,a,b_=e[0];GS.append([round(p.x,1),round(p.y,1),round(L,1),round(e[1][0],1),round(math.atan2(b_[0]-a[0],b_[1]-a[1]),3),b])
        else:GS.append([round(p.x,1),round(p.y,1),0,0,0,b])
    # ---- 色 ----
    b=open(R+'/a/real.bin','rb').read();n=struct.unpack('<I',b[:4])[0];hd=json.loads(b[4:4+n]);V=np.frombuffer(b,np.uint8,hd['v']*32,4+n).reshape(-1,32);vi=V[:,6:8].copy().view('<u2').ravel();st=V[:,19].astype(np.int8);col=V[:,24:27].astype(float);pal=collections.defaultdict(list)
    G=lambda i:{K['住宅']:0,K['集合住宅']:1,K['事務所']:2,K['大学']:3,K['学校']:3,K['病院']:3,K['役所']:3,K['倉庫']:4,K['駐車場']:4,K['ホテル']:2,K['寺社']:6}.get(kind[i],5)
    for i in np.unique(vi):
        m=(vi==i)&(st>=0)
        if m.sum()<4 or i>=N:continue
        c=np.median(col[m],0);y=c@[.3,.59,.11]
        if 70<y<235:pal[(G(i),int(area[i]>400))].append(c)
    PL=[];WB=np.median(np.array(sum(pal.values(),[])),0)
    for g in range(7):
        c=np.array(sum([pal[(g,a)] for a in(0,1)],[]) or [[170,165,155]]);
        if len(c)<25:c=np.concatenate([c,np.array(pal[(5,0)]+pal[(2,1)])])
        y=c@[.3,.59,.11];c=c[(y>np.percentile(y,12))];c=c[np.argsort(c@[.3,.59,.11])];q=c[np.linspace(0,len(c)-1,32).astype(int)] if len(c)>32 else c
        # 空から撮った写真は暗く、緑がかっている。白い壁が白く見えるように明るさと色かぶりを直す
        q=q*(WB/WB.mean())**-1*np.array([1.03,1.,.95]);y=q@[.3,.59,.11];y2=np.interp(y,np.percentile(y,[0,10,50,90,100]),[105,132,188,224,236]);m=q.mean(1,keepdims=True);q=(m+(q-m)*1.45)*(y2/y)[:,None]
        for v in q:                                               # 明るい緑や桃色の壁は実際にはまれ(写真のむら)なので弱める
            m1=v.mean();k=.35 if v[1]>max(v[0],v[2]) else .45 if v[0]-v[1]>26 and m1>170 else .8 if m1>200 else 1;v[:]=m1+(v-m1)*k
        PL.append(np.clip(q,40,242).round().astype(int).tolist())
    print('壁の色の見本',[len(v) for v in PL],[np.mean(v,0).round().tolist() for v in PL])
    roof=np.load(sys.argv[2]) if len(sys.argv)>2 else None        # N×4: r,g,b,確かさ
    if roof is not None:                                         # 空の青かぶりを取り、かすみで薄まった色味を戻す
        c=roof[:,:3]*np.array([1.035,1.0,.96]);m=c.mean(1,keepdims=True);c=np.clip(m+(c-m)*1.22,8,240);roof[:,:3]=np.clip(205*(c/240)**1.4,14,205).round()  # 日なたの写真は明るすぎるので暗めに戻す
    # ---- 書き出し ----
    pub={K[k] for k in('大学','学校','幼稚園','病院','役所','警察','消防','図書館','寺社','教会','文化','郵便','駅','体育館')}
    nl=[];ni={}
    def nid(s):
        if s not in ni:ni[s]=len(nl);nl.append(s)
        return ni[s]
    blob=bytearray();nms={};tn={}
    for i in range(N):
        w=wall.get(i);wc=[int(w[j:j+2],16) for j in(1,3,5)] if w else [0,0,0];rc=[int(v) for v in roof[i][:3]] if roof is not None and i<len(roof) and roof[i][3]>0 else [0,0,0]
        blob+=bytes([int(kind[i]),int(br[i]),*wc,*[int(v) for v in rc[:3]],G(i) if B[i][1]!=9 else 0])
        if B[i][1]==9:continue
        c=CAMP[camp[i]][0] if camp[i]>=0 else ''
        if kind[i] in pub and (name[i] or c):nms[i]=[nid(c) if c else -1,nid(name[i]) if name[i] else -1]
        elif name[i] and (ht[i]>38 or area[i]>2500) and not br[i]:nms[i]=[-1,nid(name[i])]
        if ten.get(i):tn[i]=[t[0] for t in ten[i][:8]]
    ALN=zlib.compress(bytes(blob),9)
    CP=[[n,round(g.centroid.x),round(g.centroid.y),k,round(g.area)] for n,k,g in CAMP if n and AREA.contains(g.centroid) and g.area>8000]
    open(R+'/js/use-data.js','w').write('// 自動生成: tools/build_use.py  地図 © OpenStreetMap contributors, Overture Maps Foundation (店・施設の位置: Meta, Foursquare, Microsoft ほか)\nexport const N='+str(N)+',pal='+json.dumps(PL,separators=(',',':'))+',words='+json.dumps(nl,ensure_ascii=False,separators=(',',':'))+',bnames='+json.dumps(nms,separators=(',',':'))+',tenants='+json.dumps(tn,separators=(',',':'))+',gas='+json.dumps(GS,separators=(',',':'))+',campus='+json.dumps(CP,ensure_ascii=False,separators=(',',':'))+';\nexport const data="'+base64.b64encode(ALN).decode()+'";\n')
    print('使った店の数',sum(len(v) for v in ten.values()),cnt.most_common(70));print('種類',[(KN[k],c) for k,c in collections.Counter(kind[live].tolist()).most_common()]);print('色のある建物',len(wall),'給油所',len(GS),'名前',len(nms),os.path.getsize(R+'/js/use-data.js')//1000,'KB')
    for k in('スーパー','商業施設','家具・工具'):print(k,[(name[i] or '-',round(area[i]),[t[3] for t in ten.get(i,[])][:2]) for i in live if kind[i]==K[k]][:40])
