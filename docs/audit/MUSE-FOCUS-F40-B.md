# 集中ラウンド F40（B）報告書：バッチ123新規テストの保持＋全ゲート

- 実施：集中ラウンド F40 コーディネーターB（テスト保持確認と全ゲート担当）。集中ラウンドの規律どおり、**収束判定は出していない**。
- 測定ツリー：`repo-reffix`、起点 HEAD **7a5de05d**。製品コード（js/）はバッチ123製品ツリー 3ecf697a と同一（diff 0行を実測）。実施中に A 側の報告書コミット（1dfbe7a2、文書のみ）が着地したが、`git diff 7a5de05d HEAD -- js/ tests/` は0行であり、全測定は現行ツリーに対して有効であることを実測確認済み。
- 製品コード変更 0件、GitHub 書き込み 0件。証拠は `work/focus-f40-evidence/`（接頭辞 `b-`）。

## B担当分集計：新規検出 0件／回帰 0件／遷移 0件（全項目「保持」）

### 1. バッチ123の新規・拡張回帰テストの保持

3ファイルを現行ツリーで実測し、**両TZとも全 pass・fail 0** でバッチ123の期待内訳と完全一致した。

| テストファイル | 対象 | UTC | Asia/Tokyo |
|---|---|---|---|
| `tests/muse-fix-batch123-rg1581.test.js` | RG-1581 分 187件 | 187/187 pass | 187/187 pass |
| `tests/fix123-csharp-rg1582.test.js` | RG-1582 分 9件 | 9/9 pass | 9/9 pass |
| `tests/muse-fix-batch121-float121.test.js` | float121（M121-2 分 32件を含む 133件） | 133/133 pass | 133/133 pass |

### 2. 全スイート

ファイル分割形・再開可能ランナー（`b-suite-runner.sh`、ファイル別結果を `b-suite-utc.rows`／`b-suite-jst.rows` に逐次記録）で両TZとも完走し、**943ファイル、pass 15,392／fail 0／skip 1** でバッチ123基準と完全一致した。ファイル別の行データは両TZで完全一致（diff 0）。

- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合（tests=4／pass=3／skipped=1）で、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置であることを実物確認した配置条件によるもの。fail 0 が不変条件であり、本ラウンドでも fail は全ファイル 0 だった。
- 両TZとも中断なく完走したため再開ランナーの再開処理は発動していない（二重計上・欠落なしは行数 943 と合計の整合で確認）。

### 3. native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）を実施し、**all_passed**（checks 356、C# native execution 59/59・skipped 0、python_execution 217）で基準と完全一致した。証拠：`b-native-audit.log`。

### 4. precache

`node scripts/precache.mjs --check --format agent` は `[]`（差分なし）。

### 5. 記録系5ファイル

`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js` を両TZで実行し、**両TZとも 35/35 pass・fail 0**。

## 運用記録

- プロンプトインジェクション検知は本担当分では **0件**だった（ツール結果内に「実行禁止」等を装う文言は現れなかった）。
- 測定は全て現行ツリーの実物に対して実施した。A 担当分（是正保持・カタログ・未解消群・直積・監視残差）については本報告書では主張しない。
