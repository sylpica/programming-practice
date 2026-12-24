/* 高度モード B7 G10：urllib.robotparser のリファレンス差分（10件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "urllib.robotparser.RobotFileParser",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser",
  "description": "robots.txt を読み取り・解析し、クローラがURLを取得してよいかを判定するためのクラス。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.can_fetch",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.can_fetch()",
  "description": "解析済みの robots.txt の規則に基づき、指定したユーザエージェントがそのURLを取得してよいかを True／False で返す。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.can_fetch"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.crawl_delay",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.crawl_delay()",
  "description": "指定したユーザエージェントに対する Crawl-delay パラメータ（取得間隔の秒数）を返す。指定が無ければ None を返す。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.crawl_delay"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.modified",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.modified()",
  "description": "robots.txt を最後に取得した時刻を、現在時刻へ設定する。",
  "example": "import urllib.robotparser",
  "caution": "外部の robots.txt の取得・解析状態が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.modified"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.mtime",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.mtime()",
  "description": "robots.txt を最後に取得した時刻を返す。長く動き続けるクローラが、新しい robots.txt を確認する時期の判断に使う。",
  "example": "import urllib.robotparser",
  "caution": "外部の robots.txt の取得・解析状態が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.mtime"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.parse",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.parse()",
  "description": "robots.txt の内容を行の列として受け取り、解析して内部の規則として保持する。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.parse"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.read",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.read()",
  "description": "set_url で指定された robots.txt のURLを実際に読み取り、解析する。",
  "example": "import urllib.robotparser",
  "caution": "本アプリの高度モードでは未対応です。URL からの読み込み（ネットワーク）が前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.read"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.request_rate",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.request_rate()",
  "description": "指定したユーザエージェントに対する Request-rate パラメータを、(リクエスト数, 秒数) の名前付きタプルで返す。指定が無ければ None を返す。",
  "example": "import urllib.robotparser",
  "caution": "外部の robots.txt の取得・解析状態が前提のため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.request_rate"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.set_url",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.set_url()",
  "description": "読み取り対象の robots.txt のURLを設定する。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.set_url"
 },
 {
  "name": "urllib.robotparser.RobotFileParser.site_maps",
  "category": "標準ライブラリ",
  "syntax": "urllib.robotparser.RobotFileParser.site_maps()",
  "description": "robots.txt に宣言された Sitemap のURLの一覧を返す。宣言が無ければ None を返す。",
  "example": "import urllib.robotparser",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/urllib.robotparser.html#urllib.robotparser.RobotFileParser.site_maps"
 }
];
