/* 高度モード B7 G10：email.charset のリファレンス差分（18件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.charset.Charset",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset",
  "description": "文字セットを、その電子メール上の性質（ヘッダや本文のエンコーディング方法、出力用文字セットなど）に対応付けるクラス。特定の文字セットについてメールが課す要件の情報を提供する。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset"
 },
 {
  "name": "email.charset.Charset.__eq__",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.__eq__()",
  "description": "他の Charset と等しいかどうかを比較する。入力文字セットが等しければ等しいとみなす。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.__eq__"
 },
 {
  "name": "email.charset.Charset.__ne__",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.__ne__()",
  "description": "他の Charset と等しくないかどうかを比較する。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.__ne__"
 },
 {
  "name": "email.charset.Charset.__str__",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.__str__()",
  "description": "この文字セットの名前（入力文字セット）を文字列として返す。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.__str__"
 },
 {
  "name": "email.charset.Charset.body_encode",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.body_encode()",
  "description": "文字列をまずバイト列へ変換し、本文用エンコーディング（body_encoding に基づく base64 または quoted-printable）で本文エンコードする。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.body_encode"
 },
 {
  "name": "email.charset.Charset.body_encoding",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.body_encoding",
  "description": "本文のエンコーディング方法を表す属性。CHARSET 値（base64 を表す BASE64、quoted-printable を表す QP、短いテキストを表す SHORTEST のいずれか）または None。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.body_encoding"
 },
 {
  "name": "email.charset.Charset.get_body_encoding",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.get_body_encoding()",
  "description": "本文エンコーディングに使われる Content-Transfer-Encoding を返す。使用するエンコーディングに応じて文字列 'quoted-printable' または 'base64' のいずれか。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.get_body_encoding"
 },
 {
  "name": "email.charset.Charset.get_output_charset",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.get_output_charset()",
  "description": "出力用文字セットを返す。output_charset が None でなければそれを、そうでなければ input_charset を返す。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.get_output_charset"
 },
 {
  "name": "email.charset.Charset.header_encode",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.header_encode()",
  "description": "文字列をまずバイト列へ変換し、この文字セットのヘッダエンコーディング方法（base64 または quoted-printable）でヘッダエンコードする。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.header_encode"
 },
 {
  "name": "email.charset.Charset.header_encode_lines",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.header_encode_lines()",
  "description": "header_encode と同様に文字列をヘッダエンコードするが、最大行長に収まるよう行へ分割して返す。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.header_encode_lines"
 },
 {
  "name": "email.charset.Charset.header_encoding",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.header_encoding",
  "description": "ヘッダのエンコーディング方法を表す属性。CHARSET 値（BASE64／QP／SHORTEST のいずれか）または None。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.header_encoding"
 },
 {
  "name": "email.charset.Charset.input_charset",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.input_charset",
  "description": "入力文字セットの名前を保持する属性。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.input_charset"
 },
 {
  "name": "email.charset.Charset.input_codec",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.input_codec",
  "description": "入力文字セットに対応する Python コーデック名を保持する属性。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.input_codec"
 },
 {
  "name": "email.charset.Charset.output_charset",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.output_charset",
  "description": "出力用文字セットの名前を保持する属性。None の場合は入力文字セットと同じ扱いになる。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.output_charset"
 },
 {
  "name": "email.charset.Charset.output_codec",
  "category": "標準ライブラリ",
  "syntax": "email.charset.Charset.output_codec",
  "description": "出力用文字セットに対応する Python コーデック名を保持する属性。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.Charset.output_codec"
 },
 {
  "name": "email.charset.add_alias",
  "category": "標準ライブラリ",
  "syntax": "email.charset.add_alias()",
  "description": "文字セットの別名を追加する。第1引数が別名（例：latin-1）、第2引数が文字セットの正式名（例：iso-8859-1）。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.add_alias"
 },
 {
  "name": "email.charset.add_charset",
  "category": "標準ライブラリ",
  "syntax": "email.charset.add_charset()",
  "description": "文字セットの性質を全体の登録表へ追加する。ヘッダエンコーディング、本文エンコーディング、出力用文字セットを指定できる。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.add_charset"
 },
 {
  "name": "email.charset.add_codec",
  "category": "標準ライブラリ",
  "syntax": "email.charset.add_codec()",
  "description": "文字セットと Unicode の相互変換に使うコーデックを追加する。第1引数が文字セットの正式名、第2引数が Python コーデック名。",
  "example": "import email.charset",
  "caution": "文字セット変換表とコーデック登録表のモデルが無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.charset.html#email.charset.add_codec"
 }
];
