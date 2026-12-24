# 集中ラウンド F47（B側：全ゲートの実行）報告書

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **e2ff491e**（記録工程137最終）。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f47-evidence/`（`B-` 接頭辞）。
- 役割：全ゲートの実行のみ。製品コード・テストの変更なし。集中ラウンドのため収束判定は行わない。
- 正本：`docs/audit/MUSE-FIX-136.md`、`docs/audit/MUSE-RECORDS-137.md`、`docs/audit/MUSE-CONV-R52-AUDIT-51.md`。

## 1. 全スイート（ファイル分割形、両TZ）

実行方法：ファイル分割形（ファイルごとに `node --test` を実行し、進捗 TSV で再開可能にしたランナー `work/focus-f47-evidence/B-run-suite.sh`。パリティ分割の2ワーカー並行）。実行中にランタイム再起動でワーカーが2回停止し、その都度、進捗 TSV から再開して完走した（重複なし・集合一致はファイル数965で確認）。

- **UTC：965ファイル／15,732件／pass 15,731／fail 0／skip 1**（基準 965ファイル／15,732件／fail 0／skip 1 と完全一致）。
- **Asia/Tokyo：965ファイル／15,732件／pass 15,731／fail 0／skip 1**（UTC と完全一致。ファイル別の行も両TZで全行一致）。
- skip 1 の配置条件：両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置（ディレクトリ自体の不在を本ラウンドでも実物確認済み）。fail 0 の不変条件を満たす。

## 2. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含め stdin を閉じて実行）：**all_passed: true**。checks 356、C# native 実行 59/59（expected 59、skipped 0）、python_execution 217、C/C++ stdout はシミュレータと一致。生ログは `work/focus-f47-evidence/B-native-audit.log`。
- 実行中の負荷（load average 10 超）で進行が遅かったが、判定保留には至らず完走した。

## 3. precache

- `node scripts/precache.mjs --check --format agent` → **`[]`**（起点 HEAD e2ff491e で確認）。

## 4. 記録系テスト5ファイル（両TZ）

対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`。

- UTC：35件／pass 35／**fail 0**。
- Asia/Tokyo：35件／pass 35／**fail 0**。

## 5. バッチ136新規テスト6件の個別確認

対象：`tests/fix136-csharp-rg1614.test.js`（RG-1614 是正の回帰テスト）。

- UTC：6件 全 pass（内訳：FR 6件の受理・正値提示／Int64.MaxValue→ulong の受理／番号ずれ22件の CS0031／Int64.MinValue→ulong の CS0031／境界の両側／保持面の不変）。
- Asia/Tokyo：6件 全 pass。

## 6. バッチ136新規機構の変異体検証

スクラッチコピー（`work/focus-f47-evidence/B-scratch`）上で変異を単独適用→対象テスト実行→復元し、終了後に正本 `js/` と `diff -rq` で完全一致を確認した。詳細は `work/focus-f47-evidence/B-mutation-results.md`。

- ベースライン（無変異）：6件 全 pass。
- MUT-A（`csSysMemberConstIntValue136` の不発化）：**KILLED**（2件 fail）。
- MUT-B（R7-57 の System.Int32 定数式免除の除去）：**KILLED**（3件 fail）。
- MUT-C（`hasMemberConst127` の System.Int64／UInt64 選言項の不発化）：**KILLED**（2件 fail）。
- MUT-D（RG-1614 CS0031 ガードの不発化）：**KILLED**（1件 fail）。
- **SURVIVED は 0件**（検出ギャップなし）。留保：検出確認はバッチ136新規テストファイルに対してのみ実施（変異体ごとの全スイート実行は行っていない）。`constIntExprValue136` 単独の無効化変異は行っていない（MUT-A／MUT-B の下流共有経路で被覆）。

## 7. 総括

全ゲート合格。

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 965ファイル／15,732件／pass 15,731／**fail 0**／skip 1 |
| 全スイート Asia/Tokyo | 965ファイル／15,732件／pass 15,731／**fail 0**／skip 1（ファイル別行も UTC と全行一致） |
| バッチ136新規テスト6件 | 両TZとも全 pass（スイート内でも個別実行でも確認） |
| native-audit | **all_passed: true**（checks 356、C# native 59/59、python_execution 217） |
| precache | `--check --format agent` → **`[]`** |
| 記録系5ファイル | 両TZとも **35/35・fail 0** |
| 変異体検証（バッチ136新規機構） | 4件全て **KILLED**、**SURVIVED 0件** |

- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` 未配置という配置条件（ディレクトリ自体の不在を実物確認）。fail 0 の不変条件を満たした。
- 実行上の記録：UTC 実行中にランタイム再起動でワーカーが2回停止し、進捗 TSV からの再開形で完走した（965ファイルの重複なし・集合一致を機械確認）。本ラウンドでプロンプトインジェクションを装う文言の検知は 0件。
