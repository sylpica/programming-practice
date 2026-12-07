# EXP2-X5 報告書：R 拡張（行列値モデル＋未項目化12パッケージの項目化）

拡張フェーズ2・ブロック X5 の成果報告。作業ツリーは正本（HEAD ed2b80c）の複写
`work/exp2-x5/` のみ。共有ファイル（台帳・PROGRESS.md・DEVELOPMENT.md・
precache・状態ファイル）には触れていない。GitHub 書き込みなし。

## 1. F-02 件数（独立導出）

基礎定義（`definition.reference`、44件）＋高度差分（`referenceAdvanced`）＋
overrides（0件）を名前で合成し status を数える独立スクリプトで開始時・
終了時とも実測した。

| | 開始時 | 終了時 |
|---|---|---|
| R 全項目 | 2,719 | 7,622 |
| 対応 | 467（基礎44＋高度423） | 540（基礎44＋高度496） |
| 未対応 | 2,252 | 7,082 |
| 未検証 | 0 | 0 |

増分：項目 +4,903（12パッケージ項目化）、対応 +73（既存項目の対応化47＋
新規項目の対応26）。

## 2. 行列値モデル（裁定どおり「ベクトル＋dim 属性」）

実 R のモデルそのままに、行列を「列優先の平坦ベクトル＋ `dim`／`dimnames`
属性」で表現した（`js/types/r/index.js` の `isMat`／`matOf`／`matDimnames`、
表示は `matrix(c(...), nrow=, ncol=)` 形式＋dimnames 併記）。

実装範囲：

- 構築：`matrix`／`array`（2次元のみ）／`as.matrix`／`as.array`／`t`／
`diag`（抽出・構築）／`provideDimnames`。dimnames 引数の `list(...)` は
エンジン全体の list サポートではなく、`matrix`／`array`／
`provideDimnames`／`arrayInd` の当該引数だけを要素評価して内部表現へ
畳む限定経路（他の位置の `list(...)` は従来どおり停止）。
- 添字：2次元添字の読み（数値・論理・文字・欠落・NA、drop 意味論、
範囲外は "subscript out of bounds"）と書き（列優先位置への変換＋
既存の強制・再利用機構を再用）。単一添字は dim を落とす実 R の意味論。
- 演算：要素演算の行列伝播（適合性検査 "non-conformable arrays"、
dimnames は左辺優先）、`%*%`／`%o%`／`%x%`（共有コア
`js/core/script.js` への追加はトークナイザと優先順位表のみで、
R の `%any%` と同段14。差分はこの2点のみであることを git diff で確認）。
- 線形代数：`solve`（LU 部分ピボット）、`det`、`chol`、`chol2inv`、
`backsolve`／`forwardsolve`、`crossprod`／`tcrossprod`、`outer`、
`kronecker`、`norm`（2ノルム除く）、`aperm`（転置のみ）等、
項目ごとに実 R 照合で忠実に実装できるものだけ。
- 既存ハンドラの行列対応：`cbind`／`rbind`（行列混在）、`apply`、
`sweep`、`.colSums` 系（colSums 等）、`scale`、`rowsum`、
`prop.table`／`proportions`、`mahalanobis`、`drop`、`unname`、
`nrow`／`ncol`／`NROW`／`NCOL`、`dim`、`rownames`／`colnames`、
`class`／`is.matrix`／`is.array`／`is.vector` ほか。

検証：実 R 4.3.3 との差分バッテリ 4 本（209＋50＋64＋13 件）。
一致しなかった件は全て裁定済みで、内訳は §5 の残置（値モデルの範囲外・
パーサ制約・表示慣行）に帰着する。行列表示が `matrix(c(...))` 形式に
なる点は各項目の caution に明記した。

## 3. 既存項目の対応化 47 件（根拠＝差分バッテリで実 R と一致）

- part1（20）：array, as.array, aperm, backsolve, forwardsolve, chol,
chol2inv, col, crossprod, tcrossprod, det, diag, provideDimnames,
isSymmetric, data.matrix, array2DF, kronecker, %x%, lower.tri, upper.tri
- part2（15）：%*%, as.matrix, matrix, max.col, norm, outer, %o%, row,
solve, t, margin.table, marginSums, mat.or.vec, slice.index, arrayInd
- B4S（11）：addmargins, cov2cor, contr.treatment, contr.sum,
contr.helmert, contr.SAS, acf2AR, embed, toeplitz, toeplitz2, adist
- E9 part11（1）：class.ind

`rowsum`／`prop.table`／`proportions` はベクトル経路が既存テストで
固定済みの表示（名前付きベクトル）であり、行列経路のみ追加した
（実 R では行列を返す点は caution に明記）。`scale` の caution は
既存テストが固定しているため変更していない。

## 4. 12パッケージの項目化 4,903 件（一次資料＝実 R 4.3.3 の Rd_db）

E9 で後回しにした12パッケージは全てローカルにインストール済みのため、
一次資料は各パッケージのヘルプ索引（`tools::Rd_db`）と名前空間輸出を
実 R から採取した（CRAN フォールバックは不要だった）。

