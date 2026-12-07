# EXP-E9：R のパッケージ追加（base＋stats＋utils の範囲外）報告書

- 実施日：2026-11-19
- 対象ツリー：`exp-e9-r-packages`（正本 df9ca59 の clone）
- 粒度：U-49（参照・解決は関数名＝ヘルプ索引エイリアス単位、生成・監査はヘルプトピック単位）
- 結果要約：同梱 13 パッケージから **674 項目**（トピック 430 件）を新規登録し、うち **26 関数を対応化**（全件、実 R 4.3.3 との差分照合で裏付け）。残り 648 件は理由分類付きで未対応。残り 12 パッケージ（4,945 エイリアス）は母数を実測した上で理由付きで後回し。

## 1. 環境（実 R）

- 実 R 4.3.3（E6 が `~/workspace/r433/` に .deb 展開で復旧したもの）を使用。
- recommended パッケージ 14 件（r-cran-mass / matrix / mgcv / nlme / survival / boot / class / cluster / foreign / kernsmooth / lattice / nnet / rpart / spatial の .deb を追加取得し `~/workspace/r433/rec/` へ展開）を `.libPaths` で有効化し、全件ロード可能であることを確認した。バージョン：MASS 7.3.60.0.1、Matrix 1.6.5、mgcv 1.9.1、nlme 3.1.164、survival 3.5.8、boot 1.3.30、class 7.3.22、cluster 2.1.6、foreign 0.8.86、KernSmooth 2.23.22、lattice 0.22.5、nnet 7.3.19、rpart 4.1.23、spatial 7.3.17。
- 標準パッケージ（compiler / datasets / grDevices / graphics / grid / methods / parallel / splines / stats4 / tcltk / tools）は r433 本体のライブラリに同梱。
- 注記：作業途中の VM 入替で `Rscript.sh` ラッパーが "Rscript execution error: No such file or directory" を返すようになったため、後半の照合は `$R_HOME/bin/exec/R --slave` の直接実行に切り替えた（R 本体・ライブラリ・照合結果に影響なし）。

## 2. 母数の列挙（実測）

母数は `tools::Rd_db` のヘルプ索引（エイリアス＝関数名単位、トピック＝Rd ファイル単位）で全パッケージ実測した。

### 2.1 実施した 13 パッケージ（登録分）

| パッケージ | トピック | エイリアス（登録） | 関数/データ/その他 | 対応化 |
|---|---|---|---|---|
| MASS | 154 | 247 | 156 / 87 / 4 | 13 |
| boot | 88 | 101 | 47 / 50 / 4 | 4 |
| cluster | 54 | 84 | 64 / 9 / 11 | 3 |
| rpart | 28 | 37 | 29 / 7 / 1 | 0 |
| spatial | 21 | 25 | 25 / 0 / 0 | 3 |
| foreign | 16 | 17 | 17 / 0 / 0 | 0 |
| class | 15 | 17 | 17 / 0 / 0 | 0 |
| splines | 14 | 22 | 20 / 0 / 2 | 0 |
| stats4 | 14 | 36 | 1 / 0 / 35 | 0 |
| parallel | 12 | 45 | 42 / 0 / 3 | 0 |
| KernSmooth | 7 | 7 | 7 / 0 / 0 | 3 |
| nnet | 6 | 27 | 27 / 0 / 0 | 0 |
| compiler | 1 | 9 | 9 / 0 / 0 | 0 |
| **計** | **430** | **674** | | **26** |

列挙時点では 677 エイリアス／432 トピック。既存の高度 part1〜10 と重複する MASS の 3 エイリアス（`plot.profile`、`pairs.profile`、`profile.glm`。stats 由来で登録済み）を除外して 674 件とした。簡易モードの参照との重複は無い。

### 2.2 後回しにした 12 パッケージ（母数実測済み・項目は作らない）

| パッケージ | トピック | エイリアス | 後回しの理由 |
|---|---|---|---|
| Matrix | 127 | 1,995 | S4 行列クラス基盤。値モデルに行列（dim 属性）が無い前提では大半が到達不能であり、行列モデル自体の要否裁定が先行課題 |
| nlme | 286 | 541 | 混合効果モデルの適合オブジェクト（クラス付きリスト）中心の大規模群 |
| methods | 84 | 483 | S4 クラス／メソッド定義の言語基盤そのもの（ホスト機能） |
| tcltk | 14 | 305 | Tcl/Tk GUI バインディング（ホスト依存） |
| grid | 101 | 269 | 描画専用（viewport・単位オブジェクトも値モデル外） |
| survival | 132 | 259 | 生存時間モデルの適合オブジェクト中心 |
| mgcv | 157 | 255 | GAM 適合オブジェクト中心＋行列基盤前提 |
| lattice | 66 | 247 | 描画専用 |
| grDevices | 73 | 192 | デバイス・色・フォント（グラフィックス／ホスト依存） |
| tools | 66 | 160 | パッケージ構築・Rd 処理等の開発管理ツール（ホスト依存） |
| graphics | 71 | 130 | 描画専用 |
| datasets | 87 | 109 | データセット自体であり、U-49 の関数名粒度の対象外 |
| **計** | **1,264** | **4,945** | |

