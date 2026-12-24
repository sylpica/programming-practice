// バッチ117 rtexts117 レーン：R 文面系 G-12 是正（RG-1564 15件／RG-1565 88件／RG-1566 1件＋
// 全カタログ走査追加分3件＝mgcv の print.gam／print.anova.gam／print.summary.gam）のピン。
// 根拠は第41試行報告書 §3 #12・#13、adjud 裁定1、実 R 4.3.3 の Rd（tools::Rd_db 抽出）。
// 走査追加分の裁定経緯：全カタログ（7,579件）走査で T1 定型文の print.* 表示専用メソッドは
// 列挙15件のほかに mgcv 3件が残存していた（第41試行の rdesc 二分は claims 除外集合を含まない
// 残存集合のみが対象だったため未検出）。表示専用 print への T1 流用は RG-1564 と同型のため
// 統括裁定待ちの「走査追加分」として本バッチで是正した。plot.gam／summary.gam は作図・要約であり、
// 表示系同型4件・summary.* 観察分離の先例に従い観察分離として不変更をピン留めする。
// ピン裁定：バッチ115テストの計数ピン（T1 396件／データセット形 367件）は本バッチ是正により
// T1 351件（-45＝print 18件＋RG-1565 中の T1 保持 27件）／データセット形 366件（RG-1566）へ
// 変化するため、バッチ115テスト側の数値を本バッチで張り替えた（同ファイル内コメント参照）。
import { test} from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as ref_part11} from "../js/types/r/reference-advanced-part11.js";
import { referenceAdvanced as ref_part12} from "../js/types/r/reference-advanced-part12.js";
import { referenceAdvanced as ref_part13} from "../js/types/r/reference-advanced-part13.js";
import { referenceAdvanced as ref_part14} from "../js/types/r/reference-advanced-part14.js";
import { referenceAdvanced as ref_part15} from "../js/types/r/reference-advanced-part15.js";
import { referenceAdvanced as ref_part16} from "../js/types/r/reference-advanced-part16.js";
import { referenceAdvanced as refAll} from "../js/types/r/reference-advanced.js";

