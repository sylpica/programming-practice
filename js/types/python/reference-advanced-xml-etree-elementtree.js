/* 高度モード B7 G10：xml.etree.ElementTree のリファレンス差分（71件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.etree.ElementTree.C14NWriterTarget",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.C14NWriterTarget",
  "description": "XMLParser 用の正規化書き込みターゲット。解析イベントを XML C14N 2.0 形式へ直列化し、write 関数へ結果を書き出す。コメント保持やテキスト除去などのオプションを指定できる。",
  "example": "import xml.etree.ElementTree",
  "caution": "XML 正規化（C14N）の仕様実装は本エンジンの範囲外のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.C14NWriterTarget"
 },
 {
  "name": "xml.etree.ElementTree.Comment",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Comment()",
  "description": "コメント要素を作るファクトリ関数。生成した特殊要素は、標準シリアライザによって XML コメントとして直列化される。text がコメントの文字列。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Comment"
 },
 {
  "name": "xml.etree.ElementTree.Element",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element",
  "description": "XML 要素を表すクラス。タグ、属性（attrib）、テキスト、末尾テキスト（tail）と子要素の列を保持する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element"
 },
 {
  "name": "xml.etree.ElementTree.Element.append",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.append()",
  "description": "子要素をこの要素の末尾へ追加する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.append"
 },
 {
  "name": "xml.etree.ElementTree.Element.attrib",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.attrib",
  "description": "要素の属性を保持する辞書。",
  "example": "import xml.etree.ElementTree\nprint(xml.etree.ElementTree.Element.attrib)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.attrib"
 },
 {
  "name": "xml.etree.ElementTree.Element.clear",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.clear()",
  "description": "この要素を初期化する。すべての子要素を取り除き、属性を消去し、テキストと末尾テキストを None にする。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.clear"
 },
 {
  "name": "xml.etree.ElementTree.Element.extend",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.extend()",
  "description": "要素の列から子要素をまとめて末尾へ追加する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.extend"
 },
 {
  "name": "xml.etree.ElementTree.Element.find",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.find()",
  "description": "タグ名またはパスに最初に一致する子要素を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.find"
 },
 {
  "name": "xml.etree.ElementTree.Element.findall",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.findall()",
  "description": "タグ名またはパスに一致するすべての子要素をリストで返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.findall"
 },
 {
  "name": "xml.etree.ElementTree.Element.findtext",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.findtext()",
  "description": "タグ名またはパスに最初に一致する子要素のテキストを返す。一致が無ければ既定値を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.findtext"
 },
 {
  "name": "xml.etree.ElementTree.Element.get",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.get()",
  "description": "指定した名前の属性値を返す。属性が無ければ既定値（既定は None）を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.get"
 },
 {
  "name": "xml.etree.ElementTree.Element.insert",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.insert()",
  "description": "指定した位置へ子要素を挿入する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.insert"
 },
 {
  "name": "xml.etree.ElementTree.Element.items",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.items()",
  "description": "要素の属性を (名前, 値) のペアのリストで返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.items"
 },
 {
  "name": "xml.etree.ElementTree.Element.iter",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.iter()",
  "description": "この要素とその全子孫要素を文書順に反復するイテレータを作る。タグを指定すると一致する要素だけを反復する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.iter"
 },
 {
  "name": "xml.etree.ElementTree.Element.iterfind",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.iterfind()",
  "description": "タグ名またはパスに一致するすべての子要素を反復するイテレータを作る。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.iterfind"
 },
 {
  "name": "xml.etree.ElementTree.Element.itertext",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.itertext()",
  "description": "この要素とその全子孫要素のテキストを反復するイテレータを作る。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.itertext"
 },
 {
  "name": "xml.etree.ElementTree.Element.keys",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.keys()",
  "description": "要素の属性名のリストを返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.keys"
 },
 {
  "name": "xml.etree.ElementTree.Element.makeelement",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.makeelement()",
  "description": "同じクラスで新しい要素オブジェクトを作る（ファクトリメソッド）。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.makeelement"
 },
 {
  "name": "xml.etree.ElementTree.Element.remove",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.remove()",
  "description": "子要素を取り除く。この要素の直下に無い要素を指定すると ValueError。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.remove"
 },
 {
  "name": "xml.etree.ElementTree.Element.set",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.set()",
  "description": "指定した名前の属性に値を設定する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.set"
 },
 {
  "name": "xml.etree.ElementTree.Element.tag",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.tag",
  "description": "この要素が表すデータの種類を識別する文字列（タグ名）。",
  "example": "import xml.etree.ElementTree\nprint(xml.etree.ElementTree.Element.tag)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.tag"
 },
 {
  "name": "xml.etree.ElementTree.Element.tail",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.tail",
  "description": "終了タグの直後にあるテキスト文字列、または None。",
  "example": "import xml.etree.ElementTree\nprint(xml.etree.ElementTree.Element.tail)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.tail"
 },
 {
  "name": "xml.etree.ElementTree.Element.text",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.Element.text",
  "description": "開始タグの直後にあるテキスト文字列、または None。",
  "example": "import xml.etree.ElementTree\nprint(xml.etree.ElementTree.Element.text)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.Element.text"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree",
  "description": "XML 要素階層を表すクラス。標準 XML への直列化と、標準 XML からの読み込みもサポートする。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree._setroot",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree._setroot()",
  "description": "ツリーのルート要素を置き換える。現在のツリーの内容は破棄され、与えられた要素に置き換わる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree._setroot"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.find",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.find()",
  "description": "タグ名またはパスに最初に一致する要素を返す。getroot().find(path) と同じ。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.find"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.findall",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.findall()",
  "description": "タグ名またはパスに一致するすべてのサブ要素を返す。getroot().findall(path) と同じ。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.findall"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.findtext",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.findtext()",
  "description": "タグ名またはパスに最初に一致する要素のテキストを返す。getroot().findtext(path) と同じ。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.findtext"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.getroot",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.getroot()",
  "description": "このツリーのルート要素を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.getroot"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.iter",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.iter()",
  "description": "ルート要素に対するツリーイテレータを作って返す。ツリー内の全要素を文書順に反復する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.iter"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.iterfind",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.iterfind()",
  "description": "タグ名またはパスに一致するすべてのサブ要素を反復するイテレータを返す。getroot().iterfind(path) と同じ。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.iterfind"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.parse()",
  "description": "外部 XML ドキュメントを要素ツリーへ読み込む。source はファイル名またはファイルオブジェクトで、パーサを指定できる。",
  "example": "import xml.etree.ElementTree",
  "caution": "本アプリの高度モードでは未対応です。ファイル／ストリームが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.parse"
 },
 {
  "name": "xml.etree.ElementTree.ElementTree.write",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ElementTree.write()",
  "description": "要素ツリーをファイルへ XML として書き出す。エンコーディングや XML 宣言、出力方法などを指定できる。",
  "example": "import xml.etree.ElementTree",
  "caution": "本アプリの高度モードでは未対応です。ファイル／ストリームが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ElementTree.write"
 },
 {
  "name": "xml.etree.ElementTree.ParseError",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ParseError",
  "description": "XML の構文が不正な場合に送出される例外（SyntaxError のサブクラス）。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ParseError"
 },
 {
  "name": "xml.etree.ElementTree.ParseError.code",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ParseError.code",
  "description": "解析エラーのエラーコードを保持する属性。",
  "example": "import xml.etree.ElementTree",
  "caution": "シリアライズ結果のリスト分割粒度が CPython と一致しないため未検証です（CPython では開始タグと残りが別要素に分かれますが、本アプリでは1要素にまとまります）。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ParseError.code"
 },
 {
  "name": "xml.etree.ElementTree.ParseError.position",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ParseError.position",
  "description": "解析エラーが発生した位置を (行, 列) のタプルで保持する属性。",
  "example": "import xml.etree.ElementTree",
  "caution": "シリアライズ結果のリスト分割粒度が CPython と一致しないため未検証です（CPython では開始タグと残りが別要素に分かれますが、本アプリでは1要素にまとまります）。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ParseError.position"
 },
 {
  "name": "xml.etree.ElementTree.ProcessingInstruction",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.ProcessingInstruction()",
  "description": "処理命令要素を作るファクトリ関数。生成した特殊要素は、標準シリアライザによって XML の処理命令として直列化される。target が処理命令のターゲット。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.ProcessingInstruction"
 },
 {
  "name": "xml.etree.ElementTree.QName",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.QName",
  "description": "修飾名（QName）のラッパクラス。属性値を QName として包むことで、出力時に名前空間を適切に扱えるようにする。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.QName"
 },
 {
  "name": "xml.etree.ElementTree.SubElement",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.SubElement()",
  "description": "親要素へ子要素を追加して返す関数。タグと属性辞書を指定して子要素を作る。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.SubElement"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder",
  "description": "要素ツリーを構築するクラス（XMLParser の既定ターゲット）。解析イベント（開始・終了・データなど）を受け取り Element を組み立てる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.close",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.close()",
  "description": "構築を終了し、完成したルート要素を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.close"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.comment",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.comment()",
  "description": "コメントを受け取り、コメント要素としてツリーへ組み込む。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.comment"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.data",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.data()",
  "description": "テキストデータを受け取り、現在開いている要素のテキスト（または末尾テキスト）へ追加する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.data"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.doctype",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.doctype()",
  "description": "文書型宣言を受け取るためのプロトコルメソッド。カスタムターゲットが提供できるメソッドで、既定の TreeBuilder クラスには存在しない。",
  "example": "import xml.etree.ElementTree",
  "caution": "カスタムターゲットが提供できるプロトコルメソッドで、デフォルトの TreeBuilder クラスには存在しません（公式ドキュメント 3.15 に明記。実 CPython 3.12.3 でも不在を実測）。本アプリの高度モードでは未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.doctype"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.end",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.end()",
  "description": "要素の終了を受け取り、その要素を閉じる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.end"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.end_ns",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.end_ns()",
  "description": "名前空間宣言の終了を受け取るためのプロトコルメソッド。カスタムターゲットが提供できるメソッドで、既定の TreeBuilder クラスには存在しない。",
  "example": "import xml.etree.ElementTree",
  "caution": "カスタムターゲットが提供できるプロトコルメソッドで、デフォルトの TreeBuilder クラスには存在しません（公式ドキュメント 3.15 に明記。実 CPython 3.12.3 でも不在を実測）。本アプリの高度モードでは未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.end_ns"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.pi",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.pi()",
  "description": "処理命令を受け取り、処理命令要素としてツリーへ組み込む。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.pi"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.start",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.start()",
  "description": "要素の開始を受け取り、新しい要素を作って現在開いている要素の子にする。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.start"
 },
 {
  "name": "xml.etree.ElementTree.TreeBuilder.start_ns",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.TreeBuilder.start_ns()",
  "description": "名前空間宣言の開始を受け取るためのプロトコルメソッド。カスタムターゲットが提供できるメソッドで、既定の TreeBuilder クラスには存在しない。",
  "example": "import xml.etree.ElementTree",
  "caution": "カスタムターゲットが提供できるプロトコルメソッドで、デフォルトの TreeBuilder クラスには存在しません（公式ドキュメント 3.15 に明記。実 CPython 3.12.3 でも不在を実測）。本アプリの高度モードでは未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.TreeBuilder.start_ns"
 },
 {
  "name": "xml.etree.ElementTree.XML",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XML()",
  "description": "文字列定数から XML ドキュメントを解析する。Python コードへ XML リテラルを埋め込むために使える。text が XML データを含む文字列。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XML"
 },
 {
  "name": "xml.etree.ElementTree.XMLID",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLID()",
  "description": "文字列定数から XML ドキュメントを、その ID のために解析する。ルート要素と ID から要素への辞書を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLID"
 },
 {
  "name": "xml.etree.ElementTree.XMLParser",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLParser",
  "description": "増分解析を行う XML パーサのクラス。データを少しずつ供給し、ターゲットへ解析イベントを送る。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLParser"
 },
 {
  "name": "xml.etree.ElementTree.XMLParser.close",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLParser.close()",
  "description": "解析を終了し、完成したルート要素を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLParser.close"
 },
 {
  "name": "xml.etree.ElementTree.XMLParser.feed",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLParser.feed()",
  "description": "パーサへ XML データを供給する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLParser.feed"
 },
 {
  "name": "xml.etree.ElementTree.XMLParser.flush",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLParser.flush()",
  "description": "バッファに溜まったデータを強制的に解析させる（3.13 で追加されたメソッドに対応する項目）。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLParser.flush"
 },
 {
  "name": "xml.etree.ElementTree.XMLPullParser",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLPullParser",
  "description": "イベントをキューから読み取れる増分パーサのクラス。解析と並行して、発生したイベントを順に取り出せる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLPullParser"
 },
 {
  "name": "xml.etree.ElementTree.XMLPullParser.close",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLPullParser.close()",
  "description": "パーサへのデータ供給を終える。XMLParser と違い、ルート要素は返さない。要素の取り出しには read_events() を使う。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLPullParser.close"
 },
 {
  "name": "xml.etree.ElementTree.XMLPullParser.feed",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLPullParser.feed()",
  "description": "パーサへエンコード済みデータを供給する。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLPullParser.feed"
 },
 {
  "name": "xml.etree.ElementTree.XMLPullParser.flush",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLPullParser.flush()",
  "description": "バッファに溜まったデータを強制的に解析させる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLPullParser.flush"
 },
 {
  "name": "xml.etree.ElementTree.XMLPullParser.read_events",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.XMLPullParser.read_events()",
  "description": "現在利用可能な (イベント, 要素) ペアを反復するイテレータを返す。イベントは取得されるにつれて内部キューから消費される。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.XMLPullParser.read_events"
 },
 {
  "name": "xml.etree.ElementTree.canonicalize",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.canonicalize()",
  "description": "XML を C14N 2.0 の直列化形式へ変換する。出力先や入力ファイル、各種オプションを指定できる。",
  "example": "import xml.etree.ElementTree",
  "caution": "XML 正規化（C14N）の仕様実装は本エンジンの範囲外のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.canonicalize"
 },
 {
  "name": "xml.etree.ElementTree.dump",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.dump()",
  "description": "要素ツリーまたは要素構造を標準出力へ書き出す。デバッグ専用の関数。",
  "example": "import xml.etree.ElementTree",
  "caution": "標準出力（またはファイル）への書き出しであり、エンジンの出力モデルでは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.dump"
 },
 {
  "name": "xml.etree.ElementTree.fromstring",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.fromstring()",
  "description": "文字列定数から XML ドキュメントを解析し、ルート要素を返す。Python コードへ XML リテラルを埋め込むために使える。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.fromstring"
 },
 {
  "name": "xml.etree.ElementTree.fromstringlist",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.fromstringlist()",
  "description": "文字列断片のシーケンスから XML ドキュメントを解析し、ルート要素を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.fromstringlist"
 },
 {
  "name": "xml.etree.ElementTree.indent",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.indent()",
  "description": "要素の後に改行とインデント空白を挿入し、XML ドキュメントを字下げする。ツリーは ElementTree または Element で、空白文字列と開始レベルを指定できる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.indent"
 },
 {
  "name": "xml.etree.ElementTree.iselement",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.iselement()",
  "description": "オブジェクトが Element らしく見えれば True を返す。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.iselement"
 },
 {
  "name": "xml.etree.ElementTree.iterparse",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.iterparse()",
  "description": "XML ドキュメントを増分解析して ElementTree にするイテレータ。初期化時に指定したイベントに応じて、解析の進行状況がユーザーへ報告される。",
  "example": "import xml.etree.ElementTree",
  "caution": "本アプリの高度モードでは未対応です。ファイル／ストリームが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.iterparse"
 },
 {
  "name": "xml.etree.ElementTree.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.parse()",
  "description": "XML ドキュメントを要素ツリーへ解析する。source は XML データを含むファイル名またはファイルオブジェクト。",
  "example": "import xml.etree.ElementTree",
  "caution": "本アプリの高度モードでは未対応です。ファイル／ストリームが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.parse"
 },
 {
  "name": "xml.etree.ElementTree.register_namespace",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.register_namespace()",
  "description": "名前空間接頭辞を登録する。登録は全体に効き、与えられた接頭辞または名前空間 URI に対する既存の対応は取り除かれる。",
  "example": "import xml.etree.ElementTree",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.register_namespace"
 },
 {
  "name": "xml.etree.ElementTree.tostring",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.tostring()",
  "description": "XML 要素の文字列表現を生成する。すべての子要素が含まれる。エンコーディングに 'unicode' を指定すると文字列を、それ以外ではバイト列を返す。",
  "example": "import xml.etree.ElementTree as ET\ne = ET.Element('a')\ne.text = 'hi'\nprint(ET.tostring(e))",
  "caution": "本アプリでも動作します（要素を bytes の XML 文字列に変換し、実機と一致することを確認済み）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.tostring"
 },
 {
  "name": "xml.etree.ElementTree.tostringlist",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementTree.tostringlist()",
  "description": "XML 要素の文字列表現を、文字列断片のリストとして生成する。すべての子要素が含まれる。",
  "example": "import xml.etree.ElementTree as ET\nprint(ET.tostringlist(ET.Element('a')))",
  "caution": "シリアライズ結果のリスト分割粒度が CPython と一致しないため未検証です（CPython では開始タグと残りが別要素に分かれますが、本アプリでは1要素にまとまります）。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementTree.tostringlist"
 }
];
