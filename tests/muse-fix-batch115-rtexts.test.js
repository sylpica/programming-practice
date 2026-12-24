// バッチ115 rtexts レーン：R 定型 description の D-A2 残存63件＋D-A2 型データ項目103件のピン。
// フィニッシャーレーン追補：Matrix の CAex／KNex／USCounties 3件は第40試行の列挙外だったため
// 当初は範囲外ピンだったが、本バッチの範囲画定は全カタログ列挙によるため統括裁定で是正範囲に
// 追加された（実 Rd はいずれも \keyword{datasets} 保有で103件と同型）。よって dataset は106件、
// 是正総数は169件としてピンを張り替えた。
// 根拠は第40試行報告書 §3-12／§3-13 と実 R 4.3.3 の Rd（tools::Rd_db 抽出）。
// D-A2 残存：モデル適合定型文（formula/terms/family/IRLS 主張）を、対象固有の理由文へ置換。
// D-A2 型：\keyword{datasets} を持つデータ項目を、datasets パッケージ内の先例と同形の
// データセット形（「「…」のデータセットです」＋データセット理由）へ置換。
import { test} from "node:test";
import assert from "node:assert/strict";
import { referenceAdvanced as refP11} from "../js/types/r/reference-advanced-part11.js";
import { referenceAdvanced as refP12} from "../js/types/r/reference-advanced-part12.js";
import { referenceAdvanced as refP13} from "../js/types/r/reference-advanced-part13.js";
import { referenceAdvanced as refP14} from "../js/types/r/reference-advanced-part14.js";
import { referenceAdvanced as refP16} from "../js/types/r/reference-advanced-part16.js";
import { referenceAdvanced as refAll} from "../js/types/r/reference-advanced.js";

