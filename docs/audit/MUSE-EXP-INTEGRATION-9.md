# 拡張統合バッチ9 統合報告（MUSE-EXP-INTEGRATION-9）

- 実施日： 2026-11-19（JST）
- 土台： 修正バッチ30 統合ツリー（7269834、台帳 RG-693 まで）
- 対象： 拡張フェーズ第8ブロック E9（R パッケージ追加）の成果コミット 1a8ea83（ブロック側コピー `work/exp-e9-r-packages/`、土台 df9ca59 の直接の子、10ファイル）を正本ツリーへ統合する。E9 の報告書は `docs/audit/EXP-E9-R-PACKAGES.md`。
- 結論： cherry-pick はコンフリクトなく完了し（正本側の取り込みコミット 6e45690、10ファイル。対象オブジェクトが正本側に無かったため E9 作業ツリーから fetch（detached HEAD のため `HEAD` 指定）して取り込んだ。E9 の土台 df9ca59 と正本 7269834 は1統合分ずれているが、E9 の変更ファイルは R 種別のデータ・実装・テストと E9 報告書に閉じており、E8 の変更範囲と重ならない）、台帳へ RG-694（683件）を新設した。アサーションの削除・弱体化は行っていない（E9 側のピン更新は §2 のとおり統合側で diff を照合し、正当な追随と裁定した）。
- 台帳： RG-694 を新設。本バッチ後の累計は 8,807 件／694 グループ（RG-01〜RG-694）。なお E9 報告書 §7 は台帳登録を「RG-693として」としているが、RG-693 は E8 統合（修正バッチ30）で使用済みのため、本統合では RG-694 として登録した（E9 報告書側の番号は履歴として変更しない）。

## 1. 変更ファイル

E9 取り込み分（cherry-pick、10ファイル）：

| ファイル | 変更 |
|---|---|
| docs/audit/EXP-E9-R-PACKAGES.md | E9 報告書（新規） |
| js/types/r/reference-advanced-part11.js | 新規。同梱13パッケージのヘルプ索引エイリアス 674項目 |
| js/types/r/names-advanced-part11.js | 新規。関数名 462件 |
| js/types/r/functions-advanced-e9.js | 新規。対応化26関数のハンドラ |
| js/types/r/reference-advanced.js／names-advanced.js／functions-advanced.js／reference-advanced-names.js | 集約の追随（part11 分を追加。名前リストは項目名と deepEqual 同期を維持） |
| tests/adv-e9-r-packages.test.js | 新規13件。登録674件・対応26件の検証、未対応名の名前付き停止のサンプル確認 |
| tests/adv-b4-audit-r.test.js | ピン更新（§2 で照合済み） |

統合側の追加変更：

| ファイル | 変更 |
|---|---|
| docs/audit/muse/consolidated-residual-register.md | RG-694 を新設し累計を 8,807件／694グループへ更新 |
| PROGRESS.md | 「現在の状態（修正バッチ31 時点）」bullet を追加し、最終更新ヘッダを「修正バッチ31までを反映」へ更新 |
| docs/DEVELOPMENT.md | 冒頭の適用済み RG 範囲を RG-694 へ更新し、修正バッチ31の段落を追加 |
| precache.js | `node scripts/precache.mjs` で再生成し `--check` 合格を確認（新規ファイル functions-advanced-e9.js／names-advanced-part11.js を収載） |
| docs/audit/MUSE-EXP-INTEGRATION-9.md | 本報告書（新規） |

## 2. 統合内容（E9 の処置）

対象は R の現行範囲（base＋stats＋utils）外のパッケージである。U-49 の粒度（参照・解決は関数名＝ヘルプ索引エイリアス単位、生成・監査はヘルプトピック単位）に従う。

