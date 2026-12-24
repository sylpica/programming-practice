# 集中ラウンド F66・統括B 報告書（ゲート通過確認）

- 対象ツリー：`repo-reffix`、起点 HEAD **3e194914**（記録工程152 確定）
- 担当範囲：全ゲートの通過確認（全スイート両TZ／native-audit／precache／記録系テスト／バッチ144新規テスト）
- 証拠ディレクトリ：`work/focus-f66-evidence/`（`b-` 接頭辞）
- 集中ラウンドは高速回転層であり、本報告書はゲート結果の報告のみで、**収束判定は行わない**。
- skip 配置条件：着手時点で `~/workspace/advanced-inventory/` の不在を実物確認（skip 1 はこの配置条件による既知の skip。fail 0 が不変条件）。

## §1 高速ゲート（precache／記録系／fix144）

- precache：`node scripts/precache.mjs --check --format agent` → **`[]`**（クリーン、rc=0）。証拠 `b-precache.log`。
- 記録系テスト5ファイル：UTC **35/35・fail 0**、Asia/Tokyo **35/35・fail 0**。証拠 `b-records-utc.log`／`b-records-tokyo.log`。
- バッチ144新規テスト（`tests/fix144-python-rg1618.test.js`）：UTC **7/7・fail 0**、Asia/Tokyo **7/7・fail 0**。証拠 `b-fix144-utc.log`／`b-fix144-tokyo.log`。

## §2 native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet`、stdin 閉鎖）→ **all_passed: true**、checks 356、C# native 59/59、Python 実行 217、rc=0。証拠 `b-native-audit.log`。

## §3 全スイート UTC

- 967ファイル／**15,742件**／pass 15,741／**fail 0**／skip 1。シャード別行数 s0 322／s1 323／s2 322、全ファイル rc=0、NA 行なし。
- skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。
- 長時間ファイル `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため、個別再実行による置換は不要だった。
- 証拠：`b-suite-utc-s0.tsv`〜`b-suite-utc-s2.tsv`、ファイル別ログ `b-log-utc-*.log`。

## §4 全スイート JST（Asia/Tokyo）

- 967ファイル／**15,742件**／pass 15,741／**fail 0**／skip 1。シャード別行数 s0 322／s1 323／s2 322、全ファイル rc=0、NA 行なし。シャード別合計は UTC と同値。
- skip 1 は `tests/adv-b4-r-data2.test.js` のみ（配置条件による既知の skip）。
- 長時間ファイル `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）のため、個別再実行による置換は不要だった。
- 初回起動はランタイム再起動により開始直後に SIGTERM 中断された（シャード s0 の24行着地時点）。再開可能ランナー（TSV 既出行スキップ）で再投入し、中断なく完走した。測定値への影響なし。
- 証拠：`b-suite-tokyo-s0.tsv`〜`b-suite-tokyo-s2.tsv`、ファイル別ログ `b-log-tokyo-*.log`、ランナーログ `b-suite-tokyo-runner.log`／`b-suite-tokyo-runner2.log`。

## §5 最終集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（C# native 59/59、Python 実行 217） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時・終了時に実物確認）による既知の skip であり、fail 0 の不変条件は両TZとも維持された。

## §6 経緯・特記事項

- スイート用ランナーは本ラウンドの証拠ディレクトリに自前で用意した（`work/focus-f66-evidence/b-run-suite.sh`、ファイル分割3シャード・TSV 既出行スキップによる再開可能形）。
- ランタイム再起動が JST スイート初回起動を中断したが、再開可能形により着地済み24行を引き継いで完走した（§4）。
- 製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件（ローカルコミットのみ）。
- プロンプトインジェクション検知：B 担当範囲では 0件。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
- 収束判定は集中ラウンドの作法どおり行っていない。