const MARK = "【" + "未対応の理由" + "】";
const T1 = "適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため";
const T3 = "モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため";
const DS_REASON = "データセット（実データ）であり、呼び出せる関数ではないため";
const byNameCat = (arr, name, category) => arr.find((r) => r.name === name && r.category === category);
const EXPECTED = [
 {
  "arr": "refP11",
  "name": "agnes",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "凝集型階層クラスタリング（AGNES）を行います。【未対応の理由】凝集型階層クラスタリング（AGNES）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "clara",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "大規模データ向けのクラスタリング（CLARA）を行います。【未対応の理由】大規模データ向けクラスタリング（CLARA：サンプリングと PAM の反復）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "clusGap",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "ギャップ統計量でクラスタ数を推定します。【未対応の理由】ギャップ統計量の計算（参照分布からのブートストラップ標本との比較を含む）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "maxSE",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "ギャップ統計量でクラスタ数を推定します。【未対応の理由】ギャップ統計量の標準誤差に基づく maxSE 規則の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "print.clusGap",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "「Gap Statistic for Estimating the Number of Clusters」に関する 表示を行う S3 メソッドです。【未対応の理由】clusGap オブジェクト（ギャップ統計量の計算結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "coefHier",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Agglomerative / Divisive Coefficient for 'hclust' Objects」です。【未対応の理由】hclust オブジェクト（階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "coef.hclust",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Agglomerative / Divisive Coefficient for 'hclust' Objects」です。【未対応の理由】hclust オブジェクト（階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "coef.twins",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "「Agglomerative / Divisive Coefficient for 'hclust' Objects」に関する 係数の抽出を行う S3 メソッドです。【未対応の理由】twins オブジェクト（階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "diana",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "分割型階層クラスタリング（DIANA）を行います。【未対応の理由】分割型階層クラスタリング（DIANA）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "ellipsoidhull",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "データの周りの楕円体ハルを計算します。【未対応の理由】最小体積の包含楕円体（楕円体ハル）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "print.ellipsoid",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "「Compute the Ellipsoid Hull or Spanning Ellipsoid of a Point Set」に関する 表示を行う S3 メソッドです。【未対応の理由】ellipsoid オブジェクト（楕円体ハルの計算結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "fanny",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "ファジィクラスタリング（FANNY）を行います。【未対応の理由】ファジィクラスタリング（FANNY）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "mona",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "二値データの単調クラスタリング（MONA）を行います。【未対応の理由】二値変数の分割型階層クラスタリング（MONA）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "pam",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "メドイド分割クラスタリング（PAM）を行います。【未対応の理由】メドイド分割（PAM）の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "print.agnes",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print Method for AGNES Objects」です。【未対応の理由】agnes オブジェクト（凝集型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.clara",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print Method for CLARA Objects」です。【未対応の理由】clara オブジェクト（CLARA クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.diana",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print Method for DIANA Objects」です。【未対応の理由】diana オブジェクト（分割型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.dissimilarity",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for Dissimilarity Objects」です。【未対応の理由】dissimilarity オブジェクト（非類似度オブジェクト）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.dissimilarity",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "「Print and Summary Methods for Dissimilarity Objects」に関する 要約を行う S3 メソッドです。【未対応の理由】dissimilarity オブジェクト（非類似度オブジェクト）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.dissimilarity",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for Dissimilarity Objects」です。【未対応の理由】dissimilarity オブジェクト（非類似度オブジェクト）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.fanny",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for FANNY Objects」です。【未対応の理由】fanny オブジェクト（ファジィクラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.fanny",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "「Print and Summary Methods for FANNY Objects」に関する 要約を行う S3 メソッドです。【未対応の理由】fanny オブジェクト（ファジィクラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.fanny",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print and Summary Methods for FANNY Objects」です。【未対応の理由】fanny オブジェクト（ファジィクラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.mona",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print Method for MONA Objects」です。【未対応の理由】mona オブジェクト（二値変数の階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.pam",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Print Method for PAM Objects」です。【未対応の理由】pam オブジェクト（メドイド分割の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.agnes",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'agnes' Objects」です。【未対応の理由】agnes オブジェクト（凝集型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.agnes",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'agnes' Objects」です。【未対応の理由】agnes オブジェクト（凝集型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.clara",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'clara' Objects」です。【未対応の理由】clara オブジェクト（CLARA クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.clara",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'clara' Objects」です。【未対応の理由】clara オブジェクト（CLARA クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.diana",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'diana' Objects」です。【未対応の理由】diana オブジェクト（分割型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.diana",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'diana' Objects」です。【未対応の理由】diana オブジェクト（分割型階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.mona",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'mona' Objects」です。【未対応の理由】mona オブジェクト（二値変数の階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.mona",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for 'mona' Objects」です。【未対応の理由】mona オブジェクト（二値変数の階層クラスタリングの結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "summary.pam",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for PAM Objects」です。【未対応の理由】pam オブジェクト（メドイド分割の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "print.summary.pam",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Summary Method for PAM Objects」です。【未対応の理由】pam オブジェクト（メドイド分割の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "volume",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Compute the Volume (of an Ellipsoid)」です。【未対応の理由】幾何オブジェクト（楕円体）の体積計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "volume.ellipsoid",
  "category": "clusterパッケージ",
  "group": "da2-cluster",
  "neu": "cluster パッケージの関数で、公式見出しは「Compute the Volume (of an Ellipsoid)」です。【未対応の理由】ellipsoid オブジェクトの体積計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.xtabs",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.data.frame",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.default",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.factor",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.formula",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "corresp.matrix",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "コレスポンデンス分析（対応分析）を行います。【未対応の理由】二元分割表の対応分析（主正準相関と行・列スコアの計算）を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "print.mca",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "「Multiple Correspondence Analysis」に関する 表示を行う S3 メソッドです。【未対応の理由】mca オブジェクト（多重対応分析の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "plot.mca",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "MASS パッケージの関数で、公式見出しは「Plot Method for Objects of Class 'mca'」です。【未対応の理由】mca オブジェクト（多重対応分析の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": "predict.mca",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "MASS パッケージの関数で、公式見出しは「Predict Method for Class 'mca'」です。【未対応の理由】mca オブジェクト（多重対応分析の結果）を前提とするため"
 },
 {
  "arr": "refP11",
  "name": ".rat",
  "category": "MASSパッケージ",
  "group": "da2-mass",
  "neu": "MASS パッケージの関数で、公式見出しは「Rational Approximation」です。【未対応の理由】連分数法による有理近似の計算を必要とし、その計算が未実装のため"
 },
 {
  "arr": "refP11",
  "name": "ppregion",
  "category": "spatialパッケージ",
  "group": "da2-spatial",
  "neu": "spatial パッケージの関数で、公式見出しは「Set Domain for Spatial Point Pattern Analyses」です。【未対応の理由】空間点過程解析の矩形ドメイン（領域）の状態を設定する関数で、その状態保持の機構が値モデルにないため"
 },
 {
  "arr": "refP13",
  "name": "print.cox.zph",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Test the Proportional Hazards Assumption of a Cox Regression」です。【未対応の理由】cox.zph オブジェクト（Cox 回帰の比例ハザード性検定の結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.coxph.null",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】coxph オブジェクト（帰無モデル：共変量なしの Cox モデル適合結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.coxph.penal",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】coxph オブジェクト（ペナルティ付き Cox モデル適合結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.coxph",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Proportional Hazards Regression Object」です。【未対応の理由】coxph オブジェクト（Cox 比例ハザードモデルの適合結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.aareg",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Print an aareg object」です。【未対応の理由】aareg オブジェクト（Aalen 加法回帰モデルの適合結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.summary.coxph",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Print method for summary.coxph objects」です。【未対応の理由】summary.coxph オブジェクト（coxph 適合結果の要約）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.summary.survexp",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Print Survexp Summary」です。【未対応の理由】summary.survexp オブジェクト（期待生存の要約結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.summary.survfit",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Print Survfit Summary」です。【未対応の理由】summary.survfit オブジェクト（survfit の要約結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.survfit",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Print a Short Summary of a Survival Curve」です。【未対応の理由】survfit オブジェクト（生存曲線の推定結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.survdiff",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Test Survival Curve Differences」です。【未対応の理由】survdiff オブジェクト（生存曲線の差の検定結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.survexp",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Compute Expected Survival」です。【未対応の理由】survexp オブジェクト（期待生存の計算結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.survreg.penal",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】survreg オブジェクト（ペナルティ付きパラメトリック生存回帰の適合結果）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.summary.survreg",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】summary.survreg オブジェクト（survreg 適合結果の要約）を前提とするため"
 },
 {
  "arr": "refP13",
  "name": "print.survreg",
  "category": "survivalパッケージ",
  "group": "da2-survprint",
  "neu": "survival パッケージの関数で、公式見出しは「Parametric Survival Model Object」です。【未対応の理由】survreg オブジェクト（パラメトリック生存回帰モデルの適合結果）を前提とするため"
 },
 {
  "arr": "refP12",
  "name": "wrld_1deg",
  "category": "Matrixパッケージ",
  "group": "dataset",
  "neu": "「Contiguity Matrix of World One-Degree Grid Cells」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP12",
  "name": "CAex",
  "category": "Matrixパッケージ",
  "group": "dataset",
  "neu": "「Albers' example Matrix with \"Difficult\" Eigen Factorization」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP12",
  "name": "KNex",
  "category": "Matrixパッケージ",
  "group": "dataset",
  "neu": "「Koenker-Ng Example Sparse Model Matrix and Response Vector」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP12",
  "name": "USCounties",
  "category": "Matrixパッケージ",
  "group": "dataset",
  "neu": "「Contiguity Matrix of U.S. Counties」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Alfalfa",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Split-Plot Experiment on Varieties of Alfalfa」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Assay",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Bioassay on Cell Culture Plate」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "BodyWeight",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Rat weight over time for different diets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Cefamandole",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Pharmacokinetics of Cefamandole」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Dialyzer",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「High-Flux Hemodialyzer」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Earthquake",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Earthquake Intensity」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Fatigue",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Cracks caused by metal fatigue」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Gasoline",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Refinery yield of gasoline」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Glucose",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Glucose levels over time」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Glucose2",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Glucose Levels Following Alcohol Ingestion」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Gun",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Methods for firing naval guns」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "IGF",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Radioimmunoassay of IGF-I Protein」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Machines",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Productivity Scores for Machines and Workers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "MathAchSchool",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「School demographic data for MathAchieve」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "MathAchieve",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Mathematics achievement scores」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Meat",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Tenderness of meat」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Milk",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Protein content of cows' milk」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Muscle",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Contraction of heart muscle sections」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Nitrendipene",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Assay of nitrendipene」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Oats",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Split-plot Experiment on Varieties of Oats」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Orthodont",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Growth curve data on an orthdontic measurement」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Ovary",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Counts of Ovarian Follicles」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Oxboys",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Heights of Boys in Oxford」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Oxide",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Variability in Semiconductor Manufacturing」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "PBG",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Effect of Phenylbiguanide on Blood Pressure」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Phenobarb",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Phenobarbitol Kinetics」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Pixel",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「X-ray pixel intensities over time」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Quinidine",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Quinidine Kinetics」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Rail",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Evaluation of Stress in Railway Rails」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "RatPupWeight",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「The weight of rat pups」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Relaxin",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Assay for Relaxin」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Remifentanil",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Pharmacokinetics of Remifentanil」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Soybean",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Growth of soybean plants」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Spruce",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Growth of Spruce Trees」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Tetracycline1",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Pharmacokinetics of tetracycline」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Tetracycline2",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Pharmacokinetics of tetracycline」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Wafer",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Modeling of Analog MOS Circuits」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Wheat",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Yields by growing conditions」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "Wheat2",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Wheat Yield Trials」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "bdf",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Language scores」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "ergoStool",
  "category": "nlmeパッケージ",
  "group": "dataset",
  "neu": "「Ergometrics experiment with stool types」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "leukemia",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Acute Myelogenous Leukemia survival data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "bladder",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Bladder Cancer Recurrences」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "bladder1",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Bladder Cancer Recurrences」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "bladder2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Bladder Cancer Recurrences」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "cgd",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Chronic Granulotamous Disease data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "cgd.raw",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Chronic Granulotamous Disease data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "cgd0",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Chronic Granulotomous Disease data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "diabetic",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Ddiabetic retinopathy」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "flchain",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Assay of serum free light chain for 7874 subjects.」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "gbsg",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Breast cancer data sets used in Royston and Altman (2013)」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "jasa1",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Stanford Heart Transplant data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "jasa",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Stanford Heart Transplant data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "heart",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Stanford Heart Transplant data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "hoel",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Mouse cancer data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "logan",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Data from the 1972-78 GSS data used by Logan」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "cancer",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「NCCTG Lung Cancer Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "lung",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「NCCTG Lung Cancer Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "mgus",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Monoclonal gammopathy data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "mgus1",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Monoclonal gammopathy data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "mgus2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Monoclonal gammopathy data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "myeloid",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Acute myeloid leukemia」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "myeloma",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Survival times of patients with multiple myeloma」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "nafld1",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Non-alcohol fatty liver disease」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "nafld2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Non-alcohol fatty liver disease」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "nafld3",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Non-alcohol fatty liver disease」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "nwtco",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Data from the National Wilm's Tumor Study」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "ovarian",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Ovarian Cancer Survival Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "pbc",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Mayo Clinic Primary Biliary Cholangitis Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "pbcseq",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Mayo Clinic Primary Biliary Cirrhosis, sequential data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "rats",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Rat treatment data from Mantel et al」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "rats2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Rat data from Gail et al.」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "reliability",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "capacitor",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "cracks",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "genfan",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "ifluid",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "imotor",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "turbine",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "valveSeat",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Reliability data sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "retinopathy",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Diabetic Retinopathy」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "rhDNase",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「rhDNASE data set」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "rotterdam",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Breast cancer data set used in Royston and Altman (2013)」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "stanford2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「More Stanford Heart Transplant data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "survexp.us",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Census Data Sets for the Expected Survival and Person Years Functions」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "survexp.usr",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Census Data Sets for the Expected Survival and Person Years Functions」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "survexp.mn",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Census Data Sets for the Expected Survival and Person Years Functions」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "tobin",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Tobin's Tobit data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "transplant",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Liver transplant waiting list」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "udca",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Data from a trial of usrodeoxycholic acid」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "udca1",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Data from a trial of usrodeoxycholic acid」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "udca2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Data from a trial of usrodeoxycholic acid」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "uspop2",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Projected US Population」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP13",
  "name": "veteran",
  "category": "survivalパッケージ",
  "group": "dataset",
  "neu": "「Veterans' Administration Lung Cancer study」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "USMortality",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Mortality Rates in US by Cause and Gender」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "USRegionalMortality",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Mortality Rates in US by Cause and Gender」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "barley",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Yield data from a Minnesota barley trial」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "environmental",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Atmospheric environmental conditions in New York City」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "ethanol",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Engine exhaust fumes from burning ethanol」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP14",
  "name": "singer",
  "category": "latticeパッケージ",
  "group": "dataset",
  "neu": "「Heights of New York Choral Society singers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP16",
  "name": "Adobe_glyphs",
  "category": "toolsパッケージ",
  "group": "dataset",
  "neu": "「Conversion Tables between Character Sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 },
 {
  "arr": "refP16",
  "name": "charset_to_Unicode",
  "category": "toolsパッケージ",
  "group": "dataset",
  "neu": "「Conversion Tables between Character Sets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため"
 }
];
const ARRS = { refP11, refP12, refP13, refP14, refP16};

test("fix115-rtexts 是正169件は全件が期待文面と一致する", () => {
assert.equal(EXPECTED.length, 169);
for (const e of EXPECTED) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(item, e.category + " " + e.name);
assert.equal(item.description, e.neu, e.category + " " + e.name);
}
});

