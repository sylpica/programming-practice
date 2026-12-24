/* 高度モード B7 G10：http.cookiejar のリファレンス差分（65件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "http.cookiejar.Cookie",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie",
  "description": "HTTPクッキーを表すクラス。Netscape 形式と RFC 2965 形式の両方を表し、名前・値・ドメイン・パス・有効期限などの属性を保持するだけの単純なクラス。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie"
 },
 {
  "name": "http.cookiejar.Cookie.comment",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.comment",
  "description": "クッキーの comment 属性（コメント文字列）。未指定なら None。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.comment)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.comment"
 },
 {
  "name": "http.cookiejar.Cookie.comment_url",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.comment_url",
  "description": "クッキーの commenturl 属性（コメントのURL文字列）。未指定なら None。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.comment_url)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.comment_url"
 },
 {
  "name": "http.cookiejar.Cookie.discard",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.discard",
  "description": "セッションクッキーかどうかを示す真理値。True の場合、セッション終了時に破棄されるクッキーであることを表す。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.discard)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.discard"
 },
 {
  "name": "http.cookiejar.Cookie.domain",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.domain",
  "description": "クッキーが有効なドメイン文字列。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.domain)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.domain"
 },
 {
  "name": "http.cookiejar.Cookie.domain_initial_dot",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.domain_initial_dot",
  "description": "ドメインが先頭のドット付きで指定されたかどうかを示す真理値。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.domain_initial_dot)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.domain_initial_dot"
 },
 {
  "name": "http.cookiejar.Cookie.domain_specified",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.domain_specified",
  "description": "ドメインが明示的に指定されたかどうかを示す真理値。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.domain_specified)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.domain_specified"
 },
 {
  "name": "http.cookiejar.Cookie.expires",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.expires",
  "description": "クッキーの有効期限を表す整数（UNIX時刻）または None。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.expires)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.expires"
 },
 {
  "name": "http.cookiejar.Cookie.get_nonstandard_attr",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.get_nonstandard_attr()",
  "description": "非標準属性の値を返す。属性が無ければ既定値（既定は None）を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.get_nonstandard_attr"
 },
 {
  "name": "http.cookiejar.Cookie.has_nonstandard_attr",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.has_nonstandard_attr()",
  "description": "指定した名前の非標準属性を持っていれば True を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.has_nonstandard_attr"
 },
 {
  "name": "http.cookiejar.Cookie.is_expired",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.is_expired()",
  "description": "クッキーが有効期限切れかどうかを返す。時刻を指定しない場合は現在時刻で判定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.is_expired"
 },
 {
  "name": "http.cookiejar.Cookie.name",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.name",
  "description": "クッキーの名前文字列。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.name)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.name"
 },
 {
  "name": "http.cookiejar.Cookie.path",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.path",
  "description": "クッキーが有効なパス文字列。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.path)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.path"
 },
 {
  "name": "http.cookiejar.Cookie.port",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.port",
  "description": "クッキーが有効なポート文字列または None。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.port)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.port"
 },
 {
  "name": "http.cookiejar.Cookie.port_specified",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.port_specified",
  "description": "ポートが明示的に指定されたかどうかを示す真理値。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.port_specified)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.port_specified"
 },
 {
  "name": "http.cookiejar.Cookie.rfc2109",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.rfc2109",
  "description": "RFC 2109 形式のクッキーかどうかを示す真理値。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.rfc2109)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.rfc2109"
 },
 {
  "name": "http.cookiejar.Cookie.secure",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.secure",
  "description": "secure 属性。True の場合、クッキーは安全な接続でのみ送信される。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.secure)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.secure"
 },
 {
  "name": "http.cookiejar.Cookie.set_nonstandard_attr",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.set_nonstandard_attr()",
  "description": "非標準属性に名前と値を設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.set_nonstandard_attr"
 },
 {
  "name": "http.cookiejar.Cookie.value",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.value",
  "description": "クッキーの値文字列。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.value)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.value"
 },
 {
  "name": "http.cookiejar.Cookie.version",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.Cookie.version",
  "description": "クッキーのバージョンを表す整数または None。",
  "example": "import http.cookiejar\nc = http.cookiejar.Cookie(0, 'n', 'v', None, False, 'example.com', True, False, '/', True, False, None, True, None, None, {})\nprint(c.version)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.Cookie.version"
 },
 {
  "name": "http.cookiejar.CookieJar",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar",
  "description": "HTTPクッキーの集合を管理するクラス。レスポンスからクッキーを取り出し、リクエストへ Cookie ヘッダを付ける。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar"
 },
 {
  "name": "http.cookiejar.CookieJar.add_cookie_header",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.add_cookie_header()",
  "description": "リクエストへ適切な Cookie: ヘッダを追加する。ポリシーで禁止されていない限り Cookie2 ヘッダも追加する。",
  "example": "import http.cookiejar",
  "caution": "HTTP リクエスト／レスポンスオブジェクトとファイル永続化が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.add_cookie_header"
 },
 {
  "name": "http.cookiejar.CookieJar.clear",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.clear()",
  "description": "クッキーを削除する。引数なしでは全クッキーを削除し、ドメイン・パス・名前を指定すると該当するものだけを削除する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.clear"
 },
 {
  "name": "http.cookiejar.CookieJar.clear_session_cookies",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.clear_session_cookies()",
  "description": "セッションクッキーをすべて破棄する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.clear_session_cookies"
 },
 {
  "name": "http.cookiejar.CookieJar.extract_cookies",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.extract_cookies()",
  "description": "ポリシーが許可する場合に、レスポンスからクッキーを取り出してこの CookieJar へ取り込む。",
  "example": "import http.cookiejar",
  "caution": "HTTP リクエスト／レスポンスオブジェクトとファイル永続化が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.extract_cookies"
 },
 {
  "name": "http.cookiejar.CookieJar.make_cookies",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.make_cookies()",
  "description": "レスポンスオブジェクトから取り出した Cookie オブジェクトのシーケンスを返す。",
  "example": "import http.cookiejar",
  "caution": "HTTP リクエスト／レスポンスオブジェクトとファイル永続化が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.make_cookies"
 },
 {
  "name": "http.cookiejar.CookieJar.set_cookie",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.set_cookie()",
  "description": "クッキーを、設定してよいかどうかの検査なしに、この CookieJar へ設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.set_cookie"
 },
 {
  "name": "http.cookiejar.CookieJar.set_cookie_if_ok",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.set_cookie_if_ok()",
  "description": "ポリシーが許可する場合にのみクッキーを設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.set_cookie_if_ok"
 },
 {
  "name": "http.cookiejar.CookieJar.set_policy",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookieJar.set_policy()",
  "description": "この CookieJar が使うクッキーポリシーを設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookieJar.set_policy"
 },
 {
  "name": "http.cookiejar.CookiePolicy",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy",
  "description": "どのクッキーをサーバから受け入れ、どのクッキーをサーバへ返すかを定めるポリシーの基底クラス。サブクラスの DefaultCookiePolicy が標準の規則を実装する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy"
 },
 {
  "name": "http.cookiejar.CookiePolicy.domain_return_ok",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.domain_return_ok()",
  "description": "クッキーのドメインを見て、クッキーを返してはいけない場合は False を返す判定メソッド。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.domain_return_ok"
 },
 {
  "name": "http.cookiejar.CookiePolicy.hide_cookie2",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.hide_cookie2",
  "description": "Cookie2 ヘッダを送らないかどうかを示す属性（ポリシーの設定値）。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().hide_cookie2)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.hide_cookie2"
 },
 {
  "name": "http.cookiejar.CookiePolicy.netscape",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.netscape",
  "description": "Netscape 形式のクッキー処理を行うかどうかを示す属性（ポリシーの設定値）。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().netscape)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.netscape"
 },
 {
  "name": "http.cookiejar.CookiePolicy.path_return_ok",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.path_return_ok()",
  "description": "クッキーのパスを見て、クッキーを返してはいけない場合は False を返す判定メソッド。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.path_return_ok"
 },
 {
  "name": "http.cookiejar.CookiePolicy.return_ok",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.return_ok()",
  "description": "クッキーをサーバへ返してよい場合に限り True を返す判定メソッド。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.return_ok"
 },
 {
  "name": "http.cookiejar.CookiePolicy.rfc2965",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.rfc2965",
  "description": "RFC 2965 形式のクッキー処理を行うかどうかを示す属性（ポリシーの設定値）。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().rfc2965)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.rfc2965"
 },
 {
  "name": "http.cookiejar.CookiePolicy.set_ok",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.CookiePolicy.set_ok()",
  "description": "クッキーをサーバから受け入れてよい場合に限り True を返す判定メソッド。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.CookiePolicy.set_ok"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy",
  "description": "クッキーの受け入れと返却について標準の規則を実装するポリシークラス。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.DomainLiberal",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.DomainLiberal",
  "description": "ドメイン照合の厳密さを表す定数の一つ。値は 0 で、最も緩い照合を表す。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy.DomainLiberal)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.DomainLiberal"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.DomainRFC2965Match",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.DomainRFC2965Match",
  "description": "ドメイン照合の厳密さを表す定数の一つ。値は 4 で、RFC 2965 のドメイン照合を表す。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy.DomainRFC2965Match)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.DomainRFC2965Match"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.DomainStrict",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.DomainStrict",
  "description": "ドメイン照合の厳密さを表す定数の一つ。値は 3 で、厳密なドメイン照合を表す。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy.DomainStrict)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.DomainStrict"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.DomainStrictNoDots",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.DomainStrictNoDots",
  "description": "ドメイン照合の厳密さを表す定数の一つ。値は 1 で、先頭ドットの無いドメインを厳密に扱う照合を表す。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy.DomainStrictNoDots)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.DomainStrictNoDots"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.DomainStrictNonDomain",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.DomainStrictNonDomain",
  "description": "ドメイン照合の厳密さを表す定数の一つ。値は 2 で、ドメインでないホスト名を厳密に扱う照合を表す。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy.DomainStrictNonDomain)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.DomainStrictNonDomain"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.allowed_domains",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.allowed_domains()",
  "description": "許可されたドメインのシーケンス（タプル）を返す。制限が無ければ None を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.allowed_domains"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.blocked_domains",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.blocked_domains()",
  "description": "ブロックされたドメインのシーケンス（タプル）を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.blocked_domains"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.is_blocked",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.is_blocked()",
  "description": "ドメインがブロック対象であれば True を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.is_blocked"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.is_not_allowed",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.is_not_allowed()",
  "description": "ドメインが許可対象でなければ True を返す。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.is_not_allowed"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.rfc2109_as_netscape",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.rfc2109_as_netscape",
  "description": "RFC 2109 形式のクッキーを Netscape 形式として扱うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().rfc2109_as_netscape)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.rfc2109_as_netscape"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.set_allowed_domains",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.set_allowed_domains()",
  "description": "許可するドメインのシーケンス（または制限なしを表す None）を設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.set_allowed_domains"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.set_blocked_domains",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.set_blocked_domains()",
  "description": "ブロックするドメインのシーケンスを設定する。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.set_blocked_domains"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_domain",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_domain",
  "description": "ドメイン照合を厳密に行うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_domain)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_domain"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_ns_domain",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_ns_domain",
  "description": "Netscape 形式でのドメイン厳密さの程度を示す属性（DomainStrict などの定数を組み合わせた値）。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_ns_domain)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_ns_domain"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_ns_set_initial_dollar",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_ns_set_initial_dollar",
  "description": "Netscape 形式で、パスの先頭の $ を厳密に扱うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_ns_set_initial_dollar)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_ns_set_initial_dollar"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_ns_set_path",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_ns_set_path",
  "description": "Netscape 形式で、設定されたパスを厳密に扱うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_ns_set_path)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_ns_set_path"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_ns_unverifiable",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_ns_unverifiable",
  "description": "Netscape 形式で、検証できないリクエストへのクッキー返却を厳密に扱うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_ns_unverifiable)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_ns_unverifiable"
 },
 {
  "name": "http.cookiejar.DefaultCookiePolicy.strict_rfc2965_unverifiable",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.DefaultCookiePolicy.strict_rfc2965_unverifiable",
  "description": "RFC 2965 形式で、検証できないリクエストへのクッキー返却を厳密に扱うかどうかを示す属性。",
  "example": "import http.cookiejar\nprint(http.cookiejar.DefaultCookiePolicy().strict_rfc2965_unverifiable)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.DefaultCookiePolicy.strict_rfc2965_unverifiable"
 },
 {
  "name": "http.cookiejar.FileCookieJar",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar",
  "description": "ファイルから読み込み・ファイルへ保存ができる CookieJar の基底クラス。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar"
 },
 {
  "name": "http.cookiejar.FileCookieJar.delayload",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar.delayload",
  "description": "ファイルからの読み込みを遅延させるかどうかを示す属性。",
  "example": "import http.cookiejar",
  "caution": "HTTP リクエスト／レスポンスオブジェクトとファイル永続化が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar.delayload"
 },
 {
  "name": "http.cookiejar.FileCookieJar.filename",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar.filename",
  "description": "クッキーの保存先・読み込み元ファイル名を保持する属性。",
  "example": "import http.cookiejar",
  "caution": "HTTP リクエスト／レスポンスオブジェクトとファイル永続化が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar.filename"
 },
 {
  "name": "http.cookiejar.FileCookieJar.load",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar.load()",
  "description": "ファイルからクッキーを読み込む。",
  "example": "import http.cookiejar",
  "caution": "本アプリの高度モードでは未対応です。ファイルへの保存・読み込みが前提であり、本アプリの実行環境では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar.load"
 },
 {
  "name": "http.cookiejar.FileCookieJar.revert",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar.revert()",
  "description": "全クッキーを消去し、保存済みファイルから読み直す。復元に失敗すると LoadError（または OSError）を送出し、オブジェクトの状態は変わらない。",
  "example": "import http.cookiejar",
  "caution": "本アプリの高度モードでは未対応です。ファイルへの保存・読み込みが前提であり、本アプリの実行環境では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar.revert"
 },
 {
  "name": "http.cookiejar.FileCookieJar.save",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.FileCookieJar.save()",
  "description": "クッキーをファイルへ保存する。",
  "example": "import http.cookiejar",
  "caution": "本アプリの高度モードでは未対応です。ファイルへの保存・読み込みが前提であり、本アプリの実行環境では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.FileCookieJar.save"
 },
 {
  "name": "http.cookiejar.LWPCookieJar",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.LWPCookieJar",
  "description": "libwww-perl ライブラリが使う Set-Cookie3 形式の行の列としてクッキーを保存する FileCookieJar。",
  "example": "import http.cookiejar",
  "caution": "本アプリの高度モードでは未対応です。ファイルへの保存・読み込みが前提であり、本アプリの実行環境では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.LWPCookieJar"
 },
 {
  "name": "http.cookiejar.LoadError",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.LoadError",
  "description": "クッキーファイルの読み込み・保存に関する I/O エラーの例外クラス。",
  "example": "import http.cookiejar",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.LoadError"
 },
 {
  "name": "http.cookiejar.MozillaCookieJar",
  "category": "標準ライブラリ",
  "syntax": "http.cookiejar.MozillaCookieJar",
  "description": "Mozilla／Netscape 形式の cookies.txt ファイルとしてクッキーを保存する FileCookieJar。",
  "example": "import http.cookiejar",
  "caution": "本アプリの高度モードでは未対応です。ファイルへの保存・読み込みが前提であり、本アプリの実行環境では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookiejar.html#http.cookiejar.MozillaCookieJar"
 }
];
