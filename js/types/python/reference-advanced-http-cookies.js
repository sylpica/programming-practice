/* 高度モード B7 G10：http.cookies のリファレンス差分（29件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "http.cookies.BaseCookie",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie",
  "description": "Morsel の集合を保持するコンテナクラス。HTTP Cookie ヘッダの読み込みと出力を行う。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie"
 },
 {
  "name": "http.cookies.BaseCookie.js_output",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie.js_output()",
  "description": "JavaScript 向けの文字列（document.cookie 形式）を返す。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie.js_output"
 },
 {
  "name": "http.cookies.BaseCookie.load",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie.load()",
  "description": "文字列（HTTP_COOKIE 形式）または辞書からクッキーを読み込む。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie.load"
 },
 {
  "name": "http.cookies.BaseCookie.output",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie.output()",
  "description": "HTTP ヘッダ向けの文字列を返す。出力する属性、ヘッダ名、区切り文字を指定できる。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie.output"
 },
 {
  "name": "http.cookies.BaseCookie.value_decode",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie.value_decode()",
  "description": "ネットワーク表現から読み取ったクッキーの値を、実値と符号化値の組へ変換する。値を設定する前に呼ばれる。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie.value_decode"
 },
 {
  "name": "http.cookies.BaseCookie.value_encode",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.BaseCookie.value_encode()",
  "description": "辞書表現のクッキーの値を、実値と符号化値の組へ変換する。値を出力する前に呼ばれる。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.BaseCookie.value_encode"
 },
 {
  "name": "http.cookies.CookieError",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.CookieError",
  "description": "http.cookies の例外の基底クラス。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.CookieError"
 },
 {
  "name": "http.cookies.Morsel",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel",
  "description": "クッキーの1つの (キー, 値) ペアを保持するクラス。各ペアに付随する属性（expires・path・domain など）も併せて保持する。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel"
 },
 {
  "name": "http.cookies.Morsel.OutputString",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.OutputString()",
  "description": "指定した属性だけを含む出力文字列を返す。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.OutputString"
 },
 {
  "name": "http.cookies.Morsel.coded_value",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.coded_value",
  "description": "クッキーの符号化された値を表す読み取り専用プロパティ。",
  "example": "import http.cookies\nprint(http.cookies.SimpleCookie('a=1')['a'].coded_value)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.coded_value"
 },
 {
  "name": "http.cookies.Morsel.comment",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.comment",
  "description": "クッキーの comment 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.comment"
 },
 {
  "name": "http.cookies.Morsel.copy",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.copy()",
  "description": "Morsel（辞書）の浅いコピーを返す。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.copy"
 },
 {
  "name": "http.cookies.Morsel.domain",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.domain",
  "description": "クッキーの domain 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.domain"
 },
 {
  "name": "http.cookies.Morsel.expires",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.expires",
  "description": "クッキーの expires 属性（有効期限の文字列）。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.expires"
 },
 {
  "name": "http.cookies.Morsel.httponly",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.httponly",
  "description": "クッキーの httponly 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.httponly"
 },
 {
  "name": "http.cookies.Morsel.isReservedKey",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.isReservedKey()",
  "description": "キーが Morsel の予約キー（expires・path などの属性名）であれば True を返す。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.isReservedKey"
 },
 {
  "name": "http.cookies.Morsel.js_output",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.js_output()",
  "description": "JavaScript 向けの出力文字列を返す。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.js_output"
 },
 {
  "name": "http.cookies.Morsel.key",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.key",
  "description": "クッキーのキー（名前）を表す読み取り専用プロパティ。",
  "example": "import http.cookies\nprint(http.cookies.SimpleCookie('a=1')['a'].key)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.key"
 },
 {
  "name": "http.cookies.Morsel.output",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.output()",
  "description": "HTTP ヘッダ向けの出力文字列を返す。出力する属性とヘッダ名を指定できる。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.output"
 },
 {
  "name": "http.cookies.Morsel.partitioned",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.partitioned",
  "description": "クッキーの partitioned 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.partitioned"
 },
 {
  "name": "http.cookies.Morsel.path",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.path",
  "description": "クッキーの path 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.path"
 },
 {
  "name": "http.cookies.Morsel.samesite",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.samesite",
  "description": "クッキーの samesite 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.samesite"
 },
 {
  "name": "http.cookies.Morsel.secure",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.secure",
  "description": "クッキーの secure 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.secure"
 },
 {
  "name": "http.cookies.Morsel.set",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.set()",
  "description": "キー、実値、符号化値を設定する。キーが予約キーの場合は属性として、それ以外はクッキーの名前と値として扱われる。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.set"
 },
 {
  "name": "http.cookies.Morsel.setdefault",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.setdefault()",
  "description": "キーが辞書に無ければ既定値で挿入し、そのキーの値を返す（辞書の setdefault と同じ振る舞い）。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.setdefault"
 },
 {
  "name": "http.cookies.Morsel.update",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.update()",
  "description": "辞書や反復可能オブジェクトのキーと値でこの Morsel を更新する（辞書の update と同じ振る舞い）。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.update"
 },
 {
  "name": "http.cookies.Morsel.value",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.value",
  "description": "クッキーの実値を表す読み取り専用プロパティ。",
  "example": "import http.cookies\nprint(http.cookies.SimpleCookie('a=1')['a'].value)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.value"
 },
 {
  "name": "http.cookies.Morsel.version",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.Morsel.version",
  "description": "クッキーの version 属性。Morsel の予約キーとして保持される値。",
  "example": "import http.cookies",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.Morsel.version"
 },
 {
  "name": "http.cookies.SimpleCookie",
  "category": "標準ライブラリ",
  "syntax": "http.cookies.SimpleCookie",
  "description": "クッキーの値として文字列を使う BaseCookie。辞書代入で値を設定すると組み込みの str() で文字列化する。",
  "example": "import http.cookies",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/http.cookies.html#http.cookies.SimpleCookie"
 }
];