test("fix115-rtexts D-A2 残存63件はモデル適合定型文を含まない", () => {
const da2 = EXPECTED.filter((e) => e.group!== "dataset");
assert.equal(da2.length, 63);
for (const e of da2) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(!item.description.includes(T1), e.name);
assert.ok(!item.description.includes(T3), e.name);
}
});

test("fix115-rtexts データ項目106件はデータセット形である", () => {
const ds = EXPECTED.filter((e) => e.group === "dataset");
assert.equal(ds.length, 106);
for (const e of ds) {
const item = byNameCat(ARRS[e.arr], e.name, e.category);
assert.ok(item.description.includes("のデータセットです。" + MARK + DS_REASON), e.name);
assert.ok(!item.description.includes("の関数で、公式見出しは"), e.name);
}
});

test("fix115-rtexts 定型文の残存件数は是正分だけ減る（範囲外は不変）", () => {
assert.equal(refAll.length, 7579);
// ピン張替（バッチ117 rtexts117、ピン裁定）：本テスト作成時の T1 396件／データセット形 367件は、
// バッチ117の是正（RG-1564 15件＋走査追加分 mgcv print.* 3件＋RG-1565 中の T1 保持 27件＝計45件の
// T1 解消、RG-1566 の datasets 概要形化でデータセット形 -1件）により 351件／366件へ変化した。
// あわせて T3 は RG-1565 の survreg.object（T3 保持）が種別形へ是正されたため 188→187件。
// ピンを立てた本テストを確認のうえ、バッチ117報告書の裁定経緯に基づき数値を張り替える。
assert.equal(refAll.filter((r) => r.description && r.description.includes(T1)).length, 351);
assert.equal(refAll.filter((r) => r.description && r.description.includes(T3)).length, 187);
assert.equal(refAll.filter((r) => r.description && r.description.includes(MARK + DS_REASON)).length, 366);
});

