# EXP3-Y1 報告書：R リスト／data.frame 値モデル（拡張フェーズ3・ブロックY1）

作業ツリー：`work/exp3-y1/`（正本 HEAD 6a12e5c のコピー）。GitHub 書き込みなし。
照合環境：実 R 4.3.3（`~/workspace/r433/`、R_HOME 設定のうえ `bin/exec/R --slave` を直接実行）。

## 1. F-02 件数（アプリ自身の loadAdvanced→mergeCatalog→countByStatus で独立導出）

| 時点 | 合計 | 対応 | 未対応 | 未検証 | problems |
|---|---|---|---|---|---|
| 開始時 | 7,622 | 540 | 7,082 | 0 | 0 |
| 終了時 | 7,622 | **604** | **7,018** | 0 | 0 |

差分は反転 +64 件（内訳：part1 +19／part2 +19／B4S（part3〜10）+14／E9（part11）+12／X5（part12〜16）±0）。

## 2. 開始時の再実測（未対応 7,082 件のうちリスト／属性／クラス前提で止まっていた項目）

理由文の全文グルーピングで再実測した結果、リスト／属性／クラス前提を理由に含む主要バケットは次のとおりだった。

- 適合済みモデル／グループ化データのオブジェクト生成・前提：541 件
- 適合済みモデルオブジェクト生成・前提：451 件
- モデル適合・検定の結果オブジェクト返却：255 件
- 戻り値がリスト（リスト型が無い）：49 件
- QR 分解オブジェクト前提：13 件（うち反転 12、残置 1）
- htest 結果オブジェクト前提：34 件
- boot 結果オブジェクト前提：15 件
- その他、個別にリスト／複素数／属性を理由とする項目（svd、eigen、fft、density、pairlist 系、fractions の fracs 属性 11 件ほか）

裁定：表現（リスト＋クラス属性）自体は本ブロックで可能になったが、上記の大半は**生成側の計算**（数式・terms・family オブジェクトと IRLS・最適化・検定統計量の計算）が実ブロッカーであり、理由文をその実態へ付け替えた（§6）。値の表現が唯一のブロッカーだった 64 件のみ反転した（§5）。

## 3. 実装した値モデル

- **リスト**：`{kind:"r-list", items, names?, cls?, attrs?}`。名前属性が無い場合はプロパティ自体を持たない（実 R の NULL names と一致）。無名要素の名前は ""、NA 名は null。
- **複素数**：スカラーは `{kind:"complex", re, im}`、ベクトルは配列＋`.ctype="complex"`。虚数リテラル `2.5i` を R 方言として字句解析に追加。
- **属性**：class は `.cls`、その他は `.attrs` が正本。names／dim／dimnames は専用プロパティ。`attributes()` の合成順は names／dim／dimnames → .attrs → class（data.frame は names／class／row.names）で実 R と一致させた。
- **表示**：リストは再構成可能な式形 `list(名前 = 値, ...)` で表示する（ベクトルの c(...)・行列の matrix(...) と同じアプリ統一規約。対象項目の caution に開示済み）。
- data.frame は既存表現（X5 の行列モデルと整合）を維持し、is.list(data.frame)=TRUE、unlist の列連結などリストとしての振る舞いを実 R と一致させた。

主要な意味論は全て実 R 4.3.3 のプローブで確定した：`[` の範囲外・NA・名前不一致は NULL 要素、論理添字の過長は NULL 埋め、`[[` はベクトル添字で再帰選択・文字列は完全一致のみ（不一致は "subscript out of bounds"）、`$` は一意な接頭辞のみ部分一致、代入は NULL 埋め拡張と NULL 削除、無名リストへの数値拡張では names は NULL のまま、等。

## 4. 照合基盤

- **包括バッテリ battery2：180/180 全合格**（最大相対偏差 3.16e-14）。R 側とアプリ側に同形式の正規シリアライザを用意し、数値トークンを相対許容 1e-12 で比較、エラー同士は一致扱い。
- **QR バッテリ：344 チェック全合格**（最悪相対差 7.7e-14）。一次資料は R 本体 Fortran ソース dqrdc2.f／dqrsl（LINPACK）／qr.R ラッパー。dqrdc2 の「ノルムが tol×元ノルム未満に落ちた列を右端へ回転」方式を忠実移植した。
- その他の一次資料：splines.c（spline_basis）、ksmooth.c（σ 係数 0.3706506 と |d|≤4σ の打ち切り）、complex.c の z_acosh 定義、MASS fractions.R（.rat 連分数）、dqrdc2.f。
- FMM スプラインの端条件は、候補3方式が全て実測と不一致だったため、splinefun の2階微分実測値（3データセット・全9端条件）へフィットして確定した：端区間の3階微分を端4点の補間三次式の3階微分（第3差分商）に一致させる。n=3 では放物線を厳密再現する。

