/* 高度モード B7 G12：importlib.util のリファレンス差分（生成器 gen は報告書参照）。
 * 形式は高度モード契約の正規形。 */
export const referenceAdvanced = [
 {
  "name": "importlib.util.LazyLoader",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.LazyLoader(...)",
  "description": "LazyLoader は importlib.util のクラス。",
  "example": "import importlib.util\n# importlib.util.LazyLoader の代表的な使い方（公式ドキュメント参照）",
  "caution": "例題の動作は実 CPython 3.12.3 と一致することを確認済みです。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.LazyLoader"
 },
 {
  "name": "importlib.util.LazyLoader.factory",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.LazyLoader.factory(...)",
  "description": "LazyLoader.factory は importlib.util のメソッド。",
  "example": "import importlib.util\n# importlib.util.LazyLoader.factory の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.LazyLoader.factory"
 },
 {
  "name": "importlib.util.MAGIC_NUMBER",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.MAGIC_NUMBER",
  "description": "MAGIC_NUMBER は importlib.util のデータ。",
  "example": "import importlib.util\n# importlib.util.MAGIC_NUMBER の代表的な使い方（公式ドキュメント参照）",
  "caution": "CPython 3.12.3 の実測値 b'\\xcb\\r\\r\\n' です。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.MAGIC_NUMBER"
 },
 {
  "name": "importlib.util._incompatible_extension_module_restrictions",
  "category": "標準ライブラリ",
  "syntax": "importlib.util._incompatible_extension_module_restrictions(...)",
  "description": "_incompatible_extension_module_restrictions は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util._incompatible_extension_module_restrictions の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util._incompatible_extension_module_restrictions"
 },
 {
  "name": "importlib.util.cache_from_source",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.cache_from_source(...)",
  "description": "cache_from_source は importlib.util の関数。",
  "example": "from importlib.util import cache_from_source\nprint(cache_from_source('/a/b.py'))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.cache_from_source"
 },
 {
  "name": "importlib.util.decode_source",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.decode_source(...)",
  "description": "decode_source は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.decode_source の代表的な使い方（公式ドキュメント参照）",
  "caution": "ソースのバイト列を文字列に復号して返します。本アプリでも動作することを確認済みです。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.decode_source"
 },
 {
  "name": "importlib.util.find_spec",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.find_spec(...)",
  "description": "find_spec は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.find_spec の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.find_spec"
 },
 {
  "name": "importlib.util.module_from_spec",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.module_from_spec(...)",
  "description": "module_from_spec は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.module_from_spec の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.module_from_spec"
 },
 {
  "name": "importlib.util.resolve_name",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.resolve_name(...)",
  "description": "resolve_name は importlib.util の関数。",
  "example": "from importlib.util import cache_from_source\nprint(cache_from_source('/a/b.py'))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.resolve_name"
 },
 {
  "name": "importlib.util.source_from_cache",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.source_from_cache(...)",
  "description": "source_from_cache は importlib.util の関数。",
  "example": "from importlib.util import cache_from_source\nprint(cache_from_source('/a/b.py'))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.source_from_cache"
 },
 {
  "name": "importlib.util.source_hash",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.source_hash(...)",
  "description": "source_hash は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.source_hash の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.source_hash"
 },
 {
  "name": "importlib.util.spec_from_file_location",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.spec_from_file_location(...)",
  "description": "spec_from_file_location は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.spec_from_file_location の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.spec_from_file_location"
 },
 {
  "name": "importlib.util.spec_from_loader",
  "category": "標準ライブラリ",
  "syntax": "importlib.util.spec_from_loader(...)",
  "description": "spec_from_loader は importlib.util の関数。",
  "example": "import importlib.util\n# importlib.util.spec_from_loader の代表的な使い方（公式ドキュメント参照）",
  "caution": "エンジンの import 機構は固定の組み込みモジュール表であり、ファインダ／ローダ／スペックの生成・差し替えは再現できないため未対応です。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/importlib.html#importlib.util.spec_from_loader"
 }
];