test("fix115-rtexts 観察分離・範囲外は触らない", () => {
// summary.* 7件（部分適合のため観察分離）は T3 を保持する
for (const n of ["summary.coxph.penal", "summary.aareg", "summary.coxph", "summary.pyears", "summary.survexp", "summary.survfit", "summary.survreg"]) {
const item = byNameCat(refP13, n, "survivalパッケージ");
assert.ok(item && item.description.includes(T3), n);
}
// 部分的に定型文が覆う観察分離（MASS）は T1 を保持する
for (const n of ["cov.rob", "cov.mve", "cov.mcd", "cov.trob", "fbeta"]) {
const item = byNameCat(refP11, n, "MASSパッケージ");
assert.ok(item && item.description.includes(T1), n);
}
// Matrix 3件（CAex／KNex／USCounties）は全件走査で見つかった同型だが、当初は第40試行の
// 列挙外として「範囲外として不変」のピンだった。本バッチの範囲画定は全カタログ列挙によるため、
// 統括裁定で是正範囲に追加され、フィニッシャーレーンで103件と同形のデータセット形へ是正した。
// よってここでは是正後の形を期待するピンに張り替えている（EXPECTED の dataset 106件にも含む）。
for (const n of ["CAex", "KNex", "USCounties"]) {
const item = byNameCat(refP12, n, "Matrixパッケージ");
assert.ok(item && item.description.includes("のデータセットです。" + MARK + DS_REASON), n);
assert.ok(!item.description.includes("の関数で、公式見出しは"), n);
}
});
