/* 高度モード B7 G10：xml.dom.pulldom のリファレンス差分（18件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.dom.pulldom.CHARACTERS",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.CHARACTERS",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'CHARACTERS' で、文字データイベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.CHARACTERS)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.CHARACTERS"
 },
 {
  "name": "xml.dom.pulldom.COMMENT",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.COMMENT",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'COMMENT' で、コメントイベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.COMMENT)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.COMMENT"
 },
 {
  "name": "xml.dom.pulldom.DOMEventStream",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.DOMEventStream",
  "description": "SAX イベントのストリームから DOM イベントを順に取り出すクラス。ストリーム、パーサ、バッファサイズを受け取る。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.DOMEventStream"
 },
 {
  "name": "xml.dom.pulldom.DOMEventStream.clear",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.DOMEventStream.clear()",
  "description": "解析オブジェクトを明示的に解放する。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.DOMEventStream.clear"
 },
 {
  "name": "xml.dom.pulldom.DOMEventStream.expandNode",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.DOMEventStream.expandNode()",
  "description": "イベントで得たノードを、その要素の内容全体を含む完全なツリーへ展開する。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.DOMEventStream.expandNode"
 },
 {
  "name": "xml.dom.pulldom.DOMEventStream.getEvent",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.DOMEventStream.getEvent()",
  "description": "次の (イベント, ノード) の組を返す。イベントが無ければ None。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.DOMEventStream.getEvent"
 },
 {
  "name": "xml.dom.pulldom.DOMEventStream.reset",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.DOMEventStream.reset()",
  "description": "ストリームをリセットし、新しい解析に備える。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.DOMEventStream.reset"
 },
 {
  "name": "xml.dom.pulldom.END_DOCUMENT",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.END_DOCUMENT",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'END_DOCUMENT' で、文書終了イベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.END_DOCUMENT)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.END_DOCUMENT"
 },
 {
  "name": "xml.dom.pulldom.END_ELEMENT",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.END_ELEMENT",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'END_ELEMENT' で、要素終了イベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.END_ELEMENT)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.END_ELEMENT"
 },
 {
  "name": "xml.dom.pulldom.IGNORABLE_WHITESPACE",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.IGNORABLE_WHITESPACE",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'IGNORABLE_WHITESPACE' で、無視できる空白のイベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.IGNORABLE_WHITESPACE)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.IGNORABLE_WHITESPACE"
 },
 {
  "name": "xml.dom.pulldom.PROCESSING_INSTRUCTION",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.PROCESSING_INSTRUCTION",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'PROCESSING_INSTRUCTION' で、処理命令イベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.PROCESSING_INSTRUCTION)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.PROCESSING_INSTRUCTION"
 },
 {
  "name": "xml.dom.pulldom.PullDOM",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.PullDOM",
  "description": "SAX イベントを受け取り、求められた部分だけ DOM ノードを構築する ContentHandler の実装。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.PullDOM"
 },
 {
  "name": "xml.dom.pulldom.SAX2DOM",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.SAX2DOM",
  "description": "SAX イベントから完全な DOM ツリーを構築する ContentHandler の実装。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.SAX2DOM"
 },
 {
  "name": "xml.dom.pulldom.START_DOCUMENT",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.START_DOCUMENT",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'START_DOCUMENT' で、文書開始イベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.START_DOCUMENT)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.START_DOCUMENT"
 },
 {
  "name": "xml.dom.pulldom.START_ELEMENT",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.START_ELEMENT",
  "description": "pulldom のイベント種別を表す定数。値は文字列 'START_ELEMENT' で、要素開始イベントを表す。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.START_ELEMENT)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.START_ELEMENT"
 },
 {
  "name": "xml.dom.pulldom.default_bufsize",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.default_bufsize",
  "description": "pulldom が使う既定のバッファサイズを表す定数。値は 16364。",
  "example": "import xml.dom.pulldom\nprint(xml.dom.pulldom.default_bufsize)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.default_bufsize"
 },
 {
  "name": "xml.dom.pulldom.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.parse()",
  "description": "ストリームまたは文字列を解析し、(イベント, ノード) を順に取り出せる DOMEventStream を返す。パーサとバッファサイズを指定できる。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.parse"
 },
 {
  "name": "xml.dom.pulldom.parseString",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.pulldom.parseString()",
  "description": "文字列を解析し、(イベント, ノード) を順に取り出せる DOMEventStream を返す。",
  "example": "import xml.dom.pulldom",
  "caution": "SAX パーサを前提とするプルパーサであり、エンジンに SAX の値モデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.pulldom.html#xml.dom.pulldom.parseString"
 }
];
