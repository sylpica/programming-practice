/* 高度モード B7 G8：linecache モジュールのリファレンス差分（全4件）。
 * 形式は高度モード契約（advanced-interface.md 第4章）の正規形。
 * 全件が新規収載（referenceAdvanced）。生成器：/tmp/g8gen/gen.py（作業用） */
export const referenceAdvanced = [
 {
  "name": "linecache.getline",
  "category": "標準ライブラリ",
  "syntax": "linecache.getline(...)",
  "description": "ソースファイルの行を扱う関数。",
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'line1\\nline2\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 2)))\nprint(repr(linecache.getline('m.py', 9)))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）上のファイルを対象にします。復号は UTF-8（BOM は除去）＋汎用改行のみで、符号化宣言による他コーデックの検出は再現しません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/linecache.html#linecache.getline",
 },
 {
  "name": "linecache.checkcache",
  "category": "標準ライブラリ",
  "syntax": "linecache.checkcache(...)",
  "description": "ソースファイルの行を扱う関数。",
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'v1\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 1)))\nfd = os.open('m.py', os.O_WRONLY | os.O_TRUNC)\nos.write(fd, b'version2\\n')\nos.close(fd)\nlinecache.checkcache()\nprint(repr(linecache.getline('m.py', 1)))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）上のファイルを対象にします。復号は UTF-8（BOM は除去）＋汎用改行のみで、符号化宣言による他コーデックの検出は再現しません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/linecache.html#linecache.checkcache",
 },
 {
  "name": "linecache.clearcache",
  "category": "標準ライブラリ",
  "syntax": "linecache.clearcache(...)",
  "description": "ソースファイルの行を扱う関数。",
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'v1\\n')\nos.close(fd)\nlinecache.getline('m.py', 1)\nlinecache.clearcache()\nfd = os.open('m.py', os.O_WRONLY | os.O_TRUNC)\nos.write(fd, b'version2\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 1)))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）上のファイルを対象にします。復号は UTF-8（BOM は除去）＋汎用改行のみで、符号化宣言による他コーデックの検出は再現しません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/linecache.html#linecache.clearcache",
 },
 {
  "name": "linecache.lazycache",
  "category": "標準ライブラリ",
  "syntax": "linecache.lazycache(...)",
  "description": "ソースファイルの行を扱う関数。",
  "example": "import linecache\nclass L:\n    def get_source(self, name):\n        return 'src1\\nsrc2\\n'\nprint(linecache.lazycache('mod_x', {'__name__': 'mod_x', '__loader__': L()}))\nprint(repr(linecache.getline('mod_x', 2)))\nprint(linecache.lazycache('mod_y', {}))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）上のファイルを対象にします。復号は UTF-8（BOM は除去）＋汎用改行のみで、符号化宣言による他コーデックの検出は再現しません。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/linecache.html#linecache.lazycache",
 },
];
export const referenceOverrides = [];
