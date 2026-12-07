/* 高度モード B7（G13）：filecmp のリファレンス（全22件）。
 * 形式は高度モード契約（advanced-interface.md 第4章）の正規形。
 * 生成器：/tmp/gen_ref_g13.py（G13 作業用） */
export const referenceAdvanced = [
 {
  "name": "filecmp.DEFAULT_IGNORES",
  "category": "標準ライブラリ",
  "syntax": "filecmp.DEFAULT_IGNORES",
  "description": "dircmp が既定で無視するファイル名のリスト（RCS, CVS, tags, .git, .hg, .bzr, _darcs, __pycache__）。",
  "example": "import filecmp\nprint(filecmp.DEFAULT_IGNORES)",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.DEFAULT_IGNORES"
 },
 {
  "name": "filecmp.clear_cache",
  "category": "標準ライブラリ",
  "syntax": "filecmp.clear_cache()",
  "description": "cmp の比較結果キャッシュをクリアする。",
  "example": "import filecmp\nprint(filecmp.clear_cache())",
  "caution": "",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.clear_cache"
 },
 {
  "name": "filecmp.cmp",
  "category": "標準ライブラリ",
  "syntax": "filecmp.cmp(f1, f2, shallow=True)",
  "description": "2 つのファイルを比較し、同じなら True。shallow=True では stat の署名だけで判定する。",
  "example": "import os, filecmp\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('a.txt', 'same')\nw('b.txt', 'same')\nw('c.txt', 'different!')\nprint(filecmp.cmp('a.txt', 'b.txt'))\nprint(filecmp.cmp('a.txt', 'c.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.cmp"
 },
 {
  "name": "filecmp.cmpfiles",
  "category": "標準ライブラリ",
  "syntax": "filecmp.cmpfiles(dir1, dir2, common, shallow=True)",
  "description": "共通ファイル群を比較し (一致, 不一致, エラー) の3つ組を返す。",
  "example": "import os, filecmp\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('a.txt', 'same')\nw('c.txt', 'different!')\nprint(filecmp.cmpfiles('.', '.', ['a.txt', 'c.txt', 'zz.txt']))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.cmpfiles"
 },
 {
  "name": "filecmp.dircmp",
  "category": "標準ライブラリ",
  "syntax": "dircmp(a, b, ignore=None, hide=None)",
  "description": "2 つのディレクトリを比較するクラス。構築は遅延で、各属性へのアクセス時に仮想 FS を走査する。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp"
 },
 {
  "name": "filecmp.dircmp.common",
  "category": "標準ライブラリ",
  "syntax": "dc.common",
  "description": "両方に存在する名前のリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.common"
 },
 {
  "name": "filecmp.dircmp.common_dirs",
  "category": "標準ライブラリ",
  "syntax": "dc.common_dirs",
  "description": "両方に存在するサブディレクトリのリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common_dirs))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.common_dirs"
 },
 {
  "name": "filecmp.dircmp.common_files",
  "category": "標準ライブラリ",
  "syntax": "dc.common_files",
  "description": "両方に存在するファイルのリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common_files))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.common_files"
 },
 {
  "name": "filecmp.dircmp.common_funny",
  "category": "標準ライブラリ",
  "syntax": "dc.common_funny",
  "description": "型が異なるなど比較できない共通名のリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.common_funny)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.common_funny"
 },
 {
  "name": "filecmp.dircmp.diff_files",
  "category": "標準ライブラリ",
  "syntax": "dc.diff_files",
  "description": "内容が異なる共通ファイルのリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.diff_files))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.diff_files"
 },
 {
  "name": "filecmp.dircmp.funny_files",
  "category": "標準ライブラリ",
  "syntax": "dc.funny_files",
  "description": "比較できなかった共通ファイルのリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.funny_files)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.funny_files"
 },
 {
  "name": "filecmp.dircmp.left",
  "category": "標準ライブラリ",
  "syntax": "dc.left",
  "description": "左ディレクトリのパス。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.left)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.left"
 },
 {
  "name": "filecmp.dircmp.left_list",
  "category": "標準ライブラリ",
  "syntax": "dc.left_list",
  "description": "左ディレクトリのフィルタ済みリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.left_list))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.left_list"
 },
 {
  "name": "filecmp.dircmp.left_only",
  "category": "標準ライブラリ",
  "syntax": "dc.left_only",
  "description": "左にだけ存在する名前のリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.left_only))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.left_only"
 },
 {
  "name": "filecmp.dircmp.report",
  "category": "標準ライブラリ",
  "syntax": "dc.report()",
  "description": "比較結果を出力する。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report()",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.report"
 },
 {
  "name": "filecmp.dircmp.report_full_closure",
  "category": "標準ライブラリ",
  "syntax": "dc.report_full_closure()",
  "description": "サブディレクトリを含む比較結果を出力する。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report_full_closure()",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.report_full_closure"
 },
 {
  "name": "filecmp.dircmp.report_partial_closure",
  "category": "標準ライブラリ",
  "syntax": "dc.report_partial_closure()",
  "description": "直下のサブディレクトリまでの比較結果を出力する。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report_partial_closure()",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.report_partial_closure"
 },
 {
  "name": "filecmp.dircmp.right",
  "category": "標準ライブラリ",
  "syntax": "dc.right",
  "description": "右ディレクトリのパス。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.right)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.right"
 },
 {
  "name": "filecmp.dircmp.right_list",
  "category": "標準ライブラリ",
  "syntax": "dc.right_list",
  "description": "右ディレクトリのフィルタ済みリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.right_list))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.right_list"
 },
 {
  "name": "filecmp.dircmp.right_only",
  "category": "標準ライブラリ",
  "syntax": "dc.right_only",
  "description": "右にだけ存在する名前のリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.right_only))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.right_only"
 },
 {
  "name": "filecmp.dircmp.same_files",
  "category": "標準ライブラリ",
  "syntax": "dc.same_files",
  "description": "内容が同じ共通ファイルのリスト。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.same_files))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.same_files"
 },
 {
  "name": "filecmp.dircmp.subdirs",
  "category": "標準ライブラリ",
  "syntax": "dc.subdirs",
  "description": "共通サブディレクトリ名 → dircmp の辞書。",
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.subdirs))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/ja/3.15/library/filecmp.html#filecmp.dircmp.subdirs"
 },
];
