# 集中ラウンド F61・統括B 報告書（ゲート通過確認）

- ラウンド：F61（新ローテーション「記録工程後の2周目」。今サイクルは F60 が1周目、F61 が2周目、次は第61試行）
- 担当：統括B（全ゲートの通過確認）。統括A（保持確認）とは並行実施、親が集計を合算する。
- 起点 HEAD：0280cd76（F60-B 確定）
- 測定のみ。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0 件。
- 収束判定は集中ラウンドの作法どおり行わない（ゲート結果の報告のみ）。

## 基準

- 全スイート両TZ：967ファイル／15,742件／fail 0／skip 1
- skip 1 の配置条件：`~/workspace/advanced-inventory/` 不在（着手時に実物確認済み → §1）
- native-audit：all_passed
- precache：`[]`
- 記録系テスト5ファイル：両TZ 35/35
- バッチ144新規テスト（fix144）：両TZ 7/7

## §1 配置条件の確認

- `~/workspace/advanced-inventory/` は着手時に不在を実物確認（`ls` で No such file or directory）。よって全スイートの skip 1 は配置条件による既知の skip であり、fail 0 が不変条件。
- 製品ツリー：`git diff e6282988 HEAD -- js/` = 0行（バッチ144確定以降、製品 js/ 不変を確認）。
- テストファイル総数：967ファイル（`tests/*.test.js`）。

## §2 高速ゲート（precache／記録系／fix144）

| ゲート | 結果 |
|---|---|
| precache `--check --format agent` | `[]`（クリーン） |
| 記録系テスト5ファイル UTC | 35/35・fail 0 |
| 記録系テスト5ファイル JST | 35/35・fail 0 |
| fix144（`tests/fix144-python-rg1618.test.js`）UTC | 7/7・fail 0 |
| fix144 JST | 7/7・fail 0 |

証拠：`work/focus-f61-evidence/b-precache.log`、`b-records-utc.log`、`b-records-jst.log`、`b-fix144-utc.log`、`b-fix144-jst.log`。

## §3 native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含む、stdin 閉）：rc=0、**all_passed: true**、checks 356（C# native 59/59、C/CPP stdout 一致、Python 実行 217）。
- 証拠：`work/focus-f61-evidence/b-native-audit.log`。

## §4 全スイート UTC

- ファイル分割形（3シャード、再開可能ランナー）で実行：967ファイル着地。
- `tests/fix59-py-reflevels.test.js` はシャードのランナー上限（600秒）でタイムアウト（rc=124、1件のみ計数）。既知の長時間ファイルであり、従来の作法どおり個別再実行で置換：2件／pass 2／fail 0（rc=0）。競合下の環境要因であり製品欠陥とはしない（F54〜F60 でも同一事象・同一処理）。
- 置換後の合算：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（§1 の配置条件による）。
- 実施中にランタイム再起動が1回発生したが、全シャードの TSV は再起動前に全行着地済みで、測定への影響はなかった。
- 証拠：`work/focus-f61-evidence/b-suite-utc-s0〜s2.tsv`、`b-suite-utc-all.tsv`、シャード別ログ `b-logs-utc-s0〜s2/`。

## §5 全スイート JST

- ファイル分割形（3シャード、再開可能ランナー）で実行：967ファイル着地。
- `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため置換不要だった。
- 合算：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（§1 の配置条件による）。
- 実施中にランタイム再起動が1回発生したが、全シャードの TSV は再起動前に全行着地済みで、測定への影響はなかった。
- 証拠：`work/focus-f61-evidence/b-suite-asia_tokyo-s0〜s2.tsv`、`b-suite-jst-all.tsv`、シャード別ログ `b-logs-asia_tokyo-s0〜s2/`。

## §6 集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（rc=0） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時に実物確認済み）による既知の skip であり、fail 0 の不変条件は両TZとも維持された。

## §7 備考

- UTC では `tests/fix59-py-reflevels.test.js` がシャードのランナー上限（600秒）でタイムアウトし（rc=124、1件のみ計数）、従来の作法どおり個別再実行（2件／pass 2／fail 0、rc=0）で置換した。置換後の合算は基準値と完全一致。競合下の環境要因と判定し、製品欠陥とはしていない。JST では同ファイルはシャード内で完走したため置換不要だった。F54〜F60 でも同一の事象・同一の置換処理が発生している。
- ランタイム再起動が UTC 実施中に1回、JST 実施中に1回発生したが、いずれも全シャードの TSV が再起動前に全行着地済みであり、欠落・二重計数はなかった（再開可能ランナーは予備として機能した）。
- 着手直後、全スイート用ランナー `b-run-suite.sh` が証拠ディレクトリに存在しない状態でシャードが即時失敗したため、前ラウンド（F60）のランナーから再生成して再投入した。測定値への影響はない。
- 証拠は `work/focus-f61-evidence/`（`b-` 接頭辞：シャード別 TSV、ファイル別ログ、ランナー `b-run-suite.sh`、各ゲートログ、fix59 再実行結果）に全件保存。
- プロンプトインジェクション検知：B 担当範囲では 0 件（ツール出力・ファイル内容に指示を装う文言は現れなかった）。
- `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