## 5. 反転 64 件と実測根拠

全て merged カタログに単一エントリで存在し、ハンドラはバッテリで実 R と照合済み。

- **QR 系 13**：qr, qr.default, is.qr, qr.coef, qr.qty, qr.qy, qr.resid, qr.fitted, qr.R, qr.Q, qr.X, solve.qr, qr.solve（dqrdc2／dqrsl 忠実移植）
- **determinant 1**：LU（部分ピボット）。特異時は modulus=-Inf（log 形）／0（線形形）、sign=+1
- **複素数系 9**：complex, as.complex（文字列パース含む）, Re, Im, Mod, Arg, Conj, is.complex, NA_complex_
  - 四則は Smith 法の除算、^ は主値極形式。%%／%/% は "unimplemented complex operation"、順序比較は "invalid comparison with complex values"、floor 等は "unimplemented complex function"、min／max／range は "invalid 'type' (complex) of argument"（全て実 R の文言どおり）
  - acosh は R 独自の分枝（complex.c の z_acosh(z) = z_acos(z)·I。glibc 主値とは符号が異なる）を実装
  - **is.numeric(複素数) は FALSE**（実 R 実測。当初 TRUE と実装したものを是正した）
- **リスト中核 9**：as.list, list2DF（長さ1でもリサイクルしない。実 R 実測）, split（グループ順は interaction の水準順）, unsplit, asplit（要素は1次元配列、結果に dim 属性）, simplify2array, is.pairlist, rle, inverse.rle（NA は run を切る）
- **属性系 6**：attr（取得のみ。一意接頭辞一致つき）, attributes（取得のみ）, dimnames（取得のみ）, unclass, inherits, structure
  - 取得のみである点は各項目の caution に開示（設定形は置換関数形としてエンジン全体で未対応）
- **制御リスト 4**：glm.control, nls.control, loess.control, rpart.control（既定値・検証文言は実測）
- **補間 2**：approx（節点一致時はその点の値）, spline（fmm／natural）
- **回帰補助 6**：lm.fit, lm.wfit（無名列には x1..xp を生成）, lsfit（無名列は1列なら "X"、切片名は "Intercept"。qr は qt を含む6成分）, ls.diag, cov.wt, ksmooth
- **splines 6**：splineDesign, spline.des, bs, ns, predict.bs, predict.ns（spline_basis の忠実移植。predict ジェネリックからのディスパッチは無いため、メソッド直接呼び出しである旨と例の書き換えを caution／example に反映）
- **直交多項式 3**：poly, predict.poly, contr.poly（行名は常に NULL。実 R ソースで確認）
- **kde2d 1**（MASS。bandwidth．nrd の h/4 規則まで再現）
- **fractions 3**：fractions, as.fractions, is.fractions（MASS .rat の連分数算法を忠実移植。class は c("fractions","numeric")、as.character は fracs 文字列を返す）
- **splitIndices 1**（parallel。実 R ソースどおり fuzz つき breaks で cut して split）

部分対応の開示：attr／attributes／dimnames は取得のみ（caution 明記）。NA_complex_ は型なし NA として解決（NA_real_ と同じ規約を description に開示）。

## 6. 残置と具体化した理由

値が実 R と一致しない／生成計算が無いものを、理由文を実ブロッカーへ付け替えて残置した。

### LAPACK・数値実装の実装依存（実物でも再現不能）
- **svd／La.svd**：特異ベクトルの符号は LAPACK（dgesdd）実装依存。無作為行列60件の実測で単純な符号規約と一致したのは11件のみ
- **eigen／print.eigen**：固有ベクトルの符号・位相が LAPACK（dgeev／dsyev）実装依存。実測：一般行列60件中14件、対称行列40件中2件のみ単純規約と一致
- **cmdscale**：座標が eigen の固有ベクトル符号に依存
- **polyroot**：根の並び順が Jenkins–Traub 法の処理順に依存
- **fft／mvfft**：R の FFT は Singleton 混合基数法で自明因子を厳密処理する（fft(c(1,2,3,4)) = 10, -2+2i, -2, -2-2i が厳密）。素朴な DFT では最終ビットが一致しない
- **.kappa_tri**：LAPACK の条件数推定（dtrcon 系）で返す内部関数であり推定値が実装依存（kappa／rcond は従来どおり同理由で残置）
- **as.qr**：実 R でも常に "you cannot be serious" エラーになる内部関数

