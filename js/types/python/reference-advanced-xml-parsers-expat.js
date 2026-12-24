/* 高度モード B7 G10：xml.parsers.expat のリファレンス差分（61件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.parsers.expat.EXPAT_VERSION",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.EXPAT_VERSION",
  "description": "使用中の expat ライブラリのバージョンを表す文字列定数。値は 'expat_2.6.1' の形式（実測では expat_2.6.1）。",
  "example": "import xml.parsers.expat",
  "caution": "リンクされる expat ライブラリの版・ビルド設定で決まる値、または自前パーサでは実 expat のエラーコード／位置と対応付けできないため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.EXPAT_VERSION"
 },
 {
  "name": "xml.parsers.expat.ErrorString",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ErrorString()",
  "description": "エラーコードに対応するエラーメッセージ文字列を返す関数。",
  "example": "import xml.parsers.expat",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ErrorString"
 },
 {
  "name": "xml.parsers.expat.ExpatError",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ExpatError",
  "description": "expat パーサが送出する例外クラス。エラーメッセージと、発生位置の情報を保持する。",
  "example": "import xml.parsers.expat",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ExpatError"
 },
 {
  "name": "xml.parsers.expat.ExpatError.code",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ExpatError.code",
  "description": "エラーのエラーコードを保持する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ExpatError.code"
 },
 {
  "name": "xml.parsers.expat.ExpatError.lineno",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ExpatError.lineno",
  "description": "エラーが発生した行番号を保持する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ExpatError.lineno"
 },
 {
  "name": "xml.parsers.expat.ExpatError.offset",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ExpatError.offset",
  "description": "エラーが発生した位置の列オフセットを保持する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ExpatError.offset"
 },
 {
  "name": "xml.parsers.expat.ParserCreate",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.ParserCreate()",
  "description": "新しい expat パーサオブジェクトを作る。エンコーディング、名前区切り文字、名前空間処理の有無などを指定できる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.ParserCreate"
 },
 {
  "name": "xml.parsers.expat.XMLParserType",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.XMLParserType",
  "description": "expat パーサオブジェクトの型。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.XMLParserType"
 },
 {
  "name": "xml.parsers.expat.error",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.error",
  "description": "expat パーサが送出する例外クラス（ExpatError の別名）。",
  "example": "import xml.parsers.expat",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.error"
 },
 {
  "name": "xml.parsers.expat.features",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.features",
  "description": "expat が提供する機能（feature）の情報を保持するモジュールレベルのデータ。",
  "example": "import xml.parsers.expat",
  "caution": "リンクされる expat ライブラリの版・ビルド設定で決まる値、または自前パーサでは実 expat のエラーコード／位置と対応付けできないため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.features"
 },
 {
  "name": "xml.parsers.expat.version_info",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.version_info",
  "description": "expat ライブラリのバージョンを (メジャー, マイナー, マイクロ) のタプルで表す定数。",
  "example": "import xml.parsers.expat",
  "caution": "リンクされる expat ライブラリの版・ビルド設定で決まる値、または自前パーサでは実 expat のエラーコード／位置と対応付けできないため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.version_info"
 },
 {
  "name": "xml.parsers.expat.xmlparser.AttlistDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.AttlistDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。属性リスト宣言を受け取るハンドラを設定する属性。属性名、型、既定値などが引数として渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.AttlistDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.CharacterDataHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.CharacterDataHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文字データを受け取るハンドラを設定する属性。テキストの断片が文字列として渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.CharacterDataHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.CommentHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.CommentHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。コメントを受け取るハンドラを設定する属性。コメントの内容が文字列として渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.CommentHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.CurrentByteIndex",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.CurrentByteIndex",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。現在の解析位置のバイトインデックスを保持する読み取り専用属性。イベント発生位置を示す。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.CurrentByteIndex"
 },
 {
  "name": "xml.parsers.expat.xmlparser.CurrentColumnNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.CurrentColumnNumber",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。現在の解析位置の列番号を保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.CurrentColumnNumber"
 },
 {
  "name": "xml.parsers.expat.xmlparser.CurrentLineNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.CurrentLineNumber",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。現在の解析位置の行番号を保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.CurrentLineNumber"
 },
 {
  "name": "xml.parsers.expat.xmlparser.DefaultHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.DefaultHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。他のハンドラで処理されない内容をすべて受け取る既定ハンドラを設定する属性。内部実体は展開されない。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.DefaultHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.DefaultHandlerExpand",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.DefaultHandlerExpand()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。DefaultHandler と同様だが、内部実体が展開された形で内容を受け取るハンドラを設定する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.DefaultHandlerExpand"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ElementDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ElementDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。要素宣言を受け取るハンドラを設定する属性。要素名とコンテンツモデルが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ElementDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.EndCdataSectionHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.EndCdataSectionHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。CDATA セクションの終了を受け取るハンドラを設定する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.EndCdataSectionHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.EndDoctypeDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.EndDoctypeDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文書型宣言の終了を受け取るハンドラを設定する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.EndDoctypeDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.EndElementHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.EndElementHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。要素の終了タグを受け取るハンドラを設定する属性。要素名が渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.EndElementHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.EndNamespaceDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.EndNamespaceDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。名前空間宣言の範囲の終了を受け取るハンドラを設定する属性。接頭辞が渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.EndNamespaceDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.EntityDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.EntityDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。実体宣言を受け取るハンドラを設定する属性。実体名や値、公開識別子などが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.EntityDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ErrorByteIndex",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ErrorByteIndex",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。エラーが発生した位置のバイトインデックスを保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ErrorByteIndex"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ErrorCode",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ErrorCode",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。発生したエラーのエラーコードを保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ErrorCode"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ErrorColumnNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ErrorColumnNumber",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。エラーが発生した位置の列番号を保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ErrorColumnNumber"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ErrorLineNumber",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ErrorLineNumber",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。エラーが発生した位置の行番号を保持する読み取り専用属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ErrorLineNumber"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ExternalEntityParserCreate",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ExternalEntityParserCreate()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。外部実体用の子パーサを作るメソッド。文脈文字列を指定して外部実体専用のパーサを返す。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ExternalEntityParserCreate"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ExternalEntityRefHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ExternalEntityRefHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。外部実体への参照を受け取るハンドラを設定する属性。文脈や公開識別子などが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ExternalEntityRefHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.GetBase",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.GetBase()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。相対 URL の解決に使う基底（ベース）文字列を返すメソッド。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.GetBase"
 },
 {
  "name": "xml.parsers.expat.xmlparser.GetInputContext",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.GetInputContext()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。現在解析中の入力データ（バイト列）を返すメソッド。イベントの発生位置と併せて使われる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.GetInputContext"
 },
 {
  "name": "xml.parsers.expat.xmlparser.GetReparseDeferralEnabled",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.GetReparseDeferralEnabled()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。再解析の遅延が有効かどうかを返すメソッド（新しい expat で追加された機能に対応する項目）。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.GetReparseDeferralEnabled"
 },
 {
  "name": "xml.parsers.expat.xmlparser.NotStandaloneHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.NotStandaloneHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文書がスタンドアロンでない場合に呼ばれるハンドラを設定する属性。0 を返すとエラーになる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.NotStandaloneHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.NotationDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.NotationDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。記法（notation）宣言を受け取るハンドラを設定する属性。記法名や公開識別子などが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.NotationDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.Parse",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.Parse()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。XML データを解析するメソッド。データと、それが入力の最後かどうかを示す真理値を渡す。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.Parse"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ParseFile",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ParseFile()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。ファイルオブジェクトから XML データを読み取って解析するメソッド。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ParseFile"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ProcessingInstructionHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ProcessingInstructionHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。処理命令を受け取るハンドラを設定する属性。ターゲットとデータが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ProcessingInstructionHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetAllocTrackerActivationThreshold",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetAllocTrackerActivationThreshold()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。割り当てトラッカが有効化される閾値を設定するメソッド（新しい expat の増幅攻撃対策に対応する項目）。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetAllocTrackerActivationThreshold"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetAllocTrackerMaximumAmplification",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetAllocTrackerMaximumAmplification()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。割り当てトラッカの最大増幅率を設定するメソッド（新しい expat の増幅攻撃対策に対応する項目）。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetAllocTrackerMaximumAmplification"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetBase",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetBase()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。相対 URL の解決に使う基底（ベース）文字列を設定するメソッド。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetBase"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionActivationThreshold",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionActivationThreshold()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。Billion Laughs 攻撃対策が有効化される閾値を設定するメソッド。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionActivationThreshold"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionMaximumAmplification",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionMaximumAmplification()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。Billion Laughs 攻撃対策の最大増幅率を設定するメソッド。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetBillionLaughsAttackProtectionMaximumAmplification"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetParamEntityParsing",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetParamEntityParsing()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。パラメタ実体の解析方法を設定するメソッド。解析しない／常に解析する／外部の場合のみ解析する、を指定する。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetParamEntityParsing"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SetReparseDeferralEnabled",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SetReparseDeferralEnabled()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。再解析の遅延を有効・無効に設定するメソッド（新しい expat で追加された機能に対応する項目）。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SetReparseDeferralEnabled"
 },
 {
  "name": "xml.parsers.expat.xmlparser.SkippedEntityHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.SkippedEntityHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。スキップされた実体を受け取るハンドラを設定する属性。実体名と、パラメタ実体かどうかが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.SkippedEntityHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.StartCdataSectionHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.StartCdataSectionHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。CDATA セクションの開始を受け取るハンドラを設定する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.StartCdataSectionHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.StartDoctypeDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.StartDoctypeDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文書型宣言の開始を受け取るハンドラを設定する属性。宣言名や公開識別子などが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.StartDoctypeDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.StartElementHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.StartElementHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。要素の開始タグを受け取るハンドラを設定する属性。要素名と属性の対応が渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.StartElementHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.StartNamespaceDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.StartNamespaceDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。名前空間宣言の範囲の開始を受け取るハンドラを設定する属性。接頭辞と URI が渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.StartNamespaceDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.UnparsedEntityDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.UnparsedEntityDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。未解析実体の宣言を受け取るハンドラを設定する属性。実体名や記法名などが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.UnparsedEntityDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.UseForeignDTD",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.UseForeignDTD()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。外部 DTD を使うかどうかを設定するメソッド。真にすると、文書に DTD が無くても指定した外部 DTD を使う。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.UseForeignDTD"
 },
 {
  "name": "xml.parsers.expat.xmlparser.XmlDeclHandler",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.XmlDeclHandler()",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。XML 宣言を受け取るハンドラを設定する属性。バージョンやエンコーディング、スタンドアロンかどうかが渡される。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.XmlDeclHandler"
 },
 {
  "name": "xml.parsers.expat.xmlparser.buffer_size",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.buffer_size",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。内部バッファのサイズを保持する属性。Parse に渡すデータの読み取り単位に関わる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.buffer_size"
 },
 {
  "name": "xml.parsers.expat.xmlparser.buffer_text",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.buffer_text",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文字データをバッファに溜めてまとめてハンドラへ渡すかどうかを示す属性。真にすると CharacterDataHandler への呼び出しがまとめられる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.buffer_text"
 },
 {
  "name": "xml.parsers.expat.xmlparser.buffer_used",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.buffer_used",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。内部バッファの使用量を保持する属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.buffer_used"
 },
 {
  "name": "xml.parsers.expat.xmlparser.intern",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.intern",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。文字列を intern（文字列プール化）するための辞書を保持する属性。要素名や属性名の intern に使われる。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.intern"
 },
 {
  "name": "xml.parsers.expat.xmlparser.namespace_prefixes",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.namespace_prefixes",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。名前空間処理で接頭辞を要素名に含めるかどうかを示す属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.namespace_prefixes"
 },
 {
  "name": "xml.parsers.expat.xmlparser.ordered_attributes",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.ordered_attributes",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。属性を辞書ではなく、文書順のリストとしてハンドラへ渡すかどうかを示す属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.ordered_attributes"
 },
 {
  "name": "xml.parsers.expat.xmlparser.specified_attributes",
  "category": "標準ライブラリ",
  "syntax": "xml.parsers.expat.xmlparser.specified_attributes",
  "description": "expat パーサオブジェクト（xmlparser）の属性／メソッド。属性値が DTD の既定値ではなく文書中で明示されたものだけを渡すかどうかを示す属性。",
  "example": "import xml.parsers.expat",
  "caution": "expat パーサの意味論はエンジンの値モデルに無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/pyexpat.html#xml.parsers.expat.xmlparser.specified_attributes"
 }
];
