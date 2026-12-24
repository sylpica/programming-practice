/* 高度モード B7 G10：email.parser のリファレンス差分（12件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "email.parser.BytesFeedParser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesFeedParser",
  "description": "FeedParser と同様のフィード式パーサだが、feed がバイト列を受け付ける。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesFeedParser"
 },
 {
  "name": "email.parser.BytesFeedParser.close",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesFeedParser.close()",
  "description": "残りのデータをすべて解析し、ルートのメッセージオブジェクトを返す。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesFeedParser.close"
 },
 {
  "name": "email.parser.BytesFeedParser.feed",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesFeedParser.feed()",
  "description": "パーサへさらにデータを供給する。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesFeedParser.feed"
 },
 {
  "name": "email.parser.BytesHeaderParser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesHeaderParser",
  "description": "バイト列入力からヘッダだけを解析するパーサ（BytesParser のヘッダ専用版）。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesHeaderParser"
 },
 {
  "name": "email.parser.BytesParser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesParser",
  "description": "バイト列やバイナリファイルからメッセージ構造を作るパーサ。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesParser"
 },
 {
  "name": "email.parser.BytesParser.parse",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesParser.parse()",
  "description": "バイナリファイルのデータからメッセージ構造を作る。ファイルのデータをすべて読み取り、メッセージ構造のルートを返す。headersonly でヘッダのみの解析を指定できる。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesParser.parse"
 },
 {
  "name": "email.parser.BytesParser.parsebytes",
  "category": "標準ライブラリ",
  "syntax": "email.parser.BytesParser.parsebytes()",
  "description": "バイト列からメッセージ構造を作り、そのルートを返す。headersonly でヘッダのみの解析を指定できる。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.BytesParser.parsebytes"
 },
 {
  "name": "email.parser.FeedParser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.FeedParser",
  "description": "電子メールのフィード式パーサ。データを少しずつ供給しながら解析できる。",
  "example": "import email.parser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.FeedParser"
 },
 {
  "name": "email.parser.HeaderParser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.HeaderParser",
  "description": "ヘッダだけを解析するパーサ（Parser のヘッダ専用版）。",
  "example": "import email.parser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.HeaderParser"
 },
 {
  "name": "email.parser.Parser",
  "category": "標準ライブラリ",
  "syntax": "email.parser.Parser",
  "description": "文字列やファイルからメッセージ構造を作るパーサ。",
  "example": "import email.parser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.Parser"
 },
 {
  "name": "email.parser.Parser.parse",
  "category": "標準ライブラリ",
  "syntax": "email.parser.Parser.parse()",
  "description": "ファイルのデータからメッセージ構造を作る。ファイルのデータをすべて読み取り、メッセージ構造のルートを返す。headersonly でヘッダのみの解析を指定できる。",
  "example": "import email.parser",
  "caution": "ファイル／フィード入力のパース基盤が無いため未対応です（文字列・bytes からの生成は email.message 側の項目で扱います）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.Parser.parse"
 },
 {
  "name": "email.parser.Parser.parsestr",
  "category": "標準ライブラリ",
  "syntax": "email.parser.Parser.parsestr()",
  "description": "文字列からメッセージ構造を作り、そのルートを返す。headersonly でヘッダのみの解析を指定できる。",
  "example": "import email.parser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/email.parser.html#email.parser.Parser.parsestr"
 }
];