const MARK = "";
const T1 = "適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため";
const DS_REASON = "データセット（実データ）であり、呼び出せる関数ではないため";
const byNameCat = (arr, name, category) => arr.find((r) => r.name === name && r.category === category);
const ARRS = { ref_part11, ref_part12, ref_part13, ref_part14, ref_part15, ref_part16};
const EXPECTED = [
 {
  "arr": "ref_part11",
  "name": "print.glm.dose",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "glm の結果から有効用量（ED50 等）を計算します。【未対応の理由】glm.dose オブジェクト（dose.p による二項アッセイモデルの用量予測の結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.gamma.shape",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "MASS パッケージの関数で、公式見出しは「Estimate the Shape Parameter of the Gamma Distribution in a GLM Fit」です。【未対応の理由】gamma.shape オブジェクト（GLM 適合に対するガンマ分布の形状パラメータの最尤推定の結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.lda",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Linear Discriminant Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】lda オブジェクト（線形判別分析の適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.ridgelm",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Ridge Regression」に関する 表示を行う S3 メソッドです。【未対応の理由】ridgelm オブジェクト（リッジ回帰の適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.qda",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Quadratic Discriminant Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】qda オブジェクト（二次判別分析の適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.rlm",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Robust Fitting of Linear Models」に関する 表示を行う S3 メソッドです。【未対応の理由】rlm オブジェクト（ロバスト線形モデルの適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.rms.curv",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "MASS パッケージの関数で、公式見出しは「Relative Curvature Measures for Non-Linear Regression」です。【未対応の理由】rms.curv オブジェクト（非線形回帰の相対曲率の計算結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.summary.loglm",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'loglm'」です。【未対応の理由】summary.loglm オブジェクト（loglm 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.summary.negbin",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "MASS パッケージの関数で、公式見出しは「Summary Method Function for Objects of Class 'negbin'」です。【未対応の理由】summary.negbin オブジェクト（negbin 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.summary.rlm",
  "category": "MASSパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "MASS パッケージの関数で、公式見出しは「Summary Method for Robust Linear Models」です。【未対応の理由】summary.rlm オブジェクト（rlm 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.multinom",
  "category": "nnetパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Fit Multinomial Log-linear Models」に関する 表示を行う S3 メソッドです。【未対応の理由】multinom オブジェクト（多項ログ線形モデルの適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.summary.multinom",
  "category": "nnetパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "多項ロジットモデル（ニューラルネットワーク形式）を当てはめます。【未対応の理由】summary.multinom オブジェクト（multinom 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.nnet",
  "category": "nnetパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "「Fit Neural Networks」に関する 表示を行う S3 メソッドです。【未対応の理由】nnet オブジェクト（ニューラルネットワークの適合結果）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.summary.nnet",
  "category": "nnetパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "単一隠れ層のニューラルネットワークを当てはめます。【未対応の理由】summary.nnet オブジェクト（nnet 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part11",
  "name": "print.rpart",
  "category": "rpartパッケージ",
  "group": "RG1564",
  "subtype": "",
  "neu": "rpart パッケージの関数で、公式見出しは「Print an Rpart Object」です。【未対応の理由】rpart オブジェクト（再帰分割・回帰木の適合結果）を前提とするため"
 },
 {
  "arr": "ref_part14",
  "name": "print.gam",
  "category": "mgcvパッケージ",
  "group": "scan-add",
  "subtype": "",
  "neu": "mgcv パッケージの関数で、公式見出しは「Print a Generalized Additive Model object.」です。【未対応の理由】gam オブジェクト（一般化加法モデルの適合結果）を前提とするため"
 },
 {
  "arr": "ref_part14",
  "name": "print.anova.gam",
  "category": "mgcvパッケージ",
  "group": "scan-add",
  "subtype": "",
  "neu": "mgcv パッケージの関数で、公式見出しは「Approximate hypothesis tests related to  GAM fits」です。【未対応の理由】anova.gam オブジェクト（GAM 適合に関する仮説検定の結果）を前提とするため"
 },
 {
  "arr": "ref_part14",
  "name": "print.summary.gam",
  "category": "mgcvパッケージ",
  "group": "scan-add",
  "subtype": "",
  "neu": "mgcv パッケージの関数で、公式見出しは「Summary for a GAM fit」です。【未対応の理由】summary.gam オブジェクト（GAM 適合結果の要約）を前提とするため"
 },
 {
  "arr": "ref_part12",
  "name": "Matrix-notyet",
  "category": "Matrixパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Virtual Classes Not Yet Really Implemented and Used」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "corClasses",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Correlation Structure Classes」のクラス一覧トピックです。【未対応の理由】オブジェクトのクラス一覧を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "corStruct",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Correlation Structure Classes」のクラス一覧トピックです。【未対応の理由】オブジェクトのクラス一覧を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "glsObject",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Fitted gls Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "gnlsObject",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Fitted gnls Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "lmeObject",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Fitted lme Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "nlmeObject",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Fitted nlme Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "pdClasses",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Positive-Definite Matrix Classes」のクラス一覧トピックです。【未対応の理由】オブジェクトのクラス一覧を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "varClasses",
  "category": "nlmeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Variance Function Classes」のクラス一覧トピックです。【未対応の理由】オブジェクトのクラス一覧を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part13",
  "name": "survreg.object",
  "category": "survivalパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Parametric Survival Model Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "NCV",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Neighbourhood Cross Validation」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "bug.reports.mgcv",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Reporting mgcv bugs.」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "choose.k",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Basis dimension choice for smooths」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "cox.pht",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Additive Cox proportional hazard models with time varying covariates」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "factor.smooth.interaction",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Factor smooth interactions in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "factor.smooth",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Factor smooth interactions in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "family.mgcv",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Distribution families in mgcv」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gam.convergence",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「GAM convergence and performance issues」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gam.performance",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「GAM convergence and performance issues」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gam.models",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Specifying generalized additive models」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gam.scale",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Scale parameter estimation in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gam.selection",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Generalized Additive Model Selection」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "gamObject",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「Fitted gam object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "identifiability",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Identifiability constraints」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "linear.functional.terms",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Linear functionals of a smooth in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "function.predictors",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Linear functionals of a smooth in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "signal.regression",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Linear functionals of a smooth in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "mgcv.FAQ",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Frequently Asked Questions for package mgcv」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "mgcv.package",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Mixed GAM Computation Vehicle with GCV/AIC/REML/NCV smoothness estimation and GAMMs by REML/PQL」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "mgcv",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Mixed GAM Computation Vehicle with GCV/AIC/REML/NCV smoothness estimation and GAMMs by REML/PQL」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "mgcv.parallel",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Parallel computation in mgcv.」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "missing.data",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Missing data in GAMs」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "one.se.rule",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「The one standard error rule for smoother models」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "single.index",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Single index models with mgcv」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "smooth.terms",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Smooth terms in GAM」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "smooths",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Smooth terms in GAM」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "step.gam",
  "category": "mgcvパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Alternatives to step.gam」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "Lattice",
  "category": "latticeパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Lattice Graphics」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "lattice",
  "category": "latticeパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Lattice Graphics」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "trellis.object",
  "category": "latticeパッケージ",
  "group": "RG1565",
  "subtype": "object-topic",
  "neu": "「A Trellis Plot Object」のオブジェクト構造トピックです。【未対応の理由】適合結果オブジェクトの構造を示す文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part14",
  "name": "Grid",
  "category": "gridパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Grid Graphics」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Classes_Details",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Class Definitions」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "__ClassMetaData",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Class Definitions」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Classes",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「S4 Class Documentation」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Documentation",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Using and Creating On-line Documentation for Classes and Methods」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "dotsMethods",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「The Use of ... in Method Signatures」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Introduction",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Basic use of S4 Methods and Classes」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Methods_Details",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「General Information on Methods」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Methods_for_Nongenerics",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Methods for Non-Generic Functions in Other Packages」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Methods_for_S3",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Methods For S3 and S4 Dispatch」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "methods-deprecated",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Deprecated Functions in Package methods」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "Methods",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「S4 Class Documentation」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": ".BasicFunsList",
  "category": "methodsパッケージ",
  "group": "RG1565",
  "subtype": "nonfunction-object",
  "neu": "「List of Builtin and Special Functions」の非関数オブジェクトです。【未対応の理由】リストオブジェクトであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part15",
  "name": "tcltk",
  "category": "tcltkパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Tcl/Tk Interface」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "Devices",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「List of Graphical Devices」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "device",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「List of Graphical Devices」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "grDevices",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「The R Graphics Devices and Support for Colours and Fonts」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "Japanese",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Japanese characters in R」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "plotmath",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "symbol",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "plain",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "bold",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "italic",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "bolditalic",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "bar",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "dot",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "ring",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "widehat",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "widetilde",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "displaystyle",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "textstyle",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "scriptstyle",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "scriptscriptstyle",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "underline",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "phantom",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "over",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "frac",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "atop",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "integral",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "inf",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "sup",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "group",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "bgroup",
  "category": "grDevicesパッケージ",
  "group": "RG1565",
  "subtype": "plotmath-syntax",
  "neu": "「Mathematical Annotation in R」の plotmath 構文要素です。【未対応の理由】数式組版（plotmath）の構文要素であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "tools-deprecated",
  "category": "toolsパッケージ",
  "group": "RG1565",
  "subtype": "concept-topic",
  "neu": "「Deprecated Objects in Package tools」の概念・解説トピックです。【未対応の理由】概念・解説の文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "tools",
  "category": "toolsパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「Tools for Package Development」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "graphics",
  "category": "graphicsパッケージ",
  "group": "RG1565",
  "subtype": "package-alias",
  "neu": "「The R Graphics Package」のパッケージ概要ページの別名です。【未対応の理由】パッケージ概要ページの別名であり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part12",
  "name": "coerce-methods-SparseM",
  "category": "Matrixパッケージ",
  "group": "RG1565",
  "subtype": "methods-topic",
  "neu": "「Sparse Matrix Coercion from and to those from package SparseM」のメソッド文書トピックです。【未対応の理由】メソッドに関する文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part12",
  "name": "coerce-methods-graph",
  "category": "Matrixパッケージ",
  "group": "RG1565",
  "subtype": "methods-topic",
  "neu": "「Conversions \"graph\" <--> (sparse) Matrix」のメソッド文書トピックです。【未対応の理由】メソッドに関する文書トピックであり、呼び出せる関数ではないため"
 },
 {
  "arr": "ref_part16",
  "name": "datasets",
  "category": "datasetsパッケージ",
  "group": "RG1566",
  "subtype": "",
  "neu": "datasets パッケージのドキュメント見出し「The R Datasets Package」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため"
 }
];

