// 高度モード E9：R 高度リファレンス項目 part11（パッケージ追加：
// base＋stats＋utils の範囲外。splines／KernSmooth／MASS／class／spatial／
// nnet／foreign／rpart／stats4／parallel／compiler／boot／cluster の13
// パッケージ、674 項目）。項目形式は B4 最終形（BRIEF §4）：追加フィールド
// は付けず、未対応の理由は description に名指しで明記する。母数は実
// R 4.3.3 のヘルプ索引（tools::Rd_db のエイリアス）の実測で、粒度は
// U-49（参照は関数名単位）に従う。対応化した 26 関数は
// functions-advanced-e9.js に実装し、実 R 4.3.3 との差分照合で検証した
// （報告書 docs/audit/EXP-E9-R-PACKAGES.md）。
export const referenceAdvanced = [
 {
  "name": "asVector",
  "category": "splinesパッケージ",
  "syntax": "asVector(object)",
  "description": "splines パッケージの関数で、公式見出しは「Coerce an Object to a Vector」です。【未対応の理由】xyVector オブジェクトを前提とするため、そのオブジェクト系が未実装のため",
  "example": "ispl <- interpSpline( weight ~ height,  women )\npred <- predict(ispl)\nclass(pred)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "backSpline",
  "category": "splinesパッケージ",
  "syntax": "backSpline(object)",
  "description": "splines パッケージの関数で、公式見出しは「Monotone Inverse Spline」です。【未対応の理由】splineBasis クラスの基底オブジェクト（節点列を knots 属性に持つ、bs／ns とは異なる属性構造）を生成するため、その生成系が未実装のため",
  "example": "ispl <- interpSpline( women$height, women$weight )\nbspl <- backSpline( ispl )\nplot( bspl )                   # plots over the range of the knots",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bs",
  "category": "splinesパッケージ",
  "syntax": "bs(x, df = NULL, knots = NULL, degree = 3, intercept = FALSE, Boundary.knots = range(x), warn.outside = TRUE)",
  "description": "B スプライン基底行列を作ります。",
  "example": "bs(1:10, df = 3)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "interpSpline",
  "category": "splinesパッケージ",
  "syntax": "interpSpline(obj1, obj2, bSpline = FALSE, period = NULL, ord = 4L, na.action = na.fail, sparse = FALSE)",
  "description": "補間スプラインを作成します。【未対応の理由】splineBasis クラスの基底オブジェクト（節点列を knots 属性に持つ、bs／ns とは異なる属性構造）を生成するため、その生成系が未実装のため",
  "example": "ispl <- interpSpline( women$height, women$weight )\nispl2 <- interpSpline( weight ~ height,  women )\nplot( predict( ispl, seq( 55, 75, length.out = 51 ) ), type = \"l\" )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ns",
  "category": "splinesパッケージ",
  "syntax": "ns(x, df = NULL, knots = NULL, intercept = FALSE, Boundary.knots = range(x))",
  "description": "自然三次スプライン基底行列を作ります。",
  "example": "ns(1:10, df = 3)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "periodicSpline",
  "category": "splinesパッケージ",
  "syntax": "periodicSpline(obj1, obj2, knots, period = 2 * pi, ord = 4L)",
  "description": "splines パッケージの関数で、公式見出しは「Create a Periodic Interpolation Spline」です。【未対応の理由】splineBasis クラスの基底オブジェクト（節点列を knots 属性に持つ、bs／ns とは異なる属性構造）を生成するため、その生成系が未実装のため",
  "example": "xx <- seq( -pi, pi, length.out = 16 )[-1]\nyy <- sin( xx )\nfrm <- data.frame( xx, yy )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "polySpline",
  "category": "splinesパッケージ",
  "syntax": "polySpline(object, ...)",
  "description": "splines パッケージの関数で、公式見出しは「Piecewise Polynomial Spline Representation」です。【未対応の理由】splineBasis クラスの基底オブジェクト（節点列を knots 属性に持つ、bs／ns とは異なる属性構造）を生成するため、その生成系が未実装のため",
  "example": "ispl <- polySpline(interpSpline( weight ~ height,  women, bSpline = TRUE))\nprint( ispl )   # print the piecewise polynomial representation\nplot( ispl )    # plots over the range of the knots",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "as.polySpline",
  "category": "splinesパッケージ",
  "syntax": "as.polySpline(object, ...)",
  "description": "splines パッケージの関数で、公式見出しは「Piecewise Polynomial Spline Representation」です。【未対応の理由】splineBasis クラスの基底オブジェクト（節点列を knots 属性に持つ、bs／ns とは異なる属性構造）を生成するため、その生成系が未実装のため",
  "example": "ispl <- polySpline(interpSpline( weight ~ height,  women, bSpline = TRUE))\nprint( ispl )   # print the piecewise polynomial representation\nplot( ispl )    # plots over the range of the knots",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.bs",
  "category": "splinesパッケージ",
  "syntax": "predict.bs(object, newx, ...)",
  "description": "splines パッケージの関数で、公式見出しは「Evaluate a Spline Basis」です。",
  "example": "predict.bs(bs(1:10, df = 3), 2.5)",
  "caution": "predict() ジェネリックからの S3 ディスパッチは未対応のため、メソッドを直接呼び出してください。",
  "status": "supported"
 },
 {
  "name": "predict.ns",
  "category": "splinesパッケージ",
  "syntax": "predict.ns(object, newx, ...)",
  "description": "「Evaluate a Spline Basis」に関する 予測を行う S3 メソッドです。",
  "example": "predict.ns(ns(1:10, df = 3), 2.5)",
  "caution": "predict() ジェネリックからの S3 ディスパッチは未対応のため、メソッドを直接呼び出してください。",
  "status": "supported"
 },
 {
  "name": "predict.bSpline",
  "category": "splinesパッケージ",
  "syntax": "predict.bSpline(object, x, nseg = 50, deriv = 0, ...)",
  "description": "splines パッケージの関数で、公式見出しは「Evaluate a Spline at New Values of x」です。【未対応の理由】基底オブジェクト（節点等の属性とクラスを持つ）を前提とするため、値モデルで表せないため",
  "example": "ispl <- interpSpline( weight ~ height,  women )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.nbSpline",
  "category": "splinesパッケージ",
  "syntax": "predict.nbSpline(object, x, nseg = 50, deriv = 0, ...)",
  "description": "「Evaluate a Spline at New Values of x」に関する 予測を行う S3 メソッドです。【未対応の理由】基底オブジェクト（節点等の属性とクラスを持つ）を前提とするため、値モデルで表せないため",
  "example": "ispl <- interpSpline( weight ~ height,  women )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.pbSpline",
  "category": "splinesパッケージ",
  "syntax": "predict.pbSpline(object, x, nseg = 50, deriv = 0, ...)",
  "description": "「Evaluate a Spline at New Values of x」に関する 予測を行う S3 メソッドです。【未対応の理由】基底オブジェクト（節点等の属性とクラスを持つ）を前提とするため、値モデルで表せないため",
  "example": "ispl <- interpSpline( weight ~ height,  women )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.npolySpline",
  "category": "splinesパッケージ",
  "syntax": "predict.npolySpline(object, x, nseg = 50, deriv = 0, ...)",
  "description": "「Evaluate a Spline at New Values of x」に関する 予測を行う S3 メソッドです。【未対応の理由】基底オブジェクト（節点等の属性とクラスを持つ）を前提とするため、値モデルで表せないため",
  "example": "ispl <- interpSpline( weight ~ height,  women )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.ppolySpline",
  "category": "splinesパッケージ",
  "syntax": "predict.ppolySpline(object, x, nseg = 50, deriv = 0, ...)",
  "description": "「Evaluate a Spline at New Values of x」に関する 予測を行う S3 メソッドです。【未対応の理由】基底オブジェクト（節点等の属性とクラスを持つ）を前提とするため、値モデルで表せないため",
  "example": "ispl <- interpSpline( weight ~ height,  women )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "splineDesign",
  "category": "splinesパッケージ",
  "syntax": "splineDesign(knots, x, ord = 4L, derivs = 0L, outer.ok = FALSE, sparse = FALSE)",
  "description": "スプライン基底のデザイン行列を作ります。",
  "example": "splineDesign(knots = 1:10, x = 4:7)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "spline.des",
  "category": "splinesパッケージ",
  "syntax": "spline.des(knots, x, ord = 4, derivs = integer(length(x)), outer.ok = FALSE, sparse = FALSE)",
  "description": "スプライン基底のデザイン行列を含むリスト（knots／order／derivs／design）を返します。",
  "example": "spline.des(knots = 1:10, x = 4:7)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "splineKnots",
  "category": "splinesパッケージ",
  "syntax": "splineKnots(object)",
  "description": "splines パッケージの関数で、公式見出しは「Knot Vector from a Spline」です。【未対応の理由】splineBasis クラスの基底オブジェクトを前提とするため、その生成系が未実装のため",
  "example": "ispl <- interpSpline( weight ~ height, women )\nsplineKnots( ispl )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "splineOrder",
  "category": "splinesパッケージ",
  "syntax": "splineOrder(object)",
  "description": "splines パッケージの関数で、公式見出しは「Determine the Order of a Spline」です。【未対応の理由】splineBasis クラスの基底オブジェクトを前提とするため、その生成系が未実装のため",
  "example": "splineOrder( interpSpline( weight ~ height, women ) )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "splines-package",
  "category": "splinesパッケージ",
  "syntax": "splines-package",
  "description": "パッケージやオブジェクトのドキュメント見出し「Regression Spline Functions and Classes」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "splines-package",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "splines",
  "category": "splinesパッケージ",
  "syntax": "splines",
  "description": "パッケージやオブジェクトのドキュメント見出し「Regression Spline Functions and Classes」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "splines",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "xyVector",
  "category": "splinesパッケージ",
  "syntax": "xyVector(x, y)",
  "description": "splines パッケージの関数で、公式見出しは「Construct an xyVector Object」です。【未対応の理由】splines の xyVector クラス（x・y を要素に持つリスト＋クラス属性）を生成するため、そのオブジェクト系（interpSpline 等）が未実装のため",
  "example": "ispl <- interpSpline( weight ~ height, women )\nweights <- predict( ispl, seq( 55, 75, length.out = 51 ))\nclass( weights )",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bkde",
  "category": "KernSmoothパッケージ",
  "syntax": "bkde(x, kernel = \"normal\", canonical = FALSE, bandwidth, gridsize = 401L, range.x, truncate = TRUE)",
  "description": "ビン分割カーネル密度推定を行い、推定値のリストを返します。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、カーネル平滑の計算（線形ビニングと畳み込みによる密度・局所多項式推定）が未実装のため",
  "example": "x <- geyser$duration\nest <- bkde(x, bandwidth=0.25)\nplot(est, type=\"l\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bkde2D",
  "category": "KernSmoothパッケージ",
  "syntax": "bkde2D(x, bandwidth, gridsize = c(51L, 51L), range.x, truncate = TRUE)",
  "description": "二次元のビン分割カーネル密度推定を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、カーネル平滑の計算（線形ビニングと畳み込みによる密度・局所多項式推定）が未実装のため",
  "example": "x <- cbind(geyser$duration, geyser$waiting)\nest <- bkde2D(x, bandwidth=c(0.7, 7))\ncontour(est$x1, est$x2, est$fhat)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bkfe",
  "category": "KernSmoothパッケージ",
  "syntax": "bkfe(x, drv, bandwidth, gridsize = 401L, range.x, binned = FALSE, truncate = TRUE)",
  "description": "カーネル汎関数推定量（導関数の二乗積分の推定）を、ビン分割したデータから計算します。",
  "example": "bkfe(c(1, 2, 3, 4, 5, 6), 2, 0.5)",
  "caution": "binned = TRUE のとき x はグリッドの度数で、range.x が必須です。",
  "status": "supported"
 },
 {
  "name": "dpih",
  "category": "KernSmoothパッケージ",
  "syntax": "dpih(x, scalest = \"minim\", level = 2L, gridsize = 401L, range.x = range(x), truncate = TRUE)",
  "description": "ヒストグラムのビン幅を直接プラグイン法で選択します。",
  "example": "dpih(c(1, 2, 3, 4, 5, 6, 7, 8))",
  "caution": "level は 0 から 5 です。",
  "status": "supported"
 },
 {
  "name": "dpik",
  "category": "KernSmoothパッケージ",
  "syntax": "dpik(x, scalest = \"minim\", level = 2L, kernel = \"normal\", canonical = FALSE, gridsize = 401L, range.x = range(x), truncate = TRUE)",
  "description": "カーネル密度推定のバンド幅を直接プラグイン法で選択します。",
  "example": "dpik(c(1, 2, 3, 4, 5, 6, 7, 8))",
  "caution": "level は 0 から 5 です。kernel でカーネルを選べます。",
  "status": "supported"
 },
 {
  "name": "dpill",
  "category": "KernSmoothパッケージ",
  "syntax": "dpill(x, y, blockmax = 5, divisor = 20, trim = 0.01, proptrun = 0.05, gridsize = 401L, range.x = range(x), truncate = TRUE)",
  "description": "局所線形回帰のバンド幅を直接プラグイン法で選択します。【未対応の理由】複数段のカーネル平滑化の合成による plug-in 推定で、内部の格子近似を含み値の一致を保証できないため",
  "example": "x <- geyser$duration\ny <- geyser$waiting\nplot(x, y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "locpoly",
  "category": "KernSmoothパッケージ",
  "syntax": "locpoly(x, y, drv = 0L, degree, kernel = \"normal\", bandwidth, gridsize = 401L, bwdisc = 25, range.x, binned = FALSE, truncate = TRUE)",
  "description": "局所多項式回帰（カーネル平滑化）を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、カーネル平滑の計算（線形ビニングと畳み込みによる密度・局所多項式推定）が未実装のため",
  "example": "x <- geyser$duration\nest <- locpoly(x, bandwidth = 0.25)\nplot(est, type = \"l\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Aids2",
  "category": "MASSパッケージ",
  "syntax": "Aids2",
  "description": "「Australian AIDS Survival Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Aids2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Animals",
  "category": "MASSパッケージ",
  "syntax": "Animals",
  "description": "「Brain and Body Weights for 28 Species」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Animals",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Boston",
  "category": "MASSパッケージ",
  "syntax": "Boston",
  "description": "「Housing Values in Suburbs of Boston」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Boston",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Cars93",
  "category": "MASSパッケージ",
  "syntax": "Cars93",
  "description": "「Data from 93 Cars on Sale in the USA in 1993」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Cars93",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Cushings",
  "category": "MASSパッケージ",
  "syntax": "Cushings",
  "description": "「Diagnostic Tests on Patients with Cushing's Syndrome」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Cushings",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "DDT",
  "category": "MASSパッケージ",
  "syntax": "DDT",
  "description": "「DDT in Kale」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "DDT",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "GAGurine",
  "category": "MASSパッケージ",
  "syntax": "GAGurine",
  "description": "「Level of GAG in Urine of Children」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "GAGurine",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Insurance",
  "category": "MASSパッケージ",
  "syntax": "Insurance",
  "description": "「Numbers of Car Insurance claims」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Insurance",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "enlist",
  "category": "MASSパッケージ",
  "syntax": "enlist(vec)",
  "description": "MASS パッケージの関数で、公式見出しは「Internal MASS functions」です。【未対応の理由】MASS の内部補助関数であり、再帰的なリスト構築の意味論が本ブロックの検証範囲外のため",
  "example": "enlist(vec)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fbeta",
  "category": "MASSパッケージ",
  "syntax": "fbeta(x, alpha, beta)",
  "description": "MASS パッケージの関数で、公式見出しは「Internal MASS functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "fbeta(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "frequency.polygon",
  "category": "MASSパッケージ",
  "syntax": "frequency.polygon(x, nclass = nclass.freq(x), xlab = \"\", ylab = \"\", ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Internal MASS functions」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "frequency.polygon(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nclass.freq",
  "category": "MASSパッケージ",
  "syntax": "nclass.freq(x)",
  "description": "ヒストグラムの級の数を、頻度に基づく経験則で決めます。",
  "example": "nclass.freq(c(1, 2, 3, 4, 5, 10))",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "neg.bin",
  "category": "MASSパッケージ",
  "syntax": "neg.bin(theta = stop(\"'theta' must be given\"))",
  "description": "MASS パッケージの関数で、公式見出しは「Internal MASS functions」です。【未対応の理由】family オブジェクト（リンク関数等の関数値を含むリスト）を生成するため、関数値を値モデルで表せないため",
  "example": "neg.bin(theta)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "negexp.SSival",
  "category": "MASSパッケージ",
  "syntax": "negexp.SSival(mCall, data, LHS)",
  "description": "MASS パッケージの関数で、公式見出しは「Internal MASS functions」です。【未対応の理由】数式オブジェクトを値モデルで表せないため",
  "example": "negexp.SSival(mCall)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Melanoma",
  "category": "MASSパッケージ",
  "syntax": "Melanoma",
  "description": "「Survival from Malignant Melanoma」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Melanoma",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Null",
  "category": "MASSパッケージ",
  "syntax": "Null(M)",
  "description": "行列の零空間（核）の基底を求めます。【未対応の理由】零空間の基底は QR 分解／特異値分解を前提とするため",
  "example": "Null(M)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "OME",
  "category": "MASSパッケージ",
  "syntax": "OME",
  "description": "「Tests of Auditory Perception in Children with OME」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fp1 <- deriv(~ 0.5 + 0.5/(1 + exp(-(x-L75)/scal)),\n             c(\"L75\", \"scal\"),\n             function(x,L75,scal)NULL)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Pima.tr",
  "category": "MASSパッケージ",
  "syntax": "Pima.tr",
  "description": "「Diabetes in Pima Indian Women」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Pima.tr",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Pima.tr2",
  "category": "MASSパッケージ",
  "syntax": "Pima.tr2",
  "description": "「Diabetes in Pima Indian Women」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Pima.tr2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Pima.te",
  "category": "MASSパッケージ",
  "syntax": "Pima.te",
  "description": "「Diabetes in Pima Indian Women」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Pima.te",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Rabbit",
  "category": "MASSパッケージ",
  "syntax": "Rabbit",
  "description": "「Blood Pressure in Rabbits」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Rabbit",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Rubber",
  "category": "MASSパッケージ",
  "syntax": "Rubber",
  "description": "「Accelerated Testing of Tyre Rubber」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Rubber",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "SP500",
  "category": "MASSパッケージ",
  "syntax": "SP500",
  "description": "「Returns of the Standard and Poors 500」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "SP500",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Sitka",
  "category": "MASSパッケージ",
  "syntax": "Sitka",
  "description": "「Growth Curves for Sitka Spruce Trees in 1988」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Sitka",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Sitka89",
  "category": "MASSパッケージ",
  "syntax": "Sitka89",
  "description": "「Growth Curves for Sitka Spruce Trees in 1989」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Sitka89",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Skye",
  "category": "MASSパッケージ",
  "syntax": "Skye",
  "description": "「AFM Compositions of Aphyric Skye Lavas」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Skye",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Traffic",
  "category": "MASSパッケージ",
  "syntax": "Traffic",
  "description": "「Effect of Swedish Speed Limits on Accidents」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Traffic",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "UScereal",
  "category": "MASSパッケージ",
  "syntax": "UScereal",
  "description": "「Nutritional and Marketing Information on US Cereals」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "UScereal",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "UScrime",
  "category": "MASSパッケージ",
  "syntax": "UScrime",
  "description": "「The Effect of Punishment Regimes on Crime Rates」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "UScrime",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "VA",
  "category": "MASSパッケージ",
  "syntax": "VA",
  "description": "「Veteran's Administration Lung Cancer Trial」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "VA",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "abbey",
  "category": "MASSパッケージ",
  "syntax": "abbey",
  "description": "「Determinations of Nickel Content」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "abbey",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "accdeaths",
  "category": "MASSパッケージ",
  "syntax": "accdeaths",
  "description": "「Accidental Deaths in the US 1973-1978」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "accdeaths",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "addterm",
  "category": "MASSパッケージ",
  "syntax": "addterm(object, ...)",
  "description": "モデルに項を1つ追加した場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.lo <- aov(log(Days+2.5) ~ 1, quine)\naddterm(quine.lo, quine.hi, test=\"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "addterm.default",
  "category": "MASSパッケージ",
  "syntax": "addterm.default(object, scope, scale = 0, test = c(\"none\", \"Chisq\"), k = 2, sorted = FALSE, trace = FALSE, ...)",
  "description": "モデルに項を1つ追加した場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.lo <- aov(log(Days+2.5) ~ 1, quine)\naddterm(quine.lo, quine.hi, test=\"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "addterm.glm",
  "category": "MASSパッケージ",
  "syntax": "addterm.glm(object, scope, scale = 0, test = c(\"none\", \"Chisq\", \"F\"), k = 2, sorted = FALSE, trace = FALSE, ...)",
  "description": "モデルに項を1つ追加した場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.lo <- aov(log(Days+2.5) ~ 1, quine)\naddterm(quine.lo, quine.hi, test=\"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "addterm.lm",
  "category": "MASSパッケージ",
  "syntax": "addterm.lm(object, scope, scale = 0, test = c(\"none\", \"Chisq\", \"F\"), k = 2, sorted = FALSE, ...)",
  "description": "モデルに項を1つ追加した場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.lo <- aov(log(Days+2.5) ~ 1, quine)\naddterm(quine.lo, quine.hi, test=\"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "anorexia",
  "category": "MASSパッケージ",
  "syntax": "anorexia",
  "description": "「Anorexia Data on Weight Change」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "anorexia",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "anova.negbin",
  "category": "MASSパッケージ",
  "syntax": "anova.negbin(object, ..., test = \"Chisq\")",
  "description": "MASS パッケージの関数で、公式見出しは「Likelihood Ratio Tests for Negative Binomial GLMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "m1 <- glm.nb(Days ~ Eth*Age*Lrn*Sex, quine, link = log)\nm2 <- update(m1, . ~ . - Eth:Age:Lrn:Sex)\nanova(m2, m1)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "area",
  "category": "MASSパッケージ",
  "syntax": "area(f, a, b, ..., fa = f(a, ...), fb = f(b, ...), limit = 10, eps = 1e-05)",
  "description": "多角形の面積を対話的に（クリックで頂点を指定して）計算します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "area(sin, 0, pi)  # integrate the sin function from 0 to pi.",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bacteria",
  "category": "MASSパッケージ",
  "syntax": "bacteria",
  "description": "「Presence of Bacteria after Drug Treatments」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "contrasts(bacteria$trt) <- structure(contr.sdif(3),\n     dimnames = list(NULL, c(\"drug\", \"encourage\")))\nsummary(glm(y ~ trt * week, binomial, data = bacteria))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bandwidth.nrd",
  "category": "MASSパッケージ",
  "syntax": "bandwidth.nrd(x)",
  "description": "カーネル密度推定のバンド幅の経験則（四分位範囲と標準偏差の小さい方に基づく MASS 版）を計算します。",
  "example": "bandwidth.nrd(c(1, 2, 3, 4, 5, 10))",
  "caution": "stats パッケージの bw.nrd とは別実装（MASS 版）です。",
  "status": "supported"
 },
 {
  "name": "bcv",
  "category": "MASSパッケージ",
  "syntax": "bcv(x, nb = 1000, lower = 0.1 * hmax, upper = hmax)",
  "description": "カーネル密度推定のバンド幅を、偏り交差検証（BCV: biased cross-validation）で選択します。",
  "example": "bcv(c(1, 2, 3, 4, 5, 6, 7, 8))",
  "caution": "ビン数 nb の既定は 1000 です。最小値が区間の端にある場合は警告が出ます。",
  "status": "supported"
 },
 {
  "name": "beav1",
  "category": "MASSパッケージ",
  "syntax": "beav1",
  "description": "「Body Temperature Series of Beaver 1」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "beav1",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "beav2",
  "category": "MASSパッケージ",
  "syntax": "beav2",
  "description": "「Body Temperature Series of Beaver 2」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "attach(beav2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "biopsy",
  "category": "MASSパッケージ",
  "syntax": "biopsy",
  "description": "「Biopsy Data on Breast Cancer Patients」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "biopsy",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "birthwt",
  "category": "MASSパッケージ",
  "syntax": "birthwt",
  "description": "「Risk Factors Associated with Low Infant Birth Weight」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "birthwt",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boxcox",
  "category": "MASSパッケージ",
  "syntax": "boxcox(object, ...)",
  "description": "Box-Cox 変換の対数尤度プロファイル（および最適な lambda）を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "boxcox(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boxcox.default",
  "category": "MASSパッケージ",
  "syntax": "boxcox.default(object, lambda = seq(-2, 2, 1/10), plotit = TRUE, interp = (plotit && (m < 100)), eps = 1/50, xlab = expression(lambda), ylab = \"log-Likelihood\", ...)",
  "description": "Box-Cox 変換の対数尤度プロファイル（および最適な lambda）を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "boxcox.default(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boxcox.formula",
  "category": "MASSパッケージ",
  "syntax": "boxcox.formula(object, lambda = seq(-2, 2, 1/10), plotit = TRUE, interp = (plotit && (m < 100)), eps = 1/50, xlab = expression(lambda), ylab = \"log-Likelihood\", ...)",
  "description": "Box-Cox 変換の対数尤度プロファイル（および最適な lambda）を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "boxcox.formula(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boxcox.lm",
  "category": "MASSパッケージ",
  "syntax": "boxcox.lm(object, lambda = seq(-2, 2, 1/10), plotit = TRUE, interp = (plotit && (m < 100)), eps = 1/50, xlab = expression(lambda), ylab = \"log-Likelihood\", ...)",
  "description": "Box-Cox 変換の対数尤度プロファイル（および最適な lambda）を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "boxcox.lm(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cabbages",
  "category": "MASSパッケージ",
  "syntax": "cabbages",
  "description": "「Data from a cabbage field trial」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cabbages",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "caith",
  "category": "MASSパッケージ",
  "syntax": "caith",
  "description": "「Colours of Eyes and Hair of People in Caithness」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "corresp(caith)\ndimnames(caith)[[2]] <- c(\"F\", \"R\", \"M\", \"D\", \"B\")\npar(mfcol=c(1,3))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cats",
  "category": "MASSパッケージ",
  "syntax": "cats",
  "description": "「Anatomical Data from Domestic Cats」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cats",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cement",
  "category": "MASSパッケージ",
  "syntax": "cement",
  "description": "「Heat Evolved by Setting Cements」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "lm(y ~ x1 + x2 + x3 + x4, cement)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "chem",
  "category": "MASSパッケージ",
  "syntax": "chem",
  "description": "「Copper in Wholemeal Flour」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "chem",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "con2tr",
  "category": "MASSパッケージ",
  "syntax": "con2tr(obj)",
  "description": "等高線データ（contour の出力）を三つ組形式に変換します。【未対応の理由】入力が contour（作図）の出力リストに依存し、contour 自体が描画デバイス依存で未対応のため",
  "example": "con2tr(obj)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint.glm",
  "category": "MASSパッケージ",
  "syntax": "confint.glm(object, parm, level = 0.95, trace = FALSE, ...)",
  "description": "「Confidence Intervals for Model Parameters」に関する 信頼区間の計算を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "confint.glm(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint.nls",
  "category": "MASSパッケージ",
  "syntax": "confint.nls(object, parm, level = 0.95, ...)",
  "description": "「Confidence Intervals for Model Parameters」に関する 信頼区間の計算を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "confint.nls(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint.profile.glm",
  "category": "MASSパッケージ",
  "syntax": "confint.profile.glm(object, parm = seq_along(pnames), level = 0.95, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Confidence Intervals for Model Parameters」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "confint.profile.glm(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint.profile.nls",
  "category": "MASSパッケージ",
  "syntax": "confint.profile.nls(object, parm = seq_along(pnames), level = 0.95, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Confidence Intervals for Model Parameters」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "confint.profile.nls(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "contr.sdif",
  "category": "MASSパッケージ",
  "syntax": "contr.sdif(n, contrasts = TRUE, sparse = FALSE)",
  "description": "連続する水準間の差を表す対照（successive differences）行列を作ります。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(A <- contr.sdif(6))\nzapsmall(ginv(A))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coop",
  "category": "MASSパッケージ",
  "syntax": "coop",
  "description": "「Co-operative Trial in Analytical Chemistry」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "coop",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp",
  "category": "MASSパッケージ",
  "syntax": "corresp(x, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.xtabs",
  "category": "MASSパッケージ",
  "syntax": "corresp.xtabs(x, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.data.frame",
  "category": "MASSパッケージ",
  "syntax": "corresp.data.frame(x, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.default",
  "category": "MASSパッケージ",
  "syntax": "corresp.default(x, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.factor",
  "category": "MASSパッケージ",
  "syntax": "corresp.factor(x, y, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.formula",
  "category": "MASSパッケージ",
  "syntax": "corresp.formula(formula, data = parent.frame(), ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corresp.matrix",
  "category": "MASSパッケージ",
  "syntax": "corresp.matrix(x, nf = 1, ...)",
  "description": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(ct <- corresp(~ Age + Eth, data = quine))\nplot(ct)\ncorresp(caith)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cov.rob",
  "category": "MASSパッケージ",
  "syntax": "cov.rob(x, cor = FALSE, quantile.used = floor((n + p + 1)/2), method = c(\"mve\", \"mcd\", \"classical\"), nsamp = \"best\", seed)",
  "description": "ロバストな位置・散布（共分散）の推定（MVE／MCD）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123)\ncov.rob(stackloss)\ncov.rob(stack.x, method = \"mcd\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cov.mve",
  "category": "MASSパッケージ",
  "syntax": "cov.mve(...)",
  "description": "ロバストな位置・散布（共分散）の推定（MVE／MCD）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123)\ncov.rob(stackloss)\ncov.rob(stack.x, method = \"mcd\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cov.mcd",
  "category": "MASSパッケージ",
  "syntax": "cov.mcd(...)",
  "description": "ロバストな位置・散布（共分散）の推定（MVE／MCD）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123)\ncov.rob(stackloss)\ncov.rob(stack.x, method = \"mcd\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cov.trob",
  "category": "MASSパッケージ",
  "syntax": "cov.trob(x, wt = rep(1, n), cor = FALSE, center = TRUE, nu = 5, maxit = 25, tol = 0.01)",
  "description": "多変量 t 分布に基づく位置・散布の推定を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "cov.trob(stackloss)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cpus",
  "category": "MASSパッケージ",
  "syntax": "cpus",
  "description": "「Performance of Computer CPUs」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cpus",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "crabs",
  "category": "MASSパッケージ",
  "syntax": "crabs",
  "description": "「Morphological Measurements on Leptograpsus Crabs」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "crabs",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "deaths",
  "category": "MASSパッケージ",
  "syntax": "deaths",
  "description": "「Monthly Deaths from Lung Diseases in the UK」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "deaths",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "denumerate",
  "category": "MASSパッケージ",
  "syntax": "denumerate(x)",
  "description": "数式中の項名を連番に置き換えます（renumerate の逆）。【未対応の理由】数式オブジェクトを値モデルで表せないため",
  "example": "denumerate(~(1+2+3)^3 + a/b)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "denumerate.formula",
  "category": "MASSパッケージ",
  "syntax": "denumerate.formula(x)",
  "description": "数式中の項名を連番に置き換えます（renumerate の逆）。【未対応の理由】数式オブジェクトを値モデルで表せないため",
  "example": "denumerate(~(1+2+3)^3 + a/b)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dose.p",
  "category": "MASSパッケージ",
  "syntax": "dose.p(obj, cf = 1:2, p = 0.5)",
  "description": "glm の結果から有効用量（ED50 等）を計算します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ldose <- rep(0:5, 2)\nnumdead <- c(1, 4, 9, 13, 18, 20, 0, 2, 6, 10, 12, 16)\nsex <- factor(rep(c(\"M\", \"F\"), c(6, 6)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.glm.dose",
  "category": "MASSパッケージ",
  "syntax": "print.glm.dose(x, ...)",
  "description": "glm の結果から有効用量（ED50 等）を計算します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ldose <- rep(0:5, 2)\nnumdead <- c(1, 4, 9, 13, 18, 20, 0, 2, 6, 10, 12, 16)\nsex <- factor(rep(c(\"M\", \"F\"), c(6, 6)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "drivers",
  "category": "MASSパッケージ",
  "syntax": "drivers",
  "description": "「Deaths of Car Drivers in Great Britain 1969-84」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "drivers",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dropterm",
  "category": "MASSパッケージ",
  "syntax": "dropterm(object, ...)",
  "description": "モデルから項を1つ落とした場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.nxt <- update(quine.hi, . ~ . - Eth:Sex:Age:Lrn)\ndropterm(quine.nxt, test=  \"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dropterm.default",
  "category": "MASSパッケージ",
  "syntax": "dropterm.default(object, scope, scale = 0, test = c(\"none\", \"Chisq\"), k = 2, sorted = FALSE, trace = FALSE, ...)",
  "description": "モデルから項を1つ落とした場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.nxt <- update(quine.hi, . ~ . - Eth:Sex:Age:Lrn)\ndropterm(quine.nxt, test=  \"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dropterm.glm",
  "category": "MASSパッケージ",
  "syntax": "dropterm.glm(object, scope, scale = 0, test = c(\"none\", \"Chisq\", \"F\"), k = 2, sorted = FALSE, trace = FALSE, ...)",
  "description": "モデルから項を1つ落とした場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.nxt <- update(quine.hi, . ~ . - Eth:Sex:Age:Lrn)\ndropterm(quine.nxt, test=  \"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dropterm.lm",
  "category": "MASSパッケージ",
  "syntax": "dropterm.lm(object, scope = drop.scope(object), scale = 0, test = c(\"none\", \"Chisq\", \"F\"), k = 2, sorted = FALSE, ...)",
  "description": "モデルから項を1つ落とした場合の適合度を調べます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)\nquine.nxt <- update(quine.hi, . ~ . - Eth:Sex:Age:Lrn)\ndropterm(quine.nxt, test=  \"F\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "eagles",
  "category": "MASSパッケージ",
  "syntax": "eagles",
  "description": "「Foraging Ecology of Bald Eagles」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "eagles.glm <- glm(cbind(y, n - y) ~ P*A + V, data = eagles,\n                  family = binomial)\ndropterm(eagles.glm)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "epil",
  "category": "MASSパッケージ",
  "syntax": "epil",
  "description": "「Seizure Counts for Epileptics」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "summary(glm(y ~ lbase*trt + lage + V4, family = poisson,\n            data = epil), correlation = FALSE)\nepil2 <- epil[epil$period == 1, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "eqscplot",
  "category": "MASSパッケージ",
  "syntax": "eqscplot(x, y, ratio = 1, tol = 0.04, uin, ...)",
  "description": "両軸のスケールを等しくした散布図を作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "eqscplot(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "farms",
  "category": "MASSパッケージ",
  "syntax": "farms",
  "description": "「Ecological Factors in Farm Management」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "farms.mca <- mca(farms, abbrev = TRUE)  # Use levels as names\neqscplot(farms.mca$cs, type = \"n\")\ntext(farms.mca$rs, cex = 0.7)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fgl",
  "category": "MASSパッケージ",
  "syntax": "fgl",
  "description": "「Measurements of Forensic Glass Fragments」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fgl",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fitdistr",
  "category": "MASSパッケージ",
  "syntax": "fitdistr(x, densfun, start, ...)",
  "description": "単変量分布を最尤法でデータに当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "op <- options(digits = 3)\nset.seed(123)\nx <- rgamma(100, shape = 5, rate = 0.1)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "forbes",
  "category": "MASSパッケージ",
  "syntax": "forbes",
  "description": "「Forbes' Data on Boiling Points in the Alps」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "forbes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fractions",
  "category": "MASSパッケージ",
  "syntax": "fractions(x, cycles = 10, max.denominator = 2000, ...)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "Math.fractions",
  "category": "MASSパッケージ",
  "syntax": "Math.fractions(x, ...)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Ops.fractions",
  "category": "MASSパッケージ",
  "syntax": "Ops.fractions(e1, e2)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Summary.fractions",
  "category": "MASSパッケージ",
  "syntax": "Summary.fractions(x, ..., na.rm)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "[.fractions",
  "category": "MASSパッケージ",
  "syntax": "[.fractions(x, ...)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "[<-.fractions",
  "category": "MASSパッケージ",
  "syntax": "[<-.fractions(x, ..., value)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "as.character.fractions",
  "category": "MASSパッケージ",
  "syntax": "as.character.fractions(x, ...)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "as.fractions",
  "category": "MASSパッケージ",
  "syntax": "as.fractions(x)",
  "description": "数値を fractions クラス（分数表記を持つ値）へ変換します。",
  "example": "as.fractions(c(0.5, 0.25))",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "is.fractions",
  "category": "MASSパッケージ",
  "syntax": "is.fractions(f)",
  "description": "fractions クラスかどうかを判定します。",
  "example": "is.fractions(as.fractions(0.5))",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "print.fractions",
  "category": "MASSパッケージ",
  "syntax": "print.fractions(x, ...)",
  "description": "「Rational Approximation」に関する 表示を行う S3 メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "t.fractions",
  "category": "MASSパッケージ",
  "syntax": "t.fractions(x)",
  "description": "10進数を分数として表示・演算するための fractions クラスの関数／メソッドです。【未対応の理由】分数表記を属性（fracs）に保持する設計であり、属性を持てない値モデルでは表示・演算を忠実に再現できないため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nfractions(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "galaxies",
  "category": "MASSパッケージ",
  "syntax": "galaxies",
  "description": "「Velocities for 82 Galaxies」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "gal <- galaxies/1000",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gamma.dispersion",
  "category": "MASSパッケージ",
  "syntax": "gamma.dispersion(object, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Calculate the MLE of the Gamma Dispersion Parameter in a GLM Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "gamma.dispersion(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gamma.shape",
  "category": "MASSパッケージ",
  "syntax": "gamma.shape(object, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Estimate the Shape Parameter of the Gamma Distribution in a GLM Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "gamma.shape(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gamma.shape.glm",
  "category": "MASSパッケージ",
  "syntax": "gamma.shape.glm(object, it.lim = 10, eps.max = .Machine$double.eps^0.25, verbose = FALSE, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Estimate the Shape Parameter of the Gamma Distribution in a GLM Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "gamma.shape.glm(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.gamma.shape",
  "category": "MASSパッケージ",
  "syntax": "print.gamma.shape(x, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Estimate the Shape Parameter of the Gamma Distribution in a GLM Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.gamma.shape(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gehan",
  "category": "MASSパッケージ",
  "syntax": "gehan",
  "description": "「Remission Times of Leukaemia Patients」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "gehan.surv <- survfit(Surv(time, cens) ~ treat, data = gehan,\n     conf.type = \"log-log\")\nsummary(gehan.surv)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "genotype",
  "category": "MASSパッケージ",
  "syntax": "genotype",
  "description": "「Rat Genotype Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "genotype",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "geyser",
  "category": "MASSパッケージ",
  "syntax": "geyser",
  "description": "「Old Faithful Geyser Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "geyser",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gilgais",
  "category": "MASSパッケージ",
  "syntax": "gilgais",
  "description": "「Line Transect of Soil in Gilgai Territory」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "gilgais",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ginv",
  "category": "MASSパッケージ",
  "syntax": "ginv(X, tol = sqrt(.Machine$double.eps))",
  "description": "Moore-Penrose の一般化逆行列を求めます。【未対応の理由】一般化逆行列は特異値分解を前提とし、許容誤差で特異値を切り捨てるため",
  "example": "ginv(X)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "glm.convert",
  "category": "MASSパッケージ",
  "syntax": "glm.convert(object)",
  "description": "glm の結果を lm 風のオブジェクトへ変換します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.nb1 <- glm.nb(Days ~ Sex/(Age + Eth*Lrn), data = quine)\nquine.nbA <- glm.convert(quine.nb1)\nquine.nbB <- update(quine.nb1, . ~ . + Sex:Age:Lrn)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "glm.nb",
  "category": "MASSパッケージ",
  "syntax": "glm.nb(formula, data, weights, subset, na.action, start = NULL, etastart, mustart, control = glm.control(...), method = \"glm.fit\", model = TRUE, x = FALSE, y = TRUE, contrasts = NULL, ..., init.theta, link = log)",
  "description": "負の二項分布の一般化線形モデルを当てはめます（theta は最尤推定されます）。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.nb1 <- glm.nb(Days ~ Sex/(Age + Eth*Lrn), data = quine)\nquine.nb2 <- update(quine.nb1, . ~ . + Sex:Age:Lrn)\nquine.nb3 <- update(quine.nb2, Days ~ .^4)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "family.negbin",
  "category": "MASSパッケージ",
  "syntax": "family.negbin(object, ...)",
  "description": "負の二項分布の一般化線形モデルを当てはめます（theta は最尤推定されます）。【未対応の理由】family オブジェクト（リンク関数等の関数値を含むリスト）を生成するため、関数値を値モデルで表せないため",
  "example": "quine.nb1 <- glm.nb(Days ~ Sex/(Age + Eth*Lrn), data = quine)\nquine.nb2 <- update(quine.nb1, . ~ . + Sex:Age:Lrn)\nquine.nb3 <- update(quine.nb2, Days ~ .^4)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logLik.negbin",
  "category": "MASSパッケージ",
  "syntax": "logLik.negbin(object, ...)",
  "description": "「Fit a Negative Binomial Generalized Linear Model」に関する 対数尤度の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.nb1 <- glm.nb(Days ~ Sex/(Age + Eth*Lrn), data = quine)\nquine.nb2 <- update(quine.nb1, . ~ . + Sex:Age:Lrn)\nquine.nb3 <- update(quine.nb2, Days ~ .^4)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "glmmPQL",
  "category": "MASSパッケージ",
  "syntax": "glmmPQL(fixed, random, family, data, correlation, weights, control, niter = 10, verbose = TRUE, ...)",
  "description": "一般化線形混合モデルを PQL（penalized quasi-likelihood）で当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "glmmPQL(fixed)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "hills",
  "category": "MASSパッケージ",
  "syntax": "hills",
  "description": "「Record Times in Scottish Hill Races」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "hills",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "hist.scott",
  "category": "MASSパッケージ",
  "syntax": "hist.scott(x, prob = TRUE, xlab = deparse(substitute(x)), ...)",
  "description": "級の数を Scott／Freedman-Diaconis の規則で決めてヒストグラムを作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "hist.scott(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "hist.FD",
  "category": "MASSパッケージ",
  "syntax": "hist.FD(x, prob = TRUE, xlab = deparse(substitute(x)), ...)",
  "description": "級の数を Scott／Freedman-Diaconis の規則で決めてヒストグラムを作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "hist.FD(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "housing",
  "category": "MASSパッケージ",
  "syntax": "housing",
  "description": "「Frequency Table from a Copenhagen Housing Conditions Survey」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nhouse.glm0 <- glm(Freq ~ Infl*Type*Cont + Sat, family = poisson,\n                  data = housing)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "huber",
  "category": "MASSパッケージ",
  "syntax": "huber(y, k = 1.5, tol = 1e-06)",
  "description": "位置と尺度のロバスト推定（Huber の M 推定）を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、M推定の反復再重み付け計算が未実装のため",
  "example": "huber(chem)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "hubers",
  "category": "MASSパッケージ",
  "syntax": "hubers(y, k = 1.5, mu, s, initmu = median(y), tol = 1e-06)",
  "description": "位置と尺度のロバスト推定（Huber の Proposal 2）を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、M推定の反復再重み付け計算が未実装のため",
  "example": "hubers(chem)\nhubers(chem, mu=3.68)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "immer",
  "category": "MASSパッケージ",
  "syntax": "immer",
  "description": "「Yields from a Barley Field Trial」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "immer.aov <- aov(cbind(Y1,Y2) ~ Loc + Var, data = immer)\nsummary(immer.aov)\nimmer.aov <- aov((Y1+Y2)/2 ~ Var + Loc, data = immer)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "isoMDS",
  "category": "MASSパッケージ",
  "syntax": "isoMDS(d, y = cmdscale(d, k), k = 2, maxit = 50, trace = TRUE, tol = 0.001, p = 2)",
  "description": "非計量多次元尺度法（Kruskal の isoMDS）を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、非計量MDSの反復最適化（応力の単調回帰と配置の更新）が未実装のため",
  "example": "swiss.x <- as.matrix(swiss[, -1])\nswiss.dist <- dist(swiss.x)\nswiss.mds <- isoMDS(swiss.dist)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Shepard",
  "category": "MASSパッケージ",
  "syntax": "Shepard(d, x, p = 2)",
  "description": "非計量多次元尺度法（Kruskal の isoMDS）を行います。【未対応の理由】isoMDS／sammon の結果オブジェクトを前提とするため（その生成自体が未実装のため）",
  "example": "swiss.x <- as.matrix(swiss[, -1])\nswiss.dist <- dist(swiss.x)\nswiss.mds <- isoMDS(swiss.dist)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "kde2d",
  "category": "MASSパッケージ",
  "syntax": "kde2d(x, y, h, n = 25, lims = c(range(x), range(y)))",
  "description": "二次元カーネル密度推定を行います。",
  "example": "kde2d(c(1, 2, 3, 2), c(2, 3, 4, 3), n = 10)",
  "caution": "戻り値のリストは、アプリの表示規約により list(名前 = 値, ...) の再構成可能な式の形で表示されます。",
  "status": "supported"
 },
 {
  "name": "lda",
  "category": "MASSパッケージ",
  "syntax": "lda(x, ...)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lda.default",
  "category": "MASSパッケージ",
  "syntax": "lda.default(x, grouping, prior = proportions, tol = 1e-04, method = c(\"moment\", \"mle\", \"mve\", \"t\"), CV = FALSE, nu = 5, ...)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lda.data.frame",
  "category": "MASSパッケージ",
  "syntax": "lda.data.frame(x, ...)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lda.formula",
  "category": "MASSパッケージ",
  "syntax": "lda.formula(formula, data, ..., subset, na.action)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lda.matrix",
  "category": "MASSパッケージ",
  "syntax": "lda.matrix(x, grouping, ..., subset, na.action)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "model.frame.lda",
  "category": "MASSパッケージ",
  "syntax": "model.frame.lda(formula, ...)",
  "description": "線形判別分析（LDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.lda",
  "category": "MASSパッケージ",
  "syntax": "print.lda(x, ...)",
  "description": "「Linear Discriminant Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef.lda",
  "category": "MASSパッケージ",
  "syntax": "coef.lda(object, ...)",
  "description": "「Linear Discriminant Analysis」に関する 係数の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "Iris <- data.frame(rbind(iris3[,,1], iris3[,,2], iris3[,,3]),\n                   Sp = rep(c(\"s\",\"c\",\"v\"), rep(50,3)))\ntrain <- sample(1:150, 75)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ldahist",
  "category": "MASSパッケージ",
  "syntax": "ldahist(data, g, nbins = 25, h, x0 = -h/1000, breaks, xlim = range(breaks), ymax = 0, width, type = c(\"histogram\", \"density\", \"both\"), sep = (type != \"density\"), col = 5L, xlab = deparse(substitute(data)), bty = \"n\", ...)",
  "description": "LDA の線形判別量のヒストグラムを作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "ldahist(data)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "leuk",
  "category": "MASSパッケージ",
  "syntax": "leuk",
  "description": "「Survival Times and White Blood Counts for Leukaemia Patients」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "plot(survfit(Surv(time) ~ ag, data = leuk), lty = 2:3, col = 2:3)\nleuk.cox <- coxph(Surv(time) ~ ag + log(wbc), leuk)\nsummary(leuk.cox)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lm.gls",
  "category": "MASSパッケージ",
  "syntax": "lm.gls(formula, data, W, subset, na.action, inverse = FALSE, method = \"qr\", model = FALSE, x = FALSE, y = FALSE, contrasts = NULL, ...)",
  "description": "一般化最小二乗法（相関・分散構造を指定）で線形モデルを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "lm.gls(formula)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lm.ridge",
  "category": "MASSパッケージ",
  "syntax": "lm.ridge(formula, data, subset, na.action, lambda = 0, model = FALSE, x = FALSE, y = FALSE, contrasts = NULL, ...)",
  "description": "リッジ回帰を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "longley # not the same as the S-PLUS dataset\nnames(longley)[1] <- \"y\"\nlm.ridge(y ~ ., longley)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.ridgelm",
  "category": "MASSパッケージ",
  "syntax": "plot.ridgelm(x, ...)",
  "description": "「Ridge Regression」に関する 作図を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "longley # not the same as the S-PLUS dataset\nnames(longley)[1] <- \"y\"\nlm.ridge(y ~ ., longley)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.ridgelm",
  "category": "MASSパッケージ",
  "syntax": "print.ridgelm(x, ...)",
  "description": "「Ridge Regression」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "longley # not the same as the S-PLUS dataset\nnames(longley)[1] <- \"y\"\nlm.ridge(y ~ ., longley)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "select",
  "category": "MASSパッケージ",
  "syntax": "select(obj)",
  "description": "リッジ回帰を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "longley # not the same as the S-PLUS dataset\nnames(longley)[1] <- \"y\"\nlm.ridge(y ~ ., longley)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "select.ridgelm",
  "category": "MASSパッケージ",
  "syntax": "select.ridgelm(obj)",
  "description": "リッジ回帰を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "longley # not the same as the S-PLUS dataset\nnames(longley)[1] <- \"y\"\nlm.ridge(y ~ ., longley)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loglm",
  "category": "MASSパッケージ",
  "syntax": "loglm(formula, data, subset, na.action, ...)",
  "description": "対数線形モデルを反復比例当てはめで当てはめます。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、対数線形モデルの反復比例適合（IPF）計算が未実装のため",
  "example": "sapply(minn38, function(x) length(levels(x)))\nminn38a <- xtabs(f ~ ., minn38)\nfm <- loglm(~ 1 + 2 + 3 + 4, minn38a)  # numerals as names.",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loglm1",
  "category": "MASSパッケージ",
  "syntax": "loglm1(formula, data, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Fit Log-Linear Models by Iterative Proportional Scaling -- Internal function」です。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、対数線形モデルの反復比例適合（IPF）計算が未実装のため",
  "example": "loglm1(formula)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loglm1.xtabs",
  "category": "MASSパッケージ",
  "syntax": "loglm1.xtabs(formula, data, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Fit Log-Linear Models by Iterative Proportional Scaling -- Internal function」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "loglm1.xtabs(formula)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loglm1.data.frame",
  "category": "MASSパッケージ",
  "syntax": "loglm1.data.frame(formula, data, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Fit Log-Linear Models by Iterative Proportional Scaling -- Internal function」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "loglm1.data.frame(formula)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loglm1.default",
  "category": "MASSパッケージ",
  "syntax": "loglm1.default(formula, data, start = rep(1, length(data)), fitted = FALSE, keep.frequencies = fitted, param = TRUE, eps = 1/10, iter = 40, print = FALSE, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Fit Log-Linear Models by Iterative Proportional Scaling -- Internal function」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "loglm1.default(formula)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logtrans",
  "category": "MASSパッケージ",
  "syntax": "logtrans(object, ...)",
  "description": "対数変換の Box-Cox 型プロファイル尤度を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "logtrans(Days ~ Age*Sex*Eth*Lrn, data = quine,\n         alpha = seq(0.75, 6.5, length.out = 20))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logtrans.formula",
  "category": "MASSパッケージ",
  "syntax": "logtrans.formula(object, data, ...)",
  "description": "対数変換の Box-Cox 型プロファイル尤度を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "logtrans(Days ~ Age*Sex*Eth*Lrn, data = quine,\n         alpha = seq(0.75, 6.5, length.out = 20))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logtrans.lm",
  "category": "MASSパッケージ",
  "syntax": "logtrans.lm(object, ...)",
  "description": "対数変換の Box-Cox 型プロファイル尤度を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "logtrans(Days ~ Age*Sex*Eth*Lrn, data = quine,\n         alpha = seq(0.75, 6.5, length.out = 20))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logtrans.default",
  "category": "MASSパッケージ",
  "syntax": "logtrans.default(object, ..., alpha = seq(0.5, 6, by = 0.25) - min(y), plotit = TRUE, interp = (plotit && (m < 100)), xlab = \"alpha\", ylab = \"log Likelihood\")",
  "description": "対数変換の Box-Cox 型プロファイル尤度を求めます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "logtrans(Days ~ Age*Sex*Eth*Lrn, data = quine,\n         alpha = seq(0.75, 6.5, length.out = 20))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lqs",
  "category": "MASSパッケージ",
  "syntax": "lqs(x, ...)",
  "description": "高ブレークダウンのロバスト回帰（LMS／LTS 等）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123) # make reproducible\nlqs(stack.loss ~ ., data = stackloss)\nlqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lqs.formula",
  "category": "MASSパッケージ",
  "syntax": "lqs.formula(formula, data, ..., method = c(\"lts\", \"lqs\", \"lms\", \"S\", \"model.frame\"), subset, na.action, model = TRUE, x.ret = FALSE, y.ret = FALSE, contrasts = NULL)",
  "description": "高ブレークダウンのロバスト回帰（LMS／LTS 等）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123) # make reproducible\nlqs(stack.loss ~ ., data = stackloss)\nlqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lqs.default",
  "category": "MASSパッケージ",
  "syntax": "lqs.default(x, y, intercept = TRUE, method = c(\"lts\", \"lqs\", \"lms\", \"S\"), quantile, control = lqs.control(...), k0 = 1.548, seed, ...)",
  "description": "高ブレークダウンのロバスト回帰（LMS／LTS 等）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123) # make reproducible\nlqs(stack.loss ~ ., data = stackloss)\nlqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lmsreg",
  "category": "MASSパッケージ",
  "syntax": "lmsreg(...)",
  "description": "高ブレークダウンのロバスト回帰（LMS／LTS 等）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123) # make reproducible\nlqs(stack.loss ~ ., data = stackloss)\nlqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ltsreg",
  "category": "MASSパッケージ",
  "syntax": "ltsreg(...)",
  "description": "高ブレークダウンのロバスト回帰（LMS／LTS 等）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123) # make reproducible\nlqs(stack.loss ~ ., data = stackloss)\nlqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mammals",
  "category": "MASSパッケージ",
  "syntax": "mammals",
  "description": "「Brain and Body Weights for 62 Species of Land Mammals」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "mammals",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mca",
  "category": "MASSパッケージ",
  "syntax": "mca(df, nf = 2, abbrev = FALSE)",
  "description": "多重コレスポンデンス分析を行います。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、対応分析の計算（指示行列の特異値分解を含む）が未実装のため",
  "example": "farms.mca <- mca(farms, abbrev=TRUE)\nfarms.mca\nplot(farms.mca)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.mca",
  "category": "MASSパッケージ",
  "syntax": "print.mca(x, ...)",
  "description": "「Multiple Correspondence Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "farms.mca <- mca(farms, abbrev=TRUE)\nfarms.mca\nplot(farms.mca)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcycle",
  "category": "MASSパッケージ",
  "syntax": "mcycle",
  "description": "「Data from a Simulated Motorcycle Accident」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "mcycle",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "menarche",
  "category": "MASSパッケージ",
  "syntax": "menarche",
  "description": "「Age of Menarche in Warsaw」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "mprob <- glm(cbind(Menarche, Total - Menarche) ~ Age,\n             binomial(link = probit), data = menarche)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "michelson",
  "category": "MASSパッケージ",
  "syntax": "michelson",
  "description": "「Michelson's Speed of Light Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "michelson",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "minn38",
  "category": "MASSパッケージ",
  "syntax": "minn38",
  "description": "「Minnesota High School Graduates of 1938」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "minn38",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "motors",
  "category": "MASSパッケージ",
  "syntax": "motors",
  "description": "「Accelerated Life Testing of Motorettes」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "plot(survfit(Surv(time, cens) ~ factor(temp), motors), conf.int = FALSE)\nmotor.wei <- survreg(Surv(time, cens) ~ temp, motors)\nsummary(motor.wei)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "muscle",
  "category": "MASSパッケージ",
  "syntax": "muscle",
  "description": "「Effect of Calcium Chloride on Muscle Contraction in Rat Hearts」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "A <- model.matrix(~ Strip - 1, data=muscle)\nrats.nls1 <- nls(log(Length) ~ cbind(A, rho^Conc),\n   data = muscle, start = c(rho=0.1), algorithm=\"plinear\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mvrnorm",
  "category": "MASSパッケージ",
  "syntax": "mvrnorm(n = 1, mu, Sigma, tol = 1e-06, empirical = FALSE, EISPACK = FALSE)",
  "description": "多変量正規分布から乱数を生成します。【未対応の理由】乱数生成と、共分散行列の固有値分解を前提とするため",
  "example": "Sigma <- matrix(c(10,3,3,2),2,2)\nSigma\nvar(mvrnorm(n = 1000, rep(0, 2), Sigma))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "negative.binomial",
  "category": "MASSパッケージ",
  "syntax": "negative.binomial(theta = stop(\"'theta' must be specified\"), link = \"log\")",
  "description": "負の二項分布の glm ファミリオブジェクトを作ります。【未対応の理由】family オブジェクト（リンク関数等の関数値を含むリスト）を生成するため、関数値を値モデルで表せないため",
  "example": "glm(Days ~ .^4, family = negative.binomial(2), data = quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "newcomb",
  "category": "MASSパッケージ",
  "syntax": "newcomb",
  "description": "「Newcomb's Measurements of the Passage Time of Light」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "newcomb",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nlschools",
  "category": "MASSパッケージ",
  "syntax": "nlschools",
  "description": "「Eighth-Grade Pupils in the Netherlands」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "op <- options(digits=5)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "npk",
  "category": "MASSパッケージ",
  "syntax": "npk",
  "description": "「Classical N, P, K Factorial Experiment」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "options(contrasts = c(\"contr.sum\", \"contr.poly\"))\nnpk.aov <- aov(yield ~ block + N*P*K, npk)\nnpk.aov",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "npr1",
  "category": "MASSパッケージ",
  "syntax": "npr1",
  "description": "「US Naval Petroleum Reserve No. 1 data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "npr1",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "oats",
  "category": "MASSパッケージ",
  "syntax": "oats",
  "description": "「Data from an Oats Field Trial」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "oats$Nf <- ordered(oats$N, levels = sort(levels(oats$N)))\noats.aov <- aov(Y ~ Nf*V + Error(B/V), data = oats, qr = TRUE)\nsummary(oats.aov)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "painters",
  "category": "MASSパッケージ",
  "syntax": "painters",
  "description": "「The Painter's Data of de Piles」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "painters",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pairs.lda",
  "category": "MASSパッケージ",
  "syntax": "pairs.lda(x, labels = colnames(x), panel = panel.lda, dimen, abbrev = FALSE, ..., cex = 0.7, type = c(\"std\", \"trellis\"))",
  "description": "MASS パッケージの関数で、公式見出しは「Produce Pairwise Scatterplots from an 'lda' Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "pairs.lda(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parcoord",
  "category": "MASSパッケージ",
  "syntax": "parcoord(x, col = 1, lty = 1, var.label = FALSE, ...)",
  "description": "平行座標プロットを作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "parcoord(state.x77[, c(7, 4, 6, 2, 5, 3)])\nir <- rbind(iris3[,,1], iris3[,,2], iris3[,,3])\nparcoord(log(ir)[, c(3, 4, 2, 1)], col = 1 + (0:149)%/%50)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "petrol",
  "category": "MASSパッケージ",
  "syntax": "petrol",
  "description": "「N. L. Prater's Petrol Refinery Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "Petrol <- petrol",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "phones",
  "category": "MASSパッケージ",
  "syntax": "phones",
  "description": "「Belgium Phone Calls 1950-1973」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "phones",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.lda",
  "category": "MASSパッケージ",
  "syntax": "plot.lda(x, panel = panel.lda, ..., cex = 0.7, dimen, abbrev = FALSE, xlab = \"LD1\", ylab = \"LD2\")",
  "description": "MASS パッケージの関数で、公式見出しは「Plot Method for Class 'lda'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "plot.lda(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.mca",
  "category": "MASSパッケージ",
  "syntax": "plot.mca(x, rows = TRUE, col, cex = par(\"cex\"), ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Plot Method for Objects of Class 'mca'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "plot(mca(farms, abbrev = TRUE))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "polr",
  "category": "MASSパッケージ",
  "syntax": "polr(formula, data, weights, start, ..., subset, na.action, contrasts = NULL, Hess = FALSE, model = TRUE, method = c(\"logistic\", \"probit\", \"loglog\", \"cloglog\", \"cauchit\"))",
  "description": "順序ロジット／プロビットモデル（比例オッズモデル）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nhouse.plr <- polr(Sat ~ Infl + Type + Cont, weights = Freq, data = housing)\nhouse.plr",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.glmmPQL",
  "category": "MASSパッケージ",
  "syntax": "predict.glmmPQL(object, newdata = NULL, type = c(\"link\", \"response\"), level = Q, na.action = na.pass, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Predict Method for glmmPQL Fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "fit <- glmmPQL(y ~ trt + I(week > 2), random = ~1 |  ID,\n               family = binomial, data = bacteria)\npredict(fit, bacteria, level = 0, type=\"response\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.lda",
  "category": "MASSパッケージ",
  "syntax": "predict.lda(object, newdata, prior = object$prior, dimen, method = c(\"plug-in\", \"predictive\", \"debiased\"), ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Classify Multivariate Observations by Linear Discrimination」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.lqs",
  "category": "MASSパッケージ",
  "syntax": "predict.lqs(object, newdata, na.action = na.pass, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Predict from an lqs Fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(123)\nfm <- lqs(stack.loss ~ ., data = stackloss, method = \"S\", nsamp = \"exact\")\npredict(fm, stackloss)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.mca",
  "category": "MASSパッケージ",
  "syntax": "predict.mca(object, newdata, type = c(\"row\", \"factor\"), ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Predict Method for Class 'mca'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "predict.mca(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.qda",
  "category": "MASSパッケージ",
  "syntax": "predict.qda(object, newdata, prior = object$prior, method = c(\"plug-in\", \"predictive\", \"debiased\", \"looCV\"), ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Classify from Quadratic Discriminant Analysis」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "qda",
  "category": "MASSパッケージ",
  "syntax": "qda(x, ...)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "qda.data.frame",
  "category": "MASSパッケージ",
  "syntax": "qda.data.frame(x, ...)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "qda.default",
  "category": "MASSパッケージ",
  "syntax": "qda.default(x, grouping, prior = proportions, method = c(\"moment\", \"mle\", \"mve\", \"t\"), CV = FALSE, nu = 5, ...)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "qda.formula",
  "category": "MASSパッケージ",
  "syntax": "qda.formula(formula, data, ..., subset, na.action)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "qda.matrix",
  "category": "MASSパッケージ",
  "syntax": "qda.matrix(x, grouping, ..., subset, na.action)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "model.frame.qda",
  "category": "MASSパッケージ",
  "syntax": "model.frame.qda(formula, ...)",
  "description": "二次判別分析（QDA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.qda",
  "category": "MASSパッケージ",
  "syntax": "print.qda(x, ...)",
  "description": "「Quadratic Discriminant Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "quine",
  "category": "MASSパッケージ",
  "syntax": "quine",
  "description": "「Absenteeism from School in Rural New South Wales」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "quine",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rational",
  "category": "MASSパッケージ",
  "syntax": "rational(x, cycles = 10, max.denominator = 2000, ...)",
  "description": "10進数を連分数近似で有理数に丸め、その数値を返します。",
  "example": "rational(c(0.5, 0.3333333, 0.125))",
  "caution": "cycles と max.denominator で連分数近似の打ち切りを制御します。",
  "status": "supported"
 },
 {
  "name": ".rat",
  "category": "MASSパッケージ",
  "syntax": ".rat(x, cycles = 10, max.denominator = 2000)",
  "description": "MASS パッケージの関数で、公式見出しは「Rational Approximation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "X <- matrix(runif(25), 5, 5)\nzapsmall(solve(X, X/5)) # print near-zeroes as zero\nrational(solve(X, X/5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "renumerate",
  "category": "MASSパッケージ",
  "syntax": "renumerate(x)",
  "description": "数式中の連番を項名に戻します（denumerate の逆）。【未対応の理由】数式オブジェクトを値モデルで表せないため",
  "example": "denumerate(~(1+2+3)^3 + a/b)\nrenumerate(.Last.value)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "renumerate.formula",
  "category": "MASSパッケージ",
  "syntax": "renumerate.formula(x)",
  "description": "数式中の連番を項名に戻します（denumerate の逆）。【未対応の理由】数式オブジェクトを値モデルで表せないため",
  "example": "denumerate(~(1+2+3)^3 + a/b)\nrenumerate(.Last.value)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rlm",
  "category": "MASSパッケージ",
  "syntax": "rlm(x, ...)",
  "description": "M推定によるロバスト線形モデルを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(stack.loss ~ ., stackloss))\nrlm(stack.loss ~ ., stackloss, psi = psi.hampel, init = \"lts\")\nrlm(stack.loss ~ ., stackloss, psi = psi.bisquare)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rlm.default",
  "category": "MASSパッケージ",
  "syntax": "rlm.default(x, y, weights, ..., w = rep(1, nrow(x)), init = \"ls\", psi = psi.huber, scale.est = c(\"MAD\", \"Huber\", \"proposal 2\"), k2 = 1.345, method = c(\"M\", \"MM\"), wt.method = c(\"inv.var\", \"case\"), maxit = 20, acc = 1e-04, test.vec = \"resid\", lqs.control = NULL)",
  "description": "M推定によるロバスト線形モデルを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(stack.loss ~ ., stackloss))\nrlm(stack.loss ~ ., stackloss, psi = psi.hampel, init = \"lts\")\nrlm(stack.loss ~ ., stackloss, psi = psi.bisquare)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rlm.formula",
  "category": "MASSパッケージ",
  "syntax": "rlm.formula(formula, data, weights, ..., subset, na.action, method = c(\"M\", \"MM\", \"model.frame\"), wt.method = c(\"inv.var\", \"case\"), model = TRUE, x.ret = TRUE, y.ret = FALSE, contrasts = NULL)",
  "description": "M推定によるロバスト線形モデルを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(stack.loss ~ ., stackloss))\nrlm(stack.loss ~ ., stackloss, psi = psi.hampel, init = \"lts\")\nrlm(stack.loss ~ ., stackloss, psi = psi.bisquare)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.rlm",
  "category": "MASSパッケージ",
  "syntax": "print.rlm(x, ...)",
  "description": "「Robust Fitting of Linear Models」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(stack.loss ~ ., stackloss))\nrlm(stack.loss ~ ., stackloss, psi = psi.hampel, init = \"lts\")\nrlm(stack.loss ~ ., stackloss, psi = psi.bisquare)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.rlm",
  "category": "MASSパッケージ",
  "syntax": "predict.rlm(object, newdata = NULL, scale = NULL, ...)",
  "description": "「Robust Fitting of Linear Models」に関する 予測を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(stack.loss ~ ., stackloss))\nrlm(stack.loss ~ ., stackloss, psi = psi.hampel, init = \"lts\")\nrlm(stack.loss ~ ., stackloss, psi = psi.bisquare)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "psi.bisquare",
  "category": "MASSパッケージ",
  "syntax": "psi.bisquare(u, c = 4.685, deriv = 0)",
  "description": "Tukey の biweight（bisquare）psi 関数またはその導関数を計算します。",
  "example": "psi.bisquare(c(-3, -1, 0, 1, 3))",
  "caution": "deriv = 1 で導関数を返します。",
  "status": "supported"
 },
 {
  "name": "psi.hampel",
  "category": "MASSパッケージ",
  "syntax": "psi.hampel(u, a = 2, b = 4, c = 8, deriv = 0)",
  "description": "Hampel の3区間 psi 関数またはその導関数を計算します。",
  "example": "psi.hampel(c(-3, -1, 0, 1, 3))",
  "caution": "deriv = 1 で導関数を返します。",
  "status": "supported"
 },
 {
  "name": "psi.huber",
  "category": "MASSパッケージ",
  "syntax": "psi.huber(u, k = 1.345, deriv = 0)",
  "description": "Huber の psi 関数（ロバスト推定で使う重み、deriv = 0）またはその導関数（deriv = 1）を計算します。",
  "example": "psi.huber(c(-3, -1, 0, 1, 3))",
  "caution": "deriv = 1 では導関数として論理値（|u| <= k）を返します。",
  "status": "supported"
 },
 {
  "name": "rms.curv",
  "category": "MASSパッケージ",
  "syntax": "rms.curv(obj)",
  "description": "MASS パッケージの関数で、公式見出しは「Relative Curvature Measures for Non-Linear Regression」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "mmcurve <- deriv3(~ Vm * conc/(K + conc), c(\"Vm\", \"K\"),\n                  function(Vm, K, conc) NULL)\nTreated <- Puromycin[Puromycin$state == \"treated\", ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.rms.curv",
  "category": "MASSパッケージ",
  "syntax": "print.rms.curv(x, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Relative Curvature Measures for Non-Linear Regression」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "mmcurve <- deriv3(~ Vm * conc/(K + conc), c(\"Vm\", \"K\"),\n                  function(Vm, K, conc) NULL)\nTreated <- Puromycin[Puromycin$state == \"treated\", ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rnegbin",
  "category": "MASSパッケージ",
  "syntax": "rnegbin(n, mu = n, theta = stop(\"'theta' must be specified\"))",
  "description": "負の二項分布から乱数を生成します。値は実行時に決まります（mu が平均、theta が分散パラメータ）。",
  "example": "rnegbin(5, mu = 10, theta = 2)",
  "caution": "mu を省略すると n が使われます。theta は必須です。",
  "status": "supported"
 },
 {
  "name": "road",
  "category": "MASSパッケージ",
  "syntax": "road",
  "description": "「Road Accident Deaths in US States」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "road",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rotifer",
  "category": "MASSパッケージ",
  "syntax": "rotifer",
  "description": "「Numbers of Rotifers by Fluid Density」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "rotifer",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sammon",
  "category": "MASSパッケージ",
  "syntax": "sammon(d, y = cmdscale(d, k), k = 2, niter = 100, trace = TRUE, magic = 0.2, tol = 1e-04)",
  "description": "MASS パッケージの関数で、公式見出しは「Sammon's Non-Linear Mapping」です。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、非計量MDSの反復最適化（応力の単調回帰と配置の更新）が未実装のため",
  "example": "swiss.x <- as.matrix(swiss[, -1])\nswiss.sam <- sammon(dist(swiss.x))\nplot(swiss.sam$points, type = \"n\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ships",
  "category": "MASSパッケージ",
  "syntax": "ships",
  "description": "「Ships Damage Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "ships",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "shoes",
  "category": "MASSパッケージ",
  "syntax": "shoes",
  "description": "「Shoe wear data of Box, Hunter and Hunter」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "shoes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "shrimp",
  "category": "MASSパッケージ",
  "syntax": "shrimp",
  "description": "「Percentage of Shrimp in Shrimp Cocktail」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "shrimp",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "shuttle",
  "category": "MASSパッケージ",
  "syntax": "shuttle",
  "description": "「Space Shuttle Autolander Problem」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "shuttle",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "snails",
  "category": "MASSパッケージ",
  "syntax": "snails",
  "description": "「Snail Mortality Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "snails",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stdres",
  "category": "MASSパッケージ",
  "syntax": "stdres(object)",
  "description": "MASS パッケージの関数で、公式見出しは「Extract Standardized Residuals from a Linear Model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "stdres(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "steam",
  "category": "MASSパッケージ",
  "syntax": "steam",
  "description": "「The Saturated Steam Pressure Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "steam",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stepAIC",
  "category": "MASSパッケージ",
  "syntax": "stepAIC(object, scope, scale = 0, direction = c(\"both\", \"backward\", \"forward\"), trace = 1, keep = NULL, steps = 1000, use.start = FALSE, k = 2, ...)",
  "description": "AIC に基づくステップワイズなモデル選択を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "extractAIC.gls",
  "category": "MASSパッケージ",
  "syntax": "extractAIC.gls(...)",
  "description": "「Choose a model by AIC in a Stepwise Algorithm」に関する AIC の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "terms.gls",
  "category": "MASSパッケージ",
  "syntax": "terms.gls(...)",
  "description": "「Choose a model by AIC in a Stepwise Algorithm」に関する 項の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "extractAIC.lme",
  "category": "MASSパッケージ",
  "syntax": "extractAIC.lme(...)",
  "description": "「Choose a model by AIC in a Stepwise Algorithm」に関する AIC の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "terms.lme",
  "category": "MASSパッケージ",
  "syntax": "terms.lme(...)",
  "description": "「Choose a model by AIC in a Stepwise Algorithm」に関する 項の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "quine.hi <- aov(log(Days + 2.5) ~ .^4, quine)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stormer",
  "category": "MASSパッケージ",
  "syntax": "stormer",
  "description": "「The Stormer Viscometer Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "stormer",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "studres",
  "category": "MASSパッケージ",
  "syntax": "studres(object)",
  "description": "MASS パッケージの関数で、公式見出しは「Extract Studentized Residuals from a Linear Model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "studres(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.loglm",
  "category": "MASSパッケージ",
  "syntax": "summary.loglm(object, fitted = FALSE, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'loglm'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary.loglm(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.loglm",
  "category": "MASSパッケージ",
  "syntax": "print.summary.loglm(x, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'loglm'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.summary.loglm(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.negbin",
  "category": "MASSパッケージ",
  "syntax": "summary.negbin(object, dispersion = 1, correlation = FALSE, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'negbin'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(glm.nb(Days ~ Eth*Age*Lrn*Sex, quine, link = log))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.negbin",
  "category": "MASSパッケージ",
  "syntax": "print.summary.negbin(x, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'negbin'」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(glm.nb(Days ~ Eth*Age*Lrn*Sex, quine, link = log))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.rlm",
  "category": "MASSパッケージ",
  "syntax": "summary.rlm(object, method = c(\"XtX\", \"XtWX\"), correlation = FALSE, ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method for Robust Linear Models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(calls ~ year, data = phones, maxit = 50))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.rlm",
  "category": "MASSパッケージ",
  "syntax": "print.summary.rlm(x, digits = max(3, .Options$digits - 3), ...)",
  "description": "MASS パッケージの関数で、公式見出しは「Summary Method for Robust Linear Models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(rlm(calls ~ year, data = phones, maxit = 50))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "survey",
  "category": "MASSパッケージ",
  "syntax": "survey",
  "description": "「Student Survey Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "survey",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "synth.tr",
  "category": "MASSパッケージ",
  "syntax": "synth.tr",
  "description": "「Synthetic Classification Problem」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "synth.tr",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "synth.te",
  "category": "MASSパッケージ",
  "syntax": "synth.te",
  "description": "「Synthetic Classification Problem」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "synth.te",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "theta.md",
  "category": "MASSパッケージ",
  "syntax": "theta.md(y, mu, dfr, weights, limit = 20, eps = .Machine$double.eps^0.25)",
  "description": "負の二項分布の分散パラメータ theta を、逸脱度（deviance）に基づく方法で推定します。",
  "example": "theta.md(c(2, 3, 0, 5, 1), mu = rep(2.2, 5), dfr = 4)",
  "caution": "推定値が0で切り捨てられた場合は警告が出ます。",
  "status": "supported"
 },
 {
  "name": "theta.ml",
  "category": "MASSパッケージ",
  "syntax": "theta.ml(y, mu, n = sum(weights), weights, limit = 10, eps = .Machine$double.eps^0.25, trace = FALSE)",
  "description": "負の二項分布の分散パラメータ theta を最尤法で推定します（y は観測値、mu は平均、反復でスコアを解きます）。",
  "example": "theta.ml(c(2, 3, 0, 5, 1), mu = rep(2.2, 5))",
  "caution": "戻り値に属性（SE・warn）は付きません（数値のみを返します）。",
  "status": "supported"
 },
 {
  "name": "theta.mm",
  "category": "MASSパッケージ",
  "syntax": "theta.mm(y, mu, dfr, weights, limit = 10, eps = .Machine$double.eps^0.25)",
  "description": "負の二項分布の分散パラメータ theta をモーメント法で推定します。",
  "example": "theta.mm(c(2, 3, 0, 5, 1), mu = rep(2.2, 5), dfr = 4)",
  "caution": "推定値が0で切り捨てられた場合は警告が出ます。",
  "status": "supported"
 },
 {
  "name": "topo",
  "category": "MASSパッケージ",
  "syntax": "topo",
  "description": "「Spatial Topographic Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "topo",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "truehist",
  "category": "MASSパッケージ",
  "syntax": "truehist(data, nbins = \"Scott\", h, x0 = -h/1000, breaks, prob = TRUE, xlim = range(breaks), ymax = max(est), col = \"cyan\", xlab = deparse(substitute(data)), bty = \"n\", ...)",
  "description": "真のヒストグラム（面積が1になる密度スケール）を作図します。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "truehist(data)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ucv",
  "category": "MASSパッケージ",
  "syntax": "ucv(x, nb = 1000, lower = 0.1 * hmax, upper = hmax)",
  "description": "カーネル密度推定のバンド幅を、不偏交差検証（UCV: unbiased cross-validation）で選択します。",
  "example": "ucv(c(1, 2, 3, 4, 5, 6, 7, 8))",
  "caution": "ビン数 nb の既定は 1000 です。最小値が区間の端にある場合は警告が出ます。",
  "status": "supported"
 },
 {
  "name": "waders",
  "category": "MASSパッケージ",
  "syntax": "waders",
  "description": "「Counts of Waders at 15 Sites in South Africa」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "plot(corresp(waders, nf=2))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "whiteside",
  "category": "MASSパッケージ",
  "syntax": "whiteside",
  "description": "「House Insulation: Whiteside's Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "whiteside",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "width.SJ",
  "category": "MASSパッケージ",
  "syntax": "width.SJ(x, nb = 1000, lower = 0.1 * hmax, upper = hmax, method = c(\"ste\", \"dpi\"))",
  "description": "カーネル密度推定のバンド幅を Sheather-Jones のプラグイン法で選択します。",
  "example": "width.SJ(c(1, 2, 3, 4, 5, 6, 7, 8), method = \"dpi\")",
  "caution": "method = \"dpi\"（直接プラグイン）も選べます。既定は \"ste\"（方程式を解く方法）です。",
  "status": "supported"
 },
 {
  "name": "write.matrix",
  "category": "MASSパッケージ",
  "syntax": "write.matrix(x, file = \"\", sep = \" \", blocksize)",
  "description": "行列をファイルへ書き出します。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "write.matrix(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "wtloss",
  "category": "MASSパッケージ",
  "syntax": "wtloss",
  "description": "「Weight Loss Data from an Obese Patient」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "wtloss.fm <- nls(Weight ~ b0 + b1*2^(-Days/th),\n    data = wtloss, start = list(b0=90, b1=95, th=120))\nwtloss.fm",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "SOM",
  "category": "classパッケージ",
  "syntax": "SOM(data, grid = somgrid(), rlen = 10000, alpha = seq(0.05, 0, length.out = rlen), radii = seq(4, 1, length.out = rlen), init)",
  "description": "自己組織化マップ（SOM）を学習します。【未対応の理由】自己組織化マップの学習（勝者ユニットの反復更新）が未実装であり、結果オブジェクトも前提とするため",
  "example": "lcrabs <- log(crabs[, 4:8])\ncrabs.grp <- factor(c(\"B\", \"b\", \"O\", \"o\")[rep(1:4, rep(50,4))])\ngr <- somgrid(topo = \"hexagonal\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "batchSOM",
  "category": "classパッケージ",
  "syntax": "batchSOM(data, grid = somgrid(), radii, init)",
  "description": "バッチ版の自己組織化マップを学習します。【未対応の理由】自己組織化マップの学習（勝者ユニットの反復更新）が未実装であり、結果オブジェクトも前提とするため",
  "example": "lcrabs <- log(crabs[, 4:8])\ncrabs.grp <- factor(c(\"B\", \"b\", \"O\", \"o\")[rep(1:4, rep(50,4))])\ngr <- somgrid(topo = \"hexagonal\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "condense",
  "category": "classパッケージ",
  "syntax": "condense(train, class, store = sample(seq(n), 1), trace = TRUE)",
  "description": "凝縮近傍法で学習集合を圧縮します。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "knn",
  "category": "classパッケージ",
  "syntax": "knn(train, test, cl, k = 1, l = 0, prob = FALSE, use.all = TRUE)",
  "description": "k 近傍法による分類を行います。【未対応の理由】分類ラベルとして因子（factor）を返し、値モデルに因子型が無いため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "knn.cv",
  "category": "classパッケージ",
  "syntax": "knn.cv(train, cl, k = 1, l = 0, prob = FALSE, use.all = TRUE)",
  "description": "k 近傍法の交差検証による分類を行います。【未対応の理由】分類ラベルとして因子（factor）を返し、値モデルに因子型が無いため",
  "example": "train <- rbind(iris3[,,1], iris3[,,2], iris3[,,3])\ncl <- factor(c(rep(\"s\",50), rep(\"c\",50), rep(\"v\",50)))\nknn.cv(train, cl, k = 3, prob = TRUE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "knn1",
  "category": "classパッケージ",
  "syntax": "knn1(train, test, cl)",
  "description": "1 近傍法による分類を行います。【未対応の理由】分類ラベルとして因子（factor）を返し、値モデルに因子型が無いため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lvq1",
  "category": "classパッケージ",
  "syntax": "lvq1(x, cl, codebk, niter = 100 * nrow(codebk$x), alpha = 0.03)",
  "description": "class パッケージの関数で、公式見出しは「Learning Vector Quantization 1」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lvq2",
  "category": "classパッケージ",
  "syntax": "lvq2(x, cl, codebk, niter = 100 * nrow(codebk$x), alpha = 0.03, win = 0.3)",
  "description": "class パッケージの関数で、公式見出しは「Learning Vector Quantization 2.1」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lvq3",
  "category": "classパッケージ",
  "syntax": "lvq3(x, cl, codebk, niter = 100 * nrow(codebk$x), alpha = 0.03, win = 0.3, epsilon = 0.1)",
  "description": "class パッケージの関数で、公式見出しは「Learning Vector Quantization 3」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lvqinit",
  "category": "classパッケージ",
  "syntax": "lvqinit(x, cl, size, prior, k = 5)",
  "description": "class パッケージの関数で、公式見出しは「Initialize a LVQ Codebook」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lvqtest",
  "category": "classパッケージ",
  "syntax": "lvqtest(codebk, test)",
  "description": "class パッケージの関数で、公式見出しは「Classify Test Set from LVQ Codebook」です。【未対応の理由】分類ラベルとして因子（factor）を返し、値モデルに因子型が無いため",
  "example": "function(codebk, test) knn1(codebk$x, test, codebk$cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "multiedit",
  "category": "classパッケージ",
  "syntax": "multiedit(x, class, k = 1, V = 3, I = 5, trace = TRUE)",
  "description": "class パッケージの関数で、公式見出しは「Multiedit for k-NN Classifier」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "tr <- sample(1:50, 25)\ntrain <- rbind(iris3[tr,,1], iris3[tr,,2], iris3[tr,,3])\ntest <- rbind(iris3[-tr,,1], iris3[-tr,,2], iris3[-tr,,3])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "olvq1",
  "category": "classパッケージ",
  "syntax": "olvq1(x, cl, codebk, niter = 40 * nrow(codebk$x), alpha = 0.3)",
  "description": "class パッケージの関数で、公式見出しは「Optimized Learning Vector Quantization 1」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "reduce.nn",
  "category": "classパッケージ",
  "syntax": "reduce.nn(train, ind, class)",
  "description": "class パッケージの関数で、公式見出しは「Reduce Training Set for a k-NN Classifier」です。【未対応の理由】学習済みコードブック（属性つき行列オブジェクト）を生成・更新するため",
  "example": "train <- rbind(iris3[1:25,,1], iris3[1:25,,2], iris3[1:25,,3])\ntest <- rbind(iris3[26:50,,1], iris3[26:50,,2], iris3[26:50,,3])\ncl <- factor(c(rep(\"s\",25), rep(\"c\",25), rep(\"v\",25)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "somgrid",
  "category": "classパッケージ",
  "syntax": "somgrid(xdim = 8, ydim = 6, topo = c(\"rectangular\", \"hexagonal\"))",
  "description": "SOM の格子（グリッド）オブジェクトを作ります。【未対応の理由】SOM の格子オブジェクト（somgrid クラス）を生成・前提とするため、その学習系が未実装のため",
  "example": "somgrid(xdim)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.somgrid",
  "category": "classパッケージ",
  "syntax": "plot.somgrid(x, type = \"p\", ...)",
  "description": "「Plot SOM Fits」に関する 作図を行う S3 メソッドです。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "plot.somgrid(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.SOM",
  "category": "classパッケージ",
  "syntax": "plot.SOM(x, ...)",
  "description": "「Plot SOM Fits」に関する 作図を行う S3 メソッドです。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "plot.SOM(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Kaver",
  "category": "spatialパッケージ",
  "syntax": "Kaver(fs, nsim, ...)",
  "description": "spatial パッケージの関数で、公式見出しは「Average K-functions from Simulations」です。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 40), type=\"b\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Kenvl",
  "category": "spatialパッケージ",
  "syntax": "Kenvl(fs, nsim, ...)",
  "description": "spatial パッケージの関数で、公式見出しは「Compute Envelope and Average of Simulations of K-fns」です。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 40), type=\"b\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Kfn",
  "category": "spatialパッケージ",
  "syntax": "Kfn(pp, fs, k = 100)",
  "description": "点過程の K 関数（およびその包絡線・平均）を計算します。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 10), type=\"s\", xlab=\"distance\", ylab=\"L(t)\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Psim",
  "category": "spatialパッケージ",
  "syntax": "Psim(n)",
  "description": "spatial パッケージの関数で、公式見出しは「Simulate Binomial Spatial Point Process」です。【未対応の理由】乱数による無作為な処理に依存し、決定的に再現できないため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 10), type=\"s\", xlab=\"distance\", ylab=\"L(t)\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "SSI",
  "category": "spatialパッケージ",
  "syntax": "SSI(n, r)",
  "description": "spatial パッケージの関数で、公式見出しは「Simulates Sequential Spatial Inhibition Point Process」です。【未対応の理由】乱数による無作為な処理に依存し、決定的に再現できないため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty = \"s\")\nplot(Kfn(towns, 10), type = \"b\", xlab = \"distance\", ylab = \"L(t)\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Strauss",
  "category": "spatialパッケージ",
  "syntax": "Strauss(n, c = 0, r)",
  "description": "spatial パッケージの関数で、公式見出しは「Simulates Strauss Spatial Point Process」です。【未対応の理由】乱数による無作為な処理に依存し、決定的に再現できないため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 10), type=\"b\", xlab=\"distance\", ylab=\"L(t)\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "anova.trls",
  "category": "spatialパッケージ",
  "syntax": "anova.trls(object, ...)",
  "description": "spatial パッケージの関数で、公式見出しは「Anova tables for fitted trend surface objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "topo0 <- surf.ls(0, topo)\ntopo1 <- surf.ls(1, topo)\ntopo2 <- surf.ls(2, topo)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "anovalist.trls",
  "category": "spatialパッケージ",
  "syntax": "anovalist.trls(object, ...)",
  "description": "spatial パッケージの関数で、公式見出しは「Anova tables for fitted trend surface objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "topo0 <- surf.ls(0, topo)\ntopo1 <- surf.ls(1, topo)\ntopo2 <- surf.ls(2, topo)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "correlogram",
  "category": "spatialパッケージ",
  "syntax": "correlogram(krig, nint, plotit = TRUE, ...)",
  "description": "トレンド面の残差のコレログラムを計算します。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "topo.kr <- surf.ls(2, topo)\ncorrelogram(topo.kr, 25)\nd <- seq(0, 7, 0.1)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "expcov",
  "category": "spatialパッケージ",
  "syntax": "expcov(r, d, alpha = 0, se = 1)",
  "description": "指数共分散関数の値を計算します。",
  "example": "expcov(c(0, 0.5, 1), 1)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "gaucov",
  "category": "spatialパッケージ",
  "syntax": "gaucov(r, d, alpha = 0, se = 1)",
  "description": "ガウス共分散関数の値を計算します。",
  "example": "gaucov(c(0, 0.5, 1), 1)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "sphercov",
  "category": "spatialパッケージ",
  "syntax": "sphercov(r, d, alpha = 0, se = 1, D = 2)",
  "description": "球面共分散関数の値を計算します。",
  "example": "sphercov(c(0, 0.5, 1), 1)",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "ppgetregion",
  "category": "spatialパッケージ",
  "syntax": "ppgetregion()",
  "description": "spatial パッケージの関数で、公式見出しは「Get Domain for Spatial Point Pattern Analyses」です。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "ppgetregion()",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ppinit",
  "category": "spatialパッケージ",
  "syntax": "ppinit(file)",
  "description": "点過程データのファイル（領域と点座標）を読み込みます。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "towns <- ppinit(\"towns.dat\")\npar(pty=\"s\")\nplot(Kfn(towns, 10), type=\"b\", xlab=\"distance\", ylab=\"L(t)\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pplik",
  "category": "spatialパッケージ",
  "syntax": "pplik(pp, R, ng = 50, trace = FALSE)",
  "description": "spatial パッケージの関数で、公式見出しは「Pseudo-likelihood Estimation of a Strauss Spatial Point Process」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "pines <- ppinit(\"pines.dat\")\npplik(pines, 0.7)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ppregion",
  "category": "spatialパッケージ",
  "syntax": "ppregion(xl = 0, xu = 1, yl = 0, yu = 1)",
  "description": "spatial パッケージの関数で、公式見出しは「Set Domain for Spatial Point Pattern Analyses」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ppregion(xl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.trls",
  "category": "spatialパッケージ",
  "syntax": "predict.trls(object, x, y, ...)",
  "description": "spatial パッケージの関数で、公式見出しは「Predict method for trend surface fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "topo2 <- surf.ls(2, topo)\ntopo4 <- surf.ls(4, topo)\nx <- c(1.78, 2.21)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "prmat",
  "category": "spatialパッケージ",
  "syntax": "prmat(obj, xl, xu, yl, yu, n)",
  "description": "spatial パッケージの関数で、公式見出しは「Evaluate Kriging Surface over a Grid」です。【未対応の理由】行列の整形表示そのものを目的とする表示専用関数のため",
  "example": "topo.kr <- surf.gls(2, expcov, topo, d=0.7)\nprsurf <- prmat(topo.kr, 0, 6.5, 0, 6.5, 50)\ncontour(prsurf, levels=seq(700, 925, 25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "semat",
  "category": "spatialパッケージ",
  "syntax": "semat(obj, xl, xu, yl, yu, n, se)",
  "description": "spatial パッケージの関数で、公式見出しは「Evaluate Kriging Standard Error of Prediction over a Grid」です。【未対応の理由】トレンド面の適合オブジェクト（trls）を前提とするため",
  "example": "topo.kr <- surf.gls(2, expcov, topo, d=0.7)\nprsurf <- prmat(topo.kr, 0, 6.5, 0, 6.5, 50)\ncontour(prsurf, levels=seq(700, 925, 25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "surf.gls",
  "category": "spatialパッケージ",
  "syntax": "surf.gls(np, covmod, x, y, z, nx = 1000, ...)",
  "description": "一般化最小二乗法でトレンド面を当てはめます。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "topo.kr <- surf.gls(2, expcov, topo, d=0.7)\ntrsurf <- trmat(topo.kr, 0, 6.5, 0, 6.5, 50)\neqscplot(trsurf, type = \"n\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "surf.ls",
  "category": "spatialパッケージ",
  "syntax": "surf.ls(np, x, y, z)",
  "description": "最小二乗法でトレンド面を当てはめます。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "topo.kr <- surf.ls(2, topo)\ntrsurf <- trmat(topo.kr, 0, 6.5, 0, 6.5, 50)\neqscplot(trsurf, type = \"n\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "trls.influence",
  "category": "spatialパッケージ",
  "syntax": "trls.influence(object)",
  "description": "spatial パッケージの関数で、公式見出しは「Regression diagnostics for trend surfaces」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "topo2 <- surf.ls(2, topo)\ninfl.topo2 <- trls.influence(topo2)\n(cand <- as.data.frame(infl.topo2)[abs(infl.topo2$stresid) > 1.5, ])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.trls",
  "category": "spatialパッケージ",
  "syntax": "plot.trls(x, border = \"red\", col = NA, pch = 4, cex = 0.6, add = FALSE, div = 8, ...)",
  "description": "「Regression diagnostics for trend surfaces」に関する 作図を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "topo2 <- surf.ls(2, topo)\ninfl.topo2 <- trls.influence(topo2)\n(cand <- as.data.frame(infl.topo2)[abs(infl.topo2$stresid) > 1.5, ])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "trmat",
  "category": "spatialパッケージ",
  "syntax": "trmat(obj, xl, xu, yl, yu, n)",
  "description": "spatial パッケージの関数で、公式見出しは「Evaluate Trend Surface over a Grid」です。【未対応の理由】トレンド面の適合オブジェクト（trls）を前提とするため",
  "example": "topo.kr <- surf.ls(2, topo)\ntrsurf <- trmat(topo.kr, 0, 6.5, 0, 6.5, 50)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "variogram",
  "category": "spatialパッケージ",
  "syntax": "variogram(krig, nint, plotit = TRUE, ...)",
  "description": "トレンド面の残差のバリオグラムを計算します。【未対応の理由】戻り値のリスト化自体は値モデルで可能になったが、空間統計の計算自体が未実装のため",
  "example": "topo.kr <- surf.ls(2, topo)\nvariogram(topo.kr, 25)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "class.ind",
  "category": "nnetパッケージ",
  "syntax": "class.ind(cl)",
  "description": "クラスラベルから 0/1 の指示行列を作ります。",
  "example": "class.ind(c(\"a\", \"b\", \"a\"))",
  "caution": "列は水準のソート順で、NA の行は全て 0 になります。",
  "status": "supported"
 },
 {
  "name": "multinom",
  "category": "nnetパッケージ",
  "syntax": "multinom(formula, data, weights, subset, na.action, contrasts = NULL, Hess = FALSE, summ = 0, censored = FALSE, model = FALSE, ...)",
  "description": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "add1.multinom",
  "category": "nnetパッケージ",
  "syntax": "add1.multinom(object, scope, sorted = FALSE, trace = FALSE, ...)",
  "description": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "anova.multinom",
  "category": "nnetパッケージ",
  "syntax": "anova.multinom(object, ..., test = c(\"Chisq\", \"none\"))",
  "description": "「Fit Multinomial Log-linear Models」に関する 分散分析表の作成を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef.multinom",
  "category": "nnetパッケージ",
  "syntax": "coef.multinom(object, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 係数の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "drop1.multinom",
  "category": "nnetパッケージ",
  "syntax": "drop1.multinom(object, scope, sorted = FALSE, trace = FALSE, ...)",
  "description": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "extractAIC.multinom",
  "category": "nnetパッケージ",
  "syntax": "extractAIC.multinom(fit, scale, k = 2, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する AIC の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.multinom",
  "category": "nnetパッケージ",
  "syntax": "predict.multinom(object, newdata, type = c(\"class\", \"probs\"), ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 予測を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.multinom",
  "category": "nnetパッケージ",
  "syntax": "print.multinom(x, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.multinom",
  "category": "nnetパッケージ",
  "syntax": "summary.multinom(object, correlation = FALSE, digits = options()$digits, Wald.ratios = FALSE, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 要約を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.multinom",
  "category": "nnetパッケージ",
  "syntax": "print.summary.multinom(x, digits = x$digits, ...)",
  "description": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "vcov.multinom",
  "category": "nnetパッケージ",
  "syntax": "vcov.multinom(object, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 分散共分散行列の抽出を行う S3 メソッドです。【未対応の理由】multinom 適合オブジェクトを前提とするため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "model.frame.multinom",
  "category": "nnetパッケージ",
  "syntax": "model.frame.multinom(formula, ...)",
  "description": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logLik.multinom",
  "category": "nnetパッケージ",
  "syntax": "logLik.multinom(object, ...)",
  "description": "「Fit Multinomial Log-linear Models」に関する 対数尤度の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "oc <- options(contrasts = c(\"contr.treatment\", \"contr.poly\"))\nexample(birthwt)\n(bwt.mu <- multinom(low ~ ., bwt))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nnetHess",
  "category": "nnetパッケージ",
  "syntax": "nnetHess(net, x, y, weights)",
  "description": "nnet パッケージの関数で、公式見出しは「Evaluates Hessian for a Neural Network」です。【未対応の理由】nnet 適合オブジェクトを前提とするため",
  "example": "ir <- rbind(iris3[,,1], iris3[,,2], iris3[,,3])\ntargets <- matrix(c(rep(c(1,0,0),50), rep(c(0,1,0),50), rep(c(0,0,1),50)),\n150, 3, byrow=TRUE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nnet",
  "category": "nnetパッケージ",
  "syntax": "nnet(x, ...)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nnet.default",
  "category": "nnetパッケージ",
  "syntax": "nnet.default(x, y, weights, size, Wts, mask = rep(TRUE, length(wts)), linout = FALSE, entropy = FALSE, softmax = FALSE, censored = FALSE, skip = FALSE, rang = 0.7, decay = 0, maxit = 100, Hess = FALSE, trace = TRUE, MaxNWts = 1000, abstol = 1e-04, reltol = 1e-08, ...)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nnet.formula",
  "category": "nnetパッケージ",
  "syntax": "nnet.formula(formula, data, weights, ..., subset, na.action, contrasts = NULL)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "add.net",
  "category": "nnetパッケージ",
  "syntax": "add.net(net, from, to)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "norm.net",
  "category": "nnetパッケージ",
  "syntax": "norm.net(net)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "eval.nn",
  "category": "nnetパッケージ",
  "syntax": "eval.nn(wts)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef.nnet",
  "category": "nnetパッケージ",
  "syntax": "coef.nnet(object, ...)",
  "description": "「Fit Neural Networks」に関する 係数の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.nnet",
  "category": "nnetパッケージ",
  "syntax": "print.nnet(x, ...)",
  "description": "「Fit Neural Networks」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.nnet",
  "category": "nnetパッケージ",
  "syntax": "summary.nnet(object, ...)",
  "description": "「Fit Neural Networks」に関する 要約を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.nnet",
  "category": "nnetパッケージ",
  "syntax": "print.summary.nnet(x, ...)",
  "description": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1],iris3[,,2],iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.nnet",
  "category": "nnetパッケージ",
  "syntax": "predict.nnet(object, newdata, type = c(\"raw\", \"class\"), ...)",
  "description": "nnet パッケージの関数で、公式見出しは「Predict New Examples by a Trained Neural Net」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ir <- rbind(iris3[,,1], iris3[,,2], iris3[,,3])\ntargets <- class.ind( c(rep(\"s\", 50), rep(\"c\", 50), rep(\"v\", 50)) )\nsamp <- c(sample(1:50,25), sample(51:100,25), sample(101:150,25))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "which.is.max",
  "category": "nnetパッケージ",
  "syntax": "which.is.max(x)",
  "description": "最大値の位置を返します（同点の場合は無作為に1つ選びます）。【未対応の理由】乱数による無作為な処理に依存し、決定的に再現できないため",
  "example": "which.is.max(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lookup.xport",
  "category": "foreignパッケージ",
  "syntax": "lookup.xport(file)",
  "description": "foreign パッケージの関数で、公式見出しは「Lookup Information on a SAS XPORT Format Library」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "lookup.xport(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "data.restore",
  "category": "foreignパッケージ",
  "syntax": "data.restore(file, print = FALSE, verbose = FALSE, env = .GlobalEnv)",
  "description": "foreign パッケージの関数で、公式見出しは「Read an S3 Binary or data.dump File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "data.restore(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.S",
  "category": "foreignパッケージ",
  "syntax": "read.S(file)",
  "description": "foreign パッケージの関数で、公式見出しは「Read an S3 Binary or data.dump File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.S(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.arff",
  "category": "foreignパッケージ",
  "syntax": "read.arff(file)",
  "description": "foreign パッケージの関数で、公式見出しは「Read Data from ARFF Files」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.arff(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.dbf",
  "category": "foreignパッケージ",
  "syntax": "read.dbf(file, as.is = FALSE)",
  "description": "foreign パッケージの関数で、公式見出しは「Read a DBF File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "x <- read.dbf(system.file(\"files/sids.dbf\", package=\"foreign\")[1])\nstr(x)\nsummary(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.dta",
  "category": "foreignパッケージ",
  "syntax": "read.dta(file, convert.dates = TRUE, convert.factors = TRUE, missing.type = FALSE, convert.underscore = FALSE, warn.missing.labels = TRUE)",
  "description": "foreign パッケージの関数で、公式見出しは「Read Stata Binary Files」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "write.dta(swiss,swissfile <- tempfile())\nread.dta(swissfile)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.epiinfo",
  "category": "foreignパッケージ",
  "syntax": "read.epiinfo(file, read.deleted = FALSE, guess.broken.dates = FALSE, thisyear = NULL, lower.case.names = FALSE)",
  "description": "foreign パッケージの関数で、公式見出しは「Read Epi Info Data Files」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.epiinfo(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.mtp",
  "category": "foreignパッケージ",
  "syntax": "read.mtp(file)",
  "description": "foreign パッケージの関数で、公式見出しは「Read a Minitab Portable Worksheet」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.mtp(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.octave",
  "category": "foreignパッケージ",
  "syntax": "read.octave(file)",
  "description": "foreign パッケージの関数で、公式見出しは「Read Octave Text Data Files」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.octave(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.spss",
  "category": "foreignパッケージ",
  "syntax": "read.spss(file, use.value.labels = TRUE, to.data.frame = FALSE, max.value.labels = Inf, trim.factor.names = FALSE, trim_values = TRUE, reencode = NA, use.missings = to.data.frame, sub = \".\", add.undeclared.levels = c(\"sort\", \"append\", \"no\"), duplicated.value.labels = c(\"append\", \"condense\"), duplicated.value.labels.infix = \"_duplicated_\", ...)",
  "description": "foreign パッケージの関数で、公式見出しは「Read an SPSS Data File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "(sav <- system.file(\"files\", \"electric.sav\", package = \"foreign\"))\ndat <- read.spss(file=sav)\nstr(dat)   # list structure with attributes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.ssd",
  "category": "foreignパッケージ",
  "syntax": "read.ssd(libname, sectionnames, tmpXport = tempfile(), tmpProgLoc = tempfile(), sascmd = \"sas\")",
  "description": "foreign パッケージの関数で、公式見出しは「Obtain a Data Frame from a SAS Permanent Dataset, via read.xport」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.ssd(libname)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.systat",
  "category": "foreignパッケージ",
  "syntax": "read.systat(file, to.data.frame = TRUE)",
  "description": "foreign パッケージの関数で、公式見出しは「Obtain a Data Frame from a Systat File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "summary(iris)\niris.s <- read.systat(system.file(\"files/Iris.syd\", package=\"foreign\")[1])\nstr(iris.s)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "read.xport",
  "category": "foreignパッケージ",
  "syntax": "read.xport(file, ...)",
  "description": "foreign パッケージの関数で、公式見出しは「Read a SAS XPORT Format Library」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "read.xport(file)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "write.arff",
  "category": "foreignパッケージ",
  "syntax": "write.arff(x, file, eol = \"\\n\", relation = deparse(substitute(x)))",
  "description": "foreign パッケージの関数で、公式見出しは「Write Data into ARFF Files」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "write.arff(iris, file = \"\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "write.dbf",
  "category": "foreignパッケージ",
  "syntax": "write.dbf(dataframe, file, factor2char = TRUE, max_nchar = 254)",
  "description": "foreign パッケージの関数で、公式見出しは「Write a DBF File」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "str(warpbreaks)\ntry1 <- paste(tempfile(), \".dbf\", sep = \"\")\nwrite.dbf(warpbreaks, try1, factor2char = FALSE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "write.dta",
  "category": "foreignパッケージ",
  "syntax": "write.dta(dataframe, file, version = 7L, convert.dates = TRUE, tz = \"GMT\", convert.factors = c(\"labels\", \"string\", \"numeric\", \"codes\"))",
  "description": "foreign パッケージの関数で、公式見出しは「Write Files in Stata Binary Format」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "write.dta(swiss, swissfile <- tempfile())\nread.dta(swissfile)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "write.foreign",
  "category": "foreignパッケージ",
  "syntax": "write.foreign(df, datafile, codefile, package = c(\"SPSS\", \"Stata\", \"SAS\"), ...)",
  "description": "foreign パッケージの関数で、公式見出しは「Write Text Files and Code to Read Them」です。【未対応の理由】実ファイルへの入出力に依存し、値モデルで忠実に再現できないため",
  "example": "write.foreign(df)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "car.test.frame",
  "category": "rpartパッケージ",
  "syntax": "car.test.frame",
  "description": "「Automobile Data from 'Consumer Reports' 1990」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nsummary(z.auto)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "car90",
  "category": "rpartパッケージ",
  "syntax": "car90",
  "description": "「Automobile Data from 'Consumer Reports' 1990」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "car90",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cu.summary",
  "category": "rpartパッケージ",
  "syntax": "cu.summary",
  "description": "「Automobile Data from 'Consumer Reports' 1990」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fit <- rpart(Price ~ Mileage + Type + Country, cu.summary)\npar(xpd = TRUE)\nplot(fit, compress = TRUE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "kyphosis",
  "category": "rpartパッケージ",
  "syntax": "kyphosis",
  "description": "「Data on Children who have had Corrective Spinal Surgery」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fit <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis)\nfit2 <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis,\n              parms = list(prior = c(0.65, 0.35), split = \"information\"))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "labels.rpart",
  "category": "rpartパッケージ",
  "syntax": "labels.rpart(object, digits = 4, minlength = 1L, pretty, collapse = TRUE, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Create Split Labels For an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "labels.rpart(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "meanvar",
  "category": "rpartパッケージ",
  "syntax": "meanvar(tree, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Mean-Variance Plot for an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nmeanvar(z.auto, log = 'xy')",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "meanvar.rpart",
  "category": "rpartパッケージ",
  "syntax": "meanvar.rpart(tree, xlab = \"ave(y)\", ylab = \"ave(deviance)\", ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Mean-Variance Plot for an Rpart Object」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nmeanvar(z.auto, log = 'xy')",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "na.rpart",
  "category": "rpartパッケージ",
  "syntax": "na.rpart(x)",
  "description": "rpart パッケージの関数で、公式見出しは「Handles Missing Values in an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "na.rpart(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "path.rpart",
  "category": "rpartパッケージ",
  "syntax": "path.rpart(tree, nodes, pretty = 0, print.it = TRUE)",
  "description": "rpart パッケージの関数で、公式見出しは「Follow Paths to Selected Nodes of an Rpart Object」です。【未対応の理由】rpart オブジェクト（木モデル）を前提とするため",
  "example": "fit <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis)\nprint(fit)\npath.rpart(fit, nodes = c(11, 22))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.rpart",
  "category": "rpartパッケージ",
  "syntax": "plot.rpart(x, uniform = FALSE, branch = 1, compress = FALSE, nspace, margin = 0, minbranch = 0.3, branch.col = 1, branch.lty = 1, branch.lwd = 1, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Plot an Rpart Object」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "fit <- rpart(Price ~ Mileage + Type + Country, cu.summary)\npar(xpd = TRUE)\nplot(fit, compress = TRUE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plotcp",
  "category": "rpartパッケージ",
  "syntax": "plotcp(x, minline = TRUE, lty = 3, col = 1, upper = c(\"size\", \"splits\", \"none\"), ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Plot a Complexity Parameter Table for an Rpart Fit」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "plotcp(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "post.rpart",
  "category": "rpartパッケージ",
  "syntax": "post.rpart(tree, title., filename = paste(deparse(substitute(tree)), \".ps\", sep = \"\"), digits = getOption(\"digits\") - 2, pretty = TRUE, use.n = TRUE, horizontal = TRUE, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「PostScript Presentation Plot of an Rpart Object」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "post.rpart(tree)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "post",
  "category": "rpartパッケージ",
  "syntax": "post(tree, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「PostScript Presentation Plot of an Rpart Object」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "post(tree)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.rpart",
  "category": "rpartパッケージ",
  "syntax": "predict.rpart(object, newdata, type = c(\"vector\", \"prob\", \"class\", \"matrix\"), na.action = na.pass, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Predictions from a Fitted Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\npredict(z.auto)\nfit <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.rpart",
  "category": "rpartパッケージ",
  "syntax": "print.rpart(x, minlength = 0L, spaces = 2L, cp, digits = getOption(\"digits\"), nsmall = min(20, digits), ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Print an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nz.auto",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "printcp",
  "category": "rpartパッケージ",
  "syntax": "printcp(x, digits = getOption(\"digits\") - 2L)",
  "description": "rpart パッケージの関数で、公式見出しは「Displays CP table for Fitted Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nprintcp(z.auto)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "prune.rpart",
  "category": "rpartパッケージ",
  "syntax": "prune.rpart(tree, cp, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Cost-complexity Pruning of an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nzp <- prune(z.auto, cp = 0.1)\nplot(zp) #plot smaller rpart object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "prune",
  "category": "rpartパッケージ",
  "syntax": "prune(tree, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Cost-complexity Pruning of an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nzp <- prune(z.auto, cp = 0.1)\nplot(zp) #plot smaller rpart object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "residuals.rpart",
  "category": "rpartパッケージ",
  "syntax": "residuals.rpart(object, type = c(\"usual\", \"pearson\", \"deviance\"), ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Residuals From a Fitted Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "fit <- rpart(skips ~ Opening + Solder + Mask + PadType + Panel,\n             data = solder.balance, method = \"anova\")\nsummary(residuals(fit))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pred.rpart",
  "category": "rpartパッケージ",
  "syntax": "pred.rpart(fit, x)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "pred.rpart(fit)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.matrix",
  "category": "rpartパッケージ",
  "syntax": "rpart.matrix(frame)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpart.matrix(frame)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.class",
  "category": "rpartパッケージ",
  "syntax": "rpart.class(y, offset, parms, wt)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpart.class(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.anova",
  "category": "rpartパッケージ",
  "syntax": "rpart.anova(y, offset, parms, wt)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpart.anova(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.poisson",
  "category": "rpartパッケージ",
  "syntax": "rpart.poisson(y, offset, parms, wt)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpart.poisson(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpartco",
  "category": "rpartパッケージ",
  "syntax": "rpartco(tree, parms)",
  "description": "rpart パッケージの関数で、公式見出しは「Internal Functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpartco(tree)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart",
  "category": "rpartパッケージ",
  "syntax": "rpart(formula, data, weights, subset, na.action = na.rpart, method, model = FALSE, x = FALSE, y = TRUE, parms, control, cost, ...)",
  "description": "再帰分割（決定木）モデルを当てはめます。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "fit <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis)\nfit2 <- rpart(Kyphosis ~ Age + Number + Start, data = kyphosis,\n              parms = list(prior = c(.65,.35), split = \"information\"))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.control",
  "category": "rpartパッケージ",
  "syntax": "rpart.control(minsplit = 20L, minbucket = round(minsplit/3), cp = 0.01, maxcompete = 4L, maxsurrogate = 5L, usesurrogate = 2L, xval = 10L, surrogatestyle = 0L, maxdepth = 30L, ...)",
  "description": "rpart の制御パラメータのリストを作ります。",
  "example": "rpart.control(minsplit = 10)",
  "caution": "戻り値のリストは、アプリの表示規約により list(名前 = 値, ...) の再構成可能な式の形で表示されます。",
  "status": "supported"
 },
 {
  "name": "rpart.exp",
  "category": "rpartパッケージ",
  "syntax": "rpart.exp(y, offset, parms, wt)",
  "description": "rpart パッケージの関数で、公式見出しは「Initialization function for exponential fitting」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "rpart.exp(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rpart.object",
  "category": "rpartパッケージ",
  "syntax": "rpart.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Recursive Partitioning and Regression Trees Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "rpart.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "rsq.rpart",
  "category": "rpartパッケージ",
  "syntax": "rsq.rpart(x)",
  "description": "rpart パッケージの関数で、公式見出しは「Plots the Approximate R-Square for the Different Splits」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nrsq.rpart(z.auto)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "snip.rpart",
  "category": "rpartパッケージ",
  "syntax": "snip.rpart(x, toss)",
  "description": "rpart パッケージの関数で、公式見出しは「Snip Subtrees of an Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "snip.rpart(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "solder.balance",
  "category": "rpartパッケージ",
  "syntax": "solder.balance",
  "description": "「Soldering of Components on Printed-Circuit Boards」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fit <- rpart(skips ~ Opening + Solder + Mask + PadType + Panel,\n             data = solder.balance, method = \"anova\")\nsummary(residuals(fit))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "solder",
  "category": "rpartパッケージ",
  "syntax": "solder",
  "description": "「Soldering of Components on Printed-Circuit Boards」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fit <- rpart(skips ~ Opening + Solder + Mask + PadType + Panel,\n             data = solder.balance, method = \"anova\")\nsummary(residuals(fit))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stagec",
  "category": "rpartパッケージ",
  "syntax": "stagec",
  "description": "「Stage C Prostate Cancer」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "rpart(Surv(pgtime, pgstat) ~ ., stagec)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.rpart",
  "category": "rpartパッケージ",
  "syntax": "summary.rpart(object, cp = 0, digits = getOption(\"digits\"), file, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Summarize a Fitted Rpart Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "z.auto <- rpart(Mileage ~ Weight, car.test.frame)\nsummary(z.auto)\nsummary(rpart(Kyphosis ~ Age + Number + Start, data = kyphosis))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "text.rpart",
  "category": "rpartパッケージ",
  "syntax": "text.rpart(x, splits = TRUE, label, FUN = text, all = FALSE, pretty = NULL, digits = getOption(\"digits\") - 3L, use.n = FALSE, fancy = FALSE, fwidth = 0.8, fheight = 0.8, bg = par(\"bg\"), minlength = 1L, ...)",
  "description": "rpart パッケージの関数で、公式見出しは「Place Text on a Dendrogram Plot」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "freen.tr <- rpart(y ~ ., freeny)\npar(xpd = TRUE)\nplot(freen.tr)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "xpred.rpart",
  "category": "rpartパッケージ",
  "syntax": "xpred.rpart(fit, xval = 10L, cp, return.all = FALSE)",
  "description": "rpart パッケージの関数で、公式見出しは「Return Cross-Validated Predictions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "fit <- rpart(Mileage ~ Weight, car.test.frame)\nxmat <- xpred.rpart(fit)\nxerr <- (xmat - car.test.frame$Mileage)^2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef-methods",
  "category": "stats4パッケージ",
  "syntax": "coef-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function coef in Package stats4」で扱われる S4 メソッド／クラス「coef-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "coef-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "coef,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function coef in Package stats4」で扱われる S4 メソッド／クラス「coef,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"coef,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef,mle-method",
  "category": "stats4パッケージ",
  "syntax": "coef,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function coef in Package stats4」で扱われる S4 メソッド／クラス「coef,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"coef,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef,summary.mle-method",
  "category": "stats4パッケージ",
  "syntax": "coef,summary.mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function coef in Package stats4」で扱われる S4 メソッド／クラス「coef,summary.mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"coef,summary.mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint-methods",
  "category": "stats4パッケージ",
  "syntax": "confint-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function confint in Package stats4」で扱われる S4 メソッド／クラス「confint-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "confint-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "confint,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function confint in Package stats4」で扱われる S4 メソッド／クラス「confint,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"confint,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint,profile.mle-method",
  "category": "stats4パッケージ",
  "syntax": "confint,profile.mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function confint in Package stats4」で扱われる S4 メソッド／クラス「confint,profile.mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"confint,profile.mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "confint,mle-method",
  "category": "stats4パッケージ",
  "syntax": "confint,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function confint in Package stats4」で扱われる S4 メソッド／クラス「confint,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"confint,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logLik-methods",
  "category": "stats4パッケージ",
  "syntax": "logLik-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function logLik in Package stats4」で扱われる S4 メソッド／クラス「logLik-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "logLik-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logLik,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "logLik,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function logLik in Package stats4」で扱われる S4 メソッド／クラス「logLik,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"logLik,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logLik,mle-method",
  "category": "stats4パッケージ",
  "syntax": "logLik,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function logLik in Package stats4」で扱われる S4 メソッド／クラス「logLik,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"logLik,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mle-class",
  "category": "stats4パッケージ",
  "syntax": "mle-class",
  "description": "stats4 パッケージの S4 クラス「mle-class」（最尤推定の結果を表すクラス）です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "mle-class",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nobs,mle-method",
  "category": "stats4パッケージ",
  "syntax": "nobs,mle-method",
  "description": "stats4 パッケージの S4 クラス「mle-class」（最尤推定の結果）向けのメソッド「nobs,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"nobs,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mle",
  "category": "stats4パッケージ",
  "syntax": "mle(minuslogl, start, optim = stats::optim, method = if (!useLim) \"BFGS\" else \"L-BFGS-B\", fixed = list(), nobs, lower, upper, ...)",
  "description": "最尤推定（minuslogl の最小化）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "od <- options(digits = 5)\nx <- 0:10\ny <- c(26, 17, 13, 12, 20, 5, 9, 8, 5, 4, 8)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot-methods",
  "category": "stats4パッケージ",
  "syntax": "plot-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function plot in Package stats4」で扱われる S4 メソッド／クラス「plot-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "plot-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot,ANY,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "plot,ANY,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function plot in Package stats4」で扱われる S4 メソッド／クラス「plot,ANY,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"plot,ANY,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot,profile.mle,missing-method",
  "category": "stats4パッケージ",
  "syntax": "plot,profile.mle,missing-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function plot in Package stats4」で扱われる S4 メソッド／クラス「plot,profile.mle,missing-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"plot,profile.mle,missing-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "profile-methods",
  "category": "stats4パッケージ",
  "syntax": "profile-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function profile in Package stats4」で扱われる S4 メソッド／クラス「profile-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "profile-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "profile,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "profile,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function profile in Package stats4」で扱われる S4 メソッド／クラス「profile,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"profile,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "profile,mle-method",
  "category": "stats4パッケージ",
  "syntax": "profile,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function profile in Package stats4」で扱われる S4 メソッド／クラス「profile,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"profile,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "profile.mle-class",
  "category": "stats4パッケージ",
  "syntax": "profile.mle-class",
  "description": "stats4 パッケージの S4 クラス「profile.mle-class」（最尤推定結果のプロファイリング情報）です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "profile.mle-class",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "show-methods",
  "category": "stats4パッケージ",
  "syntax": "show-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function show in Package stats4」で扱われる S4 メソッド／クラス「show-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "show-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "show,mle-method",
  "category": "stats4パッケージ",
  "syntax": "show,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function show in Package stats4」で扱われる S4 メソッド／クラス「show,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"show,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "show,summary.mle-method",
  "category": "stats4パッケージ",
  "syntax": "show,summary.mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function show in Package stats4」で扱われる S4 メソッド／クラス「show,summary.mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"show,summary.mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stats4-package",
  "category": "stats4パッケージ",
  "syntax": "stats4-package",
  "description": "パッケージやオブジェクトのドキュメント見出し「Statistical Functions using S4 Classes」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "stats4-package",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stats4",
  "category": "stats4パッケージ",
  "syntax": "stats4",
  "description": "パッケージやオブジェクトのドキュメント見出し「Statistical Functions using S4 Classes」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "stats4",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary-methods",
  "category": "stats4パッケージ",
  "syntax": "summary-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function summary in Package stats4」で扱われる S4 メソッド／クラス「summary-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "summary-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "summary,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function summary in Package stats4」で扱われる S4 メソッド／クラス「summary,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"summary,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary,mle-method",
  "category": "stats4パッケージ",
  "syntax": "summary,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function summary in Package stats4」で扱われる S4 メソッド／クラス「summary,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"summary,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.mle-class",
  "category": "stats4パッケージ",
  "syntax": "summary.mle-class",
  "description": "stats4 パッケージの S4 クラス「summary.mle-class」（最尤推定結果の要約）です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "summary.mle-class",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "update-methods",
  "category": "stats4パッケージ",
  "syntax": "update-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function update in Package stats4」で扱われる S4 メソッド／クラス「update-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "x <- 0:10",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "update,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "update,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function update in Package stats4」で扱われる S4 メソッド／クラス「update,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "x <- 0:10",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "update,mle-method",
  "category": "stats4パッケージ",
  "syntax": "update,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function update in Package stats4」で扱われる S4 メソッド／クラス「update,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "x <- 0:10",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "vcov-methods",
  "category": "stats4パッケージ",
  "syntax": "vcov-methods",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function vcov in Package stats4」で扱われる S4 メソッド／クラス「vcov-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "vcov-methods",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "vcov,ANY-method",
  "category": "stats4パッケージ",
  "syntax": "vcov,ANY-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function vcov in Package stats4」で扱われる S4 メソッド／クラス「vcov,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"vcov,ANY-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "vcov,mle-method",
  "category": "stats4パッケージ",
  "syntax": "vcov,mle-method",
  "description": "stats4 パッケージのドキュメント見出し「Methods for Function vcov in Package stats4」で扱われる S4 メソッド／クラス「vcov,mle-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
  "example": "help(\"vcov,mle-method\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterApply",
  "category": "parallelパッケージ",
  "syntax": "clusterApply(cl = NULL, x, fun, ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterApply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterApplyLB",
  "category": "parallelパッケージ",
  "syntax": "clusterApplyLB(cl = NULL, x, fun, ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterApplyLB(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterCall",
  "category": "parallelパッケージ",
  "syntax": "clusterCall(cl = NULL, fun, ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterCall(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterEvalQ",
  "category": "parallelパッケージ",
  "syntax": "clusterEvalQ(cl = NULL, expr)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterEvalQ(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterExport",
  "category": "parallelパッケージ",
  "syntax": "clusterExport(cl = NULL, varlist, envir = .GlobalEnv)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterExport(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterMap",
  "category": "parallelパッケージ",
  "syntax": "clusterMap(cl = NULL, fun, ..., MoreArgs = NULL, RECYCLE = TRUE, SIMPLIFY = FALSE, USE.NAMES = TRUE, .scheduling = c(\"static\", \"dynamic\"))",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterMap(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterSplit",
  "category": "parallelパッケージ",
  "syntax": "clusterSplit(cl = NULL, seq)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "clusterSplit(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parApply",
  "category": "parallelパッケージ",
  "syntax": "parApply(cl = NULL, X, MARGIN, FUN, ..., chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parApply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parCapply",
  "category": "parallelパッケージ",
  "syntax": "parCapply(cl = NULL, x, FUN, ..., chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parCapply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parLapply",
  "category": "parallelパッケージ",
  "syntax": "parLapply(cl = NULL, X, fun, ..., chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parLapply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parRapply",
  "category": "parallelパッケージ",
  "syntax": "parRapply(cl = NULL, x, FUN, ..., chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parRapply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parSapply",
  "category": "parallelパッケージ",
  "syntax": "parSapply(cl = NULL, X, FUN, ..., simplify = TRUE, USE.NAMES = TRUE, chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parSapply(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parLapplyLB",
  "category": "parallelパッケージ",
  "syntax": "parLapplyLB(cl = NULL, X, fun, ..., chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parLapplyLB(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parSapplyLB",
  "category": "parallelパッケージ",
  "syntax": "parSapplyLB(cl = NULL, X, FUN, ..., simplify = TRUE, USE.NAMES = TRUE, chunk.size = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Apply Operations using Clusters」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "parSapplyLB(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "detectCores",
  "category": "parallelパッケージ",
  "syntax": "detectCores(all.tests = FALSE, logical = TRUE)",
  "description": "parallel パッケージの関数で、公式見出しは「Detect the Number of CPU Cores」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "detectCores()\ndetectCores(logical = FALSE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "makeCluster",
  "category": "parallelパッケージ",
  "syntax": "makeCluster(spec, type = getClusterOption(\"type\"), ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "makeCluster(spec)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "makePSOCKcluster",
  "category": "parallelパッケージ",
  "syntax": "makePSOCKcluster(names, ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "makePSOCKcluster(names)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "makeForkCluster",
  "category": "parallelパッケージ",
  "syntax": "makeForkCluster(nnodes = getOption(\"mc.cores\", 2L), ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "makeForkCluster(nnodes)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "stopCluster",
  "category": "parallelパッケージ",
  "syntax": "stopCluster(cl = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "stopCluster(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "setDefaultCluster",
  "category": "parallelパッケージ",
  "syntax": "setDefaultCluster(cl = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "setDefaultCluster(cl)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "getDefaultCluster",
  "category": "parallelパッケージ",
  "syntax": "getDefaultCluster()",
  "description": "parallel パッケージの関数で、公式見出しは「Create a Parallel Socket Cluster」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "getDefaultCluster()",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "R_PARALLEL_PORT",
  "category": "parallelパッケージ",
  "syntax": "R_PARALLEL_PORT",
  "description": "環境変数 R_PARALLEL_PORT（ソケットクラスタのポート番号）のドキュメント見出しです。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "R_PARALLEL_PORT",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parallel-package",
  "category": "parallelパッケージ",
  "syntax": "parallel-package",
  "description": "パッケージやオブジェクトのドキュメント見出し「Support for Parallel Computation」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "parallel-package",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "parallel",
  "category": "parallelパッケージ",
  "syntax": "parallel",
  "description": "パッケージやオブジェクトのドキュメント見出し「Support for Parallel Computation」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "parallel",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nextRNGStream",
  "category": "parallelパッケージ",
  "syntax": "nextRNGStream(seed)",
  "description": "parallel パッケージの関数で、公式見出しは「Implementation of Pierre L'Ecuyer's RngStreams」です。【未対応の理由】乱数生成器の内部状態（.Random.seed）を読み書きするものであり、このモデルでは乱数は未確定値として扱い状態を持たないため",
  "example": "RNGkind(\"L'Ecuyer-CMRG\")\nset.seed(123)\n(s <- .Random.seed)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nextRNGSubStream",
  "category": "parallelパッケージ",
  "syntax": "nextRNGSubStream(seed)",
  "description": "parallel パッケージの関数で、公式見出しは「Implementation of Pierre L'Ecuyer's RngStreams」です。【未対応の理由】乱数生成器の内部状態（.Random.seed）を読み書きするものであり、このモデルでは乱数は未確定値として扱い状態を持たないため",
  "example": "RNGkind(\"L'Ecuyer-CMRG\")\nset.seed(123)\n(s <- .Random.seed)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusterSetRNGStream",
  "category": "parallelパッケージ",
  "syntax": "clusterSetRNGStream(cl = NULL, iseed = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Implementation of Pierre L'Ecuyer's RngStreams」です。【未対応の理由】乱数生成器の内部状態（.Random.seed）を読み書きするものであり、このモデルでは乱数は未確定値として扱い状態を持たないため",
  "example": "RNGkind(\"L'Ecuyer-CMRG\")\nset.seed(123)\n(s <- .Random.seed)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mc.reset.stream",
  "category": "parallelパッケージ",
  "syntax": "mc.reset.stream()",
  "description": "parallel パッケージの関数で、公式見出しは「Implementation of Pierre L'Ecuyer's RngStreams」です。【未対応の理由】乱数生成器の内部状態（.Random.seed）を読み書きするものであり、このモデルでは乱数は未確定値として扱い状態を持たないため",
  "example": "RNGkind(\"L'Ecuyer-CMRG\")\nset.seed(123)\n(s <- .Random.seed)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "splitIndices",
  "category": "parallelパッケージ",
  "syntax": "splitIndices(nx, ncl)",
  "description": "parallel パッケージの関数で、公式見出しは「Divide Tasks for Distribution in a Cluster」です。",
  "example": "splitIndices(20, 3)",
  "caution": "戻り値のリストは、アプリの表示規約により list(名前 = 値, ...) の再構成可能な式の形で表示されます。",
  "status": "supported"
 },
 {
  "name": "children",
  "category": "parallelパッケージ",
  "syntax": "children(select)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "children(select)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "readChild",
  "category": "parallelパッケージ",
  "syntax": "readChild(child)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "readChild(child)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "readChildren",
  "category": "parallelパッケージ",
  "syntax": "readChildren(timeout = 0)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "readChildren(timeout)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "selectChildren",
  "category": "parallelパッケージ",
  "syntax": "selectChildren(children = NULL, timeout = 0)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "selectChildren(children)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sendChildStdin",
  "category": "parallelパッケージ",
  "syntax": "sendChildStdin(child, what)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "sendChildStdin(child)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sendMaster",
  "category": "parallelパッケージ",
  "syntax": "sendMaster(what, raw.asis = TRUE)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "sendMaster(what)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mckill",
  "category": "parallelパッケージ",
  "syntax": "mckill(process, signal = 2L)",
  "description": "parallel パッケージの関数で、公式見出しは「Low-level Functions for Management of Forked Processes」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mckill(process)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcaffinity",
  "category": "parallelパッケージ",
  "syntax": "mcaffinity(affinity = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Get or Set CPU Affinity Mask of the Current Process」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mcaffinity(affinity)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcfork",
  "category": "parallelパッケージ",
  "syntax": "mcfork(estranged = FALSE)",
  "description": "parallel パッケージの関数で、公式見出しは「Fork a Copy of the Current R Process」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mcfork(estranged)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcexit",
  "category": "parallelパッケージ",
  "syntax": "mcexit(exit.code = 0L, send = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Fork a Copy of the Current R Process」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mcexit(exit.code)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mclapply",
  "category": "parallelパッケージ",
  "syntax": "mclapply(X, FUN, ..., mc.preschedule = TRUE, mc.set.seed = TRUE, mc.silent = FALSE, mc.cores = getOption(\"mc.cores\", 2L), mc.cleanup = TRUE, mc.allow.recursive = TRUE, affinity.list = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Parallel Versions of lapply and mapply using Forking」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mclapply(X)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcmapply",
  "category": "parallelパッケージ",
  "syntax": "mcmapply(FUN, ..., MoreArgs = NULL, SIMPLIFY = TRUE, USE.NAMES = TRUE, mc.preschedule = TRUE, mc.set.seed = TRUE, mc.silent = FALSE, mc.cores = getOption(\"mc.cores\", 2L), mc.cleanup = TRUE, affinity.list = NULL)",
  "description": "parallel パッケージの関数で、公式見出しは「Parallel Versions of lapply and mapply using Forking」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mcmapply(FUN)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcMap",
  "category": "parallelパッケージ",
  "syntax": "mcMap(f, ...)",
  "description": "parallel パッケージの関数で、公式見出しは「Parallel Versions of lapply and mapply using Forking」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "mcMap(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mccollect",
  "category": "parallelパッケージ",
  "syntax": "mccollect(jobs, wait = TRUE, timeout = 0, intermediate = FALSE)",
  "description": "parallel パッケージの関数で、公式見出しは「Evaluate an list() Expression Asynchronously in a Separate Process」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "p <- mcparallel(1:10)\nq <- mcparallel(1:20)\nres <- mccollect(list(p, q))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mcparallel",
  "category": "parallelパッケージ",
  "syntax": "mcparallel(expr, name, mc.set.seed = TRUE, silent = FALSE, mc.affinity = NULL, mc.interactive = FALSE, detached = FALSE)",
  "description": "parallel パッケージの関数で、公式見出しは「Evaluate an list() Expression Asynchronously in a Separate Process」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "p <- mcparallel(1:10)\nq <- mcparallel(1:20)\nres <- mccollect(list(p, q))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pvec",
  "category": "parallelパッケージ",
  "syntax": "pvec(v, FUN, ..., mc.set.seed = TRUE, mc.silent = FALSE, mc.cores = getOption(\"mc.cores\", 2L), mc.cleanup = TRUE)",
  "description": "parallel パッケージの関数で、公式見出しは「Parallelize a Vector Map Function using Forking」です。【未対応の理由】ホストプロセスや並列実行環境に依存し、値モデルで再現できないため",
  "example": "x <- pvec(1:1000, sqrt)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "compile",
  "category": "compilerパッケージ",
  "syntax": "compile(e, env = .GlobalEnv, options = NULL, srcref = NULL)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cmpfun",
  "category": "compilerパッケージ",
  "syntax": "cmpfun(f, options = NULL)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cmpfile",
  "category": "compilerパッケージ",
  "syntax": "cmpfile(infile, outfile, ascii = FALSE, env = .GlobalEnv, verbose = FALSE, options = NULL, version = NULL)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "loadcmp",
  "category": "compilerパッケージ",
  "syntax": "loadcmp(file, envir = .GlobalEnv, chdir = FALSE)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "disassemble",
  "category": "compilerパッケージ",
  "syntax": "disassemble(code)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "enableJIT",
  "category": "compilerパッケージ",
  "syntax": "enableJIT(level)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "compilePKGS",
  "category": "compilerパッケージ",
  "syntax": "compilePKGS(enable)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "getCompilerOption",
  "category": "compilerパッケージ",
  "syntax": "getCompilerOption(name, options = NULL)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "setCompilerOptions",
  "category": "compilerパッケージ",
  "syntax": "setCompilerOptions(...)",
  "description": "compiler パッケージの関数で、公式見出しは「Byte Code Compiler」です。【未対応の理由】バイトコードコンパイラであり、関数オブジェクトとコンパイル済みコードを値モデルで表せないため",
  "example": "oldJIT <- enableJIT(0)\nf <- function(x) x+1\nfc <- cmpfun(f)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "EEF.profile",
  "category": "bootパッケージ",
  "syntax": "EEF.profile(y, tmin = min(y) + 0.1, tmax = max(y) - 0.1, n.t = 25, u = function(y, t) y - t)",
  "description": "boot パッケージの関数で、公式見出しは「Empirical Likelihoods」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "EEF.profile(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "EL.profile",
  "category": "bootパッケージ",
  "syntax": "EL.profile(y, tmin = min(y) + 0.1, tmax = max(y) - 0.1, n.t = 25, u = function(y, t) y - t)",
  "description": "boot パッケージの関数で、公式見出しは「Empirical Likelihoods」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "EL.profile(y)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "Imp.Estimates",
  "category": "bootパッケージ",
  "syntax": "Imp.Estimates(...)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Estimates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "imp.moments",
  "category": "bootパッケージ",
  "syntax": "imp.moments(boot.out = NULL, index = 1, t = boot.out$t[, index], w = NULL, def = TRUE, q = NULL)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Estimates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "imp.prob",
  "category": "bootパッケージ",
  "syntax": "imp.prob(boot.out = NULL, index = 1, t0 = boot.out$t0[index], t = boot.out$t[, index], w = NULL, def = TRUE, q = NULL)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Estimates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "imp.quantile",
  "category": "bootパッケージ",
  "syntax": "imp.quantile(boot.out = NULL, alpha = NULL, index = 1, t = boot.out$t[, index], w = NULL, def = TRUE, q = NULL)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Estimates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "imp.reg",
  "category": "bootパッケージ",
  "syntax": "imp.reg(w)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Estimates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "abc.ci",
  "category": "bootパッケージ",
  "syntax": "abc.ci(data, statistic, index = 1, strata = rep(1, n), conf = 0.95, eps = 0.001/n, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Nonparametric ABC Confidence Intervals」です。【未対応の理由】boot オブジェクト（ブートストラップ結果）を前提とするため",
  "example": "op <- options(digits = 5)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "acme",
  "category": "bootパッケージ",
  "syntax": "acme",
  "description": "「Monthly Excess Returns」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "acme",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "aids",
  "category": "bootパッケージ",
  "syntax": "aids",
  "description": "「Delay in AIDS Reporting in England and Wales」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "aids",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "aircondit",
  "category": "bootパッケージ",
  "syntax": "aircondit",
  "description": "「Failures of Air-conditioning Equipment」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "aircondit",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "aircondit7",
  "category": "bootパッケージ",
  "syntax": "aircondit7",
  "description": "「Failures of Air-conditioning Equipment」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "aircondit7",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "amis",
  "category": "bootパッケージ",
  "syntax": "amis",
  "description": "「Car Speeding and Warning Signs」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "amis",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "aml",
  "category": "bootパッケージ",
  "syntax": "aml",
  "description": "「Remission Times for Acute Myelogenous Leukaemia」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "aml",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "beaver",
  "category": "bootパッケージ",
  "syntax": "beaver",
  "description": "「Beaver Body Temperature Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "beaver",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bigcity",
  "category": "bootパッケージ",
  "syntax": "bigcity",
  "description": "「Population of U.S. Cities」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "bigcity",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "city",
  "category": "bootパッケージ",
  "syntax": "city",
  "description": "「Population of U.S. Cities」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "city",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nested.corr",
  "category": "bootパッケージ",
  "syntax": "nested.corr(data, w, t0, M)",
  "description": "boot パッケージの関数で、公式見出しは「Functions for Bootstrap Practicals」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "nested.corr(data)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lik.CI",
  "category": "bootパッケージ",
  "syntax": "lik.CI(like, lim)",
  "description": "boot パッケージの関数で、公式見出しは「Functions for Bootstrap Practicals」です。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "lik.CI(like)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boot",
  "category": "bootパッケージ",
  "syntax": "boot(data, statistic, R, sim = \"ordinary\", stype = c(\"i\", \"f\", \"w\"), strata = rep(1, n), L = NULL, m = 0, weights = NULL, ran.gen = function(d, p) d, mle = NULL, simple = FALSE, ..., parallel = c(\"no\", \"multicore\", \"snow\"), ncpus = getOption(\"boot.ncpus\", 1L), cl = NULL)",
  "description": "ノンパラメトリック／パラメトリック・ブートストラップを行います。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "op <- options(digits = 5)\nratio <- function(d, w) sum(d$x * w)/sum(d$u * w)\nboot(city, ratio, R = 999, stype = \"w\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boot.return",
  "category": "bootパッケージ",
  "syntax": "boot.return",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Bootstrap Resampling」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "op <- options(digits = 5)\nratio <- function(d, w) sum(d$x * w)/sum(d$u * w)\nboot(city, ratio, R = 999, stype = \"w\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "c.boot",
  "category": "bootパッケージ",
  "syntax": "c.boot(..., recursive = TRUE)",
  "description": "ノンパラメトリック／パラメトリック・ブートストラップを行います。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "op <- options(digits = 5)\nratio <- function(d, w) sum(d$x * w)/sum(d$u * w)\nboot(city, ratio, R = 999, stype = \"w\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boot.array",
  "category": "bootパッケージ",
  "syntax": "boot.array(boot.out, indices = FALSE)",
  "description": "boot パッケージの関数で、公式見出しは「Bootstrap Resampling Arrays」です。【未対応の理由】boot オブジェクト（ブートストラップ結果）を前提とするため",
  "example": "city.boot <- boot(city, corr, R = 40, stype = \"w\")\nboot.array(city.boot)\nperm.cor <- function(d,i) cor(d$x,d$u[i])",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "boot.ci",
  "category": "bootパッケージ",
  "syntax": "boot.ci(boot.out, conf = 0.95, type = \"all\", index = 1L:min(2L, length(boot.out$t0)), var.t0 = NULL, var.t = NULL, t0 = NULL, t = NULL, L = NULL, h = function(t) t, hdot = function(t) rep(1, length(t)), hinv = function(t) t, ...)",
  "description": "ブートストラップ信頼区間を計算します。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "ratio <- function(d, w) sum(d$x * w)/sum(d$u * w)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "brambles",
  "category": "bootパッケージ",
  "syntax": "brambles",
  "description": "「Spatial Location of Bramble Canes」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "brambles",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "breslow",
  "category": "bootパッケージ",
  "syntax": "breslow",
  "description": "「Smoking Deaths Among Doctors」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "breslow",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "calcium",
  "category": "bootパッケージ",
  "syntax": "calcium",
  "description": "「Calcium Uptake Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "calcium",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cane",
  "category": "bootパッケージ",
  "syntax": "cane",
  "description": "「Sugar-cane Disease Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cane",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "capability",
  "category": "bootパッケージ",
  "syntax": "capability",
  "description": "「Simulated Manufacturing Process Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "capability",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "catsM",
  "category": "bootパッケージ",
  "syntax": "catsM",
  "description": "「Weight Data for Domestic Cats」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "catsM",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cav",
  "category": "bootパッケージ",
  "syntax": "cav",
  "description": "「Position of Muscle Caveolae」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cav",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cd4",
  "category": "bootパッケージ",
  "syntax": "cd4",
  "description": "「CD4 Counts for HIV-Positive Patients」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cd4",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cd4.nested",
  "category": "bootパッケージ",
  "syntax": "cd4.nested",
  "description": "「Nested Bootstrap of cd4 data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cd4.nested",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "censboot",
  "category": "bootパッケージ",
  "syntax": "censboot(data, statistic, R, F.surv, G.surv, strata = matrix(1, n, 2), sim = \"ordinary\", cox = NULL, index = c(1, 2), ..., parallel = c(\"no\", \"multicore\", \"snow\"), ncpus = getOption(\"boot.ncpus\", 1L), cl = NULL)",
  "description": "打ち切りデータに対するブートストラップを行います。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "censboot(data)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cens.return",
  "category": "bootパッケージ",
  "syntax": "cens.return",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Bootstrap for Censored Data」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "cens.return",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "channing",
  "category": "bootパッケージ",
  "syntax": "channing",
  "description": "「Channing House Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "channing",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "claridge",
  "category": "bootパッケージ",
  "syntax": "claridge",
  "description": "「Genetic Links to Left-handedness」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "claridge",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cloth",
  "category": "bootパッケージ",
  "syntax": "cloth",
  "description": "「Number of Flaws in Cloth」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "cloth",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "co.transfer",
  "category": "bootパッケージ",
  "syntax": "co.transfer",
  "description": "「Carbon Monoxide Transfer」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "co.transfer",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coal",
  "category": "bootパッケージ",
  "syntax": "coal",
  "description": "「Dates of Coal Mining Disasters」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "coal",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "control",
  "category": "bootパッケージ",
  "syntax": "control(boot.out, L = NULL, distn = NULL, index = 1, t0 = NULL, t = NULL, bias.adj = FALSE, alpha = NULL, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Control Variate Calculations」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "control(boot.out)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "corr",
  "category": "bootパッケージ",
  "syntax": "corr(d, w = rep(1, nrow(d))/nrow(d))",
  "description": "重み付き相関係数を計算します（d は2列のデータフレーム）。",
  "example": "corr(data.frame(x = 1:5, y = c(2, 4, 5, 4, 6)))",
  "caution": "d の最初の2列を使います。",
  "status": "supported"
 },
 {
  "name": "cum3",
  "category": "bootパッケージ",
  "syntax": "cum3(a, b = a, c = a, unbiased = TRUE)",
  "description": "boot パッケージの関数で、公式見出しは「Calculate Third Order Cumulants」です。【未対応の理由】3次元配列を返すため、値モデルで表せないため",
  "example": "cum3(a)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "cv.glm",
  "category": "bootパッケージ",
  "syntax": "cv.glm(data, glmfit, cost = function(y, yhat) mean((y - yhat)^2), K = n)",
  "description": "boot パッケージの関数で、公式見出しは「Cross-validation for Generalized Linear Models」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "mammals.glm <- glm(log(brain) ~ log(body), data = mammals)\n(cv.err <- cv.glm(mammals, mammals.glm)$delta)\n(cv.err.6 <- cv.glm(mammals, mammals.glm, K = 6)$delta)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "darwin",
  "category": "bootパッケージ",
  "syntax": "darwin",
  "description": "「Darwin's Plant Height Differences」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "darwin",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dogs",
  "category": "bootパッケージ",
  "syntax": "dogs",
  "description": "「Cardiac Data for Domestic Dogs」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "dogs",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "downs.bc",
  "category": "bootパッケージ",
  "syntax": "downs.bc",
  "description": "「Incidence of Down's Syndrome in British Columbia」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "downs.bc",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ducks",
  "category": "bootパッケージ",
  "syntax": "ducks",
  "description": "「Behavioral and Plumage Characteristics of Hybrid Ducks」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "ducks",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "empinf",
  "category": "bootパッケージ",
  "syntax": "empinf(boot.out = NULL, data = NULL, statistic = NULL, type = NULL, stype = NULL, index = 1, t = NULL, strata = rep(1, n), eps = 0.001, ...)",
  "description": "経験影響値（empirical influence）を計算します。【未対応の理由】関数値を引数に取る高階関数であり、関数値の無い値モデルで再現できないため",
  "example": "ratio <- function(d, w) sum(d$x *w)/sum(d$u*w)\nempinf(data = city, statistic = ratio)\ncity.boot <- boot(city, ratio, 499, stype=\"w\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "envelope",
  "category": "bootパッケージ",
  "syntax": "envelope(boot.out = NULL, mat = NULL, level = 0.95, index = 1L:ncol(mat))",
  "description": "ブートストラップ推定量の包絡線（信頼帯）を計算します。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity$g[gravity$series == 8]\ngrav.z <- (grav1 - mean(grav1))/sqrt(var(grav1))\ngrav.gen <- function(dat, mle) rnorm(length(dat))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "exp.tilt",
  "category": "bootパッケージ",
  "syntax": "exp.tilt(L, theta = NULL, t0 = 0, lambda = NULL, strata = rep(1, length(L)))",
  "description": "boot パッケージの関数で、公式見出しは「Exponential Tilting」です。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >=7 , ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fir",
  "category": "bootパッケージ",
  "syntax": "fir",
  "description": "「Counts of Balsam-fir Seedlings」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "fir",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "freq.array",
  "category": "bootパッケージ",
  "syntax": "freq.array(i.array)",
  "description": "boot パッケージの関数で、公式見出しは「Bootstrap Frequency Arrays」です。【未対応の理由】boot オブジェクト（ブートストラップ結果）を前提とするため",
  "example": "freq.array(i.array)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "frets",
  "category": "bootパッケージ",
  "syntax": "frets",
  "description": "「Head Dimensions in Brothers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "frets",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "glm.diag",
  "category": "bootパッケージ",
  "syntax": "glm.diag(glmfit)",
  "description": "glm のブートストラップ診断量を計算します。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "glm.diag(glmfit)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "glm.diag.plots",
  "category": "bootパッケージ",
  "syntax": "glm.diag.plots(glmfit, glmdiag = glm.diag(glmfit), subset = NULL, iden = FALSE, labels = NULL, ret = FALSE)",
  "description": "boot パッケージの関数で、公式見出しは「Diagnostics plots for generalized linear models」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "leuk.mod <- glm(time ~ ag-1+log10(wbc), family = Gamma(log), data = leuk)\nleuk.diag <- glm.diag(leuk.mod)\nglm.diag.plots(leuk.mod, leuk.diag)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "gravity",
  "category": "bootパッケージ",
  "syntax": "gravity",
  "description": "「Acceleration Due to Gravity」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "gravity",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "grav",
  "category": "bootパッケージ",
  "syntax": "grav",
  "description": "「Acceleration Due to Gravity」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "grav",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "hirose",
  "category": "bootパッケージ",
  "syntax": "hirose",
  "description": "「Failure Time of PET Film」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "hirose",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "imp.weights",
  "category": "bootパッケージ",
  "syntax": "imp.weights(boot.out, def = TRUE, q = NULL)",
  "description": "boot パッケージの関数で、公式見出しは「Importance Sampling Weights」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "imp.weights(boot.out)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "inv.logit",
  "category": "bootパッケージ",
  "syntax": "inv.logit(x)",
  "description": "逆ロジット変換（ロジスティック関数）を計算します。plogis と同じ関数です。",
  "example": "inv.logit(c(-1, 0, 1))",
  "caution": "",
  "status": "supported"
 },
 {
  "name": "islay",
  "category": "bootパッケージ",
  "syntax": "islay",
  "description": "「Jura Quartzite Azimuths on Islay」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "islay",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "jack.after.boot",
  "category": "bootパッケージ",
  "syntax": "jack.after.boot(boot.out, index = 1, t = NULL, L = NULL, useJ = TRUE, stinf = TRUE, alpha = NULL, main = \"\", ylab = NULL, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Jackknife-after-Bootstrap Plots」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "jack.after.boot(boot.out)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "k3.linear",
  "category": "bootパッケージ",
  "syntax": "k3.linear(L, strata = NULL)",
  "description": "boot パッケージの関数で、公式見出しは「Linear Skewness Estimate」です。【未対応の理由】3次元配列を返すため、値モデルで表せないため",
  "example": "ratio <- function(d, w) sum(d$x * w)/sum(d$u * w)\nk3.linear(empinf(data = city, statistic = ratio))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "linear.approx",
  "category": "bootパッケージ",
  "syntax": "linear.approx(boot.out, L = NULL, index = 1, type = NULL, t0 = NULL, t = NULL, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Linear Approximation of Bootstrap Replicates」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "ratio <- function(d, w) sum(d$x * w)/sum(d$u * w)\ncity.boot <- boot(city, ratio, R = 499, stype = \"w\")\nbigcity.boot <- boot(bigcity, ratio, R = 499, stype = \"w\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lines.saddle.distn",
  "category": "bootパッケージ",
  "syntax": "lines.saddle.distn(x, dens = TRUE, h = function(u) u, J = function(u) 1, npts = 50, lty = 1, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Add a Saddlepoint Approximation to a Plot」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "expdata <- rexp(12)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "logit",
  "category": "bootパッケージ",
  "syntax": "logit(p)",
  "description": "ロジット変換（対数オッズ）を計算します。qlogis と同じ関数です。",
  "example": "logit(c(0.25, 0.5, 0.75))",
  "caution": "p が [0, 1] の範囲外では NaN になります（警告付き）。",
  "status": "supported"
 },
 {
  "name": "manaus",
  "category": "bootパッケージ",
  "syntax": "manaus",
  "description": "「Average Heights of the Rio Negro river at Manaus」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "manaus",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "melanoma",
  "category": "bootパッケージ",
  "syntax": "melanoma",
  "description": "「Survival from Malignant Melanoma」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "melanoma",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "motor",
  "category": "bootパッケージ",
  "syntax": "motor",
  "description": "「Data from a Simulated Motorcycle Accident」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "motor",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "neuro",
  "category": "bootパッケージ",
  "syntax": "neuro",
  "description": "「Neurophysiological Point Process Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "neuro",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nitrofen",
  "category": "bootパッケージ",
  "syntax": "nitrofen",
  "description": "「Toxicity of Nitrofen in Aquatic Systems」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "nitrofen",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nodal",
  "category": "bootパッケージ",
  "syntax": "nodal",
  "description": "「Nodal Involvement in Prostate Cancer」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "nodal",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "norm.ci",
  "category": "bootパッケージ",
  "syntax": "norm.ci(boot.out = NULL, conf = 0.95, index = 1, var.t0 = NULL, t0 = NULL, t = NULL, L = NULL, h = function(t) t, hdot = function(t) 1, hinv = function(t) t)",
  "description": "boot パッケージの関数で、公式見出しは「Normal Approximation Confidence Intervals」です。【未対応の理由】boot オブジェクト（ブートストラップ結果）を前提とするため",
  "example": "air.mean <- mean(aircondit$hours)\nair.n <- nrow(aircondit)\nair.v <- air.mean^2/air.n",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "nuclear",
  "category": "bootパッケージ",
  "syntax": "nuclear",
  "description": "「Nuclear Power Station Construction Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "nuclear",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "paulsen",
  "category": "bootパッケージ",
  "syntax": "paulsen",
  "description": "「Neurotransmission in Guinea Pig Brains」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "paulsen",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.boot",
  "category": "bootパッケージ",
  "syntax": "plot.boot(x, index = 1, t0 = NULL, t = NULL, jack = FALSE, qdist = \"norm\", nclass = NULL, df, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Plots of the Output of a Bootstrap Simulation」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "air.rg <- function(data, mle) rexp(length(data), 1/mle)\nair.boot <- boot(aircondit$hours, mean, R = 999, sim = \"parametric\",\n                 ran.gen = air.rg, mle = mean(aircondit$hours))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "poisons",
  "category": "bootパッケージ",
  "syntax": "poisons",
  "description": "「Animal Survival Times」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "poisons",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "polar",
  "category": "bootパッケージ",
  "syntax": "polar",
  "description": "「Pole Positions of New Caledonian Laterites」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "polar",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.boot",
  "category": "bootパッケージ",
  "syntax": "print.boot(x, digits = getOption(\"digits\"), index = 1L:ncol(boot.out$t), ...)",
  "description": "boot パッケージの関数で、公式見出しは「Print a Summary of a Bootstrap Object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.boot(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.bootci",
  "category": "bootパッケージ",
  "syntax": "print.bootci(x, hinv = NULL, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Print Bootstrap Confidence Intervals」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.bootci(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.saddle.distn",
  "category": "bootパッケージ",
  "syntax": "print.saddle.distn(x, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Print Quantiles of Saddlepoint Approximations」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.saddle.distn(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.simplex",
  "category": "bootパッケージ",
  "syntax": "print.simplex(x, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Print Solution to Linear Programming Problem」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.simplex(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "remission",
  "category": "bootパッケージ",
  "syntax": "remission",
  "description": "「Cancer Remission and Cell Activity」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "remission",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "saddle",
  "category": "bootパッケージ",
  "syntax": "saddle(A = NULL, u = NULL, wdist = \"m\", type = \"simp\", d = NULL, d1 = 1, init = rep(0.1, d), mu = rep(0.5, n), LR = FALSE, strata = NULL, K.adj = NULL, K2 = NULL)",
  "description": "鞍点近似による分布近似を計算します。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "saddle(A = aircondit$hours/12, u = 80)\nsaddle(A = cbind(aircondit$hours/12,1), u = c(80, 12),\n       wdist = \"p\", type = \"cond\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "saddle.distn",
  "category": "bootパッケージ",
  "syntax": "saddle.distn(A, u = NULL, alpha = NULL, wdist = \"m\", type = \"simp\", npts = 20, t = NULL, t0 = NULL, init = rep(0.1, d), mu = rep(0.5, n), LR = FALSE, strata = NULL, ...)",
  "description": "鞍点近似によるブートストラップ分布近似を計算します。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "air.t0 <- c(mean(aircondit$hours), sqrt(var(aircondit$hours)/12))\nsaddle.distn(A = cbind(aircondit$hours/12, 1), u = 12, wdist = \"p\",\n             type = \"cond\", t0 = air.t0)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "saddle.distn.object",
  "category": "bootパッケージ",
  "syntax": "saddle.distn.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Saddlepoint Distribution Approximation Objects」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "saddle.distn.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "salinity",
  "category": "bootパッケージ",
  "syntax": "salinity",
  "description": "「Water Salinity and River Discharge」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "salinity",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "simplex",
  "category": "bootパッケージ",
  "syntax": "simplex(a, A1 = NULL, b1 = NULL, A2 = NULL, b2 = NULL, A3 = NULL, b3 = NULL, maxi = FALSE, n.iter = n + 2 * m, eps = 1e-10)",
  "description": "線形計画法をシンプレックス法で解きます。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "enj <- c(200, 6000, 3000, -200)\nfat <- c(800, 6000, 1000, 400)\nvitx <- c(50, 3, 150, 100)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "simplex.object",
  "category": "bootパッケージ",
  "syntax": "simplex.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Linear Programming Solution Objects」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "simplex.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "smooth.f",
  "category": "bootパッケージ",
  "syntax": "smooth.f(theta, boot.out, index = 1, t = boot.out$t[, index], width = 0.5)",
  "description": "boot パッケージの関数で、公式見出しは「Smooth Distributions on Data Points」です。【未対応の理由】boot オブジェクト（statistic としてユーザー定義関数を必須とする boot() の結果）を前提とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[, 2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sunspot",
  "category": "bootパッケージ",
  "syntax": "sunspot",
  "description": "「Annual Mean Sunspot Numbers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "sunspot",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "survival",
  "category": "bootパッケージ",
  "syntax": "survival",
  "description": "「Survival of Rats after Radiation Doses」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "survival",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "tau",
  "category": "bootパッケージ",
  "syntax": "tau",
  "description": "「Tau Particle Decay Modes」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "tau",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "tilt.boot",
  "category": "bootパッケージ",
  "syntax": "tilt.boot(data, statistic, R, sim = \"ordinary\", stype = \"i\", strata = rep(1, n), L = NULL, theta = NULL, alpha = c(0.025, 0.975), tilt = TRUE, width = 0.5, index = 1, ...)",
  "description": "boot パッケージの関数で、公式見出しは「Non-parametric Tilted Bootstrap」です。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "grav1 <- gravity[as.numeric(gravity[,2]) >= 7, ]",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "tsboot",
  "category": "bootパッケージ",
  "syntax": "tsboot(tseries, statistic, R, l = NULL, sim = \"model\", endcorr = TRUE, n.sim = NROW(tseries), orig.t = TRUE, ran.gen = function(tser, n.sim, args) tser, ran.args = NULL, norm = TRUE, ..., parallel = c(\"no\", \"multicore\", \"snow\"), ncpus = getOption(\"boot.ncpus\", 1L), cl = NULL)",
  "description": "時系列データに対するブートストラップを行います。【未対応の理由】boot オブジェクトの生成・利用を前提とし、boot() 自体が statistic としてユーザー定義関数（関数値）を必須とするため、関数値を扱えないエンジンでは再現できないため",
  "example": "tsboot(tseries)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ts.return",
  "category": "bootパッケージ",
  "syntax": "ts.return",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Bootstrapping of Time Series」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "ts.return",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "tuna",
  "category": "bootパッケージ",
  "syntax": "tuna",
  "description": "「Tuna Sighting Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "tuna",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "urine",
  "category": "bootパッケージ",
  "syntax": "urine",
  "description": "「Urine Analysis Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "urine",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "var.linear",
  "category": "bootパッケージ",
  "syntax": "var.linear(L, strata = NULL)",
  "description": "経験影響値 L から線形近似の分散を計算します。",
  "example": "var.linear(c(1, 2, 3))",
  "caution": "strata を与えると層ごとに分けて合計します。",
  "status": "supported"
 },
 {
  "name": "wool",
  "category": "bootパッケージ",
  "syntax": "wool",
  "description": "「Australian Relative Wool Prices」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "wool",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "agnes",
  "category": "clusterパッケージ",
  "syntax": "agnes(x, diss = inherits(x, \"dist\"), metric = \"euclidean\", stand = FALSE, method = \"average\", par.method, keep.diss = n < 100, keep.data = !diss, trace.lev = 0)",
  "description": "凝集型階層クラスタリング（AGNES）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "agn1 <- agnes(votes.repub, metric = \"manhattan\", stand = TRUE)\nagn1\nplot(agn1)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "agnes.object",
  "category": "clusterパッケージ",
  "syntax": "agnes.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Agglomerative Nesting (AGNES) Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "ag.ag <- agnes(agriculture)\nclass(ag.ag)\npltree(ag.ag) # the dendrogram",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "agriculture",
  "category": "clusterパッケージ",
  "syntax": "agriculture",
  "description": "「European Union Agricultural Workforces」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "daisy(agriculture, metric = \"euclidean\", stand = FALSE)\nplot(pam(agriculture, 2))\nplot(agnes(agriculture))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "animals",
  "category": "clusterパッケージ",
  "syntax": "animals",
  "description": "「Attributes of Animals」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "apply(animals,2, table) # simple overview\nma <- mona(animals)\nma",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "bannerplot",
  "category": "clusterパッケージ",
  "syntax": "bannerplot(x, w = rev(x$height), fromLeft = TRUE, main = NULL, sub = NULL, xlab = \"Height\", adj = 0, col = c(2, 0), border = 0, axes = TRUE, frame.plot = axes, rev.xax = !fromLeft, xax.pretty = TRUE, labels = NULL, nmax.lab = 35, max.strlen = 5, yax.do = axes && length(x$order) <= nmax.lab, yaxRight = fromLeft, y.mar = 2.4 + max.strlen/2.5, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plot Banner (of Hierarchical Clustering)」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "bannerplot(agnes(agriculture), main = \"Bannerplot\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "chorSub",
  "category": "clusterパッケージ",
  "syntax": "chorSub",
  "description": "「Subset of C-horizon of Kola Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "summary(chorSub)\npairs(chorSub, gap= .1)# some outliers",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clara",
  "category": "clusterパッケージ",
  "syntax": "clara(x, k, metric = c(\"euclidean\", \"manhattan\", \"jaccard\"), stand = FALSE, cluster.only = FALSE, samples = 5, sampsize = min(n, 40 + 2 * k), trace = 0, medoids.x = TRUE, keep.data = medoids.x, rngR = FALSE, pamLike = FALSE, correct.d = TRUE)",
  "description": "大規模データ向けのクラスタリング（CLARA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "x <- rbind(cbind(rnorm(200,0,8), rnorm(200,0,8)),\n           cbind(rnorm(300,50,8), rnorm(300,50,8)))\nclarax <- clara(x, 2, samples=50)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clara.object",
  "category": "clusterパッケージ",
  "syntax": "clara.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Clustering Large Applications (CLARA) Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "clara.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusGap",
  "category": "clusterパッケージ",
  "syntax": "clusGap(x, FUNcluster, K.max, B = 100, d.power = 1, spaceH0 = c(\"scaledPCA\", \"original\"), verbose = interactive(), ...)",
  "description": "ギャップ統計量でクラスタ数を推定します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(mets <- eval(formals(maxSE)$method))\nfk <- c(2,3,5,4,7,8,5,4)\nsk <- c(1,1,2,1,1,3,1,1)/2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "maxSE",
  "category": "clusterパッケージ",
  "syntax": "maxSE(f, SE.f, method = c(\"firstSEmax\", \"Tibs2001SEmax\", \"globalSEmax\", \"firstmax\", \"globalmax\"), SE.factor = 1)",
  "description": "ギャップ統計量でクラスタ数を推定します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(mets <- eval(formals(maxSE)$method))\nfk <- c(2,3,5,4,7,8,5,4)\nsk <- c(1,1,2,1,1,3,1,1)/2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.clusGap",
  "category": "clusterパッケージ",
  "syntax": "print.clusGap(x, method = \"firstSEmax\", SE.factor = 1, ...)",
  "description": "「Gap Statistic for Estimating the Number of Clusters」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "(mets <- eval(formals(maxSE)$method))\nfk <- c(2,3,5,4,7,8,5,4)\nsk <- c(1,1,2,1,1,3,1,1)/2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.clusGap",
  "category": "clusterパッケージ",
  "syntax": "plot.clusGap(x, type = \"b\", xlab = \"k\", ylab = expression(Gap[k]), main = NULL, do.arrows = TRUE, arrowArgs = list(col = \"red3\", length = 1/16, angle = 90, code = 3), ...)",
  "description": "「Gap Statistic for Estimating the Number of Clusters」に関する 作図を行う S3 メソッドです。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "(mets <- eval(formals(maxSE)$method))\nfk <- c(2,3,5,4,7,8,5,4)\nsk <- c(1,1,2,1,1,3,1,1)/2",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusplot.default",
  "category": "clusterパッケージ",
  "syntax": "clusplot.default(x, clus, diss = FALSE, s.x.2d = mkCheckX(x, diss), stand = FALSE, lines = 2, shade = FALSE, color = FALSE, labels = 0, plotchar = TRUE, col.p = \"dark green\", col.txt = col.p, col.clus = if (color) c(2, 4, 6, 3) else 5, cex = 1, cex.txt = cex, span = TRUE, add = FALSE, xlim = NULL, ylim = NULL, main = paste(\"CLUSPLOT(\", deparse1(substitute(x)), \")\"), sub = paste(\"These two components explain\", round(100 * var.dec, digits = 2), \"% of the point variability.\"), xlab = \"Component 1\", ylab = \"Component 2\", verbose = getOption(\"verbose\"), ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Bivariate Cluster Plot (clusplot) Default Method」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "votes.diss <- daisy(votes.repub)\npamv <- pam(votes.diss, 2, diss = TRUE)\nclusplot(pamv, shade = TRUE)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusplot",
  "category": "clusterパッケージ",
  "syntax": "clusplot(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Bivariate Cluster Plot (of a Partitioning Object)」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "x <- rbind(cbind(rnorm(10,0,0.5), rnorm(10,0,0.5)),\n           cbind(rnorm(15,5,0.5), rnorm(15,5,0.5)))\nclusplot(pam(x, 2))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "clusplot.partition",
  "category": "clusterパッケージ",
  "syntax": "clusplot.partition(x, main = NULL, dist = NULL, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Bivariate Cluster Plot (of a Partitioning Object)」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "x <- rbind(cbind(rnorm(10,0,0.5), rnorm(10,0,0.5)),\n           cbind(rnorm(15,5,0.5), rnorm(15,5,0.5)))\nclusplot(pam(x, 2))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "meanabsdev",
  "category": "clusterパッケージ",
  "syntax": "meanabsdev(y)",
  "description": "平均絶対偏差（平均からの絶対偏差の平均）を計算します。",
  "example": "meanabsdev(c(1, 2, 3, 4))",
  "caution": "NA は除いて計算します。",
  "status": "supported"
 },
 {
  "name": "coefHier",
  "category": "clusterパッケージ",
  "syntax": "coefHier(object)",
  "description": "cluster パッケージの関数で、公式見出しは「Agglomerative / Divisive Coefficient for 'hclust' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "aa <- agnes(agriculture)\ncoef(aa) # really just extracts aa$ac\ncoef(as.hclust(aa))# recomputes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef.hclust",
  "category": "clusterパッケージ",
  "syntax": "coef.hclust(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Agglomerative / Divisive Coefficient for 'hclust' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "aa <- agnes(agriculture)\ncoef(aa) # really just extracts aa$ac\ncoef(as.hclust(aa))# recomputes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "coef.twins",
  "category": "clusterパッケージ",
  "syntax": "coef.twins(object, ...)",
  "description": "「Agglomerative / Divisive Coefficient for 'hclust' Objects」に関する 係数の抽出を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "aa <- agnes(agriculture)\ncoef(aa) # really just extracts aa$ac\ncoef(as.hclust(aa))# recomputes",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "daisy",
  "category": "clusterパッケージ",
  "syntax": "daisy(x, metric = c(\"euclidean\", \"manhattan\", \"gower\"), stand = FALSE, type = list(), weights = rep.int(1, p), warnBin = warnType, warnAsym = warnType, warnConst = warnType, warnType = TRUE)",
  "description": "非類似度（dissimilarity）行列を計算します。【未対応の理由】非類似度オブジェクト（dist クラス）を返すため",
  "example": "d.agr <- daisy(agriculture, metric = \"euclidean\", stand = FALSE)\nd.agr\nas.matrix(d.agr)[,\"DK\"] # via as.matrix.dist(.)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "diana",
  "category": "clusterパッケージ",
  "syntax": "diana(x, diss = inherits(x, \"dist\"), metric = \"euclidean\", stand = FALSE, stop.at.k = FALSE, keep.diss = n < 100, keep.data = !diss, trace.lev = 0)",
  "description": "分割型階層クラスタリング（DIANA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "dv <- diana(votes.repub, metric = \"manhattan\", stand = TRUE)\nprint(dv)\nplot(dv)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "diana.object",
  "category": "clusterパッケージ",
  "syntax": "diana.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「DIvisive ANAlysis Clustering」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "dv <- diana(votes.repub, metric = \"manhattan\", stand = TRUE)\nprint(dv)\nplot(dv)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "dissimilarity.object",
  "category": "clusterパッケージ",
  "syntax": "dissimilarity.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Dissimilarity Matrix Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "dissimilarity.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ellipsoidhull",
  "category": "clusterパッケージ",
  "syntax": "ellipsoidhull(x, tol = 0.01, maxit = 5000, ret.wt = FALSE, ret.sqdist = FALSE, ret.pr = FALSE)",
  "description": "データの周りの楕円体ハルを計算します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "x <- rnorm(100)\nxy <- unname(cbind(x, rnorm(100) + 2*x + 10))\nexy. <- ellipsoidhull(xy)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.ellipsoid",
  "category": "clusterパッケージ",
  "syntax": "print.ellipsoid(x, digits = max(1, getOption(\"digits\") - 2), ...)",
  "description": "「Compute the Ellipsoid Hull or Spanning Ellipsoid of a Point Set」に関する 表示を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "x <- rnorm(100)\nxy <- unname(cbind(x, rnorm(100) + 2*x + 10))\nexy. <- ellipsoidhull(xy)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fanny",
  "category": "clusterパッケージ",
  "syntax": "fanny(x, k, diss = inherits(x, \"dist\"), memb.exp = 2, metric = c(\"euclidean\", \"manhattan\", \"SqEuclidean\"), stand = FALSE, iniMem.p = NULL, cluster.only = FALSE, keep.diss = !diss && !cluster.only && n < 100, keep.data = !diss && !cluster.only, maxit = 500, tol = 1e-15, trace.lev = 0)",
  "description": "ファジィクラスタリング（FANNY）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "x <- rbind(cbind(rnorm(10, 0, 0.5), rnorm(10, 0, 0.5)),\n           cbind(rnorm(15, 5, 0.5), rnorm(15, 5, 0.5)),\n           cbind(rnorm( 3,3.2,0.5), rnorm( 3,3.2,0.5)))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "fanny.object",
  "category": "clusterパッケージ",
  "syntax": "fanny.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Fuzzy Analysis (FANNY) Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "fanny.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "flower",
  "category": "clusterパッケージ",
  "syntax": "flower",
  "description": "「Flower Characteristics」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "str(flower) # factors, ordered, numeric",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "lower.to.upper.tri.inds",
  "category": "clusterパッケージ",
  "syntax": "lower.to.upper.tri.inds(n)",
  "description": "行列の下三角部分の添字（列優先）を上三角部分の添字へ変換するための添字ベクトルを返します。",
  "example": "lower.to.upper.tri.inds(4)",
  "caution": "n は 2 以上です。",
  "status": "supported"
 },
 {
  "name": "upper.to.lower.tri.inds",
  "category": "clusterパッケージ",
  "syntax": "upper.to.lower.tri.inds(n)",
  "description": "行列の上三角部分の添字（列優先）を下三角部分の添字へ変換するための添字ベクトルを返します。",
  "example": "upper.to.lower.tri.inds(4)",
  "caution": "n は 2 以上です。",
  "status": "supported"
 },
 {
  "name": "medoids",
  "category": "clusterパッケージ",
  "syntax": "medoids",
  "description": "パッケージやオブジェクトのドキュメント見出し「Compute pam -consistent Medoids from Clustering」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "agn1 <- agnes(votes.repub, metric = \"manhattan\", stand = TRUE)\nagn2 <- agnes(daisy(votes.repub), diss = TRUE, method = \"complete\")\nagnS <- agnes(votes.repub, method = \"flexible\", par.meth = 0.625)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mona",
  "category": "clusterパッケージ",
  "syntax": "mona(x, trace.lev = 0)",
  "description": "二値データの単調クラスタリング（MONA）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "ma <- mona(animals)\nma\nplot(ma)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "mona.object",
  "category": "clusterパッケージ",
  "syntax": "mona.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Monothetic Analysis (MONA) Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "mona.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pam",
  "category": "clusterパッケージ",
  "syntax": "pam(x, k, diss = inherits(x, \"dist\"), metric = c(\"euclidean\", \"manhattan\"), medoids = if (is.numeric(nstart)) \"random\", nstart = if (variant == \"faster\") 1L else NA, stand = FALSE, cluster.only = FALSE, do.swap = TRUE, keep.diss = !diss && !cluster.only && n < 100, keep.data = !diss && !cluster.only, variant = c(\"original\", \"o_1\", \"o_2\", \"f_3\", \"f_4\", \"f_5\", \"faster\"), pamonce = FALSE, trace.lev = 0)",
  "description": "メドイド分割クラスタリング（PAM）を行います。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "x <- rbind(cbind(rnorm(10,0,0.5), rnorm(10,0,0.5)),\n           cbind(rnorm(15,5,0.5), rnorm(15,5,0.5)))\npamx <- pam(x, 2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pam.object",
  "category": "clusterパッケージ",
  "syntax": "pam.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Partitioning Around Medoids (PAM) Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "x <- c(rnorm(50), rnorm(50,mean=5), rnorm(30,mean=15))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "partition",
  "category": "clusterパッケージ",
  "syntax": "partition",
  "description": "パッケージやオブジェクトのドキュメント見出し「Partitioning Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "partition",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "partition.object",
  "category": "clusterパッケージ",
  "syntax": "partition.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Partitioning Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "partition.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plantTraits",
  "category": "clusterパッケージ",
  "syntax": "plantTraits",
  "description": "「Plant Species Traits Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "dai.b <- daisy(plantTraits,\n               type = list(ordratio = 4:11, symm = 12:13, asymm = 14:31))\nagn.trts <- agnes(dai.b, method=\"ward\")",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.agnes",
  "category": "clusterパッケージ",
  "syntax": "plot.agnes(x, ask = FALSE, which.plots = NULL, main = NULL, sub = paste(\"Agglomerative Coefficient = \", round(x$ac, digits = 2)), adj = 0, nmax.lab = 35, max.strlen = 5, xax.pretty = TRUE, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plots of an Agglomerative Hierarchical Clustering」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "cS <- as.character(Sp <- iris$Species)\ncS[Sp == \"setosa\"] <- \"S\"\ncS[Sp == \"versicolor\"] <- \"V\"",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.diana",
  "category": "clusterパッケージ",
  "syntax": "plot.diana(x, ask = FALSE, which.plots = NULL, main = NULL, sub = paste(\"Divisive Coefficient = \", round(x$dc, digits = 2)), adj = 0, nmax.lab = 35, max.strlen = 5, xax.pretty = TRUE, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plots of a Divisive Hierarchical Clustering」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "example(diana)# -> dv <- diana(....)\nplot(dv, which = 1, nmax.lab = 100)\nop <- par(mar = par(\"mar\") + c(0, 2, 0,0))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.mona",
  "category": "clusterパッケージ",
  "syntax": "plot.mona(x, main = paste(\"Banner of \", deparse1(x$call)), sub = NULL, xlab = \"Separation step\", col = c(2, 0), axes = TRUE, adj = 0, nmax.lab = 35, max.strlen = 5, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Banner of Monothetic Divisive Hierarchical Clusterings」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "plot.mona(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.partition",
  "category": "clusterパッケージ",
  "syntax": "plot.partition(x, ask = FALSE, which.plots = NULL, nmax.lab = 40, max.strlen = 5, data = x$data, dist = NULL, stand = FALSE, lines = 2, shade = FALSE, color = FALSE, labels = 0, plotchar = TRUE, span = TRUE, xlim = NULL, ylim = NULL, main = NULL, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plot of a Partition of the Data Set」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "x <- rbind(cbind(rnorm(10,0,0.5), rnorm(10,0,0.5)),\n           cbind(rnorm(15,5,0.5), rnorm(15,5,0.5)))\nplot(pam(x, 2))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pltree",
  "category": "clusterパッケージ",
  "syntax": "pltree(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plot Clustering Tree of a Hierarchical Clustering」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "agn <- agnes(votes.repub)\npltree(agn)\ndagn  <- as.dendrogram(as.hclust(agn))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pltree.twins",
  "category": "clusterパッケージ",
  "syntax": "pltree.twins(x, main = paste(\"Dendrogram of \", deparse1(x$call)), labels = NULL, ylab = \"Height\", ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Plot Clustering Tree of a Hierarchical Clustering」です。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "agn <- agnes(votes.repub)\npltree(agn)\ndagn  <- as.dendrogram(as.hclust(agn))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "pluton",
  "category": "clusterパッケージ",
  "syntax": "pluton",
  "description": "「Isotopic Composition Plutonium Batches」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "hist(apply(pluton,1,sum), col = \"gray\") # between 94% and 100%\npu5 <- pluton\npu5$Pu242 <- 100 - apply(pluton,1,sum) # the remaining isotope.",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "predict.ellipsoid",
  "category": "clusterパッケージ",
  "syntax": "predict.ellipsoid(object, n.out = 201, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Predict Method for Ellipsoid Objects」です。【未対応の理由】ellipsoid オブジェクトを前提とするため",
  "example": "set.seed(143)\nx <- rt(200, df=3)\ny <- 3*x + rt(200, df=2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ellipsoidPoints",
  "category": "clusterパッケージ",
  "syntax": "ellipsoidPoints(A, d2, loc, n.half = 201)",
  "description": "cluster パッケージの関数で、公式見出しは「Predict Method for Ellipsoid Objects」です。【未対応の理由】ellipsoid オブジェクトを前提とするため",
  "example": "set.seed(143)\nx <- rt(200, df=3)\ny <- 3*x + rt(200, df=2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.agnes",
  "category": "clusterパッケージ",
  "syntax": "print.agnes(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print Method for AGNES Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.agnes(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.clara",
  "category": "clusterパッケージ",
  "syntax": "print.clara(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print Method for CLARA Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.clara(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.diana",
  "category": "clusterパッケージ",
  "syntax": "print.diana(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print Method for DIANA Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.diana(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.dissimilarity",
  "category": "clusterパッケージ",
  "syntax": "print.dissimilarity(x, diag = NULL, upper = NULL, digits = getOption(\"digits\"), justify = \"none\", right = TRUE, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for Dissimilarity Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "sd <- summary(daisy(matrix(rnorm(100), 20,5)))\n sd # -> print.summary.dissimilarity(.)\n str(sd)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.dissimilarity",
  "category": "clusterパッケージ",
  "syntax": "summary.dissimilarity(object, digits = max(3, getOption(\"digits\") - 2), ...)",
  "description": "「Print and Summary Methods for Dissimilarity Objects」に関する 要約を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "sd <- summary(daisy(matrix(rnorm(100), 20,5)))\n sd # -> print.summary.dissimilarity(.)\n str(sd)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.dissimilarity",
  "category": "clusterパッケージ",
  "syntax": "print.summary.dissimilarity(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for Dissimilarity Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "sd <- summary(daisy(matrix(rnorm(100), 20,5)))\n sd # -> print.summary.dissimilarity(.)\n str(sd)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.fanny",
  "category": "clusterパッケージ",
  "syntax": "print.fanny(x, digits = getOption(\"digits\"), ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for FANNY Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.fanny(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.fanny",
  "category": "clusterパッケージ",
  "syntax": "summary.fanny(object, ...)",
  "description": "「Print and Summary Methods for FANNY Objects」に関する 要約を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary.fanny(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.fanny",
  "category": "clusterパッケージ",
  "syntax": "print.summary.fanny(x, digits = getOption(\"digits\"), ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for FANNY Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.summary.fanny(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.mona",
  "category": "clusterパッケージ",
  "syntax": "print.mona(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print Method for MONA Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.mona(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.pam",
  "category": "clusterパッケージ",
  "syntax": "print.pam(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Print Method for PAM Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.pam(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "ruspini",
  "category": "clusterパッケージ",
  "syntax": "ruspini",
  "description": "「Ruspini Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "plot(pam(ruspini, 4))\nplot(fanny(ruspini, 5))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "silhouette",
  "category": "clusterパッケージ",
  "syntax": "silhouette(x, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】silhouette オブジェクト（属性つき行列）を前提とするため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "silhouette.clara",
  "category": "clusterパッケージ",
  "syntax": "silhouette.clara(x, full = FALSE, subset = NULL, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】silhouette オブジェクト（属性つき行列）を前提とするため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "silhouette.default",
  "category": "clusterパッケージ",
  "syntax": "silhouette.default(x, dist, dmatrix, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】silhouette オブジェクト（属性つき行列）を前提とするため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "silhouette.partition",
  "category": "clusterパッケージ",
  "syntax": "silhouette.partition(x, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】silhouette オブジェクト（属性つき行列）を前提とするため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sortSilhouette",
  "category": "clusterパッケージ",
  "syntax": "sortSilhouette(object, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】silhouette オブジェクト（属性つき行列）を前提とするため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.silhouette",
  "category": "clusterパッケージ",
  "syntax": "summary.silhouette(object, FUN = mean, ...)",
  "description": "「Compute or Extract Silhouette Information from Clustering」に関する 要約を行う S3 メソッドです。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.silhouette",
  "category": "clusterパッケージ",
  "syntax": "print.summary.silhouette(x, ...)",
  "description": "シルエット係数を計算します。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "plot.silhouette",
  "category": "clusterパッケージ",
  "syntax": "plot.silhouette(x, nmax.lab = 40, max.strlen = 5, main = NULL, sub = NULL, xlab = expression(\"Silhouette width \" * s[i]), col = \"gray\", do.col.sort = length(col) > 1, border = 0, cex.names = par(\"cex.axis\"), do.n.k = TRUE, do.clus.stat = TRUE, ...)",
  "description": "「Compute or Extract Silhouette Information from Clustering」に関する 作図を行う S3 メソッドです。【未対応の理由】グラフィックスデバイスへの描画であり、値モデルでは再現できないため",
  "example": "pr4 <- pam(ruspini, 4)\nstr(si <- silhouette(pr4))\n(ssi <- summary(si))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "sizeDiss",
  "category": "clusterパッケージ",
  "syntax": "sizeDiss(d)",
  "description": "cluster パッケージの関数で、公式見出しは「Sample Size of Dissimilarity Like Object」です。【未対応の理由】非類似度オブジェクト（dist クラス）を前提とするため",
  "example": "sizeDiss(1:10)# 5, since 10 == 5 * (5 - 1) / 2\nsizeDiss(1:9) # NA\nn <- 1:100",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.agnes",
  "category": "clusterパッケージ",
  "syntax": "summary.agnes(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'agnes' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(agnes(agriculture))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.agnes",
  "category": "clusterパッケージ",
  "syntax": "print.summary.agnes(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'agnes' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary(agnes(agriculture))",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.clara",
  "category": "clusterパッケージ",
  "syntax": "summary.clara(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'clara' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(47)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.clara",
  "category": "clusterパッケージ",
  "syntax": "print.summary.clara(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'clara' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "set.seed(47)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.diana",
  "category": "clusterパッケージ",
  "syntax": "summary.diana(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'diana' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary.diana(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.diana",
  "category": "clusterパッケージ",
  "syntax": "print.summary.diana(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'diana' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.summary.diana(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.mona",
  "category": "clusterパッケージ",
  "syntax": "summary.mona(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'mona' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary.mona(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.mona",
  "category": "clusterパッケージ",
  "syntax": "print.summary.mona(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for 'mona' Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.summary.mona(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "summary.pam",
  "category": "clusterパッケージ",
  "syntax": "summary.pam(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for PAM Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "summary.pam(object)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "print.summary.pam",
  "category": "clusterパッケージ",
  "syntax": "print.summary.pam(x, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Summary Method for PAM Objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "print.summary.pam(x)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "twins.object",
  "category": "clusterパッケージ",
  "syntax": "twins.object",
  "description": "オブジェクトの構造を説明するドキュメント見出し「Hierarchical Clustering Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "twins.object",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "twins",
  "category": "clusterパッケージ",
  "syntax": "twins",
  "description": "パッケージやオブジェクトのドキュメント見出し「Hierarchical Clustering Object」です。【未対応の理由】ドキュメント専用の見出しであり、実在する関数ではないため",
  "example": "twins",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "volume",
  "category": "clusterパッケージ",
  "syntax": "volume(object, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Compute the Volume (of an Ellipsoid)」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "myEl <- structure(list(cov = rbind(c(3,1),1:2), loc = c(0,0), d2 = 10),\n                   class = \"ellipsoid\")\nvolume(myEl)# i.e. \"area\" here (d = 2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "volume.ellipsoid",
  "category": "clusterパッケージ",
  "syntax": "volume.ellipsoid(object, log = FALSE, ...)",
  "description": "cluster パッケージの関数で、公式見出しは「Compute the Volume (of an Ellipsoid)」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
  "example": "myEl <- structure(list(cov = rbind(c(3,1),1:2), loc = c(0,0), d2 = 10),\n                   class = \"ellipsoid\")\nvolume(myEl)# i.e. \"area\" here (d = 2)",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "votes.repub",
  "category": "clusterパッケージ",
  "syntax": "votes.repub",
  "description": "「Votes for Republican Candidate in Presidential Elections」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "votes.repub",
  "caution": "",
  "status": "unsupported"
 },
 {
  "name": "xclara",
  "category": "clusterパッケージ",
  "syntax": "xclara",
  "description": "「Bivariate Data Set with 3 Clusters」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
  "example": "plot(xclara, cex = 3/4, col = rep(1:3, each=1000))\np.ID <- c(78, 1411, 2535) ## PAM's medoid indices  == pam(xclara, 3)$id.med\ntext(xclara[p.ID,], labels = 1:3, cex=2, col=1:3)",
  "caution": "",
  "status": "unsupported"
 }
];
