// 高度モード EXP2-X5：R 高度リファレンス項目 part16（E9 後回し分の
// 項目化：grDevices／tools／graphics／datasets）。母数は実 R 4.3.3 のヘルプ索引
// （tools::Rd_db のエイリアス）の実測。項目形式は E9（part11）と同一。
// 対応化した関数は functions-advanced-e10.js に実装し、実 R 4.3.3 との
// 差分照合で検証した（報告書 docs/audit/EXP2-X5.md）。
export const referenceAdvanced = [
 {
 "name": "adjustcolor",
 "category": "grDevicesパッケージ",
 "syntax": "adjustcolor(col, alpha.f = 1, red.f = 1, green.f = 1, blue.f = 1, offset = c(0, 0, 0, 0), transform)",
 "description": "色の成分や透明度を調整した色文字列を返します。",
 "example": "adjustcolor(\"red\", alpha.f = 0.5)",
 "caution": "結果は常に alpha 付きの8桁16進文字列です。",
 "status": "supported"
},
 {
 "name": "as.graphicsAnnot",
 "category": "grDevicesパッケージ",
 "syntax": "as.graphicsAnnot(x)",
 "description": "grDevices パッケージの関数で、公式見出しは「Coerce an Object for Graphics Annotation」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "as.graphicsAnnot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.raster",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.logical",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.numeric",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.raw",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.character",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.matrix",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raster.array",
 "category": "grDevicesパッケージ",
 "syntax": "is.raster(x) as.raster(x, ...) as.rastermatrix(x, max = 1, ...) as.rasterarray(x, max = 1, ...) as.rasterlogical(x, max = 1, ...) as.rasternumeric(x, max = 1, ...) as.rastercharacter(x, max = 1, ...) as.rasterraw(x, max = 255L, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create a Raster Object」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# A red gradient\nas.raster(matrix(hcl(0, 80, seq(50, 80, 10)),\n                 nrow = 4, ncol = 5))\n\n# Vectors are 1-column matrices ...\n#   character vectors are color names ...\nas.raster(hcl(0, 80, seq(50, 80, 10)))\n#   numeric vectors are greyscale ...\nas.raster(1:5, max = 5)\n#   logical vectors are black and white ...\nas.raster(1:10 %% 2 == 0)\n\n# ... unless nrow/ncol are supplied ...\nas.raster(1:10 %% 2 == 0, nrow = 1)\n\n# Matrix can also be logical or numeric (or raw) ...\nas.raster(matrix(c(TRUE, FALSE), nrow = 3, ncol = 2))\nas.raster(matrix(1:3/4, nrow = 3, ncol = 4))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axisTicks",
 "category": "grDevicesパッケージ",
 "syntax": "axisTicks(usr, log, axp = NULL, nint = 5) .axisPars(usr, log = FALSE, nintLog = 5)",
 "description": "grDevices パッケージの関数で、公式見出しは「Compute Pretty Axis Tick Scales」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "##--- Demonstrating correspondence between graphics'\n##--- axis() and the graphics-engine agnostic  axisTicks() :\n\nrequire(\"graphics\")\nplot(10*(0:10)); (pu <- par(\"usr\"))\naX <- function(side, at, ...)\n    axis(side, at = at, labels = FALSE, lwd.ticks = 2, col.ticks = 2,\n         tck = 0.05, ...)\naX(1, print(xa <- axisTicks(pu[1:2], log = FALSE)))  # x axis\naX(2, print(ya <- axisTicks(pu[3:4], log = FALSE)))  # y axis\n\naxisTicks(pu[3:4], log = FALSE, nint = 10)\n\nplot(10*(0:10), log = \"y\"); (pu <- par(\"usr\"))\naX(2, print(ya <- axisTicks(pu[3:4], log = TRUE)))  # y axis\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".axisPars",
 "category": "grDevicesパッケージ",
 "syntax": "axisTicks(usr, log, axp = NULL, nint = 5) .axisPars(usr, log = FALSE, nintLog = 5)",
 "description": "grDevices パッケージの関数で、公式見出しは「Compute Pretty Axis Tick Scales」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "##--- Demonstrating correspondence between graphics'\n##--- axis() and the graphics-engine agnostic  axisTicks() :\n\nrequire(\"graphics\")\nplot(10*(0:10)); (pu <- par(\"usr\"))\naX <- function(side, at, ...)\n    axis(side, at = at, labels = FALSE, lwd.ticks = 2, col.ticks = 2,\n         tck = 0.05, ...)\naX(1, print(xa <- axisTicks(pu[1:2], log = FALSE)))  # x axis\naX(2, print(ya <- axisTicks(pu[3:4], log = FALSE)))  # y axis\n\naxisTicks(pu[3:4], log = FALSE, nint = 10)\n\nplot(10*(0:10), log = \"y\"); (pu <- par(\"usr\"))\naX(2, print(ya <- axisTicks(pu[3:4], log = TRUE)))  # y axis\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "boxplot.stats",
 "category": "grDevicesパッケージ",
 "syntax": "boxplot.stats(x, coef = 1.5, do.conf = TRUE, do.out = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Box Plot Statistics」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(stats)\nx <- c(1:100, 1000)\n(b1 <- boxplot.stats(x))\n(b2 <- boxplot.stats(x, do.conf = FALSE, do.out = FALSE))\nstopifnot(b1 $ stats == b2 $ stats) # do.out = FALSE is still robust\nboxplot.stats(x, coef = 3, do.conf = FALSE)\n## no outlier treatment:\nboxplot.stats(x, coef = 0)\n\nboxplot.stats(c(x, NA)) # slight change : n is 101\n(r <- boxplot.stats(c(x, -1:1/0)))\nstopifnot(r$out == c(1000, -Inf, Inf))\n\n\n ## Difference between quartiles and hinges :\n nn <- 1:17 ;  n4 <- nn %% 4\n hin <- sapply(sapply(nn, seq), function(x) boxplot.stats(x)$stats[c(2,4)])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bringToTop",
 "category": "grDevicesパッケージ",
 "syntax": "bringToTop(which = dev.cur(), stay = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Assign Focus to a Window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "bringToTop",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stayOnTop",
 "category": "grDevicesパッケージ",
 "syntax": "bringToTop(which = dev.cur(), stay = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Assign Focus to a Window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "stayOnTop",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "svg",
 "category": "grDevicesパッケージ",
 "syntax": "svg(filename = if(onefile) \"Rplots.svg\" else \"Rplot%03d.svg\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), symbolfamily) cairo_pdf(filename = if(onefile) \"Rplots.pdf\" else \"Rplot%03d.pdf\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), fallback_resolution = 300, symbolfamily) cairo_ps(filename = if(onefile...",
 "description": "grDevices パッケージの関数で、公式見出しは「Cairographics-based SVG, PDF and PostScript Graphics Devices」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "svg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cairo_pdf",
 "category": "grDevicesパッケージ",
 "syntax": "svg(filename = if(onefile) \"Rplots.svg\" else \"Rplot%03d.svg\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), symbolfamily) cairo_pdf(filename = if(onefile) \"Rplots.pdf\" else \"Rplot%03d.pdf\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), fallback_resolution = 300, symbolfamily) cairo_ps(filename = if(onefile...",
 "description": "grDevices パッケージの関数で、公式見出しは「Cairographics-based SVG, PDF and PostScript Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "cairo_pdf",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cairo_ps",
 "category": "grDevicesパッケージ",
 "syntax": "svg(filename = if(onefile) \"Rplots.svg\" else \"Rplot%03d.svg\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), symbolfamily) cairo_pdf(filename = if(onefile) \"Rplots.pdf\" else \"Rplot%03d.pdf\", width = 7, height = 7, pointsize = 12, onefile = FALSE, family = \"sans\", bg = \"white\", antialias = c(\"default\", \"none\", \"gray\", \"subpixel\"), fallback_resolution = 300, symbolfamily) cairo_ps(filename = if(onefile...",
 "description": "grDevices パッケージの関数で、公式見出しは「Cairographics-based SVG, PDF and PostScript Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "cairo_ps",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cairoSymbolFont",
 "category": "grDevicesパッケージ",
 "syntax": "cairoSymbolFont(family, usePUA = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Specify a Symbol Font」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## If a font uses PUA, we can just specify the font name ...\ncairo_pdf(symbolfamily=\"OpenSymbol\")\ndev.off()\n## ... or equivalently ...\ncairo_pdf(symbolfamily=cairoSymbolFont(\"OpenSymbol\"))\ndev.off()\n\n## If a font does not use PUA, we must indicate that ...\ncairo_pdf(symbolfamily=cairoSymbolFont(\"Nimbus Sans\", usePUA=FALSE))\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "check.options",
 "category": "grDevicesパッケージ",
 "syntax": "check.options(new, name.opt, reset = FALSE, assign.opt = FALSE, envir = .GlobalEnv, check.attributes = c(\"mode\", \"length\"), override.check = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Set Options with Consistency Checks」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "(L1 <- list(a = 1:3, b = pi, ch = \"CH\"))\ncheck.options(list(a = 0:2), name.opt = \"L1\")\ncheck.options(NULL, reset = TRUE, name.opt = \"L1\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "chull",
 "category": "grDevicesパッケージ",
 "syntax": "chull(x, y = NULL)",
 "description": "grDevices パッケージの関数で、公式見出しは「Compute Convex Hull of a Set of Points」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "X <- matrix(stats::rnorm(2000), ncol = 2)\nchull(X)\n\n  # Example usage from graphics package\n  plot(X, cex = 0.5)\n  hpts <- chull(X)\n  hpts <- c(hpts, hpts[1])\n  lines(X[hpts, ])",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cm",
 "category": "grDevicesパッケージ",
 "syntax": "cm(x)",
 "description": "grDevices パッケージの関数で、公式見出しは「Unit Transformation」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "cm(1)  # = 2.54\n\n## Translate *from* cm *to* inches:\n\n10 / cm(1) # -> 10cm  are 3.937 inches",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "col2rgb",
 "category": "grDevicesパッケージ",
 "syntax": "col2rgb(col, alpha = FALSE)",
 "description": "色（色名・16進文字列・パレット番号）を赤・緑・青の成分行列へ変換します。",
 "example": "col2rgb(\"red\")",
 "caution": "行は red／green／blue（alpha = TRUE では alpha も）で、列が色ごとの成分です。成分は 0〜255 です。",
 "status": "supported"
},
 {
 "name": "colorRamp",
 "category": "grDevicesパッケージ",
 "syntax": "colorRamp(colors, bias = 1, space = c(\"rgb\", \"Lab\"), interpolate = c(\"linear\", \"spline\"), alpha = FALSE) colorRampPalette(colors, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Color interpolation」です。【未対応の理由】色の補間関数を返す（関数値）ため、値モデルで表せないため",
 "example": "## Both return a *function* :\ncolorRamp(c(\"red\", \"green\"))( (0:4)/4 ) ## (x) , x in [0,1]\ncolorRampPalette(c(\"blue\", \"red\"))( 4 ) ## (n)\n## a ramp in opacity of blue values\ncolorRampPalette(c(rgb(0,0,1,1), rgb(0,0,1,0)), alpha = TRUE)(8)\n\nrequire(graphics)\n\n## Here space=\"rgb\" gives palettes that vary only in saturation,\n## as intended.\n## With space=\"Lab\" the steps are more uniform, but the hues\n## are slightly purple.\nfilled.contour(volcano,\n               color.palette =\n                   colorRampPalette(c(\"red\", \"white\", \"blue\")),\n               asp = 1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "colorRampPalette",
 "category": "grDevicesパッケージ",
 "syntax": "colorRamp(colors, bias = 1, space = c(\"rgb\", \"Lab\"), interpolate = c(\"linear\", \"spline\"), alpha = FALSE) colorRampPalette(colors, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Color interpolation」です。【未対応の理由】色パレットを生成する関数を返す（関数値）ため、値モデルで表せないため",
 "example": "## Both return a *function* :\ncolorRamp(c(\"red\", \"green\"))( (0:4)/4 ) ## (x) , x in [0,1]\ncolorRampPalette(c(\"blue\", \"red\"))( 4 ) ## (n)\n## a ramp in opacity of blue values\ncolorRampPalette(c(rgb(0,0,1,1), rgb(0,0,1,0)), alpha = TRUE)(8)\n\nrequire(graphics)\n\n## Here space=\"rgb\" gives palettes that vary only in saturation,\n## as intended.\n## With space=\"Lab\" the steps are more uniform, but the hues\n## are slightly purple.\nfilled.contour(volcano,\n               color.palette =\n                   colorRampPalette(c(\"red\", \"white\", \"blue\")),\n               asp = 1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "colors",
 "category": "grDevicesパッケージ",
 "syntax": "colors(distinct = FALSE)",
 "description": "定義済みの色名の一覧（657色）を返します。",
 "example": "colors()[1]",
 "caution": "distinct = TRUE では、同じ色を指す別名が除かれます。",
 "status": "supported"
},
 {
 "name": "colours",
 "category": "grDevicesパッケージ",
 "syntax": "colours(distinct = FALSE)",
 "description": "定義済みの色名の一覧（657色）を返します（colors の別名）。",
 "example": "colours()[1]",
 "caution": "",
 "status": "supported"
},
 {
 "name": "contourLines",
 "category": "grDevicesパッケージ",
 "syntax": "contourLines(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, nlevels = 10, levels = pretty(range(z, na.rm = TRUE), nlevels))",
 "description": "grDevices パッケージの関数で、公式見出しは「Calculate Contour Lines」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x <- 10*1:nrow(volcano)\ny <- 10*1:ncol(volcano)\ncl <- contourLines(x, y, volcano)\n## summarize the sizes of each the contour lines :\ncbind(lev = vapply(cl, `[[`, .5, \"level\"),\n       n  = vapply(cl, function(l) length(l$x), 1))\n\nz <- outer(-9:25, -9:25)\npretty(range(z), 10) # -300 -200 ... 600 700\nutils::str(c2 <- contourLines(z))\n   # no segments for {-300, 700};\n   #  2 segments for {-200, -100, 0}\n   #  1 segment  for  100:600",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "convertColor",
 "category": "grDevicesパッケージ",
 "syntax": "convertColor(color, from, to, from.ref.white, to.ref.white, scale.in = 1, scale.out = 1, clip = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Convert between Colour Spaces」です。【未対応の理由】色空間間の座標変換は白色点・順応変換の詳細が複合的で、値の一致を保証できないため",
 "example": "## The displayable colors from four planes of Lab space\nab <- expand.grid(a = (-10:15)*10,\n                  b = (-15:10)*10)\nrequire(graphics); require(stats) # for na.omit\npar(mfrow = c(2, 2), mar = .1+c(3, 3, 3, .5), mgp = c(2,  .8,  0))\n\nLab <- cbind(L = 20, ab)\nsrgb <- convertColor(Lab, from = \"Lab\", to = \"sRGB\", clip = NA)\nclipped <- attr(na.omit(srgb), \"na.action\")\nsrgb[clipped, ] <- 0\ncols <- rgb(srgb[, 1], srgb[, 2], srgb[, 3])\nimage((-10:15)*10, (-15:10)*10, matrix(1:(26*26), ncol = 26), col = cols,\n  xlab = \"a\", ylab = \"b\", main = \"Lab: L=20\")\n\nLab <- cbind(L = 40, ab)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "colorspaces",
 "category": "grDevicesパッケージ",
 "syntax": "convertColor(color, from, to, from.ref.white, to.ref.white, scale.in = 1, scale.out = 1, clip = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Convert between Colour Spaces」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## The displayable colors from four planes of Lab space\nab <- expand.grid(a = (-10:15)*10,\n                  b = (-15:10)*10)\nrequire(graphics); require(stats) # for na.omit\npar(mfrow = c(2, 2), mar = .1+c(3, 3, 3, .5), mgp = c(2,  .8,  0))\n\nLab <- cbind(L = 20, ab)\nsrgb <- convertColor(Lab, from = \"Lab\", to = \"sRGB\", clip = NA)\nclipped <- attr(na.omit(srgb), \"na.action\")\nsrgb[clipped, ] <- 0\ncols <- rgb(srgb[, 1], srgb[, 2], srgb[, 3])\nimage((-10:15)*10, (-15:10)*10, matrix(1:(26*26), ncol = 26), col = cols,\n  xlab = \"a\", ylab = \"b\", main = \"Lab: L=20\")\n\nLab <- cbind(L = 40, ab)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "densCols",
 "category": "grDevicesパッケージ",
 "syntax": "densCols(x, y = NULL, nbin = 128, bandwidth, colramp = colorRampPalette(blues9[-(1:3)])) blues9",
 "description": "grDevices パッケージの関数で、公式見出しは「Colors for Smooth Density Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x1  <- matrix(rnorm(1e3), ncol = 2)\nx2  <- matrix(rnorm(1e3, mean = 3, sd = 1.5), ncol = 2)\nx   <- rbind(x1, x2)\n\ndcols <- densCols(x)\ngraphics::plot(x, col = dcols, pch = 20, main = \"n = 1000\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "blues9",
 "category": "grDevicesパッケージ",
 "syntax": "densCols(x, y = NULL, nbin = 128, bandwidth, colramp = colorRampPalette(blues9[-(1:3)])) blues9",
 "description": "grDevices パッケージの関数で、公式見出しは「Colors for Smooth Density Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x1  <- matrix(rnorm(1e3), ncol = 2)\nx2  <- matrix(rnorm(1e3, mean = 3, sd = 1.5), ncol = 2)\nx   <- rbind(x1, x2)\n\ndcols <- densCols(x)\ngraphics::plot(x, col = dcols, pch = 20, main = \"n = 1000\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.capabilities",
 "category": "grDevicesパッケージ",
 "syntax": "dev.capabilities(what = NULL)",
 "description": "grDevices パッケージの関数で、公式見出しは「Query Capabilities of the Current Graphics Device」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.capabilities()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.capture",
 "category": "grDevicesパッケージ",
 "syntax": "dev.capture(native = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Capture device output as a raster image」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.capture",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.hold",
 "category": "grDevicesパッケージ",
 "syntax": "dev.hold(level = 1L) dev.flush(level = 1L)",
 "description": "grDevices パッケージの関数で、公式見出しは「Hold or Flush Output on an On-Screen Graphics Device.」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.hold",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.flush",
 "category": "grDevicesパッケージ",
 "syntax": "dev.hold(level = 1L) dev.flush(level = 1L)",
 "description": "grDevices パッケージの関数で、公式見出しは「Hold or Flush Output on an On-Screen Graphics Device.」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.flush",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.interactive",
 "category": "grDevicesパッケージ",
 "syntax": "dev.interactive(orNone = FALSE) deviceIsInteractive(name = NULL)",
 "description": "grDevices パッケージの関数で、公式見出しは「Is the Current Graphics Device Interactive?」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.interactive()\nprint(deviceIsInteractive(NULL))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "deviceIsInteractive",
 "category": "grDevicesパッケージ",
 "syntax": "dev.interactive(orNone = FALSE) deviceIsInteractive(name = NULL)",
 "description": "grDevices パッケージの関数で、公式見出しは「Is the Current Graphics Device Interactive?」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "dev.interactive()\nprint(deviceIsInteractive(NULL))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.cur",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.list",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.next",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.prev",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.off",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.set",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.new",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphics.off",
 "category": "grDevicesパッケージ",
 "syntax": "dev.cur() dev.list() dev.next(which = dev.cur()) dev.prev(which = dev.cur()) dev.off(which = dev.cur()) dev.set(which = dev.next()) dev.new(..., noRStudioGD = FALSE) graphics.off()",
 "description": "grDevices パッケージの関数で、公式見出しは「Control Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## Unix-specific example\nx11()\nplot(1:10)\nx11()\nplot(rnorm(10))\ndev.set(dev.prev())\nabline(0, 1) # through the 1:10 points\ndev.set(dev.next())\nabline(h = 0, col = \"gray\") # for the residual plot\ndev.set(dev.prev())\ndev.off(); dev.off() #- close the two X devices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.size",
 "category": "grDevicesパッケージ",
 "syntax": "dev.size(units = c(\"in\", \"cm\", \"px\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Find Size of Device Surface」です。【未対応の理由】描画デバイスの状態を参照・操作するため",
 "example": "dev.size(\"cm\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.copy",
 "category": "grDevicesパッケージ",
 "syntax": "dev.copy(device, ..., which = dev.next()) dev.print(device = postscript, ...) dev.copy2eps(...) dev.copy2pdf(..., out.type = \"pdf\") dev.control(displaylist = c(\"inhibit\", \"enable\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Copy Graphics Between Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x11() # on a Unix-alike\nplot(rnorm(10), main = \"Plot 1\")\ndev.copy(device = x11)\nmtext(\"Copy 1\", 3)\ndev.print(width = 6, height = 6, horizontal = FALSE) # prints it\ndev.off(dev.prev())\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.print",
 "category": "grDevicesパッケージ",
 "syntax": "dev.copy(device, ..., which = dev.next()) dev.print(device = postscript, ...) dev.copy2eps(...) dev.copy2pdf(..., out.type = \"pdf\") dev.control(displaylist = c(\"inhibit\", \"enable\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Copy Graphics Between Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x11() # on a Unix-alike\nplot(rnorm(10), main = \"Plot 1\")\ndev.copy(device = x11)\nmtext(\"Copy 1\", 3)\ndev.print(width = 6, height = 6, horizontal = FALSE) # prints it\ndev.off(dev.prev())\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.copy2eps",
 "category": "grDevicesパッケージ",
 "syntax": "dev.copy(device, ..., which = dev.next()) dev.print(device = postscript, ...) dev.copy2eps(...) dev.copy2pdf(..., out.type = \"pdf\") dev.control(displaylist = c(\"inhibit\", \"enable\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Copy Graphics Between Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x11() # on a Unix-alike\nplot(rnorm(10), main = \"Plot 1\")\ndev.copy(device = x11)\nmtext(\"Copy 1\", 3)\ndev.print(width = 6, height = 6, horizontal = FALSE) # prints it\ndev.off(dev.prev())\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.copy2pdf",
 "category": "grDevicesパッケージ",
 "syntax": "dev.copy(device, ..., which = dev.next()) dev.print(device = postscript, ...) dev.copy2eps(...) dev.copy2pdf(..., out.type = \"pdf\") dev.control(displaylist = c(\"inhibit\", \"enable\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Copy Graphics Between Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x11() # on a Unix-alike\nplot(rnorm(10), main = \"Plot 1\")\ndev.copy(device = x11)\nmtext(\"Copy 1\", 3)\ndev.print(width = 6, height = 6, horizontal = FALSE) # prints it\ndev.off(dev.prev())\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev.control",
 "category": "grDevicesパッケージ",
 "syntax": "dev.copy(device, ..., which = dev.next()) dev.print(device = postscript, ...) dev.copy2eps(...) dev.copy2pdf(..., out.type = \"pdf\") dev.control(displaylist = c(\"inhibit\", \"enable\"))",
 "description": "grDevices パッケージの関数で、公式見出しは「Copy Graphics Between Multiple Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "x11() # on a Unix-alike\nplot(rnorm(10), main = \"Plot 1\")\ndev.copy(device = x11)\nmtext(\"Copy 1\", 3)\ndev.print(width = 6, height = 6, horizontal = FALSE) # prints it\ndev.off(dev.prev())\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dev2bitmap",
 "category": "grDevicesパッケージ",
 "syntax": "bitmap(file, type = \"png16m\", height = 7, width = 7, res = 72, units = \"in\", pointsize, taa = NA, gaa = NA, ...) dev2bitmap(file, type = \"png16m\", height = 7, width = 7, res = 72, units = \"in\", pointsize, ..., method = c(\"postscript\", \"pdf\"), taa = NA, gaa = NA)",
 "description": "grDevices パッケージの関数で、公式見出しは「Graphics Device for Bitmap Files via Ghostscript」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "dev2bitmap",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bitmap",
 "category": "grDevicesパッケージ",
 "syntax": "bitmap(file, type = \"png16m\", height = 7, width = 7, res = 72, units = \"in\", pointsize, taa = NA, gaa = NA, ...) dev2bitmap(file, type = \"png16m\", height = 7, width = 7, res = 72, units = \"in\", pointsize, ..., method = c(\"postscript\", \"pdf\"), taa = NA, gaa = NA)",
 "description": "grDevices パッケージの関数で、公式見出しは「Graphics Device for Bitmap Files via Ghostscript」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "bitmap",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "devAskNewPage",
 "category": "grDevicesパッケージ",
 "syntax": "devAskNewPage(ask = NULL)",
 "description": "grDevices パッケージの関数で、公式見出しは「Prompt before New Page」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "devAskNewPage",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Devices",
 "category": "grDevicesパッケージ",
 "syntax": "Devices",
 "description": "grDevices パッケージの関数で、公式見出しは「List of Graphical Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## open the default screen device on this platform if no device is\n## open\nif(dev.cur() == 1) dev.new()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "device",
 "category": "grDevicesパッケージ",
 "syntax": "device",
 "description": "grDevices パッケージの関数で、公式見出しは「List of Graphical Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## open the default screen device on this platform if no device is\n## open\nif(dev.cur() == 1) dev.new()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "embedFonts",
 "category": "grDevicesパッケージ",
 "syntax": "embedFonts(file, format, outfile = file, fontpaths = character(), options = character()) embedGlyphs(file, glyphInfo, outfile = file, options = character())",
 "description": "grDevices パッケージの関数で、公式見出しは「Embed Fonts in PostScript and PDF」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "embedFonts",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "embedGlyphs",
 "category": "grDevicesパッケージ",
 "syntax": "embedFonts(file, format, outfile = file, fontpaths = character(), options = character()) embedGlyphs(file, glyphInfo, outfile = file, options = character())",
 "description": "grDevices パッケージの関数で、公式見出しは「Embed Fonts in PostScript and PDF」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "embedGlyphs",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extendrange",
 "category": "grDevicesパッケージ",
 "syntax": "extendrange(x, r = range(x, na.rm = TRUE), f = 0.05)",
 "description": "数値ベクトルの範囲を、割合 f だけ両側へ広げて返します。",
 "example": "extendrange(c(1, 10))",
 "caution": "",
 "status": "supported"
},
 {
 "name": "getGraphicsEvent",
 "category": "grDevicesパッケージ",
 "syntax": "getGraphicsEvent(prompt = \"Waiting for input\", onMouseDown = NULL, onMouseMove = NULL, onMouseUp = NULL, onKeybd = NULL, onIdle = NULL, consolePrompt = prompt) setGraphicsEventHandlers(which = dev.cur(), ...) getGraphicsEventEnv(which = dev.cur()) setGraphicsEventEnv(which = dev.cur(), env)",
 "description": "grDevices パッケージの関数で、公式見出しは「Wait for a mouse or keyboard event from a graphics window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# This currently only works on the Windows, X11(type = \"Xlib\"), and\n# X11(type = \"cairo\") screen devices...\n\nsavepar <- par(ask = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGraphicsEventHandlers",
 "category": "grDevicesパッケージ",
 "syntax": "getGraphicsEvent(prompt = \"Waiting for input\", onMouseDown = NULL, onMouseMove = NULL, onMouseUp = NULL, onKeybd = NULL, onIdle = NULL, consolePrompt = prompt) setGraphicsEventHandlers(which = dev.cur(), ...) getGraphicsEventEnv(which = dev.cur()) setGraphicsEventEnv(which = dev.cur(), env)",
 "description": "grDevices パッケージの関数で、公式見出しは「Wait for a mouse or keyboard event from a graphics window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# This currently only works on the Windows, X11(type = \"Xlib\"), and\n# X11(type = \"cairo\") screen devices...\n\nsavepar <- par(ask = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGraphicsEventEnv",
 "category": "grDevicesパッケージ",
 "syntax": "getGraphicsEvent(prompt = \"Waiting for input\", onMouseDown = NULL, onMouseMove = NULL, onMouseUp = NULL, onKeybd = NULL, onIdle = NULL, consolePrompt = prompt) setGraphicsEventHandlers(which = dev.cur(), ...) getGraphicsEventEnv(which = dev.cur()) setGraphicsEventEnv(which = dev.cur(), env)",
 "description": "grDevices パッケージの関数で、公式見出しは「Wait for a mouse or keyboard event from a graphics window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# This currently only works on the Windows, X11(type = \"Xlib\"), and\n# X11(type = \"cairo\") screen devices...\n\nsavepar <- par(ask = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGraphicsEventEnv",
 "category": "grDevicesパッケージ",
 "syntax": "getGraphicsEvent(prompt = \"Waiting for input\", onMouseDown = NULL, onMouseMove = NULL, onMouseUp = NULL, onKeybd = NULL, onIdle = NULL, consolePrompt = prompt) setGraphicsEventHandlers(which = dev.cur(), ...) getGraphicsEventEnv(which = dev.cur()) setGraphicsEventEnv(which = dev.cur(), env)",
 "description": "grDevices パッケージの関数で、公式見出しは「Wait for a mouse or keyboard event from a graphics window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "# This currently only works on the Windows, X11(type = \"Xlib\"), and\n# X11(type = \"cairo\") screen devices...\n\nsavepar <- par(ask = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphInfo",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphInfo",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphFont",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphFont",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphFontList",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphFontList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphAnchor",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphAnchor",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphWidth",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphWidth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphHeight",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphHeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphWidthLeft",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphWidthLeft",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphHeightBottom",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphHeightBottom",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphJust",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphJust",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphJust.GlyphJust",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphJust.GlyphJust",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphJust.character",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphJust.character",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glyphJust.numeric",
 "category": "grDevicesパッケージ",
 "syntax": "glyphInfo(id, x, y, font, size, fontList, width, height, hAnchor, vAnchor, col=NA) glyphFont(file, index, family, weight, style, PSname=NA) glyphFontList(...) glyphAnchor(value, label) glyphWidth(w, label=\"width\", left=\"left\") glyphHeight(h, label=\"height\", bottom=\"bottom\") glyphWidthLeft(w, label) glyphHeightBottom(h, label) glyphJust(just, ...) glyphJustGlyphJust(just, ...) glyphJustcharacter(just, ...) glyphJustnumeric(just, which=NULL, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Describe a Set of Typeset Glyphs.」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "glyphJust.numeric",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gray.colors",
 "category": "grDevicesパッケージ",
 "syntax": "gray.colors(n, start = 0.3, end = 0.9, gamma = 2.2, alpha, rev = FALSE) grey.colors(n, start = 0.3, end = 0.9, gamma = 2.2, alpha, rev = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Gray Color Palette」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\npie(rep(1, 12), col = gray.colors(12))\nbarplot(1:12, col = gray.colors(12))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grey.colors",
 "category": "grDevicesパッケージ",
 "syntax": "gray.colors(n, start = 0.3, end = 0.9, gamma = 2.2, alpha, rev = FALSE) grey.colors(n, start = 0.3, end = 0.9, gamma = 2.2, alpha, rev = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Gray Color Palette」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\npie(rep(1, 12), col = gray.colors(12))\nbarplot(1:12, col = gray.colors(12))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "gray",
 "category": "grDevicesパッケージ",
 "syntax": "gray(level, alpha = NULL)",
 "description": "明度（0〜1）からグレーの色文字列を作ります（gray と grey は同じ関数です）。",
 "example": "gray(0.5)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "grey",
 "category": "grDevicesパッケージ",
 "syntax": "grey(level, alpha = NULL)",
 "description": "明度（0〜1）からグレーの色文字列を作ります（gray と grey は同じ関数です）。",
 "example": "grey(0.5)",
 "caution": "",
 "status": "supported"
},
 {
 "name": ".clipPath",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".clipPath",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".defineGroup",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".defineGroup",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".devUp",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".devUp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".linearGradientPattern",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".linearGradientPattern",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".mask",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".mask",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".opIndex",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".opIndex",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".radialGradientPattern",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".radialGradientPattern",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".ruleIndex",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".ruleIndex",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".setClipPath",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".setClipPath",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".setMask",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".setMask",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".setPattern",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".setPattern",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".tilingPattern",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".tilingPattern",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".useGroup",
 "category": "grDevicesパッケージ",
 "syntax": ".clipPath(fun, rule) .defineGroup(source, op, destination) .devUp() .linearGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), x1 = 0, y1 = 0, x2 = 1, y2 = 1, extend = \"pad\") .mask(fun, type) .opIndex(x) .radialGradientPattern(colours = c(\"black\", \"white\"), stops = seq(0, 1, length.out = length(colours)), cx1 = 0, cy1 = 0, r1 = 0, cx2 = 1, cy2 = 1, r2 = 0.5, extend = \"pad\") .ruleIndex(x) .setClipPath(path, index) .setMask(mask, ref) .setPattern(patt...",
 "description": "grDevices パッケージの関数で、公式見出しは「Internal grDevices Functions」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": ".useGroup",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grDevices-package",
 "category": "grDevicesパッケージ",
 "syntax": "grDevices-package",
 "description": "grDevices パッケージのドキュメント見出し「The R Graphics Devices and Support for Colours and Fonts」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "grDevices-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grDevices",
 "category": "grDevicesパッケージ",
 "syntax": "grDevices",
 "description": "grDevices パッケージの関数で、公式見出しは「The R Graphics Devices and Support for Colours and Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "grDevices",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grSoftVersion",
 "category": "grDevicesパッケージ",
 "syntax": "grSoftVersion()",
 "description": "grDevices パッケージの関数で、公式見出しは「Report Versions of Graphics Software」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "grSoftVersion()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hcl",
 "category": "grDevicesパッケージ",
 "syntax": "hcl(h = 0, c = 35, l = 85, alpha, fixup = TRUE)",
 "description": "色相（度）・クロマ・輝度から、知覚的に均等な色空間（CIE LCh）の色文字列を作ります。",
 "example": "hcl(0, 0, 50)",
 "caution": "色域外の組み合わせは fixup = TRUE（既定）では各チャンネルを切り詰め、FALSE では NA になります。",
 "status": "supported"
},
 {
 "name": "Hershey",
 "category": "grDevicesパッケージ",
 "syntax": "Hershey",
 "description": "grDevices パッケージの関数で、公式見出しは「Hershey Vector Fonts in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "Hershey\n\n## for tables of examples, see demo(Hershey)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hsv",
 "category": "grDevicesパッケージ",
 "syntax": "hsv(h = 1, s = 1, v = 1, alpha)",
 "description": "色相・彩度・明度（0〜1）から色の16進文字列を作ります。",
 "example": "hsv(0, 1, 1)",
 "caution": "h／s／v／alpha はいずれも 0〜1 で、範囲外の値を渡すとエラーになります。",
 "status": "supported"
},
 {
 "name": "Japanese",
 "category": "grDevicesパッケージ",
 "syntax": "Japanese",
 "description": "grDevices パッケージの関数で、公式見出しは「Japanese characters in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nplot(1:9, type = \"n\", axes = FALSE, frame.plot = TRUE, ylab = \"\",\n     main = \"example(Japanese)\", xlab = \"using Hershey fonts\")\npar(cex = 3)\nVf <- c(\"serif\", \"plain\")\ntext(4, 2, \"\\\\#J244b\\\\#J245b\\\\#J2473\", vfont = Vf)\ntext(4, 4, \"\\\\#J2538\\\\#J2563\\\\#J2551\\\\#J2573\", vfont = Vf)\ntext(4, 6, \"\\\\#J467c\\\\#J4b5c\", vfont = Vf)\ntext(4, 8, \"Japan\", vfont = Vf)\npar(cex = 1)\ntext(8, 2, \"Hiragana\")\ntext(8, 4, \"Katakana\")\ntext(8, 6, \"Kanji\")\ntext(8, 8, \"English\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "make.rgb",
 "category": "grDevicesパッケージ",
 "syntax": "make.rgb(red, green, blue, name = NULL, white = \"D65\", gamma = 2.2) colorConverter(toXYZ, fromXYZ, name, white = NULL, vectorized = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create colour spaces」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "(pal <- make.rgb(red =   c(0.6400, 0.3300),\n                 green = c(0.2900, 0.6000),\n                 blue =  c(0.1500, 0.0600),\n                 name = \"PAL/SECAM RGB\"))\n\n## converter for sRGB in #rrggbb format",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "colorConverter",
 "category": "grDevicesパッケージ",
 "syntax": "make.rgb(red, green, blue, name = NULL, white = \"D65\", gamma = 2.2) colorConverter(toXYZ, fromXYZ, name, white = NULL, vectorized = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Create colour spaces」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "(pal <- make.rgb(red =   c(0.6400, 0.3300),\n                 green = c(0.2900, 0.6000),\n                 blue =  c(0.1500, 0.0600),\n                 name = \"PAL/SECAM RGB\"))\n\n## converter for sRGB in #rrggbb format",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "msgWindow",
 "category": "grDevicesパッケージ",
 "syntax": "msgWindow(type = c(\"minimize\", \"restore\", \"maximize\", \"hide\", \"recordOn\", \"recordOff\"), which = dev.cur())",
 "description": "grDevices パッケージの関数で、公式見出しは「Manipulate a Window」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "msgWindow",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "n2mfrow",
 "category": "grDevicesパッケージ",
 "syntax": "n2mfrow(nr.plots, asp = 1)",
 "description": "grDevices パッケージの関数で、公式見出しは「Compute Default 'mfrow' From Number of Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nn2mfrow(8) # 3 x 3\n\nn <- 5 ; x <- seq(-2, 2, length.out = 51)\n## suppose now that 'n' is not known {inside function}\nop <- par(mfrow = n2mfrow(n))\nfor (j in 1:n)\n   plot(x, x^j, main = substitute(x^ exp, list(exp = j)), type = \"l\",\n   col = \"blue\")\n\nsapply(1:14, n2mfrow)\nsapply(1:14, n2mfrow, asp=16/9)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nclass.Sturges",
 "category": "grDevicesパッケージ",
 "syntax": "nclass.Sturges(x)",
 "description": "ヒストグラムの級数を Sturges の規則で決めます。",
 "example": "nclass.Sturges(c(1, 2, 3))",
 "caution": "",
 "status": "supported"
},
 {
 "name": "nclass.scott",
 "category": "grDevicesパッケージ",
 "syntax": "nclass.scott(x)",
 "description": "ヒストグラムの級数を Scott の規則で決めます。",
 "example": "nclass.scott(c(1, 2, 3))",
 "caution": "",
 "status": "supported"
},
 {
 "name": "nclass.FD",
 "category": "grDevicesパッケージ",
 "syntax": "nclass.FD(x)",
 "description": "ヒストグラムの級数を Freedman–Diaconis の規則で決めます。",
 "example": "nclass.FD(c(1, 2, 3, 4))",
 "caution": "",
 "status": "supported"
},
 {
 "name": "palette",
 "category": "grDevicesパッケージ",
 "syntax": "palette(value) palette.pals() palette.colors(n = NULL, palette = \"Okabe-Ito\", alpha, recycle = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Set or View the Graphics Palette」です。【未対応の理由】色パレットの取得・設定はグラフィックス状態の読み書きであり、セッション状態に依存するため",
 "example": "require(graphics)\n\npalette()               # obtain the current palette\npalette(\"R3\");palette() # old default palette\npalette(\"ggplot2\")      # ggplot2-style palette\npalette()\n\npalette(hcl.colors(8, \"viridis\"))\n\n(palette(gray(seq(0,.9,length.out = 25)))) # gray scales; print old palette\nmatplot(outer(1:100, 1:30), type = \"l\", lty = 1,lwd = 2, col = 1:30,\n        main = \"Gray Scales Palette\",\n        sub = \"palette(gray(seq(0, .9, len=25)))\")\npalette(\"default\")      # reset back to the default\n\n## on a device where alpha transparency is supported,",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "palette.pals",
 "category": "grDevicesパッケージ",
 "syntax": "palette.pals()",
 "description": "palette.colors で使えるパレット名の一覧を返します。",
 "example": "palette.pals()",
 "caution": "",
 "status": "supported"
},
 {
 "name": "palette.colors",
 "category": "grDevicesパッケージ",
 "syntax": "palette.colors(n = NULL, palette = \"Okabe-Ito\", alpha, recycle = FALSE)",
 "description": "名前付きパレット（既定は Okabe-Ito）から色を取り出します。",
 "example": "palette.colors(3)",
 "caution": "n がパレットの色数を超えると、警告とともに切り詰められます（recycle = TRUE で繰り返し）。",
 "status": "supported"
},
 {
 "name": "rainbow",
 "category": "grDevicesパッケージ",
 "syntax": "rainbow(n, s = 1, v = 1, start = 0, end = max(1, n - 1)/n, alpha)",
 "description": "虹色のパレットを n 色生成します。",
 "example": "rainbow(3)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "heat.colors",
 "category": "grDevicesパッケージ",
 "syntax": "heat.colors(n, alpha)",
 "description": "赤から黄・白への熱色パレットを n 色生成します。",
 "example": "heat.colors(3)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "terrain.colors",
 "category": "grDevicesパッケージ",
 "syntax": "terrain.colors(n, alpha)",
 "description": "地形図風（緑から黄土・白）のパレットを n 色生成します。",
 "example": "terrain.colors(3)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "topo.colors",
 "category": "grDevicesパッケージ",
 "syntax": "topo.colors(n, alpha)",
 "description": "地形図風（青から緑・黄）のパレットを n 色生成します。",
 "example": "topo.colors(3)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "cm.colors",
 "category": "grDevicesパッケージ",
 "syntax": "cm.colors(n, alpha)",
 "description": "シアンからマゼンタへのパレットを n 色生成します。",
 "example": "cm.colors(3)",
 "caution": "",
 "status": "supported"
},
 {
 "name": "hcl.colors",
 "category": "grDevicesパッケージ",
 "syntax": "hcl.colors(n, palette = \"viridis\", alpha = NULL, rev = FALSE, fixup = TRUE)",
 "description": "HCL 色空間のパレット（名前で指定）を n 色生成します。",
 "example": "hcl.colors(3, \"viridis\")",
 "caution": "パレット名は大文字小文字や区切りを正規化して照合されます。",
 "status": "supported"
},
 {
 "name": "hcl.pals",
 "category": "grDevicesパッケージ",
 "syntax": "hcl.pals(type = NULL)",
 "description": "hcl.colors で使える HCL パレット名の一覧を、種類（qualitative／sequential／diverging／divergingx）ごとに返します。",
 "example": "hcl.pals(\"qualitative\")",
 "caution": "type を省略すると全種類を順に返します。",
 "status": "supported"
},
 {
 "name": "pdf.options",
 "category": "grDevicesパッケージ",
 "syntax": "pdf.options(..., reset = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Auxiliary Function to Set/View Defaults for Arguments of pdf」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "pdf.options(bg = \"pink\")\nutils::str(pdf.options())\npdf.options(reset = TRUE) # back to factory-fresh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdf",
 "category": "grDevicesパッケージ",
 "syntax": "pdf(file = if(onefile) \"Rplots.pdf\" else \"Rplot%03d.pdf\", width, height, onefile, family, title, fonts, version, paper, encoding, bg, fg, pointsize, pagecentre, colormodel, useDingbats, useKerning, fillOddEven, compress)",
 "description": "grDevices パッケージの関数で、公式見出しは「PDF Graphics Device」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## Test function for encodings\nTestChars <- function(encoding = \"ISOLatin1\", ...)\n{\n    pdf(encoding = encoding, ...)\n    par(pty = \"s\")\n    plot(c(-1,16), c(-1,16), type = \"n\", xlab = \"\", ylab = \"\",\n         xaxs = \"i\", yaxs = \"i\")\n         title(paste(\"Centred chars in encoding\", encoding))\n    grid(17, 17, lty = 1)\n    for(i in c(32:255)) {\n        x <- i %% 16\n        y <- i %/% 16\n        points(x, y, pch = i)\n    }\n    dev.off()\n}\n## there will be many warnings.\nTestChars(\"ISOLatin2\")\n## this does not view properly in older viewers.\nTestChars(\"ISOLatin2\", family = \"URWHelvetica\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pictex",
 "category": "grDevicesパッケージ",
 "syntax": "pictex(file = \"Rplots.tex\", width = 5, height = 4, debug = FALSE, bg = \"white\", fg = \"black\")",
 "description": "grDevices パッケージの関数で、公式見出しは「A PicTeX Graphics Driver」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\noldwd <- setwd(tempdir())\n\npictex()\nplot(1:11, (-5:5)^2, type = \"b\", main = \"Simple Example Plot\")\ndev.off()\n##--------------------\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plotmath",
 "category": "grDevicesパッケージ",
 "syntax": "plotmath",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "symbol",
 "category": "grDevicesパッケージ",
 "syntax": "symbol",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plain",
 "category": "grDevicesパッケージ",
 "syntax": "plain",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bold",
 "category": "grDevicesパッケージ",
 "syntax": "bold",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "italic",
 "category": "grDevicesパッケージ",
 "syntax": "italic",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bolditalic",
 "category": "grDevicesパッケージ",
 "syntax": "bolditalic",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bar",
 "category": "grDevicesパッケージ",
 "syntax": "bar",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dot",
 "category": "grDevicesパッケージ",
 "syntax": "dot",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ring",
 "category": "grDevicesパッケージ",
 "syntax": "ring",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "widehat",
 "category": "grDevicesパッケージ",
 "syntax": "widehat",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "widetilde",
 "category": "grDevicesパッケージ",
 "syntax": "widetilde",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "displaystyle",
 "category": "grDevicesパッケージ",
 "syntax": "displaystyle",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "textstyle",
 "category": "grDevicesパッケージ",
 "syntax": "textstyle",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "scriptstyle",
 "category": "grDevicesパッケージ",
 "syntax": "scriptstyle",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "scriptscriptstyle",
 "category": "grDevicesパッケージ",
 "syntax": "scriptscriptstyle",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "underline",
 "category": "grDevicesパッケージ",
 "syntax": "underline",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "phantom",
 "category": "grDevicesパッケージ",
 "syntax": "phantom",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "over",
 "category": "grDevicesパッケージ",
 "syntax": "over",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frac",
 "category": "grDevicesパッケージ",
 "syntax": "frac",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "atop",
 "category": "grDevicesパッケージ",
 "syntax": "atop",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "integral",
 "category": "grDevicesパッケージ",
 "syntax": "integral",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "inf",
 "category": "grDevicesパッケージ",
 "syntax": "inf",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sup",
 "category": "grDevicesパッケージ",
 "syntax": "sup",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "group",
 "category": "grDevicesパッケージ",
 "syntax": "group",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bgroup",
 "category": "grDevicesパッケージ",
 "syntax": "bgroup",
 "description": "grDevices パッケージの関数で、公式見出しは「Mathematical Annotation in R」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))\nmatplot(x, y, type = \"l\", xaxt = \"n\",\n        main = expression(paste(plain(sin) * phi, \"  and  \",\n                                plain(cos) * phi)),\n        ylab = expression(\"sin\" * phi, \"cos\" * phi), # only 1st is taken\n        xlab = expression(paste(\"Phase Angle \", phi)),\n        col.main = \"blue\")\naxis(1, at = c(-pi, -pi/2, 0, pi/2, pi),\n     labels = expression(-pi, -pi/2, 0, pi/2, pi))\n\n\n## How to combine \"math\" and numeric variables :\nplot(1:10, type=\"n\", xlab=\"\", ylab=\"\", main = \"plot math & numbers\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "postscript",
 "category": "grDevicesパッケージ",
 "syntax": "postscript(file = if(onefile) \"Rplots.ps\" else \"Rplot%03d.ps\", onefile, family, title, fonts, encoding, bg, fg, width, height, horizontal, pointsize, paper, pagecentre, print.it, command, colormodel, useKerning, fillOddEven)",
 "description": "grDevices パッケージの関数で、公式見出しは「PostScript Graphics」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\n# open the file \"foo.ps\" for graphics output\npostscript(\"foo.ps\")\n# produce the desired graph(s)\ndev.off()              # turn off the postscript device\n\n## On Unix-alikes only:\npostscript(\"|lp -dlw\")\n# produce the desired graph(s)\ndev.off()              # plot will appear on printer\n\n## On Windows:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".ps.prolog",
 "category": "grDevicesパッケージ",
 "syntax": "postscript(file = if(onefile) \"Rplots.ps\" else \"Rplot%03d.ps\", onefile, family, title, fonts, encoding, bg, fg, width, height, horizontal, pointsize, paper, pagecentre, print.it, command, colormodel, useKerning, fillOddEven)",
 "description": "grDevices パッケージの関数で、公式見出しは「PostScript Graphics」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\n# open the file \"foo.ps\" for graphics output\npostscript(\"foo.ps\")\n# produce the desired graph(s)\ndev.off()              # turn off the postscript device\n\n## On Unix-alikes only:\npostscript(\"|lp -dlw\")\n# produce the desired graph(s)\ndev.off()              # plot will appear on printer\n\n## On Windows:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "postscriptFonts",
 "category": "grDevicesパッケージ",
 "syntax": "postscriptFonts(...) pdfFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「PostScript and PDF Font Families」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "postscriptFonts()\n## This duplicates \"ComputerModernItalic\".\nCMitalic <- Type1Font(\"ComputerModern2\",\n                      c(\"CM_regular_10.afm\", \"CM_boldx_10.afm\",\n                        \"cmti10.afm\", \"cmbxti10.afm\",\n                         \"CM_symbol_10.afm\"),\n                      encoding = \"TeXtext.enc\")\npostscriptFonts(CMitalic = CMitalic)\n\n## A CID font for Japanese using a different CMap and\n## corresponding cmapEncoding.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pdfFonts",
 "category": "grDevicesパッケージ",
 "syntax": "postscriptFonts(...) pdfFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「PostScript and PDF Font Families」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "postscriptFonts()\n## This duplicates \"ComputerModernItalic\".\nCMitalic <- Type1Font(\"ComputerModern2\",\n                      c(\"CM_regular_10.afm\", \"CM_boldx_10.afm\",\n                        \"cmti10.afm\", \"cmbxti10.afm\",\n                         \"CM_symbol_10.afm\"),\n                      encoding = \"TeXtext.enc\")\npostscriptFonts(CMitalic = CMitalic)\n\n## A CID font for Japanese using a different CMap and\n## corresponding cmapEncoding.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pretty.Date",
 "category": "grDevicesパッケージ",
 "syntax": "prettyDate(x, n = 5, min.n = n %/% 2, sep = \" \", ...) prettyPOSIXt(x, n = 5, min.n = n %/% 2, sep = \" \", ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Pretty Breakpoints for Date-Time Classes」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## time-dependent ==> ignore diffs:\n## IGNORE_RDIFF_BEGIN\npretty(Sys.Date())\npretty(Sys.time(), n = 10)\n## IGNORE_RDIFF_END\n\npretty(as.Date(\"2000-03-01\")) # R 1.0.0 came in a leap year\n\n## time ranges in diverse scales:% also in ../../../../tests/reg-tests-1c.R\nrequire(stats)\nsteps <- setNames(,\n    c(\"10 secs\", \"1 min\", \"5 mins\", \"30 mins\", \"6 hours\", \"12 hours\",\n      \"1 DSTday\", \"2 weeks\", \"1 month\", \"6 months\", \"1 year\",\n      \"10 years\", \"50 years\", \"1000 years\"))\nx <- as.POSIXct(\"2002-02-02 02:02\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pretty.POSIXt",
 "category": "grDevicesパッケージ",
 "syntax": "prettyDate(x, n = 5, min.n = n %/% 2, sep = \" \", ...) prettyPOSIXt(x, n = 5, min.n = n %/% 2, sep = \" \", ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Pretty Breakpoints for Date-Time Classes」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## time-dependent ==> ignore diffs:\n## IGNORE_RDIFF_BEGIN\npretty(Sys.Date())\npretty(Sys.time(), n = 10)\n## IGNORE_RDIFF_END\n\npretty(as.Date(\"2000-03-01\")) # R 1.0.0 came in a leap year\n\n## time ranges in diverse scales:% also in ../../../../tests/reg-tests-1c.R\nrequire(stats)\nsteps <- setNames(,\n    c(\"10 secs\", \"1 min\", \"5 mins\", \"30 mins\", \"6 hours\", \"12 hours\",\n      \"1 DSTday\", \"2 weeks\", \"1 month\", \"6 months\", \"1 year\",\n      \"10 years\", \"50 years\", \"1000 years\"))\nx <- as.POSIXct(\"2002-02-02 02:02\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ps.options",
 "category": "grDevicesパッケージ",
 "syntax": "ps.options(..., reset = FALSE, override.check = FALSE) setEPS(...) setPS(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Auxiliary Function to Set/View Defaults for Arguments of postscript」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "ps.options(bg = \"pink\")\nutils::str(ps.options())\n\n### ---- error checking of arguments: ----\nps.options(width = 0:12, onefile = 0, bg = pi)\n# override the check for 'width', but not 'bg':\nps.options(width = 0:12, bg = pi, override.check = c(TRUE,FALSE))\nutils::str(ps.options())\nps.options(reset = TRUE) # back to factory-fresh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setEPS",
 "category": "grDevicesパッケージ",
 "syntax": "ps.options(..., reset = FALSE, override.check = FALSE) setEPS(...) setPS(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Auxiliary Function to Set/View Defaults for Arguments of postscript」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "ps.options(bg = \"pink\")\nutils::str(ps.options())\n\n### ---- error checking of arguments: ----\nps.options(width = 0:12, onefile = 0, bg = pi)\n# override the check for 'width', but not 'bg':\nps.options(width = 0:12, bg = pi, override.check = c(TRUE,FALSE))\nutils::str(ps.options())\nps.options(reset = TRUE) # back to factory-fresh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setPS",
 "category": "grDevicesパッケージ",
 "syntax": "ps.options(..., reset = FALSE, override.check = FALSE) setEPS(...) setPS(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Auxiliary Function to Set/View Defaults for Arguments of postscript」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "ps.options(bg = \"pink\")\nutils::str(ps.options())\n\n### ---- error checking of arguments: ----\nps.options(width = 0:12, onefile = 0, bg = pi)\n# override the check for 'width', but not 'bg':\nps.options(width = 0:12, bg = pi, override.check = c(TRUE,FALSE))\nutils::str(ps.options())\nps.options(reset = TRUE) # back to factory-fresh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quartz",
 "category": "grDevicesパッケージ",
 "syntax": "quartz(title, width, height, pointsize, family, antialias, type, file = NULL, bg, canvas, dpi) quartz.options(..., reset = FALSE) quartz.save(file, type = \"png\", device = dev.cur(), dpi = 100, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「macOS Quartz Device」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## Only on a Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::quartz.options(width = 8, height = 6,\n                                                pointsize = 10))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quartz.options",
 "category": "grDevicesパッケージ",
 "syntax": "quartz(title, width, height, pointsize, family, antialias, type, file = NULL, bg, canvas, dpi) quartz.options(..., reset = FALSE) quartz.save(file, type = \"png\", device = dev.cur(), dpi = 100, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「macOS Quartz Device」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## Only on a Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::quartz.options(width = 8, height = 6,\n                                                pointsize = 10))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quartz.save",
 "category": "grDevicesパッケージ",
 "syntax": "quartz(title, width, height, pointsize, family, antialias, type, file = NULL, bg, canvas, dpi) quartz.options(..., reset = FALSE) quartz.save(file, type = \"png\", device = dev.cur(), dpi = 100, ...)",
 "description": "grDevices パッケージの関数で、公式見出しは「macOS Quartz Device」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## Only on a Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::quartz.options(width = 8, height = 6,\n                                                pointsize = 10))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quartzFont",
 "category": "grDevicesパッケージ",
 "syntax": "quartzFont(family) quartzFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Quartz Fonts Setup」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "if(.Platform$OS.type == \"unix\") { # includes Mac\n\n utils::str( quartzFonts() ) # a list(serif = .., sans = .., mono = ..)\n quartzFonts(\"mono\") # the list(mono = ..) sublist of quartzFonts()\n\n  ## for East Asian locales you can use something like\n  quartzFonts(sans = quartzFont(rep(\"AppleGothic\", 4)),\n\t      serif = quartzFont(rep(\"AppleMyungjp\", 4)))\n  ## since the default fonts may well not have the glyphs needed\n\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quartzFonts",
 "category": "grDevicesパッケージ",
 "syntax": "quartzFont(family) quartzFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Quartz Fonts Setup」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "if(.Platform$OS.type == \"unix\") { # includes Mac\n\n utils::str( quartzFonts() ) # a list(serif = .., sans = .., mono = ..)\n quartzFonts(\"mono\") # the list(mono = ..) sublist of quartzFonts()\n\n  ## for East Asian locales you can use something like\n  quartzFonts(sans = quartzFont(rep(\"AppleGothic\", 4)),\n\t      serif = quartzFont(rep(\"AppleMyungjp\", 4)))\n  ## since the default fonts may well not have the glyphs needed\n\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recordGraphics",
 "category": "grDevicesパッケージ",
 "syntax": "recordGraphics(expr, list, env)",
 "description": "grDevices パッケージの関数で、公式見出しは「Record Graphics Operations」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "require(graphics)\n\nplot(1:10)\n# This rectangle remains 1inch wide when the device is resized\nrecordGraphics(\n  {\n    rect(4, 2,\n         4 + diff(par(\"usr\")[1:2])/par(\"pin\")[1], 3)\n  },\n  list(),\n  getNamespace(\"graphics\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "replayPlot",
 "category": "grDevicesパッケージ",
 "syntax": "recordPlot(load=NULL, attach=NULL) replayPlot(x, reloadPkgs=FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Record and Replay Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "replayPlot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recordPlot",
 "category": "grDevicesパッケージ",
 "syntax": "recordPlot(load=NULL, attach=NULL) replayPlot(x, reloadPkgs=FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Record and Replay Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "recordPlot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.recordedplot",
 "category": "grDevicesパッケージ",
 "syntax": "recordPlot(load=NULL, attach=NULL) replayPlot(x, reloadPkgs=FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Record and Replay Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "print.recordedplot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rgb",
 "category": "grDevicesパッケージ",
 "syntax": "rgb(red, green, blue, alpha, names = NULL, maxColorValue = 1)",
 "description": "赤・緑・青の成分から色の16進文字列を作ります。",
 "example": "rgb(1, 0, 0)",
 "caution": "成分は 0〜1（maxColorValue 指定時はその尺度）で、範囲外の値を渡すとエラーになります。alpha で不透明度も指定できます。",
 "status": "supported"
},
 {
 "name": "rgb2hsv",
 "category": "grDevicesパッケージ",
 "syntax": "rgb2hsv(r, g = NULL, b = NULL, maxColorValue = 255)",
 "description": "RGB 成分（行列または r, g, b）を HSV 成分行列へ変換します。",
 "example": "rgb2hsv(255, 0, 0)",
 "caution": "入力は maxColorValue（既定 255）尺度で、出力の h／s／v は 0〜1 です。",
 "status": "supported"
},
 {
 "name": "trans3d",
 "category": "grDevicesパッケージ",
 "syntax": "trans3d(x, y, z, pmat, continuous = FALSE, verbose = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「3D to 2D Transformation for Perspective Plots」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## See  help(persp) {after attaching the 'graphics' package}\n##      -----------\n\n## Example for 'continuous = TRUE' (vs default):\nrequire(graphics)\nx <- -10:10/10 # [-1, 1]\ny <- -16:16/16 # [-1, 1] ==> z = fxy := outer(x,y) is also in [-1,1]\n\np <- persp(x, y, fxy <- outer(x,y), phi = 20, theta = 15, r = 3, ltheta = -75,\n           shade = 0.8, col = \"green3\", ticktype = \"detailed\")\n## 5 axis-parallel auxiliary lines in x-y  and y-z planes :\nlines(trans3d(-.5 , y=-1:1, z=min(fxy),  pmat=p), lty=2)\nlines(trans3d(  0 , y=-1:1, z=min(fxy),  pmat=p), lty=2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Type1Font",
 "category": "grDevicesパッケージ",
 "syntax": "Type1Font(family, metrics, encoding = \"default\") CIDFont(family, cmap, cmapEncoding, pdfresource = \"\")",
 "description": "grDevices パッケージの関数で、公式見出しは「Type 1 and CID Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## This duplicates \"ComputerModernItalic\".\nCMitalic <- Type1Font(\"ComputerModern2\",\n                      c(\"CM_regular_10.afm\", \"CM_boldx_10.afm\",\n                        \"cmti10.afm\", \"cmbxti10.afm\",\n                        \"CM_symbol_10.afm\"),\n                      encoding = \"TeXtext.enc\")\n\n\n## This could be used by\npostscript(family = CMitalic)\n## or\npostscriptFonts(CMitalic = CMitalic)  # once in a session\npostscript(family = \"CMitalic\", encoding = \"TeXtext.enc\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CIDFont",
 "category": "grDevicesパッケージ",
 "syntax": "Type1Font(family, metrics, encoding = \"default\") CIDFont(family, cmap, cmapEncoding, pdfresource = \"\")",
 "description": "grDevices パッケージの関数で、公式見出しは「Type 1 and CID Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## This duplicates \"ComputerModernItalic\".\nCMitalic <- Type1Font(\"ComputerModern2\",\n                      c(\"CM_regular_10.afm\", \"CM_boldx_10.afm\",\n                        \"cmti10.afm\", \"cmbxti10.afm\",\n                        \"CM_symbol_10.afm\"),\n                      encoding = \"TeXtext.enc\")\n\n\n## This could be used by\npostscript(family = CMitalic)\n## or\npostscriptFonts(CMitalic = CMitalic)  # once in a session\npostscript(family = \"CMitalic\", encoding = \"TeXtext.enc\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "windows.options",
 "category": "grDevicesパッケージ",
 "syntax": "windows.options(..., reset = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Auxiliary Function to Set/View Defaults for Arguments of windows()」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...)\n            grDevices::windows.options(width = 8, height = 6,\n                                       xpos = 0, pointsize = 10,\n                                       bitmap.aa.win = \"cleartype\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "windows",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "win.graph",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "win.metafile",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "win.print",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.SavedPlots",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[.SavedPlots",
 "category": "grDevicesパッケージ",
 "syntax": "windows(width, height, pointsize, record, rescale, xpinch, ypinch, bg, canvas, gamma, xpos, ypos, buffered, title, restoreConsole, clickToConfirm, fillOddEven, family, antialias) win.graph(width, height, pointsize) win.metafile(filename = \"\", width = 7, height = 7, pointsize = 12, family, restoreConsole = TRUE, xpinch = NA_real_, ypinch = NA_real_) win.print(width = 7, height = 7, pointsize = 12, printer = \"\", family, antialias, restoreConsole = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Graphics Devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## A series of plots written to a sequence of metafiles\nif(.Platform$OS.type == \"windows\")\n   win.metafile(\"Rplot%02d.wmf\", pointsize = 10)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "windowsFont",
 "category": "grDevicesパッケージ",
 "syntax": "windowsFont(family) windowsFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "if(.Platform$OS.type == \"windows\") withAutoprint({\n  windowsFonts()\n  windowsFonts(\"mono\")\n})\n## set up for Japanese: needs the fonts installed\nwindows()  # make sure we have the right device type (available on Windows only)\nSys.setlocale(\"LC_ALL\", \"ja\")\nwindowsFonts(JP1 = windowsFont(\"MS Mincho\"),\n             JP2 = windowsFont(\"MS Gothic\"),\n             JP3 = windowsFont(\"Arial Unicode MS\"))\nplot(1:10)\ntext(5, 2, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP1\")\ntext(7, 2, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP1\", font = 2)\ntext(5, 1.5, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP2\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "windowsFonts",
 "category": "grDevicesパッケージ",
 "syntax": "windowsFont(family) windowsFonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「Windows Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "if(.Platform$OS.type == \"windows\") withAutoprint({\n  windowsFonts()\n  windowsFonts(\"mono\")\n})\n## set up for Japanese: needs the fonts installed\nwindows()  # make sure we have the right device type (available on Windows only)\nSys.setlocale(\"LC_ALL\", \"ja\")\nwindowsFonts(JP1 = windowsFont(\"MS Mincho\"),\n             JP2 = windowsFont(\"MS Gothic\"),\n             JP3 = windowsFont(\"Arial Unicode MS\"))\nplot(1:10)\ntext(5, 2, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP1\")\ntext(7, 2, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP1\", font = 2)\ntext(5, 1.5, \"\\u{4E10}\\u{4E00}\\u{4E01}\", family = \"JP2\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "x11",
 "category": "grDevicesパッケージ",
 "syntax": "X11(display = \"\", width, height, pointsize, gamma, bg, canvas, fonts, family, xpos, ypos, title, type, antialias, symbolfamily) X11.options(..., reset = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「X Window System Graphics (X11)」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "if(.Platform$OS.type == \"unix\") { # Only on unix-alikes, possibly Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::X11.options(width = 8, height = 6, xpos = 0,\n                                             pointsize = 10))\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "X11",
 "category": "grDevicesパッケージ",
 "syntax": "X11(display = \"\", width, height, pointsize, gamma, bg, canvas, fonts, family, xpos, ypos, title, type, antialias, symbolfamily) X11.options(..., reset = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「X Window System Graphics (X11)」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "if(.Platform$OS.type == \"unix\") { # Only on unix-alikes, possibly Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::X11.options(width = 8, height = 6, xpos = 0,\n                                             pointsize = 10))\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "X11.options",
 "category": "grDevicesパッケージ",
 "syntax": "X11(display = \"\", width, height, pointsize, gamma, bg, canvas, fonts, family, xpos, ypos, title, type, antialias, symbolfamily) X11.options(..., reset = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「X Window System Graphics (X11)」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "if(.Platform$OS.type == \"unix\") { # Only on unix-alikes, possibly Mac,\n## put something like this is your .Rprofile to customize the defaults\nsetHook(packageEvent(\"grDevices\", \"onLoad\"),\n        function(...) grDevices::X11.options(width = 8, height = 6, xpos = 0,\n                                             pointsize = 10))\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "X11Font",
 "category": "grDevicesパッケージ",
 "syntax": "X11Font(font) X11Fonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「X11 Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## IGNORE_RDIFF_BEGIN\nif(capabilities()[[\"X11\"]]) withAutoprint({\nX11Fonts()\nX11Fonts(\"mono\")\nutopia <- X11Font(\"-*-utopia-*-*-*-*-*-*-*-*-*-*-*-*\")\nX11Fonts(utopia = utopia)\n})\n## IGNORE_RDIFF_END",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "X11Fonts",
 "category": "grDevicesパッケージ",
 "syntax": "X11Font(font) X11Fonts(...)",
 "description": "grDevices パッケージの関数で、公式見出しは「X11 Fonts」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## IGNORE_RDIFF_BEGIN\nif(capabilities()[[\"X11\"]]) withAutoprint({\nX11Fonts()\nX11Fonts(\"mono\")\nutopia <- X11Font(\"-*-utopia-*-*-*-*-*-*-*-*-*-*-*-*\")\nX11Fonts(utopia = utopia)\n})\n## IGNORE_RDIFF_END",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xfig",
 "category": "grDevicesパッケージ",
 "syntax": "xfig(file = if(onefile) \"Rplots.fig\" else \"Rplot%03d.fig\", onefile = FALSE, encoding = \"none\", paper = \"default\", horizontal = TRUE, width = 0, height = 0, family = \"Helvetica\", pointsize = 12, bg = \"transparent\", fg = \"black\", pagecentre = TRUE, defaultfont = FALSE, textspecial = FALSE)",
 "description": "grDevices パッケージの関数で、公式見出しは「XFig Graphics Device」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "xfig",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xy.coords",
 "category": "grDevicesパッケージ",
 "syntax": "xy.coords(x, y = NULL, xlab = NULL, ylab = NULL, log = NULL, recycle = FALSE, setLab = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Extracting Plotting Structures」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "ff <- stats::fft(1:9)\nxy.coords(ff)\nxy.coords(ff, xlab = \"fft\") # labels \"Re(fft)\",  \"Im(fft)\"\n\nstopifnot(identical(xy.coords(ff, xlab = \"fft\"),\n                    xy.coords(ff, ylab = \"fft\")))\nxy.labs <- function(...) xy.coords(...)[c(\"xlab\",\"ylab\")]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyTable",
 "category": "grDevicesパッケージ",
 "syntax": "xyTable(x, y = NULL, digits)",
 "description": "grDevices パッケージの関数で、公式見出しは「Multiplicities of (x,y) Points, e.g., for a Sunflower Plot」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "xyTable(iris[, 3:4], digits = 6)\n\n## Discretized uncorrelated Gaussian:\nset.seed(1)\nrequire(stats)\nxy <- data.frame(x = round(sort(rnorm(100))), y = rnorm(100))\nxyTable(xy, digits = 1)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyz.coords",
 "category": "grDevicesパッケージ",
 "syntax": "xyz.coords(x, y = NULL, z = NULL, xlab = NULL, ylab = NULL, zlab = NULL, log = NULL, recycle = FALSE, setLab = TRUE)",
 "description": "grDevices パッケージの関数で、公式見出しは「Extracting Plotting Structures」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "xyz.coords(data.frame(10*1:9, -4), y = NULL, z = NULL)\n\nxyz.coords(1:5, stats::fft(1:5), z = NULL, xlab = \"X\", ylab = \"Y\")\n\ny <- 2 * (x2 <- 10 + (x1 <- 1:10))\nxyz.coords(y ~ x1 + x2, y = NULL, z = NULL)\n\nxyz.coords(data.frame(x = -1:9, y = 2:12, z = 3:13), y = NULL, z = NULL,\n           log = \"xy\")\n##> Warning message: 2 x values <= 0 omitted ...\n## Suppress this specific warning:\nsuppressWarnings(xyz.coords(x = -1:9, y = 2:12, z = 3:13, log = \"xy\"),\n                 classes = \"log_le_0\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "png",
 "category": "grDevicesパッケージ",
 "syntax": "bmp(filename = \"Rplot%03d.bmp\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) jpeg(filename = \"Rplot%03d.jpeg\", width = 480, height = 480, units = \"px\", pointsize = 12, quality = 75, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) png(filename = \"Rplot%03d.png\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"cairo-png\", ...",
 "description": "grDevices パッケージの関数で、公式見出しは「BMP, JPEG, PNG and TIFF graphics devices」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## these examples will work only if the devices are available\n## and cairo or an X11 display or a macOS display is available.\n\n## copy current plot to a (large) PNG file\ndev.print(png, file = \"myplot.png\", width = 1024, height = 768)\n\npng(file = \"myplot.png\", bg = \"transparent\")\nplot(1:10)\nrect(1, 5, 3, 7, col = \"white\")\ndev.off()\n\n## will make myplot1.jpeg and myplot2.jpeg\njpeg(file = \"myplot%d.jpeg\")\nexample(rect)\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "jpeg",
 "category": "grDevicesパッケージ",
 "syntax": "bmp(filename = \"Rplot%03d.bmp\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) jpeg(filename = \"Rplot%03d.jpeg\", width = 480, height = 480, units = \"px\", pointsize = 12, quality = 75, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) png(filename = \"Rplot%03d.png\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"cairo-png\", ...",
 "description": "grDevices パッケージの関数で、公式見出しは「BMP, JPEG, PNG and TIFF graphics devices」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## these examples will work only if the devices are available\n## and cairo or an X11 display or a macOS display is available.\n\n## copy current plot to a (large) PNG file\ndev.print(png, file = \"myplot.png\", width = 1024, height = 768)\n\npng(file = \"myplot.png\", bg = \"transparent\")\nplot(1:10)\nrect(1, 5, 3, 7, col = \"white\")\ndev.off()\n\n## will make myplot1.jpeg and myplot2.jpeg\njpeg(file = \"myplot%d.jpeg\")\nexample(rect)\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tiff",
 "category": "grDevicesパッケージ",
 "syntax": "bmp(filename = \"Rplot%03d.bmp\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) jpeg(filename = \"Rplot%03d.jpeg\", width = 480, height = 480, units = \"px\", pointsize = 12, quality = 75, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) png(filename = \"Rplot%03d.png\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"cairo-png\", ...",
 "description": "grDevices パッケージの関数で、公式見出しは「BMP, JPEG, PNG and TIFF graphics devices」です。【未対応の理由】描画デバイスを開くため、ホスト環境に依存し値モデルで表せないため",
 "example": "## these examples will work only if the devices are available\n## and cairo or an X11 display or a macOS display is available.\n\n## copy current plot to a (large) PNG file\ndev.print(png, file = \"myplot.png\", width = 1024, height = 768)\n\npng(file = \"myplot.png\", bg = \"transparent\")\nplot(1:10)\nrect(1, 5, 3, 7, col = \"white\")\ndev.off()\n\n## will make myplot1.jpeg and myplot2.jpeg\njpeg(file = \"myplot%d.jpeg\")\nexample(rect)\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bmp",
 "category": "grDevicesパッケージ",
 "syntax": "bmp(filename = \"Rplot%03d.bmp\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) jpeg(filename = \"Rplot%03d.jpeg\", width = 480, height = 480, units = \"px\", pointsize = 12, quality = 75, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"Xlib\", \"quartz\"), antialias) png(filename = \"Rplot%03d.png\", width = 480, height = 480, units = \"px\", pointsize = 12, bg = \"white\", res = NA, ..., type = c(\"cairo\", \"cairo-png\", ...",
 "description": "grDevices パッケージの関数で、公式見出しは「BMP, JPEG, PNG and TIFF graphics devices」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "## these examples will work only if the devices are available\n## and cairo or an X11 display or a macOS display is available.\n\n## copy current plot to a (large) PNG file\ndev.print(png, file = \"myplot.png\", width = 1024, height = 768)\n\npng(file = \"myplot.png\", bg = \"transparent\")\nplot(1:10)\nrect(1, 5, 3, 7, col = \"white\")\ndev.off()\n\n## will make myplot1.jpeg and myplot2.jpeg\njpeg(file = \"myplot%d.jpeg\")\nexample(rect)\ndev.off()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "savePlot",
 "category": "grDevicesパッケージ",
 "syntax": "savePlot(filename = paste0(\"Rplot.\", type), type = c(\"png\", \"jpeg\", \"tiff\", \"bmp\"), device = dev.cur())",
 "description": "grDevices パッケージの関数で、公式見出しは「Save Cairo X11 Plot to File」です。【未対応の理由】グラフィックスデバイスやホストのグラフィックス機能に依存するため",
 "example": "savePlot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "add_datalist",
 "category": "toolsパッケージ",
 "syntax": "add_datalist(pkgpath, force = FALSE, small.size = 1024^2)",
 "description": "tools パッケージの関数で、公式見出しは「Add a datalist File to a Source Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "add_datalist",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assertCondition",
 "category": "toolsパッケージ",
 "syntax": "assertError(expr, classes = \"error\", verbose = FALSE) assertWarning(expr, classes = \"warning\", verbose = FALSE) assertCondition(expr, ..., .exprString = , verbose = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Asserting Error Conditions」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "  assertError(sqrt(\"abc\"))\n  assertWarning(matrix(1:8, 4,3))\n\n  assertCondition( \"\"-1 ) # ok, any condition would satisfy this\n\ntry( assertCondition(sqrt(2), \"warning\") )\n## .. Failed to get warning in evaluating sqrt(2)\n     assertCondition(sqrt(\"abc\"), \"error\")   # ok\ntry( assertCondition(sqrt(\"abc\"), \"warning\") )# -> error: had no warning\n     assertCondition(sqrt(\"abc\"), \"error\")\n  ## identical to assertError() call above\n\nassertCondition(matrix(1:5, 2,3), \"warning\")\ntry( assertCondition(matrix(1:8, 4,3), \"error\") )\n## .. Failed to get expected error ....\n\n## either warning or worse:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assertWarning",
 "category": "toolsパッケージ",
 "syntax": "assertError(expr, classes = \"error\", verbose = FALSE) assertWarning(expr, classes = \"warning\", verbose = FALSE) assertCondition(expr, ..., .exprString = , verbose = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Asserting Error Conditions」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "  assertError(sqrt(\"abc\"))\n  assertWarning(matrix(1:8, 4,3))\n\n  assertCondition( \"\"-1 ) # ok, any condition would satisfy this\n\ntry( assertCondition(sqrt(2), \"warning\") )\n## .. Failed to get warning in evaluating sqrt(2)\n     assertCondition(sqrt(\"abc\"), \"error\")   # ok\ntry( assertCondition(sqrt(\"abc\"), \"warning\") )# -> error: had no warning\n     assertCondition(sqrt(\"abc\"), \"error\")\n  ## identical to assertError() call above\n\nassertCondition(matrix(1:5, 2,3), \"warning\")\ntry( assertCondition(matrix(1:8, 4,3), \"error\") )\n## .. Failed to get expected error ....\n\n## either warning or worse:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assertError",
 "category": "toolsパッケージ",
 "syntax": "assertError(expr, classes = \"error\", verbose = FALSE) assertWarning(expr, classes = \"warning\", verbose = FALSE) assertCondition(expr, ..., .exprString = , verbose = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Asserting Error Conditions」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "  assertError(sqrt(\"abc\"))\n  assertWarning(matrix(1:8, 4,3))\n\n  assertCondition( \"\"-1 ) # ok, any condition would satisfy this\n\ntry( assertCondition(sqrt(2), \"warning\") )\n## .. Failed to get warning in evaluating sqrt(2)\n     assertCondition(sqrt(\"abc\"), \"error\")   # ok\ntry( assertCondition(sqrt(\"abc\"), \"warning\") )# -> error: had no warning\n     assertCondition(sqrt(\"abc\"), \"error\")\n  ## identical to assertError() call above\n\nassertCondition(matrix(1:5, 2,3), \"warning\")\ntry( assertCondition(matrix(1:8, 4,3), \"error\") )\n## .. Failed to get expected error ....\n\n## either warning or worse:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bibstyle",
 "category": "toolsパッケージ",
 "syntax": "bibstyle(style, envir, ..., .init = FALSE, .default = TRUE) getBibstyle(all = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Select or Define a Bibliography Style」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "options(useFancyQuotes = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getBibstyle",
 "category": "toolsパッケージ",
 "syntax": "bibstyle(style, envir, ..., .init = FALSE, .default = TRUE) getBibstyle(all = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Select or Define a Bibliography Style」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "options(useFancyQuotes = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "buildVignette",
 "category": "toolsパッケージ",
 "syntax": "buildVignette(file, dir = \".\", weave = TRUE, latex = TRUE, tangle = TRUE, quiet = TRUE, clean = TRUE, keep = character(), engine = NULL, buildPkg = NULL, encoding, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Build One Vignette」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "buildVignette",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "buildVignettes",
 "category": "toolsパッケージ",
 "syntax": "buildVignettes(package, dir, lib.loc = NULL, quiet = TRUE, clean = TRUE, tangle = FALSE, skip = NULL, ser_elibs = NULL) pkgVignettes(package, dir, subdirs = NULL, lib.loc = NULL, output = FALSE, source = FALSE, check = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「List and Build Package Vignettes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "gVigns <- pkgVignettes(\"grid\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pkgVignettes",
 "category": "toolsパッケージ",
 "syntax": "buildVignettes(package, dir, lib.loc = NULL, quiet = TRUE, clean = TRUE, tangle = FALSE, skip = NULL, ser_elibs = NULL) pkgVignettes(package, dir, subdirs = NULL, lib.loc = NULL, output = FALSE, source = FALSE, check = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「List and Build Package Vignettes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "gVigns <- pkgVignettes(\"grid\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Adobe_glyphs",
 "category": "toolsパッケージ",
 "syntax": "charset_to_Unicode Adobe_glyphs",
 "description": "tools パッケージの関数で、公式見出しは「Conversion Tables between Character Sets」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## find Adobe names for ISOLatin2 chars.\nlatin2 <- charset_to_Unicode[, \"ISOLatin2\"]\naUnicode <- as.hexmode(paste0(\"0x\", Adobe_glyphs$unicode))\nkeep <- aUnicode %in% latin2\naUnicode <- aUnicode[keep]\naAdobe <- Adobe_glyphs[keep, 1]\n## first match\naLatin2 <- aAdobe[match(latin2, aUnicode)]\n## all matches\nbLatin2 <- lapply(1:256, function(x) aAdobe[aUnicode == latin2[x]])\nformat(bLatin2, justify = \"none\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "charset_to_Unicode",
 "category": "toolsパッケージ",
 "syntax": "charset_to_Unicode Adobe_glyphs",
 "description": "tools パッケージの関数で、公式見出しは「Conversion Tables between Character Sets」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## find Adobe names for ISOLatin2 chars.\nlatin2 <- charset_to_Unicode[, \"ISOLatin2\"]\naUnicode <- as.hexmode(paste0(\"0x\", Adobe_glyphs$unicode))\nkeep <- aUnicode %in% latin2\naUnicode <- aUnicode[keep]\naAdobe <- Adobe_glyphs[keep, 1]\n## first match\naLatin2 <- aAdobe[match(latin2, aUnicode)]\n## all matches\nbLatin2 <- lapply(1:256, function(x) aAdobe[aUnicode == latin2[x]])\nformat(bLatin2, justify = \"none\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "check_packages_in_dir",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summarize_check_packages_in_dir_depends",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summarize_check_packages_in_dir_results",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summarize_check_packages_in_dir_timings",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "check_packages_in_dir_changes",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "check_packages_in_dir_details",
 "category": "toolsパッケージ",
 "syntax": "check_packages_in_dir(dir, pfiles = Sys.glob(\"*.tar.gz\"), check_args = character(), check_args_db = list(), reverse = NULL, check_env = character(), xvfb = FALSE, Ncpus = getOption(\"Ncpus\", 1L), clean = TRUE, ...) summarize_check_packages_in_dir_results(dir, all = TRUE, full = FALSE, ...) summarize_check_packages_in_dir_timings(dir, all = FALSE, full = FALSE) summarize_check_packages_in_dir_depends(dir, all = FALSE, which = c(\"Depends\", \"Imports\", \"LinkingTo\")) check_packages_in_dir_changes(d...",
 "description": "tools パッケージの関数で、公式見出しは「Check Source Packages and Their Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Check packages in dir without reverse dependencies:\ncheck_packages_in_dir(dir)\n## Check packages in dir and their reverse dependencies using the\n## defaults (all repositories in getOption(\"repos\"), all \"strong\"\n## reverse dependencies, no recursive reverse dependencies):\ncheck_packages_in_dir(dir, reverse = list())\n## Check packages in dir with their reverse dependencies from CRAN,\n## using all strong reverse dependencies and reverse suggests:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkFF",
 "category": "toolsパッケージ",
 "syntax": "checkFF(package, dir, file, lib.loc = NULL, registration = FALSE, check_DUP = FALSE, verbose = getOption(\"verbose\"))",
 "description": "tools パッケージの関数で、公式見出しは「Check Foreign Function Calls」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": " # order is pretty much random\ncheckFF(package = \"stats\", verbose = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkFF",
 "category": "toolsパッケージ",
 "syntax": "checkFF(package, dir, file, lib.loc = NULL, registration = FALSE, check_DUP = FALSE, verbose = getOption(\"verbose\"))",
 "description": "tools パッケージの関数で、公式見出しは「Check Foreign Function Calls」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": " # order is pretty much random\ncheckFF(package = \"stats\", verbose = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkMD5sums",
 "category": "toolsパッケージ",
 "syntax": "checkMD5sums(package, dir)",
 "description": "tools パッケージの関数で、公式見出しは「Check and Create MD5 Checksum Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkMD5sums",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkPoFile",
 "category": "toolsパッケージ",
 "syntax": "checkPoFile(f, strictPlural = FALSE) checkPoFiles(language, dir = \".\")",
 "description": "tools パッケージの関数で、公式見出しは「Check Translation Files for Inconsistent Format Strings」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkPoFiles(\"de\", \"/path/to/R/src/directory\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkPoFiles",
 "category": "toolsパッケージ",
 "syntax": "checkPoFile(f, strictPlural = FALSE) checkPoFiles(language, dir = \".\")",
 "description": "tools パッケージの関数で、公式見出しは「Check Translation Files for Inconsistent Format Strings」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkPoFiles(\"de\", \"/path/to/R/src/directory\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkRd",
 "category": "toolsパッケージ",
 "syntax": "checkRd(Rd, defines = .Platform$OS.type, stages = \"render\", unknownOK = TRUE, listOK = TRUE, ..., def_enc = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Check an Rd Object」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkRd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkRdaFiles",
 "category": "toolsパッケージ",
 "syntax": "checkRdaFiles(paths) resaveRdaFiles(paths, compress = c(\"auto\", \"gzip\", \"bzip2\", \"xz\"), compression_level, version = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Report on Details of Saved Images or Re-saves them」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## from a package top-level source directory\npaths <- sort(Sys.glob(c(\"data/*.rda\", \"data/*.RData\")))\n(res <- checkRdaFiles(paths))\n## pick out some that may need attention\nbad <- is.na(res$ASCII) | res$ASCII | (res$size > 1e4 & res$compress == \"none\")\nres[bad, ]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resaveRdaFiles",
 "category": "toolsパッケージ",
 "syntax": "checkRdaFiles(paths) resaveRdaFiles(paths, compress = c(\"auto\", \"gzip\", \"bzip2\", \"xz\"), compression_level, version = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Report on Details of Saved Images or Re-saves them」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## from a package top-level source directory\npaths <- sort(Sys.glob(c(\"data/*.rda\", \"data/*.RData\")))\n(res <- checkRdaFiles(paths))\n## pick out some that may need attention\nbad <- is.na(res$ASCII) | res$ASCII | (res$size > 1e4 & res$compress == \"none\")\nres[bad, ]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkTnF",
 "category": "toolsパッケージ",
 "syntax": "checkTnF(package, dir, file, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check R Packages or Code for T/F」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkTnF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkTnF",
 "category": "toolsパッケージ",
 "syntax": "checkTnF(package, dir, file, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check R Packages or Code for T/F」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkTnF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkVignettes",
 "category": "toolsパッケージ",
 "syntax": "checkVignettes(package, dir, lib.loc = NULL, tangle = TRUE, weave = TRUE, latex = FALSE, workdir = c(\"tmp\", \"src\", \"cur\"), keepfiles = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Check Package Vignettes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkVignettes",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkVignettes",
 "category": "toolsパッケージ",
 "syntax": "checkVignettes(package, dir, lib.loc = NULL, tangle = TRUE, weave = TRUE, latex = FALSE, workdir = c(\"tmp\", \"src\", \"cur\"), keepfiles = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Check Package Vignettes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkVignettes",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "codoc",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "codoc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "codocClasses",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "codocClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "codocData",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "codocData",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.codoc",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.codoc",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.codocClasses",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.codocClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.codocData",
 "category": "toolsパッケージ",
 "syntax": "codoc(package, dir, lib.loc = NULL, use.values = NULL, verbose = getOption(\"verbose\")) codocClasses(package, lib.loc = NULL) codocData(package, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Check Code/Documentation Consistency」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.codocData",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "compactPDF",
 "category": "toolsパッケージ",
 "syntax": "compactPDF(paths, qpdf = Sys.which(Sys.getenv(\"R_QPDF\", \"qpdf\")), gs_cmd = Sys.getenv(\"R_GSCMD\", \"\"), gs_quality = Sys.getenv(\"GS_QUALITY\", \"none\"), gs_extras = character(), verbose = FALSE) formatcompactPDF(x, ratio = 0.9, diff = 1e4, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Compact PDF Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "compactPDF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "format.compactPDF",
 "category": "toolsパッケージ",
 "syntax": "compactPDF(paths, qpdf = Sys.which(Sys.getenv(\"R_QPDF\", \"qpdf\")), gs_cmd = Sys.getenv(\"R_GSCMD\", \"\"), gs_quality = Sys.getenv(\"GS_QUALITY\", \"none\"), gs_extras = character(), verbose = FALSE) formatcompactPDF(x, ratio = 0.9, diff = 1e4, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Compact PDF Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "format.compactPDF",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CRAN_package_db",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CRAN_check_results",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CRAN_check_details",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CRAN_check_issues",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summarize_CRAN_check_status",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "R_CRAN_WEB",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "R_CRAN_SRC",
 "category": "toolsパッケージ",
 "syntax": "CRAN_package_db() CRAN_check_results(flavors = NULL) CRAN_check_details(flavors = NULL) CRAN_check_issues() summarize_CRAN_check_status(packages, results = NULL, details = NULL, issues = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「CRAN Package Repository Tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## This can be rather slow  with a non-local CRAN mirror\n## and might fail (slowly) without Internet access in that case.\n\nset.seed(11)  # but the packages chosen will change as soon as CRAN does.\npdb <- CRAN_package_db()\ndim(pdb)\n## DESCRIPTION fields included:\ncolnames(pdb)\n## Summarize publication dates:\nsummary(as.Date(pdb$Published))\n## Summarize numbers of packages according to maintainer:\nsummary(lengths(split(pdb$Package, pdb$Maintainer)))\n## Packages with 'LASSO' in their Description:\npdb$Package[grepl(\"LASSO\", pdb$Description)]\n\nresults <- CRAN_check_results()\n## Available variables:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "delimMatch",
 "category": "toolsパッケージ",
 "syntax": "delimMatch(x, delim = c(\"{\", \"}\"), syntax = \"Rd\")",
 "description": "tools パッケージの関数で、公式見出しは「Delimited Pattern Matching」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "x <- c(\"\\\\value{foo}\", \"function(bar)\")\ndelimMatch(x)\ndelimMatch(x, c(\"(\", \")\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dependsOnPkgs",
 "category": "toolsパッケージ",
 "syntax": "dependsOnPkgs(pkgs, dependencies = \"strong\", recursive = TRUE, lib.loc = NULL, installed = utils::installed.packages(lib.loc, fields = \"Enhances\"))",
 "description": "tools パッケージの関数で、公式見出しは「Find Reverse Dependencies」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## there are few dependencies in a vanilla R installation:\n## lattice may not be installed\ndependsOnPkgs(\"lattice\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "encoded_text_to_latex",
 "category": "toolsパッケージ",
 "syntax": "encoded_text_to_latex(x, encoding = c(\"latin1\", \"latin2\", \"latin9\", \"UTF-8\", \"utf8\"))",
 "description": "tools パッケージの関数で、公式見出しは「Translate non-ASCII Text to LaTeX Escapes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "x <- \"fa\\xE7ile\"\nencoded_text_to_latex(x, \"latin1\")\n\n## create a tex file to show the upper half of 8-bit charsets\nx <- rawToChar(as.raw(160:255), multiple = TRUE)\n(x <- matrix(x, ncol = 16, byrow = TRUE))\nxx <- x\nxx[] <- encoded_text_to_latex(x, \"latin1\") # or latin2 or latin9\nxx <- apply(xx, 1, paste, collapse = \"&\")\ncon <- file(\"test-encoding.tex\", \"w\")\nheader <- c(\n\"\\\\documentclass{article}\",\n\"\\\\usepackage[T1]{fontenc}\",\n\"\\\\usepackage{Rd}\",\n\"\\\\begin{document}\",\n\"\\\\HeaderA{test}{}{test}\",\n\"\\\\begin{Details}\\\\relax\",\n\"\\\\Tabular{cccccccccccccccc}{\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "file_ext",
 "category": "toolsパッケージ",
 "syntax": "file_ext(x)",
 "description": "ファイル名から拡張子を取り出します（tools パッケージ）。",
 "example": "file_ext(\"report.csv\")",
 "caution": "",
 "status": "supported"
},
 {
 "name": "file_path_as_absolute",
 "category": "toolsパッケージ",
 "syntax": "file_ext(x) file_path_as_absolute(x) file_path_sans_ext(x, compression = FALSE) list_files_with_exts(dir, exts, all.files = FALSE, full.names = TRUE) list_files_with_type(dir, type, all.files = FALSE, full.names = TRUE, OS_subdirs = .OStype())",
 "description": "tools パッケージの関数で、公式見出しは「File Utilities」です。【未対応の理由】ファイルシステム上の実パスへ解決する機能で、ホスト環境に依存するため",
 "example": "dir <- file.path(R.home(), \"library\", \"stats\")\nlist_files_with_exts(file.path(dir, \"demo\"), \"R\")\nlist_files_with_type(file.path(dir, \"demo\"), \"demo\") # the same\nfile_path_sans_ext(list.files(file.path(R.home(\"modules\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "file_path_sans_ext",
 "category": "toolsパッケージ",
 "syntax": "file_path_sans_ext(x, compression = FALSE)",
 "description": "ファイル名から拡張子を取り除いた部分を返します（tools パッケージ）。",
 "example": "file_path_sans_ext(\"report.csv\")",
 "caution": "",
 "status": "supported"
},
 {
 "name": "list_files_with_exts",
 "category": "toolsパッケージ",
 "syntax": "file_ext(x) file_path_as_absolute(x) file_path_sans_ext(x, compression = FALSE) list_files_with_exts(dir, exts, all.files = FALSE, full.names = TRUE) list_files_with_type(dir, type, all.files = FALSE, full.names = TRUE, OS_subdirs = .OStype())",
 "description": "tools パッケージの関数で、公式見出しは「File Utilities」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "dir <- file.path(R.home(), \"library\", \"stats\")\nlist_files_with_exts(file.path(dir, \"demo\"), \"R\")\nlist_files_with_type(file.path(dir, \"demo\"), \"demo\") # the same\nfile_path_sans_ext(list.files(file.path(R.home(\"modules\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "list_files_with_type",
 "category": "toolsパッケージ",
 "syntax": "file_ext(x) file_path_as_absolute(x) file_path_sans_ext(x, compression = FALSE) list_files_with_exts(dir, exts, all.files = FALSE, full.names = TRUE) list_files_with_type(dir, type, all.files = FALSE, full.names = TRUE, OS_subdirs = .OStype())",
 "description": "tools パッケージの関数で、公式見出しは「File Utilities」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "dir <- file.path(R.home(), \"library\", \"stats\")\nlist_files_with_exts(file.path(dir, \"demo\"), \"R\")\nlist_files_with_type(file.path(dir, \"demo\"), \"demo\") # the same\nfile_path_sans_ext(list.files(file.path(R.home(\"modules\"))))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "find_gs_cmd",
 "category": "toolsパッケージ",
 "syntax": "find_gs_cmd(gs_cmd = \"\")",
 "description": "tools パッケージの関数で、公式見出しは「Find a GhostScript Executable」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Suppose a Solaris system has GhostScript 9.00 on the path and\n## 9.07 in /opt/csw/bin.  Then one might set\nSys.setenv(R_GSCMD = \"/opt/csw/bin/gs\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "R_GSCMD",
 "category": "toolsパッケージ",
 "syntax": "find_gs_cmd(gs_cmd = \"\")",
 "description": "tools パッケージの関数で、公式見出しは「Find a GhostScript Executable」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Suppose a Solaris system has GhostScript 9.00 on the path and\n## 9.07 in /opt/csw/bin.  Then one might set\nSys.setenv(R_GSCMD = \"/opt/csw/bin/gs\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "GSC",
 "category": "toolsパッケージ",
 "syntax": "find_gs_cmd(gs_cmd = \"\")",
 "description": "tools パッケージの関数で、公式見出しは「Find a GhostScript Executable」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Suppose a Solaris system has GhostScript 9.00 on the path and\n## 9.07 in /opt/csw/bin.  Then one might set\nSys.setenv(R_GSCMD = \"/opt/csw/bin/gs\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getVignetteInfo",
 "category": "toolsパッケージ",
 "syntax": "getVignetteInfo(package = NULL, lib.loc = NULL, all = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Get Information on Installed Vignettes」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "getVignetteInfo(\"grid\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "HTMLheader",
 "category": "toolsパッケージ",
 "syntax": "HTMLheader(title = \"R\", logo = TRUE, up = NULL, top = file.path(Rhome, \"doc/html/index.html\"), Rhome = \"\", css = file.path(Rhome, \"doc/html/R.css\"), headerTitle = paste(\"R:\", title), outputEncoding = \"UTF-8\")",
 "description": "tools パッケージの関数で、公式見出しは「Generate a Standard HTML Header for R Help」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "cat(HTMLheader(\"This is a sample header\"), sep=\"\\n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findHTMLlinks",
 "category": "toolsパッケージ",
 "syntax": "findHTMLlinks(pkgDir = \"\", lib.loc = NULL, level = 0:2)",
 "description": "tools パッケージの関数で、公式見出しは「Collect HTML Links from Package Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "findHTMLlinks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadRdMacros",
 "category": "toolsパッケージ",
 "syntax": "loadRdMacros(file, macros = TRUE) loadPkgRdMacros(pkgdir, macros = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Load User-defined Rd Help System Macros」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "f <- tempfile()\nwriteLines(r\"(\n\\newcommand{\\Rlogo}{\n  \\if{html}{\\figure{Rlogo.svg}{options: width=100 alt=\"R logo\"}}\n  \\if{latex}{\\figure{Rlogo.pdf}{options: width=0.5in}}\n}\n)\", f)\nm <- loadRdMacros(f)\nls(m)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadPkgRdMacros",
 "category": "toolsパッケージ",
 "syntax": "loadRdMacros(file, macros = TRUE) loadPkgRdMacros(pkgdir, macros = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Load User-defined Rd Help System Macros」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "f <- tempfile()\nwriteLines(r\"(\n\\newcommand{\\Rlogo}{\n  \\if{html}{\\figure{Rlogo.svg}{options: width=100 alt=\"R logo\"}}\n  \\if{latex}{\\figure{Rlogo.pdf}{options: width=0.5in}}\n}\n)\", f)\nm <- loadRdMacros(f)\nls(m)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "make_translations_pkg",
 "category": "toolsパッケージ",
 "syntax": "make_translations_pkg(srcdir, outDir = \".\", append = \"-1\")",
 "description": "tools パッケージの関数で、公式見出しは「Package the Current Translations in the R Sources」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "make_translations_pkg",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeLazyLoading",
 "category": "toolsパッケージ",
 "syntax": "makeLazyLoading(package, lib.loc = NULL, compress = TRUE, keep.source = getOption(\"keep.source.pkgs\"), keep.parse.data = getOption(\"keep.parse.data.pkgs\"), set.install.dir = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Lazy Loading of Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "makeLazyLoading",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makevars_user",
 "category": "toolsパッケージ",
 "syntax": "makevars_user() makevars_site()",
 "description": "tools パッケージの関数で、公式見出しは「User and Site Compilation Variables」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "makevars_user()\nmakevars_site()\n\n\ncheckMV <- function(r)\n  stopifnot(is.character(r),\n            length(r) == 0 || (length(r) == 1 && file.exists(r)))\ncheckMV(makevars_user())\ncheckMV(makevars_site())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makevars_site",
 "category": "toolsパッケージ",
 "syntax": "makevars_user() makevars_site()",
 "description": "tools パッケージの関数で、公式見出しは「User and Site Compilation Variables」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "makevars_user()\nmakevars_site()\n\n\ncheckMV <- function(r)\n  stopifnot(is.character(r),\n            length(r) == 0 || (length(r) == 1 && file.exists(r)))\ncheckMV(makevars_user())\ncheckMV(makevars_site())",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matchConcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "matchConcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.Rconcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "as.character.Rconcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.Rconcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "as.Rconcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.Rconcordance.default",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "as.Rconcordance.default",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rconcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "Rconcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "activeConcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "activeConcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "followConcordance",
 "category": "toolsパッケージ",
 "syntax": "matchConcordance(linenum, concordance) as.characterRconcordance(x, targetfile = \"\", ...) as.Rconcordance(x, ...) followConcordance(concordance, prevConcordance)",
 "description": "tools パッケージの関数で、公式見出しは「Concordance between source and target lines.」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "followConcordance",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "md5sum",
 "category": "toolsパッケージ",
 "syntax": "md5sum(files)",
 "description": "tools パッケージの関数で、公式見出しは「Compute MD5 Checksums」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "as.vector(md5sum(dir(R.home(), pattern = \"^COPY\", full.names = TRUE)))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "package_dependencies",
 "category": "toolsパッケージ",
 "syntax": "package_dependencies(packages = NULL, db = NULL, which = \"strong\", recursive = FALSE, reverse = FALSE, verbose = getOption(\"verbose\"))",
 "description": "tools パッケージの関数で、公式見出しは「Computations on the Dependency Hierarchy of Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "myPkgs <- c(\"MASS\", \"Matrix\", \"KernSmooth\", \"class\", \"cluster\", \"codetools\")\npdb <- available.packages(repos = findCRANmirror(\"web\"))\nsystem.time(\ndep1 <- package_dependencies(myPkgs, db = pdb) # all arguments at default\n) # very fast\nutils::str(dep1, vec.len=10)\n\nsystem.time( ## reverse dependencies, recursively --- takes much longer:\ndeps <- package_dependencies(myPkgs, db = pdb, which = \"most\",\n                             recursive = TRUE, reverse = TRUE)\n) # seen ~ 10 seconds\n\nlengths(deps) # 2020-05-03: all are 16053, but codetools with 16057\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "package_native_routine_registration_skeleton",
 "category": "toolsパッケージ",
 "syntax": "package_native_routine_registration_skeleton(dir, con = stdout(), align = TRUE, character_only = TRUE, include_declarations = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Write Skeleton for Adding Native Routine Registration to a Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## with a completed splines/DESCRIPTION file,\ntools::package_native_routine_registration_skeleton('splines',,,FALSE)\n## produces\n#include <R.h>\n#include <Rinternals.h>\n#include <stdlib.h> // for NULL\n#include <R_ext/Rdynload.h>\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parse_Rd",
 "category": "toolsパッケージ",
 "syntax": "parse_Rd(file, srcfile = NULL, encoding = \"unknown\", verbose = FALSE, fragment = FALSE, warningCalls = TRUE, macros = file.path(R.home(\"share\"), \"Rd\", \"macros\", \"system.Rd\"), permissive = FALSE) printRd(x, deparse = FALSE, ...) as.characterRd(x, deparse = FALSE, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Parse an Rd File」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "parse_Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.Rd",
 "category": "toolsパッケージ",
 "syntax": "parse_Rd(file, srcfile = NULL, encoding = \"unknown\", verbose = FALSE, fragment = FALSE, warningCalls = TRUE, macros = file.path(R.home(\"share\"), \"Rd\", \"macros\", \"system.Rd\"), permissive = FALSE) printRd(x, deparse = FALSE, ...) as.characterRd(x, deparse = FALSE, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Parse an Rd File」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.Rd",
 "category": "toolsパッケージ",
 "syntax": "parse_Rd(file, srcfile = NULL, encoding = \"unknown\", verbose = FALSE, fragment = FALSE, warningCalls = TRUE, macros = file.path(R.home(\"share\"), \"Rd\", \"macros\", \"system.Rd\"), permissive = FALSE) printRd(x, deparse = FALSE, ...) as.characterRd(x, deparse = FALSE, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Parse an Rd File」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "as.character.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "parseLatex",
 "category": "toolsパッケージ",
 "syntax": "parseLatex(text, filename = deparse1(substitute(text)), verbose = FALSE, verbatim = c(\"verbatim\", \"verbatim*\", \"Sinput\", \"Soutput\")) deparseLatex(x, dropBraces = FALSE) latexToUtf8(x)",
 "description": "tools パッケージの関数で、公式見出しは「Experimental Functions to Work with LaTeX Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "latex <- parseLatex(\"fa\\\\c{c}ile\")\ndeparseLatex(latexToUtf8(latex))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "deparseLatex",
 "category": "toolsパッケージ",
 "syntax": "parseLatex(text, filename = deparse1(substitute(text)), verbose = FALSE, verbatim = c(\"verbatim\", \"verbatim*\", \"Sinput\", \"Soutput\")) deparseLatex(x, dropBraces = FALSE) latexToUtf8(x)",
 "description": "tools パッケージの関数で、公式見出しは「Experimental Functions to Work with LaTeX Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "latex <- parseLatex(\"fa\\\\c{c}ile\")\ndeparseLatex(latexToUtf8(latex))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "latexToUtf8",
 "category": "toolsパッケージ",
 "syntax": "parseLatex(text, filename = deparse1(substitute(text)), verbose = FALSE, verbatim = c(\"verbatim\", \"verbatim*\", \"Sinput\", \"Soutput\")) deparseLatex(x, dropBraces = FALSE) latexToUtf8(x)",
 "description": "tools パッケージの関数で、公式見出しは「Experimental Functions to Work with LaTeX Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "latex <- parseLatex(\"fa\\\\c{c}ile\")\ndeparseLatex(latexToUtf8(latex))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".print.via.format",
 "category": "toolsパッケージ",
 "syntax": ".print.via.format(x, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Printing Utilities」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## The function is simply defined as\n function (x, ...) {\n    writeLines(format(x, ...))\n    invisible(x)\n }\n\n## is used for simple print methods in R, and as prototype for new methods.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pskill",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGHUP",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGINT",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGQUIT",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGKILL",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGTERM",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGSTOP",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGTSTP",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGCONT",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGCHLD",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGUSR1",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SIGUSR2",
 "category": "toolsパッケージ",
 "syntax": "pskill(pid, signal = SIGTERM) SIGHUP SIGINT SIGQUIT SIGKILL SIGTERM SIGSTOP SIGTSTP SIGCHLD SIGUSR1 SIGUSR2",
 "description": "tools パッケージの関数で、公式見出しは「Kill a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pskill(c(237, 245), SIGKILL)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "psnice",
 "category": "toolsパッケージ",
 "syntax": "psnice(pid = Sys.getpid(), value = NA_integer_)",
 "description": "tools パッケージの関数で、公式見出しは「Get or Set the Priority (Niceness) of a Process」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "psnice",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "QC",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "QC",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkDocFiles",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkDocFiles",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkDocStyle",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkDocStyle",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkReplaceFuns",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkReplaceFuns",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkS3methods",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkS3methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkRdContents",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkRdContents",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonS3methods",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "nonS3methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "langElts",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "langElts",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkDocFiles",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkDocFiles",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkDocStyle",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkDocStyle",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkReplaceFuns",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkReplaceFuns",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkS3methods",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkS3methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.checkRdContents",
 "category": "toolsパッケージ",
 "syntax": "checkDocFiles (package, dir, lib.loc = NULL, chkInternal = FALSE) checkDocStyle (package, dir, lib.loc = NULL) checkReplaceFuns(package, dir, lib.loc = NULL) checkS3methods (package, dir, lib.loc = NULL) checkRdContents (package, dir, lib.loc = NULL, chkInternal = FALSE) langElts nonS3methods(package)",
 "description": "tools パッケージの関数で、公式見出しは「QC Checks for R Code and/or Documentation」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "print.checkRdContents",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rcmd",
 "category": "toolsパッケージ",
 "syntax": "Rcmd(args, ...)",
 "description": "tools パッケージの関数で、公式見出しは「R CMD Interface」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "Rcmd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd2txt",
 "category": "toolsパッケージ",
 "syntax": "Rd2HTML(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, Links = NULL, Links2 = NULL, stages = \"render\", outputEncoding = \"UTF-8\", dynamic = FALSE, no_links = FALSE, fragment = FALSE, stylesheet = if (dynamic) \"/doc/html/R.css\" else \"R.css\", texmath = getOption(\"help.htmlmath\"), concordance = FALSE, standalone = TRUE, Rhtml = FALSE, ...) Rd2txt(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, stages = \"render\", outputEncoding = \"\", fragment = FALSE, options, ...) Rd2latex(Rd, ...",
 "description": "tools パッケージの関数で、公式見出しは「Rd Converters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Simulate install and rendering of this page in HTML and text format:\n\nRd <- file.path(\"src/library/tools/man/Rd2HTML.Rd\")\n\noutfile <- tempfile(fileext = \".html\")\nbrowseURL(Rd2HTML(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\noutfile <- tempfile(fileext = \".txt\")\nfile.show(Rd2txt(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\ncheckRd(Rd) # A stricter test than Rd2HTML uses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd2HTML",
 "category": "toolsパッケージ",
 "syntax": "Rd2HTML(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, Links = NULL, Links2 = NULL, stages = \"render\", outputEncoding = \"UTF-8\", dynamic = FALSE, no_links = FALSE, fragment = FALSE, stylesheet = if (dynamic) \"/doc/html/R.css\" else \"R.css\", texmath = getOption(\"help.htmlmath\"), concordance = FALSE, standalone = TRUE, Rhtml = FALSE, ...) Rd2txt(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, stages = \"render\", outputEncoding = \"\", fragment = FALSE, options, ...) Rd2latex(Rd, ...",
 "description": "tools パッケージの関数で、公式見出しは「Rd Converters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Simulate install and rendering of this page in HTML and text format:\n\nRd <- file.path(\"src/library/tools/man/Rd2HTML.Rd\")\n\noutfile <- tempfile(fileext = \".html\")\nbrowseURL(Rd2HTML(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\noutfile <- tempfile(fileext = \".txt\")\nfile.show(Rd2txt(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\ncheckRd(Rd) # A stricter test than Rd2HTML uses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd2ex",
 "category": "toolsパッケージ",
 "syntax": "Rd2HTML(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, Links = NULL, Links2 = NULL, stages = \"render\", outputEncoding = \"UTF-8\", dynamic = FALSE, no_links = FALSE, fragment = FALSE, stylesheet = if (dynamic) \"/doc/html/R.css\" else \"R.css\", texmath = getOption(\"help.htmlmath\"), concordance = FALSE, standalone = TRUE, Rhtml = FALSE, ...) Rd2txt(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, stages = \"render\", outputEncoding = \"\", fragment = FALSE, options, ...) Rd2latex(Rd, ...",
 "description": "tools パッケージの関数で、公式見出しは「Rd Converters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Simulate install and rendering of this page in HTML and text format:\n\nRd <- file.path(\"src/library/tools/man/Rd2HTML.Rd\")\n\noutfile <- tempfile(fileext = \".html\")\nbrowseURL(Rd2HTML(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\noutfile <- tempfile(fileext = \".txt\")\nfile.show(Rd2txt(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\ncheckRd(Rd) # A stricter test than Rd2HTML uses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd2latex",
 "category": "toolsパッケージ",
 "syntax": "Rd2HTML(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, Links = NULL, Links2 = NULL, stages = \"render\", outputEncoding = \"UTF-8\", dynamic = FALSE, no_links = FALSE, fragment = FALSE, stylesheet = if (dynamic) \"/doc/html/R.css\" else \"R.css\", texmath = getOption(\"help.htmlmath\"), concordance = FALSE, standalone = TRUE, Rhtml = FALSE, ...) Rd2txt(Rd, out = \"\", package = \"\", defines = .Platform$OS.type, stages = \"render\", outputEncoding = \"\", fragment = FALSE, options, ...) Rd2latex(Rd, ...",
 "description": "tools パッケージの関数で、公式見出しは「Rd Converters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Simulate install and rendering of this page in HTML and text format:\n\nRd <- file.path(\"src/library/tools/man/Rd2HTML.Rd\")\n\noutfile <- tempfile(fileext = \".html\")\nbrowseURL(Rd2HTML(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\noutfile <- tempfile(fileext = \".txt\")\nfile.show(Rd2txt(Rd, outfile, package = \"tools\",\n          stages = c(\"install\", \"render\")))\n\ncheckRd(Rd) # A stricter test than Rd2HTML uses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd2txt_options",
 "category": "toolsパッケージ",
 "syntax": "Rd2txt_options(...)",
 "description": "tools パッケージの関数で、公式見出しは「Set Formatting Options for Text Help」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "# The itemBullet is locale-specific\nsaveOpts <- Rd2txt_options()\nsaveOpts\nRd2txt_options(minIndent = 4)\nRd2txt_options()\nRd2txt_options(saveOpts)\nRd2txt_options()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rdiff",
 "category": "toolsパッケージ",
 "syntax": "Rdiff(from, to, useDiff = FALSE, forEx = FALSE, nullPointers = TRUE, Log = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Difference R Output Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "Rdiff",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rdindex",
 "category": "toolsパッケージ",
 "syntax": "Rdindex(RdFiles, outFile = \"\", type = NULL, width = 0.9 * getOption(\"width\"), indent = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Generate Index from Rd Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "Rdindex",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "RdTextFilter",
 "category": "toolsパッケージ",
 "syntax": "RdTextFilter(ifile, encoding = \"unknown\", keepSpacing = TRUE, drop = character(), keep = character(), macros = file.path(R.home(\"share\"), \"Rd\", \"macros\", \"system.Rd\"))",
 "description": "tools パッケージの関数で、公式見出しは「Select Text in an Rd File」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "RdTextFilter",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd_db",
 "category": "toolsパッケージ",
 "syntax": "Rd_db(package, dir, lib.loc = NULL, stages = \"build\")",
 "description": "tools パッケージの関数で、公式見出しは「Rd Utilities」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## Build the Rd db for the (installed) base package.\ndb <- Rd_db(\"base\")\n\n## Keyword metadata per Rd object.\nkeywords <- lapply(db, tools:::.Rd_get_metadata, \"keyword\")\n## Tabulate the keyword entries.\nkw_table <- sort(table(unlist(keywords)))\n## The 5 most frequent ones:\nrev(kw_table)[1 : 5]\n## The \"most informative\" ones:\nkw_table[kw_table == 1]\n\n## Concept metadata per Rd file.\nconcepts <- lapply(db, tools:::.Rd_get_metadata, \"concept\")\n## How many files already have \\concept metadata?\nsum(sapply(concepts, length) > 0)\n## How many concept entries altogether?\nlength(unlist(concepts))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "read.00Index",
 "category": "toolsパッケージ",
 "syntax": "read.00Index(file)",
 "description": "tools パッケージの関数で、公式見出しは「Read 00Index-style Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "read.00Index",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showNonASCII",
 "category": "toolsパッケージ",
 "syntax": "showNonASCII(x) showNonASCIIfile(file)",
 "description": "tools パッケージの関数で、公式見出しは「Pick Out Non-ASCII Characters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "out <- c(\n\"fa\\xE7ile test of showNonASCII():\",\n\"\\\\details{\",\n\"   This is a good line\",\n\"   This has an \\xfcmlaut in it.\",\n\"   OK again.\",\n\"}\")\nf <- tempfile()\ncat(out, file = f, sep = \"\\n\")\n\n## IGNORE_RDIFF_BEGIN\nshowNonASCIIfile(f)\n## IGNORE_RDIFF_END\nunlink(f)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showNonASCIIfile",
 "category": "toolsパッケージ",
 "syntax": "showNonASCII(x) showNonASCIIfile(file)",
 "description": "tools パッケージの関数で、公式見出しは「Pick Out Non-ASCII Characters」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "out <- c(\n\"fa\\xE7ile test of showNonASCII():\",\n\"\\\\details{\",\n\"   This is a good line\",\n\"   This has an \\xfcmlaut in it.\",\n\"   OK again.\",\n\"}\")\nf <- tempfile()\ncat(out, file = f, sep = \"\\n\")\n\n## IGNORE_RDIFF_BEGIN\nshowNonASCIIfile(f)\n## IGNORE_RDIFF_END\nunlink(f)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "startDynamicHelp",
 "category": "toolsパッケージ",
 "syntax": "startDynamicHelp(start = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Start the Dynamic HTML Help System」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "startDynamicHelp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "help.ports",
 "category": "toolsパッケージ",
 "syntax": "startDynamicHelp(start = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Start the Dynamic HTML Help System」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "help.ports",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "R_DISABLE_HTTPD",
 "category": "toolsパッケージ",
 "syntax": "startDynamicHelp(start = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Start the Dynamic HTML Help System」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "R_DISABLE_HTTPD",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SweaveTeXFilter",
 "category": "toolsパッケージ",
 "syntax": "SweaveTeXFilter(ifile, encoding = \"unknown\")",
 "description": "tools パッケージの関数で、公式見出しは「Strip R Code out of Sweave File」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "SweaveTeXFilter",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "testInstalledPackage",
 "category": "toolsパッケージ",
 "syntax": "testInstalledPackage(pkg, lib.loc = NULL, outDir = \".\", types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledPackages(outDir = \".\", errorsAreFatal = TRUE, scope = c(\"both\", \"base\", \"recommended\"), types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledBasic(scope = c(\"basic\", \"devel\", \"both\", \"internet\"))",
 "description": "tools パッケージの関数で、公式見出しは「Test Installed Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "testInstalledPackage",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "testInstalledPackages",
 "category": "toolsパッケージ",
 "syntax": "testInstalledPackage(pkg, lib.loc = NULL, outDir = \".\", types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledPackages(outDir = \".\", errorsAreFatal = TRUE, scope = c(\"both\", \"base\", \"recommended\"), types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledBasic(scope = c(\"basic\", \"devel\", \"both\", \"internet\"))",
 "description": "tools パッケージの関数で、公式見出しは「Test Installed Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "testInstalledPackages",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "testInstalledBasic",
 "category": "toolsパッケージ",
 "syntax": "testInstalledPackage(pkg, lib.loc = NULL, outDir = \".\", types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledPackages(outDir = \".\", errorsAreFatal = TRUE, scope = c(\"both\", \"base\", \"recommended\"), types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledBasic(scope = c(\"basic\", \"devel\", \"both\", \"internet\"))",
 "description": "tools パッケージの関数で、公式見出しは「Test Installed Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "testInstalledBasic",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "TEST_MC_CORES",
 "category": "toolsパッケージ",
 "syntax": "testInstalledPackage(pkg, lib.loc = NULL, outDir = \".\", types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledPackages(outDir = \".\", errorsAreFatal = TRUE, scope = c(\"both\", \"base\", \"recommended\"), types = c(\"examples\", \"tests\", \"vignettes\"), srcdir = NULL, Ropts = \"\", ...) testInstalledBasic(scope = c(\"basic\", \"devel\", \"both\", \"internet\"))",
 "description": "tools パッケージの関数で、公式見出しは「Test Installed Packages」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "TEST_MC_CORES",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "texi2dvi",
 "category": "toolsパッケージ",
 "syntax": "texi2dvi(file, pdf = FALSE, clean = FALSE, quiet = TRUE, texi2dvi = getOption(\"texi2dvi\"), texinputs = NULL, index = TRUE) texi2pdf(file, clean = FALSE, quiet = TRUE, texi2dvi = getOption(\"texi2dvi\"), texinputs = NULL, index = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Compile LaTeX Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "texi2dvi",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "texi2pdf",
 "category": "toolsパッケージ",
 "syntax": "texi2dvi(file, pdf = FALSE, clean = FALSE, quiet = TRUE, texi2dvi = getOption(\"texi2dvi\"), texinputs = NULL, index = TRUE) texi2pdf(file, clean = FALSE, quiet = TRUE, texi2dvi = getOption(\"texi2dvi\"), texinputs = NULL, index = TRUE)",
 "description": "tools パッケージの関数で、公式見出しは「Compile LaTeX Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "texi2pdf",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toHTML",
 "category": "toolsパッケージ",
 "syntax": "toHTML(x, ...) toHTMLpackageIQR(x, ...) toHTMLnews_db(x, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Display an Object in HTML」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "cat(toHTML(demo(package = \"base\")), sep = \"\\n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toHTML.packageIQR",
 "category": "toolsパッケージ",
 "syntax": "toHTML(x, ...) toHTMLpackageIQR(x, ...) toHTMLnews_db(x, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Display an Object in HTML」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "cat(toHTML(demo(package = \"base\")), sep = \"\\n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toHTML.news_db",
 "category": "toolsパッケージ",
 "syntax": "toHTML(x, ...) toHTMLpackageIQR(x, ...) toHTMLnews_db(x, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Display an Object in HTML」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "cat(toHTML(demo(package = \"base\")), sep = \"\\n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tools-defunct",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "tools-defunct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Rd_parse",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "Rd_parse",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "readNEWS",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "readNEWS",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkNEWS",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "checkNEWS",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "package.dependencies",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "package.dependencies",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getDepList",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "getDepList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pkgDepends",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "pkgDepends",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "installFoundDepends",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "installFoundDepends",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vignetteDepends",
 "category": "toolsパッケージ",
 "syntax": "# Defunct in R 2.10.0, removed in R 3.0.0 Rd_parse(file, text = NULL) # Defunct in R 3.1.0, removed in R 4.1.0 readNEWS(file = file.path(R.home(), \"NEWS\"), trace = FALSE, chop = c(\"first\", \"1\", \"par1\", \"keepAll\")) checkNEWS(file = file.path(R.home(), \"NEWS\")) # Defunct in R 4.1.0 package.dependencies(x, check = FALSE, depLevel = c(\"Depends\", \"Imports\", \"Suggests\")) getDepList(depMtrx, instPkgs, recursive = TRUE, local = TRUE, reduce = TRUE, lib.loc = NULL) pkgDepends(pkg, recursive = TRUE, lo...",
 "description": "tools パッケージの関数で、公式見出しは「Defunct Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "vignetteDepends",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tools-deprecated",
 "category": "toolsパッケージ",
 "syntax": "tools-deprecated",
 "description": "tools パッケージの関数で、公式見出しは「Deprecated Objects in Package tools」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "tools-deprecated",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tools-package",
 "category": "toolsパッケージ",
 "syntax": "tools-package",
 "description": "tools パッケージのドキュメント見出し「Tools for Package Development」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "tools-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tools",
 "category": "toolsパッケージ",
 "syntax": "tools",
 "description": "tools パッケージの関数で、公式見出しは「Tools for Package Development」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "tools",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toRd",
 "category": "toolsパッケージ",
 "syntax": "toRd(obj, ...) toRdbibentry(obj, style = NULL, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Generic Function to Convert Object to a Fragment of Rd Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "toRd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toRd.default",
 "category": "toolsパッケージ",
 "syntax": "toRd(obj, ...) toRdbibentry(obj, style = NULL, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Generic Function to Convert Object to a Fragment of Rd Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "toRd.default",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toRd.bibentry",
 "category": "toolsパッケージ",
 "syntax": "toRd(obj, ...) toRdbibentry(obj, style = NULL, ...)",
 "description": "tools パッケージの関数で、公式見出しは「Generic Function to Convert Object to a Fragment of Rd Code」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "toRd.bibentry",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "toTitleCase",
 "category": "toolsパッケージ",
 "syntax": "toTitleCase(text)",
 "description": "tools パッケージの関数で、公式見出しは「Convert Titles to Title Case」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "toTitleCase",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "undoc",
 "category": "toolsパッケージ",
 "syntax": "undoc(package, dir, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Find Undocumented Objects」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "undoc(\"tools\")                  # Undocumented objects in 'tools'",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.undoc",
 "category": "toolsパッケージ",
 "syntax": "undoc(package, dir, lib.loc = NULL)",
 "description": "tools パッケージの関数で、公式見出しは「Find Undocumented Objects」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "undoc(\"tools\")                  # Undocumented objects in 'tools'",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update_pkg_po",
 "category": "toolsパッケージ",
 "syntax": "update_pkg_po(pkgdir, pkg = NULL, version = NULL, mergeOpts = \"\", copyright, bugs)",
 "description": "tools パッケージの関数で、公式見出しは「Prepare Translations for a Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "update_pkg_po",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "update_PACKAGES",
 "category": "toolsパッケージ",
 "syntax": "update_PACKAGES(dir = \".\", fields = NULL, type = c(\"source\", \"mac.binary\", \"win.binary\"), verbose.level = as.integer(dryrun), latestOnly = TRUE, addFiles = FALSE, rds_compress = \"xz\", strict = TRUE, dryrun = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Update Existing PACKAGES Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "write_PACKAGES(\"c:/myFolder/myRepository\") # on Windows\nupdate_PACKAGES(\"c:/myFolder/myRepository\") # on Windows\nwrite_PACKAGES(\"/pub/RWin/bin/windows/contrib/2.9\",\ntype = \"win.binary\") # on Linux\nupdate_PACKAGES(\"/pub/RWin/bin/windows/contrib/2.9\",\ntype = \"win.binary\") # on Linux",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "R_user_dir",
 "category": "toolsパッケージ",
 "syntax": "R_user_dir(package, which = c(\"data\", \"config\", \"cache\"))",
 "description": "tools パッケージの関数で、公式見出しは「R User Directories」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## IGNORE_RDIFF_BEGIN\nR_user_dir(\"FOO\", \"cache\")\n## Create one, platform agnostically, must work if <normal> :\n(Rdb <- R_user_dir(\"base\"))\nif(noD <- !dir.exists(Rdb)) # should work user specifically:\n    dir.create(Rdb, recursive=TRUE)\nstopifnot(dir.exists(Rdb)) # \"everywhere\"\ndir(Rdb) # typically empty\nif(noD) unlink(Rdb) # cleaning up\nlist.files(R_user_dir(\"grid\"), full.names = TRUE)\n## IGNORE_RDIFF_END",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vignetteEngine",
 "category": "toolsパッケージ",
 "syntax": "vignetteEngine(name, weave, tangle, pattern = NULL, package = NULL, aspell = list())",
 "description": "tools パッケージの関数で、公式見出しは「Set or Get a Vignette Processing Engine」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "str(vignetteEngine(\"Sweave\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vignetteInfo",
 "category": "toolsパッケージ",
 "syntax": "vignetteInfo(file)",
 "description": "tools パッケージの関数で、公式見出しは「Basic Information about a Vignette」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "  gridEx <- system.file(\"doc\", \"grid.Rnw\", package = \"grid\")\n  vi <- vignetteInfo(gridEx)\n  str(vi)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "write_PACKAGES",
 "category": "toolsパッケージ",
 "syntax": "write_PACKAGES(dir = \".\", fields = NULL, type = c(\"source\", \"mac.binary\", \"win.binary\"), verbose = FALSE, unpacked = FALSE, subdirs = FALSE, latestOnly = TRUE, addFiles = FALSE, rds_compress = \"xz\", validate = FALSE)",
 "description": "tools パッケージの関数で、公式見出しは「Generate PACKAGES Files」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "write_PACKAGES(\"c:/myFolder/myRepository\")  # on Windows\nwrite_PACKAGES(\"/pub/RWin/bin/windows/contrib/2.9\",\n               type = \"win.binary\")  # on Linux",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xgettext",
 "category": "toolsパッケージ",
 "syntax": "xgettext(dir, verbose = FALSE, asCall = TRUE) xngettext(dir, verbose = FALSE) xgettext2pot(dir, potFile, name = \"R\", version, bugs)",
 "description": "tools パッケージの関数で、公式見出しは「Extract Translatable Messages from R Files in a Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## in a source-directory build (not typical!) of R;\n## otherwise, download and unpack the R sources, and replace\n## R.home()  by  \"<my_path_to_source_R>\" :\nxgettext(file.path(R.home(), \"src\", \"library\", \"splines\"))\n\n## Create source package-like  <tmp>/R/foo.R  and get text from it:\ntmpPkg <- tempdir()\ntmpRDir <- file.path(tmpPkg, \"R\")\ndir.create(tmpRDir, showWarnings = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xngettext",
 "category": "toolsパッケージ",
 "syntax": "xgettext(dir, verbose = FALSE, asCall = TRUE) xngettext(dir, verbose = FALSE) xgettext2pot(dir, potFile, name = \"R\", version, bugs)",
 "description": "tools パッケージの関数で、公式見出しは「Extract Translatable Messages from R Files in a Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## in a source-directory build (not typical!) of R;\n## otherwise, download and unpack the R sources, and replace\n## R.home()  by  \"<my_path_to_source_R>\" :\nxgettext(file.path(R.home(), \"src\", \"library\", \"splines\"))\n\n## Create source package-like  <tmp>/R/foo.R  and get text from it:\ntmpPkg <- tempdir()\ntmpRDir <- file.path(tmpPkg, \"R\")\ndir.create(tmpRDir, showWarnings = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xgettext2pot",
 "category": "toolsパッケージ",
 "syntax": "xgettext(dir, verbose = FALSE, asCall = TRUE) xngettext(dir, verbose = FALSE) xgettext2pot(dir, potFile, name = \"R\", version, bugs)",
 "description": "tools パッケージの関数で、公式見出しは「Extract Translatable Messages from R Files in a Package」です。【未対応の理由】パッケージ開発・文書処理のための機能で、ファイルシステムや R セッションの状態に依存するため",
 "example": "## in a source-directory build (not typical!) of R;\n## otherwise, download and unpack the R sources, and replace\n## R.home()  by  \"<my_path_to_source_R>\" :\nxgettext(file.path(R.home(), \"src\", \"library\", \"splines\"))\n\n## Create source package-like  <tmp>/R/foo.R  and get text from it:\ntmpPkg <- tempdir()\ntmpRDir <- file.path(tmpPkg, \"R\")\ndir.create(tmpRDir, showWarnings = FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "abline",
 "category": "graphicsパッケージ",
 "syntax": "abline(a = NULL, b = NULL, h = NULL, v = NULL, reg = NULL, coef = NULL, untf = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Straight Lines to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Setup up coordinate system (with x == y aspect ratio):\nplot(c(-2,3), c(-1,5), type = \"n\", xlab = \"x\", ylab = \"y\", asp = 1)\n## the x- and y-axis, and an integer grid\nabline(h = 0, v = 0, col = \"gray60\")\ntext(1,0, \"abline( h = 0 )\", col = \"gray60\", adj = c(0, -.1))\nabline(h = -1:5, v = -2:3, col = \"lightgray\", lty = 3)\nabline(a = 1, b = 2, col = 2)\ntext(1,3, \"abline( 1, 2 )\", col = 2, adj = c(-.1, -.1))\n\n## Simple Regression Lines:\nrequire(stats)\nsale5 <- c(6, 4, 9, 7, 6, 12, 8, 10, 9, 13)\nplot(sale5)\nabline(lsfit(1:10, sale5))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "arrows",
 "category": "graphicsパッケージ",
 "syntax": "arrows(x0, y0, x1 = x0, y1 = y0, length = 0.25, angle = 30, code = 2, col = par(\"fg\"), lty = par(\"lty\"), lwd = par(\"lwd\"), ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Arrows to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- stats::runif(12); y <- stats::rnorm(12)\ni <- order(x, y); x <- x[i]; y <- y[i]\nplot(x,y, main = \"arrows(.) and segments(.)\")\n## draw arrows from point to point :\ns <- seq(length(x)-1)  # one shorter than data\narrows(x[s], y[s], x[s+1], y[s+1], col = 1:3)\ns <- s[-length(s)]\nsegments(x[s], y[s], x[s+2], y[s+2], col = \"pink\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assocplot",
 "category": "graphicsパッケージ",
 "syntax": "assocplot(x, col = c(\"black\", \"red\"), space = 0.3, main = NULL, xlab = NULL, ylab = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Association Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Aggregate over sex:\nx <- marginSums(HairEyeColor, c(1, 2))\nx\nassocplot(x, main = \"Relation between hair and eye color\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axis.POSIXct",
 "category": "graphicsパッケージ",
 "syntax": "axis.POSIXct(side, x, at, format, labels = TRUE, ...) axis.Date(side, x, at, format, labels = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Date and Date-time Plotting Functions」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "with(beaver1, {\n    opar <- par(mfrow = c(2,1))\n    time <- strptime(paste(1990, day, time %/% 100, time %% 100),\n                     \"%Y %j %H %M\")\n    plot(time, temp, type = \"l\") # axis at 5-hour intervals.\n    # now label every hour on the time axis\n    plot(time, temp, type = \"l\", xaxt = \"n\")\n    r <- as.POSIXct(round(range(time), \"hours\"))\n    axis.POSIXct(1, at = seq(r[1], r[2], by = \"hour\"), format = \"%H\")\n    par(opar) # reset changed par settings\n})\n\nplot(.leap.seconds, seq_along(.leap.seconds), type = \"n\", yaxt = \"n\",\n     xlab = \"leap seconds\", ylab = \"\", bty = \"n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axis.Date",
 "category": "graphicsパッケージ",
 "syntax": "axis.POSIXct(side, x, at, format, labels = TRUE, ...) axis.Date(side, x, at, format, labels = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Date and Date-time Plotting Functions」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "with(beaver1, {\n    opar <- par(mfrow = c(2,1))\n    time <- strptime(paste(1990, day, time %/% 100, time %% 100),\n                     \"%Y %j %H %M\")\n    plot(time, temp, type = \"l\") # axis at 5-hour intervals.\n    # now label every hour on the time axis\n    plot(time, temp, type = \"l\", xaxt = \"n\")\n    r <- as.POSIXct(round(range(time), \"hours\"))\n    axis.POSIXct(1, at = seq(r[1], r[2], by = \"hour\"), format = \"%H\")\n    par(opar) # reset changed par settings\n})\n\nplot(.leap.seconds, seq_along(.leap.seconds), type = \"n\", yaxt = \"n\",\n     xlab = \"leap seconds\", ylab = \"\", bty = \"n\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axis",
 "category": "graphicsパッケージ",
 "syntax": "axis(side, at = NULL, labels = TRUE, tick = TRUE, line = NA, pos = NA, outer = FALSE, font = NA, lty = \"solid\", lwd = 1, lwd.ticks = lwd, col = NULL, col.ticks = NULL, hadj = NA, padj = NA, gap.axis = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add an Axis to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nplot(1:4, rnorm(4), axes = FALSE)\naxis(1, 1:4, LETTERS[1:4])\naxis(2)\nbox() #- to make it look \"as usual\"\n\nplot(1:7, rnorm(7), main = \"axis() examples\",\n     type = \"s\", xaxt = \"n\", frame.plot = FALSE, col = \"red\")\naxis(1, 1:7, LETTERS[1:7], col.axis = \"blue\")\n# unusual options:\naxis(4, col = \"violet\", col.axis = \"dark violet\", lwd = 2)\naxis(3, col = \"gold\", lty = 2, lwd = 0.5)\n\n# one way to have a custom x axis\nplot(1:10, xaxt = \"n\")\naxis(1, xaxp = c(2, 9, 7))\n\n## Changing default gap between labels:\nplot(0:100, type=\"n\", axes=FALSE, ann=FALSE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "axTicks",
 "category": "graphicsパッケージ",
 "syntax": "axTicks(side, axp = NULL, usr = NULL, log = NULL, nintLog = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Compute Axis Tickmark Locations」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": " plot(1:7, 10*21:27)\n axTicks(1)\n axTicks(2)\n stopifnot(identical(axTicks(1), axTicks(3)),\n           identical(axTicks(2), axTicks(4)))\n\n## Show how axTicks() and axis() correspond :\nop <- par(mfrow = c(3, 1))\nfor(x in 9999 * c(1, 2, 8)) {\n    plot(x, 9, log = \"x\")\n    cat(formatC(par(\"xaxp\"), width = 5),\";\", T <- axTicks(1),\"\\n\")\n    rug(T, col =  adjustcolor(\"red\", 0.5), lwd = 4)\n}\npar(op)\n\nx <- 9.9*10^(-3:10)\nplot(x, 1:14, log = \"x\")\naxTicks(1) # now length 7\naxTicks(1, nintLog = Inf) # rather too many\n\n## An example using axTicks() without reference to an existing plot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barplot",
 "category": "graphicsパッケージ",
 "syntax": "barplot(height, ...) barplotdefault(height, width = 1, space = NULL, names.arg = NULL, legend.text = NULL, beside = FALSE, horiz = FALSE, density = NULL, angle = 45, col = NULL, border = par(\"fg\"), main = NULL, sub = NULL, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, xpd = TRUE, log = \"\", axes = TRUE, axisnames = TRUE, cex.axis = par(\"cex.axis\"), cex.names = par(\"cex.axis\"), inside = TRUE, plot = TRUE, axis.lty = 0, offset = 0, add = FALSE, ann = !add && par(\"ann\"), args.legend = NULL,...",
 "description": "graphics パッケージの関数で、公式見出しは「Bar Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "# Formula method\nbarplot(GNP ~ Year, data = longley)\nbarplot(cbind(Employed, Unemployed) ~ Year, data = longley)\n\n## 3rd form of formula - 2 categories :\nop <- par(mfrow = 2:1, mgp = c(3,1,0)/2, mar = .1+c(3,3:1))\nsummary(d.Titanic <- as.data.frame(Titanic))\nbarplot(Freq ~ Class + Survived, data = d.Titanic,\n        subset = Age == \"Adult\" & Sex == \"Male\",\n        main = \"barplot(Freq ~ Class + Survived, *)\", ylab = \"# {passengers}\", legend.text = TRUE)\n# Corresponding table :\n(xt <- xtabs(Freq ~ Survived + Class + Sex, d.Titanic, subset = Age==\"Adult\"))\n# Alternatively, a mosaic plot :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barplot.default",
 "category": "graphicsパッケージ",
 "syntax": "barplot(height, ...) barplotdefault(height, width = 1, space = NULL, names.arg = NULL, legend.text = NULL, beside = FALSE, horiz = FALSE, density = NULL, angle = 45, col = NULL, border = par(\"fg\"), main = NULL, sub = NULL, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, xpd = TRUE, log = \"\", axes = TRUE, axisnames = TRUE, cex.axis = par(\"cex.axis\"), cex.names = par(\"cex.axis\"), inside = TRUE, plot = TRUE, axis.lty = 0, offset = 0, add = FALSE, ann = !add && par(\"ann\"), args.legend = NULL,...",
 "description": "graphics パッケージの関数で、公式見出しは「Bar Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "# Formula method\nbarplot(GNP ~ Year, data = longley)\nbarplot(cbind(Employed, Unemployed) ~ Year, data = longley)\n\n## 3rd form of formula - 2 categories :\nop <- par(mfrow = 2:1, mgp = c(3,1,0)/2, mar = .1+c(3,3:1))\nsummary(d.Titanic <- as.data.frame(Titanic))\nbarplot(Freq ~ Class + Survived, data = d.Titanic,\n        subset = Age == \"Adult\" & Sex == \"Male\",\n        main = \"barplot(Freq ~ Class + Survived, *)\", ylab = \"# {passengers}\", legend.text = TRUE)\n# Corresponding table :\n(xt <- xtabs(Freq ~ Survived + Class + Sex, d.Titanic, subset = Age==\"Adult\"))\n# Alternatively, a mosaic plot :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "barplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "barplot(height, ...) barplotdefault(height, width = 1, space = NULL, names.arg = NULL, legend.text = NULL, beside = FALSE, horiz = FALSE, density = NULL, angle = 45, col = NULL, border = par(\"fg\"), main = NULL, sub = NULL, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, xpd = TRUE, log = \"\", axes = TRUE, axisnames = TRUE, cex.axis = par(\"cex.axis\"), cex.names = par(\"cex.axis\"), inside = TRUE, plot = TRUE, axis.lty = 0, offset = 0, add = FALSE, ann = !add && par(\"ann\"), args.legend = NULL,...",
 "description": "graphics パッケージの関数で、公式見出しは「Bar Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "# Formula method\nbarplot(GNP ~ Year, data = longley)\nbarplot(cbind(Employed, Unemployed) ~ Year, data = longley)\n\n## 3rd form of formula - 2 categories :\nop <- par(mfrow = 2:1, mgp = c(3,1,0)/2, mar = .1+c(3,3:1))\nsummary(d.Titanic <- as.data.frame(Titanic))\nbarplot(Freq ~ Class + Survived, data = d.Titanic,\n        subset = Age == \"Adult\" & Sex == \"Male\",\n        main = \"barplot(Freq ~ Class + Survived, *)\", ylab = \"# {passengers}\", legend.text = TRUE)\n# Corresponding table :\n(xt <- xtabs(Freq ~ Survived + Class + Sex, d.Titanic, subset = Age==\"Adult\"))\n# Alternatively, a mosaic plot :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "box",
 "category": "graphicsパッケージ",
 "syntax": "box(which = \"plot\", lty = \"solid\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw a Box around a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(1:7, abs(stats::rnorm(7)), type = \"h\", axes = FALSE)\naxis(1, at = 1:7, labels = letters[1:7])\nbox(lty = '1373', col = 'red')",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "boxplot.matrix",
 "category": "graphicsパッケージ",
 "syntax": "boxplotmatrix(x, use.cols = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw a Boxplot for each Column (Row) of a Matrix」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Very similar to the example in ?boxplot\nmat <- cbind(Uni05 = (1:100)/21, Norm = rnorm(100),\n             T5 = rt(100, df = 5), Gam2 = rgamma(100, shape = 2))\nboxplot(mat, main = \"boxplot.matrix(...., main = ...)\",\n        notch = TRUE, col = 1:4)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "boxplot",
 "category": "graphicsパッケージ",
 "syntax": "boxplot(x, ...) boxplotformula(formula, data = NULL, ..., subset, na.action = NULL, xlab = mklab(y_var = horizontal), ylab = mklab(y_var =!horizontal), add = FALSE, ann = !add, horizontal = FALSE, drop = FALSE, sep = \".\", lex.order = FALSE) boxplotdefault(x, ..., range = 1.5, width = NULL, varwidth = FALSE, notch = FALSE, outline = TRUE, names, plot = TRUE, border = par(\"fg\"), col = \"lightgray\", log = \"\", pars = list(boxwex = 0.8, staplewex = 0.5, outwex = 0.5), ann = !add, horizontal = FALSE...",
 "description": "graphics パッケージの関数で、公式見出しは「Box Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## boxplot on a formula:\nboxplot(count ~ spray, data = InsectSprays, col = \"lightgray\")\n# *add* notches (somewhat funny here <--> warning \"notches .. outside hinges\"):\nboxplot(count ~ spray, data = InsectSprays,\n        notch = TRUE, add = TRUE, col = \"blue\")\n\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"y\")\n## horizontal=TRUE, switching  y <--> x :\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"x\", horizontal=TRUE)\n\nrb <- boxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "boxplot.default",
 "category": "graphicsパッケージ",
 "syntax": "boxplot(x, ...) boxplotformula(formula, data = NULL, ..., subset, na.action = NULL, xlab = mklab(y_var = horizontal), ylab = mklab(y_var =!horizontal), add = FALSE, ann = !add, horizontal = FALSE, drop = FALSE, sep = \".\", lex.order = FALSE) boxplotdefault(x, ..., range = 1.5, width = NULL, varwidth = FALSE, notch = FALSE, outline = TRUE, names, plot = TRUE, border = par(\"fg\"), col = \"lightgray\", log = \"\", pars = list(boxwex = 0.8, staplewex = 0.5, outwex = 0.5), ann = !add, horizontal = FALSE...",
 "description": "graphics パッケージの関数で、公式見出しは「Box Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## boxplot on a formula:\nboxplot(count ~ spray, data = InsectSprays, col = \"lightgray\")\n# *add* notches (somewhat funny here <--> warning \"notches .. outside hinges\"):\nboxplot(count ~ spray, data = InsectSprays,\n        notch = TRUE, add = TRUE, col = \"blue\")\n\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"y\")\n## horizontal=TRUE, switching  y <--> x :\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"x\", horizontal=TRUE)\n\nrb <- boxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "boxplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "boxplot(x, ...) boxplotformula(formula, data = NULL, ..., subset, na.action = NULL, xlab = mklab(y_var = horizontal), ylab = mklab(y_var =!horizontal), add = FALSE, ann = !add, horizontal = FALSE, drop = FALSE, sep = \".\", lex.order = FALSE) boxplotdefault(x, ..., range = 1.5, width = NULL, varwidth = FALSE, notch = FALSE, outline = TRUE, names, plot = TRUE, border = par(\"fg\"), col = \"lightgray\", log = \"\", pars = list(boxwex = 0.8, staplewex = 0.5, outwex = 0.5), ann = !add, horizontal = FALSE...",
 "description": "graphics パッケージの関数で、公式見出しは「Box Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## boxplot on a formula:\nboxplot(count ~ spray, data = InsectSprays, col = \"lightgray\")\n# *add* notches (somewhat funny here <--> warning \"notches .. outside hinges\"):\nboxplot(count ~ spray, data = InsectSprays,\n        notch = TRUE, add = TRUE, col = \"blue\")\n\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"y\")\n## horizontal=TRUE, switching  y <--> x :\nboxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\",\n        log = \"x\", horizontal=TRUE)\n\nrb <- boxplot(decrease ~ treatment, data = OrchardSprays, col = \"bisque\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "bxp",
 "category": "graphicsパッケージ",
 "syntax": "bxp(z, notch = FALSE, width = NULL, varwidth = FALSE, outline = TRUE, notch.frac = 0.5, log = \"\", border = par(\"fg\"), pars = NULL, frame.plot = axes, horizontal = FALSE, ann = TRUE, add = FALSE, at = NULL, show.names = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw Box Plots from Summaries」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)\nset.seed(753)\n(bx.p <- boxplot(split(rt(100, 4), gl(5, 20))))\nop <- par(mfrow =  c(2, 2))\nbxp(bx.p, xaxt = \"n\")\nbxp(bx.p, notch = TRUE, axes = FALSE, pch = 4, boxfill = 1:5)\nbxp(bx.p, notch = TRUE, boxfill = \"lightblue\", frame.plot = FALSE,\n    outline = FALSE, main = \"bxp(*, frame.plot= FALSE, outline= FALSE)\")\nbxp(bx.p, notch = TRUE, boxfill = \"lightblue\", border = 2:6,\n    ylim = c(-4,4), pch = 22, bg = \"green\", log = \"x\",\n    main = \"... log = 'x', ylim = *\")\npar(op)\nop <- par(mfrow = c(1, 2))\n\n## single group -- no label",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cdplot",
 "category": "graphicsパッケージ",
 "syntax": "cdplot(x, ...) cdplotdefault(x, y, plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), weights = NULL, ...) cdplotformula(formula, data = list(), plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), ......",
 "description": "graphics パッケージの関数で、公式見出しは「Conditional Density Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## NASA space shuttle o-ring failures\nfail <- factor(c(2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 2, 1, 2, 1, 1, 1,\n                 1, 2, 1, 1, 1, 1, 1),\n               levels = 1:2, labels = c(\"no\", \"yes\"))\ntemperature <- c(53, 57, 58, 63, 66, 67, 67, 67, 68, 69, 70, 70,\n                 70, 70, 72, 73, 75, 75, 76, 76, 78, 79, 81)\n\n## CD plot\ncdplot(fail ~ temperature)\ncdplot(fail ~ temperature, bw = 2)\ncdplot(fail ~ temperature, bw = \"SJ\")\n\n## compare with spinogram\n(spineplot(fail ~ temperature, breaks = 3))\n\n## highlighting for failures\ncdplot(fail ~ temperature, ylevels = 2:1)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cdplot.default",
 "category": "graphicsパッケージ",
 "syntax": "cdplot(x, ...) cdplotdefault(x, y, plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), weights = NULL, ...) cdplotformula(formula, data = list(), plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), ......",
 "description": "graphics パッケージの関数で、公式見出しは「Conditional Density Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## NASA space shuttle o-ring failures\nfail <- factor(c(2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 2, 1, 2, 1, 1, 1,\n                 1, 2, 1, 1, 1, 1, 1),\n               levels = 1:2, labels = c(\"no\", \"yes\"))\ntemperature <- c(53, 57, 58, 63, 66, 67, 67, 67, 68, 69, 70, 70,\n                 70, 70, 72, 73, 75, 75, 76, 76, 78, 79, 81)\n\n## CD plot\ncdplot(fail ~ temperature)\ncdplot(fail ~ temperature, bw = 2)\ncdplot(fail ~ temperature, bw = \"SJ\")\n\n## compare with spinogram\n(spineplot(fail ~ temperature, breaks = 3))\n\n## highlighting for failures\ncdplot(fail ~ temperature, ylevels = 2:1)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cdplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "cdplot(x, ...) cdplotdefault(x, y, plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), weights = NULL, ...) cdplotformula(formula, data = list(), plot = TRUE, tol.ylab = 0.05, ylevels = NULL, bw = \"nrd0\", n = 512, from = NULL, to = NULL, col = NULL, border = 1, main = \"\", xlab = NULL, ylab = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), ......",
 "description": "graphics パッケージの関数で、公式見出しは「Conditional Density Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## NASA space shuttle o-ring failures\nfail <- factor(c(2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 2, 1, 2, 1, 1, 1,\n                 1, 2, 1, 1, 1, 1, 1),\n               levels = 1:2, labels = c(\"no\", \"yes\"))\ntemperature <- c(53, 57, 58, 63, 66, 67, 67, 67, 68, 69, 70, 70,\n                 70, 70, 72, 73, 75, 75, 76, 76, 78, 79, 81)\n\n## CD plot\ncdplot(fail ~ temperature)\ncdplot(fail ~ temperature, bw = 2)\ncdplot(fail ~ temperature, bw = \"SJ\")\n\n## compare with spinogram\n(spineplot(fail ~ temperature, breaks = 3))\n\n## highlighting for failures\ncdplot(fail ~ temperature, ylevels = 2:1)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "clip",
 "category": "graphicsパッケージ",
 "syntax": "clip(x1, x2, y1, y2)",
 "description": "graphics パッケージの関数で、公式見出しは「Set Clipping Region」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- rnorm(1000)\nhist(x, xlim = c(-4,4))\nusr <- par(\"usr\")\nclip(usr[1], -2, usr[3], usr[4])\nhist(x, col = 'red', add = TRUE)\nclip(2, usr[2], usr[3], usr[4])\nhist(x, col = 'blue', add = TRUE)\ndo.call(\"clip\", as.list(usr))  # reset to plot region",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contour",
 "category": "graphicsパッケージ",
 "syntax": "contour(x, ...) contourdefault(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, nlevels = 10, levels = pretty(zlim, nlevels), labels = NULL, xlim = range(x, finite = TRUE), ylim = range(y, finite = TRUE), zlim = range(z, finite = TRUE), labcex = 0.6, drawlabels = TRUE, method = \"flattest\", vfont, axes = TRUE, frame.plot = axes, col = par(\"fg\"), lty = par(\"lty\"), lwd = par(\"lwd\"), add = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Display Contours」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices) # for colours\nx <- -6:16\nop <- par(mfrow = c(2, 2))\ncontour(outer(x, x), method = \"edge\", vfont = c(\"sans serif\", \"plain\"))\nz <- outer(x, sqrt(abs(x)), FUN = `/`)\nimage(x, x, z)\ncontour(x, x, z, col = \"pink\", add = TRUE, method = \"edge\",\n        vfont = c(\"sans serif\", \"plain\"))\ncontour(x, x, z, ylim = c(1, 6), method = \"simple\", labcex = 1,\n        xlab = quote(x[1]), ylab = quote(x[2]))\ncontour(x, x, z, ylim = c(-6, 6), nlevels = 20, lty = 2, method = \"simple\",\n        main = \"20 levels; \\\"simple\\\" labelling method\")\npar(op)\n\n## Passing multiple colours / lty / lwd :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "contour.default",
 "category": "graphicsパッケージ",
 "syntax": "contour(x, ...) contourdefault(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, nlevels = 10, levels = pretty(zlim, nlevels), labels = NULL, xlim = range(x, finite = TRUE), ylim = range(y, finite = TRUE), zlim = range(z, finite = TRUE), labcex = 0.6, drawlabels = TRUE, method = \"flattest\", vfont, axes = TRUE, frame.plot = axes, col = par(\"fg\"), lty = par(\"lty\"), lwd = par(\"lwd\"), add = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Display Contours」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices) # for colours\nx <- -6:16\nop <- par(mfrow = c(2, 2))\ncontour(outer(x, x), method = \"edge\", vfont = c(\"sans serif\", \"plain\"))\nz <- outer(x, sqrt(abs(x)), FUN = `/`)\nimage(x, x, z)\ncontour(x, x, z, col = \"pink\", add = TRUE, method = \"edge\",\n        vfont = c(\"sans serif\", \"plain\"))\ncontour(x, x, z, ylim = c(1, 6), method = \"simple\", labcex = 1,\n        xlab = quote(x[1]), ylab = quote(x[2]))\ncontour(x, x, z, ylim = c(-6, 6), nlevels = 20, lty = 2, method = \"simple\",\n        main = \"20 levels; \\\"simple\\\" labelling method\")\npar(op)\n\n## Passing multiple colours / lty / lwd :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grconvertX",
 "category": "graphicsパッケージ",
 "syntax": "grconvertX(x, from = \"user\", to = \"user\") grconvertY(y, from = \"user\", to = \"user\")",
 "description": "graphics パッケージの関数で、公式見出しは「Convert between Graphics Coordinate Systems」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(omd=c(0.1, 0.9, 0.1, 0.9), mfrow = c(1, 2))\nplot(1:4)\nfor(tp in c(\"in\", \"dev\", \"ndc\", \"nfc\", \"npc\", \"nic\", \"lines\", \"chars\"))\n    print(grconvertX(c(1.0, 4.0), \"user\", tp))\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grconvertY",
 "category": "graphicsパッケージ",
 "syntax": "grconvertX(x, from = \"user\", to = \"user\") grconvertY(y, from = \"user\", to = \"user\")",
 "description": "graphics パッケージの関数で、公式見出しは「Convert between Graphics Coordinate Systems」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(omd=c(0.1, 0.9, 0.1, 0.9), mfrow = c(1, 2))\nplot(1:4)\nfor(tp in c(\"in\", \"dev\", \"ndc\", \"nfc\", \"npc\", \"nic\", \"lines\", \"chars\"))\n    print(grconvertX(c(1.0, 4.0), \"user\", tp))\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coplot",
 "category": "graphicsパッケージ",
 "syntax": "coplot(formula, data, given.values, panel = points, rows, columns, show.given = TRUE, col = par(\"fg\"), pch = par(\"pch\"), bar.bg = c(num = gray(0.8), fac = gray(0.95)), xlab = c(x.name, paste(\"Given :\", a.name)), ylab = c(y.name, paste(\"Given :\", b.name)), subscripts = FALSE, axlabels = function(f) abbreviate(levels(f)), number = 6, overlap = 0.5, xlim, ylim, ...) co.intervals(x, number = 6, overlap = 0.5)",
 "description": "graphics パッケージの関数で、公式見出しは「Conditioning Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Tonga Trench Earthquakes\ncoplot(lat ~ long | depth, data = quakes)\ngiven.depth <- co.intervals(quakes$depth, number = 4, overlap = .1)\ncoplot(lat ~ long | depth, data = quakes, given.values = given.depth, rows = 1)\n\n## Conditioning on 2 variables:\nll.dm <- lat ~ long | depth * mag\ncoplot(ll.dm, data = quakes)\ncoplot(ll.dm, data = quakes, number = c(4, 7), show.given = c(TRUE, FALSE))\ncoplot(ll.dm, data = quakes, number = c(3, 7),\n       overlap = c(-.5, .1)) # negative overlap DROPS values\n\n## given two factors\nIndex <- seq_len(nrow(warpbreaks)) # to get nicer default labels",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "co.intervals",
 "category": "graphicsパッケージ",
 "syntax": "coplot(formula, data, given.values, panel = points, rows, columns, show.given = TRUE, col = par(\"fg\"), pch = par(\"pch\"), bar.bg = c(num = gray(0.8), fac = gray(0.95)), xlab = c(x.name, paste(\"Given :\", a.name)), ylab = c(y.name, paste(\"Given :\", b.name)), subscripts = FALSE, axlabels = function(f) abbreviate(levels(f)), number = 6, overlap = 0.5, xlim, ylim, ...) co.intervals(x, number = 6, overlap = 0.5)",
 "description": "graphics パッケージの関数で、公式見出しは「Conditioning Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Tonga Trench Earthquakes\ncoplot(lat ~ long | depth, data = quakes)\ngiven.depth <- co.intervals(quakes$depth, number = 4, overlap = .1)\ncoplot(lat ~ long | depth, data = quakes, given.values = given.depth, rows = 1)\n\n## Conditioning on 2 variables:\nll.dm <- lat ~ long | depth * mag\ncoplot(ll.dm, data = quakes)\ncoplot(ll.dm, data = quakes, number = c(4, 7), show.given = c(TRUE, FALSE))\ncoplot(ll.dm, data = quakes, number = c(3, 7),\n       overlap = c(-.5, .1)) # negative overlap DROPS values\n\n## given two factors\nIndex <- seq_len(nrow(warpbreaks)) # to get nicer default labels",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "curve",
 "category": "graphicsパッケージ",
 "syntax": "curve(expr, from = NULL, to = NULL, n = 101, add = FALSE, type = \"l\", xname = \"x\", xlab = xname, ylab = NULL, log = NULL, xlim = NULL, ...) plotfunction(x, y = 0, to = 1, from = y, xlim = NULL, ylab = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw Function Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(qnorm) # default range c(0, 1) is appropriate here,\n            # but end values are -/+Inf and so are omitted.\nplot(qlogis, main = \"The Inverse Logit : qlogis()\")\nabline(h = 0, v = 0:2/2, lty = 3, col = \"gray\")\n\ncurve(sin, -2*pi, 2*pi, xname = \"t\")\ncurve(tan, xname = \"t\", add = NA,\n      main = \"curve(tan)  --> same x-scale as previous plot\")\n\nop <- par(mfrow = c(2, 2))\ncurve(x^3 - 3*x, -2, 2)\ncurve(x^2 - 2, add = TRUE, col = \"violet\")\n\n## simple and advanced versions, quite similar:\nplot(cos, -pi,  3*pi)\ncurve(cos, xlim = c(-pi, 3*pi), n = 1001, col = \"blue\", add = TRUE)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.function",
 "category": "graphicsパッケージ",
 "syntax": "curve(expr, from = NULL, to = NULL, n = 101, add = FALSE, type = \"l\", xname = \"x\", xlab = xname, ylab = NULL, log = NULL, xlim = NULL, ...) plotfunction(x, y = 0, to = 1, from = y, xlim = NULL, ylab = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw Function Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(qnorm) # default range c(0, 1) is appropriate here,\n            # but end values are -/+Inf and so are omitted.\nplot(qlogis, main = \"The Inverse Logit : qlogis()\")\nabline(h = 0, v = 0:2/2, lty = 3, col = \"gray\")\n\ncurve(sin, -2*pi, 2*pi, xname = \"t\")\ncurve(tan, xname = \"t\", add = NA,\n      main = \"curve(tan)  --> same x-scale as previous plot\")\n\nop <- par(mfrow = c(2, 2))\ncurve(x^3 - 3*x, -2, 2)\ncurve(x^2 - 2, add = TRUE, col = \"violet\")\n\n## simple and advanced versions, quite similar:\nplot(cos, -pi,  3*pi)\ncurve(cos, xlim = c(-pi, 3*pi), n = 1001, col = \"blue\", add = TRUE)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotchart",
 "category": "graphicsパッケージ",
 "syntax": "dotchart(x, labels = NULL, groups = NULL, gdata = NULL, offset = 1/8, ann = par(\"ann\"), xaxt = par(\"xaxt\"), frame.plot = TRUE, log = \"\", cex = par(\"cex\"), pt.cex = cex, pch = 21, gpch = 21, bg = par(\"bg\"), color = par(\"fg\"), gcolor = par(\"fg\"), lcolor = \"gray\", xlim = range(x[is.finite(x)]), main = NULL, xlab = NULL, ylab = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Cleveland's Dot Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "dotchart(VADeaths, main = \"Death Rates in Virginia - 1940\")\n\nop <- par(xaxs = \"i\")  # 0 -- 100%\ndotchart(t(VADeaths), xlim = c(0,100), bg = \"skyblue\",\n         main = \"Death Rates in Virginia - 1940\", xlab = \"rate [ % ]\",\n         ylab = \"Grouping:  Age  x   Urbanity . Gender\")\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "filled.contour",
 "category": "graphicsパッケージ",
 "syntax": "filled.contour(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, xlim = range(x, finite = TRUE), ylim = range(y, finite = TRUE), zlim = range(z, finite = TRUE), levels = pretty(zlim, nlevels), nlevels = 20, color.palette = function(n) hcl.colors(n, \"YlOrRd\", rev = TRUE), col = color.palette(length(levels) - 1), plot.title, plot.axes, key.title, key.axes, asp = NA, xaxs = \"i\", yaxs = \"i\", las = 1, axes = TRUE, frame.plot = axes, ...) .filled.contour(x, y, z, levels, ...",
 "description": "graphics パッケージの関数で、公式見出しは「Level (Contour) Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(\"grDevices\") # for colours\nfilled.contour(volcano, asp = 1) # simple\n\nx <- 10*1:nrow(volcano)\ny <- 10*1:ncol(volcano)\nfilled.contour(x, y, volcano,\n    color.palette = function(n) hcl.colors(n, \"terrain\"),\n    plot.title = title(main = \"The Topography of Maunga Whau\",\n    xlab = \"Meters North\", ylab = \"Meters West\"),\n    plot.axes = { axis(1, seq(100, 800, by = 100))\n                  axis(2, seq(100, 600, by = 100)) },\n    key.title = title(main = \"Height\\n(meters)\"),\n    key.axes = axis(4, seq(90, 190, by = 10)))  # maybe also asp = 1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".filled.contour",
 "category": "graphicsパッケージ",
 "syntax": "filled.contour(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, xlim = range(x, finite = TRUE), ylim = range(y, finite = TRUE), zlim = range(z, finite = TRUE), levels = pretty(zlim, nlevels), nlevels = 20, color.palette = function(n) hcl.colors(n, \"YlOrRd\", rev = TRUE), col = color.palette(length(levels) - 1), plot.title, plot.axes, key.title, key.axes, asp = NA, xaxs = \"i\", yaxs = \"i\", las = 1, axes = TRUE, frame.plot = axes, ...) .filled.contour(x, y, z, levels, ...",
 "description": "graphics パッケージの関数で、公式見出しは「Level (Contour) Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(\"grDevices\") # for colours\nfilled.contour(volcano, asp = 1) # simple\n\nx <- 10*1:nrow(volcano)\ny <- 10*1:ncol(volcano)\nfilled.contour(x, y, volcano,\n    color.palette = function(n) hcl.colors(n, \"terrain\"),\n    plot.title = title(main = \"The Topography of Maunga Whau\",\n    xlab = \"Meters North\", ylab = \"Meters West\"),\n    plot.axes = { axis(1, seq(100, 800, by = 100))\n                  axis(2, seq(100, 600, by = 100)) },\n    key.title = title(main = \"Height\\n(meters)\"),\n    key.axes = axis(4, seq(90, 190, by = 10)))  # maybe also asp = 1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fourfoldplot",
 "category": "graphicsパッケージ",
 "syntax": "fourfoldplot(x, color = c(\"#99CCFF\", \"#6699CC\"), conf.level = 0.95, std = c(\"margins\", \"ind.max\", \"all.max\"), margin = c(1, 2), space = 0.2, main = NULL, mfrow = NULL, mfcol = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Fourfold Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Use the Berkeley admission data as in Friendly (1995).\nx <- aperm(UCBAdmissions, c(2, 1, 3))\ndimnames(x)[[2]] <- c(\"Yes\", \"No\")\nnames(dimnames(x)) <- c(\"Sex\", \"Admit?\", \"Department\")\nstats::ftable(x)\n\n## Fourfold display of data aggregated over departments, with\n## frequencies standardized to equate the margins for admission\n## and sex.\n## Figure 1 in Friendly (1994).\nfourfoldplot(marginSums(x, c(1, 2)))\n\n## Fourfold display of x, with frequencies in each table\n## standardized to equate the margins for admission and sex.\n## Figure 2 in Friendly (1994).\nfourfoldplot(x)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.new",
 "category": "graphicsパッケージ",
 "syntax": "plot.new() frame()",
 "description": "graphics パッケージの関数で、公式見出しは「Create / Start a New Plot Frame」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot.new",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "frame",
 "category": "graphicsパッケージ",
 "syntax": "plot.new() frame()",
 "description": "graphics パッケージの関数で、公式見出しは「Create / Start a New Plot Frame」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "frame",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphics-defunct",
 "category": "graphicsパッケージ",
 "syntax": "# Defunct in 1.3.0 dotplot(...) stripplot(...) # Defunct in 1.6.0 piechart(x, labels = names(x), edges = 200, radius = 0.8, density = NULL, angle = 45, col = NULL, main = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Defunct Functions in Package graphics」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "graphics-defunct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "piechart",
 "category": "graphicsパッケージ",
 "syntax": "# Defunct in 1.3.0 dotplot(...) stripplot(...) # Defunct in 1.6.0 piechart(x, labels = names(x), edges = 200, radius = 0.8, density = NULL, angle = 45, col = NULL, main = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Defunct Functions in Package graphics」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "piechart",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphics-package",
 "category": "graphicsパッケージ",
 "syntax": "graphics-package",
 "description": "graphics パッケージのドキュメント見出し「The R Graphics Package」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "graphics-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphics",
 "category": "graphicsパッケージ",
 "syntax": "graphics",
 "description": "graphics パッケージの関数で、公式見出しは「The R Graphics Package」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "graphics",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "grid",
 "category": "graphicsパッケージ",
 "syntax": "grid(nx = NULL, ny = nx, col = \"lightgray\", lty = \"dotted\", lwd = par(\"lwd\"), equilogs = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Grid to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(1:3)\ngrid(NA, 5, lwd = 2) # grid only in y-direction\n\n## maybe change the desired number of tick marks:  par(lab = c(mx, my, 7))\nop <- par(mfcol = 1:2)\nwith(iris,\n     {\n     plot(Sepal.Length, Sepal.Width, col = as.integer(Species),\n          xlim = c(4, 8), ylim = c(2, 4.5), panel.first = grid(),\n          main = \"with(iris,  plot(...., panel.first = grid(), ..) )\")\n     plot(Sepal.Length, Sepal.Width, col = as.integer(Species),\n          panel.first = grid(3, lty = 1, lwd = 2),\n          main = \"... panel.first = grid(3, lty = 1, lwd = 2), ..\")\n     }\n    )\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hist.POSIXt",
 "category": "graphicsパッケージ",
 "syntax": "histPOSIXt(x, breaks, ..., xlab = deparse1(substitute(x)), plot = TRUE, freq = FALSE, start.on.monday = TRUE, format, right = TRUE) histDate(x, breaks, ..., xlab = deparse1(substitute(x)), plot = TRUE, freq = FALSE, start.on.monday = TRUE, format, right = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Histogram of a Date or Date-Time Object」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "hist(.leap.seconds, \"years\", freq = TRUE)\nbrks <- seq(ISOdate(1970, 1, 1), ISOdate(2030, 1, 1), \"5 years\")\nhist(.leap.seconds, brks)\nrug(.leap.seconds, lwd=2)\n## show that  'include.lowest' \"works\"\nstopifnot(identical(c(2L, rep(1L,11)),\n   hist(brks, brks, plot=FALSE, include.lowest=TRUE )$counts))\ntools::assertError(verbose=TRUE, ##--> 'breaks' do not span range of 'x'\n   hist(brks, brks, plot=FALSE, include.lowest=FALSE))\n## The default fuzz in hist.default()  \"kills\" this, with a \"wrong\" message:\ntry ( hist(brks[-13] + 1, brks, include.lowest = FALSE) )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hist.Date",
 "category": "graphicsパッケージ",
 "syntax": "histPOSIXt(x, breaks, ..., xlab = deparse1(substitute(x)), plot = TRUE, freq = FALSE, start.on.monday = TRUE, format, right = TRUE) histDate(x, breaks, ..., xlab = deparse1(substitute(x)), plot = TRUE, freq = FALSE, start.on.monday = TRUE, format, right = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Histogram of a Date or Date-Time Object」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "hist(.leap.seconds, \"years\", freq = TRUE)\nbrks <- seq(ISOdate(1970, 1, 1), ISOdate(2030, 1, 1), \"5 years\")\nhist(.leap.seconds, brks)\nrug(.leap.seconds, lwd=2)\n## show that  'include.lowest' \"works\"\nstopifnot(identical(c(2L, rep(1L,11)),\n   hist(brks, brks, plot=FALSE, include.lowest=TRUE )$counts))\ntools::assertError(verbose=TRUE, ##--> 'breaks' do not span range of 'x'\n   hist(brks, brks, plot=FALSE, include.lowest=FALSE))\n## The default fuzz in hist.default()  \"kills\" this, with a \"wrong\" message:\ntry ( hist(brks[-13] + 1, brks, include.lowest = FALSE) )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hist",
 "category": "graphicsパッケージ",
 "syntax": "hist(x, ...) histdefault(x, breaks = \"Sturges\", freq = NULL, probability = !freq, include.lowest = TRUE, right = TRUE, fuzz = 1e-7, density = NULL, angle = 45, col = \"lightgray\", border = NULL, main = paste(\"Histogram of\" , xname), xlim = range(breaks), ylim = NULL, xlab = xname, ylab, axes = TRUE, plot = TRUE, labels = FALSE, nclass = NULL, warn.unused = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Histograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2))\nhist(islands)\nutils::str(hist(islands, col = \"gray\", labels = TRUE))\n\nhist(sqrt(islands), breaks = 12, col = \"lightblue\", border = \"pink\")\n##-- For non-equidistant breaks, counts should NOT be graphed unscaled:\nr <- hist(sqrt(islands), breaks = c(4*0:5, 10*3:5, 70, 100, 140),\n          col = \"blue1\")\ntext(r$mids, r$density, r$counts, adj = c(.5, -.5), col = \"blue3\")\nsapply(r[2:3], sum)\nsum(r$density * diff(r$breaks)) # == 1\nlines(r, lty = 3, border = \"purple\") # -> lines.histogram(*)\npar(op)\n\nrequire(utils) # for str",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hist.default",
 "category": "graphicsパッケージ",
 "syntax": "hist(x, ...) histdefault(x, breaks = \"Sturges\", freq = NULL, probability = !freq, include.lowest = TRUE, right = TRUE, fuzz = 1e-7, density = NULL, angle = 45, col = \"lightgray\", border = NULL, main = paste(\"Histogram of\" , xname), xlim = range(breaks), ylim = NULL, xlab = xname, ylab, axes = TRUE, plot = TRUE, labels = FALSE, nclass = NULL, warn.unused = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Histograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2))\nhist(islands)\nutils::str(hist(islands, col = \"gray\", labels = TRUE))\n\nhist(sqrt(islands), breaks = 12, col = \"lightblue\", border = \"pink\")\n##-- For non-equidistant breaks, counts should NOT be graphed unscaled:\nr <- hist(sqrt(islands), breaks = c(4*0:5, 10*3:5, 70, 100, 140),\n          col = \"blue1\")\ntext(r$mids, r$density, r$counts, adj = c(.5, -.5), col = \"blue3\")\nsapply(r[2:3], sum)\nsum(r$density * diff(r$breaks)) # == 1\nlines(r, lty = 3, border = \"purple\") # -> lines.histogram(*)\npar(op)\n\nrequire(utils) # for str",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "identify",
 "category": "graphicsパッケージ",
 "syntax": "identify(x, ...) identifydefault(x, y = NULL, labels = seq_along(x), pos = FALSE, n = length(x), plot = TRUE, atpen = FALSE, offset = 0.5, tolerance = 0.25, order = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Identify Points in a Scatter Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## A function to use identify to select points, and overplot the\n## points with another symbol as they are selected\nidentifyPch <- function(x, y = NULL, n = length(x), plot = FALSE, pch = 19, ...)\n{\n    xy <- xy.coords(x, y); x <- xy$x; y <- xy$y\n    sel <- rep(FALSE, length(x))\n    while(sum(sel) < n) {\n        ans <- identify(x[!sel], y[!sel], labels = which(!sel), n = 1, plot = plot, ...)\n        if(!length(ans)) break\n        ans <- which(!sel)[ans]\n        points(x[ans], y[ans], pch = pch)\n        sel[ans] <- TRUE\n    }\n    ## return indices of selected points\n    which(sel)\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "identify.default",
 "category": "graphicsパッケージ",
 "syntax": "identify(x, ...) identifydefault(x, y = NULL, labels = seq_along(x), pos = FALSE, n = length(x), plot = TRUE, atpen = FALSE, offset = 0.5, tolerance = 0.25, order = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Identify Points in a Scatter Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## A function to use identify to select points, and overplot the\n## points with another symbol as they are selected\nidentifyPch <- function(x, y = NULL, n = length(x), plot = FALSE, pch = 19, ...)\n{\n    xy <- xy.coords(x, y); x <- xy$x; y <- xy$y\n    sel <- rep(FALSE, length(x))\n    while(sum(sel) < n) {\n        ans <- identify(x[!sel], y[!sel], labels = which(!sel), n = 1, plot = plot, ...)\n        if(!length(ans)) break\n        ans <- which(!sel)[ans]\n        points(x[ans], y[ans], pch = pch)\n        sel[ans] <- TRUE\n    }\n    ## return indices of selected points\n    which(sel)\n}\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "image.default",
 "category": "graphicsパッケージ",
 "syntax": "image(x, ...) imagedefault(x, y, z, zlim, xlim, ylim, col = hcl.colors(12, \"YlOrRd\", rev = TRUE), add = FALSE, xaxs = \"i\", yaxs = \"i\", xlab, ylab, breaks, oldstyle = FALSE, useRaster, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Display a Color Image」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(\"grDevices\") # for colours\nx <- y <- seq(-4*pi, 4*pi, length.out = 27)\nr <- sqrt(outer(x^2, y^2, `+`))\nimage(z = z <- cos(r^2)*exp(-r/6), col = gray.colors(33))\nimage(z, axes = FALSE, main = \"Math can be beautiful ...\",\n      xlab = expression(cos(r^2) * e^{-r/6}))\ncontour(z, add = TRUE, drawlabels = FALSE)\n\n# Visualize as matrix.  Need to transpose matrix and then flip it horizontally:\ntf <- function(m) t(m)[, nrow(m):1]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layout",
 "category": "graphicsパッケージ",
 "syntax": "layout(mat, widths = rep.int(1, ncol(mat)), heights = rep.int(1, nrow(mat)), respect = FALSE) layout.show(n = 1) lcm(x)",
 "description": "graphics パッケージの関数で、公式見出しは「Specifying Complex Plot Arrangements」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "def.par <- par(no.readonly = TRUE) # save default, for resetting...\n\n## divide the device into two rows and two columns\n## allocate figure 1 all of row 1\n## allocate figure 2 the intersection of column 2 and row 2\nlayout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE))\n## show the regions that have been allocated to each plot\nlayout.show(2)\n\n## divide device into two rows and two columns\n## allocate figure 1 and figure 2 as above\n## respect relations between widths and heights\nnf <- layout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE), respect = TRUE)\nlayout.show(nf)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "layout.show",
 "category": "graphicsパッケージ",
 "syntax": "layout(mat, widths = rep.int(1, ncol(mat)), heights = rep.int(1, nrow(mat)), respect = FALSE) layout.show(n = 1) lcm(x)",
 "description": "graphics パッケージの関数で、公式見出しは「Specifying Complex Plot Arrangements」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "def.par <- par(no.readonly = TRUE) # save default, for resetting...\n\n## divide the device into two rows and two columns\n## allocate figure 1 all of row 1\n## allocate figure 2 the intersection of column 2 and row 2\nlayout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE))\n## show the regions that have been allocated to each plot\nlayout.show(2)\n\n## divide device into two rows and two columns\n## allocate figure 1 and figure 2 as above\n## respect relations between widths and heights\nnf <- layout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE), respect = TRUE)\nlayout.show(nf)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lcm",
 "category": "graphicsパッケージ",
 "syntax": "layout(mat, widths = rep.int(1, ncol(mat)), heights = rep.int(1, nrow(mat)), respect = FALSE) layout.show(n = 1) lcm(x)",
 "description": "graphics パッケージの関数で、公式見出しは「Specifying Complex Plot Arrangements」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "def.par <- par(no.readonly = TRUE) # save default, for resetting...\n\n## divide the device into two rows and two columns\n## allocate figure 1 all of row 1\n## allocate figure 2 the intersection of column 2 and row 2\nlayout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE))\n## show the regions that have been allocated to each plot\nlayout.show(2)\n\n## divide device into two rows and two columns\n## allocate figure 1 and figure 2 as above\n## respect relations between widths and heights\nnf <- layout(matrix(c(1,1,0,2), 2, 2, byrow = TRUE), respect = TRUE)\nlayout.show(nf)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "legend",
 "category": "graphicsパッケージ",
 "syntax": "legend(x, y = NULL, legend, fill = NULL, col = par(\"col\"), border = \"black\", lty, lwd, pch, angle = 45, density = NULL, bty = \"o\", bg = par(\"bg\"), box.lwd = par(\"lwd\"), box.lty = par(\"lty\"), box.col = par(\"fg\"), pt.bg = NA, cex = 1, pt.cex = cex, pt.lwd = lwd, xjust = 0, yjust = 1, x.intersp = 1, y.intersp = 1, adj = c(0, 0.5), text.width = NULL, text.col = par(\"col\"), text.font = NULL, merge = do.lines && has.pch, trace = FALSE, plot = TRUE, ncol = 1, horiz = FALSE, title = NULL, inset = 0, ...",
 "description": "graphics パッケージの関数で、公式見出しは「Add Legends to Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## Run the example in '?matplot' or the following:\nleg.txt <- c(\"Setosa     Petals\", \"Setosa     Sepals\",\n             \"Versicolor Petals\", \"Versicolor Sepals\")\ny.leg <- c(4.5, 3, 2.1, 1.4, .7)\ncexv  <- c(1.2, 1, 4/5, 2/3, 1/2)\nmatplot(c(1, 8), c(0, 4.5), type = \"n\", xlab = \"Length\", ylab = \"Width\",\n        main = \"Petal and Sepal Dimensions in Iris Blossoms\")\nfor (i in seq(cexv)) {\n  text  (1, y.leg[i] - 0.1, paste(\"cex=\", formatC(cexv[i])), cex = 0.8, adj = 0)\n  legend(3, y.leg[i], leg.txt, pch = \"sSvV\", col = c(1, 3), cex = cexv[i])\n}",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines",
 "category": "graphicsパッケージ",
 "syntax": "lines(x, ...) linesdefault(x, y = NULL, type = \"l\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Connected Line Segments to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "# draw a smooth line through a scatter plot\nplot(cars, main = \"Stopping Distance versus Speed\")\nlines(stats::lowess(cars))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.default",
 "category": "graphicsパッケージ",
 "syntax": "lines(x, ...) linesdefault(x, y = NULL, type = \"l\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Connected Line Segments to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "# draw a smooth line through a scatter plot\nplot(cars, main = \"Stopping Distance versus Speed\")\nlines(stats::lowess(cars))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "locator",
 "category": "graphicsパッケージ",
 "syntax": "locator(n = 512, type = \"n\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Graphical Input」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "locator",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matplot",
 "category": "graphicsパッケージ",
 "syntax": "matplot(x, y, type = \"p\", lty = 1:5, lwd = 1, lend = par(\"lend\"), pch = NULL, col = 1:6, cex = NULL, bg = NA, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, log = \"\", ..., add = FALSE, verbose = getOption(\"verbose\")) matpoints(x, y, type = \"p\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...) matlines (x, y, type = \"l\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Columns of Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nmatplot((-4:5)^2, main = \"Quadratic\") # almost identical to plot(*)\nsines <- outer(1:20, 1:4, function(x, y) sin(x / 20 * pi * y))\nmatplot(sines, pch = 1:4, type = \"o\", col = rainbow(ncol(sines)))\nmatplot(sines, type = \"b\", pch = 21:23, col = 2:5, bg = 2:5,\n        main = \"matplot(...., pch = 21:23, bg = 2:5)\")\n\nx <- 0:50/50\nmatplot(x, outer(x, 1:8, function(x, k) sin(k*pi * x)),\n        ylim = c(-2,2), type = \"plobcsSh\",\n        main= \"matplot(,type = \\\"plobcsSh\\\" )\")\n## pch & type =  vector of 1-chars :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matpoints",
 "category": "graphicsパッケージ",
 "syntax": "matplot(x, y, type = \"p\", lty = 1:5, lwd = 1, lend = par(\"lend\"), pch = NULL, col = 1:6, cex = NULL, bg = NA, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, log = \"\", ..., add = FALSE, verbose = getOption(\"verbose\")) matpoints(x, y, type = \"p\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...) matlines (x, y, type = \"l\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Columns of Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nmatplot((-4:5)^2, main = \"Quadratic\") # almost identical to plot(*)\nsines <- outer(1:20, 1:4, function(x, y) sin(x / 20 * pi * y))\nmatplot(sines, pch = 1:4, type = \"o\", col = rainbow(ncol(sines)))\nmatplot(sines, type = \"b\", pch = 21:23, col = 2:5, bg = 2:5,\n        main = \"matplot(...., pch = 21:23, bg = 2:5)\")\n\nx <- 0:50/50\nmatplot(x, outer(x, 1:8, function(x, k) sin(k*pi * x)),\n        ylim = c(-2,2), type = \"plobcsSh\",\n        main= \"matplot(,type = \\\"plobcsSh\\\" )\")\n## pch & type =  vector of 1-chars :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matlines",
 "category": "graphicsパッケージ",
 "syntax": "matplot(x, y, type = \"p\", lty = 1:5, lwd = 1, lend = par(\"lend\"), pch = NULL, col = 1:6, cex = NULL, bg = NA, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, log = \"\", ..., add = FALSE, verbose = getOption(\"verbose\")) matpoints(x, y, type = \"p\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...) matlines (x, y, type = \"l\", lty = 1:5, lwd = 1, pch = NULL, col = 1:6, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Columns of Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nmatplot((-4:5)^2, main = \"Quadratic\") # almost identical to plot(*)\nsines <- outer(1:20, 1:4, function(x, y) sin(x / 20 * pi * y))\nmatplot(sines, pch = 1:4, type = \"o\", col = rainbow(ncol(sines)))\nmatplot(sines, type = \"b\", pch = 21:23, col = 2:5, bg = 2:5,\n        main = \"matplot(...., pch = 21:23, bg = 2:5)\")\n\nx <- 0:50/50\nmatplot(x, outer(x, 1:8, function(x, k) sin(k*pi * x)),\n        ylim = c(-2,2), type = \"plobcsSh\",\n        main= \"matplot(,type = \\\"plobcsSh\\\" )\")\n## pch & type =  vector of 1-chars :",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mosaicplot",
 "category": "graphicsパッケージ",
 "syntax": "mosaicplot(x, ...) mosaicplotdefault(x, main = deparse1(substitute(x)), sub = NULL, xlab = NULL, ylab = NULL, sort = NULL, off = NULL, dir = NULL, color = NULL, shade = FALSE, margin = NULL, cex.axis = 0.66, las = par(\"las\"), border = NULL, type = c(\"pearson\", \"deviance\", \"FT\"), ...) mosaicplotformula(formula, data = NULL, ..., main = deparse1(substitute(data)), subset, na.action = stats::na.omit)",
 "description": "graphics パッケージの関数で、公式見出しは「Mosaic Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)\nmosaicplot(Titanic, main = \"Survival on the Titanic\", color = TRUE)\n## Formula interface for tabulated data:\nmosaicplot(~ Sex + Age + Survived, data = Titanic, color = TRUE)\n\nmosaicplot(HairEyeColor, shade = TRUE)\n## Independence model of hair and eye color and sex.  Indicates that\n## there are more blue eyed blonde females than expected in the case\n## of independence and too few brown eyed blonde females.\n## The corresponding model is:\nfm <- loglin(HairEyeColor, list(1, 2, 3))\npchisq(fm$pearson, fm$df, lower.tail = FALSE)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mosaicplot.default",
 "category": "graphicsパッケージ",
 "syntax": "mosaicplot(x, ...) mosaicplotdefault(x, main = deparse1(substitute(x)), sub = NULL, xlab = NULL, ylab = NULL, sort = NULL, off = NULL, dir = NULL, color = NULL, shade = FALSE, margin = NULL, cex.axis = 0.66, las = par(\"las\"), border = NULL, type = c(\"pearson\", \"deviance\", \"FT\"), ...) mosaicplotformula(formula, data = NULL, ..., main = deparse1(substitute(data)), subset, na.action = stats::na.omit)",
 "description": "graphics パッケージの関数で、公式見出しは「Mosaic Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)\nmosaicplot(Titanic, main = \"Survival on the Titanic\", color = TRUE)\n## Formula interface for tabulated data:\nmosaicplot(~ Sex + Age + Survived, data = Titanic, color = TRUE)\n\nmosaicplot(HairEyeColor, shade = TRUE)\n## Independence model of hair and eye color and sex.  Indicates that\n## there are more blue eyed blonde females than expected in the case\n## of independence and too few brown eyed blonde females.\n## The corresponding model is:\nfm <- loglin(HairEyeColor, list(1, 2, 3))\npchisq(fm$pearson, fm$df, lower.tail = FALSE)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mosaicplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "mosaicplot(x, ...) mosaicplotdefault(x, main = deparse1(substitute(x)), sub = NULL, xlab = NULL, ylab = NULL, sort = NULL, off = NULL, dir = NULL, color = NULL, shade = FALSE, margin = NULL, cex.axis = 0.66, las = par(\"las\"), border = NULL, type = c(\"pearson\", \"deviance\", \"FT\"), ...) mosaicplotformula(formula, data = NULL, ..., main = deparse1(substitute(data)), subset, na.action = stats::na.omit)",
 "description": "graphics パッケージの関数で、公式見出しは「Mosaic Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)\nmosaicplot(Titanic, main = \"Survival on the Titanic\", color = TRUE)\n## Formula interface for tabulated data:\nmosaicplot(~ Sex + Age + Survived, data = Titanic, color = TRUE)\n\nmosaicplot(HairEyeColor, shade = TRUE)\n## Independence model of hair and eye color and sex.  Indicates that\n## there are more blue eyed blonde females than expected in the case\n## of independence and too few brown eyed blonde females.\n## The corresponding model is:\nfm <- loglin(HairEyeColor, list(1, 2, 3))\npchisq(fm$pearson, fm$df, lower.tail = FALSE)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mtext",
 "category": "graphicsパッケージ",
 "syntax": "mtext(text, side = 3, line = 0, outer = FALSE, at = NA, adj = NA, padj = NA, cex = NA, col = NA, font = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Write Text into the Margins of a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(1:10, (-4:5)^2, main = \"Parabola Points\", xlab = \"xlab\")\nmtext(\"10 of them\")\nfor(s in 1:4)\n    mtext(paste(\"mtext(..., line= -1, {side, col, font} = \", s,\n          \", cex = \", (1+s)/2, \")\"), line = -1,\n          side = s, col = s, font = s, cex = (1+s)/2)\nmtext(\"mtext(..., line= -2)\", line = -2)\nmtext(\"mtext(..., line= -2, adj = 0)\", line = -2, adj = 0)\n##--- log axis :\nplot(1:10, exp(1:10), log = \"y\", main = \"log =\\\"y\\\"\", xlab = \"xlab\")\nfor(s in 1:4) mtext(paste(\"mtext(...,side=\", s ,\")\"), side = s)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs",
 "category": "graphicsパッケージ",
 "syntax": "pairs(x, ...) pairsformula(formula, data = NULL, ..., subset, na.action = stats::na.pass) pairsdefault(x, labels, panel = points, ..., horInd = 1:nc, verInd = 1:nc, lower.panel = panel, upper.panel = panel, diag.panel = NULL, text.panel = textPanel, label.pos = 0.5 + has.diag/3, line.main = 3, cex.labels = NULL, font.labels = 1, row1attop = TRUE, gap = 1, log = \"\", horOdd = !row1attop, verOdd = !row1attop)",
 "description": "graphics パッケージの関数で、公式見出しは「Scatterplot Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "pairs(iris[1:4], main = \"Anderson's Iris Data -- 3 species\",\n      pch = 21, bg = c(\"red\", \"green3\", \"blue\")[unclass(iris$Species)])\n\n## formula method, \"graph\" layout (row 1 at bottom):\npairs(~ Fertility + Education + Catholic, data = swiss, row1attop=FALSE,\n      subset = Education < 20, main = \"Swiss data, Education < 20\")\n\npairs(USJudgeRatings, gap=1/10) # (gap: not wasting plotting area)\n## show only lower triangle (and suppress labeling for whatever reason):\npairs(USJudgeRatings, text.panel = NULL, upper.panel = NULL)\n\n## put histograms on the diagonal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs.default",
 "category": "graphicsパッケージ",
 "syntax": "pairs(x, ...) pairsformula(formula, data = NULL, ..., subset, na.action = stats::na.pass) pairsdefault(x, labels, panel = points, ..., horInd = 1:nc, verInd = 1:nc, lower.panel = panel, upper.panel = panel, diag.panel = NULL, text.panel = textPanel, label.pos = 0.5 + has.diag/3, line.main = 3, cex.labels = NULL, font.labels = 1, row1attop = TRUE, gap = 1, log = \"\", horOdd = !row1attop, verOdd = !row1attop)",
 "description": "graphics パッケージの関数で、公式見出しは「Scatterplot Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "pairs(iris[1:4], main = \"Anderson's Iris Data -- 3 species\",\n      pch = 21, bg = c(\"red\", \"green3\", \"blue\")[unclass(iris$Species)])\n\n## formula method, \"graph\" layout (row 1 at bottom):\npairs(~ Fertility + Education + Catholic, data = swiss, row1attop=FALSE,\n      subset = Education < 20, main = \"Swiss data, Education < 20\")\n\npairs(USJudgeRatings, gap=1/10) # (gap: not wasting plotting area)\n## show only lower triangle (and suppress labeling for whatever reason):\npairs(USJudgeRatings, text.panel = NULL, upper.panel = NULL)\n\n## put histograms on the diagonal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pairs.formula",
 "category": "graphicsパッケージ",
 "syntax": "pairs(x, ...) pairsformula(formula, data = NULL, ..., subset, na.action = stats::na.pass) pairsdefault(x, labels, panel = points, ..., horInd = 1:nc, verInd = 1:nc, lower.panel = panel, upper.panel = panel, diag.panel = NULL, text.panel = textPanel, label.pos = 0.5 + has.diag/3, line.main = 3, cex.labels = NULL, font.labels = 1, row1attop = TRUE, gap = 1, log = \"\", horOdd = !row1attop, verOdd = !row1attop)",
 "description": "graphics パッケージの関数で、公式見出しは「Scatterplot Matrices」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "pairs(iris[1:4], main = \"Anderson's Iris Data -- 3 species\",\n      pch = 21, bg = c(\"red\", \"green3\", \"blue\")[unclass(iris$Species)])\n\n## formula method, \"graph\" layout (row 1 at bottom):\npairs(~ Fertility + Education + Catholic, data = swiss, row1attop=FALSE,\n      subset = Education < 20, main = \"Swiss data, Education < 20\")\n\npairs(USJudgeRatings, gap=1/10) # (gap: not wasting plotting area)\n## show only lower triangle (and suppress labeling for whatever reason):\npairs(USJudgeRatings, text.panel = NULL, upper.panel = NULL)\n\n## put histograms on the diagonal",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "panel.smooth",
 "category": "graphicsパッケージ",
 "syntax": "panel.smooth(x, y, col = par(\"col\"), bg = NA, pch = par(\"pch\"), cex = 1, col.smooth = 2, span = 2/3, iter = 3, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Simple Panel Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "pairs(swiss, panel = panel.smooth, pch = \".\")  # emphasize the smooths\npairs(swiss, panel = panel.smooth, lwd = 2, cex = 1.5, col = 4)  # hmm...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "par",
 "category": "graphicsパッケージ",
 "syntax": "par(..., no.readonly = FALSE) <highlevel plot> (...., <tag> = <value>)",
 "description": "graphics パッケージの関数で、公式見出しは「Set or Query Graphical Parameters」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2), # 2 x 2 pictures on one plot\n          pty = \"s\")       # square plotting region,\n                           # independent of device size\n\n## At end of plotting, reset to previous settings:\npar(op)\n\n## Alternatively,\nop <- par(no.readonly = TRUE) # the whole list of settable par's.\n## do lots of plotting and par(.) calls, then reset:\npar(op)\n## Note this is not in general good practice\n\npar(\"ylog\") # FALSE\nplot(1 : 12, log = \"y\")\npar(\"ylog\") # TRUE\n\nplot(1:2, xaxs = \"i\") # 'inner axis' w/o extra space\npar(c(\"usr\", \"xaxp\"))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Pars",
 "category": "graphicsパッケージ",
 "syntax": "par(..., no.readonly = FALSE) <highlevel plot> (...., <tag> = <value>)",
 "description": "graphics パッケージの関数で、公式見出しは「Set or Query Graphical Parameters」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2), # 2 x 2 pictures on one plot\n          pty = \"s\")       # square plotting region,\n                           # independent of device size\n\n## At end of plotting, reset to previous settings:\npar(op)\n\n## Alternatively,\nop <- par(no.readonly = TRUE) # the whole list of settable par's.\n## do lots of plotting and par(.) calls, then reset:\npar(op)\n## Note this is not in general good practice\n\npar(\"ylog\") # FALSE\nplot(1 : 12, log = \"y\")\npar(\"ylog\") # TRUE\n\nplot(1:2, xaxs = \"i\") # 'inner axis' w/o extra space\npar(c(\"usr\", \"xaxp\"))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphical parameter",
 "category": "graphicsパッケージ",
 "syntax": "par(..., no.readonly = FALSE) <highlevel plot> (...., <tag> = <value>)",
 "description": "graphics パッケージの関数で、公式見出しは「Set or Query Graphical Parameters」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2), # 2 x 2 pictures on one plot\n          pty = \"s\")       # square plotting region,\n                           # independent of device size\n\n## At end of plotting, reset to previous settings:\npar(op)\n\n## Alternatively,\nop <- par(no.readonly = TRUE) # the whole list of settable par's.\n## do lots of plotting and par(.) calls, then reset:\npar(op)\n## Note this is not in general good practice\n\npar(\"ylog\") # FALSE\nplot(1 : 12, log = \"y\")\npar(\"ylog\") # TRUE\n\nplot(1:2, xaxs = \"i\") # 'inner axis' w/o extra space\npar(c(\"usr\", \"xaxp\"))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "graphical parameters",
 "category": "graphicsパッケージ",
 "syntax": "par(..., no.readonly = FALSE) <highlevel plot> (...., <tag> = <value>)",
 "description": "graphics パッケージの関数で、公式見出しは「Set or Query Graphical Parameters」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2, 2), # 2 x 2 pictures on one plot\n          pty = \"s\")       # square plotting region,\n                           # independent of device size\n\n## At end of plotting, reset to previous settings:\npar(op)\n\n## Alternatively,\nop <- par(no.readonly = TRUE) # the whole list of settable par's.\n## do lots of plotting and par(.) calls, then reset:\npar(op)\n## Note this is not in general good practice\n\npar(\"ylog\") # FALSE\nplot(1 : 12, log = \"y\")\npar(\"ylog\") # TRUE\n\nplot(1:2, xaxs = \"i\") # 'inner axis' w/o extra space\npar(c(\"usr\", \"xaxp\"))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "persp",
 "category": "graphicsパッケージ",
 "syntax": "persp(x, ...) perspdefault(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, xlim = range(x), ylim = range(y), zlim = range(z, na.rm = TRUE), xlab = NULL, ylab = NULL, zlab = NULL, main = NULL, sub = NULL, theta = 0, phi = 15, r = sqrt(3), d = 1, scale = TRUE, expand = 1, col = \"white\", border = NULL, ltheta = -135, lphi = 0, shade = NA, box = TRUE, axes = TRUE, nticks = 5, ticktype = \"simple\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Perspective Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices) # for trans3d\n## More examples in  demo(persp) !!\n##                   -----------\n\n# (1) The Obligatory Mathematical surface.\n#     Rotated sinc function.\n\nx <- seq(-10, 10, length.out = 30)\ny <- x\nf <- function(x, y) { r <- sqrt(x^2+y^2); 10 * sin(r)/r }\nz <- outer(x, y, f)\nop <- par(bg = \"white\")\npersp(x, y, z, theta = 30, phi = 30, expand = 0.5, col = \"lightblue\")\npersp(x, y, z, theta = 30, phi = 30, expand = 0.5, col = \"lightblue\",\n      ltheta = 120, shade = 0.75, ticktype = \"detailed\",\n      xlab = \"X\", ylab = \"Y\", zlab = \"Sinc( r )\", cex.axis = 0.8\n) -> res",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "persp.default",
 "category": "graphicsパッケージ",
 "syntax": "persp(x, ...) perspdefault(x = seq(0, 1, length.out = nrow(z)), y = seq(0, 1, length.out = ncol(z)), z, xlim = range(x), ylim = range(y), zlim = range(z, na.rm = TRUE), xlab = NULL, ylab = NULL, zlab = NULL, main = NULL, sub = NULL, theta = 0, phi = 15, r = sqrt(3), d = 1, scale = TRUE, expand = 1, col = \"white\", border = NULL, ltheta = -135, lphi = 0, shade = NA, box = TRUE, axes = TRUE, nticks = 5, ticktype = \"simple\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Perspective Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices) # for trans3d\n## More examples in  demo(persp) !!\n##                   -----------\n\n# (1) The Obligatory Mathematical surface.\n#     Rotated sinc function.\n\nx <- seq(-10, 10, length.out = 30)\ny <- x\nf <- function(x, y) { r <- sqrt(x^2+y^2); 10 * sin(r)/r }\nz <- outer(x, y, f)\nop <- par(bg = \"white\")\npersp(x, y, z, theta = 30, phi = 30, expand = 0.5, col = \"lightblue\")\npersp(x, y, z, theta = 30, phi = 30, expand = 0.5, col = \"lightblue\",\n      ltheta = 120, shade = 0.75, ticktype = \"detailed\",\n      xlab = \"X\", ylab = \"Y\", zlab = \"Sinc( r )\", cex.axis = 0.8\n) -> res",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pie",
 "category": "graphicsパッケージ",
 "syntax": "pie(x, labels = names(x), edges = 200, radius = 0.8, clockwise = FALSE, init.angle = if(clockwise) 90 else 0, density = NULL, angle = 45, col = NULL, border = NULL, lty = NULL, main = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Pie Charts」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\npie(rep(1, 24), col = rainbow(24), radius = 0.9)\n\npie.sales <- c(0.12, 0.3, 0.26, 0.16, 0.04, 0.12)\nnames(pie.sales) <- c(\"Blueberry\", \"Cherry\",\n    \"Apple\", \"Boston Cream\", \"Other\", \"Vanilla Cream\")\npie(pie.sales) # default colours\npie(pie.sales, col = c(\"purple\", \"violetred1\", \"green3\",\n                       \"cornsilk\", \"cyan\", \"white\"))\npie(pie.sales, col = gray(seq(0.4, 1.0, length.out = 6)))\npie(pie.sales, density = 10, angle = 15 + 10 * 1:6)\npie(pie.sales, clockwise = TRUE, main = \"pie(*, clockwise = TRUE)\")\nsegments(0, 0, 0, 1, col = \"red\", lwd = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.data.frame",
 "category": "graphicsパッケージ",
 "syntax": "plotdata.frame(x, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Method for Data Frames」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(OrchardSprays[1], method = \"jitter\")\nplot(OrchardSprays[c(4,1)])\nplot(OrchardSprays)\n\nplot(iris)\nplot(iris[5:4])\nplot(women)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.default",
 "category": "graphicsパッケージ",
 "syntax": "plotdefault(x, y = NULL, type = \"p\", xlim = NULL, ylim = NULL, log = \"\", main = NULL, sub = NULL, xlab = NULL, ylab = NULL, ann = par(\"ann\"), axes = TRUE, frame.plot = axes, panel.first = NULL, panel.last = NULL, asp = NA, xgap.axis = NA, ygap.axis = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「The Default Scatterplot Function」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "Speed <- cars$speed\nDistance <- cars$dist\nplot(Speed, Distance, panel.first = grid(8, 8),\n     pch = 0, cex = 1.2, col = \"blue\")\nplot(Speed, Distance,\n     panel.first = lines(stats::lowess(Speed, Distance), lty = \"dashed\"),\n     pch = 0, cex = 1.2, col = \"blue\")\n\n## Show the different plot types\nx <- 0:12\ny <- sin(pi/5 * x)\nop <- par(mfrow = c(3,3), mar = .1+ c(2,2,3,1))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.design",
 "category": "graphicsパッケージ",
 "syntax": "plot.design(x, y = NULL, fun = mean, data = NULL, ..., ylim = NULL, xlab = \"Factors\", ylab = NULL, main = NULL, ask = NULL, xaxt = par(\"xaxt\"), axes = TRUE, xtick = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Univariate Effects of a Design or Model」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)\nplot.design(warpbreaks)  # automatic for data frame with one numeric var.\n\nForm <- breaks ~ wool + tension\nsummary(fm1 <- aov(Form, data = warpbreaks))\nplot.design(       Form, data = warpbreaks, col = 2)  # same as above\n\n## More than one y :\nutils::str(esoph)\nplot.design(esoph) ## two plots; if interactive you are \"ask\"ed\n\n## or rather, compare mean and median:\nop <- par(mfcol = 1:2)\nplot.design(ncases/ncontrols ~ ., data = esoph, ylim = c(0, 0.8))\nplot.design(ncases/ncontrols ~ ., data = esoph, ylim = c(0, 0.8),\n            fun = median)\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.factor",
 "category": "graphicsパッケージ",
 "syntax": "plotfactor(x, y, legend.text = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plotting Factor Variables」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nplot(weight ~ group, data = PlantGrowth)           # numeric vector ~ factor\nplot(cut(weight, 2) ~ group, data = PlantGrowth)   # factor ~ factor\n## passing \"...\" to spineplot() eventually:\nplot(cut(weight, 3) ~ group, data = PlantGrowth,\n     col = hcl(c(0, 120, 240), 50, 70))\n\nplot(PlantGrowth$group, axes = FALSE, main = \"no axes\")  # extremely silly",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.formula",
 "category": "graphicsパッケージ",
 "syntax": "plotformula(formula, data = parent.frame(), ..., subset, ylab = varnames[response], ask = dev.interactive()) pointsformula(formula, data = parent.frame(), ..., subset) linesformula(formula, data = parent.frame(), ..., subset) textformula(formula, data = parent.frame(), ..., subset)",
 "description": "graphics パッケージの関数で、公式見出しは「Formula Notation for Scatterplots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2,1))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month),\n     subset = Month != 7)\npar(op)\n\n## text.formula() can be very natural:\nwb <- within(warpbreaks, {\n    time <- seq_along(breaks); W.T <- wool:tension })\nplot(breaks ~ time, data = wb, type = \"b\")\ntext(breaks ~ time, data = wb, labels = W.T, col = 1+as.integer(wool))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.formula",
 "category": "graphicsパッケージ",
 "syntax": "plotformula(formula, data = parent.frame(), ..., subset, ylab = varnames[response], ask = dev.interactive()) pointsformula(formula, data = parent.frame(), ..., subset) linesformula(formula, data = parent.frame(), ..., subset) textformula(formula, data = parent.frame(), ..., subset)",
 "description": "graphics パッケージの関数で、公式見出しは「Formula Notation for Scatterplots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2,1))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month),\n     subset = Month != 7)\npar(op)\n\n## text.formula() can be very natural:\nwb <- within(warpbreaks, {\n    time <- seq_along(breaks); W.T <- wool:tension })\nplot(breaks ~ time, data = wb, type = \"b\")\ntext(breaks ~ time, data = wb, labels = W.T, col = 1+as.integer(wool))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "points.formula",
 "category": "graphicsパッケージ",
 "syntax": "plotformula(formula, data = parent.frame(), ..., subset, ylab = varnames[response], ask = dev.interactive()) pointsformula(formula, data = parent.frame(), ..., subset) linesformula(formula, data = parent.frame(), ..., subset) textformula(formula, data = parent.frame(), ..., subset)",
 "description": "graphics パッケージの関数で、公式見出しは「Formula Notation for Scatterplots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2,1))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month),\n     subset = Month != 7)\npar(op)\n\n## text.formula() can be very natural:\nwb <- within(warpbreaks, {\n    time <- seq_along(breaks); W.T <- wool:tension })\nplot(breaks ~ time, data = wb, type = \"b\")\ntext(breaks ~ time, data = wb, labels = W.T, col = 1+as.integer(wool))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "text.formula",
 "category": "graphicsパッケージ",
 "syntax": "plotformula(formula, data = parent.frame(), ..., subset, ylab = varnames[response], ask = dev.interactive()) pointsformula(formula, data = parent.frame(), ..., subset) linesformula(formula, data = parent.frame(), ..., subset) textformula(formula, data = parent.frame(), ..., subset)",
 "description": "graphics パッケージの関数で、公式見出しは「Formula Notation for Scatterplots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "op <- par(mfrow = c(2,1))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month))\nplot(Ozone ~ Wind, data = airquality, pch = as.character(Month),\n     subset = Month != 7)\npar(op)\n\n## text.formula() can be very natural:\nwb <- within(warpbreaks, {\n    time <- seq_along(breaks); W.T <- wool:tension })\nplot(breaks ~ time, data = wb, type = \"b\")\ntext(breaks ~ time, data = wb, labels = W.T, col = 1+as.integer(wool))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.raster",
 "category": "graphicsパッケージ",
 "syntax": "plotraster(x, y, xlim = c(0, ncol(x)), ylim = c(0, nrow(x)), xaxs = \"i\", yaxs = \"i\", asp = 1, add = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plotting Raster Images」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nr <- as.raster(c(0.5, 1, 0.5))\nplot(r)\n# additional arguments to rasterImage()\nplot(r, interpolate=FALSE)\n# distort\nplot(r, asp=NA)\n# fill page\nop <- par(mar=rep(0, 4))\nplot(r, asp=NA)\npar(op)\n# normal annotations work\nplot(r, asp=NA)\nbox()\ntitle(main=\"This is my raster\")\n# add to existing plot\nplot(1)\nplot(r, add=TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.table",
 "category": "graphicsパッケージ",
 "syntax": "plottable(x, type = \"h\", ylim = c(0, max(x)), lwd = 2, xlab = NULL, ylab = NULL, frame.plot = is.num, ...) pointstable(x, y = NULL, type = \"h\", lwd = 2, ...) linestable(x, y = NULL, type = \"h\", lwd = 2, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Methods for table Objects」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## 1-d tables\n(Poiss.tab <- table(N = stats::rpois(200, lambda = 5)))\nplot(Poiss.tab, main = \"plot(table(rpois(200, lambda = 5)))\")\n\nplot(table(state.division))\n\n## 4-D :\nplot(Titanic, main =\"plot(Titanic, main= *)\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.table",
 "category": "graphicsパッケージ",
 "syntax": "plottable(x, type = \"h\", ylim = c(0, max(x)), lwd = 2, xlab = NULL, ylab = NULL, frame.plot = is.num, ...) pointstable(x, y = NULL, type = \"h\", lwd = 2, ...) linestable(x, y = NULL, type = \"h\", lwd = 2, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Methods for table Objects」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## 1-d tables\n(Poiss.tab <- table(N = stats::rpois(200, lambda = 5)))\nplot(Poiss.tab, main = \"plot(table(rpois(200, lambda = 5)))\")\n\nplot(table(state.division))\n\n## 4-D :\nplot(Titanic, main =\"plot(Titanic, main= *)\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "points.table",
 "category": "graphicsパッケージ",
 "syntax": "plottable(x, type = \"h\", ylim = c(0, max(x)), lwd = 2, xlab = NULL, ylab = NULL, frame.plot = is.num, ...) pointstable(x, y = NULL, type = \"h\", lwd = 2, ...) linestable(x, y = NULL, type = \"h\", lwd = 2, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Methods for table Objects」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## 1-d tables\n(Poiss.tab <- table(N = stats::rpois(200, lambda = 5)))\nplot(Poiss.tab, main = \"plot(table(rpois(200, lambda = 5)))\")\n\nplot(table(state.division))\n\n## 4-D :\nplot(Titanic, main =\"plot(Titanic, main= *)\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.window",
 "category": "graphicsパッケージ",
 "syntax": "plot.window(xlim, ylim, log = \"\", asp = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Set up World Coordinates for Graphics Window」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "##--- An example for the use of 'asp' :\nrequire(stats)  # normally loaded\nloc <- cmdscale(eurodist)\nrx <- range(x <- loc[,1])\nry <- range(y <- -loc[,2])\nplot(x, y, type = \"n\", asp = 1, xlab = \"\", ylab = \"\")\nabline(h = pretty(rx, 10), v = pretty(ry, 10), col = \"lightgray\")\ntext(x, y, labels(eurodist), cex = 0.8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xlim",
 "category": "graphicsパッケージ",
 "syntax": "plot.window(xlim, ylim, log = \"\", asp = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Set up World Coordinates for Graphics Window」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "##--- An example for the use of 'asp' :\nrequire(stats)  # normally loaded\nloc <- cmdscale(eurodist)\nrx <- range(x <- loc[,1])\nry <- range(y <- -loc[,2])\nplot(x, y, type = \"n\", asp = 1, xlab = \"\", ylab = \"\")\nabline(h = pretty(rx, 10), v = pretty(ry, 10), col = \"lightgray\")\ntext(x, y, labels(eurodist), cex = 0.8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ylim",
 "category": "graphicsパッケージ",
 "syntax": "plot.window(xlim, ylim, log = \"\", asp = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Set up World Coordinates for Graphics Window」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "##--- An example for the use of 'asp' :\nrequire(stats)  # normally loaded\nloc <- cmdscale(eurodist)\nrx <- range(x <- loc[,1])\nry <- range(y <- -loc[,2])\nplot(x, y, type = \"n\", asp = 1, xlab = \"\", ylab = \"\")\nabline(h = pretty(rx, 10), v = pretty(ry, 10), col = \"lightgray\")\ntext(x, y, labels(eurodist), cex = 0.8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "asp",
 "category": "graphicsパッケージ",
 "syntax": "plot.window(xlim, ylim, log = \"\", asp = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Set up World Coordinates for Graphics Window」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "##--- An example for the use of 'asp' :\nrequire(stats)  # normally loaded\nloc <- cmdscale(eurodist)\nrx <- range(x <- loc[,1])\nry <- range(y <- -loc[,2])\nplot(x, y, type = \"n\", asp = 1, xlab = \"\", ylab = \"\")\nabline(h = pretty(rx, 10), v = pretty(ry, 10), col = \"lightgray\")\ntext(x, y, labels(eurodist), cex = 0.8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.xy",
 "category": "graphicsパッケージ",
 "syntax": "plot.xy(xy, type, pch = par(\"pch\"), lty = par(\"lty\"), col = par(\"col\"), bg = NA, cex = 1, lwd = par(\"lwd\"), ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Basic Internal Plot Function」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "points.default # to see how it calls \"plot.xy(xy.coords(x, y), ...)\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "plot.histogram",
 "category": "graphicsパッケージ",
 "syntax": "plothistogram(x, freq = equidist, density = NULL, angle = 45, col = \"lightgray\", border = NULL, lty = NULL, main = paste(\"Histogram of\", paste(x$xname, collapse = \"\\n\")), sub = NULL, xlab = x$xname, ylab, xlim = range(x$breaks), ylim = NULL, axes = TRUE, labels = FALSE, add = FALSE, ann = TRUE, ...) lineshistogram(x, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Histograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "(wwt <- hist(women$weight, nclass = 7, plot = FALSE))\nplot(wwt, labels = TRUE) # default main & xlab using wwt$xname\nplot(wwt, border = \"dark blue\", col = \"light blue\",\n     main = \"Histogram of 15 women's weights\", xlab = \"weight [pounds]\")\n\n## Fake \"lines\" example, using non-default labels:\nw2 <- wwt; w2$counts <- w2$counts - 1\nlines(w2, col = \"Midnight Blue\", labels = ifelse(w2$counts, \"> 1\", \"1\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lines.histogram",
 "category": "graphicsパッケージ",
 "syntax": "plothistogram(x, freq = equidist, density = NULL, angle = 45, col = \"lightgray\", border = NULL, lty = NULL, main = paste(\"Histogram of\", paste(x$xname, collapse = \"\\n\")), sub = NULL, xlab = x$xname, ylab, xlim = range(x$breaks), ylim = NULL, axes = TRUE, labels = FALSE, add = FALSE, ann = TRUE, ...) lineshistogram(x, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Histograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "(wwt <- hist(women$weight, nclass = 7, plot = FALSE))\nplot(wwt, labels = TRUE) # default main & xlab using wwt$xname\nplot(wwt, border = \"dark blue\", col = \"light blue\",\n     main = \"Histogram of 15 women's weights\", xlab = \"weight [pounds]\")\n\n## Fake \"lines\" example, using non-default labels:\nw2 <- wwt; w2$counts <- w2$counts - 1\nlines(w2, col = \"Midnight Blue\", labels = ifelse(w2$counts, \"> 1\", \"1\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "points",
 "category": "graphicsパッケージ",
 "syntax": "points(x, ...) pointsdefault(x, y = NULL, type = \"p\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Points to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nplot(-4:4, -4:4, type = \"n\")  # setting up coord. system\npoints(rnorm(200), rnorm(200), col = \"red\")\npoints(rnorm(100)/2, rnorm(100)/2, col = \"blue\", cex = 1.5)\n\nop <- par(bg = \"light blue\")\nx <- seq(0, 2*pi, length.out = 51)\n## something \"between type='b' and type='o'\":\nplot(x, sin(x), type = \"o\", pch = 21, bg = par(\"bg\"), col = \"blue\", cex = .6,\n main = 'plot(..., type=\"o\", pch=21, bg=par(\"bg\"))')\npar(op)\n\n\n## The figure was produced by calls like\npng(\"pch.png\", height = 0.7, width = 7, res = 100, units = \"in\")\npar(mar = rep(0,4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "points.default",
 "category": "graphicsパッケージ",
 "syntax": "points(x, ...) pointsdefault(x, y = NULL, type = \"p\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Points to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nplot(-4:4, -4:4, type = \"n\")  # setting up coord. system\npoints(rnorm(200), rnorm(200), col = \"red\")\npoints(rnorm(100)/2, rnorm(100)/2, col = \"blue\", cex = 1.5)\n\nop <- par(bg = \"light blue\")\nx <- seq(0, 2*pi, length.out = 51)\n## something \"between type='b' and type='o'\":\nplot(x, sin(x), type = \"o\", pch = 21, bg = par(\"bg\"), col = \"blue\", cex = .6,\n main = 'plot(..., type=\"o\", pch=21, bg=par(\"bg\"))')\npar(op)\n\n\n## The figure was produced by calls like\npng(\"pch.png\", height = 0.7, width = 7, res = 100, units = \"in\")\npar(mar = rep(0,4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pch",
 "category": "graphicsパッケージ",
 "syntax": "points(x, ...) pointsdefault(x, y = NULL, type = \"p\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Points to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nplot(-4:4, -4:4, type = \"n\")  # setting up coord. system\npoints(rnorm(200), rnorm(200), col = \"red\")\npoints(rnorm(100)/2, rnorm(100)/2, col = \"blue\", cex = 1.5)\n\nop <- par(bg = \"light blue\")\nx <- seq(0, 2*pi, length.out = 51)\n## something \"between type='b' and type='o'\":\nplot(x, sin(x), type = \"o\", pch = 21, bg = par(\"bg\"), col = \"blue\", cex = .6,\n main = 'plot(..., type=\"o\", pch=21, bg=par(\"bg\"))')\npar(op)\n\n\n## The figure was produced by calls like\npng(\"pch.png\", height = 0.7, width = 7, res = 100, units = \"in\")\npar(mar = rep(0,4))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "polygon",
 "category": "graphicsパッケージ",
 "syntax": "polygon(x, y = NULL, density = NULL, angle = 45, border = NULL, col = NA, lty = par(\"lty\"), ..., fillOddEven = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Polygon Drawing」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- c(1:9, 8:1)\ny <- c(1, 2*(5:3), 2, -1, 17, 9, 8, 2:9)\nop <- par(mfcol = c(3, 1))\nfor(xpd in c(FALSE, TRUE, NA)) {\n  plot(1:10, main = paste(\"xpd =\", xpd))\n  box(\"figure\", col = \"pink\", lwd = 3)\n  polygon(x, y, xpd = xpd, col = \"orange\", lty = 2, lwd = 2, border = \"red\")\n}\npar(op)\n\nn <- 100\nxx <- c(0:n, n:0)\nyy <- c(c(0, cumsum(stats::rnorm(n))), rev(c(0, cumsum(stats::rnorm(n)))))\nplot   (xx, yy, type = \"n\", xlab = \"Time\", ylab = \"Distance\")\npolygon(xx, yy, col = \"gray\", border = \"red\")\ntitle(\"Distance Between Brownian Motions\")\n\n# Multiple polygons from NA values",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "polypath",
 "category": "graphicsパッケージ",
 "syntax": "polypath(x, y = NULL, border = NULL, col = NA, lty = par(\"lty\"), rule = \"winding\", ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Path Drawing」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plotPath <- function(x, y, col = \"grey\", rule = \"winding\") {\n    plot.new()\n    plot.window(range(x, na.rm = TRUE), range(y, na.rm = TRUE))\n    polypath(x, y, col = col, rule = rule)\n    if (!is.na(col))\n        mtext(paste(\"Rule:\", rule), side = 1, line = 0)\n}\n\nplotRules <- function(x, y, title) {\n    plotPath(x, y)\n    plotPath(x, y, rule = \"evenodd\")\n    mtext(title, side = 3, line = 0)\n    plotPath(x, y, col = NA)\n}\n\nop <- par(mfrow = c(5, 3), mar = c(2, 1, 1, 1))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rasterImage",
 "category": "graphicsパッケージ",
 "syntax": "rasterImage(image, xleft, ybottom, xright, ytop, angle = 0, interpolate = TRUE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw One or More Raster Images」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\n## set up the plot region:\nop <- par(bg = \"thistle\")\nplot(c(100, 250), c(300, 450), type = \"n\", xlab = \"\", ylab = \"\")\nimage <- as.raster(matrix(0:1, ncol = 5, nrow = 3))\nrasterImage(image, 100, 300, 150, 350, interpolate = FALSE)\nrasterImage(image, 100, 400, 150, 450)\nrasterImage(image, 200, 300, 200 + xinch(.5), 300 + yinch(.3),\n            interpolate = FALSE)\nrasterImage(image, 200, 400, 250, 450, angle = 15, interpolate = FALSE)\npar(op)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rect",
 "category": "graphicsパッケージ",
 "syntax": "rect(xleft, ybottom, xright, ytop, density = NULL, angle = 45, col = NA, border = NULL, lty = par(\"lty\"), lwd = par(\"lwd\"), ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw One or More Rectangles」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\n## set up the plot region:\nop <- par(bg = \"thistle\")\nplot(c(100, 250), c(300, 450), type = \"n\", xlab = \"\", ylab = \"\",\n     main = \"2 x 11 rectangles; 'rect(100+i,300+i,  150+i,380+i)'\")\ni <- 4*(0:10)\n## draw rectangles with bottom left (100, 300)+i\n## and top right (150, 380)+i\nrect(100+i, 300+i, 150+i, 380+i, col = rainbow(11, start = 0.7, end = 0.1))\nrect(240-i, 320+i, 250-i, 410+i, col = heat.colors(11), lwd = i/5)\n## Background alternating  ( transparent / \"bg\" ) :\nj <- 10*(0:5)\nrect(125+j, 360+j,   141+j, 405+j/2, col = c(NA,0),\n     border = \"gold\", lwd = 2)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rug",
 "category": "graphicsパッケージ",
 "syntax": "rug(x, ticksize = 0.03, side = 1, lwd = 0.5, col = par(\"fg\"), quiet = getOption(\"warn\") < 0, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add a Rug to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats)  # both 'density' and its default method\nwith(faithful, {\n    plot(density(eruptions, bw = 0.15))\n    rug(eruptions)\n    rug(jitter(eruptions, amount = 0.01), side = 3, col = \"light blue\")\n})",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "screen",
 "category": "graphicsパッケージ",
 "syntax": "split.screen(figs, screen, erase = TRUE) screen(n = , new = TRUE) erase.screen(n = ) close.screen(n, all.screens = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Creating and Controlling Multiple Screens on a Single Device」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "screen",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "split.screen",
 "category": "graphicsパッケージ",
 "syntax": "split.screen(figs, screen, erase = TRUE) screen(n = , new = TRUE) erase.screen(n = ) close.screen(n, all.screens = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Creating and Controlling Multiple Screens on a Single Device」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "split.screen",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "erase.screen",
 "category": "graphicsパッケージ",
 "syntax": "split.screen(figs, screen, erase = TRUE) screen(n = , new = TRUE) erase.screen(n = ) close.screen(n, all.screens = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Creating and Controlling Multiple Screens on a Single Device」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "erase.screen",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "close.screen",
 "category": "graphicsパッケージ",
 "syntax": "split.screen(figs, screen, erase = TRUE) screen(n = , new = TRUE) erase.screen(n = ) close.screen(n, all.screens = FALSE)",
 "description": "graphics パッケージの関数で、公式見出しは「Creating and Controlling Multiple Screens on a Single Device」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "close.screen",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "segments",
 "category": "graphicsパッケージ",
 "syntax": "segments(x0, y0, x1 = x0, y1 = y0, col = par(\"fg\"), lty = par(\"lty\"), lwd = par(\"lwd\"), ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Line Segments to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- stats::runif(12); y <- stats::rnorm(12)\ni <- order(x, y); x <- x[i]; y <- y[i]\nplot(x, y, main = \"arrows(.) and segments(.)\")\n## draw arrows from point to point :\ns <- seq(length(x)-1)  # one shorter than data\narrows(x[s], y[s], x[s+1], y[s+1], col= 1:3)\ns <- s[-length(s)]\nsegments(x[s], y[s], x[s+2], y[s+2], col= 'pink')",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "smoothScatter",
 "category": "graphicsパッケージ",
 "syntax": "smoothScatter(x, y = NULL, nbin = 128, bandwidth, colramp = colorRampPalette(c(\"white\", blues9)), nrpoints = 100, ret.selection = FALSE, pch = \".\", cex = 1, col = \"black\", transformation = function(x) x^.25, postPlotHook = box, xlab = NULL, ylab = NULL, xlim, ylim, xaxs = par(\"xaxs\"), yaxs = par(\"yaxs\"), ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Scatterplots with Smoothed Densities Color Representation」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## A largish data set\nn <- 10000\nx1  <- matrix(rnorm(n), ncol = 2)\nx2  <- matrix(rnorm(n, mean = 3, sd = 1.5), ncol = 2)\nx   <- rbind(x1, x2)\n\noldpar <- par(mfrow = c(2, 2), mar=.1+c(3,3,1,1), mgp = c(1.5, 0.5, 0))\nsmoothScatter(x, nrpoints = 0)\nsmoothScatter(x)\n\n## a different color scheme:\nLab.palette <- colorRampPalette(c(\"blue\", \"orange\", \"red\"), space = \"Lab\")\ni.s <- smoothScatter(x, colramp = Lab.palette,\n                     ## pch=NA: do not draw them\n                     nrpoints = 250, ret.selection=TRUE)\n## label the 20 very lowest-density points,the \"outliers\" (with obs.number):",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spineplot",
 "category": "graphicsパッケージ",
 "syntax": "spineplot(x, ...) spineplotdefault(x, y = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, weights = NULL, ...) spineplotformula(formula, data = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, ..., subset = N...",
 "description": "graphics パッケージの関数で、公式見出しは「Spine Plots and Spinograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## treatment and improvement of patients with rheumatoid arthritis\ntreatment <- factor(rep(c(1, 2), c(43, 41)), levels = c(1, 2),\n                    labels = c(\"placebo\", \"treated\"))\nimproved <- factor(rep(c(1, 2, 3, 1, 2, 3), c(29, 7, 7, 13, 7, 21)),\n                   levels = c(1, 2, 3),\n                   labels = c(\"none\", \"some\", \"marked\"))\n\n## (dependence on a categorical variable)\n(spineplot(improved ~ treatment))\n\n## applications and admissions by department at UC Berkeley\n## (two-way tables)\n(spineplot(marginSums(UCBAdmissions, c(3, 2)),\n           main = \"Applications at UCB\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spineplot.default",
 "category": "graphicsパッケージ",
 "syntax": "spineplot(x, ...) spineplotdefault(x, y = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, weights = NULL, ...) spineplotformula(formula, data = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, ..., subset = N...",
 "description": "graphics パッケージの関数で、公式見出しは「Spine Plots and Spinograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## treatment and improvement of patients with rheumatoid arthritis\ntreatment <- factor(rep(c(1, 2), c(43, 41)), levels = c(1, 2),\n                    labels = c(\"placebo\", \"treated\"))\nimproved <- factor(rep(c(1, 2, 3, 1, 2, 3), c(29, 7, 7, 13, 7, 21)),\n                   levels = c(1, 2, 3),\n                   labels = c(\"none\", \"some\", \"marked\"))\n\n## (dependence on a categorical variable)\n(spineplot(improved ~ treatment))\n\n## applications and admissions by department at UC Berkeley\n## (two-way tables)\n(spineplot(marginSums(UCBAdmissions, c(3, 2)),\n           main = \"Applications at UCB\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "spineplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "spineplot(x, ...) spineplotdefault(x, y = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, weights = NULL, ...) spineplotformula(formula, data = NULL, breaks = NULL, tol.ylab = 0.05, off = NULL, ylevels = NULL, col = NULL, main = \"\", xlab = NULL, ylab = NULL, xaxlabels = NULL, yaxlabels = NULL, xlim = NULL, ylim = c(0, 1), axes = TRUE, ..., subset = N...",
 "description": "graphics パッケージの関数で、公式見出しは「Spine Plots and Spinograms」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## treatment and improvement of patients with rheumatoid arthritis\ntreatment <- factor(rep(c(1, 2), c(43, 41)), levels = c(1, 2),\n                    labels = c(\"placebo\", \"treated\"))\nimproved <- factor(rep(c(1, 2, 3, 1, 2, 3), c(29, 7, 7, 13, 7, 21)),\n                   levels = c(1, 2, 3),\n                   labels = c(\"none\", \"some\", \"marked\"))\n\n## (dependence on a categorical variable)\n(spineplot(improved ~ treatment))\n\n## applications and admissions by department at UC Berkeley\n## (two-way tables)\n(spineplot(marginSums(UCBAdmissions, c(3, 2)),\n           main = \"Applications at UCB\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stars",
 "category": "graphicsパッケージ",
 "syntax": "stars(x, full = TRUE, scale = TRUE, radius = TRUE, labels = dimnames(x)[[1]], locations = NULL, nrow = NULL, ncol = NULL, len = 1, key.loc = NULL, key.labels = dimnames(x)[[2]], key.xpd = TRUE, xlim = NULL, ylim = NULL, flip.labels = NULL, draw.segments = FALSE, col.segments = 1:n.seg, col.stars = NA, col.lines = NA, axes = FALSE, frame.plot = axes, main = NULL, sub = NULL, xlab = \"\", ylab = \"\", cex = 0.8, lwd = 0.25, lty = par(\"lty\"), xpd = FALSE, mar = pmin(par(\"mar\"), 1.1+ c(2*axes+ (xlab ...",
 "description": "graphics パッケージの関数で、公式見出しは「Star (Spider/Radar) Plots and Segment Diagrams」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(grDevices)\nstars(mtcars[, 1:7], key.loc = c(14, 2),\n      main = \"Motor Trend Cars : stars(*, full = F)\", full = FALSE)\nstars(mtcars[, 1:7], key.loc = c(14, 1.5),\n      main = \"Motor Trend Cars : full stars()\", flip.labels = FALSE)\n\n## 'Spider' or 'Radar' plot:\nstars(mtcars[, 1:7], locations = c(0, 0), radius = FALSE,\n      key.loc = c(0, 0), main = \"Motor Trend Cars\", lty = 2)\n\n## Segment Diagrams:\npalette(rainbow(12, s = 0.6, v = 0.75))\nstars(mtcars[, 1:7], len = 0.8, key.loc = c(12, 1.5),\n      main = \"Motor Trend Cars\", draw.segments = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stem",
 "category": "graphicsパッケージ",
 "syntax": "stem(x, scale = 1, width = 80, atom = 1e-08)",
 "description": "graphics パッケージの関数で、公式見出しは「Stem-and-Leaf Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "stem(islands)\nstem(log10(islands))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripchart",
 "category": "graphicsパッケージ",
 "syntax": "stripchart(x, ...) stripchartformula(x, data = NULL, dlab = NULL, ..., subset, na.action = NULL) stripchartdefault(x, method = \"overplot\", jitter = 0.1, offset = 1/3, vertical = FALSE, group.names, add = FALSE, at = NULL, xlim = NULL, ylim = NULL, ylab = NULL, xlab = NULL, dlab = \"\", glab = \"\", log = \"\", pch = 0, col = par(\"fg\"), cex = par(\"cex\"), axes = TRUE, frame.plot = axes, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「1-D Scatter Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- stats::rnorm(50)\nxr <- round(x, 1)\nstripchart(x) ; m <- mean(par(\"usr\")[1:2])\ntext(m, 1.04, \"stripchart(x, \\\"overplot\\\")\")\nstripchart(xr, method = \"stack\", add = TRUE, at = 1.2)\ntext(m, 1.35, \"stripchart(round(x,1), \\\"stack\\\")\")\nstripchart(xr, method = \"jitter\", add = TRUE, at = 0.7)\ntext(m, 0.85, \"stripchart(round(x,1), \\\"jitter\\\")\")\n\nstripchart(decrease ~ treatment,\n    main = \"stripchart(OrchardSprays)\",\n    vertical = TRUE, log = \"y\", data = OrchardSprays)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripchart.default",
 "category": "graphicsパッケージ",
 "syntax": "stripchart(x, ...) stripchartformula(x, data = NULL, dlab = NULL, ..., subset, na.action = NULL) stripchartdefault(x, method = \"overplot\", jitter = 0.1, offset = 1/3, vertical = FALSE, group.names, add = FALSE, at = NULL, xlim = NULL, ylim = NULL, ylab = NULL, xlab = NULL, dlab = \"\", glab = \"\", log = \"\", pch = 0, col = par(\"fg\"), cex = par(\"cex\"), axes = TRUE, frame.plot = axes, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「1-D Scatter Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- stats::rnorm(50)\nxr <- round(x, 1)\nstripchart(x) ; m <- mean(par(\"usr\")[1:2])\ntext(m, 1.04, \"stripchart(x, \\\"overplot\\\")\")\nstripchart(xr, method = \"stack\", add = TRUE, at = 1.2)\ntext(m, 1.35, \"stripchart(round(x,1), \\\"stack\\\")\")\nstripchart(xr, method = \"jitter\", add = TRUE, at = 0.7)\ntext(m, 0.85, \"stripchart(round(x,1), \\\"jitter\\\")\")\n\nstripchart(decrease ~ treatment,\n    main = \"stripchart(OrchardSprays)\",\n    vertical = TRUE, log = \"y\", data = OrchardSprays)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stripchart.formula",
 "category": "graphicsパッケージ",
 "syntax": "stripchart(x, ...) stripchartformula(x, data = NULL, dlab = NULL, ..., subset, na.action = NULL) stripchartdefault(x, method = \"overplot\", jitter = 0.1, offset = 1/3, vertical = FALSE, group.names, add = FALSE, at = NULL, xlim = NULL, ylim = NULL, ylab = NULL, xlab = NULL, dlab = \"\", glab = \"\", log = \"\", pch = 0, col = par(\"fg\"), cex = par(\"cex\"), axes = TRUE, frame.plot = axes, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「1-D Scatter Plots」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "x <- stats::rnorm(50)\nxr <- round(x, 1)\nstripchart(x) ; m <- mean(par(\"usr\")[1:2])\ntext(m, 1.04, \"stripchart(x, \\\"overplot\\\")\")\nstripchart(xr, method = \"stack\", add = TRUE, at = 1.2)\ntext(m, 1.35, \"stripchart(round(x,1), \\\"stack\\\")\")\nstripchart(xr, method = \"jitter\", add = TRUE, at = 0.7)\ntext(m, 0.85, \"stripchart(round(x,1), \\\"jitter\\\")\")\n\nstripchart(decrease ~ treatment,\n    main = \"stripchart(OrchardSprays)\",\n    vertical = TRUE, log = \"y\", data = OrchardSprays)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strwidth",
 "category": "graphicsパッケージ",
 "syntax": "strwidth(s, units = \"user\", cex = NULL, font = NULL, vfont = NULL, ...) strheight(s, units = \"user\", cex = NULL, font = NULL, vfont = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plotting Dimensions of Character Strings and Math Expressions」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "str.ex <- c(\"W\",\"w\",\"I\",\".\",\"WwI.\")\nop <- par(pty = \"s\"); plot(1:100, 1:100, type = \"n\")\nsw <- strwidth(str.ex); sw\nall.equal(sum(sw[1:4]), sw[5])\n#- since the last string contains the others\n\nsw.i <- strwidth(str.ex, \"inches\"); 25.4 * sw.i  # width in [mm]\nunique(sw / sw.i)\n# constant factor: 1 value\nmean(sw.i / strwidth(str.ex, \"fig\")) / par('fin')[1]  # = 1: are the same\n\n## See how letters fall in classes\n##  -- depending on graphics device and font!\nall.lett <- c(letters, LETTERS)\nshL <- strheight(all.lett, units = \"inches\") * 72  # 'big points'\ntable(shL)  # all have same heights ...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "strheight",
 "category": "graphicsパッケージ",
 "syntax": "strwidth(s, units = \"user\", cex = NULL, font = NULL, vfont = NULL, ...) strheight(s, units = \"user\", cex = NULL, font = NULL, vfont = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plotting Dimensions of Character Strings and Math Expressions」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "str.ex <- c(\"W\",\"w\",\"I\",\".\",\"WwI.\")\nop <- par(pty = \"s\"); plot(1:100, 1:100, type = \"n\")\nsw <- strwidth(str.ex); sw\nall.equal(sum(sw[1:4]), sw[5])\n#- since the last string contains the others\n\nsw.i <- strwidth(str.ex, \"inches\"); 25.4 * sw.i  # width in [mm]\nunique(sw / sw.i)\n# constant factor: 1 value\nmean(sw.i / strwidth(str.ex, \"fig\")) / par('fin')[1]  # = 1: are the same\n\n## See how letters fall in classes\n##  -- depending on graphics device and font!\nall.lett <- c(letters, LETTERS)\nshL <- strheight(all.lett, units = \"inches\") * 72  # 'big points'\ntable(shL)  # all have same heights ...",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunflowerplot",
 "category": "graphicsパッケージ",
 "syntax": "sunflowerplot(x, ...) sunflowerplotdefault(x, y = NULL, number, log = \"\", digits = 6, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, add = FALSE, rotate = FALSE, pch = 16, cex = 0.8, cex.fact = 1.5, col = par(\"col\"), bg = NA, size = 1/8, seg.col = 2, seg.lwd = 1.5, ...) sunflowerplotformula(formula, data = NULL, xlab = NULL, ylab = NULL, ..., subset, na.action = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Produce a Sunflower Scatter Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nrequire(grDevices)\n\n## 'number' is computed automatically:\nsunflowerplot(iris[, 3:4])\n## Imitating Chambers et al, p.109, closely:\nsunflowerplot(iris[, 3:4], cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n## or\nsunflowerplot(Petal.Width ~ Petal.Length, data = iris,\n              cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n\n\nsunflowerplot(x = sort(2*round(rnorm(100))), y = round(rnorm(100), 0),\n              main = \"Sunflower Plot of Rounded N(0,1)\")\n## Similarly using a \"xyTable\" argument:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunflowerplot.default",
 "category": "graphicsパッケージ",
 "syntax": "sunflowerplot(x, ...) sunflowerplotdefault(x, y = NULL, number, log = \"\", digits = 6, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, add = FALSE, rotate = FALSE, pch = 16, cex = 0.8, cex.fact = 1.5, col = par(\"col\"), bg = NA, size = 1/8, seg.col = 2, seg.lwd = 1.5, ...) sunflowerplotformula(formula, data = NULL, xlab = NULL, ylab = NULL, ..., subset, na.action = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Produce a Sunflower Scatter Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nrequire(grDevices)\n\n## 'number' is computed automatically:\nsunflowerplot(iris[, 3:4])\n## Imitating Chambers et al, p.109, closely:\nsunflowerplot(iris[, 3:4], cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n## or\nsunflowerplot(Petal.Width ~ Petal.Length, data = iris,\n              cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n\n\nsunflowerplot(x = sort(2*round(rnorm(100))), y = round(rnorm(100), 0),\n              main = \"Sunflower Plot of Rounded N(0,1)\")\n## Similarly using a \"xyTable\" argument:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunflowerplot.formula",
 "category": "graphicsパッケージ",
 "syntax": "sunflowerplot(x, ...) sunflowerplotdefault(x, y = NULL, number, log = \"\", digits = 6, xlab = NULL, ylab = NULL, xlim = NULL, ylim = NULL, add = FALSE, rotate = FALSE, pch = 16, cex = 0.8, cex.fact = 1.5, col = par(\"col\"), bg = NA, size = 1/8, seg.col = 2, seg.lwd = 1.5, ...) sunflowerplotformula(formula, data = NULL, xlab = NULL, ylab = NULL, ..., subset, na.action = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Produce a Sunflower Scatter Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats) # for rnorm\nrequire(grDevices)\n\n## 'number' is computed automatically:\nsunflowerplot(iris[, 3:4])\n## Imitating Chambers et al, p.109, closely:\nsunflowerplot(iris[, 3:4], cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n## or\nsunflowerplot(Petal.Width ~ Petal.Length, data = iris,\n              cex = .2, cex.fact = 1, size = .035, seg.lwd = .8)\n\n\nsunflowerplot(x = sort(2*round(rnorm(100))), y = round(rnorm(100), 0),\n              main = \"Sunflower Plot of Rounded N(0,1)\")\n## Similarly using a \"xyTable\" argument:",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "symbols",
 "category": "graphicsパッケージ",
 "syntax": "symbols(x, y = NULL, circles, squares, rectangles, stars, thermometers, boxplots, inches = TRUE, add = FALSE, fg = par(\"col\"), bg = NA, xlab = NULL, ylab = NULL, main = NULL, xlim = NULL, ylim = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw Symbols (Circles, Squares, Stars, Thermometers, Boxplots)」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "require(stats); require(grDevices)\nx <- 1:10\ny <- sort(10*runif(10))\nz <- runif(10)\nz3 <- cbind(z, 2*runif(10), runif(10))\nsymbols(x, y, thermometers = cbind(.5, 1, z), inches = .5, fg = 1:10)\nsymbols(x, y, thermometers = z3, inches = FALSE)\ntext(x, y, apply(format(round(z3, digits = 2)), 1, paste, collapse = \",\"),\n     adj = c(-.2,0), cex = .75, col = \"purple\", xpd = NA)\n\n## Note that  example(trees)  shows more sensible plots!\nN <- nrow(trees)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "text",
 "category": "graphicsパッケージ",
 "syntax": "text(x, ...) textdefault (x, y = NULL, labels = seq_along(x$x), adj = NULL, pos = NULL, offset = 0.5, vfont = NULL, cex = 1, col = NULL, font = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Text to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(-1:1, -1:1, type = \"n\", xlab = \"Re\", ylab = \"Im\")\nK <- 16; text(exp(1i * 2 * pi * (1:K) / K), col = 2)\n\n## The following two examples use latin1 characters: these may not\n## appear correctly (or be omitted entirely).\nplot(1:10, 1:10, main = \"text(...) examples\\n~~~~~~~~~~~~~~\",\n     sub = \"R is GNU ©, but not ® ...\")\nmtext(\"«Latin-1 accented chars»: éè øØ å<Å æ<Æ\", side = 3)\npoints(c(6,2), c(2,1), pch = 3, cex = 4, col = \"red\")\ntext(6, 2, \"the text is CENTERED around (x,y) = (6,2) by default\",\n     cex = .8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "text.default",
 "category": "graphicsパッケージ",
 "syntax": "text(x, ...) textdefault (x, y = NULL, labels = seq_along(x$x), adj = NULL, pos = NULL, offset = 0.5, vfont = NULL, cex = 1, col = NULL, font = NULL, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Add Text to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(-1:1, -1:1, type = \"n\", xlab = \"Re\", ylab = \"Im\")\nK <- 16; text(exp(1i * 2 * pi * (1:K) / K), col = 2)\n\n## The following two examples use latin1 characters: these may not\n## appear correctly (or be omitted entirely).\nplot(1:10, 1:10, main = \"text(...) examples\\n~~~~~~~~~~~~~~\",\n     sub = \"R is GNU ©, but not ® ...\")\nmtext(\"«Latin-1 accented chars»: éè øØ å<Å æ<Æ\", side = 3)\npoints(c(6,2), c(2,1), pch = 3, cex = 4, col = \"red\")\ntext(6, 2, \"the text is CENTERED around (x,y) = (6,2) by default\",\n     cex = .8)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "title",
 "category": "graphicsパッケージ",
 "syntax": "title(main = NULL, sub = NULL, xlab = NULL, ylab = NULL, line = NA, outer = FALSE, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Plot Annotation」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "plot(cars, main = \"\") # here, could use main directly\ntitle(main = \"Stopping Distance versus Speed\")\n\nplot(cars, main = \"\")\ntitle(main = list(\"Stopping Distance versus Speed\", cex = 1.5,\n                  col = \"red\", font = 3))\n\n## Specifying \"...\" :\nplot(1, col.axis = \"sky blue\", col.lab = \"thistle\")\ntitle(\"Main Title\", sub = \"subtitle\",\n      cex.main = 2,   font.main= 4, col.main= \"blue\",\n      cex.sub = 0.75, font.sub = 3, col.sub = \"red\")\n\n\nx <- seq(-4, 4, length.out = 101)\ny <- cbind(sin(x), cos(x))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xinch",
 "category": "graphicsパッケージ",
 "syntax": "xinch(x = 1, warn.log = TRUE) yinch(y = 1, warn.log = TRUE) xyinch(xy = 1, warn.log = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Graphical Units」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "all(c(xinch(), yinch()) == xyinch()) # TRUE\nxyinch()\nxyinch #- to see that is really   delta{\"usr\"} / \"pin\"\n\n## plot labels offset 0.12 inches to the right\n## of plotted symbols in a plot\nwith(mtcars, {\n    plot(mpg, disp, pch = 19, main = \"Motor Trend Cars\")\n    text(mpg + xinch(0.12), disp, row.names(mtcars),\n         adj = 0, cex = .7, col = \"blue\")\n    })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "yinch",
 "category": "graphicsパッケージ",
 "syntax": "xinch(x = 1, warn.log = TRUE) yinch(y = 1, warn.log = TRUE) xyinch(xy = 1, warn.log = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Graphical Units」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "all(c(xinch(), yinch()) == xyinch()) # TRUE\nxyinch()\nxyinch #- to see that is really   delta{\"usr\"} / \"pin\"\n\n## plot labels offset 0.12 inches to the right\n## of plotted symbols in a plot\nwith(mtcars, {\n    plot(mpg, disp, pch = 19, main = \"Motor Trend Cars\")\n    text(mpg + xinch(0.12), disp, row.names(mtcars),\n         adj = 0, cex = .7, col = \"blue\")\n    })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xyinch",
 "category": "graphicsパッケージ",
 "syntax": "xinch(x = 1, warn.log = TRUE) yinch(y = 1, warn.log = TRUE) xyinch(xy = 1, warn.log = TRUE)",
 "description": "graphics パッケージの関数で、公式見出しは「Graphical Units」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "all(c(xinch(), yinch()) == xyinch()) # TRUE\nxyinch()\nxyinch #- to see that is really   delta{\"usr\"} / \"pin\"\n\n## plot labels offset 0.12 inches to the right\n## of plotted symbols in a plot\nwith(mtcars, {\n    plot(mpg, disp, pch = 19, main = \"Motor Trend Cars\")\n    text(mpg + xinch(0.12), disp, row.names(mtcars),\n         adj = 0, cex = .7, col = \"blue\")\n    })",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "xspline",
 "category": "graphicsパッケージ",
 "syntax": "xspline(x, y = NULL, shape = 0, open = TRUE, repEnds = TRUE, draw = TRUE, border = par(\"fg\"), col = NA, ...)",
 "description": "graphics パッケージの関数で、公式見出しは「Draw an X-spline」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "## based on examples in ?grid.xspline\n\nxsplineTest <- function(s, open = TRUE,\n                        x = c(1,1,3,3)/4,\n                        y = c(1,3,3,1)/4, ...) {\n    plot(c(0,1), c(0,1), type = \"n\", axes = FALSE, xlab = \"\", ylab = \"\")\n    points(x, y, pch = 19)\n    xspline(x, y, s, open, ...)\n    text(x+0.05*c(-1,-1,1,1), y+0.05*c(-1,1,1,-1), s)\n}\nop <- par(mfrow = c(3,3), mar = rep(0,4), oma = c(0,0,2,0))\nxsplineTest(c(0, -1, -1, 0))\nxsplineTest(c(0, -1,  0, 0))\nxsplineTest(c(0, -1,  1, 0))\nxsplineTest(c(0,  0, -1, 0))\nxsplineTest(c(0,  0,  0, 0))\nxsplineTest(c(0,  0,  1, 0))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Axis",
 "category": "graphicsパッケージ",
 "syntax": "Axis(x = NULL, at = NULL, ..., side, labels = NULL)",
 "description": "graphics パッケージの関数で、公式見出しは「Generic Function to Add an Axis to a Plot」です。【未対応の理由】作図を行う関数で、描画デバイスと作図状態（par 等）に依存するため",
 "example": "Axis",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ability.cov",
 "category": "datasetsパッケージ",
 "syntax": "ability.cov",
 "description": "「Ability and Intelligence Tests」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "ability.cov",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "airmiles",
 "category": "datasetsパッケージ",
 "syntax": "airmiles",
 "description": "「Passenger Miles on Commercial US Airlines, 1937--1960」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "airmiles",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "AirPassengers",
 "category": "datasetsパッケージ",
 "syntax": "AirPassengers",
 "description": "「Monthly Airline Passenger Numbers 1949-1960」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "AirPassengers",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "airquality",
 "category": "datasetsパッケージ",
 "syntax": "airquality",
 "description": "「New York Air Quality Measurements」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "airquality",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anscombe",
 "category": "datasetsパッケージ",
 "syntax": "anscombe",
 "description": "「Anscombe's Quartet of Identical Simple Linear Regressions」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "anscombe",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "attenu",
 "category": "datasetsパッケージ",
 "syntax": "attenu",
 "description": "「The Joyner--Boore Attenuation Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "attenu",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "attitude",
 "category": "datasetsパッケージ",
 "syntax": "attitude",
 "description": "「The Chatterjee--Price Attitude Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "attitude",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "austres",
 "category": "datasetsパッケージ",
 "syntax": "austres",
 "description": "「Quarterly Time Series of the Number of Australian Residents」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "austres",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "beavers",
 "category": "datasetsパッケージ",
 "syntax": "beavers",
 "description": "「Body Temperature Series of Two Beavers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "beavers",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "beaver1",
 "category": "datasetsパッケージ",
 "syntax": "beaver1",
 "description": "「Body Temperature Series of Two Beavers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "beaver1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "beaver2",
 "category": "datasetsパッケージ",
 "syntax": "beaver2",
 "description": "「Body Temperature Series of Two Beavers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "beaver2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "BJsales",
 "category": "datasetsパッケージ",
 "syntax": "BJsales",
 "description": "「Sales Data with Leading Indicator」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "BJsales",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "BJsales.lead",
 "category": "datasetsパッケージ",
 "syntax": "BJsales.lead",
 "description": "「Sales Data with Leading Indicator」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "BJsales.lead",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "BOD",
 "category": "datasetsパッケージ",
 "syntax": "BOD",
 "description": "「Biochemical Oxygen Demand」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "BOD",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cars",
 "category": "datasetsパッケージ",
 "syntax": "cars",
 "description": "「Speed and Stopping Distances of Cars」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "cars",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ChickWeight",
 "category": "datasetsパッケージ",
 "syntax": "ChickWeight",
 "description": "「Weight versus age of chicks on different diets」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "ChickWeight",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "chickwts",
 "category": "datasetsパッケージ",
 "syntax": "chickwts",
 "description": "「Chicken Weights by Feed Type」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "chickwts",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "co2",
 "category": "datasetsパッケージ",
 "syntax": "co2",
 "description": "「Mauna Loa Atmospheric CO2 Concentration」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "co2",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "crimtab",
 "category": "datasetsパッケージ",
 "syntax": "crimtab",
 "description": "「Student's 3000 Criminals Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "crimtab",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "datasets-package",
 "category": "datasetsパッケージ",
 "syntax": "datasets-package",
 "description": "datasets パッケージのドキュメント見出し「The R Datasets Package」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "datasets-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "datasets",
 "category": "datasetsパッケージ",
 "syntax": "datasets",
 "description": "「The R Datasets Package」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "datasets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "discoveries",
 "category": "datasetsパッケージ",
 "syntax": "discoveries",
 "description": "「Yearly Numbers of Important Discoveries」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "discoveries",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "DNase",
 "category": "datasetsパッケージ",
 "syntax": "DNase",
 "description": "「Elisa assay of DNase」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "DNase",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "esoph",
 "category": "datasetsパッケージ",
 "syntax": "esoph",
 "description": "「Smoking, Alcohol and (O)esophageal Cancer」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "esoph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "euro",
 "category": "datasetsパッケージ",
 "syntax": "euro",
 "description": "「Conversion Rates of Euro Currencies」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "euro",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "euro.cross",
 "category": "datasetsパッケージ",
 "syntax": "euro.cross",
 "description": "「Conversion Rates of Euro Currencies」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "euro.cross",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "eurodist",
 "category": "datasetsパッケージ",
 "syntax": "eurodist",
 "description": "「Distances Between European Cities and Between US Cities」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "eurodist",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "UScitiesD",
 "category": "datasetsパッケージ",
 "syntax": "UScitiesD",
 "description": "「Distances Between European Cities and Between US Cities」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "UScitiesD",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "EuStockMarkets",
 "category": "datasetsパッケージ",
 "syntax": "EuStockMarkets",
 "description": "「Daily Closing Prices of Major European Stock Indices, 1991--1998」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "EuStockMarkets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "faithful",
 "category": "datasetsパッケージ",
 "syntax": "faithful",
 "description": "「Old Faithful Geyser Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "faithful",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Formaldehyde",
 "category": "datasetsパッケージ",
 "syntax": "Formaldehyde",
 "description": "「Determination of Formaldehyde」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Formaldehyde",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "freeny",
 "category": "datasetsパッケージ",
 "syntax": "freeny",
 "description": "「Freeny's Revenue Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "freeny",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "freeny.x",
 "category": "datasetsパッケージ",
 "syntax": "freeny.x",
 "description": "「Freeny's Revenue Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "freeny.x",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "freeny.y",
 "category": "datasetsパッケージ",
 "syntax": "freeny.y",
 "description": "「Freeny's Revenue Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "freeny.y",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "HairEyeColor",
 "category": "datasetsパッケージ",
 "syntax": "HairEyeColor",
 "description": "「Hair and Eye Color of Statistics Students」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "HairEyeColor",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Harman23.cor",
 "category": "datasetsパッケージ",
 "syntax": "Harman23.cor",
 "description": "「Harman Example 2.3」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Harman23.cor",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Harman74.cor",
 "category": "datasetsパッケージ",
 "syntax": "Harman74.cor",
 "description": "「Harman Example 7.4」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Harman74.cor",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Indometh",
 "category": "datasetsパッケージ",
 "syntax": "Indometh",
 "description": "「Pharmacokinetics of Indomethacin」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Indometh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "infert",
 "category": "datasetsパッケージ",
 "syntax": "infert",
 "description": "「Infertility after Spontaneous and Induced Abortion」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "infert",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "InsectSprays",
 "category": "datasetsパッケージ",
 "syntax": "InsectSprays",
 "description": "「Effectiveness of Insect Sprays」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "InsectSprays",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "iris",
 "category": "datasetsパッケージ",
 "syntax": "iris",
 "description": "「Edgar Anderson's Iris Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "iris",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "iris3",
 "category": "datasetsパッケージ",
 "syntax": "iris3",
 "description": "「Edgar Anderson's Iris Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "iris3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "islands",
 "category": "datasetsパッケージ",
 "syntax": "islands",
 "description": "「Areas of the World's Major Landmasses」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "islands",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "JohnsonJohnson",
 "category": "datasetsパッケージ",
 "syntax": "JohnsonJohnson",
 "description": "「Quarterly Earnings per Johnson & Johnson Share」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "JohnsonJohnson",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "LakeHuron",
 "category": "datasetsパッケージ",
 "syntax": "LakeHuron",
 "description": "「Level of Lake Huron 1875--1972」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "LakeHuron",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lh",
 "category": "datasetsパッケージ",
 "syntax": "lh",
 "description": "「Luteinizing Hormone in Blood Samples」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "lh",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "LifeCycleSavings",
 "category": "datasetsパッケージ",
 "syntax": "LifeCycleSavings",
 "description": "「Intercountry Life-Cycle Savings Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "LifeCycleSavings",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Loblolly",
 "category": "datasetsパッケージ",
 "syntax": "Loblolly",
 "description": "「Growth of Loblolly pine trees」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Loblolly",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "longley",
 "category": "datasetsパッケージ",
 "syntax": "longley",
 "description": "「Longley's Economic Regression Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "longley",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lynx",
 "category": "datasetsパッケージ",
 "syntax": "lynx",
 "description": "「Annual Canadian Lynx trappings 1821--1934」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "lynx",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "morley",
 "category": "datasetsパッケージ",
 "syntax": "morley",
 "description": "「Michelson Speed of Light Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "morley",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mtcars",
 "category": "datasetsパッケージ",
 "syntax": "mtcars",
 "description": "「Motor Trend Car Road Tests」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "mtcars",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nhtemp",
 "category": "datasetsパッケージ",
 "syntax": "nhtemp",
 "description": "「Average Yearly Temperatures in New Haven」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "nhtemp",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Nile",
 "category": "datasetsパッケージ",
 "syntax": "Nile",
 "description": "「Flow of the River Nile」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Nile",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nottem",
 "category": "datasetsパッケージ",
 "syntax": "nottem",
 "description": "「Average Monthly Temperatures at Nottingham, 1920--1939」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "nottem",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "occupationalStatus",
 "category": "datasetsパッケージ",
 "syntax": "occupationalStatus",
 "description": "「Occupational Status of Fathers and their Sons」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "occupationalStatus",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Orange",
 "category": "datasetsパッケージ",
 "syntax": "Orange",
 "description": "「Growth of Orange Trees」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Orange",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "OrchardSprays",
 "category": "datasetsパッケージ",
 "syntax": "OrchardSprays",
 "description": "「Potency of Orchard Sprays」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "OrchardSprays",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "PlantGrowth",
 "category": "datasetsパッケージ",
 "syntax": "PlantGrowth",
 "description": "「Results from an Experiment on Plant Growth」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "PlantGrowth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "precip",
 "category": "datasetsパッケージ",
 "syntax": "precip",
 "description": "「Annual Precipitation in US Cities」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "precip",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "presidents",
 "category": "datasetsパッケージ",
 "syntax": "presidents",
 "description": "「Quarterly Approval Ratings of US Presidents」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "presidents",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "pressure",
 "category": "datasetsパッケージ",
 "syntax": "pressure",
 "description": "「Vapor Pressure of Mercury as a Function of Temperature」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "pressure",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Puromycin",
 "category": "datasetsパッケージ",
 "syntax": "Puromycin",
 "description": "「Reaction Velocity of an Enzymatic Reaction」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Puromycin",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "quakes",
 "category": "datasetsパッケージ",
 "syntax": "quakes",
 "description": "「Locations of Earthquakes off Fiji」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "quakes",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "randu",
 "category": "datasetsパッケージ",
 "syntax": "randu",
 "description": "「Random Numbers from Congruential Generator RANDU」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "randu",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rivers",
 "category": "datasetsパッケージ",
 "syntax": "rivers",
 "description": "「Lengths of Major North American Rivers」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "rivers",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rock",
 "category": "datasetsパッケージ",
 "syntax": "rock",
 "description": "「Measurements on Petroleum Rock Samples」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "rock",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sleep",
 "category": "datasetsパッケージ",
 "syntax": "sleep",
 "description": "「Student's Sleep Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "sleep",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stackloss",
 "category": "datasetsパッケージ",
 "syntax": "stackloss",
 "description": "「Brownlee's Stack Loss Plant Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "stackloss",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stack.loss",
 "category": "datasetsパッケージ",
 "syntax": "stack.loss",
 "description": "「Brownlee's Stack Loss Plant Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "stack.loss",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "stack.x",
 "category": "datasetsパッケージ",
 "syntax": "stack.x",
 "description": "「Brownlee's Stack Loss Plant Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "stack.x",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state",
 "category": "datasetsパッケージ",
 "syntax": "state",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.abb",
 "category": "datasetsパッケージ",
 "syntax": "state.abb",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.abb",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.area",
 "category": "datasetsパッケージ",
 "syntax": "state.area",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.area",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.center",
 "category": "datasetsパッケージ",
 "syntax": "state.center",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.center",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.division",
 "category": "datasetsパッケージ",
 "syntax": "state.division",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.division",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.name",
 "category": "datasetsパッケージ",
 "syntax": "state.name",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.name",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.region",
 "category": "datasetsパッケージ",
 "syntax": "state.region",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.region",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "state.x77",
 "category": "datasetsパッケージ",
 "syntax": "state.x77",
 "description": "「US State Facts and Figures」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "state.x77",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunspot.month",
 "category": "datasetsパッケージ",
 "syntax": "sunspot.month",
 "description": "「Monthly Sunspot Data, from 1749 to \"Present\"」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "sunspot.month",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunspot.year",
 "category": "datasetsパッケージ",
 "syntax": "sunspot.year",
 "description": "「Yearly Sunspot Data, 1700--1988」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "sunspot.year",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sunspots",
 "category": "datasetsパッケージ",
 "syntax": "sunspots",
 "description": "「Monthly Sunspot Numbers, 1749--1983」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "sunspots",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "swiss",
 "category": "datasetsパッケージ",
 "syntax": "swiss",
 "description": "「Swiss Fertility and Socioeconomic Indicators (1888) Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "swiss",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Theoph",
 "category": "datasetsパッケージ",
 "syntax": "Theoph",
 "description": "「Pharmacokinetics of Theophylline」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Theoph",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Titanic",
 "category": "datasetsパッケージ",
 "syntax": "Titanic",
 "description": "「Survival of passengers on the Titanic」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Titanic",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ToothGrowth",
 "category": "datasetsパッケージ",
 "syntax": "ToothGrowth",
 "description": "「The Effect of Vitamin C on Tooth Growth in Guinea Pigs」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "ToothGrowth",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "treering",
 "category": "datasetsパッケージ",
 "syntax": "treering",
 "description": "「Yearly Treering Data, -6000--1979」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "treering",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trees",
 "category": "datasetsパッケージ",
 "syntax": "trees",
 "description": "「Diameter, Height and Volume for Black Cherry Trees」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "trees",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "UCBAdmissions",
 "category": "datasetsパッケージ",
 "syntax": "UCBAdmissions",
 "description": "「Student Admissions at UC Berkeley」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "UCBAdmissions",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "UKDriverDeaths",
 "category": "datasetsパッケージ",
 "syntax": "UKDriverDeaths",
 "description": "「Road Casualties in Great Britain 1969--84」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "UKDriverDeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Seatbelts",
 "category": "datasetsパッケージ",
 "syntax": "Seatbelts",
 "description": "「Road Casualties in Great Britain 1969--84」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "Seatbelts",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "UKgas",
 "category": "datasetsパッケージ",
 "syntax": "UKgas",
 "description": "「UK Quarterly Gas Consumption」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "UKgas",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "UKLungDeaths",
 "category": "datasetsパッケージ",
 "syntax": "UKLungDeaths",
 "description": "「Monthly Deaths from Lung Diseases in the UK」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "UKLungDeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ldeaths",
 "category": "datasetsパッケージ",
 "syntax": "ldeaths",
 "description": "「Monthly Deaths from Lung Diseases in the UK」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "ldeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fdeaths",
 "category": "datasetsパッケージ",
 "syntax": "fdeaths",
 "description": "「Monthly Deaths from Lung Diseases in the UK」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "fdeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mdeaths",
 "category": "datasetsパッケージ",
 "syntax": "mdeaths",
 "description": "「Monthly Deaths from Lung Diseases in the UK」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "mdeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USAccDeaths",
 "category": "datasetsパッケージ",
 "syntax": "USAccDeaths",
 "description": "「Accidental Deaths in the US 1973--1978」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "USAccDeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USArrests",
 "category": "datasetsパッケージ",
 "syntax": "USArrests",
 "description": "「Violent Crime Rates by US State」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "USArrests",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USJudgeRatings",
 "category": "datasetsパッケージ",
 "syntax": "USJudgeRatings",
 "description": "「Lawyers' Ratings of State Judges in the US Superior Court」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "USJudgeRatings",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "USPersonalExpenditure",
 "category": "datasetsパッケージ",
 "syntax": "USPersonalExpenditure",
 "description": "「Personal Expenditure Data」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "USPersonalExpenditure",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "uspop",
 "category": "datasetsパッケージ",
 "syntax": "uspop",
 "description": "「Populations Recorded by the US Census」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "uspop",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VADeaths",
 "category": "datasetsパッケージ",
 "syntax": "VADeaths",
 "description": "「Death Rates in Virginia (1940)」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "VADeaths",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "volcano",
 "category": "datasetsパッケージ",
 "syntax": "volcano",
 "description": "「Topographic Information on Auckland's Maunga Whau Volcano」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "volcano",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "warpbreaks",
 "category": "datasetsパッケージ",
 "syntax": "warpbreaks",
 "description": "「The Number of Breaks in Yarn during Weaving」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "warpbreaks",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "women",
 "category": "datasetsパッケージ",
 "syntax": "women",
 "description": "「Average Heights and Weights for American Women」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "women",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "WorldPhones",
 "category": "datasetsパッケージ",
 "syntax": "WorldPhones",
 "description": "「The World's Telephones」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "WorldPhones",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "WWWusage",
 "category": "datasetsパッケージ",
 "syntax": "WWWusage",
 "description": "「Internet Usage per Minute」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "WWWusage",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "CO2",
 "category": "datasetsパッケージ",
 "syntax": "CO2",
 "description": "「Carbon Dioxide Uptake in Grass Plants」のデータセットです。【未対応の理由】データセット（実データ）であり、呼び出せる関数ではないため",
 "example": "CO2",
 "caution": "",
 "status": "unsupported"
}
];
