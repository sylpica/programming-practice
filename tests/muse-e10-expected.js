/* E10 の期待値：反転項目の example と監査プローブを、実 CPython 3.12.3
 * （/usr/bin/python3）で空の一時ディレクトリを cwd として1件ずつ実走し、
 * 標準出力と例外クラス名を記録したもの。モデル前提に合わせ umask は
 * 0o022 に揃え、stdin は /dev/null、PYTHONHASHSEED=0 とした。 */
export const E10_EXPECTED = {
 "os.AT_NO_AUTOMOUNT": {
  "example": "import os\ntry:\n    print(os.AT_NO_AUTOMOUNT)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.AT_STATX_DONT_SYNC": {
  "example": "import os\ntry:\n    print(os.AT_STATX_DONT_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.AT_STATX_FORCE_SYNC": {
  "example": "import os\ntry:\n    print(os.AT_STATX_FORCE_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.AT_STATX_SYNC_AS_STAT": {
  "example": "import os\ntry:\n    print(os.AT_STATX_SYNC_AS_STAT)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.CLD_CONTINUED": {
  "example": "import os\nprint(os.CLD_CONTINUED)",
  "stdout": "6\n",
  "exc": null
 },
 "os.CLD_DUMPED": {
  "example": "import os\nprint(os.CLD_DUMPED)",
  "stdout": "3\n",
  "exc": null
 },
 "os.CLD_EXITED": {
  "example": "import os\nprint(os.CLD_EXITED)",
  "stdout": "1\n",
  "exc": null
 },
 "os.CLD_KILLED": {
  "example": "import os\nprint(os.CLD_KILLED)",
  "stdout": "2\n",
  "exc": null
 },
 "os.CLD_STOPPED": {
  "example": "import os\nprint(os.CLD_STOPPED)",
  "stdout": "5\n",
  "exc": null
 },
 "os.CLD_TRAPPED": {
  "example": "import os\nprint(os.CLD_TRAPPED)",
  "stdout": "4\n",
  "exc": null
 },
 "os.CLONE_FILES": {
  "example": "import os\nprint(os.CLONE_FILES)",
  "stdout": "1024\n",
  "exc": null
 },
 "os.CLONE_FS": {
  "example": "import os\nprint(os.CLONE_FS)",
  "stdout": "512\n",
  "exc": null
 },
 "os.CLONE_NEWCGROUP": {
  "example": "import os\nprint(os.CLONE_NEWCGROUP)",
  "stdout": "33554432\n",
  "exc": null
 },
 "os.CLONE_NEWIPC": {
  "example": "import os\nprint(os.CLONE_NEWIPC)",
  "stdout": "134217728\n",
  "exc": null
 },
 "os.CLONE_NEWNET": {
  "example": "import os\nprint(os.CLONE_NEWNET)",
  "stdout": "1073741824\n",
  "exc": null
 },
 "os.CLONE_NEWNS": {
  "example": "import os\nprint(os.CLONE_NEWNS)",
  "stdout": "131072\n",
  "exc": null
 },
 "os.CLONE_NEWPID": {
  "example": "import os\nprint(os.CLONE_NEWPID)",
  "stdout": "536870912\n",
  "exc": null
 },
 "os.CLONE_NEWTIME": {
  "example": "import os\nprint(os.CLONE_NEWTIME)",
  "stdout": "128\n",
  "exc": null
 },
 "os.CLONE_NEWUSER": {
  "example": "import os\nprint(os.CLONE_NEWUSER)",
  "stdout": "268435456\n",
  "exc": null
 },
 "os.CLONE_NEWUTS": {
  "example": "import os\nprint(os.CLONE_NEWUTS)",
  "stdout": "67108864\n",
  "exc": null
 },
 "os.CLONE_SIGHAND": {
  "example": "import os\nprint(os.CLONE_SIGHAND)",
  "stdout": "2048\n",
  "exc": null
 },
 "os.CLONE_SYSVSEM": {
  "example": "import os\nprint(os.CLONE_SYSVSEM)",
  "stdout": "262144\n",
  "exc": null
 },
 "os.CLONE_THREAD": {
  "example": "import os\nprint(os.CLONE_THREAD)",
  "stdout": "65536\n",
  "exc": null
 },
 "os.CLONE_VM": {
  "example": "import os\nprint(os.CLONE_VM)",
  "stdout": "256\n",
  "exc": null
 },
 "os.DirEntry": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(repr(entry))",
  "stdout": "<DirEntry 'f.txt'>\n",
  "exc": null
 },
 "os.DirEntry.inode": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.inode() > 0)",
  "stdout": "True\n",
  "exc": null
 },
 "os.DirEntry.is_dir": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_dir())",
  "stdout": "False\n",
  "exc": null
 },
 "os.DirEntry.is_file": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_file())",
  "stdout": "True\n",
  "exc": null
 },
 "os.DirEntry.is_junction": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_junction())",
  "stdout": "False\n",
  "exc": null
 },
 "os.DirEntry.is_symlink": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.is_symlink())",
  "stdout": "False\n",
  "exc": null
 },
 "os.DirEntry.name": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.name)",
  "stdout": "f.txt\n",
  "exc": null
 },
 "os.DirEntry.path": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.path)",
  "stdout": "d/f.txt\n",
  "exc": null
 },
 "os.DirEntry.stat": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nentry = list(os.scandir('d'))[0]\nprint(entry.stat().st_size)",
  "stdout": "3\n",
  "exc": null
 },
 "os.EFD_CLOEXEC": {
  "example": "import os\nprint(os.EFD_CLOEXEC)",
  "stdout": "524288\n",
  "exc": null
 },
 "os.EFD_NONBLOCK": {
  "example": "import os\nprint(os.EFD_NONBLOCK)",
  "stdout": "2048\n",
  "exc": null
 },
 "os.EFD_SEMAPHORE": {
  "example": "import os\nprint(os.EFD_SEMAPHORE)",
  "stdout": "1\n",
  "exc": null
 },
 "os.EX_CANTCREAT": {
  "example": "import os\nprint(os.EX_CANTCREAT)",
  "stdout": "73\n",
  "exc": null
 },
 "os.EX_CONFIG": {
  "example": "import os\nprint(os.EX_CONFIG)",
  "stdout": "78\n",
  "exc": null
 },
 "os.EX_DATAERR": {
  "example": "import os\nprint(os.EX_DATAERR)",
  "stdout": "65\n",
  "exc": null
 },
 "os.EX_IOERR": {
  "example": "import os\nprint(os.EX_IOERR)",
  "stdout": "74\n",
  "exc": null
 },
 "os.EX_NOHOST": {
  "example": "import os\nprint(os.EX_NOHOST)",
  "stdout": "68\n",
  "exc": null
 },
 "os.EX_NOINPUT": {
  "example": "import os\nprint(os.EX_NOINPUT)",
  "stdout": "66\n",
  "exc": null
 },
 "os.EX_NOPERM": {
  "example": "import os\nprint(os.EX_NOPERM)",
  "stdout": "77\n",
  "exc": null
 },
 "os.EX_NOTFOUND": {
  "example": "import os\ntry:\n    print(os.EX_NOTFOUND)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.EX_NOUSER": {
  "example": "import os\nprint(os.EX_NOUSER)",
  "stdout": "67\n",
  "exc": null
 },
 "os.EX_OK": {
  "example": "import os\nprint(os.EX_OK)",
  "stdout": "0\n",
  "exc": null
 },
 "os.EX_OSERR": {
  "example": "import os\nprint(os.EX_OSERR)",
  "stdout": "71\n",
  "exc": null
 },
 "os.EX_OSFILE": {
  "example": "import os\nprint(os.EX_OSFILE)",
  "stdout": "72\n",
  "exc": null
 },
 "os.EX_PROTOCOL": {
  "example": "import os\nprint(os.EX_PROTOCOL)",
  "stdout": "76\n",
  "exc": null
 },
 "os.EX_SOFTWARE": {
  "example": "import os\nprint(os.EX_SOFTWARE)",
  "stdout": "70\n",
  "exc": null
 },
 "os.EX_TEMPFAIL": {
  "example": "import os\nprint(os.EX_TEMPFAIL)",
  "stdout": "75\n",
  "exc": null
 },
 "os.EX_UNAVAILABLE": {
  "example": "import os\nprint(os.EX_UNAVAILABLE)",
  "stdout": "69\n",
  "exc": null
 },
 "os.EX_USAGE": {
  "example": "import os\nprint(os.EX_USAGE)",
  "stdout": "64\n",
  "exc": null
 },
 "os.F_LOCK": {
  "example": "import os\nprint(os.F_LOCK)",
  "stdout": "1\n",
  "exc": null
 },
 "os.F_OK": {
  "example": "import os\nprint(os.F_OK)",
  "stdout": "0\n",
  "exc": null
 },
 "os.F_TEST": {
  "example": "import os\nprint(os.F_TEST)",
  "stdout": "3\n",
  "exc": null
 },
 "os.F_TLOCK": {
  "example": "import os\nprint(os.F_TLOCK)",
  "stdout": "2\n",
  "exc": null
 },
 "os.F_ULOCK": {
  "example": "import os\nprint(os.F_ULOCK)",
  "stdout": "0\n",
  "exc": null
 },
 "os.GRND_NONBLOCK": {
  "example": "import os\nprint(os.GRND_NONBLOCK)",
  "stdout": "1\n",
  "exc": null
 },
 "os.GRND_RANDOM": {
  "example": "import os\nprint(os.GRND_RANDOM)",
  "stdout": "2\n",
  "exc": null
 },
 "os.MFD_ALLOW_SEALING": {
  "example": "import os\nprint(os.MFD_ALLOW_SEALING)",
  "stdout": "2\n",
  "exc": null
 },
 "os.MFD_CLOEXEC": {
  "example": "import os\nprint(os.MFD_CLOEXEC)",
  "stdout": "1\n",
  "exc": null
 },
 "os.MFD_HUGETLB": {
  "example": "import os\nprint(os.MFD_HUGETLB)",
  "stdout": "4\n",
  "exc": null
 },
 "os.MFD_HUGE_16GB": {
  "example": "import os\nprint(os.MFD_HUGE_16GB)",
  "stdout": "2281701376\n",
  "exc": null
 },
 "os.MFD_HUGE_16MB": {
  "example": "import os\nprint(os.MFD_HUGE_16MB)",
  "stdout": "1610612736\n",
  "exc": null
 },
 "os.MFD_HUGE_1GB": {
  "example": "import os\nprint(os.MFD_HUGE_1GB)",
  "stdout": "2013265920\n",
  "exc": null
 },
 "os.MFD_HUGE_1MB": {
  "example": "import os\nprint(os.MFD_HUGE_1MB)",
  "stdout": "1342177280\n",
  "exc": null
 },
 "os.MFD_HUGE_256MB": {
  "example": "import os\nprint(os.MFD_HUGE_256MB)",
  "stdout": "1879048192\n",
  "exc": null
 },
 "os.MFD_HUGE_2GB": {
  "example": "import os\nprint(os.MFD_HUGE_2GB)",
  "stdout": "2080374784\n",
  "exc": null
 },
 "os.MFD_HUGE_2MB": {
  "example": "import os\nprint(os.MFD_HUGE_2MB)",
  "stdout": "1409286144\n",
  "exc": null
 },
 "os.MFD_HUGE_32MB": {
  "example": "import os\nprint(os.MFD_HUGE_32MB)",
  "stdout": "1677721600\n",
  "exc": null
 },
 "os.MFD_HUGE_512KB": {
  "example": "import os\nprint(os.MFD_HUGE_512KB)",
  "stdout": "1275068416\n",
  "exc": null
 },
 "os.MFD_HUGE_512MB": {
  "example": "import os\nprint(os.MFD_HUGE_512MB)",
  "stdout": "1946157056\n",
  "exc": null
 },
 "os.MFD_HUGE_64KB": {
  "example": "import os\nprint(os.MFD_HUGE_64KB)",
  "stdout": "1073741824\n",
  "exc": null
 },
 "os.MFD_HUGE_8MB": {
  "example": "import os\nprint(os.MFD_HUGE_8MB)",
  "stdout": "1543503872\n",
  "exc": null
 },
 "os.MFD_HUGE_MASK": {
  "example": "import os\nprint(os.MFD_HUGE_MASK)",
  "stdout": "63\n",
  "exc": null
 },
 "os.MFD_HUGE_SHIFT": {
  "example": "import os\nprint(os.MFD_HUGE_SHIFT)",
  "stdout": "26\n",
  "exc": null
 },
 "os.NODEV": {
  "example": "import os\ntry:\n    print(os.NODEV)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_APPEND": {
  "example": "import os\nprint(os.O_APPEND)",
  "stdout": "1024\n",
  "exc": null
 },
 "os.O_ASYNC": {
  "example": "import os\nprint(os.O_ASYNC)",
  "stdout": "8192\n",
  "exc": null
 },
 "os.O_BINARY": {
  "example": "import os\ntry:\n    print(os.O_BINARY)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_CLOEXEC": {
  "example": "import os\nprint(os.O_CLOEXEC)",
  "stdout": "524288\n",
  "exc": null
 },
 "os.O_CREAT": {
  "example": "import os\nprint(os.O_CREAT)",
  "stdout": "64\n",
  "exc": null
 },
 "os.O_DIRECT": {
  "example": "import os\nprint(os.O_DIRECT)",
  "stdout": "16384\n",
  "exc": null
 },
 "os.O_DIRECTORY": {
  "example": "import os\nprint(os.O_DIRECTORY)",
  "stdout": "65536\n",
  "exc": null
 },
 "os.O_DSYNC": {
  "example": "import os\nprint(os.O_DSYNC)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.O_EVTONLY": {
  "example": "import os\ntry:\n    print(os.O_EVTONLY)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_EXCL": {
  "example": "import os\nprint(os.O_EXCL)",
  "stdout": "128\n",
  "exc": null
 },
 "os.O_EXLOCK": {
  "example": "import os\ntry:\n    print(os.O_EXLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_FSYNC": {
  "example": "import os\nprint(os.O_FSYNC)",
  "stdout": "1052672\n",
  "exc": null
 },
 "os.O_NDELAY": {
  "example": "import os\nprint(os.O_NDELAY)",
  "stdout": "2048\n",
  "exc": null
 },
 "os.O_NOATIME": {
  "example": "import os\nprint(os.O_NOATIME)",
  "stdout": "262144\n",
  "exc": null
 },
 "os.O_NOCTTY": {
  "example": "import os\nprint(os.O_NOCTTY)",
  "stdout": "256\n",
  "exc": null
 },
 "os.O_NOFOLLOW": {
  "example": "import os\nprint(os.O_NOFOLLOW)",
  "stdout": "131072\n",
  "exc": null
 },
 "os.O_NOFOLLOW_ANY": {
  "example": "import os\ntry:\n    print(os.O_NOFOLLOW_ANY)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_NOINHERIT": {
  "example": "import os\ntry:\n    print(os.O_NOINHERIT)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_NONBLOCK": {
  "example": "import os\nprint(os.O_NONBLOCK)",
  "stdout": "2048\n",
  "exc": null
 },
 "os.O_PATH": {
  "example": "import os\nprint(os.O_PATH)",
  "stdout": "2097152\n",
  "exc": null
 },
 "os.O_RANDOM": {
  "example": "import os\ntry:\n    print(os.O_RANDOM)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_RDONLY": {
  "example": "import os\nprint(os.O_RDONLY)",
  "stdout": "0\n",
  "exc": null
 },
 "os.O_RDWR": {
  "example": "import os\nprint(os.O_RDWR)",
  "stdout": "2\n",
  "exc": null
 },
 "os.O_RSYNC": {
  "example": "import os\nprint(os.O_RSYNC)",
  "stdout": "1052672\n",
  "exc": null
 },
 "os.O_SEQUENTIAL": {
  "example": "import os\ntry:\n    print(os.O_SEQUENTIAL)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_SHLOCK": {
  "example": "import os\ntry:\n    print(os.O_SHLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_SHORT_LIVED": {
  "example": "import os\ntry:\n    print(os.O_SHORT_LIVED)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_SYMLINK": {
  "example": "import os\ntry:\n    print(os.O_SYMLINK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_SYNC": {
  "example": "import os\nprint(os.O_SYNC)",
  "stdout": "1052672\n",
  "exc": null
 },
 "os.O_TEMPORARY": {
  "example": "import os\ntry:\n    print(os.O_TEMPORARY)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_TEXT": {
  "example": "import os\ntry:\n    print(os.O_TEXT)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.O_TMPFILE": {
  "example": "import os\nprint(os.O_TMPFILE)",
  "stdout": "4259840\n",
  "exc": null
 },
 "os.O_TRUNC": {
  "example": "import os\nprint(os.O_TRUNC)",
  "stdout": "512\n",
  "exc": null
 },
 "os.O_WRONLY": {
  "example": "import os\nprint(os.O_WRONLY)",
  "stdout": "1\n",
  "exc": null
 },
 "os.PIDFD_NONBLOCK": {
  "example": "import os\ntry:\n    print(os.PIDFD_NONBLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.POSIX_FADV_DONTNEED": {
  "example": "import os\nprint(os.POSIX_FADV_DONTNEED)",
  "stdout": "4\n",
  "exc": null
 },
 "os.POSIX_FADV_NOREUSE": {
  "example": "import os\nprint(os.POSIX_FADV_NOREUSE)",
  "stdout": "5\n",
  "exc": null
 },
 "os.POSIX_FADV_NORMAL": {
  "example": "import os\nprint(os.POSIX_FADV_NORMAL)",
  "stdout": "0\n",
  "exc": null
 },
 "os.POSIX_FADV_RANDOM": {
  "example": "import os\nprint(os.POSIX_FADV_RANDOM)",
  "stdout": "1\n",
  "exc": null
 },
 "os.POSIX_FADV_SEQUENTIAL": {
  "example": "import os\nprint(os.POSIX_FADV_SEQUENTIAL)",
  "stdout": "2\n",
  "exc": null
 },
 "os.POSIX_FADV_WILLNEED": {
  "example": "import os\nprint(os.POSIX_FADV_WILLNEED)",
  "stdout": "3\n",
  "exc": null
 },
 "os.POSIX_SPAWN_CLOSE": {
  "example": "import os\nprint(os.POSIX_SPAWN_CLOSE)",
  "stdout": "1\n",
  "exc": null
 },
 "os.POSIX_SPAWN_CLOSEFROM": {
  "example": "import os\ntry:\n    print(os.POSIX_SPAWN_CLOSEFROM)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.POSIX_SPAWN_DUP2": {
  "example": "import os\nprint(os.POSIX_SPAWN_DUP2)",
  "stdout": "2\n",
  "exc": null
 },
 "os.POSIX_SPAWN_OPEN": {
  "example": "import os\nprint(os.POSIX_SPAWN_OPEN)",
  "stdout": "0\n",
  "exc": null
 },
 "os.PRIO_DARWIN_BG": {
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_BG)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.PRIO_DARWIN_NONUI": {
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_NONUI)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.PRIO_DARWIN_PROCESS": {
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_PROCESS)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.PRIO_DARWIN_THREAD": {
  "example": "import os\ntry:\n    print(os.PRIO_DARWIN_THREAD)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.PRIO_PGRP": {
  "example": "import os\nprint(os.PRIO_PGRP)",
  "stdout": "1\n",
  "exc": null
 },
 "os.PRIO_PROCESS": {
  "example": "import os\nprint(os.PRIO_PROCESS)",
  "stdout": "0\n",
  "exc": null
 },
 "os.PRIO_USER": {
  "example": "import os\nprint(os.PRIO_USER)",
  "stdout": "2\n",
  "exc": null
 },
 "os.P_ALL": {
  "example": "import os\nprint(os.P_ALL)",
  "stdout": "0\n",
  "exc": null
 },
 "os.P_DETACH": {
  "example": "import os\ntry:\n    print(os.P_DETACH)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.P_NOWAIT": {
  "example": "import os\nprint(os.P_NOWAIT)",
  "stdout": "1\n",
  "exc": null
 },
 "os.P_NOWAITO": {
  "example": "import os\nprint(os.P_NOWAITO)",
  "stdout": "1\n",
  "exc": null
 },
 "os.P_OVERLAY": {
  "example": "import os\ntry:\n    print(os.P_OVERLAY)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.P_PGID": {
  "example": "import os\nprint(os.P_PGID)",
  "stdout": "2\n",
  "exc": null
 },
 "os.P_PID": {
  "example": "import os\nprint(os.P_PID)",
  "stdout": "1\n",
  "exc": null
 },
 "os.P_PIDFD": {
  "example": "import os\nprint(os.P_PIDFD)",
  "stdout": "3\n",
  "exc": null
 },
 "os.P_WAIT": {
  "example": "import os\nprint(os.P_WAIT)",
  "stdout": "0\n",
  "exc": null
 },
 "os.PathLike": {
  "example": "import os\ntry:\n    os.PathLike()\nexcept TypeError:\n    print('TypeError')",
  "stdout": "TypeError\n",
  "exc": null
 },
 "os.RTLD_DEEPBIND": {
  "example": "import os\nprint(os.RTLD_DEEPBIND)",
  "stdout": "8\n",
  "exc": null
 },
 "os.RTLD_GLOBAL": {
  "example": "import os\nprint(os.RTLD_GLOBAL)",
  "stdout": "256\n",
  "exc": null
 },
 "os.RTLD_LAZY": {
  "example": "import os\nprint(os.RTLD_LAZY)",
  "stdout": "1\n",
  "exc": null
 },
 "os.RTLD_LOCAL": {
  "example": "import os\nprint(os.RTLD_LOCAL)",
  "stdout": "0\n",
  "exc": null
 },
 "os.RTLD_NODELETE": {
  "example": "import os\nprint(os.RTLD_NODELETE)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.RTLD_NOLOAD": {
  "example": "import os\nprint(os.RTLD_NOLOAD)",
  "stdout": "4\n",
  "exc": null
 },
 "os.RTLD_NOW": {
  "example": "import os\nprint(os.RTLD_NOW)",
  "stdout": "2\n",
  "exc": null
 },
 "os.RWF_APPEND": {
  "example": "import os\nprint(os.RWF_APPEND)",
  "stdout": "16\n",
  "exc": null
 },
 "os.RWF_ATOMIC": {
  "example": "import os\ntry:\n    print(os.RWF_ATOMIC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.RWF_DONTCACHE": {
  "example": "import os\ntry:\n    print(os.RWF_DONTCACHE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.RWF_DSYNC": {
  "example": "import os\nprint(os.RWF_DSYNC)",
  "stdout": "2\n",
  "exc": null
 },
 "os.RWF_HIPRI": {
  "example": "import os\nprint(os.RWF_HIPRI)",
  "stdout": "1\n",
  "exc": null
 },
 "os.RWF_NOWAIT": {
  "example": "import os\nprint(os.RWF_NOWAIT)",
  "stdout": "8\n",
  "exc": null
 },
 "os.RWF_SYNC": {
  "example": "import os\nprint(os.RWF_SYNC)",
  "stdout": "4\n",
  "exc": null
 },
 "os.R_OK": {
  "example": "import os\nprint(os.R_OK)",
  "stdout": "4\n",
  "exc": null
 },
 "os.SCHED_BATCH": {
  "example": "import os\nprint(os.SCHED_BATCH)",
  "stdout": "3\n",
  "exc": null
 },
 "os.SCHED_DEADLINE": {
  "example": "import os\ntry:\n    print(os.SCHED_DEADLINE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SCHED_FIFO": {
  "example": "import os\nprint(os.SCHED_FIFO)",
  "stdout": "1\n",
  "exc": null
 },
 "os.SCHED_IDLE": {
  "example": "import os\nprint(os.SCHED_IDLE)",
  "stdout": "5\n",
  "exc": null
 },
 "os.SCHED_NORMAL": {
  "example": "import os\ntry:\n    print(os.SCHED_NORMAL)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SCHED_OTHER": {
  "example": "import os\nprint(os.SCHED_OTHER)",
  "stdout": "0\n",
  "exc": null
 },
 "os.SCHED_RESET_ON_FORK": {
  "example": "import os\nprint(os.SCHED_RESET_ON_FORK)",
  "stdout": "1073741824\n",
  "exc": null
 },
 "os.SCHED_RR": {
  "example": "import os\nprint(os.SCHED_RR)",
  "stdout": "2\n",
  "exc": null
 },
 "os.SCHED_SPORADIC": {
  "example": "import os\ntry:\n    print(os.SCHED_SPORADIC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SEEK_CUR": {
  "example": "import os\nprint(os.SEEK_CUR)",
  "stdout": "1\n",
  "exc": null
 },
 "os.SEEK_DATA": {
  "example": "import os\nprint(os.SEEK_DATA)",
  "stdout": "3\n",
  "exc": null
 },
 "os.SEEK_END": {
  "example": "import os\nprint(os.SEEK_END)",
  "stdout": "2\n",
  "exc": null
 },
 "os.SEEK_HOLE": {
  "example": "import os\nprint(os.SEEK_HOLE)",
  "stdout": "4\n",
  "exc": null
 },
 "os.SEEK_SET": {
  "example": "import os\nprint(os.SEEK_SET)",
  "stdout": "0\n",
  "exc": null
 },
 "os.SF_MNOWAIT": {
  "example": "import os\ntry:\n    print(os.SF_MNOWAIT)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SF_NOCACHE": {
  "example": "import os\ntry:\n    print(os.SF_NOCACHE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SF_NODISKIO": {
  "example": "import os\ntry:\n    print(os.SF_NODISKIO)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SF_SYNC": {
  "example": "import os\ntry:\n    print(os.SF_SYNC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.SPLICE_F_MORE": {
  "example": "import os\nprint(os.SPLICE_F_MORE)",
  "stdout": "4\n",
  "exc": null
 },
 "os.SPLICE_F_MOVE": {
  "example": "import os\nprint(os.SPLICE_F_MOVE)",
  "stdout": "1\n",
  "exc": null
 },
 "os.SPLICE_F_NONBLOCK": {
  "example": "import os\nprint(os.SPLICE_F_NONBLOCK)",
  "stdout": "2\n",
  "exc": null
 },
 "os.STATX_ATIME": {
  "example": "import os\ntry:\n    print(os.STATX_ATIME)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_BASIC_STATS": {
  "example": "import os\ntry:\n    print(os.STATX_BASIC_STATS)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_BLOCKS": {
  "example": "import os\ntry:\n    print(os.STATX_BLOCKS)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_BTIME": {
  "example": "import os\ntry:\n    print(os.STATX_BTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_CTIME": {
  "example": "import os\ntry:\n    print(os.STATX_CTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_DIOALIGN": {
  "example": "import os\ntry:\n    print(os.STATX_DIOALIGN)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_DIO_READ_ALIGN": {
  "example": "import os\ntry:\n    print(os.STATX_DIO_READ_ALIGN)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_GID": {
  "example": "import os\ntry:\n    print(os.STATX_GID)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_INO": {
  "example": "import os\ntry:\n    print(os.STATX_INO)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_MNT_ID": {
  "example": "import os\ntry:\n    print(os.STATX_MNT_ID)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_MNT_ID_UNIQUE": {
  "example": "import os\ntry:\n    print(os.STATX_MNT_ID_UNIQUE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_MODE": {
  "example": "import os\ntry:\n    print(os.STATX_MODE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_MTIME": {
  "example": "import os\ntry:\n    print(os.STATX_MTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_NLINK": {
  "example": "import os\ntry:\n    print(os.STATX_NLINK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_SIZE": {
  "example": "import os\ntry:\n    print(os.STATX_SIZE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_SUBVOL": {
  "example": "import os\ntry:\n    print(os.STATX_SUBVOL)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_TYPE": {
  "example": "import os\ntry:\n    print(os.STATX_TYPE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_UID": {
  "example": "import os\ntry:\n    print(os.STATX_UID)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.STATX_WRITE_ATOMIC": {
  "example": "import os\ntry:\n    print(os.STATX_WRITE_ATOMIC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.ST_APPEND": {
  "example": "import os\nprint(os.ST_APPEND)",
  "stdout": "256\n",
  "exc": null
 },
 "os.ST_IMMUTABLE": {
  "example": "import os\ntry:\n    print(os.ST_IMMUTABLE)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.ST_MANDLOCK": {
  "example": "import os\nprint(os.ST_MANDLOCK)",
  "stdout": "64\n",
  "exc": null
 },
 "os.ST_NOATIME": {
  "example": "import os\nprint(os.ST_NOATIME)",
  "stdout": "1024\n",
  "exc": null
 },
 "os.ST_NODEV": {
  "example": "import os\nprint(os.ST_NODEV)",
  "stdout": "4\n",
  "exc": null
 },
 "os.ST_NODIRATIME": {
  "example": "import os\nprint(os.ST_NODIRATIME)",
  "stdout": "2048\n",
  "exc": null
 },
 "os.ST_NOEXEC": {
  "example": "import os\nprint(os.ST_NOEXEC)",
  "stdout": "8\n",
  "exc": null
 },
 "os.ST_NOSUID": {
  "example": "import os\nprint(os.ST_NOSUID)",
  "stdout": "2\n",
  "exc": null
 },
 "os.ST_RDONLY": {
  "example": "import os\nprint(os.ST_RDONLY)",
  "stdout": "1\n",
  "exc": null
 },
 "os.ST_RELATIME": {
  "example": "import os\nprint(os.ST_RELATIME)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.ST_SYNCHRONOUS": {
  "example": "import os\nprint(os.ST_SYNCHRONOUS)",
  "stdout": "16\n",
  "exc": null
 },
 "os.ST_WRITE": {
  "example": "import os\nprint(os.ST_WRITE)",
  "stdout": "128\n",
  "exc": null
 },
 "os.TFD_CLOEXEC": {
  "example": "import os\ntry:\n    print(os.TFD_CLOEXEC)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.TFD_NONBLOCK": {
  "example": "import os\ntry:\n    print(os.TFD_NONBLOCK)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.TFD_TIMER_ABSTIME": {
  "example": "import os\ntry:\n    print(os.TFD_TIMER_ABSTIME)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.TFD_TIMER_CANCEL_ON_SET": {
  "example": "import os\ntry:\n    print(os.TFD_TIMER_CANCEL_ON_SET)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.WCONTINUED": {
  "example": "import os\nprint(os.WCONTINUED)",
  "stdout": "8\n",
  "exc": null
 },
 "os.WCOREDUMP": {
  "example": "import os\nprint(os.WCOREDUMP(137))",
  "stdout": "True\n",
  "exc": null
 },
 "os.WEXITED": {
  "example": "import os\nprint(os.WEXITED)",
  "stdout": "4\n",
  "exc": null
 },
 "os.WEXITSTATUS": {
  "example": "import os\nprint(os.WEXITSTATUS(256))",
  "stdout": "1\n",
  "exc": null
 },
 "os.WIFCONTINUED": {
  "example": "import os\nprint(os.WIFCONTINUED(65535))",
  "stdout": "True\n",
  "exc": null
 },
 "os.WIFEXITED": {
  "example": "import os\nprint(os.WIFEXITED(256))",
  "stdout": "True\n",
  "exc": null
 },
 "os.WIFSIGNALED": {
  "example": "import os\nprint(os.WIFSIGNALED(9))",
  "stdout": "True\n",
  "exc": null
 },
 "os.WIFSTOPPED": {
  "example": "import os\nprint(os.WIFSTOPPED(4991))",
  "stdout": "True\n",
  "exc": null
 },
 "os.WNOHANG": {
  "example": "import os\nprint(os.WNOHANG)",
  "stdout": "1\n",
  "exc": null
 },
 "os.WNOWAIT": {
  "example": "import os\nprint(os.WNOWAIT)",
  "stdout": "16777216\n",
  "exc": null
 },
 "os.WSTOPPED": {
  "example": "import os\nprint(os.WSTOPPED)",
  "stdout": "2\n",
  "exc": null
 },
 "os.WSTOPSIG": {
  "example": "import os\nprint(os.WSTOPSIG(4991))",
  "stdout": "19\n",
  "exc": null
 },
 "os.WTERMSIG": {
  "example": "import os\nprint(os.WTERMSIG(9))",
  "stdout": "9\n",
  "exc": null
 },
 "os.WUNTRACED": {
  "example": "import os\nprint(os.WUNTRACED)",
  "stdout": "2\n",
  "exc": null
 },
 "os.W_OK": {
  "example": "import os\nprint(os.W_OK)",
  "stdout": "2\n",
  "exc": null
 },
 "os.XATTR_CREATE": {
  "example": "import os\nprint(os.XATTR_CREATE)",
  "stdout": "1\n",
  "exc": null
 },
 "os.XATTR_REPLACE": {
  "example": "import os\nprint(os.XATTR_REPLACE)",
  "stdout": "2\n",
  "exc": null
 },
 "os.XATTR_SIZE_MAX": {
  "example": "import os\nprint(os.XATTR_SIZE_MAX)",
  "stdout": "65536\n",
  "exc": null
 },
 "os.X_OK": {
  "example": "import os\nprint(os.X_OK)",
  "stdout": "1\n",
  "exc": null
 },
 "os.access": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.access('f.txt', os.R_OK), os.access('f.txt', os.X_OK))",
  "stdout": "True True\n",
  "exc": null
 },
 "os.altsep": {
  "example": "import os\nprint(os.altsep)",
  "stdout": "None\n",
  "exc": null
 },
 "os.chdir": {
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwd().endswith('/d'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.chmod": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.chmod('f.txt', 0o600)\nprint(oct(os.stat('f.txt').st_mode))",
  "stdout": "0o100600\n",
  "exc": null
 },
 "os.close": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint('closed')",
  "stdout": "closed\n",
  "exc": null
 },
 "os.closerange": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.closerange(fd, fd + 1)\nprint('closed')",
  "stdout": "closed\n",
  "exc": null
 },
 "os.confstr_names": {
  "example": "import os\nprint(os.confstr_names['CS_PATH'])",
  "stdout": "0\n",
  "exc": null
 },
 "os.copy_file_range": {
  "example": "import os\nsrc = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(src, b'hello')\nos.close(src)\nsrc = os.open('a.txt', os.O_RDONLY)\ndst = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.copy_file_range(src, dst, 3))\nos.close(src)\nos.close(dst)\nprint(os.path.getsize('b.txt'))",
  "stdout": "3\n3\n",
  "exc": null
 },
 "os.ctermid": {
  "example": "import os\nprint(os.ctermid())",
  "stdout": "/dev/tty\n",
  "exc": null
 },
 "os.curdir": {
  "example": "import os\nprint(os.curdir)",
  "stdout": ".\n",
  "exc": null
 },
 "os.defpath": {
  "example": "import os\nprint(os.defpath)",
  "stdout": "/bin:/usr/bin\n",
  "exc": null
 },
 "os.device_encoding": {
  "example": "import os\nprint(os.device_encoding(1))",
  "stdout": "None\n",
  "exc": null
 },
 "os.devnull": {
  "example": "import os\nprint(os.devnull)",
  "stdout": "/dev/null\n",
  "exc": null
 },
 "os.dup": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nfd2 = os.dup(fd)\nprint(fd2 > fd)\nos.close(fd)\nos.close(fd2)",
  "stdout": "True\n",
  "exc": null
 },
 "os.dup2": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nfd2 = os.open('g.txt', os.O_WRONLY | os.O_CREAT)\nos.dup2(fd, fd2)\nos.write(fd2, b'x')\nos.close(fd)\nos.close(fd2)\nprint(os.path.getsize('f.txt'))",
  "stdout": "1\n",
  "exc": null
 },
 "os.extsep": {
  "example": "import os\nprint(os.extsep)",
  "stdout": ".\n",
  "exc": null
 },
 "os.fchdir": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d', os.O_RDONLY)\nos.fchdir(fd)\nprint(os.getcwd().endswith('/d'))\nos.close(fd)",
  "stdout": "True\n",
  "exc": null
 },
 "os.fchmod": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.fchmod(fd, 0o640)\nprint(oct(os.fstat(fd).st_mode))\nos.close(fd)",
  "stdout": "0o100640\n",
  "exc": null
 },
 "os.fdatasync": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.fdatasync(fd)\nos.close(fd)\nprint('ok')",
  "stdout": "ok\n",
  "exc": null
 },
 "os.fdopen": {
  "example": "import os\nf = os.fdopen(os.open('f.txt', os.O_WRONLY | os.O_CREAT), 'w')\nf.write('abc')\nf.close()\nprint(os.path.getsize('f.txt'))",
  "stdout": "3\n",
  "exc": null
 },
 "os.fsdecode": {
  "example": "import os\nprint(os.fsdecode(b'abc'))",
  "stdout": "abc\n",
  "exc": null
 },
 "os.fsencode": {
  "example": "import os\nprint(os.fsencode('abc'))",
  "stdout": "b'abc'\n",
  "exc": null
 },
 "os.fspath": {
  "example": "import os\nprint(os.fspath('a/b'))",
  "stdout": "a/b\n",
  "exc": null
 },
 "os.fstat": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "stdout": "3\n",
  "exc": null
 },
 "os.fsync": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.fsync(fd)\nos.close(fd)\nprint('ok')",
  "stdout": "ok\n",
  "exc": null
 },
 "os.ftruncate": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.ftruncate(fd, 3)\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "stdout": "3\n",
  "exc": null
 },
 "os.get_blocking": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nprint(os.get_blocking(fd))\nos.close(fd)",
  "stdout": "True\n",
  "exc": null
 },
 "os.get_inheritable": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nprint(os.get_inheritable(fd))\nos.close(fd)",
  "stdout": "False\n",
  "exc": null
 },
 "os.getcwd": {
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwd().endswith('/d'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.getcwdb": {
  "example": "import os\nos.mkdir('d')\nos.chdir('d')\nprint(os.getcwdb().endswith(b'/d'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.getxattr": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.getxattr('f.txt', 'user.k'))",
  "stdout": "b'v'\n",
  "exc": null
 },
 "os.isatty": {
  "example": "import os\nprint(os.isatty(1))",
  "stdout": "False\n",
  "exc": null
 },
 "os.linesep": {
  "example": "import os\nprint(repr(os.linesep))",
  "stdout": "'\\n'\n",
  "exc": null
 },
 "os.listdir": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(sorted(os.listdir('d')))",
  "stdout": "['f.txt']\n",
  "exc": null
 },
 "os.listxattr": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.listxattr('f.txt'))",
  "stdout": "['user.k']\n",
  "exc": null
 },
 "os.lseek": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.lseek(fd, 2, os.SEEK_SET))\nprint(os.read(fd, 2))\nos.close(fd)",
  "stdout": "2\n",
  "exc": "OSError"
 },
 "os.lstat": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.lstat('f.txt').st_size)",
  "stdout": "0\n",
  "exc": null
 },
 "os.major": {
  "example": "import os\nprint(os.major(os.makedev(8, 2)))",
  "stdout": "8\n",
  "exc": null
 },
 "os.makedev": {
  "example": "import os\nprint(os.makedev(8, 2))",
  "stdout": "2050\n",
  "exc": null
 },
 "os.makedirs": {
  "example": "import os\nos.makedirs('a/b/c')\nprint(os.path.isdir('a/b/c'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.memfd_create": {
  "example": "import os\nfd = os.memfd_create('m')\nos.write(fd, b'xy')\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "stdout": "2\n",
  "exc": null
 },
 "os.minor": {
  "example": "import os\nprint(os.minor(os.makedev(8, 2)))",
  "stdout": "2\n",
  "exc": null
 },
 "os.mkdir": {
  "example": "import os\nos.mkdir('d')\nprint(os.path.isdir('d'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.name": {
  "example": "import os\nprint(os.name)",
  "stdout": "posix\n",
  "exc": null
 },
 "os.open": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hi')\nos.close(fd)\nprint(os.path.getsize('f.txt'))",
  "stdout": "2\n",
  "exc": null
 },
 "os.pardir": {
  "example": "import os\nprint(os.pardir)",
  "stdout": "..\n",
  "exc": null
 },
 "os.pathconf_names": {
  "example": "import os\nprint(os.pathconf_names['PC_NAME_MAX'])",
  "stdout": "3\n",
  "exc": null
 },
 "os.pathsep": {
  "example": "import os\nprint(os.pathsep)",
  "stdout": ":\n",
  "exc": null
 },
 "os.posix_fadvise": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.posix_fadvise(fd, 0, 0, os.POSIX_FADV_NORMAL)\nos.close(fd)\nprint('ok')",
  "stdout": "ok\n",
  "exc": null
 },
 "os.posix_fallocate": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.posix_fallocate(fd, 0, 4)\nprint(os.fstat(fd).st_size)\nos.close(fd)",
  "stdout": "4\n",
  "exc": null
 },
 "os.pread": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pread(fd, 2, 1))\nos.close(fd)",
  "stdout": "",
  "exc": "OSError"
 },
 "os.preadv": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nbufs = [bytearray(2), bytearray(2)]\nprint(os.preadv(fd, bufs, 1))\nprint(bytes(bufs[0]), bytes(bufs[1]))\nos.close(fd)",
  "stdout": "",
  "exc": "OSError"
 },
 "os.pwrite": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pwrite(fd, b'XY', 1))\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 5))\nos.close(fd)",
  "stdout": "2\n",
  "exc": "OSError"
 },
 "os.pwritev": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nprint(os.pwritev(fd, [b'XY'], 2))\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 5))\nos.close(fd)",
  "stdout": "2\n",
  "exc": "OSError"
 },
 "os.read": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nfd = os.open('f.txt', os.O_RDONLY)\nprint(os.read(fd, 5))\nos.close(fd)",
  "stdout": "b'hello'\n",
  "exc": null
 },
 "os.readv": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.lseek(fd, 0, os.SEEK_SET)\nbufs = [bytearray(2), bytearray(3)]\nprint(os.readv(fd, bufs))\nprint(bytes(bufs[0]), bytes(bufs[1]))\nos.close(fd)",
  "stdout": "",
  "exc": "OSError"
 },
 "os.remove": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.remove('f.txt')\nprint(os.path.exists('f.txt'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.removedirs": {
  "example": "import os\nos.makedirs('a/b')\nos.removedirs('a/b')\nprint(os.path.exists('a'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.removexattr": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nos.removexattr('f.txt', 'user.k')\nprint(os.listxattr('f.txt'))",
  "stdout": "[]\n",
  "exc": null
 },
 "os.rename": {
  "example": "import os\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.rename('a.txt', 'b.txt')\nprint(os.path.exists('a.txt'), os.path.exists('b.txt'))",
  "stdout": "False True\n",
  "exc": null
 },
 "os.renames": {
  "example": "import os\nos.makedirs('x/y')\nfd = os.open('x/y/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.renames('x/y/f.txt', 'p/q/g.txt')\nprint(os.path.exists('p/q/g.txt'), os.path.exists('x'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.replace": {
  "example": "import os\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'1')\nos.close(fd)\nfd = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'22')\nos.close(fd)\nos.replace('a.txt', 'b.txt')\nprint(os.path.getsize('b.txt'))",
  "stdout": "1\n",
  "exc": null
 },
 "os.rmdir": {
  "example": "import os\nos.mkdir('d')\nos.rmdir('d')\nprint(os.path.exists('d'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.scandir": {
  "example": "import os\nos.mkdir('d')\nfd = os.open('d/f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(sorted(e.name for e in os.scandir('d')))",
  "stdout": "['f.txt']\n",
  "exc": null
 },
 "os.scandir.close": {
  "example": "import os\nos.mkdir('d')\nit = os.scandir('d')\nit.close()\nprint(list(it))",
  "stdout": "[]\n",
  "exc": null
 },
 "os.sched_param": {
  "example": "import os\np = os.sched_param(5)\nprint(p.sched_priority)",
  "stdout": "5\n",
  "exc": null
 },
 "os.sched_param.sched_priority": {
  "example": "import os\nprint(os.sched_param(5).sched_priority)",
  "stdout": "5\n",
  "exc": null
 },
 "os.sendfile": {
  "example": "import os\nsrc = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(src, b'hello')\nos.close(src)\nsrc = os.open('a.txt', os.O_RDONLY)\ndst = os.open('b.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.sendfile(dst, src, 0, 5))\nos.close(src)\nos.close(dst)",
  "stdout": "5\n",
  "exc": null
 },
 "os.sep": {
  "example": "import os\nprint(os.sep)",
  "stdout": "/\n",
  "exc": null
 },
 "os.set_blocking": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.set_blocking(fd, False)\nprint(os.get_blocking(fd))\nos.close(fd)",
  "stdout": "False\n",
  "exc": null
 },
 "os.set_inheritable": {
  "example": "import os\nfd = os.open('f.txt', os.O_RDONLY | os.O_CREAT)\nos.set_inheritable(fd, True)\nprint(os.get_inheritable(fd))\nos.close(fd)",
  "stdout": "True\n",
  "exc": null
 },
 "os.setxattr": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.setxattr('f.txt', 'user.k', b'v')\nprint(os.listxattr('f.txt'))",
  "stdout": "['user.k']\n",
  "exc": null
 },
 "os.stat": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'abc')\nos.close(fd)\nprint(os.stat('f.txt').st_size)",
  "stdout": "3\n",
  "exc": null
 },
 "os.stat_result": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\nprint(st.st_mode, st.st_size, len(st))",
  "stdout": "33188 5 10\n",
  "exc": null
 },
 "os.stat_result.st_atime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_atime)",
  "stdout": "1.0\n",
  "exc": null
 },
 "os.stat_result.st_atime_ns": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_atime_ns)",
  "stdout": "1000000000\n",
  "exc": null
 },
 "os.stat_result.st_birthtime": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_birthtime)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_birthtime_ns": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_birthtime_ns)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_blksize": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_blksize)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.stat_result.st_blocks": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.stat('f').st_blocks)",
  "stdout": "0\n",
  "exc": null
 },
 "os.stat_result.st_creator": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_creator)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_ctime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ctime > 0)",
  "stdout": "True\n",
  "exc": null
 },
 "os.stat_result.st_ctime_ns": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ctime_ns > 0)",
  "stdout": "True\n",
  "exc": null
 },
 "os.stat_result.st_dev": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_dev == os.stat('f').st_dev)",
  "stdout": "True\n",
  "exc": null
 },
 "os.stat_result.st_file_attributes": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_file_attributes)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_flags": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_flags)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_fstype": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_fstype)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_gen": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_gen)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_gid": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_gid)",
  "stdout": "0\n",
  "exc": null
 },
 "os.stat_result.st_ino": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_ino > 0)",
  "stdout": "True\n",
  "exc": null
 },
 "os.stat_result.st_mode": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mode)",
  "stdout": "33261\n",
  "exc": null
 },
 "os.stat_result.st_mtime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mtime)",
  "stdout": "2.0\n",
  "exc": null
 },
 "os.stat_result.st_mtime_ns": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_mtime_ns)",
  "stdout": "2000000000\n",
  "exc": null
 },
 "os.stat_result.st_nlink": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_nlink)",
  "stdout": "1\n",
  "exc": null
 },
 "os.stat_result.st_rdev": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_rdev)",
  "stdout": "0\n",
  "exc": null
 },
 "os.stat_result.st_reparse_tag": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_reparse_tag)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_rsize": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_rsize)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_size": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_size)",
  "stdout": "5\n",
  "exc": null
 },
 "os.stat_result.st_type": {
  "example": "import os\nst = os.stat_result((33188, 1, 2, 1, 0, 0, 5, 100, 200, 300))\ntry:\n    print(st.st_type)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.stat_result.st_uid": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.utime('f', ns=(1000000000, 2000000000))\nst = os.stat('f')\nprint(st.st_uid)",
  "stdout": "0\n",
  "exc": null
 },
 "os.statvfs_result": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bsize, v.f_namemax, len(v))",
  "stdout": "4096 255 10\n",
  "exc": null
 },
 "os.statvfs_result.f_bavail": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bavail)",
  "stdout": "40\n",
  "exc": null
 },
 "os.statvfs_result.f_bfree": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bfree)",
  "stdout": "50\n",
  "exc": null
 },
 "os.statvfs_result.f_blocks": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_blocks)",
  "stdout": "100\n",
  "exc": null
 },
 "os.statvfs_result.f_bsize": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_bsize)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.statvfs_result.f_favail": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_favail)",
  "stdout": "800\n",
  "exc": null
 },
 "os.statvfs_result.f_ffree": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_ffree)",
  "stdout": "900\n",
  "exc": null
 },
 "os.statvfs_result.f_files": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_files)",
  "stdout": "1000\n",
  "exc": null
 },
 "os.statvfs_result.f_flag": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_flag)",
  "stdout": "0\n",
  "exc": null
 },
 "os.statvfs_result.f_frsize": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_frsize)",
  "stdout": "4096\n",
  "exc": null
 },
 "os.statvfs_result.f_fsid": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_fsid)",
  "stdout": "None\n",
  "exc": null
 },
 "os.statvfs_result.f_namemax": {
  "example": "import os\nv = os.statvfs_result((4096, 4096, 100, 50, 40, 1000, 900, 800, 0, 255))\nprint(v.f_namemax)",
  "stdout": "255\n",
  "exc": null
 },
 "os.strerror": {
  "example": "import os\nprint(os.strerror(2))",
  "stdout": "No such file or directory\n",
  "exc": null
 },
 "os.supports_bytes_environ": {
  "example": "import os\nprint(os.supports_bytes_environ)",
  "stdout": "True\n",
  "exc": null
 },
 "os.sysconf_names": {
  "example": "import os\nprint(os.sysconf_names['SC_PAGESIZE'])",
  "stdout": "30\n",
  "exc": null
 },
 "os.terminal_size": {
  "example": "import os\nt = os.terminal_size((80, 24))\nprint(t.columns, t.lines)",
  "stdout": "80 24\n",
  "exc": null
 },
 "os.terminal_size.columns": {
  "example": "import os\nprint(os.terminal_size((80, 24)).columns)",
  "stdout": "80\n",
  "exc": null
 },
 "os.terminal_size.lines": {
  "example": "import os\nprint(os.terminal_size((80, 24)).lines)",
  "stdout": "24\n",
  "exc": null
 },
 "os.truncate": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.truncate('f.txt', 2)\nprint(os.path.getsize('f.txt'))",
  "stdout": "2\n",
  "exc": null
 },
 "os.ttyname": {
  "example": "import os\ntry:\n    os.ttyname(1)\nexcept OSError:\n    print('OSError')",
  "stdout": "OSError\n",
  "exc": null
 },
 "os.umask": {
  "example": "import os\nold = os.umask(0o027)\nprint(oct(old))\nos.umask(old)",
  "stdout": "0o22\n",
  "exc": null
 },
 "os.uname_result": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.sysname, u.machine)",
  "stdout": "Linux x86_64\n",
  "exc": null
 },
 "os.uname_result.machine": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.machine)",
  "stdout": "x86_64\n",
  "exc": null
 },
 "os.uname_result.nodename": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.nodename)",
  "stdout": "host\n",
  "exc": null
 },
 "os.uname_result.release": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.release)",
  "stdout": "1.0\n",
  "exc": null
 },
 "os.uname_result.sysname": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.sysname)",
  "stdout": "Linux\n",
  "exc": null
 },
 "os.uname_result.version": {
  "example": "import os\nu = os.uname_result(('Linux', 'host', '1.0', 'v1', 'x86_64'))\nprint(u.version)",
  "stdout": "v1\n",
  "exc": null
 },
 "os.unlink": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.unlink('f.txt')\nprint(os.path.exists('f.txt'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.utime": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f.txt', ns=(1000000000, 2000000000))\nst = os.stat('f.txt')\nprint(st.st_atime, st.st_mtime)",
  "stdout": "1.0 2.0\n",
  "exc": null
 },
 "os.waitstatus_to_exitcode": {
  "example": "import os\nprint(os.waitstatus_to_exitcode(256))\nprint(os.waitstatus_to_exitcode(9))",
  "stdout": "1\n-9\n",
  "exc": null
 },
 "os.write": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.write(fd, b'hello'))\nos.close(fd)",
  "stdout": "5\n",
  "exc": null
 },
 "os.writev": {
  "example": "import os\nfd = os.open('f.txt', os.O_WRONLY | os.O_CREAT)\nprint(os.writev(fd, [b'ab', b'cd']))\nos.close(fd)\nprint(os.path.getsize('f.txt'))",
  "stdout": "4\n4\n",
  "exc": null
 },
 "os.path.ALLOW_MISSING": {
  "example": "import os\nprint(os.path.ALLOW_MISSING)",
  "stdout": "os.path.ALLOW_MISSING\n",
  "exc": null
 },
 "os.path.ALL_BUT_LAST": {
  "example": "import os\ntry:\n    print(os.path.ALL_BUT_LAST)\nexcept AttributeError:\n    print('AttributeError')",
  "stdout": "AttributeError\n",
  "exc": null
 },
 "os.path.abspath": {
  "example": "import os\nprint(os.path.isabs(os.path.abspath('a/b')))",
  "stdout": "True\n",
  "exc": null
 },
 "os.path.basename": {
  "example": "import os\nprint(os.path.basename('a/b/c.txt'))",
  "stdout": "c.txt\n",
  "exc": null
 },
 "os.path.commonpath": {
  "example": "import os\nprint(os.path.commonpath(['/a/b', '/a/c']))",
  "stdout": "/a\n",
  "exc": null
 },
 "os.path.commonprefix": {
  "example": "import os\nprint(os.path.commonprefix(['/a/b', '/a/c']))",
  "stdout": "/a/\n",
  "exc": null
 },
 "os.path.dirname": {
  "example": "import os\nprint(os.path.dirname('a/b/c.txt'))",
  "stdout": "a/b\n",
  "exc": null
 },
 "os.path.exists": {
  "example": "import os\nos.mkdir('d')\nprint(os.path.exists('d'), os.path.exists('x'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.expanduser": {
  "example": "import os\nprint(os.path.expanduser('a/b'))",
  "stdout": "a/b\n",
  "exc": null
 },
 "os.path.expandvars": {
  "example": "import os\nprint(os.path.expandvars('a/b'))",
  "stdout": "a/b\n",
  "exc": null
 },
 "os.path.getatime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f', (1000000000, 2000000000))\nprint(os.path.getatime('f'))",
  "stdout": "1000000000.0\n",
  "exc": null
 },
 "os.path.getctime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.getctime('f') > 0)",
  "stdout": "True\n",
  "exc": null
 },
 "os.path.getmtime": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.utime('f', (1000000000, 2000000000))\nprint(os.path.getmtime('f'))",
  "stdout": "2000000000.0\n",
  "exc": null
 },
 "os.path.getsize": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nprint(os.path.getsize('f'))",
  "stdout": "5\n",
  "exc": null
 },
 "os.path.isabs": {
  "example": "import os\nprint(os.path.isabs('/a'), os.path.isabs('a/b'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.isdir": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.mkdir('d')\nprint(os.path.isdir('d'), os.path.isdir('f'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.isfile": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nos.mkdir('d')\nprint(os.path.isfile('f'), os.path.isfile('d'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.isjunction": {
  "example": "import os\nos.mkdir('d')\nprint(os.path.isjunction('d'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.path.islink": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.islink('f'))",
  "stdout": "False\n",
  "exc": null
 },
 "os.path.ismount": {
  "example": "import os\nos.mkdir('d')\nprint(os.path.ismount('/'), os.path.ismount('d'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.join": {
  "example": "import os\nprint(os.path.join('a', 'b', 'c.txt'))\nprint(os.path.join('a', '/b'))",
  "stdout": "a/b/c.txt\n/b\n",
  "exc": null
 },
 "os.path.lexists": {
  "example": "import os\nos.mkdir('d')\nprint(os.path.lexists('d'), os.path.lexists('x'))",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.normcase": {
  "example": "import os\nprint(os.path.normcase('Ab/C'))",
  "stdout": "Ab/C\n",
  "exc": null
 },
 "os.path.normpath": {
  "example": "import os\nprint(os.path.normpath('a//b/../c'))",
  "stdout": "a/c\n",
  "exc": null
 },
 "os.path.realpath": {
  "example": "import os\nprint(os.path.realpath('a/../b') == os.path.abspath('b'))",
  "stdout": "True\n",
  "exc": null
 },
 "os.path.relpath": {
  "example": "import os\nprint(os.path.relpath('/a/b/c', '/a'))",
  "stdout": "b/c\n",
  "exc": null
 },
 "os.path.samefile": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.samefile('f', 'f'), os.path.samefile('f', 'g') if os.path.exists('g') else False)",
  "stdout": "True False\n",
  "exc": null
 },
 "os.path.sameopenfile": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nprint(os.path.sameopenfile(fd, fd))\nos.close(fd)",
  "stdout": "True\n",
  "exc": null
 },
 "os.path.samestat": {
  "example": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nprint(os.path.samestat(os.stat('f'), os.stat('f')))",
  "stdout": "True\n",
  "exc": null
 },
 "os.path.split": {
  "example": "import os\nprint(os.path.split('a/b/c.txt'))",
  "stdout": "('a/b', 'c.txt')\n",
  "exc": null
 },
 "os.path.splitdrive": {
  "example": "import os\nprint(os.path.splitdrive('/a/b'))",
  "stdout": "('', '/a/b')\n",
  "exc": null
 },
 "os.path.splitext": {
  "example": "import os\nprint(os.path.splitext('a/b.tar.gz'))",
  "stdout": "('a/b.tar', '.gz')\n",
  "exc": null
 },
 "os.path.splitroot": {
  "example": "import os\nprint(os.path.splitroot('/a/b'))",
  "stdout": "('', '/', 'a/b')\n",
  "exc": null
 },
 "os.path.supports_unicode_filenames": {
  "example": "import os\nprint(os.path.supports_unicode_filenames)",
  "stdout": "False\n",
  "exc": null
 },
 "fcntl.LOCK_EX": {
  "example": "import fcntl\nprint(fcntl.LOCK_EX)",
  "stdout": "2\n",
  "exc": null
 },
 "fcntl.LOCK_NB": {
  "example": "import fcntl\nprint(fcntl.LOCK_NB)",
  "stdout": "4\n",
  "exc": null
 },
 "fcntl.LOCK_SH": {
  "example": "import fcntl\nprint(fcntl.LOCK_SH)",
  "stdout": "1\n",
  "exc": null
 },
 "fcntl.LOCK_UN": {
  "example": "import fcntl\nprint(fcntl.LOCK_UN)",
  "stdout": "8\n",
  "exc": null
 },
 "__future__._Feature": {
  "example": "import __future__\nprint(__future__._Feature)",
  "stdout": "<class '__future__._Feature'>\n",
  "exc": null
 },
 "__future__._Feature.compiler_flag": {
  "example": "import __future__\nprint(__future__.division.compiler_flag)",
  "stdout": "131072\n",
  "exc": null
 },
 "__future__._Feature.getMandatoryRelease": {
  "example": "import __future__\nprint(__future__.annotations.getMandatoryRelease())",
  "stdout": "None\n",
  "exc": null
 },
 "__future__._Feature.getOptionalRelease": {
  "example": "import __future__\nprint(__future__.division.getOptionalRelease())",
  "stdout": "(2, 2, 0, 'alpha', 2)\n",
  "exc": null
 },
 "__future__.absolute_import": {
  "example": "import __future__\nprint(__future__.absolute_import)",
  "stdout": "_Feature((2, 5, 0, 'alpha', 1), (3, 0, 0, 'alpha', 0), 262144)\n",
  "exc": null
 },
 "__future__.annotations": {
  "example": "import __future__\nprint(__future__.annotations)",
  "stdout": "_Feature((3, 7, 0, 'beta', 1), None, 16777216)\n",
  "exc": null
 },
 "__future__.division": {
  "example": "import __future__\nprint(__future__.division)",
  "stdout": "_Feature((2, 2, 0, 'alpha', 2), (3, 0, 0, 'alpha', 0), 131072)\n",
  "exc": null
 },
 "__future__.generator_stop": {
  "example": "import __future__\nprint(__future__.generator_stop)",
  "stdout": "_Feature((3, 5, 0, 'beta', 1), (3, 7, 0, 'alpha', 0), 8388608)\n",
  "exc": null
 },
 "__future__.generators": {
  "example": "import __future__\nprint(__future__.generators)",
  "stdout": "_Feature((2, 2, 0, 'alpha', 1), (2, 3, 0, 'final', 0), 0)\n",
  "exc": null
 },
 "__future__.nested_scopes": {
  "example": "import __future__\nprint(__future__.nested_scopes)",
  "stdout": "_Feature((2, 1, 0, 'beta', 1), (2, 2, 0, 'alpha', 0), 16)\n",
  "exc": null
 },
 "__future__.print_function": {
  "example": "import __future__\nprint(__future__.print_function)",
  "stdout": "_Feature((2, 6, 0, 'alpha', 2), (3, 0, 0, 'alpha', 0), 1048576)\n",
  "exc": null
 },
 "__future__.unicode_literals": {
  "example": "import __future__\nprint(__future__.unicode_literals)",
  "stdout": "_Feature((2, 6, 0, 'alpha', 2), (3, 0, 0, 'alpha', 0), 2097152)\n",
  "exc": null
 },
 "__future__.with_statement": {
  "example": "import __future__\nprint(__future__.with_statement)",
  "stdout": "_Feature((2, 5, 0, 'alpha', 1), (2, 6, 0, 'alpha', 0), 524288)\n",
  "exc": null
 },
 "atexit.register": {
  "example": "import atexit\ndef cb():\n    pass\nprint(atexit.register(cb) is cb)",
  "stdout": "True\n",
  "exc": null
 },
 "atexit.unregister": {
  "example": "import atexit\ndef cb():\n    pass\natexit.register(cb)\nprint(atexit.unregister(cb))",
  "stdout": "None\n",
  "exc": null
 },
 "tempfile.NamedTemporaryFile": {
  "example": "import os, tempfile\nf = tempfile.NamedTemporaryFile(delete=False)\nname = f.name\nf.write(b'ab')\nf.close()\nprint(os.path.getsize(name))",
  "stdout": "2\n",
  "exc": null
 },
 "tempfile.SpooledTemporaryFile": {
  "example": "import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=3)\nf.write(b'abcd')\nf.seek(0)\nprint(f.read())\nf.close()",
  "stdout": "b'abcd'\n",
  "exc": null
 },
 "tempfile.SpooledTemporaryFile.rollover": {
  "example": "import tempfile\nf = tempfile.SpooledTemporaryFile(max_size=10)\nf.write(b'ab')\nf.rollover()\nf.seek(0)\nprint(f.read())\nf.close()",
  "stdout": "b'ab'\n",
  "exc": null
 },
 "tempfile.TemporaryDirectory": {
  "example": "import os, tempfile\nd = tempfile.TemporaryDirectory()\nprint(os.path.isdir(d.name))\nd.cleanup()\nprint(os.path.exists(d.name))",
  "stdout": "True\nFalse\n",
  "exc": null
 },
 "tempfile.TemporaryDirectory.cleanup": {
  "example": "import os, tempfile\nd = tempfile.TemporaryDirectory()\nd.cleanup()\nprint(os.path.exists(d.name))",
  "stdout": "False\n",
  "exc": null
 },
 "tempfile.TemporaryDirectory.name": {
  "example": "import os, tempfile\nd = tempfile.TemporaryDirectory()\nprint(d.name.startswith('/tmp/'))\nd.cleanup()",
  "stdout": "True\n",
  "exc": null
 },
 "tempfile.TemporaryFile": {
  "example": "import tempfile\nf = tempfile.TemporaryFile()\nf.write(b'ab')\nf.seek(0)\nprint(f.read())\nf.close()",
  "stdout": "b'ab'\n",
  "exc": null
 },
 "tempfile.gettempdir": {
  "example": "import tempfile\nprint(tempfile.gettempdir())",
  "stdout": "/tmp\n",
  "exc": null
 },
 "tempfile.gettempdirb": {
  "example": "import tempfile\nprint(tempfile.gettempdirb())",
  "stdout": "b'/tmp'\n",
  "exc": null
 },
 "tempfile.gettempprefix": {
  "example": "import tempfile\nprint(tempfile.gettempprefix())",
  "stdout": "tmp\n",
  "exc": null
 },
 "tempfile.gettempprefixb": {
  "example": "import tempfile\nprint(tempfile.gettempprefixb())",
  "stdout": "b'tmp'\n",
  "exc": null
 },
 "tempfile.mkdtemp": {
  "example": "import os, tempfile\npath = tempfile.mkdtemp()\nprint(os.path.isdir(path))",
  "stdout": "True\n",
  "exc": null
 },
 "tempfile.mkstemp": {
  "example": "import os, tempfile\nfd, path = tempfile.mkstemp()\nos.write(fd, b'ab')\nos.close(fd)\nprint(path.startswith('/tmp/tmp'), os.path.getsize(path))",
  "stdout": "True 2\n",
  "exc": null
 },
 "tempfile.mktemp": {
  "example": "import os, tempfile\npath = tempfile.mktemp()\nprint(os.path.exists(path))",
  "stdout": "False\n",
  "exc": null
 },
 "tempfile.tempdir": {
  "example": "import tempfile\nprint(tempfile.tempdir)",
  "stdout": "None\n",
  "exc": null
 },
 "shutil.Error": {
  "example": "import shutil\ntry:\n    raise shutil.Error('x')\nexcept OSError:\n    print('caught')",
  "stdout": "caught\n",
  "exc": null
 },
 "shutil.SameFileError": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\ntry:\n    shutil.copyfile('s/a.txt', 's/a.txt')\nexcept shutil.SameFileError:\n    print('same')",
  "stdout": "same\n",
  "exc": null
 },
 "shutil.SpecialFileError": {
  "example": "import shutil\ntry:\n    raise shutil.SpecialFileError('x')\nexcept OSError:\n    print('caught')",
  "stdout": "caught\n",
  "exc": null
 },
 "shutil.copy": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nprint(shutil.copy('s/a.txt', 's/b.txt'))\nprint(os.path.getsize('s/b.txt'))",
  "stdout": "s/b.txt\n5\n",
  "exc": null
 },
 "shutil.copy2": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nprint(shutil.copy2('s/a.txt', 's/b.txt'))\nprint(os.path.getsize('s/b.txt'))",
  "stdout": "s/b.txt\n5\n",
  "exc": null
 },
 "shutil.copyfile": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nshutil.copyfile('s/a.txt', 's/b.txt')\nprint(os.path.getsize('s/b.txt'))",
  "stdout": "5\n",
  "exc": null
 },
 "shutil.copyfileobj": {
  "example": "import io, shutil\nsrc = io.StringIO('hello')\ndst = io.StringIO()\nshutil.copyfileobj(src, dst)\nprint(dst.getvalue())",
  "stdout": "hello\n",
  "exc": null
 },
 "shutil.copymode": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.chmod('s/a.txt', 0o600)\nfd = os.open('s/b.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nshutil.copymode('s/a.txt', 's/b.txt')\nprint(oct(os.stat('s/b.txt').st_mode))",
  "stdout": "0o100600\n",
  "exc": null
 },
 "shutil.copystat": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nos.chmod('s/a.txt', 0o600)\nfd = os.open('s/b.txt', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\nshutil.copystat('s/a.txt', 's/b.txt')\nprint(oct(os.stat('s/b.txt').st_mode))",
  "stdout": "0o100600\n",
  "exc": null
 },
 "shutil.copytree": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nshutil.copytree('s', 't')\nprint(sorted(os.listdir('t')))",
  "stdout": "['a.txt']\n",
  "exc": null
 },
 "shutil.get_archive_formats": {
  "example": "import shutil\nprint([n for n, d in shutil.get_archive_formats()])",
  "stdout": "['bztar', 'gztar', 'tar', 'xztar', 'zip']\n",
  "exc": null
 },
 "shutil.get_unpack_formats": {
  "example": "import shutil\nprint([n for n, e, d in shutil.get_unpack_formats()])",
  "stdout": "['bztar', 'gztar', 'tar', 'xztar', 'zip']\n",
  "exc": null
 },
 "shutil.ignore_patterns": {
  "example": "import shutil\nig = shutil.ignore_patterns('*.pyc')\nprint(sorted(ig('d', ['a.py', 'b.pyc', 'c.txt'])))",
  "stdout": "['b.pyc']\n",
  "exc": null
 },
 "shutil.move": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nprint(shutil.move('s/a.txt', 's/moved.txt'))\nprint(os.path.exists('s/moved.txt'))",
  "stdout": "s/moved.txt\nTrue\n",
  "exc": null
 },
 "shutil.register_archive_format": {
  "example": "import shutil\ndef mk(path):\n    pass\nshutil.register_archive_format('dummy', mk)\nprint('dummy' in [n for n, d in shutil.get_archive_formats()])",
  "stdout": "True\n",
  "exc": null
 },
 "shutil.register_unpack_format": {
  "example": "import shutil\ndef un(path, dest):\n    pass\nshutil.register_unpack_format('dummy', ['.dum'], un)\nprint('dummy' in [n for n, e, d in shutil.get_unpack_formats()])",
  "stdout": "True\n",
  "exc": null
 },
 "shutil.rmtree": {
  "example": "import os, shutil\nos.mkdir('s')\nfd = os.open('s/a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'hello')\nos.close(fd)\nshutil.rmtree('s')\nprint(os.path.exists('s'))",
  "stdout": "False\n",
  "exc": null
 },
 "shutil.unregister_archive_format": {
  "example": "import shutil\ndef mk(path):\n    pass\nshutil.register_archive_format('dummy', mk)\nshutil.unregister_archive_format('dummy')\nprint('dummy' in [n for n, d in shutil.get_archive_formats()])",
  "stdout": "False\n",
  "exc": null
 },
 "shutil.unregister_unpack_format": {
  "example": "import shutil\ndef un(path, dest):\n    pass\nshutil.register_unpack_format('dummy', ['.dum'], un)\nshutil.unregister_unpack_format('dummy')\nprint('dummy' in [n for n, e, d in shutil.get_unpack_formats()])",
  "stdout": "False\n",
  "exc": null
 },
 "fileinput.FileInput": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.FileInput('a.txt')\nprint(fi.readline().strip())\nfi.close()",
  "stdout": "l1\n",
  "exc": null
 },
 "fileinput.close": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.close()\ntry:\n    fileinput.lineno()\nexcept RuntimeError:\n    print('RuntimeError')",
  "stdout": "",
  "exc": null
 },
 "fileinput.filelineno": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.readline()\nprint(fileinput.filelineno())\nfi.close()",
  "stdout": "1\n",
  "exc": null
 },
 "fileinput.filename": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.readline()\nprint(fileinput.filename())\nfi.close()",
  "stdout": "a.txt\n",
  "exc": null
 },
 "fileinput.fileno": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.readline()\nprint(fileinput.fileno() >= 0)\nfi.close()",
  "stdout": "True\n",
  "exc": null
 },
 "fileinput.hook_encoded": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt', openhook=fileinput.hook_encoded('utf-8'))\nprint(fi.readline().strip())\nfi.close()",
  "stdout": "l1\n",
  "exc": null
 },
 "fileinput.input": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfor line in fileinput.input('a.txt'):\n    print(line.strip(), fileinput.lineno())",
  "stdout": "l1 1\nl2 2\n",
  "exc": null
 },
 "fileinput.isfirstline": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.readline()\nprint(fileinput.isfirstline())\nfi.close()",
  "stdout": "True\n",
  "exc": null
 },
 "fileinput.isstdin": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfi = fileinput.input('a.txt')\nfi.readline()\nprint(fileinput.isstdin())\nfi.close()",
  "stdout": "False\n",
  "exc": null
 },
 "fileinput.lineno": {
  "example": "import os, fileinput\nfd = os.open('a.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'l1\\nl2\\n')\nos.close(fd)\nfor line in fileinput.input('a.txt'):\n    pass\nprint(fileinput.lineno())",
  "stdout": "2\n",
  "exc": null
 },
 "fileinput.nextfile": {
  "example": "import os, fileinput\nfor name, data in [('a.txt', b'a1\\n'), ('b.txt', b'b1\\n')]:\n    fd = os.open(name, os.O_WRONLY | os.O_CREAT)\n    os.write(fd, data)\n    os.close(fd)\nfi = fileinput.input(['a.txt', 'b.txt'])\nprint(fi.readline().strip())\nfi.nextfile()\nprint(fi.readline().strip())\nfi.close()",
  "stdout": "a1\nb1\n",
  "exc": null
 }
};
export const E10_AUDIT = [
 {
  "id": "path-fuzz-str",
  "program": "import os\nparts = ['', '.', '..', 'a', 'ab', 'a.b', '.hidden', 'x/', '/a', 'a/', 'a//b', '...', 'a b', 'f.tar.gz', 'noext']\npaths = ['', '/', '//', '///', 'a', 'a/', '/a', '/a/', 'a/b', '/a/b/c', 'a//b', './a', 'a/./b', 'a/../b', '../a', '../../x', 'a/b/', '/a/b/', 'a.b/c.d', '.h/.i', 'a.../b']\nfor p in paths:\n    print(repr(p), os.path.split(p), os.path.splitext(p), os.path.basename(p), os.path.dirname(p), os.path.normpath(p), os.path.splitroot(p), os.path.isabs(p))\nfor a in ['a/b', '/a/b', 'a', '/']:\n    for b in ['c', '/c', '', '.', '..', 'd/e']:\n        print('join', a, b, os.path.join(a, b))\nfor a, b in [('/a/b/c', '/a'), ('/a/b', '/a/b'), ('a/b', 'a'), ('/x', '/y'), ('a/b/c', 'a/b')]:\n    print('rel', a, b, os.path.relpath(a, b))\nfor group in [['/a/b', '/a/c'], ['/a/b', '/a/b'], ['x/y', 'x/z'], ['/a', '/a']]:\n    print('common', os.path.commonpath(group), os.path.commonprefix(group))\nprint(os.path.normcase('AbC/dEf'))\nprint(os.path.splitdrive('/a/b'), os.path.splitdrive('a/b'))",
  "stdout": "'' ('', '') ('', '')   . ('', '', '') False\n'/' ('/', '') ('/', '')  / / ('', '/', '') True\n'//' ('//', '') ('//', '')  // // ('', '//', '') True\n'///' ('///', '') ('///', '')  /// / ('', '/', '//') True\n'a' ('', 'a') ('a', '') a  a ('', '', 'a') False\n'a/' ('a', '') ('a/', '')  a a ('', '', 'a/') False\n'/a' ('/', 'a') ('/a', '') a / /a ('', '/', 'a') True\n'/a/' ('/a', '') ('/a/', '')  /a /a ('', '/', 'a/') True\n'a/b' ('a', 'b') ('a/b', '') b a a/b ('', '', 'a/b') False\n'/a/b/c' ('/a/b', 'c') ('/a/b/c', '') c /a/b /a/b/c ('', '/', 'a/b/c') True\n'a//b' ('a', 'b') ('a//b', '') b a a/b ('', '', 'a//b') False\n'./a' ('.', 'a') ('./a', '') a . a ('', '', './a') False\n'a/./b' ('a/.', 'b') ('a/./b', '') b a/. a/b ('', '', 'a/./b') False\n'a/../b' ('a/..', 'b') ('a/../b', '') b a/.. b ('', '', 'a/../b') False\n'../a' ('..', 'a') ('../a', '') a .. ../a ('', '', '../a') False\n'../../x' ('../..', 'x') ('../../x', '') x ../.. ../../x ('', '', '../../x') False\n'a/b/' ('a/b', '') ('a/b/', '')  a/b a/b ('', '', 'a/b/') False\n'/a/b/' ('/a/b', '') ('/a/b/', '')  /a/b /a/b ('', '/', 'a/b/') True\n'a.b/c.d' ('a.b', 'c.d') ('a.b/c', '.d') c.d a.b a.b/c.d ('', '', 'a.b/c.d') False\n'.h/.i' ('.h', '.i') ('.h/.i', '') .i .h .h/.i ('', '', '.h/.i') False\n'a.../b' ('a...', 'b') ('a.../b', '') b a... a.../b ('', '', 'a.../b') False\njoin a/b c a/b/c\njoin a/b /c /c\njoin a/b  a/b/\njoin a/b . a/b/.\njoin a/b .. a/b/..\njoin a/b d/e a/b/d/e\njoin /a/b c /a/b/c\njoin /a/b /c /c\njoin /a/b  /a/b/\njoin /a/b . /a/b/.\njoin /a/b .. /a/b/..\njoin /a/b d/e /a/b/d/e\njoin a c a/c\njoin a /c /c\njoin a  a/\njoin a . a/.\njoin a .. a/..\njoin a d/e a/d/e\njoin / c /c\njoin / /c /c\njoin /  /\njoin / . /.\njoin / .. /..\njoin / d/e /d/e\nrel /a/b/c /a b/c\nrel /a/b /a/b .\nrel a/b a b\nrel /x /y ../x\nrel a/b/c a/b c\ncommon /a /a/\ncommon /a/b /a/b\ncommon x x/\ncommon /a /a\nAbC/dEf\n('', '/a/b') ('', 'a/b')\n",
  "exc": null
 },
 {
  "id": "path-fuzz-bytes",
  "program": "import os\nfor p in [b'a/b', b'/a', b'a//b', b'a.tar.gz', b'', b'/']:\n    print(os.path.join(p, b'x'), os.path.split(p), os.path.splitext(p), os.path.normpath(p), os.path.basename(p))\nprint(os.fsencode('a/b'), os.fsdecode(b'a/b'), os.fsdecode(os.fsencode('x')))\nprint(os.fspath(b'a/b'), type(os.fspath(b'a/b')).__name__)",
  "stdout": "b'a/b/x' (b'a', b'b') (b'a/b', b'') b'a/b' b'b'\nb'/a/x' (b'/', b'a') (b'/a', b'') b'/a' b'a'\nb'a//b/x' (b'a', b'b') (b'a//b', b'') b'a/b' b'b'\nb'a.tar.gz/x' (b'', b'a.tar.gz') (b'a.tar', b'.gz') b'a.tar.gz' b'a.tar.gz'\nb'x' (b'', b'') (b'', b'') b'.' b''\nb'/x' (b'/', b'') (b'/', b'') b'/' b''\nb'a/b' a/b x\nb'a/b' bytes\n",
  "exc": null
 },
 {
  "id": "vfs-seq-append-seek",
  "program": "import os\nfd = os.open('f', os.O_WRONLY | os.O_CREAT | os.O_APPEND)\nos.write(fd, b'AB')\nos.lseek(fd, 0, os.SEEK_SET)\nos.write(fd, b'C')\nos.close(fd)\nfd = os.open('f', os.O_RDWR)\nprint(os.read(fd, 10))\nos.lseek(fd, 1, os.SEEK_SET)\nos.write(fd, b'z')\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 10))\nprint(os.lseek(fd, 0, os.SEEK_END))\nos.close(fd)\nprint(os.path.getsize('f'))",
  "stdout": "b'ABC'\nb'AzC'\n3\n3\n",
  "exc": null
 },
 {
  "id": "vfs-seq-rename-chain",
  "program": "import os\nos.makedirs('a/b/c')\nfor n in ['a/f1', 'a/b/f2', 'a/b/c/f3']:\n    fd = os.open(n, os.O_WRONLY | os.O_CREAT)\n    os.write(fd, n.encode())\n    os.close(fd)\nos.rename('a/b', 'a/z')\nprint(sorted(os.listdir('a')), sorted(os.listdir('a/z')))\nprint(os.path.exists('a/b/f2'), os.path.exists('a/z/f2'))\nos.renames('a/z/c/f3', 'q/f3')\nprint(os.path.exists('q/f3'), os.path.exists('a/z/c'))\nos.removedirs('a/z')\nprint(os.path.exists('a'))",
  "stdout": "['f1', 'z'] ['c', 'f2']\nFalse True\nTrue False\n",
  "exc": "OSError"
 },
 {
  "id": "vfs-seq-fd-juggle",
  "program": "import os\nfd1 = os.open('a', os.O_WRONLY | os.O_CREAT)\nfd2 = os.open('b', os.O_WRONLY | os.O_CREAT)\nos.dup2(fd1, 10)\nos.write(10, b'via10')\nos.close(fd1)\nprint(os.fstat(10).st_size)\nos.set_inheritable(10, True)\nprint(os.get_inheritable(10), os.get_blocking(10))\nos.set_blocking(10, False)\nprint(os.get_blocking(10))\nos.close(10)\nos.close(fd2)\nprint(os.path.getsize('a'), os.path.getsize('b'))",
  "stdout": "5\nTrue True\nFalse\n5 0\n",
  "exc": null
 },
 {
  "id": "vfs-seq-pio",
  "program": "import os\nfd = os.open('f', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'0123456789')\nprint(os.pread(fd, 3, 2), os.pread(fd, 10, 8), os.pread(fd, 3, 100))\nprint(os.pwrite(fd, b'XY', 3))\nbufs = [bytearray(2), bytearray(4)]\nprint(os.preadv(fd, bufs, 0), bytes(bufs[0]), bytes(bufs[1]))\nprint(os.pwritev(fd, [b'ab', b'c'], 6))\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 20))\nos.close(fd)",
  "stdout": "b'234' b'89' b''\n2\n6 b'01' b'2XY5'\n3\nb'012XY5abc9'\n",
  "exc": null
 },
 {
  "id": "vfs-seq-trunc-utime",
  "program": "import os\nfd = os.open('f', os.O_RDWR | os.O_CREAT)\nos.write(fd, b'0123456789')\nos.ftruncate(fd, 4)\nprint(os.fstat(fd).st_size)\nos.ftruncate(fd, 7)\nos.lseek(fd, 0, os.SEEK_SET)\nprint(os.read(fd, 10))\nos.close(fd)\nos.truncate('f', 2)\nprint(os.path.getsize('f'))\nos.utime('f', (111, 222))\nst = os.stat('f')\nprint(st.st_atime, st.st_mtime, st.st_atime_ns, st.st_mtime_ns)\nos.utime('f', ns=(5, 6))\nst = os.stat('f')\nprint(st.st_atime_ns, st.st_mtime_ns, st.st_atime)",
  "stdout": "4\nb'0123\\x00\\x00\\x00'\n2\n111.0 222.0 111000000000 222000000000\n5 6 5e-09\n",
  "exc": null
 },
 {
  "id": "vfs-seq-xattr-dirfd",
  "program": "import os\nos.mkdir('d')\nfd = os.open('d/f', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'x')\nos.close(fd)\nos.setxattr('d/f', 'user.a', b'1')\nos.setxattr('d/f', 'user.b', b'2')\nprint(sorted(os.listxattr('d/f')), os.getxattr('d/f', 'user.b'))\nos.removexattr('d/f', 'user.a')\nprint(os.listxattr('d/f'))\ndfd = os.open('d', os.O_RDONLY)\nprint(sorted(os.listdir(dfd)))\nfst = os.stat('f', dir_fd=dfd)\nprint(fst.st_size)\nos.close(dfd)",
  "stdout": "['user.a', 'user.b'] b'2'\n['user.b']\n['f']\n1\n",
  "exc": null
 },
 {
  "id": "vfs-seq-scandir-entry",
  "program": "import os\nos.makedirs('d/sub')\nfor n in ['x.txt', 'y.txt']:\n    fd = os.open('d/' + n, os.O_WRONLY | os.O_CREAT)\n    os.write(fd, n.encode())\n    os.close(fd)\nentries = list(os.scandir('d'))\ndef keyf(e):\n    return e.name\nfor e in sorted(entries, key=keyf):\n    print(e.name, e.is_dir(), e.is_file(), e.is_symlink(), e.stat().st_size if e.is_file() else -1, e.path)\nit = os.scandir('d')\nprint(next(it).name in ('sub', 'x.txt', 'y.txt'))\nit.close()\nprint(list(it))",
  "stdout": "sub True False False -1 d/sub\nx.txt False True False 5 d/x.txt\ny.txt False True False 5 d/y.txt\nTrue\n[]\n",
  "exc": null
 },
 {
  "id": "vfs-seq-copy-sendfile",
  "program": "import os\nsrc = os.open('src', os.O_WRONLY | os.O_CREAT)\nos.write(src, b'abcdefghij')\nos.close(src)\ns = os.open('src', os.O_RDONLY)\nd = os.open('dst', os.O_WRONLY | os.O_CREAT)\nprint(os.sendfile(d, s, 2, 4))\nprint(os.copy_file_range(s, d, 3, 0, 8))\nos.close(s)\nos.close(d)\nd = os.open('dst', os.O_RDONLY)\nprint(os.read(d, 20))\nos.close(d)\nm = os.memfd_create('m')\nos.write(m, b'mem')\nprint(os.fstat(m).st_size, os.fstat(m).st_nlink)\nos.close(m)",
  "stdout": "4\n3\nb'cdef\\x00\\x00\\x00\\x00abc'\n3 0\n",
  "exc": null
 },
 {
  "id": "class-structseq",
  "program": "import os\nst = os.stat_result((33188, 11, 22, 1, 3, 4, 99, 1000, 2000, 3000))\nprint(st[0], st[6], st[-1], len(st), st.count(1), st.index(99))\nprint(st == (33188, 11, 22, 1, 3, 4, 99, 1000, 2000, 3000), st.st_atime_ns, st.st_blksize)\nprint(repr(os.terminal_size((120, 40))))\nt = os.terminal_size((120, 40))\nprint(t[0], t.columns, tuple(t))\nv = os.statvfs_result((1, 2, 3, 4, 5, 6, 7, 8, 9, 10))\nprint(v.f_fsid, v[9], len(v))\nu = os.uname_result(('A', 'B', 'C', 'D', 'E'))\nprint(u[2], u.release, tuple(u))\np = os.sched_param(7)\nprint(p.sched_priority, repr(p))",
  "stdout": "33188 99 3000 10 1 6\nTrue None None\nos.terminal_size(columns=120, lines=40)\n120 120 (120, 40)\nNone 10 10\nC C ('A', 'B', 'C', 'D', 'E')\n7 posix.sched_param(sched_priority=7)\n",
  "exc": null
 },
 {
  "id": "error-sites-1",
  "program": "import os\ndef errnoof(e):\n    if isinstance(e, OSError):\n        return e.errno\n    return None\ndef show(fn):\n    try:\n        fn()\n        print('no-error')\n    except BaseException as e:\n        print(type(e).__name__, errnoof(e))\ndef f01(): os.open('missing', os.O_RDONLY)\ndef f02(): os.stat('')\nos.mkdir('d')\ndef f03(): os.mkdir('d')\ndef f04(): os.listdir('missing')\nfd = os.open('f', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\ndef f05(): os.listdir('f')\ndef f06(): os.open('d', os.O_RDWR)\ndef f07(): os.remove('d')\ndef f08(): os.stat('f/x')\ndef f09(): os.rmdir('missing')\nos.mkdir('e')\nfd = os.open('e/x', os.O_WRONLY | os.O_CREAT)\nos.close(fd)\ndef f10(): os.rmdir('e')\ndef f11(): os.rename('f', 'e')\ndef f12(): os.rename('e', 'f')\ndef f13(): os.rename('e', 'e/sub')\ndef f14(): os.getxattr('f', 'user.none')\ndef f15(): os.read(999, 1)\ndef f16(): os.write(999, b'x')\nfor f in [f01, f02, f03, f04, f05, f06, f07, f08, f09, f10, f11, f12, f13, f14, f15, f16]:\n    show(f)",
  "stdout": "FileNotFoundError 2\nFileNotFoundError 2\nFileExistsError 17\nFileNotFoundError 2\nNotADirectoryError 20\nIsADirectoryError 21\nIsADirectoryError 21\nNotADirectoryError 20\nFileNotFoundError 2\nOSError 39\nIsADirectoryError 21\nNotADirectoryError 20\nOSError 22\nOSError 61\nOSError 9\nOSError 9\n",
  "exc": null
 },
 {
  "id": "error-sites-2",
  "program": "import os\ndef errnoof(e):\n    if isinstance(e, OSError):\n        return e.errno\n    return None\ndef show(fn):\n    try:\n        fn()\n        print('no-error')\n    except BaseException as e:\n        print(type(e).__name__, errnoof(e))\nfd = os.open('f', os.O_RDONLY | os.O_CREAT)\ndef g1(): os.write(fd, b'x')\ndef g2(): os.ftruncate(fd, 1)\ndef g3(): os.ttyname(fd)\ndef g4(): os.truncate('f')\nshow(g1); show(g2); show(g3); show(g4)\nos.close(fd)\ndef g5(): os.close(fd)\ndef g6(): os.open('f', 3 | os.O_CREAT)\ndef g7(): os.utime('f', (1, 2), ns=(1, 2))\ndef g8(): os.fsencode(3)\ndef g9(): os.fspath(3)\ndef g10(): os.read(0, -1)\ndef g11(): os.write(1, 'x')\ndef g12(): os.waitstatus_to_exitcode(0x137f)\ndef g13(): os.waitstatus_to_exitcode(0xffff)\nshow(g5); show(g6); show(g7); show(g8); show(g9); show(g10); show(g11); show(g12); show(g13)\nos.mkdir('dd')\nd = os.open('dd', os.O_RDONLY)\ndef g14(): os.read(d, 1)\nshow(g14)\nos.close(d)",
  "stdout": "OSError 9\nOSError 22\nOSError 25\nTypeError None\nOSError 9\nno-error\nValueError None\nTypeError None\nTypeError None\nOSError 22\nTypeError None\nValueError None\nValueError None\nIsADirectoryError 21\n",
  "exc": null
 },
 {
  "id": "data-bulk",
  "program": "import os\nnames = ['O_RDONLY', 'O_WRONLY', 'O_RDWR', 'O_APPEND', 'O_CREAT', 'O_EXCL', 'O_TRUNC', 'O_NONBLOCK', 'O_CLOEXEC', 'O_DIRECTORY', 'O_NOFOLLOW', 'O_PATH', 'O_TMPFILE', 'SEEK_SET', 'SEEK_CUR', 'SEEK_END', 'F_OK', 'R_OK', 'W_OK', 'X_OK', 'name', 'sep', 'altsep', 'extsep', 'pathsep', 'linesep', 'curdir', 'pardir', 'defpath', 'devnull', 'supports_bytes_environ', 'PRIO_PROCESS', 'SCHED_OTHER', 'POSIX_FADV_NORMAL', 'ST_RDONLY', 'XATTR_CREATE', 'XATTR_REPLACE', 'EX_OK', 'EX_USAGE']\nvals = [os.O_RDONLY, os.O_WRONLY, os.O_RDWR, os.O_APPEND, os.O_CREAT, os.O_EXCL, os.O_TRUNC, os.O_NONBLOCK, os.O_CLOEXEC, os.O_DIRECTORY, os.O_NOFOLLOW, os.O_PATH, os.O_TMPFILE, os.SEEK_SET, os.SEEK_CUR, os.SEEK_END, os.F_OK, os.R_OK, os.W_OK, os.X_OK, os.name, os.sep, os.altsep, os.extsep, os.pathsep, os.linesep, os.curdir, os.pardir, os.defpath, os.devnull, os.supports_bytes_environ, os.PRIO_PROCESS, os.SCHED_OTHER, os.POSIX_FADV_NORMAL, os.ST_RDONLY, os.XATTR_CREATE, os.XATTR_REPLACE, os.EX_OK, os.EX_USAGE]\nfor n, v in zip(names, vals):\n    print(n, repr(v))\nprint('SC', os.sysconf_names['SC_PAGESIZE'], os.sysconf_names['SC_OPEN_MAX'])\nprint('PC', os.pathconf_names['PC_NAME_MAX'], os.confstr_names['CS_PATH'])\nimport fcntl\nprint(fcntl.LOCK_SH, fcntl.LOCK_EX, fcntl.LOCK_NB, fcntl.LOCK_UN)",
  "stdout": "O_RDONLY 0\nO_WRONLY 1\nO_RDWR 2\nO_APPEND 1024\nO_CREAT 64\nO_EXCL 128\nO_TRUNC 512\nO_NONBLOCK 2048\nO_CLOEXEC 524288\nO_DIRECTORY 65536\nO_NOFOLLOW 131072\nO_PATH 2097152\nO_TMPFILE 4259840\nSEEK_SET 0\nSEEK_CUR 1\nSEEK_END 2\nF_OK 0\nR_OK 4\nW_OK 2\nX_OK 1\nname 'posix'\nsep '/'\naltsep None\nextsep '.'\npathsep ':'\nlinesep '\\n'\ncurdir '.'\npardir '..'\ndefpath '/bin:/usr/bin'\ndevnull '/dev/null'\nsupports_bytes_environ True\nPRIO_PROCESS 0\nSCHED_OTHER 0\nPOSIX_FADV_NORMAL 0\nST_RDONLY 1\nXATTR_CREATE 1\nXATTR_REPLACE 2\nEX_OK 0\nEX_USAGE 64\nSC 30 4\nPC 3 0\n1 2 4 8\n",
  "exc": null
 },
 {
  "id": "misc-future-atexit",
  "program": "import __future__, atexit\nfor f in [__future__.nested_scopes, __future__.generators, __future__.division, __future__.absolute_import, __future__.with_statement, __future__.print_function, __future__.unicode_literals, __future__.generator_stop, __future__.annotations, __future__.barry_as_FLUFL]:\n    print(f.getOptionalRelease(), f.getMandatoryRelease(), f.compiler_flag)\ncalls = []\ndef cb():\n    calls.append(1)\nprint(atexit.register(cb) is cb)\natexit.register(cb)\natexit.unregister(cb)\natexit.unregister(cb)\nprint(calls)",
  "stdout": "(2, 1, 0, 'beta', 1) (2, 2, 0, 'alpha', 0) 16\n(2, 2, 0, 'alpha', 1) (2, 3, 0, 'final', 0) 0\n(2, 2, 0, 'alpha', 2) (3, 0, 0, 'alpha', 0) 131072\n(2, 5, 0, 'alpha', 1) (3, 0, 0, 'alpha', 0) 262144\n(2, 5, 0, 'alpha', 1) (2, 6, 0, 'alpha', 0) 524288\n(2, 6, 0, 'alpha', 2) (3, 0, 0, 'alpha', 0) 1048576\n(2, 6, 0, 'alpha', 2) (3, 0, 0, 'alpha', 0) 2097152\n(3, 5, 0, 'beta', 1) (3, 7, 0, 'alpha', 0) 8388608\n(3, 7, 0, 'beta', 1) None 16777216\n(3, 1, 0, 'alpha', 2) (4, 0, 0, 'alpha', 0) 4194304\nTrue\n[]\n",
  "exc": null
 },
 {
  "id": "misc-tempfile-shutil",
  "program": "import os, tempfile, shutil\nprint(tempfile.gettempdir(), tempfile.gettempprefix(), tempfile.gettempdirb(), tempfile.gettempprefixb())\nfd, p = tempfile.mkstemp(suffix='.log', prefix='zz', dir='/tmp')\nos.write(fd, b'1234')\nos.close(fd)\nprint(p.startswith('/tmp/zz'), p.endswith('.log'), os.path.getsize(p))\nd = tempfile.mkdtemp(prefix='dd')\nprint(os.path.isdir(d), d.startswith('/tmp/dd'))\ntd_obj = tempfile.TemporaryDirectory()\ntd = td_obj.name\nprint(os.path.isdir(td))\ntd_obj.cleanup()\nprint(os.path.exists(td))\nf = tempfile.NamedTemporaryFile(delete=False)\nnm = f.name\nf.write(b'zz')\nf.close()\nprint(os.path.getsize(nm))\nos.mkdir('tree')\nos.mkdir('tree/sub')\nfd = os.open('tree/sub/f.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'data')\nos.close(fd)\nshutil.copytree('tree', 'tree2')\nprint(sorted(os.listdir('tree2/sub')))\nshutil.move('tree2', 'tree3')\nprint(os.path.exists('tree2'), os.path.getsize('tree3/sub/f.txt'))\nshutil.rmtree('tree3')\nprint(os.path.exists('tree3'))",
  "stdout": "/tmp tmp b'/tmp' b'tmp'\nTrue True 4\nTrue True\nTrue\nFalse\n2\n['f.txt']\nFalse 4\nFalse\n",
  "exc": null
 },
 {
  "id": "misc-fileinput-states",
  "program": "import os, fileinput\nfor name, data in [('a.txt', 'a1\\na2\\n'), ('b.txt', 'b1\\n')]:\n    fd = os.open(name, os.O_WRONLY | os.O_CREAT)\n    os.write(fd, data.encode())\n    os.close(fd)\nfi = fileinput.FileInput(['a.txt', 'b.txt'])\nprint(fi.filename(), fi.lineno(), fi.filelineno(), fi.isfirstline(), fi.isstdin())\nfor line in fi:\n    print(line.strip(), fi.filename(), fi.lineno(), fi.filelineno(), fi.isfirstline())\nprint(fi.filename(), fi.lineno())\nfi.close()\nprint(fi.filename(), fi.lineno())\nfi2 = fileinput.FileInput(['a.txt', 'b.txt'])\nprint(fi2.readline().strip())\nfi2.nextfile()\nprint(fi2.filename(), fi2.lineno(), fi2.filelineno())\nprint(fi2.readline().strip(), fi2.filename(), fi2.filelineno())\nfi2.close()",
  "stdout": "None 0 0 False False\na1 a.txt 1 1 True\na2 a.txt 2 2 False\nb1 b.txt 3 1 True\nb.txt 3\nb.txt 3\na1\na.txt 1 1\nb1 b.txt 1\n",
  "exc": null
 },
 {
  "id": "misc-fileobj-modes",
  "program": "import os\nfd = os.open('t.txt', os.O_WRONLY | os.O_CREAT)\nos.write(fd, b'a\\r\\nb\\nc\\r\\n')\nos.close(fd)\nf = os.fdopen(os.open('t.txt', os.O_RDONLY), 'r')\nprint(repr(f.read()))\nf.close()\nf = os.fdopen(os.open('t.txt', os.O_RDONLY), 'r', newline='')\nprint(repr(f.read()))\nf.close()\nf = os.fdopen(os.open('t.txt', os.O_RDONLY), 'rb')\nprint(f.read())\nprint(f.mode, f.closed)\nf.close()\nprint(f.closed)\nf = os.fdopen(os.open('u.txt', os.O_WRONLY | os.O_CREAT), 'w')\nf.write('héllo')\nprint(f.encoding)\nf.close()\nprint(os.path.getsize('u.txt'))",
  "stdout": "'a\\nb\\nc\\n'\n'a\\r\\nb\\nc\\r\\n'\nb'a\\r\\nb\\nc\\r\\n'\nrb False\nTrue\nutf-8\n6\n",
  "exc": null
 },
 {
  "id": "misc-strerror-wait",
  "program": "import os\nfor n in [0, 1, 2, 13, 17, 20, 21, 22, 28, 36, 39, 61, 9999]:\n    print(n, os.strerror(n))\nfor st in [0, 256, 512, 9, 11, 0x7f, 0x137f, 0xffff, 0x89]:\n    print(hex(st), os.WIFEXITED(st), os.WEXITSTATUS(st), os.WIFSIGNALED(st), os.WTERMSIG(st), os.WIFSTOPPED(st), os.WSTOPSIG(st), os.WCOREDUMP(st))\nfor st in [0, 256, 9]:\n    print(os.waitstatus_to_exitcode(st))\nprint(os.major(0x802), os.minor(0x802), os.makedev(0, 5))",
  "stdout": "0 Success\n1 Operation not permitted\n2 No such file or directory\n13 Permission denied\n17 File exists\n20 Not a directory\n21 Is a directory\n22 Invalid argument\n28 No space left on device\n36 File name too long\n39 Directory not empty\n61 No data available\n9999 Unknown error 9999\n0x0 True 0 False 0 False 0 False\n0x100 True 1 False 0 False 1 False\n0x200 True 2 False 0 False 2 False\n0x9 False 0 True 9 False 0 False\n0xb False 0 True 11 False 0 False\n0x7f False 0 False 127 True 0 False\n0x137f False 19 False 127 True 19 False\n0xffff False 255 False 127 False 255 True\n0x89 False 0 True 9 False 0 True\n0\n1\n-9\n8 2 5\n",
  "exc": null
 }
];
