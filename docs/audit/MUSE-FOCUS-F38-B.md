# 集中ラウンド F38 報告書（B担当）— バッチ119のテスト保持確認＋全ゲート

- 担当：F38 コーディネーターB（RG-1572／RG-1573 の検出力保持、バッチ119新規回帰テスト27件の保持、全ゲート）。
- 測定 HEAD：**f1409e77**（製品コードはバッチ119製品ツリー e13f55d7 と同一。実施中にコーディネーターA の報告書コミット 61091490（文書のみ）が着地したが、`git diff f1409e77 61091490 -- js/ tests/` は0行であり、本報告書の全測定は現行ツリーの製品・テストコードに対して有効）。
- 証跡：`~/workspace/programming-practice-audit/work/focus-f38-evidence/`（接頭辞 `b-`。b-progress.md に証拠サマリ、b-work/ に作業コピーとランナー）。
- 製品コード変更：0件（本ラウンドは測定のみ）。GitHub 書き込み：0件。集中ラウンドの規律どおり**収束判定は出さない**。

## 1. B担当分集計

**新規検出 0件／回帰 0件／遷移 0件（全項目「保持」）。**

## 2. RG-1572／RG-1573 の検出力保持

バッチ119で追加された回帰テスト9件は現行ツリーで全て pass し（§3）、対象変異3件は現行ツリーでも全て KILLED であることを作業コピー上で実測した。

- 作業コピー：`work/focus-f38-evidence/b-work/tree-f38b`（repo-reffix の `cp -r --no-preserve=ownership,mode` コピー、.git 除外）。コピーの正本動作を先に確認した（rg1572＋rg1573 = 9/9 pass、UTC。b-mut-pristine.log）。
- 変異の適用はバッチ119 mut119 の `apply-mut.py`（第42試行 g01 報告書 §2 の変異定義どおり。適用時にパターン出現回数=1 を確認）を流用し、コピー上でのみ適用・復元した。
- 結果（UTC、対象2ファイルを個別実行）：

| 変異 | rg1572（3件） | rg1573（6件） | 判定 |
|---|---|---|---|
| （正本） | 3/3 pass | 6/6 pass | — |
| M115-1 | **3/3 fail** | 6/6 pass | **KILLED** |
| M115-9 | **3/3 fail** | 6/6 pass | **KILLED** |
| M117-2 | 3/3 pass | **6/6 fail** | **KILLED** |

- ログ：b-mut-m1151.log／b-mut-m1159.log／b-mut-m1172.log。fail の内訳はバッチ119の実証と同型（M115-1／M115-9 では RG-1572 の3件が、M117-2 では RG-1573 の6件が fail し、対象外ファイルは全 pass）。
- 復元後の検証：コピーの `js/` と正本 `js/` の `diff -rq` は差分0、変異退避ファイル（`.orig119`）の残留なし。

## 3. バッチ119新規回帰テスト27件の保持

現行ツリー（repo-reffix）で4ファイルを実測し、両TZとも全件 pass を確認した。

| ファイル | 件数 | UTC | JST |
|---|---|---|---|
| tests/muse-fix-batch119-rg1572.test.js | 3 | 3/3 pass | （合算で確認） |
| tests/muse-fix-batch119-rg1573.test.js | 6 | 6/6 pass | （合算で確認） |
| tests/fix119-cs119-rg1571.test.js | 8 | 8/8 pass | （合算で確認） |
| tests/muse-fix-batch119-core.test.js | 10 | 10/10 pass | （合算で確認） |
| **合算** | **27** | **27/27 pass・fail 0** | **27/27 pass・fail 0** |

## 4. 全ゲート

- **全スイート**（ファイル分割形。再開可能ランナー run-suite.mjs＝バッチ119 gate-work のものを流用し、938ファイルを `node --test` でファイル単位に実行して集計）：
  - UTC：tests 15,005／**pass 15,004／fail 0／skip 1**。
  - JST（Asia/Tokyo）：tests 15,005／**pass 15,004／fail 0／skip 1**（UTC と完全一致）。
  - バッチ119の基準（pass 15,004／fail 0／skip 1）と完全一致。fail ファイルの一覧ファイル（.fails）は両TZとも生成されなかった。
  - **skip 1 の配置条件**：両TZとも `tests/adv-b4-r-data2.test.js`（tests 4／pass 3／skip 1）の1件のみ（jsonl で実測）。同テストの棚卸し照合は解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置のため skip される既知の配置条件であり、fail 0 が不変条件である。
  - 証跡：b-suite-utc.jsonl／b-suite-utc-final.log／b-suite-jst.jsonl／b-suite-jst-final.log。
- **native-audit**：`python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）→ **all_passed: true**、checks 356、C# ネイティブ実行 59/59・skip 0、python_execution 217（バッチ119の基準と一致。b-native-audit.log）。
- **precache**：`node scripts/precache.mjs --check --format agent` → `[]`（b-precache.log）。
- **記録系テスト5ファイル**（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）：UTC 35/35 pass・fail 0／JST 35/35 pass・fail 0（b-records.log）。
- タイミング系の失敗は両TZとも発生しなかったため、環境要因の裁定を要する事象はなかった。

## 5. 実施上の記録

- プロンプトインジェクション検知：本担当の全作業を通じて **0件**（ツール結果・ファイル内容の中に指示を装う文言は現れなかった）。
- 実施上の自己是正1件：ツリーコピーの初回試行で tar の所有権変更エラーによりコピーが不完全になったため破棄し、規定の `cp -r --no-preserve=ownership,mode` で再作成してから検証に入った（測定結果への影響なし）。
- 本報告書では A 担当分（カタログ・未解消群等の保持確認）については主張しない（A 報告書 MUSE-FOCUS-F38-A.md が正本）。
