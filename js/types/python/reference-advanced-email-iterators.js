/* 高度モード B7 G10：email.iterators のリファレンス差分（3件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.iterators._structure",
  "category": "標準ライブラリ",
  "syntax": "email.iterators._structure()",
  "description": "メッセージ構造を出力する、デバッグ支援用の内部関数。",
  "example": "import email.iterators",
  "caution": "本アプリの高度モードでは未対応です。ファイル（sys.stdout）への出力が前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.iterators.html#email.iterators._structure"
 },
 {
  "name": "email.iterators.body_line_iterator",
  "category": "標準ライブラリ",
  "syntax": "email.iterators.body_line_iterator()",
  "description": "パートを反復し、文字列ペイロードを行単位で返す。decode を真にすると get_payload() へそのまま渡される。",
  "example": "import email.iterators",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.iterators.html#email.iterators.body_line_iterator"
 },
 {
  "name": "email.iterators.typed_subpart_iterator",
  "category": "標準ライブラリ",
  "syntax": "email.iterators.typed_subpart_iterator()",
  "description": "指定した MIME タイプを持つサブパートを反復する。メインタプは既定で text、サブタイプも指定できる。",
  "example": "import email.iterators",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.iterators.html#email.iterators.typed_subpart_iterator"
 }
];