### 生成計算が未実装（表現は可能になった）
- 適合系バケット 541／451／255 件：理由を「その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため」へ付け替え
- htest 群 34 件：検定統計量・p値の計算（分布の裾確率の高精度計算を含む）が未実装。pairwise 系は p値調整、power 系は検出力計算、print 系は前提オブジェクトの生成自体を理由として個別化
- boot 前提 15 件＋純リスト理由の boot 群 11 件：boot() が statistic としてユーザー定義関数（関数値）を必須とするため
- 純リスト理由 49 件の残り：KernSmooth（カーネル平滑の計算）、MASS（M推定の反復再重み付け／非計量MDSの反復最適化／IPF／対応分析）、class（SOM の学習）、spatial（空間統計の計算）、splines の splineBasis 系（bs／ns と異なる属性構造の生成系）、xyVector／asVector、enlist、con2tr を個別化
- **density**：密度計算が FFT 畳み込み（線形ビニング＋FFT）依存でビット忠実な再現が前提
- **lowess**：Fortran 実装 rlowess の移植・照合が未実施
- **reshape**："reshapeWide"／"reshapeLong" 属性による反転操作と varying の意味論が本質
- **varimax／promax**：loadings オブジェクト前提＋回転の反復最適化が未実装
- **pairlist／alist／as.pairlist**、束ね項目 **list**：pairlist（未評価の引数を保持する型）自体は遅延評価を含む別型で表せない（list は対応済み）
- **replicate**：式オブジェクトの遅延評価を扱えない
- **by／aggregate**：FUN の関数値が必須（by のリスト自体は表せるようになった旨を aggregate の理由・caution に反映）

## 7. 既存テストとの裁定（監査テスト adv-b4-audit-r の6件の失敗への対処）

1. **到達可能性／names の NA_complex_**：E6 定数と同じく read フックで解決される型付き NA 定数のため、テスト側の免除区分（E6_CONSTANTS）へ追加する前提更新を行った（実走で到達可能性は積極検証済み）
2. **スポットチェックの qr**：反転に伴い未対応一覧から外し、Y1 の対応 64 件を一覧として追加する前提更新を行った（X5 の作法どおり）
3. **class(c(1, 2)) の表示**：Y1 の classOf 導入で長さ1クラスが配列化し表示が `c("numeric")` に変わっていた。classFn で長さ1は裸の文字列に戻し、Y1 前の表示 `"numeric"` を復旧（アプリ側の是正）
4. **table の表示**：Stage A で入れた namePrefix のバッククォート化（deparse 準拠）が、確立済みの表示規約 `c(1 = 2, 3 = 3)` を `c(`1` = 2, `3` = 3)` に変えていた。規約を優先しバッククォート化を取り下げた（アプリ側の是正）
5. **range の example 実走**：e11 の min／max／range ガードの委譲先を statsdesc と誤認していた（statsdesc に登録は無く、勝者は math）。委譲先を mathBuiltins へ是正し、正常系を回帰テストに固定した（アプリ側の是正）
6. **apply 系テスト**：4 の table 表示が原因で、同じ是正で解消

件数ピン（adv-b4-audit-r）は反転内訳に基づき前提更新した：part1 対応183／未対応435、part2 対応149／未対応318、B4S 対応163／未対応753、E9 対応39／未対応635、ALL 対応560／未対応7018。

### 全スイート初回実行で出た関連テストの失敗（18件）への裁定

precache 2件（既知・統合時再生成）を除く16件は、全て以下のいずれかで解消した。

**アプリ側の実是正（3件）**
- eng3 is.\*：is.vector の述語が classOf（暗黙クラスも常に配列を返す）を否定条件に使っていたため常に FALSE になっていた。除外条件を「明示クラス（.cls）・追加属性（.attrs）を持たないこと」へ是正（実 R の規則どおり）
- 上記 §7-3（class 表示）・§7-4（table 表示）・§7-5（range 委譲）