test("fix117-rtexts 是正107件は全件が期待文面と一致する", () => {
assert.equal(EXPECTED.length, 107);
for (const e of EXPECTED) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(item, e.category + " " + e.name);
assert.equal(item.description, e.neu, e.category + " " + e.name);
}
});

test("fix117-rtexts RG-1564＋走査追加分18件は T1 を含まない", () => {
const g = EXPECTED.filter((e) => e.group === "RG1564" || e.group === "scan-add");
assert.equal(g.length, 18);
for (const e of g) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(!item.description.includes(T1), e.name);
assert.ok(item.description.includes("オブジェクト（"), e.name);
}
});

test("fix117-rtexts RG-1565 88件は関数テンプレでない種別形である", () => {
const g = EXPECTED.filter((e) => e.group === "RG1565");
assert.equal(g.length, 88);
for (const e of g) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(!item.description.includes("の関数で、公式見出しは"), e.name);
assert.ok(item.description.includes(MARK), e.name);
assert.ok(item.description.includes("呼び出せる関数ではないため"), e.name);
}
});

test("fix117-rtexts 計数：T1 351件・データセット形 366件・項目総数 7579", () => {
assert.equal(refAll.length, 7579);
assert.equal(refAll.filter((r) => r.description && r.description.includes(T1)).length, 351);
assert.equal(refAll.filter((r) => r.description && r.description.includes(MARK + DS_REASON)).length, 366);
// T1 を保持する print.* 表示専用メソッドは残っていない
assert.equal(refAll.filter((r) => r.description && r.description.includes(T1) && r.name.startsWith("print.")).length, 0);
});

