# 杜都無頼（もりのみやこ ぶらい）

仙台の中心部（約5km×3.4km）を実際の地図から起こした、オリジナルのオープンワールド・アクションゲーム。
人物・店・団体・車はすべて架空。ブラウザだけで動く。

## 動かす
`sendai/` を静的サーバーで配信して `index.html` を開く（ビルド不要）。

## ファイル
- `js/main.js` 起動・ループ・保存・メニュー / `js/missions.js` 物語・レース・店・タクシー
- `js/sim.js` 車・人・交通・警察・戦い / `js/player.js` 主人公とカメラ / `js/input.js` 操作
- `js/city.js` 街の組み立てと道の検索 / `js/city-data.js` 地図データ（自動生成）
- `js/gfx.js` `js/mats.js` `js/cars.js` `js/people.js` `js/fx.js` `js/signs.js` 見た目 / `js/audio.js` 音

## 直したあと
- 新しい文字を使ったら `python3 tools/build_fonts.py <作業フォルダ>`
- 何か変えたら最後に `python3 tools/build_sw.py`（これを忘れると古い版が残る）
- 地図を作り直すとき `python3 tools/build_city.py <作業フォルダ>`

データと書体のライセンスは `LICENSES.txt`。
