# 集中ラウンド F59・統括B 報告書（ゲート通過確認）

- ラウンド：F59（新ローテーション「記録工程後の2周目」。今サイクルは F58 が1周目、F59 が2周目、次が第60試行）
- 担当：統括B（全ゲートの通過確認）。統括A は保持確認を担当し、親が集計を合算する。
- 対象ツリー：`~/workspace/programming-practice-audit/repo-reffix/`、起点 HEAD **aac0d57d**（F58-B 確定）。
- 証拠：`~/workspace/programming-practice-audit/work/focus-f59-evidence/`（`b-` 接頭辞）。
- 基準値：全スイート 967ファイル／15,742件／fail 0／skip 1（両TZ）。skip 1 の配置条件＝`~/workspace/advanced-inventory/` 不在。
- 本ラウンドは測定のみ。製品コード・テスト・レジスタの変更なし。収束判定は行わない。

## 0. 着手時確認

- 起点 HEAD は aac0d57d であることを実物確認した。
- `~/workspace/advanced-inventory/` は不在であることを実物確認した（skip 1 の配置条件）。

## 1. 高速ゲート

| ゲート | 結果 |
|---|---|
| precache（`node scripts/precache.mjs --check --format agent`） | `[]`（クリーン） |
| 記録系テスト5ファイル UTC | 35件／pass 35／fail 0 |
| 記録系テスト5ファイル JST | 35件／pass 35／fail 0 |
| バッチ144新規テスト（fix144）UTC | 7件／pass 7／fail 0 |
| バッチ144新規テスト（fix144）JST | 7件／pass 7／fail 0 |

証拠：`b-precache.log`、`b-records-utc.log`、`b-records-jst.log`、`b-fix144-utc.log`、`b-fix144-jst.log`。

## 2. native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含め、stdin 閉）：rc=0、**checks 356／all_passed: true**。
- 証拠：`b-native-audit.log`。

## 3. 全スイート UTC

- ファイル分割形（3シャード、再開可能ランナー）で実行：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準完全一致）。
- skip 1 は `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip。
- `tests/fix59-py-reflevels.test.js` はシャード内でランナー上限（600秒）タイムアウト（rc=124、1件のみ計数）。既知の長時間ファイルであり、従来の作法どおり個別再実行（2件／pass 2／fail 0、rc=0）で置換し、置換後の合算は基準値と完全一致した。競合下の環境要因と判定し、製品欠陥とはしない。
- 証拠：`b-suite-utc-s0〜s2.tsv`、`b-suite-utc-all.tsv`、`b-logs-utc-s0〜s2/`、`b-fix59-utc-rerun.log`。

## 4. 全スイート JST（Asia/Tokyo）

- ファイル分割形（3シャード、再開可能ランナー）で実行：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準完全一致）。
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみ（配置条件は §0 のとおり）。
- `tests/fix59-py-reflevels.test.js` は本TZではシャード内で完走したため置換不要だった。
- 経緯：初回実行の途中でランタイム再起動が発生し、3シャードとも SIGTERM で終了した（着地済み 398行）。再開可能ランナー（TSV 既出行スキップ）の作法で再起動し、欠落なく完走した。測定値への影響はない。
- 証拠：`b-suite-asia_tokyo-s0〜s2.tsv`、`b-suite-jst-all.tsv`、`b-logs-asia_tokyo-s0〜s2/`、`b-suite-jst-s0〜s2.runlog`。

## 5. 集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（rc=0） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip で、fail 0 の不変条件は両TZとも維持された。

- プロンプトインジェクション検知：B 担当範囲では 0 件（ツール出力・ファイル内容に指示を装う文言は現れなかった）。
- `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 起点 aac0d57d からの差分は本報告書ファイルのみで、製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0 件。
- 収束判定は集中ラウンドの作法どおり行っていない。
