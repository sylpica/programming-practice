/* 高度モード B7 G10：xml.sax のリファレンス差分（11件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.sax.SAXException",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXException",
  "description": "XML のエラーまたは警告をカプセル化した例外クラス。XML パーサまたはアプリケーションからの基本的なエラー・警告情報を保持できる。",
  "example": "import xml.sax",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXException"
 },
 {
  "name": "xml.sax.SAXException.getException",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXException.getException()",
  "description": "埋め込まれた例外を返す。無ければ None を返す。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXException.getException"
 },
 {
  "name": "xml.sax.SAXException.getMessage",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXException.getMessage()",
  "description": "この例外のメッセージを返す。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXException.getMessage"
 },
 {
  "name": "xml.sax.SAXNotRecognizedException",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXNotRecognizedException",
  "description": "認識できない識別子に対する例外クラス。XMLReader は、認識できない機能やプロパティに直面したときにこの例外を送出する。",
  "example": "import xml.sax",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXNotRecognizedException"
 },
 {
  "name": "xml.sax.SAXNotSupportedException",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXNotSupportedException",
  "description": "サポートされていない操作に対する例外クラス。XMLReader は、実行できないサービスが要求されたときにこの例外を送出する。",
  "example": "import xml.sax",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXNotSupportedException"
 },
 {
  "name": "xml.sax.SAXParseException",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXParseException",
  "description": "XML 解析エラーまたは警告をカプセル化した例外クラス。元の XML 文書内でエラーの位置を特定する情報が含まれる。",
  "example": "import xml.sax",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXParseException"
 },
 {
  "name": "xml.sax.SAXReaderNotAvailable",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.SAXReaderNotAvailable",
  "description": "ドライバが不足している場合の例外クラス。XMLReader モジュール（ドライバ）は、サポートモジュールが読み込めない場合などに、この例外を送出すべきである。",
  "example": "import xml.sax",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.SAXReaderNotAvailable"
 },
 {
  "name": "xml.sax.default_parser_list",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.default_parser_list",
  "description": "SAX パーサドライバのモジュール名の既定リスト。make_parser がパーサを探す順序を定める。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.default_parser_list"
 },
 {
  "name": "xml.sax.make_parser",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.make_parser()",
  "description": "SAX パーサを作って返す。与えられたリストのうち、最初にインスタンス化できたパーサを作る。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.make_parser"
 },
 {
  "name": "xml.sax.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.parse()",
  "description": "ファイル名、ファイルオブジェクト、または InputSource から XML 文書を解析する。パーサとコンテンツハンドラ、エラーハンドラを指定できる。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.parse"
 },
 {
  "name": "xml.sax.parseString",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.parseString()",
  "description": "文字列から XML 文書を解析する。コンテンツハンドラとエラーハンドラを指定できる。",
  "example": "import xml.sax",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.html#xml.sax.parseString"
 }
];
