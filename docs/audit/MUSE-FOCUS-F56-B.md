# 集中ラウンド F56・統括B 報告書（ゲート通過確認）

- ラウンド: 集中ラウンド F56（新ローテーション「修正→集中1周目→記録→集中2周目→全体監査」のうち、第58試行サイクルの集中1周目。次は F57 が2周目）
- 担当: 統括B（全ゲートの通過確認）。統括A は保持確認を担当し、親が集計を合算する。
- 起点 HEAD: 0828f79d（記録工程147確定）
- 証拠: `~/workspace/programming-practice-audit/work/focus-f56-evidence/`（`b-` 接頭辞）
- 性質: 集中ラウンドは高速回転層であり、本報告書はゲート結果の報告のみで、**収束判定は行わない**。
- 製品コード・テスト・レジスタの変更なし（測定のみ）。GitHub 書き込みなし。

## 配置条件（skip の前提）

- skip 1 の配置条件 = `~/workspace/advanced-inventory/` の不在を着手時に実物確認済み（2026-12-17、ディレクトリ自体が存在しない）。不変条件は fail 0 であり、skip 件数は配置条件に依存する。

## ゲート結果

（各区間の完了ごとに追記する）

### 1. 全スイート（ファイル分割形）

- UTC: **967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。証拠: `b-suite-utc-s0〜s2.tsv`、ファイル別ログ `b-logs-utc-s*/`
  - シャード内では `tests/fix59-py-reflevels.test.js` がランナー上限（600秒）でタイムアウトした（rc=124、1件のみ計数）。従来の作法どおり個別再実行で置換した: 単独再実行は 2件／pass 2／fail 0（rc=0）。証拠: `b-fix59-utc-rerun.log`。置換後の合算が上記であり、基準値と完全一致する。
  - fail を含む行は全シャードで 0 行。rc≠0 の行は上記 fix59 の1行のみ。
  - 実行途中でランタイム再起動が1回発生し、3シャードともプロセスが終了した。再開可能ランナー（TSV 既出行スキップ）で再起動し、欠落なく完走した。
- JST（Asia/Tokyo）: **967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。証拠: `b-suite-asia_tokyo-s0〜s2.tsv`、ファイル別ログ `b-logs-asia_tokyo-s*/`
  - fail を含む行・rc≠0 の行は全シャードで 0 行。`tests/fix59-py-reflevels.test.js` はシャード内で完走した（2件／pass 2／rc=0）ため、置換は不要だった。

### 2. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉）→ **all_passed: true**、checks 356。証拠: `b-native-audit.log`
- 高負荷下で約17分かかったが完走した（タイムアウト・中断なし）。

### 3. precache

- `node scripts/precache.mjs --check --format agent` → rc=0、`[]`（クリーン）。証拠: `b-precache.log`

### 4. 記録系テスト5ファイル（両TZ）

対象: `tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`

- UTC: 35件／pass 35／fail 0／skip 0（rc=0）。証拠: `b-records-utc.log`
- JST（Asia/Tokyo）: 35件／pass 35／fail 0／skip 0（rc=0）。証拠: `b-records-jst.log`

### 5. バッチ144新規テスト fix144（両TZ）

対象: `tests/fix144-python-rg1618.test.js`

- UTC: 7件／pass 7／fail 0／skip 0（rc=0）。証拠: `b-fix144-utc.log`
- JST（Asia/Tokyo）: 7件／pass 7／fail 0／skip 0（rc=0）。証拠: `b-fix144-jst.log`

## 集計（統括B担当範囲）

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true** |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip で、fail 0 の不変条件は両TZとも維持された。

## 経緯・特記事項

- UTC スイート実行途中でランタイム再起動が1回発生し、3シャードともプロセスが終了した。再開可能ランナー（TSV 既出行スキップ）の作法で再起動し、欠落なく完走した。
- プロンプトインジェクション検知: B 担当範囲では 0 件。`docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