### 2.3 列挙上の注意（実測で判明）

- class 7.3.22 のヘルプ索引に `knnreg` の Rd が無い（関数は存在するが索引外）。U-49 の母数は索引基準のため、本ブロックの母数には含めていない。
- MASS の内部トピック 1 件が enlist / fbeta / neg.bin / negexp.SSival / nclass.freq / frequency.polygon を同一トピックに束ねている。項目はエイリアス単位で個別に作り、`nclass.freq` のみ対応化した。

## 3. 対応化した 26 関数と検証

純粋計算で照合可能なものを優先し、原典（パッケージ同梱の R ソース／C ソース／Fortran ソース）から転写した。

| パッケージ | 関数 | 実装根拠 |
|---|---|---|
| MASS（13） | theta.ml / theta.md / theta.mm | MASS/R/negbin.R の反復を転写（digamma/trigamma は局所実装） |
| | bcv / ucv / width.SJ | MASS/src/MASS.c の VR_*_bin 転写＋Brent 法・R_zeroin2 転写 |
| | bandwidth.nrd / nclass.freq | MASS 独自の純 R 版を転写（stats 版とは別物である旨を項目に明記） |
| | psi.huber / psi.hampel / psi.bisquare | 純数値（deriv 経路含む） |
| | rational | .rat 連分数アルゴリズムを転写（属性 fracs は落とし、数値のみ返す） |
| | rnegbin | 引数検証・警告を忠実に再現し、値は未知値（乱数系の既存作法） |
| KernSmooth（3） | bkfe / dpih / dpik | bkfe.R＋linbin.f 転写、基数2 FFT で畳み込み（R の非正規化規約） |
| spatial（3） | expcov / gaucov / sphercov | 閉形式を転写（警告件数含む） |
| boot（4） | logit / inv.logit | 実体が qlogis / plogis であることを名前空間で確認し転写 |
| | corr / var.linear | boot ソースの加重相関・層別線形統計量を転写 |
| cluster（3） | lower.to.upper.tri.inds / upper.to.lower.tri.inds / meanabsdev | 純 R の転写 |

見送りの代表例：`fractions` は分数文字列を属性 `fracs` に保持する設計で、属性を持てない値モデルでは表示・演算を再現できないため未対応（FRACATTR）。`huber`/`hubers` はリスト戻り値、`ginv`/`kde2d`/`mvrnorm` 等は行列前提のため未対応。

### 3.1 差分照合（ブロック内監査）

- 照合プローブ **125 件**（26 関数の値・警告・エラー文言、境界ケース含む）を実 R とアプリエンジンで同一式実行し、**全件一致**（数値は相対 1e-9 以内。反復上限到達時の theta.ml のみ軌道の最終桁差で相対 1e-6 級）。
- theta.ml の trace メッセージ 9 件は文字列まで完全一致。
- 対応 26 件の項目例示は全てアプリエンジンで実行確認した（`width.SJ` の例示は、実 R でもエラーになる ste 既定のデータだったため dpi 法に差し替えた。実 R のエラー自体は忠実に再現している）。
- 全 674 件の例示は実 R 4.3.3 の `parse()` で検証済み（構文不良ゼロ）。
- 照合で発見し修正した不整合 4 件（いずれも誤対応化の芽）：
  1. **linbin の右端境界**：生成した格子点の末端から delta を逆算すると 1ulp ずれて右端の観測値が切り捨てられず、dpih/dpik（scalest="iqr"）が最大で相対 2.5% 乖離。linbin.f 原文どおり区間端 a, b を直接受ける形に修正。
  2. **theta.ml の SE 評価の副作用**：実 R は末尾で `sqrt(1/i)` を評価するため、limit=1 では `object 'i' not found` エラー、最終 info が負なら `NaNs produced` 警告が出る。属性は落とすが警告・エラーは観測可能なので再現した。
  3. **bcv/ucv/width.SJ の NA 入力**：エラー文言を実測の `NA/NaN/Inf in foreign function call (arg 4)` に修正。
  4. **bkfe の NaN**：全て同値の入力で 0/0 となるケースを NA 化していたのを、実 R どおり NaN をそのまま返すよう修正。
