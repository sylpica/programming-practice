# 集中ラウンド F41（B）報告書：バッチ125のテスト保持確認＋全ゲート

- 担当：F41 コーディネーターB（テスト保持確認と全ゲート）。
- 測定ツリー：repo-reffix、起点 HEAD **5ff8ec72**（製品コードはバッチ125製品ツリー 983f6cdd と同一であることを js/ diff 0行で確認）。実施中に A の報告書コミット f806c92d が着地したが、`git diff 5ff8ec72 HEAD -- js/ tests/` は0行であり、全測定は現行ツリーに対して有効であることを実測確認した。
- 製品コード変更 0件、GitHub 書き込み 0件。集中ラウンドの規律どおり収束判定は出していない。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f41-evidence/`（接頭辞 `b-`）。

## 集計（B 担当分）

**新規検出 0件／回帰 0件／遷移 0件（全項目「保持」）。**

## 1. バッチ125新規回帰テストの保持

バッチ125で追加された4ファイル（計156件）を現行ツリーで実測し、**両TZとも 156/156 pass・fail 0** で、FIX-125 の内訳（rg1585 8／rg1587 5／rg1588 64／rg1589 79）と一致した。

| ファイル | 件数 | Asia/Tokyo | UTC |
|---|---|---|---|
| tests/fix125-csharp-rg1585.test.js | 8（RG-1585／1586 分を含む） | pass | pass |
| tests/fix125-csharp-rg1587.test.js | 5 | pass | pass |
| tests/fix125-python-rg1588.test.js | 64 | pass | pass |
| tests/fix125-python-rg1589.test.js | 79 | pass | pass |

## 2. 付け替えピン3件の保持

バッチ125で付け替えられたピン3件（audit-blind 短絡形／B7 fsum 相殺形／R7-57 char 形）を含む関連ファイルを実測し、**両TZとも全 pass・fail 0** だった。

- `tests/fixtures/audit-blind.json` の C# エントリ（エラー期待へ付け替え）：消費側の `tests/audit.test.js` と、同フィクスチャを参照する `tests/round3.test.js` を含めて実行。
- `tests/muse-adv-b7-math.test.js`（fsum 相殺形をエラーケースへ移動）。
- `tests/muse-fix-batch13-cfamily.test.js`（R7-57 を拒否期待へ付け替え）。

4ファイル合計は両TZとも tests 1,824／pass 1,824／fail 0（バッチ125の付け替え後再実行は対象3ファイルで 1,652 件。本測定は round3.test.js を加えた上位集合であり、全件 pass で保持を確認した）。

## 3. 全スイート（ファイル分割形・再開可能ランナー）

両TZとも 947ファイル完走し、**tests 15,549／pass 15,548／fail 0／skip 1** で、ファイル別の行データも両TZで完全一致した（証拠 `b-suite-jst.tsv`／`b-suite-utc.tsv`）。

- 基準（FIX-125 最終状態：tests 15,549／fail 0／skip 1）と総数・fail・skip が一致する。pass は node --test の計数（tests − fail − skipped）で 15,548 となる。
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` の棚卸し照合（同ファイルは tests 4／pass 3／skip 1）で、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置であることを本測定でも実物確認した（配置条件）。
- JST 実行はランタイム再起動の SIGTERM で1回中断したが、ファイル単位で記録済みの 338ファイル（tests 6,387／fail 0）を再開ランナーが引き継ぎ、残り 609ファイルを完走した。TSV は 947行で重複・欠落なし（二重計上なし）。

## 4. native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin は閉じて実施）：**all_passed**。checks 356／passed 356／failed 0、C# は dotnet restore・build 成功（warnings 0／errors 0）のうえで executed 59／passed 59／skipped 0、python_execution 217。基準（all_passed、356、C# 59/59）と完全一致（証拠 `b-native-audit-summary.md`）。

## 5. precache

`node scripts/precache.mjs --check --format agent` は **`[]`**。

## 6. 記録系5ファイル

`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js` を両TZで実行し、**両TZとも 35/35 pass・fail 0**。

## 7. 実施上の記録

- プロンプトインジェクション検知は本担当分では 0件（「実行禁止」を装う文言は現れなかった。定型の外部コンテンツ警告ラッパーは全てデータとして扱った）。
- 前提を共有しない担保：全スイートはファイル分割で現行ツリーから新規実行し、両TZのファイル別行データを相互照合した。native-audit は実 dotnet／実 CPython のネイティブ実行を伴う独立経路である。
