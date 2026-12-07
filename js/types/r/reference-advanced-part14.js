// 高度モード EXP2-X5：R 高度リファレンス項目 part14（E9 後回し分の
// 項目化：mgcv／lattice／grid）。母数は実 R 4.3.3 のヘルプ索引
// （tools::Rd_db のエイリアス）の実測。項目形式は E9（part11）と同一。
// 対応化した関数は functions-advanced-e10.js に実装し、実 R 4.3.3 との
// 差分照合で検証した（報告書 docs/audit/EXP2-X5.md）。
export const referenceAdvanced = [
 {
 "name": "betar",
 "category": "mgcvパッケージ",
 "syntax": "betar(theta = NULL, link = \"logit\",eps=.Machine$double.eps*100)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM beta regression family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Simulate some beta data...\nset.seed(3);n<-400\ndat <- gamSim(1,n=n)\nmu <- binomial()$linkinv(dat$f/4-2)\nphi <- .5\na <- mu*phi;b <- phi - a;\ndat$y <- rbeta(n,a,b) \n\nbm <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=betar(link=\"logit\"),data=dat)\n\nbm\nplot(bm,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "FFdes",
 "category": "mgcvパッケージ",
 "syntax": "FFdes(size=5,ccd=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Level 5 fractional factorial designs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  plot(rbind(0,FFdes(2,TRUE)),xlab=\"x\",ylab=\"y\",\n       col=c(2,1,1,1,1,4,4,4,4),pch=19,main=\"CCD\")\n  FFdes(5)\n  FFdes(5,TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "NCV",
 "category": "mgcvパッケージ",
 "syntax": "NCV",
 "description": "mgcv パッケージの関数で、公式見出しは「Neighbourhood Cross Validation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nnei.cor <- function(h,n) { ## construct nei structure\n  nei <- list(mi=1:n,i=1:n)\n  nei$m <- cumsum(c((h+1):(2*h+1),rep(2*h+1,n-2*h-2),(2*h+1):(h+1)))\n  k0 <- rep(0,0); if (h>0) for (i in 1:h) k0 <- c(k0,1:(h+i))\n  k1 <- n-k0[length(k0):1]+1\n  nei$k <- c(k0,1:(2*h+1)+rep(0:(n-2*h-1),each=2*h+1),k1)\n  nei\n}\nset.seed(1)\nn <- 500;sig <- .6\nx <- 0:(n-1)/(n-1)\nf <- sin(4*pi*x)*exp(-x*2)*5/2\ne <- rnorm(n,0,sig)\nfor (i in 2:n) e[i] <- 0.6*e[i-1] + e[i]\ny <- f + e ## autocorrelated data\nnei <- nei.cor(4,n) ## construct neighbourhoods to mitigate \nb0 <- gam(y~s(x,k=40)) ## GCV based fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrix(object,data) Predict.matrix2(object,data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction methods for smooth terms in a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# See smooth.construct examples",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix2",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrix(object,data) Predict.matrix2(object,data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction methods for smooth terms in a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# See smooth.construct examples",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.cr.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.cs.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.cyclic.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.pspline.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.tensor.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.tprs.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.ts.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.t2.smooth",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixcr.smooth(object, data) Predict.matrixcs.smooth(object, data) Predict.matrixcyclic.smooth(object, data) Predict.matrixpspline.smooth(object, data) Predict.matrixtensor.smooth(object, data) Predict.matrixtprs.smooth(object, data) Predict.matrixts.smooth(object, data) Predict.matrixt2.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Predict matrix method functions」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see smooth.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.soap.film",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixsoap.film(object,data) Predict.matrixsw(object,data) Predict.matrixsf(object,data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction matrix for soap film smooth」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## This is a lower level example. The basis and \n## penalties are obtained explicitly \n## and `magic' is used as the fitting routine...\n\nrequire(mgcv)\nset.seed(66)\n\n## create a boundary...\nfsb <- list(fs.boundary())\n\n## create some internal knots...\nknots <- data.frame(x=rep(seq(-.5,3,by=.5),4),\n                    y=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n\n## Simulate some fitting data, inside boundary...\nn<-1000\nx <- runif(n)*5-1;y<-runif(n)*2-1\nz <- fs.test(x,y,b=1)\nind <- inSide(fsb,x,y) ## remove outsiders\nz <- z[ind];x <- x[ind]; y <- y[ind] \nn <- length(z)\nz <- z + rnorm(n)*.3 ## add noise\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.sw",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixsoap.film(object,data) Predict.matrixsw(object,data) Predict.matrixsf(object,data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction matrix for soap film smooth」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## This is a lower level example. The basis and \n## penalties are obtained explicitly \n## and `magic' is used as the fitting routine...\n\nrequire(mgcv)\nset.seed(66)\n\n## create a boundary...\nfsb <- list(fs.boundary())\n\n## create some internal knots...\nknots <- data.frame(x=rep(seq(-.5,3,by=.5),4),\n                    y=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n\n## Simulate some fitting data, inside boundary...\nn<-1000\nx <- runif(n)*5-1;y<-runif(n)*2-1\nz <- fs.test(x,y,b=1)\nind <- inSide(fsb,x,y) ## remove outsiders\nz <- z[ind];x <- x[ind]; y <- y[ind] \nn <- length(z)\nz <- z + rnorm(n)*.3 ## add noise\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.sf",
 "category": "mgcvパッケージ",
 "syntax": "Predict.matrixsoap.film(object,data) Predict.matrixsw(object,data) Predict.matrixsf(object,data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction matrix for soap film smooth」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## This is a lower level example. The basis and \n## penalties are obtained explicitly \n## and `magic' is used as the fitting routine...\n\nrequire(mgcv)\nset.seed(66)\n\n## create a boundary...\nfsb <- list(fs.boundary())\n\n## create some internal knots...\nknots <- data.frame(x=rep(seq(-.5,3,by=.5),4),\n                    y=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n\n## Simulate some fitting data, inside boundary...\nn<-1000\nx <- runif(n)*5-1;y<-runif(n)*2-1\nz <- fs.test(x,y,b=1)\nind <- inSide(fsb,x,y) ## remove outsiders\nz <- z[ind];x <- x[ind]; y <- y[ind] \nn <- length(z)\nz <- z + rnorm(n)*.3 ## add noise\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rrank",
 "category": "mgcvパッケージ",
 "syntax": "Rrank(R,tol=.Machine$double.eps^.9)",
 "description": "mgcv パッケージの関数で、公式見出しは「Find rank of upper triangular matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  set.seed(0)\n  n <- 10;p <- 5\n  x <- runif(n*(p-1))\n  X <- matrix(c(x,x[1:n]),n,p)\n  qrx <- qr(X,LAPACK=TRUE)\n  Rrank(qr.R(qrx))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Sl.inirep",
 "category": "mgcvパッケージ",
 "syntax": "Sl.inirep(Sl,X,l,r,nt=1) Sl.initial.repara(Sl, X, inverse = FALSE, both.sides = TRUE, cov = TRUE, nt = 1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Re-parametrizing model matrix X」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Sl.inirep",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Sl.initial.repara",
 "category": "mgcvパッケージ",
 "syntax": "Sl.inirep(Sl,X,l,r,nt=1) Sl.initial.repara(Sl, X, inverse = FALSE, both.sides = TRUE, cov = TRUE, nt = 1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Re-parametrizing model matrix X」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Sl.initial.repara",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Sl.repara",
 "category": "mgcvパッケージ",
 "syntax": "Sl.repara(rp, X, inverse = FALSE, both.sides = TRUE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Applying re-parameterization from log-determinant of penalty matrix to\nmodel matrix.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Sl.repara",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Sl.setup",
 "category": "mgcvパッケージ",
 "syntax": "Sl.setup(G,cholesky=FALSE,no.repara=FALSE,sparse=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Setting up a list representing a block diagonal penalty matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "Sl.setup",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Tweedie",
 "category": "mgcvパッケージ",
 "syntax": "Tweedie(p=1, link = power(0)) tw(theta = NULL, link = \"log\",a=1.01,b=1.99)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM Tweedie families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3)\nn<-400\n## Simulate data...\ndat <- gamSim(1,n=n,dist=\"poisson\",scale=.2)\ndat$y <- rTweedie(exp(dat$f),p=1.3,phi=.5) ## Tweedie response\n\n## Fit a fixed p Tweedie, with wrong link ...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=Tweedie(1.25,power(.1)),\n         data=dat)\nplot(b,pages=1)\nprint(b)\n\n## Same by approximate REML...\nb1 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=Tweedie(1.25,power(.1)),\n          data=dat,method=\"REML\")\nplot(b1,pages=1)\nprint(b1)\n\n## estimate p as part of fitting\n\nb2 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=tw(),\n          data=dat,method=\"REML\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tw",
 "category": "mgcvパッケージ",
 "syntax": "Tweedie(p=1, link = power(0)) tw(theta = NULL, link = \"log\",a=1.01,b=1.99)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM Tweedie families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3)\nn<-400\n## Simulate data...\ndat <- gamSim(1,n=n,dist=\"poisson\",scale=.2)\ndat$y <- rTweedie(exp(dat$f),p=1.3,phi=.5) ## Tweedie response\n\n## Fit a fixed p Tweedie, with wrong link ...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=Tweedie(1.25,power(.1)),\n         data=dat)\nplot(b,pages=1)\nprint(b)\n\n## Same by approximate REML...\nb1 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=Tweedie(1.25,power(.1)),\n          data=dat,method=\"REML\")\nplot(b1,pages=1)\nprint(b1)\n\n## estimate p as part of fitting\n\nb2 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=tw(),\n          data=dat,method=\"REML\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "XWXd",
 "category": "mgcvパッケージ",
 "syntax": "XWXd(X,w,k,ks,ts,dt,v,qc,nthreads=1,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1, lt=NULL,rt=NULL) XWyd(X,w,y,k,ks,ts,dt,v,qc,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1,lt=NULL) Xbd(X,beta,k,ks,ts,dt,v,qc,drop=NULL,lt=NULL) diagXVXd(X,V,k,ks,ts,dt,v,qc,drop=NULL,nthreads=1,lt=NULL,rt=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Internal functions for discretized model matrix handling」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  library(mgcv);library(Matrix)\n  ## simulate some data creating a marginal matrix sequence...\n  set.seed(0);n <- 4000\n  dat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n  dat$x4 <- runif(n)\n  dat$y <- dat$y + 3*exp(dat$x4*15-5)/(1+exp(dat$x4*15-5))\n  dat$fac <- factor(sample(1:20,n,replace=TRUE))\n  G <- gam(y ~ te(x0,x2,k=5,bs=\"bs\",m=1)+s(x1)+s(x4)+s(x3,fac,bs=\"fs\"),\n           fit=FALSE,data=dat,discrete=TRUE)\n  p <- ncol(G$X)\n  ## create a sparse version...\n  Xs <- list(); r <- G$kd*0; off <- list()\n  for (i in 1:length(G$Xd)) Xs[[i]] <- as(G$Xd[[i]],\"dgCMatrix\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "XWyd",
 "category": "mgcvパッケージ",
 "syntax": "XWXd(X,w,k,ks,ts,dt,v,qc,nthreads=1,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1, lt=NULL,rt=NULL) XWyd(X,w,y,k,ks,ts,dt,v,qc,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1,lt=NULL) Xbd(X,beta,k,ks,ts,dt,v,qc,drop=NULL,lt=NULL) diagXVXd(X,V,k,ks,ts,dt,v,qc,drop=NULL,nthreads=1,lt=NULL,rt=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Internal functions for discretized model matrix handling」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  library(mgcv);library(Matrix)\n  ## simulate some data creating a marginal matrix sequence...\n  set.seed(0);n <- 4000\n  dat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n  dat$x4 <- runif(n)\n  dat$y <- dat$y + 3*exp(dat$x4*15-5)/(1+exp(dat$x4*15-5))\n  dat$fac <- factor(sample(1:20,n,replace=TRUE))\n  G <- gam(y ~ te(x0,x2,k=5,bs=\"bs\",m=1)+s(x1)+s(x4)+s(x3,fac,bs=\"fs\"),\n           fit=FALSE,data=dat,discrete=TRUE)\n  p <- ncol(G$X)\n  ## create a sparse version...\n  Xs <- list(); r <- G$kd*0; off <- list()\n  for (i in 1:length(G$Xd)) Xs[[i]] <- as(G$Xd[[i]],\"dgCMatrix\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Xbd",
 "category": "mgcvパッケージ",
 "syntax": "XWXd(X,w,k,ks,ts,dt,v,qc,nthreads=1,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1, lt=NULL,rt=NULL) XWyd(X,w,y,k,ks,ts,dt,v,qc,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1,lt=NULL) Xbd(X,beta,k,ks,ts,dt,v,qc,drop=NULL,lt=NULL) diagXVXd(X,V,k,ks,ts,dt,v,qc,drop=NULL,nthreads=1,lt=NULL,rt=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Internal functions for discretized model matrix handling」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  library(mgcv);library(Matrix)\n  ## simulate some data creating a marginal matrix sequence...\n  set.seed(0);n <- 4000\n  dat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n  dat$x4 <- runif(n)\n  dat$y <- dat$y + 3*exp(dat$x4*15-5)/(1+exp(dat$x4*15-5))\n  dat$fac <- factor(sample(1:20,n,replace=TRUE))\n  G <- gam(y ~ te(x0,x2,k=5,bs=\"bs\",m=1)+s(x1)+s(x4)+s(x3,fac,bs=\"fs\"),\n           fit=FALSE,data=dat,discrete=TRUE)\n  p <- ncol(G$X)\n  ## create a sparse version...\n  Xs <- list(); r <- G$kd*0; off <- list()\n  for (i in 1:length(G$Xd)) Xs[[i]] <- as(G$Xd[[i]],\"dgCMatrix\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "diagXVXd",
 "category": "mgcvパッケージ",
 "syntax": "XWXd(X,w,k,ks,ts,dt,v,qc,nthreads=1,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1, lt=NULL,rt=NULL) XWyd(X,w,y,k,ks,ts,dt,v,qc,drop=NULL,ar.stop=-1,ar.row=-1,ar.w=-1,lt=NULL) Xbd(X,beta,k,ks,ts,dt,v,qc,drop=NULL,lt=NULL) diagXVXd(X,V,k,ks,ts,dt,v,qc,drop=NULL,nthreads=1,lt=NULL,rt=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Internal functions for discretized model matrix handling」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  library(mgcv);library(Matrix)\n  ## simulate some data creating a marginal matrix sequence...\n  set.seed(0);n <- 4000\n  dat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n  dat$x4 <- runif(n)\n  dat$y <- dat$y + 3*exp(dat$x4*15-5)/(1+exp(dat$x4*15-5))\n  dat$fac <- factor(sample(1:20,n,replace=TRUE))\n  G <- gam(y ~ te(x0,x2,k=5,bs=\"bs\",m=1)+s(x1)+s(x4)+s(x3,fac,bs=\"fs\"),\n           fit=FALSE,data=dat,discrete=TRUE)\n  p <- ncol(G$X)\n  ## create a sparse version...\n  Xs <- list(); r <- G$kd*0; off <- list()\n  for (i in 1:length(G$Xd)) Xs[[i]] <- as(G$Xd[[i]],\"dgCMatrix\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.gam",
 "category": "mgcvパッケージ",
 "syntax": "anovagam(object, ..., dispersion = NULL, test = NULL, freq = FALSE) printanova.gam(x, digits = max(3, getOption(\"digits\") - 3),...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Approximate hypothesis tests related to  GAM fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(5,n=200,scale=2)\n\nb<-gam(y ~ x0 + s(x1) + s(x2) + s(x3),data=dat)\nanova(b)\nb1<-gam(y ~ x0 + s(x1) + s(x2),data=dat)\nanova(b,b1,test=\"F\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.anova.gam",
 "category": "mgcvパッケージ",
 "syntax": "anovagam(object, ..., dispersion = NULL, test = NULL, freq = FALSE) printanova.gam(x, digits = max(3, getOption(\"digits\") - 3),...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Approximate hypothesis tests related to  GAM fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(5,n=200,scale=2)\n\nb<-gam(y ~ x0 + s(x1) + s(x2) + s(x3),data=dat)\nanova(b)\nb1<-gam(y ~ x0 + s(x1) + s(x2),data=dat)\nanova(b,b1,test=\"F\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bam",
 "category": "mgcvパッケージ",
 "syntax": "bam(formula,family=gaussian(),data=list(),weights=NULL,subset=NULL, na.action=na.omit, offset=NULL,method=\"fREML\",control=list(), select=FALSE,scale=0,gamma=1,knots=NULL,sp=NULL,min.sp=NULL, paraPen=NULL,chunk.size=10000,rho=0,AR.start=NULL,discrete=FALSE, cluster=NULL,nthreads=1,gc.level=0,use.chol=FALSE,samfrac=1, coef=NULL,drop.unused.levels=TRUE,G=NULL,fit=TRUE,drop.intercept=NULL, in.out=NULL,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized additive models for very large datasets」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## See help(\"mgcv-parallel\") for using bam in parallel\n\n## Sample sizes are small for fast run times.\n\nset.seed(3)\ndat <- gamSim(1,n=25000,dist=\"normal\",scale=20)\nbs <- \"cr\";k <- 12\nb <- bam(y ~ s(x0,bs=bs)+s(x1,bs=bs)+s(x2,bs=bs,k=k)+\n           s(x3,bs=bs),data=dat)\nsummary(b)\nplot(b,pages=1,rug=FALSE)  ## plot smooths, but not rug\nplot(b,pages=1,rug=FALSE,seWithMean=TRUE) ## `with intercept' CIs\n\n \nba <- bam(y ~ s(x0,bs=bs,k=k)+s(x1,bs=bs,k=k)+s(x2,bs=bs,k=k)+\n            s(x3,bs=bs,k=k),data=dat,method=\"GCV.Cp\") ## use GCV\nsummary(ba)\n\n## A Poisson example...\n\nk <- 15",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bam.update",
 "category": "mgcvパッケージ",
 "syntax": "bam.update(b,data,chunk.size=10000)",
 "description": "mgcv パッケージの関数で、公式見出しは「Update a strictly additive bam model for new data.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## following is not *very* large, for obvious reasons...\nset.seed(8)\nn <- 5000\ndat <- gamSim(1,n=n,dist=\"normal\",scale=5)\ndat[c(50,13,3000,3005,3100),]<- NA\ndat1 <- dat[(n-999):n,]\ndat0 <- dat[1:(n-1000),]\nbs <- \"ps\";k <- 20\nmethod <- \"GCV.Cp\"\nb <- bam(y ~ s(x0,bs=bs,k=k)+s(x1,bs=bs,k=k)+s(x2,bs=bs,k=k)+\n           s(x3,bs=bs,k=k),data=dat0,method=method)\n\nb1 <- bam.update(b,dat1)\n\nb2 <- bam.update(bam.update(b,dat1[1:500,]),dat1[501:1000,])\n \nb3 <- bam(y ~ s(x0,bs=bs,k=k)+s(x1,bs=bs,k=k)+s(x2,bs=bs,k=k)+\n           s(x3,bs=bs,k=k),data=dat,method=method)\nb1;b2;b3\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bandchol",
 "category": "mgcvパッケージ",
 "syntax": "bandchol(B)",
 "description": "mgcv パッケージの関数で、公式見出しは「Choleski decomposition of a band diagonal matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## simulate a banded diagonal matrix\nn <- 7;set.seed(8)\nA <- matrix(0,n,n)\nsdiag(A) <- runif(n);sdiag(A,1) <- runif(n-1)\nsdiag(A,2) <- runif(n-2)\nA <- crossprod(A) \n\n## full matrix form...\nbandchol(A)\nchol(A) ## for comparison\n\n## compact storage form...\nB <- matrix(0,3,n)\nB[1,] <- sdiag(A);B[2,1:(n-1)] <- sdiag(A,1)\nB[3,1:(n-2)] <- sdiag(A,2)\nbandchol(B)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "blas.thread.test",
 "category": "mgcvパッケージ",
 "syntax": "blas.thread.test(n=1000,nt=4)",
 "description": "mgcv パッケージの関数で、公式見出しは「BLAS thread safety」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "blas.thread.test",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bug.reports.mgcv",
 "category": "mgcvパッケージ",
 "syntax": "bug.reports.mgcv",
 "description": "mgcv パッケージの関数で、公式見出しは「Reporting mgcv bugs.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "bug.reports.mgcv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cSplineDes",
 "category": "mgcvパッケージ",
 "syntax": "cSplineDes(x, knots, ord = 4, derivs=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Evaluate cyclic B spline basis」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " require(mgcv)\n ## create some x's and knots...\n n <- 200\n x <- 0:(n-1)/(n-1);k<- 0:5/5\n X <- cSplineDes(x,k) ## cyclic spline design matrix\n ## plot evaluated basis functions...\n plot(x,X[,1],type=\"l\"); for (i in 2:5) lines(x,X[,i],col=i)\n ## check that the ends match up....\n ee <- X[1,]-X[n,];ee \n tol <- .Machine$double.eps^.75\n if (all.equal(ee,ee*0,tolerance=tol)!=TRUE) \n   stop(\"cyclic spline ends don't match!\")\n \n ## similar with uneven data spacing...\n x <- sort(runif(n)) + 1 ## sorting just makes end checking easy\n k <- seq(min(x),max(x),length=8) ## create knots",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "choldrop",
 "category": "mgcvパッケージ",
 "syntax": "choldrop(R,k) cholup(R,u,up)",
 "description": "mgcv パッケージの関数で、公式見出しは「Deletion and rank one Cholesky factor update」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(0)\n  n <- 6\n  A <- crossprod(matrix(runif(n*n),n,n))\n  R0 <- chol(A)\n  k <- 3\n  Rd <- choldrop(R0,k)\n  range(Rd-chol(A[-k,-k]))\n  Rd;chol(A[-k,-k])\n  \n  ## same but using lower triangular factor A = LL'\n  L <- t(R0)\n  Ld <- choldrop(L,k)\n  range(Ld-t(chol(A[-k,-k])))\n  Ld;t(chol(A[-k,-k]))\n\n  ## Rank one update example\n  u <- runif(n)\n  R <- cholup(R0,u,TRUE)\n  Ru <- chol(A+u %*% t(u)) ## direct for comparison\n  R;Ru\n  range(R-Ru)\n\n  ## Downdate - just going back from R to R0\n  Rd <-  cholup(R,u,FALSE)\n  R0;Rd\n  range(R0-Rd)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cholup",
 "category": "mgcvパッケージ",
 "syntax": "choldrop(R,k) cholup(R,u,up)",
 "description": "mgcv パッケージの関数で、公式見出しは「Deletion and rank one Cholesky factor update」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(0)\n  n <- 6\n  A <- crossprod(matrix(runif(n*n),n,n))\n  R0 <- chol(A)\n  k <- 3\n  Rd <- choldrop(R0,k)\n  range(Rd-chol(A[-k,-k]))\n  Rd;chol(A[-k,-k])\n  \n  ## same but using lower triangular factor A = LL'\n  L <- t(R0)\n  Ld <- choldrop(L,k)\n  range(Ld-t(chol(A[-k,-k])))\n  Ld;t(chol(A[-k,-k]))\n\n  ## Rank one update example\n  u <- runif(n)\n  R <- cholup(R0,u,TRUE)\n  Ru <- chol(A+u %*% t(u)) ## direct for comparison\n  R;Ru\n  range(R-Ru)\n\n  ## Downdate - just going back from R to R0\n  Rd <-  cholup(R,u,FALSE)\n  R0;Rd\n  range(R0-Rd)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "choose.k",
 "category": "mgcvパッケージ",
 "syntax": "choose.k",
 "description": "mgcv パッケージの関数で、公式見出しは「Basis dimension choice for smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Simulate some data ....\nlibrary(mgcv)\nset.seed(1) \ndat <- gamSim(1,n=400,scale=2)\n\n## fit a GAM with quite low `k'\nb<-gam(y~s(x0,k=6)+s(x1,k=6)+s(x2,k=6)+s(x3,k=6),data=dat)\nplot(b,pages=1,residuals=TRUE) ## hint of a problem in s(x2)\n\n## the following suggests a problem with s(x2)\ngam.check(b)\n\n## Another approach (see below for more obvious method)....\n## check for residual pattern, removeable by increasing `k'\n## typically `k', below, chould be substantially larger than \n## the original, `k' but certainly less than n/2.\n## Note use of cheap \"cs\" shrinkage smoothers, and gamma=1.4",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cnorm",
 "category": "mgcvパッケージ",
 "syntax": "cnorm(theta=NULL,link=\"identity\")",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM censored normal family for log-normal AFT and Tobit models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n\n#######################################################\n## AFT model example for colon cancer survivial data...\n#######################################################\n\nlibrary(survival) ## for data\ncol1 <- colon[colon$etype==1,] ## concentrate on single event\ncol1$differ <- as.factor(col1$differ)\ncol1$sex <- as.factor(col1$sex)\n\n## set up the AFT response... \nlogt <- cbind(log(col1$time),log(col1$time))\nlogt[col1$status==0,2] <- Inf ## right censoring\ncol1$logt <- -logt ## -ve conventional for AFT versus Cox PH comparison\n\n## fit the model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Tobit",
 "category": "mgcvパッケージ",
 "syntax": "cnorm(theta=NULL,link=\"identity\")",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM censored normal family for log-normal AFT and Tobit models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n\n#######################################################\n## AFT model example for colon cancer survivial data...\n#######################################################\n\nlibrary(survival) ## for data\ncol1 <- colon[colon$etype==1,] ## concentrate on single event\ncol1$differ <- as.factor(col1$differ)\ncol1$sex <- as.factor(col1$sex)\n\n## set up the AFT response... \nlogt <- cbind(log(col1$time),log(col1$time))\nlogt[col1$status==0,2] <- Inf ## right censoring\ncol1$logt <- -logt ## -ve conventional for AFT versus Cox PH comparison\n\n## fit the model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "columb",
 "category": "mgcvパッケージ",
 "syntax": "data(columb) data(columb.polys)",
 "description": "mgcv パッケージの関数で、公式見出しは「Reduced version of Columbus OH crime data」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?mrf help files",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "columb.polys",
 "category": "mgcvパッケージ",
 "syntax": "data(columb) data(columb.polys)",
 "description": "mgcv パッケージの関数で、公式見出しは「Reduced version of Columbus OH crime data」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?mrf help files",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "concurvity",
 "category": "mgcvパッケージ",
 "syntax": "concurvity(b,full=TRUE)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM concurvity measures」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate data with concurvity...\nset.seed(8);n<- 200\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 *\n            (10 * x)^3 * (1 - x)^10\nt <- sort(runif(n)) ## first covariate\n## make covariate x a smooth function of t + noise...\nx <- f2(t) + rnorm(n)*3\n## simulate response dependent on t and x...\ny <- sin(4*pi*t) + exp(x/20) + rnorm(n)*.3\n\n## fit model...\nb <- gam(y ~ s(t,k=15) + s(x,k=15),method=\"REML\")\n\n## assess concurvity between each term and `rest of model'...\nconcurvity(b)\n\n## ... and now look at pairwise concurvity between terms...\nconcurvity(b,full=FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cox.ph",
 "category": "mgcvパッケージ",
 "syntax": "cox.ph(link=\"identity\")",
 "description": "mgcv パッケージの関数で、公式見出しは「Additive Cox Proportional Hazard Model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nlibrary(survival) ## for data\ncol1 <- colon[colon$etype==1,] ## concentrate on single event\ncol1$differ <- as.factor(col1$differ)\ncol1$sex <- as.factor(col1$sex)\n\nb <- gam(time~s(age,by=sex)+sex+s(nodes)+perfor+rx+obstruct+adhere,\n         family=cox.ph(),data=col1,weights=status)\n\nsummary(b) \n\nplot(b,pages=1,all.terms=TRUE) ## plot effects\n\nplot(b$linear.predictors,residuals(b))\n\n## plot survival function for patient j...\n\nnp <- 300;j <- 6\nnewd <- data.frame(time=seq(0,3000,length=np))\ndname <- names(col1)\nfor (n in dname) newd[[n]] <- rep(col1[[n]][j],np)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cox.pht",
 "category": "mgcvパッケージ",
 "syntax": "cox.pht",
 "description": "mgcv パッケージの関数で、公式見出しは「Additive Cox proportional hazard models with time varying covariates」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv);require(survival)\n\n## First define functions for producing Poisson model data frame\n\napp <- function(x,t,to) {\n## wrapper to approx for calling from apply...\n  y <- if (sum(!is.na(x))<1) rep(NA,length(to)) else\n       approx(t,x,to,method=\"constant\",rule=2)$y\n  if (is.factor(x)) factor(levels(x)[y],levels=levels(x)) else y\n} ## app\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dDeta",
 "category": "mgcvパッケージ",
 "syntax": "dDeta(y, mu, wt, theta, fam, deriv = 0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Obtaining derivative w.r.t. linear predictor」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "dDeta",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dpnorm",
 "category": "mgcvパッケージ",
 "syntax": "dpnorm(x0,x1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Stable evaluation of difference between normal c.d.f.s」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nx <- seq(-10,10,length=10000)\neps <- 1e-10\ny0 <- pnorm(x+eps)-pnorm(x) ## cancellation prone\ny1 <- dpnorm(x,x+eps)       ## stable\n## illustrate stable computation in black, and\n## cancellation prone in red...\npar(mfrow=c(1,2),mar=c(4,4,1,1))\nplot(log(y1),log(y0),type=\"l\")\nlines(log(y1[x>0]),log(y0[x>0]),col=2)\nplot(x,log(y1),type=\"l\")\nlines(x,log(y0),col=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "exclude.too.far",
 "category": "mgcvパッケージ",
 "syntax": "exclude.too.far(g1,g2,d1,d2,dist)",
 "description": "mgcv パッケージの関数で、公式見出しは「Exclude prediction grid points too far from data」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nx<-rnorm(100);y<-rnorm(100) # some \"data\"\nn<-40 # generate a grid....\nmx<-seq(min(x),max(x),length=n)\nmy<-seq(min(y),max(y),length=n)\ngx<-rep(mx,n);gy<-rep(my,rep(n,n))\ntf<-exclude.too.far(gx,gy,x,y,0.1)\nplot(gx[!tf],gy[!tf],pch=\".\");points(x,y,col=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extract.lme.cov",
 "category": "mgcvパッケージ",
 "syntax": "extract.lme.cov(b,data=NULL,start.level=1) extract.lme.cov2(b,data=NULL,start.level=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract the data covariance matrix from an lme object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see also ?formXtViX for use of extract.lme.cov2\nrequire(mgcv)\nlibrary(nlme)\ndata(Rail)\nb <- lme(travel~1,Rail,~1|Rail)\nextract.lme.cov(b)\nextract.lme.cov2(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extract.lme.cov2",
 "category": "mgcvパッケージ",
 "syntax": "extract.lme.cov(b,data=NULL,start.level=1) extract.lme.cov2(b,data=NULL,start.level=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract the data covariance matrix from an lme object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see also ?formXtViX for use of extract.lme.cov2\nrequire(mgcv)\nlibrary(nlme)\ndata(Rail)\nb <- lme(travel~1,Rail,~1|Rail)\nextract.lme.cov(b)\nextract.lme.cov2(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "factor.smooth.interaction",
 "category": "mgcvパッケージ",
 "syntax": "factor.smooth.interaction",
 "description": "mgcv パッケージの関数で、公式見出しは「Factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n## simulate data...\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x,a=2,b=-1) exp(a * x)+b\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;nf <- 25\nfac <- sample(1:nf,n,replace=TRUE)\nx0 <- runif(n);x1 <- runif(n);x2 <- runif(n)\na <- rnorm(nf)*.2 + 2;b <- rnorm(nf)*.5\nf <- f0(x0) + f1(x1,a[fac],b[fac]) + f2(x2)\nfac <- factor(fac)\ny <- f + rnorm(n)*2\n## so response depends on global smooths of x0 and \n## x2, and a smooth of x1 for each level of fac.\n\n## fit model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "factor.smooth",
 "category": "mgcvパッケージ",
 "syntax": "factor.smooth",
 "description": "mgcv パッケージの関数で、公式見出しは「Factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n## simulate data...\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x,a=2,b=-1) exp(a * x)+b\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;nf <- 25\nfac <- sample(1:nf,n,replace=TRUE)\nx0 <- runif(n);x1 <- runif(n);x2 <- runif(n)\na <- rnorm(nf)*.2 + 2;b <- rnorm(nf)*.5\nf <- f0(x0) + f1(x1,a[fac],b[fac]) + f2(x2)\nfac <- factor(fac)\ny <- f + rnorm(n)*2\n## so response depends on global smooths of x0 and \n## x2, and a smooth of x1 for each level of fac.\n\n## fit model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "family.mgcv",
 "category": "mgcvパッケージ",
 "syntax": "family.mgcv",
 "description": "mgcv パッケージの関数で、公式見出しは「Distribution families in mgcv」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "family.mgcv",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fix.family.link",
 "category": "mgcvパッケージ",
 "syntax": "fix.family.link(fam) fix.family.var(fam) fix.family.ls(fam) fix.family.qf(fam) fix.family.rd(fam)",
 "description": "mgcv パッケージの関数で、公式見出しは「Modify families for use in GAM fitting and checking」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fix.family.link",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fix.family.var",
 "category": "mgcvパッケージ",
 "syntax": "fix.family.link(fam) fix.family.var(fam) fix.family.ls(fam) fix.family.qf(fam) fix.family.rd(fam)",
 "description": "mgcv パッケージの関数で、公式見出しは「Modify families for use in GAM fitting and checking」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fix.family.var",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fix.family.ls",
 "category": "mgcvパッケージ",
 "syntax": "fix.family.link(fam) fix.family.var(fam) fix.family.ls(fam) fix.family.qf(fam) fix.family.rd(fam)",
 "description": "mgcv パッケージの関数で、公式見出しは「Modify families for use in GAM fitting and checking」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fix.family.ls",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fix.family.qf",
 "category": "mgcvパッケージ",
 "syntax": "fix.family.link(fam) fix.family.var(fam) fix.family.ls(fam) fix.family.qf(fam) fix.family.rd(fam)",
 "description": "mgcv パッケージの関数で、公式見出しは「Modify families for use in GAM fitting and checking」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fix.family.qf",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fix.family.rd",
 "category": "mgcvパッケージ",
 "syntax": "fix.family.link(fam) fix.family.var(fam) fix.family.ls(fam) fix.family.qf(fam) fix.family.rd(fam)",
 "description": "mgcv パッケージの関数で、公式見出しは「Modify families for use in GAM fitting and checking」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "fix.family.rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixDependence",
 "category": "mgcvパッケージ",
 "syntax": "fixDependence(X1,X2,tol=.Machine$double.eps^.5,rank.def=0,strict=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Detect linear dependencies of one matrix on another」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nn<-20;c1<-4;c2<-7\nX1<-matrix(runif(n*c1),n,c1)\nX2<-matrix(runif(n*c2),n,c2)\nX2[,3]<-X1[,2]+X2[,4]*.1\nX2[,5]<-X1[,1]*.2+X1[,2]*.04\nfixDependence(X1,X2)\nfixDependence(X1,X2,strict=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formXtViX",
 "category": "mgcvパッケージ",
 "syntax": "formXtViX(V,X)",
 "description": "mgcv パッケージの関数で、公式見出しは「Form component of GAMM covariance matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nlibrary(nlme)\ndata(ergoStool)\nb <- lme(effort ~ Type, data=ergoStool, random=~1|Subject)\nV1 <- extract.lme.cov(b, ergoStool)\nV2 <- extract.lme.cov2(b, ergoStool)\nX <- model.matrix(b, data=ergoStool)\ncrossprod(formXtViX(V2, X))\nt(X)%*%solve(V1,X)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formula.gam",
 "category": "mgcvパッケージ",
 "syntax": "formulagam(x,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM formula」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "formula.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fs.test",
 "category": "mgcvパッケージ",
 "syntax": "fs.test(x,y,r0=.1,r=.5,l=3,b=1,exclude=TRUE) fs.boundary(r0=.1,r=.5,l=3,n.theta=20)",
 "description": "mgcv パッケージの関数で、公式見出しは「FELSPLINE test function」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## plot the function, and its boundary...\nfsb <- fs.boundary()\nm<-300;n<-150 \nxm <- seq(-1,4,length=m);yn<-seq(-1,1,length=n)\nxx <- rep(xm,n);yy<-rep(yn,rep(m,n))\ntru <- matrix(fs.test(xx,yy),m,n) ## truth\nimage(xm,yn,tru,col=heat.colors(100),xlab=\"x\",ylab=\"y\")\nlines(fsb$x,fsb$y,lwd=3)\ncontour(xm,yn,tru,levels=seq(-5,5,by=.25),add=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fs.boundary",
 "category": "mgcvパッケージ",
 "syntax": "fs.test(x,y,r0=.1,r=.5,l=3,b=1,exclude=TRUE) fs.boundary(r0=.1,r=.5,l=3,n.theta=20)",
 "description": "mgcv パッケージの関数で、公式見出しは「FELSPLINE test function」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## plot the function, and its boundary...\nfsb <- fs.boundary()\nm<-300;n<-150 \nxm <- seq(-1,4,length=m);yn<-seq(-1,1,length=n)\nxx <- rep(xm,n);yy<-rep(yn,rep(m,n))\ntru <- matrix(fs.test(xx,yy),m,n) ## truth\nimage(xm,yn,tru,col=heat.colors(100),xlab=\"x\",ylab=\"y\")\nlines(fsb$x,fsb$y,lwd=3)\ncontour(xm,yn,tru,levels=seq(-5,5,by=.25),add=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "full.score",
 "category": "mgcvパッケージ",
 "syntax": "full.score(sp,G,family,control,gamma,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「GCV/UBRE score for use within nlm」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "full.score",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam",
 "category": "mgcvパッケージ",
 "syntax": "gam(formula,family=gaussian(),data=list(),weights=NULL,subset=NULL, na.action,offset=NULL,method=\"GCV.Cp\", optimizer=c(\"outer\",\"newton\"),control=list(),scale=0, select=FALSE,knots=NULL,sp=NULL,min.sp=NULL,H=NULL,gamma=1, fit=TRUE,paraPen=NULL,G=NULL,in.out,drop.unused.levels=TRUE, drop.intercept=NULL,nei=NULL,discrete=FALSE,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized additive models with integrated smoothness estimation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see also examples in ?gam.models (e.g. 'by' variables, \n## random effects and tricks for large binary datasets)\n\nlibrary(mgcv)\nset.seed(2) ## simulate some data... \ndat <- gamSim(1,n=400,dist=\"normal\",scale=2)\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nsummary(b)\nplot(b,pages=1,residuals=TRUE)  ## show partial residuals\nplot(b,pages=1,seWithMean=TRUE) ## `with intercept' CIs\n## run some basic model checks, including checking\n## smoothing basis dimensions...\ngam.check(b)\n\n## same fit in two parts .....\nG <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),fit=FALSE,data=dat)\nb <- gam(G=G)\nprint(b)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.check",
 "category": "mgcvパッケージ",
 "syntax": "gam.check(b, old.style=FALSE, type=c(\"deviance\",\"pearson\",\"response\"), k.sample=5000,k.rep=200, rep=0, level=.9, rl.col=2, rep.col=\"gray80\", ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Some diagnostics for a fitted gam model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(1,n=200)\nb<-gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nplot(b,pages=1)\ngam.check(b,pch=19,cex=.3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.control",
 "category": "mgcvパッケージ",
 "syntax": "gam.control(nthreads=1,ncv.threads=1,irls.reg=0.0,epsilon = 1e-07, maxit = 200,mgcv.tol=1e-7,mgcv.half=15, trace = FALSE, rank.tol=.Machine$double.eps^0.5,nlm=list(), optim=list(),newton=list(), idLinksBases=TRUE,scalePenalty=TRUE,efs.lspmax=15, efs.tol=.1,keepData=FALSE,scale.est=\"fletcher\", edge.correct=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Setting GAM fitting defaults」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.control",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.convergence",
 "category": "mgcvパッケージ",
 "syntax": "gam.convergence",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM convergence and performance issues」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.convergence",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.performance",
 "category": "mgcvパッケージ",
 "syntax": "gam.performance",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM convergence and performance issues」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.performance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.fit",
 "category": "mgcvパッケージ",
 "syntax": "gam.fit(G, start = NULL, etastart = NULL, mustart = NULL, family = gaussian(), control = gam.control(),gamma=1, fixedSteps=(control$maxit+1),...)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM P-IRLS estimation with GCV/UBRE smoothness estimation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.fit",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.fit3",
 "category": "mgcvパッケージ",
 "syntax": "gam.fit3(x, y, sp, Eb ,UrS=list(), weights = rep(1, nobs), start = NULL, etastart = NULL, mustart = NULL, offset = rep(0, nobs), U1 = diag(ncol(x)), Mp = -1, family = gaussian(), control = gam.control(), intercept = TRUE,deriv=2,gamma=1,scale=1, printWarn=TRUE,scoreType=\"REML\",null.coef=rep(0,ncol(x)), pearson.extra=0,dev.extra=0,n.true=-1,Sl=NULL,nei=NULL,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「P-IRLS GAM estimation with GCV, UBRE/AIC or RE/ML derivative calculation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.fit3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.fit5.post.proc",
 "category": "mgcvパッケージ",
 "syntax": "gam.fit5.post.proc(object, Sl, L, lsp0, S, off, gamma)",
 "description": "mgcv パッケージの関数で、公式見出しは「Post-processing output of gam.fit5」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.fit5.post.proc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.mh",
 "category": "mgcvパッケージ",
 "syntax": "gam.mh(b,ns=10000,burn=1000,t.df=40,rw.scale=.25,thin=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Simple posterior simulation with gam fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3);n <- 400\n\n############################################\n## First example: simulated Tweedie model...\n############################################\n\ndat <- gamSim(1,n=n,dist=\"poisson\",scale=.2)\ndat$y <- rTweedie(exp(dat$f),p=1.3,phi=.5) ## Tweedie response\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=tw(),\n          data=dat,method=\"REML\")\n\n## simulate directly from Gaussian approximate posterior...\nbr <- rmvn(1000,coef(b),vcov(b))\n\n## Alternatively use MH sampling...\nbr <- gam.mh(b,thin=2,ns=2000,rw.scale=.15)$bs\n## If 'coda' installed, can check effective sample size",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "posterior.simulation",
 "category": "mgcvパッケージ",
 "syntax": "gam.mh(b,ns=10000,burn=1000,t.df=40,rw.scale=.25,thin=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Simple posterior simulation with gam fits」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3);n <- 400\n\n############################################\n## First example: simulated Tweedie model...\n############################################\n\ndat <- gamSim(1,n=n,dist=\"poisson\",scale=.2)\ndat$y <- rTweedie(exp(dat$f),p=1.3,phi=.5) ## Tweedie response\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=tw(),\n          data=dat,method=\"REML\")\n\n## simulate directly from Gaussian approximate posterior...\nbr <- rmvn(1000,coef(b),vcov(b))\n\n## Alternatively use MH sampling...\nbr <- gam.mh(b,thin=2,ns=2000,rw.scale=.15)$bs\n## If 'coda' installed, can check effective sample size",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.models",
 "category": "mgcvパッケージ",
 "syntax": "gam.models",
 "description": "mgcv パッケージの関数で、公式見出しは「Specifying generalized additive models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nset.seed(10)\n## simulate date from y = f(x2)*x1 + error\ndat <- gamSim(3,n=400)\n\nb<-gam(y ~ s(x2,by=x1),data=dat)\nplot(b,pages=1)\nsummary(b)\n\n## Factor `by' variable example (with a spurious covariate x0)\n## simulate data...\n\ndat <- gamSim(4)\n\n## fit model...\nb <- gam(y ~ fac+s(x2,by=fac)+s(x0),data=dat)\nplot(b,pages=1)\nsummary(b)\n\n## note that the preceding fit is the same as....\nb1<-gam(y ~ s(x2,by=as.numeric(fac==1))+s(x2,by=as.numeric(fac==2))+\n            s(x2,by=as.numeric(fac==3))+s(x0)-1,data=dat)\n## ... the `-1' is because the intercept is confounded with the ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.outer",
 "category": "mgcvパッケージ",
 "syntax": "gam.outer(lsp,fscale,family,control,method,optimizer, criterion,scale,gamma,G,start=NULL,nei=NULL,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Minimize GCV or UBRE score of a GAM using `outer' iteration」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.outer",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.reparam",
 "category": "mgcvパッケージ",
 "syntax": "gam.reparam(rS, lsp, deriv)",
 "description": "mgcv パッケージの関数で、公式見出しは「Finding stable orthogonal re-parameterization of the square root penalty.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.reparam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.scale",
 "category": "mgcvパッケージ",
 "syntax": "gam.scale",
 "description": "mgcv パッケージの関数で、公式見出しは「Scale parameter estimation in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam.scale",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.selection",
 "category": "mgcvパッケージ",
 "syntax": "gam.selection",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized Additive Model Selection」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## an example of automatic model selection via null space penalization\nlibrary(mgcv)\nset.seed(3);n<-200\ndat <- gamSim(1,n=n,scale=.15,dist=\"poisson\") ## simulate data\ndat$x4 <- runif(n, 0, 1);dat$x5 <- runif(n, 0, 1) ## spurious\n\nb<-gam(y~s(x0)+s(x1)+s(x2)+s(x3)+s(x4)+s(x5),data=dat,\n         family=poisson,select=TRUE,method=\"REML\")\nsummary(b)\nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.side",
 "category": "mgcvパッケージ",
 "syntax": "gam.side(sm,Xp,tol=.Machine$double.eps^.5,with.pen=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Identifiability side conditions for a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## The first two examples here iluustrate models that cause\n## gam.side to impose constraints, but both are a bad way \n## of estimating such models. The 3rd example is the right\n## way.... \nset.seed(7)\nrequire(mgcv)\ndat <- gamSim(n=400,scale=2) ## simulate data\n## estimate model with redundant smooth interaction (bad idea).\nb<-gam(y~s(x0)+s(x1)+s(x0,x1)+s(x2),data=dat)\nplot(b,pages=1)\n\n## Simulate data with real interation...\ndat <- gamSim(2,n=500,scale=.1)\nold.par<-par(mfrow=c(2,2))\n\n## a fully nested tensor product example (bad idea)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam.vcomp",
 "category": "mgcvパッケージ",
 "syntax": "gam.vcomp(x,rescale=TRUE,conf.lev=.95)",
 "description": "mgcv パッケージの関数で、公式見出しは「Report gam smoothness estimates as variance components」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \n  set.seed(3) \n  require(mgcv)\n  ## simulate some data, consisting of a smooth truth + random effects\n\n  dat <- gamSim(1,n=400,dist=\"normal\",scale=2)\n  a <- factor(sample(1:10,400,replace=TRUE))\n  b <- factor(sample(1:7,400,replace=TRUE))\n  Xa <- model.matrix(~a-1)    ## random main effects\n  Xb <-  model.matrix(~b-1)\n  Xab <- model.matrix(~a:b-1) ## random interaction\n  dat$y <- dat$y + Xa%*%rnorm(10)*.5 + \n           Xb%*%rnorm(7)*.3 + Xab%*%rnorm(70)*.7\n  dat$a <- a;dat$b <- b\n\n  ## Fit the model using \"re\" terms, and smoother linkage  \n  ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam2objective",
 "category": "mgcvパッケージ",
 "syntax": "gam2objective(lsp,args,...) gam2derivative(lsp,args,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Objective functions for GAM smoothing parameter estimation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam2objective",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gam2derivative",
 "category": "mgcvパッケージ",
 "syntax": "gam2objective(lsp,args,...) gam2derivative(lsp,args,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Objective functions for GAM smoothing parameter estimation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gam2derivative",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gamObject",
 "category": "mgcvパッケージ",
 "syntax": "gamObject",
 "description": "mgcv パッケージの関数で、公式見出しは「Fitted gam object」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gamObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gamSim",
 "category": "mgcvパッケージ",
 "syntax": "gamSim(eg=1,n=400,dist=\"normal\",scale=2,verbose=TRUE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Simulate example data for GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gamlss.etamu",
 "category": "mgcvパッケージ",
 "syntax": "gamlss.etamu(l1, l2, l3 = NULL, l4 = NULL, ig1, g2, g3 = NULL, g4 = NULL, i2, i3 = NULL, i4 = NULL, deriv = 0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Transform derivatives wrt mu to derivatives wrt linear predictor」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gamlss.etamu",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gamlss.gH",
 "category": "mgcvパッケージ",
 "syntax": "gamlss.gH(X, jj, l1, l2, i2, l3 = 0, i3 = 0, l4 = 0, i4 = 0, d1b = 0, d2b = 0, deriv = 0, fh = NULL, D = NULL,sandwich=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Calculating derivatives of log-likelihood wrt regression coefficients」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "gamlss.gH",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gamm",
 "category": "mgcvパッケージ",
 "syntax": "gamm(formula,random=NULL,correlation=NULL,family=gaussian(), data=list(),weights=NULL,subset=NULL,na.action,knots=NULL, control=list(niterEM=0,optimMethod=\"L-BFGS-B\",returnObject=TRUE), niterPQL=20,verbosePQL=TRUE,method=\"ML\",drop.unused.levels=TRUE, mustart=NULL, etastart=NULL,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized Additive Mixed Models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simple examples using gamm as alternative to gam\nset.seed(0) \ndat <- gamSim(1,n=200,scale=2)\nb <- gamm(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nplot(b$gam,pages=1)\nsummary(b$lme) # details of underlying lme fit\nsummary(b$gam) # gam style summary of fitted model\nanova(b$gam) \ngam.check(b$gam) # simple checking plots\n\nb <- gamm(y~te(x0,x1)+s(x2)+s(x3),data=dat) \nop <- par(mfrow=c(2,2))\nplot(b$gam)\npar(op)\nrm(dat)\n\n\n## Add a factor to the linear predictor, to be modelled as random\ndat <- gamSim(6,n=200,scale=.2,dist=\"poisson\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gammals",
 "category": "mgcvパッケージ",
 "syntax": "gammals(link=list(\"identity\",\"log\"),b=-7)",
 "description": "mgcv パッケージの関数で、公式見出しは「Gamma location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate some data\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nf3 <- function(x) 0 * x\nn <- 400;set.seed(9)\nx0 <- runif(n);x1 <- runif(n);\nx2 <- runif(n);x3 <- runif(n);\nmu <- exp((f0(x0)+f2(x2))/5)\nth <- exp(f1(x1)/2-2)\ny <- rgamma(n,shape=1/th,scale=mu*th)\n\nb1 <- gam(list(y~s(x0)+s(x2),~s(x1)+s(x3)),family=gammals)\nplot(b1,pages=1)\nsummary(b1)\ngam.check(b1)\nplot(mu,fitted(b1)[,1]);abline(0,1,col=2)\nplot(log(th),fitted(b1)[,2]);abline(0,1,col=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gaulss",
 "category": "mgcvパッケージ",
 "syntax": "gaulss(link=list(\"identity\",\"logb\"),b=0.01)",
 "description": "mgcv パッケージの関数で、公式見出しは「Gaussian location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv);library(MASS)\nb <- gam(list(accel~s(times,k=20,bs=\"ad\"),~s(times)),\n            data=mcycle,family=gaulss())\nsummary(b) \nplot(b,pages=1,scale=0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "get.var",
 "category": "mgcvパッケージ",
 "syntax": "get.var(txt,data,vecMat=TRUE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Get named variable or evaluate expression from list or data.frame」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\ny <- 1:4;dat<-data.frame(x=5:10)\nget.var(\"x\",dat)\nget.var(\"y\",dat)\nget.var(\"x==6\",dat)\ndat <- list(X=matrix(1:6,3,2))\nget.var(\"X\",dat)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gevlss",
 "category": "mgcvパッケージ",
 "syntax": "gevlss(link=list(\"identity\",\"identity\",\"logit\"))",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized Extreme Value location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nFi.gev <- function(z,mu,sigma,xi) {\n## GEV inverse cdf.\n  xi[abs(xi)<1e-8] <- 1e-8 ## approximate xi=0, by small xi\n  x <- mu + ((-log(z))^-xi-1)*sigma/xi\n}\n\n## simulate test data...\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nset.seed(1)\nn <- 500\nx0 <- runif(n);x1 <- runif(n);x2 <- runif(n)\nmu <- f2(x2)\nrho <- f0(x0)\nxi <- (f1(x1)-4)/9\ny <- Fi.gev(runif(n),mu,exp(rho),xi)\ndat <- data.frame(y,x0,x1,x2);pairs(dat)\n\n## fit model....",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gfam",
 "category": "mgcvパッケージ",
 "syntax": "gfam(fl)",
 "description": "mgcv パッケージの関数で、公式見出しは「Grouped families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## a mixed family simulator function to play with...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grouped families",
 "category": "mgcvパッケージ",
 "syntax": "gfam(fl)",
 "description": "mgcv パッケージの関数で、公式見出しは「Grouped families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## a mixed family simulator function to play with...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ginla",
 "category": "mgcvパッケージ",
 "syntax": "ginla(G,A=NULL,nk=16,nb=100,J=1,interactive=FALSE,integ=0,approx=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM Integrated Nested Laplace Approximation Newton Enhanced」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv); require(MASS)\n\n  ## example using a scale location model for the motorcycle data. A simple\n  ## plotting routine is produced first...\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gumbls",
 "category": "mgcvパッケージ",
 "syntax": "gumbls(link=list(\"identity\",\"log\"),b=-7)",
 "description": "mgcv パッケージの関数で、公式見出しは「Gumbel location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate some data\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 400;set.seed(9)\nx0 <- runif(n);x1 <- runif(n);\nx2 <- runif(n);x3 <- runif(n);\nmu <- f0(x0)+f1(x1)\nbeta <- exp(f2(x2)/5)\ny <- mu - beta*log(-log(runif(n))) ## Gumbel quantile function\n\nb <- gam(list(y~s(x0)+s(x1),~s(x2)+s(x3)),family=gumbls)\nplot(b,pages=1,scale=0)\nsummary(b)\ngam.check(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "identifiability",
 "category": "mgcvパッケージ",
 "syntax": "identifiability",
 "description": "mgcv パッケージの関数で、公式見出しは「Identifiability constraints」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Example of three groups, each with a different smooth dependence on x\n## but each starting at the same value...\nrequire(mgcv)\nset.seed(53)\nn <- 100;x <- runif(3*n);z <- runif(3*n)\nfac <- factor(rep(c(\"a\",\"b\",\"c\"),each=100))\ny <- c(sin(x[1:100]*4),exp(3*x[101:200])/10-.1,exp(-10*(x[201:300]-.5))/\n       (1+exp(-10*(x[201:300]-.5)))-0.9933071) + z*(1-z)*5 + rnorm(100)*.4\n\n## 'pc' used to constrain smooths to 0 at x=0...\nb <- gam(y~s(x,by=fac,pc=0)+s(z)) \nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "in.out",
 "category": "mgcvパッケージ",
 "syntax": "in.out(bnd,x)",
 "description": "mgcv パッケージの関数で、公式見出しは「Which of a set of points lie within a polygon defined region」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\ndata(columb.polys)\nbnd <- columb.polys[[2]]\nplot(bnd,type=\"n\")\npolygon(bnd)\nx <- seq(7.9,8.7,length=20)\ny <- seq(13.7,14.3,length=20)\ngr <- as.matrix(expand.grid(x,y))\ninside <- in.out(bnd,gr)\npoints(gr,col=as.numeric(inside)+1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "inSide",
 "category": "mgcvパッケージ",
 "syntax": "inSide(bnd,x,y)",
 "description": "mgcv パッケージの関数で、公式見出しは「Are points inside boundary?」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nm <- 300;n <- 150\nxm <- seq(-1,4,length=m);yn<-seq(-1,1,length=n)\nx <- rep(xm,n);y<-rep(yn,rep(m,n))\ner <- matrix(fs.test(x,y),m,n)\nbnd <- fs.boundary()\nin.bnd <- inSide(bnd,x,y)\nplot(x,y,col=as.numeric(in.bnd)+1,pch=\".\")\nlines(bnd$x,bnd$y,col=3)\npoints(x,y,col=as.numeric(in.bnd)+1,pch=\".\")\n## check boundary details ...\nplot(x,y,col=as.numeric(in.bnd)+1,pch=\".\",ylim=c(-1,0),xlim=c(3,3.5))\nlines(bnd$x,bnd$y,col=3)\npoints(x,y,col=as.numeric(in.bnd)+1,pch=\".\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "influence.gam",
 "category": "mgcvパッケージ",
 "syntax": "influencegam(model,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract the diagonal of the influence/hat matrix for a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "influence.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initial.sp",
 "category": "mgcvパッケージ",
 "syntax": "initial.sp(X,S,off,expensive=FALSE,XX=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Starting values for multiple smoothing parameter estimation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "initial.sp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "interpret.gam",
 "category": "mgcvパッケージ",
 "syntax": "interpret.gam(gf, extra.special = NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Interpret a GAM formula」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "interpret.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "jagam",
 "category": "mgcvパッケージ",
 "syntax": "jagam(formula,family=gaussian,data=list(),file,weights=NULL,na.action, offset=NULL,knots=NULL,sp=NULL,drop.unused.levels=TRUE, control=gam.control(),centred=TRUE,sp.prior = \"gamma\",diagonalize=FALSE) sim2jam(sam,pregam,edf.type=2,burnin=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Just Another Gibbs Additive Modeller: JAGS support for mgcv.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## the following illustrates a typical workflow. To run the \n## 'Not run' code you need rjags (and JAGS) to be installed.\nrequire(mgcv)\n  \nset.seed(2) ## simulate some data... \nn <- 400\ndat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n## regular gam fit for comparison...\nb0 <- gam(y~s(x0)+s(x1) + s(x2)+s(x3),data=dat,method=\"REML\")\n\n## Set directory and file name for file containing jags code.\n## In real use you would *never* use tempdir() for this. It is\n## only done here to keep CRAN happy, and avoid any chance of\n## an accidental overwrite. Instead you would use",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sim2jam",
 "category": "mgcvパッケージ",
 "syntax": "jagam(formula,family=gaussian,data=list(),file,weights=NULL,na.action, offset=NULL,knots=NULL,sp=NULL,drop.unused.levels=TRUE, control=gam.control(),centred=TRUE,sp.prior = \"gamma\",diagonalize=FALSE) sim2jam(sam,pregam,edf.type=2,burnin=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Just Another Gibbs Additive Modeller: JAGS support for mgcv.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## the following illustrates a typical workflow. To run the \n## 'Not run' code you need rjags (and JAGS) to be installed.\nrequire(mgcv)\n  \nset.seed(2) ## simulate some data... \nn <- 400\ndat <- gamSim(1,n=n,dist=\"normal\",scale=2)\n## regular gam fit for comparison...\nb0 <- gam(y~s(x0)+s(x1) + s(x2)+s(x3),data=dat,method=\"REML\")\n\n## Set directory and file name for file containing jags code.\n## In real use you would *never* use tempdir() for this. It is\n## only done here to keep CRAN happy, and avoid any chance of\n## an accidental overwrite. Instead you would use",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "k.check",
 "category": "mgcvパッケージ",
 "syntax": "k.check(b, subsample=5000, n.rep=400)",
 "description": "mgcv パッケージの関数で、公式見出しは「Checking smooth basis dimension」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(1,n=200)\nb<-gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nplot(b,pages=1)\nk.check(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ldTweedie",
 "category": "mgcvパッケージ",
 "syntax": "ldTweedie(y,mu=y,p=1.5,phi=1,rho=NA,theta=NA,a=1.001,b=1.999,all.derivs=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Log Tweedie density evaluation」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  library(mgcv)\n  ## convergence to Poisson illustrated\n  ## notice how p>1.1 is OK\n  y <- seq(1e-10,10,length=1000)\n  p <- c(1.0001,1.001,1.01,1.1,1.2,1.5,1.8,2)\n  phi <- .5\n  fy <- exp(ldTweedie(y,mu=2,p=p[1],phi=phi)[,1])\n  plot(y,fy,type=\"l\",ylim=c(0,3),main=\"Tweedie density as p changes\")\n  for (i in 2:length(p)) {\n    fy <- exp(ldTweedie(y,mu=2,p=p[i],phi=phi)[,1])\n    lines(y,fy,col=i)\n  }",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ldetS",
 "category": "mgcvパッケージ",
 "syntax": "ldetS(Sl, rho, fixed, np, root = FALSE, repara = TRUE, nt = 1,deriv=2,sparse=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Getting log generalized determinant of penalty matrices」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "ldetS",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "linear.functional.terms",
 "category": "mgcvパッケージ",
 "syntax": "linear.functional.terms",
 "description": "mgcv パッケージの関数で、公式見出しは「Linear functionals of a smooth in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "### matrix argument `linear operator' smoothing\nlibrary(mgcv)\nset.seed(0)\n\n###############################\n## simple summation example...#\n###############################\n\nn<-400\nsig<-2\nx <- runif(n, 0, .9)\nf2 <- function(x) 0.2*x^11*(10*(1-x))^6+10*(10*x)^3*(1-x)^10\nx1 <- x + .1\n\nf <- f2(x) + f2(x1)  ## response is sum of f at two adjacent x values \ny <- f + rnorm(n)*sig\n\nX <- matrix(c(x,x1),n,2) ## matrix covariate contains both x values\nb <- gam(y~s(X))         \n\nplot(b)  ## reconstruction of f\nplot(f,fitted(b))\n\n## example of prediction with summation convention...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "function.predictors",
 "category": "mgcvパッケージ",
 "syntax": "function.predictors",
 "description": "mgcv パッケージの関数で、公式見出しは「Linear functionals of a smooth in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "### matrix argument `linear operator' smoothing\nlibrary(mgcv)\nset.seed(0)\n\n###############################\n## simple summation example...#\n###############################\n\nn<-400\nsig<-2\nx <- runif(n, 0, .9)\nf2 <- function(x) 0.2*x^11*(10*(1-x))^6+10*(10*x)^3*(1-x)^10\nx1 <- x + .1\n\nf <- f2(x) + f2(x1)  ## response is sum of f at two adjacent x values \ny <- f + rnorm(n)*sig\n\nX <- matrix(c(x,x1),n,2) ## matrix covariate contains both x values\nb <- gam(y~s(X))         \n\nplot(b)  ## reconstruction of f\nplot(f,fitted(b))\n\n## example of prediction with summation convention...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "signal.regression",
 "category": "mgcvパッケージ",
 "syntax": "signal.regression",
 "description": "mgcv パッケージの関数で、公式見出しは「Linear functionals of a smooth in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "### matrix argument `linear operator' smoothing\nlibrary(mgcv)\nset.seed(0)\n\n###############################\n## simple summation example...#\n###############################\n\nn<-400\nsig<-2\nx <- runif(n, 0, .9)\nf2 <- function(x) 0.2*x^11*(10*(1-x))^6+10*(10*x)^3*(1-x)^10\nx1 <- x + .1\n\nf <- f2(x) + f2(x1)  ## response is sum of f at two adjacent x values \ny <- f + rnorm(n)*sig\n\nX <- matrix(c(x,x1),n,2) ## matrix covariate contains both x values\nb <- gam(y~s(X))         \n\nplot(b)  ## reconstruction of f\nplot(f,fitted(b))\n\n## example of prediction with summation convention...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik.gam",
 "category": "mgcvパッケージ",
 "syntax": "logLikgam(object,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「AIC and Log likelihood for a fitted GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "logLik.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "AIC.gam",
 "category": "mgcvパッケージ",
 "syntax": "logLikgam(object,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「AIC and Log likelihood for a fitted GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "AIC.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ls.size",
 "category": "mgcvパッケージ",
 "syntax": "ls.size(x)",
 "description": "mgcv パッケージの関数で、公式見出しは「Size of list elements」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nb <- list(M=matrix(runif(100),10,10),quote=\n\"The world is ruled by idiots because only an idiot would want to rule the world.\",\nfam=binomial())\nls.size(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "magic",
 "category": "mgcvパッケージ",
 "syntax": "magic(y,X,sp,S,off,L=NULL,lsp0=NULL,rank=NULL,H=NULL,C=NULL, w=NULL,gamma=1,scale=1,gcv=TRUE,ridge.parameter=NULL, control=list(tol=1e-6,step.half=25,rank.tol= .Machine$double.eps^0.5),extra.rss=0,n.score=length(y),nthreads=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Stable Multiple Smoothing Parameter Estimation by GCV or UBRE」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Use `magic' for a standard additive model fit ... \n   library(mgcv)\n   set.seed(1);n <- 200;sig <- 1\n   dat <- gamSim(1,n=n,scale=sig)\n   k <- 30\n## set up additive model\n   G <- gam(y~s(x0,k=k)+s(x1,k=k)+s(x2,k=k)+s(x3,k=k),fit=FALSE,data=dat)\n## fit using magic (and gam default tolerance)\n   mgfit <- magic(G$y,G$X,G$sp,G$S,G$off,rank=G$rank,\n                  control=list(tol=1e-7,step.half=15))\n## and fit using gam as consistency check\n   b <- gam(G=G)\n   mgfit$sp;b$sp  # compare smoothing parameter estimates\n   edf <- magic.post.proc(G$X,mgfit,G$w)$edf # get e.d.f. per param",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "magic.post.proc",
 "category": "mgcvパッケージ",
 "syntax": "magic.post.proc(X,object,w=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Auxilliary information from magic fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "magic.post.proc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgcv.FAQ",
 "category": "mgcvパッケージ",
 "syntax": "mgcv.FAQ",
 "description": "mgcv パッケージの関数で、公式見出しは「Frequently Asked Questions for package mgcv」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "mgcv.FAQ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgcv.package",
 "category": "mgcvパッケージ",
 "syntax": "mgcv.package",
 "description": "mgcv パッケージの関数で、公式見出しは「Mixed GAM Computation Vehicle with GCV/AIC/REML/NCV smoothness estimation and GAMMs by REML/PQL」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see examples for gam, bam and gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgcv-package",
 "category": "mgcvパッケージ",
 "syntax": "mgcv-package",
 "description": "mgcv パッケージのドキュメント見出し「Mixed GAM Computation Vehicle with GCV/AIC/REML/NCV smoothness estimation and GAMMs by REML/PQL」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "mgcv-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgcv",
 "category": "mgcvパッケージ",
 "syntax": "mgcv",
 "description": "mgcv パッケージの関数で、公式見出しは「Mixed GAM Computation Vehicle with GCV/AIC/REML/NCV smoothness estimation and GAMMs by REML/PQL」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see examples for gam, bam and gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mgcv.parallel",
 "category": "mgcvパッケージ",
 "syntax": "mgcv.parallel",
 "description": "mgcv パッケージの関数で、公式見出しは「Parallel computation in mgcv.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## illustration of multi-threading with gam...\n\nrequire(mgcv);set.seed(9)\ndat <- gamSim(1,n=2000,dist=\"poisson\",scale=.1)\nk <- 12;bs <- \"cr\";ctrl <- list(nthreads=2)\n\nsystem.time(b1<-gam(y~s(x0,bs=bs)+s(x1,bs=bs)+s(x2,bs=bs,k=k)\n            ,family=poisson,data=dat,method=\"REML\"))[3]\n\nsystem.time(b2<-gam(y~s(x0,bs=bs)+s(x1,bs=bs)+s(x2,bs=bs,k=k),\n            family=poisson,data=dat,method=\"REML\",control=ctrl))[3]\n\n## Poisson example on a cluster with 'bam'. \n## Note that there is some overhead in initializing the \n## computation on the cluster, associated with loading ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mini.roots",
 "category": "mgcvパッケージ",
 "syntax": "mini.roots(S, off, np, rank = NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Obtain square roots of penalty matrices」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "mini.roots",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "missing.data",
 "category": "mgcvパッケージ",
 "syntax": "missing.data",
 "description": "mgcv パッケージの関数で、公式見出しは「Missing data in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## The example takes a couple of minutes to run...\n\nrequire(mgcv)\npar(mfrow=c(4,4),mar=c(4,4,1,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "model.matrix.gam",
 "category": "mgcvパッケージ",
 "syntax": "model.matrixgam(object, ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract model matrix from GAM fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \nrequire(mgcv)\nn <- 15\nx <- runif(n)\ny <- sin(x*2*pi) + rnorm(n)*.2\nmod <- gam(y~s(x,bs=\"cc\",k=6),knots=list(x=seq(0,1,length=6)))\nmodel.matrix(mod)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mono.con",
 "category": "mgcvパッケージ",
 "syntax": "mono.con(x,up=TRUE,lower=NA,upper=NA)",
 "description": "mgcv パッケージの関数で、公式見出しは「Monotonicity constraints for a cubic regression spline」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?pcls",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mroot",
 "category": "mgcvパッケージ",
 "syntax": "mroot(A,rank=NULL,method=\"chol\")",
 "description": "mgcv パッケージの関数で、公式見出しは「Smallest square root of matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(0)\n  a <- matrix(runif(24),6,4)\n  A <- a%*%t(a) ## A is +ve semi-definite, rank 4\n  B <- mroot(A) ## default pivoted choleski method\n  tol <- 100*.Machine$double.eps\n  chol.err <- max(abs(A-B%*%t(B)));chol.err\n  if (chol.err>tol) warning(\"mroot (chol) suspect\")\n  B <- mroot(A,method=\"svd\") ## svd method\n  svd.err <- max(abs(A-B%*%t(B)));svd.err\n  if (svd.err>tol) warning(\"mroot (svd) suspect\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mvn",
 "category": "mgcvパッケージ",
 "syntax": "mvn(d=2)",
 "description": "mgcv パッケージの関数で、公式見出しは「Multivariate normal additive models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate some data...\nV <- matrix(c(2,1,1,2),2,2)\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 300\nx0 <- runif(n);x1 <- runif(n);\nx2 <- runif(n);x3 <- runif(n)\ny <- matrix(0,n,2)\nfor (i in 1:n) {\n  mu <- c(f0(x0[i])+f1(x1[i]),f2(x2[i]))\n  y[i,] <- rmvn(1,mu,V)\n}\ndat <- data.frame(y0=y[,1],y1=y[,2],x0=x0,x1=x1,x2=x2,x3=x3)\n\n## fit model...\n\nb <- gam(list(y0~s(x0)+s(x1),y1~s(x2)+s(x3)),family=mvn(d=2),data=dat)\nb\nsummary(b)\nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "negbin",
 "category": "mgcvパッケージ",
 "syntax": "negbin(theta = stop(\"'theta' must be specified\"), link = \"log\") nb(theta = NULL, link = \"log\")",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM negative binomial families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3)\nn<-400\ndat <- gamSim(1,n=n)\ng <- exp(dat$f/5)\n\n## negative binomial data... \ndat$y <- rnbinom(g,size=3,mu=g)\n## known theta fit ...\nb0 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=negbin(3),data=dat)\nplot(b0,pages=1)\nprint(b0)\n\n## same with theta estimation...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=nb(),data=dat)\nplot(b,pages=1)\nprint(b)\nb$family$getTheta(TRUE) ## extract final theta estimate\n\n\n## another example...\nset.seed(1)\nf <- dat$f\nf <- f - min(f)+5;g <- f^2/10\ndat$y <- rnbinom(g,size=3,mu=g)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nb",
 "category": "mgcvパッケージ",
 "syntax": "negbin(theta = stop(\"'theta' must be specified\"), link = \"log\") nb(theta = NULL, link = \"log\")",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM negative binomial families」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3)\nn<-400\ndat <- gamSim(1,n=n)\ng <- exp(dat$f/5)\n\n## negative binomial data... \ndat$y <- rnbinom(g,size=3,mu=g)\n## known theta fit ...\nb0 <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=negbin(3),data=dat)\nplot(b0,pages=1)\nprint(b0)\n\n## same with theta estimation...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=nb(),data=dat)\nplot(b,pages=1)\nprint(b)\nb$family$getTheta(TRUE) ## extract final theta estimate\n\n\n## another example...\nset.seed(1)\nf <- dat$f\nf <- f - min(f)+5;g <- f^2/10\ndat$y <- rnbinom(g,size=3,mu=g)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "new.name",
 "category": "mgcvパッケージ",
 "syntax": "new.name(proposed,old.names)",
 "description": "mgcv パッケージの関数で、公式見出しは「Obtain a name for a new variable that is not already in use」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nold <- c(\"a\",\"tuba\",\"is\",\"tubby\")\nnew.name(\"tubby\",old)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "notExp",
 "category": "mgcvパッケージ",
 "syntax": "notExp(x) notLog(x)",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions for better-than-log positive parameterization」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Illustrate the notExp function: \n## less steep than exp, but still monotonic.\nrequire(mgcv)\nx <- -100:100/10\nop <- par(mfrow=c(2,2))\nplot(x,notExp(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\nx <- x/4\nplot(x,notExp(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\npar(op)\nrange(notLog(notExp(x))-x) # show that inverse works!",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "notLog",
 "category": "mgcvパッケージ",
 "syntax": "notExp(x) notLog(x)",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions for better-than-log positive parameterization」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Illustrate the notExp function: \n## less steep than exp, but still monotonic.\nrequire(mgcv)\nx <- -100:100/10\nop <- par(mfrow=c(2,2))\nplot(x,notExp(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\nx <- x/4\nplot(x,notExp(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\npar(op)\nrange(notLog(notExp(x))-x) # show that inverse works!",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "notExp2",
 "category": "mgcvパッケージ",
 "syntax": "notExp2(x,d=.Options$mgcv.vc.logrange,b=1/d) notLog2(x,d=.Options$mgcv.vc.logrange,b=1/d)",
 "description": "mgcv パッケージの関数で、公式見出しは「Alternative to log parameterization for variance components」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Illustrate the notExp2 function:\nrequire(mgcv)\nx <- seq(-50,50,length=1000)\nop <- par(mfrow=c(2,2))\nplot(x,notExp2(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp2(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\nx <- x/4\nplot(x,notExp2(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp2(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "notLog2",
 "category": "mgcvパッケージ",
 "syntax": "notExp2(x,d=.Options$mgcv.vc.logrange,b=1/d) notLog2(x,d=.Options$mgcv.vc.logrange,b=1/d)",
 "description": "mgcv パッケージの関数で、公式見出しは「Alternative to log parameterization for variance components」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Illustrate the notExp2 function:\nrequire(mgcv)\nx <- seq(-50,50,length=1000)\nop <- par(mfrow=c(2,2))\nplot(x,notExp2(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp2(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\nx <- x/4\nplot(x,notExp2(x),type=\"l\")\nlines(x,exp(x),col=2)\nplot(x,log(notExp2(x)),type=\"l\")\nlines(x,log(exp(x)),col=2) # redundancy intended\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "null.space.dimension",
 "category": "mgcvパッケージ",
 "syntax": "null.space.dimension(d,m)",
 "description": "mgcv パッケージの関数で、公式見出しは「The basis of the space of un-penalized functions for a TPRS」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nnull.space.dimension(2,0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ocat",
 "category": "mgcvパッケージ",
 "syntax": "ocat(theta=NULL,link=\"identity\",R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM ordered categorical family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Simulate some ordered categorical data...\nset.seed(3);n<-400\ndat <- gamSim(1,n=n)\ndat$f <- dat$f - mean(dat$f)\n\nalpha <- c(-Inf,-1,0,5,Inf)\nR <- length(alpha)-1\ny <- dat$f\nu <- runif(n)\nu <- dat$f + log(u/(1-u)) \nfor (i in 1:R) {\n  y[u > alpha[i]&u <= alpha[i+1]] <- i\n}\ndat$y <- y\n\n## plot the data...\npar(mfrow=c(2,2))\nwith(dat,plot(x0,y));with(dat,plot(x1,y))\nwith(dat,plot(x2,y));with(dat,plot(x3,y))\n\n## fit ocat model to data...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=ocat(R=R),data=dat)\nb\nplot(b,pages=1)\ngam.check(b)\nsummary(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ordered.categorical",
 "category": "mgcvパッケージ",
 "syntax": "ocat(theta=NULL,link=\"identity\",R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM ordered categorical family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Simulate some ordered categorical data...\nset.seed(3);n<-400\ndat <- gamSim(1,n=n)\ndat$f <- dat$f - mean(dat$f)\n\nalpha <- c(-Inf,-1,0,5,Inf)\nR <- length(alpha)-1\ny <- dat$f\nu <- runif(n)\nu <- dat$f + log(u/(1-u)) \nfor (i in 1:R) {\n  y[u > alpha[i]&u <= alpha[i+1]] <- i\n}\ndat$y <- y\n\n## plot the data...\npar(mfrow=c(2,2))\nwith(dat,plot(x0,y));with(dat,plot(x1,y))\nwith(dat,plot(x2,y));with(dat,plot(x3,y))\n\n## fit ocat model to data...\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=ocat(R=R),data=dat)\nb\nplot(b,pages=1)\ngam.check(b)\nsummary(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "one.se.rule",
 "category": "mgcvパッケージ",
 "syntax": "one.se.rule",
 "description": "mgcv パッケージの関数で、公式見出しは「The one standard error rule for smoother models」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \nrequire(mgcv)\nset.seed(2) ## simulate some data...\ndat <- gamSim(1,n=400,dist=\"normal\",scale=2)\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat,method=\"REML\")\nb\n## only the first 3 smoothing parameters are candidates for\n## increasing here...\nV <- sp.vcov(b)[1:3,1:3] ## the approx cov matrix of sps\nd <- diag(V)^.5          ## sp se.\n## compute the log smoothing parameter step...\nd <- sqrt(2*length(d))/d%*%solve(V,d)*d\nsp <- b$sp ## extract original sp estimates\nsp[1:3] <- sp[1:3]*exp(d) ## apply the step\n## refit with the increased smoothing parameters...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pcls",
 "category": "mgcvパッケージ",
 "syntax": "pcls(M)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Constrained Least Squares Fitting」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n# first an un-penalized example - fit E(y)=a+bx subject to a>0\nset.seed(0)\nn <- 100\nx <- runif(n); y <- x - 0.2 + rnorm(n)*0.1\nM <- list(X=matrix(0,n,2),p=c(0.1,0.5),off=array(0,0),S=list(),\nAin=matrix(0,1,2),bin=0,C=matrix(0,0,0),sp=array(0,0),y=y,w=y*0+1)\nM$X[,1] <- 1; M$X[,2] <- x; M$Ain[1,] <- c(1,0)\npcls(M) -> M$p\nplot(x,y); abline(M$p,col=2); abline(coef(lm(y~x)),col=3)\n\n# Penalized example: monotonic penalized regression spline .....\n\n# Generate data from a monotonic truth.\nx <- runif(100)*4-1;x <- sort(x);\nf <- exp(4*x)/(1+exp(4*x)); y <- f+rnorm(100)*0.1; plot(x,y)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "corMatrix.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Dim.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logDet.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "solve.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdIdnot",
 "category": "mgcvパッケージ",
 "syntax": "pdIdnot(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Overflow proof pdMat class for multiples of the identity matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdConstruct.pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdFactor.pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdMatrix.pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coef.pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.pdTens",
 "category": "mgcvパッケージ",
 "syntax": "pdTens(value = numeric(0), form = NULL, nam = NULL, data = sys.frame(sys.parent()))",
 "description": "mgcv パッケージの関数で、公式見出しは「Functions implementing a pdMat class for tensor product smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# see gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pen.edf",
 "category": "mgcvパッケージ",
 "syntax": "pen.edf(x)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract the effective degrees of freedom associated with each penalty in a gam fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \n  require(mgcv)\n  set.seed(20) \n  dat <- gamSim(1,n=400,scale=2) ## simulate data\n  ## following `t2' smooth basically separates smooth \n  ## of x0,x1 into main effects + interaction.... \n  \n  b <- gam(y~t2(x0,x1,bs=\"tp\",m=1,k=7)+s(x2)+s(x3),\n           data=dat,method=\"ML\")\n  pen.edf(b)\n  \n  ## label \"rr\" indicates interaction edf (range space times range space)\n  ## label \"nr\" (null space for x0 times range space for x1) is main\n  ##            effect for x1.\n  ## label \"rn\" is main effect for x0\n  ## clearly interaction is negligible\n  \n  ## second example with higher order marginals. \n  ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "place.knots",
 "category": "mgcvパッケージ",
 "syntax": "place.knots(x,nk)",
 "description": "mgcv パッケージの関数で、公式見出しは「Automatically place a set of knots evenly through covariate values」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nx<-runif(30)\nplace.knots(x,7)\nrm(x)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.gam",
 "category": "mgcvパッケージ",
 "syntax": "plotgam(x,residuals=FALSE,rug=NULL,se=TRUE,pages=0,select=NULL,scale=-1, n=100,n2=40,n3=3,theta=30,phi=30,jit=FALSE,xlab=NULL, ylab=NULL,main=NULL,ylim=NULL,xlim=NULL,too.far=0.1, all.terms=FALSE,shade=FALSE,shade.col=\"gray80\",shift=0, trans=I,seWithMean=FALSE,unconditional=FALSE,by.resids=FALSE, scheme=0,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Default GAM plotting」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n## fake some data...\nf1 <- function(x) {exp(2 * x)}\nf2 <- function(x) { \n  0.2*x^11*(10*(1-x))^6+10*(10*x)^3*(1-x)^10 \n}\nf3 <- function(x) {x*0}\n\nn<-200\nsig2<-4\nx0 <- rep(1:4,50)\nx1 <- runif(n, 0, 1)\nx2 <- runif(n, 0, 1)\nx3 <- runif(n, 0, 1)\ne <- rnorm(n, 0, sqrt(sig2))\ny <- 2*x0 + f1(x1) + f2(x2) + f3(x3) + e\nx0 <- factor(x0)\n\n## fit and plot...\nb<-gam(y~x0+s(x1)+s(x2)+s(x3))\nplot(b,pages=1,residuals=TRUE,all.terms=TRUE,shade=TRUE,shade.col=2)\nplot(b,pages=1,seWithMean=TRUE) ## better coverage intervals\n\n## just parametric term alone...\ntermplot(b,terms=\"x0\",se=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "polys.plot",
 "category": "mgcvパッケージ",
 "syntax": "polys.plot(pc,z=NULL,scheme=\"heat\",lab=\"\",...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Plot geographic regions defined as polygons」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see also ?mrf for use of z\nrequire(mgcv)\ndata(columb.polys)\npolys.plot(columb.polys)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.bam",
 "category": "mgcvパッケージ",
 "syntax": "predictbam(object,newdata,type=\"link\",se.fit=FALSE,terms=NULL, exclude=NULL,block.size=50000,newdata.guaranteed=FALSE, na.action=na.pass,cluster=NULL,discrete=TRUE,n.threads=1,gc.level=0,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction from fitted Big Additive Model model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## for parallel computing see examples for ?bam\n\n## for general useage follow examples in ?predict.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "predict.gam",
 "category": "mgcvパッケージ",
 "syntax": "predictgam(object,newdata,type=\"link\",se.fit=FALSE,terms=NULL, exclude=NULL,block.size=NULL,newdata.guaranteed=FALSE, na.action=na.pass,unconditional=FALSE,iterms.type=NULL,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction from fitted GAM model」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nn <- 200\nsig <- 2\ndat <- gamSim(1,n=n,scale=sig)\n\nb <- gam(y~s(x0)+s(I(x1^2))+s(x2)+offset(x3),data=dat)\n\nnewd <- data.frame(x0=(0:30)/30,x1=(0:30)/30,x2=(0:30)/30,x3=(0:30)/30)\npred <- predict.gam(b,newd)\npred0 <- predict(b,newd,exclude=\"s(x0)\") ## prediction excluding a term\n## ...and the same, but without needing to provide x0 prediction data...\nnewd1 <- newd;newd1$x0 <- NULL ## remove x0 from `newd1'\npred1 <- predict(b,newd1,exclude=\"s(x0)\",newdata.guaranteed=TRUE)\n\n## custom perspective plot...\n\nm1 <- 20;m2 <- 30; n <- m1*m2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.gam",
 "category": "mgcvパッケージ",
 "syntax": "printgam(x, ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Print a Generalized Additive Model object.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "print.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "psum.chisq",
 "category": "mgcvパッケージ",
 "syntax": "psum.chisq(q,lb,df=rep(1,length(lb)),nc=rep(0,length(lb)),sigz=0, lower.tail=FALSE,tol=2e-5,nlim=100000,trace=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「Evaluate the c.d.f. of a weighted sum of chi-squared deviates」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  lb <- c(4.1,1.2,1e-3,-1) ## weights\n  df <- c(2,1,1,1) ## degrees of freedom\n  nc <- c(1,1.5,4,1) ## non-centrality parameter\n  q <- c(1,6,20) ## quantiles to evaluate\n\n  psum.chisq(q,lb,df,nc)\n\n  ## same by simulation...\n  \n  psc.sim <- function(q,lb,df=lb*0+1,nc=df*0,ns=10000) {\n    r <- length(lb);p <- q\n    X <- rowSums(rep(lb,each=ns) *\n         matrix(rchisq(r*ns,rep(df,each=ns),rep(nc,each=ns)),ns,r))\n    apply(matrix(q),1,function(q) mean(X>q))\t \n  } ## psc.sim\n  \n  psum.chisq(q,lb,df,nc)\n  psc.sim(q,lb,df,nc,100000)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qq.gam",
 "category": "mgcvパッケージ",
 "syntax": "qq.gam(object, rep=0, level=.9,s.rep=10, type=c(\"deviance\",\"pearson\",\"response\"), pch=\".\", rl.col=2, rep.col=\"gray80\", ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「QQ plots for gam model residuals」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate binomial data...\nset.seed(0)\nn.samp <- 400\ndat <- gamSim(1,n=n.samp,dist=\"binary\",scale=.33)\np <- binomial()$linkinv(dat$f) ## binomial p\nn <- sample(c(1,3),n.samp,replace=TRUE) ## binomial n\ndat$y <- rbinom(n,n,p)\ndat$n <- n\n\nlr.fit <- gam(y/n~s(x0)+s(x1)+s(x2)+s(x3)\n             ,family=binomial,data=dat,weights=n,method=\"REML\")\n\npar(mfrow=c(2,2))\n## normal QQ-plot of deviance residuals\nqqnorm(residuals(lr.fit),pch=19,cex=.3)\n## Quick QQ-plot of deviance residuals\nqq.gam(lr.fit,pch=19,cex=.3)\n## Simulation based QQ-plot with reference bands ",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rTweedie",
 "category": "mgcvパッケージ",
 "syntax": "rTweedie(mu,p=1.5,phi=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate Tweedie random deviates」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " library(mgcv)\n f2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 *\n            (10 * x)^3 * (1 - x)^10\n n <- 300\n x <- runif(n)\n mu <- exp(f2(x)/3+.1);x <- x*10 - 4\n y <- rTweedie(mu,p=1.5,phi=1.3)\n b <- gam(y~s(x,k=20),family=Tweedie(p=1.5))\n b\n plot(b)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "residuals.gam",
 "category": "mgcvパッケージ",
 "syntax": "residualsgam(object, type = \"deviance\",...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generalized Additive Model residuals」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "residuals.gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rig",
 "category": "mgcvパッケージ",
 "syntax": "rig(n,mean,scale)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate inverse Gaussian random deviates」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nset.seed(7)\n## An inverse.gaussian GAM example, by modify `gamSim' output... \ndat <- gamSim(1,n=400,dist=\"normal\",scale=1)\ndat$f <- dat$f/4 ## true linear predictor \nEy <- exp(dat$f);scale <- .5 ## mean and GLM scale parameter\n## simulate inverse Gaussian response...\ndat$y <- rig(Ey,mean=Ey,scale=.2)\nbig <- gam(y~ s(x0)+ s(x1)+s(x2)+s(x3),family=inverse.gaussian(link=log),\n          data=dat,method=\"REML\")\nplot(big,pages=1)\ngam.check(big)\nsummary(big)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rmvn",
 "category": "mgcvパッケージ",
 "syntax": "rmvn(n,mu,V) r.mvt(n,mu,V,df) dmvn(x,mu,V,R=NULL) d.mvt(x,mu,V,df,R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate from or evaluate multivariate normal or t densities.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nV <- matrix(c(2,1,1,2),2,2) \nmu <- c(1,3)\nn <- 1000\nz <- rmvn(n,mu,V)\ncrossprod(sweep(z,2,colMeans(z)))/n ## observed covariance matrix\ncolMeans(z) ## observed mu\ndmvn(z,mu,V)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dmvn",
 "category": "mgcvパッケージ",
 "syntax": "rmvn(n,mu,V) r.mvt(n,mu,V,df) dmvn(x,mu,V,R=NULL) d.mvt(x,mu,V,df,R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate from or evaluate multivariate normal or t densities.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nV <- matrix(c(2,1,1,2),2,2) \nmu <- c(1,3)\nn <- 1000\nz <- rmvn(n,mu,V)\ncrossprod(sweep(z,2,colMeans(z)))/n ## observed covariance matrix\ncolMeans(z) ## observed mu\ndmvn(z,mu,V)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "r.mvt",
 "category": "mgcvパッケージ",
 "syntax": "rmvn(n,mu,V) r.mvt(n,mu,V,df) dmvn(x,mu,V,R=NULL) d.mvt(x,mu,V,df,R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate from or evaluate multivariate normal or t densities.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nV <- matrix(c(2,1,1,2),2,2) \nmu <- c(1,3)\nn <- 1000\nz <- rmvn(n,mu,V)\ncrossprod(sweep(z,2,colMeans(z)))/n ## observed covariance matrix\ncolMeans(z) ## observed mu\ndmvn(z,mu,V)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "d.mvt",
 "category": "mgcvパッケージ",
 "syntax": "rmvn(n,mu,V) r.mvt(n,mu,V,df) dmvn(x,mu,V,R=NULL) d.mvt(x,mu,V,df,R=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generate from or evaluate multivariate normal or t densities.」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nV <- matrix(c(2,1,1,2),2,2) \nmu <- c(1,3)\nn <- 1000\nz <- rmvn(n,mu,V)\ncrossprod(sweep(z,2,colMeans(z)))/n ## observed covariance matrix\ncolMeans(z) ## observed mu\ndmvn(z,mu,V)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "s",
 "category": "mgcvパッケージ",
 "syntax": "s(..., k=-1,fx=FALSE,bs=\"tp\",m=NA,by=NA,xt=NULL,id=NULL,sp=NULL,pc=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Defining smooths in GAM formulae」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# example utilising `by' variables\nlibrary(mgcv)\nset.seed(0)\nn<-200;sig2<-4\nx1 <- runif(n, 0, 1);x2 <- runif(n, 0, 1);x3 <- runif(n, 0, 1)\nfac<-c(rep(1,n/2),rep(2,n/2)) # create factor\nfac.1<-rep(0,n)+(fac==1);fac.2<-1-fac.1 # and dummy variables\nfac<-as.factor(fac)\nf1 <-  exp(2 * x1) - 3.75887\nf2 <-  0.2 * x1^11 * (10 * (1 - x1))^6 + 10 * (10 * x1)^3 * (1 - x1)^10\nf<-f1*fac.1+f2*fac.2+x2\ne <- rnorm(n, 0, sqrt(abs(sig2)))\ny <- f + e\n# NOTE: smooths will be centered, so need to include fac in model....\nb<-gam(y~fac+s(x1,by=fac)+x2) \nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "scat",
 "category": "mgcvパッケージ",
 "syntax": "scat(theta = NULL, link = \"identity\",min.df=3)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM scaled t family for heavy tailed data」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Simulate some t data...\nset.seed(3);n<-400\ndat <- gamSim(1,n=n)\ndat$y <- dat$f + rt(n,df=4)*2\n\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=scat(link=\"identity\"),data=dat)\n\nb\nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "t.scaled",
 "category": "mgcvパッケージ",
 "syntax": "scat(theta = NULL, link = \"identity\",min.df=3)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM scaled t family for heavy tailed data」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Simulate some t data...\nset.seed(3);n<-400\ndat <- gamSim(1,n=n)\ndat$y <- dat$f + rt(n,df=4)*2\n\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),family=scat(link=\"identity\"),data=dat)\n\nb\nplot(b,pages=1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sdiag",
 "category": "mgcvパッケージ",
 "syntax": "sdiag(A,k=0) sdiag(A,k=0) <- value",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract or modify diagonals of a matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nA <- matrix(1:35,7,5)\nA\nsdiag(A,1) ## first super diagonal\nsdiag(A,-1) ## first sub diagonal\n\nsdiag(A) <- 1 ## leading diagonal set to 1\nsdiag(A,3) <- c(-1,-2) ## set 3rd super diagonal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sdiag<-",
 "category": "mgcvパッケージ",
 "syntax": "sdiag(A,k=0) sdiag(A,k=0) <- value",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract or modify diagonals of a matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nA <- matrix(1:35,7,5)\nA\nsdiag(A,1) ## first super diagonal\nsdiag(A,-1) ## first sub diagonal\n\nsdiag(A) <- 1 ## leading diagonal set to 1\nsdiag(A,3) <- c(-1,-2) ## set 3rd super diagonal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "shash",
 "category": "mgcvパッケージ",
 "syntax": "shash(link = list(\"identity\", \"logeb\", \"identity\", \"identity\"), b = 1e-2, phiPen = 1e-3)",
 "description": "mgcv パッケージの関数で、公式見出しは「Sinh-arcsinh location scale and shape model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "###############\n# Shash dataset\n###############\n##  Simulate some data from shash\nset.seed(847)\nn <- 1000\nx <- seq(-4, 4, length.out = n)\n\nX <- cbind(1, x, x^2)\nbeta <- c(4, 1, 1)\nmu <- X %*% beta \n\nsigma =  .5+0.4*(x+4)*.5            # Scale\neps = 2*sin(x)                      # Skewness\ndel = 1 + 0.2*cos(3*x)              # Kurtosis\n\ndat <-  mu + (del*sigma)*sinh((1/del)*asinh(qnorm(runif(n))) + (eps/del))\ndataf <- data.frame(cbind(dat, x))\nnames(dataf) <- c(\"y\", \"x\")\nplot(x, dat, xlab = \"x\", ylab = \"y\")\n\n## Fit model",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "single.index",
 "category": "mgcvパッケージ",
 "syntax": "single.index",
 "description": "mgcv パッケージの関数で、公式見出しは「Single index models with mgcv」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "slanczos",
 "category": "mgcvパッケージ",
 "syntax": "slanczos(A,k=10,kl=-1,tol=.Machine$double.eps^.5,nt=1)",
 "description": "mgcv パッケージの関数で、公式見出しは「Compute truncated eigen decomposition of a symmetric matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " require(mgcv)\n ## create some x's and knots...\n set.seed(1);\n n <- 700;A <- matrix(runif(n*n),n,n);A <- A+t(A)\n \n ## compare timings of slanczos and eigen\n system.time(er <- slanczos(A,10))\n system.time(um <- eigen(A,symmetric=TRUE))\n \n ## confirm values are the same...\n ind <- c(1:6,(n-3):n)\n range(er$values-um$values[ind]);range(abs(er$vectors)-abs(um$vectors[,ind]))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct",
 "category": "mgcvパッケージ",
 "syntax": "smooth.construct(object,data,knots) smooth.construct2(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Constructor functions for smooth terms in a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Adding a penalized truncated power basis class and methods\n## as favoured by Ruppert, Wand and Carroll (2003) \n## Semiparametric regression CUP. (No advantage to actually\n## using this, since mgcv can happily handle non-identity \n## penalties.)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct2",
 "category": "mgcvパッケージ",
 "syntax": "smooth.construct(object,data,knots) smooth.construct2(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Constructor functions for smooth terms in a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Adding a penalized truncated power basis class and methods\n## as favoured by Ruppert, Wand and Carroll (2003) \n## Semiparametric regression CUP. (No advantage to actually\n## using this, since mgcv can happily handle non-identity \n## penalties.)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "user.defined.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.construct(object,data,knots) smooth.construct2(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Constructor functions for smooth terms in a GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Adding a penalized truncated power basis class and methods\n## as favoured by Ruppert, Wand and Carroll (2003) \n## Semiparametric regression CUP. (No advantage to actually\n## using this, since mgcv can happily handle non-identity \n## penalties.)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.ad.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructad.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Adaptive smooths in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Comparison using an example taken from AdaptFit\n## library(AdaptFit)\nrequire(mgcv)\nset.seed(0)\nx <- 1:1000/1000\nmu <- exp(-400*(x-.6)^2)+5*exp(-500*(x-.75)^2)/3+2*exp(-500*(x-.9)^2)\ny <- mu+0.5*rnorm(1000)\n\n##fit with default knots\n## y.fit <- asp(y~f(x))\n\npar(mfrow=c(2,2))\n## plot(y.fit,main=round(cor(fitted(y.fit),mu),digits=4))\n## lines(x,mu,col=2)\n\nb <- gam(y~s(x,bs=\"ad\",k=40,m=5)) ## adaptive\nplot(b,shade=TRUE,main=round(cor(fitted(b),mu),digits=4))\nlines(x,mu-mean(mu),col=2)\n \nb <- gam(y~s(x,k=40))             ## non-adaptive\nplot(b,shade=TRUE,main=round(cor(fitted(b),mu),digits=4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "adaptive.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructad.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Adaptive smooths in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Comparison using an example taken from AdaptFit\n## library(AdaptFit)\nrequire(mgcv)\nset.seed(0)\nx <- 1:1000/1000\nmu <- exp(-400*(x-.6)^2)+5*exp(-500*(x-.75)^2)/3+2*exp(-500*(x-.9)^2)\ny <- mu+0.5*rnorm(1000)\n\n##fit with default knots\n## y.fit <- asp(y~f(x))\n\npar(mfrow=c(2,2))\n## plot(y.fit,main=round(cor(fitted(y.fit),mu),digits=4))\n## lines(x,mu,col=2)\n\nb <- gam(y~s(x,bs=\"ad\",k=40,m=5)) ## adaptive\nplot(b,shade=TRUE,main=round(cor(fitted(b),mu),digits=4))\nlines(x,mu-mean(mu),col=2)\n \nb <- gam(y~s(x,k=40))             ## non-adaptive\nplot(b,shade=TRUE,main=round(cor(fitted(b),mu),digits=4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.bs.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructbs.smooth.spec(object, data, knots) Predict.matrixBspline.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized B-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(5)\n  dat <- gamSim(1,n=400,dist=\"normal\",scale=2)\n  bs <- \"bs\"\n  ## note the double penalty on the s(x2) term...\n  b <- gam(y~s(x0,bs=bs,m=c(4,2))+s(x1,bs=bs)+s(x2,k=15,bs=bs,m=c(4,3,0))+\n           s(x3,bs=bs,m=c(1,0)),data=dat,method=\"REML\")\n  plot(b,pages=1)\n\n  ## Extrapolation example, illustrating the importance of considering\n  ## the penalty carefully if extrapolating...\n  f3 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * (10 * x)^3 * \n              (1 - x)^10 ## test function\n  n <- 100;x <- runif(n)\n  y <- f3(x) + rnorm(n)*2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.Bspline.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructbs.smooth.spec(object, data, knots) Predict.matrixBspline.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized B-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(5)\n  dat <- gamSim(1,n=400,dist=\"normal\",scale=2)\n  bs <- \"bs\"\n  ## note the double penalty on the s(x2) term...\n  b <- gam(y~s(x0,bs=bs,m=c(4,2))+s(x1,bs=bs)+s(x2,k=15,bs=bs,m=c(4,3,0))+\n           s(x3,bs=bs,m=c(1,0)),data=dat,method=\"REML\")\n  plot(b,pages=1)\n\n  ## Extrapolation example, illustrating the importance of considering\n  ## the penalty carefully if extrapolating...\n  f3 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * (10 * x)^3 * \n              (1 - x)^10 ## test function\n  n <- 100;x <- runif(n)\n  y <- f3(x) + rnorm(n)*2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "b.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructbs.smooth.spec(object, data, knots) Predict.matrixBspline.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized B-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(5)\n  dat <- gamSim(1,n=400,dist=\"normal\",scale=2)\n  bs <- \"bs\"\n  ## note the double penalty on the s(x2) term...\n  b <- gam(y~s(x0,bs=bs,m=c(4,2))+s(x1,bs=bs)+s(x2,k=15,bs=bs,m=c(4,3,0))+\n           s(x3,bs=bs,m=c(1,0)),data=dat,method=\"REML\")\n  plot(b,pages=1)\n\n  ## Extrapolation example, illustrating the importance of considering\n  ## the penalty carefully if extrapolating...\n  f3 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * (10 * x)^3 * \n              (1 - x)^10 ## test function\n  n <- 100;x <- runif(n)\n  y <- f3(x) + rnorm(n)*2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "d.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructbs.smooth.spec(object, data, knots) Predict.matrixBspline.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized B-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "  require(mgcv)\n  set.seed(5)\n  dat <- gamSim(1,n=400,dist=\"normal\",scale=2)\n  bs <- \"bs\"\n  ## note the double penalty on the s(x2) term...\n  b <- gam(y~s(x0,bs=bs,m=c(4,2))+s(x1,bs=bs)+s(x2,k=15,bs=bs,m=c(4,3,0))+\n           s(x3,bs=bs,m=c(1,0)),data=dat,method=\"REML\")\n  plot(b,pages=1)\n\n  ## Extrapolation example, illustrating the importance of considering\n  ## the penalty carefully if extrapolating...\n  f3 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * (10 * x)^3 * \n              (1 - x)^10 ## test function\n  n <- 100;x <- runif(n)\n  y <- f3(x) + rnorm(n)*2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.cr.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructcr.smooth.spec(object, data, knots) smooth.constructcs.smooth.spec(object, data, knots) smooth.constructcc.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Cubic regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## cyclic spline example...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=seq(0,10,length=12)))\n## or more simply\n   b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=c(0,10)))\n\n## plot results...\n  par(mfrow=c(2,2))\n  plot(x,y);plot(b,select=1,shade=TRUE);lines(x,f-mean(f),col=2)\n  plot(b,select=2,shade=TRUE);plot(fitted(b),residuals(b))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.cs.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructcr.smooth.spec(object, data, knots) smooth.constructcs.smooth.spec(object, data, knots) smooth.constructcc.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Cubic regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## cyclic spline example...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=seq(0,10,length=12)))\n## or more simply\n   b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=c(0,10)))\n\n## plot results...\n  par(mfrow=c(2,2))\n  plot(x,y);plot(b,select=1,shade=TRUE);lines(x,f-mean(f),col=2)\n  plot(b,select=2,shade=TRUE);plot(fitted(b),residuals(b))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.cc.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructcr.smooth.spec(object, data, knots) smooth.constructcs.smooth.spec(object, data, knots) smooth.constructcc.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Cubic regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## cyclic spline example...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=seq(0,10,length=12)))\n## or more simply\n   b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=c(0,10)))\n\n## plot results...\n  par(mfrow=c(2,2))\n  plot(x,y);plot(b,select=1,shade=TRUE);lines(x,f-mean(f),col=2)\n  plot(b,select=2,shade=TRUE);plot(fitted(b),residuals(b))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cubic.regression.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructcr.smooth.spec(object, data, knots) smooth.constructcs.smooth.spec(object, data, knots) smooth.constructcc.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Cubic regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## cyclic spline example...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=seq(0,10,length=12)))\n## or more simply\n   b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=c(0,10)))\n\n## plot results...\n  par(mfrow=c(2,2))\n  plot(x,y);plot(b,select=1,shade=TRUE);lines(x,f-mean(f),col=2)\n  plot(b,select=2,shade=TRUE);plot(fitted(b),residuals(b))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cyclic.cubic.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructcr.smooth.spec(object, data, knots) smooth.constructcs.smooth.spec(object, data, knots) smooth.constructcc.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized Cubic regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## cyclic spline example...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=seq(0,10,length=12)))\n## or more simply\n   b <- gam(y ~ s(x,bs=\"cc\",k=12) + s(z),family=poisson,\n                      knots=list(x=c(0,10)))\n\n## plot results...\n  par(mfrow=c(2,2))\n  plot(x,y);plot(b,select=1,shade=TRUE);lines(x,f-mean(f),col=2)\n  plot(b,select=2,shade=TRUE);plot(fitted(b),residuals(b))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.ds.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructds.smooth.spec(object, data, knots) Predict.matrixduchon.spline(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Duchon 1977 splines」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,bs=\"ds\",m=c(2,0),k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"ds\",m=c(1,.5),k=50),data=data)  ## first deriv penalty\nb1 <- gam(y~s(x,z,bs=\"ds\",m=c(2,.5),k=50),data=data) ## modified 2nd deriv\n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\ndetach(eg)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.duchon.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructds.smooth.spec(object, data, knots) Predict.matrixduchon.spline(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Duchon 1977 splines」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,bs=\"ds\",m=c(2,0),k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"ds\",m=c(1,.5),k=50),data=data)  ## first deriv penalty\nb1 <- gam(y~s(x,z,bs=\"ds\",m=c(2,.5),k=50),data=data) ## modified 2nd deriv\n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\ndetach(eg)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Duchon.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructds.smooth.spec(object, data, knots) Predict.matrixduchon.spline(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Duchon 1977 splines」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,bs=\"ds\",m=c(2,0),k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"ds\",m=c(1,.5),k=50),data=data)  ## first deriv penalty\nb1 <- gam(y~s(x,z,bs=\"ds\",m=c(2,.5),k=50),data=data) ## modified 2nd deriv\n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\ndetach(eg)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.fs.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructfs.smooth.spec(object, data, knots) Predict.matrixfs.interaction(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n## simulate data...\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x,a=2,b=-1) exp(a * x)+b\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;nf <- 25\nfac <- sample(1:nf,n,replace=TRUE)\nx0 <- runif(n);x1 <- runif(n);x2 <- runif(n)\na <- rnorm(nf)*.2 + 2;b <- rnorm(nf)*.5\nf <- f0(x0) + f1(x1,a[fac],b[fac]) + f2(x2)\nfac <- factor(fac)\ny <- f + rnorm(n)*2\n## so response depends on global smooths of x0 and \n## x2, and a smooth of x1 for each level of fac.\n\n## fit model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.fs.interaction",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructfs.smooth.spec(object, data, knots) Predict.matrixfs.interaction(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n## simulate data...\nf0 <- function(x) 2 * sin(pi * x)\nf1 <- function(x,a=2,b=-1) exp(a * x)+b\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;nf <- 25\nfac <- sample(1:nf,n,replace=TRUE)\nx0 <- runif(n);x1 <- runif(n);x2 <- runif(n)\na <- rnorm(nf)*.2 + 2;b <- rnorm(nf)*.5\nf <- f0(x0) + f1(x1,a[fac],b[fac]) + f2(x2)\nfac <- factor(fac)\ny <- f + rnorm(n)*2\n## so response depends on global smooths of x0 and \n## x2, and a smooth of x1 for each level of fac.\n\n## fit model...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.gp.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructgp.smooth.spec(object, data, knots) Predict.matrixgp.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Gaussian process smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"gp\",k=50),data=data)  ## Matern spline default range\nb1 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(1,.5)),data=data)  ## spherical \n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\n## compare non-stationary (b1) and stationary (b2)\nb2 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(-1,.5)),data=data)  ## sph stationary \nvis.gam(b1,theta=30);vis.gam(b2,theta=30)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.gp.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructgp.smooth.spec(object, data, knots) Predict.matrixgp.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Gaussian process smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"gp\",k=50),data=data)  ## Matern spline default range\nb1 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(1,.5)),data=data)  ## spherical \n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\n## compare non-stationary (b1) and stationary (b2)\nb2 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(-1,.5)),data=data)  ## sph stationary \nvis.gam(b1,theta=30);vis.gam(b2,theta=30)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gp.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructgp.smooth.spec(object, data, knots) Predict.matrixgp.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Low rank Gaussian process smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\neg <- gamSim(2,n=200,scale=.05)\nattach(eg)\nop <- par(mfrow=c(2,2),mar=c(4,4,1,1))\nb0 <- gam(y~s(x,z,k=50),data=data)  ## tps\nb <- gam(y~s(x,z,bs=\"gp\",k=50),data=data)  ## Matern spline default range\nb1 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(1,.5)),data=data)  ## spherical \n\npersp(truth$x,truth$z,truth$f,theta=30) ## truth\nvis.gam(b0,theta=30)\nvis.gam(b,theta=30)\nvis.gam(b1,theta=30)\n\n## compare non-stationary (b1) and stationary (b2)\nb2 <- gam(y~s(x,z,bs=\"gp\",k=50,m=c(-1,.5)),data=data)  ## sph stationary \nvis.gam(b1,theta=30);vis.gam(b2,theta=30)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.mrf.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructmrf.smooth.spec(object, data, knots) Predict.matrixmrf.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Markov Random Field Smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Load Columbus Ohio crime data (see ?columbus for details and credits)\ndata(columb)       ## data frame\ndata(columb.polys) ## district shapes list\nxt <- list(polys=columb.polys) ## neighbourhood structure info for MRF\npar(mfrow=c(2,2))\n## First a full rank MRF...\nb <- gam(crime ~ s(district,bs=\"mrf\",xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## Compare to reduced rank version...\nb <- gam(crime ~ s(district,bs=\"mrf\",k=20,xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## An important covariate added...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.mrf.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructmrf.smooth.spec(object, data, knots) Predict.matrixmrf.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Markov Random Field Smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Load Columbus Ohio crime data (see ?columbus for details and credits)\ndata(columb)       ## data frame\ndata(columb.polys) ## district shapes list\nxt <- list(polys=columb.polys) ## neighbourhood structure info for MRF\npar(mfrow=c(2,2))\n## First a full rank MRF...\nb <- gam(crime ~ s(district,bs=\"mrf\",xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## Compare to reduced rank version...\nb <- gam(crime ~ s(district,bs=\"mrf\",k=20,xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## An important covariate added...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mrf",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructmrf.smooth.spec(object, data, knots) Predict.matrixmrf.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Markov Random Field Smooths」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## Load Columbus Ohio crime data (see ?columbus for details and credits)\ndata(columb)       ## data frame\ndata(columb.polys) ## district shapes list\nxt <- list(polys=columb.polys) ## neighbourhood structure info for MRF\npar(mfrow=c(2,2))\n## First a full rank MRF...\nb <- gam(crime ~ s(district,bs=\"mrf\",xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## Compare to reduced rank version...\nb <- gam(crime ~ s(district,bs=\"mrf\",k=20,xt=xt),data=columb,method=\"REML\")\nplot(b,scheme=1)\n## An important covariate added...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.ps.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructps.smooth.spec(object, data, knots) smooth.constructcp.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「P-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam\n## cyclic example ...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson)\n\n## example with supplied knot ranges for x and z (can do just one)\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson,\n           knots=list(x=c(0,10),z=c(0,1))) \n\n## example with supplied knots...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.cp.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructps.smooth.spec(object, data, knots) smooth.constructcp.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「P-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam\n## cyclic example ...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson)\n\n## example with supplied knot ranges for x and z (can do just one)\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson,\n           knots=list(x=c(0,10),z=c(0,1))) \n\n## example with supplied knots...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "p.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructps.smooth.spec(object, data, knots) smooth.constructcp.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「P-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam\n## cyclic example ...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson)\n\n## example with supplied knot ranges for x and z (can do just one)\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson,\n           knots=list(x=c(0,10),z=c(0,1))) \n\n## example with supplied knots...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cyclic.p.spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructps.smooth.spec(object, data, knots) smooth.constructcp.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「P-splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam\n## cyclic example ...\n  require(mgcv)\n  set.seed(6)\n  x <- sort(runif(200)*10)\n  z <- runif(200)\n  f <- sin(x*2*pi/10)+.5\n  y <- rpois(exp(f),exp(f)) \n\n## finished simulating data, now fit model...\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson)\n\n## example with supplied knot ranges for x and z (can do just one)\n  b <- gam(y ~ s(x,bs=\"cp\") + s(z,bs=\"ps\"),family=poisson,\n           knots=list(x=c(0,10),z=c(0,1))) \n\n## example with supplied knots...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.re.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructre.smooth.spec(object, data, knots) Predict.matrixrandom.effect(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Simple random effects in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam.vcomp\n\nrequire(mgcv)\n## simulate simple random effect example\nset.seed(4)\nnb <- 50; n <- 400\nb <- rnorm(nb)*2 ## random effect\nr <- sample(1:nb,n,replace=TRUE) ## r.e. levels\ny <- 2 + b[r] + rnorm(n)\nr <- factor(r)\n## fit model....\nb <- gam(y ~ s(r,bs=\"re\"),method=\"REML\")\ngam.vcomp(b)\n\n## example with supplied precision matrices...\nb <- c(rnorm(nb/2)*2,rnorm(nb/2)*.5) ## random effect now with 2 variances\nr <- sample(1:nb,n,replace=TRUE) ## r.e. levels\ny <- 2 + b[r] + rnorm(n)\nr <- factor(r)\n## known precision matrix components...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.random.effect",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructre.smooth.spec(object, data, knots) Predict.matrixrandom.effect(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Simple random effects in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam.vcomp\n\nrequire(mgcv)\n## simulate simple random effect example\nset.seed(4)\nnb <- 50; n <- 400\nb <- rnorm(nb)*2 ## random effect\nr <- sample(1:nb,n,replace=TRUE) ## r.e. levels\ny <- 2 + b[r] + rnorm(n)\nr <- factor(r)\n## fit model....\nb <- gam(y ~ s(r,bs=\"re\"),method=\"REML\")\ngam.vcomp(b)\n\n## example with supplied precision matrices...\nb <- c(rnorm(nb/2)*2,rnorm(nb/2)*.5) ## random effect now with 2 variances\nr <- sample(1:nb,n,replace=TRUE) ## r.e. levels\ny <- 2 + b[r] + rnorm(n)\nr <- factor(r)\n## known precision matrix components...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.so.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructso.smooth.spec(object,data,knots) smooth.constructsf.smooth.spec(object,data,knots) smooth.constructsw.smooth.spec(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Soap film smoother constructer」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n\n##########################\n## simple test function...\n##########################\n\nfsb <- list(fs.boundary())\nnmax <- 100\n## create some internal knots...\nknots <- data.frame(v=rep(seq(-.5,3,by=.5),4),\n                    w=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n## Simulate some fitting data, inside boundary...\nset.seed(0)\nn<-600\nv <- runif(n)*5-1;w<-runif(n)*2-1\ny <- fs.test(v,w,b=1)\nnames(fsb[[1]]) <- c(\"v\",\"w\")\nind <- inSide(fsb,x=v,y=w) ## remove outsiders\ny <- y + rnorm(n)*.3 ## add noise\ny <- y[ind];v <- v[ind]; w <- w[ind] \nn <- length(y)\n\npar(mfrow=c(3,2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.sf.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructso.smooth.spec(object,data,knots) smooth.constructsf.smooth.spec(object,data,knots) smooth.constructsw.smooth.spec(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Soap film smoother constructer」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n\n##########################\n## simple test function...\n##########################\n\nfsb <- list(fs.boundary())\nnmax <- 100\n## create some internal knots...\nknots <- data.frame(v=rep(seq(-.5,3,by=.5),4),\n                    w=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n## Simulate some fitting data, inside boundary...\nset.seed(0)\nn<-600\nv <- runif(n)*5-1;w<-runif(n)*2-1\ny <- fs.test(v,w,b=1)\nnames(fsb[[1]]) <- c(\"v\",\"w\")\nind <- inSide(fsb,x=v,y=w) ## remove outsiders\ny <- y + rnorm(n)*.3 ## add noise\ny <- y[ind];v <- v[ind]; w <- w[ind] \nn <- length(y)\n\npar(mfrow=c(3,2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.sw.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructso.smooth.spec(object,data,knots) smooth.constructsf.smooth.spec(object,data,knots) smooth.constructsw.smooth.spec(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Soap film smoother constructer」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n\n##########################\n## simple test function...\n##########################\n\nfsb <- list(fs.boundary())\nnmax <- 100\n## create some internal knots...\nknots <- data.frame(v=rep(seq(-.5,3,by=.5),4),\n                    w=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n## Simulate some fitting data, inside boundary...\nset.seed(0)\nn<-600\nv <- runif(n)*5-1;w<-runif(n)*2-1\ny <- fs.test(v,w,b=1)\nnames(fsb[[1]]) <- c(\"v\",\"w\")\nind <- inSide(fsb,x=v,y=w) ## remove outsiders\ny <- y + rnorm(n)*.3 ## add noise\ny <- y[ind];v <- v[ind]; w <- w[ind] \nn <- length(y)\n\npar(mfrow=c(3,2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "soap",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructso.smooth.spec(object,data,knots) smooth.constructsf.smooth.spec(object,data,knots) smooth.constructsw.smooth.spec(object,data,knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Soap film smoother constructer」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n\n##########################\n## simple test function...\n##########################\n\nfsb <- list(fs.boundary())\nnmax <- 100\n## create some internal knots...\nknots <- data.frame(v=rep(seq(-.5,3,by=.5),4),\n                    w=rep(c(-.6,-.3,.3,.6),rep(8,4)))\n## Simulate some fitting data, inside boundary...\nset.seed(0)\nn<-600\nv <- runif(n)*5-1;w<-runif(n)*2-1\ny <- fs.test(v,w,b=1)\nnames(fsb[[1]]) <- c(\"v\",\"w\")\nind <- inSide(fsb,x=v,y=w) ## remove outsiders\ny <- y + rnorm(n)*.3 ## add noise\ny <- y[ind];v <- v[ind]; w <- w[ind] \nn <- length(y)\n\npar(mfrow=c(3,2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.sos.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructsos.smooth.spec(object, data, knots) Predict.matrixsos.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Splines on the sphere」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nset.seed(0)\nn <- 400\n\nf <- function(la,lo) { ## a test function...\n  sin(lo)*cos(la-.3)\n}\n\n## generate with uniform density on sphere...  \nlo <- runif(n)*2*pi-pi ## longitude\nla <- runif(3*n)*pi-pi/2\nind <- runif(3*n)<=cos(la)\nla <- la[ind];\nla <- la[1:n]\n\nff <- f(la,lo)\ny <- ff + rnorm(n)*.2 ## test data\n\n## generate data for plotting truth...\nlam <- seq(-pi/2,pi/2,length=30)\nlom <- seq(-pi,pi,length=60)\ngr <- expand.grid(la=lam,lo=lom)\nfz <- f(gr$la,gr$lo)\nzm <- matrix(fz,30,60)\n\nrequire(mgcv)\ndat <- data.frame(la = la *180/pi,lo = lo *180/pi,y=y)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.sos.smooth",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructsos.smooth.spec(object, data, knots) Predict.matrixsos.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Splines on the sphere」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nset.seed(0)\nn <- 400\n\nf <- function(la,lo) { ## a test function...\n  sin(lo)*cos(la-.3)\n}\n\n## generate with uniform density on sphere...  \nlo <- runif(n)*2*pi-pi ## longitude\nla <- runif(3*n)*pi-pi/2\nind <- runif(3*n)<=cos(la)\nla <- la[ind];\nla <- la[1:n]\n\nff <- f(la,lo)\ny <- ff + rnorm(n)*.2 ## test data\n\n## generate data for plotting truth...\nlam <- seq(-pi/2,pi/2,length=30)\nlom <- seq(-pi,pi,length=60)\ngr <- expand.grid(la=lam,lo=lom)\nfz <- f(gr$la,gr$lo)\nzm <- matrix(fz,30,60)\n\nrequire(mgcv)\ndat <- data.frame(la = la *180/pi,lo = lo *180/pi,y=y)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Spherical.Spline",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructsos.smooth.spec(object, data, knots) Predict.matrixsos.smooth(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Splines on the sphere」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\nset.seed(0)\nn <- 400\n\nf <- function(la,lo) { ## a test function...\n  sin(lo)*cos(la-.3)\n}\n\n## generate with uniform density on sphere...  \nlo <- runif(n)*2*pi-pi ## longitude\nla <- runif(3*n)*pi-pi/2\nind <- runif(3*n)<=cos(la)\nla <- la[ind];\nla <- la[1:n]\n\nff <- f(la,lo)\ny <- ff + rnorm(n)*.2 ## test data\n\n## generate data for plotting truth...\nlam <- seq(-pi/2,pi/2,length=30)\nlom <- seq(-pi,pi,length=60)\ngr <- expand.grid(la=lam,lo=lom)\nfz <- f(gr$la,gr$lo)\nzm <- matrix(fz,30,60)\n\nrequire(mgcv)\ndat <- data.frame(la = la *180/pi,lo = lo *180/pi,y=y)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.sz.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructsz.smooth.spec(object, data, knots) Predict.matrixsz.interaction(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Constrained factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(4)\n\nb <- gam(y ~ s(x2)+s(fac,x2,bs=\"sz\")+s(x0),data=dat,method=\"REML\")\nplot(b,pages=1)\nsummary(b)\n\n## Example involving 2 factors\n\nf1 <- function(x2) 2 * sin(pi * x2)\nf2 <- function(x2) exp(2 * x2) - 3.75887\nf3 <- function(x2) 0.2 * x2^11 * (10 * (1 - x2))^6 + 10 * (10 * x2)^3 * \n            (1 - x2)^10\n\nn <- 600\nx <- runif(n)\nf1 <- factor(sample(c(\"a\",\"b\",\"c\"),n,replace=TRUE))\nf2 <- factor(sample(c(\"foo\",\"bar\"),n,replace=TRUE))\n\nmu <- f3(x)\nfor (i in 1:3) mu <- mu + exp(2*(2-i)*x)*(f1==levels(f1)[i])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Predict.matrix.sz.interaction",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructsz.smooth.spec(object, data, knots) Predict.matrixsz.interaction(object, data)",
 "description": "mgcv パッケージの関数で、公式見出しは「Constrained factor smooth interactions in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\ndat <- gamSim(4)\n\nb <- gam(y ~ s(x2)+s(fac,x2,bs=\"sz\")+s(x0),data=dat,method=\"REML\")\nplot(b,pages=1)\nsummary(b)\n\n## Example involving 2 factors\n\nf1 <- function(x2) 2 * sin(pi * x2)\nf2 <- function(x2) exp(2 * x2) - 3.75887\nf3 <- function(x2) 0.2 * x2^11 * (10 * (1 - x2))^6 + 10 * (10 * x2)^3 * \n            (1 - x2)^10\n\nn <- 600\nx <- runif(n)\nf1 <- factor(sample(c(\"a\",\"b\",\"c\"),n,replace=TRUE))\nf2 <- factor(sample(c(\"foo\",\"bar\"),n,replace=TRUE))\n\nmu <- f3(x)\nfor (i in 1:3) mu <- mu + exp(2*(2-i)*x)*(f1==levels(f1)[i])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.t2.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructt2.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Tensor product smoothing constructor」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?t2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.tensor.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructtensor.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Tensor product smoothing constructor」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see ?gam",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.tp.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructtp.smooth.spec(object, data, knots) smooth.constructts.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized thin plate regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv); n <- 100; set.seed(2)\nx <- runif(n); y <- x + x^2*.2 + rnorm(n) *.1\n\n## is smooth significantly different from straight line?\nsummary(gam(y~s(x,m=c(2,0))+x,method=\"REML\")) ## not quite\n\n## is smooth significatly different from zero?\nsummary(gam(y~s(x),method=\"REML\")) ## yes!\n\n## Fool bam(...,discrete=TRUE) into (strange) nested\n## model fit...\nset.seed(2) ## simulate some data... \ndat <- gamSim(1,n=400,dist=\"normal\",scale=2)\ndat$x1a <- dat$x1 ## copy x1 so bam allows 2 copies of x1\n## Following removes identifiability problem, by removing",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.construct.ts.smooth.spec",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructtp.smooth.spec(object, data, knots) smooth.constructts.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized thin plate regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv); n <- 100; set.seed(2)\nx <- runif(n); y <- x + x^2*.2 + rnorm(n) *.1\n\n## is smooth significantly different from straight line?\nsummary(gam(y~s(x,m=c(2,0))+x,method=\"REML\")) ## not quite\n\n## is smooth significatly different from zero?\nsummary(gam(y~s(x),method=\"REML\")) ## yes!\n\n## Fool bam(...,discrete=TRUE) into (strange) nested\n## model fit...\nset.seed(2) ## simulate some data... \ndat <- gamSim(1,n=400,dist=\"normal\",scale=2)\ndat$x1a <- dat$x1 ## copy x1 so bam allows 2 copies of x1\n## Following removes identifiability problem, by removing",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tprs",
 "category": "mgcvパッケージ",
 "syntax": "smooth.constructtp.smooth.spec(object, data, knots) smooth.constructts.smooth.spec(object, data, knots)",
 "description": "mgcv パッケージの関数で、公式見出しは「Penalized thin plate regression splines in GAMs」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv); n <- 100; set.seed(2)\nx <- runif(n); y <- x + x^2*.2 + rnorm(n) *.1\n\n## is smooth significantly different from straight line?\nsummary(gam(y~s(x,m=c(2,0))+x,method=\"REML\")) ## not quite\n\n## is smooth significatly different from zero?\nsummary(gam(y~s(x),method=\"REML\")) ## yes!\n\n## Fool bam(...,discrete=TRUE) into (strange) nested\n## model fit...\nset.seed(2) ## simulate some data... \ndat <- gamSim(1,n=400,dist=\"normal\",scale=2)\ndat$x1a <- dat$x1 ## copy x1 so bam allows 2 copies of x1\n## Following removes identifiability problem, by removing",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.info",
 "category": "mgcvパッケージ",
 "syntax": "smooth.info(object)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generic function to provide extra information about smooth specification」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# See smooth.construct examples\nspec <- s(a,bs=\"re\")\nclass(spec)\nspec$tensor.possible\nspec <- smooth.info(spec)\nspec$tensor.possible",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth.terms",
 "category": "mgcvパッケージ",
 "syntax": "smooth.terms",
 "description": "mgcv パッケージの関数で、公式見出しは「Smooth terms in GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see examples for gam and gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooths",
 "category": "mgcvパッケージ",
 "syntax": "smooths",
 "description": "mgcv パッケージの関数で、公式見出しは「Smooth terms in GAM」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## see examples for gam and gamm",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smooth2random",
 "category": "mgcvパッケージ",
 "syntax": "smooth2random(object,vnames,type=1) %\\method{summary}{gam}(object, dispersion=NULL, freq=FALSE, p.type = 0, ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Convert a smooth to a form suitable for estimating as random effect」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## Simple type 1 'lme' style...\nlibrary(mgcv)\nx <- runif(30)\nsm <- smoothCon(s(x),data.frame(x=x))[[1]]\nsmooth2random(sm,\"\")\n\n## Now type 2 'lme4' style...\nz <- runif(30)\ndat <- data.frame(x=x,z=z)\nsm <- smoothCon(t2(x,z),dat)[[1]]\nre <- smooth2random(sm,\"\",2)\nstr(re)\n\n## For prediction after fitting we might transform parameters back to\n## original parameterization using 'rind', 'trans.D' and 'trans.U',\n## and call PredictMat(sm,newdata) to get the prediction matrix to\n## multiply these transformed parameters by.\n## Alternatively we could obtain fixed and random effect Prediction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smoothCon",
 "category": "mgcvパッケージ",
 "syntax": "smoothCon(object,data,knots=NULL,absorb.cons=FALSE, scale.penalty=TRUE,n=nrow(data),dataX=NULL, null.space.penalty=FALSE,sparse.cons=0, diagonal.penalty=FALSE,apply.by=TRUE,modCon=0) PredictMat(object,data,n=nrow(data))",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction/Construction wrapper functions for GAM smooth terms」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## example of using smoothCon and PredictMat to set up a basis\n## to use for regression and make predictions using the result\nlibrary(MASS) ## load for mcycle data.\n## set up a smoother...\nsm <- smoothCon(s(times,k=10),data=mcycle,knots=NULL)[[1]]\n## use it to fit a regression spline model...\nbeta <- coef(lm(mcycle$accel~sm$X-1))\nwith(mcycle,plot(times,accel)) ## plot data\ntimes <- seq(0,60,length=200)  ## creat prediction times\n## Get matrix mapping beta to spline prediction at 'times'\nXp <- PredictMat(sm,data.frame(times=times))\nlines(times,Xp%*%beta) ## add smooth to plot\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "PredictMat",
 "category": "mgcvパッケージ",
 "syntax": "smoothCon(object,data,knots=NULL,absorb.cons=FALSE, scale.penalty=TRUE,n=nrow(data),dataX=NULL, null.space.penalty=FALSE,sparse.cons=0, diagonal.penalty=FALSE,apply.by=TRUE,modCon=0) PredictMat(object,data,n=nrow(data))",
 "description": "mgcv パッケージの関数で、公式見出しは「Prediction/Construction wrapper functions for GAM smooth terms」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## example of using smoothCon and PredictMat to set up a basis\n## to use for regression and make predictions using the result\nlibrary(MASS) ## load for mcycle data.\n## set up a smoother...\nsm <- smoothCon(s(times,k=10),data=mcycle,knots=NULL)[[1]]\n## use it to fit a regression spline model...\nbeta <- coef(lm(mcycle$accel~sm$X-1))\nwith(mcycle,plot(times,accel)) ## plot data\ntimes <- seq(0,60,length=200)  ## creat prediction times\n## Get matrix mapping beta to spline prediction at 'times'\nXp <- PredictMat(sm,data.frame(times=times))\nlines(times,Xp%*%beta) ## add smooth to plot\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sp.vcov",
 "category": "mgcvパッケージ",
 "syntax": "sp.vcov(x,edge.correct=TRUE,reg=1e-3)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract smoothing parameter estimator covariance matrix from (RE)ML GAM fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \nrequire(mgcv)\nn <- 100\nx <- runif(n);z <- runif(n)\ny <- sin(x*2*pi) + rnorm(n)*.2\nmod <- gam(y~s(x,bs=\"cc\",k=10)+s(z),knots=list(x=seq(0,1,length=10)),\n           method=\"REML\")\nsp.vcov(mod)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spasm.construct",
 "category": "mgcvパッケージ",
 "syntax": "spasm.construct(object,data) spasm.sp(object,sp,w=rep(1,object$nobs),get.trH=TRUE,block=0,centre=FALSE) spasm.smooth(object,X,residual=FALSE,block=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Experimental sparse smoothers」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "spasm.construct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spasm.sp",
 "category": "mgcvパッケージ",
 "syntax": "spasm.construct(object,data) spasm.sp(object,sp,w=rep(1,object$nobs),get.trH=TRUE,block=0,centre=FALSE) spasm.smooth(object,X,residual=FALSE,block=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Experimental sparse smoothers」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "spasm.sp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spasm.smooth",
 "category": "mgcvパッケージ",
 "syntax": "spasm.construct(object,data) spasm.sp(object,sp,w=rep(1,object$nobs),get.trH=TRUE,block=0,centre=FALSE) spasm.smooth(object,X,residual=FALSE,block=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Experimental sparse smoothers」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "spasm.smooth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "step.gam",
 "category": "mgcvパッケージ",
 "syntax": "step.gam",
 "description": "mgcv パッケージの関数で、公式見出しは「Alternatives to step.gam」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "## an example of GCV based model selection as\n## an alternative to stepwise selection, using\n## shrinkage smoothers...\nlibrary(mgcv)\nset.seed(0);n <- 400\ndat <- gamSim(1,n=n,scale=2)\ndat$x4 <- runif(n, 0, 1)\ndat$x5 <- runif(n, 0, 1)\nattach(dat)\n## Note the increased gamma parameter below to favour\n## slightly smoother models...\nb<-gam(y~s(x0,bs=\"ts\")+s(x1,bs=\"ts\")+s(x2,bs=\"ts\")+\n   s(x3,bs=\"ts\")+s(x4,bs=\"ts\")+s(x5,bs=\"ts\"),gamma=1.4)\nsummary(b)\nplot(b,pages=1)\n\n## Same again using REML/ML",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.gam",
 "category": "mgcvパッケージ",
 "syntax": "summarygam(object, dispersion=NULL, freq=FALSE, re.test=TRUE, ...) printsummary.gam(x,digits = max(3, getOption(\"digits\") - 3), signif.stars = getOption(\"show.signif.stars\"),...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Summary for a GAM fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n\ndat <- gamSim(1,n=200,scale=2) ## simulate data\n\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nplot(b,pages=1)\nsummary(b)\n\n## now check the p-values by using a pure regression spline.....\nb.d <- round(summary(b)$edf)+1 ## get edf per smooth\nb.d <- pmax(b.d,3) # can't have basis dimension less than 3!\nbc<-gam(y~s(x0,k=b.d[1],fx=TRUE)+s(x1,k=b.d[2],fx=TRUE)+\n        s(x2,k=b.d[3],fx=TRUE)+s(x3,k=b.d[4],fx=TRUE),data=dat)\nplot(bc,pages=1)\nsummary(bc)\n\n## Example where some p-values are less reliable...\ndat <- gamSim(6,n=200,scale=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.summary.gam",
 "category": "mgcvパッケージ",
 "syntax": "summarygam(object, dispersion=NULL, freq=FALSE, re.test=TRUE, ...) printsummary.gam(x,digits = max(3, getOption(\"digits\") - 3), signif.stars = getOption(\"show.signif.stars\"),...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Summary for a GAM fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\n\ndat <- gamSim(1,n=200,scale=2) ## simulate data\n\nb <- gam(y~s(x0)+s(x1)+s(x2)+s(x3),data=dat)\nplot(b,pages=1)\nsummary(b)\n\n## now check the p-values by using a pure regression spline.....\nb.d <- round(summary(b)$edf)+1 ## get edf per smooth\nb.d <- pmax(b.d,3) # can't have basis dimension less than 3!\nbc<-gam(y~s(x0,k=b.d[1],fx=TRUE)+s(x1,k=b.d[2],fx=TRUE)+\n        s(x2,k=b.d[3],fx=TRUE)+s(x3,k=b.d[4],fx=TRUE),data=dat)\nplot(bc,pages=1)\nsummary(bc)\n\n## Example where some p-values are less reliable...\ndat <- gamSim(6,n=200,scale=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "t2",
 "category": "mgcvパッケージ",
 "syntax": "t2(..., k=NA,bs=\"cr\",m=NA,d=NA,by=NA,xt=NULL, id=NULL,sp=NULL,full=FALSE,ord=NULL,pc=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Define alternative tensor product smooths in GAM formulae」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# following shows how tensor product deals nicely with \n# badly scaled covariates (range of x 5% of range of z )\nrequire(mgcv)\ntest1<-function(x,z,sx=0.3,sz=0.4)  \n{ x<-x*20\n  (pi**sx*sz)*(1.2*exp(-(x-0.2)^2/sx^2-(z-0.3)^2/sz^2)+\n  0.8*exp(-(x-0.7)^2/sx^2-(z-0.8)^2/sz^2))\n}\nn<-500\nold.par<-par(mfrow=c(2,2))\nx<-runif(n)/20;z<-runif(n);\nxs<-seq(0,1,length=30)/20;zs<-seq(0,1,length=30)\npr<-data.frame(x=rep(xs,30),z=rep(zs,rep(30,30)))\ntruth<-matrix(test1(pr$x,pr$z),30,30)\nf <- test1(x,z)\ny <- f + rnorm(n)*0.2\nb1<-gam(y~s(x,z))\npersp(xs,zs,truth);title(\"truth\")\nvis.gam(b1);title(\"t.p.r.s\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "te",
 "category": "mgcvパッケージ",
 "syntax": "te(..., k=NA,bs=\"cr\",m=NA,d=NA,by=NA,fx=FALSE, np=TRUE,xt=NULL,id=NULL,sp=NULL,pc=NULL) ti(..., k=NA,bs=\"cr\",m=NA,d=NA,by=NA,fx=FALSE, np=TRUE,xt=NULL,id=NULL,sp=NULL,mc=NULL,pc=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Define tensor product smooths or tensor product interactions in GAM formulae」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# following shows how tensor pruduct deals nicely with \n# badly scaled covariates (range of x 5% of range of z )\nrequire(mgcv)\ntest1 <- function(x,z,sx=0.3,sz=0.4) { \n  x <- x*20\n  (pi**sx*sz)*(1.2*exp(-(x-0.2)^2/sx^2-(z-0.3)^2/sz^2)+\n  0.8*exp(-(x-0.7)^2/sx^2-(z-0.8)^2/sz^2))\n}\nn <- 500\nold.par <- par(mfrow=c(2,2))\nx <- runif(n)/20;z <- runif(n);\nxs <- seq(0,1,length=30)/20;zs <- seq(0,1,length=30)\npr <- data.frame(x=rep(xs,30),z=rep(zs,rep(30,30)))\ntruth <- matrix(test1(pr$x,pr$z),30,30)\nf <- test1(x,z)\ny <- f + rnorm(n)*0.2\nb1 <- gam(y~s(x,z))\npersp(xs,zs,truth);title(\"truth\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ti",
 "category": "mgcvパッケージ",
 "syntax": "te(..., k=NA,bs=\"cr\",m=NA,d=NA,by=NA,fx=FALSE, np=TRUE,xt=NULL,id=NULL,sp=NULL,pc=NULL) ti(..., k=NA,bs=\"cr\",m=NA,d=NA,by=NA,fx=FALSE, np=TRUE,xt=NULL,id=NULL,sp=NULL,mc=NULL,pc=NULL)",
 "description": "mgcv パッケージの関数で、公式見出しは「Define tensor product smooths or tensor product interactions in GAM formulae」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "# following shows how tensor pruduct deals nicely with \n# badly scaled covariates (range of x 5% of range of z )\nrequire(mgcv)\ntest1 <- function(x,z,sx=0.3,sz=0.4) { \n  x <- x*20\n  (pi**sx*sz)*(1.2*exp(-(x-0.2)^2/sx^2-(z-0.3)^2/sz^2)+\n  0.8*exp(-(x-0.7)^2/sx^2-(z-0.8)^2/sz^2))\n}\nn <- 500\nold.par <- par(mfrow=c(2,2))\nx <- runif(n)/20;z <- runif(n);\nxs <- seq(0,1,length=30)/20;zs <- seq(0,1,length=30)\npr <- data.frame(x=rep(xs,30),z=rep(zs,rep(30,30)))\ntruth <- matrix(test1(pr$x,pr$z),30,30)\nf <- test1(x,z)\ny <- f + rnorm(n)*0.2\nb1 <- gam(y~s(x,z))\npersp(xs,zs,truth);title(\"truth\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tensor.prod.model.matrix",
 "category": "mgcvパッケージ",
 "syntax": "tensor.prod.model.matrix(X) tensor.prod.penalties(S) a%.%b",
 "description": "mgcv パッケージの関数で、公式見出しは「Row Kronecker product/ tensor product smooth construction」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## Dense row Kronecker product example...\nX <- list(matrix(0:3,2,2),matrix(c(5:8,0,0),2,3))\ntensor.prod.model.matrix(X)\nX[[1]]%.%X[[2]]\n\n## sparse equivalent...\nXs <- lapply(X,as,\"dgCMatrix\")\ntensor.prod.model.matrix(Xs)\nXs[[1]]%.%Xs[[2]]\n\nS <- list(matrix(c(2,1,1,2),2,2),matrix(c(2,1,0,1,2,1,0,1,2),3,3))\ntensor.prod.penalties(S)\n## Sparse equivalent...\nSs <- lapply(S,as,\"dgCMatrix\")\ntensor.prod.penalties(Ss)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tensor.prod.penalties",
 "category": "mgcvパッケージ",
 "syntax": "tensor.prod.model.matrix(X) tensor.prod.penalties(S) a%.%b",
 "description": "mgcv パッケージの関数で、公式見出しは「Row Kronecker product/ tensor product smooth construction」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## Dense row Kronecker product example...\nX <- list(matrix(0:3,2,2),matrix(c(5:8,0,0),2,3))\ntensor.prod.model.matrix(X)\nX[[1]]%.%X[[2]]\n\n## sparse equivalent...\nXs <- lapply(X,as,\"dgCMatrix\")\ntensor.prod.model.matrix(Xs)\nXs[[1]]%.%Xs[[2]]\n\nS <- list(matrix(c(2,1,1,2),2,2),matrix(c(2,1,0,1,2,1,0,1,2),3,3))\ntensor.prod.penalties(S)\n## Sparse equivalent...\nSs <- lapply(S,as,\"dgCMatrix\")\ntensor.prod.penalties(Ss)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "%.%",
 "category": "mgcvパッケージ",
 "syntax": "tensor.prod.model.matrix(X) tensor.prod.penalties(S) a%.%b",
 "description": "mgcv パッケージの関数で、公式見出しは「Row Kronecker product/ tensor product smooth construction」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## Dense row Kronecker product example...\nX <- list(matrix(0:3,2,2),matrix(c(5:8,0,0),2,3))\ntensor.prod.model.matrix(X)\nX[[1]]%.%X[[2]]\n\n## sparse equivalent...\nXs <- lapply(X,as,\"dgCMatrix\")\ntensor.prod.model.matrix(Xs)\nXs[[1]]%.%Xs[[2]]\n\nS <- list(matrix(c(2,1,1,2),2,2),matrix(c(2,1,0,1,2,1,0,1,2),3,3))\ntensor.prod.penalties(S)\n## Sparse equivalent...\nSs <- lapply(S,as,\"dgCMatrix\")\ntensor.prod.penalties(Ss)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "totalPenaltySpace",
 "category": "mgcvパッケージ",
 "syntax": "totalPenaltySpace(S, H, off, p)",
 "description": "mgcv パッケージの関数で、公式見出しは「Obtaining (orthogonal) basis for null space and range of the penalty matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "totalPenaltySpace",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trichol",
 "category": "mgcvパッケージ",
 "syntax": "trichol(ld,sd)",
 "description": "mgcv パッケージの関数で、公式見出しは「Choleski decomposition of a tri-diagonal matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n## simulate some diagonals...\nset.seed(19); k <- 7\nld <- runif(k)+1\nsd <- runif(k-1) -.5\n\n## get diagonals of chol factor...\ntrichol(ld,sd)\n\n## compare to dense matrix result...\nA <- diag(ld);for (i in 1:(k-1)) A[i,i+1] <- A[i+1,i] <- sd[i]\nR <- chol(A)\ndiag(R);diag(R[,-1])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trind.generator",
 "category": "mgcvパッケージ",
 "syntax": "trind.generator(K = 2, ifunc=FALSE, reverse= !ifunc)",
 "description": "mgcv パッケージの関数で、公式見出しは「Generates index arrays for upper triangular storage」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nA <- trind.generator(3,reverse=TRUE)\n\n# All permutations of c(1, 2, 3) point to the same index (5)\nA$i3[1, 2, 3] \nA$i3[2, 1, 3]\nA$i3[2, 3, 1]\nA$i3[3, 1, 2]\nA$i3[1, 3, 2]\n\n## use reverse indices to pick out unique elements\n## just for illustration...\nA$i2;A$i2[A$i2r]\nA$i3[A$i3r]\n\n\n## same again using function indices...\nA <- trind.generator(3,ifunc=TRUE)\nA$i3(1, 2, 3) \nA$i3(2, 1, 3)\nA$i3(2, 3, 1)\nA$i3(3, 1, 2)\nA$i3(1, 3, 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "twlss",
 "category": "mgcvパッケージ",
 "syntax": "twlss(link=list(\"log\",\"identity\",\"identity\"),a=1.01,b=1.99)",
 "description": "mgcv パッケージの関数で、公式見出しは「Tweedie location scale family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(3)\nn<-400\n## Simulate data...\ndat <- gamSim(1,n=n,dist=\"poisson\",scale=.2)\ndat$y <- rTweedie(exp(dat$f),p=1.3,phi=.5) ## Tweedie response\n\n## Fit a fixed p Tweedie, with wrong link ...\nb <- gam(list(y~s(x0)+s(x1)+s(x2)+s(x3),~1,~1),family=twlss(),\n         data=dat)\nplot(b,pages=1)\nprint(b)\n\nrm(dat)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "uniquecombs",
 "category": "mgcvパッケージ",
 "syntax": "uniquecombs(x,ordered=FALSE)",
 "description": "mgcv パッケージの関数で、公式見出しは「find the unique rows in a matrix」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "require(mgcv)\n\n## matrix example...\nX <- matrix(c(1,2,3,1,2,3,4,5,6,1,3,2,4,5,6,1,1,1),6,3,byrow=TRUE)\nprint(X)\nXu <- uniquecombs(X);Xu\nind <- attr(Xu,\"index\")\n## find the value for row 3 of the original from Xu\nXu[ind[3],];X[3,]\n\n## same with fixed output ordering\nXu <- uniquecombs(X,TRUE);Xu\nind <- attr(Xu,\"index\")\n## find the value for row 3 of the original from Xu\nXu[ind[3],];X[3,]\n\n\n## data frame example...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vcov.gam",
 "category": "mgcvパッケージ",
 "syntax": "vcovgam(object, sandwich=FALSE, freq = FALSE, dispersion = NULL,unconditional=FALSE, ...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Extract parameter (estimator) covariance matrix from GAM fit」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": " \nrequire(mgcv)\nn <- 100\nx <- runif(n)\ny <- sin(x*2*pi) + rnorm(n)*.2\nmod <- gam(y~s(x,bs=\"cc\",k=10),knots=list(x=seq(0,1,length=10)))\ndiag(vcov(mod))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vis.gam",
 "category": "mgcvパッケージ",
 "syntax": "vis.gam(x,view=NULL,cond=list(),n.grid=30,too.far=0,col=NA, color=\"heat\",contour.col=NULL,se=-1,type=\"link\", plot.type=\"persp\",zlim=NULL,nCol=50,lp=1,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Visualization of GAM objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\nn<-200;sig2<-4\nx0 <- runif(n, 0, 1);x1 <- runif(n, 0, 1)\nx2 <- runif(n, 0, 1)\ny<-x0^2+x1*x2 +runif(n,-0.3,0.3)\ng<-gam(y~s(x0,x1,x2))\nold.par<-par(mfrow=c(2,2))\n# display the prediction surface in x0, x1 ....\nvis.gam(g,ticktype=\"detailed\",color=\"heat\",theta=-35)  \nvis.gam(g,se=2,theta=-35) # with twice standard error surfaces\nvis.gam(g, view=c(\"x1\",\"x2\"),cond=list(x0=0.75)) # different view \nvis.gam(g, view=c(\"x1\",\"x2\"),cond=list(x0=.75),theta=210,phi=40,\n        too.far=.07)\n# ..... areas where there is no data are not plotted\n\n# contour examples....",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "persp.gam",
 "category": "mgcvパッケージ",
 "syntax": "vis.gam(x,view=NULL,cond=list(),n.grid=30,too.far=0,col=NA, color=\"heat\",contour.col=NULL,se=-1,type=\"link\", plot.type=\"persp\",zlim=NULL,nCol=50,lp=1,...)",
 "description": "mgcv パッケージの関数で、公式見出しは「Visualization of GAM objects」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\nset.seed(0)\nn<-200;sig2<-4\nx0 <- runif(n, 0, 1);x1 <- runif(n, 0, 1)\nx2 <- runif(n, 0, 1)\ny<-x0^2+x1*x2 +runif(n,-0.3,0.3)\ng<-gam(y~s(x0,x1,x2))\nold.par<-par(mfrow=c(2,2))\n# display the prediction surface in x0, x1 ....\nvis.gam(g,ticktype=\"detailed\",color=\"heat\",theta=-35)  \nvis.gam(g,se=2,theta=-35) # with twice standard error surfaces\nvis.gam(g, view=c(\"x1\",\"x2\"),cond=list(x0=0.75)) # different view \nvis.gam(g, view=c(\"x1\",\"x2\"),cond=list(x0=.75),theta=210,phi=40,\n        too.far=.07)\n# ..... areas where there is no data are not plotted\n\n# contour examples....",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ziP",
 "category": "mgcvパッケージ",
 "syntax": "ziP(theta = NULL, link = \"identity\",b=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「GAM zero-inflated (hurdle) Poisson regression family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "rzip <- function(gamma,theta= c(-2,.3)) {\n## generate zero inflated Poisson random variables, where \n## lambda = exp(gamma), eta = theta[1] + exp(theta[2])*gamma\n## and 1-p = exp(-exp(eta)).\n   y <- gamma; n <- length(y)\n   lambda <- exp(gamma)\n   eta <- theta[1] + exp(theta[2])*gamma\n   p <- 1- exp(-exp(eta))\n   ind <- p > runif(n)\n   y[!ind] <- 0\n   np <- sum(ind)\n   ## generate from zero truncated Poisson, given presence...\n   y[ind] <- qpois(runif(np,dpois(0,lambda[ind]),1),lambda[ind])\n   y\n} \n\nlibrary(mgcv)\n## Simulate some ziP data...\nset.seed(1);n<-400\ndat <- gamSim(1,n=n)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ziplss",
 "category": "mgcvパッケージ",
 "syntax": "ziplss(link=list(\"identity\",\"identity\")) zipll(y,g,eta,deriv=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Zero inflated (hurdle) Poisson location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate some data...\nf0 <- function(x) 2 * sin(pi * x); f1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;set.seed(5)\nx0 <- runif(n); x1 <- runif(n)\nx2 <- runif(n); x3 <- runif(n)\n\n## Simulate probability of potential presence...\neta1 <- f0(x0) + f1(x1) - 3\np <- binomial()$linkinv(eta1) \ny <- as.numeric(runif(n)<p) ## 1 for presence, 0 for absence\n\n## Simulate y given potentially present (not exactly model fitted!)...\nind <- y>0\neta2 <- f2(x2[ind])/3\ny[ind] <- rpois(exp(eta2),exp(eta2))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "zipll",
 "category": "mgcvパッケージ",
 "syntax": "ziplss(link=list(\"identity\",\"identity\")) zipll(y,g,eta,deriv=0)",
 "description": "mgcv パッケージの関数で、公式見出しは「Zero inflated (hurdle) Poisson location-scale model family」です。【未対応の理由】適合済みモデルオブジェクトを生成・前提とするため。その表現自体はリスト＋クラス属性として値モデルで可能になったが、生成には数式（formula）・terms・family オブジェクトと適合計算（IRLS・最適化）が必要で、それらが未実装のため",
 "example": "library(mgcv)\n## simulate some data...\nf0 <- function(x) 2 * sin(pi * x); f1 <- function(x) exp(2 * x)\nf2 <- function(x) 0.2 * x^11 * (10 * (1 - x))^6 + 10 * \n            (10 * x)^3 * (1 - x)^10\nn <- 500;set.seed(5)\nx0 <- runif(n); x1 <- runif(n)\nx2 <- runif(n); x3 <- runif(n)\n\n## Simulate probability of potential presence...\neta1 <- f0(x0) + f1(x1) - 3\np <- binomial()$linkinv(eta1) \ny <- as.numeric(runif(n)<p) ## 1 for presence, 0 for absence\n\n## Simulate y given potentially present (not exactly model fitted!)...\nind <- y>0\neta2 <- f2(x2[ind])/3\ny[ind] <- rpois(exp(eta2),exp(eta2))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Lattice",
 "category": "latticeパッケージ",
 "syntax": "Lattice",
 "description": "lattice パッケージの関数で、公式見出しは「Lattice Graphics」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Show brief history of changes to lattice, including\n## a summary of new features.\n\nRShowDoc(\"NEWS\", package = \"lattice\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lattice",
 "category": "latticeパッケージ",
 "syntax": "lattice",
 "description": "lattice パッケージの関数で、公式見出しは「Lattice Graphics」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Show brief history of changes to lattice, including\n## a summary of new features.\n\nRShowDoc(\"NEWS\", package = \"lattice\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lattice-package",
 "category": "latticeパッケージ",
 "syntax": "lattice-package",
 "description": "lattice パッケージのドキュメント見出し「Lattice Graphics」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "lattice-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rows",
 "category": "latticeパッケージ",
 "syntax": "Rows(x, which)",
 "description": "lattice パッケージの関数で、公式見出しは「Extract rows from a list」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "Rows",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USMortality",
 "category": "latticeパッケージ",
 "syntax": "USMortality USRegionalMortality",
 "description": "lattice パッケージの関数で、公式見出しは「Mortality Rates in US by Cause and Gender」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "dotplot(reorder(Cause, Rate) ~ Rate | Status,\n        data = USMortality, groups = Sex, grid = FALSE,\n        par.settings = simpleTheme(pch = 16), auto.key = list(columns = 2),\n        scales = list(x = list(log = TRUE, equispaced.log = FALSE)))\ndotplot(reorder(Cause, Rate):Sex ~ Rate | Status,\n        data = USRegionalMortality, groups = Sex, auto.key = FALSE,\n        scales = list(x = list(log = TRUE, equispaced.log = FALSE)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USRegionalMortality",
 "category": "latticeパッケージ",
 "syntax": "USMortality USRegionalMortality",
 "description": "lattice パッケージの関数で、公式見出しは「Mortality Rates in US by Cause and Gender」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "dotplot(reorder(Cause, Rate) ~ Rate | Status,\n        data = USMortality, groups = Sex, grid = FALSE,\n        par.settings = simpleTheme(pch = 16), auto.key = list(columns = 2),\n        scales = list(x = list(log = TRUE, equispaced.log = FALSE)))\ndotplot(reorder(Cause, Rate):Sex ~ Rate | Status,\n        data = USRegionalMortality, groups = Sex, auto.key = FALSE,\n        scales = list(x = list(log = TRUE, equispaced.log = FALSE)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axis.default",
 "category": "latticeパッケージ",
 "syntax": "xscale.components.default(lim, packet.number = 0, packet.list = NULL, top = TRUE, ...) yscale.components.default(lim, packet.number = 0, packet.list = NULL, right = TRUE, ...) axis.default(side = c(\"top\", \"bottom\", \"left\", \"right\"), scales, components, as.table, labels = c(\"default\", \"yes\", \"no\"), ticks = c(\"default\", \"yes\", \"no\"), ..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Default axis annotation utilities」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "str(xscale.components.default(c(0, 1)))\n\nset.seed(36872)\nrln <- rlnorm(100)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xscale.components.default",
 "category": "latticeパッケージ",
 "syntax": "xscale.components.default(lim, packet.number = 0, packet.list = NULL, top = TRUE, ...) yscale.components.default(lim, packet.number = 0, packet.list = NULL, right = TRUE, ...) axis.default(side = c(\"top\", \"bottom\", \"left\", \"right\"), scales, components, as.table, labels = c(\"default\", \"yes\", \"no\"), ticks = c(\"default\", \"yes\", \"no\"), ..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Default axis annotation utilities」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "str(xscale.components.default(c(0, 1)))\n\nset.seed(36872)\nrln <- rlnorm(100)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yscale.components.default",
 "category": "latticeパッケージ",
 "syntax": "xscale.components.default(lim, packet.number = 0, packet.list = NULL, top = TRUE, ...) yscale.components.default(lim, packet.number = 0, packet.list = NULL, right = TRUE, ...) axis.default(side = c(\"top\", \"bottom\", \"left\", \"right\"), scales, components, as.table, labels = c(\"default\", \"yes\", \"no\"), ticks = c(\"default\", \"yes\", \"no\"), ..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Default axis annotation utilities」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "str(xscale.components.default(c(0, 1)))\n\nset.seed(36872)\nrln <- rlnorm(100)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "banking",
 "category": "latticeパッケージ",
 "syntax": "banking(dx, dy)",
 "description": "lattice パッケージの関数で、公式見出しは「Banking」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## with and without banking\n\nplot <- xyplot(sunspot.year ~ 1700:1988, xlab = \"\", type = \"l\",\n               scales = list(x = list(alternating = 2)),\n               main = \"Yearly Sunspots\")\nprint(plot, position = c(0, .3, 1, .9), more = TRUE)\nprint(update(plot, aspect = \"xy\", main = \"\", xlab = \"Year\"),\n      position = c(0, 0, 1, .3))\n\n## cut-and-stack plot (see also xyplot.ts)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.table",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.array",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.matrix",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.table",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.array",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.matrix",
 "category": "latticeパッケージ",
 "syntax": "barcharttable(x, data, groups = TRUE, origin = 0, stack = TRUE, ..., horizontal = TRUE) barchartarray(x, data, ...) barchartmatrix(x, data, ...) dotplottable(x, data, groups = TRUE, ..., horizontal = TRUE) dotplotarray(x, data, ...) dotplotmatrix(x, data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「table methods for barchart and dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(Titanic, scales = list(x = \"free\"),\n         auto.key = list(title = \"Survived\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barley",
 "category": "latticeパッケージ",
 "syntax": "barley",
 "description": "lattice パッケージの関数で、公式見出しは「Yield data from a Minnesota barley trial」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "# Graphic suggesting the Morris data switched the years 1931 and 1932\n# Figure 1.1 from Cleveland\ndotplot(variety ~ yield | site, data = barley, groups = year,\n        key = simpleKey(levels(barley$year), space = \"right\"),\n        xlab = \"Barley Yield (bushels/acre) \",\n        aspect=0.5, layout = c(1,6), ylab=NULL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cloud",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "wireframe",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cloud.formula",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cloud.data.frame",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cloud.matrix",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cloud.table",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "wireframe.formula",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "wireframe.data.frame",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "wireframe.matrix",
 "category": "latticeパッケージ",
 "syntax": "cloud(x, data, ...) wireframe(x, data, ...) cloudformula(x, data, allow.multiple = is.null(groups) || outer, outer = FALSE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = c(1,1), panel.aspect = 1, panel = lattice.getOption(\"panel.cloud\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, ylab, zlab, xlim = if (is.factor(x)) levels(x) else range(x, finite = TRUE), ylim = if (is.factor(y)) levels(y) else range(y, finite = TRUE), zlim = if (is.factor(z)) level...",
 "description": "lattice パッケージの関数で、公式見出しは「3d Scatter Plot and Wireframe Surface Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## volcano  ## 87 x 61 matrix\nwireframe(volcano, shade = TRUE,\n          aspect = c(61/87, 0.4),\n          light.source = c(10,0,10))\n\ng <- expand.grid(x = 1:10, y = 5:15, gr = 1:2)\ng$z <- log((g$x^g$gr + g$y^2) * g$gr)\nwireframe(z ~ x * y, data = g, groups = gr,\n          scales = list(arrows = FALSE),\n          drape = TRUE, colorkey = TRUE,\n          screen = list(z = 30, x = -60))\n\ncloud(Sepal.Length ~ Petal.Length * Petal.Width | Species, data = iris,\n      screen = list(x = -90, y = 70), distance = .4, zoom = .6)\n\n## cloud.table\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "draw.colorkey",
 "category": "latticeパッケージ",
 "syntax": "draw.colorkey(key, draw = FALSE, vp = NULL)",
 "description": "lattice パッケージの関数で、公式見出しは「Produce a colorkey typically for levelplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "draw.colorkey",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "draw.key",
 "category": "latticeパッケージ",
 "syntax": "draw.key(key, draw=FALSE, vp=NULL, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Produce a Legend or Key」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "draw.key",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "environmental",
 "category": "latticeパッケージ",
 "syntax": "environmental",
 "description": "lattice パッケージの関数で、公式見出しは「Atmospheric environmental conditions in New York City」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "# Scatter plot matrix with loess lines\nsplom(~environmental,\n  panel=function(x,y){\n    panel.xyplot(x,y)\n    panel.loess(x,y)\n  }\n)\n\n\n# Conditioned plot similar to figure 5.3 from Cleveland\nattach(environmental)\nTemperature <- equal.count(temperature, 4, 1/2)\nWind <- equal.count(wind, 4, 1/2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ethanol",
 "category": "latticeパッケージ",
 "syntax": "ethanol",
 "description": "lattice パッケージの関数で、公式見出しは「Engine exhaust fumes from burning ethanol」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Constructing panel functions on the fly\nEE <- equal.count(ethanol$E, number=9, overlap=1/4)\nxyplot(NOx ~ C | EE, data = ethanol,\n       prepanel = function(x, y) prepanel.loess(x, y, span = 1),\n       xlab = \"Compression ratio\", ylab = \"NOx (micrograms/J)\",\n       panel = function(x, y) {\n           panel.grid(h=-1, v= 2)\n           panel.xyplot(x, y, grid = FALSE)\n           panel.loess(x, y, span = 1)\n       },\n       aspect = \"xy\")\n\n# Wireframe loess surface fit.  See Figure 4.61 from Cleveland.\nrequire(stats)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "histogram",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "histogram.factor",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "histogram.numeric",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "histogram.formula",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "histogram.data.frame",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "densityplot",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "densityplot.numeric",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "densityplot.formula",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "densityplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "do.breaks",
 "category": "latticeパッケージ",
 "syntax": "histogram(x, data, ...) densityplot(x, data, ...) histogramformula(x, data, allow.multiple, outer = TRUE, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.histogram\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, type = c(\"percent\", \"count\", \"density\"), nint = if (is.factor(x)) nlevels(x) else round(log2(length(x)) + 1), endpoints = extend.limits(range(as.numeric(x), finite = TRUE), prop = 0.04), breaks, equal.widths = TRUE, ...",
 "description": "lattice パッケージの関数で、公式見出しは「Histograms and Kernel Density Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\nhistogram( ~ height | voice.part, data = singer, nint = 17,\n          endpoints = c(59.5, 76.5), layout = c(2,4), aspect = 1,\n          xlab = \"Height (inches)\")\n\nhistogram( ~ height | voice.part, data = singer,\n          xlab = \"Height (inches)\", type = \"density\",\n          panel = function(x, ...) {\n              panel.histogram(x, ...)\n              panel.mathdensity(dmath = dnorm, col = \"black\",\n                                args = list(mean=mean(x),sd=sd(x)))\n          } )\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.identify",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.identify.qqmath",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.identify.cloud",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.link.splom",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.brush.splom",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.focus",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.unfocus",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.switchFocus",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.panelArgs",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.vpname",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.grobname",
 "category": "latticeパッケージ",
 "syntax": "panel.identify(x, y = NULL, subscripts = seq_along(x), labels = subscripts, n = length(x), offset = 0.5, threshold = 18, ## in points, roughly 0.25 inches panel.args = trellis.panelArgs(), ...) panel.identify.qqmath(x, distribution, groups, subscripts, labels, panel.args = trellis.panelArgs(), ...) panel.identify.cloud(x, y, z, subscripts, perspective, distance, xlim, ylim, zlim, screen, R.mat, aspect, scales.3d, ..., panel.3d.identify, n = length(subscripts), offset = 0.5, threshold = 18, la...",
 "description": "lattice パッケージの関数で、公式見出しは「Functions to Interact with Lattice Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(1:10 ~ 1:10)\ntrellis.focus(\"panel\", 1, 1)\npanel.identify()\n\n\nxyplot(Petal.Length ~ Sepal.Length | Species, iris, layout = c(2, 2))\nSys.sleep(1)\n\ntrellis.focus(\"panel\", 1, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 2, 1)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\ntrellis.focus(\"panel\", 1, 2)\ndo.call(\"panel.lmline\", trellis.panelArgs())\nSys.sleep(0.5)\ntrellis.unfocus()\n\n\n## choosing loess smoothing parameter\n\np <- xyplot(dist ~ speed, cars)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lattice.options",
 "category": "latticeパッケージ",
 "syntax": "lattice.options(...) lattice.getOption(name)",
 "description": "lattice パッケージの関数で、公式見出しは「Low-level Options Controlling Behaviour of Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "names(lattice.options())\nstr(lattice.getOption(\"layout.widths\"), max.level = 2)\n\n\n## change default settings for subsequent plots\nlattice.options(default.args = list(as.table = TRUE,\n                                    grid = TRUE,\n                                    auto.key = TRUE))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lattice.getOption",
 "category": "latticeパッケージ",
 "syntax": "lattice.options(...) lattice.getOption(name)",
 "description": "lattice パッケージの関数で、公式見出しは「Low-level Options Controlling Behaviour of Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "names(lattice.options())\nstr(lattice.getOption(\"layout.widths\"), max.level = 2)\n\n\n## change default settings for subsequent plots\nlattice.options(default.args = list(as.table = TRUE,\n                                    grid = TRUE,\n                                    auto.key = TRUE))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "latticeParseFormula",
 "category": "latticeパッケージ",
 "syntax": "latticeParseFormula(model, data, dimension = 2, subset = TRUE, groups = NULL, multiple, outer, subscripts, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「Parse Trellis formula」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "latticeParseFormula",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "level.colors",
 "category": "latticeパッケージ",
 "syntax": "level.colors(x, at, col.regions, colors = TRUE, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「A function to compute false colors representing a numeric or\n  categorical variable」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "depth.col <-\n    with(quakes, \n         level.colors(depth, at = do.breaks(range(depth), 30),\n                      col.regions = hcl.colors))\n\n\nxyplot(lat ~ long | equal.count(stations), quakes,\n       strip = strip.custom(var.name = \"Stations\"),\n       colours = depth.col,\n       panel = function(x, y, colours, subscripts, ...) {\n           panel.xyplot(x, y, pch = 21, col = \"transparent\",\n                        fill = colours[subscripts], ...)\n       })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot.formula",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot.formula",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot.table",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot.table",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot.array",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot.array",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "levelplot.matrix",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contourplot.matrix",
 "category": "latticeパッケージ",
 "syntax": "levelplot(x, data, ...) contourplot(x, data, ...) levelplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = TRUE, aspect = \"fill\", panel = if (useRaster) lattice.getOption(\"panel.levelplot.raster\") else lattice.getOption(\"panel.levelplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, at, cuts = 15, pretty = FALSE, region = TRUE, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., useRaster = FALSE, lattice.options = ...",
 "description": "lattice パッケージの関数で、公式見出しは「Level plots and contour plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "x <- seq(pi/4, 5 * pi, length.out = 100)\ny <- seq(pi/4, 5 * pi, length.out = 100)\nr <- as.vector(sqrt(outer(x^2, y^2, \"+\")))\ngrid <- expand.grid(x=x, y=y)\ngrid$z <- cos(r^2) * exp(-r/(pi^3))\nlevelplot(z ~ x * y, grid, cuts = 50, scales=list(log=\"e\"), xlab=\"\",\n          ylab=\"\", main=\"Weird Function\", sub=\"with log scales\",\n          colorkey = FALSE, region = TRUE)\n## triangular end-points in color key, with a title\nlevelplot(z ~ x * y, grid, col.regions = hcl.colors(10),\n          at = c(-Inf, seq(-0.8, 0.8, by = 0.2), Inf))\n\n#S-PLUS example\nrequire(stats)\nattach(environmental)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "larrows",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "llines",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpoints",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpolygon",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpolypath",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lrect",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lsegments",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ltext",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "larrows.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "llines.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpoints.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpolygon.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lpolypath.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lrect.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lsegments.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ltext.default",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lplot.xy",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.arrows",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.lines",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.points",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.polygon",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.polypath",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.rect",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.segments",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.text",
 "category": "latticeパッケージ",
 "syntax": "lplot.xy(xy, type, pch, lty, col, cex, lwd, font, fontfamily, fontface, col.line, col.symbol, alpha, fill, origin = 0, ..., identifier, name.type) larrows(...) llines(x, ...) lpoints(x, ...) lpolygon(x, ...) lpolypath(x, ...) lrect(...) lsegments(...) ltext(x, ...) larrowsdefault(x0 = NULL, y0 = NULL, x1, y1, x2 = NULL, y2 = NULL, angle = 30, code = 2, length = 0.25, unit = \"inches\", ends = switch(code, \"first\", \"last\", \"both\"), type = \"open\", col = add.line$col, alpha = add.line$alpha, lty =...",
 "description": "lattice パッケージの関数で、公式見出しは「Replacements of traditional graphics functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "SD <- 0.1\nt <- seq(0, 2*pi, length.out = 50) + rnorm(50, sd = SD)\nd <- list(x = c(cos(t), NA, rev(0.5 * cos(t))) + rnorm(101, sd = SD),\n          y = c(sin(t), NA, rev(0.5 * sin(t))) + rnorm(101, sd = SD))\n\n\n## rectangles\nxyplot(y ~ x, d, panel = panel.rect, col = 4, alpha = 0.5, width = 0.1, height = 0.1)\n\n## points and lines\nxyplot(y ~ x, d, panel = panel.lines, col = 4, alpha = 0.5,\n       type = \"o\", pch = 16)\n\n## polygons and paths (with holes)\nxyplot(y ~ x, d, panel = panel.polygon, col = 4, alpha = 0.5, rule = \"evenodd\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lset",
 "category": "latticeパッケージ",
 "syntax": "lset(theme = col.whitebg())",
 "description": "lattice パッケージの関数で、公式見出しは「Interface to modify Trellis Settings - Defunct」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "lset",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "make.groups",
 "category": "latticeパッケージ",
 "syntax": "make.groups(...)",
 "description": "lattice パッケージの関数で、公式見出しは「Grouped data from multiple vectors」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "sim.dat <-\n    make.groups(uniform = runif(200),\n                exponential = rexp(175),\n                lognormal = rlnorm(150),\n                normal = rnorm(125))\nqqmath( ~ data | which, sim.dat, scales = list(y = \"free\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "oneway",
 "category": "latticeパッケージ",
 "syntax": "oneway(formula, data, location=mean, spread=function(x) sqrt(var(x)))",
 "description": "lattice パッケージの関数で、公式見出しは「Fit One-way Model」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "oneway",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packet.panel.default",
 "category": "latticeパッケージ",
 "syntax": "packet.panel.default(layout, condlevels, page, row, column, skip, all.pages.skip = TRUE)",
 "description": "lattice パッケージの関数で、公式見出しは「Associating Packets with Panels」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "packet.panel.page <- function(n)\n{\n    ## returns a function that when used as the 'packet.panel'\n    ## argument in print.trellis plots page number 'n' only\n    function(layout, page, ...) {\n        stopifnot(layout[3] == 1)\n        packet.panel.default(layout = layout, page = n, ...)\n    }\n}\n\ndata(mtcars)\nHP <- equal.count(mtcars$hp, 6)\np <- \n    xyplot(mpg ~ disp | HP * factor(cyl),\n           mtcars, layout = c(0, 6, 1))\n\nprint(p, packet.panel = packet.panel.page(1))\nprint(p, packet.panel = packet.panel.page(2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.axis",
 "category": "latticeパッケージ",
 "syntax": "panel.axis(side = c(\"bottom\", \"left\", \"top\", \"right\"), at, labels = TRUE, draw.labels = TRUE, check.overlap = FALSE, outside = FALSE, ticks = TRUE, half = !outside, which.half, tck = as.numeric(ticks), rot = if (is.logical(labels)) 0 else c(90, 0), text.col, text.alpha, text.cex, text.font, text.fontfamily, text.fontface, text.lineheight, line.col, line.lty, line.lwd, line.alpha) current.panel.limits(unit = \"native\")",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function for Drawing Axis Ticks and Labels」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.axis",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.panel.limits",
 "category": "latticeパッケージ",
 "syntax": "panel.axis(side = c(\"bottom\", \"left\", \"top\", \"right\"), at, labels = TRUE, draw.labels = TRUE, check.overlap = FALSE, outside = FALSE, ticks = TRUE, half = !outside, which.half, tck = as.numeric(ticks), rot = if (is.logical(labels)) 0 else c(90, 0), text.col, text.alpha, text.cex, text.font, text.fontfamily, text.fontface, text.lineheight, line.col, line.lty, line.lwd, line.alpha) current.panel.limits(unit = \"native\")",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function for Drawing Axis Ticks and Labels」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "current.panel.limits",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.barchart",
 "category": "latticeパッケージ",
 "syntax": "panel.barchart(x, y, box.ratio = 1, box.width, horizontal = TRUE, origin = NULL, reference = TRUE, stack = FALSE, groups = NULL, col = if (is.null(groups)) plot.polygon$col else superpose.polygon$col, border = if (is.null(groups)) plot.polygon$border else superpose.polygon$border, lty = if (is.null(groups)) plot.polygon$lty else superpose.polygon$lty, lwd = if (is.null(groups)) plot.polygon$lwd else superpose.polygon$lwd, ..., identifier = \"barchart\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for barchart」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "barchart(yield ~ variety | site, data = barley,\n         groups = year, layout = c(1,6), origin = 0,\n         ylab = \"Barley Yield (bushels/acre)\",\n         scales = list(x = list(abbreviate = TRUE,\n                                minlength = 5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.bwplot",
 "category": "latticeパッケージ",
 "syntax": "panel.bwplot(x, y, box.ratio = 1, box.width = box.ratio / (1 + box.ratio), horizontal = TRUE, pch, col, alpha, cex, font, fontfamily, fontface, fill, varwidth = FALSE, notch = FALSE, notch.frac = 0.5, ..., levels.fos, stats = boxplot.stats, coef = 1.5, do.out = TRUE, identifier = \"bwplot\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for bwplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "bwplot(voice.part ~ height, data = singer,\n       xlab = \"Height (inches)\",\n       panel = function(...) {\n           panel.grid(v = -1, h = 0)\n           panel.bwplot(...)\n       },\n       par.settings = list(plot.symbol = list(pch = 4)))\n\nbwplot(voice.part ~ height, data = singer,\n       xlab = \"Height (inches)\",\n       notch = TRUE, pch = \"|\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.cloud",
 "category": "latticeパッケージ",
 "syntax": "panel.cloud(x, y, subscripts, z, groups = NULL, perspective = TRUE, distance = if (perspective) 0.2 else 0, xlim, ylim, zlim, panel.3d.cloud = \"panel.3dscatter\", panel.3d.wireframe = \"panel.3dwire\", screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), par.box = NULL, xlab, ylab, zlab, xlab.default, ylab.default, zlab.default, scales.3d, proportion = 0.6, wireframe = FALSE, scpos, ..., at, identifier = \"cloud\") panel.wireframe(...) panel.3dscatter(x, y, z, rot.mat, distance, grou...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for cloud」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "wireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Inferno\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Dark Mint\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Harmonic\"),\n                                                  pref = 0.2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.wireframe",
 "category": "latticeパッケージ",
 "syntax": "panel.cloud(x, y, subscripts, z, groups = NULL, perspective = TRUE, distance = if (perspective) 0.2 else 0, xlim, ylim, zlim, panel.3d.cloud = \"panel.3dscatter\", panel.3d.wireframe = \"panel.3dwire\", screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), par.box = NULL, xlab, ylab, zlab, xlab.default, ylab.default, zlab.default, scales.3d, proportion = 0.6, wireframe = FALSE, scpos, ..., at, identifier = \"cloud\") panel.wireframe(...) panel.3dscatter(x, y, z, rot.mat, distance, grou...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for cloud」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "wireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Inferno\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Dark Mint\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Harmonic\"),\n                                                  pref = 0.2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.3dscatter",
 "category": "latticeパッケージ",
 "syntax": "panel.cloud(x, y, subscripts, z, groups = NULL, perspective = TRUE, distance = if (perspective) 0.2 else 0, xlim, ylim, zlim, panel.3d.cloud = \"panel.3dscatter\", panel.3d.wireframe = \"panel.3dwire\", screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), par.box = NULL, xlab, ylab, zlab, xlab.default, ylab.default, zlab.default, scales.3d, proportion = 0.6, wireframe = FALSE, scpos, ..., at, identifier = \"cloud\") panel.wireframe(...) panel.3dscatter(x, y, z, rot.mat, distance, grou...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for cloud」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "wireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Inferno\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Dark Mint\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Harmonic\"),\n                                                  pref = 0.2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.3dwire",
 "category": "latticeパッケージ",
 "syntax": "panel.cloud(x, y, subscripts, z, groups = NULL, perspective = TRUE, distance = if (perspective) 0.2 else 0, xlim, ylim, zlim, panel.3d.cloud = \"panel.3dscatter\", panel.3d.wireframe = \"panel.3dwire\", screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), par.box = NULL, xlab, ylab, zlab, xlab.default, ylab.default, zlab.default, scales.3d, proportion = 0.6, wireframe = FALSE, scpos, ..., at, identifier = \"cloud\") panel.wireframe(...) panel.3dscatter(x, y, z, rot.mat, distance, grou...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for cloud」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "wireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Inferno\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Dark Mint\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Harmonic\"),\n                                                  pref = 0.2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeShadePalette",
 "category": "latticeパッケージ",
 "syntax": "panel.cloud(x, y, subscripts, z, groups = NULL, perspective = TRUE, distance = if (perspective) 0.2 else 0, xlim, ylim, zlim, panel.3d.cloud = \"panel.3dscatter\", panel.3d.wireframe = \"panel.3dwire\", screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), par.box = NULL, xlab, ylab, zlab, xlab.default, ylab.default, zlab.default, scales.3d, proportion = 0.6, wireframe = FALSE, scpos, ..., at, identifier = \"cloud\") panel.wireframe(...) panel.3dscatter(x, y, z, rot.mat, distance, grou...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for cloud」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "wireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Inferno\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Dark Mint\"),\n                                                  pref = 0.2))\nwireframe(volcano, shade = TRUE,\n          shade.colors.palette = makeShadePalette(hcl.colors(10, \"Harmonic\"),\n                                                  pref = 0.2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.densityplot",
 "category": "latticeパッケージ",
 "syntax": "panel.densityplot(x, darg, plot.points = \"jitter\", ref = FALSE, groups = NULL, weights = NULL, jitter.amount, type, ..., grid = lattice.getOption(\"default.args\")$grid, identifier = \"density\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for densityplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.densityplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.dotplot",
 "category": "latticeパッケージ",
 "syntax": "panel.dotplot(x, y, horizontal = TRUE, pch, col, lty, lwd, col.line, levels.fos, groups = NULL, ..., grid = lattice.getOption(\"default.args\")$grid, identifier = \"dotplot\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for dotplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.dotplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.functions",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.abline",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.refline",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.curve",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.fill",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.grid",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.mathdensity",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.rug",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.lmline",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.average",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.linejoin",
 "category": "latticeパッケージ",
 "syntax": "panel.abline(a = NULL, b = 0, h = NULL, v = NULL, reg = NULL, coef = NULL, col, col.line, lty, lwd, alpha, type, ..., reference = FALSE, identifier = \"abline\") panel.refline(...) panel.curve(expr, from, to, n = 101, curve.type = \"l\", col, lty, lwd, type, ..., identifier = \"curve\") panel.rug(x = NULL, y = NULL, regular = TRUE, start = if (regular) 0 else 0.97, end = if (regular) 0.03 else 1, x.units = rep(\"npc\", 2), y.units = rep(\"npc\", 2), col, col.line, lty, lwd, alpha, ..., identifier = \"ru...",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Panel Function Components」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Interaction Plot\n\nbwplot(yield ~ site, barley, groups = year,\n       panel = function(x, y, groups, subscripts, ...) {\n           panel.grid(h = -1, v = 0)\n           panel.stripplot(x, y, ..., jitter.data = TRUE, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n           panel.superpose(x, y, ..., panel.groups = panel.average, grid = FALSE,\n                           groups = groups, subscripts = subscripts)\n       },\n       auto.key = list(points = FALSE, lines = TRUE, columns = 2))\n\n## Superposing a fitted normal density on a Histogram\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.histogram",
 "category": "latticeパッケージ",
 "syntax": "panel.histogram(x, breaks, equal.widths = TRUE, type = \"density\", nint = round(log2(length(x)) + 1), alpha, col, border, lty, lwd, ..., identifier = \"histogram\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for histogram」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.histogram",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.levelplot",
 "category": "latticeパッケージ",
 "syntax": "panel.levelplot(x, y, z, subscripts, at = pretty(z), shrink, labels, label.style = c(\"mixed\", \"flat\", \"align\"), contour = FALSE, region = TRUE, col = add.line$col, lty = add.line$lty, lwd = add.line$lwd, border = \"transparent\", border.lty = 1, border.lwd = 0.1, ..., region.type = c(\"grid\", \"contour\"), col.regions = regions$col, alpha.regions = regions$alpha, identifier = \"levelplot\") panel.contourplot(...) panel.levelplot.raster(x, y, z, subscripts, at = pretty(z), ..., col.regions = regions$...",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Functions for levelplot and contourplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(grid)\n\nlevelplot(rnorm(10) ~ 1:10 + sort(runif(10)), panel = panel.levelplot)\n\nsuppressWarnings(plot(levelplot(rnorm(10) ~ 1:10 + sort(runif(10)),\n                                panel = panel.levelplot.raster,\n                                interpolate = TRUE)))\n\nlevelplot(volcano, panel = panel.levelplot.raster)\n\nlevelplot(volcano, panel = panel.levelplot.raster,\n          col.regions = hcl.colors, cuts = 30, interpolate = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.contourplot",
 "category": "latticeパッケージ",
 "syntax": "panel.levelplot(x, y, z, subscripts, at = pretty(z), shrink, labels, label.style = c(\"mixed\", \"flat\", \"align\"), contour = FALSE, region = TRUE, col = add.line$col, lty = add.line$lty, lwd = add.line$lwd, border = \"transparent\", border.lty = 1, border.lwd = 0.1, ..., region.type = c(\"grid\", \"contour\"), col.regions = regions$col, alpha.regions = regions$alpha, identifier = \"levelplot\") panel.contourplot(...) panel.levelplot.raster(x, y, z, subscripts, at = pretty(z), ..., col.regions = regions$...",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Functions for levelplot and contourplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(grid)\n\nlevelplot(rnorm(10) ~ 1:10 + sort(runif(10)), panel = panel.levelplot)\n\nsuppressWarnings(plot(levelplot(rnorm(10) ~ 1:10 + sort(runif(10)),\n                                panel = panel.levelplot.raster,\n                                interpolate = TRUE)))\n\nlevelplot(volcano, panel = panel.levelplot.raster)\n\nlevelplot(volcano, panel = panel.levelplot.raster,\n          col.regions = hcl.colors, cuts = 30, interpolate = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.levelplot.raster",
 "category": "latticeパッケージ",
 "syntax": "panel.levelplot(x, y, z, subscripts, at = pretty(z), shrink, labels, label.style = c(\"mixed\", \"flat\", \"align\"), contour = FALSE, region = TRUE, col = add.line$col, lty = add.line$lty, lwd = add.line$lwd, border = \"transparent\", border.lty = 1, border.lwd = 0.1, ..., region.type = c(\"grid\", \"contour\"), col.regions = regions$col, alpha.regions = regions$alpha, identifier = \"levelplot\") panel.contourplot(...) panel.levelplot.raster(x, y, z, subscripts, at = pretty(z), ..., col.regions = regions$...",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Functions for levelplot and contourplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(grid)\n\nlevelplot(rnorm(10) ~ 1:10 + sort(runif(10)), panel = panel.levelplot)\n\nsuppressWarnings(plot(levelplot(rnorm(10) ~ 1:10 + sort(runif(10)),\n                                panel = panel.levelplot.raster,\n                                interpolate = TRUE)))\n\nlevelplot(volcano, panel = panel.levelplot.raster)\n\nlevelplot(volcano, panel = panel.levelplot.raster,\n          col.regions = hcl.colors, cuts = 30, interpolate = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.loess",
 "category": "latticeパッケージ",
 "syntax": "panel.loess(x, y, span = 2/3, degree = 1, family = c(\"symmetric\", \"gaussian\"), evaluation = 50, lwd, lty, col, col.line, type, horizontal = FALSE, ..., identifier = \"loess\")",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function to Add a LOESS Smooth」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.loess",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.row",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "current.row",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.column",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "current.column",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packet.number",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "packet.number",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.number",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.number",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "which.packet",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "which.packet",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.currentLayout",
 "category": "latticeパッケージ",
 "syntax": "current.row(prefix) current.column(prefix) panel.number(prefix) packet.number(prefix) which.packet(prefix) trellis.currentLayout(which = c(\"packet\", \"panel\"), prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Accessing Auxiliary Information During Plotting」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "trellis.currentLayout",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.pairs",
 "category": "latticeパッケージ",
 "syntax": "panel.pairs(z, panel = lattice.getOption(\"panel.splom\"), lower.panel = panel, upper.panel = panel, diag.panel = \"diag.panel.splom\", as.matrix = FALSE, groups = NULL, panel.subscripts, subscripts, pscales = 5, prepanel.limits = scale_limits, varnames = colnames(z), varname.col, varname.cex, varname.font, varname.fontfamily, varname.fontface, axis.text.col, axis.text.cex, axis.text.font, axis.text.fontfamily, axis.text.fontface, axis.text.lineheight, axis.line.col, axis.line.lty, axis.line.lwd,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Superpanel Function for splom」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "Cmat <- outer(1:6,1:6,\n              function(i,j) hcl.colors(11)[i+j-1]) ## rainbow(11, start=.12, end=.5)[i+j-1])\n\nsplom(~diag(6), as.matrix = TRUE,\n      panel = function(x, y, i, j, ...) {\n          panel.fill(Cmat[i,j])\n          panel.text(.5,.5, paste(\"(\",i,\",\",j,\")\",sep=\"\"))\n      })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "diag.panel.splom",
 "category": "latticeパッケージ",
 "syntax": "panel.pairs(z, panel = lattice.getOption(\"panel.splom\"), lower.panel = panel, upper.panel = panel, diag.panel = \"diag.panel.splom\", as.matrix = FALSE, groups = NULL, panel.subscripts, subscripts, pscales = 5, prepanel.limits = scale_limits, varnames = colnames(z), varname.col, varname.cex, varname.font, varname.fontfamily, varname.fontface, axis.text.col, axis.text.cex, axis.text.font, axis.text.fontfamily, axis.text.fontface, axis.text.lineheight, axis.line.col, axis.line.lty, axis.line.lwd,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Superpanel Function for splom」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "Cmat <- outer(1:6,1:6,\n              function(i,j) hcl.colors(11)[i+j-1]) ## rainbow(11, start=.12, end=.5)[i+j-1])\n\nsplom(~diag(6), as.matrix = TRUE,\n      panel = function(x, y, i, j, ...) {\n          panel.fill(Cmat[i,j])\n          panel.text(.5,.5, paste(\"(\",i,\",\",j,\")\",sep=\"\"))\n      })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.parallel",
 "category": "latticeパッケージ",
 "syntax": "panel.parallel(x, y, z, subscripts, groups = NULL, col, lwd, lty, alpha, common.scale = FALSE, lower, upper, ..., horizontal.axis = TRUE, identifier = \"parallel\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for parallel」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.parallel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.qqmath",
 "category": "latticeパッケージ",
 "syntax": "panel.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, ..., tails.n = 0, identifier = \"qqmath\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for qqmath」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "set.seed(0)\nxx <- rt(10000, df = 10)\nqqmath(~ xx, pch = \"+\", distribution = qnorm,\n       grid = TRUE, abline = c(0, 1),\n       xlab.top = c(\"raw\", \"ppoints(100)\", \"tails.n = 50\"),\n       panel = function(..., f.value) {\n           switch(panel.number(),\n                  panel.qqmath(..., f.value = NULL),\n                  panel.qqmath(..., f.value = ppoints(100)),\n                  panel.qqmath(..., f.value = ppoints(100), tails.n = 50))\n       }, layout = c(3, 1))[c(1,1,1)]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.qqmathline",
 "category": "latticeパッケージ",
 "syntax": "panel.qqmathline(x, y = x, distribution = qnorm, probs = c(0.25, 0.75), qtype = 7, groups = NULL, ..., identifier = \"qqmathline\")",
 "description": "lattice パッケージの関数で、公式見出しは「Useful panel function with qqmath」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.qqmathline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.smoothScatter",
 "category": "latticeパッケージ",
 "syntax": "panel.smoothScatter(x, y = NULL, nbin = 64, cuts = 255, bandwidth, col.regions, colramp, nrpoints = 100, transformation = function(x) x^0.25, pch = \".\", cex = 1, col=\"black\", range.x, ..., raster = FALSE, subscripts, identifier = \"smoothScatter\")",
 "description": "lattice パッケージの関数で、公式見出しは「Lattice panel function analogous to smoothScatter」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "ddf <- as.data.frame(matrix(rnorm(40000), ncol = 4) + 1.5 * rnorm(10000))\nddf[, c(2,4)] <- (-ddf[, c(2,4)])\nxyplot(V1 ~ V2 + V3, ddf, outer = TRUE,\n       panel = panel.smoothScatter, aspect = \"iso\")\n## argument to panel.levelplot\nxyplot(V1 ~ V2, ddf, panel = panel.smoothScatter, cuts = 10,\n       region.type = \"contour\")\nsplom(ddf, panel = panel.smoothScatter, nbin = 64, raster = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.spline",
 "category": "latticeパッケージ",
 "syntax": "panel.spline(x, y, npoints = 101, lwd = plot.line$lwd, lty = plot.line$lty, col, col.line = plot.line$col, type, horizontal = FALSE, ..., keep.data = FALSE, identifier = \"spline\")",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function to Add a Spline Smooth」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.spline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.stripplot",
 "category": "latticeパッケージ",
 "syntax": "panel.stripplot(x, y, jitter.data = FALSE, factor = 0.5, amount = NULL, horizontal = TRUE, groups = NULL, ..., grid = lattice.getOption(\"default.args\")$grid, identifier = \"stripplot\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for stripplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.stripplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.superpose",
 "category": "latticeパッケージ",
 "syntax": "panel.superpose(x, y = NULL, subscripts, groups, panel.groups = \"panel.xyplot\", ..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha, type = \"p\", grid = lattice.getOption(\"default.args\")$grid, distribute.type = FALSE) panel.superpose.2(..., distribute.type = TRUE) panel.superpose.plain(..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha)",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function for Display Marked by groups」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.superpose",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.superpose.2",
 "category": "latticeパッケージ",
 "syntax": "panel.superpose(x, y = NULL, subscripts, groups, panel.groups = \"panel.xyplot\", ..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha, type = \"p\", grid = lattice.getOption(\"default.args\")$grid, distribute.type = FALSE) panel.superpose.2(..., distribute.type = TRUE) panel.superpose.plain(..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha)",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function for Display Marked by groups」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.superpose.2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.superpose.plain",
 "category": "latticeパッケージ",
 "syntax": "panel.superpose(x, y = NULL, subscripts, groups, panel.groups = \"panel.xyplot\", ..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha, type = \"p\", grid = lattice.getOption(\"default.args\")$grid, distribute.type = FALSE) panel.superpose.2(..., distribute.type = TRUE) panel.superpose.plain(..., col, col.line, col.symbol, pch, cex, fill, font, fontface, fontfamily, lty, lwd, alpha)",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function for Display Marked by groups」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "panel.superpose.plain",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.violin",
 "category": "latticeパッケージ",
 "syntax": "panel.violin(x, y, box.ratio = 1, box.width, horizontal = TRUE, alpha, border, lty, lwd, col, varwidth = FALSE, bw, adjust, kernel, window, width, n = 50, from, to, cut, na.rm, ..., identifier = \"violin\")",
 "description": "lattice パッケージの関数で、公式見出しは「Panel Function to create Violin Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "bwplot(voice.part ~ height, singer,\n       panel = function(..., box.ratio) {\n           panel.violin(..., col = \"transparent\",\n                        varwidth = FALSE, box.ratio = box.ratio)\n           panel.bwplot(..., fill = NULL, box.ratio = .1)\n       } )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.xyplot",
 "category": "latticeパッケージ",
 "syntax": "panel.xyplot(x, y, type = \"p\", groups = NULL, pch, col, col.line, col.symbol, font, fontfamily, fontface, lty, cex, fill, lwd, horizontal = FALSE, ..., smooth = NULL, grid = lattice.getOption(\"default.args\")$grid, abline = NULL, jitter.x = FALSE, jitter.y = FALSE, factor = 0.5, amount = NULL, identifier = \"xyplot\") panel.splom(..., identifier = \"splom\") panel.qq(..., identifier = \"qq\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for xyplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "types.plain <- c(\"p\", \"l\", \"o\", \"r\", \"g\", \"s\", \"S\", \"h\", \"a\", \"smooth\")\ntypes.horiz <- c(\"s\", \"S\", \"h\", \"a\", \"smooth\")\nhoriz <- rep(c(FALSE, TRUE), c(length(types.plain), length(types.horiz)))\n\ntypes <- c(types.plain, types.horiz)\n\nx <- sample(seq(-10, 10, length.out = 15), 30, TRUE)\ny <- x + 0.25 * (x + 1)^2 + rnorm(length(x), sd = 5)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.splom",
 "category": "latticeパッケージ",
 "syntax": "panel.xyplot(x, y, type = \"p\", groups = NULL, pch, col, col.line, col.symbol, font, fontfamily, fontface, lty, cex, fill, lwd, horizontal = FALSE, ..., smooth = NULL, grid = lattice.getOption(\"default.args\")$grid, abline = NULL, jitter.x = FALSE, jitter.y = FALSE, factor = 0.5, amount = NULL, identifier = \"xyplot\") panel.splom(..., identifier = \"splom\") panel.qq(..., identifier = \"qq\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for xyplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "types.plain <- c(\"p\", \"l\", \"o\", \"r\", \"g\", \"s\", \"S\", \"h\", \"a\", \"smooth\")\ntypes.horiz <- c(\"s\", \"S\", \"h\", \"a\", \"smooth\")\nhoriz <- rep(c(FALSE, TRUE), c(length(types.plain), length(types.horiz)))\n\ntypes <- c(types.plain, types.horiz)\n\nx <- sample(seq(-10, 10, length.out = 15), 30, TRUE)\ny <- x + 0.25 * (x + 1)^2 + rnorm(length(x), sd = 5)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.qq",
 "category": "latticeパッケージ",
 "syntax": "panel.xyplot(x, y, type = \"p\", groups = NULL, pch, col, col.line, col.symbol, font, fontfamily, fontface, lty, cex, fill, lwd, horizontal = FALSE, ..., smooth = NULL, grid = lattice.getOption(\"default.args\")$grid, abline = NULL, jitter.x = FALSE, jitter.y = FALSE, factor = 0.5, amount = NULL, identifier = \"xyplot\") panel.splom(..., identifier = \"splom\") panel.qq(..., identifier = \"qq\")",
 "description": "lattice パッケージの関数で、公式見出しは「Default Panel Function for xyplot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "types.plain <- c(\"p\", \"l\", \"o\", \"r\", \"g\", \"s\", \"S\", \"h\", \"a\", \"smooth\")\ntypes.horiz <- c(\"s\", \"S\", \"h\", \"a\", \"smooth\")\nhoriz <- rep(c(FALSE, TRUE), c(length(types.plain), length(types.horiz)))\n\ntypes <- c(types.plain, types.horiz)\n\nx <- sample(seq(-10, 10, length.out = 15), 30, TRUE)\ny <- x + 0.25 * (x + 1)^2 + rnorm(length(x), sd = 5)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.bwplot",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.bwplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.histogram",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.histogram",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.qq",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.qq",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.xyplot",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.xyplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.cloud",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.cloud",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.levelplot",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.levelplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.qqmath",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.qqmath",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.densityplot",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.densityplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.parallel",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.parallel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.default.splom",
 "category": "latticeパッケージ",
 "syntax": "prepanel.default.bwplot(x, y, horizontal, nlevels, origin, stack, ...) prepanel.default.histogram(x, breaks, equal.widths, type, nint, ...) prepanel.default.qq(x, y, ...) prepanel.default.xyplot(x, y, type, subscripts, groups, ...) prepanel.default.cloud(perspective, distance, xlim, ylim, zlim, screen = list(z = 40, x = -60), R.mat = diag(4), aspect = c(1, 1), panel.aspect = 1, ..., zoom = 0.8) prepanel.default.levelplot(x, y, subscripts, ...) prepanel.default.qqmath(x, f.value, distribution,...",
 "description": "lattice パッケージの関数で、公式見出しは「Default Prepanel Functions」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.default.splom",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.lmline",
 "category": "latticeパッケージ",
 "syntax": "prepanel.lmline(x, y, ...) prepanel.qqmathline(x, y = x, distribution = qnorm, probs = c(0.25, 0.75), qtype = 7, groups, subscripts, ...) prepanel.loess(x, y, span, degree, family, evaluation, horizontal = FALSE, ...) prepanel.spline(x, y, npoints = 101, horizontal = FALSE, ..., keep.data = FALSE)",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Prepanel Function for Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.lmline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.loess",
 "category": "latticeパッケージ",
 "syntax": "prepanel.lmline(x, y, ...) prepanel.qqmathline(x, y = x, distribution = qnorm, probs = c(0.25, 0.75), qtype = 7, groups, subscripts, ...) prepanel.loess(x, y, span, degree, family, evaluation, horizontal = FALSE, ...) prepanel.spline(x, y, npoints = 101, horizontal = FALSE, ..., keep.data = FALSE)",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Prepanel Function for Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.loess",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.spline",
 "category": "latticeパッケージ",
 "syntax": "prepanel.lmline(x, y, ...) prepanel.qqmathline(x, y = x, distribution = qnorm, probs = c(0.25, 0.75), qtype = 7, groups, subscripts, ...) prepanel.loess(x, y, span, degree, family, evaluation, horizontal = FALSE, ...) prepanel.spline(x, y, npoints = 101, horizontal = FALSE, ..., keep.data = FALSE)",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Prepanel Function for Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.spline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.qqmathline",
 "category": "latticeパッケージ",
 "syntax": "prepanel.lmline(x, y, ...) prepanel.qqmathline(x, y = x, distribution = qnorm, probs = c(0.25, 0.75), qtype = 7, groups, subscripts, ...) prepanel.loess(x, y, span, degree, family, evaluation, horizontal = FALSE, ...) prepanel.spline(x, y, npoints = 101, horizontal = FALSE, ..., keep.data = FALSE)",
 "description": "lattice パッケージの関数で、公式見出しは「Useful Prepanel Function for Lattice」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "prepanel.qqmathline",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.trellis",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.trellis",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.trellis",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dim.trellis",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dimnames.trellis",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.error",
 "category": "latticeパッケージ",
 "syntax": "plottrellis(x, position, split, more = FALSE, newpage = TRUE, packet.panel = packet.panel.default, draw.in = NULL, panel.height = lattice.getOption(\"layout.heights\")$panel, panel.width = lattice.getOption(\"layout.widths\")$panel, save.object = lattice.getOption(\"save.object\"), panel.error = lattice.getOption(\"panel.error\"), prefix, ...) printtrellis(x, ...) summarytrellis(object, ...) dimtrellis(x) dimnamestrellis(x) panel.error(e)",
 "description": "lattice パッケージの関数で、公式見出しは「Plot and Summarize Trellis Objects」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "p11 <- histogram( ~ height | voice.part, data = singer, xlab=\"Height\")\np12 <- densityplot( ~ height | voice.part, data = singer, xlab = \"Height\")\np2 <- histogram( ~ height, data = singer, xlab = \"Height\")\n\n\n## simple positioning by split\nprint(p11, split=c(1,1,1,2), more=TRUE)\nprint(p2, split=c(1,2,1,2))\n\n## Combining split and position:\nprint(p11, position = c(0,0,.75,.75), split=c(1,1,1,2), more=TRUE)\nprint(p12, position = c(0,0,.75,.75), split=c(1,2,1,2), more=TRUE)\nprint(p2, position = c(.5,.75,1,1), more=FALSE)\n\n## Using seekViewport\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qq",
 "category": "latticeパッケージ",
 "syntax": "qq(x, data, ...) qqformula(x, data, aspect = \"fill\", panel = lattice.getOption(\"panel.qq\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, f.value = NULL, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, qtype = 7, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.default.qq\"), subscripts, subset) qqdata.frame(x, data = NULL, formula = data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Quantile-Quantile Plots of Two Samples」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qq(voice.part ~ height, aspect = 1, data = singer,\n   subset = (voice.part == \"Bass 2\" | voice.part == \"Tenor 1\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qq.formula",
 "category": "latticeパッケージ",
 "syntax": "qq(x, data, ...) qqformula(x, data, aspect = \"fill\", panel = lattice.getOption(\"panel.qq\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, f.value = NULL, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, qtype = 7, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.default.qq\"), subscripts, subset) qqdata.frame(x, data = NULL, formula = data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Quantile-Quantile Plots of Two Samples」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qq(voice.part ~ height, aspect = 1, data = singer,\n   subset = (voice.part == \"Bass 2\" | voice.part == \"Tenor 1\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qq.data.frame",
 "category": "latticeパッケージ",
 "syntax": "qq(x, data, ...) qqformula(x, data, aspect = \"fill\", panel = lattice.getOption(\"panel.qq\"), prepanel, scales, strip, groups, xlab, xlim, ylab, ylim, f.value = NULL, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, qtype = 7, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.default.qq\"), subscripts, subset) qqdata.frame(x, data = NULL, formula = data, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Quantile-Quantile Plots of Two Samples」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qq(voice.part ~ height, aspect = 1, data = singer,\n   subset = (voice.part == \"Bass 2\" | voice.part == \"Tenor 1\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqmath",
 "category": "latticeパッケージ",
 "syntax": "qqmath(x, data, ...) qqmathformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), distribution = qnorm, f.value = NULL, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.qqmath\"), prepanel = NULL, scales, strip, groups, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.defa...",
 "description": "lattice パッケージの関数で、公式見出しは「Q-Q Plot with Theoretical Distribution」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qqmath(~ rnorm(100), distribution = function(p) qt(p, df = 10))\nqqmath(~ height | voice.part, aspect = \"xy\", data = singer,\n       prepanel = prepanel.qqmathline,\n       panel = function(x, ...) {\n          panel.qqmathline(x, ...)\n          panel.qqmath(x, ...)\n       })\nvp.comb <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 1),\n           levels = c(\"Bass\", \"Tenor\", \"Alto\", \"Soprano\"))\nvp.group <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqmath.formula",
 "category": "latticeパッケージ",
 "syntax": "qqmath(x, data, ...) qqmathformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), distribution = qnorm, f.value = NULL, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.qqmath\"), prepanel = NULL, scales, strip, groups, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.defa...",
 "description": "lattice パッケージの関数で、公式見出しは「Q-Q Plot with Theoretical Distribution」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qqmath(~ rnorm(100), distribution = function(p) qt(p, df = 10))\nqqmath(~ height | voice.part, aspect = \"xy\", data = singer,\n       prepanel = prepanel.qqmathline,\n       panel = function(x, ...) {\n          panel.qqmathline(x, ...)\n          panel.qqmath(x, ...)\n       })\nvp.comb <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 1),\n           levels = c(\"Bass\", \"Tenor\", \"Alto\", \"Soprano\"))\nvp.group <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqmath.data.frame",
 "category": "latticeパッケージ",
 "syntax": "qqmath(x, data, ...) qqmathformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), distribution = qnorm, f.value = NULL, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.qqmath\"), prepanel = NULL, scales, strip, groups, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.defa...",
 "description": "lattice パッケージの関数で、公式見出しは「Q-Q Plot with Theoretical Distribution」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qqmath(~ rnorm(100), distribution = function(p) qt(p, df = 10))\nqqmath(~ height | voice.part, aspect = \"xy\", data = singer,\n       prepanel = prepanel.qqmathline,\n       panel = function(x, ...) {\n          panel.qqmathline(x, ...)\n          panel.qqmath(x, ...)\n       })\nvp.comb <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 1),\n           levels = c(\"Bass\", \"Tenor\", \"Alto\", \"Soprano\"))\nvp.group <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "qqmath.numeric",
 "category": "latticeパッケージ",
 "syntax": "qqmath(x, data, ...) qqmathformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), distribution = qnorm, f.value = NULL, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.qqmath\"), prepanel = NULL, scales, strip, groups, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, default.scales = list(), default.prepanel = lattice.getOption(\"prepanel.defa...",
 "description": "lattice パッケージの関数で、公式見出しは「Q-Q Plot with Theoretical Distribution」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "qqmath(~ rnorm(100), distribution = function(p) qt(p, df = 10))\nqqmath(~ height | voice.part, aspect = \"xy\", data = singer,\n       prepanel = prepanel.qqmathline,\n       panel = function(x, ...) {\n          panel.qqmathline(x, ...)\n          panel.qqmath(x, ...)\n       })\nvp.comb <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 1),\n           levels = c(\"Bass\", \"Tenor\", \"Alto\", \"Soprano\"))\nvp.group <-\n    factor(sapply(strsplit(as.character(singer$voice.part), split = \" \"),\n                  \"[\", 2))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rfs",
 "category": "latticeパッケージ",
 "syntax": "rfs(model, layout=c(2, 1), xlab=\"f-value\", ylab=NULL, distribution = qunif, panel, prepanel, strip, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Residual and Fit Spread Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "rfs(oneway(height ~ voice.part, data = singer, spread = 1), aspect = 1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "equal.count",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.shingleLevel",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.shingleLevel",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.data.frame.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.factorOrShingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "shingle",
 "category": "latticeパッケージ",
 "syntax": "shingle(x, intervals=sort(unique(x))) equal.count(x, ...) as.shingle(x) is.shingle(x) plotshingle(x, panel, xlab, ylab, ...) printshingle(x, showValues = TRUE, ...) as.charactershingleLevel(x, ...) printshingleLevel(x, ...) summaryshingle(object, showValues = FALSE, ...) % \\method{as.data.frame}{shingle}(x, row.names = NULL, optional = FALSE) [shingle(x, subset, drop = FALSE) as.factorOrShingle(x, subset, drop)",
 "description": "lattice パッケージの関数で、公式見出しは「shingles」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "z <- equal.count(rnorm(50))\nplot(z)\nprint(z)\nprint(levels(z))\ndata.frame(x = equal.count(rnorm(100)), y = rnorm(100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "simpleKey",
 "category": "latticeパッケージ",
 "syntax": "simpleKey(text, points = TRUE, rectangles = FALSE, lines = FALSE, col, cex, alpha, font, fontface, fontfamily, lineheight, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Function to generate a simple key」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "simpleKey",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "simpleTheme",
 "category": "latticeパッケージ",
 "syntax": "simpleTheme(col, alpha, cex, pch, lty, lwd, font, fill, border, col.points, col.line, alpha.points, alpha.line)",
 "description": "lattice パッケージの関数で、公式見出しは「Function to generate a simple theme」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "str(simpleTheme(pch = 16))\n\ndotplot(variety ~ yield | site, data = barley, groups = year,\n        auto.key = list(space = \"right\"),\n        par.settings = simpleTheme(pch = 16),\n        xlab = \"Barley Yield (bushels/acre) \",\n        aspect=0.5, layout = c(1,6))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "singer",
 "category": "latticeパッケージ",
 "syntax": "singer",
 "description": "lattice パッケージの関数で、公式見出しは「Heights of New York Choral Society singers」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "# Separate histogram for each voice part (Figure 1.2 from Cleveland)\nhistogram(~ height | voice.part,\n          data = singer,\n          aspect = 1,\n          layout = c(2, 4), \n          nint = 15,\n          xlab = \"Height (inches)\")\n\n# Quantile-Quantile plot (Figure 2.11 from Cleveland)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "splom",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parallelplot",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "splom.matrix",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "splom.data.frame",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parallelplot.matrix",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parallelplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "splom.formula",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parallelplot.formula",
 "category": "latticeパッケージ",
 "syntax": "splom(x, data, ...) parallelplot(x, data, ...) splomformula(x, data, auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = 1, between = list(x = 0.5, y = 0.5), panel = lattice.getOption(\"panel.splom\"), prepanel, scales, strip, groups, xlab, xlim, ylab = NULL, ylim, superpanel = lattice.getOption(\"panel.pairs\"), pscales = 5, varnames = NULL, drop.unused.levels, ..., lattice.options = NULL, default.scales, default.prepanel = lattice.getOption(\"prepanel.default.splom\"), subset = TRUE) ...",
 "description": "lattice パッケージの関数で、公式見出しは「Scatter Plot Matrices」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "super.sym <- trellis.par.get(\"superpose.symbol\")\nsplom(~iris[1:4], groups = Species, data = iris,\n      panel = panel.superpose,\n      key = list(title = \"Three Varieties of Iris\",\n                 columns = 3, \n                 points = list(pch = super.sym$pch[1:3],\n                 col = super.sym$col[1:3]),\n                 text = list(c(\"Setosa\", \"Versicolor\", \"Virginica\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "standard.theme",
 "category": "latticeパッケージ",
 "syntax": "standard.theme(name, color = TRUE, symbol = palette.colors(palette = \"Okabe-Ito\")[c(6, 2, 4, 7, 3, 5, 8)], fill = NULL, region = hcl.colors(14, palette = \"YlGnBu\", rev = TRUE), reference = \"gray90\", bg = \"transparent\", fg = \"black\", ...) canonical.theme(...) custom_theme(symbol, fill, region, reference = \"gray90\", bg = \"transparent\", fg = \"black\", strip.bg = rep(\"gray95\", 7), strip.fg = rep(\"gray70\", 7), ...) classic.theme(name, color) col.whitebg()",
 "description": "lattice パッケージの関数で、公式見出しは「Built-in Graphical Themes」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "standard.theme",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classic.theme",
 "category": "latticeパッケージ",
 "syntax": "standard.theme(name, color = TRUE, symbol = palette.colors(palette = \"Okabe-Ito\")[c(6, 2, 4, 7, 3, 5, 8)], fill = NULL, region = hcl.colors(14, palette = \"YlGnBu\", rev = TRUE), reference = \"gray90\", bg = \"transparent\", fg = \"black\", ...) canonical.theme(...) custom_theme(symbol, fill, region, reference = \"gray90\", bg = \"transparent\", fg = \"black\", strip.bg = rep(\"gray95\", 7), strip.fg = rep(\"gray70\", 7), ...) classic.theme(name, color) col.whitebg()",
 "description": "lattice パッケージの関数で、公式見出しは「Built-in Graphical Themes」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "classic.theme",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "canonical.theme",
 "category": "latticeパッケージ",
 "syntax": "standard.theme(name, color = TRUE, symbol = palette.colors(palette = \"Okabe-Ito\")[c(6, 2, 4, 7, 3, 5, 8)], fill = NULL, region = hcl.colors(14, palette = \"YlGnBu\", rev = TRUE), reference = \"gray90\", bg = \"transparent\", fg = \"black\", ...) canonical.theme(...) custom_theme(symbol, fill, region, reference = \"gray90\", bg = \"transparent\", fg = \"black\", strip.bg = rep(\"gray95\", 7), strip.fg = rep(\"gray70\", 7), ...) classic.theme(name, color) col.whitebg()",
 "description": "lattice パッケージの関数で、公式見出しは「Built-in Graphical Themes」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "canonical.theme",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "custom_theme",
 "category": "latticeパッケージ",
 "syntax": "standard.theme(name, color = TRUE, symbol = palette.colors(palette = \"Okabe-Ito\")[c(6, 2, 4, 7, 3, 5, 8)], fill = NULL, region = hcl.colors(14, palette = \"YlGnBu\", rev = TRUE), reference = \"gray90\", bg = \"transparent\", fg = \"black\", ...) canonical.theme(...) custom_theme(symbol, fill, region, reference = \"gray90\", bg = \"transparent\", fg = \"black\", strip.bg = rep(\"gray95\", 7), strip.fg = rep(\"gray70\", 7), ...) classic.theme(name, color) col.whitebg()",
 "description": "lattice パッケージの関数で、公式見出しは「Built-in Graphical Themes」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "custom_theme",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "col.whitebg",
 "category": "latticeパッケージ",
 "syntax": "standard.theme(name, color = TRUE, symbol = palette.colors(palette = \"Okabe-Ito\")[c(6, 2, 4, 7, 3, 5, 8)], fill = NULL, region = hcl.colors(14, palette = \"YlGnBu\", rev = TRUE), reference = \"gray90\", bg = \"transparent\", fg = \"black\", ...) canonical.theme(...) custom_theme(symbol, fill, region, reference = \"gray90\", bg = \"transparent\", fg = \"black\", strip.bg = rep(\"gray95\", 7), strip.fg = rep(\"gray70\", 7), ...) classic.theme(name, color) col.whitebg()",
 "description": "lattice パッケージの関数で、公式見出しは「Built-in Graphical Themes」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "col.whitebg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strip.default",
 "category": "latticeパッケージ",
 "syntax": "strip.default(which.given, which.panel, var.name, factor.levels, shingle.intervals, strip.names = c(FALSE, TRUE), strip.levels = c(TRUE, FALSE), sep = \" : \", style = 1, horizontal = TRUE, bg = trellis.par.get(\"strip.background\")$col[which.given], fg = trellis.par.get(\"strip.shingle\")$col[which.given], par.strip.text = trellis.par.get(\"add.text\")) strip.custom(...)",
 "description": "lattice パッケージの関数で、公式見出しは「Default Trellis Strip Function」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Traditional use\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = function(..., style) strip.default(..., style = 4))\n\n## equivalent call using strip.custom\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = strip.custom(style = 4))\n\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = FALSE,\n       strip.left = strip.custom(style = 4, horizontal = FALSE))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strip.custom",
 "category": "latticeパッケージ",
 "syntax": "strip.default(which.given, which.panel, var.name, factor.levels, shingle.intervals, strip.names = c(FALSE, TRUE), strip.levels = c(TRUE, FALSE), sep = \" : \", style = 1, horizontal = TRUE, bg = trellis.par.get(\"strip.background\")$col[which.given], fg = trellis.par.get(\"strip.shingle\")$col[which.given], par.strip.text = trellis.par.get(\"add.text\")) strip.custom(...)",
 "description": "lattice パッケージの関数で、公式見出しは「Default Trellis Strip Function」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "## Traditional use\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = function(..., style) strip.default(..., style = 4))\n\n## equivalent call using strip.custom\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = strip.custom(style = 4))\n\nxyplot(Petal.Length ~ Petal.Width | Species, iris,\n       strip = FALSE,\n       strip.left = strip.custom(style = 4, horizontal = FALSE))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tmd",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tmd.formula",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tmd.data.frame",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tmd.trellis",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.tmd.default",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prepanel.tmd.qqmath",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.tmd.default",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.tmd.qqmath",
 "category": "latticeパッケージ",
 "syntax": "tmd(object, ...) tmdtrellis(object, xlab = \"mean\", ylab = \"difference\", panel, prepanel, ...) prepanel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ...) panel.tmd.qqmath(x, f.value = NULL, distribution = qnorm, qtype = 7, groups = NULL, subscripts, ..., identifier = \"tmd\") panel.tmd.default(x, y, groups = NULL, ..., identifier = \"tmd\") prepanel.tmd.default(x, y, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Tukey Mean-Difference Plot」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "tmd(qqmath(~height | voice.part, data = singer))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.device",
 "category": "latticeパッケージ",
 "syntax": "trellis.device(device = getOption(\"device\"), color = !(dev.name == \"postscript\"), theme = lattice.getOption(\"default.theme\"), new = TRUE, retain = FALSE, ...)",
 "description": "lattice パッケージの関数で、公式見出しは「Initializing Trellis Displays」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "trellis.device",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.object",
 "category": "latticeパッケージ",
 "syntax": "trellis.object",
 "description": "lattice パッケージの関数で、公式見出しは「A Trellis Plot Object」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "trellis.object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.par.get",
 "category": "latticeパッケージ",
 "syntax": "trellis.par.set(name, value, ..., theme, warn = TRUE, strict = FALSE) trellis.par.get(name = NULL) show.settings(x = NULL)",
 "description": "lattice パッケージの関数で、公式見出しは「Graphical Parameters for Trellis Displays」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "show.settings()\n\ntp <- trellis.par.get()\n\nunusual <- c(\"grid.pars\", \"fontsize\", \"clip\", \"axis.components\",\n             \"layout.heights\", \"layout.widths\")\n\nfor (u in unusual) tp[[u]] <- NULL\nnames.tp <- lapply(tp, names)\nunames <- sort(unique(unlist(names.tp)))\nans <- matrix(0, nrow = length(names.tp), ncol = length(unames))\nrownames(ans) <- names(names.tp)\ncolnames(ans) <- unames\nfor (i in seq_along(names.tp))\n    ans[i, ] <- as.numeric(unames %in% names.tp[[i]])\nans <- ans[, order(-colSums(ans))]\nans <- ans[order(rowSums(ans)), ]\nans[ans == 0] <- NA\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.par.set",
 "category": "latticeパッケージ",
 "syntax": "trellis.par.set(name, value, ..., theme, warn = TRUE, strict = FALSE) trellis.par.get(name = NULL) show.settings(x = NULL)",
 "description": "lattice パッケージの関数で、公式見出しは「Graphical Parameters for Trellis Displays」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "show.settings()\n\ntp <- trellis.par.get()\n\nunusual <- c(\"grid.pars\", \"fontsize\", \"clip\", \"axis.components\",\n             \"layout.heights\", \"layout.widths\")\n\nfor (u in unusual) tp[[u]] <- NULL\nnames.tp <- lapply(tp, names)\nunames <- sort(unique(unlist(names.tp)))\nans <- matrix(0, nrow = length(names.tp), ncol = length(unames))\nrownames(ans) <- names(names.tp)\ncolnames(ans) <- unames\nfor (i in seq_along(names.tp))\n    ans[i, ] <- as.numeric(unames %in% names.tp[[i]])\nans <- ans[, order(-colSums(ans))]\nans <- ans[order(rowSums(ans)), ]\nans[ans == 0] <- NA\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show.settings",
 "category": "latticeパッケージ",
 "syntax": "trellis.par.set(name, value, ..., theme, warn = TRUE, strict = FALSE) trellis.par.get(name = NULL) show.settings(x = NULL)",
 "description": "lattice パッケージの関数で、公式見出しは「Graphical Parameters for Trellis Displays」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "show.settings()\n\ntp <- trellis.par.get()\n\nunusual <- c(\"grid.pars\", \"fontsize\", \"clip\", \"axis.components\",\n             \"layout.heights\", \"layout.widths\")\n\nfor (u in unusual) tp[[u]] <- NULL\nnames.tp <- lapply(tp, names)\nunames <- sort(unique(unlist(names.tp)))\nans <- matrix(0, nrow = length(names.tp), ncol = length(unames))\nrownames(ans) <- names(names.tp)\ncolnames(ans) <- unames\nfor (i in seq_along(names.tp))\n    ans[i, ] <- as.numeric(unames %in% names.tp[[i]])\nans <- ans[, order(-colSums(ans))]\nans <- ans[order(rowSums(ans)), ]\nans[ans == 0] <- NA\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update.trellis",
 "category": "latticeパッケージ",
 "syntax": "updatetrellis(object, panel, aspect, as.table, between, key, auto.key, legend, layout, main, page, par.strip.text, prepanel, scales, skip, strip, strip.left, sub, xlab, ylab, xlab.top, ylab.right, xlim, ylim, xscale.components, yscale.components, axis, par.settings, plot.args, lattice.options, index.cond, perm.cond, ...) ttrellis(x) [trellis(x, i, j, ..., drop = FALSE) trellis.last.object(..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Retrieve and Update Trellis Object」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "spots <- by(sunspots, gl(235, 12, labels = 1749:1983), mean)\nold.options <- lattice.options(save.object = TRUE)\nxyplot(spots ~ 1749:1983, xlab = \"\", type = \"l\",\n       scales = list(x = list(alternating = 2)),\n       main = \"Average Yearly Sunspots\")\nupdate(trellis.last.object(), aspect = \"xy\")\ntrellis.last.object(xlab = \"Year\")\nlattice.options(old.options)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.trellis",
 "category": "latticeパッケージ",
 "syntax": "updatetrellis(object, panel, aspect, as.table, between, key, auto.key, legend, layout, main, page, par.strip.text, prepanel, scales, skip, strip, strip.left, sub, xlab, ylab, xlab.top, ylab.right, xlim, ylim, xscale.components, yscale.components, axis, par.settings, plot.args, lattice.options, index.cond, perm.cond, ...) ttrellis(x) [trellis(x, i, j, ..., drop = FALSE) trellis.last.object(..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Retrieve and Update Trellis Object」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "spots <- by(sunspots, gl(235, 12, labels = 1749:1983), mean)\nold.options <- lattice.options(save.object = TRUE)\nxyplot(spots ~ 1749:1983, xlab = \"\", type = \"l\",\n       scales = list(x = list(alternating = 2)),\n       main = \"Average Yearly Sunspots\")\nupdate(trellis.last.object(), aspect = \"xy\")\ntrellis.last.object(xlab = \"Year\")\nlattice.options(old.options)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "t.trellis",
 "category": "latticeパッケージ",
 "syntax": "updatetrellis(object, panel, aspect, as.table, between, key, auto.key, legend, layout, main, page, par.strip.text, prepanel, scales, skip, strip, strip.left, sub, xlab, ylab, xlab.top, ylab.right, xlim, ylim, xscale.components, yscale.components, axis, par.settings, plot.args, lattice.options, index.cond, perm.cond, ...) ttrellis(x) [trellis(x, i, j, ..., drop = FALSE) trellis.last.object(..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Retrieve and Update Trellis Object」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "spots <- by(sunspots, gl(235, 12, labels = 1749:1983), mean)\nold.options <- lattice.options(save.object = TRUE)\nxyplot(spots ~ 1749:1983, xlab = \"\", type = \"l\",\n       scales = list(x = list(alternating = 2)),\n       main = \"Average Yearly Sunspots\")\nupdate(trellis.last.object(), aspect = \"xy\")\ntrellis.last.object(xlab = \"Year\")\nlattice.options(old.options)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trellis.last.object",
 "category": "latticeパッケージ",
 "syntax": "updatetrellis(object, panel, aspect, as.table, between, key, auto.key, legend, layout, main, page, par.strip.text, prepanel, scales, skip, strip, strip.left, sub, xlab, ylab, xlab.top, ylab.right, xlim, ylim, xscale.components, yscale.components, axis, par.settings, plot.args, lattice.options, index.cond, perm.cond, ...) ttrellis(x) [trellis(x, i, j, ..., drop = FALSE) trellis.last.object(..., prefix)",
 "description": "lattice パッケージの関数で、公式見出しは「Retrieve and Update Trellis Object」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "spots <- by(sunspots, gl(235, 12, labels = 1749:1983), mean)\nold.options <- lattice.options(save.object = TRUE)\nxyplot(spots ~ 1749:1983, xlab = \"\", type = \"l\",\n       scales = list(x = list(alternating = 2)),\n       main = \"Average Yearly Sunspots\")\nupdate(trellis.last.object(), aspect = \"xy\")\ntrellis.last.object(xlab = \"Year\")\nlattice.options(old.options)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "utilities.3d",
 "category": "latticeパッケージ",
 "syntax": "ltransform3dMatrix(screen, R.mat) ltransform3dto3d(x, R.mat, dist) % palette.shade(irr, ref, height, saturation)",
 "description": "lattice パッケージの関数で、公式見出しは「Utility functions for 3-D plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "utilities.3d",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "palette.shade",
 "category": "latticeパッケージ",
 "syntax": "ltransform3dMatrix(screen, R.mat) ltransform3dto3d(x, R.mat, dist) % palette.shade(irr, ref, height, saturation)",
 "description": "lattice パッケージの関数で、公式見出しは「Utility functions for 3-D plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "palette.shade",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ltransform3dMatrix",
 "category": "latticeパッケージ",
 "syntax": "ltransform3dMatrix(screen, R.mat) ltransform3dto3d(x, R.mat, dist) % palette.shade(irr, ref, height, saturation)",
 "description": "lattice パッケージの関数で、公式見出しは「Utility functions for 3-D plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "ltransform3dMatrix",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ltransform3dto3d",
 "category": "latticeパッケージ",
 "syntax": "ltransform3dMatrix(screen, R.mat) ltransform3dto3d(x, R.mat, dist) % palette.shade(irr, ref, height, saturation)",
 "description": "lattice パッケージの関数で、公式見出しは「Utility functions for 3-D plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "ltransform3dto3d",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyplot",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyplot.formula",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.formula",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.data.frame",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.numeric",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barchart.default",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bwplot",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bwplot.formula",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bwplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bwplot.numeric",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.formula",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.numeric",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotplot.default",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripplot",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripplot.formula",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripplot.data.frame",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripplot.numeric",
 "category": "latticeパッケージ",
 "syntax": "xyplot(x, data, ...) dotplot(x, data, ...) barchart(x, data, ...) stripplot(x, data, ...) bwplot(x, data, ...) xyplotformula(x, data, allow.multiple = is.null(groups) || outer, outer = !is.null(groups), auto.key = lattice.getOption(\"default.args\")$auto.key, aspect = \"fill\", panel = lattice.getOption(\"panel.xyplot\"), prepanel = NULL, scales = list(), strip = TRUE, groups = NULL, xlab, xlim, ylab, ylim, drop.unused.levels = lattice.getOption(\"drop.unused.levels\"), ..., lattice.options = NULL, d...",
 "description": "lattice パッケージの関数で、公式見出しは「Common Bivariate Trellis Plots」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "require(stats)\n\n## Tonga Trench Earthquakes\n\nDepth <- equal.count(quakes$depth, number=8, overlap=.1)\nxyplot(lat ~ long | Depth, data = quakes)\nupdate(trellis.last.object(),\n       strip = strip.custom(strip.names = TRUE, strip.levels = TRUE),\n       par.strip.text = list(cex = 0.75),\n       aspect = \"iso\")\n\n## Extended formula interface \n\nxyplot(Sepal.Length + Sepal.Width ~ Petal.Length + Petal.Width | Species,\n       data = iris, scales = \"free\", layout = c(2, 2),\n       auto.key = list(x = .75, y = .75, corner = c(0.5, 0.5)))\n\n## user defined panel functions\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyplot.ts",
 "category": "latticeパッケージ",
 "syntax": "xyplotts(x, data = NULL, screens = if (superpose) 1 else colnames(x), ..., superpose = FALSE, cut = FALSE, type = \"l\", col = NULL, lty = NULL, lwd = NULL, pch = NULL, cex = NULL, fill = NULL, auto.key = superpose, panel = if (superpose) \"panel.superpose\" else \"panel.superpose.plain\", par.settings = list(), layout = NULL, as.table = TRUE, xlab = \"Time\", ylab = NULL, default.scales = list(y = list(relation = if (missing(cut)) \"free\" else \"same\")))",
 "description": "lattice パッケージの関数で、公式見出しは「Time series plotting methods」です。【未対応の理由】作図（trellis グラフィックス）を行う関数で、描画デバイスと作図状態に依存するため",
 "example": "xyplot(ts(c(1:10,10:1)))\n\n### Figure 14.1 from Sarkar (2008)\nxyplot(sunspot.year, aspect = \"xy\",\n       strip = FALSE, strip.left = TRUE,\n       cut = list(number = 4, overlap = 0.05))\n\n### A multivariate example; first juxtaposed, then superposed\nxyplot(EuStockMarkets, scales = list(y = \"same\"))\nxyplot(EuStockMarkets, superpose = TRUE, aspect = \"xy\", lwd = 2,\n    type = c(\"l\",\"g\"), ylim = c(0, max(EuStockMarkets)))\n\n### Examples using screens (these two are identical)\nxyplot(EuStockMarkets, screens = c(rep(\"Continental\", 3), \"UK\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "absolute.size",
 "category": "gridパッケージ",
 "syntax": "absolute.size(unit)",
 "description": "grid パッケージの関数で、公式見出しは「Absolute Size of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "absolute.size",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "arrow",
 "category": "gridパッケージ",
 "syntax": "arrow(angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\")",
 "description": "grid パッケージの関数で、公式見出しは「Describe arrows to add to a line.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "arrow()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.mask",
 "category": "gridパッケージ",
 "syntax": "as.mask(x, type=c(\"alpha\", \"luminance\"))",
 "description": "grid パッケージの関数で、公式見出しは「Define a Soft Mask」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for masks normal line segments \n##       will be drawn\ngrid.newpage()\n## Alpha mask\ngrid.segments(y0=1, y1=0, gp=gpar(col=2, lwd=100))\npushViewport(viewport(mask=circleGrob(gp=gpar(fill=rgb(0,0,0,.5)))))\ngrid.segments(gp=gpar(col=3, lwd=100))\ngrid.newpage()\n## Luminance mask\ngrid.segments(y0=1, y1=0, gp=gpar(col=2, lwd=100))\npushViewport(viewport(mask=as.mask(circleGrob(gp=gpar(fill=\"grey50\")),\n                                   \"luminance\")))\ngrid.segments(gp=gpar(col=3, lwd=100))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "calcStringMetric",
 "category": "gridパッケージ",
 "syntax": "calcStringMetric(text)",
 "description": "grid パッケージの関数で、公式見出しは「Calculate Metric Information for Text」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.segments(.01, .5, .99, .5, gp=gpar(col=\"grey\"))\nmetrics <- calcStringMetric(letters)\ngrid.rect(x=1:26/27,\n          width=unit(metrics$width, \"inches\"),\n          height=unit(metrics$ascent, \"inches\"),\n          just=\"bottom\",\n          gp=gpar(col=\"red\"))\ngrid.rect(x=1:26/27,\n          width=unit(metrics$width, \"inches\"),\n          height=unit(metrics$descent, \"inches\"),\n          just=\"top\",\n          gp=gpar(col=\"red\"))\ngrid.text(letters, x=1:26/27, just=\"bottom\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.viewport",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.parent",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.vpTree",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.vpPath",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.transform",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "current.rotation",
 "category": "gridパッケージ",
 "syntax": "current.viewport() current.parent(n=1) current.vpTree(all=TRUE) current.vpPath() current.transform()",
 "description": "grid パッケージの関数で、公式見出しは「Get the Current Grid Viewport (Tree)」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=0.8, height=0.8, name=\"A\"))\npushViewport(viewport(x=0.1, width=0.3, height=0.6,\n  just=\"left\", name=\"B\"))\nupViewport(1)\npushViewport(viewport(x=0.5, width=0.4, height=0.8,\n  just=\"left\", name=\"C\"))\npushViewport(viewport(width=0.8, height=0.8, name=\"D\"))\ncurrent.vpPath()\nupViewport(1)\ncurrent.vpPath()\ncurrent.vpTree()\ncurrent.viewport()\ncurrent.vpTree(all=FALSE)\npopViewport(0)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dataViewport",
 "category": "gridパッケージ",
 "syntax": "dataViewport(xData = NULL, yData = NULL, xscale = NULL, yscale = NULL, extension = 0.05, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Viewport with Scales based on Data」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "dataViewport",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "depth",
 "category": "gridパッケージ",
 "syntax": "depth(x, ...) depthviewport(x, ...) depthpath(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Determine the number of levels in an object.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "vp <- viewport()\ndepth(vp)\ndepth(vpStack(vp, vp))\ndepth(vpList(vpStack(vp, vp), vp))\ndepth(vpPath(\"vp\"))\ndepth(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "depth.viewport",
 "category": "gridパッケージ",
 "syntax": "depth(x, ...) depthviewport(x, ...) depthpath(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Determine the number of levels in an object.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "vp <- viewport()\ndepth(vp)\ndepth(vpStack(vp, vp))\ndepth(vpList(vpStack(vp, vp), vp))\ndepth(vpPath(\"vp\"))\ndepth(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "depth.path",
 "category": "gridパッケージ",
 "syntax": "depth(x, ...) depthviewport(x, ...) depthpath(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Determine the number of levels in an object.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "vp <- viewport()\ndepth(vp)\ndepth(vpStack(vp, vp))\ndepth(vpList(vpStack(vp, vp), vp))\ndepth(vpPath(\"vp\"))\ndepth(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "deviceLoc",
 "category": "gridパッケージ",
 "syntax": "deviceLoc(x, y, valueOnly = FALSE, device = FALSE) deviceDim(w, h, valueOnly = FALSE, device = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Viewport Location to Device Location」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\ngrid.newpage()\npushViewport(viewport())\ndeviceLoc(unit(1, \"inches\"), unit(1, \"inches\"))\n\n## Something less obvious\ngrid.newpage()\npushViewport(viewport(width=.5, height=.5))\ngrid.rect()\nx <- unit(1, \"in\")\ny <- unit(1, \"in\")\ngrid.circle(x, y, r=unit(2, \"mm\"))\nloc <- deviceLoc(x, y)\nloc\nupViewport()\ngrid.circle(loc$x, loc$y, r=unit(1, \"mm\"), gp=gpar(fill=\"black\"))\n\n## Something even less obvious\ngrid.newpage()\npushViewport(viewport(width=.5, height=.5, angle=30))\ngrid.rect()\nx <- unit(.2, \"npc\")\ny <- unit(2, \"in\")\ngrid.circle(x, y, r=unit(2, \"mm\"))\nloc <- deviceLoc(x, y)\nloc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "deviceDim",
 "category": "gridパッケージ",
 "syntax": "deviceLoc(x, y, valueOnly = FALSE, device = FALSE) deviceDim(w, h, valueOnly = FALSE, device = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Viewport Location to Device Location」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\ngrid.newpage()\npushViewport(viewport())\ndeviceLoc(unit(1, \"inches\"), unit(1, \"inches\"))\n\n## Something less obvious\ngrid.newpage()\npushViewport(viewport(width=.5, height=.5))\ngrid.rect()\nx <- unit(1, \"in\")\ny <- unit(1, \"in\")\ngrid.circle(x, y, r=unit(2, \"mm\"))\nloc <- deviceLoc(x, y)\nloc\nupViewport()\ngrid.circle(loc$x, loc$y, r=unit(1, \"mm\"), gp=gpar(fill=\"black\"))\n\n## Something even less obvious\ngrid.newpage()\npushViewport(viewport(width=.5, height=.5, angle=30))\ngrid.rect()\nx <- unit(.2, \"npc\")\ny <- unit(2, \"in\")\ngrid.circle(x, y, r=unit(2, \"mm\"))\nloc <- deviceLoc(x, y)\nloc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "drawDetails",
 "category": "gridパッケージ",
 "syntax": "drawDetails(x, recording) preDrawDetails(x) postDrawDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customising grid Drawing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "drawDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "preDrawDetails",
 "category": "gridパッケージ",
 "syntax": "drawDetails(x, recording) preDrawDetails(x) postDrawDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customising grid Drawing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "preDrawDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "postDrawDetails",
 "category": "gridパッケージ",
 "syntax": "drawDetails(x, recording) preDrawDetails(x) postDrawDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customising grid Drawing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "postDrawDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "editDetails",
 "category": "gridパッケージ",
 "syntax": "editDetails(x, specs)",
 "description": "grid パッケージの関数で、公式見出しは「Customising grid Editing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "editDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "editViewport",
 "category": "gridパッケージ",
 "syntax": "editViewport(vp=current.viewport(), ...)",
 "description": "grid パッケージの関数で、公式見出しは「Modify a Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "editViewport",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "explode",
 "category": "gridパッケージ",
 "syntax": "explode(x) explodecharacter(x) explodepath(x)",
 "description": "grid パッケージの関数で、公式見出しは「Explode a path into its components.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "explode(\"vp1::vp2\")\nexplode(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "explode.character",
 "category": "gridパッケージ",
 "syntax": "explode(x) explodecharacter(x) explodepath(x)",
 "description": "grid パッケージの関数で、公式見出しは「Explode a path into its components.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "explode(\"vp1::vp2\")\nexplode(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "explode.path",
 "category": "gridパッケージ",
 "syntax": "explode(x) explodecharacter(x) explodepath(x)",
 "description": "grid パッケージの関数で、公式見出しは「Explode a path into its components.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "explode(\"vp1::vp2\")\nexplode(vpPath(\"vp1\", \"vp2\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gEdit",
 "category": "gridパッケージ",
 "syntax": "gEdit(...) gEditList(...) applyEdit(x, edit) applyEdits(x, edits)",
 "description": "grid パッケージの関数で、公式見出しは「Create and Apply Edit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.rect(gp=gpar(col=\"red\"))\n# same thing, but more verbose\ngrid.draw(applyEdit(rectGrob(), gEdit(gp=gpar(col=\"red\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gEditList",
 "category": "gridパッケージ",
 "syntax": "gEdit(...) gEditList(...) applyEdit(x, edit) applyEdits(x, edits)",
 "description": "grid パッケージの関数で、公式見出しは「Create and Apply Edit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.rect(gp=gpar(col=\"red\"))\n# same thing, but more verbose\ngrid.draw(applyEdit(rectGrob(), gEdit(gp=gpar(col=\"red\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "applyEdit",
 "category": "gridパッケージ",
 "syntax": "gEdit(...) gEditList(...) applyEdit(x, edit) applyEdits(x, edits)",
 "description": "grid パッケージの関数で、公式見出しは「Create and Apply Edit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.rect(gp=gpar(col=\"red\"))\n# same thing, but more verbose\ngrid.draw(applyEdit(rectGrob(), gEdit(gp=gpar(col=\"red\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "applyEdits",
 "category": "gridパッケージ",
 "syntax": "gEdit(...) gEditList(...) applyEdit(x, edit) applyEdits(x, edits)",
 "description": "grid パッケージの関数で、公式見出しは「Create and Apply Edit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.rect(gp=gpar(col=\"red\"))\n# same thing, but more verbose\ngrid.draw(applyEdit(rectGrob(), gEdit(gp=gpar(col=\"red\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getNames",
 "category": "gridパッケージ",
 "syntax": "getNames()",
 "description": "grid パッケージの関数で、公式見出しは「List the names of grobs on the display list」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.grill()\ngetNames()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gpar",
 "category": "gridパッケージ",
 "syntax": "gpar(...) get.gpar(names = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Handling Grid Graphical Parameters」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gp <- get.gpar()\nutils::str(gp)\n## These *do* nothing but produce a \"gpar\" object:\ngpar(col = \"red\")\ngpar(col = \"blue\", lty = \"solid\", lwd = 3, fontsize = 16)\nget.gpar(c(\"col\", \"lty\"))\ngrid.newpage()\nvp <- viewport(width = .8, height = .8, gp = gpar(col=\"blue\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "get.gpar",
 "category": "gridパッケージ",
 "syntax": "gpar(...) get.gpar(names = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Handling Grid Graphical Parameters」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gp <- get.gpar()\nutils::str(gp)\n## These *do* nothing but produce a \"gpar\" object:\ngpar(col = \"red\")\ngpar(col = \"blue\", lty = \"solid\", lwd = 3, fontsize = 16)\nget.gpar(c(\"col\", \"lty\"))\ngrid.newpage()\nvp <- viewport(width = .8, height = .8, gp = gpar(col=\"blue\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gPath",
 "category": "gridパッケージ",
 "syntax": "gPath(...)",
 "description": "grid パッケージの関数で、公式見出しは「Concatenate Grob Names」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gPath(\"g1\", \"g2\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid-defunct",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid-defunct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.grob",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.grob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.arrows",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.arrows",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "arrowsGrob",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "arrowsGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.convert",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.convert",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.convertX",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.convertX",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.convertY",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.convertY",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.convertWidth",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.convertWidth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.convertHeight",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.convertHeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.collection",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.collection",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "push.viewport",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "push.viewport",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pop.viewport",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pop.viewport",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewport.transform",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "viewport.transform",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "draw.details",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "draw.details",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertNative",
 "category": "gridパッケージ",
 "syntax": "grid.grob(list.struct, cl = NULL, draw = TRUE) grid.arrows(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) arrowsGrob(x = c(0.25, 0.75), y = 0.5, default.units = \"npc\", grob = NULL, angle = 30, length = unit(0.25, \"inches\"), ends = \"last\", type = \"open\", name = NULL, gp = gpar(), vp = NULL) grid.convertX(x, unitTo, valueOnly = FALSE) grid.convertY(x, unitT...",
 "description": "grid パッケージの関数で、公式見出しは「Defunct Functions in Package grid」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "convertNative",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.multipanel",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.multipanel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.panel",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.panel",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.strip",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.strip",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layoutRegion",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "layoutRegion",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewport.layout",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "viewport.layout",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layout.heights",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "layout.heights",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layout.widths",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "layout.widths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layout.torture",
 "category": "gridパッケージ",
 "syntax": "current.rotation() grid.multipanel(x = stats::runif(90), y = stats::runif(90), z = stats::runif(90), nplots = 9, nrow = 5, ncol = 2, newpage = TRUE, vp = NULL) grid.panel(x = stats::runif(10), y = stats::runif(10), zrange = c(0, 1), zbin = stats::runif(2), xscale = extendrange(x), yscale = extendrange(y), axis.left = TRUE, axis.left.label = TRUE, axis.right = FALSE, axis.right.label = TRUE, axis.bottom = TRUE, axis.bottom.label = TRUE, axis.top = FALSE, axis.top.label = TRUE, vp = NULL) grid....",
 "description": "grid パッケージの関数で、公式見出しは「Internal Grid Functions」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "layout.torture",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid-package",
 "category": "gridパッケージ",
 "syntax": "grid-package",
 "description": "grid パッケージのドキュメント見出し「The Grid Graphics Package」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "grid-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.add",
 "category": "gridパッケージ",
 "syntax": "grid.add(gPath, child, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) addGrob(gTree, child, gPath = NULL, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE) setChildren(x, children)",
 "description": "grid パッケージの関数で、公式見出しは「Add a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.add",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "addGrob",
 "category": "gridパッケージ",
 "syntax": "grid.add(gPath, child, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) addGrob(gTree, child, gPath = NULL, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE) setChildren(x, children)",
 "description": "grid パッケージの関数で、公式見出しは「Add a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "addGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setChildren",
 "category": "gridパッケージ",
 "syntax": "grid.add(gPath, child, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) addGrob(gTree, child, gPath = NULL, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE) setChildren(x, children)",
 "description": "grid パッケージの関数で、公式見出しは「Add a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "setChildren",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.bezier",
 "category": "gridパッケージ",
 "syntax": "grid.bezier(...) bezierGrob(x = c(0, 0.5, 1, 0.5), y = c(0.5, 1, 0.5, 0), id = NULL, id.lengths = NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Bezier Curve」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "x <- c(0.2, 0.2, 0.4, 0.4)\ny <- c(0.2, 0.4, 0.4, 0.2)\n\ngrid.newpage()\ngrid.bezier(x, y)\ngrid.bezier(c(x, x + .4), c(y + .4, y + .4),\n            id=rep(1:2, each=4))\ngrid.segments(.4, .6, .6, .6)\ngrid.bezier(x, y,\n            gp=gpar(lwd=3, fill=\"black\"),\n            arrow=arrow(type=\"closed\"),\n            vp=viewport(x=.9))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bezierGrob",
 "category": "gridパッケージ",
 "syntax": "grid.bezier(...) bezierGrob(x = c(0, 0.5, 1, 0.5), y = c(0.5, 1, 0.5, 0), id = NULL, id.lengths = NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Bezier Curve」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "x <- c(0.2, 0.2, 0.4, 0.4)\ny <- c(0.2, 0.4, 0.4, 0.2)\n\ngrid.newpage()\ngrid.bezier(x, y)\ngrid.bezier(c(x, x + .4), c(y + .4, y + .4),\n            id=rep(1:2, each=4))\ngrid.segments(.4, .6, .6, .6)\ngrid.bezier(x, y,\n            gp=gpar(lwd=3, fill=\"black\"),\n            arrow=arrow(type=\"closed\"),\n            vp=viewport(x=.9))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.cap",
 "category": "gridパッケージ",
 "syntax": "grid.cap()",
 "description": "grid パッケージの関数で、公式見出しは「Capture a raster image」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "dev.new(width=0.5, height=0.5)\ngrid.rect()\ngrid.text(\"hi\")\ncap <- grid.cap()\ndev.off()\n\nif(!is.null(cap))\n    grid.raster(cap, width=0.5, height=0.5, interpolate=FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.circle",
 "category": "gridパッケージ",
 "syntax": "grid.circle(x=0.5, y=0.5, r=0.5, default.units=\"npc\", name=NULL, gp=gpar(), draw=TRUE, vp=NULL) circleGrob(x=0.5, y=0.5, r=0.5, default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Circle」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.circle",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "circleGrob",
 "category": "gridパッケージ",
 "syntax": "grid.circle(x=0.5, y=0.5, r=0.5, default.units=\"npc\", name=NULL, gp=gpar(), draw=TRUE, vp=NULL) circleGrob(x=0.5, y=0.5, r=0.5, default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Circle」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "circleGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.clip",
 "category": "gridパッケージ",
 "syntax": "grid.clip(...) clipGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Set the Clipping Region」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# draw across entire viewport, but clipped\ngrid.clip(x = 0.3, width = 0.1)\ngrid.lines(gp=gpar(col=\"green\", lwd=5))\n# draw across entire viewport, but clipped (in different place)\ngrid.clip(x = 0.7, width = 0.1)\ngrid.lines(gp=gpar(col=\"red\", lwd=5))\n# Viewport sets new clip region\npushViewport(viewport(width=0.5, height=0.5, clip=TRUE))\ngrid.lines(gp=gpar(col=\"grey\", lwd=3))\n# Return to original viewport;  get\n# clip region from previous grid.clip()\n# (NOT from previous viewport clip region)\npopViewport()\ngrid.lines(gp=gpar(col=\"black\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "clipGrob",
 "category": "gridパッケージ",
 "syntax": "grid.clip(...) clipGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Set the Clipping Region」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# draw across entire viewport, but clipped\ngrid.clip(x = 0.3, width = 0.1)\ngrid.lines(gp=gpar(col=\"green\", lwd=5))\n# draw across entire viewport, but clipped (in different place)\ngrid.clip(x = 0.7, width = 0.1)\ngrid.lines(gp=gpar(col=\"red\", lwd=5))\n# Viewport sets new clip region\npushViewport(viewport(width=0.5, height=0.5, clip=TRUE))\ngrid.lines(gp=gpar(col=\"grey\", lwd=3))\n# Return to original viewport;  get\n# clip region from previous grid.clip()\n# (NOT from previous viewport clip region)\npopViewport()\ngrid.lines(gp=gpar(col=\"black\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertUnit",
 "category": "gridパッケージ",
 "syntax": "convertX(x, unitTo, valueOnly = FALSE) convertY(x, unitTo, valueOnly = FALSE) convertWidth(x, unitTo, valueOnly = FALSE) convertHeight(x, unitTo, valueOnly = FALSE) convertUnit(x, unitTo, axisFrom = \"x\", typeFrom = \"location\", axisTo = axisFrom, typeTo = typeFrom, valueOnly = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Between Different grid Coordinate Systems」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\nconvertX(unit(1, \"inches\"), \"inches\")\n## The physical units\nconvertX(unit(2.54, \"cm\"), \"inches\")\nconvertX(unit(25.4, \"mm\"), \"inches\")\nconvertX(unit(72.27, \"points\"), \"inches\")\nconvertX(unit(1/12*72.27, \"picas\"), \"inches\")\nconvertX(unit(72, \"bigpts\"), \"inches\")\nconvertX(unit(1157/1238*72.27, \"dida\"), \"inches\")\nconvertX(unit(1/12*1157/1238*72.27, \"cicero\"), \"inches\")\nconvertX(unit(65536*72.27, \"scaledpts\"), \"inches\")\nconvertX(unit(1/2.54, \"inches\"), \"cm\")\nconvertX(unit(1/25.4, \"inches\"), \"mm\")\nconvertX(unit(1/72.27, \"inches\"), \"points\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertX",
 "category": "gridパッケージ",
 "syntax": "convertX(x, unitTo, valueOnly = FALSE) convertY(x, unitTo, valueOnly = FALSE) convertWidth(x, unitTo, valueOnly = FALSE) convertHeight(x, unitTo, valueOnly = FALSE) convertUnit(x, unitTo, axisFrom = \"x\", typeFrom = \"location\", axisTo = axisFrom, typeTo = typeFrom, valueOnly = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Between Different grid Coordinate Systems」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\nconvertX(unit(1, \"inches\"), \"inches\")\n## The physical units\nconvertX(unit(2.54, \"cm\"), \"inches\")\nconvertX(unit(25.4, \"mm\"), \"inches\")\nconvertX(unit(72.27, \"points\"), \"inches\")\nconvertX(unit(1/12*72.27, \"picas\"), \"inches\")\nconvertX(unit(72, \"bigpts\"), \"inches\")\nconvertX(unit(1157/1238*72.27, \"dida\"), \"inches\")\nconvertX(unit(1/12*1157/1238*72.27, \"cicero\"), \"inches\")\nconvertX(unit(65536*72.27, \"scaledpts\"), \"inches\")\nconvertX(unit(1/2.54, \"inches\"), \"cm\")\nconvertX(unit(1/25.4, \"inches\"), \"mm\")\nconvertX(unit(1/72.27, \"inches\"), \"points\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertY",
 "category": "gridパッケージ",
 "syntax": "convertX(x, unitTo, valueOnly = FALSE) convertY(x, unitTo, valueOnly = FALSE) convertWidth(x, unitTo, valueOnly = FALSE) convertHeight(x, unitTo, valueOnly = FALSE) convertUnit(x, unitTo, axisFrom = \"x\", typeFrom = \"location\", axisTo = axisFrom, typeTo = typeFrom, valueOnly = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Between Different grid Coordinate Systems」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\nconvertX(unit(1, \"inches\"), \"inches\")\n## The physical units\nconvertX(unit(2.54, \"cm\"), \"inches\")\nconvertX(unit(25.4, \"mm\"), \"inches\")\nconvertX(unit(72.27, \"points\"), \"inches\")\nconvertX(unit(1/12*72.27, \"picas\"), \"inches\")\nconvertX(unit(72, \"bigpts\"), \"inches\")\nconvertX(unit(1157/1238*72.27, \"dida\"), \"inches\")\nconvertX(unit(1/12*1157/1238*72.27, \"cicero\"), \"inches\")\nconvertX(unit(65536*72.27, \"scaledpts\"), \"inches\")\nconvertX(unit(1/2.54, \"inches\"), \"cm\")\nconvertX(unit(1/25.4, \"inches\"), \"mm\")\nconvertX(unit(1/72.27, \"inches\"), \"points\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertWidth",
 "category": "gridパッケージ",
 "syntax": "convertX(x, unitTo, valueOnly = FALSE) convertY(x, unitTo, valueOnly = FALSE) convertWidth(x, unitTo, valueOnly = FALSE) convertHeight(x, unitTo, valueOnly = FALSE) convertUnit(x, unitTo, axisFrom = \"x\", typeFrom = \"location\", axisTo = axisFrom, typeTo = typeFrom, valueOnly = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Between Different grid Coordinate Systems」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\nconvertX(unit(1, \"inches\"), \"inches\")\n## The physical units\nconvertX(unit(2.54, \"cm\"), \"inches\")\nconvertX(unit(25.4, \"mm\"), \"inches\")\nconvertX(unit(72.27, \"points\"), \"inches\")\nconvertX(unit(1/12*72.27, \"picas\"), \"inches\")\nconvertX(unit(72, \"bigpts\"), \"inches\")\nconvertX(unit(1157/1238*72.27, \"dida\"), \"inches\")\nconvertX(unit(1/12*1157/1238*72.27, \"cicero\"), \"inches\")\nconvertX(unit(65536*72.27, \"scaledpts\"), \"inches\")\nconvertX(unit(1/2.54, \"inches\"), \"cm\")\nconvertX(unit(1/25.4, \"inches\"), \"mm\")\nconvertX(unit(1/72.27, \"inches\"), \"points\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertHeight",
 "category": "gridパッケージ",
 "syntax": "convertX(x, unitTo, valueOnly = FALSE) convertY(x, unitTo, valueOnly = FALSE) convertWidth(x, unitTo, valueOnly = FALSE) convertHeight(x, unitTo, valueOnly = FALSE) convertUnit(x, unitTo, axisFrom = \"x\", typeFrom = \"location\", axisTo = axisFrom, typeTo = typeFrom, valueOnly = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Convert Between Different grid Coordinate Systems」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A tautology\nconvertX(unit(1, \"inches\"), \"inches\")\n## The physical units\nconvertX(unit(2.54, \"cm\"), \"inches\")\nconvertX(unit(25.4, \"mm\"), \"inches\")\nconvertX(unit(72.27, \"points\"), \"inches\")\nconvertX(unit(1/12*72.27, \"picas\"), \"inches\")\nconvertX(unit(72, \"bigpts\"), \"inches\")\nconvertX(unit(1157/1238*72.27, \"dida\"), \"inches\")\nconvertX(unit(1/12*1157/1238*72.27, \"cicero\"), \"inches\")\nconvertX(unit(65536*72.27, \"scaledpts\"), \"inches\")\nconvertX(unit(1/2.54, \"inches\"), \"cm\")\nconvertX(unit(1/25.4, \"inches\"), \"mm\")\nconvertX(unit(1/72.27, \"inches\"), \"points\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.copy",
 "category": "gridパッケージ",
 "syntax": "grid.copy(grob)",
 "description": "grid パッケージの関数で、公式見出しは「Make a Copy of a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.copy",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.curve",
 "category": "gridパッケージ",
 "syntax": "grid.curve(...) curveGrob(x1, y1, x2, y2, default.units = \"npc\", curvature = 1, angle = 90, ncp = 1, shape = 0.5, square = TRUE, squareShape = 1, inflect = FALSE, arrow = NULL, open = TRUE, debug = FALSE, name = NULL, gp = gpar(), vp = NULL) arcCurvature(theta)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Curve Between Locations」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "curveTest <- function(i, j, ...) {\n  pushViewport(viewport(layout.pos.col=j, layout.pos.row=i))\n  do.call(\"grid.curve\", c(list(x1=.25, y1=.25, x2=.75, y2=.75), list(...)))\n  grid.text(sub(\"list\\\\((.*)\\\\)\", \"\\\\1\",\n                deparse(substitute(list(...)))),\n            y=unit(1, \"npc\"))\n  popViewport()\n}\n# grid.newpage()\npushViewport(plotViewport(c(0, 0, 1, 0),\n                          layout=grid.layout(2, 1, heights=c(2, 1))))\npushViewport(viewport(layout.pos.row=1,\n                      layout=grid.layout(3, 3, respect=TRUE)))\ncurveTest(1, 1)\ncurveTest(1, 2, inflect=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "curveGrob",
 "category": "gridパッケージ",
 "syntax": "grid.curve(...) curveGrob(x1, y1, x2, y2, default.units = \"npc\", curvature = 1, angle = 90, ncp = 1, shape = 0.5, square = TRUE, squareShape = 1, inflect = FALSE, arrow = NULL, open = TRUE, debug = FALSE, name = NULL, gp = gpar(), vp = NULL) arcCurvature(theta)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Curve Between Locations」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "curveTest <- function(i, j, ...) {\n  pushViewport(viewport(layout.pos.col=j, layout.pos.row=i))\n  do.call(\"grid.curve\", c(list(x1=.25, y1=.25, x2=.75, y2=.75), list(...)))\n  grid.text(sub(\"list\\\\((.*)\\\\)\", \"\\\\1\",\n                deparse(substitute(list(...)))),\n            y=unit(1, \"npc\"))\n  popViewport()\n}\n# grid.newpage()\npushViewport(plotViewport(c(0, 0, 1, 0),\n                          layout=grid.layout(2, 1, heights=c(2, 1))))\npushViewport(viewport(layout.pos.row=1,\n                      layout=grid.layout(3, 3, respect=TRUE)))\ncurveTest(1, 1)\ncurveTest(1, 2, inflect=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "arcCurvature",
 "category": "gridパッケージ",
 "syntax": "grid.curve(...) curveGrob(x1, y1, x2, y2, default.units = \"npc\", curvature = 1, angle = 90, ncp = 1, shape = 0.5, square = TRUE, squareShape = 1, inflect = FALSE, arrow = NULL, open = TRUE, debug = FALSE, name = NULL, gp = gpar(), vp = NULL) arcCurvature(theta)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Curve Between Locations」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "curveTest <- function(i, j, ...) {\n  pushViewport(viewport(layout.pos.col=j, layout.pos.row=i))\n  do.call(\"grid.curve\", c(list(x1=.25, y1=.25, x2=.75, y2=.75), list(...)))\n  grid.text(sub(\"list\\\\((.*)\\\\)\", \"\\\\1\",\n                deparse(substitute(list(...)))),\n            y=unit(1, \"npc\"))\n  popViewport()\n}\n# grid.newpage()\npushViewport(plotViewport(c(0, 0, 1, 0),\n                          layout=grid.layout(2, 1, heights=c(2, 1))))\npushViewport(viewport(layout.pos.row=1,\n                      layout=grid.layout(3, 3, respect=TRUE)))\ncurveTest(1, 1)\ncurveTest(1, 2, inflect=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.delay",
 "category": "gridパッケージ",
 "syntax": "delayGrob(expr, list, name=NULL, gp=NULL, vp=NULL) grid.delay(expr, list, name=NULL, gp=NULL, vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Encapsulate calculations and generating a grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.delay({\n              w <- convertWidth(unit(1, \"inches\"), \"npc\")\n              rectGrob(width=w)\n            },\n            list())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "delayGrob",
 "category": "gridパッケージ",
 "syntax": "delayGrob(expr, list, name=NULL, gp=NULL, vp=NULL) grid.delay(expr, list, name=NULL, gp=NULL, vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Encapsulate calculations and generating a grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.delay({\n              w <- convertWidth(unit(1, \"inches\"), \"npc\")\n              rectGrob(width=w)\n            },\n            list())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.display.list",
 "category": "gridパッケージ",
 "syntax": "grid.display.list(on=TRUE) engine.display.list(on=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Control the Grid Display List」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.display.list",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "engine.display.list",
 "category": "gridパッケージ",
 "syntax": "grid.display.list(on=TRUE) engine.display.list(on=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Control the Grid Display List」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "engine.display.list",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.DLapply",
 "category": "gridパッケージ",
 "syntax": "grid.DLapply(FUN, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Modify the Grid Display List」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.rect(width=.4, height=.4, x=.25, y=.75, gp=gpar(fill=\"black\"), name=\"r1\")\ngrid.rect(width=.4, height=.4, x=.5, y=.5, gp=gpar(fill=\"grey\"), name=\"r2\")\ngrid.rect(width=.4, height=.4, x=.75, y=.25, gp=gpar(fill=\"white\"), name=\"r3\")\ngrid.DLapply(function(x) { if (is.grob(x)) x$gp <- gpar(); x })\ngrid.refresh()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.draw",
 "category": "gridパッケージ",
 "syntax": "grid.draw(x, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\n## Create a graphical object, but don't draw it\nl <- linesGrob()\n## Draw it\ngrid.draw(l)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.edit",
 "category": "gridパッケージ",
 "syntax": "grid.edit(gPath, ..., strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gedit(..., grep = TRUE, global = TRUE) editGrob(grob, gPath = NULL, ..., strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Edit the Description of a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.xaxis(name = \"xa\", vp = viewport(width=.5, height=.5))\ngrid.edit(\"xa\", gp = gpar(col=\"red\"))\n# won't work because no ticks (at is NULL)\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))\ngrid.edit(\"xa\", at = 1:4/5)\n# Now it should work\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.gedit",
 "category": "gridパッケージ",
 "syntax": "grid.edit(gPath, ..., strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gedit(..., grep = TRUE, global = TRUE) editGrob(grob, gPath = NULL, ..., strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Edit the Description of a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.xaxis(name = \"xa\", vp = viewport(width=.5, height=.5))\ngrid.edit(\"xa\", gp = gpar(col=\"red\"))\n# won't work because no ticks (at is NULL)\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))\ngrid.edit(\"xa\", at = 1:4/5)\n# Now it should work\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "editGrob",
 "category": "gridパッケージ",
 "syntax": "grid.edit(gPath, ..., strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gedit(..., grep = TRUE, global = TRUE) editGrob(grob, gPath = NULL, ..., strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Edit the Description of a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.xaxis(name = \"xa\", vp = viewport(width=.5, height=.5))\ngrid.edit(\"xa\", gp = gpar(col=\"red\"))\n# won't work because no ticks (at is NULL)\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))\ngrid.edit(\"xa\", at = 1:4/5)\n# Now it should work\ntry(grid.edit(gPath(\"xa\", \"ticks\"), gp = gpar(col=\"green\")))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.force",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.force.default",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.force.gPath",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.force.grob",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "forceGrob",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.revert",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.revert.gPath",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.revert.grob",
 "category": "gridパッケージ",
 "syntax": "grid.force(x, ...) grid.forcedefault(x, redraw = FALSE, ...) grid.forcegPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.forcegrob(x, draw = FALSE, ...) forceGrob(x) grid.revert(x, ...) grid.revertgPath(x, strict = FALSE, grep = FALSE, global = FALSE, redraw = FALSE, ...) grid.revertgrob(x, draw = FALSE, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Force a grob into its components」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\npushViewport(viewport(width=.5, height=.5))\n# Draw xaxis\ngrid.xaxis(name=\"xax\")\ngrid.ls()\n# Force xaxis\ngrid.force()\ngrid.ls()\n# Revert xaxis\ngrid.revert()\ngrid.ls()\n# Draw and force yaxis\ngrid.force(yaxisGrob(), draw=TRUE)\ngrid.ls()\n# Revert yaxis\ngrid.revert()\ngrid.ls()\n# Force JUST xaxis\ngrid.force(\"xax\")\ngrid.ls()\n# Force ALL\ngrid.force()\ngrid.ls()\n# Revert JUST xaxis\ngrid.revert(\"xax\")\ngrid.ls()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.frame",
 "category": "gridパッケージ",
 "syntax": "grid.frame(layout=NULL, name=NULL, gp=gpar(), vp=NULL, draw=TRUE) frameGrob(layout=NULL, name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Frame for Packing Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.frame(name=\"gf\", draw=TRUE)\ngrid.pack(\"gf\", rectGrob(gp=gpar(fill=\"grey\")), width=unit(1, \"null\"))\ngrid.pack(\"gf\", textGrob(\"hi there\"), side=\"right\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frameGrob",
 "category": "gridパッケージ",
 "syntax": "grid.frame(layout=NULL, name=NULL, gp=gpar(), vp=NULL, draw=TRUE) frameGrob(layout=NULL, name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Frame for Packing Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.frame(name=\"gf\", draw=TRUE)\ngrid.pack(\"gf\", rectGrob(gp=gpar(fill=\"grey\")), width=unit(1, \"null\"))\ngrid.pack(\"gf\", textGrob(\"hi there\"), side=\"right\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.function",
 "category": "gridパッケージ",
 "syntax": "grid.function(...) functionGrob(f, n = 101, range = \"x\", units = \"native\", name = NULL, gp=gpar(), vp = NULL) grid.abline(intercept, slope, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a curve representing a function」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "    # abline\n    # NOTE: in ROOT viewport on screen, (0, 0) at top-left\n    #       and \"native\" is pixels!\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # a more \"normal\" viewport with default normalized \"native\" coords\n    grid.newpage()\n    pushViewport(viewport())\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # slightly simpler\n    grid.newpage()\n    pushViewport(viewport())\n    grid.abline()\n    # sine curve\n    grid.newpage()\n    pushViewport(viewport(xscale=c(0, 2*pi), yscale=c(-1, 1)))\n    grid.function(function(x) list(x=x, y=sin(x)))\n    # constrained sine curve",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "functionGrob",
 "category": "gridパッケージ",
 "syntax": "grid.function(...) functionGrob(f, n = 101, range = \"x\", units = \"native\", name = NULL, gp=gpar(), vp = NULL) grid.abline(intercept, slope, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a curve representing a function」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "    # abline\n    # NOTE: in ROOT viewport on screen, (0, 0) at top-left\n    #       and \"native\" is pixels!\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # a more \"normal\" viewport with default normalized \"native\" coords\n    grid.newpage()\n    pushViewport(viewport())\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # slightly simpler\n    grid.newpage()\n    pushViewport(viewport())\n    grid.abline()\n    # sine curve\n    grid.newpage()\n    pushViewport(viewport(xscale=c(0, 2*pi), yscale=c(-1, 1)))\n    grid.function(function(x) list(x=x, y=sin(x)))\n    # constrained sine curve",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.abline",
 "category": "gridパッケージ",
 "syntax": "grid.function(...) functionGrob(f, n = 101, range = \"x\", units = \"native\", name = NULL, gp=gpar(), vp = NULL) grid.abline(intercept, slope, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a curve representing a function」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "    # abline\n    # NOTE: in ROOT viewport on screen, (0, 0) at top-left\n    #       and \"native\" is pixels!\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # a more \"normal\" viewport with default normalized \"native\" coords\n    grid.newpage()\n    pushViewport(viewport())\n    grid.function(function(x) list(x=x, y=0 + 1*x))\n    # slightly simpler\n    grid.newpage()\n    pushViewport(viewport())\n    grid.abline()\n    # sine curve\n    grid.newpage()\n    pushViewport(viewport(xscale=c(0, 2*pi), yscale=c(-1, 1)))\n    grid.function(function(x) list(x=x, y=sin(x)))\n    # constrained sine curve",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.get",
 "category": "gridパッケージ",
 "syntax": "grid.get(gPath, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE) grid.gget(..., grep = TRUE, global = TRUE) getGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Get a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.xaxis(name=\"xa\")\ngrid.get(\"xa\")\ngrid.get(gPath(\"xa\", \"ticks\"))\n\ngrid.draw(gTree(name=\"gt\", children=gList(xaxisGrob(name=\"axis\"))))\ngrid.get(gPath(\"gt\", \"axis\", \"ticks\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.gget",
 "category": "gridパッケージ",
 "syntax": "grid.get(gPath, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE) grid.gget(..., grep = TRUE, global = TRUE) getGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Get a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.xaxis(name=\"xa\")\ngrid.get(\"xa\")\ngrid.get(gPath(\"xa\", \"ticks\"))\n\ngrid.draw(gTree(name=\"gt\", children=gList(xaxisGrob(name=\"axis\"))))\ngrid.get(gPath(\"gt\", \"axis\", \"ticks\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGrob",
 "category": "gridパッケージ",
 "syntax": "grid.get(gPath, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE) grid.gget(..., grep = TRUE, global = TRUE) getGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Get a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.xaxis(name=\"xa\")\ngrid.get(\"xa\")\ngrid.get(gPath(\"xa\", \"ticks\"))\n\ngrid.draw(gTree(name=\"gt\", children=gList(xaxisGrob(name=\"axis\"))))\ngrid.get(gPath(\"gt\", \"axis\", \"ticks\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.glyph",
 "category": "gridパッケージ",
 "syntax": "grid.glyph(...) glyphGrob(glyphInfo, x=.5, y=.5, default.units=\"npc\", hjust=\"centre\", vjust=\"centre\", gp=gpar(), vp=NULL, name=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Typeset Glyphs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.glyph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphGrob",
 "category": "gridパッケージ",
 "syntax": "grid.glyph(...) glyphGrob(glyphInfo, x=.5, y=.5, default.units=\"npc\", hjust=\"centre\", vjust=\"centre\", gp=gpar(), vp=NULL, name=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Typeset Glyphs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "glyphGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.grab",
 "category": "gridパッケージ",
 "syntax": "grid.grab(warn = 2, wrap = wrap.grobs, wrap.grobs = FALSE, ...) grid.grabExpr(expr, warn = 2, wrap = wrap.grobs, wrap.grobs = FALSE, width = 7, height = 7, device = offscreen, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Grab the current grid output」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pushViewport(viewport(width=.5, height=.5))\ngrid.rect()\ngrid.points(stats::runif(10), stats::runif(10))\npopViewport()\ngrab <- grid.grab()\ngrid.newpage()\ngrid.draw(grab)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.grabExpr",
 "category": "gridパッケージ",
 "syntax": "grid.grab(warn = 2, wrap = wrap.grobs, wrap.grobs = FALSE, ...) grid.grabExpr(expr, warn = 2, wrap = wrap.grobs, wrap.grobs = FALSE, width = 7, height = 7, device = offscreen, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Grab the current grid output」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pushViewport(viewport(width=.5, height=.5))\ngrid.rect()\ngrid.points(stats::runif(10), stats::runif(10))\npopViewport()\ngrab <- grid.grab()\ngrid.newpage()\ngrid.draw(grab)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.grep",
 "category": "gridパッケージ",
 "syntax": "grid.grep(path, x = NULL, grobs = TRUE, viewports = FALSE, strict = FALSE, grep = FALSE, global = FALSE, no.match = character(), vpPath = viewports)",
 "description": "grid パッケージの関数で、公式見出しは「Search for Grobs and/or Viewports」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# A gTree, called \"grandparent\", with child gTree,\n# called \"parent\", with childrenvp vpStack (vp2 within vp1)\n# and child grob, called \"child\", with vp vpPath (down to vp2)\nsampleGTree <- gTree(name=\"grandparent\",\n                     children=gList(gTree(name=\"parent\",\n                          children=gList(grob(name=\"child\", vp=\"vp1::vp2\")),\n                          childrenvp=vpStack(viewport(name=\"vp1\"),\n                                             viewport(name=\"vp2\")))))\n# Searching for grobs\ngrid.grep(\"parent\", sampleGTree)\ngrid.grep(\"parent\", sampleGTree, strict=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.grill",
 "category": "gridパッケージ",
 "syntax": "grid.grill(h = unit(seq(0.25, 0.75, 0.25), \"npc\"), v = unit(seq(0.25, 0.75, 0.25), \"npc\"), default.units = \"npc\", gp=gpar(col = \"grey\"), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Grill」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.grill",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grob",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gTree",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gTree",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobTree",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobTree",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "childNames",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "childNames",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gList",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.grob",
 "category": "gridパッケージ",
 "syntax": "## Grob Creation: grob (..., name = NULL, gp = NULL, vp = NULL, cl = NULL) gTree(..., name = NULL, gp = NULL, vp = NULL, children = NULL, childrenvp = NULL, cl = NULL) grobTree(..., name = NULL, gp = NULL, vp = NULL, childrenvp = NULL, cl = NULL) gList(...) ## Grob Properties: childNames(gTree) is.grob(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create Grid Graphical Objects, aka \"Grob\"s」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "is.grob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.group",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupGrob",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.define",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defineGrob",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.use",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "useGrob",
 "category": "gridパッケージ",
 "syntax": "groupGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.group(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) defineGrob(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) grid.define(src, op = \"over\", dst = NULL, coords = TRUE, name = NULL, gp=gpar(), vp=NULL) useGrob(group, transform=viewportTransform, name=NULL, gp=gpar(), vp=NULL) grid.use(group, transform=viewportTransform, name=NULL, gp=gpar(),...",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Group」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups (or masks or patterns),\n##       there will only be two overlapping opaque circles \ngrid.newpage()\npat <- pattern(rasterGrob(matrix(c(.5, 1, 1, .5), nrow=2),\n                          width=unit(1, \"cm\"),\n                          height=unit(1, \"cm\"),\n                          interpolate=FALSE),\n               width=unit(1, \"cm\"), height=unit(1, \"cm\"),\n               extend=\"repeat\")\ngrid.rect(gp=gpar(col=NA, fill=pat))\nmasks <- dev.capabilities()$masks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.layout",
 "category": "gridパッケージ",
 "syntax": "grid.layout(nrow = 1, ncol = 1, widths = unit(rep_len(1, ncol), \"null\"), heights = unit(rep_len(1, nrow), \"null\"), default.units = \"null\", respect = FALSE, just=\"centre\")",
 "description": "grid パッケージの関数で、公式見出しは「Create a Grid Layout」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## A variety of layouts (some a bit mid-bending ...)\nlayout.torture()\n## Demonstration of layout justification\ngrid.newpage()\ntestlay <- function(just=\"centre\") {\n  pushViewport(viewport(layout=grid.layout(1, 1, widths=unit(1, \"inches\"),\n                          heights=unit(0.25, \"npc\"),\n                          just=just)))\n  pushViewport(viewport(layout.pos.col=1, layout.pos.row=1))\n  grid.rect()\n  grid.text(paste(just, collapse=\"-\"))\n  popViewport(2)\n}\ntestlay()\ntestlay(c(\"left\", \"top\"))\ntestlay(c(\"right\", \"top\"))\ntestlay(c(\"right\", \"bottom\"))\ntestlay(c(\"left\", \"bottom\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.lines",
 "category": "gridパッケージ",
 "syntax": "grid.lines(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), draw = TRUE, vp = NULL) linesGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL) grid.polyline(...) polylineGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), id=NULL, id.lengths=NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Lines in a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.lines()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polyline(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(col=1:5, lwd=3))\n# Using id.lengths\ngrid.newpage()\ngrid.polyline(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(col=1:5, lwd=3))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "linesGrob",
 "category": "gridパッケージ",
 "syntax": "grid.lines(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), draw = TRUE, vp = NULL) linesGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL) grid.polyline(...) polylineGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), id=NULL, id.lengths=NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Lines in a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.lines()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polyline(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(col=1:5, lwd=3))\n# Using id.lengths\ngrid.newpage()\ngrid.polyline(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(col=1:5, lwd=3))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.polyline",
 "category": "gridパッケージ",
 "syntax": "grid.lines(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), draw = TRUE, vp = NULL) linesGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL) grid.polyline(...) polylineGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), id=NULL, id.lengths=NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Lines in a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.lines()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polyline(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(col=1:5, lwd=3))\n# Using id.lengths\ngrid.newpage()\ngrid.polyline(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(col=1:5, lwd=3))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "polylineGrob",
 "category": "gridパッケージ",
 "syntax": "grid.lines(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), draw = TRUE, vp = NULL) linesGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL) grid.polyline(...) polylineGrob(x = unit(c(0, 1), \"npc\"), y = unit(c(0, 1), \"npc\"), id=NULL, id.lengths=NULL, default.units = \"npc\", arrow = NULL, name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Lines in a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.lines()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polyline(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(col=1:5, lwd=3))\n# Using id.lengths\ngrid.newpage()\ngrid.polyline(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(col=1:5, lwd=3))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.locator",
 "category": "gridパッケージ",
 "syntax": "grid.locator(unit = \"native\")",
 "description": "grid パッケージの関数で、公式見出しは「Capture a Mouse Click」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.locator",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.ls",
 "category": "gridパッケージ",
 "syntax": "grid.ls(x=NULL, grobs=TRUE, viewports=FALSE, fullNames=FALSE, recursive=TRUE, print=TRUE, flatten=TRUE, ...) nestedListing(x, gindent=\" \", vpindent=gindent) pathListing(x, gvpSep=\" | \", gAlign=TRUE) grobPathListing(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「List the names of grobs or viewports」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# A gTree, called \"parent\", with childrenvp vpTree (vp2 within vp1)\n# and child grob, called \"child\", with vp vpPath (down to vp2)\nsampleGTree <- gTree(name=\"parent\",\n                     children=gList(grob(name=\"child\", vp=\"vp1::vp2\")),\n                     childrenvp=vpTree(parent=viewport(name=\"vp1\"),\n                                       children=vpList(viewport(name=\"vp2\"))))\ngrid.ls(sampleGTree)\n# Show viewports too\ngrid.ls(sampleGTree, viewports=TRUE)\n# Only show viewports\ngrid.ls(sampleGTree, viewports=TRUE, grobs=FALSE)\n# Alternate displays\n# nested listing, custom indent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nestedListing",
 "category": "gridパッケージ",
 "syntax": "grid.ls(x=NULL, grobs=TRUE, viewports=FALSE, fullNames=FALSE, recursive=TRUE, print=TRUE, flatten=TRUE, ...) nestedListing(x, gindent=\" \", vpindent=gindent) pathListing(x, gvpSep=\" | \", gAlign=TRUE) grobPathListing(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「List the names of grobs or viewports」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# A gTree, called \"parent\", with childrenvp vpTree (vp2 within vp1)\n# and child grob, called \"child\", with vp vpPath (down to vp2)\nsampleGTree <- gTree(name=\"parent\",\n                     children=gList(grob(name=\"child\", vp=\"vp1::vp2\")),\n                     childrenvp=vpTree(parent=viewport(name=\"vp1\"),\n                                       children=vpList(viewport(name=\"vp2\"))))\ngrid.ls(sampleGTree)\n# Show viewports too\ngrid.ls(sampleGTree, viewports=TRUE)\n# Only show viewports\ngrid.ls(sampleGTree, viewports=TRUE, grobs=FALSE)\n# Alternate displays\n# nested listing, custom indent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pathListing",
 "category": "gridパッケージ",
 "syntax": "grid.ls(x=NULL, grobs=TRUE, viewports=FALSE, fullNames=FALSE, recursive=TRUE, print=TRUE, flatten=TRUE, ...) nestedListing(x, gindent=\" \", vpindent=gindent) pathListing(x, gvpSep=\" | \", gAlign=TRUE) grobPathListing(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「List the names of grobs or viewports」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# A gTree, called \"parent\", with childrenvp vpTree (vp2 within vp1)\n# and child grob, called \"child\", with vp vpPath (down to vp2)\nsampleGTree <- gTree(name=\"parent\",\n                     children=gList(grob(name=\"child\", vp=\"vp1::vp2\")),\n                     childrenvp=vpTree(parent=viewport(name=\"vp1\"),\n                                       children=vpList(viewport(name=\"vp2\"))))\ngrid.ls(sampleGTree)\n# Show viewports too\ngrid.ls(sampleGTree, viewports=TRUE)\n# Only show viewports\ngrid.ls(sampleGTree, viewports=TRUE, grobs=FALSE)\n# Alternate displays\n# nested listing, custom indent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobPathListing",
 "category": "gridパッケージ",
 "syntax": "grid.ls(x=NULL, grobs=TRUE, viewports=FALSE, fullNames=FALSE, recursive=TRUE, print=TRUE, flatten=TRUE, ...) nestedListing(x, gindent=\" \", vpindent=gindent) pathListing(x, gvpSep=\" | \", gAlign=TRUE) grobPathListing(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「List the names of grobs or viewports」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# A gTree, called \"parent\", with childrenvp vpTree (vp2 within vp1)\n# and child grob, called \"child\", with vp vpPath (down to vp2)\nsampleGTree <- gTree(name=\"parent\",\n                     children=gList(grob(name=\"child\", vp=\"vp1::vp2\")),\n                     childrenvp=vpTree(parent=viewport(name=\"vp1\"),\n                                       children=vpList(viewport(name=\"vp2\"))))\ngrid.ls(sampleGTree)\n# Show viewports too\ngrid.ls(sampleGTree, viewports=TRUE)\n# Only show viewports\ngrid.ls(sampleGTree, viewports=TRUE, grobs=FALSE)\n# Alternate displays\n# nested listing, custom indent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.move.to",
 "category": "gridパッケージ",
 "syntax": "grid.move.to(x = 0, y = 0, default.units = \"npc\", name = NULL, draw = TRUE, vp = NULL) moveToGrob(x = 0, y = 0, default.units = \"npc\", name = NULL, vp = NULL) grid.line.to(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) lineToGrob(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Move or Draw to a Specified Position」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.move.to(0.5, 0.5)\ngrid.line.to(1, 1)\ngrid.line.to(0.5, 0)\npushViewport(viewport(x=0, y=0, width=0.25, height=0.25, just=c(\"left\", \"bottom\")))\ngrid.rect()\ngrid.grill()\ngrid.line.to(0.5, 0.5)\npopViewport()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.line.to",
 "category": "gridパッケージ",
 "syntax": "grid.move.to(x = 0, y = 0, default.units = \"npc\", name = NULL, draw = TRUE, vp = NULL) moveToGrob(x = 0, y = 0, default.units = \"npc\", name = NULL, vp = NULL) grid.line.to(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) lineToGrob(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Move or Draw to a Specified Position」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.move.to(0.5, 0.5)\ngrid.line.to(1, 1)\ngrid.line.to(0.5, 0)\npushViewport(viewport(x=0, y=0, width=0.25, height=0.25, just=c(\"left\", \"bottom\")))\ngrid.rect()\ngrid.grill()\ngrid.line.to(0.5, 0.5)\npopViewport()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "moveToGrob",
 "category": "gridパッケージ",
 "syntax": "grid.move.to(x = 0, y = 0, default.units = \"npc\", name = NULL, draw = TRUE, vp = NULL) moveToGrob(x = 0, y = 0, default.units = \"npc\", name = NULL, vp = NULL) grid.line.to(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) lineToGrob(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Move or Draw to a Specified Position」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.move.to(0.5, 0.5)\ngrid.line.to(1, 1)\ngrid.line.to(0.5, 0)\npushViewport(viewport(x=0, y=0, width=0.25, height=0.25, just=c(\"left\", \"bottom\")))\ngrid.rect()\ngrid.grill()\ngrid.line.to(0.5, 0.5)\npopViewport()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lineToGrob",
 "category": "gridパッケージ",
 "syntax": "grid.move.to(x = 0, y = 0, default.units = \"npc\", name = NULL, draw = TRUE, vp = NULL) moveToGrob(x = 0, y = 0, default.units = \"npc\", name = NULL, vp = NULL) grid.line.to(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) lineToGrob(x = 1, y = 1, default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Move or Draw to a Specified Position」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.move.to(0.5, 0.5)\ngrid.line.to(1, 1)\ngrid.line.to(0.5, 0)\npushViewport(viewport(x=0, y=0, width=0.25, height=0.25, just=c(\"left\", \"bottom\")))\ngrid.rect()\ngrid.grill()\ngrid.line.to(0.5, 0.5)\npopViewport()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.newpage",
 "category": "gridパッケージ",
 "syntax": "grid.newpage(recording = TRUE, clearGroups = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Move to a New Page on a Grid Device」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.null",
 "category": "gridパッケージ",
 "syntax": "nullGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), default.units = \"npc\", name = NULL, vp = NULL) grid.null(...)",
 "description": "grid パッケージの関数で、公式見出しは「Null Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.null(name=\"ref\")\ngrid.rect(height=grobHeight(\"ref\"))\ngrid.segments(0, 0, grobX(\"ref\", 0), grobY(\"ref\", 0))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nullGrob",
 "category": "gridパッケージ",
 "syntax": "nullGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), default.units = \"npc\", name = NULL, vp = NULL) grid.null(...)",
 "description": "grid パッケージの関数で、公式見出しは「Null Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\ngrid.null(name=\"ref\")\ngrid.rect(height=grobHeight(\"ref\"))\ngrid.segments(0, 0, grobX(\"ref\", 0), grobY(\"ref\", 0))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.pack",
 "category": "gridパッケージ",
 "syntax": "grid.pack(gPath, grob, redraw = TRUE, side = NULL, row = NULL, row.before = NULL, row.after = NULL, col = NULL, col.before = NULL, col.after = NULL, width = NULL, height = NULL, force.width = FALSE, force.height = FALSE, border = NULL, dynamic = FALSE) packGrob(frame, grob, side = NULL, row = NULL, row.before = NULL, row.after = NULL, col = NULL, col.before = NULL, col.after = NULL, width = NULL, height = NULL, force.width = FALSE, force.height = FALSE, border = NULL, dynamic = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Pack an Object within a Frame」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.pack",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packGrob",
 "category": "gridパッケージ",
 "syntax": "grid.pack(gPath, grob, redraw = TRUE, side = NULL, row = NULL, row.before = NULL, row.after = NULL, col = NULL, col.before = NULL, col.after = NULL, width = NULL, height = NULL, force.width = FALSE, force.height = FALSE, border = NULL, dynamic = FALSE) packGrob(frame, grob, side = NULL, row = NULL, row.before = NULL, row.after = NULL, col = NULL, col.before = NULL, col.after = NULL, width = NULL, height = NULL, force.width = FALSE, force.height = FALSE, border = NULL, dynamic = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Pack an Object within a Frame」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "packGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.path",
 "category": "gridパッケージ",
 "syntax": "pathGrob(x, y, id=NULL, id.lengths=NULL, pathId=NULL, pathId.lengths=NULL, rule=\"winding\", default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL) grid.path(...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pathSample <- function(x, y, rule, gp = gpar()) {\n    if (is.na(rule))\n        grid.path(x, y, id = rep(1:2, each = 4), gp = gp)\n    else\n        grid.path(x, y, id = rep(1:2, each = 4), rule = rule, gp = gp)\n    if (!is.na(rule))\n        grid.text(paste(\"Rule:\", rule), y = 0, just = \"bottom\")\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pathGrob",
 "category": "gridパッケージ",
 "syntax": "pathGrob(x, y, id=NULL, id.lengths=NULL, pathId=NULL, pathId.lengths=NULL, rule=\"winding\", default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL) grid.path(...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pathSample <- function(x, y, rule, gp = gpar()) {\n    if (is.na(rule))\n        grid.path(x, y, id = rep(1:2, each = 4), gp = gp)\n    else\n        grid.path(x, y, id = rep(1:2, each = 4), rule = rule, gp = gp)\n    if (!is.na(rule))\n        grid.text(paste(\"Rule:\", rule), y = 0, just = \"bottom\")\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.place",
 "category": "gridパッケージ",
 "syntax": "grid.place(gPath, grob, row = 1, col = 1, redraw = TRUE) placeGrob(frame, grob, row = NULL, col = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Place an Object within a Frame」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.place",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "placeGrob",
 "category": "gridパッケージ",
 "syntax": "grid.place(gPath, grob, row = 1, col = 1, redraw = TRUE) placeGrob(frame, grob, row = NULL, col = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Place an Object within a Frame」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "placeGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.plot.and.legend",
 "category": "gridパッケージ",
 "syntax": "grid.plot.and.legend()",
 "description": "grid パッケージの関数で、公式見出しは「A Simple Plot and Legend Demo」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.plot.and.legend()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.points",
 "category": "gridパッケージ",
 "syntax": "grid.points(x = stats::runif(10), y = stats::runif(10), pch = 1, size = unit(1, \"char\"), default.units = \"native\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) pointsGrob(x = stats::runif(10), y = stats::runif(10), pch = 1, size = unit(1, \"char\"), default.units = \"native\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Data Symbols」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.points",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pointsGrob",
 "category": "gridパッケージ",
 "syntax": "grid.points(x = stats::runif(10), y = stats::runif(10), pch = 1, size = unit(1, \"char\"), default.units = \"native\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) pointsGrob(x = stats::runif(10), y = stats::runif(10), pch = 1, size = unit(1, \"char\"), default.units = \"native\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Data Symbols」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pointsGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.polygon",
 "category": "gridパッケージ",
 "syntax": "grid.polygon(x=c(0, 0.5, 1, 0.5), y=c(0.5, 1, 0.5, 0), id=NULL, id.lengths=NULL, default.units=\"npc\", name=NULL, gp=gpar(), draw=TRUE, vp=NULL) polygonGrob(x=c(0, 0.5, 1, 0.5), y=c(0.5, 1, 0.5, 0), id=NULL, id.lengths=NULL, default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Polygon」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.polygon()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polygon(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(fill=1:5))\n# Using id.lengths\ngrid.newpage()\ngrid.polygon(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(fill=1:5))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "polygonGrob",
 "category": "gridパッケージ",
 "syntax": "grid.polygon(x=c(0, 0.5, 1, 0.5), y=c(0.5, 1, 0.5, 0), id=NULL, id.lengths=NULL, default.units=\"npc\", name=NULL, gp=gpar(), draw=TRUE, vp=NULL) polygonGrob(x=c(0, 0.5, 1, 0.5), y=c(0.5, 1, 0.5, 0), id=NULL, id.lengths=NULL, default.units=\"npc\", name=NULL, gp=gpar(), vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Polygon」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.polygon()\n# Using id (NOTE: locations are not in consecutive blocks)\ngrid.newpage()\ngrid.polygon(x=c((0:4)/10, rep(.5, 5), (10:6)/10, rep(.5, 5)),\n             y=c(rep(.5, 5), (10:6/10), rep(.5, 5), (0:4)/10),\n             id=rep(1:5, 4),\n             gp=gpar(fill=1:5))\n# Using id.lengths\ngrid.newpage()\ngrid.polygon(x=outer(c(0, .5, 1, .5), 5:1/5),\n             y=outer(c(.5, 1, .5, 0), 5:1/5),\n             id.lengths=rep(4, 5),\n             gp=gpar(fill=1:5))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.pretty",
 "category": "gridパッケージ",
 "syntax": "grid.pretty(range, n = 5)",
 "description": "grid パッケージの関数で、公式見出しは「Generate a Sensible (\"Pretty\") Set of Breakpoints」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.pretty",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.raster",
 "category": "gridパッケージ",
 "syntax": "grid.raster(image, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = NULL, height = NULL, just = \"centre\", hjust = NULL, vjust = NULL, interpolate = TRUE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL) rasterGrob(image, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = NULL, height = NULL, just = \"centre\", hjust = NULL, vjust = NULL, interpolate = TRUE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Render a raster object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "redGradient <- matrix(hcl(0, 80, seq(50, 80, 10)),\n                      nrow=4, ncol=5)\n# interpolated\ngrid.newpage()\ngrid.raster(redGradient)\n# blocky\ngrid.newpage()\ngrid.raster(redGradient, interpolate=FALSE)\n# blocky and stretched\ngrid.newpage()\ngrid.raster(redGradient, interpolate=FALSE, height=unit(1, \"npc\"))\n\n# The same raster drawn several times\ngrid.newpage()\ngrid.raster(0, x=1:3/4, y=1:3/4, width=.1, interpolate=FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rasterGrob",
 "category": "gridパッケージ",
 "syntax": "grid.raster(image, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = NULL, height = NULL, just = \"centre\", hjust = NULL, vjust = NULL, interpolate = TRUE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL) rasterGrob(image, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = NULL, height = NULL, just = \"centre\", hjust = NULL, vjust = NULL, interpolate = TRUE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Render a raster object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "redGradient <- matrix(hcl(0, 80, seq(50, 80, 10)),\n                      nrow=4, ncol=5)\n# interpolated\ngrid.newpage()\ngrid.raster(redGradient)\n# blocky\ngrid.newpage()\ngrid.raster(redGradient, interpolate=FALSE)\n# blocky and stretched\ngrid.newpage()\ngrid.raster(redGradient, interpolate=FALSE, height=unit(1, \"npc\"))\n\n# The same raster drawn several times\ngrid.newpage()\ngrid.raster(0, x=1:3/4, y=1:3/4, width=.1, interpolate=FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Grid",
 "category": "gridパッケージ",
 "syntax": "Grid",
 "description": "grid パッケージの関数で、公式見出しは「Grid Graphics」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## Diagram of a simple layout\ngrid.show.layout(grid.layout(4,2,\n                     heights=unit(rep(1, 4),\n                                  c(\"lines\", \"lines\", \"lines\", \"null\")),\n                     widths=unit(c(1, 1), \"inches\")))\n## Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                            width=unit(1, \"inches\"), height=unit(1, \"inches\")))\n## A flash plotting example\ngrid.multipanel(vp=viewport(0.5, 0.5, 0.8, 0.8))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.record",
 "category": "gridパッケージ",
 "syntax": "recordGrob(expr, list, name=NULL, gp=NULL, vp=NULL) grid.record(expr, list, name=NULL, gp=NULL, vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Encapsulate calculations and drawing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.record({\n              w <- convertWidth(unit(1, \"inches\"), \"npc\")\n              grid.rect(width=w)\n            },\n            list())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recordGrob",
 "category": "gridパッケージ",
 "syntax": "recordGrob(expr, list, name=NULL, gp=NULL, vp=NULL) grid.record(expr, list, name=NULL, gp=NULL, vp=NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Encapsulate calculations and drawing」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.record({\n              w <- convertWidth(unit(1, \"inches\"), \"npc\")\n              grid.rect(width=w)\n            },\n            list())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.rect",
 "category": "gridパッケージ",
 "syntax": "grid.rect(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, gp=gpar(), draw = TRUE, vp = NULL) rectGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw rectangles」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.rect",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rectGrob",
 "category": "gridパッケージ",
 "syntax": "grid.rect(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, gp=gpar(), draw = TRUE, vp = NULL) rectGrob(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, default.units = \"npc\", name = NULL, gp=gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw rectangles」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "rectGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.refresh",
 "category": "gridパッケージ",
 "syntax": "grid.refresh()",
 "description": "grid パッケージの関数で、公式見出しは「Refresh the current grid scene」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.refresh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.remove",
 "category": "gridパッケージ",
 "syntax": "grid.remove(gPath, warn = TRUE, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gremove(..., grep = TRUE, global = TRUE) removeGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Remove a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.remove",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.gremove",
 "category": "gridパッケージ",
 "syntax": "grid.remove(gPath, warn = TRUE, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gremove(..., grep = TRUE, global = TRUE) removeGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Remove a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.gremove",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeGrob",
 "category": "gridパッケージ",
 "syntax": "grid.remove(gPath, warn = TRUE, strict = FALSE, grep = FALSE, global = FALSE, allDevices = FALSE, redraw = TRUE) grid.gremove(..., grep = TRUE, global = TRUE) removeGrob(gTree, gPath, strict = FALSE, grep = FALSE, global = FALSE, warn = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Remove a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "removeGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.reorder",
 "category": "gridパッケージ",
 "syntax": "grid.reorder(gPath, order, back=TRUE, grep=FALSE, redraw=TRUE) reorderGrob(x, order, back=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Reorder the children of a gTree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# gTree with two children, \"red-rect\" and \"blue-rect\" (in that order)\ngt <- gTree(children=gList(\n                rectGrob(gp=gpar(col=NA, fill=\"red\"),\n                         width=.8, height=.2, name=\"red-rect\"),\n                rectGrob(gp=gpar(col=NA, fill=\"blue\"),\n                         width=.2, height=.8, name=\"blue-rect\")),\n            name=\"gt\")\ngrid.newpage()\ngrid.draw(gt)\n# Spec entire order as numeric (blue-rect, red-rect)\ngrid.reorder(\"gt\", 2:1)\n# Spec entire order as character\ngrid.reorder(\"gt\", c(\"red-rect\", \"blue-rect\"))\n# Only spec the one I want behind as character",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "reorderGrob",
 "category": "gridパッケージ",
 "syntax": "grid.reorder(gPath, order, back=TRUE, grep=FALSE, redraw=TRUE) reorderGrob(x, order, back=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Reorder the children of a gTree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# gTree with two children, \"red-rect\" and \"blue-rect\" (in that order)\ngt <- gTree(children=gList(\n                rectGrob(gp=gpar(col=NA, fill=\"red\"),\n                         width=.8, height=.2, name=\"red-rect\"),\n                rectGrob(gp=gpar(col=NA, fill=\"blue\"),\n                         width=.2, height=.8, name=\"blue-rect\")),\n            name=\"gt\")\ngrid.newpage()\ngrid.draw(gt)\n# Spec entire order as numeric (blue-rect, red-rect)\ngrid.reorder(\"gt\", 2:1)\n# Spec entire order as character\ngrid.reorder(\"gt\", c(\"red-rect\", \"blue-rect\"))\n# Only spec the one I want behind as character",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "roundrect",
 "category": "gridパッケージ",
 "syntax": "roundrectGrob(x=0.5, y=0.5, width=1, height=1, default.units=\"npc\", r=unit(0.1, \"snpc\"), just=\"centre\", name=NULL, gp=NULL, vp=NULL) grid.roundrect(...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a rectangle with rounded corners」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.roundrect(width=.5, height=.5, name=\"rr\")\ntheta <- seq(0, 360, length.out=50)\nfor (i in 1:50)\n    grid.circle(x=grobX(\"rr\", theta[i]),\n                y=grobY(\"rr\", theta[i]),\n                r=unit(1, \"mm\"),\n                gp=gpar(fill=\"black\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.roundrect",
 "category": "gridパッケージ",
 "syntax": "roundrectGrob(x=0.5, y=0.5, width=1, height=1, default.units=\"npc\", r=unit(0.1, \"snpc\"), just=\"centre\", name=NULL, gp=NULL, vp=NULL) grid.roundrect(...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a rectangle with rounded corners」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.roundrect(width=.5, height=.5, name=\"rr\")\ntheta <- seq(0, 360, length.out=50)\nfor (i in 1:50)\n    grid.circle(x=grobX(\"rr\", theta[i]),\n                y=grobY(\"rr\", theta[i]),\n                r=unit(1, \"mm\"),\n                gp=gpar(fill=\"black\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "roundrectGrob",
 "category": "gridパッケージ",
 "syntax": "roundrectGrob(x=0.5, y=0.5, width=1, height=1, default.units=\"npc\", r=unit(0.1, \"snpc\"), just=\"centre\", name=NULL, gp=NULL, vp=NULL) grid.roundrect(...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a rectangle with rounded corners」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.roundrect(width=.5, height=.5, name=\"rr\")\ntheta <- seq(0, 360, length.out=50)\nfor (i in 1:50)\n    grid.circle(x=grobX(\"rr\", theta[i]),\n                y=grobY(\"rr\", theta[i]),\n                r=unit(1, \"mm\"),\n                gp=gpar(fill=\"black\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.segments",
 "category": "gridパッケージ",
 "syntax": "grid.segments(x0 = unit(0, \"npc\"), y0 = unit(0, \"npc\"), x1 = unit(1, \"npc\"), y1 = unit(1, \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) segmentsGrob(x0 = unit(0, \"npc\"), y0 = unit(0, \"npc\"), x1 = unit(1, \"npc\"), y1 = unit(1, \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Line Segments」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.segments",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "segmentsGrob",
 "category": "gridパッケージ",
 "syntax": "grid.segments(x0 = unit(0, \"npc\"), y0 = unit(0, \"npc\"), x1 = unit(1, \"npc\"), y1 = unit(1, \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) segmentsGrob(x0 = unit(0, \"npc\"), y0 = unit(0, \"npc\"), x1 = unit(1, \"npc\"), y1 = unit(1, \"npc\"), default.units = \"npc\", arrow = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Line Segments」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "segmentsGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.set",
 "category": "gridパッケージ",
 "syntax": "grid.set(gPath, newGrob, strict = FALSE, grep = FALSE, redraw = TRUE) setGrob(gTree, gPath, newGrob, strict = FALSE, grep = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Set a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.set",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGrob",
 "category": "gridパッケージ",
 "syntax": "grid.set(gPath, newGrob, strict = FALSE, grep = FALSE, redraw = TRUE) setGrob(gTree, gPath, newGrob, strict = FALSE, grep = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Set a Grid Graphical Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "setGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.show.layout",
 "category": "gridパッケージ",
 "syntax": "grid.show.layout(l, newpage=TRUE, vp.ex = 0.8, bg = \"light grey\", cell.border = \"blue\", cell.fill = \"light blue\", cell.label = TRUE, label.col = \"blue\", unit.col = \"red\", vp = NULL, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Diagram of a Grid Layout」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## Diagram of a simple layout\ngrid.show.layout(grid.layout(4,2,\n                     heights=unit(rep(1, 4),\n                                  c(\"lines\", \"lines\", \"lines\", \"null\")),\n                     widths=unit(c(1, 1), \"inches\")))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.show.viewport",
 "category": "gridパッケージ",
 "syntax": "grid.show.viewport(v, parent.layout = NULL, newpage = TRUE, vp.ex = 0.8, border.fill=\"light grey\", vp.col=\"blue\", vp.fill=\"light blue\", scale.col=\"red\", vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Diagram of a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                            width=unit(1, \"inches\"), height=unit(1, \"inches\")))\ngrid.show.viewport(viewport(layout.pos.row=2, layout.pos.col=2:3),\n                   grid.layout(3, 4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.stroke",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strokeGrob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strokeGrob.grob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strokeGrob.GridPath",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.fill",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillGrob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillGrob.grob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillGrob.GridPath",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.fillStroke",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillStrokeGrob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillStrokeGrob.grob",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fillStrokeGrob.GridPath",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.path",
 "category": "gridパッケージ",
 "syntax": "strokeGrob(x, ...) strokeGrobgrob(x, name=NULL, gp=gpar(), vp=NULL, ...) strokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.stroke(...) fillGrob(x, ...) fillGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fill(...) fillStrokeGrob(x, ...) fillStrokeGrobgrob(x, rule=c(\"winding\", \"evenodd\"), name=NULL, gp=gpar(), vp=NULL, ...) fillStrokeGrobGridPath(x, name=NULL, vp=NULL, ...) grid.fillStroke(...) as.path(x, gp=gpar...",
 "description": "grid パッケージの関数で、公式見出しは「Stroke or Fill a Path」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for stroking and filling\n##       nothing will be drawn\ngrid.newpage()\ngrid.stroke(textGrob(\"hello\", gp=gpar(cex=10)))\ngrid.fill(circleGrob(1:2/3, r=.3), gp=gpar(fill=rgb(1,0,0,.5)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.text",
 "category": "gridパッケージ",
 "syntax": "grid.text(label, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, rot = 0, check.overlap = FALSE, default.units = \"npc\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) textGrob(label, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, rot = 0, check.overlap = FALSE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Text」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\nx <- stats::runif(20)\ny <- stats::runif(20)\nrot <- stats::runif(20, 0, 360)\ngrid.text(\"SOMETHING NICE AND BIG\", x=x, y=y, rot=rot,\n          gp=gpar(fontsize=20, col=\"grey\"))\ngrid.text(\"SOMETHING NICE AND BIG\", x=x, y=y, rot=rot,\n          gp=gpar(fontsize=20), check.overlap=TRUE)\n\ngrid.newpage() ## plotmath example\ngrid.text(quote(frac(e^{-x^2/2}, sqrt(2*pi))), x=x, y=y, rot=stats::runif(20, -45,45),\n          gp=gpar(fontsize=17, col=4), check.overlap=TRUE)\n\ngrid.newpage()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "textGrob",
 "category": "gridパッケージ",
 "syntax": "grid.text(label, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, rot = 0, check.overlap = FALSE, default.units = \"npc\", name = NULL, gp = gpar(), draw = TRUE, vp = NULL) textGrob(label, x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), just = \"centre\", hjust = NULL, vjust = NULL, rot = 0, check.overlap = FALSE, default.units = \"npc\", name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw Text」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\nx <- stats::runif(20)\ny <- stats::runif(20)\nrot <- stats::runif(20, 0, 360)\ngrid.text(\"SOMETHING NICE AND BIG\", x=x, y=y, rot=rot,\n          gp=gpar(fontsize=20, col=\"grey\"))\ngrid.text(\"SOMETHING NICE AND BIG\", x=x, y=y, rot=rot,\n          gp=gpar(fontsize=20), check.overlap=TRUE)\n\ngrid.newpage() ## plotmath example\ngrid.text(quote(frac(e^{-x^2/2}, sqrt(2*pi))), x=x, y=y, rot=stats::runif(20, -45,45),\n          gp=gpar(fontsize=17, col=4), check.overlap=TRUE)\n\ngrid.newpage()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.xaxis",
 "category": "gridパッケージ",
 "syntax": "grid.xaxis(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) xaxisGrob(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw an X-Axis」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.xaxis",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xaxisGrob",
 "category": "gridパッケージ",
 "syntax": "grid.xaxis(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) xaxisGrob(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw an X-Axis」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "xaxisGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.xspline",
 "category": "gridパッケージ",
 "syntax": "grid.xspline(...) xsplineGrob(x = c(0, 0.5, 1, 0.5), y = c(0.5, 1, 0.5, 0), id = NULL, id.lengths = NULL, default.units = \"npc\", shape = 0, open = TRUE, arrow = NULL, repEnds = TRUE, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw an Xspline」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "x <- c(0.25, 0.25, 0.75, 0.75)\ny <- c(0.25, 0.75, 0.75, 0.25)\n\nxsplineTest <- function(s, i, j, open) {\n  pushViewport(viewport(layout.pos.col=j, layout.pos.row=i))\n  grid.points(x, y, default.units=\"npc\", pch=16, size=unit(2, \"mm\"))\n  grid.xspline(x, y, shape=s, open=open, gp=gpar(fill=\"grey\"))\n  grid.text(s, gp=gpar(col=\"grey\"),\n            x=unit(x, \"npc\") + unit(c(-1, -1, 1, 1), \"mm\"),\n            y=unit(y, \"npc\") + unit(c(-1, 1, 1, -1), \"mm\"),\n            hjust=c(1, 1, 0, 0),\n            vjust=c(1, 0, 0, 1))\n  popViewport()\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xsplineGrob",
 "category": "gridパッケージ",
 "syntax": "grid.xspline(...) xsplineGrob(x = c(0, 0.5, 1, 0.5), y = c(0.5, 1, 0.5, 0), id = NULL, id.lengths = NULL, default.units = \"npc\", shape = 0, open = TRUE, arrow = NULL, repEnds = TRUE, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw an Xspline」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "x <- c(0.25, 0.25, 0.75, 0.75)\ny <- c(0.25, 0.75, 0.75, 0.25)\n\nxsplineTest <- function(s, i, j, open) {\n  pushViewport(viewport(layout.pos.col=j, layout.pos.row=i))\n  grid.points(x, y, default.units=\"npc\", pch=16, size=unit(2, \"mm\"))\n  grid.xspline(x, y, shape=s, open=open, gp=gpar(fill=\"grey\"))\n  grid.text(s, gp=gpar(col=\"grey\"),\n            x=unit(x, \"npc\") + unit(c(-1, -1, 1, 1), \"mm\"),\n            y=unit(y, \"npc\") + unit(c(-1, 1, 1, -1), \"mm\"),\n            hjust=c(1, 1, 0, 0),\n            vjust=c(1, 0, 0, 1))\n  popViewport()\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.yaxis",
 "category": "gridパッケージ",
 "syntax": "grid.yaxis(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) yaxisGrob(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Y-Axis」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.yaxis",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yaxisGrob",
 "category": "gridパッケージ",
 "syntax": "grid.yaxis(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), draw = TRUE, vp = NULL) yaxisGrob(at = NULL, label = TRUE, main = TRUE, edits = NULL, name = NULL, gp = gpar(), vp = NULL)",
 "description": "grid パッケージの関数で、公式見出しは「Draw a Y-Axis」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "yaxisGrob",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gridCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gridCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gridGrobCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gridGrobCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gridGTreeCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "gridGTreeCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "emptyCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "emptyCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "emptyGrobCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "emptyGrobCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "emptyGTreeCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "emptyGTreeCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isEmptyCoords",
 "category": "gridパッケージ",
 "syntax": "gridCoords(x, y) gridGrobCoords(x, name, rule = NULL) gridGTreeCoords(x, name) emptyCoords emptyGrobCoords(name) emptyGTreeCoords(name) isEmptyCoords(coords)",
 "description": "grid パッケージの関数で、公式見出しは「Create Sets of Coordinates for Grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "isEmptyCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobCoords",
 "category": "gridパッケージ",
 "syntax": "grobCoords(x, closed, ...) grobPoints(x, closed, ...) isClosed(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Calculate Points on the Perimeter of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobCoords",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobPoints",
 "category": "gridパッケージ",
 "syntax": "grobCoords(x, closed, ...) grobPoints(x, closed, ...) isClosed(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Calculate Points on the Perimeter of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobPoints",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isClosed",
 "category": "gridパッケージ",
 "syntax": "grobCoords(x, closed, ...) grobPoints(x, closed, ...) isClosed(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Calculate Points on the Perimeter of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "isClosed",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobName",
 "category": "gridパッケージ",
 "syntax": "grobName(grob = NULL, prefix = \"GRID\")",
 "description": "grid パッケージの関数で、公式見出しは「Generate a Name for a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobName",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobWidth",
 "category": "gridパッケージ",
 "syntax": "grobWidth(x) grobHeight(x) grobAscent(x) grobDescent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobWidth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobHeight",
 "category": "gridパッケージ",
 "syntax": "grobWidth(x) grobHeight(x) grobAscent(x) grobDescent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobHeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobAscent",
 "category": "gridパッケージ",
 "syntax": "grobWidth(x) grobHeight(x) grobAscent(x) grobDescent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobAscent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobDescent",
 "category": "gridパッケージ",
 "syntax": "grobWidth(x) grobHeight(x) grobAscent(x) grobDescent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width of a Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobDescent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobX",
 "category": "gridパッケージ",
 "syntax": "grobX(x, theta) grobY(x, theta)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing a Grob Boundary Location」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobX",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grobY",
 "category": "gridパッケージ",
 "syntax": "grobX(x, theta) grobY(x, theta)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing a Grob Boundary Location」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grobY",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "legendGrob",
 "category": "gridパッケージ",
 "syntax": "legendGrob(labels, nrow, ncol, byrow = FALSE, do.lines = has.lty || has.lwd, lines.first = TRUE, hgap = unit(1, \"lines\"), vgap = unit(1, \"lines\"), default.units = \"lines\", pch, gp = gpar(), vp = NULL) grid.legend(..., draw=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Constructing a Legend Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "  ## Data:\n  n <- 10\n  x <- stats::runif(n) ; y1 <- stats::runif(n) ; y2 <- stats::runif(n)\n  ## Construct the grobs :\n  plot <- gTree(children=gList(rectGrob(),\n                  pointsGrob(x, y1, pch=21, gp=gpar(col=2, fill=\"gray\")),\n                  pointsGrob(x, y2, pch=22, gp=gpar(col=3, fill=\"gray\")),\n                  xaxisGrob(),\n                  yaxisGrob()))\n  legd <- legendGrob(c(\"Girls\", \"Boys\", \"Other\"), pch=21:23,\n                     gp=gpar(col = 2:4, fill = \"gray\"))\n  gg <- packGrob(packGrob(frameGrob(), plot),\n                 legd, height=unit(1,\"null\"), side=\"right\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid.legend",
 "category": "gridパッケージ",
 "syntax": "legendGrob(labels, nrow, ncol, byrow = FALSE, do.lines = has.lty || has.lwd, lines.first = TRUE, hgap = unit(1, \"lines\"), vgap = unit(1, \"lines\"), default.units = \"lines\", pch, gp = gpar(), vp = NULL) grid.legend(..., draw=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Constructing a Legend Grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "  ## Data:\n  n <- 10\n  x <- stats::runif(n) ; y1 <- stats::runif(n) ; y2 <- stats::runif(n)\n  ## Construct the grobs :\n  plot <- gTree(children=gList(rectGrob(),\n                  pointsGrob(x, y1, pch=21, gp=gpar(col=2, fill=\"gray\")),\n                  pointsGrob(x, y2, pch=22, gp=gpar(col=3, fill=\"gray\")),\n                  xaxisGrob(),\n                  yaxisGrob()))\n  legd <- legendGrob(c(\"Girls\", \"Boys\", \"Other\"), pch=21:23,\n                     gp=gpar(col = 2:4, fill = \"gray\"))\n  gg <- packGrob(packGrob(frameGrob(), plot),\n                 legd, height=unit(1,\"null\"), side=\"right\")\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeContent",
 "category": "gridパッケージ",
 "syntax": "makeContext(x) makeContent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customised grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "makeContent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeContext",
 "category": "gridパッケージ",
 "syntax": "makeContext(x) makeContent(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customised grid Grobs」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "makeContext",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "patterns",
 "category": "gridパッケージ",
 "syntax": "linearGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = unit(0, \"npc\"), y1 = unit(0, \"npc\"), x2 = unit(1, \"npc\"), y2 = unit(1, \"npc\"), default.units = \"npc\", extend = c(\"pad\", \"repeat\", \"reflect\", \"none\"), group = TRUE) radialGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = unit(.5, \"npc\"), cy1 = unit(.5, \"npc\"), r1 = unit(0, \"npc\"), cx2 = unit(.5, \"npc\"), cy2 = unit(.5, \"npc\"), r2 = unit(.5, \"npc\"), def...",
 "description": "grid パッケージの関数で、公式見出しは「Define Gradient and Pattern Fills」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "patterns",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "linearGradient",
 "category": "gridパッケージ",
 "syntax": "linearGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = unit(0, \"npc\"), y1 = unit(0, \"npc\"), x2 = unit(1, \"npc\"), y2 = unit(1, \"npc\"), default.units = \"npc\", extend = c(\"pad\", \"repeat\", \"reflect\", \"none\"), group = TRUE) radialGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = unit(.5, \"npc\"), cy1 = unit(.5, \"npc\"), r1 = unit(0, \"npc\"), cx2 = unit(.5, \"npc\"), cy2 = unit(.5, \"npc\"), r2 = unit(.5, \"npc\"), def...",
 "description": "grid パッケージの関数で、公式見出しは「Define Gradient and Pattern Fills」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "linearGradient",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "radialGradient",
 "category": "gridパッケージ",
 "syntax": "linearGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = unit(0, \"npc\"), y1 = unit(0, \"npc\"), x2 = unit(1, \"npc\"), y2 = unit(1, \"npc\"), default.units = \"npc\", extend = c(\"pad\", \"repeat\", \"reflect\", \"none\"), group = TRUE) radialGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = unit(.5, \"npc\"), cy1 = unit(.5, \"npc\"), r1 = unit(0, \"npc\"), cx2 = unit(.5, \"npc\"), cy2 = unit(.5, \"npc\"), r2 = unit(.5, \"npc\"), def...",
 "description": "grid パッケージの関数で、公式見出しは「Define Gradient and Pattern Fills」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "radialGradient",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pattern",
 "category": "gridパッケージ",
 "syntax": "linearGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = unit(0, \"npc\"), y1 = unit(0, \"npc\"), x2 = unit(1, \"npc\"), y2 = unit(1, \"npc\"), default.units = \"npc\", extend = c(\"pad\", \"repeat\", \"reflect\", \"none\"), group = TRUE) radialGradient(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = unit(.5, \"npc\"), cy1 = unit(.5, \"npc\"), r1 = unit(0, \"npc\"), cx2 = unit(.5, \"npc\"), cy2 = unit(.5, \"npc\"), r2 = unit(.5, \"npc\"), def...",
 "description": "grid パッケージの関数で、公式見出しは「Define Gradient and Pattern Fills」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "pattern",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plotViewport",
 "category": "gridパッケージ",
 "syntax": "plotViewport(margins=c(5.1, 4.1, 4.1, 2.1), ...)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Viewport with a Standard Plot Layout」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "plotViewport",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resolveRasterSize",
 "category": "gridパッケージ",
 "syntax": "resolveRasterSize(x)",
 "description": "grid パッケージの関数で、公式見出しは「Utility function to resolve the size of a raster grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# Square raster\nrg <- rasterGrob(matrix(0))\n# Fill the complete page (if page is square)\ngrid.newpage()\nresolveRasterSize(rg)$height\ngrid.draw(rg)\n# Forced to fit tall thin region\ngrid.newpage()\npushViewport(viewport(width=.1))\nresolveRasterSize(rg)$height\ngrid.draw(rg)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showGrob",
 "category": "gridパッケージ",
 "syntax": "showGrob(x = NULL, gPath = NULL, strict = FALSE, grep = FALSE, recurse = TRUE, depth = NULL, labelfun = grobLabel, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Label grid grobs.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "    grid.newpage()\n    gt <- gTree(childrenvp=vpStack(\n                  viewport(x=0, width=.5, just=\"left\", name=\"vp\"),\n                  viewport(y=.5, height=.5, just=\"bottom\", name=\"vp2\")),\n                children=gList(rectGrob(vp=\"vp::vp2\", name=\"child\")),\n                name=\"parent\")\n    grid.draw(gt)\n    showGrob()\n    showGrob(gPath=\"child\")\n    showGrob(recurse=FALSE)\n    showGrob(depth=1)\n    showGrob(depth=2)\n    showGrob(depth=1:2)\n    showGrob(gt)\n    showGrob(gt, gPath=\"child\")\n    showGrob(just=\"left\", gp=gpar(col=\"red\", cex=.5), rot=45)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showViewport",
 "category": "gridパッケージ",
 "syntax": "showViewport(vp = NULL, recurse = TRUE, depth = NULL, newpage = FALSE, leaves = FALSE, col = rgb(0, 0, 1, 0.2), fill = rgb(0, 0, 1, 0.1), label = TRUE, nrow = 3, ncol = nrow)",
 "description": "grid パッケージの関数で、公式見出しは「Display grid viewports.」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "showViewport(viewport(width=.5, height=.5, name=\"vp\"))\n\ngrid.newpage()\npushViewport(viewport(width=.5, height=.5, name=\"vp\"))\nupViewport()\nshowViewport(vpPath(\"vp\"))\n\nshowViewport(vpStack(viewport(width=.5, height=.5, name=\"vp1\"),\n                     viewport(width=.5, height=.5, name=\"vp2\")),\n             newpage=TRUE)\n\nshowViewport(vpStack(viewport(width=.5, height=.5, name=\"vp1\"),\n                     viewport(width=.5, height=.5, name=\"vp2\")),\n             fill=rgb(1:0, 0:1, 0, .1),\n             newpage=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stringWidth",
 "category": "gridパッケージ",
 "syntax": "stringWidth(string) stringHeight(string) stringAscent(string) stringDescent(string)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width and Height of a String or Math\n  Expression」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "stringWidth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stringHeight",
 "category": "gridパッケージ",
 "syntax": "stringWidth(string) stringHeight(string) stringAscent(string) stringDescent(string)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width and Height of a String or Math\n  Expression」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "stringHeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stringAscent",
 "category": "gridパッケージ",
 "syntax": "stringWidth(string) stringHeight(string) stringAscent(string) stringDescent(string)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width and Height of a String or Math\n  Expression」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "stringAscent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stringDescent",
 "category": "gridパッケージ",
 "syntax": "stringWidth(string) stringHeight(string) stringAscent(string) stringDescent(string)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Unit Describing the Width and Height of a String or Math\n  Expression」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "stringDescent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.c",
 "category": "gridパッケージ",
 "syntax": "unit.c(..., check = TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Combine Unit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "unit.c",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.length",
 "category": "gridパッケージ",
 "syntax": "unit.length(unit)",
 "description": "grid パッケージの関数で、公式見出しは「Length of a Unit Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "length(unit(1:3, \"npc\"))\nlength(unit(1:3, \"npc\") + unit(1, \"inches\"))\nlength(max(unit(1:3, \"npc\") + unit(1, \"inches\")))\nlength(max(unit(1:3, \"npc\") + unit(1, \"strwidth\", \"a\"))*4)\nlength(unit(1:3, \"npc\") + unit(1, \"strwidth\", \"a\")*4)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.pmin",
 "category": "gridパッケージ",
 "syntax": "unit.pmin(...) unit.pmax(...) unit.psum(...)",
 "description": "grid パッケージの関数で、公式見出しは「Parallel Unit Minima and Maxima」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "max(unit(1:3, \"cm\"), unit(0.5, \"npc\"))\nunit.pmax(unit(1:3, \"cm\"), unit(0.5, \"npc\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.pmax",
 "category": "gridパッケージ",
 "syntax": "unit.pmin(...) unit.pmax(...) unit.psum(...)",
 "description": "grid パッケージの関数で、公式見出しは「Parallel Unit Minima and Maxima」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "max(unit(1:3, \"cm\"), unit(0.5, \"npc\"))\nunit.pmax(unit(1:3, \"cm\"), unit(0.5, \"npc\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.psum",
 "category": "gridパッケージ",
 "syntax": "unit.pmin(...) unit.pmax(...) unit.psum(...)",
 "description": "grid パッケージの関数で、公式見出しは「Parallel Unit Minima and Maxima」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "max(unit(1:3, \"cm\"), unit(0.5, \"npc\"))\nunit.pmax(unit(1:3, \"cm\"), unit(0.5, \"npc\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit",
 "category": "gridパッケージ",
 "syntax": "unit(x, units, data=NULL) is.unit(x)",
 "description": "grid パッケージの関数で、公式見出しは「Function to Create a Unit Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "unit(1, \"npc\")\nunit(1:3/4, \"npc\")\nunit(1:3/4, \"npc\") + unit(1, \"inches\")\nmin(unit(0.5, \"npc\"), unit(1, \"inches\"))\nunit.c(unit(0.5, \"npc\"), unit(2, \"inches\") + unit(1:3/4, \"npc\"),\n       unit(1, \"strwidth\", \"hi there\"))\nx <- unit(1:5, \"npc\")\nx[2:4]\nx[2:4] <- unit(1, \"mm\")\nx",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.unit",
 "category": "gridパッケージ",
 "syntax": "unit(x, units, data=NULL) is.unit(x)",
 "description": "grid パッケージの関数で、公式見出しは「Function to Create a Unit Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "unit(1, \"npc\")\nunit(1:3/4, \"npc\")\nunit(1:3/4, \"npc\") + unit(1, \"inches\")\nmin(unit(0.5, \"npc\"), unit(1, \"inches\"))\nunit.c(unit(0.5, \"npc\"), unit(2, \"inches\") + unit(1:3/4, \"npc\"),\n       unit(1, \"strwidth\", \"hi there\"))\nx <- unit(1:5, \"npc\")\nx[2:4]\nx[2:4] <- unit(1, \"mm\")\nx",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unit.rep",
 "category": "gridパッケージ",
 "syntax": "unit.rep(x, ...)",
 "description": "grid パッケージの関数で、公式見出しは「Replicate Elements of Unit Objects」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "rep(unit(1:3, \"npc\"), 3)\nrep(unit(1:3, \"npc\"), 1:3)\nrep(unit(1:3, \"npc\") + unit(1, \"inches\"), 3)\nrep(max(unit(1:3, \"npc\") + unit(1, \"inches\")), 3)\nrep(max(unit(1:3, \"npc\") + unit(1, \"strwidth\", \"a\"))*4, 3)\nrep(unit(1:3, \"npc\") + unit(1, \"strwidth\", \"a\")*4, 3)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unitType",
 "category": "gridパッケージ",
 "syntax": "unitType(x, recurse = FALSE)",
 "description": "grid パッケージの関数で、公式見出しは「Return the Units of a Unit Object」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "u <- unit(1:5, c(\"cm\", \"mm\", \"in\", \"pt\", \"null\"))\n\nunitType(u)\nunitType(unit(1, \"npc\"))\nunitType(unit(1:3/4, \"npc\"))\nunitType(unit(1:3/4, \"npc\") + unit(1, \"inches\"))\nunitType(min(unit(0.5, \"npc\"), unit(1, \"inches\")))\nunitType(unit.c(unit(0.5, \"npc\"), unit(2, \"inches\") + unit(1:3/4, \"npc\"),\n                unit(1, \"strwidth\", \"hi there\")))\nunitType(min(unit(1, \"in\"), unit(1, \"npc\") + unit(1, \"mm\")))\n\nunitType(u, recurse=TRUE)\nunitType(unit(1, \"npc\"), recurse=TRUE)\nunitType(unit(1:3/4, \"npc\"), recurse=TRUE)\nunitType(unit(1:3/4, \"npc\") + unit(1, \"inches\"), recurse=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "valid.just",
 "category": "gridパッケージ",
 "syntax": "valid.just(just) resolveHJust(just, hjust) resolveVJust(just, vjust)",
 "description": "grid パッケージの関数で、公式見出しは「Validate a Justification」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "valid.just",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resolveHJust",
 "category": "gridパッケージ",
 "syntax": "valid.just(just) resolveHJust(just, hjust) resolveVJust(just, vjust)",
 "description": "grid パッケージの関数で、公式見出しは「Validate a Justification」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "resolveHJust",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resolveVJust",
 "category": "gridパッケージ",
 "syntax": "valid.just(just) resolveHJust(just, hjust) resolveVJust(just, vjust)",
 "description": "grid パッケージの関数で、公式見出しは「Validate a Justification」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "resolveVJust",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "validDetails",
 "category": "gridパッケージ",
 "syntax": "validDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Customising grid grob Validation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "validDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewport",
 "category": "gridパッケージ",
 "syntax": "viewport(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), default.units = \"npc\", just = \"centre\", gp = gpar(), clip = \"inherit\", mask = \"inherit\", xscale = c(0, 1), yscale = c(0, 1), angle = 0, layout = NULL, layout.pos.row = NULL, layout.pos.col = NULL, name = NULL) vpList(...) vpStack(...) vpTree(parent, children)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                   width=unit(1, \"inches\"), height=unit(1, \"inches\")))\n# Demonstrate viewport clipping",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vpList",
 "category": "gridパッケージ",
 "syntax": "viewport(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), default.units = \"npc\", just = \"centre\", gp = gpar(), clip = \"inherit\", mask = \"inherit\", xscale = c(0, 1), yscale = c(0, 1), angle = 0, layout = NULL, layout.pos.row = NULL, layout.pos.col = NULL, name = NULL) vpList(...) vpStack(...) vpTree(parent, children)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                   width=unit(1, \"inches\"), height=unit(1, \"inches\")))\n# Demonstrate viewport clipping",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vpStack",
 "category": "gridパッケージ",
 "syntax": "viewport(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), default.units = \"npc\", just = \"centre\", gp = gpar(), clip = \"inherit\", mask = \"inherit\", xscale = c(0, 1), yscale = c(0, 1), angle = 0, layout = NULL, layout.pos.row = NULL, layout.pos.col = NULL, name = NULL) vpList(...) vpStack(...) vpTree(parent, children)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                   width=unit(1, \"inches\"), height=unit(1, \"inches\")))\n# Demonstrate viewport clipping",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vpTree",
 "category": "gridパッケージ",
 "syntax": "viewport(x = unit(0.5, \"npc\"), y = unit(0.5, \"npc\"), width = unit(1, \"npc\"), height = unit(1, \"npc\"), default.units = \"npc\", just = \"centre\", gp = gpar(), clip = \"inherit\", mask = \"inherit\", xscale = c(0, 1), yscale = c(0, 1), angle = 0, layout = NULL, layout.pos.row = NULL, layout.pos.col = NULL, name = NULL) vpList(...) vpStack(...) vpTree(parent, children)",
 "description": "grid パッケージの関数で、公式見出しは「Create a Grid Viewport」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# Diagram of a sample viewport\ngrid.show.viewport(viewport(x=0.6, y=0.6,\n                   width=unit(1, \"inches\"), height=unit(1, \"inches\")))\n# Demonstrate viewport clipping",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pushViewport",
 "category": "gridパッケージ",
 "syntax": "pushViewport(..., recording=TRUE) popViewport(n = 1, recording=TRUE) downViewport(name, strict=FALSE, recording=TRUE) seekViewport(name, recording=TRUE) upViewport(n = 1, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Maintaining and Navigating the Grid Viewport Tree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# push the same viewport several times\ngrid.newpage()\nvp <- viewport(width=0.5, height=0.5)\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"blue\"))\ngrid.text(\"Quarter of the device\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"blue\"))\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"red\"))\ngrid.text(\"Quarter of the parent viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"red\"))\npopViewport(2)\n# push several viewports then navigate amongst them\ngrid.newpage()\ngrid.rect(gp=gpar(col=\"grey\"))\ngrid.text(\"Top-level viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"grey\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "downViewport",
 "category": "gridパッケージ",
 "syntax": "pushViewport(..., recording=TRUE) popViewport(n = 1, recording=TRUE) downViewport(name, strict=FALSE, recording=TRUE) seekViewport(name, recording=TRUE) upViewport(n = 1, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Maintaining and Navigating the Grid Viewport Tree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# push the same viewport several times\ngrid.newpage()\nvp <- viewport(width=0.5, height=0.5)\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"blue\"))\ngrid.text(\"Quarter of the device\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"blue\"))\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"red\"))\ngrid.text(\"Quarter of the parent viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"red\"))\npopViewport(2)\n# push several viewports then navigate amongst them\ngrid.newpage()\ngrid.rect(gp=gpar(col=\"grey\"))\ngrid.text(\"Top-level viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"grey\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "seekViewport",
 "category": "gridパッケージ",
 "syntax": "pushViewport(..., recording=TRUE) popViewport(n = 1, recording=TRUE) downViewport(name, strict=FALSE, recording=TRUE) seekViewport(name, recording=TRUE) upViewport(n = 1, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Maintaining and Navigating the Grid Viewport Tree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# push the same viewport several times\ngrid.newpage()\nvp <- viewport(width=0.5, height=0.5)\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"blue\"))\ngrid.text(\"Quarter of the device\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"blue\"))\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"red\"))\ngrid.text(\"Quarter of the parent viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"red\"))\npopViewport(2)\n# push several viewports then navigate amongst them\ngrid.newpage()\ngrid.rect(gp=gpar(col=\"grey\"))\ngrid.text(\"Top-level viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"grey\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "popViewport",
 "category": "gridパッケージ",
 "syntax": "pushViewport(..., recording=TRUE) popViewport(n = 1, recording=TRUE) downViewport(name, strict=FALSE, recording=TRUE) seekViewport(name, recording=TRUE) upViewport(n = 1, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Maintaining and Navigating the Grid Viewport Tree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# push the same viewport several times\ngrid.newpage()\nvp <- viewport(width=0.5, height=0.5)\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"blue\"))\ngrid.text(\"Quarter of the device\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"blue\"))\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"red\"))\ngrid.text(\"Quarter of the parent viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"red\"))\npopViewport(2)\n# push several viewports then navigate amongst them\ngrid.newpage()\ngrid.rect(gp=gpar(col=\"grey\"))\ngrid.text(\"Top-level viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"grey\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "upViewport",
 "category": "gridパッケージ",
 "syntax": "pushViewport(..., recording=TRUE) popViewport(n = 1, recording=TRUE) downViewport(name, strict=FALSE, recording=TRUE) seekViewport(name, recording=TRUE) upViewport(n = 1, recording=TRUE)",
 "description": "grid パッケージの関数で、公式見出しは「Maintaining and Navigating the Grid Viewport Tree」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "# push the same viewport several times\ngrid.newpage()\nvp <- viewport(width=0.5, height=0.5)\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"blue\"))\ngrid.text(\"Quarter of the device\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"blue\"))\npushViewport(vp)\ngrid.rect(gp=gpar(col=\"red\"))\ngrid.text(\"Quarter of the parent viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"red\"))\npopViewport(2)\n# push several viewports then navigate amongst them\ngrid.newpage()\ngrid.rect(gp=gpar(col=\"grey\"))\ngrid.text(\"Top-level viewport\",\n  y=unit(1, \"npc\") - unit(1, \"lines\"), gp=gpar(col=\"grey\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewportTransform",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewportTranslate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewportScale",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "viewportRotate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defnTranslate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defnScale",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defnRotate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "useTranslate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "useScale",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "useRotate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupTranslate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupScale",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupRotate",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupShear",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupFlip",
 "category": "gridパッケージ",
 "syntax": "viewportTransform(group, shear=groupShear(), flip=groupFlip(), device=TRUE) viewportTranslate(group, device=TRUE) viewportScale(group, device=TRUE) viewportRotate(group, device=TRUE) defnTranslate(group, inverse=FALSE, device=TRUE) defnScale(group, inverse=FALSE) defnRotate(group, inverse=FALSE, device=TRUE) useTranslate(inverse=FALSE, device=TRUE) useScale(inverse=FALSE) useRotate(inverse=FALSE, device=TRUE) groupTranslate(dx=0, dy=0) groupRotate(r=0, device=TRUE) groupScale(sx=1, sy=1) grou...",
 "description": "grid パッケージの関数で、公式見出しは「Define a Group Transformation」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "## NOTE: on devices without support for groups nothing will be drawn\ngrid.newpage()\n## Define and use group in same viewport\npushViewport(viewport(width=.2, height=.2))\ngrid.define(circleGrob(gp=gpar(lwd=5)), name=\"circle\")\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\npushViewport(viewport(x=.2, y=.2, width=.1, height=.1))\ngrid.use(\"circle\")\npopViewport()\n## Use group in viewport that is translated and scaled\n## BUT only make use of the translation\npushViewport(viewport(x=.2, y=.8, width=.1, height=.1))\ngrid.use(\"circle\", transform=viewportTranslate)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vpPath",
 "category": "gridパッケージ",
 "syntax": "vpPath(...)",
 "description": "grid パッケージの関数で、公式見出しは「Concatenate Viewport Names」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "vpPath(\"vp1\", \"vp2\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "widthDetails",
 "category": "gridパッケージ",
 "syntax": "widthDetails(x) heightDetails(x) ascentDetails(x) descentDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Width and Height of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "widthDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "heightDetails",
 "category": "gridパッケージ",
 "syntax": "widthDetails(x) heightDetails(x) ascentDetails(x) descentDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Width and Height of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "heightDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ascentDetails",
 "category": "gridパッケージ",
 "syntax": "widthDetails(x) heightDetails(x) ascentDetails(x) descentDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Width and Height of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "ascentDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "descentDetails",
 "category": "gridパッケージ",
 "syntax": "widthDetails(x) heightDetails(x) ascentDetails(x) descentDetails(x)",
 "description": "grid パッケージの関数で、公式見出しは「Width and Height of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "descentDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xDetails",
 "category": "gridパッケージ",
 "syntax": "xDetails(x, theta) yDetails(x, theta)",
 "description": "grid パッケージの関数で、公式見出しは「Boundary of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "xDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yDetails",
 "category": "gridパッケージ",
 "syntax": "xDetails(x, theta) yDetails(x, theta)",
 "description": "grid パッケージの関数で、公式見出しは「Boundary of a grid grob」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "yDetails",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xsplinePoints",
 "category": "gridパッケージ",
 "syntax": "xsplinePoints(x) bezierPoints(x)",
 "description": "grid パッケージの関数で、公式見出しは「Return the points that would be used to draw an Xspline\n  (or a Bezier curve).」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\nxsg <- xsplineGrob(c(.1, .1, .9, .9), c(.1, .9, .9, .1), shape=1)\ngrid.draw(xsg)\ntrace <- xsplinePoints(xsg)\ngrid.circle(trace$x, trace$y, default.units=\"inches\", r=unit(.5, \"mm\"))\n\ngrid.newpage()\nvp <- viewport(width=.5)\nxg <- xsplineGrob(x=c(0, .2, .4, .2, .5, .7, .9, .7),\n                  y=c(.5, 1, .5, 0, .5, 1, .5, 0),\n                  id=rep(1:2, each=4),\n                  shape=1,\n                  vp=vp)\ngrid.draw(xg)\ntrace <- xsplinePoints(xg)\npushViewport(vp)\ninvisible(lapply(trace, function(t) grid.lines(t$x, t$y, gp=gpar(col=\"red\"))))\npopViewport()\n\ngrid.newpage()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bezierPoints",
 "category": "gridパッケージ",
 "syntax": "xsplinePoints(x) bezierPoints(x)",
 "description": "grid パッケージの関数で、公式見出しは「Return the points that would be used to draw an Xspline\n  (or a Bezier curve).」です。【未対応の理由】作図（grid グラフィックス）のオブジェクト（grob／viewport）を生成・操作し、描画デバイスに依存するため、値モデルで表せないため",
 "example": "grid.newpage()\nxsg <- xsplineGrob(c(.1, .1, .9, .9), c(.1, .9, .9, .1), shape=1)\ngrid.draw(xsg)\ntrace <- xsplinePoints(xsg)\ngrid.circle(trace$x, trace$y, default.units=\"inches\", r=unit(.5, \"mm\"))\n\ngrid.newpage()\nvp <- viewport(width=.5)\nxg <- xsplineGrob(x=c(0, .2, .4, .2, .5, .7, .9, .7),\n                  y=c(.5, 1, .5, 0, .5, 1, .5, 0),\n                  id=rep(1:2, each=4),\n                  shape=1,\n                  vp=vp)\ngrid.draw(xg)\ntrace <- xsplinePoints(xg)\npushViewport(vp)\ninvisible(lapply(trace, function(t) grid.lines(t$x, t$y, gp=gpar(col=\"red\"))))\npopViewport()\n\ngrid.newpage()",
 "caution": "",
 "status": "unsupported"
}
];
