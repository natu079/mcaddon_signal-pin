# Signal Pin v1.0.0 更新手順

## バージョン

- v0.1.2 公開版からの **v1.0.0** 更新
- メジャー更新: 狙ったモブ／地点へのピン、浮遊ピンマーカー、描画距離ベースの狙える距離、モード名のアイテム表示、モブ名表示、長押し連続使用の抑制

## 更新状況（2026-12-27）

- GitHub: **更新済み** — https://github.com/natu079/mcaddon_signal-pin/releases/tag/v1.0.0
- CurseForge: **v1.0.0アップロード済み（Processing）** — 管理画面 https://authors.curseforge.com/#/projects/1897220/files
  - Description を v1.0.0 に更新済み
  - ギャラリーに新スクリーンショット2枚（mode menu / mob pin）を追加済み
- AORIN: **v1.0.0 更新済み** — https://aorin.net/v/Signal-Pin-C19g/
  - 本文・スクリーンショット4枚・v1.0.0ファイルを更新済み
- クラフターズコロニー: **未更新（ログイン切れのため）** — https://minecraft-mcworld.com/284542/
  - ログイン後に v1.0.0 ファイル・記事・サムネイルへ差し替え
- MCPEDL: CurseForge承認待ち（Project ID 1897220）

## 用意するファイル

| 用途 | ファイル |
| --- | --- |
| プロジェクト画像（アバター） | `pack_icon_512.png` |
| サムネイル（MCPEDL 同期用） | `mcpedl_thumbnail_720x340.png`（タイトルを `MCPEDL` にする） |
| アドオンファイル | `signal-pin_v1.0.0.mcaddon` |
| BP / RP 単体 | `signal-pin_v1.0.0_BP.mcpack` / `signal-pin_v1.0.0_RP.mcpack` |
| スクリーンショット4枚 | `screenshots/01-mode-menu.jpg` 〜 `04-hud-and-beam.jpg` |
| 説明文 | `description-ja.txt` / `description-en.txt` |
| ライセンス | MIT（ルートの `LICENSE`） |

## スクリーンショット（この順で並べる）

1. `01-mode-menu.jpg` — 合図ピンのモードメニュー（現在のモードと狙える距離を表示）
2. `02-mob-pin.jpg` — モブに「危険」をピンした様子（モブ名・座標・HUD・光柱/マーカー）
3. `03-signal-menu.jpg` — 合図ピンのメニュー画面（5種類の合図）
4. `04-hud-and-beam.jpg` — 通常ワールドで「ここ見て」を送信した様子（HUDの矢印・距離と光の柱）

MCPEDL 同期用に、ギャラリー内の1枚（`mcpedl_thumbnail_720x340.png`）はタイトルを **`MCPEDL`** にしてください（最初の20枚以内）。

## 更新先

### GitHub

- タグ・Release `v1.0.0`
- リポジトリ: https://github.com/natu079/mcaddon_signal-pin

### CurseForge

- プロジェクト: Signal Pin（Project ID `1897220`）
- 管理画面: https://authors.curseforge.com/#/projects/1897220/files
- 更新ファイル: `Signal Pin v1.0.0`（Game version 26.70 / Release）
- ギャラリーにスクリーンショット4枚＋`MCPEDL`サムネイルを追加
- Description を v1.0.0 の英語説明に更新

### AORIN

- 公開URL: https://aorin.net/v/Signal-Pin-C19g/
- 新バージョン `1.0.0` として `signal-pin_v1.0.0.mcaddon` を追加
- 記事に新しいスクリーンショットを追加

### クラフターズコロニー

- 公開URL: https://minecraft-mcworld.com/284542/
- 記事編集からファイルを v1.0.0 に差し替え、サムネイル・記事を更新

### MCPEDL

- https://mcpedl.com/signal-pin/
- CurseForge 承認後に CurseForge Import で同期（Project ID 1897220）

## 監視・集計

- 監視オートメーションの `Signal Pin` の version / fileLabel を `v1.0.0` / `Signal Pin v1.0.0` に更新
- `tools/discord_aggregate.mjs` はバージョンを自動取得するため変更不要（状態ファイルは次回自動更新）
