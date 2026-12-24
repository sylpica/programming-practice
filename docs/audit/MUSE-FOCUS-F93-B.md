# 集中ラウンド F93-B（ゲート側）報告書

- 起点 HEAD：b5dac76c（製品ツリーはバッチ185。製品・テスト・レジスタ・状態文書の変更なし——終了時に起点 b5dac76c との `git diff`（js/・tests/・レジスタ・PROGRESS.md・DEVELOPMENT.md）が 0行であることを確認し、自担当の変更は本報告書のみ）
- 担当：ゲート側（収束判定は行わない）
- 基準値：テスト 16,390件／986ファイル、レジスタ 47,313件／1,668グループ（次空き RG-1669）、ピン PRG-5＝186／F67-1＝第79試行・バッチ186、F-02 合計 30,227、用語集 339
- 証拠：`~/workspace/programming-practice-audit/work/focus-f93-evidence/`（`b93-` 接頭辞）
- 配置条件：`~/workspace/advanced-inventory/` は着手時・終了時とも不在（実物確認済み）。skip 1 はこの未配置に起因する既知の配置条件であり、fail 0 が不変条件。
- 保持サブセット：fix185 mutpin 21／fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13。
- 運用注記：A側の並行測定と重なり実行中の負荷が非常に高く（load average 一時 23 超、VM再起動1回を含む）、シャード内タイムアウト3ファイルと native-audit 初回のコンパイル制限超過が発生した。いずれも個別再走で切り分け済みであり、回帰ではない（各節に明記）。

## 1. 全スイート（両TZ、ファイル分割）

- UTC：986ファイル／16,390件／pass 16,389／**fail 0**／skip 1
- Asia/Tokyo：986ファイル／16,390件／pass 16,389／**fail 0**／skip 1
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみ（上記配置条件）。NA 行 0件、重複行 0件、最終集計で rc≠0 の行 0件。
- 基準との差分：F92-B 基準（981ファイル／16,323件）との差 +5ファイル／+67件は、修正バッチ185の新規テスト fix185（5ファイル：chart-ui／javascript-chart／python-matplotlib／python-mutpin／vba-chart、計67件）への全量帰属であり、本ラウンドでの新規差分は0件。
- 負荷起因の切り分け（回帰ではない）：シャード内実行では `tests/fix59-py-reflevels.test.js` が両TZとも、`tests/conv-r9-xpath.test.js` が Asia/Tokyo のみシャード内600秒タイムアウト（rc=124）となった。いずれも個別再走（timeout 1200秒）で両TZとも rc=0 で完走し（fix59 2/2 pass、conv-r9-xpath 21/21 pass）、確定集計は再走結果で置換した（fix59 は F87-B〜F92-B と同型、conv-r9-xpath は F92-B と同型）。その他のファイルレベルの制限抵触は発生しなかった。

## 2. native-audit

- all_passed: true（checks 356、C# native 59/59、Csharp_skipped 0、Python 実行 217、rc=0）。
- 経緯：初回は高負荷下で教材 C++ 例の g++ コンパイル（制限15秒）がタイムアウトし rc=1 となった。スイート完走後の再実行（`b93-native-audit-rerun.log`）で全合格。F89-B〜F92-B と同型のスケジューリング競合による制限超過であり、教材・製品側の不整合は検出されていない。

## 3. precache

- `[]`（クリーン、rc=0）。

## 4. 記録系テスト5ファイル（両TZ）

- 両TZ 35/35・fail 0（`b93-records-utc.log`／`b93-records-tokyo.log`、rc=0）。

## 5. 保持サブセット確認

- fix185 mutpin：両TZ 21/21・fail 0（`tests/fix185-python-mutpin.test.js`。バッチ185で追加された変異ピンの保持確認として本ラウンドから含有）
- fix181：両TZ 107/107・fail 0（5ファイル合算）
- fix177：両TZ 132/132・fail 0（3ファイル合算）
- fix174：両TZ 37/37・fail 0
- fix171：両TZ 178/178・fail 0（2ファイル合算）
- fix168：両TZ 69/69・fail 0
- fix165：両TZ 26/26・fail 0
- fix83-pyhash：両TZ 13/13・fail 0

## 6. レジスタ機械照合・ピン・F-02・用語集

- レジスタ：47,313件／1,668グループ不変（最大 RG-1668、RG-1669 出現 0件、次空き RG-1669。`b93-register-check.log`、rc=0）。
- ピン：PRG-5＝186、F67-1＝第79試行・バッチ186。いずれも記録系35/35の両TZ合格に含めて実測し、F67-1 は `tests/fix67-docs.test.js` の照合文（第79試行・バッチ186）を、PRG-5 は PROGRESS.md の最新 bullet（「現在の状態（修正バッチ186 時点）」）を直接確認した。
- F-02：総数 30,227（supported 11,890／unsupported 18,105／unverified 232、例あり 25,745／例なし 4,482）。基準と完全一致（F92-B の 30,224 との差 +3 はバッチ185の JavaScript グラフ描画リファレンス3件新設への帰属で、記録工程186で確定済み）。
- 用語集：合成カタログ 339件、基礎ピン（簡易モード）142件（全17種 base 合計 150件）。基準と完全一致。

## 7. インジェクション検知

- 0件（B担当範囲の全ツール出力・ファイル内容に該当文言なし、従順・停止事例もなし）。

製品コード・テスト・レジスタの変更なし。GitHub書き込み0件。`MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
