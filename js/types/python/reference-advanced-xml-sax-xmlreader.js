/* 高度モード B7 G10：xml.sax.xmlreader のリファレンス差分（46件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.sax.xmlreader.Attributes.getLength",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Attributes.getLength()",
  "description": "属性の数を返す（旧式のインターフェース。len() に相当）。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Attributes.getLength"
 },
 {
  "name": "xml.sax.xmlreader.Attributes.getNames",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Attributes.getNames()",
  "description": "すべての属性名のリストを返す（旧式のインターフェース）。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Attributes.getNames"
 },
 {
  "name": "xml.sax.xmlreader.Attributes.getType",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Attributes.getType()",
  "description": "指定した属性名の型を返す（旧式のインターフェース）。型は通常 'CDATA' である。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Attributes.getType"
 },
 {
  "name": "xml.sax.xmlreader.Attributes.getValue",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Attributes.getValue()",
  "description": "指定した属性名の値を返す（旧式のインターフェース）。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Attributes.getValue"
 },
 {
  "name": "xml.sax.xmlreader.AttributesImpl",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesImpl",
  "description": "属性を保持するクラス（Attributes インターフェースの実装）。属性名と値の辞書から作られる。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesImpl"
 },
 {
  "name": "xml.sax.xmlreader.AttributesNS.getNameByQName",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesNS.getNameByQName()",
  "description": "修飾名（QName）から、名前空間付きの名前 (URI, ローカル名) を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesNS.getNameByQName"
 },
 {
  "name": "xml.sax.xmlreader.AttributesNS.getQNameByName",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesNS.getQNameByName()",
  "description": "名前空間付きの名前 (URI, ローカル名) から修飾名（QName）を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesNS.getQNameByName"
 },
 {
  "name": "xml.sax.xmlreader.AttributesNS.getQNames",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesNS.getQNames()",
  "description": "すべての属性の修飾名（QName）のリストを返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesNS.getQNames"
 },
 {
  "name": "xml.sax.xmlreader.AttributesNS.getValueByQName",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesNS.getValueByQName()",
  "description": "修飾名（QName）を指定して属性の値を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesNS.getValueByQName"
 },
 {
  "name": "xml.sax.xmlreader.AttributesNSImpl",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.AttributesNSImpl",
  "description": "名前空間付き属性を保持するクラス（AttributesNS インターフェースの実装）。属性の対応と修飾名の対応から作られる。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.AttributesNSImpl"
 },
 {
  "name": "xml.sax.xmlreader.IncrementalParser",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.IncrementalParser",
  "description": "XMLReader インターフェースへ増分解析のためのメソッドを追加したインターフェース。SAX パーサが増分解析をサポートできるようにする。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.IncrementalParser"
 },
 {
  "name": "xml.sax.xmlreader.IncrementalParser.close",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.IncrementalParser.close()",
  "description": "XML 文書全体が feed でパーサへ渡された後に呼ばれ、これ以上入力が無いことをパーサへ通知するメソッド。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.IncrementalParser.close"
 },
 {
  "name": "xml.sax.xmlreader.IncrementalParser.feed",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.IncrementalParser.feed()",
  "description": "生の XML データをパーサへ与えて解析させ、対応するイベントを発生させるメソッド。データを分割して渡すことができる。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.IncrementalParser.feed"
 },
 {
  "name": "xml.sax.xmlreader.IncrementalParser.prepareParser",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.IncrementalParser.prepareParser()",
  "description": "parse の実装から呼ばれ、SAX 2.0 ドライバが解析の準備をするためのメソッド。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.IncrementalParser.prepareParser"
 },
 {
  "name": "xml.sax.xmlreader.IncrementalParser.reset",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.IncrementalParser.reset()",
  "description": "close の後に呼ばれ、新しい文書を解析できるようパーサをリセットするメソッド。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.IncrementalParser.reset"
 },
 {
  "name": "xml.sax.xmlreader.InputSource",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource",
  "description": "XMLReader が実体を読むために必要な情報をカプセル化したクラス。公開識別子、システム識別子、バイトストリームや文字ストリーム、エンコーディングなどの情報を含み得る。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.getByteStream",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.getByteStream()",
  "description": "この入力ソースのバイトストリームを返す。エンコーディングは getEncoding で取得できる。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.getByteStream"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.getCharacterStream",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.getCharacterStream()",
  "description": "この入力ソースの文字ストリームを返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.getCharacterStream"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.getEncoding",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.getEncoding()",
  "description": "この入力ソースの文字エンコーディングを返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.getEncoding"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.getPublicId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.getPublicId()",
  "description": "この入力ソースの公開識別子を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.getPublicId"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.getSystemId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.getSystemId()",
  "description": "この入力ソースのシステム識別子を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.getSystemId"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.setByteStream",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.setByteStream()",
  "description": "この入力ソースのバイトストリーム（バイトから文字への変換を行わないファイル風オブジェクト）を設定する。設定すると文字ストリームは無視される。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.setByteStream"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.setCharacterStream",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.setCharacterStream()",
  "description": "この入力ソースの文字ストリームを設定する。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.setCharacterStream"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.setEncoding",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.setEncoding()",
  "description": "この入力ソースの文字エンコーディングを設定する。エンコーディングは XML のエンコーディング宣言として受理可能な文字列でなければならない。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.setEncoding"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.setPublicId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.setPublicId()",
  "description": "この入力ソースの公開識別子を設定する。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.setPublicId"
 },
 {
  "name": "xml.sax.xmlreader.InputSource.setSystemId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.InputSource.setSystemId()",
  "description": "この入力ソースのシステム識別子を設定する。",
  "example": "import xml.sax.xmlreader",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.InputSource.setSystemId"
 },
 {
  "name": "xml.sax.xmlreader.Locator",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Locator",
  "description": "SAX イベントを文書中の位置と結び付けるためのインターフェース。ロケータオブジェクトは、文書ハンドラのメソッドが呼ばれている間だけ有効な結果を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Locator"
 },
 {
  "name": "xml.sax.xmlreader.Locator.getColumnNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Locator.getColumnNumber()",
  "description": "現在のイベントが終わる列番号を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Locator.getColumnNumber"
 },
 {
  "name": "xml.sax.xmlreader.Locator.getLineNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Locator.getLineNumber()",
  "description": "現在のイベントが終わる行番号を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Locator.getLineNumber"
 },
 {
  "name": "xml.sax.xmlreader.Locator.getPublicId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Locator.getPublicId()",
  "description": "現在のイベントの公開識別子を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Locator.getPublicId"
 },
 {
  "name": "xml.sax.xmlreader.Locator.getSystemId",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.Locator.getSystemId()",
  "description": "現在のイベントのシステム識別子を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.Locator.getSystemId"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader",
  "description": "コールバックを使って XML 文書を読むためのインターフェース。SAX2 ドライバが実装すべきインターフェースで、ハンドラの登録や解析の開始などを提供する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getContentHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getContentHandler()",
  "description": "現在の ContentHandler を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getContentHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getDTDHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getDTDHandler()",
  "description": "現在の DTD ハンドラを返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getDTDHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getEntityResolver",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getEntityResolver()",
  "description": "現在の EntityResolver を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getEntityResolver"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getErrorHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getErrorHandler()",
  "description": "現在の ErrorHandler を返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getErrorHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getFeature",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getFeature()",
  "description": "SAX2 機能（feature）の状態を調べて返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getFeature"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.getProperty",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.getProperty()",
  "description": "SAX2 プロパティの値を調べて返す。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.getProperty"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.parse()",
  "description": "システム識別子または InputSource から XML 文書を解析する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.parse"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setContentHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setContentHandler()",
  "description": "文書コンテンツイベントを受け取る新しいオブジェクトを登録する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setContentHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setDTDHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setDTDHandler()",
  "description": "基本的な DTD 関連イベントを受け取るオブジェクトを登録する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setDTDHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setEntityResolver",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setEntityResolver()",
  "description": "外部実体を解決するオブジェクトを登録する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setEntityResolver"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setErrorHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setErrorHandler()",
  "description": "エラーメッセージイベントを受け取るオブジェクトを登録する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setErrorHandler"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setFeature",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setFeature()",
  "description": "SAX2 機能（feature）の状態を設定する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setFeature"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setLocale",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setLocale()",
  "description": "エラーと警告に使うロケールをアプリケーションが設定するためのメソッド。SAX パーサにローカライズの提供は義務付けられていない。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setLocale"
 },
 {
  "name": "xml.sax.xmlreader.XMLReader.setProperty",
  "category": "標準ライブラリ",
  "syntax": "xml.sax.xmlreader.XMLReader.setProperty()",
  "description": "SAX2 プロパティの値を設定する。",
  "example": "import xml.sax.xmlreader",
  "caution": "SAX パーサ／ハンドラの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.sax.reader.html#xml.sax.xmlreader.XMLReader.setProperty"
 }
];