- **母数の列挙**：標準11＋recommended 14 の全25パッケージを、実 R 4.3.3（E6 が `~/workspace/r433/` に復旧したもの。recommended 14件の .deb を追加展開し `.libPaths` で有効化、全件ロード可能を確認）の `tools::Rd_db` ヘルプ索引で実測した。実施13パッケージ（MASS／boot／cluster／rpart／spatial／foreign／class／splines／stats4／parallel／KernSmooth／nnet／compiler）の列挙は 677エイリアス／432トピックで、既存の高度 part1〜10 と重複する MASS の3エイリアス（`plot.profile`、`pairs.profile`、`profile.glm`。stats 由来で登録済み）を除外し、674項目（トピック430件）を新規登録した。簡易モードの参照との重複は無い。列挙上の注意：class 7.3.22 のヘルプ索引に `knnreg` の Rd が無い（関数は存在するが索引外）ため、U-49 の母数（索引基準）には含めていない。
- **対応化26関数**：MASS 13件（theta.ml／theta.md／theta.mm、bcv／ucv／width.SJ、bandwidth.nrd／nclass.freq、psi.huber／psi.hampel／psi.bisquare、rational、rnegbin）、KernSmooth 3件（bkfe／dpih／dpik）、spatial 3件（expcov／gaucov／sphercov）、boot 4件（logit／inv.logit／corr／var.linear）、cluster 3件（lower.to.upper.tri.inds／upper.to.lower.tri.inds／meanabsdev）。いずれもパッケージ同梱の原典（R ソース／C ソース／Fortran ソース）から転写した。`fractions` は属性 fracs 依存のため未対応とし、数値を返す `rational` のみ対応化した。`rnegbin` は引数検証・警告を再現し、値は乱数系の既存作法どおり未知値である。
- **照合**：照合プローブ125件（26関数の値・警告・エラー文言、境界ケース含む）を実 R 4.3.3 とアプリエンジンで同一式実行し全件一致した（数値は相対1e-9以内。反復上限到達時の theta.ml のみ軌道の最終桁差で相対1e-6級）。theta.ml の trace メッセージ9件は文字列まで完全一致。全674件の例示は実 R の `parse()` で検証済み（構文不良ゼロ）、対応26件の例示はエンジン実行も確認した。誤対応化ゼロは、監査テスト（adv-b4-audit-r §2）で対応26件全てのハンドラ到達可能性と未対応648件全てのハンドラ非到達を機械確認し、新規テストで未対応名の名前付き停止をサンプル6件で確認して裏付けた。照合で発見・修正した不整合は4件（linbin の右端境界（1ulp 差で dpih／dpik が最大2.5%乖離 → linbin.f 原文どおり区間端を直接受ける形に）、theta.ml の SE 評価の副作用（limit=1 で `object 'i' not found`、負の info で `NaNs produced` 警告を再現）、bcv／ucv／width.SJ の NA 時エラー文言を実測の `.C` 文言に、bkfe の NaN を NA 化せず素通しに）。環境注記：作業途中の VM 入替で `Rscript.sh` ラッパーが不調となり、後半の照合は `$R_HOME/bin/exec/R --slave` の直接実行に切り替えた（R 本体・結果に影響なし。E9 報告書 §1）。
- **残置648件**：理由分類つきで未対応（FIT 200／DATA 154／LIST 64／MATRIX 45／HOST 37／GRAPH 33／S4DOC 33／DOC 25／IO 19／FRACATTR 11／BYTECODE 9／FORMULA 5／FACTOR 4／RANDOM 4／RNGSTATE 4／FUNCARG 1）。
- **後回し12パッケージ**：Matrix（1,995。S4 行列クラス基盤で、値モデルに行列が無い前提では大半が到達不能。行列モデル自体の要否裁定が先行課題）、nlme（541）、survival（259）、mgcv（255）（いずれも適合オブジェクト中心）、methods（483。S4 言語基盤そのもの）、tcltk（305）、grid（269）、lattice（247）、grDevices（192）、graphics（130）（ホスト・描画）、tools（160。開発管理）、datasets（109。U-49 の関数名粒度の対象外）。計1,264トピック／4,945エイリアスを実測した上で理由付きで後回しとし、項目自体は作っていない。
- **E9 側のテストピン更新の照合**：tests/adv-b4-audit-r.test.js の diff を統合側で照合した。変更は、ALL への part11 拡張に伴う partition ピンの新設（E9 分 674項目／対応26／未対応648／未検証0）と合計ピンの追随（全体 2,001→2,675項目／対応 396→422／未対応 1,605→2,253）、関数名ピンの追随（namesP11＝462件を追加し全体 1,759→2,221件、重複なしの検証は維持）のみであり、既存アサーションの削除・弱体化は無い。正当な追随と裁定した。

