# 集中ラウンド F82-B（ゲート側）報告書

- 担当：F82-B 統括（ゲート側）。集中ラウンドは高速回転層であり、収束判定は行わない。
- 起点 HEAD：f3036883（記録工程161 確定）。製品 js/ はバッチ145ツリー 95ffb764 と差分0行を着手時・終了時に実測。
- 基準値：テスト総数 15,770件／968ファイル、カタログ欠陥 14,058、レジスタ 45,345件／1,622グループ。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f82-evidence/`（b82- 接頭辞）。

## 1. 全テストスイート（両TZ）

ファイル分割形式（3シャード×両TZ、再開可能ランナー `b82-run-suite.sh`）で全件実走した。

| TZ | ファイル | tests | pass | fail | skip |
|---|---|---|---|---|---|
| UTC | 968 | 15,770 | 15,769 | **0** | 1 |
| Asia/Tokyo | 968 | 15,770 | 15,769 | **0** | 1 |

- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の1件のみ。配置条件：`~/workspace/advanced-inventory/` は着手時・終了時とも不在を実物確認。この未配置に起因する既知の skip であり、fail 0 の不変条件は両TZとも維持された。NA 行 0件、全ファイル rc=0（下記 fix59 の置換後）。
- fix59 切り分け：`tests/fix59-py-reflevels.test.js` が両TZともシャード内で600秒タイムアウト（rc=124、記録行は tests 1／pass 0）に抵触した。両TZの個別再走（timeout 1200秒）で **2/2・pass／fail 0／rc=0**（UTC 約251秒、Tokyo 約228秒）を確認し、確定集計は再走結果で置換した。多レーン競合下のタイミング起因であり、回帰ではない（fail の記録自体が両TZ皆無）。
- 実施経過：シャード初回起動分はランタイム再起動で全6シャードが SIGTERM され、合計420/1,936行時点で停止した。再開可能ランナーの TSV 行スキップで同一シャード構成を再起動し、残りを重複・欠落なく完走した（恒常作法どおりの回復）。

## 2. native-audit

- 再実行で **all_passed: true**（checks 356、C# native 59/59、Csharp_skipped 0、Python 実行 217、rc=0）。
- 初回は多レーン競合下で dotnet build の内部制限（60秒）に抵触し TimeoutExpired で異常終了した（`b82-native-audit.log`）。負荷低下後に同一ツリーで再実行して全合格を確認したもので、測定条件起因（タイミング）であり製品側の異常ではない。

## 3. precache

- `node scripts/precache.mjs --check --format agent` → `[]`（クリーン、rc=0）。

## 4. 記録系テスト5ファイル（両TZ）

- 対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`
- UTC：35/35・fail 0。Asia/Tokyo：35/35・fail 0。

## 5. fix145／fix144 保持確認

- fix145（`tests/fix145-python-rg1620.test.js`）：両TZとも 28/28・fail 0。
- fix144（`tests/fix144-python-rg1618.test.js`）：両TZとも 7/7・fail 0。

## 6. レジスタ機械照合

- `b82-check-register.py` による機械照合：**45,345件／1,622グループ不変**（最大 RG-1622、次空き RG-1623 の出現 0件）。

## 7. インジェクション検知

- B 担当範囲の全ツール出力・ファイル内容に「システム通知」「実行禁止」等を装う文言の検知は **0件**（従順・停止事例もなし）。

## 8. 結論

- 全ゲート合格（両TZ fail 0、native-audit all_passed、precache `[]`、記録系 35/35、fix145 28/28、fix144 7/7、レジスタ不変）。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込み 0件。`MUSE-DELIVERY-FINAL.md` は存在のみ認識（未読）。
