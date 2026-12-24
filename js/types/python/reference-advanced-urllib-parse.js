/* 高度モード B7 G10：urllib.parse のリファレンス差分（23件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "urllib.parse.DefragResult",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.DefragResult",
  "description": "urldefrag の結果を表す名前付きタプル。フラグメントを取り除いた url と、取り除いたフラグメント defrag の2要素を持つ。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.DefragResult"
 },
 {
  "name": "urllib.parse.DefragResultBytes",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.DefragResultBytes",
  "description": "urldefrag にバイト列を渡した場合の結果を表す名前付きタプル。url と defrag の2要素をバイト列で持つ。",
  "example": "import urllib.parse",
  "caution": "bytes 版の結果クラスを実装しています。hostname／port 等の netloc 由来プロパティも CPython と同じ規則で計算します。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.DefragResultBytes"
 },
 {
  "name": "urllib.parse.ParseResult",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.ParseResult",
  "description": "urlparse の結果を表す名前付きタプル。scheme・netloc・path・params・query・fragment の6要素を持ち、geturl() で元のURL文字列に戻せる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.ParseResult"
 },
 {
  "name": "urllib.parse.ParseResultBytes",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.ParseResultBytes",
  "description": "urlparse にバイト列を渡した場合の結果を表す名前付きタプル。6要素をバイト列で持つ。",
  "example": "import urllib.parse",
  "caution": "bytes 版の結果クラスを実装しています。hostname／port 等の netloc 由来プロパティも CPython と同じ規則で計算します。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.ParseResultBytes"
 },
 {
  "name": "urllib.parse.SplitResult",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.SplitResult",
  "description": "urlsplit の結果を表す名前付きタプル。scheme・netloc・path・query・fragment の5要素を持ち（params は path に含まれる）、geturl() で元のURL文字列に戻せる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.SplitResult"
 },
 {
  "name": "urllib.parse.SplitResultBytes",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.SplitResultBytes",
  "description": "urlsplit にバイト列を渡した場合の結果を表す名前付きタプル。5要素をバイト列で持つ。",
  "example": "import urllib.parse",
  "caution": "bytes 版の結果クラスを実装しています。hostname／port 等の netloc 由来プロパティも CPython と同じ規則で計算します。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.SplitResultBytes"
 },
 {
  "name": "urllib.parse.parse_qs",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.parse_qs()",
  "description": "クエリ文字列を解析し、名前から値のリストへの辞書を返す。同じ名前が複数回現れると値はリストにまとめられる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.parse_qs"
 },
 {
  "name": "urllib.parse.parse_qsl",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.parse_qsl()",
  "description": "クエリ文字列を解析し、(名前, 値) の組のリストを返す。現れた順序が保たれる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.parse_qsl"
 },
 {
  "name": "urllib.parse.quote",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.quote()",
  "description": "文字列をURL用にパーセントエンコーディングする。英数字と一部の記号以外を %XX 形式へ変換し、safe 引数で変換しない文字を追加できる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.quote"
 },
 {
  "name": "urllib.parse.quote_from_bytes",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.quote_from_bytes()",
  "description": "バイト列をURL用にパーセントエンコーディングし、文字列で返す。quote のバイト列版。",
  "example": "import urllib.parse",
  "caution": "bytes 版の結果クラスを実装しています。hostname／port 等の netloc 由来プロパティも CPython と同じ規則で計算します。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.quote_from_bytes"
 },
 {
  "name": "urllib.parse.quote_plus",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.quote_plus()",
  "description": "クエリ文字列用にパーセントエンコーディングし、空白を '+' へ変換する（quote との違い）。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.quote_plus"
 },
 {
  "name": "urllib.parse.unquote",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.unquote()",
  "description": "パーセントエンコーディングされた文字列を復号し、元の文字列に戻す。%XX はバイトとして解釈され、文字コード（既定はUTF-8）で文字列化される。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.unquote"
 },
 {
  "name": "urllib.parse.unquote_plus",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.unquote_plus()",
  "description": "unquote に加えて '+' を空白へ戻す、クエリ文字列用の復号。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.unquote_plus"
 },
 {
  "name": "urllib.parse.unquote_to_bytes",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.unquote_to_bytes()",
  "description": "パーセントエンコーディングされた文字列を復号し、バイト列で返す。'+' は空白へ変換しない。",
  "example": "import urllib.parse",
  "caution": "bytes 版の結果クラスを実装しています。hostname／port 等の netloc 由来プロパティも CPython と同じ規則で計算します。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.unquote_to_bytes"
 },
 {
  "name": "urllib.parse.unwrap",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.unwrap()",
  "description": "'<URL:scheme://host/path>' のような包み表記の文字列から、中のURLを取り出して返す。包み表記でなければ文字列をそのまま返す。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.unwrap"
 },
 {
  "name": "urllib.parse.urldefrag",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urldefrag()",
  "description": "URLからフラグメント（#以降）を取り除き、(フラグメントなしのURL, フラグメント) の組（DefragResult）を返す。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urldefrag"
 },
 {
  "name": "urllib.parse.urlencode",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urlencode()",
  "description": "名前と値の対応（辞書や組の列）を、クエリ文字列（name=value&...）へ変換する。値は quote_plus でエンコーディングされる。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urlencode"
 },
 {
  "name": "urllib.parse.urljoin",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urljoin()",
  "description": "ベースURLと相対URLを結合し、完全なURLを作る。相対パスの解決や '..' の処理も行う。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urljoin"
 },
 {
  "name": "urllib.parse.urllib.parse.SplitResult.geturl",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urllib.parse.SplitResult.geturl()",
  "description": "urlsplit の結果（SplitResult）の要素を結合し、元のURL文字列を再構成して返す（正本項目 urllib.parse.SplitResult.geturl と同じメソッド）。",
  "example": "import urllib.parse",
  "caution": "二重接頭辞の重複項目です（正本は urllib.parse.SplitResult.geturl）。重複のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urllib.parse.SplitResult.geturl"
 },
 {
  "name": "urllib.parse.urlparse",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urlparse()",
  "description": "URLを scheme・netloc・path・params・query・fragment の6要素（ParseResult）へ分解する。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urlparse"
 },
 {
  "name": "urllib.parse.urlsplit",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urlsplit()",
  "description": "URLを scheme・netloc・path・query・fragment の5要素（SplitResult）へ分解する。urlparse と異なり params を path から分離しない。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urlsplit"
 },
 {
  "name": "urllib.parse.urlunparse",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urlunparse()",
  "description": "urlparse の結果の6要素を結合し、URL文字列へ戻す。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urlunparse"
 },
 {
  "name": "urllib.parse.urlunsplit",
  "category": "標準ライブラリ",
  "syntax": "urllib.parse.urlunsplit()",
  "description": "urlsplit の結果の5要素を結合し、URL文字列へ戻す。",
  "example": "import urllib.parse",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.parse.html#urllib.parse.urlunsplit"
 }
];
