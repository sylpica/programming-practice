/* 高度モード B7 G10：mimetypes のリファレンス差分（26件、生成＋分類は b7-g10 報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "mimetypes.MimeTypes",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes",
  "description": "ファイル名やURLの拡張子からMIMEタイプを推測するための対応表（データストア）を保持するクラス。mime.types形式のファイルから対応を読み込める。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes"
 },
 {
  "name": "mimetypes.MimeTypes.add_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.add_type()",
  "description": "MIMEタイプと拡張子の対応をこの対応表へ追加する。既知の拡張子では新しいタイプが旧いタイプを置き換え、既知のタイプでは拡張子が追加される。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.add_type"
 },
 {
  "name": "mimetypes.MimeTypes.encodings_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.encodings_map",
  "description": "拡張子からエンコーディング名への対応を保持する辞書（例：'.gz' → 'gzip'）。guess_type がエンコーディングを取り除く判定に使う。",
  "example": "import mimetypes\nprint(type(mimetypes.MimeTypes().encodings_map).__name__)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.encodings_map"
 },
 {
  "name": "mimetypes.MimeTypes.guess_all_extensions",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.guess_all_extensions()",
  "description": "MIMEタイプから、そのタイプに使われる拡張子の候補をすべてリストで返す（先頭のドットを含む）。候補が無ければ空リストを返す。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.guess_all_extensions"
 },
 {
  "name": "mimetypes.MimeTypes.guess_extension",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.guess_extension()",
  "description": "MIMEタイプからファイルの拡張子を1つ推測して返す（先頭のドットを含む）。推測できなければ None を返す。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.guess_extension"
 },
 {
  "name": "mimetypes.MimeTypes.guess_file_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.guess_file_type()",
  "description": "ファイルパスやURL、バイト列からMIMEタイプとエンコーディングの組を推測して返す。guess_type の後継として3.13で追加された関数に対応するメソッド。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.13 で追加）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.guess_file_type"
 },
 {
  "name": "mimetypes.MimeTypes.guess_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.guess_type()",
  "description": "ファイル名やURLの拡張子から、MIMEタイプとエンコーディングの組 (type, encoding) を推測して返す。推測できなければ (None, None) を返す。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.guess_type"
 },
 {
  "name": "mimetypes.MimeTypes.read",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.read()",
  "description": "mime.types形式のファイル（ファイル名で指定）を読み込み、この対応表へ対応を追加する。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です。初期化ファイル／レジストリの読み込みが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.read"
 },
 {
  "name": "mimetypes.MimeTypes.read_windows_registry",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.read_windows_registry()",
  "description": "WindowsレジストリからMIMEタイプと拡張子の対応を読み込み、この対応表へ追加する（Windows専用）。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です。初期化ファイル／レジストリの読み込みが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.read_windows_registry"
 },
 {
  "name": "mimetypes.MimeTypes.readfp",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.readfp()",
  "description": "mime.types形式の内容をファイルオブジェクトから読み込み、この対応表へ対応を追加する。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です。初期化ファイル／レジストリの読み込みが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.readfp"
 },
 {
  "name": "mimetypes.MimeTypes.suffix_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.suffix_map",
  "description": "圧縮形式の拡張子から展開後の拡張子への対応を保持する辞書（例：'.tgz' → '.tar.gz'）。guess_type が拡張子を正規化する際に使う。",
  "example": "import mimetypes\nprint(type(mimetypes.MimeTypes().suffix_map).__name__)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.suffix_map"
 },
 {
  "name": "mimetypes.MimeTypes.types_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.types_map",
  "description": "拡張子からMIMEタイプへの対応を保持する2つの辞書の組（タプル）。第1要素は厳密な対応、第2要素は一般的によく使われる対応。",
  "example": "import mimetypes\nprint(type(mimetypes.MimeTypes().types_map).__name__)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.types_map"
 },
 {
  "name": "mimetypes.MimeTypes.types_map_inv",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.MimeTypes.types_map_inv",
  "description": "MIMEタイプから拡張子のリストへの逆向きの対応を保持する2つの辞書の組（タプル）。types_map と対になる。",
  "example": "import mimetypes\nprint(type(mimetypes.MimeTypes().types_map_inv).__name__)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.MimeTypes.types_map_inv"
 },
 {
  "name": "mimetypes.add_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.add_type()",
  "description": "モジュール既定の対応表へ、MIMEタイプと拡張子の対応を追加する（MimeTypes.add_type のモジュールレベル版）。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.add_type"
 },
 {
  "name": "mimetypes.common_types",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.common_types",
  "description": "拡張子からMIMEタイプへの、一般的によく使われる対応を保持するモジュールレベルの辞書。types_map の第2要素の元になる。",
  "example": "import mimetypes\nprint(mimetypes.common_types)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.common_types"
 },
 {
  "name": "mimetypes.encodings_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.encodings_map",
  "description": "拡張子からエンコーディング名への対応を保持するモジュールレベルの辞書（例：'.gz' → 'gzip'）。",
  "example": "import mimetypes\nprint(mimetypes.encodings_map)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.encodings_map"
 },
 {
  "name": "mimetypes.guess_all_extensions",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.guess_all_extensions()",
  "description": "MIMEタイプから拡張子の候補をすべてリストで返す（モジュール既定の対応表を使う）。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.guess_all_extensions"
 },
 {
  "name": "mimetypes.guess_extension",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.guess_extension()",
  "description": "MIMEタイプからファイルの拡張子を1つ推測して返す（モジュール既定の対応表を使う）。推測できなければ None を返す。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.guess_extension"
 },
 {
  "name": "mimetypes.guess_file_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.guess_file_type()",
  "description": "ファイルパスやURL、バイト列からMIMEタイプとエンコーディングの組を推測して返す。guess_type の後継として3.13で追加された。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。3.13 で追加）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.guess_file_type"
 },
 {
  "name": "mimetypes.guess_type",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.guess_type()",
  "description": "ファイル名やURLの拡張子から、MIMEタイプとエンコーディングの組 (type, encoding) を推測して返す（モジュール既定の対応表を使う）。推測できなければ (None, None) を返す。",
  "example": "import mimetypes",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.guess_type"
 },
 {
  "name": "mimetypes.init",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.init()",
  "description": "モジュール既定の対応表を初期化する。引数で mime.types ファイルの場所を指定でき、省略時は既定の場所のファイルを読み込む。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です。初期化ファイル／レジストリの読み込みが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.init"
 },
 {
  "name": "mimetypes.inited",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.inited",
  "description": "モジュール既定の対応表が初期化済みかどうかを示す真理値。init() の実行後に True になる。",
  "example": "import mimetypes",
  "caution": "読み込み対象ファイルの一覧は実行環境で決まります。実走照合できないため未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.inited"
 },
 {
  "name": "mimetypes.knownfiles",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.knownfiles",
  "description": "既定で読み込み対象になる mime.types ファイルのパスの一覧（リスト）。",
  "example": "import mimetypes",
  "caution": "読み込み対象ファイルの一覧は実行環境で決まります。実走照合できないため未検証です。",
  "status": "unverified",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.knownfiles"
 },
 {
  "name": "mimetypes.read_mime_types",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.read_mime_types()",
  "description": "指定した mime.types ファイルを読み込み、拡張子からMIMEタイプへの対応辞書を作って返す。ファイルが無ければ None を返す。",
  "example": "import mimetypes",
  "caution": "本アプリの高度モードでは未対応です。初期化ファイル／レジストリの読み込みが前提のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.read_mime_types"
 },
 {
  "name": "mimetypes.suffix_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.suffix_map",
  "description": "圧縮形式の拡張子から展開後の拡張子への対応を保持するモジュールレベルの辞書（例：'.tgz' → '.tar.gz'）。",
  "example": "import mimetypes\nprint(mimetypes.suffix_map)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.suffix_map"
 },
 {
  "name": "mimetypes.types_map",
  "category": "標準ライブラリ",
  "syntax": "mimetypes.types_map",
  "description": "拡張子からMIMEタイプへの厳密な対応を保持するモジュールレベルの辞書。types_map の第1要素の元になる。",
  "example": "import mimetypes\nprint(mimetypes.types_map)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/mimetypes.html#mimetypes.types_map"
 }
];
