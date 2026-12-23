# Signal Pin v0.1.2 共有用キット

Minecraft のアドオン共有サイトにアップロードするための一式です。

## ファイル

- `signal-pin_v0.1.2.mcaddon` — これをアップロードするのが基本
- `signal-pin_v0.1.2_BP.mcpack` — BP 単体
- `signal-pin_v0.1.2_RP.mcpack` — RP 単体
- `pack_icon_512.png` — サイトのプロジェクト画像用（ピクセルアートのロゴ）
- `mcpedl_thumbnail_720x340.png` — MCPEDL 同期用サムネイル（画像タイトルを `MCPEDL` にする）
- `description-ja.txt` / `description-en.txt` — 説明文
- `submission.md` — 投稿手順とコピペ用テキスト
- `README.md` — 共有用README
- `screenshots/` — 実際にゲーム内で撮影したスクリーンショット2枚（番号順に並べる）

## スクリーンショット

1. `01-signal-menu.jpg` — 合図ピンのメニュー画面（5種類の合図と設定）
2. `02-hud-and-beam.jpg` — 通常ワールドで「ここ見て」を送信し、HUDの矢印・距離と光の柱が表示された様子

## バージョン

- 公開版: **v0.1.2**
- GitHub Releases / CurseForge / MCPEDL / クラフターズコロニー / AORIN のバージョンは v0.1.2

## おすすめの公開先

1. **CurseForge** — Minecraft Bedrock / Addons。MCPEDL は CurseForge から同期されます
2. **MCPEDL** — CurseForge 側で 3rd party distribution を許可し、サムネイルのタイトルを `MCPEDL` にすると同期対象になります
3. **GitHub Releases** — `mcaddon_signal-pin` の v0.1.2 に `.mcaddon` / `.mcpack` を添付
4. **クラフターズコロニー / AORIN** — 日本語向け共有サイト
5. **公式サイト** — `site.json` を更新して `./update-site.sh signal-pin`

## ライセンス

MIT（`LICENSE`）。CurseForge の Project Distribution は **allow 3rd party distribution を有効**にしてください。
