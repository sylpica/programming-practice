# 集中ラウンド F79・統括B 報告書（ゲート通過確認）

- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **98cd095a**（F78-A 確定、製品 js/ はバッチ145ツリー 95ffb764 と差分0行）
- 担当範囲：ゲート通過確認（全スイート両TZ／native-audit／precache／記録系テスト／fix145・fix144 保持確認／レジスタ機械照合）。保持確認（カタログ等）は統括Aが並行担当。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f79-evidence/`（`b79-` 接頭辞）
- 基準値：968ファイル／15,770件／fail 0／skip 1、カタログ欠陥 14,058、レジスタ 45,345件／1,622グループ。

## 1. 配置条件（skip 1 の前提）

- 着手時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。skip 1 は `tests/adv-b4-r-data2.test.js` の在庫照合 skip であり、fail 0 が不変条件。
- 終了時確認：`~/workspace/advanced-inventory/` は不在（実物確認済み）。両TZとも skip は `tests/adv-b4-r-data2.test.js` の1件のみで、fail 0 の不変条件は両TZとも維持された。

## 2. 全スイート（両TZ）

- UTC：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。NA 行 0件、全ファイル rc=0。`tests/fix59-py-reflevels.test.js` は今回シャード内で完走した（2/2・pass、rc=0）。証拠：`b79-suite-utc-s0〜s2.tsv`、`b79-logs-utc-s0〜s2/`。
  - 途中経過：初回起動分はランタイム再起動でシャードドライバが SIGTERM され 369ファイル時点で停止した。再開可能ランナーの TSV 行スキップにより同一シャード構成で再起動し、残り 599ファイルを完走した（重複実行なし）。
- Asia/Tokyo：968ファイル／**15,770件／pass 15,769／fail 0／skip 1**（シャード別 323／323／322ファイル）。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js` のみ。NA 行 0件、全ファイル rc=0。`tests/fix59-py-reflevels.test.js` はシャード内で完走した（2/2・pass、rc=0）。証拠：`b79-suite-asia_tokyo-s0〜s2.tsv`、`b79-logs-asia_tokyo-s0〜s2/`。

## 3. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を追加、stdin 閉）→ **all_passed: true**（checks 356、C# native 59/59、Python 実行 217、rc=0）。初回実行で全合格した（多レーン競合下でも制限抵触なし）。証拠：`b79-native-audit.log`。

## 4. precache

- `node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン、rc=0）。証拠：`b79-precache.log`。

## 5. 記録系テスト5ファイル／fix145・fix144 テスト

- 記録系5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）：**両TZ 35/35・fail 0**。証拠：`b79-records-utc.log`／`b79-records-tokyo.log`。
- fix145 テスト `tests/fix145-python-rg1620.test.js`：**両TZ 28/28・fail 0**。証拠：`b79-fix145-utc.log`／`b79-fix145-tokyo.log`。
- fix144 テスト `tests/fix144-python-rg1618.test.js`：**両TZ 7/7・fail 0**。証拠：`b79-fix144-utc.log`／`b79-fix144-tokyo.log`。

## 6. レジスタ機械照合

- `b79-check-register.py`（records-157 の既存手順を踏襲）→ **45,345件／1,622グループ不変**（累計行の最大 RG-1622、ファイル内最大 RG 番号 1622、RG-1623 出現 0件）。証拠：`b79-register-check.log`。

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
- UTC シャード初回起動分はランタイム再起動で SIGTERM され 369ファイル時点で停止。再開可能ランナー（TSV 行スキップ）で残りを完走し、重複実行・欠落なし。
- 両TZとも `tests/fix59-py-reflevels.test.js` はシャード内で完走したため、単独再実行による置換は不要だった（F78-B との相違点。タイミング競合の有無は負荷状況に依存する観測事項であり、回帰ではない）。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
