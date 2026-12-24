# 集中ラウンド F88-B（ゲート側）報告書

- 起点 HEAD：86230fac（製品ツリーはバッチ168の fb854ea5。製品 js/ は fb854ea5 と差分0行を着手時・終了時に実測）
- 担当：ゲート側（収束判定は行わない）
- 基準値：テスト 15,865件／970ファイル、カタログ 14,058、レジスタ 45,853件／1,642グループ
- 証拠：`~/workspace/programming-practice-audit/work/focus-f88-evidence/`（`b88-` 接頭辞）
- 配置条件：`~/workspace/advanced-inventory/` は着手時・終了時とも不在（実物確認済み）。skip 1 はこの未配置に起因する既知の配置条件であり、fail 0 が不変条件。

## 1. 全スイート（両TZ、ファイル分割）

- UTC：970ファイル／15,865件／pass 15,864／**fail 0**／skip 1
- Asia/Tokyo：970ファイル／15,865件／pass 15,864／**fail 0**／skip 1
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみ（上記配置条件）。NA 行 0件、重複行 0件、最終集計で rc≠0 の行 0件。
- fix59 切り分け：`tests/fix59-py-reflevels.test.js` が両TZともシャード内で600秒タイムアウト（rc=124）に抵触したが、両TZの個別再走（timeout 1200秒）で 2/2・pass／fail 0／rc=0 を確認し、確定集計は再走結果で置換した（F87-B と同型の多レーン競合下タイミング起因であり、回帰ではない。fail の記録自体が両TZ皆無）。

## 2. native-audit

- all_passed: true（checks 356、C# native 59/59、Csharp_skipped 0、Python 実行 217、rc=0）。初回実行で全合格。

## 3. precache

- `[]`（クリーン、rc=0）。

## 4. 記録系テスト5ファイル（両TZ）

- 両TZ 35/35・fail 0。

## 5. fix168／fix165／fix145／fix144 保持確認

- fix168：両TZ 69/69・fail 0
- fix165：両TZ 26/26・fail 0
- fix145：両TZ 28/28・fail 0
- fix144：両TZ 7/7・fail 0

## 6. レジスタ機械照合・ピン・F-02・用語集

- レジスタ：45,853件／1,642グループ不変（最大 RG-1642、RG-1643 出現 0件、次空き RG-1643）。
- ピン：PRG-5＝169（`muse-fix-batch9-docs` の最終 bullet 照合）、F67-1＝第75試行・バッチ169（`fix67-docs`）。いずれも記録系35/35の両TZ合格に含めて実測。
- F-02：総数 30,224（supported 11,887／unsupported 18,105／unverified 232、例あり 25,742／例なし 4,482）。基準と完全一致。
- 用語集：合成カタログ 339件、基礎ピン（簡易モード16種）142件（全17種 base 合計 150件）。基準と完全一致。

## 7. インジェクション検知

- 0件（B担当範囲の全ツール出力・ファイル内容に該当文言なし、従順・停止事例もなし）。

製品コード・テスト・レジスタの変更なし。GitHub書き込み0件。`MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
