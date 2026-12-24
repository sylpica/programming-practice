# 集中ラウンド F43（B）報告書：バッチ129新規テストの保持＋全ゲート

- 担当：F43 コーディネーターB（テスト保持確認＋全ゲート）。
- 対象ツリー：`repo-reffix`、測定起点 HEAD **f53c54f9**（製品コードはバッチ129製品ツリー 330e9707 と同一であることを `git diff 330e9707 f53c54f9 -- js/` ＝ 0 行で実測確認）。
- 実施中の並行着地：A 側報告書コミット a388e35c（文書のみ）が測定中に着地したが、`git diff f53c54f9 HEAD -- js/ tests/` は 0 行であり、全測定は現行ツリーに対して有効であることを実測確認した。
- 製品コード変更 0 件・GitHub 書き込み 0 件。集中ラウンドの規律どおり収束判定は出さない。
- 証拠：`work/focus-f43-evidence/`（接頭辞 `b-`）。

## B 担当分集計：新規検出 0 件／回帰 0 件／遷移 0 件（全項目「保持」）

## 1. バッチ129の新規回帰テストの保持

バッチ129で追加された新規3ファイル12件を現行ツリーで実測した。

| ファイル | 件数 | UTC | JST |
|---|---|---|---|
| tests/fix129-csharp-rg1594.test.js | 3 | pass 3／fail 0 | pass 3／fail 0 |
| tests/fix129-csharp-rg1595.test.js | 4 | pass 4／fail 0 | pass 4／fail 0 |
| tests/fix129-csharp-rg1596.test.js | 5 | pass 5／fail 0 | pass 5／fail 0 |
| 合計 | 12 | **12/12 pass** | **12/12 pass** |

FIX-129 の内訳（rg1594＝3、rg1595＝4、rg1596＝5）と完全一致。証拠：`b-fix129-new-utc.log`／`b-fix129-new-jst.log`（3ファイル一括実行の集計値 tests 12／pass 12／fail 0 を両TZで確認）。

## 2. 全スイート

ファイル分割形・再開可能ランナー（`b-run-suite.mjs`、ファイル単位で結果を TSV に逐次記録し再開時に完了分をスキップ）で両TZとも 952 ファイルを完走した。中断は発生せず、両TZとも単一ランで全ファイル処理（processed 952/952）。

| TZ | ファイル | tests | pass | fail | skipped |
|---|---|---|---|---|---|
| UTC | 952 | 15,570 | 15,569 | **0** | 1 |
| Asia/Tokyo | 952 | 15,570 | 15,569 | **0** | 1 |

- FIX-129 の確定基準（両TZ 15,570 件・pass 15,569・fail 0・skip 1）と完全一致。ファイル別行データでも fail>0 または終了コード非0 のファイルは両TZとも 0 件であり、両TZの行データは完全一致した。
- **skip 1 の配置条件**：両TZとも `tests/adv-b4-r-data2.test.js`（同ファイル 4 件中 1 件 skip）の棚卸し照合であり、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置（ディレクトリ自体が不在）であることを実物確認した。fail 0 が不変条件であり、これを満たす。
- 証拠：`b-suite-utc.rows`／`b-suite-jst.rows`（952 行ずつ）、`b-suite-utc.log`／`b-suite-jst.log`。

## 3. native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）を実行した。

- 結果：**all_passed = true**、checks **356**、C# ネイティブ実行 59/59・skipped 0、C/C++ stdout 照合 true、python_execution 217。FIX-129 の基準と完全一致。
- 実施条件：UTC 全スイートと並行実行したため所要は約11分に及んだが、内部タイムアウトによる欠落はなく完走した（再測定は不要と裁定）。
- 証拠：`b-native-audit.log`。

## 4. precache

`node scripts/precache.mjs --check --format agent` の出力は **`[]`**（クリーン）。証拠：`b-precache.log`。

## 5. 記録系5ファイル

| 対象 | UTC | JST |
|---|---|---|
| fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs | tests 35／pass 35／fail 0 | tests 35／pass 35／fail 0 |

両TZとも **35/35 pass**。証拠：`b-records-utc.log`／`b-records-jst.log`。

## 6. その他

- プロンプトインジェクション検知：本担当分では 0 件。
- A 担当分（バッチ129是正の保持確認、カタログ再測定等）の結果は `MUSE-FOCUS-F43-A.md`（a388e35c）を参照。本報告書の主張範囲は上記ゲート項目に限る。