- 誤対応化ゼロの確認：監査テスト（adv-b4-audit-r §2）で、対応 26 件全てにハンドラ到達可能性、未対応 648 件全てのハンドラ非到達を機械確認。新規テストでは未対応名の名前付き停止（`このR関数は説明に対応していません：<name>`）をサンプル 6 件で確認。

## 4. 残置の理由分類（未対応 648 件）

| 分類 | 件数 | 内容 |
|---|---|---|
| FIT | 200 | 適合済みモデルオブジェクト（クラス付きリスト）を生成・前提とする |
| DATA | 154 | データセット（値モデルに登録対象の実体が無い） |
| LIST | 64 | リスト戻り値（うち 15 件は boot 結果オブジェクト前提） |
| MATRIX | 45 | 行列を返すか行列入力を前提とする |
| HOST | 37 | クラスタ計算・並列ホスト機能（parallel） |
| GRAPH | 33 | 描画専用 |
| S4DOC | 33 | S4 メソッド／クラスのドキュメント名（呼び出し可能な関数名でない） |
| DOC | 25 | ドキュメント見出し・概念説明 |
| IO | 19 | ファイル読み書き（foreign の read.*/write.* 等） |
| FRACATTR | 11 | fractions クラスの属性依存（§3 参照） |
| BYTECODE | 9 | バイトコードコンパイラ（compiler） |
| FORMULA | 5 | フォーミュラ／モデル式前提 |
| FACTOR | 4 | 因子（factor）前提 |
| RANDOM | 4 | 乱数・ランダムタイブレーク前提（which.is.max 等） |
| RNGSTATE | 4 | RNG ストリーム状態（.Random.seed 系） |
| FUNCARG | 1 | 関数引数を前提とする（empinf） |
| **計** | **648** | |

## 5. ファイル構成と precache への影響

新規ファイル 3 件＋集約 4 件の改訂（統合時に **precache 再生成が必要**）：

- 新規：`js/types/r/reference-advanced-part11.js`（674 項目）、`js/types/r/names-advanced-part11.js`（関数名 462 件）、`js/types/r/functions-advanced-e9.js`（26 ハンドラ）
- 改訂：`js/types/r/reference-advanced.js`、`js/types/r/names-advanced.js`、`js/types/r/functions-advanced.js`、`js/types/r/reference-advanced-names.js`（part11 分を集約順に追加。名前リストは項目名と deepEqual 同期を維持）
- テスト：`tests/adv-e9-r-packages.test.js`（新規 13 件）、`tests/adv-b4-audit-r.test.js`（ALL に part11 を拡張しピンを 2,675 項目／対応 422／未対応 2,253、関数名 2,221 件へ更新）
- 簡易モードの参照・実装には一切手を入れていない（part11 は高度モード専用）。

## 6. ゲート結果

自ツリーで `npm test`（= `node --test tests/*.test.js`）を両タイムゾーンで実行：

| 環境 | 総数 | pass | fail | skip |
|---|---|---|---|---|
| UTC | 7,705 | 7,702 | 2 | 1 |
| Asia/Tokyo | 7,705 | 7,700〜7,702 | 2（＋負荷フレーク2〜3） | 1 |

- 両 TZ とも構造的な fail は 2 件のみで、いずれも `tests/muse-precache-closure.test.js`（新規ファイル `js/types/r/functions-advanced-e9.js` と `js/types/r/names-advanced-part11.js` が precache 未収載。§5 のとおり再生成は統合時。E6 の前例どおりの切り分け）。
- JST のフル実行では path-cap 系の壁時計依存テストが実行ごとに顔ぶれを変えて落ちた（1 回目：powershell の path explosion、2 回目：cmd の path cap と engine の default maximum、いずれも所要約 10 秒で打ち切られる形）。UTC フルでは全て通過し、JST でも単独再実行では全て通過した（powershell.test.js 104/104、cmd.test.js＋engine.test.js 84/84）。VM の CPU スロットリング下での負荷フレークであり、本ブロックの変更（R のファイルのみ）とは無関係と裁定した。
- skip 1 件は従来分（adv-b4-r-data2 の物理照合、RG-684）。
- 基準（df9ca59）の 7,692 件から +13 件（本ブロックの新規テスト）。

## 7. 統合時の申し送り

- precache を再生成し、上記 2 ファイル（および遅延集合側の part11）を収載すること。
- 台帳への登録は RG-693 として親側で実施（本ブロックでは台帳・状態ファイル・precache に手を入れていない）。
- 統合後の高度モード全体：項目 2,675 件（対応 422／未対応 2,253／未検証 0）、関数名 2,221 件。
