/* 高度モード B7 G10：email.utils のリファレンス差分（17件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.utils.collapse_rfc2231_value",
  "category": "標準ライブラリ",
  "syntax": "email.utils.collapse_rfc2231_value()",
  "description": "RFC 2231 形式で分割・エンコードされた値を、単一の文字列へ復元する。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.collapse_rfc2231_value"
 },
 {
  "name": "email.utils.decode_params",
  "category": "標準ライブラリ",
  "syntax": "email.utils.decode_params()",
  "description": "パラメータのリストを RFC 2231 に従ってデコードする。引数は (パラメータ名, 文字列値) の2要素タプルの列。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.decode_params"
 },
 {
  "name": "email.utils.decode_rfc2231",
  "category": "標準ライブラリ",
  "syntax": "email.utils.decode_rfc2231()",
  "description": "文字列を RFC 2231 に従ってデコードし、(文字セット, 言語, 値) のタプルを返す。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.decode_rfc2231"
 },
 {
  "name": "email.utils.encode_rfc2231",
  "category": "標準ライブラリ",
  "syntax": "email.utils.encode_rfc2231()",
  "description": "文字列を RFC 2231 に従ってエンコードする。文字セットも言語も与えられなければ、文字列をそのまま返す。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.encode_rfc2231"
 },
 {
  "name": "email.utils.format_datetime",
  "category": "標準ライブラリ",
  "syntax": "email.utils.format_datetime()",
  "description": "datetime を RFC 2822 で指定される日付文字列へ変換する。usegmt が真の場合、dt はオフセット0の aware datetime でなければならず、GMT 表記になる。",
  "example": "import email.utils",
  "caution": "日付パーサは email.utils.parsedate と同じ簡略版です。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.format_datetime"
 },
 {
  "name": "email.utils.formataddr",
  "category": "標準ライブラリ",
  "syntax": "email.utils.formataddr()",
  "description": "parseaddr() の逆で、(表示名, メールアドレス) の2要素タプルを受け取り、RFC 2822 の From や To ヘッダに適した文字列を返す。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.formataddr"
 },
 {
  "name": "email.utils.formatdate",
  "category": "標準ライブラリ",
  "syntax": "email.utils.formatdate()",
  "description": "RFC 2822 で指定される日付文字列を返す。時刻値、ローカル時刻として扱うかどうか、GMT 表記にするかどうかを指定できる。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.formatdate"
 },
 {
  "name": "email.utils.getaddresses",
  "category": "標準ライブラリ",
  "syntax": "email.utils.getaddresses()",
  "description": "フィールド値の列から、各値について (表示名, メールアドレス) のリストを返す。解析に失敗した値については ('', '') のペアが返される。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.getaddresses"
 },
 {
  "name": "email.utils.localtime",
  "category": "標準ライブラリ",
  "syntax": "email.utils.localtime()",
  "description": "ローカル時刻を aware な datetime オブジェクトとして返す。引数なしでは現在時刻を返し、datetime が与えられた場合はそのローカル時刻表現を返す。",
  "example": "import email.utils",
  "caution": "現地タイムゾーン設定と現在時刻に依存するため確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.localtime"
 },
 {
  "name": "email.utils.make_msgid",
  "category": "標準ライブラリ",
  "syntax": "email.utils.make_msgid()",
  "description": "RFC 2822 準拠の Message-ID に適した文字列を返す。識別文字列やドメインを指定できる。",
  "example": "import email.utils",
  "caution": "時刻・乱数・ホスト名から生成される一意な ID で、値が確定できません。未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.make_msgid"
 },
 {
  "name": "email.utils.mktime_tz",
  "category": "標準ライブラリ",
  "syntax": "email.utils.mktime_tz()",
  "description": "parsedate_tz() が返す10要素タプルを POSIX タイムスタンプへ変換する。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.mktime_tz"
 },
 {
  "name": "email.utils.parseaddr",
  "category": "標準ライブラリ",
  "syntax": "email.utils.parseaddr()",
  "description": "アドレスを構成要素である表示名とメールアドレスへ分解する。解析に失敗した場合は ('', '') を含むタプルを返す。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.parseaddr"
 },
 {
  "name": "email.utils.parsedate",
  "category": "標準ライブラリ",
  "syntax": "email.utils.parsedate()",
  "description": "時刻文字列を時刻タプルへ変換する。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.parsedate"
 },
 {
  "name": "email.utils.parsedate_to_datetime",
  "category": "標準ライブラリ",
  "syntax": "email.utils.parsedate_to_datetime()",
  "description": "日付文字列を解析し、datetime オブジェクトとして返す。",
  "example": "import email.utils",
  "caution": "日付パーサは email.utils.parsedate と同じ簡略版です。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.parsedate_to_datetime"
 },
 {
  "name": "email.utils.parsedate_tz",
  "category": "標準ライブラリ",
  "syntax": "email.utils.parsedate_tz()",
  "description": "日付文字列を時刻タプルへ変換する。軍用タイムゾーンも考慮し、タイムゾーンオフセットを含む10要素タプルを返す。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.parsedate_tz"
 },
 {
  "name": "email.utils.quote",
  "category": "標準ライブラリ",
  "syntax": "email.utils.quote()",
  "description": "クォート文字列で使えるよう文字列を整える。バックスラッシュとダブルクォートをクォートペアへ変換する。これらがクォートを要する唯一の文字である。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.quote"
 },
 {
  "name": "email.utils.unquote",
  "category": "標準ライブラリ",
  "syntax": "email.utils.unquote()",
  "description": "文字列からクォートを取り除く。",
  "example": "import email.utils",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.utils.html#email.utils.unquote"
 }
];
