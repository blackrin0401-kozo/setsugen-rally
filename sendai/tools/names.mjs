// 店の名前と看板の字を作る。build_shops.py のあとに動かす: node tools/names.mjs <shops.json>  → js/name-data.js
// 1行 = 正式な名前 \t 看板の字 \t 小さい字 \t 系列 \t 書体。並びは omise-data.js と同じ
import fs from 'fs';import zlib from 'zlib';import path from 'path';import {fileURLToPath} from 'url';
const R=path.join(path.dirname(fileURLToPath(import.meta.url)),'..'),L=JSON.parse(fs.readFileSync(process.argv[2])),{ST}=await import(path.join(R,'js/mei.js')+'?'+Date.now());
const KN='不明 コンビニ スーパー ドラッグ 食堂 中華 寿司 焼肉 居酒屋 バー カフェ ベーカリー ファストフード レストラン 衣料 宝飾 美容 整体 診療所 歯科 ホテル 銀行 不動産 事務所 塾 娯楽 ジム 本・趣味 電器 花・雑貨 百円 酒 洗濯 家具・工具 自動車 給油所 郵便 眼鏡 旅行 葬祭 文化 寺社 大学 学校 幼稚園 病院 役所 警察 消防 駐車場 動物 駅 倉庫 商業施設 図書館 集合住宅 住宅 教会 体育館 食料品'.split(' ');
// 系列の見分け。上から順に見る。K=業種がこれのときだけ
const B=[
['rikyu','利久(?!うどん)|Rikyu|利休 大和'],['kisuke','(牛たん|割烹) ?喜助'],['tasukeU','旨味太助'],['tasuke','^(味 ?)?太助|味太助'],['date','伊達の牛たん'],['zenjiro','善[治次]郎'],['kaku','牛[たタ][んン](料理|焼き) ?閣|^閣 '],['jinchu','陣中'],['higashiyama','牛たん ?東山'],['fukusuke','牛たん ?福助'],['tsukasa','牛たん(焼き|炭焼)? ?司'],['ichiryu','たん焼き 一隆'],['yamasho','ヤマジョウ'],['kyusuke','牛たん焼助'],['beko','べこ政宗'],
['kanezaki','鐘崎(?!屋)'],['abekama','阿部蒲鉾'],['shiraken','白謙'],['saryo','ずんだ茶寮'],['sanzen','菓匠三全'],['kokonoe','九重本舗'],['tamazawa','玉澤総本店|青葉並木玉澤'],['murakami','村上屋餅'],['hikoichi','^彦いち'],['baisao','^賣茶翁'],['shiromatsu','白松がモナカ'],['kikusui','喜久水庵'],['fujiyaS','ふじや千舟'],['shimanuki','しまぬき'],['gengo','源吾茶屋'],['itagaki','いたがき|ITAGAKI|フルーツボックス'],['mitsuya','門間屋|門間箪笥'],
['ryutei','^(中国料理 ?)?龍亭'],['pekin','^北京餃子'],['azuma','ひとくち餃子 ?あずま'],['kaichi','中華そば ?嘉一'],['shinobu','^(中華そば ?)?志のぶ'],['seiryu','成龍萬寿山'],['chukaya','中嘉屋'],['kaiji','らーめんかいじ'],['kumasan','熊さんらーめん'],['tairyu','泰陽楼'],
['isshin','^一心(?!寿司)'],['genji','^源氏$'],['jiraiya','地雷也'],['torishin','酒の穴 ?鳥心'],['tomiki','^富貴寿司'],['fukuzushi','^福寿司'],['hokushin','魚の北辰'],['nadaman','なだ万'],['daido','大同苑'],['taizan','焼肉 ?泰山'],['sansui','三水苑'],['hoshiyama','ホシヤマ珈琲'],['casta','珈巣多夢'],['morisei','森民茶房'],['koohikan','^珈琲館'],
['seven','セブン.?イレブン|7-?ELEVEN','コンビニ'],['famima','ファミリーマート|FamilyMart|サンクス','コンビニ'],['lawson','ローソン|LAWSON|Lawson','コンビニ'],['mini','ミニストップ|MINI ?STOP|Ministop|Minishop','コンビニ'],['daily','デイリ.?ヤマザキ|Daily Yamazaki','コンビニ'],['newdays','NewDays|ニューデイズ','コンビニ'],
['coop','みやぎ生協|COOP|コープ'],['york','ヨークベニマル'],['aeon','^イオン(?!薬局)|マックスバリュ|まいばすけっと|^AEON'],['ujie','ウジエ'],['seiyu','西友|SEIYU|Seiyu'],['gyomu','業務スーパー'],['yamaya','^やまや( |$|仙台|.*店)','酒 スーパー 食料品'],
['tsuruha','ツルハ|Tsuruha'],['yakuodo','薬王堂'],['matsukiyo','マツモトキヨシ|Matsumoto ?Kiyoshi'],['sundrug','サンドラッグ'],['welcia','ウ[エェ]ルシア|カワチ'],['tomods',"トモズ|Tomod"],['chozai','^日本調剤'],['hikari','^ひかり薬局'],['kamei','カメイ調剤'],['nanohana','なの花薬局'],
['ks','ケーズデンキ'],['yamada','ヤマダデンキ|ヤマダ電機|^ヤマダ'],['yodobashi','^ヨドバシ|^Yodobashi'],['kitamura','カメラのキタムラ'],['daiso','ダイソー|DAISO'],['cando','キャンドゥ|Can ?Do'],['seria','^セリア|^Seria( |$)'],['coins','3COINS|スリーコインズ'],['donki','ドン.?キホーテ|MEGAドン'],['nitori','ニトリ'],['loft','^(仙台)?ロフト|^(Sendai )?LOFT'],['tokyuhands','^(東急)?ハンズ'],['muji','無印良品|^MUJI( |$)'],
['mcd','マクドナルド|McDonald'],['kfc','ケンタッキー|^KFC'],['mos','モスバーガー'],['lotteria','ゼッテリア|ロッテリア|Lotteria'],['misdo','ミスタードーナツ|Mister Donut'],['subway','サブウェイ|^SUBWAY|^Subway( |$)','ファストフード レストラン カフェ'],['burgerk','バーガーキング|BURGER KING|Burger King'],['sasebo','佐世保バーガー'],
['yoshi','吉野家|Yoshinoya'],['sukiya','すき家|Sukiya$'],['matsuya','^松屋( |$|仙台|.*店)|^Matsuya( |$)'],['nakau','なか卯'],['hanamaru','はなまるうどん'],['marugame','丸亀製麺'],['tendon','^天丼てんや|^てんや'],['handaya','半田屋(?!酒)'],['kourakuen','幸楽苑'],['hottomotto','ほっともっと'],['kamado','本家かまどや'],['ootoya','大[戸戶]屋'],['yayoi','やよい軒'],['coco1','CoCo ?壱|ココ壱|Coco Ichi|CoCo ICHI'],
['gusto','^ガスト'],['saize','サイゼリヤ|Saizeriya'],['royal','ロイヤルホスト'],['bigboy','ビッグボーイ'],['kamapasta','鎌倉パスタ'],['syabuyo','しゃぶ葉'],['marumatsu','まるまつ'],['cocos',"^ココス"],['denny','デニーズ'],
['sushiro','スシロー'],['hama','はま寿司'],['kura','くら寿司'],['heiroku','平禄'],['kanno','鮨勘'],
['starbucks','スターバックス|Starbucks|STARBUCKS'],['doutor','ドトール|Doutor'],['tullys',"タリーズ|Tully"],['komeda','コメダ珈琲|Komeda'],['ueshima','上島珈琲'],['veloce','ベローチェ'],['hoshino','星乃珈琲'],['b31','サーティワン|Baskin'],['godiva','ゴディバ|GODIVA|Godiva'],['fujiya','^不二家'],['chateraise','シャトレーゼ'],['krispy','クリスピー.?クリーム|Krispy'],['stmarc','サンマルク'],
['torikizoku','鳥貴族'],['uotami','^魚民'],['shiroki','^白木屋'],['tsukada','塚田農場'],['kushitori','^串鳥'],['daikichi','やきとり大吉'],['tanaka','串カツ田中'],['shinjidai','^新時代'],['akakara','^赤から'],['danmaya','だんまや水産'],['toriichi','とりいちず'],['wan','くいもの屋わん'],['hub','^HUB( |$)|^ハブ'],['tokiwa','ときわ亭'],['gyukaku','^牛角'],['niku29','肉十八'],['yaro','すた丼'],
['ippudo','一風堂|Ippudo'],['ichiran','^一蘭|^Ichiran'],['sendaikko','仙台っ子'],['suehiro','末廣ラーメン'],['billy','ラーメン.?ビリー'],['machida','^町田商店'],['mutsumiya','^むつみ屋'],
['domino','ドミノ.?ピザ'],['pizzala','ピザーラ'],['pizzahut','ピザハット'],
['uniqlo','ユニクロ|UNIQLO|Uniqlo'],['gu','^(GU|ジーユー)( |$|仙台)'],['aoki','^AOKI( |$)'],['aoyama','洋服の青山'],['abc','ABC-?マート|ABC-?MART','衣料'],['shimamura','しまむら'],['jins','^JINS'],['owndays','OWNDAYS|オンデーズ'],['zoff','^Zoff'],['aizawa','メガネの相沢'],['ships','^SHIPS'],
['docomo','ドコモショップ|^docomo'],['au','^(au|ａｕ|AU|au Style|auショップ)( |$|ショップ|Style)'],['softbank','ソフトバンク|SoftBank|Softbank'],['rakuten','楽天モバイル(?!.*パーク)'],
['bk77','七十七銀行|77 ?Bank'],['bksendai','^仙台銀行'],['mori','杜の都信用金庫'],['yucho','ゆうちょ銀行'],['post','郵便局'],['mizuho','みずほ銀行'],['mufg','三菱UFJ銀行'],['smbc','三井住友銀行'],
['echo','ビッグエコー'],['banban','カラオケ ?バンバン'],['manekineko','まねきねこ'],['kaikatsu','快活'],['tsutaya','TSUTAYA|Tsutaya|蔦屋'],['bookoff','ブックオフ|BOOKOFF'],['animate','アニメイト|^animate'],
['chocozap','chocoZAP'],['anytime','エニタイム|ANYTIME'],['curves','^カーブス'],['qb','^QBハウス|^QB ?HOUSE'],['agu','^Agu '],['meiko','明光義塾'],['kawai','^河合塾'],['toshin','^東進'],['eiko','栄光ゼミナール'],['hoken','ほけんの窓口'],['yamato','^ヤマト運輸'],['sagawa','^佐川急便'],['takano','クリーニングタカノ'],['daikoku','^大黒屋( |$|仙台)','宝飾 商業施設 花・雑貨'],['toyota','トヨタレンタ'],
['spal','^(S-PAL|エスパル)( ?仙台)?( ?(本館|東館|II|2|Ⅱ))?$'],['parco','^仙台 ?(PARCO|パルコ|parco)[ 2２]*$'],['fujisaki','^藤崎( ?本館)?$'],['mitsuko','^仙台三越$'],
].map(([k,r,n])=>[k,new RegExp(r),n&&new Set(n.split(' '))]);
for(const[k]of B)if(!ST[k])throw Error('色がない '+k);
const GEN=/^(居酒屋|大衆酒場|酒場|炭火焼?|炭火(焼|串)焼?[^ ]{0,3}|焼肉|焼鳥|焼き鳥|やきとり|牛たん(炭焼|焼き?|料理)?|牛タン[^ ]{0,4}|中華そば|らーめん|ラーメン|つけ麺|麺屋|麺処|拉麺|担々麺|油そば|中国料理|中華料理|中華|鮨|寿司|すし|江戸前|天ぷら|とんかつ|そば処|蕎麦|手打ちそば|十割そば|うどん|日本料理|和食処?|和食家|割烹|小料理|旬菜|旬彩|旬魚[^ ]*|酒処|地酒処|呑処|呑み処|味処|食事処|お食事処|甘味処|喫茶|喫茶店|珈琲|カフェ|バー|スナック|パブ|ラウンジ|カラオケ|ビストロ|レストラン|イタリアン|フランス料理|韓国(家庭)?料理|インド料理|焼肉・ホルモン|ホルモン|博多もつ鍋|餃子|遊食屋|創作ダイニング|なごみだいにんぐ|串焼?|炉端焼?|立呑み?|美容室|美容院|理容室?|ヘアサロン|ネイルサロン|リラクゼーション(サロン)?|整体院?|ホテル|旅館|パティスリー|フランス菓子|洋菓子|パン工房|ベーカリー|元祖|本家|名代|三代目|二代目|[Bb]ar|BAR|[Cc]af[eé]|CAFE|[Hh]air|HAIR|[Nn]ail|NAIL|[Bb]istro|BISTRO|Ristorante|Trattoria|Osteria|OSTERIA|Pizzeria|Patisserie|Restaurant|Dining|DINING|Salon|Hotel|HOTEL|Shot ?Bar|Club|CLUB|Snack|Pub|Lounge|個別指導の?[^ ]*|からあげ専門店|買取専門店|うまいもん酒場|株式会社|有限会社)$/;
const PL='仙台|東北|宮城|国分町|一番町|本町|中央|五橋|青葉|長町|榴岡|榴ヶ岡|東口|駅前|クリスロード|名掛丁|広瀬|定禅寺|二日町|宮町|上杉|河原町|荒町|原町|幸町|新寺|木町|八幡|西多賀|小田原|藤崎|三越|エスパル|PARCO|パルコ|ヨドバシ|イービーンズ|イオン|若林|大和町|卸町|錦町|花京院|晩翠|アエル|大町|北目町|南町|勾当台|サンモール|北四番丁|東照宮|連坊|愛宕|台原|北仙台|南小泉|楽天|稲荷小路|虎屋横|新伝馬|東七番丁|東一番丁|駅';
const wd=s=>[...s].reduce((a,c)=>a+(c.charCodeAt(0)<0x250||/[ｦ-ﾟ]/.test(c)?.55:1),0);
let drop=0;
function name(n0,kn){let n=n0.normalize('NFKC').replace(/[\t\n\r]/g,' ').replace(/戶/g,'戸').replace(/\s+/g,' ').trim();if(!n)return['','','',''];
 // 個人の名前らしいものは出さない (美容師などの個人の登録)
 if(/^(美容|整体|塾)$/.test(kn)&&/^[一-龠々]{1,3} [一-龠々]{2,3}$/.test(n)&&!/[院室屋塾店館堂舎家処]/.test(n)){drop++;return['','','','']}
 for(const[k,r,c]of B)if((!c||c.has(kn))&&r.test(n))return[n,'','',k];
 let m=n,s='';
 const inQ=m.match(/^[\[【(〈]([^\])】〉]+)[\]】)〉]$/);if(inQ)m=inQ[1];
 const jp=m.match(/^([\x20-\x7eÀ-ÿ・'’&]+?) ?[（(]([^()（）]*[ぁ-ヶ一-龠][^()（）]*)[)）]/);           // English (日本語)
 m=m.replace(/[（(【《\[「『〈<][^）)】》\]」』〉>]*[）)】》\]」』〉>]/g,x=>/^[「『]/.test(x)?x.slice(1,-1):' ').replace(/[~〜～-] ?.{3,}[~〜～-]$/,' ').replace(/\s+/g,' ').trim()||(jp?jp[1]:n);
 m=m.replace(/[,。、]+$/,'').replace(/ ?(株式会社|有限会社|\(株\)|\(有\)) ?/g,' ').trim()||m;
 // 支店名をとる
 let q=m.replace(/ [^ ]*(店|支店|本店|校|院内|内)$/,x=>/^ (本店|喫茶店|酒店)$/.test(x)||/(酒|書|商|料理|飯|販売|専門|菓子|餅|珈琲|喫茶)店$/.test(x)?x:'').trim();if(wd(q)>=2)m=q;
 q=m.replace(new RegExp('(JR)?('+PL+')[^ ]*(店|支店|校|院)$'),x=>/(酒|書|料理|飯|専門|菓子|餅|喫茶)店$/.test(x)?x:'').trim();if(wd(q)>=2&&!/[のを・&]$/.test(q))m=q;
 q=m.replace(/ (in )?(Sendai|SENDAI|仙台|sendai)( .*)?$/,'').replace(/ (Store|Shop|Branch|store|shop)$/,'').trim();if(wd(q)>=2)m=q;
 const t=m.split(' ');
 if(t.length>1&&GEN.test(t[0])&&wd(t.slice(1).join(' '))>=1.5){s=t[0];m=t.slice(1).join(' ')}
 if(wd(m)>9&&!/[^\x00-\x7f]/.test(m)){const u=m.split(' ');let i=1;while(i<u.length-1&&wd(u.slice(0,i+1).join(' '))<=9)i++;if(u.length>1){if(!s)s=u.slice(i).join(' ');m=u.slice(0,i).join(' ')}}
 if(wd(m)>9){const u=m.split(/ |・(?=.{4})|\/|～|〜|~/).filter(x=>x);if(u.length>1){const a=u[0],b=u.slice(1).join(' ');if(wd(a)>=2&&wd(a)<=12){if(!s)s=wd(b)<=16?b:'';m=a}}}
 {const g=m.match(/^(居酒屋|大衆酒場|炭火焼肉|炭火焼鳥|焼肉|牛たん|中華そば|麺屋|ラーメン|らーめん|カラオケ(?!ルーム|スタジオ|喫茶|館)|美容室|とんかつ)(.{2,})$/);if(g&&!s&&!/^[のはをがと]/.test(g[2])){s=g[1];m=g[2]}}
 const a=[...m];while(wd(a.join(''))>19)a.pop();m=a.join('').trim();const c=[...s];while(wd(c.join(''))>20)c.pop();s=c.join('').trim();
 return[n,m,s,'']}
