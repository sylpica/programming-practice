/* 拡張フェーズ E1（2026-11-19 フェイリス裁定）：モデルプラットフォーム規約。
 * errno の値は Linux／CPython 3.12.3 の実測値に固定する。モデルプラットフォームに
 * 存在しない定数は登録せず、アクセスは実 CPython と同じく AttributeError になる。
 * errorcode は実測の内容・順序のまま固定する。旧方針（実値化しない）は本裁定で置換。 */
import { PyAPI } from './engine.js';
import { registerStdlibModule } from './stdlib-registry.js';
const { NUM, BOOL, NONE, LIST, TUPLE, DICT, SET, UNK } = PyAPI;
const I = (v) => NUM(v, false);
const F = (v) => NUM(v, true);
function unsupportedFn(fname, reason) { return (ctx) => { ctx.err('未対応', fname + ' は本アプリの高度モードでは未対応です（' + reason + '）', ''); return UNK(fname); }; }
function unverifiedFn(fname, reason) { return (ctx) => { ctx.diag(fname + '：' + reason + 'のため未検証です。結果を確定しません'); return ctx.unk(fname + ' の結果（未検証）'); }; }
const ERRORCODE = (() => { const d = DICT();
  PyAPI.dictSet(d, I(19), "ENODEV");
  PyAPI.dictSet(d, I(50), "ENOCSI");
  PyAPI.dictSet(d, I(113), "EHOSTUNREACH");
  PyAPI.dictSet(d, I(42), "ENOMSG");
  PyAPI.dictSet(d, I(117), "EUCLEAN");
  PyAPI.dictSet(d, I(45), "EL2NSYNC");
  PyAPI.dictSet(d, I(51), "EL2HLT");
  PyAPI.dictSet(d, I(61), "ENODATA");
  PyAPI.dictSet(d, I(15), "ENOTBLK");
  PyAPI.dictSet(d, I(38), "ENOSYS");
  PyAPI.dictSet(d, I(32), "EPIPE");
  PyAPI.dictSet(d, I(22), "EINVAL");
  PyAPI.dictSet(d, I(75), "EOVERFLOW");
  PyAPI.dictSet(d, I(68), "EADV");
  PyAPI.dictSet(d, I(4), "EINTR");
  PyAPI.dictSet(d, I(87), "EUSERS");
  PyAPI.dictSet(d, I(39), "ENOTEMPTY");
  PyAPI.dictSet(d, I(105), "ENOBUFS");
  PyAPI.dictSet(d, I(71), "EPROTO");
  PyAPI.dictSet(d, I(66), "EREMOTE");
  PyAPI.dictSet(d, I(119), "ENAVAIL");
  PyAPI.dictSet(d, I(10), "ECHILD");
  PyAPI.dictSet(d, I(40), "ELOOP");
  PyAPI.dictSet(d, I(18), "EXDEV");
  PyAPI.dictSet(d, I(7), "E2BIG");
  PyAPI.dictSet(d, I(3), "ESRCH");
  PyAPI.dictSet(d, I(90), "EMSGSIZE");
  PyAPI.dictSet(d, I(97), "EAFNOSUPPORT");
  PyAPI.dictSet(d, I(53), "EBADR");
  PyAPI.dictSet(d, I(112), "EHOSTDOWN");
  PyAPI.dictSet(d, I(96), "EPFNOSUPPORT");
  PyAPI.dictSet(d, I(92), "ENOPROTOOPT");
  PyAPI.dictSet(d, I(16), "EBUSY");
  PyAPI.dictSet(d, I(11), "EAGAIN");
  PyAPI.dictSet(d, I(77), "EBADFD");
  PyAPI.dictSet(d, I(73), "EDOTDOT");
  PyAPI.dictSet(d, I(106), "EISCONN");
  PyAPI.dictSet(d, I(55), "ENOANO");
  PyAPI.dictSet(d, I(108), "ESHUTDOWN");
  PyAPI.dictSet(d, I(44), "ECHRNG");
  PyAPI.dictSet(d, I(80), "ELIBBAD");
  PyAPI.dictSet(d, I(64), "ENONET");
  PyAPI.dictSet(d, I(52), "EBADE");
  PyAPI.dictSet(d, I(9), "EBADF");
  PyAPI.dictSet(d, I(72), "EMULTIHOP");
  PyAPI.dictSet(d, I(5), "EIO");
  PyAPI.dictSet(d, I(49), "EUNATCH");
  PyAPI.dictSet(d, I(91), "EPROTOTYPE");
  PyAPI.dictSet(d, I(28), "ENOSPC");
  PyAPI.dictSet(d, I(8), "ENOEXEC");
  PyAPI.dictSet(d, I(114), "EALREADY");
  PyAPI.dictSet(d, I(100), "ENETDOWN");
  PyAPI.dictSet(d, I(118), "ENOTNAM");
  PyAPI.dictSet(d, I(13), "EACCES");
  PyAPI.dictSet(d, I(48), "ELNRNG");
  PyAPI.dictSet(d, I(84), "EILSEQ");
  PyAPI.dictSet(d, I(20), "ENOTDIR");
  PyAPI.dictSet(d, I(76), "ENOTUNIQ");
  PyAPI.dictSet(d, I(1), "EPERM");
  PyAPI.dictSet(d, I(33), "EDOM");
  PyAPI.dictSet(d, I(54), "EXFULL");
  PyAPI.dictSet(d, I(111), "ECONNREFUSED");
  PyAPI.dictSet(d, I(21), "EISDIR");
  PyAPI.dictSet(d, I(93), "EPROTONOSUPPORT");
  PyAPI.dictSet(d, I(30), "EROFS");
  PyAPI.dictSet(d, I(99), "EADDRNOTAVAIL");
  PyAPI.dictSet(d, I(43), "EIDRM");
  PyAPI.dictSet(d, I(70), "ECOMM");
  PyAPI.dictSet(d, I(69), "ESRMNT");
  PyAPI.dictSet(d, I(121), "EREMOTEIO");
  PyAPI.dictSet(d, I(47), "EL3RST");
  PyAPI.dictSet(d, I(74), "EBADMSG");
  PyAPI.dictSet(d, I(23), "ENFILE");
  PyAPI.dictSet(d, I(82), "ELIBMAX");
  PyAPI.dictSet(d, I(29), "ESPIPE");
  PyAPI.dictSet(d, I(67), "ENOLINK");
  PyAPI.dictSet(d, I(102), "ENETRESET");
  PyAPI.dictSet(d, I(110), "ETIMEDOUT");
  PyAPI.dictSet(d, I(2), "ENOENT");
  PyAPI.dictSet(d, I(17), "EEXIST");
  PyAPI.dictSet(d, I(122), "EDQUOT");
  PyAPI.dictSet(d, I(60), "ENOSTR");
  PyAPI.dictSet(d, I(57), "EBADSLT");
  PyAPI.dictSet(d, I(56), "EBADRQC");
  PyAPI.dictSet(d, I(79), "ELIBACC");
  PyAPI.dictSet(d, I(14), "EFAULT");
  PyAPI.dictSet(d, I(27), "EFBIG");
  PyAPI.dictSet(d, I(35), "EDEADLOCK");
  PyAPI.dictSet(d, I(107), "ENOTCONN");
  PyAPI.dictSet(d, I(89), "EDESTADDRREQ");
  PyAPI.dictSet(d, I(81), "ELIBSCN");
  PyAPI.dictSet(d, I(37), "ENOLCK");
  PyAPI.dictSet(d, I(120), "EISNAM");
  PyAPI.dictSet(d, I(103), "ECONNABORTED");
  PyAPI.dictSet(d, I(101), "ENETUNREACH");
  PyAPI.dictSet(d, I(116), "ESTALE");
  PyAPI.dictSet(d, I(63), "ENOSR");
  PyAPI.dictSet(d, I(12), "ENOMEM");
  PyAPI.dictSet(d, I(88), "ENOTSOCK");
  PyAPI.dictSet(d, I(86), "ESTRPIPE");
  PyAPI.dictSet(d, I(31), "EMLINK");
  PyAPI.dictSet(d, I(34), "ERANGE");
  PyAPI.dictSet(d, I(83), "ELIBEXEC");
  PyAPI.dictSet(d, I(46), "EL3HLT");
  PyAPI.dictSet(d, I(104), "ECONNRESET");
  PyAPI.dictSet(d, I(98), "EADDRINUSE");
  PyAPI.dictSet(d, I(95), "ENOTSUP");
  PyAPI.dictSet(d, I(78), "EREMCHG");
  PyAPI.dictSet(d, I(36), "ENAMETOOLONG");
  PyAPI.dictSet(d, I(25), "ENOTTY");
  PyAPI.dictSet(d, I(85), "ERESTART");
  PyAPI.dictSet(d, I(94), "ESOCKTNOSUPPORT");
  PyAPI.dictSet(d, I(62), "ETIME");
  PyAPI.dictSet(d, I(59), "EBFONT");
  PyAPI.dictSet(d, I(109), "ETOOMANYREFS");
  PyAPI.dictSet(d, I(24), "EMFILE");
  PyAPI.dictSet(d, I(26), "ETXTBSY");
  PyAPI.dictSet(d, I(115), "EINPROGRESS");
  PyAPI.dictSet(d, I(6), "ENXIO");
  PyAPI.dictSet(d, I(65), "ENOPKG");
  PyAPI.dictSet(d, I(123), "ENOMEDIUM");
  PyAPI.dictSet(d, I(124), "EMEDIUMTYPE");
  PyAPI.dictSet(d, I(125), "ECANCELED");
  PyAPI.dictSet(d, I(126), "ENOKEY");
  PyAPI.dictSet(d, I(127), "EKEYEXPIRED");
  PyAPI.dictSet(d, I(128), "EKEYREVOKED");
  PyAPI.dictSet(d, I(129), "EKEYREJECTED");
  PyAPI.dictSet(d, I(130), "EOWNERDEAD");
  PyAPI.dictSet(d, I(131), "ENOTRECOVERABLE");
  PyAPI.dictSet(d, I(132), "ERFKILL");
  return d; })();