## 3. F-02 合成突合せ

アプリ自身の合成経路（`js/types/registry.js` の全17種別定義へ `loadAdvanced` → `mergeCatalog` → `countByStatus` を適用）で統合ツリーを実測した。

- 合成リファレンス総数： **25,266件**（バッチ30時点の 24,592 から +674。新規項目の追加による増加であり想定値と一致）。内訳は対応 9,890（+26）／未対応 14,073（+648）／未検証 1,303（不変）で、いずれも想定値と一致する。
- R（全体 2,719件＝基礎 44＋高度差分 2,675）：対応 466／未対応 2,253／未検証 0。高度差分（2,675件）は対応 422／未対応 2,253／未検証 0 で、E9 報告書の合成値と一致する。
- 合成 problems は全種別で0、failed のある種別は無し（異常0）。

## 4. ゲート

記録編集（台帳・PROGRESS・DEVELOPMENT・precache）の完了後に実施した。

- `npm test`（CI と同一コマンド）：総数 **7,710件**（修正バッチ30の 7,697件＋E9 由来の新規13件（tests/adv-e9-r-packages.test.js）と一致）。生の結果は TZ=UTC **pass 7,707・fail 2・skip 1**、TZ=Asia/Tokyo **pass 7,708・fail 1・skip 1**。fail はいずれも path-cap 系の壁時計依存テストのみ（UTC：cmd の「cmd path cap is explicit and never exceeds the common 2000 paths」（10.0秒上限到達）と powershell の「powershell path explosion emits a notice at the shared 2000 path cap」（10.1秒上限到達）。JST：cmd の同一テスト（10.0秒上限到達））。該当テストファイルと cmd／powershell のエンジンには土台（7269834）から差分が無いことを確認し、単独再実行の対照（UTC：cmd 41/41・powershell 104/104、JST：cmd 41/41・powershell 104/104。いずれも全通過）により、共有 CPU（1.5 CPU、実行時の load average は12超）スロットリング下のタイミング揺れ（既知のフレーク型）と裁定した。裁定後の実質は両環境とも fail 0 である。スキップ1件は修正バッチ21で明示された adv-b4-r-data2 の物理照合スキップであり、E9・本統合とは無関係である。
- ブロック側ゲートの経緯（台帳 RG-694 にも記録）：ブロック側の自ツリー全スイートは UTC／JST とも 7,705件で、構造的な fail は `tests/muse-precache-closure.test.js` の2件（新規ファイル2本が precache 未収載なことのみが原因）のみであった。統合ツリーでの precache 再生成により解消したことを上記ゲートで確認した（precache 関連テストは両環境とも通過）。
- native-audit： **all_passed**（356 checks、C# ネイティブ実行 59/59・スキップ0。dotnet（`~/dotnet`、8.0.428）を PATH に通した完全形で、stdin を閉じて実行）。
- precache `--check`： 合格（再生成後。新規ファイル functions-advanced-e9.js／names-advanced-part11.js を収載）。

## 5. 残存事項（未確認・現状維持）

- 後回し12パッケージ（4,945エイリアス）は項目自体を作っていない。特に Matrix（1,995件）は、値モデルへ行列（dim 属性）を導入するかどうかの裁定が先行課題であり、裁定なしに項目化しない。
- 残置648件は理由分類つきの未対応であり、いずれも名指し停止または項目文面での開示である（黙った誤値はない）。
- 実 R 4.3.3 の復旧物（`~/workspace/r433/`）は VM 側資産であり、VM 入替で再消失しうる（E6 統合の残存事項と同件）。
- 実ブラウザ確認は本統合では実施していない（E9 は R 種別のデータ・実装の追加であり、表示側の変更はない）。統合ツリーでの実ブラウザ確認は収束フェーズのブラウザレーンで扱う。
- 本統合は拡張フェーズの途中経過であり、収束判定ではない。収束判定は拡張完了後の統合ビルドで全角度カタログのラウンドにより行う。
