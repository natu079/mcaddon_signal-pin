# Signal Pin v1.0.0 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## ファイル

- `signal-pin_v1.0.0.mcaddon` — これをアップロードするのが基本
- `signal-pin_v1.0.0_BP.mcpack` — BP 単体
- `signal-pin_v1.0.0_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用（ピクセルアートのロゴ）
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `submission.md` — 投稿手順とコピペ用テキスト
- `README.md` — 共有用README
- `screenshots/` — 実際にゲーム内で撮影したスクリーンショット4枚（番号順に並べる）

## スクリーンショット

1. `01-mode-menu.jpg` — 合図ピンのモードメニュー（現在のモードと狙える距離を表示）
2. `02-mob-pin.jpg` — モブに「危険」をピンした様子（モブ名・座標・HUD・光柱/マーカー）
3. `03-signal-menu.jpg` — 合図ピンのメニュー画面（5種類の合図）
4. `04-hud-and-beam.jpg` — 通常ワールドで「ここ見て」を送信した様子（HUDの矢印・距離と光の柱）

## バージョン

- 公開版: **v1.0.0**
- GitHub Releases / CurseForge / MCPEDL / クラフターズコロニー / AORIN のバージョンは v1.0.0

## おすすめの公開先

1. **CurseForge** — Minecraft Bedrock / Addons。MCPEDL は CurseForge から同期されます
2. **MCPEDL** — CurseForge 側で 3rd party distribution を許可し、サムネイルのタイトルを `MCPEDL` にすると同期対象になります
3. **GitHub Releases** — `mcaddon_signal-pin` の v1.0.0 に `.mcaddon` / `.mcpack` を添付
4. **クラフターズコロニー / AORIN** — 日本語向け共有サイト
5. **公式サイト** — `site.json` を更新して `./update-site.sh signal-pin`

## ライセンス

MIT（`LICENSE`）。CurseForge の Project Distribution は **allow 3rd party distribution を有効**にしてください。
