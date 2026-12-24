/* 高度モード B7 G10：xml.etree.ElementInclude のリファレンス差分（2件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "xml.etree.ElementInclude.default_loader",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementInclude.default_loader()",
  "description": "XInclude の既定ローダ。href を開き、parse 方法（xml／text）に従って読み込んだ内容を返す。",
  "example": "import xml.etree.ElementInclude",
  "caution": "実ファイルの読み込みを前提とするため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementInclude.default_loader"
 },
 {
  "name": "xml.etree.ElementInclude.include",
  "category": "標準ライブラリ",
  "syntax": "xml.etree.ElementInclude.include()",
  "description": "要素ツリー内の XInclude（xi:include）要素を、参照先の内容で置き換える。ローダやベースURL、最大の入れ子深さを指定できる。",
  "example": "import xml.etree.ElementInclude",
  "caution": "実ファイルの読み込みを前提とするため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/xml.etree.elementtree.html#xml.etree.ElementInclude.include"
 }
];
