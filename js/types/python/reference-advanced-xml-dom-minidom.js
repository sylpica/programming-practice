/* 高度モード B7 G10：xml.dom.minidom のリファレンス差分（6件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.dom.minidom.Node.toprettyxml",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.Node.toprettyxml()",
  "description": "このノードを、字下げと改行で整形した XML 文字列として返す。インデント文字列、改行文字列、エンコーディングを指定できる。",
  "example": "import xml.dom.minidom",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.Node.toprettyxml"
 },
 {
  "name": "xml.dom.minidom.Node.toxml",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.Node.toxml()",
  "description": "このノードを XML 文字列として返す。エンコーディングを指定するとバイト列を返す。",
  "example": "import xml.dom.minidom",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.Node.toxml"
 },
 {
  "name": "xml.dom.minidom.Node.unlink",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.Node.unlink()",
  "description": "このノードとその子孫を親から切り離し、内部の参照を解放する。DOM ツリーを使い終わった後の片付けに使う。",
  "example": "import xml.dom.minidom",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.Node.unlink"
 },
 {
  "name": "xml.dom.minidom.Node.writexml",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.Node.writexml()",
  "description": "このノードを XML として書き込み先（write() を持つオブジェクト）へ書き出す。インデントや改行、エンコーディングを指定できる。",
  "example": "import io, xml.dom.minidom as md\ns = io.StringIO()\nmd.parseString('<a/>').documentElement.writexml(s)\nprint(s.getvalue())",
  "caution": "書き込み先は write() を持つメモリ内ストリーム（io.StringIO 等）に限ります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.Node.writexml"
 },
 {
  "name": "xml.dom.minidom.parse",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.parse()",
  "description": "ファイル名またはファイルオブジェクトで指定したファイルを解析し、DOM 文書を返す。",
  "example": "import os\nfrom xml.dom import minidom\nfd = os.open('x.xml', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'<root><a>1</a></root>')\nos.close(fd)\ndoc = minidom.parse('x.xml')\nprint(doc.documentElement.tagName)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）上のファイルを読みます。復号は UTF-8 として行います。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.parse"
 },
 {
  "name": "xml.dom.minidom.parseString",
  "category": "標準ライブラリ",
  "syntax": "xml.dom.minidom.parseString()",
  "description": "文字列を解析し、DOM 文書を返す。",
  "example": "import xml.dom.minidom",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/xml.dom.minidom.html#xml.dom.minidom.parseString"
 }
];
