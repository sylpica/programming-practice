/* 高度モード B7 G10：netrc のリファレンス差分（9件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "netrc.NetrcParseError",
  "category": "標準ライブラリ",
  "syntax": "netrc.NetrcParseError",
  "description": ".netrc ファイルの書式に問題があったときに送出される例外。問題の説明（msg）を持つ。",
  "example": "import netrc",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.NetrcParseError"
 },
 {
  "name": "netrc.NetrcParseError.filename",
  "category": "標準ライブラリ",
  "syntax": "netrc.NetrcParseError.filename",
  "description": "解析に失敗した .netrc ファイルの名前を保持する属性。例外の生成時に渡される。",
  "example": "import netrc",
  "caution": "ファイル解析時に生成される例外の属性で、解析基盤が無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.NetrcParseError.filename"
 },
 {
  "name": "netrc.NetrcParseError.lineno",
  "category": "標準ライブラリ",
  "syntax": "netrc.NetrcParseError.lineno",
  "description": "解析に失敗した箇所の行番号を保持する属性。例外の生成時に渡される。",
  "example": "import netrc",
  "caution": "ファイル解析時に生成される例外の属性で、解析基盤が無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.NetrcParseError.lineno"
 },
 {
  "name": "netrc.NetrcParseError.msg",
  "category": "標準ライブラリ",
  "syntax": "netrc.NetrcParseError.msg",
  "description": "解析失敗の内容を説明するメッセージを保持する属性。例外の生成時に渡される。",
  "example": "import netrc",
  "caution": "ファイル解析時に生成される例外の属性で、解析基盤が無いため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.NetrcParseError.msg"
 },
 {
  "name": "netrc.netrc",
  "category": "標準ライブラリ",
  "syntax": "netrc.netrc",
  "description": ".netrc ファイルを解析し、ホストごとの認証情報（ユーザ・パスワード等）を保持するクラス。",
  "example": "import netrc",
  "caution": "本アプリの高度モードでは未対応です。コンストラクタがファイルパス（~/.netrc）前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.netrc"
 },
 {
  "name": "netrc.netrc.__repr__",
  "category": "標準ライブラリ",
  "syntax": "netrc.netrc.__repr__()",
  "description": "保持している各ホストのエントリを .netrc 形式の文字列で表して返す。パスワードも伏せ字にされず、そのまま平文で含まれる。",
  "example": "import netrc",
  "caution": "本アプリの高度モードでは未対応です。コンストラクタがファイルパス（~/.netrc）前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.netrc.__repr__"
 },
 {
  "name": "netrc.netrc.authenticators",
  "category": "標準ライブラリ",
  "syntax": "netrc.netrc.authenticators()",
  "description": "指定したホストの (user, account, password) の組を返す。ホストが無ければ 'default' エントリを使い、それも無ければ None を返す。",
  "example": "import netrc",
  "caution": "本アプリの高度モードでは未対応です。コンストラクタがファイルパス（~/.netrc）前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.netrc.authenticators"
 },
 {
  "name": "netrc.netrc.hosts",
  "category": "標準ライブラリ",
  "syntax": "netrc.netrc.hosts",
  "description": "ホスト名から (user, account, password) の組への対応を保持する辞書属性。解析した .netrc の内容が入る。",
  "example": "import netrc",
  "caution": "本アプリの高度モードでは未対応です。コンストラクタがファイルパス（~/.netrc）前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.netrc.hosts"
 },
 {
  "name": "netrc.netrc.macros",
  "category": "標準ライブラリ",
  "syntax": "netrc.netrc.macros",
  "description": "マクロ名からマクロ定義（コマンド行のリスト）への対応を保持する辞書属性。.netrc の macdef で定義された内容が入る。",
  "example": "import netrc",
  "caution": "本アプリの高度モードでは未対応です。コンストラクタがファイルパス（~/.netrc）前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/netrc.html#netrc.netrc.macros"
 }
];
