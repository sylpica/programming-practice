/* X8（Python 仮想 FS 表面の対応化）の期待値。example・監査プローブとも
 * 実 CPython 3.12.3（Linux、この VM の /usr/bin/python3、空の一時
 * ディレクトリを cwd・umask 0o022・PYTHONHASHSEED=0）で実走して生成。
 * X8_EXPECTED は対応化 76 件＋未検証に分類した contextlib.chdir の
 * example（__enter__/__exit__ 直接呼び出しは実走照合済み）。 */
export const X8_EXPECTED = {
 "os.chown": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.chown('f.txt', 1000, 100)\nprint(os.stat('f.txt').st_uid, os.stat('f.txt').st_gid)",
  "stdout": "1000 100",
  "exc": null
 },
 "os.fchown": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.fchown(fd, 1000, 100)\nprint(os.fstat(fd).st_uid, os.fstat(fd).st_gid)\nos.close(fd)",
  "stdout": "1000 100",
  "exc": null
 },
 "os.lchown": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.lchown('f.txt', 1000, 100)\nprint(os.stat('f.txt').st_uid, os.stat('f.txt').st_gid)",
  "stdout": "1000 100",
  "exc": null
 },
 "os.readlink": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\ntry:\n    os.readlink('f.txt')\nexcept OSError as e:\n    print(type(e).__name__, e.errno)",
  "stdout": "OSError 22",
  "exc": null
 },
 "os.sync": {
  "example": "import os\nprint(os.sync())",
  "stdout": "None",
  "exc": null
 },
 "os.lockf": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(os.lockf(fd, os.F_LOCK, 0))\nprint(os.lockf(fd, os.F_ULOCK, 0))\nos.close(fd)",
  "stdout": "None\nNone",
  "exc": null
 },
 "os.error": {
  "example": "import os\ntry:\n    raise os.error('boom')\nexcept OSError as e:\n    print('caught', e)",
  "stdout": "caught boom",
  "exc": null
 },
 "fcntl.fcntl": {
  "example": "import os, fcntl\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(fcntl.fcntl(fd, fcntl.F_GETFD))\nprint(fcntl.fcntl(fd, fcntl.F_GETFL))\nos.close(fd)",
  "stdout": "1\n32770",
  "exc": null
 },
 "fcntl.flock": {
  "example": "import os, fcntl\nfd1 = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nfd2 = os.open('f.txt', os.O_RDWR)\nfcntl.flock(fd1, fcntl.LOCK_EX)\ntry:\n    fcntl.flock(fd2, fcntl.LOCK_EX | fcntl.LOCK_NB)\n    print('acquired')\nexcept BlockingIOError:\n    print('blocked')\nfcntl.flock(fd1, fcntl.LOCK_UN)\nfcntl.flock(fd2, fcntl.LOCK_EX | fcntl.LOCK_NB)\nprint('acquired')",
  "stdout": "blocked\nacquired",
  "exc": null
 },
 "fcntl.lockf": {
  "example": "import os, fcntl\nfd = os.open('f.txt', os.O_RDWR | os.O_CREAT)\nprint(fcntl.lockf(fd, os.F_LOCK))\nprint(fcntl.lockf(fd, os.F_TEST))\nos.close(fd)",
  "stdout": "None\nNone",
  "exc": null
 },
 "pathlib.Path.absolute": {
  "example": "from pathlib import Path\nprint(Path('/x/y').absolute())",
  "stdout": "/x/y",
  "exc": null
 },
 "pathlib.Path.chmod": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nPath('f.txt').chmod(0o600)\nprint(oct(Path('f.txt').stat().st_mode))",
  "stdout": "0o100600",
  "exc": null
 },
 "pathlib.Path.cwd": {
  "example": "from pathlib import Path\nimport os\nos.mkdir('d')\nos.chdir('d')\nprint(Path.cwd().name)",
  "stdout": "d",
  "exc": null
 },
 "pathlib.Path.exists": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').exists(), Path('nope').exists())",
  "stdout": "True False",
  "exc": null
 },
 "pathlib.Path.expanduser": {
  "example": "from pathlib import Path\nprint(Path('a/b').expanduser())",
  "stdout": "a/b",
  "exc": null
 },
 "pathlib.Path.glob": {
  "example": "from pathlib import Path\nimport os\nos.makedirs('g/s')\nPath('g/a.txt').write_text('x')\nPath('g/s/b.txt').write_text('x')\nprint([sorted(str(p) for p in Path('g').glob('*.txt')), sorted(str(p) for p in Path('g').rglob('*.txt'))])",
  "stdout": "[['g/a.txt'], ['g/a.txt', 'g/s/b.txt']]",
  "exc": null
 },
 "pathlib.Path.group": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').group())",
  "stdout": "root",
  "exc": null
 },
 "pathlib.Path.is_block_device": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_block_device())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.is_char_device": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_char_device())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.is_dir": {
  "example": "from pathlib import Path\nPath('d').mkdir()\nPath('d/f').touch()\nprint(Path('d').is_dir(), Path('d/f').is_dir())",
  "stdout": "True False",
  "exc": null
 },
 "pathlib.Path.is_fifo": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_fifo())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.is_file": {
  "example": "from pathlib import Path\nPath('d').mkdir()\nPath('d/f').touch()\nprint(Path('d/f').is_file(), Path('d').is_file())",
  "stdout": "True False",
  "exc": null
 },
 "pathlib.Path.is_junction": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_junction())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.is_mount": {
  "example": "from pathlib import Path\nprint(Path('/').is_mount())",
  "stdout": "True",
  "exc": null
 },
 "pathlib.Path.is_socket": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_socket())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.is_symlink": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').is_symlink())",
  "stdout": "False",
  "exc": null
 },
 "pathlib.Path.iterdir": {
  "example": "from pathlib import Path\nPath('d').mkdir()\nPath('d/b.txt').touch()\nPath('d/a.txt').touch()\nprint(sorted(p.name for p in Path('d').iterdir()))",
  "stdout": "['a.txt', 'b.txt']",
  "exc": null
 },
 "pathlib.Path.lchmod": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nPath('f.txt').lchmod(0o640)\nprint(oct(Path('f.txt').stat().st_mode))",
  "stdout": "0o100640",
  "exc": null
 },
 "pathlib.Path.lstat": {
  "example": "from pathlib import Path\nPath('f.txt').write_bytes(b'abc')\nprint(Path('f.txt').lstat().st_size)",
  "stdout": "3",
  "exc": null
 },
 "pathlib.Path.mkdir": {
  "example": "from pathlib import Path\nPath('a/b/c').mkdir(parents=True)\nprint(Path('a/b/c').is_dir())\ntry:\n    Path('a').mkdir()\nexcept FileExistsError:\n    print('EEXIST')",
  "stdout": "True\nEEXIST",
  "exc": null
 },
 "pathlib.Path.open": {
  "example": "from pathlib import Path\nf = Path('f.txt').open('w')\nf.write('abc')\nf.close()\nf = Path('f.txt').open()\nprint(f.read())\nf.close()",
  "stdout": "abc",
  "exc": null
 },
 "pathlib.Path.owner": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').owner())",
  "stdout": "root",
  "exc": null
 },
 "pathlib.Path.read_bytes": {
  "example": "from pathlib import Path\nPath('f.bin').write_bytes(b'xy')\nprint(Path('f.bin').read_bytes())",
  "stdout": "b'xy'",
  "exc": null
 },
 "pathlib.Path.read_text": {
  "example": "from pathlib import Path\nPath('f.txt').write_text('a\\nb')\nprint(repr(Path('f.txt').read_text()))",
  "stdout": "'a\\nb'",
  "exc": null
 },
 "pathlib.Path.readlink": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\ntry:\n    Path('f.txt').readlink()\nexcept OSError as e:\n    print(type(e).__name__, e.errno)",
  "stdout": "OSError 22",
  "exc": null
 },
 "pathlib.Path.rename": {
  "example": "from pathlib import Path\nPath('a.txt').write_text('1')\nprint(Path('a.txt').rename('b.txt'))\nprint(Path('b.txt').exists(), Path('a.txt').exists())",
  "stdout": "b.txt\nTrue False",
  "exc": null
 },
 "pathlib.Path.replace": {
  "example": "from pathlib import Path\nPath('a.txt').write_text('1')\nprint(Path('a.txt').replace('b.txt'))\nprint(Path('b.txt').exists(), Path('a.txt').exists())",
  "stdout": "b.txt\nTrue False",
  "exc": null
 },
 "pathlib.Path.resolve": {
  "example": "from pathlib import Path\nimport os\nos.makedirs('x/y')\nos.chdir('x')\nprint(Path('y/../z.txt').resolve().name)\ntry:\n    Path('nope').resolve(strict=True)\nexcept FileNotFoundError:\n    print('FNF')",
  "stdout": "z.txt\nFNF",
  "exc": null
 },
 "pathlib.Path.rglob": {
  "example": "from pathlib import Path\nimport os\nos.makedirs('g/s')\nPath('g/a.txt').write_text('x')\nPath('g/s/b.txt').write_text('x')\nprint(sorted(str(p) for p in Path('g').rglob('*.txt')))",
  "stdout": "['g/a.txt', 'g/s/b.txt']",
  "exc": null
 },
 "pathlib.Path.rmdir": {
  "example": "from pathlib import Path\nPath('d').mkdir()\nPath('d/f').touch()\ntry:\n    Path('d').rmdir()\nexcept OSError as e:\n    print('errno', e.errno)\nPath('d/f').unlink()\nPath('d').rmdir()\nprint(Path('d').exists())",
  "stdout": "errno 39\nFalse",
  "exc": null
 },
 "pathlib.Path.samefile": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').samefile('f.txt'), Path('f.txt').samefile(Path('f.txt')))",
  "stdout": "True True",
  "exc": null
 },
 "pathlib.Path.stat": {
  "example": "from pathlib import Path\nPath('f.txt').write_bytes(b'abc')\nprint(Path('f.txt').stat().st_size)",
  "stdout": "3",
  "exc": null
 },
 "pathlib.Path.touch": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nprint(Path('f.txt').exists())\ntry:\n    Path('f.txt').touch(exist_ok=False)\nexcept FileExistsError:\n    print('EEXIST')",
  "stdout": "True\nEEXIST",
  "exc": null
 },
 "pathlib.Path.unlink": {
  "example": "from pathlib import Path\nPath('f.txt').touch()\nPath('f.txt').unlink()\nprint(Path('f.txt').exists())\nPath('f.txt').unlink(missing_ok=True)\nprint('ok')",
  "stdout": "False\nok",
  "exc": null
 },
 "pathlib.Path.write_bytes": {
  "example": "from pathlib import Path\nprint(Path('f.bin').write_bytes(b'xy'))\nprint(Path('f.bin').read_bytes())",
  "stdout": "2\nb'xy'",
  "exc": null
 },
 "pathlib.Path.write_text": {
  "example": "from pathlib import Path\nprint(Path('f.txt').write_text('a\\nb'))\nprint(repr(Path('f.txt').read_text()))",
  "stdout": "3\n'a\\nb'",
  "exc": null
 },
 "glob.glob": {
  "example": "import os, glob\nos.makedirs('g/s')\nfor p in ['g/a.txt', 'g/b.log', 'g/s/c.txt']:\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT)\n    os.close(fd)\nprint(sorted(glob.glob('g/*.txt')))\nprint(sorted(glob.glob('g/**', recursive=True)))",
  "stdout": "['g/a.txt']\n['g/', 'g/a.txt', 'g/b.log', 'g/s', 'g/s/c.txt']",
  "exc": null
 },
 "glob.iglob": {
  "example": "import os, glob\nos.mkdir('g')\nfor p in ['g/a.txt', 'g/b.txt']:\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT)\n    os.close(fd)\nprint(sorted(glob.iglob('g/*.txt')))",
  "stdout": "['g/a.txt', 'g/b.txt']",
  "exc": null
 },
 "filecmp.cmp": {
  "example": "import os, filecmp\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('a.txt', 'same')\nw('b.txt', 'same')\nw('c.txt', 'different!')\nprint(filecmp.cmp('a.txt', 'b.txt'))\nprint(filecmp.cmp('a.txt', 'c.txt'))",
  "stdout": "True\nFalse",
  "exc": null
 },
 "filecmp.cmpfiles": {
  "example": "import os, filecmp\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('a.txt', 'same')\nw('c.txt', 'different!')\nprint(filecmp.cmpfiles('.', '.', ['a.txt', 'c.txt', 'zz.txt']))",
  "stdout": "(['a.txt', 'c.txt'], [], ['zz.txt'])",
  "exc": null
 },
 "filecmp.dircmp": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common))",
  "stdout": "['diff.txt', 'same.txt', 'sub']",
  "exc": null
 },
 "filecmp.dircmp.common": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common))",
  "stdout": "['diff.txt', 'same.txt', 'sub']",
  "exc": null
 },
 "filecmp.dircmp.common_dirs": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common_dirs))",
  "stdout": "['sub']",
  "exc": null
 },
 "filecmp.dircmp.common_files": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.common_files))",
  "stdout": "['diff.txt', 'same.txt']",
  "exc": null
 },
 "filecmp.dircmp.common_funny": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.common_funny)",
  "stdout": "[]",
  "exc": null
 },
 "filecmp.dircmp.diff_files": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.diff_files))",
  "stdout": "['diff.txt']",
  "exc": null
 },
 "filecmp.dircmp.funny_files": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.funny_files)",
  "stdout": "[]",
  "exc": null
 },
 "filecmp.dircmp.left": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.left)",
  "stdout": "L",
  "exc": null
 },
 "filecmp.dircmp.left_list": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.left_list))",
  "stdout": "['diff.txt', 'only_l.txt', 'same.txt', 'sub']",
  "exc": null
 },
 "filecmp.dircmp.left_only": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.left_only))",
  "stdout": "['only_l.txt']",
  "exc": null
 },
 "filecmp.dircmp.report": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report()",
  "stdout": "diff L R\nOnly in L : ['only_l.txt']\nOnly in R : ['only_r.txt']\nIdentical files : ['same.txt']\nDiffering files : ['diff.txt']\nCommon subdirectories : ['sub']",
  "exc": null
 },
 "filecmp.dircmp.report_full_closure": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report_full_closure()",
  "stdout": "diff L R\nOnly in L : ['only_l.txt']\nOnly in R : ['only_r.txt']\nIdentical files : ['same.txt']\nDiffering files : ['diff.txt']\nCommon subdirectories : ['sub']\n\ndiff L/sub R/sub\nIdentical files : ['s.txt']",
  "exc": null
 },
 "filecmp.dircmp.report_partial_closure": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\ndc.report_partial_closure()",
  "stdout": "diff L R\nOnly in L : ['only_l.txt']\nOnly in R : ['only_r.txt']\nIdentical files : ['same.txt']\nDiffering files : ['diff.txt']\nCommon subdirectories : ['sub']\n\ndiff L/sub R/sub\nIdentical files : ['s.txt']",
  "exc": null
 },
 "filecmp.dircmp.right": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(dc.right)",
  "stdout": "R",
  "exc": null
 },
 "filecmp.dircmp.right_list": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.right_list))",
  "stdout": "['diff.txt', 'only_r.txt', 'same.txt', 'sub']",
  "exc": null
 },
 "filecmp.dircmp.right_only": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.right_only))",
  "stdout": "['only_r.txt']",
  "exc": null
 },
 "filecmp.dircmp.same_files": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.same_files))",
  "stdout": "['same.txt']",
  "exc": null
 },
 "filecmp.dircmp.subdirs": {
  "example": "import os, filecmp\nos.makedirs('L/sub')\nos.makedirs('R/sub')\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('L/same.txt', 'x')\nw('R/same.txt', 'x')\nw('L/diff.txt', 'x')\nw('R/diff.txt', 'yy')\nw('L/only_l.txt', 'x')\nw('R/only_r.txt', 'x')\nw('L/sub/s.txt', 'z')\nw('R/sub/s.txt', 'z')\ndc = filecmp.dircmp('L', 'R')\nprint(sorted(dc.subdirs))",
  "stdout": "['sub']",
  "exc": null
 },
 "linecache.getline": {
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'line1\\nline2\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 2)))\nprint(repr(linecache.getline('m.py', 9)))",
  "stdout": "'line2\\n'\n''",
  "exc": null
 },
 "linecache.checkcache": {
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'v1\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 1)))\nfd = os.open('m.py', os.O_WRONLY | os.O_TRUNC)\nos.write(fd, b'version2\\n')\nos.close(fd)\nlinecache.checkcache()\nprint(repr(linecache.getline('m.py', 1)))",
  "stdout": "'v1\\n'\n'version2\\n'",
  "exc": null
 },
 "linecache.clearcache": {
  "example": "import os, linecache\nfd = os.open('m.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'v1\\n')\nos.close(fd)\nlinecache.getline('m.py', 1)\nlinecache.clearcache()\nfd = os.open('m.py', os.O_WRONLY | os.O_TRUNC)\nos.write(fd, b'version2\\n')\nos.close(fd)\nprint(repr(linecache.getline('m.py', 1)))",
  "stdout": "'version2\\n'",
  "exc": null
 },
 "linecache.lazycache": {
  "example": "import linecache\nclass L:\n    def get_source(self, name):\n        return 'src1\\nsrc2\\n'\nprint(linecache.lazycache('mod_x', {'__name__': 'mod_x', '__loader__': L()}))\nprint(repr(linecache.getline('mod_x', 2)))\nprint(linecache.lazycache('mod_y', {}))",
  "stdout": "True\n'src2\\n'\nFalse",
  "exc": null
 },
 "shutil.chown": {
  "example": "import os, shutil\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nshutil.chown('f.txt', user='root')\nshutil.chown('f.txt', user=1000, group=200)\nprint(os.stat('f.txt').st_uid, os.stat('f.txt').st_gid)",
  "stdout": "1000 200",
  "exc": null
 },
 "hashlib.file_digest": {
  "example": "import os, hashlib\nfd = os.open('d.bin', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nf = os.fdopen(os.open('d.bin', os.O_RDONLY), 'rb')\nprint(hashlib.file_digest(f, 'sha256').hexdigest())\nf.close()",
  "stdout": "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad",
  "exc": null
 },
 "argparse.FileType": {
  "example": "import argparse\nw = argparse.FileType('w')('in.txt')\nw.write('data')\nw.close()\nf = argparse.FileType('r')('in.txt')\nprint(f.read())\nf.close()\ntry:\n    argparse.FileType('r')('missing.txt')\nexcept argparse.ArgumentTypeError:\n    print('ArgumentTypeError')",
  "stdout": "data\nArgumentTypeError",
  "exc": null
 },
 "contextlib.chdir": {
  "example": "import os, contextlib\nos.mkdir('sub')\ncm = contextlib.chdir('sub')\ncm.__enter__()\nprint(os.getcwd().endswith('/sub'))\ncm.__exit__(None, None, None)\nprint(os.getcwd().endswith('/sub'))",
  "stdout": "True\nFalse",
  "exc": null
 },
 "xml.dom.minidom.parse": {
  "example": "import os\nfrom xml.dom import minidom\nfd = os.open('x.xml', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'<root><a>1</a></root>')\nos.close(fd)\ndoc = minidom.parse('x.xml')\nprint(doc.documentElement.tagName)",
  "stdout": "root",
  "exc": null
 }
};
export const X8_AUDIT = [
 {
  "id": "audit-pl-errors",
  "program": "from pathlib import Path\nPath('d').mkdir()\nPath('d').touch()\ntry:\n    Path('d').mkdir(parents=True)\nexcept FileExistsError:\n    print('parents-file EEXIST')\ntry:\n    Path('d').unlink()\nexcept IsADirectoryError:\n    print('unlink-dir EISDIR')\nPath('ff').touch()\ntry:\n    list(Path('ff').iterdir())\nexcept NotADirectoryError:\n    print('iterdir-file ENOTDIR')\nprint(sorted(str(p) for p in Path('missing').glob('*')))",
  "stdout": "parents-file EEXIST\nunlink-dir EISDIR\niterdir-file ENOTDIR\n[]",
  "exc": null
 },
 {
  "id": "audit-pl-modes",
  "program": "from pathlib import Path\nPath('d').mkdir(0o700)\nprint(oct(Path('d').stat().st_mode))\nPath('e').mkdir()\nprint(oct(Path('e').stat().st_mode))\nPath('f').touch(0o600)\nprint(oct(Path('f').stat().st_mode))",
  "stdout": "0o40700\n0o40755\n0o100600",
  "exc": null
 },
 {
  "id": "audit-pl-text2",
  "program": "from pathlib import Path\nPath('t.txt').write_bytes(b'a\\r\\nb\\rc\\n')\nprint(repr(Path('t.txt').read_text()))\ntry:\n    Path('t.txt').read_text(newline='')\nexcept TypeError:\n    print('read_text-newline TypeError')\nPath('u.txt').write_text('x\\ny', newline='\\r')\nprint(Path('u.txt').read_bytes())\ntry:\n    Path('nope.txt').samefile('t.txt')\nexcept FileNotFoundError:\n    print('samefile FNF')",
  "stdout": "'a\\nb\\nc\\n'\nread_text-newline TypeError\nb'x\\ry'\nsamefile FNF",
  "exc": null
 },
 {
  "id": "audit-chown2",
  "program": "import os\nfd = os.open('d', os.O_RDONLY) if False else None\nos.mkdir('d')\nfd = os.open('d', os.O_RDONLY)\nos.fchown(fd, 5, 6)\nprint(os.fstat(fd).st_uid, os.fstat(fd).st_gid)\nos.close(fd)\nos.chown('d', -1, -1)\nprint(os.stat('d').st_uid)\ntry:\n    os.chown('nope', 0, 0)\nexcept FileNotFoundError:\n    print('chown FNF')",
  "stdout": "5 6\n5\nchown FNF",
  "exc": null
 },
 {
  "id": "audit-flock2",
  "program": "import os, fcntl\nfd1 = os.open('f', os.O_RDWR | os.O_CREAT)\nfd2 = os.open('f', os.O_RDWR)\nfd3 = os.open('f', os.O_RDWR)\nfcntl.flock(fd1, fcntl.LOCK_SH)\nfcntl.flock(fd2, fcntl.LOCK_SH | fcntl.LOCK_NB)\nprint('sh+sh ok')\ntry:\n    fcntl.flock(fd3, fcntl.LOCK_EX | fcntl.LOCK_NB)\n    print('ex ok')\nexcept BlockingIOError:\n    print('ex blocked')\nos.close(fd1)\nos.close(fd2)\nfcntl.flock(fd3, fcntl.LOCK_EX | fcntl.LOCK_NB)\nprint('ex after close ok')\nos.close(fd3)",
  "stdout": "sh+sh ok\nex blocked\nex after close ok",
  "exc": null
 },
 {
  "id": "audit-fcntl2",
  "program": "import os, fcntl\nfd = os.open('f', os.O_RDWR | os.O_CREAT)\nprint(fcntl.fcntl(fd, fcntl.F_SETFD, 0))\nprint(fcntl.fcntl(fd, fcntl.F_GETFD))\nfd2 = fcntl.fcntl(fd, fcntl.F_DUPFD_CLOEXEC, 20)\nprint(fd2 >= 20, fcntl.fcntl(fd2, fcntl.F_GETFD))\nprint(fcntl.fcntl(fd, fcntl.F_SETFL, os.O_NONBLOCK))\nprint(bool(fcntl.fcntl(fd, fcntl.F_GETFL) & os.O_NONBLOCK))\ntry:\n    fcntl.fcntl(9999, fcntl.F_GETFD)\nexcept OSError as e:\n    print('badfd', e.errno)\nos.close(fd); os.close(fd2)",
  "stdout": "0\n0\nTrue 1\n0\nTrue\nbadfd 9",
  "exc": null
 },
 {
  "id": "audit-lockf-bad",
  "program": "import os\nfd = os.open('f', os.O_RDWR | os.O_CREAT)\ntry:\n    os.lockf(fd, 99, 0)\nexcept OSError as e:\n    print('lockf badop', e.errno)\ntry:\n    os.lockf(fd, os.F_LOCK)\nexcept TypeError:\n    print('lockf arity TypeError')\nos.close(fd)",
  "stdout": "lockf badop 22\nlockf arity TypeError",
  "exc": null
 },
 {
  "id": "audit-glob2",
  "program": "import os, glob\nos.makedirs('g')\nfor p in ['g/.hid', 'g/vis']:\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT); os.close(fd)\nprint(sorted(glob.glob('g/*')))\nprint(sorted(glob.glob('g/*', include_hidden=True)))\nprint(sorted(glob.glob('g/**')))\nprint(sorted(glob.glob(b'g/v*')))\nfd = os.open('g', os.O_RDONLY)\nprint(sorted(glob.glob('*', root_dir='g', dir_fd=fd)))\nos.close(fd)",
  "stdout": "['g/vis']\n['g/.hid', 'g/vis']\n['g/vis']\n[b'g/vis']\n[]",
  "exc": null
 },
 {
  "id": "audit-fc-shallow",
  "program": "import os, filecmp\ndef w(p, s):\n    fd = os.open(p, os.O_WRONLY | os.O_CREAT | os.O_TRUNC)\n    os.write(fd, s.encode())\n    os.close(fd)\nw('a.txt', 'XXXX')\nw('b.txt', 'YYYY')\nos.utime('a.txt', ns=(1000000000, 1000000000))\nos.utime('b.txt', ns=(1000000000, 1000000000))\nprint(filecmp.cmp('a.txt', 'b.txt'))\nw('c.txt', 'XXXX')\nos.utime('c.txt', ns=(2000000000, 2000000000))\nprint(filecmp.cmp('a.txt', 'c.txt'))\nfilecmp.clear_cache()\nprint(filecmp.cmpfiles('.', '.', ['a.txt', 'b.txt']))",
  "stdout": "True\nTrue\n(['a.txt', 'b.txt'], [], [])",
  "exc": null
 },
 {
  "id": "audit-fc-dircmp2",
  "program": "import os, filecmp\nos.makedirs('L')\nos.makedirs('R')\ndc = filecmp.dircmp('L', 'R', ignore=['skip.txt'])\nfd = os.open('L/skip.txt', os.O_WRONLY | os.O_CREAT); os.close(fd)\nfd = os.open('R/skip.txt', os.O_WRONLY | os.O_CREAT); os.close(fd)\nprint(dc.common, dc.left_list)\ntry:\n    filecmp.dircmp('nope', 'R').left_list\nexcept FileNotFoundError:\n    print('dircmp FNF')\ntry:\n    filecmp.dircmp('L/skip.txt', 'R').left_list\nexcept NotADirectoryError:\n    print('dircmp ENOTDIR')",
  "stdout": "[] []\ndircmp FNF\ndircmp ENOTDIR",
  "exc": null
 },
 {
  "id": "audit-lc2",
  "program": "import os, linecache\nfd = os.open('c.py', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'a\\r\\nb\\r\\nc')\nos.close(fd)\nprint(repr(linecache.getline('c.py', 2)))\nprint(repr(linecache.getline('c.py', -1)))\nprint(linecache.lazycache('c.py', {'__name__': 'c', '__loader__': None}))\nprint(repr(linecache.getline('c.py', 1)))",
  "stdout": "'b\\n'\n''\nFalse\n'a\\n'",
  "exc": null
 },
 {
  "id": "audit-digest3",
  "program": "import os, hashlib\nclass Reader:\n    def __init__(self, data):\n        self.data = data\n        self.pos = 0\n    def readable(self):\n        return True\n    def readinto(self, buf):\n        n = min(len(buf), len(self.data) - self.pos)\n        for i in range(n):\n            buf[i] = self.data[self.pos + i]\n        self.pos += n\n        return n\nprint(hashlib.file_digest(Reader(b'abc'), 'md5').hexdigest())\nclass NoRead:\n    def readable(self):\n        return True\ntry:\n    hashlib.file_digest(NoRead(), 'md5')\nexcept ValueError:\n    print('noreadinto ValueError')\nfd = os.open('t.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nf = os.fdopen(os.open('t.txt', os.O_RDONLY), 'r')\ntry:\n    hashlib.file_digest(f, 'md5')\nexcept ValueError:\n    print('text ValueError')\nf.close()",
  "stdout": "900150983cd24fb0d6963f7d28e17f72\nnoreadinto ValueError\ntext ValueError",
  "exc": null
 },
 {
  "id": "audit-readinto",
  "program": "import os\nfd = os.open('r.bin', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello world')\nos.close(fd)\nf = os.fdopen(os.open('r.bin', os.O_RDONLY), 'rb')\nbuf = bytearray(5)\nprint(f.readinto(buf), bytes(buf))\nprint(f.readinto(buf), bytes(buf))\nmv = memoryview(bytearray(4))\nprint(f.readinto(mv), bytes(mv))\nf.close()",
  "stdout": "5 b'hello'\n5 b' worl'\n1 b'd\\x00\\x00\\x00'",
  "exc": null
 },
 {
  "id": "audit-filetype2",
  "program": "import argparse\nft = argparse.FileType('w')\nf = ft('out.txt')\nf.write('written')\nf.close()\nprint(argparse.FileType('r')('out.txt').read())\ntry:\n    argparse.FileType('x')('out.txt')\nexcept argparse.ArgumentTypeError:\n    print('x ArgumentTypeError')\nprint(repr(argparse.FileType('rb')))",
  "stdout": "written\nx ArgumentTypeError\nFileType('rb')",
  "exc": null
 },
 {
  "id": "audit-minidom2",
  "program": "import os\nfrom xml.dom import minidom\nfd = os.open('x.xml', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'<root><a>1</a></root>')\nos.close(fd)\nf = os.fdopen(os.open('x.xml', os.O_RDONLY), 'r')\ndoc = minidom.parse(f)\nprint(doc.documentElement.tagName)\nf.close()\nfrom pathlib import Path\ndoc2 = minidom.parse(Path('x.xml'))\nprint(doc2.documentElement.tagName)",
  "stdout": "root",
  "exc": "AttributeError"
 },
 {
  "id": "audit-shchown2",
  "program": "import os, shutil\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nshutil.chown('f.txt', group='root')\nprint(os.stat('f.txt').st_gid)\ntry:\n    shutil.chown('f.txt', user='0')\nexcept LookupError as e:\n    print('numeric-name LookupError')\ntry:\n    shutil.chown('nope.txt', user='root')\nexcept FileNotFoundError:\n    print('shchown FNF')",
  "stdout": "0\nnumeric-name LookupError\nshchown FNF",
  "exc": null
 },
 {
  "id": "audit-os-misc",
  "program": "import os\ntry:\n    os.statx\nexcept AttributeError:\n    print('statx AttributeError')\ntry:\n    os.readlink('nope')\nexcept FileNotFoundError:\n    print('readlink FNF')\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.close(fd)\nprint(os.path.exists('f'))",
  "stdout": "statx AttributeError\nreadlink FNF\nTrue",
  "exc": null
 }
];
