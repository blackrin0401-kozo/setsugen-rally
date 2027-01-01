# 杜都無頼（もりのみやこ ぶらい）

仙台の中心部（約7.8km×4.6km）を実際の地図から起こした、オリジナルのオープンワールド・アクションゲーム。
人物・店・団体・車はすべて架空。ブラウザだけで動く。

## 動かす
`sendai/` を静的サーバーで配信して `index.html` を開く（ビルド不要）。

## ファイル
- `js/main.js` 起動・ループ・保存・メニュー / `js/missions.js` 物語・レース・店・タクシー
- `js/sim.js` 車・人・交通・警察・戦い / `js/player.js` 主人公とカメラ / `js/input.js` 操作
- `js/city.js` 街の組み立てと道の検索 / `js/city-data.js` 地図データ（自動生成）
- `js/sendai.js` 仙台駅（西口・東口）、ペデストリアンデッキ、駅前や市内の目印の建物。店の名前は架空
- `js/eki.js` 仙台駅の中（2階コンコース、3階の新幹線改札と牛たん・すしの通り、東西自由通路、改札内とホーム）。改札・ステンドグラスの位置は OpenStreetMap の座標、店と絵は架空・自作
- `js/koku.js` 国分町（国分町通・稲荷小路・虎屋横丁の正面、看板、石だたみ、門、交番）。道は OpenStreetMap、建物は PLATEAU、看板と1階は創作
- `js/real.js` と `tools/build_plateau.py` 実物の建物。国土交通省 PLATEAU 3D都市モデル（仙台市 2024年度）の輪郭・高さ・立体・壁の写真を使う。遠くは写真、近くは写真から読んだ色・階の高さ・窓の間隔で描き直す。`build_city.py` のあとに1回動かす
- `js/meisho.js` 名所（宮城球場、大崎八幡宮、東照宮、瑞鳳殿、薬師堂、榴岡天満宮、愛宕神社、護国神社、仙台城の石垣と脇櫓）。位置と外形は地図どおり、細部は自作モデル。訪れると「名所めぐり」に記録される（`js/missions.js` の `SIGHT`）
- `js/niwa.js` 住宅地の細部（玄関・ひさし・ベランダ・室外機・塀・生け垣）。家の位置と外形は地図どおり、細部は創作。近くの家だけ作る
- `js/kind.js` `js/use-data.js` と `tools/build_use.py` 建物1棟ごとの用途（コンビニ・スーパー・学校・病院など約50種）と壁の色。用途は OpenStreetMap と Overture Maps の店・施設の位置から決める。壁の色は OpenStreetMap にあればその色、なければ PLATEAU の写真から用途別に集めた実際の壁の色の見本から選ぶ。屋根の色は国土地理院の航空写真から1棟ずつ読む（`tools/build_roof.py`）
- `a/air.webp` `js/air-data.js` と `tools/build_air.py` 国土地理院の航空写真から読んだ地面と緑。敷地ごとの草・土・舗装の明るさ（2mごと）、木の位置・枝の広がり・色づき（約2万4千本）、森の木の色、並木が写っていない通り。写真そのものは入っていない
- `js/tohoku.js` 東北大学 川内厚生会館（中に入れる: 川内の杜ダイニング592席、三日月形の新食堂とカフェ、購買、談話室、中庭76席、西のテント屋根）と萩ホールの正面。席につく学生は時刻で増減。外形は地図、屋根は航空写真、席数・色・つくりは大学が公開している案内と写真を見て作った。店の中の間取りと萩ホールの柱割りは推定
- `js/campus-data.js` 東北大学4キャンパスの校舎282棟の正式名・壁の色・つくり。名前と位置は大学の公開キャンパスマップ、色とつくりは外観を見て手で決めた値（写真そのものは入れていない）。描き方は `js/mats.js` の壁の種類13〜16
- `js/mise.js` 店と施設の外まわり（看板の帯、柱看板、給油所、学校の時計、大学・病院の館名板）。位置と用途は地図どおり。公共の施設は実名、店の名前は架空
- `js/place.js` 町名とその位置（自動生成）
- `js/arcade.js` アーケード街（ハピナ名掛丁・クリスロード・マーブルロードおおまち・ぶらんど～む一番町・サンモール一番町・一番町四丁目）の屋根・床・店先と三瀧山不動院。通りの位置は OpenStreetMap、店は架空
- `js/atlas.js` 看板や表示を1枚の絵にまとめる道具
- `a/` 人物の形と肌・服の絵、路面や壁の表面（約30MB）
- `js/gfx.js` `js/mats.js` `js/cars.js` `js/people.js` `js/fx.js` `js/signs.js` 見た目 / `js/audio.js` 音

## 画質
設定に「軽い・標準・きれい・最高」の4段階。パソコンでは最高から始まり、重いときは自動で下がる（自分で選ぶと固定）。
描画の順番: 影（3段）→ 色と面の向き → 陰りと映り込み → 時間平滑化 → にじみ・光の筋 → 明るさの自動調整 → 仕上げ。

## 直したあと
- 新しい文字を使ったら `python3 tools/build_fonts.py <作業フォルダ>`
- 何か変えたら最後に `python3 tools/build_sw.py`（これを忘れると古い版が残る）
- 人物と表面の絵を作り直すとき `python3 -I tools/build_people.py <ara3d-data の assets> <meshoptimizer>`、`python3 -I tools/build_tex.py <aframe-enviropacks の asset>`
- 地図を作り直すとき `python3 tools/build_city.py <作業フォルダ>`。先に `python3 -I tools/build_ground.py <PLATEAU の b3dm> <作業フォルダ>/ground.npy` を動かしておくと、建物の足もとの高さ（約8.5万棟）から地面を作る
- 地図を作り直したら `python3 -I tools/build_use.py <作業フォルダ>` で建物の用途も作り直す（屋根の色は `python3 -I tools/build_roof.py <写真のフォルダ>` でできる `roof.npy` を2つ目に渡す）
- 続けて `python3 -I tools/build_air.py <写真のフォルダ> <Overture の land.parquet>` で地面と木も作り直す（街路樹と森の木は `city-data.js` の並び順で対応しているため）
- 街の外の山・平野・海を作り直すとき `python3 tools/build_far.py <作業フォルダ>`

データと書体のライセンスは `LICENSES.txt`。

## 街の範囲を変えるとき
`tools/build_city.py` と `tools/build_plateau.py` の範囲（今は東西7.8km・南北4.6km、`X0,X1,Z0,Z1` と `AREA`。200mで割り切れる大きさにする）を変え、build_city.py には PLATEAU をかける前の `city-data.js`、build_plateau.py の3つ目には広げる前の完成品を渡す。今までの建物は番号も形も変わらず、外側だけが足される。
