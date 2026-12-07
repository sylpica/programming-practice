/* 高度モード B7 Uチーム：未対応モジュールのリファレンス差分（u-os、全596件）。
 * 形式は高度モード契約（advanced-interface.md 第4章）の正規形。全件 status 'unsupported'。
 * example は原則省略（捏造防止のため公式例のみ許容する方針で、本群では入れない）。
 * 生成器：work/adv-b7-tools/gen-ref-unsupported.py
 * E10（2026-11-19）：596件中400件を対応化（仮想FSモデル＋実測値。報告書 docs/audit/EXP-E10-PYTHON-U.md）。残置196件は理由を項目ごとに具体化。 */
export const referenceAdvanced = [
 {
  "name": "os.AT_NO_AUTOMOUNT",
  "category": "標準ライブラリ",
  "syntax": "os.AT_NO_AUTOMOUNT",
  "description": "os のデータ AT_NO_AUTOMOUNT（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.AT_NO_AUTOMOUNT)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.AT_STATX_DONT_SYNC",
  "category": "標準ライブラリ",
  "syntax": "os.AT_STATX_DONT_SYNC",
  "description": "os のデータ AT_STATX_DONT_SYNC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.AT_STATX_DONT_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.AT_STATX_FORCE_SYNC",
  "category": "標準ライブラリ",
  "syntax": "os.AT_STATX_FORCE_SYNC",
  "description": "os のデータ AT_STATX_FORCE_SYNC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.AT_STATX_FORCE_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.AT_STATX_SYNC_AS_STAT",
  "category": "標準ライブラリ",
  "syntax": "os.AT_STATX_SYNC_AS_STAT",
  "description": "os のデータ AT_STATX_SYNC_AS_STAT（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.AT_STATX_SYNC_AS_STAT)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_CONTINUED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_CONTINUED",
  "description": "os の定数 CLD_CONTINUED（値は 6）。",
  "example": "import os\nprint(os.CLD_CONTINUED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_DUMPED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_DUMPED",
  "description": "os の定数 CLD_DUMPED（値は 3）。",
  "example": "import os\nprint(os.CLD_DUMPED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_EXITED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_EXITED",
  "description": "os の定数 CLD_EXITED（値は 1）。",
  "example": "import os\nprint(os.CLD_EXITED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_KILLED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_KILLED",
  "description": "os の定数 CLD_KILLED（値は 2）。",
  "example": "import os\nprint(os.CLD_KILLED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_STOPPED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_STOPPED",
  "description": "os の定数 CLD_STOPPED（値は 5）。",
  "example": "import os\nprint(os.CLD_STOPPED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLD_TRAPPED",
  "category": "標準ライブラリ",
  "syntax": "os.CLD_TRAPPED",
  "description": "os の定数 CLD_TRAPPED（値は 4）。",
  "example": "import os\nprint(os.CLD_TRAPPED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_FILES",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_FILES",
  "description": "os の定数 CLONE_FILES（値は 1024）。",
  "example": "import os\nprint(os.CLONE_FILES)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_FS",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_FS",
  "description": "os の定数 CLONE_FS（値は 512）。",
  "example": "import os\nprint(os.CLONE_FS)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWCGROUP",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWCGROUP",
  "description": "os の定数 CLONE_NEWCGROUP（値は 33554432）。",
  "example": "import os\nprint(os.CLONE_NEWCGROUP)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWIPC",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWIPC",
  "description": "os の定数 CLONE_NEWIPC（値は 134217728）。",
  "example": "import os\nprint(os.CLONE_NEWIPC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWNET",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWNET",
  "description": "os の定数 CLONE_NEWNET（値は 1073741824）。",
  "example": "import os\nprint(os.CLONE_NEWNET)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWNS",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWNS",
  "description": "os の定数 CLONE_NEWNS（値は 131072）。",
  "example": "import os\nprint(os.CLONE_NEWNS)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWPID",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWPID",
  "description": "os の定数 CLONE_NEWPID（値は 536870912）。",
  "example": "import os\nprint(os.CLONE_NEWPID)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWTIME",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWTIME",
  "description": "os の定数 CLONE_NEWTIME（値は 128）。",
  "example": "import os\nprint(os.CLONE_NEWTIME)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWUSER",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWUSER",
  "description": "os の定数 CLONE_NEWUSER（値は 268435456）。",
  "example": "import os\nprint(os.CLONE_NEWUSER)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_NEWUTS",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_NEWUTS",
  "description": "os の定数 CLONE_NEWUTS（値は 67108864）。",
  "example": "import os\nprint(os.CLONE_NEWUTS)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_SIGHAND",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_SIGHAND",
  "description": "os の定数 CLONE_SIGHAND（値は 2048）。",
  "example": "import os\nprint(os.CLONE_SIGHAND)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_SYSVSEM",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_SYSVSEM",
  "description": "os の定数 CLONE_SYSVSEM（値は 262144）。",
  "example": "import os\nprint(os.CLONE_SYSVSEM)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_THREAD",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_THREAD",
  "description": "os の定数 CLONE_THREAD（値は 65536）。",
  "example": "import os\nprint(os.CLONE_THREAD)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.CLONE_VM",
  "category": "標準ライブラリ",
  "syntax": "os.CLONE_VM",
  "description": "os の定数 CLONE_VM（値は 256）。",
  "example": "import os\nprint(os.CLONE_VM)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry",
  "description": "os.scandir() が返すディレクトリ項目のクラス。直接は構築できない。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(repr(entry))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.inode",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.inode(...)",
  "description": "項目の inode 番号を返す。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.inode() > 0)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.is_dir",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.is_dir(...)",
  "description": "項目がディレクトリかを返す。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_dir())",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.is_file",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.is_file(...)",
  "description": "項目が通常ファイルかを返す。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_file())",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.is_junction",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.is_junction(...)",
  "description": "項目がジャンクションかを返す（POSIX では常に False）。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_junction())",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.is_symlink",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.is_symlink(...)",
  "description": "項目がシンボリックリンクかを返す（モデルにはリンクが無いため常に False）。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_symlink())",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.name",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.name",
  "description": "DirEntry の属性 name（項目の名前）。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.name)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.path",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.path",
  "description": "DirEntry の属性 path（scandir に渡したパスと結合したパス）。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.path)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.DirEntry.stat",
  "category": "標準ライブラリ",
  "syntax": "os.DirEntry.stat(...)",
  "description": "項目のステータス情報を返す。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.stat().st_size)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EFD_CLOEXEC",
  "category": "標準ライブラリ",
  "syntax": "os.EFD_CLOEXEC",
  "description": "os の定数 EFD_CLOEXEC（値は 524288）。",
  "example": "import os\nprint(os.EFD_CLOEXEC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EFD_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.EFD_NONBLOCK",
  "description": "os の定数 EFD_NONBLOCK（値は 2048）。",
  "example": "import os\nprint(os.EFD_NONBLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EFD_SEMAPHORE",
  "category": "標準ライブラリ",
  "syntax": "os.EFD_SEMAPHORE",
  "description": "os の定数 EFD_SEMAPHORE（値は 1）。",
  "example": "import os\nprint(os.EFD_SEMAPHORE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_CANTCREAT",
  "category": "標準ライブラリ",
  "syntax": "os.EX_CANTCREAT",
  "description": "os の定数 EX_CANTCREAT（値は 73）。",
  "example": "import os\nprint(os.EX_CANTCREAT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_CONFIG",
  "category": "標準ライブラリ",
  "syntax": "os.EX_CONFIG",
  "description": "os の定数 EX_CONFIG（値は 78）。",
  "example": "import os\nprint(os.EX_CONFIG)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_DATAERR",
  "category": "標準ライブラリ",
  "syntax": "os.EX_DATAERR",
  "description": "os の定数 EX_DATAERR（値は 65）。",
  "example": "import os\nprint(os.EX_DATAERR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_IOERR",
  "category": "標準ライブラリ",
  "syntax": "os.EX_IOERR",
  "description": "os の定数 EX_IOERR（値は 74）。",
  "example": "import os\nprint(os.EX_IOERR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_NOHOST",
  "category": "標準ライブラリ",
  "syntax": "os.EX_NOHOST",
  "description": "os の定数 EX_NOHOST（値は 68）。",
  "example": "import os\nprint(os.EX_NOHOST)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_NOINPUT",
  "category": "標準ライブラリ",
  "syntax": "os.EX_NOINPUT",
  "description": "os の定数 EX_NOINPUT（値は 66）。",
  "example": "import os\nprint(os.EX_NOINPUT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_NOPERM",
  "category": "標準ライブラリ",
  "syntax": "os.EX_NOPERM",
  "description": "os の定数 EX_NOPERM（値は 77）。",
  "example": "import os\nprint(os.EX_NOPERM)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_NOTFOUND",
  "category": "標準ライブラリ",
  "syntax": "os.EX_NOTFOUND",
  "description": "os のデータ EX_NOTFOUND（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.EX_NOTFOUND)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_NOUSER",
  "category": "標準ライブラリ",
  "syntax": "os.EX_NOUSER",
  "description": "os の定数 EX_NOUSER（値は 67）。",
  "example": "import os\nprint(os.EX_NOUSER)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_OK",
  "category": "標準ライブラリ",
  "syntax": "os.EX_OK",
  "description": "os の定数 EX_OK（値は 0）。",
  "example": "import os\nprint(os.EX_OK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_OSERR",
  "category": "標準ライブラリ",
  "syntax": "os.EX_OSERR",
  "description": "os の定数 EX_OSERR（値は 71）。",
  "example": "import os\nprint(os.EX_OSERR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_OSFILE",
  "category": "標準ライブラリ",
  "syntax": "os.EX_OSFILE",
  "description": "os の定数 EX_OSFILE（値は 72）。",
  "example": "import os\nprint(os.EX_OSFILE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_PROTOCOL",
  "category": "標準ライブラリ",
  "syntax": "os.EX_PROTOCOL",
  "description": "os の定数 EX_PROTOCOL（値は 76）。",
  "example": "import os\nprint(os.EX_PROTOCOL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_SOFTWARE",
  "category": "標準ライブラリ",
  "syntax": "os.EX_SOFTWARE",
  "description": "os の定数 EX_SOFTWARE（値は 70）。",
  "example": "import os\nprint(os.EX_SOFTWARE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_TEMPFAIL",
  "category": "標準ライブラリ",
  "syntax": "os.EX_TEMPFAIL",
  "description": "os の定数 EX_TEMPFAIL（値は 75）。",
  "example": "import os\nprint(os.EX_TEMPFAIL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_UNAVAILABLE",
  "category": "標準ライブラリ",
  "syntax": "os.EX_UNAVAILABLE",
  "description": "os の定数 EX_UNAVAILABLE（値は 69）。",
  "example": "import os\nprint(os.EX_UNAVAILABLE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.EX_USAGE",
  "category": "標準ライブラリ",
  "syntax": "os.EX_USAGE",
  "description": "os の定数 EX_USAGE（値は 64）。",
  "example": "import os\nprint(os.EX_USAGE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.F_LOCK",
  "category": "標準ライブラリ",
  "syntax": "os.F_LOCK",
  "description": "os の定数 F_LOCK（値は 1）。",
  "example": "import os\nprint(os.F_LOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.F_OK",
  "category": "標準ライブラリ",
  "syntax": "os.F_OK",
  "description": "os の定数 F_OK（値は 0）。",
  "example": "import os\nprint(os.F_OK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.F_TEST",
  "category": "標準ライブラリ",
  "syntax": "os.F_TEST",
  "description": "os の定数 F_TEST（値は 3）。",
  "example": "import os\nprint(os.F_TEST)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.F_TLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.F_TLOCK",
  "description": "os の定数 F_TLOCK（値は 2）。",
  "example": "import os\nprint(os.F_TLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.F_ULOCK",
  "category": "標準ライブラリ",
  "syntax": "os.F_ULOCK",
  "description": "os の定数 F_ULOCK（値は 0）。",
  "example": "import os\nprint(os.F_ULOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.GRND_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.GRND_NONBLOCK",
  "description": "os の定数 GRND_NONBLOCK（値は 1）。",
  "example": "import os\nprint(os.GRND_NONBLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.GRND_RANDOM",
  "category": "標準ライブラリ",
  "syntax": "os.GRND_RANDOM",
  "description": "os の定数 GRND_RANDOM（値は 2）。",
  "example": "import os\nprint(os.GRND_RANDOM)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_ALLOW_SEALING",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_ALLOW_SEALING",
  "description": "os の定数 MFD_ALLOW_SEALING（値は 2）。",
  "example": "import os\nprint(os.MFD_ALLOW_SEALING)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_CLOEXEC",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_CLOEXEC",
  "description": "os の定数 MFD_CLOEXEC（値は 1）。",
  "example": "import os\nprint(os.MFD_CLOEXEC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGETLB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGETLB",
  "description": "os の定数 MFD_HUGETLB（値は 4）。",
  "example": "import os\nprint(os.MFD_HUGETLB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_16GB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_16GB",
  "description": "os の定数 MFD_HUGE_16GB（値は 2281701376）。",
  "example": "import os\nprint(os.MFD_HUGE_16GB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_16MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_16MB",
  "description": "os の定数 MFD_HUGE_16MB（値は 1610612736）。",
  "example": "import os\nprint(os.MFD_HUGE_16MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_1GB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_1GB",
  "description": "os の定数 MFD_HUGE_1GB（値は 2013265920）。",
  "example": "import os\nprint(os.MFD_HUGE_1GB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_1MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_1MB",
  "description": "os の定数 MFD_HUGE_1MB（値は 1342177280）。",
  "example": "import os\nprint(os.MFD_HUGE_1MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_256MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_256MB",
  "description": "os の定数 MFD_HUGE_256MB（値は 1879048192）。",
  "example": "import os\nprint(os.MFD_HUGE_256MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_2GB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_2GB",
  "description": "os の定数 MFD_HUGE_2GB（値は 2080374784）。",
  "example": "import os\nprint(os.MFD_HUGE_2GB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_2MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_2MB",
  "description": "os の定数 MFD_HUGE_2MB（値は 1409286144）。",
  "example": "import os\nprint(os.MFD_HUGE_2MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_32MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_32MB",
  "description": "os の定数 MFD_HUGE_32MB（値は 1677721600）。",
  "example": "import os\nprint(os.MFD_HUGE_32MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_512KB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_512KB",
  "description": "os の定数 MFD_HUGE_512KB（値は 1275068416）。",
  "example": "import os\nprint(os.MFD_HUGE_512KB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_512MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_512MB",
  "description": "os の定数 MFD_HUGE_512MB（値は 1946157056）。",
  "example": "import os\nprint(os.MFD_HUGE_512MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_64KB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_64KB",
  "description": "os の定数 MFD_HUGE_64KB（値は 1073741824）。",
  "example": "import os\nprint(os.MFD_HUGE_64KB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_8MB",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_8MB",
  "description": "os の定数 MFD_HUGE_8MB（値は 1543503872）。",
  "example": "import os\nprint(os.MFD_HUGE_8MB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_MASK",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_MASK",
  "description": "os の定数 MFD_HUGE_MASK（値は 63）。",
  "example": "import os\nprint(os.MFD_HUGE_MASK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.MFD_HUGE_SHIFT",
  "category": "標準ライブラリ",
  "syntax": "os.MFD_HUGE_SHIFT",
  "description": "os の定数 MFD_HUGE_SHIFT（値は 26）。",
  "example": "import os\nprint(os.MFD_HUGE_SHIFT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.NODEV",
  "category": "標準ライブラリ",
  "syntax": "os.NODEV",
  "description": "os のデータ NODEV（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.NODEV)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_APPEND",
  "category": "標準ライブラリ",
  "syntax": "os.O_APPEND",
  "description": "os の定数 O_APPEND（値は 1024）。",
  "example": "import os\nprint(os.O_APPEND)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_ASYNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_ASYNC",
  "description": "os の定数 O_ASYNC（値は 8192）。",
  "example": "import os\nprint(os.O_ASYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_BINARY",
  "category": "標準ライブラリ",
  "syntax": "os.O_BINARY",
  "description": "os のデータ O_BINARY（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_BINARY)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_CLOEXEC",
  "category": "標準ライブラリ",
  "syntax": "os.O_CLOEXEC",
  "description": "os の定数 O_CLOEXEC（値は 524288）。",
  "example": "import os\nprint(os.O_CLOEXEC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_CREAT",
  "category": "標準ライブラリ",
  "syntax": "os.O_CREAT",
  "description": "os の定数 O_CREAT（値は 64）。",
  "example": "import os\nprint(os.O_CREAT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_DIRECT",
  "category": "標準ライブラリ",
  "syntax": "os.O_DIRECT",
  "description": "os の定数 O_DIRECT（値は 16384）。",
  "example": "import os\nprint(os.O_DIRECT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_DIRECTORY",
  "category": "標準ライブラリ",
  "syntax": "os.O_DIRECTORY",
  "description": "os の定数 O_DIRECTORY（値は 65536）。",
  "example": "import os\nprint(os.O_DIRECTORY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_DSYNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_DSYNC",
  "description": "os の定数 O_DSYNC（値は 4096）。",
  "example": "import os\nprint(os.O_DSYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_EVTONLY",
  "category": "標準ライブラリ",
  "syntax": "os.O_EVTONLY",
  "description": "os のデータ O_EVTONLY（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_EVTONLY)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_EXCL",
  "category": "標準ライブラリ",
  "syntax": "os.O_EXCL",
  "description": "os の定数 O_EXCL（値は 128）。",
  "example": "import os\nprint(os.O_EXCL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_EXLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.O_EXLOCK",
  "description": "os のデータ O_EXLOCK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_EXLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_FSYNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_FSYNC",
  "description": "os の定数 O_FSYNC（値は 1052672）。",
  "example": "import os\nprint(os.O_FSYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NDELAY",
  "category": "標準ライブラリ",
  "syntax": "os.O_NDELAY",
  "description": "os の定数 O_NDELAY（値は 2048）。",
  "example": "import os\nprint(os.O_NDELAY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NOATIME",
  "category": "標準ライブラリ",
  "syntax": "os.O_NOATIME",
  "description": "os の定数 O_NOATIME（値は 262144）。",
  "example": "import os\nprint(os.O_NOATIME)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NOCTTY",
  "category": "標準ライブラリ",
  "syntax": "os.O_NOCTTY",
  "description": "os の定数 O_NOCTTY（値は 256）。",
  "example": "import os\nprint(os.O_NOCTTY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NOFOLLOW",
  "category": "標準ライブラリ",
  "syntax": "os.O_NOFOLLOW",
  "description": "os の定数 O_NOFOLLOW（値は 131072）。",
  "example": "import os\nprint(os.O_NOFOLLOW)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NOFOLLOW_ANY",
  "category": "標準ライブラリ",
  "syntax": "os.O_NOFOLLOW_ANY",
  "description": "os のデータ O_NOFOLLOW_ANY（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_NOFOLLOW_ANY)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NOINHERIT",
  "category": "標準ライブラリ",
  "syntax": "os.O_NOINHERIT",
  "description": "os のデータ O_NOINHERIT（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_NOINHERIT)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.O_NONBLOCK",
  "description": "os の定数 O_NONBLOCK（値は 2048）。",
  "example": "import os\nprint(os.O_NONBLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_PATH",
  "category": "標準ライブラリ",
  "syntax": "os.O_PATH",
  "description": "os の定数 O_PATH（値は 2097152）。",
  "example": "import os\nprint(os.O_PATH)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_RANDOM",
  "category": "標準ライブラリ",
  "syntax": "os.O_RANDOM",
  "description": "os のデータ O_RANDOM（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_RANDOM)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_RDONLY",
  "category": "標準ライブラリ",
  "syntax": "os.O_RDONLY",
  "description": "os の定数 O_RDONLY（値は 0）。",
  "example": "import os\nprint(os.O_RDONLY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_RDWR",
  "category": "標準ライブラリ",
  "syntax": "os.O_RDWR",
  "description": "os の定数 O_RDWR（値は 2）。",
  "example": "import os\nprint(os.O_RDWR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_RSYNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_RSYNC",
  "description": "os の定数 O_RSYNC（値は 1052672）。",
  "example": "import os\nprint(os.O_RSYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_SEQUENTIAL",
  "category": "標準ライブラリ",
  "syntax": "os.O_SEQUENTIAL",
  "description": "os のデータ O_SEQUENTIAL（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_SEQUENTIAL)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_SHLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.O_SHLOCK",
  "description": "os のデータ O_SHLOCK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_SHLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_SHORT_LIVED",
  "category": "標準ライブラリ",
  "syntax": "os.O_SHORT_LIVED",
  "description": "os のデータ O_SHORT_LIVED（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_SHORT_LIVED)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_SYMLINK",
  "category": "標準ライブラリ",
  "syntax": "os.O_SYMLINK",
  "description": "os のデータ O_SYMLINK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_SYMLINK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_SYNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_SYNC",
  "description": "os の定数 O_SYNC（値は 1052672）。",
  "example": "import os\nprint(os.O_SYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_TEMPORARY",
  "category": "標準ライブラリ",
  "syntax": "os.O_TEMPORARY",
  "description": "os のデータ O_TEMPORARY（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_TEMPORARY)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_TEXT",
  "category": "標準ライブラリ",
  "syntax": "os.O_TEXT",
  "description": "os のデータ O_TEXT（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.O_TEXT)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_TMPFILE",
  "category": "標準ライブラリ",
  "syntax": "os.O_TMPFILE",
  "description": "os の定数 O_TMPFILE（値は 4259840）。",
  "example": "import os\nprint(os.O_TMPFILE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_TRUNC",
  "category": "標準ライブラリ",
  "syntax": "os.O_TRUNC",
  "description": "os の定数 O_TRUNC（値は 512）。",
  "example": "import os\nprint(os.O_TRUNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.O_WRONLY",
  "category": "標準ライブラリ",
  "syntax": "os.O_WRONLY",
  "description": "os の定数 O_WRONLY（値は 1）。",
  "example": "import os\nprint(os.O_WRONLY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PIDFD_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.PIDFD_NONBLOCK",
  "description": "os のデータ PIDFD_NONBLOCK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.PIDFD_NONBLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_DONTNEED",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_DONTNEED",
  "description": "os の定数 POSIX_FADV_DONTNEED（値は 4）。",
  "example": "import os\nprint(os.POSIX_FADV_DONTNEED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_NOREUSE",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_NOREUSE",
  "description": "os の定数 POSIX_FADV_NOREUSE（値は 5）。",
  "example": "import os\nprint(os.POSIX_FADV_NOREUSE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_NORMAL",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_NORMAL",
  "description": "os の定数 POSIX_FADV_NORMAL（値は 0）。",
  "example": "import os\nprint(os.POSIX_FADV_NORMAL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_RANDOM",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_RANDOM",
  "description": "os の定数 POSIX_FADV_RANDOM（値は 1）。",
  "example": "import os\nprint(os.POSIX_FADV_RANDOM)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_SEQUENTIAL",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_SEQUENTIAL",
  "description": "os の定数 POSIX_FADV_SEQUENTIAL（値は 2）。",
  "example": "import os\nprint(os.POSIX_FADV_SEQUENTIAL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_FADV_WILLNEED",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_FADV_WILLNEED",
  "description": "os の定数 POSIX_FADV_WILLNEED（値は 3）。",
  "example": "import os\nprint(os.POSIX_FADV_WILLNEED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_SPAWN_CLOSE",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_SPAWN_CLOSE",
  "description": "os の定数 POSIX_SPAWN_CLOSE（値は 1）。",
  "example": "import os\nprint(os.POSIX_SPAWN_CLOSE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_SPAWN_CLOSEFROM",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_SPAWN_CLOSEFROM",
  "description": "os のデータ POSIX_SPAWN_CLOSEFROM（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.POSIX_SPAWN_CLOSEFROM)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_SPAWN_DUP2",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_SPAWN_DUP2",
  "description": "os の定数 POSIX_SPAWN_DUP2（値は 2）。",
  "example": "import os\nprint(os.POSIX_SPAWN_DUP2)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.POSIX_SPAWN_OPEN",
  "category": "標準ライブラリ",
  "syntax": "os.POSIX_SPAWN_OPEN",
  "description": "os の定数 POSIX_SPAWN_OPEN（値は 0）。",
  "example": "import os\nprint(os.POSIX_SPAWN_OPEN)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_DARWIN_BG",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_DARWIN_BG",
  "description": "os のデータ PRIO_DARWIN_BG（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_BG)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_DARWIN_NONUI",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_DARWIN_NONUI",
  "description": "os のデータ PRIO_DARWIN_NONUI（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_NONUI)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_DARWIN_PROCESS",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_DARWIN_PROCESS",
  "description": "os のデータ PRIO_DARWIN_PROCESS（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_PROCESS)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_DARWIN_THREAD",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_DARWIN_THREAD",
  "description": "os のデータ PRIO_DARWIN_THREAD（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_THREAD)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_PGRP",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_PGRP",
  "description": "os の定数 PRIO_PGRP（値は 1）。",
  "example": "import os\nprint(os.PRIO_PGRP)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_PROCESS",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_PROCESS",
  "description": "os の定数 PRIO_PROCESS（値は 0）。",
  "example": "import os\nprint(os.PRIO_PROCESS)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PRIO_USER",
  "category": "標準ライブラリ",
  "syntax": "os.PRIO_USER",
  "description": "os の定数 PRIO_USER（値は 2）。",
  "example": "import os\nprint(os.PRIO_USER)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_ALL",
  "category": "標準ライブラリ",
  "syntax": "os.P_ALL",
  "description": "os の定数 P_ALL（値は 0）。",
  "example": "import os\nprint(os.P_ALL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_DETACH",
  "category": "標準ライブラリ",
  "syntax": "os.P_DETACH",
  "description": "os のデータ P_DETACH（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.P_DETACH)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_NOWAIT",
  "category": "標準ライブラリ",
  "syntax": "os.P_NOWAIT",
  "description": "os の定数 P_NOWAIT（値は 1）。",
  "example": "import os\nprint(os.P_NOWAIT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_NOWAITO",
  "category": "標準ライブラリ",
  "syntax": "os.P_NOWAITO",
  "description": "os の定数 P_NOWAITO（値は 1）。",
  "example": "import os\nprint(os.P_NOWAITO)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_OVERLAY",
  "category": "標準ライブラリ",
  "syntax": "os.P_OVERLAY",
  "description": "os のデータ P_OVERLAY（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.P_OVERLAY)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_PGID",
  "category": "標準ライブラリ",
  "syntax": "os.P_PGID",
  "description": "os の定数 P_PGID（値は 2）。",
  "example": "import os\nprint(os.P_PGID)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_PID",
  "category": "標準ライブラリ",
  "syntax": "os.P_PID",
  "description": "os の定数 P_PID（値は 1）。",
  "example": "import os\nprint(os.P_PID)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_PIDFD",
  "category": "標準ライブラリ",
  "syntax": "os.P_PIDFD",
  "description": "os の定数 P_PIDFD（値は 3）。",
  "example": "import os\nprint(os.P_PIDFD)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.P_WAIT",
  "category": "標準ライブラリ",
  "syntax": "os.P_WAIT",
  "description": "os の定数 P_WAIT（値は 0）。",
  "example": "import os\nprint(os.P_WAIT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PathLike",
  "category": "標準ライブラリ",
  "syntax": "os.PathLike",
  "description": "パスを表すオブジェクトのための抽象基底クラス。__fspath__() を実装したサブクラスは os.fspath() 等で使える。",
  "example": "import os\ntry:\n    os.PathLike()\nexcept TypeError:\n    print('TypeError')",
  "caution": "抽象クラスのため直接は構築できません（実物どおり TypeError）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.PathLike.__fspath__",
  "category": "標準ライブラリ",
  "syntax": "os.PathLike.__fspath__(...)",
  "description": "os.PathLike.__fspath__ は os のメソッドです。",
  "caution": "本アプリの高度モードでは未対応です。標準ライブラリのクラスを基底にする継承自体が本エンジンでは未対応で、基底メソッド単体では到達できないため（os.fspath 自体は対応しています）。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_DEEPBIND",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_DEEPBIND",
  "description": "os の定数 RTLD_DEEPBIND（値は 8）。",
  "example": "import os\nprint(os.RTLD_DEEPBIND)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_GLOBAL",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_GLOBAL",
  "description": "os の定数 RTLD_GLOBAL（値は 256）。",
  "example": "import os\nprint(os.RTLD_GLOBAL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_LAZY",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_LAZY",
  "description": "os の定数 RTLD_LAZY（値は 1）。",
  "example": "import os\nprint(os.RTLD_LAZY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_LOCAL",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_LOCAL",
  "description": "os の定数 RTLD_LOCAL（値は 0）。",
  "example": "import os\nprint(os.RTLD_LOCAL)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_NODELETE",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_NODELETE",
  "description": "os の定数 RTLD_NODELETE（値は 4096）。",
  "example": "import os\nprint(os.RTLD_NODELETE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_NOLOAD",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_NOLOAD",
  "description": "os の定数 RTLD_NOLOAD（値は 4）。",
  "example": "import os\nprint(os.RTLD_NOLOAD)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RTLD_NOW",
  "category": "標準ライブラリ",
  "syntax": "os.RTLD_NOW",
  "description": "os の定数 RTLD_NOW（値は 2）。",
  "example": "import os\nprint(os.RTLD_NOW)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_APPEND",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_APPEND",
  "description": "os の定数 RWF_APPEND（値は 16）。",
  "example": "import os\nprint(os.RWF_APPEND)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_ATOMIC",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_ATOMIC",
  "description": "os のデータ RWF_ATOMIC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.RWF_ATOMIC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_DONTCACHE",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_DONTCACHE",
  "description": "os のデータ RWF_DONTCACHE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.RWF_DONTCACHE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_DSYNC",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_DSYNC",
  "description": "os の定数 RWF_DSYNC（値は 2）。",
  "example": "import os\nprint(os.RWF_DSYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_HIPRI",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_HIPRI",
  "description": "os の定数 RWF_HIPRI（値は 1）。",
  "example": "import os\nprint(os.RWF_HIPRI)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_NOWAIT",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_NOWAIT",
  "description": "os の定数 RWF_NOWAIT（値は 8）。",
  "example": "import os\nprint(os.RWF_NOWAIT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.RWF_SYNC",
  "category": "標準ライブラリ",
  "syntax": "os.RWF_SYNC",
  "description": "os の定数 RWF_SYNC（値は 4）。",
  "example": "import os\nprint(os.RWF_SYNC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.R_OK",
  "category": "標準ライブラリ",
  "syntax": "os.R_OK",
  "description": "os の定数 R_OK（値は 4）。",
  "example": "import os\nprint(os.R_OK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_BATCH",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_BATCH",
  "description": "os の定数 SCHED_BATCH（値は 3）。",
  "example": "import os\nprint(os.SCHED_BATCH)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_DEADLINE",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_DEADLINE",
  "description": "os のデータ SCHED_DEADLINE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SCHED_DEADLINE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_FIFO",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_FIFO",
  "description": "os の定数 SCHED_FIFO（値は 1）。",
  "example": "import os\nprint(os.SCHED_FIFO)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_IDLE",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_IDLE",
  "description": "os の定数 SCHED_IDLE（値は 5）。",
  "example": "import os\nprint(os.SCHED_IDLE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_NORMAL",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_NORMAL",
  "description": "os のデータ SCHED_NORMAL（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SCHED_NORMAL)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_OTHER",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_OTHER",
  "description": "os の定数 SCHED_OTHER（値は 0）。",
  "example": "import os\nprint(os.SCHED_OTHER)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_RESET_ON_FORK",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_RESET_ON_FORK",
  "description": "os の定数 SCHED_RESET_ON_FORK（値は 1073741824）。",
  "example": "import os\nprint(os.SCHED_RESET_ON_FORK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_RR",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_RR",
  "description": "os の定数 SCHED_RR（値は 2）。",
  "example": "import os\nprint(os.SCHED_RR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SCHED_SPORADIC",
  "category": "標準ライブラリ",
  "syntax": "os.SCHED_SPORADIC",
  "description": "os のデータ SCHED_SPORADIC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SCHED_SPORADIC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SEEK_CUR",
  "category": "標準ライブラリ",
  "syntax": "os.SEEK_CUR",
  "description": "os の定数 SEEK_CUR（値は 1）。",
  "example": "import os\nprint(os.SEEK_CUR)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SEEK_DATA",
  "category": "標準ライブラリ",
  "syntax": "os.SEEK_DATA",
  "description": "os の定数 SEEK_DATA（値は 3）。",
  "example": "import os\nprint(os.SEEK_DATA)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SEEK_END",
  "category": "標準ライブラリ",
  "syntax": "os.SEEK_END",
  "description": "os の定数 SEEK_END（値は 2）。",
  "example": "import os\nprint(os.SEEK_END)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SEEK_HOLE",
  "category": "標準ライブラリ",
  "syntax": "os.SEEK_HOLE",
  "description": "os の定数 SEEK_HOLE（値は 4）。",
  "example": "import os\nprint(os.SEEK_HOLE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SEEK_SET",
  "category": "標準ライブラリ",
  "syntax": "os.SEEK_SET",
  "description": "os の定数 SEEK_SET（値は 0）。",
  "example": "import os\nprint(os.SEEK_SET)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SF_MNOWAIT",
  "category": "標準ライブラリ",
  "syntax": "os.SF_MNOWAIT",
  "description": "os のデータ SF_MNOWAIT（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SF_MNOWAIT)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SF_NOCACHE",
  "category": "標準ライブラリ",
  "syntax": "os.SF_NOCACHE",
  "description": "os のデータ SF_NOCACHE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SF_NOCACHE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SF_NODISKIO",
  "category": "標準ライブラリ",
  "syntax": "os.SF_NODISKIO",
  "description": "os のデータ SF_NODISKIO（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SF_NODISKIO)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SF_SYNC",
  "category": "標準ライブラリ",
  "syntax": "os.SF_SYNC",
  "description": "os のデータ SF_SYNC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.SF_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SPLICE_F_MORE",
  "category": "標準ライブラリ",
  "syntax": "os.SPLICE_F_MORE",
  "description": "os の定数 SPLICE_F_MORE（値は 4）。",
  "example": "import os\nprint(os.SPLICE_F_MORE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SPLICE_F_MOVE",
  "category": "標準ライブラリ",
  "syntax": "os.SPLICE_F_MOVE",
  "description": "os の定数 SPLICE_F_MOVE（値は 1）。",
  "example": "import os\nprint(os.SPLICE_F_MOVE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.SPLICE_F_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.SPLICE_F_NONBLOCK",
  "description": "os の定数 SPLICE_F_NONBLOCK（値は 2）。",
  "example": "import os\nprint(os.SPLICE_F_NONBLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_ATIME",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_ATIME",
  "description": "os のデータ STATX_ATIME（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_ATIME)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_BASIC_STATS",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_BASIC_STATS",
  "description": "os のデータ STATX_BASIC_STATS（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_BASIC_STATS)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_BLOCKS",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_BLOCKS",
  "description": "os のデータ STATX_BLOCKS（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_BLOCKS)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_BTIME",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_BTIME",
  "description": "os のデータ STATX_BTIME（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_BTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_CTIME",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_CTIME",
  "description": "os のデータ STATX_CTIME（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_CTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_DIOALIGN",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_DIOALIGN",
  "description": "os のデータ STATX_DIOALIGN（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_DIOALIGN)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_DIO_READ_ALIGN",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_DIO_READ_ALIGN",
  "description": "os のデータ STATX_DIO_READ_ALIGN（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_DIO_READ_ALIGN)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_GID",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_GID",
  "description": "os のデータ STATX_GID（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_GID)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_INO",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_INO",
  "description": "os のデータ STATX_INO（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_INO)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_MNT_ID",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_MNT_ID",
  "description": "os のデータ STATX_MNT_ID（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_MNT_ID)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_MNT_ID_UNIQUE",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_MNT_ID_UNIQUE",
  "description": "os のデータ STATX_MNT_ID_UNIQUE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_MNT_ID_UNIQUE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_MODE",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_MODE",
  "description": "os のデータ STATX_MODE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_MODE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_MTIME",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_MTIME",
  "description": "os のデータ STATX_MTIME（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_MTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_NLINK",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_NLINK",
  "description": "os のデータ STATX_NLINK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_NLINK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_SIZE",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_SIZE",
  "description": "os のデータ STATX_SIZE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_SIZE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_SUBVOL",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_SUBVOL",
  "description": "os のデータ STATX_SUBVOL（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_SUBVOL)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_TYPE",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_TYPE",
  "description": "os のデータ STATX_TYPE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_TYPE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_UID",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_UID",
  "description": "os のデータ STATX_UID（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_UID)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.STATX_WRITE_ATOMIC",
  "category": "標準ライブラリ",
  "syntax": "os.STATX_WRITE_ATOMIC",
  "description": "os のデータ STATX_WRITE_ATOMIC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.STATX_WRITE_ATOMIC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_APPEND",
  "category": "標準ライブラリ",
  "syntax": "os.ST_APPEND",
  "description": "os の定数 ST_APPEND（値は 256）。",
  "example": "import os\nprint(os.ST_APPEND)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_IMMUTABLE",
  "category": "標準ライブラリ",
  "syntax": "os.ST_IMMUTABLE",
  "description": "os のデータ ST_IMMUTABLE（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.ST_IMMUTABLE)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_MANDLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.ST_MANDLOCK",
  "description": "os の定数 ST_MANDLOCK（値は 64）。",
  "example": "import os\nprint(os.ST_MANDLOCK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_NOATIME",
  "category": "標準ライブラリ",
  "syntax": "os.ST_NOATIME",
  "description": "os の定数 ST_NOATIME（値は 1024）。",
  "example": "import os\nprint(os.ST_NOATIME)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_NODEV",
  "category": "標準ライブラリ",
  "syntax": "os.ST_NODEV",
  "description": "os の定数 ST_NODEV（値は 4）。",
  "example": "import os\nprint(os.ST_NODEV)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_NODIRATIME",
  "category": "標準ライブラリ",
  "syntax": "os.ST_NODIRATIME",
  "description": "os の定数 ST_NODIRATIME（値は 2048）。",
  "example": "import os\nprint(os.ST_NODIRATIME)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_NOEXEC",
  "category": "標準ライブラリ",
  "syntax": "os.ST_NOEXEC",
  "description": "os の定数 ST_NOEXEC（値は 8）。",
  "example": "import os\nprint(os.ST_NOEXEC)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_NOSUID",
  "category": "標準ライブラリ",
  "syntax": "os.ST_NOSUID",
  "description": "os の定数 ST_NOSUID（値は 2）。",
  "example": "import os\nprint(os.ST_NOSUID)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_RDONLY",
  "category": "標準ライブラリ",
  "syntax": "os.ST_RDONLY",
  "description": "os の定数 ST_RDONLY（値は 1）。",
  "example": "import os\nprint(os.ST_RDONLY)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_RELATIME",
  "category": "標準ライブラリ",
  "syntax": "os.ST_RELATIME",
  "description": "os の定数 ST_RELATIME（値は 4096）。",
  "example": "import os\nprint(os.ST_RELATIME)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_SYNCHRONOUS",
  "category": "標準ライブラリ",
  "syntax": "os.ST_SYNCHRONOUS",
  "description": "os の定数 ST_SYNCHRONOUS（値は 16）。",
  "example": "import os\nprint(os.ST_SYNCHRONOUS)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ST_WRITE",
  "category": "標準ライブラリ",
  "syntax": "os.ST_WRITE",
  "description": "os の定数 ST_WRITE（値は 128）。",
  "example": "import os\nprint(os.ST_WRITE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.TFD_CLOEXEC",
  "category": "標準ライブラリ",
  "syntax": "os.TFD_CLOEXEC",
  "description": "os のデータ TFD_CLOEXEC（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.TFD_CLOEXEC)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.TFD_NONBLOCK",
  "category": "標準ライブラリ",
  "syntax": "os.TFD_NONBLOCK",
  "description": "os のデータ TFD_NONBLOCK（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.TFD_NONBLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.TFD_TIMER_ABSTIME",
  "category": "標準ライブラリ",
  "syntax": "os.TFD_TIMER_ABSTIME",
  "description": "os のデータ TFD_TIMER_ABSTIME（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.TFD_TIMER_ABSTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.TFD_TIMER_CANCEL_ON_SET",
  "category": "標準ライブラリ",
  "syntax": "os.TFD_TIMER_CANCEL_ON_SET",
  "description": "os のデータ TFD_TIMER_CANCEL_ON_SET（他のプラットフォーム専用）。",
  "example": "import os\ntry:\n    print(os.TFD_TIMER_CANCEL_ON_SET)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WCONTINUED",
  "category": "標準ライブラリ",
  "syntax": "os.WCONTINUED",
  "description": "os の定数 WCONTINUED（値は 8）。",
  "example": "import os\nprint(os.WCONTINUED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WCOREDUMP",
  "category": "標準ライブラリ",
  "syntax": "os.WCOREDUMP(...)",
  "description": "プロセス終了ステータスがコアダンプを伴うかを判定する（純粋なビット演算）。",
  "example": "import os\nprint(os.WCOREDUMP(137))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WEXITED",
  "category": "標準ライブラリ",
  "syntax": "os.WEXITED",
  "description": "os の定数 WEXITED（値は 4）。",
  "example": "import os\nprint(os.WEXITED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WEXITSTATUS",
  "category": "標準ライブラリ",
  "syntax": "os.WEXITSTATUS(...)",
  "description": "プロセス終了ステータスから終了コードを取り出す（純粋なビット演算）。",
  "example": "import os\nprint(os.WEXITSTATUS(256))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WIFCONTINUED",
  "category": "標準ライブラリ",
  "syntax": "os.WIFCONTINUED(...)",
  "description": "プロセス終了ステータスが再開かを判定する（純粋なビット演算）。",
  "example": "import os\nprint(os.WIFCONTINUED(65535))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WIFEXITED",
  "category": "標準ライブラリ",
  "syntax": "os.WIFEXITED(...)",
  "description": "プロセス終了ステータスが通常終了かを判定する（純粋なビット演算）。",
  "example": "import os\nprint(os.WIFEXITED(256))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WIFSIGNALED",
  "category": "標準ライブラリ",
  "syntax": "os.WIFSIGNALED(...)",
  "description": "プロセス終了ステータスがシグナルによる終了かを判定する（純粋なビット演算）。",
  "example": "import os\nprint(os.WIFSIGNALED(9))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WIFSTOPPED",
  "category": "標準ライブラリ",
  "syntax": "os.WIFSTOPPED(...)",
  "description": "プロセス終了ステータスが停止かを判定する（純粋なビット演算）。",
  "example": "import os\nprint(os.WIFSTOPPED(4991))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WNOHANG",
  "category": "標準ライブラリ",
  "syntax": "os.WNOHANG",
  "description": "os の定数 WNOHANG（値は 1）。",
  "example": "import os\nprint(os.WNOHANG)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WNOWAIT",
  "category": "標準ライブラリ",
  "syntax": "os.WNOWAIT",
  "description": "os の定数 WNOWAIT（値は 16777216）。",
  "example": "import os\nprint(os.WNOWAIT)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WSTOPPED",
  "category": "標準ライブラリ",
  "syntax": "os.WSTOPPED",
  "description": "os の定数 WSTOPPED（値は 2）。",
  "example": "import os\nprint(os.WSTOPPED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WSTOPSIG",
  "category": "標準ライブラリ",
  "syntax": "os.WSTOPSIG(...)",
  "description": "プロセス終了ステータスから停止シグナル番号を取り出す（純粋なビット演算）。",
  "example": "import os\nprint(os.WSTOPSIG(4991))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WTERMSIG",
  "category": "標準ライブラリ",
  "syntax": "os.WTERMSIG(...)",
  "description": "プロセス終了ステータスから終了シグナル番号を取り出す（純粋なビット演算）。",
  "example": "import os\nprint(os.WTERMSIG(9))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.WUNTRACED",
  "category": "標準ライブラリ",
  "syntax": "os.WUNTRACED",
  "description": "os の定数 WUNTRACED（値は 2）。",
  "example": "import os\nprint(os.WUNTRACED)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.W_OK",
  "category": "標準ライブラリ",
  "syntax": "os.W_OK",
  "description": "os の定数 W_OK（値は 2）。",
  "example": "import os\nprint(os.W_OK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.XATTR_CREATE",
  "category": "標準ライブラリ",
  "syntax": "os.XATTR_CREATE",
  "description": "os の定数 XATTR_CREATE（値は 1）。",
  "example": "import os\nprint(os.XATTR_CREATE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.XATTR_REPLACE",
  "category": "標準ライブラリ",
  "syntax": "os.XATTR_REPLACE",
  "description": "os の定数 XATTR_REPLACE（値は 2）。",
  "example": "import os\nprint(os.XATTR_REPLACE)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.XATTR_SIZE_MAX",
  "category": "標準ライブラリ",
  "syntax": "os.XATTR_SIZE_MAX",
  "description": "os の定数 XATTR_SIZE_MAX（値は 65536）。",
  "example": "import os\nprint(os.XATTR_SIZE_MAX)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.X_OK",
  "category": "標準ライブラリ",
  "syntax": "os.X_OK",
  "description": "os の定数 X_OK（値は 1）。",
  "example": "import os\nprint(os.X_OK)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os._exit",
  "category": "標準ライブラリ",
  "syntax": "os._exit(...)",
  "description": "os._exit は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.abort",
  "category": "標準ライブラリ",
  "syntax": "os.abort(...)",
  "description": "os.abort は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.access",
  "category": "標準ライブラリ",
  "syntax": "os.access(...)",
  "description": "パスへのアクセス可否を判定する（固定ユーザ uid=0 の前提）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.access('f.txt', os.R_OK), os.access('f.txt', os.X_OK))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.add_dll_directory",
  "category": "標準ライブラリ",
  "syntax": "os.add_dll_directory(...)",
  "description": "os.add_dll_directory は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.altsep",
  "category": "標準ライブラリ",
  "syntax": "os.altsep",
  "description": "os の定数 altsep（値は None）。",
  "example": "import os\nprint(os.altsep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.chdir",
  "category": "標準ライブラリ",
  "syntax": "os.chdir(...)",
  "description": "現在の作業ディレクトリを変更する。",
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwd().endswith('/d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.chflags",
  "category": "標準ライブラリ",
  "syntax": "os.chflags(...)",
  "description": "os.chflags は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.chmod",
  "category": "標準ライブラリ",
  "syntax": "os.chmod(...)",
  "description": "パスのモード（権限ビット）を変更する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.chmod('f.txt', 0o600)\nprint(oct(os.stat('f.txt').st_mode))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.chown",
  "category": "標準ライブラリ",
  "syntax": "os.chown(...)",
  "description": "os.chown は os の関数です。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.chown('f.txt', 1000, 100)\nprint(os.stat('f.txt').st_uid, os.stat('f.txt').st_gid)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.chroot",
  "category": "標準ライブラリ",
  "syntax": "os.chroot(...)",
  "description": "os.chroot は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスのルートディレクトリ変更を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.close",
  "category": "標準ライブラリ",
  "syntax": "os.close(...)",
  "description": "ファイル記述子を閉じる。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint('closed')",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.closerange",
  "category": "標準ライブラリ",
  "syntax": "os.closerange(...)",
  "description": "範囲内のファイル記述子をまとめて閉じる（エラーは無視される）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.closerange(fd, fd + 1)\nprint('closed')",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.confstr",
  "category": "標準ライブラリ",
  "syntax": "os.confstr(...)",
  "description": "os.confstr は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.confstr_names",
  "category": "標準ライブラリ",
  "syntax": "os.confstr_names",
  "description": "os の定数 confstr_names（名前から値への対応表）。",
  "example": "import os\nprint(os.confstr_names['CS_PATH'])",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.copy_file_range",
  "category": "標準ライブラリ",
  "syntax": "os.copy_file_range(...)",
  "description": "2つのファイル記述子の間でファイル範囲をコピーする。",
  "example": "import os\nsrc = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(src, b'hello')\nos.close(src)\nsrc = os.open('a.txt', os.O_RDONLY)\ndst = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.copy_file_range(src, dst, 3))\nos.close(src)\nos.close(dst)\nprint(os.path.getsize('b.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.cpu_count",
  "category": "標準ライブラリ",
  "syntax": "os.cpu_count(...)",
  "description": "os.cpu_count は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ctermid",
  "category": "標準ライブラリ",
  "syntax": "os.ctermid(...)",
  "description": "制御端末に対応するファイル名を返す。",
  "example": "import os\nprint(os.ctermid())",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.curdir",
  "category": "標準ライブラリ",
  "syntax": "os.curdir",
  "description": "os の定数 curdir（値は \".\"）。",
  "example": "import os\nprint(os.curdir)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.defpath",
  "category": "標準ライブラリ",
  "syntax": "os.defpath",
  "description": "os の定数 defpath（値は \"/bin:/usr/bin\"）。",
  "example": "import os\nprint(os.defpath)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.device_encoding",
  "category": "標準ライブラリ",
  "syntax": "os.device_encoding(...)",
  "description": "ファイル記述子が端末に接続されている場合、そのエンコーディングを返す（端末でない場合は None）。モデルには端末が無いため常に None。",
  "example": "import os\nprint(os.device_encoding(1))",
  "caution": "モデルには端末が存在しないため、実物で端末でない場合と同じく常に None を返します。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.devnull",
  "category": "標準ライブラリ",
  "syntax": "os.devnull",
  "description": "os の定数 devnull（値は \"/dev/null\"）。",
  "example": "import os\nprint(os.devnull)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.dup",
  "category": "標準ライブラリ",
  "syntax": "os.dup(...)",
  "description": "ファイル記述子を複製する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nfd2 = os.dup(fd)\nprint(fd2 > fd)\nos.close(fd)\nos.close(fd2)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.dup2",
  "category": "標準ライブラリ",
  "syntax": "os.dup2(...)",
  "description": "ファイル記述子を指定の番号へ複製する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nfd2 = os.open('g.txt', os.O_WRONLY | os.O_CREAT)\nos.dup2(fd, fd2)\nos.write(fd2, b'x')\nos.close(fd)\nos.close(fd2)\nprint(os.path.getsize('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.environ",
  "category": "標準ライブラリ",
  "syntax": "os.environ",
  "description": "os.environ は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。実環境の環境変数を表すオブジェクトであり、実ホストの環境に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.environb",
  "category": "標準ライブラリ",
  "syntax": "os.environb",
  "description": "os.environb は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。実環境の環境変数（bytes 版）を表すオブジェクトであり、実ホストの環境に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.error",
  "category": "標準ライブラリ",
  "syntax": "os.error",
  "description": "os.error は os の例外クラスです。",
  "example": "import os\ntry:\n    raise os.error('boom')\nexcept OSError as e:\n    print('caught', e)",
  "caution": "OSError の別名の例外クラスです。本エンジンでは別名を独立したクラスとして登録するため、送出・捕捉は OSError と同一に動作しますが、os.error is OSError は False になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.eventfd",
  "category": "標準ライブラリ",
  "syntax": "os.eventfd(...)",
  "description": "os.eventfd は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。カーネルのイベント通知オブジェクト（プロセス間通知）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.eventfd_read",
  "category": "標準ライブラリ",
  "syntax": "os.eventfd_read(...)",
  "description": "os.eventfd_read は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。カーネルのイベント通知オブジェクト（プロセス間通知）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.eventfd_write",
  "category": "標準ライブラリ",
  "syntax": "os.eventfd_write(...)",
  "description": "os.eventfd_write は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。カーネルのイベント通知オブジェクト（プロセス間通知）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execl",
  "category": "標準ライブラリ",
  "syntax": "os.execl(...)",
  "description": "os.execl は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execle",
  "category": "標準ライブラリ",
  "syntax": "os.execle(...)",
  "description": "os.execle は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execlp",
  "category": "標準ライブラリ",
  "syntax": "os.execlp(...)",
  "description": "os.execlp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execlpe",
  "category": "標準ライブラリ",
  "syntax": "os.execlpe(...)",
  "description": "os.execlpe は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execv",
  "category": "標準ライブラリ",
  "syntax": "os.execv(...)",
  "description": "os.execv は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execve",
  "category": "標準ライブラリ",
  "syntax": "os.execve(...)",
  "description": "os.execve は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execvp",
  "category": "標準ライブラリ",
  "syntax": "os.execvp(...)",
  "description": "os.execvp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.execvpe",
  "category": "標準ライブラリ",
  "syntax": "os.execvpe(...)",
  "description": "os.execvpe は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.extsep",
  "category": "標準ライブラリ",
  "syntax": "os.extsep",
  "description": "os の定数 extsep（値は \".\"）。",
  "example": "import os\nprint(os.extsep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fchdir",
  "category": "標準ライブラリ",
  "syntax": "os.fchdir(...)",
  "description": "ディレクトリのファイル記述子で作業ディレクトリを変更する。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d', os.O_RDONLY)\nos.fchdir(fd)\nprint(os.getcwd().endswith('/d'))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fchmod",
  "category": "標準ライブラリ",
  "syntax": "os.fchmod(...)",
  "description": "ファイル記述子のモード（権限ビット）を変更する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.fchmod(fd, 0o640)\nprint(oct(os.fstat(fd).st_mode))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fchown",
  "category": "標準ライブラリ",
  "syntax": "os.fchown(...)",
  "description": "os.fchown は os の関数です。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.fchown(fd, 1000, 100)\nprint(os.fstat(fd).st_uid, os.fstat(fd).st_gid)\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fdatasync",
  "category": "標準ライブラリ",
  "syntax": "os.fdatasync(...)",
  "description": "ファイル内容をディスクへ書き出すよう強制する（メタデータを除く。モデルでは成功するだけ）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.fdatasync(fd)\nos.close(fd)\nprint('ok')",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fdopen",
  "category": "標準ライブラリ",
  "syntax": "os.fdopen(...)",
  "description": "ファイル記述子をファイルオブジェクトに変換する。",
  "example": "import os\nf = os.fdopen(os.open('f.txt', os.O_WRONLY | os.O_CREAT), 'w')\nf.write('abc')\nf.close()\nprint(os.path.getsize('f.txt'))",
  "caution": "仮想ファイルシステム上のファイルオブジェクトです（内容はメモリ内に保持され、実ファイルには触れません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fork",
  "category": "標準ライブラリ",
  "syntax": "os.fork(...)",
  "description": "os.fork は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.forkpty",
  "category": "標準ライブラリ",
  "syntax": "os.forkpty(...)",
  "description": "os.forkpty は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fpathconf",
  "category": "標準ライブラリ",
  "syntax": "os.fpathconf(...)",
  "description": "os.fpathconf は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fsdecode",
  "category": "標準ライブラリ",
  "syntax": "os.fsdecode(...)",
  "description": "ファイル名の bytes を文字列に復号する。",
  "example": "import os\nprint(os.fsdecode(b'abc'))",
  "caution": "エンコーディングは UTF-8（surrogateescape）に固定しています。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fsencode",
  "category": "標準ライブラリ",
  "syntax": "os.fsencode(...)",
  "description": "ファイル名をファイルシステムのエンコーディングで bytes 化する。",
  "example": "import os\nprint(os.fsencode('abc'))",
  "caution": "エンコーディングは UTF-8（surrogateescape）に固定しています。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fspath",
  "category": "標準ライブラリ",
  "syntax": "os.fspath(...)",
  "description": "パスを表すオブジェクトからパス文字列（str または bytes）を取り出す。",
  "example": "import os\nprint(os.fspath('a/b'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fstat",
  "category": "標準ライブラリ",
  "syntax": "os.fstat(...)",
  "description": "ファイル記述子のステータス情報を返す。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fstatvfs",
  "category": "標準ライブラリ",
  "syntax": "os.fstatvfs(...)",
  "description": "os.fstatvfs は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fsync",
  "category": "標準ライブラリ",
  "syntax": "os.fsync(...)",
  "description": "ファイル内容をディスクへ書き出すよう強制する（モデルでは内容は保持済みのため成功するだけ）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.fsync(fd)\nos.close(fd)\nprint('ok')",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ftruncate",
  "category": "標準ライブラリ",
  "syntax": "os.ftruncate(...)",
  "description": "ファイル記述子のファイルを長さで切り詰める。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.ftruncate(fd, 3)\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.fwalk",
  "category": "標準ライブラリ",
  "syntax": "os.fwalk(...)",
  "description": "os.fwalk は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ジェネレータの再開時意味論（yield 後に呼び出し側が書き換えた dirnames リストを再読して剪定する仕様）を、本エンジンの値モデル（イテレータは全件実体化か、枯渇シグナルを外部から生成できない pull 型のみ）では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.get_blocking",
  "category": "標準ライブラリ",
  "syntax": "os.get_blocking(...)",
  "description": "ファイル記述子のブロッキングモードを取得する。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nprint(os.get_blocking(fd))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.get_exec_path",
  "category": "標準ライブラリ",
  "syntax": "os.get_exec_path(...)",
  "description": "os.get_exec_path は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの環境変数（実環境）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.get_handle_inheritable",
  "category": "標準ライブラリ",
  "syntax": "os.get_handle_inheritable(...)",
  "description": "os.get_handle_inheritable は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.get_inheritable",
  "category": "標準ライブラリ",
  "syntax": "os.get_inheritable(...)",
  "description": "ファイル記述子が継承可能かを取得する。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nprint(os.get_inheritable(fd))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.get_terminal_size",
  "category": "標準ライブラリ",
  "syntax": "os.get_terminal_size(...)",
  "description": "os.get_terminal_size は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実端末のサイズに依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getcwd",
  "category": "標準ライブラリ",
  "syntax": "os.getcwd(...)",
  "description": "現在の作業ディレクトリを返す。",
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwd().endswith('/d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getcwdb",
  "category": "標準ライブラリ",
  "syntax": "os.getcwdb(...)",
  "description": "現在の作業ディレクトリを bytes で返す。",
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwdb().endswith(b'/d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getegid",
  "category": "標準ライブラリ",
  "syntax": "os.getegid(...)",
  "description": "os.getegid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getenv",
  "category": "標準ライブラリ",
  "syntax": "os.getenv(...)",
  "description": "os.getenv は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの環境変数（実環境）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getenvb",
  "category": "標準ライブラリ",
  "syntax": "os.getenvb(...)",
  "description": "os.getenvb は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの環境変数（実環境）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.geteuid",
  "category": "標準ライブラリ",
  "syntax": "os.geteuid(...)",
  "description": "os.geteuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getgid",
  "category": "標準ライブラリ",
  "syntax": "os.getgid(...)",
  "description": "os.getgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getgrouplist",
  "category": "標準ライブラリ",
  "syntax": "os.getgrouplist(...)",
  "description": "os.getgrouplist は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getgroups",
  "category": "標準ライブラリ",
  "syntax": "os.getgroups(...)",
  "description": "os.getgroups は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getloadavg",
  "category": "標準ライブラリ",
  "syntax": "os.getloadavg(...)",
  "description": "os.getloadavg は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getlogin",
  "category": "標準ライブラリ",
  "syntax": "os.getlogin(...)",
  "description": "os.getlogin は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getpgid",
  "category": "標準ライブラリ",
  "syntax": "os.getpgid(...)",
  "description": "os.getpgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getpgrp",
  "category": "標準ライブラリ",
  "syntax": "os.getpgrp(...)",
  "description": "os.getpgrp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getpid",
  "category": "標準ライブラリ",
  "syntax": "os.getpid(...)",
  "description": "os.getpid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getppid",
  "category": "標準ライブラリ",
  "syntax": "os.getppid(...)",
  "description": "os.getppid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getpriority",
  "category": "標準ライブラリ",
  "syntax": "os.getpriority(...)",
  "description": "os.getpriority は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスのスケジューリング優先度（ホスト状態）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getrandom",
  "category": "標準ライブラリ",
  "syntax": "os.getrandom(...)",
  "description": "os.getrandom は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。OS の乱数源から読み取るため（結果が非決定的になる）。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getresgid",
  "category": "標準ライブラリ",
  "syntax": "os.getresgid(...)",
  "description": "os.getresgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getresuid",
  "category": "標準ライブラリ",
  "syntax": "os.getresuid(...)",
  "description": "os.getresuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getsid",
  "category": "標準ライブラリ",
  "syntax": "os.getsid(...)",
  "description": "os.getsid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getuid",
  "category": "標準ライブラリ",
  "syntax": "os.getuid(...)",
  "description": "os.getuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.getxattr",
  "category": "標準ライブラリ",
  "syntax": "os.getxattr(...)",
  "description": "拡張属性の値を取得する（モデル内の属性として保持）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.getxattr('f.txt', 'user.k'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.grantpt",
  "category": "標準ライブラリ",
  "syntax": "os.grantpt(...)",
  "description": "os.grantpt は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.initgroups",
  "category": "標準ライブラリ",
  "syntax": "os.initgroups(...)",
  "description": "os.initgroups は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.isatty",
  "category": "標準ライブラリ",
  "syntax": "os.isatty(...)",
  "description": "ファイル記述子が端末に接続されているかを返す。モデルには端末が無いため常に False。",
  "example": "import os\nprint(os.isatty(1))",
  "caution": "モデルには端末が存在しないため、実物で端末でない場合と同じく常に False を返します。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.kill",
  "category": "標準ライブラリ",
  "syntax": "os.kill(...)",
  "description": "os.kill は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.killpg",
  "category": "標準ライブラリ",
  "syntax": "os.killpg(...)",
  "description": "os.killpg は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lchflags",
  "category": "標準ライブラリ",
  "syntax": "os.lchflags(...)",
  "description": "os.lchflags は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lchmod",
  "category": "標準ライブラリ",
  "syntax": "os.lchmod(...)",
  "description": "os.lchmod は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lchown",
  "category": "標準ライブラリ",
  "syntax": "os.lchown(...)",
  "description": "os.lchown は os の関数です。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.lchown('f.txt', 1000, 100)\nprint(os.stat('f.txt').st_uid, os.stat('f.txt').st_gid)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.linesep",
  "category": "標準ライブラリ",
  "syntax": "os.linesep",
  "description": "os の定数 linesep（値は \"\\n\"）。",
  "example": "import os\nprint(repr(os.linesep))",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.link",
  "category": "標準ライブラリ",
  "syntax": "os.link(...)",
  "description": "os.link は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。リンクは仮想 FS の前提として再現しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.listdir",
  "category": "標準ライブラリ",
  "syntax": "os.listdir(...)",
  "description": "ディレクトリ内の名前の一覧を返す（順序は不定）。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(sorted(os.listdir('d')))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.listdrives",
  "category": "標準ライブラリ",
  "syntax": "os.listdrives(...)",
  "description": "os.listdrives は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.listmounts",
  "category": "標準ライブラリ",
  "syntax": "os.listmounts(...)",
  "description": "os.listmounts は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.listvolumes",
  "category": "標準ライブラリ",
  "syntax": "os.listvolumes(...)",
  "description": "os.listvolumes は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.listxattr",
  "category": "標準ライブラリ",
  "syntax": "os.listxattr(...)",
  "description": "拡張属性の名前の一覧を返す。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.listxattr('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lockf",
  "category": "標準ライブラリ",
  "syntax": "os.lockf(...)",
  "description": "os.lockf は os の関数です。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(os.lockf(fd, os.F_LOCK, 0))\nprint(os.lockf(fd, os.F_ULOCK, 0))\nos.close(fd)",
  "caution": "POSIX のバイト範囲ロックはプロセス単位で所有され、単一プロセスのモデル内では他プロセスのロックと競合しないため、F_TEST を含め常に成功し None を返します。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.login_tty",
  "category": "標準ライブラリ",
  "syntax": "os.login_tty(...)",
  "description": "os.login_tty は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。疑似端末（実デバイス）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lseek",
  "category": "標準ライブラリ",
  "syntax": "os.lseek(...)",
  "description": "ファイル記述子の現在位置を変更し、新しい位置を返す。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.lseek(fd, 2, os.SEEK_SET))\nprint(os.read(fd, 2))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.lstat",
  "category": "標準ライブラリ",
  "syntax": "os.lstat(...)",
  "description": "パスのステータス情報を返す（モデルにはシンボリックリンクが無いため stat と同じ）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.lstat('f.txt').st_size)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.major",
  "category": "標準ライブラリ",
  "syntax": "os.major(...)",
  "description": "デバイス番号からメジャー番号を取り出す（純粋なビット演算）。",
  "example": "import os\nprint(os.major(os.makedev(8, 2)))",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.makedev",
  "category": "標準ライブラリ",
  "syntax": "os.makedev(...)",
  "description": "メジャー番号とマイナー番号からデバイス番号を組み立てる（純粋なビット演算）。",
  "example": "import os\nprint(os.makedev(8, 2))",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.makedirs",
  "category": "標準ライブラリ",
  "syntax": "os.makedirs(...)",
  "description": "中間ディレクトリも含めてディレクトリを作成する。",
  "example": "import os\nos.makedirs('a/b/c')\nprint(os.path.isdir('a/b/c'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.memfd_create",
  "category": "標準ライブラリ",
  "syntax": "os.memfd_create(...)",
  "description": "匿名のメモリ内ファイルを作成し、そのファイル記述子を返す（仮想 FS の名前なしノードとして保持）。",
  "example": "import os\nfd = os.memfd_create('m')\nos.write(fd, b'xy')\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.minor",
  "category": "標準ライブラリ",
  "syntax": "os.minor(...)",
  "description": "デバイス番号からマイナー番号を取り出す（純粋なビット演算）。",
  "example": "import os\nprint(os.minor(os.makedev(8, 2)))",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.mkdir",
  "category": "標準ライブラリ",
  "syntax": "os.mkdir(...)",
  "description": "ディレクトリを作成する。",
  "example": "import os\nos.mkdir('d')\nprint(os.path.isdir('d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.mkfifo",
  "category": "標準ライブラリ",
  "syntax": "os.mkfifo(...)",
  "description": "os.mkfifo は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。特殊ファイル（FIFO／デバイス）の生成を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.mknod",
  "category": "標準ライブラリ",
  "syntax": "os.mknod(...)",
  "description": "os.mknod は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。特殊ファイル（FIFO／デバイス）の生成を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.name",
  "category": "標準ライブラリ",
  "syntax": "os.name",
  "description": "os の定数 name（値は \"posix\"）。",
  "example": "import os\nprint(os.name)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.nice",
  "category": "標準ライブラリ",
  "syntax": "os.nice(...)",
  "description": "os.nice は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスのスケジューリング優先度（ホスト状態）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.open",
  "category": "標準ライブラリ",
  "syntax": "os.open(...)",
  "description": "ファイル記述子を開く（仮想ファイルシステム上）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hi')\nos.close(fd)\nprint(os.path.getsize('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.openpty",
  "category": "標準ライブラリ",
  "syntax": "os.openpty(...)",
  "description": "os.openpty は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。疑似端末（実デバイス）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pardir",
  "category": "標準ライブラリ",
  "syntax": "os.pardir",
  "description": "os の定数 pardir（値は \"..\"）。",
  "example": "import os\nprint(os.pardir)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pathconf",
  "category": "標準ライブラリ",
  "syntax": "os.pathconf(...)",
  "description": "os.pathconf は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pathconf_names",
  "category": "標準ライブラリ",
  "syntax": "os.pathconf_names",
  "description": "os の定数 pathconf_names（名前から値への対応表）。",
  "example": "import os\nprint(os.pathconf_names['PC_NAME_MAX'])",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pathsep",
  "category": "標準ライブラリ",
  "syntax": "os.pathsep",
  "description": "os の定数 pathsep（値は \":\"）。",
  "example": "import os\nprint(os.pathsep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pidfd_open",
  "category": "標準ライブラリ",
  "syntax": "os.pidfd_open(...)",
  "description": "os.pidfd_open は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pipe",
  "category": "標準ライブラリ",
  "syntax": "os.pipe(...)",
  "description": "os.pipe は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。パイプは読み書き両端の協調（ブロッキング意味論）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pipe2",
  "category": "標準ライブラリ",
  "syntax": "os.pipe2(...)",
  "description": "os.pipe2 は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。パイプは読み書き両端の協調（ブロッキング意味論）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.plock",
  "category": "標準ライブラリ",
  "syntax": "os.plock(...)",
  "description": "os.plock は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.popen",
  "category": "標準ライブラリ",
  "syntax": "os.popen(...)",
  "description": "os.popen は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.posix_fadvise",
  "category": "標準ライブラリ",
  "syntax": "os.posix_fadvise(...)",
  "description": "ファイルへのアクセスパターンをカーネルに助言する（モデルでは助言は無視され成功するだけ）。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.posix_fadvise(fd, 0, 0, os.POSIX_FADV_NORMAL)\nos.close(fd)\nprint('ok')",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.posix_fallocate",
  "category": "標準ライブラリ",
  "syntax": "os.posix_fallocate(...)",
  "description": "ファイルの領域を事前に確保する（モデルではその長さまでゼロで埋める）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.posix_fallocate(fd, 0, 4)\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.posix_openpt",
  "category": "標準ライブラリ",
  "syntax": "os.posix_openpt(...)",
  "description": "os.posix_openpt は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.posix_spawn",
  "category": "標準ライブラリ",
  "syntax": "os.posix_spawn(...)",
  "description": "os.posix_spawn は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.posix_spawnp",
  "category": "標準ライブラリ",
  "syntax": "os.posix_spawnp(...)",
  "description": "os.posix_spawnp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pread",
  "category": "標準ライブラリ",
  "syntax": "os.pread(...)",
  "description": "ファイル位置を変えずに、指定オフセットから読み取る。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pread(fd, 2, 1))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.preadv",
  "category": "標準ライブラリ",
  "syntax": "os.preadv(...)",
  "description": "ファイル位置を変えずに、指定オフセットから複数のバッファへ読み取る。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nbufs = [bytearray(2), bytearray(2)]\nprint(os.preadv(fd, bufs, 1))\nprint(bytes(bufs[0]), bytes(bufs[1]))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.process_cpu_count",
  "category": "標準ライブラリ",
  "syntax": "os.process_cpu_count(...)",
  "description": "os.process_cpu_count は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ptsname",
  "category": "標準ライブラリ",
  "syntax": "os.ptsname(...)",
  "description": "os.ptsname は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.putenv",
  "category": "標準ライブラリ",
  "syntax": "os.putenv(...)",
  "description": "os.putenv は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの環境変数（実環境）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pwrite",
  "category": "標準ライブラリ",
  "syntax": "os.pwrite(...)",
  "description": "ファイル位置を変えずに、指定オフセットへ書き込む。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pwrite(fd, b'XY', 1))\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 5))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.pwritev",
  "category": "標準ライブラリ",
  "syntax": "os.pwritev(...)",
  "description": "ファイル位置を変えずに、指定オフセットへ複数のバッファを書き込む。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pwritev(fd, [b'XY'], 2))\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 5))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.read",
  "category": "標準ライブラリ",
  "syntax": "os.read(...)",
  "description": "ファイル記述子から最大で指定バイト数を読み取る。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nfd = os.open('f.txt', os.O_RDONLY)\nprint(os.read(fd, 5))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.readinto",
  "category": "標準ライブラリ",
  "syntax": "os.readinto(...)",
  "description": "os.readinto は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.readlink",
  "category": "標準ライブラリ",
  "syntax": "os.readlink(...)",
  "description": "os.readlink は os の関数です。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\ntry:\n    os.readlink('f.txt')\nexcept OSError as e:\n    print(type(e).__name__, e.errno)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.readv",
  "category": "標準ライブラリ",
  "syntax": "os.readv(...)",
  "description": "複数のバッファへまとめて読み取る。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'hello')\nos.lseek(fd, 0, os.SEEK_SET)\nbufs = [bytearray(2), bytearray(3)]\nprint(os.readv(fd, bufs))\nprint(bytes(bufs[0]), bytes(bufs[1]))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.register_at_fork",
  "category": "標準ライブラリ",
  "syntax": "os.register_at_fork(...)",
  "description": "os.register_at_fork は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.reload_environ",
  "category": "標準ライブラリ",
  "syntax": "os.reload_environ(...)",
  "description": "os.reload_environ は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.remove",
  "category": "標準ライブラリ",
  "syntax": "os.remove(...)",
  "description": "ファイルを削除する（unlink と同じ）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.remove('f.txt')\nprint(os.path.exists('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.removedirs",
  "category": "標準ライブラリ",
  "syntax": "os.removedirs(...)",
  "description": "ディレクトリを削除し、空になった親も遡って削除する。",
  "example": "import os\nos.makedirs('a/b')\nos.removedirs('a/b')\nprint(os.path.exists('a'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.removexattr",
  "category": "標準ライブラリ",
  "syntax": "os.removexattr(...)",
  "description": "拡張属性を削除する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nos.removexattr('f.txt', 'user.k')\nprint(os.listxattr('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.rename",
  "category": "標準ライブラリ",
  "syntax": "os.rename(...)",
  "description": "ファイルやディレクトリの名前を変更する（移動もできる）。",
  "example": "import os\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.rename('a.txt', 'b.txt')\nprint(os.path.exists('a.txt'), os.path.exists('b.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.renames",
  "category": "標準ライブラリ",
  "syntax": "os.renames(...)",
  "description": "名前を変更し、必要な中間ディレクトリを作り、空になった旧親を削除する。",
  "example": "import os\nos.makedirs('x/y')\nfd = os.open('x/y/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.renames('x/y/f.txt', 'p/q/g.txt')\nprint(os.path.exists('p/q/g.txt'), os.path.exists('x'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.replace",
  "category": "標準ライブラリ",
  "syntax": "os.replace(...)",
  "description": "名前を変更し、移動先が存在すれば上書きする。",
  "example": "import os\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'1')\nos.close(fd)\nfd = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'22')\nos.close(fd)\nos.replace('a.txt', 'b.txt')\nprint(os.path.getsize('b.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.rmdir",
  "category": "標準ライブラリ",
  "syntax": "os.rmdir(...)",
  "description": "空のディレクトリを削除する。",
  "example": "import os\nos.mkdir('d')\nos.rmdir('d')\nprint(os.path.exists('d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.scandir",
  "category": "標準ライブラリ",
  "syntax": "os.scandir(...)",
  "description": "ディレクトリ項目（os.DirEntry）のイテレータを返す。項目は呼び出し時点の内容で固定される。",
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(sorted(e.name for e in os.scandir('d')))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.scandir.close",
  "category": "標準ライブラリ",
  "syntax": "os.scandir.close(...)",
  "description": "scandir イテレータを閉じる。以後の取り出しは空になる。",
  "example": "import os\nos.mkdir('d')\nit = os.scandir('d')\nit.close()\nprint(list(it))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_get_priority_max",
  "category": "標準ライブラリ",
  "syntax": "os.sched_get_priority_max(...)",
  "description": "os.sched_get_priority_max は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_get_priority_min",
  "category": "標準ライブラリ",
  "syntax": "os.sched_get_priority_min(...)",
  "description": "os.sched_get_priority_min は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_getaffinity",
  "category": "標準ライブラリ",
  "syntax": "os.sched_getaffinity(...)",
  "description": "os.sched_getaffinity は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_getparam",
  "category": "標準ライブラリ",
  "syntax": "os.sched_getparam(...)",
  "description": "os.sched_getparam は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_getscheduler",
  "category": "標準ライブラリ",
  "syntax": "os.sched_getscheduler(...)",
  "description": "os.sched_getscheduler は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_param",
  "category": "標準ライブラリ",
  "syntax": "os.sched_param",
  "description": "スケジューリングパラメータを表すクラス（sched_priority を保持）。",
  "example": "import os\np = os.sched_param(5)\nprint(p.sched_priority)",
  "caution": "値の保持だけを行います（os.sched_* 系の実スケジューリング操作は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_param.sched_priority",
  "category": "標準ライブラリ",
  "syntax": "os.sched_param.sched_priority",
  "description": "sched_param の属性 sched_priority（スケジューリング優先度）。",
  "example": "import os\nprint(os.sched_param(5).sched_priority)",
  "caution": "値の保持だけを行います（実スケジューリング操作は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_rr_get_interval",
  "category": "標準ライブラリ",
  "syntax": "os.sched_rr_get_interval(...)",
  "description": "os.sched_rr_get_interval は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_setaffinity",
  "category": "標準ライブラリ",
  "syntax": "os.sched_setaffinity(...)",
  "description": "os.sched_setaffinity は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_setparam",
  "category": "標準ライブラリ",
  "syntax": "os.sched_setparam(...)",
  "description": "os.sched_setparam は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_setscheduler",
  "category": "標準ライブラリ",
  "syntax": "os.sched_setscheduler(...)",
  "description": "os.sched_setscheduler は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sched_yield",
  "category": "標準ライブラリ",
  "syntax": "os.sched_yield(...)",
  "description": "os.sched_yield は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのスケジューリング状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sendfile",
  "category": "標準ライブラリ",
  "syntax": "os.sendfile(...)",
  "description": "2つのファイル記述子の間でデータをコピーする。",
  "example": "import os\nsrc = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(src, b'hello')\nos.close(src)\nsrc = os.open('a.txt', os.O_RDONLY)\ndst = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.sendfile(dst, src, 0, 5))\nos.close(src)\nos.close(dst)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sep",
  "category": "標準ライブラリ",
  "syntax": "os.sep",
  "description": "os の定数 sep（値は \"/\"）。",
  "example": "import os\nprint(os.sep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.set_blocking",
  "category": "標準ライブラリ",
  "syntax": "os.set_blocking(...)",
  "description": "ファイル記述子のブロッキングモードを設定する。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.set_blocking(fd, False)\nprint(os.get_blocking(fd))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.set_handle_inheritable",
  "category": "標準ライブラリ",
  "syntax": "os.set_handle_inheritable(...)",
  "description": "os.set_handle_inheritable は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.set_inheritable",
  "category": "標準ライブラリ",
  "syntax": "os.set_inheritable(...)",
  "description": "ファイル記述子が継承可能かを設定する。",
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.set_inheritable(fd, True)\nprint(os.get_inheritable(fd))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setegid",
  "category": "標準ライブラリ",
  "syntax": "os.setegid(...)",
  "description": "os.setegid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.seteuid",
  "category": "標準ライブラリ",
  "syntax": "os.seteuid(...)",
  "description": "os.seteuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setgid",
  "category": "標準ライブラリ",
  "syntax": "os.setgid(...)",
  "description": "os.setgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setgroups",
  "category": "標準ライブラリ",
  "syntax": "os.setgroups(...)",
  "description": "os.setgroups は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setns",
  "category": "標準ライブラリ",
  "syntax": "os.setns(...)",
  "description": "os.setns は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。名前空間の操作を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setpgid",
  "category": "標準ライブラリ",
  "syntax": "os.setpgid(...)",
  "description": "os.setpgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setpgrp",
  "category": "標準ライブラリ",
  "syntax": "os.setpgrp(...)",
  "description": "os.setpgrp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setpriority",
  "category": "標準ライブラリ",
  "syntax": "os.setpriority(...)",
  "description": "os.setpriority は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスのスケジューリング優先度（ホスト状態）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setregid",
  "category": "標準ライブラリ",
  "syntax": "os.setregid(...)",
  "description": "os.setregid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setresgid",
  "category": "標準ライブラリ",
  "syntax": "os.setresgid(...)",
  "description": "os.setresgid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setresuid",
  "category": "標準ライブラリ",
  "syntax": "os.setresuid(...)",
  "description": "os.setresuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setreuid",
  "category": "標準ライブラリ",
  "syntax": "os.setreuid(...)",
  "description": "os.setreuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setsid",
  "category": "標準ライブラリ",
  "syntax": "os.setsid(...)",
  "description": "os.setsid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setuid",
  "category": "標準ライブラリ",
  "syntax": "os.setuid(...)",
  "description": "os.setuid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ホストのユーザ／グループDBと資格情報に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.setxattr",
  "category": "標準ライブラリ",
  "syntax": "os.setxattr(...)",
  "description": "拡張属性を設定する（モデル内の属性として保持）。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.listxattr('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnl",
  "category": "標準ライブラリ",
  "syntax": "os.spawnl(...)",
  "description": "os.spawnl は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnle",
  "category": "標準ライブラリ",
  "syntax": "os.spawnle(...)",
  "description": "os.spawnle は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnlp",
  "category": "標準ライブラリ",
  "syntax": "os.spawnlp(...)",
  "description": "os.spawnlp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnlpe",
  "category": "標準ライブラリ",
  "syntax": "os.spawnlpe(...)",
  "description": "os.spawnlpe は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnv",
  "category": "標準ライブラリ",
  "syntax": "os.spawnv(...)",
  "description": "os.spawnv は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnve",
  "category": "標準ライブラリ",
  "syntax": "os.spawnve(...)",
  "description": "os.spawnve は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnvp",
  "category": "標準ライブラリ",
  "syntax": "os.spawnvp(...)",
  "description": "os.spawnvp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.spawnvpe",
  "category": "標準ライブラリ",
  "syntax": "os.spawnvpe(...)",
  "description": "os.spawnvpe は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.splice",
  "category": "標準ライブラリ",
  "syntax": "os.splice(...)",
  "description": "os.splice は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ディスクリプタ間のゼロコピ転送（パイプ等）を要するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.startfile",
  "category": "標準ライブラリ",
  "syntax": "os.startfile(...)",
  "description": "os.startfile は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat",
  "category": "標準ライブラリ",
  "syntax": "os.stat(...)",
  "description": "パス（またはファイル記述子）のステータス情報を返す。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nprint(os.stat('f.txt').st_size)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result",
  "description": "os.stat() の結果を表すシーケンス型クラス（10要素のタプル互換）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\nprint(st.st_mode, st.st_size, len(st))",
  "caution": "os.stat() の結果として得る場合は仮想ファイルシステムの値です。直接構築した場合は ns 系属性は実物どおり None になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_atime",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_atime",
  "description": "最終アクセス時刻（秒）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_atime)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_atime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_atime_ns",
  "description": "最終アクセス時刻（ナノ秒）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_atime_ns)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_birthtime",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_birthtime",
  "description": "stat_result の属性 st_birthtime（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_birthtime)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_birthtime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_birthtime_ns",
  "description": "stat_result の属性 st_birthtime_ns（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_birthtime_ns)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_blksize",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_blksize",
  "description": "ファイルシステムのブロックサイズ（モデルでは 4096）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_blksize)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_blocks",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_blocks",
  "description": "割り当てられた 512 バイトブロック数。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.stat('f').st_blocks)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_creator",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_creator",
  "description": "stat_result の属性 st_creator（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_creator)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_ctime",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_ctime",
  "description": "メタデータの最終変更時刻（モデルでは論理時計の値）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ctime > 0)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_ctime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_ctime_ns",
  "description": "メタデータの最終変更時刻（ナノ秒。モデルでは論理時計の値）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ctime_ns > 0)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_dev",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_dev",
  "description": "ファイルのあるデバイス番号（モデルでは固定値）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_dev == os.stat('f').st_dev)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_file_attributes",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_file_attributes",
  "description": "stat_result の属性 st_file_attributes（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_file_attributes)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_flags",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_flags",
  "description": "stat_result の属性 st_flags（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_flags)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_fstype",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_fstype",
  "description": "stat_result の属性 st_fstype（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_fstype)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_gen",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_gen",
  "description": "stat_result の属性 st_gen（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_gen)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_gid",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_gid",
  "description": "所有者のグループ ID（モデルでは固定で 0）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_gid)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_ino",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_ino",
  "description": "inode 番号（モデルが割り当てる連番）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ino > 0)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_mode",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_mode",
  "description": "ファイルのモード（種別と権限ビット）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mode)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_mtime",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_mtime",
  "description": "最終更新時刻（秒）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mtime)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_mtime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_mtime_ns",
  "description": "最終更新時刻（ナノ秒）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mtime_ns)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_nlink",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_nlink",
  "description": "ハードリンク数（モデルでは常に 1）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_nlink)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_rdev",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_rdev",
  "description": "デバイスファイルのデバイス種別（通常ファイルでは 0）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_rdev)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_reparse_tag",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_reparse_tag",
  "description": "stat_result の属性 st_reparse_tag（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_reparse_tag)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_rsize",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_rsize",
  "description": "stat_result の属性 st_rsize（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_rsize)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_size",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_size",
  "description": "ファイルの大きさ（バイト数）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_size)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_type",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_type",
  "description": "stat_result の属性 st_type（他のプラットフォーム専用）。",
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_type)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.stat_result.st_uid",
  "category": "標準ライブラリ",
  "syntax": "os.stat_result.st_uid",
  "description": "所有者のユーザ ID（モデルでは固定で 0）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_uid)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。存在しないパスについては実物どおり False／例外になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs(...)",
  "description": "os.statvfs は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result",
  "description": "os.statvfs() の結果を表すシーケンス型クラス（10要素のタプル互換）。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bsize, v.f_namemax, len(v))",
  "caution": "直接構築した場合の値です（os.statvfs 自体は実ファイルシステムの状態に依存するため未対応）。f_fsid はタプルには含まれず、構築時は実物どおり None です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_bavail",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_bavail",
  "description": "statvfs_result の属性 f_bavail。非特権ユーザが使える空きブロック数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bavail)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_bfree",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_bfree",
  "description": "statvfs_result の属性 f_bfree。空きブロック数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bfree)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_blocks",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_blocks",
  "description": "statvfs_result の属性 f_blocks。総ブロック数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_blocks)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_bsize",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_bsize",
  "description": "statvfs_result の属性 f_bsize。推奨ブロックサイズ。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bsize)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_favail",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_favail",
  "description": "statvfs_result の属性 f_favail。非特権ユーザが使える空き inode 数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_favail)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_ffree",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_ffree",
  "description": "statvfs_result の属性 f_ffree。空き inode 数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_ffree)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_files",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_files",
  "description": "statvfs_result の属性 f_files。総 inode 数。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_files)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_flag",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_flag",
  "description": "statvfs_result の属性 f_flag。マウントフラグ。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_flag)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_frsize",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_frsize",
  "description": "statvfs_result の属性 f_frsize。基本ブロックサイズ。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_frsize)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_fsid",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_fsid",
  "description": "statvfs_result の属性 f_fsid。ファイルシステム ID（タプルには含まれない追加属性。構築時は None）。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_fsid)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statvfs_result.f_namemax",
  "category": "標準ライブラリ",
  "syntax": "os.statvfs_result.f_namemax",
  "description": "statvfs_result の属性 f_namemax。ファイル名の最大長。",
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_namemax)",
  "caution": "直接構築した statvfs_result の属性です（os.statvfs 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx",
  "category": "標準ライブラリ",
  "syntax": "os.statx(...)",
  "description": "os.statx は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result",
  "description": "os.statx_result は os のクラスです。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atime",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atime",
  "description": "os.statx_result.stx_atime は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atime_ns",
  "description": "os.statx_result.stx_atime_ns は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atomic_write_segments_max",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atomic_write_segments_max",
  "description": "os.statx_result.stx_atomic_write_segments_max は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atomic_write_unit_max",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atomic_write_unit_max",
  "description": "os.statx_result.stx_atomic_write_unit_max は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atomic_write_unit_max_opt",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atomic_write_unit_max_opt",
  "description": "os.statx_result.stx_atomic_write_unit_max_opt は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_atomic_write_unit_min",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_atomic_write_unit_min",
  "description": "os.statx_result.stx_atomic_write_unit_min は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_attributes",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_attributes",
  "description": "os.statx_result.stx_attributes は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_attributes_mask",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_attributes_mask",
  "description": "os.statx_result.stx_attributes_mask は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_blksize",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_blksize",
  "description": "os.statx_result.stx_blksize は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_blocks",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_blocks",
  "description": "os.statx_result.stx_blocks は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_btime",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_btime",
  "description": "os.statx_result.stx_btime は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_btime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_btime_ns",
  "description": "os.statx_result.stx_btime_ns は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_ctime",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_ctime",
  "description": "os.statx_result.stx_ctime は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_ctime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_ctime_ns",
  "description": "os.statx_result.stx_ctime_ns は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dev",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dev",
  "description": "os.statx_result.stx_dev は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dev_major",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dev_major",
  "description": "os.statx_result.stx_dev_major は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dev_minor",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dev_minor",
  "description": "os.statx_result.stx_dev_minor は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dio_mem_align",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dio_mem_align",
  "description": "os.statx_result.stx_dio_mem_align は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dio_offset_align",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dio_offset_align",
  "description": "os.statx_result.stx_dio_offset_align は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_dio_read_offset_align",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_dio_read_offset_align",
  "description": "os.statx_result.stx_dio_read_offset_align は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_gid",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_gid",
  "description": "os.statx_result.stx_gid は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_ino",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_ino",
  "description": "os.statx_result.stx_ino は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_mask",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_mask",
  "description": "os.statx_result.stx_mask は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_mnt_id",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_mnt_id",
  "description": "os.statx_result.stx_mnt_id は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_mode",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_mode",
  "description": "os.statx_result.stx_mode は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_mtime",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_mtime",
  "description": "os.statx_result.stx_mtime は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_mtime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_mtime_ns",
  "description": "os.statx_result.stx_mtime_ns は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_nlink",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_nlink",
  "description": "os.statx_result.stx_nlink は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_rdev",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_rdev",
  "description": "os.statx_result.stx_rdev は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_rdev_major",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_rdev_major",
  "description": "os.statx_result.stx_rdev_major は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_rdev_minor",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_rdev_minor",
  "description": "os.statx_result.stx_rdev_minor は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_size",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_size",
  "description": "os.statx_result.stx_size は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_subvol",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_subvol",
  "description": "os.statx_result.stx_subvol は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.statx_result.stx_uid",
  "category": "標準ライブラリ",
  "syntax": "os.statx_result.stx_uid",
  "description": "os.statx_result.stx_uid は os の属性です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には statx 自体が存在しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.strerror",
  "category": "標準ライブラリ",
  "syntax": "os.strerror(...)",
  "description": "エラー番号に対応するメッセージ文字列を返す。",
  "example": "import os\nprint(os.strerror(2))",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.supports_bytes_environ",
  "category": "標準ライブラリ",
  "syntax": "os.supports_bytes_environ",
  "description": "os の定数 supports_bytes_environ（値は true）。",
  "example": "import os\nprint(os.supports_bytes_environ)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.supports_dir_fd",
  "category": "標準ライブラリ",
  "syntax": "os.supports_dir_fd",
  "description": "os.supports_dir_fd は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。関数オブジェクトの集合であり、対応状況への自己言及的な値のためモデルでは表現しない。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.supports_effective_ids",
  "category": "標準ライブラリ",
  "syntax": "os.supports_effective_ids",
  "description": "os.supports_effective_ids は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。関数オブジェクトの集合であり、対応状況への自己言及的な値のためモデルでは表現しない。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.supports_fd",
  "category": "標準ライブラリ",
  "syntax": "os.supports_fd",
  "description": "os.supports_fd は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。関数オブジェクトの集合であり、対応状況への自己言及的な値のためモデルでは表現しない。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.supports_follow_symlinks",
  "category": "標準ライブラリ",
  "syntax": "os.supports_follow_symlinks",
  "description": "os.supports_follow_symlinks は os のデータです。",
  "caution": "本アプリの高度モードでは未対応です。関数オブジェクトの集合であり、対応状況への自己言及的な値のためモデルでは表現しない。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.symlink",
  "category": "標準ライブラリ",
  "syntax": "os.symlink(...)",
  "description": "os.symlink は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。リンクは仮想 FS の前提として再現しないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sync",
  "category": "標準ライブラリ",
  "syntax": "os.sync(...)",
  "description": "os.sync は os の関数です。",
  "example": "import os\nprint(os.sync())",
  "caution": "仮想 FS はメモリ内に保持され、書き出し先の実ストレージが無いため、何もせず None を返します（実物でも戻り値は None）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sysconf",
  "category": "標準ライブラリ",
  "syntax": "os.sysconf(...)",
  "description": "os.sysconf は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.sysconf_names",
  "category": "標準ライブラリ",
  "syntax": "os.sysconf_names",
  "description": "os の定数 sysconf_names（名前から値への対応表）。",
  "example": "import os\nprint(os.sysconf_names['SC_PAGESIZE'])",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.system",
  "category": "標準ライブラリ",
  "syntax": "os.system(...)",
  "description": "os.system は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの生成・実行・終了を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.tcgetpgrp",
  "category": "標準ライブラリ",
  "syntax": "os.tcgetpgrp(...)",
  "description": "os.tcgetpgrp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.tcsetpgrp",
  "category": "標準ライブラリ",
  "syntax": "os.tcsetpgrp(...)",
  "description": "os.tcsetpgrp は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスグループ／セッションの状態に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.terminal_size",
  "category": "標準ライブラリ",
  "syntax": "os.terminal_size",
  "description": "端末サイズを表すシーケンス型クラス（columns, lines）。",
  "example": "import os\nt = os.terminal_size((80, 24))\nprint(t.columns, t.lines)",
  "caution": "直接構築した場合の値です（os.get_terminal_size は実端末に依存するため未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.terminal_size.columns",
  "category": "標準ライブラリ",
  "syntax": "os.terminal_size.columns",
  "description": "terminal_size の属性 columns（端末の列数）。",
  "example": "import os\nprint(os.terminal_size((80, 24)).columns)",
  "caution": "直接構築した terminal_size の属性です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.terminal_size.lines",
  "category": "標準ライブラリ",
  "syntax": "os.terminal_size.lines",
  "description": "terminal_size の属性 lines（端末の行数）。",
  "example": "import os\nprint(os.terminal_size((80, 24)).lines)",
  "caution": "直接構築した terminal_size の属性です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.timerfd_create",
  "category": "標準ライブラリ",
  "syntax": "os.timerfd_create(...)",
  "description": "os.timerfd_create は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.timerfd_gettime",
  "category": "標準ライブラリ",
  "syntax": "os.timerfd_gettime(...)",
  "description": "os.timerfd_gettime は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.timerfd_gettime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.timerfd_gettime_ns(...)",
  "description": "os.timerfd_gettime_ns は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.timerfd_settime",
  "category": "標準ライブラリ",
  "syntax": "os.timerfd_settime(...)",
  "description": "os.timerfd_settime は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.timerfd_settime_ns",
  "category": "標準ライブラリ",
  "syntax": "os.timerfd_settime_ns(...)",
  "description": "os.timerfd_settime_ns は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times",
  "category": "標準ライブラリ",
  "syntax": "os.times(...)",
  "description": "os.times は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result",
  "category": "標準ライブラリ",
  "syntax": "os.times_result",
  "description": "os.times() の結果を表すシーケンス型クラス（5要素のタプル互換）。実型は posix.times_result で、repr や型表示では posix. 接頭辞になります。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.user, t.elapsed, len(t))",
  "caution": "直接構築した場合の値です（os.times 自体は実ホストの情報に依存するため未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result.user",
  "category": "標準ライブラリ",
  "syntax": "os.times_result.user",
  "description": "times_result の属性 user。ユーザー時間（秒）。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.user)",
  "caution": "直接構築した times_result の属性です（os.times 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result.system",
  "category": "標準ライブラリ",
  "syntax": "os.times_result.system",
  "description": "times_result の属性 system。システム時間（秒）。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.system)",
  "caution": "直接構築した times_result の属性です（os.times 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result.children_user",
  "category": "標準ライブラリ",
  "syntax": "os.times_result.children_user",
  "description": "times_result の属性 children_user。子プロセスのユーザー時間（秒）。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.children_user)",
  "caution": "直接構築した times_result の属性です（os.times 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result.children_system",
  "category": "標準ライブラリ",
  "syntax": "os.times_result.children_system",
  "description": "times_result の属性 children_system。子プロセスのシステム時間（秒）。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.children_system)",
  "caution": "直接構築した times_result の属性です（os.times 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.times_result.elapsed",
  "category": "標準ライブラリ",
  "syntax": "os.times_result.elapsed",
  "description": "times_result の属性 elapsed。過去の固定時点からの実経過時間（秒）。",
  "example": "import os\nt = os.times_result((1, 2, 3, 4, 5))\nprint(t.elapsed)",
  "caution": "直接構築した times_result の属性です（os.times 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.truncate",
  "category": "標準ライブラリ",
  "syntax": "os.truncate(...)",
  "description": "パスのファイルを長さで切り詰める。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.truncate('f.txt', 2)\nprint(os.path.getsize('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.ttyname",
  "category": "標準ライブラリ",
  "syntax": "os.ttyname(...)",
  "description": "ファイル記述子に対応する端末デバイス名を返す。モデルには端末が無いため常に OSError。",
  "example": "import os\ntry:\n    os.ttyname(1)\nexcept OSError:\n    print('OSError')",
  "caution": "モデルには端末が存在しないため、実物で端末でない場合と同じく常に OSError（ENOTTY）になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.umask",
  "category": "標準ライブラリ",
  "syntax": "os.umask(...)",
  "description": "ファイル作成マスクを取得し、新しい値を設定する（実行開始時は 0o022）。",
  "example": "import os\nold = os.umask(0o027)\nprint(oct(old))\nos.umask(old)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname",
  "category": "標準ライブラリ",
  "syntax": "os.uname(...)",
  "description": "os.uname は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。実ホストの構成・負荷・実時刻に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result",
  "description": "os.uname() の結果を表すシーケンス型クラス（5要素のタプル互換）。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.sysname, u.machine)",
  "caution": "直接構築した場合の値です（os.uname 自体は実ホストの情報に依存するため未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result.machine",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result.machine",
  "description": "uname_result の属性 machine。ハードウェア種別。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.machine)",
  "caution": "直接構築した uname_result の属性です（os.uname 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result.nodename",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result.nodename",
  "description": "uname_result の属性 nodename。ホスト名。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.nodename)",
  "caution": "直接構築した uname_result の属性です（os.uname 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result.release",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result.release",
  "description": "uname_result の属性 release。OS のリリース。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.release)",
  "caution": "直接構築した uname_result の属性です（os.uname 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result.sysname",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result.sysname",
  "description": "uname_result の属性 sysname。OS 名。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.sysname)",
  "caution": "直接構築した uname_result の属性です（os.uname 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.uname_result.version",
  "category": "標準ライブラリ",
  "syntax": "os.uname_result.version",
  "description": "uname_result の属性 version。OS のバージョン。",
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.version)",
  "caution": "直接構築した uname_result の属性です（os.uname 自体は未対応）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.unlink",
  "category": "標準ライブラリ",
  "syntax": "os.unlink(...)",
  "description": "ファイルを削除する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.unlink('f.txt')\nprint(os.path.exists('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.unlockpt",
  "category": "標準ライブラリ",
  "syntax": "os.unlockpt(...)",
  "description": "os.unlockpt は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.unsetenv",
  "category": "標準ライブラリ",
  "syntax": "os.unsetenv(...)",
  "description": "os.unsetenv は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。プロセスの環境変数（実環境）に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.unshare",
  "category": "標準ライブラリ",
  "syntax": "os.unshare(...)",
  "description": "os.unshare は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。名前空間の操作を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.urandom",
  "category": "標準ライブラリ",
  "syntax": "os.urandom(...)",
  "description": "os.urandom は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。OS の乱数源から読み取るため（結果が非決定的になる）。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.utime",
  "category": "標準ライブラリ",
  "syntax": "os.utime(...)",
  "description": "パスのアクセス時刻と更新時刻を設定する。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f.txt', ns=(1000000000, 2000000000))\nst = os.stat('f.txt')\nprint(st.st_atime, st.st_mtime)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.wait",
  "category": "標準ライブラリ",
  "syntax": "os.wait(...)",
  "description": "os.wait は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.wait3",
  "category": "標準ライブラリ",
  "syntax": "os.wait3(...)",
  "description": "os.wait3 は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.wait4",
  "category": "標準ライブラリ",
  "syntax": "os.wait4(...)",
  "description": "os.wait4 は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.waitid",
  "category": "標準ライブラリ",
  "syntax": "os.waitid(...)",
  "description": "os.waitid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.waitpid",
  "category": "標準ライブラリ",
  "syntax": "os.waitpid(...)",
  "description": "os.waitpid は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。他プロセスの状態監視・シグナル送信を伴うため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.waitstatus_to_exitcode",
  "category": "標準ライブラリ",
  "syntax": "os.waitstatus_to_exitcode(...)",
  "description": "プロセス終了ステータスを終了コード（シグナル終了時は負値）に変換する。",
  "example": "import os\nprint(os.waitstatus_to_exitcode(256))\nprint(os.waitstatus_to_exitcode(9))",
  "caution": "引数のステータス値だけから決まる純粋な計算です。プロセスの起動・監視は行いません。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.walk",
  "category": "標準ライブラリ",
  "syntax": "os.walk(...)",
  "description": "os.walk は os の関数です。",
  "caution": "本アプリの高度モードでは未対応です。ジェネレータの再開時意味論（yield 後に呼び出し側が書き換えた dirnames リストを再読して剪定する仕様）を、本エンジンの値モデル（イテレータは全件実体化か、枯渇シグナルを外部から生成できない pull 型のみ）では再現できないため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.write",
  "category": "標準ライブラリ",
  "syntax": "os.write(...)",
  "description": "ファイル記述子にバイト列を書き込み、書き込んだバイト数を返す。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.write(fd, b'hello'))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.writev",
  "category": "標準ライブラリ",
  "syntax": "os.writev(...)",
  "description": "複数のバッファをまとめて書き込む。",
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.writev(fd, [b'ab', b'cd']))\nos.close(fd)\nprint(os.path.getsize('f.txt'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、内容はメモリ内に保持され、実ファイルには触れません）に対する操作です。権限は固定ユーザ（uid=0／gid=0）と固定 umask 0o022 の前提で判定し、リンク・マウント・端末は再現しません。時刻はモデルの論理時計で決まります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.html"
 },
 {
  "name": "os.path.ALLOW_MISSING",
  "category": "標準ライブラリ",
  "syntax": "os.path.ALLOW_MISSING",
  "description": "os.path のデータ。パス処理で使うセンチネル値。",
  "example": "import os\nprint(os.path.ALLOW_MISSING)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.ALL_BUT_LAST",
  "category": "標準ライブラリ",
  "syntax": "os.path.ALL_BUT_LAST",
  "description": "os.path のデータ（Windows のパス処理専用）。",
  "example": "import os\ntry:\n    print(os.path.ALL_BUT_LAST)\nexcept AttributeError:\n    print('AttributeError')",
  "caution": "モデルプラットフォーム（Linux／CPython 3.12.3）には存在しない名前です。実物どおり AttributeError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.abspath",
  "category": "標準ライブラリ",
  "syntax": "os.path.abspath(...)",
  "description": "絶対パスに変換する（作業ディレクトリを基準にする）。",
  "example": "import os\nprint(os.path.isabs(os.path.abspath('a/b')))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.altsep",
  "category": "標準ライブラリ",
  "syntax": "os.path.altsep",
  "description": "os.path の定数 altsep（値は None）。",
  "example": "import os\nprint(os.path.altsep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.basename",
  "category": "標準ライブラリ",
  "syntax": "os.path.basename(...)",
  "description": "パスの末尾要素を返す。",
  "example": "import os\nprint(os.path.basename('a/b/c.txt'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.commonpath",
  "category": "標準ライブラリ",
  "syntax": "os.path.commonpath(...)",
  "description": "複数のパスに共通する最長の部分パスを返す。",
  "example": "import os\nprint(os.path.commonpath(['/a/b', '/a/c']))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.commonprefix",
  "category": "標準ライブラリ",
  "syntax": "os.path.commonprefix(...)",
  "description": "複数のパスに共通する最長の接頭辞を文字単位で返す。",
  "example": "import os\nprint(os.path.commonprefix(['/a/b', '/a/c']))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.dirname",
  "category": "標準ライブラリ",
  "syntax": "os.path.dirname(...)",
  "description": "パスのディレクトリ部を返す。",
  "example": "import os\nprint(os.path.dirname('a/b/c.txt'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.exists",
  "category": "標準ライブラリ",
  "syntax": "os.path.exists(...)",
  "description": "パスが存在するかを返す。",
  "example": "import os\nos.mkdir('d')\nprint(os.path.exists('d'), os.path.exists('x'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.extsep",
  "category": "標準ライブラリ",
  "syntax": "os.path.extsep",
  "description": "os.path の定数 extsep（値は \".\"）。",
  "example": "import os\nprint(os.path.extsep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.expanduser",
  "category": "標準ライブラリ",
  "syntax": "os.path.expanduser(...)",
  "description": "先頭の ~ をホームディレクトリに展開する。モデルではホームが定まらないため展開しない（~ のまま返す）。",
  "example": "import os\nprint(os.path.expanduser('a/b'))",
  "caution": "モデルでは実環境のホームディレクトリを参照しないため、実物で展開先が定まらない場合と同じく展開せずに返します。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.expandvars",
  "category": "標準ライブラリ",
  "syntax": "os.path.expandvars(...)",
  "description": "パス中の環境変数参照を展開する。モデルでは環境変数を参照しないため展開しない。",
  "example": "import os\nprint(os.path.expandvars('a/b'))",
  "caution": "モデルでは実環境の環境変数を参照しないため、展開せずに返します。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.getatime",
  "category": "標準ライブラリ",
  "syntax": "os.path.getatime(...)",
  "description": "最終アクセス時刻を返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f', (1000000000, 2000000000))\nprint(os.path.getatime('f'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.getctime",
  "category": "標準ライブラリ",
  "syntax": "os.path.getctime(...)",
  "description": "メタデータの最終変更時刻を返す（モデルでは論理時計の値）。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.getctime('f') > 0)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.getmtime",
  "category": "標準ライブラリ",
  "syntax": "os.path.getmtime(...)",
  "description": "最終更新時刻を返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f', (1000000000, 2000000000))\nprint(os.path.getmtime('f'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.getsize",
  "category": "標準ライブラリ",
  "syntax": "os.path.getsize(...)",
  "description": "ファイルの大きさをバイト数で返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nprint(os.path.getsize('f'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isabs",
  "category": "標準ライブラリ",
  "syntax": "os.path.isabs(...)",
  "description": "絶対パスかを判定する。",
  "example": "import os\nprint(os.path.isabs('/a'), os.path.isabs('a/b'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isdevdrive",
  "category": "標準ライブラリ",
  "syntax": "os.path.isdevdrive(...)",
  "description": "os.path.isdevdrive は os.path の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os.path には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isdir",
  "category": "標準ライブラリ",
  "syntax": "os.path.isdir(...)",
  "description": "ディレクトリかを返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.mkdir('d')\nprint(os.path.isdir('d'), os.path.isdir('f'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isfile",
  "category": "標準ライブラリ",
  "syntax": "os.path.isfile(...)",
  "description": "通常ファイルかを返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.mkdir('d')\nprint(os.path.isfile('f'), os.path.isfile('d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isjunction",
  "category": "標準ライブラリ",
  "syntax": "os.path.isjunction(...)",
  "description": "ジャンクションかを返す（POSIX では常に False）。",
  "example": "import os\nos.mkdir('d')\nprint(os.path.isjunction('d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.islink",
  "category": "標準ライブラリ",
  "syntax": "os.path.islink(...)",
  "description": "シンボリックリンクかを返す。モデルにはリンクが無いため常に False。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.islink('f'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.ismount",
  "category": "標準ライブラリ",
  "syntax": "os.path.ismount(...)",
  "description": "マウントポイントかを返す。モデルではルートだけがマウントポイント。",
  "example": "import os\nos.mkdir('d')\nprint(os.path.ismount('/'), os.path.ismount('d'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.isreserved",
  "category": "標準ライブラリ",
  "syntax": "os.path.isreserved(...)",
  "description": "os.path.isreserved は os.path の関数です。",
  "caution": "本アプリの高度モードでは未対応です。モデルプラットフォーム（Linux／CPython 3.12.3）の os.path には存在しない関数のため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.join",
  "category": "標準ライブラリ",
  "syntax": "os.path.join(...)",
  "description": "パス要素を結合する。",
  "example": "import os\nprint(os.path.join('a', 'b', 'c.txt'))\nprint(os.path.join('a', '/b'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.lexists",
  "category": "標準ライブラリ",
  "syntax": "os.path.lexists(...)",
  "description": "パスが存在するかを返す（壊れたリンクも存在するとみなす。モデルにはリンクが無いため exists と同じ）。",
  "example": "import os\nos.mkdir('d')\nprint(os.path.lexists('d'), os.path.lexists('x'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.normcase",
  "category": "標準ライブラリ",
  "syntax": "os.path.normcase(...)",
  "description": "パスの大文字小文字を正規化する（POSIX ではそのまま返す）。",
  "example": "import os\nprint(os.path.normcase('Ab/C'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.normpath",
  "category": "標準ライブラリ",
  "syntax": "os.path.normpath(...)",
  "description": "パスを正規化する（重複した区切りや . / .. を整理する）。",
  "example": "import os\nprint(os.path.normpath('a//b/../c'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.realpath",
  "category": "標準ライブラリ",
  "syntax": "os.path.realpath(...)",
  "description": "正規のパスに変換する（モデルにはリンクが無いため字句的な解決のみ）。",
  "example": "import os\nprint(os.path.realpath('a/../b') == os.path.abspath('b'))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.relpath",
  "category": "標準ライブラリ",
  "syntax": "os.path.relpath(...)",
  "description": "開始ディレクトリから見た相対パスを返す。",
  "example": "import os\nprint(os.path.relpath('/a/b/c', '/a'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.samefile",
  "category": "標準ライブラリ",
  "syntax": "os.path.samefile(...)",
  "description": "2つのパスが同じファイルを指すかを返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.samefile('f', 'f'), os.path.samefile('f', 'g') if os.path.exists('g') else False)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.sameopenfile",
  "category": "標準ライブラリ",
  "syntax": "os.path.sameopenfile(...)",
  "description": "2つのファイル記述子が同じファイルを指すかを返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nprint(os.path.sameopenfile(fd, fd))\nos.close(fd)",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.samestat",
  "category": "標準ライブラリ",
  "syntax": "os.path.samestat(...)",
  "description": "2つの stat 結果が同じファイルを指すかを返す。",
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.samestat(os.stat('f'), os.stat('f')))",
  "caution": "仮想ファイルシステム（実行開始時は空で、実ファイルには触れません）に対する照会です。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.sep",
  "category": "標準ライブラリ",
  "syntax": "os.path.sep",
  "description": "os.path の定数 sep（値は \"/\"）。",
  "example": "import os\nprint(os.path.sep)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.split",
  "category": "標準ライブラリ",
  "syntax": "os.path.split(...)",
  "description": "パスを（ディレクトリ部, 末尾要素）に分割する。",
  "example": "import os\nprint(os.path.split('a/b/c.txt'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.splitdrive",
  "category": "標準ライブラリ",
  "syntax": "os.path.splitdrive(...)",
  "description": "パスを（ドライブ部, 残り）に分割する（POSIX ではドライブ部は常に空）。",
  "example": "import os\nprint(os.path.splitdrive('/a/b'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.splitext",
  "category": "標準ライブラリ",
  "syntax": "os.path.splitext(...)",
  "description": "パスを（拡張子を除いた部分, 拡張子）に分割する。",
  "example": "import os\nprint(os.path.splitext('a/b.tar.gz'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.splitroot",
  "category": "標準ライブラリ",
  "syntax": "os.path.splitroot(...)",
  "description": "パスを（ドライブ部, ルート部, 残り）に分割する。",
  "example": "import os\nprint(os.path.splitroot('/a/b'))",
  "caution": "パス文字列だけの純粋な計算です（ファイルの有無は問いません）。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "os.path.supports_unicode_filenames",
  "category": "標準ライブラリ",
  "syntax": "os.path.supports_unicode_filenames",
  "description": "os.path のデータ。任意の Unicode 文字列をファイル名に使えるかを表す（このプラットフォームでは False）。",
  "example": "import os\nprint(os.path.supports_unicode_filenames)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/os.path.html"
 },
 {
  "name": "posix.environ",
  "category": "標準ライブラリ",
  "syntax": "posix.environ",
  "description": "posix.environ は posix のデータです。",
  "caution": "本アプリの高度モードでは未対応です。実環境の環境変数を表すオブジェクトであり、実ホストの環境に依存するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/posix.html"
 },
 {
  "name": "pwd.getpwall",
  "category": "標準ライブラリ",
  "syntax": "pwd.getpwall(...)",
  "description": "pwd.getpwall は pwd の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のパスワードデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/pwd.html"
 },
 {
  "name": "pwd.getpwnam",
  "category": "標準ライブラリ",
  "syntax": "pwd.getpwnam(...)",
  "description": "pwd.getpwnam は pwd の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のパスワードデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/pwd.html"
 },
 {
  "name": "pwd.getpwuid",
  "category": "標準ライブラリ",
  "syntax": "pwd.getpwuid(...)",
  "description": "pwd.getpwuid は pwd の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のパスワードデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/pwd.html"
 },
 {
  "name": "grp.getgrall",
  "category": "標準ライブラリ",
  "syntax": "grp.getgrall(...)",
  "description": "grp.getgrall は grp の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のグループデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/grp.html"
 },
 {
  "name": "grp.getgrgid",
  "category": "標準ライブラリ",
  "syntax": "grp.getgrgid(...)",
  "description": "grp.getgrgid は grp の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のグループデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/grp.html"
 },
 {
  "name": "grp.getgrnam",
  "category": "標準ライブラリ",
  "syntax": "grp.getgrnam(...)",
  "description": "grp.getgrnam は grp の関数です。",
  "caution": "本アプリの高度モードでは未対応です。Unix のグループデータベースを参照するため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/grp.html"
 },
 {
  "name": "fcntl.LOCK_EX",
  "category": "標準ライブラリ",
  "syntax": "fcntl.LOCK_EX",
  "description": "fcntl の定数 LOCK_EX（値は 2）。ファイルロックの操作種別を表す。",
  "example": "import fcntl\nprint(fcntl.LOCK_EX)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.LOCK_NB",
  "category": "標準ライブラリ",
  "syntax": "fcntl.LOCK_NB",
  "description": "fcntl の定数 LOCK_NB（値は 4）。ファイルロックの操作種別を表す。",
  "example": "import fcntl\nprint(fcntl.LOCK_NB)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.LOCK_SH",
  "category": "標準ライブラリ",
  "syntax": "fcntl.LOCK_SH",
  "description": "fcntl の定数 LOCK_SH（値は 1）。ファイルロックの操作種別を表す。",
  "example": "import fcntl\nprint(fcntl.LOCK_SH)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.LOCK_UN",
  "category": "標準ライブラリ",
  "syntax": "fcntl.LOCK_UN",
  "description": "fcntl の定数 LOCK_UN（値は 8）。ファイルロックの操作種別を表す。",
  "example": "import fcntl\nprint(fcntl.LOCK_UN)",
  "caution": "値はモデルプラットフォーム（Linux／CPython 3.12.3）の実測値に固定しています。他のプラットフォームでは値が異なる場合があります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.fcntl",
  "category": "標準ライブラリ",
  "syntax": "fcntl.fcntl(...)",
  "description": "fcntl.fcntl は fcntl の関数です。",
  "example": "import os, fcntl\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(fcntl.fcntl(fd, fcntl.F_GETFD))\nprint(fcntl.fcntl(fd, fcntl.F_GETFL))\nos.close(fd)",
  "caution": "fd のフラグ操作（F_DUPFD／F_GETFD／F_SETFD／F_GETFL／F_SETFL）は仮想 FS の fd 状態として再現します。バイト範囲ロックのコマンド（F_GETLK 等、flock 構造体の受け渡しが必要）とデバイス制御系のコマンドは未対応です。F_GETFL にはモデルプラットフォームの実測どおり O_LARGEFILE が含まれます。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.flock",
  "category": "標準ライブラリ",
  "syntax": "fcntl.flock(...)",
  "description": "fcntl.flock は fcntl の関数です。",
  "example": "import os, fcntl\nfd1 = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nfd2 = os.open('f.txt', os.O_RDWR)\nfcntl.flock(fd1, fcntl.LOCK_EX)\ntry:\n    fcntl.flock(fd2, fcntl.LOCK_EX | fcntl.LOCK_NB)\n    print('acquired')\nexcept BlockingIOError:\n    print('blocked')\nfcntl.flock(fd1, fcntl.LOCK_UN)\nfcntl.flock(fd2, fcntl.LOCK_EX | fcntl.LOCK_NB)\nprint('acquired')",
  "caution": "ロックはオープン・ファイル・ディスクリプション単位の状態として保持し、fd を閉じると解放されます。競合時は実物では待機しますが、モデルでは待機できないため LOCK_NB の有無によらず BlockingIOError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.ioctl",
  "category": "標準ライブラリ",
  "syntax": "fcntl.ioctl(...)",
  "description": "fcntl.ioctl は fcntl の関数です。",
  "caution": "本アプリの高度モードでは未対応です。デバイス固有の制御コマンドを実ホストへ送るため。",
  "status": "unsupported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 },
 {
  "name": "fcntl.lockf",
  "category": "標準ライブラリ",
  "syntax": "fcntl.lockf(...)",
  "description": "fcntl.lockf は fcntl の関数です。",
  "example": "import os, fcntl\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(fcntl.lockf(fd, os.F_LOCK))\nprint(fcntl.lockf(fd, os.F_TEST))\nos.close(fd)",
  "caution": "POSIX のバイト範囲ロックはプロセス単位で所有され、単一プロセスのモデル内では競合しないため常に成功し None を返します。モデルプラットフォーム（CPython 3.12.3）の実測どおり、F_LOCK／F_TLOCK／F_TEST 以外の操作（F_ULOCK を含む）は ValueError になります。",
  "status": "supported",
  "source": "https://docs.python.org/3/library/fcntl.html"
 }
];
