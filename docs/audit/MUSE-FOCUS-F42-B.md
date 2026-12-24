# 集中ラウンド F42（B）報告書：バッチ127新規テストの保持＋全ゲート

- 担当：F42 コーディネーターB（テスト保持確認＋全ゲート）。
- 対象ツリー：`repo-reffix`、測定起点 HEAD **0e3c6d32**（製品コードはバッチ127製品ツリー 02399a6e と同一）。
- 実施中の並行着地：A 側報告書コミット c3e8fc57（文書のみ）が測定中に着地したが、`git diff 0e3c6d32 HEAD -- js/ tests/` は 0 行であり、全測定は現行ツリーに対して有効であることを実測確認した。
- 製品コード変更 0 件・GitHub 書き込み 0 件。集中ラウンドの規律どおり収束判定は出さない。
- 証拠：`work/focus-f42-evidence/`（接頭辞 `b-`）。

## B 担当分集計：新規検出 0 件／回帰 0 件／遷移 0 件（全項目「保持」）

## 1. バッチ127の新規回帰テストの保持

バッチ127で追加された新規2ファイル9件を現行ツリーで実測した。

| ファイル | 件数 | UTC | JST |
|---|---|---|---|
| tests/fix127-csharp-rg1591.test.js | 4 | pass 4／fail 0 | pass 4／fail 0 |
| tests/fix127-csharp-rg1592.test.js | 5 | pass 5／fail 0 | pass 5／fail 0 |
| 合計 | 9 | **9/9 pass** | **9/9 pass** |

FIX-127 の内訳（rg1591 4件＋rg1592 5件）と完全一致。証拠：`b-fix127-new-utc.log`／`b-fix127-new-jst.log`。

## 2. 付け替えピンの保持

バッチ127で付け替えられたピンおよび caution 追随を含む関係8ファイルを実測した（対象：バッチ2 D3-followup／バッチ13 R7-57／fix85-xsem／fix123 T07／fix125 T07 保持ピン（RG-1531 分離分を含む fix125 両ファイル）／fix96・fix97 の T07 隣接ピン）。

| 対象ファイル（8件） | UTC | JST |
|---|---|---|
| muse-fix-batch2-cfamily.test.js／muse-fix-batch13-cfamily.test.js／fix85-xsem.test.js／fix123-csharp-rg1582.test.js／fix125-csharp-rg1585.test.js／fix125-csharp-rg1587.test.js／fix96-b-csharp.test.js／fix97-b-cfam-uivision.test.js | tests 87／pass 87／fail 0 | tests 87／pass 87／fail 0 |

全件 pass で保持を確認。証拠：`b-pins-utc.log`／`b-pins-jst.log`。

## 3. 全スイート

ファイル分割形・再開可能ランナー（`b-run-suite.mjs`、ファイル単位で結果を TSV に逐次記録し再開時に完了分をスキップ）で両TZとも 949 ファイルを完走した。中断は発生せず、両TZとも単一ランで全ファイル処理（processed 949/949）。

| TZ | ファイル | tests | pass | fail | skipped |
|---|---|---|---|---|---|
| UTC | 949 | 15,558 | 15,557 | **0** | 1 |
| Asia/Tokyo | 949 | 15,558 | 15,557 | **0** | 1 |

- FIX-127 の確定基準（両TZ 15,558 件・pass 15,557・fail 0・skip 1）と完全一致。ファイル別行データでも fail>0 または終了コード非0 のファイルは両TZとも 0 件。
- **skip 1 の配置条件**：両TZとも `tests/adv-b4-r-data2.test.js`（同ファイル 4 件中 1 件 skip）の棚卸し照合であり、解決先 `~/workspace/advanced-inventory/inventory-r.md` が未配置（ディレクトリ自体が不在）であることを実物確認した。fail 0 が不変条件であり、これを満たす。
- 証拠：`b-suite-utc.rows`／`b-suite-jst.rows`（949 行ずつ）、`b-suite-utc.log`／`b-suite-jst.log`。

## 4. native-audit

`python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）を実行した。

- 結果：**all_passed = true**、checks **356**、C# ネイティブ実行 59/59・skipped 0、C/C++ stdout 照合 true、python_execution 217。FIX-127 の基準と完全一致。
- 実施条件：全スイートと並行実行したため所要は約13分に及んだが、内部タイムアウトによる欠落はなく完走した（再測定は不要と裁定）。
- 証拠：`b-native-audit.log`。

## 5. precache

`node scripts/precache.mjs --check --format agent` の出力は **`[]`**（クリーン）。証拠：`b-precache.log`。

## 6. 記録系5ファイル

| 対象 | UTC | JST |
|---|---|---|
| fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs | tests 35／pass 35／fail 0 | tests 35／pass 35／fail 0 |

両TZとも **35/35 pass**。証拠：`b-records-utc.log`／`b-records-jst.log`。

## 7. その他

- プロンプトインジェクション検知：本担当分では 0 件。
- A 担当分（バッチ127是正の保持確認、カタログ再測定等）の結果は `MUSE-FOCUS-F42-A.md`（c3e8fc57）を参照。本報告書の主張範囲は上記ゲート項目に限る。