**ピンの前提更新（件数・一覧系。いずれも反転内訳と一致）**
- adv-b4-r-data2（part2 件数）、adv-e9-r-packages（part11 件数＋対応名一覧＋停止サンプルを fractions から mvrnorm へ差し替え）、adv-b4s-sdesc（cov.wt を SUPPORTED へ）、adv-b4s-sts（approx／ksmooth／loess.control／spline を SUPPORTED へ）、adv-b4s-smodel（STOP_NAMES から9件を除去し対応一覧へ追加、未対応 185→176）、lane-a4 C-12（163／753、named 739→725）、adv-e10-r-matrix の X5 残置一覧（qr／dimnames を除外）

**実 R で誤りと証明されたピンの是正（1件）**
- muse-fix-batch13-r の `c(10, 20)[[-1]]` → "20"（末尾からの選択）というピンは、実 R 4.3.3 の実測（"invalid negative subscript in get1index <real>" エラー）と矛盾するため、エラー期待へ是正した。Stage C でリスト・ベクトル双方の [[ 負添字を実 R の文言に統一したのが正しい挙動である

**旧前提（リスト型なし）で正直停止を固定していたピンの前提更新（2件）**
- eng3 の vector("list", 2) と as.vector(data.frame)：実 R ではそれぞれ NULL のリスト／列のリストを返す（実機で実測）。リスト値モデルの導入で前提が消えたため、実 R どおりの返却値へ更新した（as.vector の mode 指定時の deparse 文字列化は引き続き未対応として停止）

**理由文の形式規則への適合（1件）**
- adv-b4s-stest は未対応理由に htest への言及を必須とする。mauchly.test／oneway.test の付け替え理由へ結果クラス（htest）の言及を戻し、固有のブロッカー（モデルオブジェクト前提／formula 前提）は維持した

**example の自己完結化（32件）**
- CONV-R1-R／C-12 は対応項目の example を単独実走するため、反転した項目のうち R ヘルプ由来の断片（未定義の x 等を参照、women／geyser データセット依存、書式 ~ を含む等）32件を、自己完結で実走可能な example へ書き換えた（is.qr、determinant、Re、Im、Mod、Arg、Conj、is.complex、as.list、list2DF、asplit、simplify2array、is.pairlist、rle、attr、attributes、dimnames、unclass、inherits、rpart.control、lm.fit、lm.wfit、lsfit、ls.diag、cov.wt、bs、ns、predict.bs、predict.ns、poly、predict.poly、kde2d）。反転64件全ての example が単独実走可能であることをスクリプトで全数確認した

## 8. ゲート結果

全スイート（`npm test`、TZ=Asia/Tokyo、Node v24.22.1）を実行した。

- 初回：8,042 件中 合格 8,023／失敗 18／スキップ 1。失敗の内訳は precache 2件（既知）と関連テスト 16 件で、全て §7 の裁定で解消した
- 最終：**8,042 件中 合格 8,039／失敗 2／スキップ 1**。残る失敗 2 件は precache 閉包テストで、原因は新規ファイル `js/types/r/functions-advanced-e11.js` が precache 収載集合に無いことのみ（本ブロックでは precache を再生成しない規約のため既知として残し、統合時の再生成で解消される）。土台ツリー（6a12e5c）には e11 自体が存在しないため、この 2 件は環境要因ではなく本ブロックの新規ファイル起因であることを確認済み
- 個別確認：新規回帰テスト tests/adv-y1-r-list.test.js は 20/20 合格。実 R 差分バッテリは 180/180 合格（最大相対偏差 3.16e-14）

## 9. 角ケース・開示事項

- 複素数の 0+0i 除算は実装依存の角ケースであり、値の一致を保証しない（バッテリ対象外）
- determinant の modulus は R 自身と同じく exp(log|det|) で戻すため、最終ビットは許容誤差で照合する（バッテリ・回帰テストとも相対 1e-12）
- predict ジェネリックの S3 ディスパッチは未対応。predict.bs／predict.ns はメソッド直接呼び出しで対応し、その旨を caution に開示した
- エンジンの数値は double 統一のため、暗黙クラスは実 R の integer ではなく numeric になる（従来からの表現規約）
- precache は再生成していない（統合時に実施）。新規ファイル（functions-advanced-e11.js／tests/adv-y1-r-list.test.js）起因の precache 系の失敗は統合時の再生成で解消される既知事項として残す
- 書き込みコール数：0件（GitHub 書き込みなし。本ブロックはローカル作業のみ）