- 採取：1,264 トピック／4,947 エイリアス。E9 台帳の 4,945 との差は
Matrix +1・nlme +1（採取側が2件多い。E9 側の数え落としと裁定）。
- 項目化：4,947 − 既存項目化済み34 − パッケージ間重複10 ＝ **4,903 件**
（part12 Matrix 1,971／part13 nlme+survival 798／part14
mgcv+lattice+grid 767／part15 methods+tcltk 782／part16
grDevices+tools+graphics+datasets 585）。名前一覧は 2,412 件追加。
- 形式は E9 の方法に倣い、名前単位で項目化。ドキュメント見出し
（-class／-methods／カンマ含み）は S4DOC 形式、データセットは
DATA 形式、example は実 R で構文解析できる形に整えた
（4,903件全件を実 R で parse 検証し、失敗0件まで切り詰めた）。
- 新規対応 26 件（実 R 照合済み）：Matrix の nnzero、grDevices の色関数群
（rgb, col2rgb, rgb2hsv, hsv, gray, grey, hcl, rainbow, heat.colors,
terrain.colors, topo.colors, cm.colors, adjustcolor, colors, colours,
palette.colors, palette.pals, hcl.colors, hcl.pals, extendrange,
nclass.Sturges, nclass.scott, nclass.FD）、tools の file_ext,
file_path_sans_ext。色関数は実 R の生成式（hsv の fmod 正規化、
heat／terrain／topo／cm の区間式、hcl のガマット内変換とクリッピング）
を実測で同定して移植し、全件アプリ実走で値一致を確認した。

## 5. E9 残置 648 件の再棚卸しと理由具体化

- 行列モデルで開いたもの：MATRIX 分類のうち忠実に実装できるものを
§3 の47件として対応化（E9 分は class.ind の1件。他は基礎・stats 側）。
- 理由が陳腐化していた75件（qr 系13、splines 基底系11、boot 系6、
lvq 系8、silhouette 系5、MASS／KernSmooth／spatial／cluster の
個別件、ftable 系3、`.col`／`.row`、cbind.data.frame／
rbind.data.frame 等）を、実際のブロッカー（属性つきオブジェクト／
QR・SVD 前提／dist クラス／boot オブジェクト／ドット名の構文制約
など）へ具体化した。
- 残りは FIT／DATA／LIST／HOST／GRAPH／FORMULA 等、行列モデルでは
開かない前提のもので、E9 時点の理由が現在も正確なため維持した。
- あわせて新規パート12〜16の未対応 4,877 件全件に理由マーカー
（）を統一した（従来パートとの契約に合わせた）。

主な残置と具体化した理由：

- `qr`／`svd`／`La.svd`／`determinant`：分解結果のリストを返すため。
- `eigen`：固有値が複素数になり得て値モデルで再現できないため。
- `dimnames`（取得）：次元名のリストを返すため（行名・列名は
rownames／colnames で取得可能と明記）。設定側（`dimnames<-` 等の
置換関数）はエンジン全体の制約として未対応。
- `kappa`／`rcond`：LAPACK の条件数推定（dtrcon、実装依存の近似値）
に依存し実 R の値との一致を保証できないため。
- 1次元・3次元以上の配列：値モデルは2次元まで（`array` は正直に失敗）。
- 角括弧内の `drop = FALSE`：アプリのパーサが解釈できないため
（`drop()` 関数で代替できる旨を項目に明記）。
- `.row`／`.col` 等ドット始まりの名前：トークナイザが解釈できないため。
- `typeof` の integer／double 区別：アプリ全体の数値モデルの範囲外
（X5 の欠陥ではない）。
- Matrix パッケージの疎行列 S4 クラス群：密な数値行列で正直に
再現できる基礎（nnzero）のみ対応し、残りは S4 クラス前提の理由を
具体化して未対応。

虚偽の対応化は行っていない（ホスト必須・コンパイル時・型そのものが
前提の項目は残置のまま理由を具体化）。

## 6. 収束ラウンド1是正との整合

CONV-R1-R の是正（%%／%/%、jitter、&&／||、Constants、example 17件）
とは矛盾しない。`conv-r1-r.test.js` と `lane-seam-conv-fix.test.js`
は無変更で合格。新規項目の example は自己完結で実走可能な形にし、
対応項目の example は全件アプリ実走を検証した（既存の
`toeplitz2(x, nrow, ncol)` のような未定義変数を含む example は
自己完結な形へ是正）。

## 7. ゲート結果

- 新規テスト `tests/adv-e10-r-matrix.test.js`：11/11 合格（UTC・JST）。
- 影響する既存テスト：全て合格。前提更新（件数ピン・停止対象の
除外・カタログ追記）は E6／CONV-R1 の前例どおりコメント付きで
実施し、表明の弱体化はしていない（対象：adv-b4-audit-r,
adv-b4-r-data2, adv-b4-r-eng3, adv-b4s-sdesc, adv-b4s-smisc,
adv-b4s-smodel, adv-b4s-sts, adv-b4s-udata, adv-e9-r-packages,
lane-a4-r-stats）。
- 全スイート（UTC）：7,871 件中 7,868 合格。失敗2件は precache 閉包
（新規ファイル functions-advanced-e10.js／r-color-data.js が
precache 収載集合に無い）で、ブロック側では再生成しない取り決め
どおり統合時に統合者が再生成する前提の既知分。
- 影響範囲の JST 再実行：179/179 合格。
- タイミング系の失敗は今回発生しなかったため土台対照は不要だった。

## 8. 変更ファイル

- 実装：`js/types/r/index.js`、`js/types/r/functions-advanced-e10.js`（新規）、
`js/types/r/r-color-data.js`（新規）、`js/types/r/functions-advanced.js`、
`js/types/r/functions-advanced-data.js`、
`js/types/r/functions-advanced-mopup.js`、
`js/types/r/functions-advanced-statsmisc.js`、`js/core/script.js`
- 項目：`js/types/r/reference-advanced-part1〜16.js`（12〜16は新規）、
`js/types/r/reference-advanced.js`、`js/types/r/names-advanced.js`、
`js/types/r/names-advanced-part12〜16.js`（新規）、
`js/types/r/reference-advanced-names.js`
- テスト：`tests/adv-e10-r-matrix.test.js`（新規）＋前提更新10ファイル
