/* 高度モード B7 G10：xml.sax.handler のリファレンス差分（43件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.sax.handler.ContentHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler",
  "description": "文書の論理コンテンツイベントを受け取るためのインターフェース。SAX の主要なコールバックインターフェースで、アプリケーションにとって最も重要なもの。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler"
 },
 {
  "name": "xml.sax.handler.ContentHandler.characters",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.characters()",
  "description": "文字データの通知を受け取る。パーサは文字データの各塊を報告するためにこのメソッドを呼ぶ。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.characters"
 },
 {
  "name": "xml.sax.handler.ContentHandler.endDocument",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.endDocument()",
  "description": "文書の終了の通知を受け取る。SAX パーサはこのメソッドを1回だけ呼び、解析中に呼ばれる最後のメソッドになる。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.endDocument"
 },
 {
  "name": "xml.sax.handler.ContentHandler.endElement",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.endElement()",
  "description": "名前空間モードでない場合の、要素の終了を知らせる。name 引数には startElement イベントと同様に要素型の名前が入る。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.endElement"
 },
 {
  "name": "xml.sax.handler.ContentHandler.endElementNS",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.endElementNS()",
  "description": "名前空間モードでの、要素の終了を知らせる。name 引数には startElementNS イベントと同様に要素型の名前が入る。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.endElementNS"
 },
 {
  "name": "xml.sax.handler.ContentHandler.endPrefixMapping",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.endPrefixMapping()",
  "description": "接頭辞と URI の対応の範囲を終了する。対応する endElement イベントの後に必ず発生する。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.endPrefixMapping"
 },
 {
  "name": "xml.sax.handler.ContentHandler.ignorableWhitespace",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.ignorableWhitespace()",
  "description": "要素コンテンツ内の無視できる空白の通知を受け取る。検証パーサは、無視できる空白の各塊を報告するためにこのメソッドを使わなければならない。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.ignorableWhitespace"
 },
 {
  "name": "xml.sax.handler.ContentHandler.processingInstruction",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.processingInstruction()",
  "description": "処理命令の通知を受け取る。パーサは見つけた処理命令ごとにこのメソッドを1回呼び出す。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.processingInstruction"
 },
 {
  "name": "xml.sax.handler.ContentHandler.setDocumentLocator",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.setDocumentLocator()",
  "description": "パーサから、文書イベントの発生位置を特定するためのロケータを受け取る。SAX パーサにはロケータの提供が強く推奨される。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.setDocumentLocator"
 },
 {
  "name": "xml.sax.handler.ContentHandler.skippedEntity",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.skippedEntity()",
  "description": "スキップされた実体の通知を受け取る。パーサはスキップした実体ごとにこのメソッドを1回呼び出す。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.skippedEntity"
 },
 {
  "name": "xml.sax.handler.ContentHandler.startDocument",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.startDocument()",
  "description": "文書の開始の通知を受け取る。SAX パーサはこのメソッドを1回だけ、このインターフェースや DTD インターフェースの他のメソッドより先に呼び出す。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.startDocument"
 },
 {
  "name": "xml.sax.handler.ContentHandler.startElement",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.startElement()",
  "description": "名前空間モードでない場合の、要素の開始を知らせる。name 引数には要素型の生の XML 1.0 名が文字列として入り、attrs 引数には属性が入る。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.startElement"
 },
 {
  "name": "xml.sax.handler.ContentHandler.startElementNS",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.startElementNS()",
  "description": "名前空間モードでの、要素の開始を知らせる。name 引数には (URI, ローカル名) のタプルとして要素型の名前が入り、qname 引数には修飾名が入る。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.startElementNS"
 },
 {
  "name": "xml.sax.handler.ContentHandler.startPrefixMapping",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ContentHandler.startPrefixMapping()",
  "description": "接頭辞と URI の名前空間対応の範囲を開始する。このイベントの情報は通常の名前空間処理には必要ない。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ContentHandler.startPrefixMapping"
 },
 {
  "name": "xml.sax.handler.DTDHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.DTDHandler",
  "description": "DTD イベントを扱うインターフェース。基本的な解析に必要な DTD イベント（未解析実体と属性）だけを規定する。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.DTDHandler"
 },
 {
  "name": "xml.sax.handler.DTDHandler.notationDecl",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.DTDHandler.notationDecl()",
  "description": "記法（notation）宣言イベントを扱う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.DTDHandler.notationDecl"
 },
 {
  "name": "xml.sax.handler.DTDHandler.unparsedEntityDecl",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.DTDHandler.unparsedEntityDecl()",
  "description": "未解析実体宣言イベントを扱う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.DTDHandler.unparsedEntityDecl"
 },
 {
  "name": "xml.sax.handler.EntityResolver",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.EntityResolver",
  "description": "実体を解決するための基本インターフェース。このインターフェースを実装したオブジェクトを作ってパーサへ登録すると、パーサが実体の解決にそれを使う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.EntityResolver"
 },
 {
  "name": "xml.sax.handler.EntityResolver.resolveEntity",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.EntityResolver.resolveEntity()",
  "description": "実体のシステム識別子を解決し、読み取り先のシステム識別子（文字列）または InputSource を返す。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.EntityResolver.resolveEntity"
 },
 {
  "name": "xml.sax.handler.ErrorHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ErrorHandler",
  "description": "SAX エラーハンドラの基本インターフェース。このインターフェースを実装したオブジェクトを作って XMLReader へ登録すると、パーサがエラー報告にそれを使う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ErrorHandler"
 },
 {
  "name": "xml.sax.handler.ErrorHandler.error",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ErrorHandler.error()",
  "description": "回復可能なエラーを扱う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ErrorHandler.error"
 },
 {
  "name": "xml.sax.handler.ErrorHandler.fatalError",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ErrorHandler.fatalError()",
  "description": "回復不能なエラーを扱う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ErrorHandler.fatalError"
 },
 {
  "name": "xml.sax.handler.ErrorHandler.warning",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.ErrorHandler.warning()",
  "description": "警告を扱う。",
  "example": "import xml.sax.handler",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.ErrorHandler.warning"
 },
 {
  "name": "xml.sax.handler.LexicalHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler",
  "description": "字句イベントのための任意の SAX2 ハンドラ。XML 文書についての字句情報（文書がどのように書かれているかに関する情報）を得るために使われる。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler"
 },
 {
  "name": "xml.sax.handler.LexicalHandler.comment",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler.comment()",
  "description": "文書中のどこか（DTD 内や文書要素の外側を含む）にあるコメントを報告する。content はコメントの内容を持つ文字列。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler.comment"
 },
 {
  "name": "xml.sax.handler.LexicalHandler.endCDATA",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler.endCDATA()",
  "description": "CDATA マーク区間の終了を報告する。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler.endCDATA"
 },
 {
  "name": "xml.sax.handler.LexicalHandler.endDTD",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler.endDTD()",
  "description": "DTD 宣言の終了を知らせる。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler.endDTD"
 },
 {
  "name": "xml.sax.handler.LexicalHandler.startCDATA",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler.startCDATA()",
  "description": "CDATA マーク区間の開始を報告する。CDATA 区間の内容は characters イベントで報告される。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler.startCDATA"
 },
 {
  "name": "xml.sax.handler.LexicalHandler.startDTD",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.LexicalHandler.startDTD()",
  "description": "文書に DTD が付随する場合に、DTD 宣言の開始を報告する。",
  "example": "import xml.sax.handler",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.LexicalHandler.startDTD"
 },
 {
  "name": "xml.sax.handler.all_features",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.all_features",
  "description": "SAX2 のすべての機能（feature）名のリスト。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.all_features)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.all_features"
 },
 {
  "name": "xml.sax.handler.all_properties",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.all_properties",
  "description": "SAX2 のすべてのプロパティ名のリスト。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.all_properties)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.all_properties"
 },
 {
  "name": "xml.sax.handler.feature_external_ges",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_external_ges",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/external-general-entities' で、外部一般実体の処理を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_external_ges)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_external_ges"
 },
 {
  "name": "xml.sax.handler.feature_external_pes",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_external_pes",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/external-parameter-entities' で、外部パラメタ実体の処理を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_external_pes)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_external_pes"
 },
 {
  "name": "xml.sax.handler.feature_namespace_prefixes",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_namespace_prefixes",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/namespace-prefixes' で、名前空間接頭辞の報告を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_namespace_prefixes)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_namespace_prefixes"
 },
 {
  "name": "xml.sax.handler.feature_namespaces",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_namespaces",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/namespaces' で、名前空間処理を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_namespaces)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_namespaces"
 },
 {
  "name": "xml.sax.handler.feature_string_interning",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_string_interning",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/string-interning' で、文字列の intern を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_string_interning)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_string_interning"
 },
 {
  "name": "xml.sax.handler.feature_validation",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.feature_validation",
  "description": "SAX2 機能名の定数。値は 'http://xml.org/sax/features/validation' で、検証を制御する機能を表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.feature_validation)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.feature_validation"
 },
 {
  "name": "xml.sax.handler.property_declaration_handler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_declaration_handler",
  "description": "SAX2 プロパティ名の定数。値は 'http://xml.org/sax/properties/declaration-handler' で、宣言ハンドラのプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_declaration_handler)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_declaration_handler"
 },
 {
  "name": "xml.sax.handler.property_dom_node",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_dom_node",
  "description": "SAX2 プロパティ名の定数。値は 'http://xml.org/sax/properties/dom-node' で、DOM ノードのプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_dom_node)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_dom_node"
 },
 {
  "name": "xml.sax.handler.property_encoding",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_encoding",
  "description": "SAX2 プロパティ名の定数。値は 'http://www.python.org/sax/properties/encoding' で、エンコーディングのプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_encoding)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_encoding"
 },
 {
  "name": "xml.sax.handler.property_interning_dict",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_interning_dict",
  "description": "SAX2 プロパティ名の定数。値は 'http://www.python.org/sax/properties/interning-dict' で、intern 用辞書のプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_interning_dict)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_interning_dict"
 },
 {
  "name": "xml.sax.handler.property_lexical_handler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_lexical_handler",
  "description": "SAX2 プロパティ名の定数。値は 'http://xml.org/sax/properties/lexical-handler' で、字句ハンドラのプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_lexical_handler)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_lexical_handler"
 },
 {
  "name": "xml.sax.handler.property_xml_string",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.handler.property_xml_string",
  "description": "SAX2 プロパティ名の定数。値は 'http://xml.org/sax/properties/xml-string' で、XML 文字列のプロパティを表す。",
  "example": "import xml.sax.handler\nprint(xml.sax.handler.property_xml_string)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.handler.html#xml.sax.handler.property_xml_string"
 }
];
