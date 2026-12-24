# 集中ラウンド F65・統括B（ゲート通過確認）報告書

- 起点 HEAD：6435cfd5（F64-B 確定）
- 担当範囲：全ゲートの通過確認（全スイート両TZ／native-audit／precache／記録系テスト／バッチ144新規テスト）
- skip 1 の配置条件：`~/workspace/advanced-inventory/` は着手時点で不在を実物確認済み（skip は `tests/adv-b4-r-data2.test.js` の在庫照合に起因する既知のもの。不変条件は fail 0）

## §1 高速ゲート（precache／記録系／fix144）

- precache：`node scripts/precache.mjs --check --format agent` → `[]`（クリーン、rc=0）。証拠 `b-precache.log`。
- 記録系テスト5ファイル（fix67-docs／muse-fix-batch10-records／muse-fix-batch11-records／muse-fix-batch4-docs／muse-fix-batch9-docs）：両TZとも **35/35・fail 0・skip 0**（rc=0）。証拠 `b-records-utc.log`／`b-records-jst.log`。
- バッチ144新規テスト（`tests/fix144-python-rg1618.test.js`）：両TZとも **7/7・fail 0**（rc=0）。証拠 `b-fix144-utc.log`／`b-fix144-jst.log`。

## §2 native-audit

- `python3 tests/native-audit.py`（PATH に `~/dotnet` を含め、stdin 閉鎖）：**all_passed: true**（checks 356、C# native 59/59、Python 実行 217、rc=0）。証拠 `b-native-audit.log`。
- 初回実行はランタイム再起動（VM uptime で確認）により SIGTERM 中断されたため再実行し、上記の確定値を得た。測定値への影響なし。

## §3 全スイート UTC

- 自前ランナー（ファイル分割3シャード・TSV 既出行スキップによる再開可能形）で完走：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。
- skip 1 は `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在）による既知の skip。
- 長時間ファイル `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）したため、個別再実行による置換は不要だった。
- 証拠：`b-suite-utc-s0.tsv`／`b-suite-utc-s1.tsv`／`b-suite-utc-s2.tsv`、`b-logs-utc/`。

## §4 全スイート JST

- 自前ランナーで完走（中断なし）：**967ファイル／15,742件／pass 15,741／fail 0／skip 1**（基準と完全一致）。
- skip 1 は UTC と同じく `tests/adv-b4-r-data2.test.js` のみ。配置条件 `~/workspace/advanced-inventory/` 不在は終了時にも実物確認済み。
- 長時間ファイル `tests/fix59-py-reflevels.test.js` はシャード内で完走（2/2、rc=0）したため、個別再実行による置換は不要だった。
- 証拠：`b-suite-jst-s0.tsv`／`b-suite-jst-s1.tsv`／`b-suite-jst-s2.tsv`、`b-logs-jst/`。

## §5 最終集計

| ゲート | 結果 |
|---|---|
| 全スイート UTC | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| 全スイート JST | 967ファイル／15,742件／pass 15,741／**fail 0**／skip 1 |
| native-audit | checks 356／**all_passed: true**（C# native 59/59、Python 実行 217） |
| precache | **`[]`**（クリーン） |
| 記録系テスト5ファイル | 両TZ 35/35・fail 0 |
| バッチ144新規テスト（fix144） | 両TZ 7/7・fail 0 |

**全ゲート合格。** skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみで、配置条件（`~/workspace/advanced-inventory/` 不在を着手時・終了時に実物確認）による既知の skip であり、fail 0 の不変条件は両TZとも維持された。収束判定は集中ラウンドの作法どおり行っていない。

## §6 経緯・検知記録

- プロンプトインジェクション検知：B 担当範囲では 0件（偽の禁止文言等は現れず、従った事象もなし）。
- native-audit の初回実行はランタイム再起動により SIGTERM 中断され、再実行で確定値を得た（§2）。全スイートは両TZとも再起動中断なしで完走した。
- スイート用ランナーは本ラウンドの証拠ディレクトリに自前で用意した（`work/focus-f65-evidence/b-run-suite.sh`、ファイル分割3シャード・TSV 既出行スキップによる再開可能形）。
- 未追跡ファイル `docs/audit/MUSE-DELIVERY-FINAL.md` は存在の記録のみで未読。製品コード・テスト・レジスタの変更なし。GitHub 書き込み 0件。
