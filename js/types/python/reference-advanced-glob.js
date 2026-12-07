/* 高度モード B7（G13）：glob のリファレンス（全4件）。
 * 形式は高度モード契約（advanced-interface.md 第4章）の正規形。
 * 生成器：/tmp/gen_ref_g13.py（G13 作業用） */
export const referenceAdvanced = [
 {
  "name": "glob.escape",
  "category": "標準ライブラリ",
  "syntax": "glob.escape(pathname)",
  "description": "特殊文字 (* ? [) をすべてエスケープし、リテラルにマッチするパターンを返す。POSIX では各特殊文字を [x] の形にする。",
  "example": "import glob\nprint(glob.escape('a*b?[x]'))",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/glob.html#glob.escape"
 },
 {
  "name": "glob.glob",
  "category": "標準ライブラリ",
  "syntax": "glob.glob(pathname, *, root_dir=None, dir_fd=None, recursive=False, include_hidden=False)",
  "description": "パターンにマッチするパス名のリストを返す。",
  "example": "import os, glob\nos.makedirs('g/s')\nfor p in ['g/a.txt', 'g/b.log', 'g/s/c.txt']:\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT)\n    os.close(fd)\nprint(sorted(glob.glob('g/*.txt')))\nprint(sorted(glob.glob('g/**', recursive=True)))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/glob.html#glob.glob"
 },
 {
  "name": "glob.iglob",
  "category": "標準ライブラリ",
  "syntax": "glob.iglob(pathname, *, ...)",
  "description": "glob と同じ結果をイテレータで返す。",
  "example": "import os, glob\nos.mkdir('g')\nfor p in ['g/a.txt', 'g/b.txt']:\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT)\n    os.close(fd)\nprint(sorted(glob.iglob('g/*.txt')))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/glob.html#glob.iglob"
 },
 {
  "name": "glob.translate",
  "category": "標準ライブラリ",
  "syntax": "glob.translate(pat, *, recursive=False, include_hidden=False, seps=None)",
  "description": "glob パターンを正規表現に変換する（3.13 追加）。変換自体は純粋な文字列処理。",
  "example": "import glob\nprint(glob.translate('**/*.txt', recursive=True, include_hidden=True, seps='/'))",
  "caution": "本アプリの高度モードでは未対応です（モデル対象の CPython 3.12.3 には存在しないため。glob.translate は Python 3.13 で追加された関数です）。",
  "status": "unsupported",
  "source": "https://docs.python.org/ja/3.15/library/glob.html#glob.translate"
 },
];
