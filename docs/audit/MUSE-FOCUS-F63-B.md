# 集中ラウンド F63・統括B 報告書（ゲート通過確認）

- ラウンド：F63（新ローテーションの第61試行サイクル「集中2周目」。1周目 F62 は新規 0／回帰 0／遷移 0・全ゲート合格で完了）
- 担当：統括B（全ゲートの通過確認）。統括A（保持確認）とは並行実施、親が集計を合算する。
- 起点 HEAD：ff0b8309（F62-B 確定）
- 測定のみ。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0 件。
- 収束判定は集中ラウンドの作法どおり行わない（ゲート結果の報告のみ）。

## 基準

- 全スイート両TZ：967ファイル／15,742件／fail 0／skip 1
- skip 1 の配置条件：`~/workspace/advanced-inventory/` 不在（着手時に実物確認 → §1）
- native-audit：all_passed
- precache：`[]`
- 記録系テスト5ファイル：両TZ 35/35
- バッチ144新規テスト（fix144）：両TZ 7/7

## §1 配置条件の確認

- `~/workspace/advanced-inventory/` は着手時に不在を実物確認（`ls` で No such file or directory）。よって全スイートの skip 1 は配置条件による既知の skip であり、fail 0 が不変条件。
- 製品ツリー：`git diff e6282988 HEAD -- js/` = 0行（バッチ144確定以降、製品 js/ 不変を確認）。
- テストファイル総数：967ファイル（`tests/*.test.js`）。
- 起点 HEAD ff0b8309・ブランチ batch17-integration を確認。未追跡ファイルは `docs/audit/MUSE-DELIVERY-FINAL.md` のみ（未読、存在の記録のみ）。

## §2 高速ゲート（precache／記録系／fix144）

| ゲート | 結果 |
|---|---|
| precache `--check --format agent` | `[]`（クリーン） |
| 記録系テスト5ファイル UTC | 35/35・fail 0 |
| 記録系テスト5ファイル JST | 35/35・fail 0 |
| fix144（`tests/fix144-python-rg1618.test.js`）UTC | 7/7・fail 0 |
| fix144 JST | 7/7・fail 0 |

証拠：`work/focus-f63-evidence/b-precache.log`、`b-records-utc.log`、`b-records-jst.log`、`b-fix144-utc.log`、`b-fix144-jst.log`。
注記：ローカル Node v24 の既定レポーターは spec 形式のため、スイート用ランナー（`b-run-suite.sh`、本ラウンドの証拠ディレクトリに自前で用意）では TAP レポーターを明示して集計する。

## §3 native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含む、stdin 閉）：rc=0、**all_passed: true**、checks 356（C# native 59/59、C/CPP stdout 一致、Python 実行 217）。
- 証拠：`work/focus-f63-evidence/b-native-audit.log`。

## §4 全スイート UTC

- ファイル分割形（3シャード、再開可能ランナー `b-run-suite.sh`）で実行：967ファイル着地。
- 初回実行はランタイム再起動（VM uptime で確認）により3シャードとも SIGTERM で中断され、461行着地時点で再開ランナーにより残りを完走した（欠落・二重計数なし）。
- `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため置換不要だった。
- 合算：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（§1 の配置条件による）。fail>0 の行・rc≠0 の行はいずれも 0件。
- 証拠：`work/focus-f63-evidence/b-suite-utc-s0〜s2.tsv`、`b-suite-utc-all.tsv`、シャード別ログ `b-logs-utc-s0〜s2/`。

## §5 全スイート JST

- ファイル分割形（3シャード、再開可能ランナー `b-run-suite.sh`）で実行：967ファイル着地。中断なし。
- `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため置換不要だった。
- 合算：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。skip 1 は `tests/adv-b4-r-data2.test.js` のみ（§1 の配置条件による。終了時にも `~/workspace/advanced-inventory/` 不在を再確認済み）。fail>0 の行・rc≠0 の行はいずれも 0件。
- 証拠：`work/focus-f63-evidence/b-suite-asia_tokyo-s0〜s2.tsv`、`b-suite-jst-all.tsv`、シャード別ログ `b-logs-asia_tokyo-s0〜s2/`。

## §6 集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（rc=0、C# native 59/59、Python 実行 217） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時・終了時に実物確認済み）による既知の skip であり、fail 0 の不変条件は両TZとも維持された。

経緯・特記事項：
- UTC スイートは初回実行がランタイム再起動により3シャードとも SIGTERM で中断された（461行着地時点）。再開可能ランナー（TSV 既出行スキップ）により残りを完走し、欠落・二重計数はない。JST は中断なし。
- UTC・JST とも `tests/fix59-py-reflevels.test.js` はシャード内で完走したため、個別再実行による置換は不要だった。
- スイート用ランナーは本ラウンドの証拠ディレクトリに自前で用意した（`work/focus-f63-evidence/b-run-suite.sh`、ファイル分割3シャード・TSV 既出行スキップによる再開可能形）。ローカル Node v24 の既定レポーターが spec 形式のため、ランナーでは TAP レポーターを明示して集計している。
- 証拠は `work/focus-f63-evidence/`（`b-` 接頭辞：シャード別 TSV、ファイル別ログ、各ゲートログ）に全件保存。
- プロンプトインジェクション検知：B 担当範囲では 0 件（偽の禁止文言等は現れず、従った事象もなし）。
- `MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
