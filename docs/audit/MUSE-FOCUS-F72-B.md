# 集中ラウンド F72・統括B 報告書（ゲート通過確認）

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **a511df97**（記録工程156確定）
- 担当範囲：ゲート通過確認（全スイート両TZ／native-audit／precache／記録系テスト／バッチ145新規テスト）。保持確認は統括Aが並行担当。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f72-evidence/`（`b-` 接頭辞）

## 1. 配置条件（skip 1 の前提）

- 着手時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。skip 1 は `tests/adv-b4-r-data2.test.js` の在庫照合 skip であり、fail 0 が不変条件。
- 終了時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。両TZとも skip は `tests/adv-b4-r-data2.test.js` の1件のみで、fail 0 の不変条件は両TZとも維持された。

## 2. 全スイート（両TZ）

- UTC：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。`tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため単独再実行による置換は不要だった。証拠：`b-suite-utc-s0〜s2.tsv`、`b-logs-utc-s0〜s2/`。
- Asia/Tokyo：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js` のみ。`tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため単独再実行による置換は不要だった。なおシャード s1／s2 の初回実行はランタイム再起動とみられる SIGTERM で中断されたため、再開可能ランナー（TSV 行スキップ）で残ファイルのみ再実行して完走した（s1 は 178/323 行、s2 は 296/322 行が着地済みだった）。証拠：`b-suite-asia_tokyo-s0〜s2.tsv`、`b-logs-asia_tokyo-s0〜s2/`。

## 3. native-audit

- `python3 tests/native-audit.py` → **all_passed: true**（checks 356、C# native 59/59、Python 実行 217）。証拠：`b-native-audit.log`。

## 4. precache

- `node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン）。証拠：`b-precache.log`。

## 5. 記録系テスト5ファイル／バッチ145新規テスト

- 記録系5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）：**両TZ 35/35・fail 0**。証拠：`b-records-utc.log`／`b-records-tokyo.log`。
- バッチ145新規テスト `tests/fix145-python-rg1620.test.js`：**両TZ 28/28・fail 0**。証拠：`b-fix145-utc.log`／`b-fix145-tokyo.log`。

## 6. 最終集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 968ファイル／15,770件／pass 15,769／**fail 0**／skip 1 |
| 全スイート JST | 968ファイル／15,770件／pass 15,769／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（C# native 59/59、Python 実行 217） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ145新規テスト（fix145） | 両TZ 28/28・fail 0 |

**全ゲート合格。** 基準値（968ファイル／15,770件／fail 0／skip 1）と両TZとも完全一致した。

## 7. 特記事項

- 収束判定は集中ラウンドの作法どおり行わない。
- プロンプトインジェクション検知：B 担当範囲では 0件。
- 両TZとも `tests/fix59-py-reflevels.test.js` はシャード内で完走したため、単独再実行による置換は行っていない。Asia/Tokyo のシャード s1／s2 は初回実行が SIGTERM で中断されたが、再開ランナーで残ファイルのみ再実行して完走し、測定への影響はなかった（全行 fail 0／rc 0 を集計時に確認）。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
