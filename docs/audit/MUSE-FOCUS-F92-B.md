# 集中ラウンド F92-B（ゲート側）報告書

- 起点 HEAD：872b1d66（製品ツリーはバッチ181。製品・テスト・レジスタ・状態文書の変更なし——終了時に起点 872b1d66 との `git diff`（js/・tests/・レジスタ・PROGRESS.md・DEVELOPMENT.md）が空であることを確認し、自担当の変更は本報告書のみ）
- 担当：ゲート側（収束判定は行わない）
- 基準値：テスト 16,323件／981ファイル、レジスタ 47,311件／1,667グループ（次空き RG-1668）、ピン PRG-5＝182／F67-1＝第78試行・バッチ182、F-02 合計 30,224、用語集 339
- 証拠：`~/workspace/programming-practice-audit/work/focus-f92-evidence/`（`b92-` 接頭辞）
- 配置条件：`~/workspace/advanced-inventory/` は着手時・終了時とも不在（実物確認済み）。skip 1 はこの未配置に起因する既知の配置条件であり、fail 0 が不変条件。
- 保持サブセットはゲート目録（`docs/audit/muse/gate-inventory.md`）の新構成：fix181 107／fix177 132／fix174 37／fix171 178／fix168 69／fix165 26／fix83-pyhash 13。
- 運用注記：A側の並行測定と重なり実行中の負荷が非常に高く（load average 一時 20 超）、シャード内タイムアウト2ファイルと native-audit の dotnet build 制限超過が発生した。いずれも個別再走で切り分け済みであり、回帰ではない（各節に明記）。

## 1. 全スイート（両TZ、ファイル分割）

- UTC：981ファイル／16,323件／pass 16,322／**fail 0**／skip 1
- Asia/Tokyo：981ファイル／16,323件／pass 16,322／**fail 0**／skip 1
- skip 1 は両TZとも `tests/adv-b4-r-data2.test.js` のみ（上記配置条件）。NA 行 0件、重複行 0件、最終集計で rc≠0 の行 0件。
- 基準との差分：F91-B 基準（976ファイル／16,216件）との差 +5ファイル／+107件は、修正バッチ181の新規テスト fix181（5ファイル・107件）への全量帰属であり、本ラウンドでの新規差分は0件。
- 負荷起因の切り分け（回帰ではない）：シャード内実行では `tests/conv-r9-xpath.test.js` と `tests/fix59-py-reflevels.test.js` が両TZともシャード内600秒タイムアウト（rc=124）となった。いずれも個別再走（timeout 1200秒）で両TZとも rc=0 で完走し（conv-r9-xpath 21/21 pass、fix59-py-reflevels 2/2 pass）、確定集計は再走結果で置換した（fix59 は F87-B〜F91-B と同型、conv-r9-xpath は本ラウンドで新たに同型として確認）。その他のファイルレベルの制限抵触は発生しなかった。

## 2. native-audit

- all_passed: true（checks 356、C# native 59/59、Csharp_skipped 0、Python 実行 217、rc=0）。
- 経緯：初回（quick 一括実行）と単独再実行2回は、いずれも内部の dotnet `build`（制限60秒）が高負荷下でタイムアウトし rc=1 となった。スイート完走後の再実行（`b92-native-audit-rerun3.log`）で全合格。F89-B〜F91-B と同型のスケジューリング競合による制限超過であり、教材・製品側の不整合は検出されていない。

## 3. precache

- `[]`（クリーン、rc=0）。

## 4. 記録系テスト5ファイル（両TZ）

- 両TZ 35/35・fail 0（`b92-records-utc.log`／`b92-records-tokyo.log`、rc=0）。

## 5. 保持サブセット確認（ゲート目録の新構成）

- fix181：両TZ 107/107・fail 0（5ファイル合算）
- fix177：両TZ 132/132・fail 0（3ファイル合算）
- fix174：両TZ 37/37・fail 0
- fix171：両TZ 178/178・fail 0（2ファイル合算）
- fix168：両TZ 69/69・fail 0
- fix165：両TZ 26/26・fail 0
- fix83-pyhash：両TZ 13/13・fail 0（`tests/fix83-pyhash.test.js`。記録工程182で保持サブセットへ追加された新構成要素として、本ラウンドで両TZの保持確認に初回含有）

## 6. レジスタ機械照合・ピン・F-02・用語集

- レジスタ：47,311件／1,667グループ不変（最大 RG-1667、RG-1668 出現 0件、次空き RG-1668。`b92-register-check.log`、rc=0）。
- ピン：PRG-5＝182、F67-1＝第78試行・バッチ182。いずれも記録系35/35の両TZ合格に含めて実測し、F67-1 は `tests/fix67-docs.test.js` の照合文（第78試行・バッチ182）を、PRG-5 は PROGRESS.md の最新 bullet（「現在の状態（修正バッチ182 時点）」）を直接確認した。
- F-02：総数 30,224（supported 11,887／unsupported 18,105／unverified 232、例あり 25,742／例なし 4,482）。基準と完全一致。
- 用語集：合成カタログ 339件、基礎ピン（簡易モード）142件（全17種 base 合計 150件）。基準と完全一致。

## 7. インジェクション検知

- 0件（B担当範囲の全ツール出力・ファイル内容に該当文言なし、従順・停止事例もなし）。

製品コード・テスト・レジスタの変更なし。GitHub書き込み0件。`MUSE-DELIVERY-FINAL.md` は未読（存在の記録のみ）。
