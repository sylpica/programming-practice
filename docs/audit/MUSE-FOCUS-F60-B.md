# 集中ラウンド F60・統括B（ゲート通過確認）報告書

- 対象ツリー：`repo-reffix`、起点 HEAD 468b3ba0（records 149 確定）
- 担当範囲：全ゲートの通過確認（全スイート両TZ／native-audit／precache／記録系テスト5ファイル両TZ／バッチ144新規テスト両TZ）
- 証拠：`work/focus-f60-evidence/`（`b-` 接頭辞）
- 収束判定：集中ラウンドの作法により行わない。

## 0. 配置条件の実物確認

- `~/workspace/advanced-inventory/` は不在（着手時に実物確認済み）。skip 1 はこの配置条件による既知の skip であり、不変条件は fail 0 である。

## 1. 高速ゲート

- precache：`node scripts/precache.mjs --check --format agent` → `[]`（クリーン、rc=0）。証拠 `b-precache.log`。
- 記録系テスト5ファイル：UTC 35/35・fail 0、JST（Asia/Tokyo）35/35・fail 0。証拠 `b-records-utc.log`／`b-records-jst.log`。
- バッチ144新規テスト（`tests/fix144-python-rg1618.test.js`）：UTC 7/7・fail 0、JST 7/7・fail 0。証拠 `b-fix144-utc.log`／`b-fix144-jst.log`。

## 2. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）：checks 356／**all_passed: true**（rc=0、C# native 59/59）。証拠 `b-native-audit.log`。

## 3. 全スイート UTC

- ファイル分割形（3シャード、再開可能ランナー）で実行：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準完全一致）。証拠 `b-suite-utc-all.tsv`（シャード別 TSV の合算）。
- skip 1 は `tests/adv-b4-r-data2.test.js` のみで、§0 の配置条件による既知の skip。
- `tests/fix59-py-reflevels.test.js` はシャード内でランナー上限（600秒）タイムアウト（rc=124、1件のみ計数）。従来の作法どおり個別再実行で置換（2件／pass 2／fail 0、rc=0、証拠 `b-fix59-utc-rerun.log`）。置換後の合算が上記の基準一致値。競合下の環境要因であり、製品欠陥とはしない。
- 実行途中でランタイム再起動が1回発生し、シャード2が中断したが、再開可能ランナー（TSV 既出行スキップ）で欠落なく完走した。

## 4. 全スイート JST（Asia/Tokyo）

- ファイル分割形（3シャード、再開可能ランナー）で実行：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準完全一致）。証拠 `b-suite-jst-all.tsv`（シャード別 TSV の合算）。
- skip 1 は UTC と同じく `tests/adv-b4-r-data2.test.js` のみで、§0 の配置条件による既知の skip。
- `tests/fix59-py-reflevels.test.js` はシャード内で完走したため、UTC のような置換は不要だった。中断・再起動なしで完走。

## 5. 集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（rc=0） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip であり、fail 0 の不変条件は両TZとも維持された。

特記事項：
- UTC では `tests/fix59-py-reflevels.test.js` がシャードのランナー上限（600秒）でタイムアウトし（rc=124、1件のみ計数）、従来の作法どおり個別再実行（2件／pass 2／fail 0、rc=0）で置換した。置換後の合算は基準値と完全一致。競合下の環境要因と判定し、製品欠陥とはしない。JST では同ファイルはシャード内で完走し置換不要だった。
- UTC 実行途中でランタイム再起動が1回発生しシャード2が中断したが、再開可能ランナーで欠落なく完走した。JST は中断なし。
- 起点 468b3ba0 からの差分は F60 報告書ファイル（A・B）のみで、製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
- プロンプトインジェクション検知：B 担当範囲では 0件。`docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
