# Signal Pin v0.1.2 公開手順・状況

## 公開状況（2026-12-23）

- GitHub リポジトリ: **公開済み** — https://github.com/natu079/mcaddon_signal-pin
- GitHub Releases: **公開済み** — https://github.com/natu079/mcaddon_signal-pin/releases/tag/v0.1.2
- CurseForge: **審査中** — プロジェクト作成済み（Project ID `1897220`）
  - 管理画面: https://authors.curseforge.com/#/projects/1897220/files
  - 公開予定 URL: https://www.curseforge.com/minecraft-bedrock/addons/signal-pin
  - ファイル: `Signal Pin v0.1.2`（Release / 26.70）— Processing
  - ライセンス: MIT / Allow distribution to 3rd party
- AORIN: **公開済み** — https://aorin.net/v/Signal-Pin-C19g/
  - サイト表示バージョンは v1.0.0（初回投稿時の既定値）
- MCPEDL: **未同期** — CurseForge 承認後に CurseForge Import（Project ID 1897220）を実行
  - 予定 URL: https://mcpedl.com/signal-pin/
- クラフターズコロニー: **公開済み** — https://minecraft-mcworld.com/284542/
  - ファイル: `signal-pin_v0.1.2.mcaddon`（ZIPではなくmcaddonとして投稿）
  - タグ: アドオン / 統合版 / ユーティリティ / マルチプレイ / 位置共有 / 合図ピン / 便利 / ビーコン / コミュニケーション
- 公式サイト: `site.json` 作成後に `./update-site.sh signal-pin`

## 用意するファイル

| 用途 | ファイル |
| --- | --- |
| プロジェクト画像（アバター） | `pack_icon_512.png` |
| サムネイル（MCPEDL 同期用） | `mcpedl_thumbnail_720x340.png`（タイトルを `MCPEDL` にする） |
| アドオンファイル | `signal-pin_v0.1.2.mcaddon` |
| BP / RP 単体 | `signal-pin_v0.1.2_BP.mcpack` / `signal-pin_v0.1.2_RP.mcpack` |
| スクリーンショット 2枚 | `screenshots/01-signal-menu.jpg` / `02-hud-and-beam.jpg` |
| 説明文 | `description-ja.txt` / `description-en.txt` |
| ライセンス | MIT（ルートの `LICENSE`） |

## スクリーンショット（公開順）

1. `01-signal-menu.jpg` — 合図ピンのメニュー画面。5種類の合図と設定を表示
2. `02-hud-and-beam.jpg` — 通常ワールドで「ここ見て」を送信した様子。HUDの矢印・距離と光の柱を表示

CurseForge に加えて、`mcpedl_thumbnail_720x340.png` をタイトル **`MCPEDL`** でギャラリーに追加済み（3枚目）。

## CurseForge 設定

| 項目 | 値 |
| --- | --- |
| Project name | `Signal Pin` |
| Slug | `signal-pin` |
| Summary | 下の短い説明（英語） |
| Game | `Minecraft Bedrock` |
| Class | `Addons` |
| Main category | `Utility` |
| License | `MIT` |
| Project Distribution | Allow distribution to 3rd party を有効 |
| Version | `0.1.2` |
| File display name | `Signal Pin v0.1.2` |
| Game versions | `26.70` |

### 短い説明（英語）

```
Share your location and call teammates with five location pings, on-screen direction and distance, and a colored light beam.
```

### 短い説明（日本語）

```
5種類の合図を位置・方向・距離つきで共有できる位置共有アドオン。メニューから合図を選ぶだけで、全員に通知・HUD・光の柱が表示されます。
```

### 説明文

CurseForge の Description には `README.en.md` の内容を英語で掲載済み。
AORIN には `description-ja.txt` 相当の内容を日本語で掲載済み（スクリーンショット2枚入り）。

## MCPEDL（CurseForge 承認後）

1. MCPEDL ダッシュボードの CurseForge Import で Project ID `1897220` を実行
2. https://mcpedl.com/signal-pin/ の公開と内容を確認
3. 監視オートメーションの通知を確認

## クラフターズコロニー投稿メモ

- 投稿 URL: https://minecraft-mcworld.com/284542/
- 投稿タイトル: `Signal Pin — 合図ピン`
- 投稿種別: `ビヘイビア＆リソース`
- サムネイル: `mcpedl_thumbnail_720x340.png`
- アドオンファイル: `signal-pin_v0.1.2.mcaddon`
- タグ: `アドオン,統合版,ユーティリティ,マルチプレイ,位置共有,合図ピン,便利,ビーコン,コミュニケーション`
- 記事: `description-ja.txt` 相当のHTML（見出し・箇条書き）