test("fix117-rtexts 観察分離分は不変更（T1/T3 保持を含む）", () => {
// 表示系同型4件＋部分被覆17件は T1 を保持したまま不変更
for (const [n, cat] of [["plot.ridgelm","MASSパッケージ"],["plot.lda","MASSパッケージ"],["labels.rpart","rpartパッケージ"],["printcp","rpartパッケージ"],["cov.rob","MASSパッケージ"],["cov.mve","MASSパッケージ"],["cov.mcd","MASSパッケージ"],["cov.trob","MASSパッケージ"],["contr.sdif","MASSパッケージ"],["fbeta","MASSパッケージ"],["add.net","nnetパッケージ"],["norm.net","nnetパッケージ"],["eval.nn","nnetパッケージ"],["pplik","spatialパッケージ"],["anova.trls","spatialパッケージ"],["anovalist.trls","spatialパッケージ"],["predict.trls","spatialパッケージ"],["trls.influence","spatialパッケージ"],["plot.trls","spatialパッケージ"],["select","MASSパッケージ"],["select.ridgelm","MASSパッケージ"]]) {
const item = byNameCat(refAll, n, cat);
assert.ok(item && item.description.includes(T1), n);
}
// 走査で新たに観察分離とした mgcv の plot.gam／summary.gam も T1 保持のまま不変更
for (const n of ["plot.gam", "summary.gam"]) {
const item = byNameCat(refAll, n, "mgcvパッケージ");
assert.ok(item && item.description.includes(T1), n);
}
});

test("fix117-rtexts RG-1566 datasets はパッケージ概要形で datasets-package と一致する", () => {
const d = byNameCat(refAll, "datasets", "datasetsパッケージ");
const p = byNameCat(refAll, "datasets-package", "datasetsパッケージ");
assert.ok(d && p);
assert.equal(d.description, p.description);
assert.ok(!d.description.includes("のデータセットです"));
});