const font=(m,kn,gy)=>{const h=[...m].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7)%10;if(!/[ぁ-ヶ一-龠]/.test(m))return 0;if(gy||/^(食堂|寿司|居酒屋|酒)$/.test(kn))return h<7?2:0;if(/^(中華|焼肉)$/.test(kn))return h<5?2:h<8?1:0;if(/^(娯楽|ファストフード)$/.test(kn))return h<6?1:0;if(/^(カフェ|レストラン|ベーカリー|バー)$/.test(kn))return h<3?2:0;return 0};
const O=[],cnt={},C=[new Set,new Set,new Set],ca=(s,f)=>{for(const c of s)C[f].add(c)};
for(const[k,,,gy,n]of L){const kn=KN[k],[a,m,s,key]=name(n,kn);let f=0;if(key){cnt[key]=(cnt[key]||0)+1;f=ST[key][4];ca(ST[key][0],f)}else if(a){f=font(m,kn,gy);ca(m,f);ca(s,0)}O.push([a,m===a?'':m,s,key,f||''].join('\t').replace(/\t+$/,''))}
const txt=O.join('\n');
fs.writeFileSync(R+'/js/name-data.js','// 自動生成: tools/names.mjs  店の名前 © OpenStreetMap contributors, Overture Maps Foundation (Meta, Foursquare, Microsoft, AllThePlaces ほか)\nexport const names="'+zlib.deflateSync(txt,{level:9}).toString('base64')+'";\n');
fs.writeFileSync(path.dirname(process.argv[2])+'/names.txt',txt);fs.writeFileSync(R+'/tools/sign-chars.json',JSON.stringify(C.map(s=>[...s].sort().join(''))));
console.log('店',O.length,'系列',Object.values(cnt).reduce((a,b)=>a+b,0),'個人名で出さない',drop,'字',C.map(s=>s.size),'大きさ',fs.statSync(R+'/js/name-data.js').size);console.log(JSON.stringify(cnt));console.log('0件',Object.keys(ST).filter(k=>!cnt[k]).join(' '));
