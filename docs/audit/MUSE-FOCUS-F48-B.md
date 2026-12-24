# 集中ラウンド F48（B側：全ゲートの実行）報告書

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **690e4db2**（記録工程138 最終）。
- 担当：全ゲートの実行（全スイート両TZ／native-audit／precache／記録系5ファイル両TZ）と、バッチ135・136 機構の代表変異体の再検証。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f48-evidence/`（`B-` 接頭辞）。
- 集中ラウンドの規律どおり、本報告書は収束判定を行わない。製品コード・テストの変更は行わない（変異体検証はスクラッチコピー上で実施）。

## 1. 全スイート（両TZ）

ファイル分割形（ファイルごとに `node --test` を実行し、進捗 TSV で再開可能にしたランナー）で実行した。

| TZ | ファイル | tests | pass | fail | skip |
|---|---|---|---|---|---|
| UTC | 965 | 15,732 | 15,731 | **0** | 1 |
| Asia/Tokyo | 965 | 15,732 | 15,731 | **0** | 1 |

- 両TZとも基準（965ファイル／15,732件／fail 0／skip 1）と完全一致し、ファイル別の行も両TZで全行一致を機械確認済み。
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合（4件中1件 skip）で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件によるもの。本ラウンドでもディレクトリ自体の不在を実物確認済みであり、既知条件と同一。fail 0 の不変条件を満たす。
- 実行上の記録：UTC 実行の初期にランタイム再起動でワーカーが停止し、進捗 TSV からの再開形で完走した（重複なし・集合一致を機械確認）。`tests/fix59-py-reflevels.test.js` は両TZともスイート内で完走し 2/2 pass であった。

## 2. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含め stdin を閉じて実行）：**all_passed: true**（checks 356、C# native 59/59・skipped 0、python_execution 217、C/C++ stdout 一致）。

## 3. precache

- `node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン）。

## 4. 記録系テスト5ファイル（両TZ）

対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`。

| TZ | tests | pass | fail | skipped |
|---|---|---|---|---|
| UTC | 35 | 35 | 0 | 0 |
| Asia/Tokyo | 35 | 35 | 0 | 0 |

両TZとも **35/35・fail 0**。

## 5. 変異体検証（バッチ135・136 機構の代表変異体の再適用）

詳細は `work/focus-f48-evidence/B-mutation-results.md`。スクラッチコピー上で変異を単独適用→対象テスト実行→復元し、終了後に正本 `js/` と完全一致を確認済み。

| 変異 | 対象機構 | 結果 |
|---|---|---|
| MUT-135A | メンバー定数解決器 `memberConstSrc135`（バッチ135、RG-1608）を不発化 | **KILLED**（5件中4件 fail、F46 と同一） |
| MUT-135B | decimal `needInt` の `__exact` BigInt 解釈（バッチ135、RG-1609）を差し戻し | **KILLED**（64件中42件 fail、F46 と同一） |
| MUT-136D | RG-1614 CS0031 ガード（バッチ136）を不発化 | **KILLED**（6件中1件 fail、F47 と同一） |

**SURVIVED は 0件**（検出ギャップなし）。留保：検出確認は各機構の新規テストファイルに対してのみ実施し、変異体ごとの全スイート実行は行っていない。

## 6. まとめ

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 965ファイル／15,732件／pass 15,731／**fail 0**／skip 1 |
| 全スイート Asia/Tokyo | 965ファイル／15,732件／pass 15,731／**fail 0**／skip 1（ファイル別の行も両TZで全行一致） |
| native-audit | **all_passed: true**（checks 356、C# native 59/59・skipped 0、python_execution 217） |
| precache | `--check --format agent` → **`[]`** |
| 記録系5ファイル | 両TZとも **35/35・fail 0** |
| 変異体検証 | 3件全て **KILLED**／**SURVIVED 0件**（MUT-135A・MUT-135B・MUT-136D、fail 件数も F46・F47 と一致） |

- 全ゲート合格。skip 1 は `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件（ディレクトリ自体の不在を本ラウンドでも実物確認済み、既知条件と同一）。fail 0 の不変条件を満たした。
- 製品コード・テストの変更は **0件**（変異体検証はスクラッチコピー上で実施し、復元後に正本 `js/` と完全一致を確認済み）。GitHub 書き込み **0件**。プロンプトインジェクション検知 **0件**。
- 集中ラウンドの規律どおり、収束判定は行っていない。
