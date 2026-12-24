# 集中ラウンド F52・統括B（ゲート通過確認）報告書

- 対象ツリー：`repo-reffix`、起点 HEAD **bc8a2fc8**（F52-A 報告書コミット。製品ツリーはバッチ144確定 5efe607f と同一）
- 担当範囲：全ゲートの通過確認（測定のみ。製品コード・テスト・レジスタの変更なし）
- 証拠：`work/focus-f52-evidence/`（`b-` 接頭辞）
- 実施形態：元の B 統括は成果物（報告書）を残さずセッションが尽きたため、本報告書はフィニッシャーが作成した。ただし元の B が残した部分成果物（スイートランナー・UTC 分割実行の TSV/ログ・native-audit ログ・precache ログ）は実物として存在し、フィニッシャーが全件検証のうえ引き継いだ（下記 §1）。
- 収束判定：集中ラウンドの作法どおり行わない（ゲート結果の報告のみ）。

## 1. 元 B の部分成果物の引き継ぎ検証

元の B は次を残していた（いずれも `work/focus-f52-evidence/`）：

- `b-run-suite.sh`：ファイル分割形・再開可能なスイートランナー（ファイルごとに `node --test` を実行し、結果を TSV に追記。既出ファイルはスキップ）
- UTC 分割実行 4 シャード分の TSV とファイル別ログ（`b-suite-utc-s0〜s3.tsv`、`b-logs-utc-s*`）
- `b-native-audit.log`、`b-precache.log`

フィニッシャーは UTC TSV 4 件を合算検証し、**967 ファイル／15,742 件／pass 15,741／fail 0／skip 1**、fail>0 または rc≠0 のファイル 0 件であることを確認した。実行時刻（2026-12-17 08:47〜09:21 JST 相当）は HEAD 5efe607f／a1a93ea3 の時期であり、その後の A 統括のコミット bc8a2fc8 は報告書ファイルのみの差分（`git diff 5efe607f HEAD -- js/` = 0 行は A 統括が全レーンで実測済み）であるため、UTC 結果は現行ツリーに対するものとして有効である。

skip 1 の配置条件：`~/workspace/advanced-inventory/` は不在であることをフィニッシャーが実物で確認した（`adv-b4-r-data2.test.js` の在庫照合が skip する既知の配置条件）。**fail 0 が不変条件**であり、本ラウンドでも fail 0 を確認した。

## 2. 全スイート（両TZ）

| TZ | ファイル | 件数 | pass | fail | skip |
|---|---|---|---|---|---|
| UTC | 967 | 15,742 | 15,741 | **0** | 1 |
| JST | 967 | 15,742 | 15,741 | **0** | 1 |

JST はフィニッシャーが分割実行し、4シャード全件が着地した（`b-suite-jst-s0〜s3.tsv`）。集計は親が TSV 実物から再合算して検証した：tests 15,742／pass 15,741／fail 0／skip 1 で UTC と完全一致。

## 3. native-audit

- フィニッシャー実走（`python3 tests/native-audit.py`、PATH に `~/dotnet`、stdin 閉）：**checks 356／all_passed: true**、rc=0。内訳：new_native_oracles 64（c 24／cpp 24／python 8／javascript 4／cloudformation 1／csharp 3）、Csharp_native_execution 59/59、C_CPP_stdout_matches_simulator: true、python_execution 217。証拠 `b-native-audit-finisher.log`。元の B のログ `b-native-audit.log` と全数値一致。
- 経緯：フィニッシャーの初回実走は 2026-12-17 11:07 JST 頃のランタイム再起動（VM uptime で確認）で SIGTERM を受け中断したため、再起動後に再実行して完走した（部分結果は使っていない）。

## 4. precache

- フィニッシャー実走（`node scripts/precache.mjs --check --format agent`）：**`[]`**（クリーン）。証拠 `b-precache-finisher.log`。元の B のログ `b-precache.log` も `[]` で一致。

## 5. 記録系テスト5ファイル（両TZ）

対象：`tests/fix67-docs.test.js`、`tests/muse-fix-batch10-records.test.js`、`tests/muse-fix-batch11-records.test.js`、`tests/muse-fix-batch4-docs.test.js`、`tests/muse-fix-batch9-docs.test.js`

| TZ | tests | pass | fail | skipped |
|---|---|---|---|---|
| UTC | 35 | 35 | **0** | 0 |
| JST | 35 | 35 | **0** | 0 |

証拠：`b-records-utc.log`／`b-records-jst.log`。

## 6. バッチ144新規テスト（両TZ）

対象：`tests/fix144-python-rg1618.test.js`（7件）

| TZ | tests | pass | fail | skipped |
|---|---|---|---|---|
| UTC | 7 | 7 | **0** | 0 |
| JST | 7 | 7 | **0** | 0 |

証拠：`b-fix144-utc.log`／`b-fix144-jst.log`。

## 7. インジェクション検知・その他

- プロンプトインジェクション検知：B 担当範囲（元 B・フィニッシャーとも）0件。
- 経緯の記録：フィニッシャーは報告書骨格の早期作成と区間ごとの追記コミット（3a2b21be／560e325f／fa53b477）を実施し、ランタイム再起動（11:07 JST）で中断した native-audit も再実行して完走した。JST スイートの4シャード着地（11:42 JST）後、最終集計の書き込みと確定コミットに進まないままセッションが尽きたため、本節と §2 の JST 行は親が証拠実物（TSV 再合算）に基づいて補完し、確定した（2026-12-17 12:26 JST）。ゲートの実測値そのものは全て証拠ファイルに基づく。
