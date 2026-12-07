// 高度モード EXP2-X5：R 高度リファレンス項目 part15（E9 後回し分の
// 項目化：methods／tcltk）。母数は実 R 4.3.3 のヘルプ索引
// （tools::Rd_db のエイリアス）の実測。項目形式は E9（part11）と同一。
// 対応化した関数は functions-advanced-e10.js に実装し、実 R 4.3.3 との
// 差分照合で検証した（報告書 docs/audit/EXP2-X5.md）。
export const referenceAdvanced = [
 {
 "name": "as",
 "category": "methodsパッケージ",
 "syntax": "as(object, Class, strict=TRUE, ext) as(object, Class) <- value",
 "description": "methods パッケージの関数で、公式見出しは「Force an Object to Belong to a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## Show all the existing methods for as()\nshowMethods(\"coerce\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as<-",
 "category": "methodsパッケージ",
 "syntax": "as(object, Class, strict=TRUE, ext) as(object, Class) <- value",
 "description": "methods パッケージの関数で、公式見出しは「Force an Object to Belong to a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## Show all the existing methods for as()\nshowMethods(\"coerce\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "character-class",
 "category": "methodsパッケージ",
 "syntax": "character-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「character-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "character-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "complex-class",
 "category": "methodsパッケージ",
 "syntax": "complex-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「complex-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "complex-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "double-class",
 "category": "methodsパッケージ",
 "syntax": "double-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「double-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "double-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "expression-class",
 "category": "methodsパッケージ",
 "syntax": "expression-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「expression-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "expression-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "externalptr-class",
 "category": "methodsパッケージ",
 "syntax": "externalptr-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「externalptr-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "externalptr-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "integer-class",
 "category": "methodsパッケージ",
 "syntax": "integer-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「integer-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "integer-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "list-class",
 "category": "methodsパッケージ",
 "syntax": "list-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「list-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "list-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logical-class",
 "category": "methodsパッケージ",
 "syntax": "logical-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「logical-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "logical-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "numeric-class",
 "category": "methodsパッケージ",
 "syntax": "numeric-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「numeric-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "numeric-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "raw-class",
 "category": "methodsパッケージ",
 "syntax": "raw-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「raw-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "raw-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "single-class",
 "category": "methodsパッケージ",
 "syntax": "single-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「single-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "single-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "vector-class",
 "category": "methodsパッケージ",
 "syntax": "vector-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「vector-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "vector-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "NULL-class",
 "category": "methodsパッケージ",
 "syntax": "NULL-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「NULL-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "NULL-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "builtin-class",
 "category": "methodsパッケージ",
 "syntax": "builtin-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「builtin-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "builtin-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "special-class",
 "category": "methodsパッケージ",
 "syntax": "special-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「special-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "special-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "function-class",
 "category": "methodsパッケージ",
 "syntax": "function-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「function-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"function-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ANY-class",
 "category": "methodsパッケージ",
 "syntax": "ANY-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「ANY-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "ANY-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "VIRTUAL-class",
 "category": "methodsパッケージ",
 "syntax": "VIRTUAL-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「VIRTUAL-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "VIRTUAL-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "missing-class",
 "category": "methodsパッケージ",
 "syntax": "missing-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「missing-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "missing-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S4-class",
 "category": "methodsパッケージ",
 "syntax": "S4-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「S4-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "S4-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "namedList-class",
 "category": "methodsパッケージ",
 "syntax": "namedList-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Data Types」で扱われる S4 メソッド／クラス「namedList-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "namedList-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "callGeneric",
 "category": "methodsパッケージ",
 "syntax": "callGeneric(...)",
 "description": "methods パッケージの関数で、公式見出しは「Call the Current Generic Function from a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## the method for group generic function Ops\n## for signature( e1=\"structure\", e2=\"vector\")\nfunction (e1, e2)\n{\n    value <- callGeneric(e1@.Data, e2)\n    if (length(value) == length(e1)) {\n        e1@.Data <- value\n        e1\n    }\n    else value\n}\n\n## For more examples\n\nshowMethods(\"Ops\", includeDefs = TRUE)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "canCoerce",
 "category": "methodsパッケージ",
 "syntax": "canCoerce(object, Class)",
 "description": "methods パッケージの関数で、公式見出しは「Can an Object be Coerced to a Certain S4 Class?」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "m <- matrix(pi, 2,3)\ncanCoerce(m, \"numeric\") # TRUE\ncanCoerce(m, \"array\")   # TRUE",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cbind2,ANY,ANY-method",
 "category": "methodsパッケージ",
 "syntax": "cbind2,ANY,ANY-method",
 "description": "methods パッケージのドキュメント見出し「Combine two Objects by Columns or Rows」で扱われる S4 メソッド／クラス「cbind2,ANY,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"cbind2,ANY,ANY-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cbind2,ANY,missing-method",
 "category": "methodsパッケージ",
 "syntax": "cbind2,ANY,missing-method",
 "description": "methods パッケージのドキュメント見出し「Combine two Objects by Columns or Rows」で扱われる S4 メソッド／クラス「cbind2,ANY,missing-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"cbind2,ANY,missing-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rbind2,ANY,ANY-method",
 "category": "methodsパッケージ",
 "syntax": "rbind2,ANY,ANY-method",
 "description": "methods パッケージのドキュメント見出し「Combine two Objects by Columns or Rows」で扱われる S4 メソッド／クラス「rbind2,ANY,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"rbind2,ANY,ANY-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rbind2,ANY,missing-method",
 "category": "methodsパッケージ",
 "syntax": "rbind2,ANY,missing-method",
 "description": "methods パッケージのドキュメント見出し「Combine two Objects by Columns or Rows」で扱われる S4 メソッド／クラス「rbind2,ANY,missing-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"rbind2,ANY,missing-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Classes_Details",
 "category": "methodsパッケージ",
 "syntax": "Classes_Details",
 "description": "methods パッケージの関数で、公式見出しは「Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Classes_Details",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "__ClassMetaData",
 "category": "methodsパッケージ",
 "syntax": "__ClassMetaData",
 "description": "methods パッケージの関数で、公式見出しは「Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "help(\"__ClassMetaData\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".environment-class",
 "category": "methodsパッケージ",
 "syntax": ".environment-class",
 "description": "methods パッケージのドキュメント見出し「Class Definitions」で扱われる S4 メソッド／クラス「.environment-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": ".environment-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".externalptr-class",
 "category": "methodsパッケージ",
 "syntax": ".externalptr-class",
 "description": "methods パッケージのドキュメント見出し「Class Definitions」で扱われる S4 メソッド／クラス「.externalptr-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": ".externalptr-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".name-class",
 "category": "methodsパッケージ",
 "syntax": ".name-class",
 "description": "methods パッケージのドキュメント見出し「Class Definitions」で扱われる S4 メソッド／クラス「.name-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": ".name-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".NULL-class",
 "category": "methodsパッケージ",
 "syntax": ".NULL-class",
 "description": "methods パッケージのドキュメント見出し「Class Definitions」で扱われる S4 メソッド／クラス「.NULL-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": ".NULL-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Classes",
 "category": "methodsパッケージ",
 "syntax": "Classes",
 "description": "methods パッケージの関数で、公式見出しは「S4 Class Documentation」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Classes",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classesToAM",
 "category": "methodsパッケージ",
 "syntax": "classesToAM(classes, includeSubclasses = FALSE, abbreviate = 2)",
 "description": "methods パッケージの関数で、公式見出しは「Compute an Adjacency Matrix for Superclasses of Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## the super- and subclasses of \"standardGeneric\"\n## and \"derivedDefaultMethod\"\nam <- classesToAM(list(class(show), class(getMethod(show))), TRUE)\nam\n\n\n## the following function depends on the Bioconductor package Rgraphviz",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "className",
 "category": "methodsパッケージ",
 "syntax": "className(class, package) multipleClasses(details = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Class names including the corresponding package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "className(\"vector\") # will be found, from package \"methods\"\nclassName(\"vector\", \"magic\") # OK, even though the class doesn't exist\n\n\nclassName(\"An unknown class\") # Will cause an error",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "multipleClasses",
 "category": "methodsパッケージ",
 "syntax": "className(class, package) multipleClasses(details = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Class names including the corresponding package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "className(\"vector\") # will be found, from package \"methods\"\nclassName(\"vector\", \"magic\") # OK, even though the class doesn't exist\n\n\nclassName(\"An unknown class\") # Will cause an error",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "className-class",
 "category": "methodsパッケージ",
 "syntax": "className-class",
 "description": "methods パッケージのドキュメント見出し「Class names including the corresponding package」で扱われる S4 メソッド／クラス「className-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "className-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classRepresentation-class",
 "category": "methodsパッケージ",
 "syntax": "classRepresentation-class",
 "description": "methods パッケージのドキュメント見出し「Class Objects」で扱われる S4 メソッド／クラス「classRepresentation-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "classRepresentation-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Documentation",
 "category": "methodsパッケージ",
 "syntax": "Documentation",
 "description": "methods パッケージの関数で、公式見出しは「Using and Creating On-line Documentation for Classes and\n  Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Documentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Documentation-class",
 "category": "methodsパッケージ",
 "syntax": "Documentation-class",
 "description": "methods パッケージのドキュメント見出し「Using and Creating On-line Documentation for Classes and\n  Methods」で扱われる S4 メソッド／クラス「Documentation-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "Documentation-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Documentation-methods",
 "category": "methodsパッケージ",
 "syntax": "Documentation-methods",
 "description": "methods パッケージのドキュメント見出し「Using and Creating On-line Documentation for Classes and\n  Methods」で扱われる S4 メソッド／クラス「Documentation-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "Documentation-methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dotsMethods",
 "category": "methodsパッケージ",
 "syntax": "dotsMethods",
 "description": "methods パッケージの関数で、公式見出しは「The Use of ... in Method Signatures」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "cc <- function(...)c(...)\n\nsetGeneric(\"cc\")\n\nsetMethod(\"cc\", \"character\", function(...)paste(...))\n\nsetClassUnion(\"Number\", c(\"numeric\", \"complex\"))\n\nsetMethod(\"cc\", \"Number\", function(...) sum(...))\n\nsetClass(\"cdate\", contains = \"character\", slots = c(date = \"Date\"))\n\nsetClass(\"vdate\", contains = \"vector\", slots = c(date = \"Date\"))\n\ncd1 <- new(\"cdate\", \"abcdef\", date = Sys.Date())\n\ncd2 <- new(\"vdate\", \"abcdef\", date = Sys.Date())\n\nstopifnot(identical(cc(letters, character(), cd1),\n           paste(letters, character(), cd1))) # the \"character\" method\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "EmptyMethodsList-class",
 "category": "methodsパッケージ",
 "syntax": "EmptyMethodsList-class",
 "description": "methods パッケージのドキュメント見出し「Internal Class representing Empty Methods List」で扱われる S4 メソッド／クラス「EmptyMethodsList-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "EmptyMethodsList-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "environment-class",
 "category": "methodsパッケージ",
 "syntax": "environment-class",
 "description": "methods パッケージのドキュメント見出し「Class \"environment\"」で扱われる S4 メソッド／クラス「environment-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "environment-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "evalSource",
 "category": "methodsパッケージ",
 "syntax": "evalSource(source, package = \"\", lock = TRUE, cache = FALSE) insertSource(source, package = \"\", functions = , methods = , force = )",
 "description": "methods パッケージの関数で、公式見出しは「Use Function Definitions from a Source File without Reinstalling a Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## Suppose package P0 has a source file \"all.R\"\n## First, evaluate the source, and from it\n## insert the revised version of methods for summary()\n  env <- insertSource(\"./P0/R/all.R\", package = \"P0\",\n     methods = \"summary\")\n## now test one of the methods, tracing  the version from the source\n  trace(\"summary\", signature = \"myMat\", browser, edit = env)\n## After testing, remove the browser() call but keep the source\n  trace(\"summary\", signature = \"myMat\", edit = env)\n## Now insert all the (other) revised functions and methods\n## without re-evaluating the source file.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "insertSource",
 "category": "methodsパッケージ",
 "syntax": "evalSource(source, package = \"\", lock = TRUE, cache = FALSE) insertSource(source, package = \"\", functions = , methods = , force = )",
 "description": "methods パッケージの関数で、公式見出しは「Use Function Definitions from a Source File without Reinstalling a Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## Suppose package P0 has a source file \"all.R\"\n## First, evaluate the source, and from it\n## insert the revised version of methods for summary()\n  env <- insertSource(\"./P0/R/all.R\", package = \"P0\",\n     methods = \"summary\")\n## now test one of the methods, tracing  the version from the source\n  trace(\"summary\", signature = \"myMat\", browser, edit = env)\n## After testing, remove the browser() call but keep the source\n  trace(\"summary\", signature = \"myMat\", edit = env)\n## Now insert all the (other) revised functions and methods\n## without re-evaluating the source file.",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sourceEnvironment-class",
 "category": "methodsパッケージ",
 "syntax": "sourceEnvironment-class",
 "description": "methods パッケージのドキュメント見出し「Use Function Definitions from a Source File without Reinstalling a Package」で扱われる S4 メソッド／クラス「sourceEnvironment-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "sourceEnvironment-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeClass",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "removeClass",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resetClass",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "resetClass",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isClass",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "isClass",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getClasses",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getClasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findClass",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "findClass",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sealClass",
 "category": "methodsパッケージ",
 "syntax": "isClass(Class, formal=TRUE, where) getClasses(where, inherits = missing(where)) findClass(Class, where, unique = \"\") ## The remaining functions are retained for compatibility ## but not generally recommended removeClass(Class, where) resetClass(Class, classDef, where) sealClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Find Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "sealClass",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findMethods",
 "category": "methodsパッケージ",
 "syntax": "findMethods(f, where, classes = character(), inherited = FALSE, package = \"\") findMethodSignatures(..., target = TRUE, methods = ) hasMethods(f, where, package) ## Deprecated in 2010 and defunct in 2015 for 'table = FALSE': getMethods(f, where, table = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Description of the Methods Defined for a Generic Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mm <-  findMethods(\"Ops\")\nfindMethodSignatures(methods = mm)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findMethodSignatures",
 "category": "methodsパッケージ",
 "syntax": "findMethods(f, where, classes = character(), inherited = FALSE, package = \"\") findMethodSignatures(..., target = TRUE, methods = ) hasMethods(f, where, package) ## Deprecated in 2010 and defunct in 2015 for 'table = FALSE': getMethods(f, where, table = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Description of the Methods Defined for a Generic Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mm <-  findMethods(\"Ops\")\nfindMethodSignatures(methods = mm)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hasMethods",
 "category": "methodsパッケージ",
 "syntax": "findMethods(f, where, classes = character(), inherited = FALSE, package = \"\") findMethodSignatures(..., target = TRUE, methods = ) hasMethods(f, where, package) ## Deprecated in 2010 and defunct in 2015 for 'table = FALSE': getMethods(f, where, table = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Description of the Methods Defined for a Generic Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mm <-  findMethods(\"Ops\")\nfindMethodSignatures(methods = mm)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getMethods",
 "category": "methodsパッケージ",
 "syntax": "findMethods(f, where, classes = character(), inherited = FALSE, package = \"\") findMethodSignatures(..., target = TRUE, methods = ) hasMethods(f, where, package) ## Deprecated in 2010 and defunct in 2015 for 'table = FALSE': getMethods(f, where, table = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Description of the Methods Defined for a Generic Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mm <-  findMethods(\"Ops\")\nfindMethodSignatures(methods = mm)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "listOfMethods-class",
 "category": "methodsパッケージ",
 "syntax": "listOfMethods-class",
 "description": "methods パッケージのドキュメント見出し「Description of the Methods Defined for a Generic Function」で扱われる S4 メソッド／クラス「listOfMethods-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "listOfMethods-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "fixPre1.8",
 "category": "methodsパッケージ",
 "syntax": "fixPre1.8(names, where)",
 "description": "methods パッケージの関数で、公式見出しは「Fix Objects Saved from R Versions Previous to 1.8」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "fixPre1.8",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "genericFunction-class",
 "category": "methodsパッケージ",
 "syntax": "genericFunction-class",
 "description": "methods パッケージのドキュメント見出し「Generic Function Objects」で扱われる S4 メソッド／クラス「genericFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "genericFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupGenericFunction-class",
 "category": "methodsパッケージ",
 "syntax": "groupGenericFunction-class",
 "description": "methods パッケージのドキュメント見出し「Generic Function Objects」で扱われる S4 メソッド／クラス「groupGenericFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "groupGenericFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "GenericFunctions",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isGeneric",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isGroup",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeGeneric",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGenerics",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dumpMethod",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findFunction",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dumpMethods",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeMethods",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "signature",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setReplaceMethod",
 "category": "methodsパッケージ",
 "syntax": "isGeneric(f, where, fdef, getName = FALSE) isGroup(f, where, fdef) removeGeneric(f, where) dumpMethod(f, signature, file, where, def) findFunction(f, generic = TRUE, where = topenv(parent.frame())) dumpMethods(f, file, signature, methods, where) signature(...) removeMethods(f, where = topenv(parent.frame()), all = missing(where)) setReplaceMethod(f, ..., where = topenv(parent.frame())) getGenerics(where, searchForm = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Tools for Managing Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(stats) # for lm\n\n## get the function \"myFun\" -- throw an error if 0 or > 1 versions visible:\nfindFuncStrict <- function(fName) {\n  allF <- findFunction(fName)\n  if(length(allF) == 0)\n    stop(\"No versions of \",fName,\" visible\")\n  else if(length(allF) > 1)\n    stop(fName,\" is ambiguous: \", length(allF), \" versions\")\n  else\n    get(fName, allF[[1]])\n}\n\ntry(findFuncStrict(\"myFun\"))# Error: no version\nlm <- function(x) x+1\ntry(findFuncStrict(\"lm\"))#    Error: 2 versions\nfindFuncStrict(\"findFuncStrict\")# just 1 version\nrm(lm)\n\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getClass",
 "category": "methodsパッケージ",
 "syntax": "getClass (Class, .Force = FALSE, where) getClassDef(Class, where, package, inherits = TRUE)",
 "description": "methods パッケージの関数で、公式見出しは「Get Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getClass(\"numeric\") ## a built in class\n\ncld <- getClass(\"thisIsAnUndefinedClass\", .Force = TRUE)\ncld ## a NULL prototype\n## If you are really curious:\nutils::str(cld)\n## Whereas these generate errors:\ntry(getClass(\"thisIsAnUndefinedClass\"))\ntry(getClassDef(\"thisIsAnUndefinedClass\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getClassDef",
 "category": "methodsパッケージ",
 "syntax": "getClass (Class, .Force = FALSE, where) getClassDef(Class, where, package, inherits = TRUE)",
 "description": "methods パッケージの関数で、公式見出しは「Get Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getClass(\"numeric\") ## a built in class\n\ncld <- getClass(\"thisIsAnUndefinedClass\", .Force = TRUE)\ncld ## a NULL prototype\n## If you are really curious:\nutils::str(cld)\n## Whereas these generate errors:\ntry(getClass(\"thisIsAnUndefinedClass\"))\ntry(getClassDef(\"thisIsAnUndefinedClass\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getMethod",
 "category": "methodsパッケージ",
 "syntax": "selectMethod(f, signature, optional = FALSE, useInherited =, mlist = , fdef = , verbose = , doCache = ) findMethod(f, signature, where) getMethod(f, signature = character(), where, optional = FALSE, mlist, fdef) existsMethod(f, signature = character(), where) hasMethod(f, signature = character(), where)",
 "description": "methods パッケージの関数で、公式見出しは「Get or Test for the Definition of a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "testFun <-  function(x)x\nsetGeneric(\"testFun\")\nsetMethod(\"testFun\", \"numeric\", function(x)x+1)\n\nhasMethod(\"testFun\", \"numeric\") # TRUE\n\nhasMethod(\"testFun\", \"integer\") #TRUE, inherited\n\nexistsMethod(\"testFun\", \"integer\") #FALSE\n\nhasMethod(\"testFun\") # TRUE, default method\n\nhasMethod(\"testFun\", \"ANY\")\n\n\n## Verify the example\nstopifnot(isGeneric(\"testFun\"),\n          hasMethod(\"testFun\", \"numeric\"),\n          hasMethod(\"testFun\", \"integer\"),\n          !existsMethod(\"testFun\", \"integer\"),\n          hasMethod(\"testFun\"),\n          hasMethod(\"testFun\", \"ANY\") )\nremoveGeneric(\"testFun\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findMethod",
 "category": "methodsパッケージ",
 "syntax": "selectMethod(f, signature, optional = FALSE, useInherited =, mlist = , fdef = , verbose = , doCache = ) findMethod(f, signature, where) getMethod(f, signature = character(), where, optional = FALSE, mlist, fdef) existsMethod(f, signature = character(), where) hasMethod(f, signature = character(), where)",
 "description": "methods パッケージの関数で、公式見出しは「Get or Test for the Definition of a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "testFun <-  function(x)x\nsetGeneric(\"testFun\")\nsetMethod(\"testFun\", \"numeric\", function(x)x+1)\n\nhasMethod(\"testFun\", \"numeric\") # TRUE\n\nhasMethod(\"testFun\", \"integer\") #TRUE, inherited\n\nexistsMethod(\"testFun\", \"integer\") #FALSE\n\nhasMethod(\"testFun\") # TRUE, default method\n\nhasMethod(\"testFun\", \"ANY\")\n\n\n## Verify the example\nstopifnot(isGeneric(\"testFun\"),\n          hasMethod(\"testFun\", \"numeric\"),\n          hasMethod(\"testFun\", \"integer\"),\n          !existsMethod(\"testFun\", \"integer\"),\n          hasMethod(\"testFun\"),\n          hasMethod(\"testFun\", \"ANY\") )\nremoveGeneric(\"testFun\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "existsMethod",
 "category": "methodsパッケージ",
 "syntax": "selectMethod(f, signature, optional = FALSE, useInherited =, mlist = , fdef = , verbose = , doCache = ) findMethod(f, signature, where) getMethod(f, signature = character(), where, optional = FALSE, mlist, fdef) existsMethod(f, signature = character(), where) hasMethod(f, signature = character(), where)",
 "description": "methods パッケージの関数で、公式見出しは「Get or Test for the Definition of a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "testFun <-  function(x)x\nsetGeneric(\"testFun\")\nsetMethod(\"testFun\", \"numeric\", function(x)x+1)\n\nhasMethod(\"testFun\", \"numeric\") # TRUE\n\nhasMethod(\"testFun\", \"integer\") #TRUE, inherited\n\nexistsMethod(\"testFun\", \"integer\") #FALSE\n\nhasMethod(\"testFun\") # TRUE, default method\n\nhasMethod(\"testFun\", \"ANY\")\n\n\n## Verify the example\nstopifnot(isGeneric(\"testFun\"),\n          hasMethod(\"testFun\", \"numeric\"),\n          hasMethod(\"testFun\", \"integer\"),\n          !existsMethod(\"testFun\", \"integer\"),\n          hasMethod(\"testFun\"),\n          hasMethod(\"testFun\", \"ANY\") )\nremoveGeneric(\"testFun\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "selectMethod",
 "category": "methodsパッケージ",
 "syntax": "selectMethod(f, signature, optional = FALSE, useInherited =, mlist = , fdef = , verbose = , doCache = ) findMethod(f, signature, where) getMethod(f, signature = character(), where, optional = FALSE, mlist, fdef) existsMethod(f, signature = character(), where) hasMethod(f, signature = character(), where)",
 "description": "methods パッケージの関数で、公式見出しは「Get or Test for the Definition of a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "testFun <-  function(x)x\nsetGeneric(\"testFun\")\nsetMethod(\"testFun\", \"numeric\", function(x)x+1)\n\nhasMethod(\"testFun\", \"numeric\") # TRUE\n\nhasMethod(\"testFun\", \"integer\") #TRUE, inherited\n\nexistsMethod(\"testFun\", \"integer\") #FALSE\n\nhasMethod(\"testFun\") # TRUE, default method\n\nhasMethod(\"testFun\", \"ANY\")\n\n\n## Verify the example\nstopifnot(isGeneric(\"testFun\"),\n          hasMethod(\"testFun\", \"numeric\"),\n          hasMethod(\"testFun\", \"integer\"),\n          !existsMethod(\"testFun\", \"integer\"),\n          hasMethod(\"testFun\"),\n          hasMethod(\"testFun\", \"ANY\") )\nremoveGeneric(\"testFun\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hasMethod",
 "category": "methodsパッケージ",
 "syntax": "selectMethod(f, signature, optional = FALSE, useInherited =, mlist = , fdef = , verbose = , doCache = ) findMethod(f, signature, where) getMethod(f, signature = character(), where, optional = FALSE, mlist, fdef) existsMethod(f, signature = character(), where) hasMethod(f, signature = character(), where)",
 "description": "methods パッケージの関数で、公式見出しは「Get or Test for the Definition of a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "testFun <-  function(x)x\nsetGeneric(\"testFun\")\nsetMethod(\"testFun\", \"numeric\", function(x)x+1)\n\nhasMethod(\"testFun\", \"numeric\") # TRUE\n\nhasMethod(\"testFun\", \"integer\") #TRUE, inherited\n\nexistsMethod(\"testFun\", \"integer\") #FALSE\n\nhasMethod(\"testFun\") # TRUE, default method\n\nhasMethod(\"testFun\", \"ANY\")\n\n\n## Verify the example\nstopifnot(isGeneric(\"testFun\"),\n          hasMethod(\"testFun\", \"numeric\"),\n          hasMethod(\"testFun\", \"integer\"),\n          !existsMethod(\"testFun\", \"integer\"),\n          hasMethod(\"testFun\"),\n          hasMethod(\"testFun\", \"ANY\") )\nremoveGeneric(\"testFun\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getPackageName",
 "category": "methodsパッケージ",
 "syntax": "getPackageName(where, create = TRUE) setPackageName(pkg, env) packageSlot(object) packageSlot(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「The Name associated with a Given Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## all the following usually return \"base\"\ngetPackageName(length(search()))\ngetPackageName(baseenv())\ngetPackageName(asNamespace(\"base\"))\ngetPackageName(\"package:base\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setPackageName",
 "category": "methodsパッケージ",
 "syntax": "getPackageName(where, create = TRUE) setPackageName(pkg, env) packageSlot(object) packageSlot(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「The Name associated with a Given Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## all the following usually return \"base\"\ngetPackageName(length(search()))\ngetPackageName(baseenv())\ngetPackageName(asNamespace(\"base\"))\ngetPackageName(\"package:base\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packageSlot",
 "category": "methodsパッケージ",
 "syntax": "getPackageName(where, create = TRUE) setPackageName(pkg, env) packageSlot(object) packageSlot(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「The Name associated with a Given Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## all the following usually return \"base\"\ngetPackageName(length(search()))\ngetPackageName(baseenv())\ngetPackageName(asNamespace(\"base\"))\ngetPackageName(\"package:base\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packageSlot<-",
 "category": "methodsパッケージ",
 "syntax": "getPackageName(where, create = TRUE) setPackageName(pkg, env) packageSlot(object) packageSlot(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「The Name associated with a Given Package」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## all the following usually return \"base\"\ngetPackageName(length(search()))\ngetPackageName(baseenv())\ngetPackageName(asNamespace(\"base\"))\ngetPackageName(\"package:base\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hasArg",
 "category": "methodsパッケージ",
 "syntax": "hasArg(name)",
 "description": "methods パッケージの関数で、公式見出しは「Look for an Argument in the Call」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "ftest <- function(x1, ...) c(hasArg(x1), hasArg(\"y2\"))\n\nftest(1) ## c(TRUE, FALSE)\nftest(1, 2)  ## c(TRUE, FALSE)\nftest(y2 = 2)   ## c(FALSE, TRUE)\nftest(y = 2)    ## c(FALSE, FALSE) (no partial matching)\nftest(y2 = 2, x = 1)  ## c(TRUE, TRUE) partial match x1",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "implicitGeneric",
 "category": "methodsパッケージ",
 "syntax": "implicitGeneric(name, where, generic) setGenericImplicit(name, where, restore = TRUE) prohibitGeneric(name, where) registerImplicitGenerics(what, where)",
 "description": "methods パッケージの関数で、公式見出しは「Manage Implicit Versions of Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "### How we would make the function with() into a generic:\n\n## Since the second argument, 'expr' is used literally, we want\n## with() to only have \"data\" in the signature.\n\n\nsetGeneric(\"with\", signature = \"data\")\n## Now we could predefine methods for \"with\" if we wanted to.\n\n## When ready, we store the generic as implicit, and restore the\noriginal\n\nsetGenericImplicit(\"with\")\n\n\nimplicitGeneric(\"with\")\n\n# (This implicit generic is stored in the 'methods' package.)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGenericImplicit",
 "category": "methodsパッケージ",
 "syntax": "implicitGeneric(name, where, generic) setGenericImplicit(name, where, restore = TRUE) prohibitGeneric(name, where) registerImplicitGenerics(what, where)",
 "description": "methods パッケージの関数で、公式見出しは「Manage Implicit Versions of Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "### How we would make the function with() into a generic:\n\n## Since the second argument, 'expr' is used literally, we want\n## with() to only have \"data\" in the signature.\n\n\nsetGeneric(\"with\", signature = \"data\")\n## Now we could predefine methods for \"with\" if we wanted to.\n\n## When ready, we store the generic as implicit, and restore the\noriginal\n\nsetGenericImplicit(\"with\")\n\n\nimplicitGeneric(\"with\")\n\n# (This implicit generic is stored in the 'methods' package.)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prohibitGeneric",
 "category": "methodsパッケージ",
 "syntax": "implicitGeneric(name, where, generic) setGenericImplicit(name, where, restore = TRUE) prohibitGeneric(name, where) registerImplicitGenerics(what, where)",
 "description": "methods パッケージの関数で、公式見出しは「Manage Implicit Versions of Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "### How we would make the function with() into a generic:\n\n## Since the second argument, 'expr' is used literally, we want\n## with() to only have \"data\" in the signature.\n\n\nsetGeneric(\"with\", signature = \"data\")\n## Now we could predefine methods for \"with\" if we wanted to.\n\n## When ready, we store the generic as implicit, and restore the\noriginal\n\nsetGenericImplicit(\"with\")\n\n\nimplicitGeneric(\"with\")\n\n# (This implicit generic is stored in the 'methods' package.)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "registerImplicitGenerics",
 "category": "methodsパッケージ",
 "syntax": "implicitGeneric(name, where, generic) setGenericImplicit(name, where, restore = TRUE) prohibitGeneric(name, where) registerImplicitGenerics(what, where)",
 "description": "methods パッケージの関数で、公式見出しは「Manage Implicit Versions of Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "### How we would make the function with() into a generic:\n\n## Since the second argument, 'expr' is used literally, we want\n## with() to only have \"data\" in the signature.\n\n\nsetGeneric(\"with\", signature = \"data\")\n## Now we could predefine methods for \"with\" if we wanted to.\n\n## When ready, we store the generic as implicit, and restore the\noriginal\n\nsetGenericImplicit(\"with\")\n\n\nimplicitGeneric(\"with\")\n\n# (This implicit generic is stored in the 'methods' package.)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "implicit generic",
 "category": "methodsパッケージ",
 "syntax": "implicitGeneric(name, where, generic) setGenericImplicit(name, where, restore = TRUE) prohibitGeneric(name, where) registerImplicitGenerics(what, where)",
 "description": "methods パッケージの関数で、公式見出しは「Manage Implicit Versions of Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "### How we would make the function with() into a generic:\n\n## Since the second argument, 'expr' is used literally, we want\n## with() to only have \"data\" in the signature.\n\n\nsetGeneric(\"with\", signature = \"data\")\n## Now we could predefine methods for \"with\" if we wanted to.\n\n## When ready, we store the generic as implicit, and restore the\noriginal\n\nsetGenericImplicit(\"with\")\n\n\nimplicitGeneric(\"with\")\n\n# (This implicit generic is stored in the 'methods' package.)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "inheritedSlotNames",
 "category": "methodsパッケージ",
 "syntax": "inheritedSlotNames(Class, where = topenv(parent.frame()))",
 "description": "methods パッケージの関数で、公式見出しは「Names of Slots Inherited From a Super Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".srch <- search()\nlibrary(stats4)\ninheritedSlotNames(\"mle\")\n\nif(require(\"Matrix\", quietly = TRUE)) withAutoprint({\n  inheritedSlotNames(\"Matrix\")       # NULL\n  ## whereas\n  inheritedSlotNames(\"sparseMatrix\") # --> Dim & Dimnames\n  ##  i.e. inherited from \"Matrix\" class\n  cl <- getClass(\"dgCMatrix\")        # six slots, etc\n  inheritedSlotNames(cl) # *all* six slots are inherited\n})\n\n## detach package we've attached above:\nfor(n in rev(which(is.na(match(search(), .srch)))))\n   try( detach(pos = n) )",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize-methods",
 "category": "methodsパッケージ",
 "syntax": "initialize-methods",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "initialize-methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,ANY-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,ANY-method",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,ANY-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,traceable-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,traceable-method",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize,traceable-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,traceable-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,signature-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,signature-method",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize,signature-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,signature-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,environment-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,environment-method",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize,environment-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,environment-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,.environment-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,.environment-method",
 "description": "methods パッケージのドキュメント見出し「Methods to Initialize New Objects from a Class」で扱われる S4 メソッド／クラス「initialize,.environment-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,.environment-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Introduction",
 "category": "methodsパッケージ",
 "syntax": "Introduction",
 "description": "methods パッケージの関数で、公式見出しは「Basic use of S4 Methods and Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Introduction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is",
 "category": "methodsパッケージ",
 "syntax": "is(object, class2) extends(class1, class2, maybe = TRUE, fullInfo = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Is an Object from a Class?」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## this example can be run if package XRPython from CRAN is installed.\nsupers <- extends(\"PythonInterface\")\n## find all the superclasses from package XR\nfromXR <- sapply(supers,\n    function(what) getClassDef(what)@package == \"XR\")\n## print them\nsupers[fromXR]\n\n## find all the superclasses at distance 2\nsuperRelations <- extends(\"PythonInterface\", fullInfo = TRUE)\ndist2 <- sapply(superRelations,\n    function(what) is(what, \"SClassExtension\") && what@distance == 2)\n## print them\nnames(superRelations)[dist2]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extends",
 "category": "methodsパッケージ",
 "syntax": "is(object, class2) extends(class1, class2, maybe = TRUE, fullInfo = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Is an Object from a Class?」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## this example can be run if package XRPython from CRAN is installed.\nsupers <- extends(\"PythonInterface\")\n## find all the superclasses from package XR\nfromXR <- sapply(supers,\n    function(what) getClassDef(what)@package == \"XR\")\n## print them\nsupers[fromXR]\n\n## find all the superclasses at distance 2\nsuperRelations <- extends(\"PythonInterface\", fullInfo = TRUE)\ndist2 <- sapply(superRelations,\n    function(what) is(what, \"SClassExtension\") && what@distance == 2)\n## print them\nnames(superRelations)[dist2]",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isSealedMethod",
 "category": "methodsパッケージ",
 "syntax": "isSealedMethod(f, signature, fdef, where) isSealedClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Check for a Sealed Method or Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## these are both TRUE\nisSealedMethod(\"+\", c(\"numeric\", \"character\"))\nisSealedClass(\"matrix\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\n## but this is FALSE\nisSealedClass(\"track\")\n## and so is this\nisSealedClass(\"A Name for an undefined Class\")\n## and so are these, because only one of the two arguments is basic\nisSealedMethod(\"+\", c(\"track\", \"numeric\"))\nisSealedMethod(\"+\", c(\"numeric\", \"track\"))\n\n\nremoveClass(\"track\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isSealedClass",
 "category": "methodsパッケージ",
 "syntax": "isSealedMethod(f, signature, fdef, where) isSealedClass(Class, where)",
 "description": "methods パッケージの関数で、公式見出しは「Check for a Sealed Method or Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## these are both TRUE\nisSealedMethod(\"+\", c(\"numeric\", \"character\"))\nisSealedClass(\"matrix\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\n## but this is FALSE\nisSealedClass(\"track\")\n## and so is this\nisSealedClass(\"A Name for an undefined Class\")\n## and so are these, because only one of the two arguments is basic\nisSealedMethod(\"+\", c(\"track\", \"numeric\"))\nisSealedMethod(\"+\", c(\"numeric\", \"track\"))\n\n\nremoveClass(\"track\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "language-class",
 "category": "methodsパッケージ",
 "syntax": "language-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「language-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "language-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "(-class",
 "category": "methodsパッケージ",
 "syntax": "(-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「(-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"(-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "<--class",
 "category": "methodsパッケージ",
 "syntax": "<--class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「<--class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"<--class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "call-class",
 "category": "methodsパッケージ",
 "syntax": "call-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「call-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "call-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "for-class",
 "category": "methodsパッケージ",
 "syntax": "for-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「for-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"for-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "if-class",
 "category": "methodsパッケージ",
 "syntax": "if-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「if-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"if-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "repeat-class",
 "category": "methodsパッケージ",
 "syntax": "repeat-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「repeat-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "repeat-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "while-class",
 "category": "methodsパッケージ",
 "syntax": "while-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「while-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"while-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "name-class",
 "category": "methodsパッケージ",
 "syntax": "name-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「name-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "name-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "{-class",
 "category": "methodsパッケージ",
 "syntax": "{-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Unevaluated Language Objects」で扱われる S4 メソッド／クラス「{-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"{-class\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "languageEl",
 "category": "methodsパッケージ",
 "syntax": "languageEl(object, which) languageEl(object, which) <- value isGrammarSymbol(symbol)",
 "description": "methods パッケージの関数で、公式見出しは「Elements of Language Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "languageEl",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "languageEl<-",
 "category": "methodsパッケージ",
 "syntax": "languageEl(object, which) languageEl(object, which) <- value isGrammarSymbol(symbol)",
 "description": "methods パッケージの関数で、公式見出しは「Elements of Language Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "help(\"languageEl<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isGrammarSymbol",
 "category": "methodsパッケージ",
 "syntax": "languageEl(object, which) languageEl(object, which) <- value isGrammarSymbol(symbol)",
 "description": "methods パッケージの関数で、公式見出しは「Elements of Language Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "isGrammarSymbol",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "LinearMethodsList-class",
 "category": "methodsパッケージ",
 "syntax": "LinearMethodsList-class",
 "description": "methods パッケージのドキュメント見出し「Class \"LinearMethodsList\"」で扱われる S4 メソッド／クラス「LinearMethodsList-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "LinearMethodsList-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "LocalReferenceClasses",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = c(\"localRefClass\",....), methods =, where =, ...)",
 "description": "methods パッケージの関数で、公式見出しは「Localized Objects based on Reference Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## class \"myIter\" has a BigData field for the real (big) data\n## and a \"twiddle\" field for some parameters that it twiddles\n## ( for some reason)\n\nmyIter <- setRefClass(\"myIter\", contains = \"localRefClass\",\n  fields = list(BigData = \"numeric\", twiddle = \"numeric\"))\n\ntw <- rnorm(3)\nx1 <- myIter(BigData = rnorm(1000), twiddle = tw) # OK, not REALLY big\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "localRefClass-class",
 "category": "methodsパッケージ",
 "syntax": "localRefClass-class",
 "description": "methods パッケージのドキュメント見出し「Localized Objects based on Reference Classes」で扱われる S4 メソッド／クラス「localRefClass-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "localRefClass-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$<-,localRefClass-method",
 "category": "methodsパッケージ",
 "syntax": "$<-,localRefClass-method",
 "description": "methods パッケージのドキュメント見出し「Localized Objects based on Reference Classes」で扱われる S4 メソッド／クラス「$<-,localRefClass-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"$<-,localRefClass-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "method.skeleton",
 "category": "methodsパッケージ",
 "syntax": "method.skeleton(generic, signature, file, external = FALSE, where)",
 "description": "methods パッケージの関数で、公式見出しは「Create a Skeleton File for a New Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "oWD <- setwd(tempdir())\nsetClass(\"track\", slots = c(x =\"numeric\", y=\"numeric\"))\nmethod.skeleton(\"show\", \"track\")            ## writes show_track.R\nmethod.skeleton(\"Ops\", c(\"track\", \"track\")) ## writes \"Ops_track_track.R\"\n\n## write multiple method skeletons to one file\ncon <- file(\"./Math_track.R\", \"w\")\nmethod.skeleton(\"Math\", \"track\", con)\nmethod.skeleton(\"exp\", \"track\", con)\nmethod.skeleton(\"log\", \"track\", con)\nclose(con)\nsetwd(oWD)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodDefinition-class",
 "category": "methodsパッケージ",
 "syntax": "MethodDefinition-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Method Definitions」で扱われる S4 メソッド／クラス「MethodDefinition-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodDefinition-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SealedMethodDefinition-class",
 "category": "methodsパッケージ",
 "syntax": "SealedMethodDefinition-class",
 "description": "methods パッケージのドキュメント見出し「Classes to Represent Method Definitions」で扱われる S4 メソッド／クラス「SealedMethodDefinition-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "SealedMethodDefinition-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Methods_Details",
 "category": "methodsパッケージ",
 "syntax": "Methods_Details",
 "description": "methods パッケージの関数で、公式見出しは「General Information on Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Methods_Details",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Methods_for_Nongenerics",
 "category": "methodsパッケージ",
 "syntax": "Methods_for_Nongenerics",
 "description": "methods パッケージの関数で、公式見出しは「Methods for Non-Generic Functions in Other Packages」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## A class that extends a registered S3 class inherits that class' S3\n## methods.\n\nsetClass(\"myFrame\", contains = \"data.frame\",\n         slots = c(timestamps = \"POSIXt\"))\ndf1 <- data.frame(x = 1:10, y = rnorm(10), z = sample(letters,10))\nmydf1 <- new(\"myFrame\", df1, timestamps = Sys.time())\n\n## \"myFrame\" objects inherit \"data.frame\" S3 methods; e.g., for `[`\n\n## IGNORE_RDIFF_BEGIN\nmydf1[1:2, ] # a data frame object (with extra attributes)\n## IGNORE_RDIFF_END\n\n\n## a method explicitly for \"myFrame\" class\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Methods_for_S3",
 "category": "methodsパッケージ",
 "syntax": "Methods_for_S3",
 "description": "methods パッケージの関数で、公式見出しは「Methods For S3 and S4 Dispatch」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Methods_for_S3",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "methods-defunct",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "methods-defunct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getAllMethods",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getAllMethods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mlistMetaName",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mlistMetaName",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeMethodsObject",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "removeMethodsObject",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getAccess",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getAccess",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getClassName",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getClassName",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getClassPackage",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getClassPackage",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getExtends",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getExtends",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getProperties",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getProperties",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getPrototype",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getPrototype",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getSubclasses",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getSubclasses",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getVirtual",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getVirtual",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "seemsS4Object",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "seemsS4Object",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "allGenerics",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "allGenerics",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "trySilent",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "trySilent",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "traceOn",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "traceOn",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "traceOff",
 "category": "methodsパッケージ",
 "syntax": "% Defunct in 2.8.0 ; removed for 4.0.0 getAccess(ClassDef) getClassName(ClassDef) getClassPackage(ClassDef) getExtends(ClassDef) getProperties(ClassDef) getPrototype(ClassDef) getSubclasses(ClassDef) getVirtual(ClassDef) getAllMethods(f, fdef, where) mlistMetaName (name, package) removeMethodsObject(f, where) seemsS4Object(object) % Defunct in 2.9.0; removed for 4.0.0 allGenerics() % Removed in 2.11.0 trySilent(expr) % Defunct in 3.0.0; removed for 4.0.0 traceOn(what, tracer=browseAll, exit=N...",
 "description": "methods パッケージの関数で、公式見出しは「Defunct Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "traceOff",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "methods-deprecated",
 "category": "methodsパッケージ",
 "syntax": "methods-deprecated",
 "description": "methods パッケージの関数で、公式見出しは「Deprecated Functions in Package methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "methods-deprecated",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "methods-package",
 "category": "methodsパッケージ",
 "syntax": "methods-package",
 "description": "methods パッケージのドキュメント見出し「Formal Methods and Classes」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "methods-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Methods",
 "category": "methodsパッケージ",
 "syntax": "Methods",
 "description": "methods パッケージの関数で、公式見出しは「S4 Class Documentation」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodsList-class",
 "category": "methodsパッケージ",
 "syntax": "MethodsList-class",
 "description": "methods パッケージのドキュメント見出し「Class MethodsList, Defunct Representation of Methods」で扱われる S4 メソッド／クラス「MethodsList-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodsList-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "body<-,MethodDefinition-method",
 "category": "methodsパッケージ",
 "syntax": "body<-,MethodDefinition-method",
 "description": "methods パッケージのドキュメント見出し「Class MethodsList, Defunct Representation of Methods」で扱われる S4 メソッド／クラス「body<-,MethodDefinition-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"body<-,MethodDefinition-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "listFromMlist",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "listFromMlist",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "linearizeMlist",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "linearizeMlist",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "finalDefaultMethod",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "finalDefaultMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadMethod",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "loadMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadMethod-methods",
 "category": "methodsパッケージ",
 "syntax": "loadMethod-methods",
 "description": "methods パッケージのドキュメント見出し「MethodsList Objects」で扱われる S4 メソッド／クラス「loadMethod-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "loadMethod-methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadMethod,ANY-method",
 "category": "methodsパッケージ",
 "syntax": "loadMethod,ANY-method",
 "description": "methods パッケージのドキュメント見出し「MethodsList Objects」で扱われる S4 メソッド／クラス「loadMethod,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"loadMethod,ANY-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadMethod,MethodDefinition-method",
 "category": "methodsパッケージ",
 "syntax": "loadMethod,MethodDefinition-method",
 "description": "methods パッケージのドキュメント見出し「MethodsList Objects」で扱われる S4 メソッド／クラス「loadMethod,MethodDefinition-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"loadMethod,MethodDefinition-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "loadMethod,MethodWithNext-method",
 "category": "methodsパッケージ",
 "syntax": "loadMethod,MethodWithNext-method",
 "description": "methods パッケージのドキュメント見出し「MethodsList Objects」で扱われる S4 メソッド／クラス「loadMethod,MethodWithNext-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"loadMethod,MethodWithNext-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodsList",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "MethodsList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeMethodsList",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "makeMethodsList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SignatureMethod",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "SignatureMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "insertMethod",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "insertMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "inheritedSubMethodLists",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "inheritedSubMethodLists",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showMlist",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "showMlist",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.MethodsList",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "print.MethodsList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "emptyMethodsList",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "emptyMethodsList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "insertMethodInEmptyList",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "insertMethodInEmptyList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mergeMethods",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "mergeMethods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodsListSelect",
 "category": "methodsパッケージ",
 "syntax": "listFromMlist(mlist, prefix = list(), sigs. = TRUE, methods. = TRUE) linearizeMlist(mlist, inherited = TRUE) finalDefaultMethod(method) loadMethod(method, fname, envir) ##--------- These are all deprecated, since R 3.2.0 ---------- MethodsList(.ArgName, ...) makeMethodsList(object, level=1) SignatureMethod(names, signature, definition) insertMethod(mlist, signature, args, def, cacheOnly) inheritedSubMethodLists(object, thisClass, mlist, ev) showMlist(mlist, includeDefs = TRUE, inherited = TRU...",
 "description": "methods パッケージの関数で、公式見出しは「MethodsList Objects」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "MethodsListSelect",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getMethodsForDispatch",
 "category": "methodsパッケージ",
 "syntax": "listFromMethods(generic, where, table) getMethodsForDispatch(fdef, inherited = FALSE) cacheMethod(f, sig, def, args, fdef, inherited = FALSE) resetGeneric(f, fdef, mlist, where, deflt)",
 "description": "methods パッケージの関数で、公式見出しは「Additional (Support) Functions for Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getMethodsForDispatch",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cacheMethod",
 "category": "methodsパッケージ",
 "syntax": "listFromMethods(generic, where, table) getMethodsForDispatch(fdef, inherited = FALSE) cacheMethod(f, sig, def, args, fdef, inherited = FALSE) resetGeneric(f, fdef, mlist, where, deflt)",
 "description": "methods パッケージの関数で、公式見出しは「Additional (Support) Functions for Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "cacheMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "resetGeneric",
 "category": "methodsパッケージ",
 "syntax": "listFromMethods(generic, where, table) getMethodsForDispatch(fdef, inherited = FALSE) cacheMethod(f, sig, def, args, fdef, inherited = FALSE) resetGeneric(f, fdef, mlist, where, deflt)",
 "description": "methods パッケージの関数で、公式見出しは「Additional (Support) Functions for Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "resetGeneric",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "listFromMethods",
 "category": "methodsパッケージ",
 "syntax": "listFromMethods(generic, where, table) getMethodsForDispatch(fdef, inherited = FALSE) cacheMethod(f, sig, def, args, fdef, inherited = FALSE) resetGeneric(f, fdef, mlist, where, deflt)",
 "description": "methods パッケージの関数で、公式見出しは「Additional (Support) Functions for Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "listFromMethods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "functionBody",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "functionBody",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "functionBody<-",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "help(\"functionBody<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "allNames",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "allNames",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getFunction",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getFunction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "existsFunction",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "existsFunction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "el",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "el",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "elNamed",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "elNamed",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "el<-",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "help(\"el<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "elNamed<-",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "help(\"elNamed<-\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formalArgs",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "formalArgs",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Quote",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "Quote",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showDefault",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "showDefault",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initMethodDispatch",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "initMethodDispatch",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "methodSignatureMatrix",
 "category": "methodsパッケージ",
 "syntax": "functionBody(fun = sys.function(sys.parent())) functionBody(fun, envir = environment(fun)) <- value allNames(x) existsFunction(f, generic = TRUE, where = topenv(parent.frame())) getFunction(name, generic = TRUE, mustFind = TRUE, where) el(object, where) elNamed(x, name, mustFind = FALSE) elNamed(x, name) <- value formalArgs(def) Quote(expr) showDefault(object, oldMethods = TRUE) initMethodDispatch(where = topenv(parent.frame())) methodSignatureMatrix(object, sigSlots = c(\"target\", \"defined\"))",
 "description": "methods パッケージの関数で、公式見出しは「Utility Functions for Methods and S-Plus Compatibility」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "methodSignatureMatrix",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodWithNext-class",
 "category": "methodsパッケージ",
 "syntax": "MethodWithNext-class",
 "description": "methods パッケージのドキュメント見出し「Class MethodWithNext」で扱われる S4 メソッド／クラス「MethodWithNext-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodWithNext-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "new",
 "category": "methodsパッケージ",
 "syntax": "new(Class, ...) initialize(.Object, ...)",
 "description": "methods パッケージの関数で、公式見出しは「Generate an Object from a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## using the definition of class \"track\" from \\link{setClass}\n\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\",\n          slots = c(smooth = \"numeric\"))\n\nydata <- stats::rnorm(10); ysmooth <- 1:10\n\n\n## a new object with two slots specified\nt1 <- new(\"track\", x = seq_along(ydata), y = ydata)\n\n# a new object including an object from a superclass, plus a slot\nt2 <- new(\"trackCurve\", t1, smooth = ysmooth)\n\n### define a method for initialize, to ensure that new objects have\n### equal-length x and y slots.  In this version, the slots must still be",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize",
 "category": "methodsパッケージ",
 "syntax": "new(Class, ...) initialize(.Object, ...)",
 "description": "methods パッケージの関数で、公式見出しは「Generate an Object from a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## using the definition of class \"track\" from \\link{setClass}\n\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\",\n          slots = c(smooth = \"numeric\"))\n\nydata <- stats::rnorm(10); ysmooth <- 1:10\n\n\n## a new object with two slots specified\nt1 <- new(\"track\", x = seq_along(ydata), y = ydata)\n\n# a new object including an object from a superclass, plus a slot\nt2 <- new(\"trackCurve\", t1, smooth = ysmooth)\n\n### define a method for initialize, to ensure that new objects have\n### equal-length x and y slots.  In this version, the slots must still be",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "callNextMethod",
 "category": "methodsパッケージ",
 "syntax": "callNextMethod(...)",
 "description": "methods パッケージの関数で、公式見出しは「Call an Inherited Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## callNextMethod() used for the Math, Math2 group generic functions\n\n## A class to automatically round numeric results to \"d\" digits\n\nrnum <- setClass(\"rnum\", slots = c(d = \"integer\"), contains = \"numeric\")\n\n## Math functions operate on the rounded numbers, return a plain\n## vector.  The next method will always be the default, usually a primitive.\nsetMethod(\"Math\", \"rnum\",\n          function(x)\n              callNextMethod(round(as.numeric(x), x@d)))\nsetMethod(\"Math2\", \"rnum\",\n          function(x, digits)\n              callNextMethod(round(as.numeric(x), x@d), digits))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonStructure-class",
 "category": "methodsパッケージ",
 "syntax": "nonStructure-class",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「nonStructure-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "nonStructure-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math,nonStructure-method",
 "category": "methodsパッケージ",
 "syntax": "Math,nonStructure-method",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「Math,nonStructure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Math,nonStructure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math2,nonStructure-method",
 "category": "methodsパッケージ",
 "syntax": "Math2,nonStructure-method",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「Math2,nonStructure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Math2,nonStructure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,vector,nonStructure-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,vector,nonStructure-method",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「Ops,vector,nonStructure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,vector,nonStructure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,nonStructure,vector-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,nonStructure,vector-method",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「Ops,nonStructure,vector-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,nonStructure,vector-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,nonStructure,nonStructure-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,nonStructure,nonStructure-method",
 "description": "methods パッケージのドキュメント見出し「A non-structure S4 Class for basic types」で扱われる S4 メソッド／クラス「Ops,nonStructure,nonStructure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,nonStructure,nonStructure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ObjectsWithPackage-class",
 "category": "methodsパッケージ",
 "syntax": "ObjectsWithPackage-class",
 "description": "methods パッケージのドキュメント見出し「A Vector of Object Names, with associated Package Names」で扱われる S4 メソッド／クラス「ObjectsWithPackage-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "ObjectsWithPackage-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "promptClass",
 "category": "methodsパッケージ",
 "syntax": "promptClass(clName, filename = NULL, type = \"class\", keywords = \"classes\", where = topenv(parent.frame()), generatorName = clName)",
 "description": "methods パッケージの関数で、公式見出しは「Generate a Shell for Documentation of a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## from setClass\n## A simple class with two slots\nsetClass(\"track\",\n         slots = c(x=\"numeric\", y=\"numeric\"))\n## A class extending the previous, adding one more slot\nsetClass(\"trackCurve\", contains = \"track\",\n         slots = c(smooth = \"numeric\"))\n## A class similar to \"trackCurve\", but with different structure\n## allowing matrices for the \"y\" and \"smooth\" slots\nsetClass(\"trackMultiCurve\",\n         slots = c(x=\"numeric\", y=\"matrix\", smooth=\"matrix\"),\n         prototype = list(x=numeric(), y=matrix(0,0,0), smooth= matrix(0,0,0)))\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "promptMethods",
 "category": "methodsパッケージ",
 "syntax": "promptMethods(f, filename = NULL, methods)",
 "description": "methods パッケージの関数で、公式見出しは「Generate a Shell for Documentation of Formal Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "promptMethods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "completeSubclasses",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "newClassRepresentation",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.classRepresentation",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setExtendsMetaData",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setSubclassMetaData",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "subclassesMetaName",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "extendsMetaName",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classPrototypeDef-class",
 "category": "methodsパッケージ",
 "syntax": "classPrototypeDef-class",
 "description": "methods パッケージのドキュメント見出し「Utilities for Managing Class Definitions」で扱われる S4 メソッド／クラス「classPrototypeDef-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "classPrototypeDef-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".classEnv",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classLabel",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "testVirtual",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makePrototypeFromClassDef",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "newEmptyObject",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "completeClassDefinition",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getAllSuperClasses",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "superClassDepth",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isVirtualClass",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assignClassDef",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "newBasic",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeExtends",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "reconcilePropertiesAndPrototype",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tryNew",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "empty.dump",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showClass",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showExtends",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "possibleExtends",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "completeExtends",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classMetaName",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "methodsPackageMetaName",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "metaNameUndo",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "requireMethods",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkAtAssignment",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "checkSlotAssignment",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defaultPrototype",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isClassDef",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "validSlotNames",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getDataPart",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setDataPart",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".BasicClasses",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".BasicVectorClasses",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".InitBasicClasses",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".InitMethodsListClass",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".setCoerceGeneric",
 "category": "methodsパッケージ",
 "syntax": "classLabel(Class) .classEnv(Class, default = .requirePackage(\"methods\"), mustFind = TRUE) testVirtual(properties, extends, prototype, where) makePrototypeFromClassDef(slots, ClassDef, extends, where) newEmptyObject() completeClassDefinition(Class, ClassDef, where, doExtends) getAllSuperClasses(ClassDef, simpleOnly = TRUE) superClassDepth(ClassDef, soFar, simpleOnly = TRUE) isVirtualClass(Class, where) newBasic(Class, ...) makeExtends(Class, coerce, test, replace, by, package, slots, classDef1...",
 "description": "methods パッケージの関数で、公式見出しは「Utilities for Managing Class Definitions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "typeof(defaultPrototype()) #-> \"S4\"\n\n## .classEnv()\nmeth.ns <- asNamespace(\"methods\")\nif(get4 <- !any(\"package:stats4\" == search()))\n   require(\"stats4\")\nstopifnot(TRUE\n , identical(.classEnv(\"data.frame\"), meth.ns)\n , identical(.classEnv(class(new(\"data.frame\"))), meth.ns)\n , identical(.classEnv(     \"mle\"       ), meth.ns) # <- *not* 'stats4'\n , identical(.classEnv(class(new(\"mle\"))), asNamespace(\"stats4\"))\n , identical(.classEnv(getClass (\"mle\") ), asNamespace(\"stats4\"))\n )\nif(get4) detach(\"package:stats4\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "conditionalExtension-class",
 "category": "methodsパッケージ",
 "syntax": "conditionalExtension-class",
 "description": "methods パッケージのドキュメント見出し「Utilities for Managing Class Definitions」で扱われる S4 メソッド／クラス「conditionalExtension-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "conditionalExtension-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ReferenceClasses",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setRefClass",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getRefClass",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initFieldArgs",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initRefFields",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "activeBindingFunction-class",
 "category": "methodsパッケージ",
 "syntax": "activeBindingFunction-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「activeBindingFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "activeBindingFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defaultBindingFunction-class",
 "category": "methodsパッケージ",
 "syntax": "defaultBindingFunction-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「defaultBindingFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "defaultBindingFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "uninitializedField-class",
 "category": "methodsパッケージ",
 "syntax": "uninitializedField-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「uninitializedField-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "uninitializedField-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refClassRepresentation-class",
 "category": "methodsパッケージ",
 "syntax": "refClassRepresentation-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refClassRepresentation-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refClassRepresentation-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refObjectGenerator-class",
 "category": "methodsパッケージ",
 "syntax": "refObjectGenerator-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refObjectGenerator-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refObjectGenerator-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refGeneratorSlot-class",
 "category": "methodsパッケージ",
 "syntax": "refGeneratorSlot-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refGeneratorSlot-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refGeneratorSlot-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refClass-class",
 "category": "methodsパッケージ",
 "syntax": "refClass-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refClass-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refClass-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refObject-class",
 "category": "methodsパッケージ",
 "syntax": "refObject-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refObject-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refObject-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refMethodDef-class",
 "category": "methodsパッケージ",
 "syntax": "refMethodDef-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refMethodDef-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refMethodDef-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "refMethodDefWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "refMethodDefWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「refMethodDefWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "refMethodDefWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SuperClassMethod-class",
 "category": "methodsパッケージ",
 "syntax": "SuperClassMethod-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「SuperClassMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "SuperClassMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,envRefClass-method",
 "category": "methodsパッケージ",
 "syntax": "show,envRefClass-method",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「show,envRefClass-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,envRefClass-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,refMethodDef-method",
 "category": "methodsパッケージ",
 "syntax": "show,refMethodDef-method",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「show,refMethodDef-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,refMethodDef-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,externalRefMethod-method",
 "category": "methodsパッケージ",
 "syntax": "show,externalRefMethod-method",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「show,externalRefMethod-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,externalRefMethod-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,refClassRepresentation-method",
 "category": "methodsパッケージ",
 "syntax": "show,refClassRepresentation-method",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「show,refClassRepresentation-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,refClassRepresentation-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "externalRefMethod",
 "category": "methodsパッケージ",
 "syntax": "setRefClass(Class, fields = , contains = , methods =, where =, inheritPackage =, ...) getRefClass(Class, where =)",
 "description": "methods パッケージの関数で、公式見出しは「Objects With Fields Treated by Reference (OOP-style)」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a simple editor for matrix objects.  Method  $edit() changes some\n## range of values; method $undo() undoes the last edit.\nmEdit <- setRefClass(\"mEdit\",\n      fields = list( data = \"matrix\",\n        edits = \"list\"))\n\n## The basic edit, undo methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "externalRefMethod-class",
 "category": "methodsパッケージ",
 "syntax": "externalRefMethod-class",
 "description": "methods パッケージのドキュメント見出し「Objects With Fields Treated by Reference (OOP-style)」で扱われる S4 メソッド／クラス「externalRefMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "externalRefMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "removeMethod",
 "category": "methodsパッケージ",
 "syntax": "removeMethod(f, signature, where)",
 "description": "methods パッケージの関数で、公式見出しは「Remove a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "removeMethod",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "representation",
 "category": "methodsパッケージ",
 "syntax": "representation(...) prototype(...)",
 "description": "methods パッケージの関数で、公式見出しは「Construct a Representation or a Prototype for a Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## representation for a new class with a directly define slot \"smooth\"\n## which should be a \"numeric\" object, and extending class \"track\"\nrepresentation(\"track\", smooth =\"numeric\")\n\nprev <- getClassDef(\"class3\")\nsetClass(\"class1\", representation(a=\"numeric\", b = \"character\"))\nsetClass(\"class2\", representation(a2 = \"numeric\", b = \"numeric\"))\ntry(setClass(\"class3\", representation(\"class1\", \"class2\")))\n{if(is.null(prev))\n  stopifnot(!isClass(\"class3\"))\nelse\n  stopifnot(identical(getClassDef(\"class3\"), prev))}\n\n\n###  >>> This *is* old syntax -- use 'contains=*, slots=*' instead <<<",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "prototype",
 "category": "methodsパッケージ",
 "syntax": "representation(...) prototype(...)",
 "description": "methods パッケージの関数で、公式見出しは「Construct a Representation or a Prototype for a Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## representation for a new class with a directly define slot \"smooth\"\n## which should be a \"numeric\" object, and extending class \"track\"\nrepresentation(\"track\", smooth =\"numeric\")\n\nprev <- getClassDef(\"class3\")\nsetClass(\"class1\", representation(a=\"numeric\", b = \"character\"))\nsetClass(\"class2\", representation(a2 = \"numeric\", b = \"numeric\"))\ntry(setClass(\"class3\", representation(\"class1\", \"class2\")))\n{if(is.null(prev))\n  stopifnot(!isClass(\"class3\"))\nelse\n  stopifnot(identical(getClassDef(\"class3\"), prev))}\n\n\n###  >>> This *is* old syntax -- use 'contains=*, slots=*' instead <<<",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "asMethodDefinition",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "standardGeneric-class",
 "category": "methodsパッケージ",
 "syntax": "standardGeneric-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「standardGeneric-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "standardGeneric-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "standardGenericWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "standardGenericWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「standardGenericWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "standardGenericWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonstandardGeneric-class",
 "category": "methodsパッケージ",
 "syntax": "nonstandardGeneric-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「nonstandardGeneric-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "nonstandardGeneric-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonstandardGenericFunction-class",
 "category": "methodsパッケージ",
 "syntax": "nonstandardGenericFunction-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「nonstandardGenericFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "nonstandardGenericFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonstandardGroupGenericFunction-class",
 "category": "methodsパッケージ",
 "syntax": "nonstandardGroupGenericFunction-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「nonstandardGroupGenericFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "nonstandardGroupGenericFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "OptionalFunction-class",
 "category": "methodsパッケージ",
 "syntax": "OptionalFunction-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「OptionalFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "OptionalFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "PossibleMethod-class",
 "category": "methodsパッケージ",
 "syntax": "PossibleMethod-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「PossibleMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "PossibleMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "optionalMethod-class",
 "category": "methodsパッケージ",
 "syntax": "optionalMethod-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「optionalMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "optionalMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "derivedDefaultMethod-class",
 "category": "methodsパッケージ",
 "syntax": "derivedDefaultMethod-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「derivedDefaultMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "derivedDefaultMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "internalDispatchMethod-class",
 "category": "methodsパッケージ",
 "syntax": "internalDispatchMethod-class",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「internalDispatchMethod-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "internalDispatchMethod-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "substituteFunctionArgs",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeGeneric",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeStandardGeneric",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "generic.skeleton",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "defaultDumpName",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "doPrimitiveMethod",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "conformMethod",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGeneric",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroup",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getGroupMembers",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getMethodsMetaData",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "assignMethodsMetaData",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matchSignature",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "findUnique",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodAddCoerce",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".saveImage",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cacheMetaData",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "cacheGenericsMetaData",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setPrimitiveMethods",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "missingArg",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "balanceMethodsList",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "sigToEnv",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rematchDefinition",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isRematched",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "unRematchDefinition",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "addNextMethod,MethodDefinition-method",
 "category": "methodsパッケージ",
 "syntax": "addNextMethod,MethodDefinition-method",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「addNextMethod,MethodDefinition-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"addNextMethod,MethodDefinition-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "addNextMethod,MethodWithNext-method",
 "category": "methodsパッケージ",
 "syntax": "addNextMethod,MethodWithNext-method",
 "description": "methods パッケージのドキュメント見出し「Method Utilities」で扱われる S4 メソッド／クラス「addNextMethod,MethodWithNext-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"addNextMethod,MethodWithNext-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "addNextMethod",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".valueClassTest",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "insertClassMethods",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".ShortPrimitiveSkeletons",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".EmptyPrimitiveSkeletons",
 "category": "methodsパッケージ",
 "syntax": "getGeneric(f, mustFind=FALSE, where, package) getGroup(fdef, recursive, where) getGroupMembers(group, recursive = FALSE, character = TRUE) getMethodsMetaData(f, where) assignMethodsMetaData (f, value, fdef, where) makeGeneric(f, fdef, fdefault =, group=list(), valueClass=character(), package =, signature = NULL, genericFunction = NULL, simpleInheritanceOnly = NULL) makeStandardGeneric(f, fdef) generic.skeleton(name, fdef, fdefault) defaultDumpName(generic, signature) doPrimitiveMethod(name, d...",
 "description": "methods パッケージの関数で、公式見出しは「Method Utilities」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "getGroup(\"exp\")\ngetGroup(\"==\", recursive = TRUE)\n\ngetGroupMembers(\"Arith\")\ngetGroupMembers(\"Math\")\ngetGroupMembers(\"Ops\") # -> its sub groups",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3Part",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3Part<-",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3Class",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3Class<-",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isXS3Class",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "slotsFromS3",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3",
 "category": "methodsパッケージ",
 "syntax": "S3Part(object, strictS3 = FALSE, S3Class) S3Class(object) isXS3Class(classDef) slotsFromS3(object) ## the replacement versions of the functions are not recommended ## Create a new object from the class or use the replacement version of as(). S3Part(object, strictS3 = FALSE, needClass = ) <- value S3Class(object) <- value",
 "description": "methods パッケージの関数で、公式見出しは「S4 Classes that Contain S3 Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## an \"mlm\" object, regressing two variables on two others\n\nsepal <- as.matrix(datasets::iris[,c(\"Sepal.Width\", \"Sepal.Length\")])\nfit <- lm(sepal ~ Petal.Length + Petal.Width + Species, data = datasets::iris)\nclass(fit) # S3 class: \"mlm\", \"lm\"\n\n## a class that contains \"mlm\"\nmyReg <- setClass(\"myReg\", slots = c(title = \"character\"), contains = \"mlm\")\n\nfit2 <- myReg(fit, title = \"Sepal Regression for iris data\")\n\nfit2 # shows the inherited \"mlm\" object and the title\n\nidentical(S3Part(fit2), as(fit2, \"mlm\"))\n\nclass(as(fit2, \"mlm\")) # the S4 class, \"mlm\"\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,S3-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,S3-method",
 "description": "methods パッケージのドキュメント見出し「S4 Classes that Contain S3 Classes」で扱われる S4 メソッド／クラス「coerce,ANY,S3-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,S3-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,oldClass,S3-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,oldClass,S3-method",
 "description": "methods パッケージのドキュメント見出し「S4 Classes that Contain S3 Classes」で扱われる S4 メソッド／クラス「coerce,oldClass,S3-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,oldClass,S3-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,S4-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,S4-method",
 "description": "methods パッケージのドキュメント見出し「S4 Classes that Contain S3 Classes」で扱われる S4 メソッド／クラス「coerce,ANY,S4-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,S4-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S3-class",
 "category": "methodsパッケージ",
 "syntax": "S3-class",
 "description": "methods パッケージのドキュメント見出し「S4 Classes that Contain S3 Classes」で扱われる S4 メソッド／クラス「S3-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "S3-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "S4groupGeneric",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "GroupGenericFunctions",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Summary",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Arith",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Logic",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Compare",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Complex",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math2",
 "category": "methodsパッケージ",
 "syntax": "## S4 group generics: Arith(e1, e2) Compare(e1, e2) Ops(e1, e2) Logic(e1, e2) Math(x) Math2(x, digits) Summary(x, ..., na.rm = FALSE) Complex(z)",
 "description": "methods パッケージの関数で、公式見出しは「S4 Group Generic Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"testComplex\", slots = c(zz = \"complex\"))\n## method for whole group \"Complex\"\nsetMethod(\"Complex\", \"testComplex\",\n          function(z) c(\"groupMethod\", callGeneric(z@zz)))\n## exception for Arg() :\nsetMethod(\"Arg\", \"testComplex\",\n          function(z) c(\"ArgMethod\", Arg(z@zz)))\nz1 <- 1+2i\nz2 <- new(\"testComplex\", zz = z1)\nstopifnot(identical(Mod(z2), c(\"groupMethod\", Mod(z1))))\nstopifnot(identical(Arg(z2), c(\"ArgMethod\", Arg(z1))))\n\nremoveMethods(\"Complex\")\nremoveMethods(\"Arg\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "SClassExtension-class",
 "category": "methodsパッケージ",
 "syntax": "SClassExtension-class",
 "description": "methods パッケージのドキュメント見出し「Class to Represent Inheritance (Extension) Relations」で扱われる S4 メソッド／クラス「SClassExtension-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "SClassExtension-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "selectSuperClasses",
 "category": "methodsパッケージ",
 "syntax": "selectSuperClasses(Class, dropVirtual = FALSE, namesOnly = TRUE, directOnly = TRUE, simpleOnly = directOnly, where = topenv(parent.frame())) .selectSuperClasses(ext, dropVirtual = FALSE, namesOnly = TRUE, directOnly = TRUE, simpleOnly = directOnly)",
 "description": "methods パッケージの関数で、公式見出しは「Super Classes (of Specific Kinds) of a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"Root\")\nsetClass(\"Base\", contains = \"Root\", slots = c(length = \"integer\"))\nsetClass(\"A\", contains = \"Base\", slots = c(x = \"numeric\"))\nsetClass(\"B\", contains = \"Base\", slots = c(y = \"character\"))\nsetClass(\"C\", contains = c(\"A\", \"B\"))\n\nextends(\"C\")   #-->  \"C\"  \"A\" \"B\"  \"Base\" \"Root\"\nselectSuperClasses(\"C\") # \"A\" \"B\"\nselectSuperClasses(\"C\", directOnly=FALSE) # \"A\" \"B\"  \"Base\"  \"Root\"\nselectSuperClasses(\"C\", dropVirtual=TRUE, directOnly=FALSE)# ditto w/o \"Root\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".selectSuperClasses",
 "category": "methodsパッケージ",
 "syntax": "selectSuperClasses(Class, dropVirtual = FALSE, namesOnly = TRUE, directOnly = TRUE, simpleOnly = directOnly, where = topenv(parent.frame())) .selectSuperClasses(ext, dropVirtual = FALSE, namesOnly = TRUE, directOnly = TRUE, simpleOnly = directOnly)",
 "description": "methods パッケージの関数で、公式見出しは「Super Classes (of Specific Kinds) of a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"Root\")\nsetClass(\"Base\", contains = \"Root\", slots = c(length = \"integer\"))\nsetClass(\"A\", contains = \"Base\", slots = c(x = \"numeric\"))\nsetClass(\"B\", contains = \"Base\", slots = c(y = \"character\"))\nsetClass(\"C\", contains = c(\"A\", \"B\"))\n\nextends(\"C\")   #-->  \"C\"  \"A\" \"B\"  \"Base\" \"Root\"\nselectSuperClasses(\"C\") # \"A\" \"B\"\nselectSuperClasses(\"C\", directOnly=FALSE) # \"A\" \"B\"  \"Base\"  \"Root\"\nselectSuperClasses(\"C\", dropVirtual=TRUE, directOnly=FALSE)# ditto w/o \"Root\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce",
 "category": "methodsパッケージ",
 "syntax": "setAs(from, to, def, replace, where = topenv(parent.frame()))",
 "description": "methods パッケージの関数で、公式見出しは「Methods for Coercing an Object to a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## using the definition of class \"track\" from \\link{setClass}\n\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\", slots = c(smooth = \"numeric\"))\n\n\nsetAs(\"track\", \"numeric\", function(from) from@y)\n\nt1 <- new(\"track\", x=1:20, y=(1:20)^2)\n\nas(t1, \"numeric\")\n\n## The next example shows:\n##  1. A virtual class to define setAs for several classes at once.\n##  2. as() using inherited information\n\nsetClass(\"ca\", slots = c(a = \"character\", id = \"numeric\"))\n\nsetClass(\"cb\", slots = c(b = \"character\", id = \"numeric\"))\n\nsetClass(\"id\")\nsetIs(\"ca\", \"id\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce<-",
 "category": "methodsパッケージ",
 "syntax": "setAs(from, to, def, replace, where = topenv(parent.frame()))",
 "description": "methods パッケージの関数で、公式見出しは「Methods for Coercing an Object to a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## using the definition of class \"track\" from \\link{setClass}\n\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\", slots = c(smooth = \"numeric\"))\n\n\nsetAs(\"track\", \"numeric\", function(from) from@y)\n\nt1 <- new(\"track\", x=1:20, y=(1:20)^2)\n\nas(t1, \"numeric\")\n\n## The next example shows:\n##  1. A virtual class to define setAs for several classes at once.\n##  2. as() using inherited information\n\nsetClass(\"ca\", slots = c(a = \"character\", id = \"numeric\"))\n\nsetClass(\"cb\", slots = c(b = \"character\", id = \"numeric\"))\n\nsetClass(\"id\")\nsetIs(\"ca\", \"id\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setAs",
 "category": "methodsパッケージ",
 "syntax": "setAs(from, to, def, replace, where = topenv(parent.frame()))",
 "description": "methods パッケージの関数で、公式見出しは「Methods for Coercing an Object to a Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## using the definition of class \"track\" from \\link{setClass}\n\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\", slots = c(smooth = \"numeric\"))\n\n\nsetAs(\"track\", \"numeric\", function(from) from@y)\n\nt1 <- new(\"track\", x=1:20, y=(1:20)^2)\n\nas(t1, \"numeric\")\n\n## The next example shows:\n##  1. A virtual class to define setAs for several classes at once.\n##  2. as() using inherited information\n\nsetClass(\"ca\", slots = c(a = \"character\", id = \"numeric\"))\n\nsetClass(\"cb\", slots = c(b = \"character\", id = \"numeric\"))\n\nsetClass(\"id\")\nsetIs(\"ca\", \"id\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce-methods",
 "category": "methodsパッケージ",
 "syntax": "coerce-methods",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce-methods」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "coerce-methods",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,array-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,array-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,array-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,array-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,call-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,call-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,call-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,call-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,character-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,character-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,character-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,character-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,complex-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,complex-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,complex-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,complex-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,environment-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,environment-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,environment-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,environment-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,expression-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,expression-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,expression-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,expression-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,function-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,function-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,function-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,function-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,integer-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,integer-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,integer-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,integer-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,list-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,list-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,list-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,list-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,logical-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,logical-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,logical-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,logical-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,matrix-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,matrix-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,matrix-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,matrix-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,name-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,name-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,name-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,name-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,numeric-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,numeric-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,numeric-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,numeric-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,single-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,single-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,single-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,single-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,ts-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,ts-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,ts-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,ts-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,vector-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,vector-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,vector-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,vector-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "coerce,ANY,NULL-method",
 "category": "methodsパッケージ",
 "syntax": "coerce,ANY,NULL-method",
 "description": "methods パッケージのドキュメント見出し「Methods for Coercing an Object to a Class」で扱われる S4 メソッド／クラス「coerce,ANY,NULL-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"coerce,ANY,NULL-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setClass",
 "category": "methodsパッケージ",
 "syntax": "setClass(Class, representation, prototype, contains=character(), validity, access, where, version, sealed, package, S3methods = FALSE, slots)",
 "description": "methods パッケージの関数で、公式見出しは「Create a Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": " if(isClass(\"trackMultiCurve\")) removeClass(\"trackMultiCurve\")\n if(isClass(\"trackCurve\"))      removeClass(\"trackCurve\")\n if(isClass(\"track\"))           removeClass(\"track\")\n\n## A simple class with two slots\ntrack <- setClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\n## an object from the class\nt1 <- track(x = 1:10, y = 1:10 + rnorm(10))\n\n## A class extending the previous, adding one more slot\ntrackCurve <- setClass(\"trackCurve\",\n\t\tslots = c(smooth = \"numeric\"),\n\t\tcontains = \"track\")\n\n## an object containing a superclass object\nt1s <- trackCurve(t1, smooth = 1:10)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "classGeneratorFunction-class",
 "category": "methodsパッケージ",
 "syntax": "classGeneratorFunction-class",
 "description": "methods パッケージのドキュメント見出し「Create a Class Definition」で扱われる S4 メソッド／クラス「classGeneratorFunction-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "classGeneratorFunction-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setClassUnion",
 "category": "methodsパッケージ",
 "syntax": "setClassUnion(name, members, where) isClassUnion(Class)",
 "description": "methods パッケージの関数で、公式見出しは「Classes Defined as the Union of Other Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a class for either numeric or logical data\nsetClassUnion(\"maybeNumber\", c(\"numeric\", \"logical\"))\n\n## use the union as the data part of another class\nsetClass(\"withId\", contains = \"maybeNumber\", slots = c(id = \"character\"))\n\nw1 <- new(\"withId\", 1:10, id = \"test 1\")\nw2 <- new(\"withId\", sqrt(w1)%%1 < .01, id = \"Perfect squares\")\n\n## add class \"complex\" to the union \"maybeNumber\"\nsetIs(\"complex\", \"maybeNumber\")\n\nw3 <- new(\"withId\", complex(real = 1:10, imaginary = sqrt(1:10)))\n\n## a class union containing the existing class  union \"OptionalFunction\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "isClassUnion",
 "category": "methodsパッケージ",
 "syntax": "setClassUnion(name, members, where) isClassUnion(Class)",
 "description": "methods パッケージの関数で、公式見出しは「Classes Defined as the Union of Other Classes」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## a class for either numeric or logical data\nsetClassUnion(\"maybeNumber\", c(\"numeric\", \"logical\"))\n\n## use the union as the data part of another class\nsetClass(\"withId\", contains = \"maybeNumber\", slots = c(id = \"character\"))\n\nw1 <- new(\"withId\", 1:10, id = \"test 1\")\nw2 <- new(\"withId\", sqrt(w1)%%1 < .01, id = \"Perfect squares\")\n\n## add class \"complex\" to the union \"maybeNumber\"\nsetIs(\"complex\", \"maybeNumber\")\n\nw3 <- new(\"withId\", complex(real = 1:10, imaginary = sqrt(1:10)))\n\n## a class union containing the existing class  union \"OptionalFunction\"",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ClassUnionRepresentation-class",
 "category": "methodsパッケージ",
 "syntax": "ClassUnionRepresentation-class",
 "description": "methods パッケージのドキュメント見出し「Classes Defined as the Union of Other Classes」で扱われる S4 メソッド／クラス「ClassUnionRepresentation-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "ClassUnionRepresentation-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGeneric",
 "category": "methodsパッケージ",
 "syntax": "setGeneric(name, def= , group=list(), valueClass=character(), where= , package= , signature= , useAsDefault= , genericFunction= , simpleInheritanceOnly = )",
 "description": "methods パッケージの関数で、公式見出しは「Create a Generic Version of a Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## Specify that this package will define methods for plot()\nsetGeneric(\"plot\")\n\n## create a new generic function, with a default method\nsetGeneric(\"props\", function(object) attributes(object))\n\n###   A non-standard generic function.  It insists that the methods\n###   return a non-empty character vector (a stronger requirement than\n###    valueClass = \"character\" in the call to setGeneric)\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setGroupGeneric",
 "category": "methodsパッケージ",
 "syntax": "setGroupGeneric(name, def= , group=list(), valueClass=character(), knownMembers=list(), package= , where= )",
 "description": "methods パッケージの関数で、公式見出しは「Create a Group Generic Version of a Function」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## the definition of the \"Logic\" group generic in the methods package\nsetGroupGeneric(\"Logic\", function(e1, e2) NULL,\n    knownMembers = c(\"&\", \"|\"))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setIs",
 "category": "methodsパッケージ",
 "syntax": "setIs(class1, class2, test=NULL, coerce=NULL, replace=NULL, by = character(), where = topenv(parent.frame()), classDef =, extensionObject = NULL, doComplete = TRUE)",
 "description": "methods パッケージの関数で、公式見出しは「Specify a Superclass Explicitly」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## A simple class with two slots\nsetClass(\"track\",\n         slots = c(x=\"numeric\", y=\"numeric\"))\n## A class extending the previous, adding one more slot\n\n## Two examples of setIs() with coerce= and replace= arguments\n## The first one works fairly well, because neither class has many\n## inherited methods do be disturbed by the new inheritance\n\n## The second example does NOT work well, because the new superclass,\n## \"factor\", causes methods to be inherited that should not be.\n\n## First example:\n## a class definition (see \\link{setClass} for class \"track\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setLoadAction",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setLoadActions",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getLoadActions",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hasLoadAction",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "evalOnLoad",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "evalqOnLoad",
 "category": "methodsパッケージ",
 "syntax": "setLoadAction(action, aname=, where=) setLoadActions(..., .where=) getLoadActions(where=) hasLoadAction(aname, where=) evalOnLoad(expr, where=, aname=) evalqOnLoad(expr, where=, aname=)",
 "description": "methods パッケージの関数で、公式見出しは「Set Actions For Package Loading」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## in the code for some package\n\n## ... somewhere else\nsetLoadActions(function(ns)\n   cat(\"Loaded package\", sQuote(getNamespaceName(ns)),\n       \"at\", format(Sys.time()), \"\\n\"),\n  setCount = function(ns) assign(\"myCount\", 1, envir = ns),\n  function(ns) assign(\"myPointer\", getMyExternalPointer(), envir = ns))",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setMethod",
 "category": "methodsパッケージ",
 "syntax": "setMethod(f, signature=character(), definition, where = topenv(parent.frame()), valueClass = NULL, sealed = FALSE)",
 "description": "methods パッケージの関数で、公式見出しは「Create and Save a Method」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## examples for a simple class with two numeric slots.\n## (Run example(setMethod) to see the class and function definitions)\n\n  setClass(\"track\", slots = c(x=\"numeric\", y = \"numeric\"))\n\n  cumdist <- function(x, y) c(0., cumsum(sqrt(diff(x)^2 + diff(y)^2)))\n  setClass(\"trackMultiCurve\", slots = c(x=\"numeric\", y=\"matrix\", smooth=\"matrix\"),\n          prototype = list(x=numeric(), y=matrix(0,0,0), smooth= matrix(0,0,0)))\n\nrequire(graphics)\n\n\n## methods for plotting track objects \n##\n## First, with only one object as argument, plot the two slots",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setOldClass",
 "category": "methodsパッケージ",
 "syntax": "setOldClass(Classes, prototype, where, test = FALSE, S4Class)",
 "description": "methods パッケージの関数で、公式見出しは「Register Old-Style (S3) Classes and Inheritance」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## All the predefined S3 classes with S4 versions\nsort(unlist(.OldClassesList))\n\n\nrequire(stats)\n\n## \"lm\" and \"mlm\" are predefined; if they were not this would do it:\n\nsetOldClass(c(\"mlm\", \"lm\"))\n\n## Define a new generic function to compute the residual degrees of freedom\nsetGeneric(\"dfResidual\",\n  function(model) stop(gettextf(\n    \"This function only works for fitted model objects, not class %s\",\n                                class(model))))\n\nsetMethod(\"dfResidual\", \"lm\", function(model)model$df.residual)\n\n## dfResidual will work on mlm objects as well as lm objects",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".setOldIs",
 "category": "methodsパッケージ",
 "syntax": "setOldClass(Classes, prototype, where, test = FALSE, S4Class)",
 "description": "methods パッケージの関数で、公式見出しは「Register Old-Style (S3) Classes and Inheritance」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## All the predefined S3 classes with S4 versions\nsort(unlist(.OldClassesList))\n\n\nrequire(stats)\n\n## \"lm\" and \"mlm\" are predefined; if they were not this would do it:\n\nsetOldClass(c(\"mlm\", \"lm\"))\n\n## Define a new generic function to compute the residual degrees of freedom\nsetGeneric(\"dfResidual\",\n  function(model) stop(gettextf(\n    \"This function only works for fitted model objects, not class %s\",\n                                class(model))))\n\nsetMethod(\"dfResidual\", \"lm\", function(model)model$df.residual)\n\n## dfResidual will work on mlm objects as well as lm objects",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "POSIXct-class",
 "category": "methodsパッケージ",
 "syntax": "POSIXct-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「POSIXct-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "POSIXct-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "POSIXlt-class",
 "category": "methodsパッケージ",
 "syntax": "POSIXlt-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「POSIXlt-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "POSIXlt-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "POSIXt-class",
 "category": "methodsパッケージ",
 "syntax": "POSIXt-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「POSIXt-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "POSIXt-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "aov-class",
 "category": "methodsパッケージ",
 "syntax": "aov-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「aov-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "aov-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "maov-class",
 "category": "methodsパッケージ",
 "syntax": "maov-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「maov-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "maov-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova-class",
 "category": "methodsパッケージ",
 "syntax": "anova-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「anova-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "anova-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.glm-class",
 "category": "methodsパッケージ",
 "syntax": "anova.glm-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「anova.glm-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "anova.glm-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "anova.glm.null-class",
 "category": "methodsパッケージ",
 "syntax": "anova.glm.null-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「anova.glm.null-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "anova.glm.null-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Date-class",
 "category": "methodsパッケージ",
 "syntax": "Date-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「Date-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "Date-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "data.frame-class",
 "category": "methodsパッケージ",
 "syntax": "data.frame-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「data.frame-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "data.frame-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "data.frameRowLabels-class",
 "category": "methodsパッケージ",
 "syntax": "data.frameRowLabels-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「data.frameRowLabels-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "data.frameRowLabels-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "density-class",
 "category": "methodsパッケージ",
 "syntax": "density-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「density-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "density-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "dump.frames-class",
 "category": "methodsパッケージ",
 "syntax": "dump.frames-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「dump.frames-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "dump.frames-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "factor-class",
 "category": "methodsパッケージ",
 "syntax": "factor-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「factor-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "factor-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "formula-class",
 "category": "methodsパッケージ",
 "syntax": "formula-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「formula-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "formula-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glm-class",
 "category": "methodsパッケージ",
 "syntax": "glm-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「glm-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "glm-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "glm.null-class",
 "category": "methodsパッケージ",
 "syntax": "glm.null-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「glm.null-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "glm.null-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "hsearch-class",
 "category": "methodsパッケージ",
 "syntax": "hsearch-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「hsearch-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "hsearch-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "integrate-class",
 "category": "methodsパッケージ",
 "syntax": "integrate-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「integrate-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "integrate-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "libraryIQR-class",
 "category": "methodsパッケージ",
 "syntax": "libraryIQR-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「libraryIQR-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "libraryIQR-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "lm-class",
 "category": "methodsパッケージ",
 "syntax": "lm-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「lm-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "lm-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "logLik-class",
 "category": "methodsパッケージ",
 "syntax": "logLik-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「logLik-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "logLik-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mlm-class",
 "category": "methodsパッケージ",
 "syntax": "mlm-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「mlm-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "mlm-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mtable-class",
 "category": "methodsパッケージ",
 "syntax": "mtable-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「mtable-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "mtable-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "mts-class",
 "category": "methodsパッケージ",
 "syntax": "mts-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「mts-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "mts-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ordered-class",
 "category": "methodsパッケージ",
 "syntax": "ordered-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「ordered-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "ordered-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packageIQR-class",
 "category": "methodsパッケージ",
 "syntax": "packageIQR-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「packageIQR-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "packageIQR-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "packageInfo-class",
 "category": "methodsパッケージ",
 "syntax": "packageInfo-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「packageInfo-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "packageInfo-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "recordedplot-class",
 "category": "methodsパッケージ",
 "syntax": "recordedplot-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「recordedplot-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "recordedplot-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "rle-class",
 "category": "methodsパッケージ",
 "syntax": "rle-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「rle-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "rle-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "socket-class",
 "category": "methodsパッケージ",
 "syntax": "socket-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「socket-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "socket-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summaryDefault-class",
 "category": "methodsパッケージ",
 "syntax": "summaryDefault-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「summaryDefault-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "summaryDefault-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "summary.table-class",
 "category": "methodsパッケージ",
 "syntax": "summary.table-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「summary.table-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "summary.table-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "oldClass-class",
 "category": "methodsパッケージ",
 "syntax": "oldClass-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「oldClass-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "oldClass-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".OldClassesList",
 "category": "methodsパッケージ",
 "syntax": "setOldClass(Classes, prototype, where, test = FALSE, S4Class)",
 "description": "methods パッケージの関数で、公式見出しは「Register Old-Style (S3) Classes and Inheritance」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## All the predefined S3 classes with S4 versions\nsort(unlist(.OldClassesList))\n\n\nrequire(stats)\n\n## \"lm\" and \"mlm\" are predefined; if they were not this would do it:\n\nsetOldClass(c(\"mlm\", \"lm\"))\n\n## Define a new generic function to compute the residual degrees of freedom\nsetGeneric(\"dfResidual\",\n  function(model) stop(gettextf(\n    \"This function only works for fitted model objects, not class %s\",\n                                class(model))))\n\nsetMethod(\"dfResidual\", \"lm\", function(model)model$df.residual)\n\n## dfResidual will work on mlm objects as well as lm objects",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "table-class",
 "category": "methodsパッケージ",
 "syntax": "table-class",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「table-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "table-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,data.frame-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,data.frame-method",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「initialize,data.frame-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,data.frame-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,factor-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,factor-method",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「initialize,factor-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,factor-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,ordered-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,ordered-method",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「initialize,ordered-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,ordered-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,table-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,table-method",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「initialize,table-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,table-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,summary.table-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,summary.table-method",
 "description": "methods パッケージのドキュメント見出し「Register Old-Style (S3) Classes and Inheritance」で扱われる S4 メソッド／クラス「initialize,summary.table-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,summary.table-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "makeClassRepresentation",
 "category": "methodsパッケージ",
 "syntax": "makeClassRepresentation(name, slots=list(), superClasses=character(), prototype=NULL, package, validity, access, version, sealed, virtual=NA, where)",
 "description": "methods パッケージの関数で、公式見出しは「Create a Class Definition」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "makeClassRepresentation",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show",
 "category": "methodsパッケージ",
 "syntax": "show(object)",
 "description": "methods パッケージの関数で、公式見出しは「Show an Object」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## following the example shown in the setMethod documentation ...\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nsetClass(\"trackCurve\", contains = \"track\", slots = c(smooth = \"numeric\"))\n\nt1 <- new(\"track\", x=1:20, y=(1:20)^2)\n\ntc1 <- new(\"trackCurve\", t1)\n\nsetMethod(\"show\", \"track\",\n  function(object)print(rbind(x = object@x, y=object@y))\n)\n## The method will now be used for automatic printing of t1\n\nt1\n",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,ANY-method",
 "category": "methodsパッケージ",
 "syntax": "show,ANY-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,ANY-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,ANY-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,traceable-method",
 "category": "methodsパッケージ",
 "syntax": "show,traceable-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,traceable-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,traceable-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,ObjectsWithPackage-method",
 "category": "methodsパッケージ",
 "syntax": "show,ObjectsWithPackage-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,ObjectsWithPackage-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,ObjectsWithPackage-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,MethodDefinition-method",
 "category": "methodsパッケージ",
 "syntax": "show,MethodDefinition-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,MethodDefinition-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,MethodDefinition-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,MethodWithNext-method",
 "category": "methodsパッケージ",
 "syntax": "show,MethodWithNext-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,MethodWithNext-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,MethodWithNext-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,genericFunction-method",
 "category": "methodsパッケージ",
 "syntax": "show,genericFunction-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,genericFunction-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,genericFunction-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,classRepresentation-method",
 "category": "methodsパッケージ",
 "syntax": "show,classRepresentation-method",
 "description": "methods パッケージのドキュメント見出し「Show an Object」で扱われる S4 メソッド／クラス「show,classRepresentation-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,classRepresentation-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "showMethods",
 "category": "methodsパッケージ",
 "syntax": "showMethods(f = character(), where = topenv(parent.frame()), classes = NULL, includeDefs = FALSE, inherited = !includeDefs, showEmpty, printTo = stdout(), fdef) .S4methods(generic.function, class)",
 "description": "methods パッケージの関数で、公式見出しは「Show all the methods for the specified function(s) or class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(graphics)\n\n setClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\n ## First, with only one object as argument:\n setMethod(\"plot\", signature(x=\"track\", y=\"missing\"),\n           function(x,  y, ...) plot(slot(x, \"x\"), slot(x, \"y\"), ...))\n ## Second, plot the data from the track on the y-axis against anything\n ## as the x data.\n setMethod(\"plot\", signature(y = \"track\"),\n           function(x, y, ...) plot(x, slot(y, \"y\"), ...))\n setMethod(\"plot\", \"track\",\n           function(x, y, ...) plot(slot(x, \"y\"), y,  ...))\n\n## Assuming the methods for plot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".S4methods",
 "category": "methodsパッケージ",
 "syntax": "showMethods(f = character(), where = topenv(parent.frame()), classes = NULL, includeDefs = FALSE, inherited = !includeDefs, showEmpty, printTo = stdout(), fdef) .S4methods(generic.function, class)",
 "description": "methods パッケージの関数で、公式見出しは「Show all the methods for the specified function(s) or class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "require(graphics)\n\n setClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\n ## First, with only one object as argument:\n setMethod(\"plot\", signature(x=\"track\", y=\"missing\"),\n           function(x,  y, ...) plot(slot(x, \"x\"), slot(x, \"y\"), ...))\n ## Second, plot the data from the track on the y-axis against anything\n ## as the x data.\n setMethod(\"plot\", signature(y = \"track\"),\n           function(x, y, ...) plot(x, slot(y, \"y\"), ...))\n setMethod(\"plot\", \"track\",\n           function(x, y, ...) plot(slot(x, \"y\"), y,  ...))\n\n## Assuming the methods for plot",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "signature-class",
 "category": "methodsパッケージ",
 "syntax": "signature-class",
 "description": "methods パッケージのドキュメント見出し「Class \"signature\" For Method Definitions」で扱われる S4 メソッド／クラス「signature-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "signature-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,signature-method",
 "category": "methodsパッケージ",
 "syntax": "show,signature-method",
 "description": "methods パッケージのドキュメント見出し「Class \"signature\" For Method Definitions」で扱われる S4 メソッド／クラス「show,signature-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,signature-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "slot",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".hasSlot",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "slot<-",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "slotNames",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".slotNames",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getSlots",
 "category": "methodsパッケージ",
 "syntax": "object@name% @ really is in base. object@name <- value% @<- really is in base. slot(object, name) slot(object, name, check = TRUE) <- value .hasSlot(object, name)% not saying more; prefer is(), extends(), etc! slotNames(x) getSlots(x)",
 "description": "methods パッケージの関数で、公式見出しは「The Slots in an Object from a Formal Class」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "if(isClass(\"track\")) removeClass(\"track\")\n\nsetClass(\"track\", slots = c(x=\"numeric\", y=\"numeric\"))\nmyTrack <- new(\"track\", x = -4:4, y = exp(-4:4))\nslot(myTrack, \"x\")\nslot(myTrack, \"y\") <- log(slot(myTrack, \"y\"))\nutils::str(myTrack)\n\ngetSlots(\"track\") # or\ngetSlots(getClass(\"track\"))\nslotNames(class(myTrack)) # is the same as\nslotNames(myTrack)\n\nremoveClass(\"track\")##  should not be needed... see ./setClass.Rd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "envRefClass-class",
 "category": "methodsパッケージ",
 "syntax": "envRefClass-class",
 "description": "methods パッケージのドキュメント見出し「Class \"envRefClass\"」で扱われる S4 メソッド／クラス「envRefClass-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "envRefClass-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$,envRefClass-method",
 "category": "methodsパッケージ",
 "syntax": "$,envRefClass-method",
 "description": "methods パッケージのドキュメント見出し「Class \"envRefClass\"」で扱われる S4 メソッド／クラス「$,envRefClass-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"$,envRefClass-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$<-,envRefClass-method",
 "category": "methodsパッケージ",
 "syntax": "$<-,envRefClass-method",
 "description": "methods パッケージのドキュメント見出し「Class \"envRefClass\"」で扱われる S4 メソッド／クラス「$<-,envRefClass-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"$<-,envRefClass-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,envRefClass-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,envRefClass-method",
 "description": "methods パッケージのドキュメント見出し「Class \"envRefClass\"」で扱われる S4 メソッド／クラス「initialize,envRefClass-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,envRefClass-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "structure-class",
 "category": "methodsパッケージ",
 "syntax": "structure-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「structure-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "structure-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "matrix-class",
 "category": "methodsパッケージ",
 "syntax": "matrix-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「matrix-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "matrix-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "array-class",
 "category": "methodsパッケージ",
 "syntax": "array-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「array-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "array-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ts-class",
 "category": "methodsパッケージ",
 "syntax": "ts-class",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「ts-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "ts-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Math,structure-method",
 "category": "methodsパッケージ",
 "syntax": "Math,structure-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Math,structure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Math,structure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,structure,vector-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,structure,vector-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,structure,vector-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,structure,vector-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,structure,structure-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,structure,structure-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,structure,structure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,structure,structure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,structure,array-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,structure,array-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,structure,array-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,structure,array-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,vector,structure-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,vector,structure-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,vector,structure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,vector,structure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,array,structure-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,array,structure-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,array,structure-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,array,structure-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "Ops,array,array-method",
 "category": "methodsパッケージ",
 "syntax": "Ops,array,array-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「Ops,array,array-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"Ops,array,array-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,array-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,array-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「initialize,array-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,array-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,matrix-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,matrix-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「initialize,matrix-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,matrix-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,ts-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,ts-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「initialize,ts-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,ts-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "initialize,mts-method",
 "category": "methodsパッケージ",
 "syntax": "initialize,mts-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「initialize,mts-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"initialize,mts-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,ts-method",
 "category": "methodsパッケージ",
 "syntax": "show,ts-method",
 "description": "methods パッケージのドキュメント見出し「Classes Corresponding to Basic Structures」で扱われる S4 メソッド／クラス「show,ts-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,ts-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "substituteDirect",
 "category": "methodsパッケージ",
 "syntax": "substituteDirect(object, frame, cleanFunction=TRUE)",
 "description": "methods パッケージの関数で、公式見出しは「SubstituteDirect」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "substituteDirect",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "testInheritedMethods",
 "category": "methodsパッケージ",
 "syntax": "testInheritedMethods(f, signatures, test = TRUE, virtual = FALSE, groupMethods = TRUE, where = .GlobalEnv)",
 "description": "methods パッケージの関数で、公式見出しは「Test for and Report about  Selection of Inherited Methods」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "## if no other attached packages have methods for `+` or its group\n## generic functions, this returns a 16 by 2 matrix of selection\n## patterns (in R 2.9.0)\ntestInheritedMethods(\"+\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodSelectionReport-class",
 "category": "methodsパッケージ",
 "syntax": "MethodSelectionReport-class",
 "description": "methods パッケージのドキュメント見出し「Test for and Report about  Selection of Inherited Methods」で扱われる S4 メソッド／クラス「MethodSelectionReport-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodSelectionReport-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Other-class",
 "category": "methodsパッケージ",
 "syntax": ".Other-class",
 "description": "methods パッケージのドキュメント見出し「Test for and Report about  Selection of Inherited Methods」で扱われる S4 メソッド／クラス「.Other-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": ".Other-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "traceable-class",
 "category": "methodsパッケージ",
 "syntax": "traceable-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「traceable-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "traceable-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "functionWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "functionWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「functionWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "functionWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodDefinitionWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "MethodDefinitionWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「MethodDefinitionWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodDefinitionWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "MethodWithNextWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "MethodWithNextWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「MethodWithNextWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "MethodWithNextWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "genericFunctionWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "genericFunctionWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「genericFunctionWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "genericFunctionWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "groupGenericFunctionWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "groupGenericFunctionWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「groupGenericFunctionWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "groupGenericFunctionWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "derivedDefaultMethodWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "derivedDefaultMethodWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「derivedDefaultMethodWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "derivedDefaultMethodWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "nonstandardGenericWithTrace-class",
 "category": "methodsパッケージ",
 "syntax": "nonstandardGenericWithTrace-class",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「nonstandardGenericWithTrace-class」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "nonstandardGenericWithTrace-class",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,MethodDefinitionWithTrace-method",
 "category": "methodsパッケージ",
 "syntax": "show,MethodDefinitionWithTrace-method",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「show,MethodDefinitionWithTrace-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,MethodDefinitionWithTrace-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,MethodWithNextWithTrace-method",
 "category": "methodsパッケージ",
 "syntax": "show,MethodWithNextWithTrace-method",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「show,MethodWithNextWithTrace-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,MethodWithNextWithTrace-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,genericFunctionWithTrace-method",
 "category": "methodsパッケージ",
 "syntax": "show,genericFunctionWithTrace-method",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「show,genericFunctionWithTrace-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,genericFunctionWithTrace-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "show,sourceEnvironment-method",
 "category": "methodsパッケージ",
 "syntax": "show,sourceEnvironment-method",
 "description": "methods パッケージのドキュメント見出し「Classes Used Internally to Control Tracing」で扱われる S4 メソッド／クラス「show,sourceEnvironment-method」です。【未対応の理由】S4クラスのオブジェクトを前提とするドキュメント見出しであり、値モデルで表せないため",
 "example": "help(\"show,sourceEnvironment-method\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".untracedFunction",
 "category": "methodsパッケージ",
 "syntax": "### Objects from the following classes are generated ### by calling trace() on an object from the corresponding ### class without the \"WithTrace\" in the name. \"functionWithTrace\" \"MethodDefinitionWithTrace\" \"MethodWithNextWithTrace\" \"genericFunctionWithTrace\" \"groupGenericFunctionWithTrace\" ### the following is a virtual class extended by each of the ### classes above \"traceable\"",
 "description": "methods パッケージの関数で、公式見出しは「Classes Used Internally to Control Tracing」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".untracedFunction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".makeTracedFunction",
 "category": "methodsパッケージ",
 "syntax": "### Objects from the following classes are generated ### by calling trace() on an object from the corresponding ### class without the \"WithTrace\" in the name. \"functionWithTrace\" \"MethodDefinitionWithTrace\" \"MethodWithNextWithTrace\" \"genericFunctionWithTrace\" \"groupGenericFunctionWithTrace\" ### the following is a virtual class extended by each of the ### classes above \"traceable\"",
 "description": "methods パッケージの関数で、公式見出しは「Classes Used Internally to Control Tracing」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".makeTracedFunction",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".doTracePrint",
 "category": "methodsパッケージ",
 "syntax": "### Objects from the following classes are generated ### by calling trace() on an object from the corresponding ### class without the \"WithTrace\" in the name. \"functionWithTrace\" \"MethodDefinitionWithTrace\" \"MethodWithNextWithTrace\" \"genericFunctionWithTrace\" \"groupGenericFunctionWithTrace\" ### the following is a virtual class extended by each of the ### classes above \"traceable\"",
 "description": "methods パッケージの関数で、公式見出しは「Classes Used Internally to Control Tracing」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".doTracePrint",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".InitTraceFunctions",
 "category": "methodsパッケージ",
 "syntax": "### Objects from the following classes are generated ### by calling trace() on an object from the corresponding ### class without the \"WithTrace\" in the name. \"functionWithTrace\" \"MethodDefinitionWithTrace\" \"MethodWithNextWithTrace\" \"genericFunctionWithTrace\" \"groupGenericFunctionWithTrace\" ### the following is a virtual class extended by each of the ### classes above \"traceable\"",
 "description": "methods パッケージの関数で、公式見出しは「Classes Used Internally to Control Tracing」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".InitTraceFunctions",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "validObject",
 "category": "methodsパッケージ",
 "syntax": "validObject(object, test = FALSE, complete = FALSE) setValidity(Class, method, where = topenv(parent.frame()) ) getValidity(ClassDef)",
 "description": "methods パッケージの関数で、公式見出しは「Test the Validity of an Object」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"track\",\n          slots = c(x=\"numeric\", y = \"numeric\"))\nt1 <- new(\"track\", x=1:10, y=sort(stats::rnorm(10)))\n## A valid \"track\" object has the same number of x, y values\nvalidTrackObject <- function(object) {\n    if(length(object@x) == length(object@y)) TRUE\n    else paste(\"Unequal x,y lengths: \", length(object@x), \", \",\n               length(object@y), sep=\"\")\n}\n## assign the function as the validity method for the class\nsetValidity(\"track\", validTrackObject)\n## t1 should be a valid \"track\" object\nvalidObject(t1)\n## Now we do something bad\nt2 <- t1\nt2@x <- 1:20",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getValidity",
 "category": "methodsパッケージ",
 "syntax": "validObject(object, test = FALSE, complete = FALSE) setValidity(Class, method, where = topenv(parent.frame()) ) getValidity(ClassDef)",
 "description": "methods パッケージの関数で、公式見出しは「Test the Validity of an Object」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"track\",\n          slots = c(x=\"numeric\", y = \"numeric\"))\nt1 <- new(\"track\", x=1:10, y=sort(stats::rnorm(10)))\n## A valid \"track\" object has the same number of x, y values\nvalidTrackObject <- function(object) {\n    if(length(object@x) == length(object@y)) TRUE\n    else paste(\"Unequal x,y lengths: \", length(object@x), \", \",\n               length(object@y), sep=\"\")\n}\n## assign the function as the validity method for the class\nsetValidity(\"track\", validTrackObject)\n## t1 should be a valid \"track\" object\nvalidObject(t1)\n## Now we do something bad\nt2 <- t1\nt2@x <- 1:20",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setValidity",
 "category": "methodsパッケージ",
 "syntax": "validObject(object, test = FALSE, complete = FALSE) setValidity(Class, method, where = topenv(parent.frame()) ) getValidity(ClassDef)",
 "description": "methods パッケージの関数で、公式見出しは「Test the Validity of an Object」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": "setClass(\"track\",\n          slots = c(x=\"numeric\", y = \"numeric\"))\nt1 <- new(\"track\", x=1:10, y=sort(stats::rnorm(10)))\n## A valid \"track\" object has the same number of x, y values\nvalidTrackObject <- function(object) {\n    if(length(object@x) == length(object@y)) TRUE\n    else paste(\"Unequal x,y lengths: \", length(object@x), \", \",\n               length(object@y), sep=\"\")\n}\n## assign the function as the validity method for the class\nsetValidity(\"track\", validTrackObject)\n## t1 should be a valid \"track\" object\nvalidObject(t1)\n## Now we do something bad\nt2 <- t1\nt2@x <- 1:20",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".BasicFunsList",
 "category": "methodsパッケージ",
 "syntax": ".BasicFunsList",
 "description": "methods パッケージの関数で、公式見出しは「List of Builtin and Special Functions」です。【未対応の理由】S4クラスの定義・メソッドディスパッチ機構を操作するため、値モデルで表せないため",
 "example": ".BasicFunsList",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "TclInterface",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tcl",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tcl.objv",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tcl.callback",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tcl.args",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tcl.args.objv",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[[.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "[[<-.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$<-.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "names.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "length.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "names<-.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "length<-.tclArray",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue<-",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue.default",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue<-.default",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue.tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue<-.tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclvalue.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.character.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.integer.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.double.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.logical.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.raw.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "as.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "print.tclObj",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclObj<-",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclObj.tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclObj<-.tclVar",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tk.ID",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tk.newwin",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".Tk.subwin",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "is.tkwin",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdestroy",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".TkRoot",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": ".TkUp",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "addTclPath",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclRequire",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclVersion",
 "category": "tcltkパッケージ",
 "syntax": ".Tcl(...) .Tcl.objv(objv) .Tcl.args(...) .Tcl.args.objv(...) .Tcl.callback(...) .Tk.ID(win) .Tk.newwin(ID) .Tk.subwin(parent) .TkRoot .TkUp tkdestroy(win) is.tkwin(x) tclvalue(x) tclvalue(x) <- value tclVar(init = \"\") as.charactertclVar(x, ...) tclvaluetclVar(x) tclvaluetclVar(x) <- value tclArray() [[tclArray(x, ...) [[tclArray(x, ...) <- value $tclArray(x, i) $tclArray(x, i) <- value namestclArray(x) lengthtclArray(x) tclObj(x) tclObj(x) <- value tclObjtclVar(x) tclObjtclVar(x) <- value as....",
 "description": "tcltk パッケージの関数で、公式見出しは「Low-level Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tclVersion()\n\n.Tcl(\"format \\\"%s\\n\\\" \\\"Hello, World!\\\"\")\nf <- function() cat(\"HI!\\n\")\n## IGNORE_RDIFF_BEGIN\n.Tcl.callback(f)\n.Tcl.args(text = \"Push!\", command = f) # NB: Different address\n## IGNORE_RDIFF_END\n\nxyzzy <- tclVar(7913)\ntclvalue(xyzzy)\ntclvalue(xyzzy) <- \"foo\"\nas.character(xyzzy)\ntcl(\"set\", as.character(xyzzy))\n\n\n## These cannot be run by example() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\ntop <- tktoplevel() # a Tk widget, see Tk-widgets\nls(envir = top$env, all.names = TRUE)\n\n\n## IGNORE_RDIFF_BEGIN",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclServiceMode",
 "category": "tcltkパッケージ",
 "syntax": "tclServiceMode(on = NULL)",
 "description": "tcltk パッケージの関数で、公式見出しは「Allow Tcl events to be serviced or not」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## see demo(tkcanvas) for an example\noldmode <- tclServiceMode(FALSE)\n# Do some work to create a nice picture.\n# Nothing will be displayed until...\ntclServiceMode(oldmode)\n## another idea is to use tkwm.withdraw() ... tkwm.deiconify()",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tcltk-defunct",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tcltk-defunct",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$.tclvar",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "help(\"$.tclvar\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "$<-.tclvar",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "help(\"$<-.tclvar\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcmd",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkcmd",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfile.tail",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkfile.tail",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfile.dir",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkfile.dir",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkopen",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkopen",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkclose",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkclose",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkputs",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkputs",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkread",
 "category": "tcltkパッケージ",
 "syntax": "tkcmd(...) tkfile.tail(...) tkfile.dir(...) tkopen(...) tkclose(...) tkputs(...) tkread(...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Defunct Functions in Package tcltk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkread",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tcltk-package",
 "category": "tcltkパッケージ",
 "syntax": "tcltk-package",
 "description": "tcltk パッケージのドキュメント見出し「Tcl/Tk Interface」（パッケージ概要）です。【未対応の理由】呼び出し可能な関数ではなく、パッケージの説明ドキュメントであるため",
 "example": "tcltk-package",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tcltk",
 "category": "tcltkパッケージ",
 "syntax": "tcltk",
 "description": "tcltk パッケージの関数で、公式見出しは「Tcl/Tk Interface」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tcltk",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tk_choose.dir",
 "category": "tcltkパッケージ",
 "syntax": "tk_choose.dir(default = \"\", caption = \"Select directory\")",
 "description": "tcltk パッケージの関数で、公式見出しは「Choose a Folder Interactively」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "if (interactive()) tk_choose.dir(getwd(), \"Choose a suitable folder\")",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tk_choose.files",
 "category": "tcltkパッケージ",
 "syntax": "tk_choose.files(default = \"\", caption = \"Select files\", multi = TRUE, filters = NULL, index = 1)",
 "description": "tcltk パッケージの関数で、公式見出しは「Choose a List of Files Interactively」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "Filters <- matrix(c(\"R code\", \".R\", \"R code\", \".s\",\n                    \"Text\", \".txt\", \"All files\", \"*\"),\n                  4, 2, byrow = TRUE)\nFilters\nif(interactive()) tk_choose.files(filter = Filters)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tk_messageBox",
 "category": "tcltkパッケージ",
 "syntax": "tk_messageBox(type = c(\"ok\", \"okcancel\", \"yesno\", \"yesnocancel\", \"retrycancel\", \"abortretryignore\"), message, caption = \"\", default = \"\", ...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk Message Box」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tk_messageBox",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tk_select.list",
 "category": "tcltkパッケージ",
 "syntax": "tk_select.list(choices, preselect = NULL, multiple = FALSE, title = NULL)",
 "description": "tcltk パッケージの関数で、公式見出しは「Select Items from a List」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tk_select.list",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "TkCommands",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tcl",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktitle",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktitle<-",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkbell",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkbind",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkbindtags",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfocus",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tklower",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkraise",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkclipboard.append",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkclipboard.clear",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkevent.add",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkevent.delete",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkevent.generate",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkevent.info",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.actual",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.configure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.create",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.delete",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.families",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.measure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.metrics",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfont.names",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrab",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrab.current",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrab.release",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrab.set",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrab.status",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.create",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.delete",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.height",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.inuse",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.names",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.type",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.types",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkimage.width",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkXselection.clear",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkXselection.get",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkXselection.handle",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkXselection.own",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwait.variable",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwait.visibility",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwait.window",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwinfo",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.aspect",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.client",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.colormapwindows",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.command",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.deiconify",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.focusmodel",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.frame",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.geometry",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.grid",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.group",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconbitmap",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconify",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconmask",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconname",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconposition",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.iconwindow",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.maxsize",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.minsize",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.overrideredirect",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.positionfrom",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.protocol",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.resizable",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.sizefrom",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.state",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.title",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.transient",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwm.withdraw",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.bbox",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.columnconfigure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.configure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.forget",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.info",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.location",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.propagate",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.rowconfigure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.remove",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.size",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgrid.slaves",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack.configure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack.forget",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack.info",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack.propagate",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpack.slaves",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkplace",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkplace.configure",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkplace.forget",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkplace.info",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkplace.slaves",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgetOpenFile",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgetSaveFile",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkchooseDirectory",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmessageBox",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdialog",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpopup",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclfile.tail",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclfile.dir",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclopen",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclclose",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclputs",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tclread",
 "category": "tcltkパッケージ",
 "syntax": "tcl(...) tktitle(x) tktitle(x) <- value tkbell(...) tkbind(...) tkbindtags(...) tkfocus(...) tklower(...) tkraise(...) tkclipboard.append(...) tkclipboard.clear(...) tkevent.add(...) tkevent.delete(...) tkevent.generate(...) tkevent.info(...) tkfont.actual(...) tkfont.configure(...) tkfont.create(...) tkfont.delete(...) tkfont.families(...) tkfont.measure(...) tkfont.metrics(...) tkfont.names(...) tkgrab(...) tkgrab.current(...) tkgrab.release(...) tkgrab.set(...) tkgrab.status(...) tkimage.c...",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk non-widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(l1 <- tklabel(tt, text = \"Heave\"), l2 <- tklabel(tt, text = \"Ho\"))\ntkpack.configure(l1, side = \"left\")\n\n## Try stretching the window and then\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpager",
 "category": "tcltkパッケージ",
 "syntax": "tkpager(file, header, title, delete.file)",
 "description": "tcltk パッケージの関数で、公式見出しは「Page file using Tk text widget」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkpager",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkProgressBar",
 "category": "tcltkパッケージ",
 "syntax": "tkProgressBar(title = \"R progress bar\", label = \"\", min = 0, max = 1, initial = 0, width = 300) getTkProgressBar(pb) setTkProgressBar(pb, value, title = NULL, label = NULL) closetkProgressBar(con, ...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Progress Bars via Tk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "pb <- tkProgressBar(\"test progress bar\", \"Some information in %\",\n                    0, 100, 50)\nSys.sleep(0.5)\nu <- c(0, sort(runif(20, 0, 100)), 100)\nfor(i in u) {\n    Sys.sleep(0.1)\n    info <- sprintf(\"%d%% done\", round(i))\n    setTkProgressBar(pb, i, sprintf(\"test (%s)\", info), info)\n}\nSys.sleep(5)\nclose(pb)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "getTkProgressBar",
 "category": "tcltkパッケージ",
 "syntax": "tkProgressBar(title = \"R progress bar\", label = \"\", min = 0, max = 1, initial = 0, width = 300) getTkProgressBar(pb) setTkProgressBar(pb, value, title = NULL, label = NULL) closetkProgressBar(con, ...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Progress Bars via Tk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "pb <- tkProgressBar(\"test progress bar\", \"Some information in %\",\n                    0, 100, 50)\nSys.sleep(0.5)\nu <- c(0, sort(runif(20, 0, 100)), 100)\nfor(i in u) {\n    Sys.sleep(0.1)\n    info <- sprintf(\"%d%% done\", round(i))\n    setTkProgressBar(pb, i, sprintf(\"test (%s)\", info), info)\n}\nSys.sleep(5)\nclose(pb)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "setTkProgressBar",
 "category": "tcltkパッケージ",
 "syntax": "tkProgressBar(title = \"R progress bar\", label = \"\", min = 0, max = 1, initial = 0, width = 300) getTkProgressBar(pb) setTkProgressBar(pb, value, title = NULL, label = NULL) closetkProgressBar(con, ...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Progress Bars via Tk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "pb <- tkProgressBar(\"test progress bar\", \"Some information in %\",\n                    0, 100, 50)\nSys.sleep(0.5)\nu <- c(0, sort(runif(20, 0, 100)), 100)\nfor(i in u) {\n    Sys.sleep(0.1)\n    info <- sprintf(\"%d%% done\", round(i))\n    setTkProgressBar(pb, i, sprintf(\"test (%s)\", info), info)\n}\nSys.sleep(5)\nclose(pb)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "close.tkProgressBar",
 "category": "tcltkパッケージ",
 "syntax": "tkProgressBar(title = \"R progress bar\", label = \"\", min = 0, max = 1, initial = 0, width = 300) getTkProgressBar(pb) setTkProgressBar(pb, value, title = NULL, label = NULL) closetkProgressBar(con, ...)",
 "description": "tcltk パッケージの関数で、公式見出しは「Progress Bars via Tk」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "pb <- tkProgressBar(\"test progress bar\", \"Some information in %\",\n                    0, 100, 50)\nSys.sleep(0.5)\nu <- c(0, sort(runif(20, 0, 100)), 100)\nfor(i in u) {\n    Sys.sleep(0.1)\n    info <- sprintf(\"%d%% done\", round(i))\n    setTkProgressBar(pb, i, sprintf(\"test (%s)\", info), info)\n}\nSys.sleep(5)\nclose(pb)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkStartGUI",
 "category": "tcltkパッケージ",
 "syntax": "tkStartGUI()",
 "description": "tcltk パッケージの関数で、公式見出しは「Tcl/Tk GUI startup」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "tkStartGUI",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "TkWidgetcmds",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkactivate",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkadd",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkaddtag",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkbbox",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcanvasx",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcanvasy",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcompare",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkconfigure",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcoords",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcreate",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcurselection",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdchars",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdebug",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdelete",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdelta",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdeselect",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdlineinfo",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdtag",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkdump",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkentrycget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkentryconfigure",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfind",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkflash",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkfraction",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkgettags",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkicursor",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkidentify",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkindex",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkinsert",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkinvoke",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitembind",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemcget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemconfigure",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemfocus",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemlower",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemraise",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkitemscale",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.gravity",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.names",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.next",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.previous",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.set",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmark.unset",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmove",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tknearest",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpost",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpostcascade",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkpostscript",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkscan.mark",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkscan.dragto",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tksearch",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tksee",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselect",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.adjust",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.anchor",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.clear",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.from",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.includes",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.present",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.range",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.set",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkselection.to",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkset",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tksize",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktoggle",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.add",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.bind",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.cget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.configure",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.delete",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.lower",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.names",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.nextrange",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.prevrange",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.raise",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.ranges",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktag.remove",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktype",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkunpost",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwindow.cget",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwindow.configure",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwindow.create",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwindow.names",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkxview",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkxview.moveto",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkxview.scroll",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkyposition",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkyview",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkyview.moveto",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkyview.scroll",
 "category": "tcltkパッケージ",
 "syntax": "tkactivate(widget, ...) tkadd(widget, ...) tkaddtag(widget, ...) tkbbox(widget, ...) tkcanvasx(widget, ...) tkcanvasy(widget, ...) tkcget(widget, ...) tkcompare(widget, ...) tkconfigure(widget, ...) tkcoords(widget, ...) tkcreate(widget, ...) tkcurselection(widget, ...) tkdchars(widget, ...) tkdebug(widget, ...) tkdelete(widget, ...) tkdelta(widget, ...) tkdeselect(widget, ...) tkdlineinfo(widget, ...) tkdtag(widget, ...) tkdump(widget, ...) tkentrycget(widget, ...) tkentryconfigure(widget, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widget commands」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\ntkpack(txt.w <- tktext(tt))\ntkinsert(txt.w, \"0.0\", \"plot(1:10)\")\n\n# callback function\neval.txt <- function() eval(str2lang(tclvalue(tkget(txt.w, \"0.0\", \"end\"))))\ntkpack(but.w <- tkbutton(tt, text = \"Submit\", command = eval.txt))\n\n## Try pressing the button, edit the text and when finished:\n\ntkdestroy(tt)",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "TkWidgets",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkwidget",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkbutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcanvas",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkcheckbutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkentry",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkframe",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tklabel",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tklistbox",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmenu",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmenubutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkmessage",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkradiobutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkscale",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tkscrollbar",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktext",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "tktoplevel",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkbutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkcheckbutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkcombobox",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkentry",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkframe",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttklabel",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttklabelframe",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkmenubutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttknotebook",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkpanedwindow",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkprogressbar",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkradiobutton",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkscale",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkscrollbar",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkseparator",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttksizegrip",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttkspinbox",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
},
 {
 "name": "ttktreeview",
 "category": "tcltkパッケージ",
 "syntax": "tkwidget(parent, type, ...) tkbutton(parent, ...) tkcanvas(parent, ...) tkcheckbutton(parent, ...) tkentry(parent, ...) ttkentry(parent, ...) tkframe(parent, ...) tklabel(parent, ...) tklistbox(parent, ...) tkmenu(parent, ...) tkmenubutton(parent, ...) tkmessage(parent, ...) tkradiobutton(parent, ...) tkscale(parent, ...) tkscrollbar(parent, ...) tktext(parent, ...) tktoplevel(parent = .TkRoot, ...) ttkbutton(parent, ...) ttkcheckbutton(parent, ...) ttkcombobox(parent, ...) ttkframe(parent, ....",
 "description": "tcltk パッケージの関数で、公式見出しは「Tk widgets」です。【未対応の理由】Tk ウィジェット等の GUI オブジェクトを生成・操作するため、ホスト環境に依存し値モデルで表せないため",
 "example": "## These cannot be run by examples() but should be OK when pasted\n## into an interactive R session with the tcltk package loaded\n\ntt <- tktoplevel()\nlabel.widget <- tklabel(tt, text = \"Hello, World!\")\nbutton.widget <- tkbutton(tt, text = \"Push\",\n                          command = function()cat(\"OW!\\n\"))\ntkpack(label.widget, button.widget) # geometry manager\n                                    # see Tk-commands\n\n## Push the button and then...\n\ntkdestroy(tt)\n\n## test for themed widgets",
 "caution": "",
 "status": "unsupported"
}
];