registerStdlibModule('errno', {
  data: {
    "EPERM": I(1),
    "ENOENT": I(2),
    "ESRCH": I(3),
    "EINTR": I(4),
    "EIO": I(5),
    "ENXIO": I(6),
    "E2BIG": I(7),
    "ENOEXEC": I(8),
    "EBADF": I(9),
    "ECHILD": I(10),
    "EAGAIN": I(11),
    "EWOULDBLOCK": I(11),
    "ENOMEM": I(12),
    "EACCES": I(13),
    "EFAULT": I(14),
    "ENOTBLK": I(15),
    "EBUSY": I(16),
    "EEXIST": I(17),
    "EXDEV": I(18),
    "ENODEV": I(19),
    "ENOTDIR": I(20),
    "EISDIR": I(21),
    "EINVAL": I(22),
    "ENFILE": I(23),
    "EMFILE": I(24),
    "ENOTTY": I(25),
    "ETXTBSY": I(26),
    "EFBIG": I(27),
    "ENOSPC": I(28),
    "ESPIPE": I(29),
    "EROFS": I(30),
    "EMLINK": I(31),
    "EPIPE": I(32),
    "EDOM": I(33),
    "ERANGE": I(34),
    "EDEADLK": I(35),
    "EDEADLOCK": I(35),
    "ENAMETOOLONG": I(36),
    "ENOLCK": I(37),
    "ENOSYS": I(38),
    "ENOTEMPTY": I(39),
    "ELOOP": I(40),
    "ENOMSG": I(42),
    "EIDRM": I(43),
    "ECHRNG": I(44),
    "EL2NSYNC": I(45),
    "EL3HLT": I(46),
    "EL3RST": I(47),
    "ELNRNG": I(48),
    "EUNATCH": I(49),
    "ENOCSI": I(50),
    "EL2HLT": I(51),
    "EBADE": I(52),
    "EBADR": I(53),
    "EXFULL": I(54),
    "ENOANO": I(55),
    "EBADRQC": I(56),
    "EBADSLT": I(57),
    "EBFONT": I(59),
    "ENOSTR": I(60),
    "ENODATA": I(61),
    "ETIME": I(62),
    "ENOSR": I(63),
    "ENONET": I(64),
    "ENOPKG": I(65),
    "EREMOTE": I(66),
    "ENOLINK": I(67),
    "EADV": I(68),
    "ESRMNT": I(69),
    "ECOMM": I(70),
    "EPROTO": I(71),
    "EMULTIHOP": I(72),
    "EDOTDOT": I(73),
    "EBADMSG": I(74),
    "EOVERFLOW": I(75),
    "ENOTUNIQ": I(76),
    "EBADFD": I(77),
    "EREMCHG": I(78),
    "ELIBACC": I(79),
    "ELIBBAD": I(80),
    "ELIBSCN": I(81),
    "ELIBMAX": I(82),
    "ELIBEXEC": I(83),
    "EILSEQ": I(84),
    "ERESTART": I(85),
    "ESTRPIPE": I(86),
    "EUSERS": I(87),
    "ENOTSOCK": I(88),
    "EDESTADDRREQ": I(89),
    "EMSGSIZE": I(90),
    "EPROTOTYPE": I(91),
    "ENOPROTOOPT": I(92),
    "EPROTONOSUPPORT": I(93),
    "ESOCKTNOSUPPORT": I(94),
    "ENOTSUP": I(95),
    "EOPNOTSUPP": I(95),
    "EPFNOSUPPORT": I(96),
    "EAFNOSUPPORT": I(97),
    "EADDRINUSE": I(98),
    "EADDRNOTAVAIL": I(99),
    "ENETDOWN": I(100),
    "ENETUNREACH": I(101),
    "ENETRESET": I(102),
    "ECONNABORTED": I(103),
    "ECONNRESET": I(104),
    "ENOBUFS": I(105),
    "EISCONN": I(106),
    "ENOTCONN": I(107),
    "ESHUTDOWN": I(108),
    "ETOOMANYREFS": I(109),
    "ETIMEDOUT": I(110),
    "ECONNREFUSED": I(111),
    "EHOSTDOWN": I(112),
    "EHOSTUNREACH": I(113),
    "EALREADY": I(114),
    "EINPROGRESS": I(115),
    "ESTALE": I(116),
    "EUCLEAN": I(117),
    "ENOTNAM": I(118),
    "ENAVAIL": I(119),
    "EISNAM": I(120),
    "EREMOTEIO": I(121),
    "EDQUOT": I(122),
    "ENOMEDIUM": I(123),
    "EMEDIUMTYPE": I(124),
    "ECANCELED": I(125),
    "ENOKEY": I(126),
    "EKEYEXPIRED": I(127),
    "EKEYREVOKED": I(128),
    "EKEYREJECTED": I(129),
    "EOWNERDEAD": I(130),
    "ENOTRECOVERABLE": I(131),
    "ERFKILL": I(132),
    "errorcode": ERRORCODE,
  },
});
