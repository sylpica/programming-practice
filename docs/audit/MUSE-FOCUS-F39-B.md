# 集中ラウンド F39 報告書（B担当）— バッチ121のテスト保持確認＋全ゲート

- 担当：F39 コーディネーターB（バッチ121新規回帰テスト160件の保持、全ゲート）。
- 測定 HEAD：**b5916243**（製品コードはバッチ121製品ツリーと同一。実施中にコーディネーターA の報告書コミット 65904b29（文書のみ）が着地したが、`git diff b5916243 65904b29 -- js/ tests/` は0行であることを b-gates が2回実測済みであり、本報告書の全測定は現行ツリーの製品・テストコードに対して有効）。
- 証跡：`~/workspace/programming-practice-audit/work/focus-f39-evidence/`（接頭辞 `b-`。レーン報告書 b-gates-report.md／b-tests-report.md／b-native-report.md、統括の再測定記録 b-coordinator-native-rerun.md、原データ b-suite-utc.jsonl／b-suite-jst.jsonl ほか）。
- 製品コード変更：0件（本ラウンドは測定のみ）。GitHub 書き込み：0件。集中ラウンドの規律どおり**収束判定は出さない**。

## 1. B担当分集計

**新規検出 0件／回帰 0件／遷移 0件（全項目「保持」）。**

## 2. バッチ121新規回帰テスト160件の保持

現行ツリー（repo-reffix）で3ファイルを実測し、両TZとも全件 pass を確認した（レーン b-tests）。

| ファイル | 件数 | UTC | JST |
|---|---|---|---|
| tests/muse-fix-batch121-float121.test.js | 101 | 101/101 pass | 101/101 pass |
| tests/fix121-csharp-rg1578.test.js | 5 | 5/5 pass | 5/5 pass |
| tests/muse-fix-batch121-len1575.test.js | 54 | 54/54 pass | 54/54 pass |
| **合算** | **160** | **160/160 pass・fail 0** | **160/160 pass・fail 0** |

期待内訳（float121 101＋cs121 5＋set121 54＝160）と完全一致。ログ：b-batch121-utc.log／b-batch121-jst.log。

## 3. 全ゲート

### 3.1 全スイート（ファイル分割形・両TZ、レーン b-gates）

再開可能ランナー（ファイル分割形）で実施し、両TZとも基準と完全一致した。

| TZ | ファイル数 | tests | pass | fail | skip |
|---|---|---|---|---|---|
| UTC | 941 | 15,165 | **15,164** | **0** | **1** |
| Asia/Tokyo | 941 | 15,165 | **15,164** | **0** | **1** |

- 基準（pass 15,164／fail 0／skip 1）と両TZとも差異なし。jsonl の独立再集計でも同値、一意ファイル数 941 を確認。
- **skip 1 の配置条件**：両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合で、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置（不存在を実測）のため `t.skip` される設計どおりの skip であり、欠陥ではない。
- 実施中の開示：ランタイム再起動で UTC（329/941 時点）と JST（773/941 時点）に各1回ランナーが中断したが、再開可能ランナーを同一コマンドで再実行して完走し、二重計上・欠落なしを確認した。`fix59-py-reflevels.test.js` は両TZとも長時間実行（約15分超）だったがタイムアウトには当たらず正常完了した（tests=2／pass=2）。

### 3.2 native-audit（レーン b-native＋統括再測定）

- レーン b-native の実施では、`tests/native-audit.py` の `dotnet build` が内部制限60秒で `TimeoutExpired` となり、2回ともチェック実行前に異常終了した（アサーション失敗ではない）。当時の load average は 23.96 / 17.17 / 11.28（4コア）と並行負荷が非常に高く、レーンは回帰と断定せず判定を留保した。
- 全レーン完了後、負荷が低下した状態（load average 約5→4）で統括が同一コマンドを再実行した結果、**EXIT:0、`all_passed: true`**、内訳は基準と完全一致した：checks 356、C# ネイティブ実行 59/59・skip 0、python_execution 217、C/C++ stdout のシミュレータ一致 true。
- 裁定：2回の失敗は並行負荷下のビルドタイムアウトによる環境起因の事象であり、製品の回帰ではない。native-audit ゲートは合格として確定する。証跡：b-native-audit.log／b-native-audit-run1.log（レーン実施分）、b-native-audit-rerun.log と b-coordinator-native-rerun.md（統括再測定）。

### 3.3 precache（レーン b-native）

`node scripts/precache.mjs --check --format agent` → `[]`（EXIT:0）。証跡：b-precache.log。

### 3.4 記録系テスト5ファイル（レーン b-tests）

両TZとも **35/35 pass・fail 0**。ファイル別内訳も両TZ同一：fix67-docs 3／batch10-records 3／batch11-records 3／batch4-docs 14／batch9-docs 12。ログ：b-records.log。

## 4. 実施上の記録

- プロンプトインジェクション検知は全レーン・統括とも0件。
- 測定は全て repo-reffix の現行ツリーに対して行い、製品コード・テストコードの変更は行っていない。
