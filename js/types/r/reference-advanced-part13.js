// 高度モード EXP2-X5：R 高度リファレンス項目 part13（E9 後回し分の
// 項目化：nlme／survival）。母数は実 R 4.3.3 のヘルプ索引
// （tools::Rd_db のエイリアス）の実測。項目形式は E9（part11）と同一。
// 対応化した関数は functions-advanced-e10.js に実装し、実 R 4.3.3 との
// 差分照合で検証した（報告書 docs/audit/EXP2-X5.md）。
export const referenceAdvanced = [
 {
 "name": "ACF",
 "category": "nlmeパッケージ",
 "syntax": "ACF(object, maxLag, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Autocorrelation Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ACF.gls",
 "category": "nlmeパッケージ",
 "syntax": "ACFgls(object, maxLag, resType, form, na.action, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Autocorrelation Function for gls Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary)\nACF(fm1, form = ~ 1 | Mare)\n\n# Pinheiro and Bates, p. 255-257\nfm1Dial.gls <- gls(rate ~\n  (pressure+I(pressure^2)+I(pressure^3)+I(pressure^4))*QB,\n                   Dialyzer)\n\nfm2Dial.gls <- update(fm1Dial.gls,\n                 weights = varPower(form = ~ pressure))\n\nACF(fm2Dial.gls, form = ~ 1 | Subject)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ACF.lme",
 "category": "nlmeパッケージ",
 "syntax": "ACFlme(object, maxLag, resType, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Autocorrelation Function for lme Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time),\n           Ovary, random = ~ sin(2*pi*Time) | Mare)\nACF(fm1, maxLag = 11)\n\n# Pinheiro and Bates, p240-241\nfm1Over.lme <- lme(follicles  ~ sin(2*pi*Time) +\n           cos(2*pi*Time), data=Ovary,\n     random=pdDiag(~sin(2*pi*Time)) )\n(ACF.fm1Over <- ACF(fm1Over.lme, maxLag=10))\nplot(ACF.fm1Over, alpha=0.01)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Alfalfa",
 "category": "nlmeパッケージ",
 "syntax": "Alfalfa",
 "description": "nlme パッケージの関数で、公式見出しは「Split-Plot Experiment on Varieties of Alfalfa」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Alfalfa",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Assay",
 "category": "nlmeパッケージ",
 "syntax": "Assay",
 "description": "nlme パッケージの関数で、公式見出しは「Bioassay on Cell Culture Plate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Assay",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "BodyWeight",
 "category": "nlmeパッケージ",
 "syntax": "BodyWeight",
 "description": "nlme パッケージの関数で、公式見出しは「Rat weight over time for different diets」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "BodyWeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Cefamandole",
 "category": "nlmeパッケージ",
 "syntax": "Cefamandole",
 "description": "nlme パッケージの関数で、公式見出しは「Pharmacokinetics of Cefamandole」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "plot(Cefamandole)\nfm1 <- nlsList(SSbiexp, data = Cefamandole)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-",
 "category": "nlmeパッケージ",
 "syntax": "coef(object, ...) <- value coefficients(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Values to Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "help(\"coef<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coefficients<-",
 "category": "nlmeパッケージ",
 "syntax": "coef(object, ...) <- value coefficients(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Values to Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "help(\"coefficients<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "covariate<-",
 "category": "nlmeパッケージ",
 "syntax": "covariate(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Covariate Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "covariate<-.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "covariatevarFunc(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign varFunc Covariate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1.1, form = ~age)\ncovariate(vf1) <- Orthodont[[\"age\"]]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dialyzer",
 "category": "nlmeパッケージ",
 "syntax": "Dialyzer",
 "description": "nlme パッケージの関数で、公式見出しは「High-Flux Hemodialyzer」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dialyzer",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim",
 "category": "nlmeパッケージ",
 "syntax": "Dim(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Dimensions from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.default",
 "category": "nlmeパッケージ",
 "syntax": "Dim(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Dimensions from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "DimcorSpatial(object, groups, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a corSpatial Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(corGaus(), getGroups(Orthodont))\n\ncs1ARMA <- corARMA(0.4, form = ~ 1 | Subject, q = 1)\ncs1ARMA <- Initialize(cs1ARMA, data = Orthodont)\nDim(cs1ARMA)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "DimcorStruct(object, groups, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(corAR1(), getGroups(Orthodont))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "DimpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Dimensions of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Dim(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Earthquake",
 "category": "nlmeパッケージ",
 "syntax": "Earthquake",
 "description": "nlme パッケージの関数で、公式見出しは「Earthquake Intensity」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Earthquake",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "[pdMat(x, i, j, drop = TRUE) [pdMat(x, i, j) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Subscript a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(3))\npd1[1, , drop = FALSE]\npd1[1:2, 1:2] <- 3 * diag(2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "[pdMat(x, i, j, drop = TRUE) [pdMat(x, i, j) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Subscript a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(3))\npd1[1, , drop = FALSE]\npd1[1:2, 1:2] <- 3 * diag(2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[<-.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "[pdMat(x, i, j, drop = TRUE) [pdMat(x, i, j) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Subscript a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(3))\npd1[1, , drop = FALSE]\npd1[1:2, 1:2] <- 3 * diag(2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Fatigue",
 "category": "nlmeパッケージ",
 "syntax": "Fatigue",
 "description": "nlme パッケージの関数で、公式見出しは「Cracks caused by metal fatigue」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Fatigue",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Gasoline",
 "category": "nlmeパッケージ",
 "syntax": "Gasoline",
 "description": "nlme パッケージの関数で、公式見出しは「Refinery yield of gasoline」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Gasoline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Glucose",
 "category": "nlmeパッケージ",
 "syntax": "Glucose",
 "description": "nlme パッケージの関数で、公式見出しは「Glucose levels over time」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Glucose",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Glucose2",
 "category": "nlmeパッケージ",
 "syntax": "Glucose2",
 "description": "nlme パッケージの関数で、公式見出しは「Glucose Levels Following Alcohol Ingestion」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Glucose2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Gun",
 "category": "nlmeパッケージ",
 "syntax": "Gun",
 "description": "nlme パッケージの関数で、公式見出しは「Methods for firing naval guns」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Gun",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "IGF",
 "category": "nlmeパッケージ",
 "syntax": "IGF",
 "description": "nlme パッケージの関数で、公式見出しは「Radioimmunoassay of IGF-I Protein」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "IGF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize",
 "category": "nlmeパッケージ",
 "syntax": "Initialize(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corHF",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corLin",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corSpher",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "InitializecorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "InitializeglsStruct(object, data, control, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize a glsStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Initialize.glsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "InitializelmeStruct(object, data, groups, conLin, control, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize an lmeStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Initialize.lmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "InitializereStruct(object, data, conLin, control, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Initialize.reStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varComb",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varExp",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varFixed",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.varPower",
 "category": "nlmeパッケージ",
 "syntax": "InitializevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Initialize varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower( form = ~ age | Sex )\nvf1 <- Initialize( vf1, Orthodont )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "LDEsysMat",
 "category": "nlmeパッケージ",
 "syntax": "LDEsysMat(pars, incidence)",
 "description": "nlme パッケージの関数で、公式見出しは「Generate system matrix for LDEs」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# incidence matrix for a two compartment open system\nincidence <-\n  matrix(c(1,1,2,2,2,1,3,2,0), ncol = 3, byrow = TRUE,\n   dimnames = list(NULL, c(\"Par\", \"From\", \"To\")))\nincidence\nLDEsysMat(c(1.2, 0.3, 0.4), incidence)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Machines",
 "category": "nlmeパッケージ",
 "syntax": "Machines",
 "description": "nlme パッケージの関数で、公式見出しは「Productivity Scores for Machines and Workers」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Machines",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MathAchSchool",
 "category": "nlmeパッケージ",
 "syntax": "MathAchSchool",
 "description": "nlme パッケージの関数で、公式見出しは「School demographic data for MathAchieve」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "MathAchSchool",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MathAchieve",
 "category": "nlmeパッケージ",
 "syntax": "MathAchieve",
 "description": "nlme パッケージの関数で、公式見出しは「Mathematics achievement scores」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(MathAchieve)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matrix<-",
 "category": "nlmeパッケージ",
 "syntax": "matrix(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Matrix Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "help(\"matrix<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matrix<-.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "matrixpdMat(object) <- value matrixpdBlocked(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Matrix to a pdMat or pdBlocked Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "class(pd1 <- pdSymm(diag(3))) # \"pdSymm\" \"pdMat\"\nmatrix(pd1) <- diag(1:3)\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matrix<-.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "matrixpdMat(object) <- value matrixpdBlocked(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign Matrix to a pdMat or pdBlocked Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "class(pd1 <- pdSymm(diag(3))) # \"pdSymm\" \"pdMat\"\nmatrix(pd1) <- diag(1:3)\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matrix<-.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "matrixreStruct(object) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Assign reStruct Matrices」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nmatrix(rs1) <- list(diag(2), 3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Meat",
 "category": "nlmeパッケージ",
 "syntax": "Meat",
 "description": "nlme パッケージの関数で、公式見出しは「Tenderness of meat」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Meat",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Milk",
 "category": "nlmeパッケージ",
 "syntax": "Milk",
 "description": "nlme パッケージの関数で、公式見出しは「Protein content of cows' milk」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Milk",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Muscle",
 "category": "nlmeパッケージ",
 "syntax": "Muscle",
 "description": "nlme パッケージの関数で、公式見出しは「Contraction of heart muscle sections」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Muscle",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names",
 "category": "nlmeパッケージ",
 "syntax": "Names(object, ...) Names(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names Associated with an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names<-",
 "category": "nlmeパッケージ",
 "syntax": "Names(object, ...) Names(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names Associated with an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names.formula",
 "category": "nlmeパッケージ",
 "syntax": "Namesformula(object, data, exclude, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Names from a formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Names(distance ~ Sex * age, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names.listForm",
 "category": "nlmeパッケージ",
 "syntax": "Namesformula(object, data, exclude, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Names from a formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Names(distance ~ Sex * age, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "NamespdBlocked(object, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Names of a pdBlocked Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdBlocked(list(~Sex - 1, ~age - 1), data = Orthodont)\nNames(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names<-.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "NamespdBlocked(object, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Names of a pdBlocked Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdBlocked(list(~Sex - 1, ~age - 1), data = Orthodont)\nNames(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "NamespdMat(object, ...) NamespdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(~age, data = Orthodont)\nNames(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names<-.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "NamespdMat(object, ...) NamespdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(~age, data = Orthodont)\nNames(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "NamesreStruct(object, ...) NamesreStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names of an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nNames(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Names<-.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "NamesreStruct(object, ...) NamesreStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Names of an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nNames(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Nitrendipene",
 "category": "nlmeパッケージ",
 "syntax": "Nitrendipene",
 "description": "nlme パッケージの関数で、公式見出しは「Assay of nitrendipene」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Nitrendipene",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Oats",
 "category": "nlmeパッケージ",
 "syntax": "Oats",
 "description": "nlme パッケージの関数で、公式見出しは「Split-plot Experiment on Varieties of Oats」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Oats",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Orthodont",
 "category": "nlmeパッケージ",
 "syntax": "Orthodont",
 "description": "nlme パッケージの関数で、公式見出しは「Growth curve data on an orthdontic measurement」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "formula(Orthodont)\nplot(Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ovary",
 "category": "nlmeパッケージ",
 "syntax": "Ovary",
 "description": "nlme パッケージの関数で、公式見出しは「Counts of Ovarian Follicles」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Ovary",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Oxboys",
 "category": "nlmeパッケージ",
 "syntax": "Oxboys",
 "description": "nlme パッケージの関数で、公式見出しは「Heights of Boys in Oxford」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Oxboys",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Oxide",
 "category": "nlmeパッケージ",
 "syntax": "Oxide",
 "description": "nlme パッケージの関数で、公式見出しは「Variability in Semiconductor Manufacturing」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Oxide",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "PBG",
 "category": "nlmeパッケージ",
 "syntax": "PBG",
 "description": "nlme パッケージの関数で、公式見出しは「Effect of Phenylbiguanide on Blood Pressure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "PBG",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Phenobarb",
 "category": "nlmeパッケージ",
 "syntax": "Phenobarb",
 "description": "nlme パッケージの関数で、公式見出しは「Phenobarbitol Kinetics」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Phenobarb",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Pixel",
 "category": "nlmeパッケージ",
 "syntax": "Pixel",
 "description": "nlme パッケージの関数で、公式見出しは「X-ray pixel intensities over time」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(pixel ~ day + I(day^2), data = Pixel,\n           random = list(Dog = ~ day, Side = ~ 1))\nsummary(fm1)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Quinidine",
 "category": "nlmeパッケージ",
 "syntax": "Quinidine",
 "description": "nlme パッケージの関数で、公式見出しは「Quinidine Kinetics」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Quinidine",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rail",
 "category": "nlmeパッケージ",
 "syntax": "Rail",
 "description": "nlme パッケージの関数で、公式見出しは「Evaluation of Stress in Railway Rails」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Rail",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "RatPupWeight",
 "category": "nlmeパッケージ",
 "syntax": "RatPupWeight",
 "description": "nlme パッケージの関数で、公式見出しは「The weight of rat pups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "RatPupWeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Relaxin",
 "category": "nlmeパッケージ",
 "syntax": "Relaxin",
 "description": "nlme パッケージの関数で、公式見出しは「Assay for Relaxin」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Relaxin",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Remifentanil",
 "category": "nlmeパッケージ",
 "syntax": "data(\"Remifentanil\", package = \"nlme\")",
 "description": "nlme パッケージの関数で、公式見出しは「Pharmacokinetics of Remifentanil」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "plot(Remifentanil, type = \"l\", lwd = 2) # shows the 65 patients' remi profiles\n\n## The same on  log-log  scale  (*more* sensible for modeling ?):\nplot(Remifentanil, type = \"l\", lwd = 2, scales = list(log=TRUE))\n\nstr(Remifentanil)\nsummary(Remifentanil)\n\nplot(xtabs(~Subject, Remifentanil))\nsummary(unclass(table(Remifentanil$Subject)))\n## between 20 and 54 measurements per patient (median: 24; mean: 32.42)\n\n## Only first measurement of each patient :\ndim(Remi.1 <- Remifentanil[!duplicated(Remifentanil[,\"ID\"]),]) #  65 x 12\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Soybean",
 "category": "nlmeパッケージ",
 "syntax": "Soybean",
 "description": "nlme パッケージの関数で、公式見出しは「Growth of soybean plants」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(fm1 <- nlsList(SSlogis, data = Soybean))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Spruce",
 "category": "nlmeパッケージ",
 "syntax": "Spruce",
 "description": "nlme パッケージの関数で、公式見出しは「Growth of Spruce Trees」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Spruce",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Tetracycline1",
 "category": "nlmeパッケージ",
 "syntax": "Tetracycline1",
 "description": "nlme パッケージの関数で、公式見出しは「Pharmacokinetics of tetracycline」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Tetracycline1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Tetracycline2",
 "category": "nlmeパッケージ",
 "syntax": "Tetracycline2",
 "description": "nlme パッケージの関数で、公式見出しは「Pharmacokinetics of tetracycline」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Tetracycline2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VarCorr",
 "category": "nlmeパッケージ",
 "syntax": "VarCorr(x, sigma = 1, ...) VarCorrlme(x, sigma = x$sigma, rdig = 3, ...) VarCorrpdMat(x, sigma = 1, rdig = 3, ...) VarCorrpdBlocked(x, sigma = 1, rdig = 3, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance and correlation components」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, random = ~age)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VarCorr.lme",
 "category": "nlmeパッケージ",
 "syntax": "VarCorr(x, sigma = 1, ...) VarCorrlme(x, sigma = x$sigma, rdig = 3, ...) VarCorrpdMat(x, sigma = 1, rdig = 3, ...) VarCorrpdBlocked(x, sigma = 1, rdig = 3, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance and correlation components」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, random = ~age)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VarCorr.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "VarCorr(x, sigma = 1, ...) VarCorrlme(x, sigma = x$sigma, rdig = 3, ...) VarCorrpdMat(x, sigma = 1, rdig = 3, ...) VarCorrpdBlocked(x, sigma = 1, rdig = 3, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance and correlation components」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, random = ~age)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VarCorr.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "VarCorr(x, sigma = 1, ...) VarCorrlme(x, sigma = x$sigma, rdig = 3, ...) VarCorrpdMat(x, sigma = 1, rdig = 3, ...) VarCorrpdBlocked(x, sigma = 1, rdig = 3, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance and correlation components」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, random = ~age)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.VarCorr.lme",
 "category": "nlmeパッケージ",
 "syntax": "VarCorr(x, sigma = 1, ...) VarCorrlme(x, sigma = x$sigma, rdig = 3, ...) VarCorrpdMat(x, sigma = 1, rdig = 3, ...) VarCorrpdBlocked(x, sigma = 1, rdig = 3, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance and correlation components」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, random = ~age)\nVarCorr(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram",
 "category": "nlmeパッケージ",
 "syntax": "Variogram(object, distance, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corExp",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorExp(object, distance, sig2, length.out, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corExp Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "stopifnot(require(\"stats\", quietly = TRUE))\ncs1 <- corExp(3, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1)[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corGaus",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorGaus(object, distance, sig2, length.out, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corGaus Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corGaus(3, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1)[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corLin",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorLin(object, distance, sig2, length.out, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corLin Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corLin(15, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1)[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corRatio",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorRatio(object, distance, sig2, length.out, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corRatio Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corRatio(7, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1)[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorSpatial(object, distance, sig2, length.out, FUN, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corSpatial Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corExp(3, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1, FUN = function(x, y) (1 - exp(-x/y)))[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.corSpher",
 "category": "nlmeパッケージ",
 "syntax": "VariogramcorSpher(object, distance, sig2, length.out, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for a corSpher Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corSpher(15, form = ~ Time | Rat)\ncs1 <- Initialize(cs1, BodyWeight)\nVariogram(cs1)[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.default",
 "category": "nlmeパッケージ",
 "syntax": "Variogramdefault(object, distance, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lm(follicles ~ sin(2 * pi * Time) + cos(2 * pi * Time), Ovary,\n          subset = Mare == 1)\nVariogram(resid(fm1), dist(1:29))[1:10,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.gls",
 "category": "nlmeパッケージ",
 "syntax": "Variogramgls(object, distance, form, resType, data, na.action, maxDist, length.out, collapse, nint, breaks, robust, metric, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for Residuals from a gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(weight ~ Time * Diet, BodyWeight)\nVm1 <- Variogram(fm1, form = ~ Time | Rat)\nprint(head(Vm1), digits = 3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Variogram.lme",
 "category": "nlmeパッケージ",
 "syntax": "Variogramlme(object, distance, form, resType, data, na.action, maxDist, length.out, collapse, nint, breaks, robust, metric, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Semi-variogram for Residuals from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(weight ~ Time * Diet, data=BodyWeight, ~ Time | Rat)\nVariogram(fm1, form = ~ Time | Rat, nint = 10, robust = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Wafer",
 "category": "nlmeパッケージ",
 "syntax": "Wafer",
 "description": "nlme パッケージの関数で、公式見出しは「Modeling of Analog MOS Circuits」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Wafer",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Wheat",
 "category": "nlmeパッケージ",
 "syntax": "Wheat",
 "description": "nlme パッケージの関数で、公式見出しは「Yields by growing conditions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Wheat",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Wheat2",
 "category": "nlmeパッケージ",
 "syntax": "Wheat2",
 "description": "nlme パッケージの関数で、公式見出しは「Wheat Yield Trials」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Wheat2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "allCoef",
 "category": "nlmeパッケージ",
 "syntax": "allCoef(..., extract)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Coefficients from a Set of Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.1)\nvf1 <- varPower(0.5)\nallCoef(cs1, vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.gls",
 "category": "nlmeパッケージ",
 "syntax": "anovagls(object, ..., test, type, adjustSigma, Terms, L, verbose)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Likelihoods of Fitted Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# AR(1) errors within each Mare\nfm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nanova(fm1)\n# variance changes with a power of the absolute fitted values?\nfm2 <- update(fm1, weights = varPower())\nanova(fm1, fm2)\n\n# Pinheiro and Bates, p. 251-252\nfm1Orth.gls <- gls(distance ~ Sex * I(age - 11), Orthodont,\n                correlation = corSymm(form = ~ 1 | Subject),\n                weights = varIdent(form = ~ 1 | age))\nfm2Orth.gls <- update(fm1Orth.gls,\n                corr = corCompSymm(form = ~ 1 | Subject))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.lme",
 "category": "nlmeパッケージ",
 "syntax": "anovalme(object, ..., test, type, adjustSigma, Terms, L, verbose) printanova.lme(x, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Likelihoods of Fitted Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nanova(fm1)\nfm2 <- update(fm1, random = pdDiag(~age))\nanova(fm1, fm2)\n\n## Pinheiro and Bates, pp. 251-254 ------------------------------------------\nfm1Orth.gls <- gls(distance ~ Sex * I(age - 11), Orthodont,\n\t\t   correlation = corSymm(form = ~ 1 | Subject),\n\t\t   weights = varIdent(form = ~ 1 | age))\nfm2Orth.gls <- update(fm1Orth.gls,\n\t\t      corr = corCompSymm(form = ~ 1 | Subject))\n## anova.gls examples:\nanova(fm1Orth.gls, fm2Orth.gls)\nfm3Orth.gls <- update(fm2Orth.gls, weights = NULL)\nanova(fm2Orth.gls, fm3Orth.gls)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.anova.lme",
 "category": "nlmeパッケージ",
 "syntax": "anovalme(object, ..., test, type, adjustSigma, Terms, L, verbose) printanova.lme(x, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Likelihoods of Fitted Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nanova(fm1)\nfm2 <- update(fm1, random = pdDiag(~age))\nanova(fm1, fm2)\n\n## Pinheiro and Bates, pp. 251-254 ------------------------------------------\nfm1Orth.gls <- gls(distance ~ Sex * I(age - 11), Orthodont,\n\t\t   correlation = corSymm(form = ~ 1 | Subject),\n\t\t   weights = varIdent(form = ~ 1 | age))\nfm2Orth.gls <- update(fm1Orth.gls,\n\t\t      corr = corCompSymm(form = ~ 1 | Subject))\n## anova.gls examples:\nanova(fm1Orth.gls, fm2Orth.gls)\nfm3Orth.gls <- update(fm2Orth.gls, weights = NULL)\nanova(fm2Orth.gls, fm3Orth.gls)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.matrix.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "as.matrixcorStruct(x, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corAR1(form = ~1|Subject)\ncst1 <- Initialize(cst1, data = Orthodont)\nas.matrix(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.matrix.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "as.matrixpdMat(x, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "as.matrix(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.matrix.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "as.matrixreStruct(x, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrices of an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(pdSymm(diag(3), ~age+Sex, data = Orthodont))\nas.matrix(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "asOneFormula",
 "category": "nlmeパッケージ",
 "syntax": "asOneFormula(..., omit)",
 "description": "nlme パッケージの関数で、公式見出しは「Combine Formulas of a Set of Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "asOneFormula(y ~ x + z | g, list(~ w, ~ t * sin(2 * pi)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "asTable",
 "category": "nlmeパッケージ",
 "syntax": "asTable(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Convert groupedData to a matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "asTable(Orthodont)\n\n# Pinheiro and Bates, p. 109\nergoStool.mat <- asTable(ergoStool)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "asTable.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "asTable(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Convert groupedData to a matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "asTable(Orthodont)\n\n# Pinheiro and Bates, p. 109\nergoStool.mat <- asTable(ergoStool)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "augPred",
 "category": "nlmeパッケージ",
 "syntax": "augPred(object, primary, minimum, maximum, length.out, ...) %% extra argument 'level': augPredlme(object, primary = NULL, minimum = min(primary), maximum = max(primary), length.out = 51, level = Q, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Augmented Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont, random = ~1)\naugPred(fm1, length.out = 2, level = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "augPred.gls",
 "category": "nlmeパッケージ",
 "syntax": "augPred(object, primary, minimum, maximum, length.out, ...) %% extra argument 'level': augPredlme(object, primary = NULL, minimum = min(primary), maximum = max(primary), length.out = 51, level = Q, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Augmented Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont, random = ~1)\naugPred(fm1, length.out = 2, level = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "augPred.lme",
 "category": "nlmeパッケージ",
 "syntax": "augPred(object, primary, minimum, maximum, length.out, ...) %% extra argument 'level': augPredlme(object, primary = NULL, minimum = min(primary), maximum = max(primary), length.out = 51, level = Q, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Augmented Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont, random = ~1)\naugPred(fm1, length.out = 2, level = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "augPred.lmList",
 "category": "nlmeパッケージ",
 "syntax": "augPred(object, primary, minimum, maximum, length.out, ...) %% extra argument 'level': augPredlme(object, primary = NULL, minimum = min(primary), maximum = max(primary), length.out = 51, level = Q, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Augmented Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont, random = ~1)\naugPred(fm1, length.out = 2, level = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "balancedGrouped",
 "category": "nlmeパッケージ",
 "syntax": "balancedGrouped(form, data, labels=NULL, units=NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Create a groupedData object from a matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "OrthoMat <- asTable( Orthodont )\nOrth2 <- balancedGrouped(distance ~ age | Subject, data = OrthoMat,\n    labels = list(x = \"Age\",\n                  y = \"Distance from pituitary to pterygomaxillary fissure\"),\n    units = list(x = \"(yr)\", y = \"(mm)\"))\nOrth2[ 1:10, ]        ## check the first few entries\n\n# Pinheiro and Bates, p. 109\nergoStool.mat <- asTable(ergoStool)\nbalancedGrouped(effort~Type|Subject,\n                data=ergoStool.mat)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bdf",
 "category": "nlmeパッケージ",
 "syntax": "data(bdf)",
 "description": "nlme パッケージの関数で、公式見出しは「Language scores」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(bdf)\n\n## More examples, including lme() fits  reproducing parts in the above\n## book, are available in the R script files\nsystem.file(\"mlbook\", \"ch04.R\", package =\"nlme\") # and\nsystem.file(\"mlbook\", \"ch05.R\", package =\"nlme\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corARMAd",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corHF",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corLin",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corSpher",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corHF",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corLin",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corSpher",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.summary.nlsList",
 "category": "nlmeパッケージ",
 "syntax": "coefcorStruct(object, unconstrained, ...) coefcorStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Coefficients of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cst1 <- corARMA(p = 1, q = 1)\ncoef(cst1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.gnls",
 "category": "nlmeパッケージ",
 "syntax": "coefgnls(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gnls Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gnls(weight ~ SSlogis(Time, Asym, xmid, scal), Soybean,\n            weights = varPower())\ncoef(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.lmList",
 "category": "nlmeパッケージ",
 "syntax": "coeflmList(object, augFrame, data, which, FUN, omitGroupingFactor, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age|Subject, data = Orthodont)\ncoef(fm1)\ncoef(fm1, augFrame = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.lme",
 "category": "nlmeパッケージ",
 "syntax": "coeflme(object, augFrame, level, data, which, FUN, omitGroupingFactor, subset, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\ncoef(fm1)\ncoef(fm1, augFrame = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefmodelStruct(object, unconstrained, ...) coefmodelStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Extract modelStruct Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   corStruct = corAR1(0.3))\ncoef(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefmodelStruct(object, unconstrained, ...) coefmodelStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「Extract modelStruct Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   corStruct = corAR1(0.3))\ncoef(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "coefpdMat(object, unconstrained, ...) coefpdMat(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「pdMat Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "coef(pdSymm(diag(3)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefreStruct(object, unconstrained, ...) coefreStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「reStruct Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(A = pdSymm(diag(1:3), form = ~Score),\n  B = pdDiag(2 * diag(4), form = ~Educ)))\ncoef(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "coefreStruct(object, unconstrained, ...) coefreStruct(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「reStruct Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(A = pdSymm(diag(1:3), form = ~Score),\n  B = pdDiag(2 * diag(4), form = ~Educ)))\ncoef(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varComb",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varExp",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varFixed",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.varPower",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varComb",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varExp",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varFixed",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef<-.varPower",
 "category": "nlmeパッケージ",
 "syntax": "coefvarFunc(object, unconstrained, allCoef, ...) coefvarIdent(object, ...) <- value",
 "description": "nlme パッケージの関数で、公式見出しは「varFunc Object Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1)\ncoef(vf1)\ncoef(vf1) <- 2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "collapse",
 "category": "nlmeパッケージ",
 "syntax": "collapse(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Collapse According to Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "collapse.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "collapsegroupedData(object, collapseLevel, displayLevel, outer, inner, preserve, FUN, subset, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Collapse a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# collapsing by Dog\ncollapse(Pixel, collapse = 1)  # same as collapse(Pixel, collapse = \"Dog\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "compareFits",
 "category": "nlmeパッケージ",
 "syntax": "compareFits(object1, object2, which)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Fitted Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(Orthodont)\nfm2 <- lme(fm1)\n(cF12 <- compareFits(coef(fm1), coef(fm2)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.compareFits",
 "category": "nlmeパッケージ",
 "syntax": "compareFits(object1, object2, which)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Fitted Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(Orthodont)\nfm2 <- lme(fm1)\n(cF12 <- compareFits(coef(fm1), coef(fm2)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "comparePred",
 "category": "nlmeパッケージ",
 "syntax": "comparePred(object1, object2, primary, minimum, maximum, length.out, level, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age * Sex, data = Orthodont, random = ~ age)\nfm2 <- update(fm1, distance ~ age)\ncomparePred(fm1, fm2, length.out = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "comparePred.gls",
 "category": "nlmeパッケージ",
 "syntax": "comparePred(object1, object2, primary, minimum, maximum, length.out, level, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age * Sex, data = Orthodont, random = ~ age)\nfm2 <- update(fm1, distance ~ age)\ncomparePred(fm1, fm2, length.out = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "comparePred.lme",
 "category": "nlmeパッケージ",
 "syntax": "comparePred(object1, object2, primary, minimum, maximum, length.out, level, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age * Sex, data = Orthodont, random = ~ age)\nfm2 <- update(fm1, distance ~ age)\ncomparePred(fm1, fm2, length.out = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "comparePred.lmList",
 "category": "nlmeパッケージ",
 "syntax": "comparePred(object1, object2, primary, minimum, maximum, length.out, level, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Compare Predictions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age * Sex, data = Orthodont, random = ~ age)\nfm2 <- update(fm1, distance ~ age)\ncomparePred(fm1, fm2, length.out = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corAR1",
 "category": "nlmeパッケージ",
 "syntax": "corAR1(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「AR(1) Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is observation order and grouping factor is Mare\ncs1 <- corAR1(0.2, form = ~ 1 | Mare)\n\n# Pinheiro and Bates, p. 236\ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1. <- Initialize(cs1AR1, data = Orthodont)\ncorMatrix(cs1AR1.)\n\n# Pinheiro and Bates, p. 240\nfm1Ovar.lme <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time),\n                   data = Ovary, random = pdDiag(~sin(2*pi*Time)))\nfm2Ovar.lme <- update(fm1Ovar.lme, correlation = corAR1())\n\n# Pinheiro and Bates, pp. 255-258:  use in gls",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corARMA",
 "category": "nlmeパッケージ",
 "syntax": "corARMA(value, form, p, q, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「ARMA(p,q) Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## ARMA(1,2) structure, with observation order as a covariate and\n## Mare as grouping factor\ncs1 <- corARMA(c(0.2, 0.3, -0.1), form = ~ 1 | Mare, p = 1, q = 2)\n\n# Pinheiro and Bates, p. 237 \ncs1ARMA <- corARMA(0.4, form = ~ 1 | Subject, q = 1)\ncs1ARMA <- Initialize(cs1ARMA, data = Orthodont)\ncorMatrix(cs1ARMA)\n\ncs2ARMA <- corARMA(c(0.8, 0.4), form = ~ 1 | Subject, p=1, q=1)\ncs2ARMA <- Initialize(cs2ARMA, data = Orthodont)\ncorMatrix(cs2ARMA)\n\n# Pinheiro and Bates use in nlme:  \n# from p. 240 needed on p. 396",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "corARMA(value, form, p, q, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「ARMA(p,q) Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## ARMA(1,2) structure, with observation order as a covariate and\n## Mare as grouping factor\ncs1 <- corARMA(c(0.2, 0.3, -0.1), form = ~ 1 | Mare, p = 1, q = 2)\n\n# Pinheiro and Bates, p. 237 \ncs1ARMA <- corARMA(0.4, form = ~ 1 | Subject, q = 1)\ncs1ARMA <- Initialize(cs1ARMA, data = Orthodont)\ncorMatrix(cs1ARMA)\n\ncs2ARMA <- corARMA(c(0.8, 0.4), form = ~ 1 | Subject, p=1, q=1)\ncs2ARMA <- Initialize(cs2ARMA, data = Orthodont)\ncorMatrix(cs2ARMA)\n\n# Pinheiro and Bates use in nlme:  \n# from p. 240 needed on p. 396",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "corCAR1(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Continuous AR(1) Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is Time and grouping factor is Mare\ncs1 <- corCAR1(0.2, form = ~ Time | Mare)\n\n# Pinheiro and Bates, pp. 240, 243\nfm1Ovar.lme <- lme(follicles ~\n           sin(2*pi*Time) + cos(2*pi*Time),\n   data = Ovary, random = pdDiag(~sin(2*pi*Time)))\nfm4Ovar.lme <- update(fm1Ovar.lme,\n          correlation = corCAR1(form = ~Time))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corClasses",
 "category": "nlmeパッケージ",
 "syntax": "corClasses",
 "description": "nlme パッケージの関数で、公式見出しは「Correlation Structure Classes」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "corClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corStruct",
 "category": "nlmeパッケージ",
 "syntax": "corStruct",
 "description": "nlme パッケージの関数で、公式見出しは「Correlation Structure Classes」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "corStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "corCompSymm(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Compound Symmetry Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is observation order and grouping factor is Subject\ncs1 <- corCompSymm(0.5, form = ~ 1 | Subject)\n\n# Pinheiro and Bates, pp. 222-225 \nfm1BW.lme <- lme(weight ~ Time * Diet, BodyWeight,\n                   random = ~ Time)\n# p. 223\nfm2BW.lme <- update(fm1BW.lme, weights = varPower())\n# p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs2CompSymm <- corCompSymm(value = 0.3, form = ~ age | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n## Print/Summary methods for the empty case:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corExp",
 "category": "nlmeパッケージ",
 "syntax": "corExp(value, form, nugget, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Exponential Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corExp(form = ~ x + y + z)\n\n# Pinheiro and Bates, p. 238\nspatDat <- data.frame(x = (0:4)/4, y = (0:4)/4)\n\ncs1Exp <- corExp(1, form = ~ x + y)\ncs1Exp <- Initialize(cs1Exp, spatDat)\ncorMatrix(cs1Exp)\n\ncs2Exp <- corExp(1, form = ~ x + y, metric = \"man\")\ncs2Exp <- Initialize(cs2Exp, spatDat)\ncorMatrix(cs2Exp)\n\ncs3Exp <- corExp(c(1, 0.2), form = ~ x + y,\n                 nugget = TRUE)\ncs3Exp <- Initialize(cs3Exp, spatDat)\ncorMatrix(cs3Exp)\n\n# example lme(..., corExp ...)\n# Pinheiro and Bates, pp. 222-247\n# p. 222\noptions(contrasts = c(\"contr.treatment\", \"contr.poly\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor",
 "category": "nlmeパッケージ",
 "syntax": "corFactor(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a Correlation Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corFactor.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "corFactorcorStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Factor of a corStruct Object Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~1 | Subject)\ncs1 <- Initialize(cs1, data = Orthodont)\ncorFactor(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corGaus",
 "category": "nlmeパッケージ",
 "syntax": "corGaus(value, form, nugget, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Gaussian Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corGaus(form = ~ x + y + z)\n\n# example lme(..., corGaus ...)\n# Pinheiro and Bates, pp. 222-249\nfm1BW.lme <- lme(weight ~ Time * Diet, BodyWeight,\n                   random = ~ Time)\n# p. 223\nfm2BW.lme <- update(fm1BW.lme, weights = varPower())\n# p 246 \nfm3BW.lme <- update(fm2BW.lme,\n           correlation = corExp(form = ~ Time))\n# p. 249\nfm8BW.lme <- update(fm3BW.lme, correlation = corGaus(form = ~ Time))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corLin",
 "category": "nlmeパッケージ",
 "syntax": "corLin(value, form, nugget, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Linear Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corLin(form = ~ x + y)\n\n# example lme(..., corLin ...)\n# Pinheiro and Bates, pp. 222-249\nfm1BW.lme <- lme(weight ~ Time * Diet, BodyWeight,\n                   random = ~ Time)\n# p. 223\nfm2BW.lme <- update(fm1BW.lme, weights = varPower())\n# p 246 \nfm3BW.lme <- update(fm2BW.lme,\n           correlation = corExp(form = ~ Time))\n# p. 249\nfm7BW.lme <- update(fm3BW.lme, correlation = corLin(form = ~ Time))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix",
 "category": "nlmeパッケージ",
 "syntax": "corMatrix(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixcorStruct(object, covariate, corr, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Matrix of a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\ncorMatrix(cs1, covariate = 1:4)\ncorMatrix(cs1, covariate = 1:4, corr = FALSE)\n\n# Pinheiro and Bates, p. 225\ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value = c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# Pinheiro and Bates, p. 236 \ncs1AR1 <- corAR1(0.8, form = ~ 1 | Subject)\ncs1AR1 <- Initialize(cs1AR1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\ncorMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "corMatrixreStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Correlation Matrix from Components of an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(pdSymm(diag(3), ~age+Sex, data = Orthodont))\ncorMatrix(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corNatural",
 "category": "nlmeパッケージ",
 "syntax": "corNatural(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「General correlation in natural parameterization」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is observation order and grouping factor is Subject\ncs1 <- corNatural(form = ~ 1 | Subject)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "corNatural(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「General correlation in natural parameterization」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is observation order and grouping factor is Subject\ncs1 <- corNatural(form = ~ 1 | Subject)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corRatio",
 "category": "nlmeパッケージ",
 "syntax": "corRatio(value, form, nugget, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Rational Quadratic Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corRatio(form = ~ x + y + z)\n\n# example lme(..., corRatio ...)\n# Pinheiro and Bates, pp. 222-249\nfm1BW.lme <- lme(weight ~ Time * Diet, BodyWeight,\n                   random = ~ Time)\n# p. 223\nfm2BW.lme <- update(fm1BW.lme, weights = varPower())\n# p 246 \nfm3BW.lme <- update(fm2BW.lme,\n           correlation = corExp(form = ~ Time))\n# p. 249\nfm5BW.lme <- update(fm3BW.lme, correlation =\n                   corRatio(form = ~ Time))\n\n# example gls(..., corRatio ...)\n# Pinheiro and Bates, pp. 261, 263\nfm1Wheat2 <- gls(yield ~ variety - 1, Wheat2)\n# p. 263 ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "corSpatial(value, form, nugget, type, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Spatial Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corSpatial(form = ~ x + y + z, type = \"g\", metric = \"man\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corSpher",
 "category": "nlmeパッケージ",
 "syntax": "corSpher(value, form, nugget, metric, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Spherical Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "sp1 <- corSpher(form = ~ x + y)\n\n# example lme(..., corSpher ...)\n# Pinheiro and Bates, pp. 222-249\nfm1BW.lme <- lme(weight ~ Time * Diet, BodyWeight,\n                   random = ~ Time)\n# p. 223\nfm2BW.lme <- update(fm1BW.lme, weights = varPower())\n# p 246 \nfm3BW.lme <- update(fm2BW.lme,\n           correlation = corExp(form = ~ Time))\n# p. 249\nfm6BW.lme <- update(fm3BW.lme,\n          correlation = corSpher(form = ~ Time))\n\n# example gls(..., corSpher ...)\n# Pinheiro and Bates, pp. 261, 263\nfm1Wheat2 <- gls(yield ~ variety - 1, Wheat2)\n# p. 262 ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corSymm",
 "category": "nlmeパッケージ",
 "syntax": "corSymm(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「General Correlation Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## covariate is observation order and grouping factor is Subject\ncs1 <- corSymm(form = ~ 1 | Subject)\n\n# Pinheiro and Bates, p. 225 \ncs1CompSymm <- corCompSymm(value = 0.3, form = ~ 1 | Subject)\ncs1CompSymm <- Initialize(cs1CompSymm, data = Orthodont)\ncorMatrix(cs1CompSymm)\n\n# Pinheiro and Bates, p. 226\ncs1Symm <- corSymm(value =\n        c(0.2, 0.1, -0.1, 0, 0.2, 0),\n                   form = ~ 1 | Subject)\ncs1Symm <- Initialize(cs1Symm, data = Orthodont)\ncorMatrix(cs1Symm)\n\n# example gls(..., corSpher ...)\n# Pinheiro and Bates, pp. 261, 263\nfm1Wheat2 <- gls(yield ~ variety - 1, Wheat2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ergoStool",
 "category": "nlmeパッケージ",
 "syntax": "ergoStool",
 "description": "nlme パッケージの関数で、公式見出しは「Ergometrics experiment with stool types」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <-\n   lme(effort ~ Type, data = ergoStool, random = ~ 1 | Subject)\nanova( fm1 )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fdHess",
 "category": "nlmeパッケージ",
 "syntax": "fdHess(pars, fun, ..., .relStep = .Machine$double.eps^(1/3), minAbsPar = 0)",
 "description": "nlme パッケージの関数で、公式見出しは「Finite difference Hessian」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "(fdH <- fdHess(c(12.3, 2.34), function(x) x[1]*(1-exp(-0.4*x[2]))))\nstopifnot(length(fdH$ mean) == 1,\n          length(fdH$ gradient) == 2,\n          identical(dim(fdH$ Hessian), c(2L, 2L)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "fittedglsStruct(object, glsFit, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate glsStruct Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fitted.glsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.gnlsStruct",
 "category": "nlmeパッケージ",
 "syntax": "fittedgnlsStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate gnlsStruct Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fitted.gnlsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.lmList",
 "category": "nlmeパッケージ",
 "syntax": "fittedlmList(object, subset, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nfitted(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.lme",
 "category": "nlmeパッケージ",
 "syntax": "fittedlme(object, level, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age + Sex, data = Orthodont, random = ~ 1)\nfitted(fm1, level = 0:1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "fittedlmeStruct(object, level, conLin, lmeFit, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate lmeStruct Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fitted.lmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fitted.nlmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "fittednlmeStruct(object, level, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate nlmeStruct Fitted Values」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fitted.nlmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixed.effects",
 "category": "nlmeパッケージ",
 "syntax": "fixed.effects(object, ...) fixef(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Fixed Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixef",
 "category": "nlmeパッケージ",
 "syntax": "fixed.effects(object, ...) fixef(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Fixed Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixed.effects.lmList",
 "category": "nlmeパッケージ",
 "syntax": "fixeflmList(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Fixed Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nfixed.effects(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixef.lmList",
 "category": "nlmeパッケージ",
 "syntax": "fixeflmList(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Fixed Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nfixed.effects(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formula.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "formulapdBlocked(x, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract pdBlocked Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdBlocked(list(~ age, ~ Sex - 1))\nformula(pd1)\nformula(pd1, asList = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formula.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "formulapdMat(x, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract pdMat Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(~Sex*age)\nformula(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formula.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "formulareStruct(x, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract reStruct Object Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(A = pdDiag(diag(2), ~age), B = ~1))\nformula(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gapply",
 "category": "nlmeパッケージ",
 "syntax": "gapply(object, which, FUN, form, level, groups, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Apply a Function by Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Find number of non-missing \"conc\" observations for each Subject\ngapply( Phenobarb, FUN = function(x) sum(!is.na(x$conc)) )\n\n# Pinheiro and Bates, p. 127 \ntable( gapply(Quinidine, \"conc\", function(x) sum(!is.na(x))) )\nchangeRecords <- gapply( Quinidine, FUN = function(frm)\n    any(is.na(frm[[\"conc\"]]) & is.na(frm[[\"dose\"]])) )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariate",
 "category": "nlmeパッケージ",
 "syntax": "getCovariate(object, form, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Covariate from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariate.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "getCovariatecorStruct(object, form, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract corStruct Object Covariate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ngetCovariate(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariate.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "getCovariatecorStruct(object, form, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract corStruct Object Covariate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ngetCovariate(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariate.data.frame",
 "category": "nlmeパッケージ",
 "syntax": "getCovariatedata.frame(object, form, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Data Frame Covariate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getCovariate(Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariate.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "getCovariatevarFunc(object, form, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract varFunc Covariate」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(1.1, form = ~age)\ncovariate(vf1) <- Orthodont[[\"age\"]]\ngetCovariate(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getCovariateFormula",
 "category": "nlmeパッケージ",
 "syntax": "getCovariateFormula(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Covariates Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getCovariateFormula(y ~ x | g)\ngetCovariateFormula(y ~ x)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData",
 "category": "nlmeパッケージ",
 "syntax": "getData(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Data from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.gls",
 "category": "nlmeパッケージ",
 "syntax": "getDatagls(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gls Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), data = Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.gnls",
 "category": "nlmeパッケージ",
 "syntax": "getDatagls(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gls Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), data = Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.lmList",
 "category": "nlmeパッケージ",
 "syntax": "getDatalmList(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.lme",
 "category": "nlmeパッケージ",
 "syntax": "getDatalme(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), data = Ovary,\n           random = ~ sin(2*pi*Time))\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.nlme",
 "category": "nlmeパッケージ",
 "syntax": "getDatalme(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), data = Ovary,\n           random = ~ sin(2*pi*Time))\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getData.nls",
 "category": "nlmeパッケージ",
 "syntax": "getDatalme(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Object Data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), data = Ovary,\n           random = ~ sin(2*pi*Time))\ngetData(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups",
 "category": "nlmeパッケージ",
 "syntax": "getGroups(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Factors from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "getGroupscorStruct(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract corStruct Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(form = ~ 1 | Subject)\ngetGroups(cs1, data = Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.data.frame",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsdata.frame(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Groups from a Data Frame」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroups(Pixel)\ngetGroups(Pixel, level = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.gls",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsgls(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gls Object Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetGroups(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.lmList",
 "category": "nlmeパッケージ",
 "syntax": "getGroupslmList(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Object Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\ngetGroups(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.lme",
 "category": "nlmeパッケージ",
 "syntax": "getGroupslme(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Object Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(pixel ~ day + day^2, Pixel,\n  random = list(Dog = ~day, Side = ~1))\ngetGroups(fm1, level = 1:2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroups.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsvarFunc(object, form, level, data, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract varFunc Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form = ~ age | Sex)\nvf1 <- Initialize(vf1, Orthodont)\ngetGroups(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula.default",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula.gls",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula.lmList",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula.lme",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupsFormula.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "getGroupsFormula(object, asList, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Grouping Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getGroupsFormula(y ~ x | g1/g2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getResponse",
 "category": "nlmeパッケージ",
 "syntax": "getResponse(object, form)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Response Variable from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getResponse(Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getResponse.data.frame",
 "category": "nlmeパッケージ",
 "syntax": "getResponse(object, form)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Response Variable from an Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getResponse(Orthodont)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getResponseFormula",
 "category": "nlmeパッケージ",
 "syntax": "getResponseFormula(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Formula Specifying Response Variable」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "getResponseFormula(y ~ x | g)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getVarCov",
 "category": "nlmeパッケージ",
 "syntax": "getVarCov(obj, ...) getVarCovlme(obj, individuals, type = c(\"random.effects\", \"conditional\", \"marginal\"), ...) getVarCovgls(obj, individual = 1, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance-covariance matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, subset = Sex == \"Female\")\ngetVarCov(fm1)\ngetVarCov(fm1, individual = \"F01\", type = \"marginal\")\ngetVarCov(fm1, type = \"conditional\")\nfm2 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetVarCov(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getVarCov.lme",
 "category": "nlmeパッケージ",
 "syntax": "getVarCov(obj, ...) getVarCovlme(obj, individuals, type = c(\"random.effects\", \"conditional\", \"marginal\"), ...) getVarCovgls(obj, individual = 1, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance-covariance matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, subset = Sex == \"Female\")\ngetVarCov(fm1)\ngetVarCov(fm1, individual = \"F01\", type = \"marginal\")\ngetVarCov(fm1, type = \"conditional\")\nfm2 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetVarCov(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getVarCov.gls",
 "category": "nlmeパッケージ",
 "syntax": "getVarCov(obj, ...) getVarCovlme(obj, individuals, type = c(\"random.effects\", \"conditional\", \"marginal\"), ...) getVarCovgls(obj, individual = 1, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance-covariance matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, subset = Sex == \"Female\")\ngetVarCov(fm1)\ngetVarCov(fm1, individual = \"F01\", type = \"marginal\")\ngetVarCov(fm1, type = \"conditional\")\nfm2 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetVarCov(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.VarCov",
 "category": "nlmeパッケージ",
 "syntax": "getVarCov(obj, ...) getVarCovlme(obj, individuals, type = c(\"random.effects\", \"conditional\", \"marginal\"), ...) getVarCovgls(obj, individual = 1, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract variance-covariance matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont, subset = Sex == \"Female\")\ngetVarCov(fm1)\ngetVarCov(fm1, individual = \"F01\", type = \"marginal\")\ngetVarCov(fm1, type = \"conditional\")\nfm2 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\ngetVarCov(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glsApVar",
 "category": "nlmeパッケージ",
 "syntax": "glsApVar(glsSt, sigma, conLin = attr(glsSt, \"conLin\"), .relStep = .Machine$double.eps^(1/3), minAbsPar = 0, natural = TRUE) glsEstimate(object, conLin = attr(object, \"conLin\"), control = list(singular.ok = FALSE))",
 "description": "nlme パッケージの関数で、公式見出しは「Auxiliary functions used by gls」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "glsApVar",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glsEstimate",
 "category": "nlmeパッケージ",
 "syntax": "glsApVar(glsSt, sigma, conLin = attr(glsSt, \"conLin\"), .relStep = .Machine$double.eps^(1/3), minAbsPar = 0, natural = TRUE) glsEstimate(object, conLin = attr(object, \"conLin\"), control = list(singular.ok = FALSE))",
 "description": "nlme パッケージの関数で、公式見出しは「Auxiliary functions used by gls」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "glsEstimate",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gls",
 "category": "nlmeパッケージ",
 "syntax": "gls(model, data, correlation, weights, subset, method, na.action, control, verbose) updategls(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Fit Linear Model Using Generalized Least Squares」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# AR(1) errors within each Mare\nfm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\n# variance increases as a power of the absolute fitted values\nfm2 <- update(fm1, weights = varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.gls",
 "category": "nlmeパッケージ",
 "syntax": "gls(model, data, correlation, weights, subset, method, na.action, control, verbose) updategls(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Fit Linear Model Using Generalized Least Squares」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# AR(1) errors within each Mare\nfm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\n# variance increases as a power of the absolute fitted values\nfm2 <- update(fm1, weights = varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glsControl",
 "category": "nlmeパッケージ",
 "syntax": "glsControl(maxIter, msMaxIter, tolerance, msTol, msVerbose, singular.ok, returnObject = FALSE, apVar, .relStep, opt = c(\"nlminb\", \"optim\"), optimMethod, minAbsParApVar, natural, sigma = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Control Values for gls Fit」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# decrease the maximum number of iterations and request tracing\nglsControl(msMaxIter = 20, msVerbose = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glsObject",
 "category": "nlmeパッケージ",
 "syntax": "glsObject",
 "description": "nlme パッケージの関数で、公式見出しは「Fitted gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "glsObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "glsStruct(corStruct, varStruct)",
 "description": "nlme パッケージの関数で、公式見出しは「Generalized Least Squares Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gls1 <- glsStruct(corAR1(), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gnls",
 "category": "nlmeパッケージ",
 "syntax": "gnls(model, data, params, start, correlation, weights, subset, na.action, naPattern, control, verbose) %\\method{update}{gnls}(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Fit Nonlinear Model Using Generalized Least Squares」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# variance increases with a power of the absolute fitted values\nfm1 <- gnls(weight ~ SSlogis(Time, Asym, xmid, scal), Soybean,\n            weights = varPower())\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gnlsControl",
 "category": "nlmeパッケージ",
 "syntax": "gnlsControl(maxIter = 50, nlsMaxIter = 7, msMaxIter = 50, minScale = 0.001, tolerance = 1e-6, nlsTol = 0.001, msTol = 1e-7, returnObject = FALSE, msVerbose = FALSE, apVar = TRUE, .relStep =, opt = c(\"nlminb\", \"optim\"), optimMethod = \"BFGS\", minAbsParApVar = 0.05, sigma = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Control Values for gnls Fit」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# decrease the maximum number of iterations and request tracing\ngnlsControl(msMaxIter = 20, msVerbose = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gnlsObject",
 "category": "nlmeパッケージ",
 "syntax": "gnlsObject",
 "description": "nlme パッケージの関数で、公式見出しは「Fitted gnls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gnlsObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gnlsStruct",
 "category": "nlmeパッケージ",
 "syntax": "gnlsStruct(corStruct, varStruct)",
 "description": "nlme パッケージの関数で、公式見出しは「Generalized Nonlinear Least Squares Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gnls1 <- gnlsStruct(corAR1(), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Initialize.gnlsStruct",
 "category": "nlmeパッケージ",
 "syntax": "gnlsStruct(corStruct, varStruct)",
 "description": "nlme パッケージの関数で、公式見出しは「Generalized Nonlinear Least Squares Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gnls1 <- gnlsStruct(corAR1(), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupedData",
 "category": "nlmeパッケージ",
 "syntax": "groupedData(formula, data, order.groups, FUN, outer, inner, labels, units) updategroupedData(object, formula, data, order.groups, FUN, outer, inner, labels, units, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Orth.new <-  # create a new copy of the groupedData object\n  groupedData( distance ~ age | Subject,\n              data = as.data.frame( Orthodont ),\n              FUN = mean,\n              outer = ~ Sex,\n              labels = list( x = \"Age\",\n                y = \"Distance from pituitary to pterygomaxillary fissure\" ),\n              units = list( x = \"(yr)\", y = \"(mm)\") )\nplot( Orth.new )         # trellis plot by Subject\nformula( Orth.new )      # extractor for the formula\ngsummary( Orth.new )     # apply summary by Subject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "groupedData(formula, data, order.groups, FUN, outer, inner, labels, units) updategroupedData(object, formula, data, order.groups, FUN, outer, inner, labels, units, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Orth.new <-  # create a new copy of the groupedData object\n  groupedData( distance ~ age | Subject,\n              data = as.data.frame( Orthodont ),\n              FUN = mean,\n              outer = ~ Sex,\n              labels = list( x = \"Age\",\n                y = \"Distance from pituitary to pterygomaxillary fissure\" ),\n              units = list( x = \"(yr)\", y = \"(mm)\") )\nplot( Orth.new )         # trellis plot by Subject\nformula( Orth.new )      # extractor for the formula\ngsummary( Orth.new )     # apply summary by Subject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.data.frame.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "groupedData(formula, data, order.groups, FUN, outer, inner, labels, units) updategroupedData(object, formula, data, order.groups, FUN, outer, inner, labels, units, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Orth.new <-  # create a new copy of the groupedData object\n  groupedData( distance ~ age | Subject,\n              data = as.data.frame( Orthodont ),\n              FUN = mean,\n              outer = ~ Sex,\n              labels = list( x = \"Age\",\n                y = \"Distance from pituitary to pterygomaxillary fissure\" ),\n              units = list( x = \"(yr)\", y = \"(mm)\") )\nplot( Orth.new )         # trellis plot by Subject\nformula( Orth.new )      # extractor for the formula\ngsummary( Orth.new )     # apply summary by Subject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "groupedData(formula, data, order.groups, FUN, outer, inner, labels, units) updategroupedData(object, formula, data, order.groups, FUN, outer, inner, labels, units, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Orth.new <-  # create a new copy of the groupedData object\n  groupedData( distance ~ age | Subject,\n              data = as.data.frame( Orthodont ),\n              FUN = mean,\n              outer = ~ Sex,\n              labels = list( x = \"Age\",\n                y = \"Distance from pituitary to pterygomaxillary fissure\" ),\n              units = list( x = \"(yr)\", y = \"(mm)\") )\nplot( Orth.new )         # trellis plot by Subject\nformula( Orth.new )      # extractor for the formula\ngsummary( Orth.new )     # apply summary by Subject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gsummary",
 "category": "nlmeパッケージ",
 "syntax": "gsummary(object, FUN, omitGroupingFactor, form, level, groups, invariantsOnly, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize by Groups」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gsummary(Orthodont)  # default summary by Subject\n## gsummary with invariantsOnly = TRUE and omitGroupingFactor = TRUE\n## determines whether there are covariates like Sex that are invariant\n## within the repeated observations on the same Subject.\ngsummary(Orthodont, inv = TRUE, omit = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "intervals",
 "category": "nlmeパッケージ",
 "syntax": "intervals(object, level, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "intervals.gls",
 "category": "nlmeパッケージ",
 "syntax": "intervalsgls(object, level, which, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on gls Parameters」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.intervals.gls",
 "category": "nlmeパッケージ",
 "syntax": "intervalsgls(object, level, which, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on gls Parameters」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "intervals.lmList",
 "category": "nlmeパッケージ",
 "syntax": "intervalslmList(object, level = 0.95, pool = attr(object, \"pool\"), ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on lmList Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.intervals.lmList",
 "category": "nlmeパッケージ",
 "syntax": "intervalslmList(object, level = 0.95, pool = attr(object, \"pool\"), ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on lmList Coefficients」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "intervals.lme",
 "category": "nlmeパッケージ",
 "syntax": "intervalslme(object, level = 0.95, which = c(\"all\", \"var-cov\", \"fixed\"), ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on lme Parameters」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.intervals.lme",
 "category": "nlmeパッケージ",
 "syntax": "intervalslme(object, level = 0.95, which = c(\"all\", \"var-cov\", \"fixed\"), ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Confidence Intervals on lme Parameters」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nintervals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isBalanced",
 "category": "nlmeパッケージ",
 "syntax": "isBalanced(object, countOnly, level)",
 "description": "nlme パッケージの関数で、公式見出しは「Check a Design for Balance」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "isBalanced(Orthodont)                    # should return TRUE\nisBalanced(Orthodont, countOnly = TRUE)  # should return TRUE\nisBalanced(Pixel)                        # should return FALSE\nisBalanced(Pixel, level = 1)             # should return FALSE",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isBalanced.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "isBalanced(object, countOnly, level)",
 "description": "nlme パッケージの関数で、公式見出しは「Check a Design for Balance」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "isBalanced(Orthodont)                    # should return TRUE\nisBalanced(Orthodont, countOnly = TRUE)  # should return TRUE\nisBalanced(Pixel)                        # should return FALSE\nisBalanced(Pixel, level = 1)             # should return FALSE",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isInitialized",
 "category": "nlmeパッケージ",
 "syntax": "isInitialized(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Object is Initialized」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdDiag(~age)\nisInitialized(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isInitialized.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "isInitialized(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Object is Initialized」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdDiag(~age)\nisInitialized(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isInitialized.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "isInitialized(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Object is Initialized」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdDiag(~age)\nisInitialized(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmList",
 "category": "nlmeパッケージ",
 "syntax": "lmList(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) lmListformula(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) updatelmList(object, formula., ..., evaluate = TRUE) printlmList(x, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「List of lm Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmList.formula",
 "category": "nlmeパッケージ",
 "syntax": "lmList(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) lmListformula(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) updatelmList(object, formula., ..., evaluate = TRUE) printlmList(x, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「List of lm Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.lmList",
 "category": "nlmeパッケージ",
 "syntax": "lmList(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) lmListformula(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) updatelmList(object, formula., ..., evaluate = TRUE) printlmList(x, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「List of lm Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.lmList",
 "category": "nlmeパッケージ",
 "syntax": "lmList(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) lmListformula(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE) updatelmList(object, formula., ..., evaluate = TRUE) printlmList(x, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「List of lm Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmList.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "lmListgroupedData(object, data, level, subset, na.action = na.fail, pool = TRUE, warn.lm = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「lmList Fit from a groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lme",
 "category": "nlmeパッケージ",
 "syntax": "lme(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) lmeformula(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) updatelme(object, fixed., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Linear Mixed-Effects Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont) # random is ~ age\nfm2 <- lme(distance ~ age + Sex, data = Orthodont, random = ~ 1)\nsummary(fm1)\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lme.formula",
 "category": "nlmeパッケージ",
 "syntax": "lme(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) lmeformula(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) updatelme(object, fixed., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Linear Mixed-Effects Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont) # random is ~ age\nfm2 <- lme(distance ~ age + Sex, data = Orthodont, random = ~ 1)\nsummary(fm1)\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.lme",
 "category": "nlmeパッケージ",
 "syntax": "lme(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) lmeformula(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts = NULL, keep.data = TRUE) updatelme(object, fixed., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「Linear Mixed-Effects Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, data = Orthodont) # random is ~ age\nfm2 <- lme(distance ~ age + Sex, data = Orthodont, random = ~ 1)\nsummary(fm1)\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lme.groupedData",
 "category": "nlmeパッケージ",
 "syntax": "lmegroupedData(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts, keep.data = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「LME fit from groupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lme.lmList",
 "category": "nlmeパッケージ",
 "syntax": "lmelmList(fixed, data, random, correlation, weights, subset, method, na.action, control, contrasts, keep.data)",
 "description": "nlme パッケージの関数で、公式見出しは「LME fit from lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(Orthodont)\nfm2 <- lme(fm1)\nsummary(fm1)\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmeControl",
 "category": "nlmeパッケージ",
 "syntax": "lmeControl(maxIter = 50, msMaxIter = 50, tolerance = 1e-6, niterEM = 25, msMaxEval = 200, msTol = 1e-7, msVerbose = FALSE, returnObject = FALSE, gradHess = TRUE, apVar = TRUE, .relStep = .Machine$double.eps^(1/3), minAbsParApVar = 0.05, opt = c(\"nlminb\", \"optim\"), optimMethod = \"BFGS\", natural = TRUE, sigma = NULL, allow.n.lt.q = FALSE, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Specifying Control Values for lme Fit」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# decrease the maximum number iterations in the ms call and\n# request that information on the evolution of the ms iterations be printed\nstr(lCtr <- lmeControl(msMaxIter = 20, msVerbose = TRUE))\n## This should always work:\ndo.call(lmeControl, lCtr)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmeObject",
 "category": "nlmeパッケージ",
 "syntax": "lmeObject",
 "description": "nlme パッケージの関数で、公式見出しは「Fitted lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lmeObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "lmeStruct(reStruct, corStruct, varStruct)",
 "description": "nlme パッケージの関数で、公式見出しは「Linear Mixed-Effects Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct(~age), corAR1(), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet",
 "category": "nlmeパッケージ",
 "syntax": "logDet(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract the Logarithm of the Determinant」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "logDetcorStruct(object, covariate, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract corStruct Log-Determinant」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.3)\nlogDet(cs1, covariate = 1:4)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "logDetpdMat(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Log-Determinant from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3))\nlogDet(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "logDetreStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract reStruct Log-Determinants」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(A = pdSymm(diag(1:3), form = ~Score),\n  B = pdDiag(2 * diag(4), form = ~Educ)))\nlogDet(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "logLikcorStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract corStruct Log-Likelihood」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\ncs1 <- Initialize(cs1, data = Orthodont)\nlogLik(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "logLikglsStruct(object, Pars, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of a glsStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.glsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.gnls",
 "category": "nlmeパッケージ",
 "syntax": "logLikgnls(object, REML, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of a gnls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gnls(weight ~ SSlogis(Time, Asym, xmid, scal), Soybean,\n            weights = varPower())\nlogLik(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.gnlsStruct",
 "category": "nlmeパッケージ",
 "syntax": "logLikgnlsStruct(object, Pars, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of a gnlsStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.gnlsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.lmList",
 "category": "nlmeパッケージ",
 "syntax": "logLiklmList(object, REML, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of an lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nlogLik(fm1)   # returns NA when it should not",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.lme",
 "category": "nlmeパッケージ",
 "syntax": "logLiklme(object, REML, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ Sex * age, Orthodont, random = ~ age, method = \"ML\")\nlogLik(fm1)\nlogLik(fm1, REML = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.gls",
 "category": "nlmeパッケージ",
 "syntax": "logLiklme(object, REML, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ Sex * age, Orthodont, random = ~ age, method = \"ML\")\nlogLik(fm1)\nlogLik(fm1, REML = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "logLiklmeStruct(object, Pars, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of an lmeStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.lmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.lmeStructInt",
 "category": "nlmeパッケージ",
 "syntax": "logLiklmeStruct(object, Pars, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Log-Likelihood of an lmeStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.lmeStructInt",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "logLikreStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate reStruct Log-Likelihood」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.reStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "logLikvarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract varFunc logLik」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\ncoef(vf1) <- 0.1\nlogLik(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.varComb",
 "category": "nlmeパッケージ",
 "syntax": "logLikvarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract varFunc logLik」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\ncoef(vf1) <- 0.1\nlogLik(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "model.matrix.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "model.matrixreStruct(object, data, contrast, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「reStruct Model Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nmodel.matrix(rs1, Pixel)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate",
 "category": "nlmeパッケージ",
 "syntax": "needUpdate(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Update is Needed」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varExp()\nvf1 <- Initialize(vf1, data = Orthodont)\nneedUpdate(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.default",
 "category": "nlmeパッケージ",
 "syntax": "needUpdate(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Update is Needed」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varExp()\nvf1 <- Initialize(vf1, data = Orthodont)\nneedUpdate(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.varComb",
 "category": "nlmeパッケージ",
 "syntax": "needUpdate(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Update is Needed」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varExp()\nvf1 <- Initialize(vf1, data = Orthodont)\nneedUpdate(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "needUpdate(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if Update is Needed」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varExp()\nvf1 <- Initialize(vf1, data = Orthodont)\nneedUpdate(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "needUpdatemodelStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if a modelStruct Object Needs Updating」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   varStruct = varPower(form = ~age))\nneedUpdate(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "needUpdatemodelStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if a modelStruct Object Needs Updating」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   varStruct = varPower(form = ~age))\nneedUpdate(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "needUpdate.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "needUpdatemodelStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Check if a modelStruct Object Needs Updating」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   varStruct = varPower(form = ~age))\nneedUpdate(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlme-deprecated",
 "category": "nlmeパッケージ",
 "syntax": "## internal functions wrapped by groupedData() nfGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) nmGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) ## trivial \"identity\" correlation, never usefully implemented: corIdent(form = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Deprecated Functions in Package nlme」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "assertDeprecation <- function(expr)\n  tools::assertCondition(expr, verbose = TRUE,\n    if(getRversion() >= \"3.6.0\") \"deprecatedWarning\" else \"warning\")\n\nassertDeprecation(\n  nlme::nfGroupedData(height ~ age | Subject, as.data.frame(Oxboys))\n)\nassertDeprecation( csId <-  corIdent(~ 1 | Subject) )\nassertDeprecation( csI. <- Initialize(csId, data = Orthodont) )\nassertDeprecation( corMatrix(csI.) )  # actually errors",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nfGroupedData",
 "category": "nlmeパッケージ",
 "syntax": "## internal functions wrapped by groupedData() nfGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) nmGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) ## trivial \"identity\" correlation, never usefully implemented: corIdent(form = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Deprecated Functions in Package nlme」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "assertDeprecation <- function(expr)\n  tools::assertCondition(expr, verbose = TRUE,\n    if(getRversion() >= \"3.6.0\") \"deprecatedWarning\" else \"warning\")\n\nassertDeprecation(\n  nlme::nfGroupedData(height ~ age | Subject, as.data.frame(Oxboys))\n)\nassertDeprecation( csId <-  corIdent(~ 1 | Subject) )\nassertDeprecation( csI. <- Initialize(csId, data = Orthodont) )\nassertDeprecation( corMatrix(csI.) )  # actually errors",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nmGroupedData",
 "category": "nlmeパッケージ",
 "syntax": "## internal functions wrapped by groupedData() nfGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) nmGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) ## trivial \"identity\" correlation, never usefully implemented: corIdent(form = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Deprecated Functions in Package nlme」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "assertDeprecation <- function(expr)\n  tools::assertCondition(expr, verbose = TRUE,\n    if(getRversion() >= \"3.6.0\") \"deprecatedWarning\" else \"warning\")\n\nassertDeprecation(\n  nlme::nfGroupedData(height ~ age | Subject, as.data.frame(Oxboys))\n)\nassertDeprecation( csId <-  corIdent(~ 1 | Subject) )\nassertDeprecation( csI. <- Initialize(csId, data = Orthodont) )\nassertDeprecation( corMatrix(csI.) )  # actually errors",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corIdent",
 "category": "nlmeパッケージ",
 "syntax": "## internal functions wrapped by groupedData() nfGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) nmGroupedData(formula, data, order.groups, FUN, outer, inner, labels, units) ## trivial \"identity\" correlation, never usefully implemented: corIdent(form = NULL)",
 "description": "nlme パッケージの関数で、公式見出しは「Deprecated Functions in Package nlme」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "assertDeprecation <- function(expr)\n  tools::assertCondition(expr, verbose = TRUE,\n    if(getRversion() >= \"3.6.0\") \"deprecatedWarning\" else \"warning\")\n\nassertDeprecation(\n  nlme::nfGroupedData(height ~ age | Subject, as.data.frame(Oxboys))\n)\nassertDeprecation( csId <-  corIdent(~ 1 | Subject) )\nassertDeprecation( csI. <- Initialize(csId, data = Orthodont) )\nassertDeprecation( corMatrix(csI.) )  # actually errors",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlme",
 "category": "nlmeパッケージ",
 "syntax": "nlme(model, data, fixed, random, groups, start, correlation, weights, subset, method, na.action, naPattern, control, verbose) nlmeformula(model, data, fixed, random, groups, start, correlation, weights, subset, method, na.action, naPattern, control, verbose)",
 "description": "nlme パッケージの関数で、公式見出しは「Nonlinear Mixed-Effects Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlme(height ~ SSasymp(age, Asym, R0, lrc),\n            data = Loblolly,\n            fixed = Asym + R0 + lrc ~ 1,\n            random = Asym ~ 1,\n            start = c(Asym = 103, R0 = -8.5, lrc = -3.3))\nsummary(fm1)\nfm2 <- update(fm1, random = pdDiag(Asym + lrc ~ 1))\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlme.formula",
 "category": "nlmeパッケージ",
 "syntax": "nlme(model, data, fixed, random, groups, start, correlation, weights, subset, method, na.action, naPattern, control, verbose) nlmeformula(model, data, fixed, random, groups, start, correlation, weights, subset, method, na.action, naPattern, control, verbose)",
 "description": "nlme パッケージの関数で、公式見出しは「Nonlinear Mixed-Effects Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlme(height ~ SSasymp(age, Asym, R0, lrc),\n            data = Loblolly,\n            fixed = Asym + R0 + lrc ~ 1,\n            random = Asym ~ 1,\n            start = c(Asym = 103, R0 = -8.5, lrc = -3.3))\nsummary(fm1)\nfm2 <- update(fm1, random = pdDiag(Asym + lrc ~ 1))\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlme.nlsList",
 "category": "nlmeパッケージ",
 "syntax": "nlmenlsList(model, data, fixed, random, groups, start, correlation, weights, subset, method, na.action, naPattern, control, verbose)",
 "description": "nlme パッケージの関数で、公式見出しは「NLME fit from nlsList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(SSasymp, data = Loblolly)\nfm2 <- nlme(fm1, random = Asym ~ 1)\nsummary(fm1)\nsummary(fm2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlmeControl",
 "category": "nlmeパッケージ",
 "syntax": "nlmeControl(maxIter, pnlsMaxIter, msMaxIter, minScale, tolerance, niterEM, pnlsTol, msTol, returnObject, msVerbose, msWarnNoConv, gradHess, apVar, .relStep, minAbsParApVar = 0.05, opt = c(\"nlminb\", \"nlm\"), natural = TRUE, sigma = NULL, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Control Values for nlme Fit」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# decrease the maximum number of iterations and request tracing\nnlmeControl(msMaxIter = 20, msVerbose = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlmeObject",
 "category": "nlmeパッケージ",
 "syntax": "nlmeObject",
 "description": "nlme パッケージの関数で、公式見出しは「Fitted nlme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "nlmeObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "nlmeStruct(reStruct, corStruct, varStruct)",
 "description": "nlme パッケージの関数で、公式見出しは「Nonlinear Mixed-Effects Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "nlms1 <- nlmeStruct(reStruct(~age), corAR1(), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlsList",
 "category": "nlmeパッケージ",
 "syntax": "nlsList(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) nlsListformula(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) updatenlsList(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「List of nls Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(uptake ~ SSasympOff(conc, Asym, lrc, c0),\n   data = CO2, start = c(Asym = 30, lrc = -4.5, c0 = 52))\nsummary(fm1)\ncfm1 <- confint(fm1) # via profiling each % FIXME: only *one* message instead of one *each*\nmat.class <- class(matrix(1)) # (\"matrix\", \"array\") for R >= 4.0.0;  (\"matrix\" in older R)\ni.ok <- which(vapply(cfm1,\n                function(r) identical(class(r), mat.class), NA))\nstopifnot(length(i.ok) > 0, !anyNA(match(c(2:4, 6:9, 12), i.ok)))\n## where as (some of) the others gave errors during profile re-fitting :\nstr(cfm1[- i.ok])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlsList.formula",
 "category": "nlmeパッケージ",
 "syntax": "nlsList(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) nlsListformula(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) updatenlsList(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「List of nls Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(uptake ~ SSasympOff(conc, Asym, lrc, c0),\n   data = CO2, start = c(Asym = 30, lrc = -4.5, c0 = 52))\nsummary(fm1)\ncfm1 <- confint(fm1) # via profiling each % FIXME: only *one* message instead of one *each*\nmat.class <- class(matrix(1)) # (\"matrix\", \"array\") for R >= 4.0.0;  (\"matrix\" in older R)\ni.ok <- which(vapply(cfm1,\n                function(r) identical(class(r), mat.class), NA))\nstopifnot(length(i.ok) > 0, !anyNA(match(c(2:4, 6:9, 12), i.ok)))\n## where as (some of) the others gave errors during profile re-fitting :\nstr(cfm1[- i.ok])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.nlsList",
 "category": "nlmeパッケージ",
 "syntax": "nlsList(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) nlsListformula(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA) updatenlsList(object, model., ..., evaluate = TRUE)",
 "description": "nlme パッケージの関数で、公式見出しは「List of nls Objects with a Common Model」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(uptake ~ SSasympOff(conc, Asym, lrc, c0),\n   data = CO2, start = c(Asym = 30, lrc = -4.5, c0 = 52))\nsummary(fm1)\ncfm1 <- confint(fm1) # via profiling each % FIXME: only *one* message instead of one *each*\nmat.class <- class(matrix(1)) # (\"matrix\", \"array\") for R >= 4.0.0;  (\"matrix\" in older R)\ni.ok <- which(vapply(cfm1,\n                function(r) identical(class(r), mat.class), NA))\nstopifnot(length(i.ok) > 0, !anyNA(match(c(2:4, 6:9, 12), i.ok)))\n## where as (some of) the others gave errors during profile re-fitting :\nstr(cfm1[- i.ok])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nlsList.selfStart",
 "category": "nlmeパッケージ",
 "syntax": "nlsListselfStart(model, data, start, control, level, subset, na.action = na.fail, pool = TRUE, warn.nls = NA)",
 "description": "nlme パッケージの関数で、公式見出しは「nlsList Fit from a selfStart Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(SSasympOff, CO2)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs.compareFits",
 "category": "nlmeパッケージ",
 "syntax": "pairscompareFits(x, subset, key, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Pairs Plot of compareFits Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "example(compareFits) # cF12 <- compareFits(coef(lmList(Orthodont)), .. lme(*))\npairs(cF12)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs.lmList",
 "category": "nlmeパッケージ",
 "syntax": "pairslmList(x, form, label, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Pairs Plot of an lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\n\n# scatter plot of coefficients by gender, identifying unusual subjects\npairs(fm1, ~coef(.) | Sex, id = 0.1, adj = -0.5)\n\n# scatter plot of estimated random effects -- \"bivariate Gaussian (?)\"\npairs(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs.lme",
 "category": "nlmeパッケージ",
 "syntax": "pairslme(x, form, label, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Pairs Plot of an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n\n# scatter plot of coefficients by gender, identifying unusual subjects\npairs(fm1, ~coef(., augFrame = TRUE) | Sex, id = 0.1, adj = -0.5)    \n\n# scatter plot of estimated random effects :\npairs(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "pdBlocked(value, form, nam, data, pdClass)",
 "description": "nlme パッケージの関数で、公式見出しは「Positive-Definite Block Diagonal Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdBlocked(list(diag(1:2), diag(c(0.1, 0.2, 0.3))),\n                 nam = list(c(\"A\",\"B\"), c(\"a1\", \"a2\", \"a3\")))\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdClasses",
 "category": "nlmeパッケージ",
 "syntax": "pdClasses",
 "description": "nlme パッケージの関数で、公式見出しは「Positive-Definite Matrix Classes」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pdClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdCompSymm(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Positive-Definite Matrix with Compound Symmetry Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(diag(3) + 1, nam = c(\"A\",\"B\",\"C\"))\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdLogChol",
 "category": "nlmeパッケージ",
 "syntax": "pdConstruct(object, value, form, nam, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdMat Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm()\npdConstruct(pd1, diag(1:4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "pdConstructpdBlocked(object, value, form, nam, data, pdClass, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Construct pdBlocked Objects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdBlocked(list(c(\"A\",\"B\"), c(\"a1\", \"a2\", \"a3\")))\npdConstruct(pd1, list(diag(1:2), diag(c(0.1, 0.2, 0.3))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "pdDiag(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Diagonal Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdDiag(diag(1:3), nam = c(\"A\",\"B\",\"C\"))\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdLogChol",
 "category": "nlmeパッケージ",
 "syntax": "pdFactor(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Square-Root Factor of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(4 * diag(3) + 1)\npdFactor(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "pdFactorreStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Square-Root Factor from Components of an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(pdSymm(diag(3), ~age+Sex, data = Orthodont))\npdFactor(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "pdIdent(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「Multiple of the Identity Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdIdent(4 * diag(3), nam = c(\"A\",\"B\",\"C\"))\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdLogChol",
 "category": "nlmeパッケージ",
 "syntax": "pdLogChol(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「General Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "(pd1 <- pdLogChol(diag(1:3), nam = c(\"A\",\"B\",\"C\")))\n\n(pd4 <- pdLogChol(1:6))\n(pd4c <- chol(pd4)) # -> upper-tri matrix with off-diagonals  4 5 6\npd4c[upper.tri(pd4c)]\nlog(diag(pd4c)) # 1 2 3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMat",
 "category": "nlmeパッケージ",
 "syntax": "pdMat(value, form, nam, data, pdClass)",
 "description": "nlme パッケージの関数で、公式見出しは「Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdMat(diag(1:4), pdClass = \"pdDiag\")\npd1\nstr(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "pdMat(value, form, nam, data, pdClass)",
 "description": "nlme パッケージの関数で、公式見出しは「Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdMat(diag(1:4), pdClass = \"pdDiag\")\npd1\nstr(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrix(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:4))\npdMatrix(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "pdMatrixreStruct(object, factor)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Matrix or Square-Root Factor from Components of an\n  reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(pdSymm(diag(3), ~age+Sex, data = Orthodont))\npdMatrix(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "pdNatural(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「General Positive-Definite Matrix in Natural Parametrization」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pdNatural(diag(1:3))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "pdSymm(value, form, nam, data)",
 "description": "nlme パッケージの関数で、公式見出しは「General Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdSymm(diag(1:3), nam = c(\"A\",\"B\",\"C\"))\npd1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "phenoModel",
 "category": "nlmeパッケージ",
 "syntax": "phenoModel(Subject, time, dose, lCl, lV)",
 "description": "nlme パッケージの関数で、公式見出しは「Model function for the Phenobarb data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "phenoModel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.ACF",
 "category": "nlmeパッケージ",
 "syntax": "plotACF(x, alpha, xlab, ylab, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an ACF Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary)\nplot(ACF(fm1, maxLag = 10), alpha = 0.01)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.Variogram",
 "category": "nlmeパッケージ",
 "syntax": "plotVariogram(x, smooth, showModel, sigma, span, xlab, ylab, type, ylim, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot a Variogram Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary)\nplot(Variogram(fm1, form = ~ Time | Mare, maxDist = 0.7))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.augPred",
 "category": "nlmeパッケージ",
 "syntax": "plotaugPred(x, key, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an augPred Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(Orthodont)\nplot(augPred(fm1, level = 0:1, length.out = 2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.compareFits",
 "category": "nlmeパッケージ",
 "syntax": "plotcompareFits(x, subset, key, mark, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot a compareFits Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "example(compareFits) # cF12 <- compareFits(coef(lmList(Orthodont)), .. lme(*))\nplot(cF12)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.gls",
 "category": "nlmeパッケージ",
 "syntax": "plotgls(x, form, abline, id, idLabels, idResType, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot a gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\n# standardized residuals versus fitted values by Mare\nplot(fm1, resid(., type = \"p\") ~ fitted(.) | Mare, abline = 0)\n# box-plots of residuals by Mare\nplot(fm1, Mare ~ resid(.))\n# observed versus fitted values by Mare\nplot(fm1, follicles ~ fitted(.) | Mare, abline = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.intervals.lmList",
 "category": "nlmeパッケージ",
 "syntax": "plotintervals.lmList(x, xlab = \"\", ylab = attr(x, \"groupsName\"), strip = function(...) strip.default(..., style = 1), ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot lmList Confidence Intervals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nplot(intervals(fm1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.lmList",
 "category": "nlmeパッケージ",
 "syntax": "plotlmList(x, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\n# standardized residuals versus fitted values by gender\nplot(fm1, resid(., type = \"pool\") ~ fitted(.) | Sex, abline = 0, id = 0.05)\n# box-plots of residuals by Subject\nplot(fm1, Subject ~ resid(.))\n# observed versus fitted values by Subject\nplot(fm1, distance ~ fitted(.) | Subject, abline = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.lme",
 "category": "nlmeパッケージ",
 "syntax": "plotlme(x, form, abline, id, idLabels, idResType, grid, ...) plotnls(x, form, abline, id, idLabels, idResType, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an lme or nls object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n# standardized residuals versus fitted values by gender\nplot(fm1, resid(., type = \"p\") ~ fitted(.) | Sex, abline = 0)\n# box-plots of residuals by Subject\nplot(fm1, Subject ~ resid(.))\n# observed versus fitted values by Subject\nplot(fm1, distance ~ fitted(.) | Subject, abline = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.nls",
 "category": "nlmeパッケージ",
 "syntax": "plotlme(x, form, abline, id, idLabels, idResType, grid, ...) plotnls(x, form, abline, id, idLabels, idResType, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an lme or nls object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n# standardized residuals versus fitted values by gender\nplot(fm1, resid(., type = \"p\") ~ fitted(.) | Sex, abline = 0)\n# box-plots of residuals by Subject\nplot(fm1, Subject ~ resid(.))\n# observed versus fitted values by Subject\nplot(fm1, distance ~ fitted(.) | Subject, abline = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.nffGroupedData",
 "category": "nlmeパッケージ",
 "syntax": "plotnffGroupedData(x, outer, inner, innerGroups, xlab, ylab, strip, panel, key, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an nffGroupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "plot(Machines)\nplot(Machines, inner = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.nfnGroupedData",
 "category": "nlmeパッケージ",
 "syntax": "plotnfnGroupedData(x, outer, inner, innerGroups, xlab, ylab, strip, aspect, panel, key, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an nfnGroupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# different panels per Subject\nplot(Orthodont)\n# different panels per gender\nplot(Orthodont, outer = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.nmGroupedData",
 "category": "nlmeパッケージ",
 "syntax": "plotnmGroupedData(x, collapseLevel, displayLevel, outer, inner, preserve, FUN, subset, key, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot an nmGroupedData Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# no collapsing, panels by Dog\nplot(Pixel, display = \"Dog\", inner = ~Side)\n# collapsing by Dog, preserving day\nplot(Pixel, collapse = \"Dog\", preserve = ~day)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.ranef.lmList",
 "category": "nlmeパッケージ",
 "syntax": "plotranef.lmList(x, form, grid, control, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot a ranef.lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nplot(ranef(fm1))\nfm1RE <- ranef(fm1, aug = TRUE)\nplot(fm1RE, form = ~ Sex)\nplot(fm1RE, form = age ~ Sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.ranef.lme",
 "category": "nlmeパッケージ",
 "syntax": "plotranef.lme(x, form = NULL, omitFixed = TRUE, level = Q, grid = TRUE, control, xlab, ylab, strip, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Plot a ranef.lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nplot(ranef(fm1))\nfm1RE <- ranef(fm1, aug = TRUE)\nplot(fm1RE, form = ~ Sex)\nplot(fm1RE, form = age ~ Sex) # \"connected\" boxplots",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pooledSD",
 "category": "nlmeパッケージ",
 "syntax": "pooledSD(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Pooled Standard Deviation」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(Orthodont)\npooledSD(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.gls",
 "category": "nlmeパッケージ",
 "syntax": "predictgls(object, newdata, na.action, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Predictions from a gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nnewOvary <- data.frame(Time = c(-0.75, -0.5, 0, 0.5, 0.75))\npredict(fm1, newOvary)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.gnls",
 "category": "nlmeパッケージ",
 "syntax": "predictgnls(object, newdata, na.action, naPattern, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Predictions from a gnls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gnls(weight ~ SSlogis(Time, Asym, xmid, scal), Soybean,\n            weights = varPower())\nnewSoybean <- data.frame(Time = c(10,30,50,80,100))\npredict(fm1, newSoybean)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.lmList",
 "category": "nlmeパッケージ",
 "syntax": "predictlmList(object, newdata, subset, pool, asList, se.fit, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Predictions from an lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\npredict(fm1, se.fit = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.lme",
 "category": "nlmeパッケージ",
 "syntax": "predictlme(object, newdata, level = Q, asList = FALSE, na.action = na.fail, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Predictions from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nnewOrth <- data.frame(Sex = c(\"Male\",\"Male\",\"Female\",\"Female\",\"Male\",\"Male\"),\n                      age = c(15, 20, 10, 12, 2, 4),\n                      Subject = c(\"M01\",\"M01\",\"F30\",\"F30\",\"M04\",\"M04\"))\n## The 'Orthodont' data has *no* 'F30', so predict  NA  at level 1 :\npredict(fm1, newOrth, level = 0:1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.nlme",
 "category": "nlmeパッケージ",
 "syntax": "predictnlme(object, newdata, level = Q, asList = FALSE, na.action = na.fail, naPattern = NULL, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Predictions from an nlme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "head(Loblolly) # groupedData  w/  'Seed' is grouping variable :\n## Grouped Data: height ~ age | Seed\n##    height age Seed\n## 1    4.51   3  301\n## 15  10.89   5  301\n## ..  .....   .  ...\n\nfm1 <- nlme(height ~ SSasymp(age, Asym, R0, lrc),  data = Loblolly,\n            fixed = Asym + R0 + lrc ~ 1,\n            random = Asym ~ 1, ## <---grouping--->  Asym ~ 1 | Seed\n            start = c(Asym = 103, R0 = -8.5, lrc = -3.3))\nfm1\n\nage. <- seq(from = 2, to = 30, by = 2)\nnewLL.301 <- data.frame(age = age., Seed = 301)\nnewLL.329 <- data.frame(age = age., Seed = 329)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "printsummary.pdMat(x, sigma, rdig, Level, resid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Print a summary.pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(2) + 1, form = ~age + age^2,\n         data = Orthodont)\nprint(summary(pd1), sigma = 1.2, resid = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "printvarFunc(x, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Print a varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nprint(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.varComb",
 "category": "nlmeパッケージ",
 "syntax": "printvarFunc(x, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Print a varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nprint(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqnorm.gls",
 "category": "nlmeパッケージ",
 "syntax": "qqnormgls(y, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Normal Plot of Residuals from a gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nqqnorm(fm1, abline = c(0,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqnorm.lm",
 "category": "nlmeパッケージ",
 "syntax": "qqnormlme(y, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Normal Plot of Residuals or Random Effects from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n## normal plot of standardized residuals by gender\nqqnorm(fm1, ~ resid(., type = \"p\") | Sex, abline = c(0, 1))\n## normal plots of random effects\nqqnorm(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqnorm.lme",
 "category": "nlmeパッケージ",
 "syntax": "qqnormlme(y, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Normal Plot of Residuals or Random Effects from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n## normal plot of standardized residuals by gender\nqqnorm(fm1, ~ resid(., type = \"p\") | Sex, abline = c(0, 1))\n## normal plots of random effects\nqqnorm(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqnorm.lmList",
 "category": "nlmeパッケージ",
 "syntax": "qqnormlme(y, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Normal Plot of Residuals or Random Effects from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n## normal plot of standardized residuals by gender\nqqnorm(fm1, ~ resid(., type = \"p\") | Sex, abline = c(0, 1))\n## normal plots of random effects\nqqnorm(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqnorm.nls",
 "category": "nlmeパッケージ",
 "syntax": "qqnormlme(y, form, abline, id, idLabels, grid, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Normal Plot of Residuals or Random Effects from an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n## normal plot of standardized residuals by gender\nqqnorm(fm1, ~ resid(., type = \"p\") | Sex, abline = c(0, 1))\n## normal plots of random effects\nqqnorm(fm1, ~ranef(.))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quinModel",
 "category": "nlmeパッケージ",
 "syntax": "quinModel(Subject, time, conc, dose, interval, lV, lKa, lCl)",
 "description": "nlme パッケージの関数で、公式見出しは「Model function for the Quinidine data」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "quinModel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "random.effects",
 "category": "nlmeパッケージ",
 "syntax": "random.effects(object, ...) ranef(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ranef",
 "category": "nlmeパッケージ",
 "syntax": "random.effects(object, ...) ranef(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.ranef",
 "category": "nlmeパッケージ",
 "syntax": "random.effects(object, ...) ranef(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "random.effects.lmList",
 "category": "nlmeパッケージ",
 "syntax": "raneflmList(object, augFrame, data, which, FUN, standard, omitGroupingFactor, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nranef(fm1)\nrandom.effects(fm1)              # same as above",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ranef.lmList",
 "category": "nlmeパッケージ",
 "syntax": "raneflmList(object, augFrame, data, which, FUN, standard, omitGroupingFactor, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nranef(fm1)\nrandom.effects(fm1)              # same as above",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ranef.lme",
 "category": "nlmeパッケージ",
 "syntax": "raneflme(object, augFrame, level, data, which, FUN, standard, omitGroupingFactor, subset, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nranef(fm1)\nrandom.effects(fm1)             # same as above\nrandom.effects(fm1, augFrame = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "random.effects.lme",
 "category": "nlmeパッケージ",
 "syntax": "raneflme(object, augFrame, level, data, which, FUN, standard, omitGroupingFactor, subset, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nranef(fm1)\nrandom.effects(fm1)             # same as above\nrandom.effects(fm1, augFrame = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.ranef.lme",
 "category": "nlmeパッケージ",
 "syntax": "raneflme(object, augFrame, level, data, which, FUN, standard, omitGroupingFactor, subset, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Random Effects」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\nranef(fm1)\nrandom.effects(fm1)             # same as above\nrandom.effects(fm1, augFrame = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "reStruct",
 "category": "nlmeパッケージ",
 "syntax": "reStruct(object, pdClass, REML, data) printreStruct(x, sigma, reEstimates, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Random Effects Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nrs1 # 2 entries \"Uninitialized\"\nstr(rs1) # a bit more",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "reStruct(object, pdClass, REML, data) printreStruct(x, sigma, reEstimates, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Random Effects Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nrs1 # 2 entries \"Uninitialized\"\nstr(rs1) # a bit more",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "reStruct(object, pdClass, REML, data) printreStruct(x, sigma, reEstimates, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Random Effects Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(Dog = ~day, Side = ~1), data = Pixel)\nrs1 # 2 entries \"Uninitialized\"\nstr(rs1) # a bit more",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc",
 "category": "nlmeパッケージ",
 "syntax": "recalc(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate Condensed Linear Model Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see the method function documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corAR1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corARMA",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corCAR1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corCompSymm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corHF",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corHF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corNatural",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corSpatial",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corSpatial",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "recalccorStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.corSymm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "recalcmodelStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.modelStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "recalcreStruct(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.reStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "recalcvarFunc(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.varFunc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recalc.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "recalcvarFunc(object, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Recalculate for varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "recalc.varIdent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.gls",
 "category": "nlmeパッケージ",
 "syntax": "residualsgls(object, type, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gls Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nresiduals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.gnls",
 "category": "nlmeパッケージ",
 "syntax": "residualsgls(object, type, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract gls Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nresiduals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "residualsglsStruct(object, glsFit, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate glsStruct Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "residuals.glsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.gnlsStruct",
 "category": "nlmeパッケージ",
 "syntax": "residualsgnlsStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate gnlsStruct Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "residuals.gnlsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.lmList",
 "category": "nlmeパッケージ",
 "syntax": "residualslmList(object, type, subset, asList, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lmList Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nresiduals(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.lme",
 "category": "nlmeパッケージ",
 "syntax": "residualslme(object, level = Q, type = c(\"response\", \"pearson\", \"normalized\"), asList = FALSE, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract lme Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age + Sex, data = Orthodont, random = ~ 1)\nhead(residuals(fm1, level = 0:1))\nsummary(residuals(fm1) /\n        residuals(fm1, type = \"p\")) # constant scaling factor 1.432",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "residualslmeStruct(object, level, conLin, lmeFit, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate lmeStruct Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "residuals.lmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.nlmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "residualsnlmeStruct(object, level, conLin, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate nlmeStruct Residuals」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "residuals.nlmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "simulate.lme",
 "category": "nlmeパッケージ",
 "syntax": "simulatelme(object, nsim = 1, seed = , m2, method = c(\"REML\", \"ML\"), niterEM = c(40, 200), useGen, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Simulate Results from lme Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "orthSim <-\n   simulate.lme(list(fixed = distance ~ age, data = Orthodont,\n                     random = ~ 1 | Subject), nsim = 200,\n                m2 = list(random = ~ age | Subject))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.simulate.lme",
 "category": "nlmeパッケージ",
 "syntax": "simulatelme(object, nsim = 1, seed = , m2, method = c(\"REML\", \"ML\"), niterEM = c(40, 200), useGen, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Simulate Results from lme Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "orthSim <-\n   simulate.lme(list(fixed = distance ~ age, data = Orthodont,\n                     random = ~ 1 | Subject), nsim = 200,\n                m2 = list(random = ~ age | Subject))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.simulate.lme",
 "category": "nlmeパッケージ",
 "syntax": "simulatelme(object, nsim = 1, seed = , m2, method = c(\"REML\", \"ML\"), niterEM = c(40, 200), useGen, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Simulate Results from lme Models」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "orthSim <-\n   simulate.lme(list(fixed = distance ~ age, data = Orthodont,\n                     random = ~ 1 | Subject), nsim = 200,\n                m2 = list(random = ~ age | Subject))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdLogChol",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "solvepdMat(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Calculate Inverse of a Positive-Definite Matrix」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "pd1 <- pdCompSymm(3 * diag(3) + 1)\nsolve(pd1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "solvereStruct(a, b, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Apply Solve to an reStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rs1 <- reStruct(list(A = pdSymm(diag(1:3), form = ~Score),\n  B = pdDiag(2 * diag(4), form = ~Educ)))\nsolve(rs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "splitFormula",
 "category": "nlmeパッケージ",
 "syntax": "splitFormula(form, sep)",
 "description": "nlme パッケージの関数で、公式見出しは「Split a Formula」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "splitFormula(~ g1/g2/g3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corAR1",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corARMA",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corCAR1",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corExp",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corGaus",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corLin",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corNatural",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corRatio",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corSpher",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.corSymm",
 "category": "nlmeパッケージ",
 "syntax": "summarycorStruct(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a corStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "cs1 <- corAR1(0.2)\nsummary(cs1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.gls",
 "category": "nlmeパッケージ",
 "syntax": "summarygls(object, verbose, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a Generalized Least Squares gls Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- gls(follicles ~ sin(2*pi*Time) + cos(2*pi*Time), Ovary,\n           correlation = corAR1(form = ~ 1 | Mare))\nsummary(fm1)\ncoef(summary(fm1)) # \"the matrix\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.lmList",
 "category": "nlmeパッケージ",
 "syntax": "summarylmList(object, pool, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize an lmList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lmList(distance ~ age | Subject, Orthodont)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.lme",
 "category": "nlmeパッケージ",
 "syntax": "summarylme(object, adjustSigma, verbose, ...) printsummary.lme(x, verbose = FALSE, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n(s1 <- summary(fm1))\ncoef(s1) # the (coef | Std.E | t | P-v ) matrix\nstopifnot(is.matrix(coef(s1)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.lme",
 "category": "nlmeパッケージ",
 "syntax": "summarylme(object, adjustSigma, verbose, ...) printsummary.lme(x, verbose = FALSE, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize an lme Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- lme(distance ~ age, Orthodont, random = ~ age | Subject)\n(s1 <- summary(fm1))\ncoef(s1) # the (coef | Std.E | t | P-v ) matrix\nstopifnot(is.matrix(coef(s1)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "summarymodelStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   corStruct = corAR1(0.3))\nsummary(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "summarymodelStruct(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "lms1 <- lmeStruct(reStruct = reStruct(pdDiag(diag(2), ~age)),\n   corStruct = corAR1(0.3))\nsummary(lms1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.nlsList",
 "category": "nlmeパッケージ",
 "syntax": "summarynlsList(object, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize an nlsList Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fm1 <- nlsList(SSasymp, Loblolly)\nsummary(fm1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdMat",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdBlocked",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdCompSymm",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdDiag",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdIdent",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdNatural",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdSymm",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdLogChol",
 "category": "nlmeパッケージ",
 "syntax": "summarypdMat(object, structName, noCorrelation, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize a pdMat Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "summary(pdSymm(diag(4)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varComb",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varExp",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varFixed",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varIdent",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.varPower",
 "category": "nlmeパッケージ",
 "syntax": "summaryvarFunc(object, structName, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Summarize \"varFunc\" Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.3, form = ~age)\nvf1 <- Initialize(vf1, Orthodont)\nsummary(vf1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.modelStruct",
 "category": "nlmeパッケージ",
 "syntax": "updatemodelStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.modelStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.corStruct",
 "category": "nlmeパッケージ",
 "syntax": "updatemodelStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.corStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.reStruct",
 "category": "nlmeパッケージ",
 "syntax": "updatemodelStruct(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update a modelStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.reStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varExp",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varExp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varFunc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varComb",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varComb",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varConstPower",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varConstProp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varExpon",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varExpon",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.varPower",
 "category": "nlmeパッケージ",
 "syntax": "updatevarFunc(object, data, ...)",
 "description": "nlme パッケージの関数で、公式見出しは「Update varFunc Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "update.varPower",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varClasses",
 "category": "nlmeパッケージ",
 "syntax": "varClasses",
 "description": "nlme パッケージの関数で、公式見出しは「Variance Function Classes」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "varClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varComb",
 "category": "nlmeパッケージ",
 "syntax": "varComb(...)",
 "description": "nlme パッケージの関数で、公式見出しは「Combination of Variance Functions」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varComb(varIdent(form = ~1|Sex), varPower())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varConstPower",
 "category": "nlmeパッケージ",
 "syntax": "varConstPower(const, power, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Constant Plus Power Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varConstPower(1.2, 0.2, form = ~age|Sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varConstProp",
 "category": "nlmeパッケージ",
 "syntax": "varConstProp(const, prop, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Constant Plus Proportion Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# Generate some synthetic data using the two-component error model and use\n# different variance functions, also with fixed sigma in order to avoid\n# overparameterisation in the case of a constant term in the variance function\ntimes <- c(0, 1, 3, 7, 14, 28, 56, 120)\npred <- 100 * exp(- 0.03 * times)\nsd_pred <- sqrt(3^2 + 0.07^2 * pred^2)\nn_replicates <- 2\n\nset.seed(123456)\nsyn_data <- data.frame(\n  time = rep(times, each = n_replicates),\n  value = rnorm(length(times) * n_replicates,\n    rep(pred, each = n_replicates),\n    rep(sd_pred, each = n_replicates)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varExp",
 "category": "nlmeパッケージ",
 "syntax": "varExp(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Exponential Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varExp(0.2, form = ~age|Sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varFixed",
 "category": "nlmeパッケージ",
 "syntax": "varFixed(value)",
 "description": "nlme パッケージの関数で、公式見出しは「Fixed Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varFixed(~age)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varFunc",
 "category": "nlmeパッケージ",
 "syntax": "varFunc(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Variance Function Structure」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varFunc(~age)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varIdent",
 "category": "nlmeパッケージ",
 "syntax": "varIdent(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Constant Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varIdent(c(Female = 0.5), form = ~ 1 | Sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varPower",
 "category": "nlmeパッケージ",
 "syntax": "varPower(value, form, fixed)",
 "description": "nlme パッケージの関数で、公式見出しは「Power Variance Function」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(0.2, form = ~age|Sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varWeights",
 "category": "nlmeパッケージ",
 "syntax": "varWeights(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Variance Function Weights」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form=~age)\nvf1 <- Initialize(vf1, Orthodont)\ncoef(vf1) <- 0.3\nvarWeights(vf1)[1:10]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varWeights.varComb",
 "category": "nlmeパッケージ",
 "syntax": "varWeights(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Variance Function Weights」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form=~age)\nvf1 <- Initialize(vf1, Orthodont)\ncoef(vf1) <- 0.3\nvarWeights(vf1)[1:10]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varWeights.varFunc",
 "category": "nlmeパッケージ",
 "syntax": "varWeights(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Extract Variance Function Weights」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "vf1 <- varPower(form=~age)\nvf1 <- Initialize(vf1, Orthodont)\ncoef(vf1) <- 0.3\nvarWeights(vf1)[1:10]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varWeights.glsStruct",
 "category": "nlmeパッケージ",
 "syntax": "varWeightsglsStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Variance Weights for glsStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "varWeights.glsStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "varWeights.lmeStruct",
 "category": "nlmeパッケージ",
 "syntax": "varWeightslmeStruct(object)",
 "description": "nlme パッケージの関数で、公式見出しは「Variance Weights for lmeStruct Object」です。【未対応の理由】適合済みモデル／グループ化データのオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "varWeights.lmeStruct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Surv",
 "category": "survivalパッケージ",
 "syntax": "Surv(time, time2, event, type=c('right', 'left', 'interval', 'counting', 'interval2', 'mstate'), origin=0) is.Surv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Create a Survival Object」です。【未対応の理由】生存時間オブジェクト（クラス付き行列）を生成するため、値モデルで表せないため",
 "example": "with(aml, Surv(time, status))\nsurvfit(Surv(time, status) ~ ph.ecog, data=lung)\nSurv(heart$start, heart$stop, heart$event)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.Surv",
 "category": "survivalパッケージ",
 "syntax": "Surv(time, time2, event, type=c('right', 'left', 'interval', 'counting', 'interval2', 'mstate'), origin=0) is.Surv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Create a Survival Object」です。【未対応の理由】生存時間オブジェクト（クラス付き行列）を前提とするため、値モデルで表せないため",
 "example": "with(aml, Surv(time, status))\nsurvfit(Surv(time, status) ~ ph.ecog, data=lung)\nSurv(heart$start, heart$stop, heart$event)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.Surv",
 "category": "survivalパッケージ",
 "syntax": "Surv(time, time2, event, type=c('right', 'left', 'interval', 'counting', 'interval2', 'mstate'), origin=0) is.Surv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Create a Survival Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "with(aml, Surv(time, status))\nsurvfit(Surv(time, status) ~ ph.ecog, data=lung)\nSurv(heart$start, heart$stop, heart$event)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Surv2",
 "category": "survivalパッケージ",
 "syntax": "Surv2(time, event, repeated=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Create a survival object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "Surv2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Surv2data",
 "category": "survivalパッケージ",
 "syntax": "Surv2data(formula, data, subset, id)",
 "description": "survival パッケージの関数で、公式見出しは「Convert data from timecourse to (time1,time2) style」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "Surv2data",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "Math.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "Ops.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Summary.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "Summary.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anyDuplicated.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "anyDuplicated.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.character.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.data.frame.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.data.frame.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.integer.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.integer.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.matrix.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.matrix.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.numeric.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.numeric.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "c.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "c.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "duplicated.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "duplicated.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "format.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "format.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "head.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "head.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.na.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "is.na.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "length.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "length.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mean.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "mean.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "median.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "median.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "names.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "names.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "names<-.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "names<-.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quantile.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "quantile.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "plot.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rep.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rep.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rep.int.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rep.int.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rep_len.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rep_len.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rev.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rev.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "t.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "t.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tail.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "tail.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unique.Surv",
 "category": "survivalパッケージ",
 "syntax": "anyDuplicatedSurv(x, ...) as.characterSurv(x, ...) as.data.frameSurv(x, ...) as.integerSurv(x, ...) as.matrixSurv(x, ...) as.numericSurv(x, ...) cSurv(...) duplicatedSurv(x, ...) formatSurv(x, ...) headSurv(x, ...) is.naSurv(x) lengthSurv(x) meanSurv(x, ...) medianSurv(x, na.rm=FALSE, ...) namesSurv(x) namesSurv(x) <- value quantileSurv(x, probs, na.rm=FALSE, ...) plotSurv(x, ...) repSurv(x, ...) rep.intSurv(x, ...) rep_lenSurv(x, ...) revSurv(x) tSurv(x) tailSurv(x, ...) uniqueSurv(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Methods for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "unique.Surv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "aareg",
 "category": "survivalパッケージ",
 "syntax": "aareg(formula, data, weights, subset, na.action, qrtol=1e-07, nmin, dfbeta=FALSE, taper=1, test = c('aalen', 'variance', 'nrisk'), cluster, model=FALSE, x=FALSE, y=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Aalen's additive regression model for censored data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit a model to the lung cancer data set\nlfit <- aareg(Surv(time, status) ~ age + sex + ph.ecog, data=lung,\n                     nmin=1)\n\nlfit\nCall:\naareg(formula = Surv(time, status) ~ age + sex + ph.ecog, data = lung, nmin = 1\n        )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "aeqSurv",
 "category": "survivalパッケージ",
 "syntax": "aeqSurv(x, tolerance = sqrt(.Machine$double.eps))",
 "description": "survival パッケージの関数で、公式見出しは「Adjudicate near ties in a Surv object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "aeqSurv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "aggregate.survfit",
 "category": "survivalパッケージ",
 "syntax": "aggregatesurvfit(x, by = NULL, FUN = mean, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Average survival curves」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cfit <- coxph(Surv(futime, death) ~ sex + age*hgb, data=mgus2)\n# marginal effect of sex, after adjusting for the others\ndummy <- rbind(mgus2, mgus2)\ndummy$sex <- rep(c(\"F\", \"M\"), each=nrow(mgus2)) # population data set\ndummy <- na.omit(dummy)   # don't count missing hgb in our \"population\ncsurv <- survfit(cfit, newdata=dummy)\ndim(csurv)  # 2 * 1384 survival curves\ncsurv2 <- aggregate(csurv, dummy$sex)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "agreg.fit",
 "category": "survivalパッケージ",
 "syntax": "agreg.fit(x, y, strata, offset, init, control, weights, method, rownames, resid=TRUE, nocenter=NULL) coxph.fit(x, y, strata, offset, init, control, weights, method, rownames, resid=TRUE, nocenter=NULL)",
 "description": "survival パッケージの関数で、公式見出しは「Cox model fitting functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "agreg.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.fit",
 "category": "survivalパッケージ",
 "syntax": "agreg.fit(x, y, strata, offset, init, control, weights, method, rownames, resid=TRUE, nocenter=NULL) coxph.fit(x, y, strata, offset, init, control, weights, method, rownames, resid=TRUE, nocenter=NULL)",
 "description": "survival パッケージの関数で、公式見出しは「Cox model fitting functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "leukemia",
 "category": "survivalパッケージ",
 "syntax": "aml leukemia data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Acute Myelogenous Leukemia survival data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "leukemia",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.coxph",
 "category": "survivalパッケージ",
 "syntax": "anovacoxph(object, ..., test = 'Chisq')",
 "description": "survival パッケージの関数で、公式見出しは「Analysis of Deviance for a Cox model.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(futime, fustat) ~ resid.ds *rx + ecog.ps, data = ovarian) \nanova(fit)\nfit2 <- coxph(Surv(futime, fustat) ~ resid.ds +rx + ecog.ps, data=ovarian)\nanova(fit2,fit)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.coxphlist",
 "category": "survivalパッケージ",
 "syntax": "anovacoxph(object, ..., test = 'Chisq')",
 "description": "survival パッケージの関数で、公式見出しは「Analysis of Deviance for a Cox model.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(futime, fustat) ~ resid.ds *rx + ecog.ps, data = ovarian) \nanova(fit)\nfit2 <- coxph(Surv(futime, fustat) ~ resid.ds +rx + ecog.ps, data=ovarian)\nanova(fit2,fit)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "attrassign.default",
 "category": "survivalパッケージ",
 "syntax": "attrassign(object, ...) attrassigndefault(object, tt,...) attrassignlm(object,...)",
 "description": "survival パッケージの関数で、公式見出しは「Create new-style \"assign\" attribute」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "formula <- Surv(time,status)~factor(ph.ecog)\ntt <- terms(formula)\nmf <- model.frame(tt,data=lung)\nmm <- model.matrix(tt,mf)\n## a few rows of data\nmm[1:3,]\n## old-style assign attribute\nattr(mm,\"assign\")\n## alternate style assign attribute\nattrassign(mm,tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "attrassign",
 "category": "survivalパッケージ",
 "syntax": "attrassign(object, ...) attrassigndefault(object, tt,...) attrassignlm(object,...)",
 "description": "survival パッケージの関数で、公式見出しは「Create new-style \"assign\" attribute」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "formula <- Surv(time,status)~factor(ph.ecog)\ntt <- terms(formula)\nmf <- model.frame(tt,data=lung)\nmm <- model.matrix(tt,mf)\n## a few rows of data\nmm[1:3,]\n## old-style assign attribute\nattr(mm,\"assign\")\n## alternate style assign attribute\nattrassign(mm,tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "attrassign.lm",
 "category": "survivalパッケージ",
 "syntax": "attrassign(object, ...) attrassigndefault(object, tt,...) attrassignlm(object,...)",
 "description": "survival パッケージの関数で、公式見出しは「Create new-style \"assign\" attribute」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "formula <- Surv(time,status)~factor(ph.ecog)\ntt <- terms(formula)\nmf <- model.frame(tt,data=lung)\nmm <- model.matrix(tt,mf)\n## a few rows of data\nmm[1:3,]\n## old-style assign attribute\nattr(mm,\"assign\")\n## alternate style assign attribute\nattrassign(mm,tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "basehaz",
 "category": "survivalパッケージ",
 "syntax": "basehaz(fit, newdata, centered=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Alias for the survfit function」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "basehaz",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bladder",
 "category": "survivalパッケージ",
 "syntax": "bladder1 bladder bladder2 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Bladder Cancer Recurrences」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "bladder",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bladder1",
 "category": "survivalパッケージ",
 "syntax": "bladder1 bladder bladder2 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Bladder Cancer Recurrences」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "bladder1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bladder2",
 "category": "survivalパッケージ",
 "syntax": "bladder1 bladder bladder2 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Bladder Cancer Recurrences」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "bladder2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "blogit",
 "category": "survivalパッケージ",
 "syntax": "blogit(edge = 0.05) bprobit(edge= 0.05) bcloglog(edge=.05) blog(edge=.05)",
 "description": "survival パッケージの関数で、公式見出しは「Bounded link functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "py <- pseudo(survfit(Surv(time, status) ~1, lung), time=730) #2 year survival\nrange(py)\npfit <- glm(py ~ ph.ecog, data=lung, family=gaussian(link=blogit()))\n# For each +1 change in performance score, the odds of 2 year survival\n#  are multiplied by 1/2  = exp of the coefficient.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bcloglog",
 "category": "survivalパッケージ",
 "syntax": "blogit(edge = 0.05) bprobit(edge= 0.05) bcloglog(edge=.05) blog(edge=.05)",
 "description": "survival パッケージの関数で、公式見出しは「Bounded link functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "py <- pseudo(survfit(Surv(time, status) ~1, lung), time=730) #2 year survival\nrange(py)\npfit <- glm(py ~ ph.ecog, data=lung, family=gaussian(link=blogit()))\n# For each +1 change in performance score, the odds of 2 year survival\n#  are multiplied by 1/2  = exp of the coefficient.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bprobit",
 "category": "survivalパッケージ",
 "syntax": "blogit(edge = 0.05) bprobit(edge= 0.05) bcloglog(edge=.05) blog(edge=.05)",
 "description": "survival パッケージの関数で、公式見出しは「Bounded link functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "py <- pseudo(survfit(Surv(time, status) ~1, lung), time=730) #2 year survival\nrange(py)\npfit <- glm(py ~ ph.ecog, data=lung, family=gaussian(link=blogit()))\n# For each +1 change in performance score, the odds of 2 year survival\n#  are multiplied by 1/2  = exp of the coefficient.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "blog",
 "category": "survivalパッケージ",
 "syntax": "blogit(edge = 0.05) bprobit(edge= 0.05) bcloglog(edge=.05) blog(edge=.05)",
 "description": "survival パッケージの関数で、公式見出しは「Bounded link functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "py <- pseudo(survfit(Surv(time, status) ~1, lung), time=730) #2 year survival\nrange(py)\npfit <- glm(py ~ ph.ecog, data=lung, family=gaussian(link=blogit()))\n# For each +1 change in performance score, the odds of 2 year survival\n#  are multiplied by 1/2  = exp of the coefficient.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "brier",
 "category": "survivalパッケージ",
 "syntax": "brier(fit, times, newdata, ties = TRUE, detail = FALSE, timefix = TRUE, efron = FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute the Brier score for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cfit <- coxph(Surv(rtime, recur) ~ age + meno + size + pmin(nodes,11), \n              data= rotterdam)\nround(cfit$concordance[\"concordance\"], 3)  # some predictive power\nbrier(cfit, times=c(4,6)*365.25)   # values at 4 and 6 years",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cch",
 "category": "survivalパッケージ",
 "syntax": "cch(formula, data, subcoh, id, stratum=NULL, cohort.size, method =c(\"Prentice\",\"SelfPrentice\",\"LinYing\",\"I.Borgan\",\"II.Borgan\"), robust=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Fits proportional hazards regression model to case-cohort data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "## The complete Wilms Tumor Data \n## (Breslow and Chatterjee, Applied Statistics, 1999)\n## subcohort selected by simple random sampling.\n##\n\nsubcoh <- nwtco$in.subcohort\nselccoh <- with(nwtco, rel==1|subcoh==1)\nccoh.data <- nwtco[selccoh,]\nccoh.data$subcohort <- subcoh[selccoh]\n## central-lab histology \nccoh.data$histol <- factor(ccoh.data$histol,labels=c(\"FH\",\"UH\"))\n## tumour stage\nccoh.data$stage <- factor(ccoh.data$stage,labels=c(\"I\",\"II\",\"III\",\"IV\"))\nccoh.data$age <- ccoh.data$age/12 # Age in years\n\n##\n## Standard case-cohort analysis: simple random subcohort \n##\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cgd",
 "category": "survivalパッケージ",
 "syntax": "cgd data(cgd)",
 "description": "survival パッケージの関数で、公式見出しは「Chronic Granulotamous Disease data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cgd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cgd.raw",
 "category": "survivalパッケージ",
 "syntax": "cgd data(cgd)",
 "description": "survival パッケージの関数で、公式見出しは「Chronic Granulotamous Disease data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cgd.raw",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cgd0",
 "category": "survivalパッケージ",
 "syntax": "cgd0",
 "description": "survival パッケージの関数で、公式見出しは「Chronic Granulotomous Disease data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cgd0",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cipoisson",
 "category": "survivalパッケージ",
 "syntax": "cipoisson(k, time = 1, p = 0.95, method = c(\"exact\", \"anscombe\"))",
 "description": "survival パッケージの関数で、公式見出しは「Confidence limits for the Poisson」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cipoisson(4) # 95\\% confidence limit \n# lower    upper  \n# 1.089865 10.24153 \nppois(4, 10.24153)     #chance of seeing 4 or fewer events with large rate  \n# [1] 0.02500096 \n1-ppois(3, 1.08986)    #chance of seeing 4 or more, with a small rate \n# [1] 0.02499961",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "clogit",
 "category": "survivalパッケージ",
 "syntax": "clogit(formula, data, weights, subset, na.action, method=c(\"exact\", \"approximate\", \"efron\", \"breslow\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Conditional logistic regression」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "clogit(case ~ spontaneous + induced + strata(stratum), data=infert)\n\n# A multinomial response recoded to use clogit\n#  The revised data set has one copy per possible outcome level, with new\n#  variable tocc = target occupation for this copy, and case = whether\n#  that is the actual outcome for each subject.\n# See the reference below for the data.\nresp <- levels(logan$occupation)\nn <- nrow(logan)\nindx <- rep(1:n, length(resp))\nlogan2 <- data.frame(logan[indx,],\n                     id = indx,\n                     tocc = factor(rep(resp, each=n)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cluster",
 "category": "survivalパッケージ",
 "syntax": "cluster(x)",
 "description": "survival パッケージの関数で、公式見出しは「Identify clusters.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "marginal.model <- coxph(Surv(time, status) ~ rx, data= rats, cluster=litter,\n                         subset=(sex=='f'))\nfrailty.model  <- coxph(Surv(time, status) ~ rx + frailty(litter), rats,\n                         subset=(sex=='f'))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "colon",
 "category": "survivalパッケージ",
 "syntax": "colon data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Chemotherapy for Stage B/C colon cancer」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "colon",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordance",
 "category": "survivalパッケージ",
 "syntax": "concordance(object, ...) concordanceformula(object, data, weights, subset, na.action, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks = FALSE, reverse=FALSE, timefix=TRUE, keepstrata=10, ...) concordancelm(object, ..., newdata, cluster, ymin, ymax, influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) concordancecoxph(object, ..., newdata, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) conc...",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance statistic for data or a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nconcordance(fit1, timewt=\"n/G2\")  # Uno's weighting\n\n# logistic regression \nfit2 <- glm(I(sex=='M') ~ age + log(creatinine), binomial, data= flchain)\nconcordance(fit2)  # equal to the AUC\n\n# compare multiple models \noptions(na.action = na.exclude)   # predict all 1384 obs, including missing\nfit3 <- glm(pstat ~ age + sex + mspike + offset(log(ptime)), \n            poisson, data= mgus2)\nfit4 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nfit5 <- coxph(Surv(ptime, pstat) ~ age + sex + hgb + creat, mgus2)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordance.coxph",
 "category": "survivalパッケージ",
 "syntax": "concordance(object, ...) concordanceformula(object, data, weights, subset, na.action, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks = FALSE, reverse=FALSE, timefix=TRUE, keepstrata=10, ...) concordancelm(object, ..., newdata, cluster, ymin, ymax, influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) concordancecoxph(object, ..., newdata, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) conc...",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance statistic for data or a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nconcordance(fit1, timewt=\"n/G2\")  # Uno's weighting\n\n# logistic regression \nfit2 <- glm(I(sex=='M') ~ age + log(creatinine), binomial, data= flchain)\nconcordance(fit2)  # equal to the AUC\n\n# compare multiple models \noptions(na.action = na.exclude)   # predict all 1384 obs, including missing\nfit3 <- glm(pstat ~ age + sex + mspike + offset(log(ptime)), \n            poisson, data= mgus2)\nfit4 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nfit5 <- coxph(Surv(ptime, pstat) ~ age + sex + hgb + creat, mgus2)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordance.formula",
 "category": "survivalパッケージ",
 "syntax": "concordance(object, ...) concordanceformula(object, data, weights, subset, na.action, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks = FALSE, reverse=FALSE, timefix=TRUE, keepstrata=10, ...) concordancelm(object, ..., newdata, cluster, ymin, ymax, influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) concordancecoxph(object, ..., newdata, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) conc...",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance statistic for data or a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nconcordance(fit1, timewt=\"n/G2\")  # Uno's weighting\n\n# logistic regression \nfit2 <- glm(I(sex=='M') ~ age + log(creatinine), binomial, data= flchain)\nconcordance(fit2)  # equal to the AUC\n\n# compare multiple models \noptions(na.action = na.exclude)   # predict all 1384 obs, including missing\nfit3 <- glm(pstat ~ age + sex + mspike + offset(log(ptime)), \n            poisson, data= mgus2)\nfit4 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nfit5 <- coxph(Surv(ptime, pstat) ~ age + sex + hgb + creat, mgus2)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordance.lm",
 "category": "survivalパッケージ",
 "syntax": "concordance(object, ...) concordanceformula(object, data, weights, subset, na.action, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks = FALSE, reverse=FALSE, timefix=TRUE, keepstrata=10, ...) concordancelm(object, ..., newdata, cluster, ymin, ymax, influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) concordancecoxph(object, ..., newdata, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) conc...",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance statistic for data or a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nconcordance(fit1, timewt=\"n/G2\")  # Uno's weighting\n\n# logistic regression \nfit2 <- glm(I(sex=='M') ~ age + log(creatinine), binomial, data= flchain)\nconcordance(fit2)  # equal to the AUC\n\n# compare multiple models \noptions(na.action = na.exclude)   # predict all 1384 obs, including missing\nfit3 <- glm(pstat ~ age + sex + mspike + offset(log(ptime)), \n            poisson, data= mgus2)\nfit4 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nfit5 <- coxph(Surv(ptime, pstat) ~ age + sex + hgb + creat, mgus2)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordance.survreg",
 "category": "survivalパッケージ",
 "syntax": "concordance(object, ...) concordanceformula(object, data, weights, subset, na.action, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks = FALSE, reverse=FALSE, timefix=TRUE, keepstrata=10, ...) concordancelm(object, ..., newdata, cluster, ymin, ymax, influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) concordancecoxph(object, ..., newdata, cluster, ymin, ymax, timewt= c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), influence=0, ranks=FALSE, timefix=TRUE, keepstrata=10) conc...",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance statistic for data or a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nconcordance(fit1, timewt=\"n/G2\")  # Uno's weighting\n\n# logistic regression \nfit2 <- glm(I(sex=='M') ~ age + log(creatinine), binomial, data= flchain)\nconcordance(fit2)  # equal to the AUC\n\n# compare multiple models \noptions(na.action = na.exclude)   # predict all 1384 obs, including missing\nfit3 <- glm(pstat ~ age + sex + mspike + offset(log(ptime)), \n            poisson, data= mgus2)\nfit4 <- coxph(Surv(ptime, pstat) ~ age + sex + mspike, mgus2)\nfit5 <- coxph(Surv(ptime, pstat) ~ age + sex + hgb + creat, mgus2)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concordancefit",
 "category": "survivalパッケージ",
 "syntax": "concordancefit(y, x, strata, weights, ymin = NULL, ymax = NULL, timewt = c(\"n\", \"S\", \"S/G\", \"n/G2\", \"I\"), cluster, influence =0, ranks = FALSE, reverse = FALSE, timefix = TRUE, keepstrata=10, std.err = TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute the concordance」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "concordancefit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cox.zph",
 "category": "survivalパッケージ",
 "syntax": "cox.zph(fit, transform=\"km\", terms=TRUE, singledf=FALSE, global=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Test the Proportional Hazards Assumption of a Cox Regression」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(futime, fustat) ~ age + ecog.ps,  \n             data=ovarian) \ntemp <- cox.zph(fit) \nprint(temp)                  # display the results \nplot(temp)                   # plot curves",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.cox.zph",
 "category": "survivalパッケージ",
 "syntax": "cox.zph(fit, transform=\"km\", terms=TRUE, singledf=FALSE, global=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Test the Proportional Hazards Assumption of a Cox Regression」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(futime, fustat) ~ age + ecog.ps,  \n             data=ovarian) \ntemp <- cox.zph(fit) \nprint(temp)                  # display the results \nplot(temp)                   # plot curves",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.cox.zph",
 "category": "survivalパッケージ",
 "syntax": "cox.zph(fit, transform=\"km\", terms=TRUE, singledf=FALSE, global=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Test the Proportional Hazards Assumption of a Cox Regression」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(futime, fustat) ~ age + ecog.ps,  \n             data=ovarian) \ntemp <- cox.zph(fit) \nprint(temp)                  # display the results \nplot(temp)                   # plot curves",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.coxph.null",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.coxph.penal",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.penalty",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.getdata",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.coxph.penal",
 "category": "survivalパッケージ",
 "syntax": "coxph(formula, data=, weights, subset, na.action, init, control, ties=c(\"efron\",\"breslow\",\"exact\"), singular.ok=TRUE, robust, model=FALSE, x=FALSE, y=TRUE, tt, method=ties, id, cluster, istate, statedata, nocenter=c(-1, 0, 1), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Fit Proportional Hazards Regression Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the simplest test data set \ntest1 <- list(time=c(4,3,1,1,2,2,3), \n              status=c(1,1,1,0,1,1,0), \n              x=c(0,2,1,1,1,0,0), \n              sex=c(0,0,0,0,1,1,1)) \n# Fit a stratified model \ncoxph(Surv(time, status) ~ x + strata(sex), test1) \n# Create a simple data set for a time-dependent model \ntest2 <- list(start=c(1,2,5,2,1,7,3,4,8,8), \n              stop=c(2,3,6,7,8,9,9,9,14,17), \n              event=c(1,1,1,1,1,1,1,0,0,0), \n              x=c(1,0,0,1,0,1,1,1,0,0)) \nsummary(coxph(Surv(start, stop, event) ~ x, test2)) \n\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.control",
 "category": "survivalパッケージ",
 "syntax": "coxph.control(eps = 1e-09, toler.chol = .Machine$double.eps^0.75, iter.max = 20, toler.inf = sqrt(eps), outer.max = 10, timefix=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Ancillary arguments for controlling coxph fits」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph.control",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.detail",
 "category": "survivalパッケージ",
 "syntax": "coxph.detail(object, riskmat=FALSE, rorder=c(\"data\", \"time\"))",
 "description": "survival パッケージの関数で、公式見出しは「Details of a Cox Model Fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit   <- coxph(Surv(futime,fustat) ~ age + rx + ecog.ps, ovarian, x=TRUE)\nfitd  <- coxph.detail(fit)\n#  There is one Schoenfeld residual for each unique death.  It is a\n# vector (covariates for the subject who died) - (weighted mean covariate\n# vector at that time).  The weighted mean is defined over the subjects\n# still at risk, with exp(X beta) as the weight.\n\nevents <- fit$y[,2]==1\netime  <- fit$y[events,1]   #the event times --- may have duplicates\nindx   <- match(etime, fitd$time)\nschoen <- fit$x[events,] - fitd$means[indx,]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.object",
 "category": "survivalパッケージ",
 "syntax": "coxph.object",
 "description": "survival パッケージの関数で、公式見出しは「Proportional Hazards Regression Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extractAIC.coxph.penal",
 "category": "survivalパッケージ",
 "syntax": "extractAIC.coxph.penal",
 "description": "survival パッケージの関数で、公式見出しは「Proportional Hazards Regression Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "extractAIC.coxph.penal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.coxph",
 "category": "survivalパッケージ",
 "syntax": "print.coxph",
 "description": "survival パッケージの関数で、公式見出しは「Proportional Hazards Regression Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxph.wtest",
 "category": "survivalパッケージ",
 "syntax": "coxph.wtest(var, b, toler.chol = 1e-09)",
 "description": "survival パッケージの関数で、公式見出しは「Compute a quadratic form」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph.wtest",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxphms.object",
 "category": "survivalパッケージ",
 "syntax": "coxphms.object",
 "description": "survival パッケージの関数で、公式見出しは「Multi-state Proportional Hazards Regression Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxphms.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxsurv.fit",
 "category": "survivalパッケージ",
 "syntax": "coxsurv.fit(ctype, stype, se.fit, varmat, cluster, y, x, wt, risk, position, strata, oldid, y2, x2, risk2, strata2, id2, unlist=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「A direct interface to the `computational engine' of survfit.coxph」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxsurv.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "diabetic",
 "category": "survivalパッケージ",
 "syntax": "diabetic data(diabetic, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Ddiabetic retinopathy」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# juvenile diabetes is defined as and age less than 20\njuvenile <- 1*(diabetic$age < 20)\ncoxph(Surv(time, status) ~ trt + juvenile, cluster= id,\n            data= diabetic)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dsurvreg",
 "category": "survivalパッケージ",
 "syntax": "dsurvreg(x, mean, scale=1, distribution='weibull', parms) psurvreg(q, mean, scale=1, distribution='weibull', parms) qsurvreg(p, mean, scale=1, distribution='weibull', parms) rsurvreg(n, mean, scale=1, distribution='weibull', parms)",
 "description": "survival パッケージの関数で、公式見出しは「Distributions available in survreg.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# List of distributions available\nnames(survreg.distributions)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "psurvreg",
 "category": "survivalパッケージ",
 "syntax": "dsurvreg(x, mean, scale=1, distribution='weibull', parms) psurvreg(q, mean, scale=1, distribution='weibull', parms) qsurvreg(p, mean, scale=1, distribution='weibull', parms) rsurvreg(n, mean, scale=1, distribution='weibull', parms)",
 "description": "survival パッケージの関数で、公式見出しは「Distributions available in survreg.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# List of distributions available\nnames(survreg.distributions)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qsurvreg",
 "category": "survivalパッケージ",
 "syntax": "dsurvreg(x, mean, scale=1, distribution='weibull', parms) psurvreg(q, mean, scale=1, distribution='weibull', parms) qsurvreg(p, mean, scale=1, distribution='weibull', parms) rsurvreg(n, mean, scale=1, distribution='weibull', parms)",
 "description": "survival パッケージの関数で、公式見出しは「Distributions available in survreg.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# List of distributions available\nnames(survreg.distributions)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rsurvreg",
 "category": "survivalパッケージ",
 "syntax": "dsurvreg(x, mean, scale=1, distribution='weibull', parms) psurvreg(q, mean, scale=1, distribution='weibull', parms) qsurvreg(p, mean, scale=1, distribution='weibull', parms) rsurvreg(n, mean, scale=1, distribution='weibull', parms)",
 "description": "survival パッケージの関数で、公式見出しは「Distributions available in survreg.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# List of distributions available\nnames(survreg.distributions)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "finegray",
 "category": "survivalパッケージ",
 "syntax": "finegray(formula, data, weights, subset, na.action= na.pass, etype, prefix=\"fg\", count, id, timefix=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Create data for a Fine-Gray model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Treat time to death and plasma cell malignancy as competing risks\netime <- with(mgus2, ifelse(pstat==0, futime, ptime))\nevent <- with(mgus2, ifelse(pstat==0, 2*death, 1))\nevent <- factor(event, 0:2, labels=c(\"censor\", \"pcm\", \"death\"))\n\n# FG model for PCM\npdata <- finegray(Surv(etime, event) ~ ., data=mgus2)\nfgfit <- coxph(Surv(fgstart, fgstop, fgstatus) ~ age + sex,\n                     weight=fgwt, data=pdata)\n\n# Compute the weights separately by sex\nadata <- finegray(Surv(etime, event) ~ . + strata(sex),\n             data=mgus2, na.action=na.pass)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "flchain",
 "category": "survivalパッケージ",
 "syntax": "flchain data(flchain, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Assay of serum free light chain for 7874 subjects.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "data(flchain)\nage.grp <-  cut(flchain$age, c(49,54, 59,64, 69,74,79, 89, 110),\n               labels= paste(c(50,55,60,65,70,75,80,90),\n                             c(54,59,64,69,74,79,89,109), sep='-'))\ntable(flchain$sex, age.grp)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frailty",
 "category": "survivalパッケージ",
 "syntax": "frailty(x, distribution=\"gamma\", ...) frailty.gamma(x, sparse = (nclass > 5), theta, df, eps = 1e-05, method = c(\"em\",\"aic\", \"df\", \"fixed\"), ...) frailty.gaussian(x, sparse = (nclass > 5), theta, df, method =c(\"reml\",\"aic\", \"df\", \"fixed\"), ...) frailty.t(x, sparse = (nclass > 5), theta, df, eps = 1e-05, tdf = 5, method = c(\"aic\", \"df\", \"fixed\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Random effects terms」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Random institutional effect\ncoxph(Surv(time, status) ~ age + frailty(inst, df=4), lung)\n\n# Litter effects for the rats data\nrfit2a <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=FALSE), rats,\n                  subset= (sex=='f'))\nrfit2b <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=TRUE), rats,\n                  subset= (sex=='f'))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frailty.gamma",
 "category": "survivalパッケージ",
 "syntax": "frailty(x, distribution=\"gamma\", ...) frailty.gamma(x, sparse = (nclass > 5), theta, df, eps = 1e-05, method = c(\"em\",\"aic\", \"df\", \"fixed\"), ...) frailty.gaussian(x, sparse = (nclass > 5), theta, df, method =c(\"reml\",\"aic\", \"df\", \"fixed\"), ...) frailty.t(x, sparse = (nclass > 5), theta, df, eps = 1e-05, tdf = 5, method = c(\"aic\", \"df\", \"fixed\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Random effects terms」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Random institutional effect\ncoxph(Surv(time, status) ~ age + frailty(inst, df=4), lung)\n\n# Litter effects for the rats data\nrfit2a <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=FALSE), rats,\n                  subset= (sex=='f'))\nrfit2b <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=TRUE), rats,\n                  subset= (sex=='f'))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frailty.gaussian",
 "category": "survivalパッケージ",
 "syntax": "frailty(x, distribution=\"gamma\", ...) frailty.gamma(x, sparse = (nclass > 5), theta, df, eps = 1e-05, method = c(\"em\",\"aic\", \"df\", \"fixed\"), ...) frailty.gaussian(x, sparse = (nclass > 5), theta, df, method =c(\"reml\",\"aic\", \"df\", \"fixed\"), ...) frailty.t(x, sparse = (nclass > 5), theta, df, eps = 1e-05, tdf = 5, method = c(\"aic\", \"df\", \"fixed\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Random effects terms」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Random institutional effect\ncoxph(Surv(time, status) ~ age + frailty(inst, df=4), lung)\n\n# Litter effects for the rats data\nrfit2a <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=FALSE), rats,\n                  subset= (sex=='f'))\nrfit2b <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=TRUE), rats,\n                  subset= (sex=='f'))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frailty.t",
 "category": "survivalパッケージ",
 "syntax": "frailty(x, distribution=\"gamma\", ...) frailty.gamma(x, sparse = (nclass > 5), theta, df, eps = 1e-05, method = c(\"em\",\"aic\", \"df\", \"fixed\"), ...) frailty.gaussian(x, sparse = (nclass > 5), theta, df, method =c(\"reml\",\"aic\", \"df\", \"fixed\"), ...) frailty.t(x, sparse = (nclass > 5), theta, df, eps = 1e-05, tdf = 5, method = c(\"aic\", \"df\", \"fixed\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Random effects terms」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Random institutional effect\ncoxph(Surv(time, status) ~ age + frailty(inst, df=4), lung)\n\n# Litter effects for the rats data\nrfit2a <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=FALSE), rats,\n                  subset= (sex=='f'))\nrfit2b <- coxph(Surv(time, status) ~ rx +\n                  frailty.gaussian(litter, df=13, sparse=TRUE), rats,\n                  subset= (sex=='f'))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gbsg",
 "category": "survivalパッケージ",
 "syntax": "gbsg data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Breast cancer data sets used in Royston and Altman (2013)」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "gbsg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "jasa1",
 "category": "survivalパッケージ",
 "syntax": "heart data(heart, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Stanford Heart Transplant data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "jasa1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "jasa",
 "category": "survivalパッケージ",
 "syntax": "heart data(heart, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Stanford Heart Transplant data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "jasa",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "heart",
 "category": "survivalパッケージ",
 "syntax": "heart data(heart, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Stanford Heart Transplant data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "heart",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hoel",
 "category": "survivalパッケージ",
 "syntax": "data(\"cancer\")",
 "description": "survival パッケージの関数で、公式見出しは「Mouse cancer data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "hsurv <- survfit(Surv(days, outcome) ~ trt, data = hoel, id= id)\nplot(hsurv, lty=1:2, col=rep(1:3, each=2), lwd=2, xscale=30.5,\n      xlab=\"Months\", ylab= \"Death\")\nlegend(\"topleft\", c(\"Lymphoma control\", \"Lymphoma germ free\",\n                    \"Sarcoma control\", \"Sarcoma germ free\",\n                    \"Other control\", \"Other germ free\"),\n       col=rep(1:3, each=2), lty=1:2, lwd=2, bty='n')\nhfit <- coxph(Surv(days, outcome) ~ trt, data= hoel, id = id)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.ratetable",
 "category": "survivalパッケージ",
 "syntax": "is.ratetable(x, verbose=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Verify that an object is of class ratetable.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "is.ratetable(survexp.us)  # True\nis.ratetable(lung)        # False",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math.ratetable",
 "category": "survivalパッケージ",
 "syntax": "is.ratetable(x, verbose=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Verify that an object is of class ratetable.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "is.ratetable(survexp.us)  # True\nis.ratetable(lung)        # False",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops.ratetable",
 "category": "survivalパッケージ",
 "syntax": "is.ratetable(x, verbose=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Verify that an object is of class ratetable.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "is.ratetable(survexp.us)  # True\nis.ratetable(lung)        # False",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "kidney",
 "category": "survivalパッケージ",
 "syntax": "kidney data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Kidney catheter data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "kfit <- coxph(Surv(time, status)~ age + sex + disease + frailty(id), kidney)\nkfit0 <- coxph(Surv(time, status)~ age + sex + disease, kidney)\nkfitm1 <- coxph(Surv(time,status) ~ age + sex + disease + \n\t\tfrailty(id, dist='gauss'), kidney)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levels.Surv",
 "category": "survivalパッケージ",
 "syntax": "levelsSurv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Return the states of a multi-state Surv object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "y1 <- Surv(c(1,5, 9, 17,21, 30),\n           factor(c(0, 1, 2,1,0,2), 0:2, c(\"censored\", \"progression\", \"death\")))\nlevels(y1)\n\ny2 <- Surv(1:6, rep(0:1, 3))\ny2\nlevels(y2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.survfit",
 "category": "survivalパッケージ",
 "syntax": "linessurvfit(x, type=\"s\", pch=3, col=1, lty=1, lwd=1, cex=1, mark.time=FALSE, xmax, fun, conf.int=FALSE, conf.times, conf.cap=.005, conf.offset=.012, conf.type = c(\"log\", \"log-log\", \"plain\", \"logit\", \"arcsin\"), mark, noplot=\"(s0)\", cumhaz= FALSE, ...) linessurvexp(x, type=\"l\", ...) pointssurvfit(x, fun, censor=FALSE, col=1, pch, noplot=\"(s0)\", cumhaz=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Add Lines or Points to a Survival Plot」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status==2) ~ sex, pbc,subset=1:312)\nplot(fit, mark.time=FALSE, xscale=365.25,\n        xlab='Years', ylab='Survival')\nlines(fit[1], lwd=2)    #darken the first curve and add marks\n\n\n# Add expected survival curves for the two groups,\n#   based on the US census data\n# The data set does not have entry date, use the midpoint of the study\nefit <- survexp(~sex, data=pbc, times= (0:24)*182, ratetable=survexp.us, \n                 rmap=list(sex=sex, age=age*365.35, year=as.Date('1979/01/01')))\ntemp <- lines(efit, lty=2, lwd=2:1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "points.survfit",
 "category": "survivalパッケージ",
 "syntax": "linessurvfit(x, type=\"s\", pch=3, col=1, lty=1, lwd=1, cex=1, mark.time=FALSE, xmax, fun, conf.int=FALSE, conf.times, conf.cap=.005, conf.offset=.012, conf.type = c(\"log\", \"log-log\", \"plain\", \"logit\", \"arcsin\"), mark, noplot=\"(s0)\", cumhaz= FALSE, ...) linessurvexp(x, type=\"l\", ...) pointssurvfit(x, fun, censor=FALSE, col=1, pch, noplot=\"(s0)\", cumhaz=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Add Lines or Points to a Survival Plot」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status==2) ~ sex, pbc,subset=1:312)\nplot(fit, mark.time=FALSE, xscale=365.25,\n        xlab='Years', ylab='Survival')\nlines(fit[1], lwd=2)    #darken the first curve and add marks\n\n\n# Add expected survival curves for the two groups,\n#   based on the US census data\n# The data set does not have entry date, use the midpoint of the study\nefit <- survexp(~sex, data=pbc, times= (0:24)*182, ratetable=survexp.us, \n                 rmap=list(sex=sex, age=age*365.35, year=as.Date('1979/01/01')))\ntemp <- lines(efit, lty=2, lwd=2:1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.survexp",
 "category": "survivalパッケージ",
 "syntax": "linessurvfit(x, type=\"s\", pch=3, col=1, lty=1, lwd=1, cex=1, mark.time=FALSE, xmax, fun, conf.int=FALSE, conf.times, conf.cap=.005, conf.offset=.012, conf.type = c(\"log\", \"log-log\", \"plain\", \"logit\", \"arcsin\"), mark, noplot=\"(s0)\", cumhaz= FALSE, ...) linessurvexp(x, type=\"l\", ...) pointssurvfit(x, fun, censor=FALSE, col=1, pch, noplot=\"(s0)\", cumhaz=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Add Lines or Points to a Survival Plot」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status==2) ~ sex, pbc,subset=1:312)\nplot(fit, mark.time=FALSE, xscale=365.25,\n        xlab='Years', ylab='Survival')\nlines(fit[1], lwd=2)    #darken the first curve and add marks\n\n\n# Add expected survival curves for the two groups,\n#   based on the US census data\n# The data set does not have entry date, use the midpoint of the study\nefit <- survexp(~sex, data=pbc, times= (0:24)*182, ratetable=survexp.us, \n                 rmap=list(sex=sex, age=age*365.35, year=as.Date('1979/01/01')))\ntemp <- lines(efit, lty=2, lwd=2:1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.coxph",
 "category": "survivalパッケージ",
 "syntax": "logLikcoxph(object, ...) logLiksurvreg(object, ...)",
 "description": "survival パッケージの関数で、公式見出しは「logLik method for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "logLik.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.survreg",
 "category": "survivalパッケージ",
 "syntax": "logLikcoxph(object, ...) logLiksurvreg(object, ...)",
 "description": "survival パッケージの関数で、公式見出しは「logLik method for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "logLik.survreg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logan",
 "category": "survivalパッケージ",
 "syntax": "logan data(logan, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Data from the 1972-78 GSS data used by Logan」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "logan",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cancer",
 "category": "survivalパッケージ",
 "syntax": "lung data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「NCCTG Lung Cancer Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "cancer",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lung",
 "category": "survivalパッケージ",
 "syntax": "lung data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「NCCTG Lung Cancer Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "lung",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgus",
 "category": "survivalパッケージ",
 "syntax": "mgus mgus1 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Monoclonal gammopathy data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the competing risk curves for time to first of death or PCM\nsfit <- survfit(Surv(start, stop, event) ~ sex, mgus1, id=id,\n                subset=(enum==1))\nprint(sfit)  # the order of printout is the order in which they plot\n\nplot(sfit, xscale=365.25, lty=c(2,2,1,1), col=c(1,2,1,2),\n     xlab=\"Years after MGUS detection\", ylab=\"Proportion\")\nlegend(0, .8, c(\"Death/male\", \"Death/female\", \"PCM/male\", \"PCM/female\"),\n       lty=c(1,1,2,2), col=c(2,1,2,1), bty='n')\n\ntitle(\"Curves for the first of plasma cell malignancy or death\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgus1",
 "category": "survivalパッケージ",
 "syntax": "mgus mgus1 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Monoclonal gammopathy data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the competing risk curves for time to first of death or PCM\nsfit <- survfit(Surv(start, stop, event) ~ sex, mgus1, id=id,\n                subset=(enum==1))\nprint(sfit)  # the order of printout is the order in which they plot\n\nplot(sfit, xscale=365.25, lty=c(2,2,1,1), col=c(1,2,1,2),\n     xlab=\"Years after MGUS detection\", ylab=\"Proportion\")\nlegend(0, .8, c(\"Death/male\", \"Death/female\", \"PCM/male\", \"PCM/female\"),\n       lty=c(1,1,2,2), col=c(2,1,2,1), bty='n')\n\ntitle(\"Curves for the first of plasma cell malignancy or death\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgus2",
 "category": "survivalパッケージ",
 "syntax": "mgus2 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Monoclonal gammopathy data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "mgus2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "model.frame.coxph",
 "category": "survivalパッケージ",
 "syntax": "model.framecoxph(formula, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Model.frame method for coxph objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "model.frame.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "model.matrix.coxph",
 "category": "survivalパッケージ",
 "syntax": "model.matrixcoxph(object, data=NULL, contrast.arg = object$contrasts, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Model.matrix method for coxph models」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(time, status) ~ age + factor(ph.ecog), data=lung)\nxfit <- model.matrix(fit1)\n\nfit2 <- coxph(Surv(time, status) ~ age + factor(ph.ecog), data=lung,\n                                 x=TRUE)\nall.equal(model.matrix(fit1), fit2$x)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "myeloid",
 "category": "survivalパッケージ",
 "syntax": "myeloid data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Acute myeloid leukemia」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph(Surv(futime, death) ~ trt + flt3, data=myeloid)\n# See the mstate vignette for a more complete analysis",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "myeloma",
 "category": "survivalパッケージ",
 "syntax": "myeloma data(\"cancer\", package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Survival times of patients with multiple myeloma」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Incorrect survival curve, which ignores left truncation\nfit1 <- survfit(Surv(futime, death) ~ 1, myeloma)\n# Correct curve\nfit2 <- survfit(Surv(entry, futime, death) ~1, myeloma)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nafld1",
 "category": "survivalパッケージ",
 "syntax": "nafld1 nafld2 nafld3 data(nafld, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Non-alcohol fatty liver disease」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "nafld1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nafld2",
 "category": "survivalパッケージ",
 "syntax": "nafld1 nafld2 nafld3 data(nafld, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Non-alcohol fatty liver disease」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "nafld2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nafld3",
 "category": "survivalパッケージ",
 "syntax": "nafld1 nafld2 nafld3 data(nafld, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Non-alcohol fatty liver disease」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "nafld3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "neardate",
 "category": "survivalパッケージ",
 "syntax": "neardate(id1, id2, y1, y2, best = c(\"after\", \"prior\"), nomatch = NA_integer_)",
 "description": "survival パッケージの関数で、公式見出しは「Find the index of the closest value in data set 2, for each entry in\n  data set one.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "data1 <- data.frame(id = 1:10,\n                    entry.dt = as.Date(paste(\"2011\", 1:10, \"5\", sep='-')))\ntemp1 <- c(1,4,5,1,3,6,9, 2,7,8,12,4,6,7,10,12,3)\ndata2 <- data.frame(id = c(1,1,1,2,2,4,4,5,5,5,6,8,8,9,10,10,12),\n                    lab.dt = as.Date(paste(\"2011\", temp1, \"1\", sep='-')),\n                    chol = round(runif(17, 130, 280)))\n\n#first cholesterol on or after enrollment\nindx1 <- neardate(data1$id, data2$id, data1$entry.dt, data2$lab.dt)\ndata2[indx1, \"chol\"]\n\n# Closest one, either before or after. \n# ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nsk",
 "category": "survivalパッケージ",
 "syntax": "nsk(x, df = NULL, knots = NULL, intercept = FALSE, b = 0.05, Boundary.knots = quantile(x, c(b, 1 - b), na.rm = TRUE))",
 "description": "survival パッケージの関数で、公式見出しは「Natural splines with knot heights as the basis.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# make some dummy data\ntdata <- data.frame(x= lung$age, y = 10*log(lung$age-35) + rnorm(228, 0, 2))\nfit1 <- lm(y ~ -1 + nsk(x, df=4, intercept=TRUE) , data=tdata)\nfit2 <- lm(y ~ nsk(x, df=3), data=tdata)\n\n# the knots (same for both fits)\nknots <- unlist(attributes(fit1$model[[2]])[c('Boundary.knots', 'knots')])\nsort(unname(knots))\nunname(coef(fit1))  # predictions at the knot points\n\nunname(coef(fit1)[-1] - coef(fit1)[1])  # differences: yhat[2:4] - yhat[1]\nunname(coef(fit2))[-1]                  # ditto\n\n\nplot(y ~ x, data=tdata)\npoints(sort(knots), coef(fit1), col=2, pch=19)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nwtco",
 "category": "survivalパッケージ",
 "syntax": "nwtco data(nwtco, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Data from the National Wilm's Tumor Study」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "with(nwtco, table(instit,histol))\nanova(coxph(Surv(edrel,rel)~histol+instit,data=nwtco))\nanova(coxph(Surv(edrel,rel)~instit+histol,data=nwtco))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ovarian",
 "category": "survivalパッケージ",
 "syntax": "ovarian data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Ovarian Cancer Survival Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "ovarian",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pbc",
 "category": "survivalパッケージ",
 "syntax": "pbc data(pbc, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Mayo Clinic Primary Biliary Cholangitis Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "pbc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pbcseq",
 "category": "survivalパッケージ",
 "syntax": "pbcseq data(pbc, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Mayo Clinic Primary Biliary Cirrhosis, sequential data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Create the start-stop-event triplet needed for coxph\nfirst <- with(pbcseq, c(TRUE, diff(id) !=0)) #first id for each subject\nlast  <- c(first[-1], TRUE)  #last id\n\ntime1 <- with(pbcseq, ifelse(first, 0, day))\ntime2 <- with(pbcseq, ifelse(last,  futime, c(day[-1], 0)))\nevent <- with(pbcseq, ifelse(last,  status, 0))\n\nfit1 <- coxph(Surv(time1, time2, event) ~ age + sex + log(bili), pbcseq)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.aareg",
 "category": "survivalパッケージ",
 "syntax": "plotaareg(x, se=TRUE, maxtime, type='s', ...)",
 "description": "survival パッケージの関数で、公式見出しは「Plot an aareg object.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "plot.aareg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.cox.zph",
 "category": "survivalパッケージ",
 "syntax": "plotcox.zph(x, resid=TRUE, se=TRUE, df=4, nsmo=40, var, xlab=\"Time\", ylab, lty=1:2, col=1, lwd=1, hr=FALSE, plot=TRUE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Graphical Test of Proportional Hazards」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "vfit <- coxph(Surv(time,status) ~ trt + factor(celltype) + \n              karno + age, data=veteran, x=TRUE) \ntemp <- cox.zph(vfit) \nplot(temp, var=3)      # Look at Karnofsy score, old way of doing plot \nplot(temp[3])     # New way with subscripting \nabline(0, 0, lty=3) \n# Add the linear fit as well  \nabline(lm(temp$y[,3] ~ temp$x)$coefficients, lty=4, col=3)  \ntitle(main=\"VA Lung Study\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.survfit",
 "category": "survivalパッケージ",
 "syntax": "plotsurvfit(x, conf.int=, mark.time=FALSE, pch=3, col=1, lty=1, lwd=1, cex=1, log=FALSE, xscale=1, yscale=1, xlim, ylim, xmax, fun, xlab=\"\", ylab=\"\", xaxs=\"r\", conf.times, conf.cap=.005, conf.offset=.012, conf.type = c(\"log\", \"log-log\", \"plain\", \"logit\", \"arcsin\"), mark, noplot=\"(s0)\", cumhaz=FALSE, firstx, ymin, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Plot method for survfit objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "leukemia.surv <- survfit(Surv(time, status) ~ x, data = aml) \nplot(leukemia.surv, lty = 2:3) \nlegend(100, .9, c(\"Maintenance\", \"No Maintenance\"), lty = 2:3) \ntitle(\"Kaplan-Meier Curves\\nfor AML Maintenance Study\") \nlsurv2 <- survfit(Surv(time, status) ~ x, aml, type='fleming') \nplot(lsurv2, lty=2:3, fun=\"cumhaz\", \n\txlab=\"Months\", ylab=\"Cumulative Hazard\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.coxph",
 "category": "survivalパッケージ",
 "syntax": "predictcoxph(object, newdata, type=c(\"lp\", \"risk\", \"expected\", \"terms\", \"survival\"), se.fit=FALSE, na.action=na.pass, terms=names(object$assign), collapse, reference=c(\"strata\", \"sample\", \"zero\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Predictions for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "options(na.action=na.exclude) # retain NA in predictions\nfit <- coxph(Surv(time, status) ~ age + ph.ecog + strata(inst), lung)\n#lung data set has status coded as 1/2\nmresid <- (lung$status-1) - predict(fit, type='expected') #Martingale resid \npredict(fit,type=\"lp\")\npredict(fit,type=\"expected\")\npredict(fit,type=\"risk\",se.fit=TRUE)\npredict(fit,type=\"terms\",se.fit=TRUE)\n\n# For someone who demands reference='zero'\npzero <- function(fit)\n  predict(fit, reference=\"sample\") + sum(coef(fit) * fit$means, na.rm=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.coxph.penal",
 "category": "survivalパッケージ",
 "syntax": "predictcoxph(object, newdata, type=c(\"lp\", \"risk\", \"expected\", \"terms\", \"survival\"), se.fit=FALSE, na.action=na.pass, terms=names(object$assign), collapse, reference=c(\"strata\", \"sample\", \"zero\"), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Predictions for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "options(na.action=na.exclude) # retain NA in predictions\nfit <- coxph(Surv(time, status) ~ age + ph.ecog + strata(inst), lung)\n#lung data set has status coded as 1/2\nmresid <- (lung$status-1) - predict(fit, type='expected') #Martingale resid \npredict(fit,type=\"lp\")\npredict(fit,type=\"expected\")\npredict(fit,type=\"risk\",se.fit=TRUE)\npredict(fit,type=\"terms\",se.fit=TRUE)\n\n# For someone who demands reference='zero'\npzero <- function(fit)\n  predict(fit, reference=\"sample\") + sum(coef(fit) * fit$means, na.rm=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.survreg",
 "category": "survivalパッケージ",
 "syntax": "predictsurvreg(object, newdata, type=c(\"response\", \"link\", \"lp\", \"linear\", \"terms\", \"quantile\", \"uquantile\"), se.fit=FALSE, terms=NULL, p=c(0.1, 0.9), na.action=na.pass, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Predicted Values for a `survreg' Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Draw figure 1 from Escobar and Meeker, 1992.\nfit <- survreg(Surv(time,status) ~ age + I(age^2), data=stanford2, \n\tdist='lognormal') \nwith(stanford2, plot(age, time, xlab='Age', ylab='Days', \n\txlim=c(0,65), ylim=c(.1, 10^5), log='y', type='n'))\nwith(stanford2, points(age, time, pch=c(2,4)[status+1], cex=.7))\npred <- predict(fit, newdata=list(age=1:65), type='quantile', \n\t         p=c(.1, .5, .9)) \nmatlines(1:65, pred, lty=c(2,1,2), col=1) \n\n# Predicted Weibull survival curve for a lung cancer subject with\n#  ECOG score of 2\nlfit <- survreg(Surv(time, status) ~ ph.ecog, data=lung)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.survreg.penal",
 "category": "survivalパッケージ",
 "syntax": "predictsurvreg(object, newdata, type=c(\"response\", \"link\", \"lp\", \"linear\", \"terms\", \"quantile\", \"uquantile\"), se.fit=FALSE, terms=NULL, p=c(0.1, 0.9), na.action=na.pass, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Predicted Values for a `survreg' Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Draw figure 1 from Escobar and Meeker, 1992.\nfit <- survreg(Surv(time,status) ~ age + I(age^2), data=stanford2, \n\tdist='lognormal') \nwith(stanford2, plot(age, time, xlab='Age', ylab='Days', \n\txlim=c(0,65), ylim=c(.1, 10^5), log='y', type='n'))\nwith(stanford2, points(age, time, pch=c(2,4)[status+1], cex=.7))\npred <- predict(fit, newdata=list(age=1:65), type='quantile', \n\t         p=c(.1, .5, .9)) \nmatlines(1:65, pred, lty=c(2,1,2), col=1) \n\n# Predicted Weibull survival curve for a lung cancer subject with\n#  ECOG score of 2\nlfit <- survreg(Surv(time, status) ~ ph.ecog, data=lung)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.aareg",
 "category": "survivalパッケージ",
 "syntax": "printaareg(x, maxtime, test=c(\"aalen\", \"nrisk\"),scale=1,...)",
 "description": "survival パッケージの関数で、公式見出しは「Print an aareg object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.aareg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.coxph",
 "category": "survivalパッケージ",
 "syntax": "printsummary.coxph(x, digits=max(getOption(\"digits\") - 3, 3), signif.stars = getOption(\"show.signif.stars\"), expand=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Print method for summary.coxph objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.summary.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.survexp",
 "category": "survivalパッケージ",
 "syntax": "printsummary.survexp(x, digits = max(options()$digits - 4, 3), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Print Survexp Summary」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.summary.survexp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.survfit",
 "category": "survivalパッケージ",
 "syntax": "printsummary.survfit(x, digits = max(options() $digits-4, 3), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Print Survfit Summary」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.summary.survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.survfit",
 "category": "survivalパッケージ",
 "syntax": "printsurvfit(x, scale=1, digits = max(options()$digits - 4,3), print.rmean=getOption(\"survfit.print.rmean\"), rmean = getOption('survfit.rmean'),...)",
 "description": "survival パッケージの関数で、公式見出しは「Print a Short Summary of a Survival Curve」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pseudo",
 "category": "survivalパッケージ",
 "syntax": "pseudo(fit, times, type, addNA=TRUE, data.frame=FALSE, minus1=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Pseudo values for survival.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- survfit(Surv(time, status) ~ 1, data=lung)\nyhat <- pseudo(fit1, times=c(365, 730))\ndim(yhat)\nlfit <- lm(yhat[,1] ~ ph.ecog + age + sex, data=lung)\n\n# Restricted Mean Time in State (RMST) \nrms <- pseudo(fit1, times= 730, type='RMST') # 2 years\nrfit <- lm(rms ~ ph.ecog + sex, data=lung)\nrhat <- predict(rfit, newdata=expand.grid(ph.ecog=0:3, sex=1:2), se.fit=TRUE)\n# print it out nicely\ntemp1 <- cbind(matrix(rhat$fit, 4,2))\ntemp2 <- cbind(matrix(rhat$se.fit, 4, 2))\ntemp3 <- cbind(temp1[,1], temp2[,1], temp1[,2], temp2[,2])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pspline",
 "category": "survivalパッケージ",
 "syntax": "pspline(x, df=4, theta, nterm=2.5 * df, degree=3, eps=0.1, method, Boundary.knots=range(x), intercept=FALSE, penalty=TRUE, combine, ...) psplineinverse(x)",
 "description": "survival パッケージの関数で、公式見出しは「Smoothing splines using a pspline basis」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "lfit6 <- survreg(Surv(time, status)~pspline(age, df=2), lung)\nplot(lung$age, predict(lfit6), xlab='Age', ylab=\"Spline prediction\")\ntitle(\"Cancer Data\")\nfit0 <- coxph(Surv(time, status) ~ ph.ecog + age, lung)\nfit1 <- coxph(Surv(time, status) ~ ph.ecog + pspline(age,3), lung)\nfit3 <- coxph(Surv(time, status) ~ ph.ecog + pspline(age,8), lung)\nfit0\nfit1\nfit3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "psplineinverse",
 "category": "survivalパッケージ",
 "syntax": "pspline(x, df=4, theta, nterm=2.5 * df, degree=3, eps=0.1, method, Boundary.knots=range(x), intercept=FALSE, penalty=TRUE, combine, ...) psplineinverse(x)",
 "description": "survival パッケージの関数で、公式見出しは「Smoothing splines using a pspline basis」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "lfit6 <- survreg(Surv(time, status)~pspline(age, df=2), lung)\nplot(lung$age, predict(lfit6), xlab='Age', ylab=\"Spline prediction\")\ntitle(\"Cancer Data\")\nfit0 <- coxph(Surv(time, status) ~ ph.ecog + age, lung)\nfit1 <- coxph(Surv(time, status) ~ ph.ecog + pspline(age,3), lung)\nfit3 <- coxph(Surv(time, status) ~ ph.ecog + pspline(age,8), lung)\nfit0\nfit1\nfit3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pyears",
 "category": "survivalパッケージ",
 "syntax": "pyears(formula, data, weights, subset, na.action, rmap, ratetable, scale=365.25, expect=c('event', 'pyears'), model=FALSE, x=FALSE, y=FALSE, data.frame=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Person Years」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Look at progression rates jointly by calendar date and age\n# \ntemp.yr  <- tcut(mgus$dxyr, 55:92, labels=as.character(55:91)) \ntemp.age <- tcut(mgus$age, 34:101, labels=as.character(34:100))\nptime <- ifelse(is.na(mgus$pctime), mgus$futime, mgus$pctime)\npstat <- ifelse(is.na(mgus$pctime), 0, 1)\npfit <- pyears(Surv(ptime/365.25, pstat) ~ temp.yr + temp.age + sex,  mgus,\n     data.frame=TRUE) \n# Turn the factor back into numerics for regression\ntdata <- pfit$data\ntdata$age <- as.numeric(as.character(tdata$temp.age))\ntdata$year<- as.numeric(as.character(tdata$temp.yr))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quantile.survfit",
 "category": "survivalパッケージ",
 "syntax": "quantilesurvfit(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) quantilesurvfitms(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) mediansurvfit(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Quantiles from a survfit object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status) ~ ph.ecog, data=lung)\nquantile(fit)\n\ncfit <- coxph(Surv(time, status) ~ age + strata(ph.ecog), data=lung)\ncsurv<- survfit(cfit, newdata=data.frame(age=c(40, 60, 80)),\n                  conf.type =\"none\")\ntemp <- quantile(csurv, 1:5/10)\ntemp[2,3,]  # quantiles for second level of ph.ecog, age=80\nquantile(csurv[2,3], 1:5/10)  # quantiles of a single curve, same result",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quantile.survfitms",
 "category": "survivalパッケージ",
 "syntax": "quantilesurvfit(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) quantilesurvfitms(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) mediansurvfit(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Quantiles from a survfit object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status) ~ ph.ecog, data=lung)\nquantile(fit)\n\ncfit <- coxph(Surv(time, status) ~ age + strata(ph.ecog), data=lung)\ncsurv<- survfit(cfit, newdata=data.frame(age=c(40, 60, 80)),\n                  conf.type =\"none\")\ntemp <- quantile(csurv, 1:5/10)\ntemp[2,3,]  # quantiles for second level of ph.ecog, age=80\nquantile(csurv[2,3], 1:5/10)  # quantiles of a single curve, same result",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "median.survfit",
 "category": "survivalパッケージ",
 "syntax": "quantilesurvfit(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) quantilesurvfitms(x, probs = c(0.25, 0.5, 0.75), conf.int = TRUE, scale, tolerance= sqrt(.Machine$double.eps), ...) mediansurvfit(x, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Quantiles from a survfit object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status) ~ ph.ecog, data=lung)\nquantile(fit)\n\ncfit <- coxph(Surv(time, status) ~ age + strata(ph.ecog), data=lung)\ncsurv<- survfit(cfit, newdata=data.frame(age=c(40, 60, 80)),\n                  conf.type =\"none\")\ntemp <- quantile(csurv, 1:5/10)\ntemp[2,3,]  # quantiles for second level of ph.ecog, age=80\nquantile(csurv[2,3], 1:5/10)  # quantiles of a single curve, same result",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ratetable",
 "category": "survivalパッケージ",
 "syntax": "ratetable(...)",
 "description": "survival パッケージの関数で、公式見出しは「Allow ratetable() terms in a model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "ratetable",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ratetableDate",
 "category": "survivalパッケージ",
 "syntax": "ratetableDate(x)",
 "description": "survival パッケージの関数で、公式見出しは「Convert date objects to ratetable form」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "ratetableDate",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rats",
 "category": "survivalパッケージ",
 "syntax": "rats data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Rat treatment data from Mantel et al」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rats",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rats2",
 "category": "survivalパッケージ",
 "syntax": "rats2 data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Rat data from Gail et al.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "rats2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "reliability",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "capacitor",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cracks",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "genfan",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ifluid",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "imotor",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "turbine",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "valveSeat",
 "category": "survivalパッケージ",
 "syntax": "data(reliability, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Reliability data sets」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg(Surv(time, status) ~ temperature + voltage, capacitor)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.coxph.penal",
 "category": "survivalパッケージ",
 "syntax": "residualscoxph(object, type=c(\"martingale\", \"deviance\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\",\"partial\"), collapse=FALSE, weighted= (type %in% c(\"dfbeta\", \"dfbetas\")), ...) residualscoxphms(object, type=c(\"martingale\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\"), collapse=FALSE, weighted= FALSE, ...) residualscoxph.null(object, type=c(\"martingale\", \"deviance\",\"score\",\"schoenfeld\"), collapse=FALSE, weighted= FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Calculate Residuals for a `coxph' Fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": " fit <- coxph(Surv(start, stop, event) ~ (age + surgery)* transplant,\n               data=heart)\n mresid <- resid(fit, collapse=heart$id)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.coxph.null",
 "category": "survivalパッケージ",
 "syntax": "residualscoxph(object, type=c(\"martingale\", \"deviance\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\",\"partial\"), collapse=FALSE, weighted= (type %in% c(\"dfbeta\", \"dfbetas\")), ...) residualscoxphms(object, type=c(\"martingale\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\"), collapse=FALSE, weighted= FALSE, ...) residualscoxph.null(object, type=c(\"martingale\", \"deviance\",\"score\",\"schoenfeld\"), collapse=FALSE, weighted= FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Calculate Residuals for a `coxph' Fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": " fit <- coxph(Surv(start, stop, event) ~ (age + surgery)* transplant,\n               data=heart)\n mresid <- resid(fit, collapse=heart$id)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.coxph",
 "category": "survivalパッケージ",
 "syntax": "residualscoxph(object, type=c(\"martingale\", \"deviance\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\",\"partial\"), collapse=FALSE, weighted= (type %in% c(\"dfbeta\", \"dfbetas\")), ...) residualscoxphms(object, type=c(\"martingale\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\"), collapse=FALSE, weighted= FALSE, ...) residualscoxph.null(object, type=c(\"martingale\", \"deviance\",\"score\",\"schoenfeld\"), collapse=FALSE, weighted= FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Calculate Residuals for a `coxph' Fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": " fit <- coxph(Surv(start, stop, event) ~ (age + surgery)* transplant,\n               data=heart)\n mresid <- resid(fit, collapse=heart$id)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.coxphms",
 "category": "survivalパッケージ",
 "syntax": "residualscoxph(object, type=c(\"martingale\", \"deviance\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\",\"partial\"), collapse=FALSE, weighted= (type %in% c(\"dfbeta\", \"dfbetas\")), ...) residualscoxphms(object, type=c(\"martingale\", \"score\", \"schoenfeld\", \"dfbeta\", \"dfbetas\", \"scaledsch\"), collapse=FALSE, weighted= FALSE, ...) residualscoxph.null(object, type=c(\"martingale\", \"deviance\",\"score\",\"schoenfeld\"), collapse=FALSE, weighted= FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Calculate Residuals for a `coxph' Fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": " fit <- coxph(Surv(start, stop, event) ~ (age + surgery)* transplant,\n               data=heart)\n mresid <- resid(fit, collapse=heart$id)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.survfit",
 "category": "survivalパッケージ",
 "syntax": "residualssurvfit(object, times, type=\"pstate\", collapse, weighted=FALSE, method=1, ...)",
 "description": "survival パッケージの関数で、公式見出しは「IJ residuals from a survfit object.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survfit(Surv(time, status) ~ x, aml)\nresid(fit, times=c(24, 48), type=\"RMTS\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.survreg",
 "category": "survivalパッケージ",
 "syntax": "residualssurvreg(object, type=c(\"response\", \"deviance\",\"dfbeta\",\"dfbetas\", \"working\",\"ldcase\",\"ldresp\",\"ldshape\", \"matrix\"), rsigma=TRUE, collapse=FALSE, weighted=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Residuals for `survreg' Objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survreg(Surv(futime, death) ~ age + sex, mgus2)\nsummary(fit)   # age and sex are both important\n\nrr  <- residuals(fit, type='matrix')\nsum(rr[,1]) - with(mgus2, sum(log(futime[death==1]))) # loglik\n\nplot(mgus2$age, rr[,2], col= (1+mgus2$death)) # ldresp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.survreg.penal",
 "category": "survivalパッケージ",
 "syntax": "residualssurvreg(object, type=c(\"response\", \"deviance\",\"dfbeta\",\"dfbetas\", \"working\",\"ldcase\",\"ldresp\",\"ldshape\", \"matrix\"), rsigma=TRUE, collapse=FALSE, weighted=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Residuals for `survreg' Objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- survreg(Surv(futime, death) ~ age + sex, mgus2)\nsummary(fit)   # age and sex are both important\n\nrr  <- residuals(fit, type='matrix')\nsum(rr[,1]) - with(mgus2, sum(log(futime[death==1]))) # loglik\n\nplot(mgus2$age, rr[,2], col= (1+mgus2$death)) # ldresp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "retinopathy",
 "category": "survivalパッケージ",
 "syntax": "retinopathy data(retinopathy, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Diabetic Retinopathy」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph(Surv(futime, status) ~ type + trt, cluster= id, retinopathy)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rhDNase",
 "category": "survivalパッケージ",
 "syntax": "rhDNase data(rhDNase, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「rhDNASE data set」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Build the start-stop data set for analysis, and\n#  replicate line 2 of table 8.13 in the book\nfirst <- subset(rhDNase, !duplicated(id)) #first row for each subject\ndnase <- tmerge(first, first, id=id, tstop=as.numeric(end.dt -entry.dt))\n\n# Subjects whose fu ended during the 6 day window are the reason for\n#  this next line\ntemp.end <- with(rhDNase, pmin(ivstop+6, end.dt-entry.dt))\ndnase <- tmerge(dnase, rhDNase, id=id,\n                       infect=event(ivstart),\n                       end=  event(temp.end))\n# toss out the non-at-risk intervals, and extra variables",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ridge",
 "category": "survivalパッケージ",
 "syntax": "ridge(..., theta, df=nvar/2, eps=0.1, scale=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Ridge regression」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxph(Surv(futime, fustat) ~ rx + ridge(age, ecog.ps, theta=1),\n\t      ovarian)\n\nlfit0 <- survreg(Surv(time, status) ~1, lung)\nlfit1 <- survreg(Surv(time, status) ~ age + ridge(ph.ecog, theta=5), lung)\nlfit2 <- survreg(Surv(time, status) ~ sex + ridge(age, ph.ecog, theta=1), lung)\nlfit3 <- survreg(Surv(time, status) ~ sex + age + ph.ecog, lung)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rotterdam",
 "category": "survivalパッケージ",
 "syntax": "rotterdam data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Breast cancer data set used in Royston and Altman (2013)」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# liberal definition of rfs (count later deaths)\nrfs  <- pmax(rotterdam$recur, rotterdam$death)\nrfstime <- with(rotterdam, ifelse(recur==1, rtime, dtime))\nfit1 <- coxph(Surv(rfstime, rfs) ~ pspline(age) + meno + size + \n        pspline(nodes) + er,  data = rotterdam)\n\n# conservative (no deaths after last fu for recurrence)\nignore <- with(rotterdam, recur ==0 & death==1 & rtime < dtime)\ntable(ignore)\nrfs2 <- with(rotterdam, ifelse(recur==1 | ignore, recur, death))\nrfstime2 <- with(rotterdam, ifelse(recur==1 | ignore, rtime, dtime))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "royston",
 "category": "survivalパッケージ",
 "syntax": "royston(fit, newdata, ties = TRUE, adjust = FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Royston's D for a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# An example used in Royston and Sauerbrei\npbc2 <- na.omit(pbc)  # no missing values\ncfit <- coxph(Surv(time, status==2) ~ age + log(bili) + edema + albumin +\n                   stage + copper, data=pbc2, ties=\"breslow\")\nroyston(cfit)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rttright",
 "category": "survivalパッケージ",
 "syntax": "rttright(formula, data, weights, subset, na.action, times, id, timefix = TRUE, renorm= TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute redistribute-to-the-right weights」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "afit <- survfit(Surv(time, status) ~1, data=aml)\nrwt  <- rttright(Surv(time, status) ~1, data=aml)\n\n# Reproduce a Kaplan-Meier\nindex <- order(aml$time)\ncdf <- cumsum(rwt[index])  # weighted CDF\ncdf <- cdf[!duplicated(aml$time[index], fromLast=TRUE)]  # remove duplicate times\ncbind(time=afit$time, KM= afit$surv, RTTR= 1-cdf)\n\n# Hormonal patients have a diffent censoring pattern\nwt2 <- rttright(Surv(dtime, death) ~ hormon, rotterdam, times= 365*c(3, 5))\ndim(wt2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stanford2",
 "category": "survivalパッケージ",
 "syntax": "stanford2",
 "description": "survival パッケージの関数で、公式見出しは「More Stanford Heart Transplant data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "stanford2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "statefig",
 "category": "survivalパッケージ",
 "syntax": "statefig(layout, connect, margin = 0.03, box = TRUE, cex = 1, col = 1, lwd=1, lty=1, bcol=col, acol=col, alwd=lwd, alty=lty, offset=0)",
 "description": "survival パッケージの関数で、公式見出しは「Draw a state space figure.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Draw a simple competing risks figure\nstates <- c(\"Entry\", \"Complete response\", \"Relapse\", \"Death\")\nconnect <- matrix(0, 4, 4, dimnames=list(states, states))\nconnect[1, -1] <- c(1.1, 1, 0.9)\nstatefig(c(1, 3), connect)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strata",
 "category": "survivalパッケージ",
 "syntax": "strata(..., na.group=FALSE, shortlabel, sep=', ')",
 "description": "survival パッケージの関数で、公式見出しは「Identify Stratification Variables」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "a <- factor(rep(1:3,4), labels=c(\"low\", \"medium\", \"high\"))\nb <- factor(rep(1:4,3))\nlevels(strata(b))\nlevels(strata(a,b,shortlabel=TRUE))\n\ncoxph(Surv(futime, fustat) ~ age + strata(rx), data=ovarian)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.aareg",
 "category": "survivalパッケージ",
 "syntax": "summaryaareg(object, maxtime, test=c(\"aalen\", \"nrisk\"), scale=1,...)",
 "description": "survival パッケージの関数で、公式見出しは「Summarize an aareg fit」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "afit <- aareg(Surv(time, status) ~ age + sex + ph.ecog, data=lung,\n     dfbeta=TRUE)\nsummary(afit)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.coxph",
 "category": "survivalパッケージ",
 "syntax": "summarycoxph(object, conf.int=0.95, scale=1,...)",
 "description": "survival パッケージの関数で、公式見出しは「Summary method for Cox models」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit <- coxph(Surv(time, status) ~ age + sex, lung) \nsummary(fit)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pyears",
 "category": "survivalパッケージ",
 "syntax": "summarypyears(object, header = TRUE, call = header, n = TRUE, event = TRUE, pyears = TRUE, expected = TRUE, rate = FALSE, rr =expected, ci.r = FALSE, ci.rr = FALSE, totals=FALSE, legend = TRUE, vline = FALSE, vertical= TRUE, nastring=\".\", conf.level = 0.95, scale = 1, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Summary function for pyears objecs」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "summary.pyears",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.survexp",
 "category": "survivalパッケージ",
 "syntax": "summarysurvexp(object, times, scale = 1, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Summary function for a survexp object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "summary.survexp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.survfit",
 "category": "survivalパッケージ",
 "syntax": "summarysurvfit(object, times, censored=FALSE, scale=1, extend=FALSE, rmean=getOption('survfit.rmean'), ...)",
 "description": "survival パッケージの関数で、公式見出しは「Summary of a Survival Curve」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "summary( survfit( Surv(futime, fustat)~1, data=ovarian))\nsummary( survfit( Surv(futime, fustat)~rx, data=ovarian))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survSplit",
 "category": "survivalパッケージ",
 "syntax": "survSplit(formula, data, subset, na.action=na.pass, cut, start=\"tstart\", id, zero=0, episode, end=\"tstop\", event=\"event\")",
 "description": "survival パッケージの関数で、公式見出しは「Split a survival data set at specified times」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- coxph(Surv(time, status) ~ karno + age + trt, veteran)\nplot(cox.zph(fit1)[1])\n# a cox.zph plot of the data suggests that the effect of Karnofsky score\n#  begins to diminish by 60 days and has faded away by 120 days.\n# Fit a model with separate coefficients for the three intervals.\n#\nvet2 <- survSplit(Surv(time, status) ~., veteran,\n                   cut=c(60, 120), episode =\"timegroup\")\nfit2 <- coxph(Surv(tstart, time, status) ~ karno* strata(timegroup) +\n                age + trt, data= vet2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survcheck",
 "category": "survivalパッケージ",
 "syntax": "survcheck(formula, data, subset, na.action, id, istate, istate0=\"(s0)\", timefix=TRUE,...)",
 "description": "survival パッケージの関数で、公式見出しは「Checks of a survival data set」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survcheck",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survcondense",
 "category": "survivalパッケージ",
 "syntax": "survcondense(formula, data, subset, weights, na.action= na.pass, id, start = \"tstart\", end = \"tstop\", event = \"event\")",
 "description": "survival パッケージの関数で、公式見出しは「Shorten a (time1, time2) survival dataset」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "dim(aml)\ntest1 <- survSplit(Surv(time, status) ~ ., data=aml, \n                   cut=c(10, 20, 30), id=\"newid\")\ndim(test1)\n\n# remove the added rows\ntest2 <- survcondense(Surv(tstart, time, status) ~ x, test1, id=newid)\ndim(test2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survdiff",
 "category": "survivalパッケージ",
 "syntax": "survdiff(formula, data, subset, na.action, rho=0, timefix=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Test Survival Curve Differences」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "## Two-sample test\nsurvdiff(Surv(futime, fustat) ~ rx,data=ovarian)\n\n## Stratified 7-sample test\n\nsurvdiff(Surv(time, status) ~ pat.karno + strata(inst), data=lung)\n\n## Expected survival for heart transplant patients based on\n## US mortality tables\nexpect <- survexp(futime ~ 1, data=jasa, cohort=FALSE,\n                  rmap= list(age=(accept.dt - birth.dt), sex=1, year=accept.dt),\n                  ratetable=survexp.us)\n## actual survival is much worse (no surprise)\nsurvdiff(Surv(jasa$futime, jasa$fustat) ~ offset(expect))\n\n# The free light chain data set is close to the population.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.survdiff",
 "category": "survivalパッケージ",
 "syntax": "survdiff(formula, data, subset, na.action, rho=0, timefix=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「Test Survival Curve Differences」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "## Two-sample test\nsurvdiff(Surv(futime, fustat) ~ rx,data=ovarian)\n\n## Stratified 7-sample test\n\nsurvdiff(Surv(time, status) ~ pat.karno + strata(inst), data=lung)\n\n## Expected survival for heart transplant patients based on\n## US mortality tables\nexpect <- survexp(futime ~ 1, data=jasa, cohort=FALSE,\n                  rmap= list(age=(accept.dt - birth.dt), sex=1, year=accept.dt),\n                  ratetable=survexp.us)\n## actual survival is much worse (no surprise)\nsurvdiff(Surv(jasa$futime, jasa$fustat) ~ offset(expect))\n\n# The free light chain data set is close to the population.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp",
 "category": "survivalパッケージ",
 "syntax": "survexp(formula, data, weights, subset, na.action, rmap, times, method=c(\"ederer\", \"hakulinen\", \"conditional\", \"individual.h\", \"individual.s\"), cohort=TRUE, conditional=FALSE, ratetable=survival::survexp.us, scale=1, se.fit, model=FALSE, x=FALSE, y=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Expected Survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# \n# Stanford heart transplant data\n#  We don't have sex in the data set, but know it to be nearly all males.\n# Estimate of conditional survival  \nfit1 <- survexp(futime ~ 1, rmap=list(sex=\"male\", year=accept.dt,   \n          age=(accept.dt-birth.dt)), method='conditional', data=jasa)\nsummary(fit1, times=1:10*182.5, scale=365) #expected survival by 1/2 years\n\n# Estimate of expected  survival stratified by prior surgery \nsurvexp(~ surgery, rmap= list(sex=\"male\", year=accept.dt,  \n\tage=(accept.dt-birth.dt)), method='ederer', data=jasa,\n        times=1:10 * 182.5) \n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.survexp",
 "category": "survivalパッケージ",
 "syntax": "survexp(formula, data, weights, subset, na.action, rmap, times, method=c(\"ederer\", \"hakulinen\", \"conditional\", \"individual.h\", \"individual.s\"), cohort=TRUE, conditional=FALSE, ratetable=survival::survexp.us, scale=1, se.fit, model=FALSE, x=FALSE, y=FALSE)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Expected Survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# \n# Stanford heart transplant data\n#  We don't have sex in the data set, but know it to be nearly all males.\n# Estimate of conditional survival  \nfit1 <- survexp(futime ~ 1, rmap=list(sex=\"male\", year=accept.dt,   \n          age=(accept.dt-birth.dt)), method='conditional', data=jasa)\nsummary(fit1, times=1:10*182.5, scale=365) #expected survival by 1/2 years\n\n# Estimate of expected  survival stratified by prior surgery \nsurvexp(~ surgery, rmap= list(sex=\"male\", year=accept.dt,  \n\tage=(accept.dt-birth.dt)), method='ederer', data=jasa,\n        times=1:10 * 182.5) \n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp.fit",
 "category": "survivalパッケージ",
 "syntax": "survexp.fit(group, x, y, times, death, ratetable)",
 "description": "survival パッケージの関数で、公式見出しは「Compute Expected Survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survexp.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp.object",
 "category": "survivalパッケージ",
 "syntax": "survexp.object",
 "description": "survival パッケージの関数で、公式見出しは「Expected Survival Curve Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survexp.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp.us",
 "category": "survivalパッケージ",
 "syntax": "data(survexp, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Census Data Sets for the Expected Survival and Person Years Functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survexp.uswhite <- survexp.usr[,,\"white\",]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp.usr",
 "category": "survivalパッケージ",
 "syntax": "data(survexp, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Census Data Sets for the Expected Survival and Person Years Functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survexp.uswhite <- survexp.usr[,,\"white\",]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survexp.mn",
 "category": "survivalパッケージ",
 "syntax": "data(survexp, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Census Data Sets for the Expected Survival and Person Years Functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survexp.uswhite <- survexp.usr[,,\"white\",]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit",
 "category": "survivalパッケージ",
 "syntax": "survfit(formula, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Create survival curves」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit.coxph",
 "category": "survivalパッケージ",
 "syntax": "survfitcoxph(formula, newdata, se.fit=TRUE, conf.int=.95, individual=FALSE, stype=2, ctype, conf.type=c(\"log\",\"log-log\",\"plain\",\"none\", \"logit\", \"arcsin\"), censor=TRUE, start.time, id, influence=FALSE, na.action=na.pass, type, ...) survfitcoxphms(formula, newdata, se.fit=FALSE, conf.int=.95, individual=FALSE, stype=2, ctype, conf.type=c(\"log\",\"log-log\",\"plain\",\"none\", \"logit\", \"arcsin\"), censor=TRUE, start.time, id, influence=FALSE, na.action=na.pass, type, p0=NULL, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute a Survival Curve from a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfit.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit.coxphms",
 "category": "survivalパッケージ",
 "syntax": "survfitcoxph(formula, newdata, se.fit=TRUE, conf.int=.95, individual=FALSE, stype=2, ctype, conf.type=c(\"log\",\"log-log\",\"plain\",\"none\", \"logit\", \"arcsin\"), censor=TRUE, start.time, id, influence=FALSE, na.action=na.pass, type, ...) survfitcoxphms(formula, newdata, se.fit=FALSE, conf.int=.95, individual=FALSE, stype=2, ctype, conf.type=c(\"log\",\"log-log\",\"plain\",\"none\", \"logit\", \"arcsin\"), censor=TRUE, start.time, id, influence=FALSE, na.action=na.pass, type, p0=NULL, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute a Survival Curve from a Cox model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfit.coxphms",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit.formula",
 "category": "survivalパッケージ",
 "syntax": "survfitformula(formula, data, weights, subset, na.action, stype=1, ctype=1, id, cluster, robust, istate, timefix=TRUE, etype, model=FALSE, error, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute a Survival Curve for Censored Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "#fit a Kaplan-Meier and plot it \nfit <- survfit(Surv(time, status) ~ x, data = aml) \nplot(fit, lty = 2:3) \nlegend(100, .8, c(\"Maintained\", \"Nonmaintained\"), lty = 2:3) \n\n#fit a Cox proportional hazards model and plot the  \n#predicted survival for a 60 year old \nfit <- coxph(Surv(futime, fustat) ~ age, data = ovarian) \nplot(survfit(fit, newdata=data.frame(age=60)),\n     xscale=365.25, xlab = \"Years\", ylab=\"Survival\") \n\n# Here is the data set from Turnbull\n#  There are no interval censored subjects, only left-censored (status=3),\n#  right-censored (status 0) and observed events (status 1)\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.survfit",
 "category": "survivalパッケージ",
 "syntax": "survfitformula(formula, data, weights, subset, na.action, stype=1, ctype=1, id, cluster, robust, istate, timefix=TRUE, etype, model=FALSE, error, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Compute a Survival Curve for Censored Data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "#fit a Kaplan-Meier and plot it \nfit <- survfit(Surv(time, status) ~ x, data = aml) \nplot(fit, lty = 2:3) \nlegend(100, .8, c(\"Maintained\", \"Nonmaintained\"), lty = 2:3) \n\n#fit a Cox proportional hazards model and plot the  \n#predicted survival for a 60 year old \nfit <- coxph(Surv(futime, fustat) ~ age, data = ovarian) \nplot(survfit(fit, newdata=data.frame(age=60)),\n     xscale=365.25, xlab = \"Years\", ylab=\"Survival\") \n\n# Here is the data set from Turnbull\n#  There are no interval censored subjects, only left-censored (status=3),\n#  right-censored (status 0) and observed events (status 1)\n#",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit.matrix",
 "category": "survivalパッケージ",
 "syntax": "survfitmatrix(formula, p0, method = c(\"discrete\", \"matexp\"), start.time, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Create Aalen-Johansen estimates of multi-state survival from\n  a matrix of hazards.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "etime <- with(mgus2, ifelse(pstat==0, futime, ptime))\nevent <- with(mgus2, ifelse(pstat==0, 2*death, 1))\nevent <- factor(event, 0:2, labels=c(\"censor\", \"pcm\", \"death\"))\n\ncfit1 <- coxph(Surv(etime, event==\"pcm\") ~ age + sex, mgus2)\ncfit2 <- coxph(Surv(etime, event==\"death\") ~ age + sex, mgus2)\n\n# predicted competing risk curves for a 72 year old with mspike of 1.2\n# (median values), male and female.\n# The survfit call is a bit faster without standard errors.\nnewdata <- expand.grid(sex=c(\"F\", \"M\"), age=72, mspike=1.2)\n\nAJmat <- matrix(list(), 3,3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit.object",
 "category": "survivalパッケージ",
 "syntax": "survfit.object",
 "description": "survival パッケージの関数で、公式見出しは「Survival Curve Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfit.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfitms.object",
 "category": "survivalパッケージ",
 "syntax": "survfitms.object",
 "description": "survival パッケージの関数で、公式見出しは「Survival Curve Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfitms.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfit0",
 "category": "survivalパッケージ",
 "syntax": "survfit0(x, start.time=0)",
 "description": "survival パッケージの関数で、公式見出しは「Convert the format of a survfit object.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfit0",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfitcoxph.fit",
 "category": "survivalパッケージ",
 "syntax": "survfitcoxph.fit(y, x, wt, x2, risk, newrisk, strata, se.fit, survtype, vartype, varmat, id, y2, strata2, unlist=TRUE)",
 "description": "survival パッケージの関数で、公式見出しは「A direct interface to the `computational engine' of survfit.coxph」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfitcoxph.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survival-deprecated",
 "category": "survivalパッケージ",
 "syntax": "survConcordance(formula, data, weights, subset, na.action) # use concordance survConcordance.fit(y, x, strata, weight) # use concordancefit",
 "description": "survival パッケージの関数で、公式見出しは「Deprecated functions in package survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survival-deprecated",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survConcordance",
 "category": "survivalパッケージ",
 "syntax": "survConcordance(formula, data, weights, subset, na.action) # use concordance survConcordance.fit(y, x, strata, weight) # use concordancefit",
 "description": "survival パッケージの関数で、公式見出しは「Deprecated functions in package survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survConcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survConcordance.fit",
 "category": "survivalパッケージ",
 "syntax": "survConcordance(formula, data, weights, subset, na.action) # use concordance survConcordance.fit(y, x, strata, weight) # use concordancefit",
 "description": "survival パッケージの関数で、公式見出しは「Deprecated functions in package survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survConcordance.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survival-internal",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survival-internal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "agexact.fit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "agexact.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.matrix.ratetable",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "as.matrix.ratetable",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxpenal.df",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxpenal.df",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coxpenal.fit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coxpenal.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.na.coxph.penalty",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "is.na.coxph.penalty",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "match.ratetable",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "match.ratetable",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfitCI",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfitCI",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfitKM",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfitKM",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survfitTurnbull",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survfitTurnbull",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survreg.fit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survpenal.fit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survpenal.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survdiff.fit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survdiff.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.coxph.penalty",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "help(\"[.coxph.penalty\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.survfit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "coef.survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vcov.survfit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "vcov.survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "confint.survfit",
 "category": "survivalパッケージ",
 "syntax": "survreg.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, parms = NULL,assign) survpenal.fit(x, y, weights, offset, init, controlvals, dist, scale = 0, nstrat = 1, strata, pcols, pattr, assign, parms = NULL) survdiff.fit(y, x, strat, rho = 0) match.ratetable(R, ratetable) as.matrixratetable(x, ...) is.nacoxph.penalty(x) coxpenal.df(hmat, hinv, fdiag, assign.list, ptype, nvar, pen1, pen2, sparse) coxpenal.fit(x, y, strata, offset, init, control, weights, method...",
 "description": "survival パッケージの関数で、公式見出しは「Internal survival functions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "confint.survfit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survobrien",
 "category": "survivalパッケージ",
 "syntax": "survobrien(formula, data, subset, na.action, transform)",
 "description": "survival パッケージの関数で、公式見出しは「O'Brien's Test for Association of a Single Variable with Survival」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "xx <- survobrien(Surv(futime, fustat) ~ age + factor(rx) + I(ecog.ps), \n\t\t\t       data=ovarian) \ncoxph(Surv(time, status) ~ age + strata(.strata.), data=xx)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survreg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "model.frame.survreg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "labels.survreg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.survreg.penal",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.survreg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survReg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.survreg",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.survreglist",
 "category": "survivalパッケージ",
 "syntax": "survreg(formula, data, weights, subset, na.action, dist=\"weibull\", init=NULL, scale=0, control,parms=NULL,model=FALSE, x=FALSE, y=TRUE, robust=FALSE, cluster, score=FALSE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Regression for a Parametric Survival Model」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# Fit an exponential model: the two fits are the same\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian, dist='weibull',\n                                    scale=1)\nsurvreg(Surv(futime, fustat) ~ ecog.ps + rx, ovarian,\n        dist=\"exponential\")\n\n#\n# A model with different baseline survival shapes for two groups, i.e.,\n#   two different scale parameters\nsurvreg(Surv(time, status) ~ ph.ecog + age + strata(sex), lung)\n\n# There are multiple ways to parameterize a Weibull distribution. The survreg \n# function embeds it in a general location-scale family, which is a ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survreg.control",
 "category": "survivalパッケージ",
 "syntax": "survreg.control(maxiter=30, rel.tolerance=1e-09, toler.chol=1e-10, iter.max, debug=0, outer.max=10)",
 "description": "survival パッケージの関数で、公式見出しは「Package options for survreg and coxph」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg.control",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survreg.distributions",
 "category": "survivalパッケージ",
 "syntax": "survreg.distributions",
 "description": "survival パッケージの関数で、公式見出しは「Parametric Survival Distributions」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# time transformation\nsurvreg(Surv(time, status) ~ ph.ecog + sex, dist='weibull', data=lung)\n# change the transformation to work in years\n# intercept changes by log(365), everything else stays the same\nmy.weibull <- survreg.distributions$weibull\nmy.weibull$trans <- function(y) log(y/365)\nmy.weibull$itrans <- function(y) 365*exp(y)\nsurvreg(Surv(time, status) ~ ph.ecog + sex, lung, dist=my.weibull)\n\n# Weibull parametrisation\ny<-rweibull(1000, shape=2, scale=5)\nsurvreg(Surv(y)~1, dist=\"weibull\")\n# survreg scale parameter maps to 1/shape, linear predictor to log(scale)\n\n# Cauchy fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survreg.object",
 "category": "survivalパッケージ",
 "syntax": "survreg.object",
 "description": "survival パッケージの関数で、公式見出しは「Parametric Survival Model Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "survreg.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.survreg",
 "category": "survivalパッケージ",
 "syntax": "print.survreg",
 "description": "survival パッケージの関数で、公式見出しは「Parametric Survival Model Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "print.survreg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.survreg",
 "category": "survivalパッケージ",
 "syntax": "summary.survreg",
 "description": "survival パッケージの関数で、公式見出しは「Parametric Survival Model Object」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "summary.survreg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "survregDtest",
 "category": "survivalパッケージ",
 "syntax": "survregDtest(dlist, verbose = F)",
 "description": "survival パッケージの関数で、公式見出しは「Verify a survreg distribution」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# An invalid distribution (it should have \"init =\" on line 2)\n#  surveg would give an error message",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tcut",
 "category": "survivalパッケージ",
 "syntax": "tcut(x, breaks, labels, scale=1) levelstcut(x)",
 "description": "survival パッケージの関数で、公式見出しは「Factors for person-year calculations」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# For pyears, all time variable need to be on the same scale; but\n# futime is in months and age is in years\ntest <- mgus2\ntest$years <- test$futime/30.5   # follow-up in years\n\n# first grouping based on years from starting age (= current age)\n# second based on years since enrollment (all start at 0)\ntest$agegrp <- tcut(test$age, c(0,60, 70, 80, 100), \n                     c(\"<=60\", \"60-70\", \"70-80\", \">80\"))\ntest$fgrp  <- tcut(rep(0, nrow(test)), c(0, 1, 5, 10, 100),\n                   c(\"0-1yr\", \"1-5yr\", \"5-10yr\", \">10yr\"))\n\n# death rates per 1000, by age group",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.tcut",
 "category": "survivalパッケージ",
 "syntax": "tcut(x, breaks, labels, scale=1) levelstcut(x)",
 "description": "survival パッケージの関数で、公式見出しは「Factors for person-year calculations」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# For pyears, all time variable need to be on the same scale; but\n# futime is in months and age is in years\ntest <- mgus2\ntest$years <- test$futime/30.5   # follow-up in years\n\n# first grouping based on years from starting age (= current age)\n# second based on years since enrollment (all start at 0)\ntest$agegrp <- tcut(test$age, c(0,60, 70, 80, 100), \n                     c(\"<=60\", \"60-70\", \"70-80\", \">80\"))\ntest$fgrp  <- tcut(rep(0, nrow(test)), c(0, 1, 5, 10, 100),\n                   c(\"0-1yr\", \"1-5yr\", \"5-10yr\", \">10yr\"))\n\n# death rates per 1000, by age group",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levels.tcut",
 "category": "survivalパッケージ",
 "syntax": "tcut(x, breaks, labels, scale=1) levelstcut(x)",
 "description": "survival パッケージの関数で、公式見出しは「Factors for person-year calculations」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# For pyears, all time variable need to be on the same scale; but\n# futime is in months and age is in years\ntest <- mgus2\ntest$years <- test$futime/30.5   # follow-up in years\n\n# first grouping based on years from starting age (= current age)\n# second based on years since enrollment (all start at 0)\ntest$agegrp <- tcut(test$age, c(0,60, 70, 80, 100), \n                     c(\"<=60\", \"60-70\", \"70-80\", \">80\"))\ntest$fgrp  <- tcut(rep(0, nrow(test)), c(0, 1, 5, 10, 100),\n                   c(\"0-1yr\", \"1-5yr\", \"5-10yr\", \">10yr\"))\n\n# death rates per 1000, by age group",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tmerge",
 "category": "survivalパッケージ",
 "syntax": "tmerge(data1, data2, id,..., tstart, tstop, options)",
 "description": "survival パッケージの関数で、公式見出しは「Time based merge for survival data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# The pbc data set contains baseline data and follow-up status\n# for a set of subjects with primary biliary cirrhosis, while the\n# pbcseq data set contains repeated laboratory values for those\n# subjects.  \n# The first data set contains data on 312 subjects in a clinical trial plus\n# 106 that agreed to be followed off protocol, the second data set has data\n# only on the trial subjects.\ntemp <- subset(pbc, id <= 312, select=c(id:sex, stage)) # baseline data\npbc2 <- tmerge(temp, temp, id=id, endpt = event(time, status))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tobin",
 "category": "survivalパッケージ",
 "syntax": "tobin data(tobin, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Tobin's Tobit data」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "tfit <- survreg(Surv(durable, durable>0, type='left') ~age + quant,\n                data=tobin, dist='gaussian')\n\npredict(tfit,type=\"response\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "transplant",
 "category": "survivalパッケージ",
 "syntax": "transplant data(transplant, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Liver transplant waiting list」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "#since event is a factor, survfit creates competing risk curves\npfit <- survfit(Surv(futime, event) ~ abo, transplant)\npfit[,2]  #time to liver transplant, by blood type\nplot(pfit[,2], mark.time=FALSE, col=1:4, lwd=2, xmax=735,\n       xscale=30.5, xlab=\"Months\", ylab=\"Fraction transplanted\",\n       xaxt = 'n')\ntemp <- c(0, 6, 12, 18, 24)\naxis(1, temp*30.5, temp)\nlegend(450, .35, levels(transplant$abo), lty=1, col=1:4, lwd=2)\n\n# competing risks for type O\nplot(pfit[4,], xscale=30.5, xmax=735, col=1:3, lwd=2)\nlegend(450, .4, c(\"Death\", \"Transpant\", \"Withdrawal\"), col=1:3, lwd=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "udca",
 "category": "survivalパッケージ",
 "syntax": "udca udca2 data(udca, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Data from a trial of usrodeoxycholic acid」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# values found in table 8.3 of the book\nfit1 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage,\n          cluster =id , data=udca1)\nfit2 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage +\n          strata(endpoint), cluster=id,  data=udca2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "udca1",
 "category": "survivalパッケージ",
 "syntax": "udca udca2 data(udca, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Data from a trial of usrodeoxycholic acid」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# values found in table 8.3 of the book\nfit1 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage,\n          cluster =id , data=udca1)\nfit2 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage +\n          strata(endpoint), cluster=id,  data=udca2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "udca2",
 "category": "survivalパッケージ",
 "syntax": "udca udca2 data(udca, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Data from a trial of usrodeoxycholic acid」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "# values found in table 8.3 of the book\nfit1 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage,\n          cluster =id , data=udca1)\nfit2 <- coxph(Surv(futime, status) ~ trt + log(bili) + stage +\n          strata(endpoint), cluster=id,  data=udca2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "untangle.specials",
 "category": "survivalパッケージ",
 "syntax": "untangle.specials(tt, special, order=1)",
 "description": "survival パッケージの関数で、公式見出しは「Help Process the `specials' Argument of the `terms' Function.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "formula <- Surv(tt,ss) ~ x + z*strata(id)\ntms <- terms(formula, specials=\"strata\")\n## the specials attribute\nattr(tms, \"specials\")\n## main effects \nuntangle.specials(tms, \"strata\")\n## and interactions\nuntangle.specials(tms, \"strata\", order=1:2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "uspop2",
 "category": "survivalパッケージ",
 "syntax": "uspop2",
 "description": "survival パッケージの関数で、公式見出しは「Projected US Population」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "us50 <- uspop2[51:101,, \"2000\"]  #US 2000 population, 50 and over\nage <- as.integer(dimnames(us50)[[1]])\nsmat <- model.matrix( ~ factor(floor(age/5)) -1)\nustot <- t(smat) %*% us50  #totals by 5 year age groups\ntemp <- c(50,55, 60, 65, 70, 75, 80, 85, 90, 95)\ndimnames(ustot) <- list(c(paste(temp, temp+4, sep=\"-\"), \"100+\"),\n                         c(\"male\", \"female\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vcov.coxph",
 "category": "survivalパッケージ",
 "syntax": "vcovcoxph(object, complete=TRUE, ...) vcovsurvreg(object, complete=TRUE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Variance-covariance matrix」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "vcov.coxph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vcov.survreg",
 "category": "survivalパッケージ",
 "syntax": "vcovcoxph(object, complete=TRUE, ...) vcovsurvreg(object, complete=TRUE, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Variance-covariance matrix」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "vcov.survreg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "veteran",
 "category": "survivalパッケージ",
 "syntax": "veteran data(cancer, package=\"survival\")",
 "description": "survival パッケージの関数で、公式見出しは「Veterans' Administration Lung Cancer study」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "veteran",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xtfrm.Surv",
 "category": "survivalパッケージ",
 "syntax": "xtfrmSurv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Sorting order for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "test <- c(Surv(c(10, 9,9, 8,8,8,7,5,5,4), rep(1:0, 5)), Surv(6.2, NA))\ntest\nsort(test)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sort.Surv",
 "category": "survivalパッケージ",
 "syntax": "xtfrmSurv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Sorting order for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "test <- c(Surv(c(10, 9,9, 8,8,8,7,5,5,4), rep(1:0, 5)), Surv(6.2, NA))\ntest\nsort(test)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "order.Surv",
 "category": "survivalパッケージ",
 "syntax": "xtfrmSurv(x)",
 "description": "survival パッケージの関数で、公式見出しは「Sorting order for Surv objects」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "test <- c(Surv(c(10, 9,9, 8,8,8,7,5,5,4), rep(1:0, 5)), Surv(6.2, NA))\ntest\nsort(test)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yates",
 "category": "survivalパッケージ",
 "syntax": "yates(fit, term, population = c(\"data\", \"factorial\", \"sas\"), levels, test = c(\"global\", \"trend\", \"pairwise\"), predict = \"linear\", options, nsim = 200, method = c(\"direct\", \"sgtt\"))",
 "description": "survival パッケージの関数で、公式見出しは「Population prediction」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "fit1 <- lm(skips ~ Solder*Opening + Mask, data = solder)\nyates(fit1, ~Opening, population = \"factorial\")\n\nfit2 <- coxph(Surv(time, status) ~ factor(ph.ecog)*sex + age, lung)\nyates(fit2, ~ ph.ecog, predict=\"risk\")  # hazard ratio",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yates_setup",
 "category": "survivalパッケージ",
 "syntax": "yates_setup(fit, ...)",
 "description": "survival パッケージの関数で、公式見出しは「Method for adding new models to the yates function.」です。【未対応の理由】モデル適合・検定の結果オブジェクトを返すため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、結果の生成には数式（formula）・terms と適合・検定の計算が必要で、それらが未実装のため",
 "example": "yates_setup",
 "caution": "",
 "status": "unsupported"
}
];
