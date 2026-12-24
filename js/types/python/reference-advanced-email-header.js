/* 高度モード B7 G10：email.header のリファレンス差分（8件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.header.Header",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header",
  "description": "MIME ヘッダの値を表すクラス。文字セットに応じたエンコードを行い、RFC に準拠したヘッダ文字列を組み立てる。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header"
 },
 {
  "name": "email.header.Header.__eq__",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header.__eq__()",
  "description": "他の Header と等しいかどうかを比較する。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header.__eq__"
 },
 {
  "name": "email.header.Header.__ne__",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header.__ne__()",
  "description": "他の Header と等しくないかどうかを比較する。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header.__ne__"
 },
 {
  "name": "email.header.Header.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header.__str__()",
  "description": "ヘッダの文字列値を返す。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header.__str__"
 },
 {
  "name": "email.header.Header.append",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header.append()",
  "description": "MIME ヘッダへ文字列を追加する。文字セット（Charset インスタンスまたは文字セット名）を指定できる。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header.append"
 },
 {
  "name": "email.header.Header.encode",
  "category": "標準ライブラリ",
  "syntax": "email.header.Header.encode()",
  "description": "メッセージヘッダを RFC 準拠の形式へエンコードする。分割文字や最大行長を指定できる。",
  "example": "import email.header",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.Header.encode"
 },
 {
  "name": "email.header.decode_header",
  "category": "標準ライブラリ",
  "syntax": "email.header.decode_header()",
  "description": "文字セットを変換せずにメッセージヘッダ値をデコードする。デコードされた各部分について (文字列, 文字セット) のペアのリストを返す。",
  "example": "import email.header",
  "caution": "本アプリでも動作します（プレーンなヘッダー文字列での戻り値が実機 CPython と一致することを確認済み）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.decode_header"
 },
 {
  "name": "email.header.make_header",
  "category": "標準ライブラリ",
  "syntax": "email.header.make_header()",
  "description": "decode_header() が返すペアの列から Header オブジェクトを作る。",
  "example": "import email.header",
  "caution": "本アプリでも動作します（decode_header の結果からヘッダー文字列へ戻せることを確認済み）。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.header.html#email.header.make_header"
 }
];
