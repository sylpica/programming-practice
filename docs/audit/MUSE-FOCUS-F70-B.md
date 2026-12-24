# 集中ラウンド F70・統括B 報告書（ゲート通過確認）

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **4448f59d**（記録工程155確定）
- 担当範囲：ゲート通過確認（全スイート両TZ／native-audit／precache／記録系テスト／バッチ145新規テスト）。保持確認は統括Aが並行担当。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f70-evidence/`（`b-` 接頭辞）

## 1. 配置条件（skip 1 の前提）

- 着手時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。skip 1 は `tests/adv-b4-r-data2.test.js` の在庫照合 skip であり、fail 0 が不変条件。
- 終了時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。両TZとも skip は `tests/adv-b4-r-data2.test.js` の1件のみで、fail 0 の不変条件は両TZとも維持された。

## 2. 全スイート（両TZ）

- UTC：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。`tests/fix59-py-reflevels.test.js` はシャード内で 600 秒制限に達した（rc=124、生集計では tests 1／pass 0）ため、単独再実行（2/2・pass、rc=0、証拠：`b-fix59-utc-individual.log`）の結果で置換して集計した。タイミング競合であり回帰ではない。証拠：`b-suite-utc-s0〜s2.tsv`、`b-logs-utc-s0〜s2/`。
- Asia/Tokyo：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js` のみ。`tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため単独再実行による置換は不要だった。証拠：`b-suite-asia_tokyo-s0〜s2.tsv`、`b-logs-asia_tokyo-s0〜s2/`。

## 3. native-audit

- `python3 tests/native-audit.py` → **all_passed: true**（checks 356、C# native 59/59、Python 実行 217）。証拠：`b-native-audit.log`。初回実行はランタイム再起動で中断されたため再実行し完走した。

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
- native-audit の初回実行と UTC スイートの初回シャード実行はランタイム再起動で中断されたため、再開可能な形（native-audit は再実行、スイートは TSV 行スキップによる再開）で完走した（測定への影響なし）。UTC の `tests/fix59-py-reflevels.test.js` はシャード内タイムアウトのため単独再実行の結果で置換した（§2 参照）。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
