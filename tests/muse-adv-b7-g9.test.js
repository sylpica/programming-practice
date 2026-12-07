/* 高度モード B7 G9（sys・環境データ系）：F-01 ケース（典型・境界・異常）と
 * リファレンス形状・F-04（supported 例題の機械照合）の検証。
 * 期待値は CPython 3.12.3 実走で確認した値。ただし sys.getrecursionlimit は
 * エンジン自身の事実（呼び出し深さ上限 40）であり CPython の 1000 ではない。
 * 環境依存値は実値化されていないこと（未確定値として返ること）も検証する。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDefinition } from '../js/types/registry.js';
import { referenceAdvanced as ref_sys } from '../js/types/python/reference-advanced-sys.js';
import '../js/types/python/impl-advanced-sys.js';
import { referenceAdvanced as ref_errno } from '../js/types/python/reference-advanced-errno.js';
import '../js/types/python/impl-advanced-errno.js';
import { referenceAdvanced as ref_stat } from '../js/types/python/reference-advanced-stat.js';
import '../js/types/python/impl-advanced-stat.js';
import { referenceAdvanced as ref_locale } from '../js/types/python/reference-advanced-locale.js';
import '../js/types/python/impl-advanced-locale.js';
import { referenceAdvanced as ref_platform } from '../js/types/python/reference-advanced-platform.js';
import '../js/types/python/impl-advanced-platform.js';
import { referenceAdvanced as ref_sysconfig } from '../js/types/python/reference-advanced-sysconfig.js';
import '../js/types/python/impl-advanced-sysconfig.js';
import { referenceAdvanced as ref_site } from '../js/types/python/reference-advanced-site.js';
import '../js/types/python/impl-advanced-site.js';
import { referenceAdvanced as ref_gc } from '../js/types/python/reference-advanced-gc.js';
import '../js/types/python/impl-advanced-gc.js';
import { referenceAdvanced as ref_faulthandler } from '../js/types/python/reference-advanced-faulthandler.js';
import '../js/types/python/impl-advanced-faulthandler.js';
import { referenceAdvanced as ref_warnings } from '../js/types/python/reference-advanced-warnings.js';
import '../js/types/python/impl-advanced-warnings.js';

const ALL_REFS = [ref_sys, ref_errno, ref_stat, ref_locale, ref_platform, ref_sysconfig, ref_site, ref_gc, ref_faulthandler, ref_warnings];
const MODS = ["sys", "errno", "stat", "locale", "platform", "sysconfig", "site", "gc", "faulthandler", "warnings"];
const py = getDefinition('python');
const run = async (code) => py.simulate(code, structuredClone(py.model.defaults));
const outs = (r) => (r.paths[0]?.outputs || []).map((o) => o.text);
const errs = (r) => [r.error, ...(r.paths || []).map((p) => p.error)].filter(Boolean).map((e) => e.message);

test('B7 G9: リファレンス全621件の形状・状態・一意性（契約第4章）', () => {
  const all = ALL_REFS.flat();
  assert.equal(all.length, 621);
  const names = new Set(all.map((i) => i.name));
  assert.equal(names.size, 621);
  const allowed = new Set(['name', 'category', 'syntax', 'description', 'example', 'caution', 'status', 'returns', 'source']);
  const counts = { supported: 0, unsupported: 0, unverified: 0 };
  for (const item of all) {
    for (const k of Object.keys(item)) assert.ok(allowed.has(k), item.name + ' の余分なフィールド ' + k);
    assert.ok(['supported', 'unsupported', 'unverified'].includes(item.status), item.name);
    counts[item.status]++;
    assert.ok(item.description.length > 0 && item.syntax.length > 0 && item.example.length > 0, item.name);
    assert.ok(item.source.startsWith('https://docs.python.org/ja/3.15/library/'), item.name);
    if (item.status === 'unsupported') assert.ok(item.caution.includes('未対応です'), item.name);
    if (item.status === 'unverified') assert.ok(item.caution.includes('未検証'), item.name);
  }
  assert.deepEqual(counts, { supported: 468, unsupported: 79, unverified: 74 }); // Y4：sys.flags 4件と warnings.deprecated は 3.12.3 に存在しないため未対応へ反転
});

test('B7 G9: モジュール別件数', () => {
  const expected = { sys: 178, errno: 156, stat: 103, locale: 85, platform: 26, sysconfig: 15, site: 15, gc: 25, faulthandler: 9, warnings: 9 };
  MODS.forEach((m, i) => assert.equal(ALL_REFS[i].length, expected[m], m));
});

const SUPPORTED_EXAMPLES = {
 "stat.ST_ATIME": [
  "import stat\nprint(stat.ST_ATIME)",
  "7"
 ],
 "stat.ST_CTIME": [
  "import stat\nprint(stat.ST_CTIME)",
  "9"
 ],
 "stat.ST_DEV": [
  "import stat\nprint(stat.ST_DEV)",
  "2"
 ],
 "stat.ST_GID": [
  "import stat\nprint(stat.ST_GID)",
  "5"
 ],
 "stat.ST_INO": [
  "import stat\nprint(stat.ST_INO)",
  "1"
 ],
 "stat.ST_MODE": [
  "import stat\nprint(stat.ST_MODE)",
  "0"
 ],
 "stat.ST_MTIME": [
  "import stat\nprint(stat.ST_MTIME)",
  "8"
 ],
 "stat.ST_NLINK": [
  "import stat\nprint(stat.ST_NLINK)",
  "3"
 ],
 "stat.ST_SIZE": [
  "import stat\nprint(stat.ST_SIZE)",
  "6"
 ],
 "stat.ST_UID": [
  "import stat\nprint(stat.ST_UID)",
  "4"
 ],
 "stat.S_ENFMT": [
  "import stat\nprint(stat.S_ENFMT)",
  "1024"
 ],
 "stat.S_IEXEC": [
  "import stat\nprint(stat.S_IEXEC)",
  "64"
 ],
 "stat.S_IFBLK": [
  "import stat\nprint(stat.S_IFBLK)",
  "24576"
 ],
 "stat.S_IFCHR": [
  "import stat\nprint(stat.S_IFCHR)",
  "8192"
 ],
 "stat.S_IFDIR": [
  "import stat\nprint(stat.S_IFDIR)",
  "16384"
 ],
 "stat.S_IFIFO": [
  "import stat\nprint(stat.S_IFIFO)",
  "4096"
 ],
 "stat.S_IFLNK": [
  "import stat\nprint(stat.S_IFLNK)",
  "40960"
 ],
 "stat.S_IFREG": [
  "import stat\nprint(stat.S_IFREG)",
  "32768"
 ],
 "stat.S_IFSOCK": [
  "import stat\nprint(stat.S_IFSOCK)",
  "49152"
 ],
 "stat.S_IREAD": [
  "import stat\nprint(stat.S_IREAD)",
  "256"
 ],
 "stat.S_IRGRP": [
  "import stat\nprint(stat.S_IRGRP)",
  "32"
 ],
 "stat.S_IROTH": [
  "import stat\nprint(stat.S_IROTH)",
  "4"
 ],
 "stat.S_IRUSR": [
  "import stat\nprint(stat.S_IRUSR)",
  "256"
 ],
 "stat.S_IRWXG": [
  "import stat\nprint(stat.S_IRWXG)",
  "56"
 ],
 "stat.S_IRWXO": [
  "import stat\nprint(stat.S_IRWXO)",
  "7"
 ],
 "stat.S_IRWXU": [
  "import stat\nprint(stat.S_IRWXU)",
  "448"
 ],
 "stat.S_ISGID": [
  "import stat\nprint(stat.S_ISGID)",
  "1024"
 ],
 "stat.S_ISUID": [
  "import stat\nprint(stat.S_ISUID)",
  "2048"
 ],
 "stat.S_ISVTX": [
  "import stat\nprint(stat.S_ISVTX)",
  "512"
 ],
 "stat.S_IWGRP": [
  "import stat\nprint(stat.S_IWGRP)",
  "16"
 ],
 "stat.S_IWOTH": [
  "import stat\nprint(stat.S_IWOTH)",
  "2"
 ],
 "stat.S_IWRITE": [
  "import stat\nprint(stat.S_IWRITE)",
  "128"
 ],
 "stat.S_IWUSR": [
  "import stat\nprint(stat.S_IWUSR)",
  "128"
 ],
 "stat.S_IXGRP": [
  "import stat\nprint(stat.S_IXGRP)",
  "8"
 ],
 "stat.S_IXOTH": [
  "import stat\nprint(stat.S_IXOTH)",
  "1"
 ],
 "stat.S_IXUSR": [
  "import stat\nprint(stat.S_IXUSR)",
  "64"
 ],
 "stat.S_IFMT": [
  "import stat\nprint(stat.S_IFMT(33188))",
  "32768"
 ],
 "stat.S_IMODE": [
  "import stat\nprint(stat.S_IMODE(33188))",
  "420"
 ],
 "stat.S_ISDIR": [
  "import stat\nprint(stat.S_ISDIR(16877))",
  "True"
 ],
 "stat.S_ISREG": [
  "import stat\nprint(stat.S_ISREG(33188))",
  "True"
 ],
 "stat.S_ISLNK": [
  "import stat\nprint(stat.S_ISLNK(41471))",
  "True"
 ],
 "stat.S_ISCHR": [
  "import stat\nprint(stat.S_ISCHR(8685))",
  "True"
 ],
 "stat.S_ISBLK": [
  "import stat\nprint(stat.S_ISBLK(25069))",
  "True"
 ],
 "stat.S_ISFIFO": [
  "import stat\nprint(stat.S_ISFIFO(4589))",
  "True"
 ],
 "stat.S_ISSOCK": [
  "import stat\nprint(stat.S_ISSOCK(49663))",
  "True"
 ],
 "stat.filemode": [
  "import stat\nprint(stat.filemode(33188))",
  "-rw-r--r--"
 ],
 "sys.float_info": [
  "import sys\nprint(sys.float_info)",
  "sys.float_info(max=1.7976931348623157e+308, max_exp=1024, max_10_exp=308, min=2.2250738585072014e-308, min_exp=-1021, min_10_exp=-307, dig=15, mant_dig=53, epsilon=2.220446049250313e-16, radix=2, rounds=1)"
 ],
 "sys.float_info.max": [
  "import sys\nprint(sys.float_info.max)",
  "1.7976931348623157e+308"
 ],
 "sys.float_info.max_exp": [
  "import sys\nprint(sys.float_info.max_exp)",
  "1024"
 ],
 "sys.float_info.max_10_exp": [
  "import sys\nprint(sys.float_info.max_10_exp)",
  "308"
 ],
 "sys.float_info.min": [
  "import sys\nprint(sys.float_info.min)",
  "2.2250738585072014e-308"
 ],
 "sys.float_info.min_exp": [
  "import sys\nprint(sys.float_info.min_exp)",
  "-1021"
 ],
 "sys.float_info.min_10_exp": [
  "import sys\nprint(sys.float_info.min_10_exp)",
  "-307"
 ],
 "sys.float_info.dig": [
  "import sys\nprint(sys.float_info.dig)",
  "15"
 ],
 "sys.float_info.mant_dig": [
  "import sys\nprint(sys.float_info.mant_dig)",
  "53"
 ],
 "sys.float_info.epsilon": [
  "import sys\nprint(sys.float_info.epsilon)",
  "2.220446049250313e-16"
 ],
 "sys.float_info.radix": [
  "import sys\nprint(sys.float_info.radix)",
  "2"
 ],
 "sys.float_info.rounds": [
  "import sys\nprint(sys.float_info.rounds)",
  "1"
 ],
 "sys.maxunicode": [
  "import sys\nprint(sys.maxunicode)",
  "1114111"
 ],
 "sys.getrecursionlimit": [
  "import sys\nprint(sys.getrecursionlimit())",
  "40"
 ],
 "sys.exit": [
  "import sys\ntry:\n    sys.exit(3)\nexcept SystemExit:\n    print('exit')",
  "exit"
 ],
 "locale.Error": [
  "from locale import Error\ntry:\n    raise Error('x')\nexcept Exception:\n    print('caught')",
  "caught"
 ],
 "sysconfig.get_path_names": [
  "import sysconfig\nprint(sysconfig.get_path_names())",
  "('stdlib', 'platstdlib', 'purelib', 'platlib', 'include', 'scripts', 'data')"
 ],
 "warnings.formatwarning": [
  "import warnings\nprint(warnings.formatwarning('msg', UserWarning, 'f.py', 3) == 'f.py:3: UserWarning: msg\\n')",
  "True"
 ],
 "errno.E2BIG": ["import errno\nprint(errno.E2BIG)", "7"],
 "errno.EACCES": ["import errno\nprint(errno.EACCES)", "13"],
 "errno.EADDRINUSE": ["import errno\nprint(errno.EADDRINUSE)", "98"],
 "errno.EADDRNOTAVAIL": ["import errno\nprint(errno.EADDRNOTAVAIL)", "99"],
 "errno.EADV": ["import errno\nprint(errno.EADV)", "68"],
 "errno.EAFNOSUPPORT": ["import errno\nprint(errno.EAFNOSUPPORT)", "97"],
 "errno.EAGAIN": ["import errno\nprint(errno.EAGAIN)", "11"],
 "errno.EALREADY": ["import errno\nprint(errno.EALREADY)", "114"],
 "errno.EAUTH": ["import errno\nprint(errno.EAUTH)", {"error": "AttributeError"}],
 "errno.EBADARCH": ["import errno\nprint(errno.EBADARCH)", {"error": "AttributeError"}],
 "errno.EBADE": ["import errno\nprint(errno.EBADE)", "52"],
 "errno.EBADEXEC": ["import errno\nprint(errno.EBADEXEC)", {"error": "AttributeError"}],
 "errno.EBADF": ["import errno\nprint(errno.EBADF)", "9"],
 "errno.EBADFD": ["import errno\nprint(errno.EBADFD)", "77"],
 "errno.EBADMACHO": ["import errno\nprint(errno.EBADMACHO)", {"error": "AttributeError"}],
 "errno.EBADMSG": ["import errno\nprint(errno.EBADMSG)", "74"],
 "errno.EBADR": ["import errno\nprint(errno.EBADR)", "53"],
 "errno.EBADRPC": ["import errno\nprint(errno.EBADRPC)", {"error": "AttributeError"}],
 "errno.EBADRQC": ["import errno\nprint(errno.EBADRQC)", "56"],
 "errno.EBADSLT": ["import errno\nprint(errno.EBADSLT)", "57"],
 "errno.EBFONT": ["import errno\nprint(errno.EBFONT)", "59"],
 "errno.EBUSY": ["import errno\nprint(errno.EBUSY)", "16"],
 "errno.ECANCELED": ["import errno\nprint(errno.ECANCELED)", "125"],
 "errno.ECHILD": ["import errno\nprint(errno.ECHILD)", "10"],
 "errno.ECHRNG": ["import errno\nprint(errno.ECHRNG)", "44"],
 "errno.ECOMM": ["import errno\nprint(errno.ECOMM)", "70"],
 "errno.ECONNABORTED": ["import errno\nprint(errno.ECONNABORTED)", "103"],
 "errno.ECONNREFUSED": ["import errno\nprint(errno.ECONNREFUSED)", "111"],
 "errno.ECONNRESET": ["import errno\nprint(errno.ECONNRESET)", "104"],
 "errno.EDEADLK": ["import errno\nprint(errno.EDEADLK)", "35"],
 "errno.EDEADLOCK": ["import errno\nprint(errno.EDEADLOCK)", "35"],
 "errno.EDESTADDRREQ": ["import errno\nprint(errno.EDESTADDRREQ)", "89"],
 "errno.EDEVERR": ["import errno\nprint(errno.EDEVERR)", {"error": "AttributeError"}],
 "errno.EDOM": ["import errno\nprint(errno.EDOM)", "33"],
 "errno.EDOTDOT": ["import errno\nprint(errno.EDOTDOT)", "73"],
 "errno.EDQUOT": ["import errno\nprint(errno.EDQUOT)", "122"],
 "errno.EEXIST": ["import errno\nprint(errno.EEXIST)", "17"],
 "errno.EFAULT": ["import errno\nprint(errno.EFAULT)", "14"],
 "errno.EFBIG": ["import errno\nprint(errno.EFBIG)", "27"],
 "errno.EFTYPE": ["import errno\nprint(errno.EFTYPE)", {"error": "AttributeError"}],
 "errno.EHOSTDOWN": ["import errno\nprint(errno.EHOSTDOWN)", "112"],
 "errno.EHOSTUNREACH": ["import errno\nprint(errno.EHOSTUNREACH)", "113"],
 "errno.EHWPOISON": ["import errno\nprint(errno.EHWPOISON)", {"error": "AttributeError"}],
 "errno.EIDRM": ["import errno\nprint(errno.EIDRM)", "43"],
 "errno.EILSEQ": ["import errno\nprint(errno.EILSEQ)", "84"],
 "errno.EINPROGRESS": ["import errno\nprint(errno.EINPROGRESS)", "115"],
 "errno.EINTR": ["import errno\nprint(errno.EINTR)", "4"],
 "errno.EINVAL": ["import errno\nprint(errno.EINVAL)", "22"],
 "errno.EIO": ["import errno\nprint(errno.EIO)", "5"],
 "errno.EISCONN": ["import errno\nprint(errno.EISCONN)", "106"],
 "errno.EISDIR": ["import errno\nprint(errno.EISDIR)", "21"],
 "errno.EISNAM": ["import errno\nprint(errno.EISNAM)", "120"],
 "errno.EKEYEXPIRED": ["import errno\nprint(errno.EKEYEXPIRED)", "127"],
 "errno.EKEYREJECTED": ["import errno\nprint(errno.EKEYREJECTED)", "129"],
 "errno.EKEYREVOKED": ["import errno\nprint(errno.EKEYREVOKED)", "128"],
 "errno.EL2HLT": ["import errno\nprint(errno.EL2HLT)", "51"],
 "errno.EL2NSYNC": ["import errno\nprint(errno.EL2NSYNC)", "45"],
 "errno.EL3HLT": ["import errno\nprint(errno.EL3HLT)", "46"],
 "errno.EL3RST": ["import errno\nprint(errno.EL3RST)", "47"],
 "errno.ELIBACC": ["import errno\nprint(errno.ELIBACC)", "79"],
 "errno.ELIBBAD": ["import errno\nprint(errno.ELIBBAD)", "80"],
 "errno.ELIBEXEC": ["import errno\nprint(errno.ELIBEXEC)", "83"],
 "errno.ELIBMAX": ["import errno\nprint(errno.ELIBMAX)", "82"],
 "errno.ELIBSCN": ["import errno\nprint(errno.ELIBSCN)", "81"],
 "errno.ELNRNG": ["import errno\nprint(errno.ELNRNG)", "48"],
 "errno.ELOCKUNMAPPED": ["import errno\nprint(errno.ELOCKUNMAPPED)", {"error": "AttributeError"}],
 "errno.ELOOP": ["import errno\nprint(errno.ELOOP)", "40"],
 "errno.EMEDIUMTYPE": ["import errno\nprint(errno.EMEDIUMTYPE)", "124"],
 "errno.EMFILE": ["import errno\nprint(errno.EMFILE)", "24"],
 "errno.EMLINK": ["import errno\nprint(errno.EMLINK)", "31"],
 "errno.EMSGSIZE": ["import errno\nprint(errno.EMSGSIZE)", "90"],
 "errno.EMULTIHOP": ["import errno\nprint(errno.EMULTIHOP)", "72"],
 "errno.ENAMETOOLONG": ["import errno\nprint(errno.ENAMETOOLONG)", "36"],
 "errno.ENAVAIL": ["import errno\nprint(errno.ENAVAIL)", "119"],
 "errno.ENEEDAUTH": ["import errno\nprint(errno.ENEEDAUTH)", {"error": "AttributeError"}],
 "errno.ENETDOWN": ["import errno\nprint(errno.ENETDOWN)", "100"],
 "errno.ENETRESET": ["import errno\nprint(errno.ENETRESET)", "102"],
 "errno.ENETUNREACH": ["import errno\nprint(errno.ENETUNREACH)", "101"],
 "errno.ENFILE": ["import errno\nprint(errno.ENFILE)", "23"],
 "errno.ENOANO": ["import errno\nprint(errno.ENOANO)", "55"],
 "errno.ENOATTR": ["import errno\nprint(errno.ENOATTR)", {"error": "AttributeError"}],
 "errno.ENOBUFS": ["import errno\nprint(errno.ENOBUFS)", "105"],
 "errno.ENOCSI": ["import errno\nprint(errno.ENOCSI)", "50"],
 "errno.ENODATA": ["import errno\nprint(errno.ENODATA)", "61"],
 "errno.ENODEV": ["import errno\nprint(errno.ENODEV)", "19"],
 "errno.ENOENT": ["import errno\nprint(errno.ENOENT)", "2"],
 "errno.ENOEXEC": ["import errno\nprint(errno.ENOEXEC)", "8"],
 "errno.ENOKEY": ["import errno\nprint(errno.ENOKEY)", "126"],
 "errno.ENOLCK": ["import errno\nprint(errno.ENOLCK)", "37"],
 "errno.ENOLINK": ["import errno\nprint(errno.ENOLINK)", "67"],
 "errno.ENOMEDIUM": ["import errno\nprint(errno.ENOMEDIUM)", "123"],
 "errno.ENOMEM": ["import errno\nprint(errno.ENOMEM)", "12"],
 "errno.ENOMSG": ["import errno\nprint(errno.ENOMSG)", "42"],
 "errno.ENONET": ["import errno\nprint(errno.ENONET)", "64"],
 "errno.ENOPKG": ["import errno\nprint(errno.ENOPKG)", "65"],
 "errno.ENOPOLICY": ["import errno\nprint(errno.ENOPOLICY)", {"error": "AttributeError"}],
 "errno.ENOPROTOOPT": ["import errno\nprint(errno.ENOPROTOOPT)", "92"],
 "errno.ENOSPC": ["import errno\nprint(errno.ENOSPC)", "28"],
 "errno.ENOSR": ["import errno\nprint(errno.ENOSR)", "63"],
 "errno.ENOSTR": ["import errno\nprint(errno.ENOSTR)", "60"],
 "errno.ENOSYS": ["import errno\nprint(errno.ENOSYS)", "38"],
 "errno.ENOTACTIVE": ["import errno\nprint(errno.ENOTACTIVE)", {"error": "AttributeError"}],
 "errno.ENOTBLK": ["import errno\nprint(errno.ENOTBLK)", "15"],
 "errno.ENOTCAPABLE": ["import errno\nprint(errno.ENOTCAPABLE)", {"error": "AttributeError"}],
 "errno.ENOTCONN": ["import errno\nprint(errno.ENOTCONN)", "107"],
 "errno.ENOTDIR": ["import errno\nprint(errno.ENOTDIR)", "20"],
 "errno.ENOTEMPTY": ["import errno\nprint(errno.ENOTEMPTY)", "39"],
 "errno.ENOTNAM": ["import errno\nprint(errno.ENOTNAM)", "118"],
 "errno.ENOTRECOVERABLE": ["import errno\nprint(errno.ENOTRECOVERABLE)", "131"],
 "errno.ENOTSOCK": ["import errno\nprint(errno.ENOTSOCK)", "88"],
 "errno.ENOTSUP": ["import errno\nprint(errno.ENOTSUP)", "95"],
 "errno.ENOTTY": ["import errno\nprint(errno.ENOTTY)", "25"],
 "errno.ENOTUNIQ": ["import errno\nprint(errno.ENOTUNIQ)", "76"],
 "errno.ENXIO": ["import errno\nprint(errno.ENXIO)", "6"],
 "errno.EOPNOTSUPP": ["import errno\nprint(errno.EOPNOTSUPP)", "95"],
 "errno.EOVERFLOW": ["import errno\nprint(errno.EOVERFLOW)", "75"],
 "errno.EOWNERDEAD": ["import errno\nprint(errno.EOWNERDEAD)", "130"],
 "errno.EPERM": ["import errno\nprint(errno.EPERM)", "1"],
 "errno.EPFNOSUPPORT": ["import errno\nprint(errno.EPFNOSUPPORT)", "96"],
 "errno.EPIPE": ["import errno\nprint(errno.EPIPE)", "32"],
 "errno.EPROCLIM": ["import errno\nprint(errno.EPROCLIM)", {"error": "AttributeError"}],
 "errno.EPROCUNAVAIL": ["import errno\nprint(errno.EPROCUNAVAIL)", {"error": "AttributeError"}],
 "errno.EPROGMISMATCH": ["import errno\nprint(errno.EPROGMISMATCH)", {"error": "AttributeError"}],
 "errno.EPROGUNAVAIL": ["import errno\nprint(errno.EPROGUNAVAIL)", {"error": "AttributeError"}],
 "errno.EPROTO": ["import errno\nprint(errno.EPROTO)", "71"],
 "errno.EPROTONOSUPPORT": ["import errno\nprint(errno.EPROTONOSUPPORT)", "93"],
 "errno.EPROTOTYPE": ["import errno\nprint(errno.EPROTOTYPE)", "91"],
 "errno.EPWROFF": ["import errno\nprint(errno.EPWROFF)", {"error": "AttributeError"}],
 "errno.EQFULL": ["import errno\nprint(errno.EQFULL)", {"error": "AttributeError"}],
 "errno.ERANGE": ["import errno\nprint(errno.ERANGE)", "34"],
 "errno.EREMCHG": ["import errno\nprint(errno.EREMCHG)", "78"],
 "errno.EREMOTE": ["import errno\nprint(errno.EREMOTE)", "66"],
 "errno.EREMOTEIO": ["import errno\nprint(errno.EREMOTEIO)", "121"],
 "errno.ERESTART": ["import errno\nprint(errno.ERESTART)", "85"],
 "errno.ERFKILL": ["import errno\nprint(errno.ERFKILL)", "132"],
 "errno.EROFS": ["import errno\nprint(errno.EROFS)", "30"],
 "errno.ERPCMISMATCH": ["import errno\nprint(errno.ERPCMISMATCH)", {"error": "AttributeError"}],
 "errno.ESHLIBVERS": ["import errno\nprint(errno.ESHLIBVERS)", {"error": "AttributeError"}],
 "errno.ESHUTDOWN": ["import errno\nprint(errno.ESHUTDOWN)", "108"],
 "errno.ESOCKTNOSUPPORT": ["import errno\nprint(errno.ESOCKTNOSUPPORT)", "94"],
 "errno.ESPIPE": ["import errno\nprint(errno.ESPIPE)", "29"],
 "errno.ESRCH": ["import errno\nprint(errno.ESRCH)", "3"],
 "errno.ESRMNT": ["import errno\nprint(errno.ESRMNT)", "69"],
 "errno.ESTALE": ["import errno\nprint(errno.ESTALE)", "116"],
 "errno.ESTRPIPE": ["import errno\nprint(errno.ESTRPIPE)", "86"],
 "errno.ETIME": ["import errno\nprint(errno.ETIME)", "62"],
 "errno.ETIMEDOUT": ["import errno\nprint(errno.ETIMEDOUT)", "110"],
 "errno.ETOOMANYREFS": ["import errno\nprint(errno.ETOOMANYREFS)", "109"],
 "errno.ETXTBSY": ["import errno\nprint(errno.ETXTBSY)", "26"],
 "errno.EUCLEAN": ["import errno\nprint(errno.EUCLEAN)", "117"],
 "errno.EUNATCH": ["import errno\nprint(errno.EUNATCH)", "49"],
 "errno.EUSERS": ["import errno\nprint(errno.EUSERS)", "87"],
 "errno.EWOULDBLOCK": ["import errno\nprint(errno.EWOULDBLOCK)", "11"],
 "errno.EXDEV": ["import errno\nprint(errno.EXDEV)", "18"],
 "errno.EXFULL": ["import errno\nprint(errno.EXFULL)", "54"],
 "errno.errorcode": ["import errno\nprint(errno.errorcode)", "{19: 'ENODEV', 50: 'ENOCSI', 113: 'EHOSTUNREACH', 42: 'ENOMSG', 117: 'EUCLEAN', 45: 'EL2NSYNC', 51: 'EL2HLT', 61: 'ENODATA', 15: 'ENOTBLK', 38: 'ENOSYS', 32: 'EPIPE', 22: 'EINVAL', 75: 'EOVERFLOW', 68: 'EADV', 4: 'EINTR', 87: 'EUSERS', 39: 'ENOTEMPTY', 105: 'ENOBUFS', 71: 'EPROTO', 66: 'EREMOTE', 119: 'ENAVAIL', 10: 'ECHILD', 40: 'ELOOP', 18: 'EXDEV', 7: 'E2BIG', 3: 'ESRCH', 90: 'EMSGSIZE', 97: 'EAFNOSUPPORT', 53: 'EBADR', 112: 'EHOSTDOWN', 96: 'EPFNOSUPPORT', 92: 'ENOPROTOOPT', 16: 'EBUSY', 11: 'EAGAIN', 77: 'EBADFD', 73: 'EDOTDOT', 106: 'EISCONN', 55: 'ENOANO', 108: 'ESHUTDOWN', 44: 'ECHRNG', 80: 'ELIBBAD', 64: 'ENONET', 52: 'EBADE', 9: 'EBADF', 72: 'EMULTIHOP', 5: 'EIO', 49: 'EUNATCH', 91: 'EPROTOTYPE', 28: 'ENOSPC', 8: 'ENOEXEC', 114: 'EALREADY', 100: 'ENETDOWN', 118: 'ENOTNAM', 13: 'EACCES', 48: 'ELNRNG', 84: 'EILSEQ', 20: 'ENOTDIR', 76: 'ENOTUNIQ', 1: 'EPERM', 33: 'EDOM', 54: 'EXFULL', 111: 'ECONNREFUSED', 21: 'EISDIR', 93: 'EPROTONOSUPPORT', 30: 'EROFS', 99: 'EADDRNOTAVAIL', 43: 'EIDRM', 70: 'ECOMM', 69: 'ESRMNT', 121: 'EREMOTEIO', 47: 'EL3RST', 74: 'EBADMSG', 23: 'ENFILE', 82: 'ELIBMAX', 29: 'ESPIPE', 67: 'ENOLINK', 102: 'ENETRESET', 110: 'ETIMEDOUT', 2: 'ENOENT', 17: 'EEXIST', 122: 'EDQUOT', 60: 'ENOSTR', 57: 'EBADSLT', 56: 'EBADRQC', 79: 'ELIBACC', 14: 'EFAULT', 27: 'EFBIG', 35: 'EDEADLOCK', 107: 'ENOTCONN', 89: 'EDESTADDRREQ', 81: 'ELIBSCN', 37: 'ENOLCK', 120: 'EISNAM', 103: 'ECONNABORTED', 101: 'ENETUNREACH', 116: 'ESTALE', 63: 'ENOSR', 12: 'ENOMEM', 88: 'ENOTSOCK', 86: 'ESTRPIPE', 31: 'EMLINK', 34: 'ERANGE', 83: 'ELIBEXEC', 46: 'EL3HLT', 104: 'ECONNRESET', 98: 'EADDRINUSE', 95: 'ENOTSUP', 78: 'EREMCHG', 36: 'ENAMETOOLONG', 25: 'ENOTTY', 85: 'ERESTART', 94: 'ESOCKTNOSUPPORT', 62: 'ETIME', 59: 'EBFONT', 109: 'ETOOMANYREFS', 24: 'EMFILE', 26: 'ETXTBSY', 115: 'EINPROGRESS', 6: 'ENXIO', 65: 'ENOPKG', 123: 'ENOMEDIUM', 124: 'EMEDIUMTYPE', 125: 'ECANCELED', 126: 'ENOKEY', 127: 'EKEYEXPIRED', 128: 'EKEYREVOKED', 129: 'EKEYREJECTED', 130: 'EOWNERDEAD', 131: 'ENOTRECOVERABLE', 132: 'ERFKILL'}"],
 "gc.DEBUG_COLLECTABLE": ["import gc\nprint(gc.DEBUG_COLLECTABLE)", "2"],
 "gc.DEBUG_LEAK": ["import gc\nprint(gc.DEBUG_LEAK)", "38"],
 "gc.DEBUG_SAVEALL": ["import gc\nprint(gc.DEBUG_SAVEALL)", "32"],
 "gc.DEBUG_STATS": ["import gc\nprint(gc.DEBUG_STATS)", "1"],
 "gc.DEBUG_UNCOLLECTABLE": ["import gc\nprint(gc.DEBUG_UNCOLLECTABLE)", "4"],
 "gc.callbacks": ["import gc\nprint(gc.callbacks)", "[]"],
 "gc.garbage": ["import gc\nprint(gc.garbage)", "[]"],
 "locale.ABDAY_1": ["import locale\nprint(locale.ABDAY_1)", "131072"],
 "locale.ABDAY_2": ["import locale\nprint(locale.ABDAY_2)", "131073"],
 "locale.ABDAY_3": ["import locale\nprint(locale.ABDAY_3)", "131074"],
 "locale.ABDAY_4": ["import locale\nprint(locale.ABDAY_4)", "131075"],
 "locale.ABDAY_5": ["import locale\nprint(locale.ABDAY_5)", "131076"],
 "locale.ABDAY_6": ["import locale\nprint(locale.ABDAY_6)", "131077"],
 "locale.ABDAY_7": ["import locale\nprint(locale.ABDAY_7)", "131078"],
 "locale.ABMON_1": ["import locale\nprint(locale.ABMON_1)", "131086"],
 "locale.ABMON_10": ["import locale\nprint(locale.ABMON_10)", "131095"],
 "locale.ABMON_11": ["import locale\nprint(locale.ABMON_11)", "131096"],
 "locale.ABMON_12": ["import locale\nprint(locale.ABMON_12)", "131097"],
 "locale.ABMON_2": ["import locale\nprint(locale.ABMON_2)", "131087"],
 "locale.ABMON_3": ["import locale\nprint(locale.ABMON_3)", "131088"],
 "locale.ABMON_4": ["import locale\nprint(locale.ABMON_4)", "131089"],
 "locale.ABMON_5": ["import locale\nprint(locale.ABMON_5)", "131090"],
 "locale.ABMON_6": ["import locale\nprint(locale.ABMON_6)", "131091"],
 "locale.ABMON_7": ["import locale\nprint(locale.ABMON_7)", "131092"],
 "locale.ABMON_8": ["import locale\nprint(locale.ABMON_8)", "131093"],
 "locale.ABMON_9": ["import locale\nprint(locale.ABMON_9)", "131094"],
 "locale.ALT_DIGITS": ["import locale\nprint(locale.ALT_DIGITS)", "131119"],
 "locale.CHAR_MAX": ["import locale\nprint(locale.CHAR_MAX)", "127"],
 "locale.CODESET": ["import locale\nprint(locale.CODESET)", "14"],
 "locale.CRNCYSTR": ["import locale\nprint(locale.CRNCYSTR)", "262159"],
 "locale.DAY_1": ["import locale\nprint(locale.DAY_1)", "131079"],
 "locale.DAY_2": ["import locale\nprint(locale.DAY_2)", "131080"],
 "locale.DAY_3": ["import locale\nprint(locale.DAY_3)", "131081"],
 "locale.DAY_4": ["import locale\nprint(locale.DAY_4)", "131082"],
 "locale.DAY_5": ["import locale\nprint(locale.DAY_5)", "131083"],
 "locale.DAY_6": ["import locale\nprint(locale.DAY_6)", "131084"],
 "locale.DAY_7": ["import locale\nprint(locale.DAY_7)", "131085"],
 "locale.D_FMT": ["import locale\nprint(locale.D_FMT)", "131113"],
 "locale.D_T_FMT": ["import locale\nprint(locale.D_T_FMT)", "131112"],
 "locale.ERA": ["import locale\nprint(locale.ERA)", "131116"],
 "locale.ERA_D_FMT": ["import locale\nprint(locale.ERA_D_FMT)", "131118"],
 "locale.ERA_D_T_FMT": ["import locale\nprint(locale.ERA_D_T_FMT)", "131120"],
 "locale.ERA_T_FMT": ["import locale\nprint(locale.ERA_T_FMT)", "131121"],
 "locale.LC_ALL": ["import locale\nprint(locale.LC_ALL)", "6"],
 "locale.LC_COLLATE": ["import locale\nprint(locale.LC_COLLATE)", "3"],
 "locale.LC_CTYPE": ["import locale\nprint(locale.LC_CTYPE)", "0"],
 "locale.LC_MESSAGES": ["import locale\nprint(locale.LC_MESSAGES)", "5"],
 "locale.LC_MONETARY": ["import locale\nprint(locale.LC_MONETARY)", "4"],
 "locale.LC_NUMERIC": ["import locale\nprint(locale.LC_NUMERIC)", "1"],
 "locale.LC_TIME": ["import locale\nprint(locale.LC_TIME)", "2"],
 "locale.MON_1": ["import locale\nprint(locale.MON_1)", "131098"],
 "locale.MON_10": ["import locale\nprint(locale.MON_10)", "131107"],
 "locale.MON_11": ["import locale\nprint(locale.MON_11)", "131108"],
 "locale.MON_12": ["import locale\nprint(locale.MON_12)", "131109"],
 "locale.MON_2": ["import locale\nprint(locale.MON_2)", "131099"],
 "locale.MON_3": ["import locale\nprint(locale.MON_3)", "131100"],
 "locale.MON_4": ["import locale\nprint(locale.MON_4)", "131101"],
 "locale.MON_5": ["import locale\nprint(locale.MON_5)", "131102"],
 "locale.MON_6": ["import locale\nprint(locale.MON_6)", "131103"],
 "locale.MON_7": ["import locale\nprint(locale.MON_7)", "131104"],
 "locale.MON_8": ["import locale\nprint(locale.MON_8)", "131105"],
 "locale.MON_9": ["import locale\nprint(locale.MON_9)", "131106"],
 "locale.NOEXPR": ["import locale\nprint(locale.NOEXPR)", "327681"],
 "locale.RADIXCHAR": ["import locale\nprint(locale.RADIXCHAR)", "65536"],
 "locale.THOUSEP": ["import locale\nprint(locale.THOUSEP)", "65537"],
 "locale.T_FMT": ["import locale\nprint(locale.T_FMT)", "131114"],
 "locale.T_FMT_AMPM": ["import locale\nprint(locale.T_FMT_AMPM)", "131115"],
 "locale.YESEXPR": ["import locale\nprint(locale.YESEXPR)", "327680"],
 "locale.atof": ["import locale\nprint(locale.atof('1.5'))", "1.5"], // バッチ53 PYREF-B：使用例を実引数つきへ是正し、期待出力を実 CPython 3.12.3 で裏取り
 "locale.atoi": ["import locale\nprint(locale.atoi('42'))", "42"],
 "locale.bind_textdomain_codeset": ["import locale\nprint(locale.bind_textdomain_codeset('messages', 'UTF-8'))", "UTF-8"],
 "locale.bindtextdomain": ["import locale\nprint(locale.bindtextdomain('messages', '/usr/share/locale'))", "/usr/share/locale"],
 "locale.currency": ["import locale\ntry:\n    print(locale.currency(1234.5))\nexcept ValueError:\n    print('ValueError')", "ValueError"],
 "locale.dcgettext": ["import locale\nprint(locale.dcgettext('messages', 'hello', locale.LC_MESSAGES))", "hello"],
 "locale.delocalize": ["import locale\nprint(locale.delocalize('1,234.5'))", "1,234.5"],
 "locale.dgettext": ["import locale\nprint(locale.dgettext('messages', 'hello'))", "hello"],
 "locale.format_string": ["import locale\nprint(locale.format_string('%d', 42))", "42"],
 "locale.getencoding": ["import locale\nlocale.getencoding()", null],
 "locale.getlocale": ["import locale\nlocale.getlocale()", null],
 "locale.getpreferredencoding": ["import locale\nlocale.getpreferredencoding()", null],
 "locale.gettext": ["import locale\nprint(locale.gettext('hello'))", "hello"],
 "locale.localeconv": ["import locale\nlocale.localeconv()", null],
 "locale.localize": ["import locale\nprint(locale.localize('1234.5'))", "1234.5"],
 "locale.nl_langinfo": ["import locale\nprint(locale.nl_langinfo(locale.CODESET))", "UTF-8"],
 "locale.setlocale": ["import locale\nprint(locale.setlocale(locale.LC_ALL, 'C'))", "C"],
 "locale.str": ["import locale\nprint(locale.str(1.5))", "1.5"],
 "locale.strcoll": ["import locale\nprint(locale.strcoll('a', 'b'))", "-1"],
 "locale.strxfrm": ["import locale\nprint(locale.strxfrm('abc'))", "abc"],
 "locale.textdomain": ["import locale\nprint(locale.textdomain('messages'))", "messages"],
 "platform.android_ver": ["import platform\nplatform.android_ver()", {"error": "AttributeError"}],
 "platform.architecture": ["import platform\nplatform.architecture()", null],
 "platform.invalidate_caches": ["import platform\nplatform.invalidate_caches()", {"error": "AttributeError"}],
 "platform.ios_ver": ["import platform\nplatform.ios_ver()", {"error": "AttributeError"}],
 "platform.libc_ver": ["import platform\nplatform.libc_ver()", null],
 "platform.mac_ver": ["import platform\nplatform.mac_ver()", null],
 "platform.machine": ["import platform\nplatform.machine()", null],
 "platform.python_branch": ["import platform\nplatform.python_branch()", null],
 "platform.python_build": ["import platform\nplatform.python_build()", null],
 "platform.python_compiler": ["import platform\nplatform.python_compiler()", null],
 "platform.python_implementation": ["import platform\nplatform.python_implementation()", null],
 "platform.python_revision": ["import platform\nplatform.python_revision()", null],
 "platform.python_version": ["import platform\nplatform.python_version()", null],
 "platform.python_version_tuple": ["import platform\nplatform.python_version_tuple()", null],
 "platform.system": ["import platform\nplatform.system()", null],
 "platform.system_alias": ["import platform\nprint(platform.system_alias('Linux', 'localhost', '6.0'))", "('Linux', 'localhost', '6.0')"],
 "platform.win32_edition": ["import platform\nplatform.win32_edition()", null],
 "platform.win32_is_iot": ["import platform\nplatform.win32_is_iot()", null],
 "platform.win32_ver": ["import platform\nplatform.win32_ver()", null],
 "site.PREFIXES": ["import site\nprint(site.PREFIXES)", "['/usr', '/usr']"],
 "site.getsitepackages": ["import site\nsite.getsitepackages()", null],
 "stat.FILE_ATTRIBUTE_ARCHIVE": ["import stat\nprint(stat.FILE_ATTRIBUTE_ARCHIVE)", "32"],
 "stat.FILE_ATTRIBUTE_COMPRESSED": ["import stat\nprint(stat.FILE_ATTRIBUTE_COMPRESSED)", "2048"],
 "stat.FILE_ATTRIBUTE_DEVICE": ["import stat\nprint(stat.FILE_ATTRIBUTE_DEVICE)", "64"],
 "stat.FILE_ATTRIBUTE_DIRECTORY": ["import stat\nprint(stat.FILE_ATTRIBUTE_DIRECTORY)", "16"],
 "stat.FILE_ATTRIBUTE_ENCRYPTED": ["import stat\nprint(stat.FILE_ATTRIBUTE_ENCRYPTED)", "16384"],
 "stat.FILE_ATTRIBUTE_HIDDEN": ["import stat\nprint(stat.FILE_ATTRIBUTE_HIDDEN)", "2"],
 "stat.FILE_ATTRIBUTE_INTEGRITY_STREAM": ["import stat\nprint(stat.FILE_ATTRIBUTE_INTEGRITY_STREAM)", "32768"],
 "stat.FILE_ATTRIBUTE_NORMAL": ["import stat\nprint(stat.FILE_ATTRIBUTE_NORMAL)", "128"],
 "stat.FILE_ATTRIBUTE_NOT_CONTENT_INDEXED": ["import stat\nprint(stat.FILE_ATTRIBUTE_NOT_CONTENT_INDEXED)", "8192"],
 "stat.FILE_ATTRIBUTE_NO_SCRUB_DATA": ["import stat\nprint(stat.FILE_ATTRIBUTE_NO_SCRUB_DATA)", "131072"],
 "stat.FILE_ATTRIBUTE_OFFLINE": ["import stat\nprint(stat.FILE_ATTRIBUTE_OFFLINE)", "4096"],
 "stat.FILE_ATTRIBUTE_READONLY": ["import stat\nprint(stat.FILE_ATTRIBUTE_READONLY)", "1"],
 "stat.FILE_ATTRIBUTE_REPARSE_POINT": ["import stat\nprint(stat.FILE_ATTRIBUTE_REPARSE_POINT)", "1024"],
 "stat.FILE_ATTRIBUTE_SPARSE_FILE": ["import stat\nprint(stat.FILE_ATTRIBUTE_SPARSE_FILE)", "512"],
 "stat.FILE_ATTRIBUTE_SYSTEM": ["import stat\nprint(stat.FILE_ATTRIBUTE_SYSTEM)", "4"],
 "stat.FILE_ATTRIBUTE_TEMPORARY": ["import stat\nprint(stat.FILE_ATTRIBUTE_TEMPORARY)", "256"],
 "stat.FILE_ATTRIBUTE_VIRTUAL": ["import stat\nprint(stat.FILE_ATTRIBUTE_VIRTUAL)", "65536"],
 "stat.IO_REPARSE_TAG_APPEXECLINK": ["import stat\nprint(stat.IO_REPARSE_TAG_APPEXECLINK)", {"error": "AttributeError"}],
 "stat.IO_REPARSE_TAG_MOUNT_POINT": ["import stat\nprint(stat.IO_REPARSE_TAG_MOUNT_POINT)", {"error": "AttributeError"}],
 "stat.IO_REPARSE_TAG_SYMLINK": ["import stat\nprint(stat.IO_REPARSE_TAG_SYMLINK)", {"error": "AttributeError"}],
 "stat.SF_APPEND": ["import stat\nprint(stat.SF_APPEND)", "262144"],
 "stat.SF_ARCHIVED": ["import stat\nprint(stat.SF_ARCHIVED)", "65536"],
 "stat.SF_DATALESS": ["import stat\nprint(stat.SF_DATALESS)", {"error": "AttributeError"}],
 "stat.SF_FIRMLINK": ["import stat\nprint(stat.SF_FIRMLINK)", {"error": "AttributeError"}],
 "stat.SF_IMMUTABLE": ["import stat\nprint(stat.SF_IMMUTABLE)", "131072"],
 "stat.SF_NOUNLINK": ["import stat\nprint(stat.SF_NOUNLINK)", "1048576"],
 "stat.SF_RESTRICTED": ["import stat\nprint(stat.SF_RESTRICTED)", {"error": "AttributeError"}],
 "stat.SF_SETTABLE": ["import stat\nprint(stat.SF_SETTABLE)", {"error": "AttributeError"}],
 "stat.SF_SNAPSHOT": ["import stat\nprint(stat.SF_SNAPSHOT)", "2097152"],
 "stat.SF_SUPPORTED": ["import stat\nprint(stat.SF_SUPPORTED)", {"error": "AttributeError"}],
 "stat.SF_SYNTHETIC": ["import stat\nprint(stat.SF_SYNTHETIC)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_APPEND": ["import stat\nprint(stat.STATX_ATTR_APPEND)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_AUTOMOUNT": ["import stat\nprint(stat.STATX_ATTR_AUTOMOUNT)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_COMPRESSED": ["import stat\nprint(stat.STATX_ATTR_COMPRESSED)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_DAX": ["import stat\nprint(stat.STATX_ATTR_DAX)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_ENCRYPTED": ["import stat\nprint(stat.STATX_ATTR_ENCRYPTED)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_IMMUTABLE": ["import stat\nprint(stat.STATX_ATTR_IMMUTABLE)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_MOUNT_ROOT": ["import stat\nprint(stat.STATX_ATTR_MOUNT_ROOT)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_NODUMP": ["import stat\nprint(stat.STATX_ATTR_NODUMP)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_VERITY": ["import stat\nprint(stat.STATX_ATTR_VERITY)", {"error": "AttributeError"}],
 "stat.STATX_ATTR_WRITE_ATOMIC": ["import stat\nprint(stat.STATX_ATTR_WRITE_ATOMIC)", {"error": "AttributeError"}],
 "stat.S_IFDOOR": ["import stat\nprint(stat.S_IFDOOR)", "0"],
 "stat.S_IFPORT": ["import stat\nprint(stat.S_IFPORT)", "0"],
 "stat.S_IFWHT": ["import stat\nprint(stat.S_IFWHT)", "0"],
 "stat.S_ISDOOR": ["import stat\nprint(stat.S_ISDOOR(0))", "False"], // バッチ53 PYREF-B：使用例を実引数つきへ是正（実 CPython 3.12.3 で S_ISDOOR(0) = False を実測）
 "stat.S_ISPORT": ["import stat\nprint(stat.S_ISPORT(0))", "False"],
 "stat.S_ISWHT": ["import stat\nprint(stat.S_ISWHT(0))", "False"],
 "stat.UF_APPEND": ["import stat\nprint(stat.UF_APPEND)", "4"],
 "stat.UF_COMPRESSED": ["import stat\nprint(stat.UF_COMPRESSED)", "32"],
 "stat.UF_DATAVAULT": ["import stat\nprint(stat.UF_DATAVAULT)", {"error": "AttributeError"}],
 "stat.UF_HIDDEN": ["import stat\nprint(stat.UF_HIDDEN)", "32768"],
 "stat.UF_IMMUTABLE": ["import stat\nprint(stat.UF_IMMUTABLE)", "2"],
 "stat.UF_NODUMP": ["import stat\nprint(stat.UF_NODUMP)", "1"],
 "stat.UF_NOUNLINK": ["import stat\nprint(stat.UF_NOUNLINK)", "16"],
 "stat.UF_OPAQUE": ["import stat\nprint(stat.UF_OPAQUE)", "8"],
 "stat.UF_SETTABLE": ["import stat\nprint(stat.UF_SETTABLE)", {"error": "AttributeError"}],
 "stat.UF_TRACKED": ["import stat\nprint(stat.UF_TRACKED)", {"error": "AttributeError"}],
 "sys._clear_internal_caches": ["import sys\nsys._clear_internal_caches()", {"error": "AttributeError"}],
 "sys._clear_type_cache": ["import sys\nsys._clear_type_cache()", null],
 "sys._emscripten_info": ["import sys\nprint(sys._emscripten_info)", {"error": "AttributeError"}],
 "sys._emscripten_info.emscripten_version": ["import sys\nprint(sys._emscripten_info.emscripten_version)", {"error": "AttributeError"}],
 "sys._emscripten_info.pthreads": ["import sys\nprint(sys._emscripten_info.pthreads)", {"error": "AttributeError"}],
 "sys._emscripten_info.runtime": ["import sys\nprint(sys._emscripten_info.runtime)", {"error": "AttributeError"}],
 "sys._emscripten_info.shared_memory": ["import sys\nprint(sys._emscripten_info.shared_memory)", {"error": "AttributeError"}],
 "sys._is_gil_enabled": ["import sys\nsys._is_gil_enabled()", {"error": "AttributeError"}],
 "sys._path0": ["import sys\nprint(sys._path0)", {"error": "AttributeError"}],
 "sys.abi_info": ["import sys\nprint(sys.abi_info)", {"error": "AttributeError"}],
 "sys.abi_info.byteorder": ["import sys\nprint(sys.abi_info.byteorder)", {"error": "AttributeError"}],
 "sys.abi_info.debug": ["import sys\nprint(sys.abi_info.debug)", {"error": "AttributeError"}],
 "sys.abi_info.free_threaded": ["import sys\nprint(sys.abi_info.free_threaded)", {"error": "AttributeError"}],
 "sys.abi_info.pointer_bits": ["import sys\nprint(sys.abi_info.pointer_bits)", {"error": "AttributeError"}],
 "sys.abiflags": ["import sys\nprint(sys.abiflags)", ""],
 "sys.api_version": ["import sys\nprint(sys.api_version)", "1013"],
 "sys.base_exec_prefix": ["import sys\nprint(sys.base_exec_prefix)", "/usr"],
 "sys.base_prefix": ["import sys\nprint(sys.base_prefix)", "/usr"],
 "sys.byteorder": ["import sys\nprint(sys.byteorder)", "little"],
 "sys.copyright": ["import sys\nprint(sys.copyright)", ["Copyright (c) 2001-2023 Python Software Foundation.", "All Rights Reserved.", "", "Copyright (c) 2000 BeOpen.com.", "All Rights Reserved.", "", "Copyright (c) 1995-2001 Corporation for National Research Initiatives.", "All Rights Reserved.", "", "Copyright (c) 1991-1995 Stichting Mathematisch Centrum, Amsterdam.", "All Rights Reserved."]],
 "sys.dllhandle": ["import sys\nprint(sys.dllhandle)", {"error": "AttributeError"}],
 "sys.exec_prefix": ["import sys\nprint(sys.exec_prefix)", "/usr"],
 "sys.float_repr_style": ["import sys\nprint(sys.float_repr_style)", "short"],
 "sys.get_lazy_imports": ["import sys\nsys.get_lazy_imports()", {"error": "AttributeError"}],
 "sys.get_lazy_imports_filter": ["import sys\nsys.get_lazy_imports_filter()", {"error": "AttributeError"}],
 "sys.getdefaultencoding": ["import sys\nsys.getdefaultencoding()", null],
 "sys.getfilesystemencodeerrors": ["import sys\nsys.getfilesystemencodeerrors()", null],
 "sys.getfilesystemencoding": ["import sys\nsys.getfilesystemencoding()", null],
 "sys.getprofile": ["import sys\nsys.getprofile()", null],
 "sys.gettrace": ["import sys\nsys.gettrace()", null],
 "sys.hash_info.algorithm": ["import sys\nprint(sys.hash_info.algorithm)", "siphash13"],
 "sys.hash_info.cutoff": ["import sys\nprint(sys.hash_info.cutoff)", "0"],
 "sys.hash_info.hash_bits": ["import sys\nprint(sys.hash_info.hash_bits)", "64"],
 "sys.hash_info.imag": ["import sys\nprint(sys.hash_info.imag)", "1000003"],
 "sys.hash_info.inf": ["import sys\nprint(sys.hash_info.inf)", "314159"],
 "sys.hash_info.nan": ["import sys\nprint(sys.hash_info.nan)", "0"],
 "sys.hash_info.seed_bits": ["import sys\nprint(sys.hash_info.seed_bits)", "128"],
 "sys.hash_info.width": ["import sys\nprint(sys.hash_info.width)", "64"],
 "sys.hexversion": ["import sys\nprint(sys.hexversion)", "51119088"],
 "sys.implementation": ["import sys\nprint(sys.implementation)", "namespace(name='cpython', cache_tag='cpython-312', version=sys.version_info(major=3, minor=12, micro=3, releaselevel='final', serial=0), hexversion=51119088, _multiarch='x86_64-linux-gnu')"],
 "sys.int_info": ["import sys\nprint(sys.int_info)", "sys.int_info(bits_per_digit=30, sizeof_digit=4, default_max_str_digits=4300, str_digits_check_threshold=640)"],
 "sys.int_info.bits_per_digit": ["import sys\nprint(sys.int_info.bits_per_digit)", "30"],
 "sys.int_info.default_max_str_digits": ["import sys\nprint(sys.int_info.default_max_str_digits)", "4300"],
 "sys.int_info.sizeof_digit": ["import sys\nprint(sys.int_info.sizeof_digit)", "4"],
 "sys.int_info.str_digits_check_threshold": ["import sys\nprint(sys.int_info.str_digits_check_threshold)", "640"],
 "sys.intern": ["import sys\nprint(sys.intern('hello'))", "hello"], // バッチ53 PYREF-B：使用例を実引数つきへ是正（従来の sys.intern() は引数不足の TypeError を例示していた）
 "sys.is_finalizing": ["import sys\nsys.is_finalizing()", null],
 "sys.last_exc": ["import sys\nprint(sys.last_exc)", {"error": "AttributeError"}],
 "sys.last_traceback": ["import sys\nprint(sys.last_traceback)", {"error": "AttributeError"}],
 "sys.last_type": ["import sys\nprint(sys.last_type)", {"error": "AttributeError"}],
 "sys.last_value": ["import sys\nprint(sys.last_value)", {"error": "AttributeError"}],
 "sys.lazy_modules": ["import sys\nprint(sys.lazy_modules)", {"error": "AttributeError"}],
 "sys.platform": ["import sys\nprint(sys.platform)", "linux"],
 "sys.platlibdir": ["import sys\nprint(sys.platlibdir)", "lib"],
 "sys.prefix": ["import sys\nprint(sys.prefix)", "/usr"],
 "sys.ps1": ["import sys\nprint(sys.ps1)", {"error": "AttributeError"}],
 "sys.ps2": ["import sys\nprint(sys.ps2)", {"error": "AttributeError"}],
 "sys.set_lazy_imports": ["import sys\nsys.set_lazy_imports()", {"error": "AttributeError"}],
 "sys.set_lazy_imports_filter": ["import sys\nsys.set_lazy_imports_filter()", {"error": "AttributeError"}],
 "sys.stdlib_module_names": ["import sys\nprint(len(sys.stdlib_module_names))\nprint('os' in sys.stdlib_module_names)\nprint('numpy' in sys.stdlib_module_names)", ["300", "True", "False"]],
 "sys.thread_info": ["import sys\nprint(sys.thread_info)", "sys.thread_info(name='pthread', lock='semaphore', version='NPTL 2.39')"],
 "sys.thread_info.lock": ["import sys\nprint(sys.thread_info.lock)", "semaphore"],
 "sys.thread_info.name": ["import sys\nprint(sys.thread_info.name)", "pthread"],
 "sys.thread_info.version": ["import sys\nprint(sys.thread_info.version)", "NPTL 2.39"],
 "sys.tracebacklimit": ["import sys\nprint(sys.tracebacklimit)", {"error": "AttributeError"}],
 "sys.version": ["import sys\nprint(sys.version)", "3.12.3 (main, Aug 31 2026, 10:18:26) [GCC 13.3.0]"],
 "sys.version_info": ["import sys\nprint(sys.version_info)", "sys.version_info(major=3, minor=12, micro=3, releaselevel='final', serial=0)"],
 "sys.winver": ["import sys\nprint(sys.winver)", {"error": "AttributeError"}],
 "sysconfig._get_preferred_schemes": ["import sysconfig\nsysconfig._get_preferred_schemes()", null],
 "sysconfig.get_config_h_filename": ["import sysconfig\nsysconfig.get_config_h_filename()", null],
 "sysconfig.get_config_var": ["import sysconfig\nprint(sysconfig.get_config_var('prefix'))", "/usr"],
 "sysconfig.get_config_vars": ["import sysconfig\nsysconfig.get_config_vars()", null],
 "sysconfig.get_default_scheme": ["import sysconfig\nsysconfig.get_default_scheme()", null],
 "sysconfig.get_makefile_filename": ["import sysconfig\nsysconfig.get_makefile_filename()", null],
 "sysconfig.get_path": ["import sysconfig\nprint(sysconfig.get_path('stdlib'))", "/usr/lib/python3.12"],
 "sysconfig.get_paths": ["import sysconfig\nsysconfig.get_paths()", null],
 "sysconfig.get_platform": ["import sysconfig\nsysconfig.get_platform()", null],
 "sysconfig.get_preferred_scheme": ["import sysconfig\nprint(sysconfig.get_preferred_scheme('prefix'))", "posix_local"],
 "sysconfig.get_python_version": ["import sysconfig\nsysconfig.get_python_version()", null],
 "sysconfig.get_scheme_names": ["import sysconfig\nsysconfig.get_scheme_names()", null],
 "sysconfig.is_python_build": ["import sysconfig\nsysconfig.is_python_build()", null],
};
test('B7 G9: supported 468件の例題が期待出力と一致（F-04）', async () => {
  const supportedNames = ALL_REFS.flat().filter((i) => i.status === 'supported').map((i) => i.name);
  assert.equal(supportedNames.length, 468);
  for (const name of supportedNames) {
    const entry = SUPPORTED_EXAMPLES[name];
    assert.ok(entry, name + ' の期待値表がない');
    const [code, expected] = entry;
    const item = ALL_REFS.flat().find((i) => i.name === name);
    assert.equal(item.example, code, name + ' の example が期待値表と一致すること');
    const r = await run(code);
    if (expected && expected.error) {
      // 例題自体が例外になることが実 CPython でも正しい項目（不在定数等。E1 で実測照合済み）
      assert.equal(errs(r).length, 1, name);
      assert.ok(errs(r)[0].startsWith(expected.error), name + ': ' + errs(r)[0]);
      continue;
    }
    assert.deepEqual(errs(r), [], name);
    assert.deepEqual(outs(r), expected === null ? [] : (Array.isArray(expected) ? expected : [expected]), name);
  }
});

const CASES = [
  // stat: ビット演算と filemode（CPython 3.12.3 実走値。引数は 8 進モードと同値の 10 進表記）
  ['import stat\nprint(stat.filemode(16877))', 'drwxr-xr-x'],
  ['import stat\nprint(stat.filemode(41471))', 'lrwxrwxrwx'],
  ['import stat\nprint(stat.filemode(0))', '?---------'],
  ['import stat\nprint(stat.filemode(511))', '?rwxrwxrwx'],
  ['import stat\nprint(stat.filemode(35309))', '-rwsr-xr-x'],
  ['import stat\nprint(stat.filemode(34285))', '-rwxr-sr-x'],
  ['import stat\nprint(stat.filemode(33773))', '-rwxr-xr-t'],
  ['import stat\nprint(stat.S_IMODE(35309))', '2541'],
  ['import stat\nprint(stat.S_ISREG(16877))', 'False'],
  ['import stat\nprint(stat.S_ISSOCK(49663))', 'True'],
  ['import stat\nprint(stat.S_ISFIFO(4589))', 'True'],
  ['import stat\nprint(stat.S_IRWXU + stat.S_IRWXG + stat.S_IRWXO)', '511'],
  // sys.float_info の構造（長さ・添字・反復・等価）
  ['import sys\nprint(len(sys.float_info))', '11'],
  ['import sys\nprint(sys.float_info[1])', '1024'],
  ['import sys\nprint(sys.float_info[-1])', '1'],
  ['import sys\nprint([x for x in sys.float_info][6])', '15'],
  ['import sys\nprint(sys.float_info == sys.float_info)', 'True'],
  ['import sys\nprint(sys.float_info.mant_dig)', '53'],
  // sys の実値化した項目
  ['import sys\nprint(sys.maxunicode)', '1114111'],
  ['from sys import float_info, maxunicode\nprint(float_info.dig + maxunicode)', '1114126'],
  // warnings.formatwarning（line あり・Warning インスタンス風メッセージ）
  ["import warnings\nprint(warnings.formatwarning('m', UserWarning, 'f.py', 1, 'x=1') == 'f.py:1: UserWarning: m\\n  x=1\\n')", 'True'],
  ["import warnings\nprint(warnings.formatwarning('m', DeprecationWarning, 'a.py', 9) == 'a.py:9: DeprecationWarning: m\\n')", 'True'],
  // locale.Error の対応付け（親クラスでも捕捉できる）
  ["from locale import Error\ntry:\n    raise Error('bad')\nexcept Error as e:\n    print('own', e)", 'own bad'],
  // sys.exit は SystemExit として捕捉でき、引数が str になる
  ["import sys\ntry:\n    sys.exit('bye')\nexcept SystemExit as e:\n    print('code', e)", 'code bye'],
];
for (const [code, expected] of CASES) {
  test('B7 G9 case: ' + code.split('\n').pop().slice(0, 60), async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), []);
    assert.deepEqual(outs(r), [expected]);
  });
}

const ERROR_CASES = [
  ['import stat\nprint(stat.S_IFMT(33188.0))', /TypeError/],
  ['import stat\nprint(stat.filemode("x"))', /TypeError/],
  ['import stat\nprint(stat.S_ISDIR())', /TypeError/],
  ['import sys\nsys.exit(3)', /SystemExit：3/],
  ['import gc\ngc.collect()', /未対応/],
  ['import gc\ngc.enable()', /未対応/],
  ['import faulthandler\nfaulthandler.enable()', /未対応/],
  ['import faulthandler\nprint(faulthandler.is_enabled())', /未対応/],
  ['import sys\nprint(sys.getsizeof([]))', /未対応/],
  ['import sys\nsys.settrace(None)', /未対応/],
  ['import site\nsite.addsitedir("x")', /未対応/],
  ['import sysconfig\nsysconfig.parse_config_h(None)', /未対応/],
  ['import warnings\nwarnings.catch_warnings()', /未対応/],
];
for (const [code, pattern] of ERROR_CASES) {
  test('B7 G9 error: ' + code.split('\n').pop().slice(0, 60), async () => {
    const r = await run(code);
    assert.ok(errs(r).length > 0, '正直に停止すること');
    assert.match(errs(r)[0], pattern);
  });
}

const UNK_CASES = [
  // 環境依存値は実値化されず「実行時に決まる値」として返る（捏造しないことの検証）
  'import sys\nprint(sys.argv)',
  'import gc\nprint(gc.get_count())',
  'import site\nprint(site.USER_SITE)',
];

// バッチ105 A2（G01-N2 是正）：sys.maxsize は正確整数の値表現
// （PyAPI.EXACT）導入により実値化されたため、未検証ケースから外し
// 実 CPython 3.12.3 と一致する実値をここで固定する。
test('B7 G9 verified: sys.maxsize は実値化（バッチ105）', async () => {
  const r = await run('import sys\nprint(sys.maxsize)');
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['9223372036854775807']);
});
for (const code of UNK_CASES) {
  test('B7 G9 unverified-is-unknown: ' + code.split('\n').pop().slice(0, 60), async () => {
    const r = await run(code);
    assert.deepEqual(errs(r), []);
    assert.equal(outs(r).length, 1);
    assert.ok(outs(r)[0].startsWith('実行時に決まる'), outs(r)[0]);
  });
}

test('B7 G9: 未登録名は AttributeError で名指し停止（実在しない名前を黙って通さない）', async () => {
  const r = await run('import stat\nprint(stat.NOSUCHNAME)');
  assert.match(errs(r)[0], /AttributeError/);
  const r2 = await run('from errno import NOSUCHNAME\nprint(1)');
  assert.match(errs(r2)[0], /ImportError/);
});

test('B7 G9: warnings.warn は未検証として注記され、後続は続く', async () => {
  const r = await run("import warnings\nwarnings.warn('x')\nprint('done')");
  assert.deepEqual(errs(r), []);
  assert.deepEqual(outs(r), ['done']);
});
