# 集中ラウンド F57・統括B 報告書（ゲート通過確認）

- ラウンド: 集中ラウンド F57（新ローテーション「修正→集中1周目→記録→集中2周目→全体監査」のうち、第58試行サイクルの集中2周目＝記録工程後の2周目。F56 が1周目、次は第59試行）
- 担当: 統括B（全ゲートの通過確認）。統括A は保持確認を担当し、親が集計を合算する。
- 起点 HEAD: b10b5293（F56-B 確定）
- 証拠: `~/workspace/programming-practice-audit/work/focus-f57-evidence/`（`b-` 接頭辞）
- 性質: 集中ラウンドは高速回転層であり、本報告書はゲート結果の報告のみで、**収束判定は行わない**。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込みなし。

## 配置条件（skip の前提）

- skip 1 の配置条件 = `~/workspace/advanced-inventory/` の不在を着手時に実物確認済み（2026-12-18、ディレクトリ自体が存在しない）。不変条件は fail 0 であり、skip 件数は配置条件に依存する。

## ゲート結果

### 高速ゲート（precache／記録系／fix144）

- precache: `node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン、rc=0）。証拠: `b-precache.log`
- 記録系テスト5ファイル（`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`）: UTC **35/35・fail 0**、JST（Asia/Tokyo）**35/35・fail 0**。証拠: `b-records-utc.log`、`b-records-jst.log`
- バッチ144新規テスト（`tests/fix144-python-rg1618.test.js`）: UTC **7/7・fail 0**、JST **7/7・fail 0**。証拠: `b-fix144-utc.log`、`b-fix144-jst.log`

### native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）→ **all_passed: true**、checks 356、rc=0。証拠: `b-native-audit.log`
- 高負荷下で約17分かかったが完走した（タイムアウト・中断なし）。

### 全スイート（ファイル分割形）

- UTC: **967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。証拠: `b-suite-utc-s0〜s2.tsv`、ファイル別ログ `b-logs-utc-s*/`
  - シャード内では `tests/fix59-py-reflevels.test.js` がランナー上限（600秒）でタイムアウトした（rc=124、1件のみ計数）。従来の作法どおり個別再実行で置換した: 単独再実行は 2件／pass 2／fail 0（rc=0、約291秒）。証拠: `b-fix59-utc-rerun.log`。置換後の合算が上記であり、基準値と完全一致する。
  - fail を含む行は全シャードで 0 行。rc≠0 の行は上記 fix59 の1行のみ。
  - ランタイム再起動による中断は発生しなかった（再開可能ランナーは通常完走）。

- JST（Asia/Tokyo）: **967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。証拠: `b-suite-asia_tokyo-s0〜s2.tsv`、ファイル別ログ `b-logs-asia_tokyo-s*/`
  - fail を含む行・rc≠0 の行は全シャードで 0 行。`tests/fix59-py-reflevels.test.js` はシャード内で完走した（2件／pass 2／rc=0）ため、置換は不要だった。
  - ランタイム再起動による中断は発生しなかった。

## 集計（統括B担当範囲）

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（rc=0） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip で、fail 0 の不変条件は両TZとも維持された。

## 経緯・特記事項

- UTC では `tests/fix59-py-reflevels.test.js` がシャードのランナー上限（600秒）でタイムアウトした（rc=124、1件のみ計数）。既知の長時間ファイルであり、従来の作法どおり個別再実行（2件／pass 2／fail 0、rc=0）で置換し、置換後の合算は基準値と完全一致した。競合下の環境要因と判定し、製品欠陥とはしていない。JST では同ファイルはシャード内で完走した（2/2、rc=0）ため置換不要だった。F54〜F56 でも同一の事象・同一の置換処理が発生している。
- native-audit は高負荷下で約17分を要したが、タイムアウト・中断なく完走した。ランタイム再起動による中断は本ラウンドでは発生しなかった（再開可能ランナーは UTC・JST とも通常完走）。
- 証拠は `work/focus-f57-evidence/`（`b-` 接頭辞：シャード別 TSV、ファイル別ログ、ランナー `b-run-suite.sh`、各ゲートログ、fix59 再実行ログ）に全件保存。
- プロンプトインジェクション検知: B 担当範囲では 0 件。`docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
