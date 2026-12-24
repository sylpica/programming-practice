# 集中ラウンド F50-B 報告書（ゲート通過確認）

- 担当：統括コーディネーター B（集中ラウンドは A/B 2統括並行、親が集計を合算）
- 対象ツリー：`repo-reffix`、起点 HEAD **3c36e844**（記録工程141の最終コミット）
- 証拠ディレクトリ：`work/focus-f50-evidence/`（`b-` 接頭辞）
- 性質：集中ラウンドは高速回転層であり、**収束判定は行わない**。本報告書はゲート結果の報告のみである。
- 配置条件：skip 1 の前提である `~/workspace/advanced-inventory/` の不在を、開始時に実物で確認した（`ls` で No such file or directory）。

## ゲート結果

### 1. precache

- `node scripts/precache.mjs --check --format agent` → `[]`（クリーン）。証拠：`b-precache.log`。

### 2. 記録系テスト5ファイル（両TZ）

対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`

- UTC：35/35 pass、fail 0（証拠：`b-records-utc.log`）
- Asia/Tokyo：35/35 pass、fail 0（証拠：`b-records-jst.log`）

### 3. バッチ140新規回帰テスト＋batch117-len（両TZ）

対象：`tests/fix140-python-rg1616.test.js`（3件）、`tests/muse-fix-batch117-len.test.js`（38件）、合計41件。

- UTC：41/41 pass、fail 0（証拠：`b-fix140-batch117-utc.log`）
- Asia/Tokyo：41/41 pass、fail 0（証拠：`b-fix140-batch117-jst.log`）

### 4. 全スイート（ファイル分割形、両TZ）

方法：ファイル分割ランナー `b-run-suite.sh`（ファイルごとに `node --test`、偶奇2ワーカー並行、進捗TSVで再開可能）。証拠：`b-suite-<tz>.tsv`（統合）、`b-suite-<tz>-w<0|1>.tsv/.log`。

- **UTC：966ファイル／15,735件／pass 15,734／fail 0／skip 1**。ファイル集合は `tests/*.test.js` の全リストと完全一致（集合等価を機械検証）。全ファイル rc=0。skip 1 は `tests/adv-b4-r-data2.test.js` の在庫照合で、配置条件（`~/workspace/advanced-inventory/` 不在）によるもの。
- **Asia/Tokyo：966ファイル／15,735件／pass 15,734／fail 0／skip 1**。ファイル集合は全リストと完全一致（集合等価を機械検証）。全ファイル rc=0。skip 1 は UTC と同一の `tests/adv-b4-r-data2.test.js`（配置条件による）。
- 両TZとも faillog は 0件（失敗ファイルのログディレクトリは空）。過去ラウンドで環境要因のタイムアウトが起きた `tests/fix59-py-reflevels.test.js` も、本ラウンドは両TZともスイート内で完走した（2/2 pass）。タイミング系の切り分けを要した事象は本ラウンドでは発生しなかった。

### 5. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を追加、stdin 閉）→ **all_passed: true**、checks 356、C# native execution 59/59（skipped 0）、python_execution 217。証拠：`b-native-audit.log`。

## 集計（B 担当範囲）

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 966ファイル／15,735件／pass 15,734／**fail 0**／skip 1（配置条件） |
| 全スイート Asia/Tokyo | 966ファイル／15,735件／pass 15,734／**fail 0**／skip 1（配置条件） |
| native-audit | all_passed（356、C# 59/59） |
| precache `--check` | `[]` |
| 記録系5ファイル | 35/35 両TZ |
| fix140（3件）＋batch117-len（38件） | 41/41 両TZ |

基準値（966ファイル／15,735件／fail 0／skip 1）と全項目で一致した。製品コード・テスト・レジスタの変更は行っていない（本報告書の追加のみ）。

## インジェクション検知

本ラウンドの B 担当作業では、ツール結果・ファイル内容に「システム通知」「実行禁止」等を装う文言の検知は **0件**だった。
