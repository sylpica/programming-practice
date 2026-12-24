# 集中ラウンド F78・統括B 報告書（ゲート通過確認）

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **13e8896b**（F77-B 確定、製品 js/ はバッチ145ツリー 95ffb764 と差分0行）
- 担当範囲：ゲート通過確認（全スイート両TZ／native-audit／precache／記録系テスト／fix145・fix144 保持確認／レジスタ機械照合）。保持確認（カタログ等）は統括Aが並行担当。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f78-evidence/`（`b78-` 接頭辞）
- 基準値：968ファイル／15,770件／fail 0／skip 1、カタログ欠陥 14,058、レジスタ 45,345件／1,622グループ。

## 1. 配置条件（skip 1 の前提）

- 着手時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。skip 1 は `tests/adv-b4-r-data2.test.js` の在庫照合 skip であり、fail 0 が不変条件。
- 終了時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。両TZとも skip は `tests/adv-b4-r-data2.test.js` の1件のみで、fail 0 の不変条件は両TZとも維持された。

## 2. 全スイート（両TZ）

- UTC：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。`tests/fix59-py-reflevels.test.js` はシャード内で 600 秒制限に達した（rc=124、部分集計1件）ため、従来作法どおり単独再実行（2/2・pass、rc=0、証拠：`b78-fix59-utc-individual.log`）の結果で置換して集計した。タイミング競合であり回帰ではない。証拠：`b78-suite-utc-s0〜s2.tsv`、`b78-logs-utc-s0〜s2/`。
- Asia/Tokyo：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js` のみ。`tests/fix59-py-reflevels.test.js` はシャード内で 600 秒制限に達した（rc=124、部分集計1件）ため単独再実行（2/2・pass、rc=0、証拠：`b78-fix59-tokyo-individual.log`）の結果で置換して集計した。タイミング競合であり回帰ではない。証拠：`b78-suite-asia_tokyo-s0〜s2.tsv`、`b78-logs-asia_tokyo-s0〜s2/`。

## 3. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を追加、stdin 閉）→ **all_passed: true**（checks 356、C# native 59/59、Python 実行 217、rc=0）。証拠：`b78-native-audit-rerun.log`。
- 初回実行は多レーン競合下で dotnet build が内部の 60 秒制限に達して異常終了した（rc=1、証拠：`b78-native-audit.log`）。負荷低下後に再実行して上記のとおり全合格を確認した。タイミング起因であり製品の回帰ではない（再実行で同一ツリーが全合格）。

## 4. precache

- `node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン、rc=0）。証拠：`b78-precache.log`。

## 5. 記録系テスト5ファイル／fix145・fix144 テスト

- 記録系5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）：**両TZ 35/35・fail 0**。証拠：`b78-records-utc.log`／`b78-records-tokyo.log`。
- fix145 テスト `tests/fix145-python-rg1620.test.js`：**両TZ 28/28・fail 0**。証拠：`b78-fix145-utc.log`／`b78-fix145-tokyo.log`。
- fix144 テスト `tests/fix144-python-rg1618.test.js`：**両TZ 7/7・fail 0**。証拠：`b78-fix144-utc.log`／`b78-fix144-tokyo.log`。

## 6. レジスタ機械照合

- `b78-check-register.py`（records-157 の既存手順を踏襲）→ **45,345件／1,622グループ不変**（累計行の最大 RG-1622、ファイル内最大 RG 番号 1622、RG-1623 出現 0件）。証拠：`b78-register-check.log`。

## 7. 最終集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 968ファイル／15,770件／pass 15,769／**fail 0**／skip 1 |
| 全スイート JST | 968ファイル／15,770件／pass 15,769／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（C# native 59/59、Python 実行 217） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| fix145 テスト | 両TZ 28/28・fail 0 |
| fix144 テスト | 両TZ 7/7・fail 0 |
| レジスタ機械照合 | **45,345件／1,622グループ不変**（最大 RG-1622、RG-1623 出現 0件） |

**全ゲート合格。** 基準値（968ファイル／15,770件／fail 0／skip 1、カタログ・レジスタ不変）と両TZとも完全一致した。

## 8. 特記事項

- 収束判定は集中ラウンドの作法どおり行わない。
- プロンプトインジェクション検知：B 担当範囲では 0件。
- 両TZとも `tests/fix59-py-reflevels.test.js` はシャード内で 600 秒制限に達した（rc=124）ため単独再実行（2/2・pass、rc=0）の結果で置換した。
- native-audit 初回は dotnet build の 60 秒制限（競合下のタイミング起因）で異常終了し、再実行で all_passed を確認した。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
