/* 高度モード B7 G10：xml.sax.saxutils のリファレンス差分（8件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.sax.saxutils.XMLFilterBase",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.XMLFilterBase",
  "description": "XMLReader とクライアントアプリケーションのイベントハンドラの間に位置するよう設計されたクラス。既定では何もせず、要求を親へそのまま渡す。",
  "example": "import xml.sax.saxutils",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.XMLFilterBase"
 },
 {
  "name": "xml.sax.saxutils.XMLFilterBase.getParent",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.XMLFilterBase.getParent()",
  "description": "親の XMLReader を返す。",
  "example": "import xml.sax.saxutils",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.XMLFilterBase.getParent"
 },
 {
  "name": "xml.sax.saxutils.XMLFilterBase.setParent",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.XMLFilterBase.setParent()",
  "description": "親の XMLReader を設定する。",
  "example": "import xml.sax.saxutils",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.XMLFilterBase.setParent"
 },
 {
  "name": "xml.sax.saxutils.XMLGenerator",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.XMLGenerator",
  "description": "SAX イベントを受け取り、XML ドキュメントを書き出す ContentHandler の実装。受け取ったイベントをそのまま XML として出力する。",
  "example": "import xml.sax.saxutils",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.XMLGenerator"
 },
 {
  "name": "xml.sax.saxutils.escape",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.escape()",
  "description": "データ文字列中の &, <, > をエスケープする。entities 引数に辞書を渡すと、他の文字列もエスケープできる。",
  "example": "import xml.sax.saxutils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.escape"
 },
 {
  "name": "xml.sax.saxutils.prepare_input_source",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.prepare_input_source()",
  "description": "InputSource と任意の基底 URL を受け取り、読み取り可能な完全に解決された InputSource オブジェクトを返す。",
  "example": "import xml.sax.saxutils",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.prepare_input_source"
 },
 {
  "name": "xml.sax.saxutils.quoteattr",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.quoteattr()",
  "description": "属性値をエスケープしてクォートする。データ文字列中の &, <, > をエスケープした上で、属性値として使えるよう引用符で囲む。",
  "example": "import xml.sax.saxutils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.quoteattr"
 },
 {
  "name": "xml.sax.saxutils.unescape",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.saxutils.unescape()",
  "description": "データ文字列中の &amp;, &lt;, &gt; のエスケープを解除する。entities 引数に辞書を渡すと、他の文字列のエスケープも解除できる。",
  "example": "import xml.sax.saxutils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.utils.html#xml.sax.saxutils.unescape"
 }
];
